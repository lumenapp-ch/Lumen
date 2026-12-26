import Foundation
import Combine
import SwiftUI
import WebKit
import PassKit

// Der geschützte Browser. Gleicher Filter wie am Mac:
// Adressen werden vor dem Laden geprüft, Bilder und Videos bleiben verschwommen,
// bis die KI sie freigibt, und Texte werden nach Thema bewertet.

enum BlockReason: Equatable {
    case address(String)
    case own
    case text
    case media
    case evening
    case fokus
    case schlaf
    case ruht(String)     // «Mein Tagesablauf»: ruht nur, kein Schutz
    case dienst(String)   // Schutzregeln für Dienste (Mac 1.73): dienst, dienstzu, dienstteil
    case noch             // iPhone eines Kindes: Seite noch nicht von den Eltern erlaubt
    case atem             // Atempause ab dem dritten Öffnen (Atempause.swift), kein Schutz
    case warnung          // mehrere Suchen in dieselbe Richtung: kurz innehalten (Versuche.swift)
    case suche(String)    // Suchbegriff, YouTube-Video oder Livestream gesperrt (wie am Mac): suche, video, live

    /// Art der Sperrseite aus der Mac-App (blocked.html#…)
    var kind: String {
        switch self {
        case .address, .media: return "explizit"
        case .own: return "eigene"
        case .text: return "text"
        case .evening: return "abend"
        case .fokus: return "fokus"
        case .schlaf: return "schlaf"
        case .ruht(let art): return "ruht-" + art
        case .dienst(let art): return art
        case .suche(let art): return art
        case .noch: return "noch"
        case .warnung: return "warnung"
        case .atem: return "atem"
        }
    }
}

private final class WeakReplyHandler: NSObject, WKScriptMessageHandlerWithReply {
    weak var target: BrowserModel?
    init(_ target: BrowserModel) { self.target = target }
    func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage) async -> (Any?, String?) {
        guard let target else { return (nil, nil) }
        return (await target.handle(message), nil)
    }
}

@MainActor
final class BrowserModel: NSObject, ObservableObject, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    static let shared = BrowserModel()

    @Published var url: URL?
    @Published var title = ""
    @Published var canGoBack = false
    /// Zurückwischen von der ersten Seite zur Startseite: so weit ist die Seite schon nach rechts gezogen
    @Published var gezogen: CGFloat = 0
    private(set) var letzteSeite: URL? { didSet { aktiv.zurStartseiteAb = letzteSeite } }
    private lazy var randWischen = RandWischen(self)
    @Published var canGoForward = false
    @Published var isLoading = false
    @Published var progress = 0.0
    @Published var blocked: BlockReason?
    @Published var toast: String?
    @Published var hasPage = false {
        didSet {
            let s = aktiv
            s.hatSeite = hasPage
            if !hasPage { s.url = nil; s.titel = ""; s.bild = nil; s.wartend = nil; s.zustand = nil; seitenMerken() }
        }
    }
    /// Alle offenen Seiten und die gewählte. Was oben steht (url, title, blocked …), gilt immer für die gewählte Seite.
    @Published private(set) var seiten: [BrowserSeite]
    @Published private(set) var aktivId: UUID
    var aktiv: BrowserSeite { seiten.first { $0.id == aktivId } ?? seiten[0] }
    /// Zuletzt geprüft gespeicherte Datei: «In Dateien sichern …» wählt einen anderen Ort (21.12.)
    @Published var gesichert: URL?
    /// Ton dieser Seite aus (21.12.); gilt auch für Videos, die die Seite später startet
    @Published var stumm = false { didSet { aktiv.stumm = stumm } }
    /// Anmeldefenster («Mit Google/Apple/Microsoft anmelden»): echtes kleines Fenster, damit es mit der Seite reden kann
    @Published var popup: WKWebView?

    let world = WKContentWorld.world(name: "lumen")
    /// Ansicht der gewählten Seite; wechselt mit ihr, darum nirgends festhalten
    var webView: WKWebView { ansicht(aktiv) }
    private var speicherKnapp: NSObjectProtocol?
    private var bildschirmTimer: Timer?
    private var bpLaeuft = false
    private var bpSig: [[UInt8]] = []
    private var bpSeite: URL?
    private var downloads: [ObjectIdentifier: (temp: URL, name: String, isImage: Bool)] = [:]
    private var wallet: [ObjectIdentifier: URL] = [:]
    private var direkt: [ObjectIdentifier: URL] = [:]
    private var store: AppStore { AppStore.shared }

    // MARK: Aufbau

    private override init() {
        // Lumen beginnt wie immer auf der Startseite; die Seiten vom letzten Mal warten in der Übersicht
        let start = BrowserSeite()
        seiten = [start] + BrowserSeite.laden()
        aktivId = start.id
        super.init()
    }

    private func ansicht(_ s: BrowserSeite) -> WKWebView {
        if let v = s.ansicht { return v }
        let v = makeWebView(s)
        s.ansicht = v
        return v
    }

    /// Eine gemeinsame Einrichtung für alle Seiten: gleiche Skripte, gleiche Sperrliste, gleiche Anmeldungen
    private lazy var config: WKWebViewConfiguration = {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.allowsPictureInPictureMediaPlayback = false
        config.allowsAirPlayForMediaPlayback = false
        config.mediaTypesRequiringUserActionForPlayback = .all
        config.defaultWebpagePreferences.preferredContentMode = .mobile
        // Wie Safari kennzeichnen: Google lehnt Anmelden und «Konto erstellen» in erkennbar eingebetteten Browsern ab (20.12.)
        let v = ProcessInfo.processInfo.operatingSystemVersion
        config.applicationNameForUserAgent = "Version/\(v.majorVersion).\(v.minorVersion) Mobile/15E148 Safari/604.1"

        let ucc = config.userContentController
        ucc.addUserScript(WKUserScript(source: Self.contentScript(), injectionTime: .atDocumentStart,
                                       forMainFrameOnly: false, in: world))
        ucc.addScriptMessageHandler(WeakReplyHandler(self), contentWorld: world, name: "lumen")
        // Schattenbereiche (Shadow DOM): Hilfsskript in der Welt der Seite selbst, bevor deren Skripte laufen (wie am Mac)
        ucc.addUserScript(WKUserScript(source: Self.schattenScript(), injectionTime: .atDocumentStart, forMainFrameOnly: false, in: .page))
        // Suchfilter in der Seite (für die YouTube- und Livestream-Prüfung, gleicher Code wie am Mac)
        ucc.addUserScript(WKUserScript(source: "(() => { var module = { exports: {} }; var exports = module.exports;\n" + Web.text("suchfilter.js") + "\nglobalThis.__lumenSuche = module.exports;\nif (/^https?:$/.test(location.protocol)) globalThis.__lumenSeitenArt = module.exports.seitenArt({ host: location.hostname, pfad: location.pathname }) || ''; })();",
                                       injectionTime: .atDocumentStart, forMainFrameOnly: false, in: world))
        // «YouTube in Ruhe» und Videoprüfung (auch eingebettete Videos und andere Anbieter): gleiches Skript wie am Mac
        ucc.addUserScript(WKUserScript(source: Self.videoTexte() + Web.text("youtube.js"), injectionTime: .atDocumentEnd, forMainFrameOnly: false, in: world))
        // Titel, Kanal und Einordnung des YouTube-Videos: Hilfsskript in der Welt der Seite selbst (mac-app/lib/yt-angaben.js)
        ucc.addUserScript(WKUserScript(source: Web.text("yt-angaben.js"), injectionTime: .atDocumentEnd, forMainFrameOnly: false, in: .page))
        // Cookie-Hinweise ablehnen (Werbeblocker.swift)
        ucc.addUserScript(WKUserScript(source: Web.text("cookies.js"), injectionTime: .atDocumentStart, forMainFrameOnly: false, in: world))
        // Langer Druck auf einen Link: «In neuer Seite öffnen»
        ucc.addUserScript(WKUserScript(source: Web.text("link-halten.js"), injectionTime: .atDocumentStart, forMainFrameOnly: false, in: world))
        // «Passwort sichern?» und Ausfüllen nach Face ID: gleiches Skript wie am Mac (build/pw-src.js → WebEigen/passwort.js)
        ucc.addUserScript(WKUserScript(source: Passwoerter.skript(), injectionTime: .atDocumentEnd, forMainFrameOnly: true, in: world))

        Self.setYouTubeRestricted(config.websiteDataStore.httpCookieStore)
        bildschirmTimer = Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in Task { @MainActor in await self?.bildschirmPruefen() } }
        rulesTarget = ucc
        updateRules()
        allowWatch = store.$settings.map(\.allowlist).removeDuplicates().dropFirst()
            .sink { [weak self] _ in Task { @MainActor in self?.updateRules() } }
        speicherKnapp = NotificationCenter.default.addObserver(forName: UIApplication.didReceiveMemoryWarningNotification, object: nil, queue: .main) { [weak self] _ in
            Task { @MainActor in self?.speicherFreigeben(behalte: 0) }
        }
        return config
    }()

    private var linkMenuOffen = false

    private func makeWebView(_ seite: BrowserSeite) -> WKWebView {
        let wv = LumenWebView(frame: .zero, configuration: config)
        wv.navigationDelegate = self
        wv.uiDelegate = self
        wv.allowsLinkPreview = false               // keine ungefilterte Vorschau beim langen Drücken
        wv.allowsBackForwardNavigationGestures = true
        wv.backgroundColor = UIColor(Theme.bg)
        wv.isOpaque = false
        randWischen.anbringen(wv)
        wv.isFindInteractionEnabled = true            // «Auf der Seite suchen» wie in Safari (20.12.)

        // Nur die gewählte Seite meldet sich in der Leiste; die anderen merken sich Adresse und Titel
        seite.beobachter = [
            wv.observe(\.url, options: [.new]) { [weak self, weak seite] wv, _ in Task { @MainActor in
                guard let self, let seite else { return }
                if seite.hatSeite, let u = wv.url, u.scheme == "http" || u.scheme == "https" { seite.url = u; self.seitenMerken() }
                guard self.aktivId == seite.id else { return }
                self.url = wv.url
                if self.popup == nil { Werbeblocker.shared.anwenden(wv.url) }
                History.record(wv.url, title: wv.title ?? "")
                self.dienstPruefen(wv.url)
                self.suchePruefen(wv.url)   // Suchen ohne neues Laden (YouTube, Instagram …)
            } },
            wv.observe(\.title, options: [.new]) { [weak self, weak seite] wv, _ in Task { @MainActor in
                guard let self, let seite else { return }
                if seite.hatSeite, let t = wv.title, !t.isEmpty { seite.titel = t; self.seitenMerken() }
                if self.aktivId == seite.id { self.title = wv.title ?? "" }
                History.updateTitle(wv.url, wv.title ?? "")
            } },
            wv.observe(\.canGoBack, options: [.new]) { [weak self, id = seite.id] wv, _ in Task { @MainActor in
                if let self, self.aktivId == id { self.canGoBack = wv.canGoBack }
            } },
            wv.observe(\.canGoForward, options: [.new]) { [weak self, id = seite.id] wv, _ in Task { @MainActor in
                if let self, self.aktivId == id { self.canGoForward = wv.canGoForward }
            } },
            wv.observe(\.isLoading, options: [.new]) { [weak self, id = seite.id] wv, _ in Task { @MainActor in
                guard let self, self.aktivId == id else { return }
                self.isLoading = wv.isLoading
                if wv.isLoading { self.bpSeite = nil; self.bpSig = [] }   // neu geladen: Verwischung ist weg, also frisch prüfen (22.12.)
            } },
            wv.observe(\.estimatedProgress, options: [.new]) { [weak self, id = seite.id] wv, _ in Task { @MainActor in
                if let self, self.aktivId == id { self.progress = wv.estimatedProgress }
            } }
        ]
        return wv
    }

    // MARK: Offene Seiten (23.12.)

    /// Neue Seite öffnen: ohne Adresse die Startseite, mit `hintergrund` bleibt die jetzige Seite vorne.
    func neueSeite(_ url: URL? = nil, hintergrund: Bool = false) {
        guard let url else {
            if hasPage || blocked != nil { wechseln(BrowserSeite(), nach: false) }
            return
        }
        let s = BrowserSeite()
        s.von = hasPage ? aktivId : nil
        if hintergrund {
            s.hatSeite = true; s.url = url; s.wartend = url; s.titel = s.host
            seiten.insert(s, at: (seiten.firstIndex { $0.id == aktivId } ?? seiten.count - 1) + 1)
            seitenMerken()
        } else {
            wechseln(s, nach: true)
            open(url: url)
        }
    }
    /// Link aus einem anderen Teil von Lumen oder aus einer anderen App: Eine offene Seite bleibt stehen
    func oeffnenDaneben(_ url: URL) {
        if hasPage, blocked == nil { neueSeite(url) } else { open(url: url) }
    }
    func waehlen(_ id: UUID) {
        guard id != aktivId, Guard.shared.mode == nil, let s = seiten.first(where: { $0.id == id }) else { return }
        wechseln(s, nach: false)
    }
    func schliessen(_ id: UUID) {
        guard let i = seiten.firstIndex(where: { $0.id == id }) else { return }
        let s = seiten[i]
        if id == aktivId {
            popupSchliessen()
            blocked = nil
            let naechste = seiten.first { $0.id == s.von } ?? (seiten.count > 1 ? seiten[i + 1 < seiten.count ? i + 1 : i - 1] : BrowserSeite())
            if !seiten.contains(where: { $0.id == naechste.id }) { seiten.append(naechste) }
            aktivId = naechste.id
            seiten.removeAll { $0.id == id }
            zeigen()
        } else {
            seiten.remove(at: i)
        }
        s.ansichtWeg()
        seitenMerken()
    }
    func alleSchliessen() {
        popupSchliessen()
        blocked = nil
        let alle = seiten, neu = BrowserSeite()
        seiten.append(neu)
        aktivId = neu.id
        seiten = [neu]
        zeigen()
        alle.forEach { $0.ansichtWeg() }
        seitenMerken()
    }

    private func wechseln(_ s: BrowserSeite, nach: Bool) {
        let alt = aktiv
        popupSchliessen()
        alt.zuletzt = Date()
        // Eine leere Startseite bleibt nicht liegen, sonst sammeln sie sich an
        var weg = !hasPage
        if hasPage, let v = alt.ansicht {
            if let g = blocked, [.evening, .schlaf, .fokus].contains(g) || g.kind.hasPrefix("ruht"), let u = alt.url {
                alt.wartend = u; alt.bild = nil   // ruht nur vorübergehend: später wieder da
                alt.ansichtWeg()
            } else if blocked != nil {
                // Gesperrte Seite verlassen: zurück zur Seite davor, sonst schliesst sie sich
                let l = v.backForwardList
                let kandidaten: [URL] = [l.currentItem?.url, l.backItem?.url].compactMap { $0 }
                let gesperrt = lastBlocked
                let davor: URL? = kandidaten.first { (u: URL) -> Bool in
                    guard let art = u.scheme, art == "https" || art == "http" else { return false }
                    return u != gesperrt
                }
                if let davor { alt.url = davor; alt.wartend = davor; alt.titel = alt.host; alt.bild = nil } else { weg = true }
                alt.ansichtWeg()
            } else {
                v.pauseAllMediaPlayback(completionHandler: nil)
            }
        }
        if !seiten.contains(where: { $0.id == s.id }) {
            if nach, let i = seiten.firstIndex(where: { $0.id == alt.id }) { seiten.insert(s, at: i + 1) } else { seiten.append(s) }
        }
        blocked = nil
        aktivId = s.id
        if weg { seiten.removeAll { $0.id == alt.id }; alt.ansichtWeg() }
        zeigen()
        speicherFreigeben(behalte: 5)
        seitenMerken()
    }

    /// Die gewählte Seite nach vorne holen. Die Regeln gelten neu: Es kann inzwischen Abend, Fokuszeit oder Schlafenszeit sein.
    private func zeigen() {
        let s = aktiv, wartet = s.wartend, zustand = s.zustand
        s.wartend = nil; s.zustand = nil; s.zuletzt = Date()
        gezogen = 0
        bpSeite = nil; bpSig = []
        stumm = s.stumm
        letzteSeite = s.zurStartseiteAb
        if hasPage != s.hatSeite { hasPage = s.hatSeite }
        url = s.url; title = s.titel
        canGoBack = s.ansicht?.canGoBack ?? false
        canGoForward = s.ansicht?.canGoForward ?? false
        isLoading = s.ansicht?.isLoading ?? false
        progress = s.ansicht?.estimatedProgress ?? 0
        guard s.hatSeite else { return }
        Werbeblocker.shared.anwenden(wartet ?? s.url)
        if let wartet { open(url: wartet); return }
        guard let u = s.url else { return }
        if regelnPruefen(u) { return }
        guard s.ansicht == nil else { return }
        guard let zustand else { open(url: u); return }
        let v = webView
        v.interactionState = zustand
        Task { @MainActor in   // Verlauf liess sich nicht zurückholen: die Seite einfach neu laden
            try? await Task.sleep(nanoseconds: 1_500_000_000)
            if self.aktivId == s.id, self.blocked == nil, v.url == nil, !v.isLoading { self.open(url: u) }
        }
    }

    /// Dieselben Regeln wie vor dem Laden (decidePolicyFor), für eine Seite, die schon offen ist. true: gesperrt
    private func regelnPruefen(_ url: URL) -> Bool {
        let s = store.settings
        let hilfe = Kinder.shared.aktiv && DomainFilter.hostMatches(DomainFilter.cleanHost(url), Anlauf.hosts)
        if !hilfe, s.enabled, Evening.active(s), !Evening.allowed(url, s) { showBlocked(.evening); return true }
        if !hilfe, FocusTimes.inSchlaf(), !Evening.allowed(url, s) { showBlocked(.schlaf, url: url); return true }
        if s.enabled, sucheGesperrt(url) { showBlocked(.suche("suche"), url: url); return true }
        if DomainFilter.shared.check(url, effectiveSettings(), geprueft: Nachpruefung.shared.offen) == .block, !Kinder.shared.geoeffnet(url.host ?? "") {
            let own = DomainFilter.hostMatches(DomainFilter.cleanHost(url), s.blocklist)
            showBlocked(own ? .own : .address(url.host ?? url.absoluteString), host: url.host ?? "", url: url); return true
        }
        if let z = FocusTimes.active(), !FocusTimes.allowed(z, url) { showBlocked(.fokus, url: url); return true }
        if let art = Tagesablauf.ruht(url) { Tagesablauf.seitenName = ""; showBlocked(.ruht(art), url: url); return true }
        dienstPruefen(url)   // Kinder: noch nicht erlaubt; Dienste mit Schutzregeln
        return blocked != nil
    }

    /// Seite, die gerade nicht vorne ist. Sie öffnet nichts Neues, bis man sie wählt.
    private func imHintergrund(_ v: WKWebView?) -> BrowserSeite? {
        guard let v else { return nil }
        return seiten.first { $0.ansicht === v && $0.id != aktivId }
    }
    /// Im Hintergrund etwas Unpassendes gefunden: Ansicht schliessen, beim Wählen prüft der Schutz die Seite neu
    private func zuruecklegen(_ s: BrowserSeite, _ url: URL?) {
        s.wartend = url ?? s.url
        s.bild = nil
        s.ansichtWeg()
    }
    /// Höchstens so viele Seiten im Hintergrund bereithalten; ältere laden beim Wählen neu und behalten ihren Verlauf
    private func speicherFreigeben(behalte: Int) {
        for s in seiten.filter({ $0.id != aktivId && $0.ansicht != nil }).sorted(by: { $0.zuletzt > $1.zuletzt }).dropFirst(behalte) {
            if s.wartend == nil { s.zustand = s.ansicht?.interactionState }
            s.ansichtWeg()
        }
    }

    private var merkenUhr: Task<Void, Never>?
    private func seitenMerken() {
        merkenUhr?.cancel()
        merkenUhr = Task { @MainActor in
            try? await Task.sleep(nanoseconds: 1_000_000_000)
            if !Task.isCancelled { BrowserSeite.sichern(self.seiten) }
        }
    }

    /// Vorschaubild der gewählten Seite für die Übersicht. Zeigen darf es nur, was die Bilderkennung für unauffällig hält.
    func bildMachen() async {
        let s = aktiv
        guard hasPage, blocked == nil, let v = s.ansicht, v.window != nil, let u = v.url else { return }
        let c = WKSnapshotConfiguration(); c.snapshotWidth = 360
        let img: UIImage? = await withCheckedContinuation { k in v.takeSnapshot(with: c) { i, _ in k.resume(returning: i) } }
        guard let img else { return }
        if store.settings.enabled, store.settings.imageFilter, !DomainFilter.eigeneSeite(u) {
            guard let jpg = Classifier.shrink(img) else { return }
            let r = await Classifier.shared.classify(src: "bildschirm", dataUrl: "data:image/jpeg;base64," + jpg.base64EncodedString())
            guard r["ok"] as? Bool == true, !Self.bpUrteil(r, nurEindeutig: false) else { s.bild = nil; return }
        }
        if s.hatSeite, v.url == u { s.bild = img }
    }

    // MARK: Menü der Seite (23.12.): Teilen, Später lesen, Übersetzen, Schriftgrösse

    func teilen() {
        guard hasPage, blocked == nil, let u = webView.url, u.scheme == "https" || u.scheme == "http" else { return }
        let vc = UIActivityViewController(activityItems: [u], applicationActivities: nil)
        vc.excludedActivityTypes = [.addToReadingList]   // die Leseliste von Safari läge ausserhalb des Schutzes, dafür gibt es «Später lesen»
        Reading.present(vc)
    }
    func spaeterLesen() {
        guard hasPage, blocked == nil, let u = webView.url else { return }
        let l = SpaeterLesen.shared, v = webView, name = title
        if l.hat(u) { l.entfernen(u.absoluteString); showToast("Aus «Später lesen» entfernt."); return }
        l.merken(u, titel: name)
        showToast("Gemerkt unter «Später lesen».")
        // Lesezeit aus der offenen Seite schätzen, nichts wird dafür geladen
        v.evaluateJavaScript("((document.querySelector('article')||document.querySelector('main')||document.body).innerText||'').split(/\\s+/).length", in: nil, in: world) { r in
            guard case .success(let n) = r, let woerter = (n as? NSNumber)?.intValue, woerter >= 60 else { return }
            Task { @MainActor in if l.hat(u) { l.merken(u, titel: name, minuten: max(1, Int((Double(woerter) / 220).rounded()))) } }
        }
    }
    func uebersetzen() {
        guard hasPage, blocked == nil else { return }
        guard AppleUebersetzer.verfuegbar else { showToast(Reading.zuAltText); return }
        showToast("Lumen übersetzt die Seite …")
        Task { @MainActor in if await !Reading.seiteUebersetzen(Look.sprache) { showToast("Die Übersetzung hat nicht geklappt.") } }
    }

    /// Schriftgrösse aller Webseiten in Prozent. Nur die Schrift wächst, die Seite wird nicht breiter als der Bildschirm.
    static let schriftStufen = [80, 90, 100, 110, 125, 150, 175, 200]
    @Published private(set) var schrift: Int = {
        let n = UserDefaults.standard.integer(forKey: "webSchrift"); return BrowserModel.schriftStufen.contains(n) ? n : 100
    }()
    func schriftAendern(_ richtung: Int) {
        let st = Self.schriftStufen, i = st.firstIndex(of: schrift) ?? 2
        schrift = richtung == 0 ? 100 : st[min(max(i + richtung, 0), st.count - 1)]
        UserDefaults.standard.set(schrift, forKey: "webSchrift")
        for s in seiten { if let v = s.ansicht { schriftSetzen(v) } }
    }
    private func schriftSetzen(_ v: WKWebView) {
        v.evaluateJavaScript("document.documentElement && document.documentElement.style.setProperty('-webkit-text-size-adjust', '\(schrift)%', 'important')", in: nil, in: world) { _ in }
    }
    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        if schrift != 100 { schriftSetzen(webView) }
        seiten.first { $0.ansicht === webView }?.geladen = webView.url?.host?.lowercased()   // leere Seite: nil
    }

    /// Schattenbereiche lesbar machen und sofort verwischen, bis geprüft (chrome-erweiterung/src/schatten.js, 21.12.)
    private static func schattenScript() -> String {
        let css = Web.text("content.css").replacingOccurrences(of: #"html:not\(\[data-kf-(?:off|novideo)\]\)\s*"#, with: "", options: .regularExpression)
        let cssJSON = (try? String(data: JSONEncoder().encode(css), encoding: .utf8)) ?? "\"\""
        return """
        (function () {
          if (!/^https?:/.test(location.href)) return;
          if (/^https:\\/\\/(challenges\\.cloudflare\\.com|([a-z0-9-]+\\.)*hcaptcha\\.com|www\\.recaptcha\\.net|www\\.google\\.com\\/recaptcha|geo\\.captcha-delivery\\.com|([a-z0-9-]+\\.)*arkoselabs\\.com|([a-z0-9-]+\\.)*funcaptcha\\.com)(\\/|$)/i.test(location.href)) return;
          if (location.hostname === 'lumenapp-ch.github.io' && /^\\/lumen(\\/|$)/i.test(location.pathname)) return;
          var module = { exports: {} };
        \(Web.text("schatten.js"))
          module.exports(\(cssJSON));
        })();
        """
    }

    /// Das Inhaltsskript der Chrome-Erweiterung, mit einer kleinen Brücke zur App.
    private static func contentScript() -> String {
        func res(_ name: String, _ ext: String) -> String { Web.text(name + "." + ext) }
        let cssJSON = (try? String(data: JSONEncoder().encode(res("content", "css")), encoding: .utf8)) ?? "\"\""
        return """
        (() => {
          const post = m => window.webkit.messageHandlers.lumen.postMessage(m);
          globalThis.chrome = { runtime: {
            lastError: undefined,
            getURL: p => 'about:blank#' + p,
            sendMessage(m, cb) { post(m).then(r => cb && cb(r), () => cb && cb(null)); }
          } };
          window.__kfBlockPage = () => post({ type: 'blockPage' });
          const css = \(cssJSON);
          const addCSS = () => {
            try { const sh = new CSSStyleSheet(); sh.replaceSync(css); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; } catch (e) {}
            const st = document.createElement('style'); st.textContent = css;
            (document.head || document.documentElement).appendChild(st);
          };
          const start = () => {
            // Bot-Prüfungen (reCAPTCHA, hCaptcha, Turnstile …): keine Bildprüfung, die Bilder kommen vom Prüfdienst. Verwischt oder
            // leer gelassen wären die Rätsel nicht lösbar (20.12.).
            if (/^https:\\/\\/(challenges\\.cloudflare\\.com|([a-z0-9-]+\\.)*hcaptcha\\.com|www\\.recaptcha\\.net|www\\.google\\.com\\/recaptcha|geo\\.captcha-delivery\\.com|([a-z0-9-]+\\.)*arkoselabs\\.com|([a-z0-9-]+\\.)*funcaptcha\\.com)(\\/|$)/i.test(location.href)) return;
            // Eigene Lumen-Website: Bilder und Film sofort ohne Unschärfe (geprüft wird dort nicht, siehe DomainFilter.eigeneSeite)
            if (location.protocol === 'https:' && location.hostname === 'lumenapp-ch.github.io' && !location.port && /^\\/lumen(\\/|$)/i.test(location.pathname)) {
              document.documentElement.setAttribute('data-kf-off', ''); document.documentElement.setAttribute('data-kf-novideo', '');
            }
            addCSS();
        \(res("content", "js"))
          };
          if (document.documentElement) start();
          else new MutationObserver((m, o) => { if (document.documentElement) { o.disconnect(); start(); } })
            .observe(document, { childList: true });
        })();
        """
    }

    /// YouTube im eingeschränkten Modus.
    private static func setYouTubeRestricted(_ store: WKHTTPCookieStore) {
        for domain in [".youtube.com", ".youtube-nocookie.com"] {
            if let c = HTTPCookie(properties: [.domain: domain, .path: "/", .name: "PREF", .value: "f2=8000000",
                                               .secure: "TRUE", .expires: Date().addingTimeInterval(3600 * 24 * 365 * 5)]) {
                store.setCookie(c)
            }
        }
    }

    // MARK: Freigaben (immer erlaubte Seiten und Freigaben der Vertrauensperson)

    private weak var rulesTarget: WKUserContentController?
    private var allowWatch: AnyCancellable?
    private var rulesId = ""
    private var regelnDa = false
    private var sperrRegeln: WKContentRuleList?
    /// Wartet, bis die Sperrliste aktiv ist (nach einem Kaltstart über einen Link), höchstens 8 Sekunden
    func regelnAbwarten() async {
        _ = webView   // legt den Browser an und lädt die Liste
        for _ in 0..<80 where !regelnDa { try? await Task.sleep(nanoseconds: 100_000_000) }
    }
    /// Zuletzt gesperrte Adresse (nur im Speicher), für die Freigabe durch die Vertrauensperson.
    private var lastBlocked: URL?
    /// Für eine Stunde freigegebene Seiten
    private var tempAllow: [String: Date] = [:]

    /// Einstellungen mit den befristeten Freigaben (effS am Mac).
    func effectiveSettings() -> FilterSettings {
        var s = store.settings
        let now = Date()
        let before = tempAllow.count
        tempAllow = tempAllow.filter { $0.value > now }
        if tempAllow.count != before { updateRules() }
        if !tempAllow.isEmpty { s.allowlist += Array(tempAllow.keys) }
        s.allowlist += Anlauf.hosts   // Anlaufstellen sind immer erreichbar (Mac 2.3)
        return s
    }

    /// Sperrliste auch für eingebettete Inhalte (Bilder, Videos, Werbung) von gesperrten Seiten.
    /// Freigegebene Seiten stehen am Ende der Liste und heben die Sperre auf.
    func updateRules() {
        guard let ucc = rulesTarget else { return }
        let now = Date()
        let allow = Array(Set(store.settings.allowlist + Anlauf.hosts + tempAllow.filter { $0.value > now }.map(\.key) + Kinder.shared.geoeffneteHosts)).sorted()
        // fester Prüfwert (hashValue ändert sich bei jedem Start)
        let sum = allow.joined(separator: ",").utf8.reduce(UInt32(5381)) { ($0 &<< 5) &+ $0 &+ UInt32($1) }
        let id = allow.isEmpty ? "lumen-sperrliste-3" : "lumen-sperrliste-3-" + String(sum, radix: 16)
        guard id != rulesId else { return }
        rulesId = id
        let rs = WKContentRuleListStore.default()
        let apply: (WKContentRuleList) -> Void = { [weak self] list in
            guard let self, self.rulesId == id else { return }
            // Zuerst die neue Liste, dann die alte weg: nie ein Moment ohne Schutz. Die Listen des Werbeblockers bleiben.
            let alt = self.sperrRegeln
            ucc.add(list)
            if let alt, alt.identifier != list.identifier { ucc.remove(alt) }
            self.sperrRegeln = list
            self.regelnDa = true
            Werbeblocker.shared.starten(ucc)
            // alte, nicht mehr gebrauchte Listen aufräumen
            rs?.getAvailableContentRuleListIdentifiers { ids in
                for o in ids ?? [] where o != id && o.hasPrefix("lumen-sperrliste") {
                    rs?.removeContentRuleList(forIdentifier: o) { _ in }
                }
            }
        }
        rs?.lookUpContentRuleList(forIdentifier: id) { list, _ in
            if let list { apply(list); return }
            var json = Web.text("sperrliste.json").trimmingCharacters(in: .whitespacesAndNewlines)
            guard json.hasSuffix("]") else { return }
            if !allow.isEmpty {
                let rules = allow.map { host -> String in
                    let esc = NSRegularExpression.escapedPattern(for: host).replacingOccurrences(of: "\\", with: "\\\\")
                    return "{\"trigger\":{\"url-filter\":\"^https?://([a-z0-9.-]+\\\\.)?\(esc)[:/]\"},\"action\":{\"type\":\"ignore-previous-rules\"}}"
                }
                json.removeLast()
                json += "," + rules.joined(separator: ",") + "]"
            }
            rs?.compileContentRuleList(forIdentifier: id, encodedContentRuleList: json) { list, _ in
                if let list { apply(list) }
            }
        }
    }

    /// Freigabe einer gesperrten Seite mit dem Passwort der Vertrauensperson (wie am Mac).
    func release(pin: String, always: Bool) async -> [String: Any] {
        if Kinder.shared.aktiv { return await Kinder.shared.freigeben(pin) }
        guard let url = lastBlocked, let host = url.host?.lowercased() else { return ["ok": false, "error": "Keine gesperrte Seite gefunden."] }
        guard store.hasPin else { return ["ok": false, "error": "Es ist noch kein Passwort der Vertrauensperson festgelegt."] }
        let wasUnlocked = store.isUnlocked && store.hasPin
        if let bis = store.pinWartenBis { return ["ok": false, "error": store.wartenText(bis)] } // auch Codes nicht mehr ausprobieren
        let byCode = RemoteCode.verify(pin)
        if byCode {
            store.forgetChanges()
        } else {
            guard await store.unlock(pin) else { return ["ok": false, "error": "Passwort oder Code stimmt nicht."] }
        }
        let clean = host.hasPrefix("www.") ? String(host.dropFirst(4)) : host
        if let k = Dienste.freigabeFuer(url.absoluteString) {
            // TikTok, Reels, Shorts & Co.: Freigabe gilt auf Zeit (Dienste.minuten), der Filter bleibt dabei an
            let minuten = Dienste.minuten(url.absoluteString)
            Dienste.frei[k] = Date().addingTimeInterval(Double(minuten) * 60)
            if !wasUnlocked { store.forgetChanges(); store.lockNow() }
            Report.count("freigaben")
            lastBlocked = nil
            open(url: url)
            return ["ok": true, "minuten": minuten]
        }
        if always {
            store.updateSettings(force: byCode) { s in if !s.allowlist.contains(clean) { s.allowlist.append(clean) } }
        } else {
            tempAllow[clean] = Date().addingTimeInterval(3600)
            updateRules()
        }
        if !wasUnlocked {
            store.forgetChanges()
            store.lockNow()
        }
        Report.count("freigaben")
        lastBlocked = nil
        // Kurz warten, bis die neue Sperrliste aktiv ist
        try? await Task.sleep(nanoseconds: 600_000_000)
        open(url: url)
        return ["ok": true]
    }

    /// Lesemodus: nur der Text der Seite, ohne Bilder und Ablenkung (wie am Mac).
    func toggleReader() {
        guard blocked == nil, Guard.shared.mode == nil, let s = webView.url?.scheme, s == "http" || s == "https" else { return }
        webView.evaluateJavaScript(Web.text("reader.js"), in: nil, in: world) { _ in }
    }

    var lastBlockedURL: URL? { lastBlocked }

    // MARK: Schutzregeln für Dienste (Instagram, TikTok …), gleiche Regeln wie am Mac (lib/dienste.js)

    enum DienstZiel { case block(String), redirect(URL) }
    func dienstZiel(_ url: URL) -> DienstZiel? {
        guard store.settings.enabled, url.scheme == "https" || url.scheme == "http" else { return nil }
        let u = url.absoluteString, st = Dienste.stufe(u)
        if st == "zu" { return .block("dienstzu") }
        if Dienste.verzichtet(u) { return .block("dienstverzicht") }
        if Dienste.teilZu(u) { return .block("dienstteil") }
        // ganzer Dienst (TikTok) oder nur Reels und Shorts
        if let k = Dienste.freigabeFuer(u) { return Dienste.istFrei(k) || Kinder.shared.geoeffnet(url.host ?? "") ? nil : .block("dienst") }
        if st == "offen" { return nil }
        if let z = Dienste.startZiel(u), let zu = URL(string: z), zu != url { return .redirect(zu) }
        return nil
    }
    private var dienstUmgeleitet = Date.distantPast
    /// Seitenwechsel ohne neues Laden (Instagram & Co.) und abgelaufene Freigaben
    func dienstPruefen(_ url: URL?) {
        guard let url, blocked == nil else { return }
        // iPhone eines Kindes: abgelaufene Stunde
        if Kinder.shared.istNoch(url) { showBlocked(.noch, url: url); return }
        if Kinder.shared.aktiv, let h = url.host, !Kinder.shared.geoeffnet(h), DomainFilter.shared.check(url, effectiveSettings(), geprueft: Nachpruefung.shared.offen) == .block { showBlocked(.address(h), url: url); return }
        guard let r = dienstZiel(url) else { return }
        switch r {
        case .block(let art): showBlocked(.dienst(art), host: url.host ?? "", url: url)
        case .redirect(let z):
            if Date().timeIntervalSince(dienstUmgeleitet) > 15 { dienstUmgeleitet = Date(); webView.load(URLRequest(url: z)) }
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if stumm, webView === self.webView { tonAnwenden() }
        if schrift != 100 { schriftSetzen(webView) }
        guard store.settings.enabled, let u = webView.url?.absoluteString, let css = Dienste.css(u) else { return }
        let js = "(() => { const st = document.createElement('style'); st.textContent = \(Self.jsString(css)); (document.head || document.documentElement).appendChild(st); })()"
        webView.evaluateJavaScript(js, in: nil, in: world) { _ in }
        if let extra = Dienste.js(u) { webView.evaluateJavaScript(extra, in: nil, in: .page) { _ in } }
    }
    /// Hinweise in der Seite (YouTube in Ruhe, angehaltene Videos) in der gewählten Sprache, wie build/lt.js am Mac
    private static func videoTexte() -> String {
        let texte = ["YouTube in Ruhe", "Lumen zeigt hier keine Empfehlungen. Such oben gezielt nach einem Video oder öffne deine Abos.", "Meine Abos öffnen",
                     "In diesem Video kommen heikle Szenen vor. Darum hat Lumen es angehalten.", "Dieses Video beginnt mit einem heiklen Bild. Darum hat Lumen es nicht gestartet.",
                     "Der Titel dieses Videos ist eindeutig. Darum startet Lumen es nicht.", "Dieser Film ist erst ab 18 freigegeben. Darum startet Lumen ihn nicht.",
                     "Dieses Video ist kopiergeschützt. Lumen kann es nicht prüfen, darum bleibt es zu.", "Lumen kann dieses Video nicht prüfen. Darum bleibt es zu."]
        var t: [String: String] = [:]
        for k in texte { t[k] = I18n.t(k) }
        return "window.__lumenLT = " + ((try? JSONSerialization.data(withJSONObject: t)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}") + ";\n"
    }
    static func jsString(_ s: String) -> String {
        (try? JSONSerialization.data(withJSONObject: [s])).flatMap { String(data: $0, encoding: .utf8) }.map { String($0.dropFirst().dropLast()) } ?? "''"
    }

    var lastBlockedHost: String {
        let h = lastBlocked?.host?.lowercased() ?? ""
        return h.hasPrefix("www.") ? String(h.dropFirst(4)) : h
    }

    // MARK: Bedienung

    /// Suchbegriff in der Adresse unpassend: Sperrseite (wie am Mac suchSperre)
    func suchePruefen(_ url: URL?) {
        guard let url, blocked == nil, store.settings.enabled, sucheGesperrt(url) else { return }
        if let q = Suche.begriff(url) { Versuche.suche(q) }
        showBlocked(.suche("suche"), url: url)
    }
    private func sucheGesperrt(_ url: URL) -> Bool {
        guard let scheme = url.scheme?.lowercased(), scheme == "http" || scheme == "https" else { return false }
        if DomainFilter.hostMatches(DomainFilter.cleanHost(url), Anlauf.hosts) { return false } // Anlaufstellen bleiben offen
        return Suche.badUrl(url)
    }

    /// Selbst eingetippt (Adresszeile, Suchfeld)
    func tippen(_ input: String) {
        Versuche.getippt = Date()
        open(input)
    }
    func open(_ input: String) {
        let text = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        // Eingetippter Suchbegriff: gleich prüfen, bevor etwas lädt
        if store.settings.enabled, !text.contains("://"), Suche.bad(text) { Versuche.suche(text); showBlocked(.suche("suche")); return }
        let target: URL?
        if text.contains("://") {
            target = URL(string: text)
        } else if !text.contains(" "), text.contains("."), let u = URL(string: "https://" + text), u.host != nil {
            target = u
        } else {
            var c = URLComponents(string: "https://www.google.com/search")!
            c.queryItems = [URLQueryItem(name: "q", value: text), URLQueryItem(name: "safe", value: "active")]
            target = c.url
        }
        if let target { open(url: target) }
    }

    #if LINKS_VON_AUSSEN || STANDARDBROWSER || DEBUG
    /// Ein Link aus einer anderen App wartet noch auf die Sperrliste: nicht so lange die Startseite zeigen, als wäre nichts geschehen
    func linkKommt(_ ziel: URL) {
        blocked = nil
        webView.stopLoading()
        hasPage = true
        url = ziel
        isLoading = true
    }
    #endif

    func open(url: URL) {
        blocked = nil
        hasPage = true
        webView.load(URLRequest(url: url))
    }

    func goBack() {
        if blocked != nil {
            blocked = nil
            if webView.canGoBack { webView.goBack() } else { anfang() }
            return
        }
        if webView.canGoBack { webView.goBack() } else { anfang() }
    }
    /// Vor der ersten Seite liegt die Seite, aus der diese aufging, sonst die Startseite
    func anfang() {
        if let v = aktiv.von, seiten.contains(where: { $0.id == v }) { schliessen(aktivId) } else { goHome() }
    }
    /// Von der Startseite wieder zur Seite, die zuletzt offen war (vom rechten Rand wischen); der Schutz prüft sie neu
    func wiederVor() {
        if let u = letzteSeite { open(url: u) }
    }
    func goForward() { webView.goForward() }
    func reload() { if blocked == nil { webView.reload() } else { goBack() } }
    func stop() { webView.stopLoading() }
    func goHome() {
        if hasPage && blocked == nil, let u = webView.url, u.scheme?.hasPrefix("http") == true { letzteSeite = u }
        else { letzteSeite = nil }
        blocked = nil
        hasPage = false
        aktiv.geladen = nil
        webView.stopLoading()
        webView.loadHTMLString("", baseURL: nil)
    }

    private func showBlocked(_ reason: BlockReason, host: String = "", url: URL? = nil) {
        popupSchliessen()
        blocked = reason
        if let url { lastBlocked = url } else if Kinder.shared.aktiv { lastBlocked = nil }   // Kind: nie nach einer früheren Seite fragen
        // Explizite Sperren und Textfilter ohne Adresse im Tagebuch vermerken (wie am Mac), nicht beim Kind
        if case .address = reason { aktiv.gesperrt = true; seitenMerken() }
        if case .address = reason, !Kinder.shared.aktiv { Diary.shared.noteBlocked("explizit", host: host) }
        if case .suche("suche") = reason, !Kinder.shared.aktiv { Diary.shared.noteBlocked("suche", host: "") } // ohne Suchbegriff
        if reason == .text {
            if !Kinder.shared.aktiv { Diary.shared.noteBlocked("text", host: host) }
            History.forget(webView.url)
        }
        let page = Navigation.shared.blockedPage
        if let u = URL(string: "lumen://app/blocked.html?n=\(Int(Date().timeIntervalSince1970 * 1000))#" + reason.kind) {
            page.webView.load(URLRequest(url: u))
        }
        var ruhe = reason == .evening
        if reason == .warnung || reason == .atem { ruhe = true }
        if case .ruht = reason { ruhe = true }   // zählt nicht als Sperre
        if !ruhe {
            store.stats.pages += 1
            Report.count("pages")
            Meldung.sperre()
        }
        aktiv.geladen = nil
        webView.stopLoading()
        webView.loadHTMLString("", baseURL: nil)
    }

    /// Eine Lumen-Seite (Mail) oder ein Messenger ruht: dieselbe Ruheseite im Browser zeigen
    func zeigeRuhe(_ art: String, seite: String) {
        Tagesablauf.seitenName = seite
        hasPage = false
        showBlocked(.ruht(art))
        Navigation.shared.tab = .browser
    }

    func showToast(_ text: String) {
        toast = text
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: 3_500_000_000)
            if self.toast == text { self.toast = nil }
        }
    }

    // MARK: Messenger

    /// Bilderkennung ausgefallen: verdecken, in jeder Stufe und auch in Chats (wie main.js)
    static func beiAusfallVerdeckt(_ r: [String: Any]) -> [String: Any] {
        r["ausfall"] == nil ? r : ["ok": true, "scores": ["porn": 1.0, "hentai": 0.0, "sexy": 0.0]]
    }
    /// Chats: Fotos, Videos und Status erscheinen sofort, Lumen verdeckt nur Eindeutiges (Mac: lib/messenger-seiten.js, 22.12.)
    static func messengerSeite(_ url: URL?) -> Bool {
        guard let url, url.scheme?.lowercased() == "https", let host = url.host?.lowercased() else { return false }
        return ["web.whatsapp.com", "web.telegram.org", "web.threema.ch", "web.threema.com", "www.messenger.com", "messenger.com", "messages.google.com"].contains(host)
    }
    /// Auf dem iPhone eines Kindes und für Minderjährige (Altersabfrage) gilt immer die volle Strenge.
    private func messengerOffen(_ url: URL?) -> Bool {
        !store.settings.messengerPruefen && !Kinder.shared.aktiv && !Alter.unter18 && Self.messengerSeite(url)
    }

    // MARK: Langer Druck auf einen Link (WebEigen/link-halten.js)

    /// Die neue Seite lädt über open(url:) und wird darum geprüft wie jede andere.
    func linkMenu(_ url: URL) {
        guard ["http", "https"].contains(url.scheme?.lowercased() ?? ""), Guard.shared.mode == nil, blocked == nil, popup == nil,
              Navigation.shared.tab == .browser, !linkMenuOffen else { return }
        linkMenuOffen = true
        let blatt = UIAlertController(title: nil, message: String(url.absoluteString.prefix(120)), preferredStyle: .actionSheet)
        let punkt = { (titel: String, tun: @escaping (BrowserModel) -> Void) in
            blatt.addAction(UIAlertAction(title: I18n.t(titel), style: .default) { [weak self] _ in
                guard let self else { return }
                self.linkMenuOffen = false
                tun(self)
            })
        }
        punkt("In neuer Seite öffnen") { if Guard.shared.mode == nil { $0.neueSeite(url) } }
        punkt("Link kopieren") { _ in UIPasteboard.general.url = url }
        punkt("Link teilen") { _ in Reading.present(UIActivityViewController(activityItems: [url], applicationActivities: nil)) }
        blatt.addAction(UIAlertAction(title: I18n.t("Abbrechen"), style: .cancel) { [weak self] _ in self?.linkMenuOffen = false })
        Reading.present(blatt)
    }

    // MARK: Nachrichten aus der Seite

    func handle(_ message: WKScriptMessage) async -> Any? {
        guard let m = message.body as? [String: Any], let type = m["type"] as? String else { return nil }
        let s = store.settings
        switch type {
        case "getPageConfig":
            let host = (m["host"] as? String ?? "").lowercased().replacingOccurrences(of: "^www\\.", with: "", options: .regularExpression)
            let allowed = DomainFilter.eigeneSeite(message.frameInfo.request.url) || DomainFilter.hostMatches(host, effectiveSettings().allowlist)
            return ["active": s.enabled && s.imageFilter && !allowed,
                    "video": s.enabled && s.videoFilter && !allowed,
                    "text": s.enabled && s.textFilter && !allowed && !Kinder.shared.textFrei(host),
                    "strictness": (s.strict || Risk.now(leadMinutes: 0) != nil) ? "strict" : "normal",
                    "messenger": messengerOffen(message.webView === popup ? webView.url : message.webView?.url) && Self.messengerSeite(message.frameInfo.request.url),
                    "yt": s.enabled && s.youtubeRuhig,
                    "shorts": Dienste.shortsSicht((message.webView ?? webView).url?.absoluteString ?? ""),
                    "streaming": Dienste.streaming((message.webView ?? webView).url?.absoluteString ?? ""),   // offen ist ein Streaming-Dienst nur mit Freigabe
                    "shop": s.shopMode && Risk.now(leadMinutes: 0) == nil && !Evening.active(s)] as [String: Any]
        case "classify":
            if let v = m["videoUrl"] as? String, let u = URL(string: v) { // Video von einem fremden Server
                if s.enabled, DomainFilter.shared.check(u, effectiveSettings(), geprueft: Nachpruefung.shared.offen) == .block { return ["ok": true, "scores": ["porn": 1.0, "hentai": 0.0, "sexy": 0.0]] }
                return Self.beiAusfallVerdeckt(await Classifier.shared.classifyVideoFrame(u, at: (m["t"] as? NSNumber)?.doubleValue ?? 0, referer: message.frameInfo.request.url?.absoluteString))
            }
            return Self.beiAusfallVerdeckt(await Classifier.shared.classify(src: m["src"] as? String ?? "", dataUrl: m["dataUrl"] as? String))
        case "imageHidden":
            store.stats.images += 1
            Report.count("images")
            return true
        case "videosperre", "livesperre":
            if let h = imHintergrund(message.webView) { if s.enabled, message.frameInfo.isMainFrame { zuruecklegen(h, message.webView?.url) }; return true }
            if s.enabled, message.frameInfo.isMainFrame { showBlocked(.suche(type == "videosperre" ? "video" : "live"), host: webView.url?.host ?? "", url: webView.url) }
            return true
        case "pw":
            let o = message.frameInfo.securityOrigin
            return await Passwoerter.seite(m, frame: WKFrameInfoLite(isMainFrame: message.frameInfo.isMainFrame && message.webView === webView, scheme: o.protocol, host: o.host))
        case "cookies", "cookiesRest", "cookiesEval":
            return await Werbeblocker.shared.cookies(type, m, message)
        case "linkHalten":
            if message.webView === webView, let t = m["url"] as? String, let u = URL(string: t) { linkMenu(u) }
            return true
        case "blockPage":
            if let h = imHintergrund(message.webView) { if message.frameInfo.isMainFrame { zuruecklegen(h, message.webView?.url) }; return true }
            if message.frameInfo.isMainFrame { showBlocked(.text, host: webView.url?.host ?? "", url: webView.url) }
            return true
        default:
            return nil
        }
    }

    // MARK: Navigation

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = navigationAction.request.url else { return .cancel }
        let scheme = url.scheme?.lowercased() ?? ""
        if scheme == "about" || scheme == "blob" || scheme == "data" { return .allow }
        if let h = imHintergrund(webView), navigationAction.targetFrame?.isMainFrame ?? true {
            if scheme == "http" || scheme == "https" { h.wartend = url }   // lädt, sobald man die Seite wieder wählt
            return .cancel
        }
        // Keine anderen Apps von selbst öffnen, nie in einen anderen Browser oder in den App Store. Ausnahmen: nach dem
        // Anmelden zurück in die App, die das Anmelden verlangt hat (z. B. claude://, msauth.…), und nach einer Rückfrage
        // Telefonnummern, Nachrichten, FaceTime und Karten (Apple-Regel 2.5.9: Die üblichen Links müssen gehen).
        guard scheme == "http" || scheme == "https" else {
            if navigationAction.targetFrame?.isMainFrame ?? true { Task { await self.andereApp(url, scheme, von: webView.url?.host ?? "") } }
            return .cancel
        }
        if navigationAction.shouldPerformDownload { return .download }

        let isMain = navigationAction.targetFrame?.isMainFrame ?? true
        // Links zum Verbinden von Vertrauenspersonen gehen in Lumen selbst auf, nicht auf der Website
        if isMain, DomainFilter.eigeneSeite(url), let f = url.fragment, !Kinder.shared.aktiv {
            if f.hasPrefix("w="), Fern.shared.offen != nil { Fern.shared.oeffnen(url); return .cancel }
            if f.hasPrefix("m="), Meldung.blob("#" + f) != nil { Meldung.oeffnen(url); return .cancel }
            if f.hasPrefix("v="), let u = URL(string: "lumenapp://begleiten#" + f) { Begleiten.oeffnen(u); return .cancel }
        }
        if isMain { Begleiter.aufnehmen(url.absoluteString) }   // Ermutigung der Vertrauensperson: auf die Startseite legen
        // iPhone eines Kindes: keine Rückmeldung an den Herausgeber (in der App ist sie ausgeblendet, hier die Website)
        if isMain, Kinder.shared.aktiv || Alter.unter18, DomainFilter.rueckmeldeSeite(url) {
            showToast("Rückmeldungen an Lumen schreiben deine Eltern auf ihrem eigenen Gerät.")
            return .cancel
        }
        // Hilfsangebote sind für Kinder auch in der Abendruhe offen
        let hilfe = Kinder.shared.aktiv && DomainFilter.hostMatches(DomainFilter.cleanHost(url), Anlauf.hosts)
        // Abendruhe: nur noch kirchliche und immer erlaubte Seiten
        if isMain, !hilfe, store.settings.enabled, Evening.active(store.settings), !Evening.allowed(url, store.settings) {
            showBlocked(.evening)
            return .cancel
        }
        // Schlafenszeit: nur Tagebuch, Bibel und kirchliche Seiten
        if isMain, !hilfe, FocusTimes.inSchlaf(), !Evening.allowed(url, store.settings) {
            showBlocked(.schlaf, url: url)
            return .cancel
        }
        // Nur verdächtig (Wort im Namen, erweiterte Liste): zuerst nachlesen, was auf der Seite steht
        if isMain, !sucheGesperrt(url), (navigationAction.request.httpMethod ?? "GET") == "GET", let h = Nachpruefung.shared.noetig(url, effectiveSettings()) {
            let kennung = try? await webView.evaluateJavaScript("navigator.userAgent") as? String
            await Nachpruefung.shared.pruefen(h, url, kennung: kennung)
        }
        // Mehrere eindeutige Versuche: Vorwarnung, dann die Notfall-Pause von selbst
        let versuch = isMain && !DomainFilter.hostMatches(DomainFilter.cleanHost(url), Anlauf.hosts) && !Nachpruefung.shared.offen.contains(DomainFilter.cleanHost(url)) ? Versuche.seite(navigationAction, webView) : ""
        // Suchbegriffe (Suchmaschinen und Suchfelder mit ?q= …), bevor Ergebnisse laden
        if isMain, store.settings.enabled, sucheGesperrt(url) {
            showBlocked(.suche("suche"), url: url)
            return .cancel
        }
        var decision = DomainFilter.shared.check(url, effectiveSettings(), geprueft: Nachpruefung.shared.offen)
        // Von den Eltern geöffnet: die Sperre fällt weg, Bilder und Videos werden weiter geprüft
        if decision == .block, Kinder.shared.geoeffnet(url.host ?? "") { decision = .allow }
        if !versuch.isEmpty, decision != .block {   // offene Suche in dieselbe Richtung
            if versuch == "pause" { goHome() } else { showBlocked(.warnung) }
            return .cancel
        }
        // Feste Fokuszeit: nur gewählte Seiten (oder keine Ablenkungen)
        if isMain, case .block = decision {} else if isMain, let z = FocusTimes.active(), !FocusTimes.allowed(z, url) {
            showBlocked(.fokus, url: url)
            return .cancel
        }
        // Mein Tagesablauf: ruht gerade (öffnen geht auf der Seite selbst, ohne Passwort)
        if isMain, case .block = decision {} else if isMain, let art = Tagesablauf.ruht(url) {
            Tagesablauf.seitenName = ""
            showBlocked(.ruht(art), url: url)
            return .cancel
        }
        switch decision {
        case .block:
            let own = DomainFilter.hostMatches(DomainFilter.cleanHost(url), store.settings.blocklist)
            if isMain { showBlocked(own ? .own : .address(url.host ?? url.absoluteString), host: url.host ?? "", url: url) }
            return .cancel
        case .redirect(let safe):
            if isMain {
                webView.load(URLRequest(url: safe))
                return .cancel
            }
            return .allow
        case .allow:
            if isMain, Kinder.shared.istNoch(url) { showBlocked(.noch, url: url); return .cancel }
            if isMain, let r = dienstZiel(url) {
                if case .redirect(let z) = r { webView.load(URLRequest(url: z)) } else if case .block(let art) = r { showBlocked(.dienst(art), host: url.host ?? "", url: url) }
                return .cancel
            }
            if isMain, Atempause.noetig(url, von: seiten.first { $0.ansicht === webView }?.geladen) { showBlocked(.atem); return .cancel }
            if isMain { blocked = nil; Werbeblocker.shared.anwenden(url) }
            // „+2“ verhindert, dass Links in fremden Apps (z. B. YouTube-App) und damit am Filter vorbei aufgehen.
            // Der Wert steht nicht in Apples Anleitung (Regel 2.5.1). Geprüft am 23.12.2026: Firefox und DuckDuckGo nutzen im
            // App Store genau dieselbe Zeile. Der dokumentierte Weg (abbrechen und selbst laden) verliert bei Anmeldefenstern die
            // Verbindung zur Seite und schickt fremden Links strenge Cookies mit. Kennt iOS den Wert nicht, gilt .allow.
            // Einzige erlaubte Ausnahme in mac-app/test/iphone-paket-test.js.
            return WKNavigationActionPolicy(rawValue: WKNavigationActionPolicy.allow.rawValue + 2) ?? .allow
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse) async -> WKNavigationResponsePolicy {
        let mime = navigationResponse.response.mimeType?.lowercased() ?? ""
        let s = store.settings
        // Eine Video- oder Bilddatei direkt geöffnet: würde am Filter vorbei abgespielt.
        if navigationResponse.isForMainFrame, s.enabled, s.videoFilter,
           mime.hasPrefix("video/") || mime == "application/vnd.apple.mpegurl" || mime == "application/x-mpegurl" {
            if let h = imHintergrund(webView) { zuruecklegen(h, navigationResponse.response.url); return .cancel }
            showBlocked(.media)
            return .cancel
        }
        if !navigationResponse.canShowMIMEType { return .download }
        return .allow
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
        download.delegate = self
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if imHintergrund(webView) != nil { return nil }
        // Anmeldefenster (window.open mit Grösse, z. B. «Mit Google anmelden»): als eigenes Fenster über dem Browser,
        // damit die Seite die Antwort bekommt. Gleiche Einstellungen, also gleicher Filter, Bild- und Textprüfung.
        let s = store.settings
        let gesperrt = s.enabled && Evening.active(s) || FocusTimes.inSchlaf()
        // Auch window.open ohne Grösse (Zahlung, 3-D Secure, Bank-Dokumente): sonst ersetzt das Fenster die Seite, von der
        // es kam, und die Seite findet nicht zurück (20.12.). Nur Links mit target=_blank öffnen weiter im gleichen Tab.
        let ausSkript = navigationAction.navigationType == .other
        if navigationAction.targetFrame == nil, !gesperrt, let offen = popup, webView !== offen, ausSkript || windowFeatures.width != nil {
            // Schon ein Fenster offen: das neue dort zeigen statt in der Hauptseite
            offen.load(navigationAction.request)
            return nil
        }
        if navigationAction.targetFrame == nil, popup == nil, !gesperrt,
           ausSkript || windowFeatures.width != nil || windowFeatures.height != nil {
            let pw = LumenWebView(frame: .zero, configuration: configuration)
            pw.navigationDelegate = self
            pw.uiDelegate = self
            pw.allowsLinkPreview = false
            popup = pw
            return pw
        }
        // Links mit target=_blank: eigene Seite, die alte bleibt offen (23.12.). Formulare und Links aus dem Anmeldefenster laden, wo sie sind.
        guard navigationAction.targetFrame == nil else { return nil }
        if webView === popup || navigationAction.request.httpMethod?.uppercased() != "GET" || !["http", "https"].contains(navigationAction.request.url?.scheme?.lowercased() ?? "") {
            webView.load(navigationAction.request)
        } else {
            let s = BrowserSeite(); s.von = aktivId
            wechseln(s, nach: true)
            hasPage = true
            self.webView.load(navigationAction.request)
        }
        return nil
    }

    func webViewDidClose(_ webView: WKWebView) {
        if webView === popup { popupSchliessen() }
    }

    func popupSchliessen() {
        guard let offen = popup else { return }
        offen.stopLoading()
        popup = nil
        Werbeblocker.shared.anwenden(aktiv.url)
    }

    private var appFrage = Date.distantPast
    /// Wie am Mac (main.js appLinkOeffnen): Rückwege nach einer Anmeldung gehen direkt, alles andere nur kurz nach
    /// einem Tippen auf die Seite und nach der Rückfrage «Andere App öffnen?».
    private func andereApp(_ url: URL, _ scheme: String, von host: String) async {
        guard Self.appRueckweg(scheme) else { return }
        if !Self.appDirekt(scheme) {
            let jetzt = Date()
            guard jetzt.timeIntervalSince(LumenWebView.zuletztBeruehrt) < 5, jetzt.timeIntervalSince(appFrage) > 4 else { return }
            appFrage = jetzt
            let seite = host.replacingOccurrences(of: "^www\\.", with: "", options: .regularExpression)
            let von = seite.isEmpty ? "" : seite + ": "
            var titel = I18n.t("Andere App öffnen?"), knopf = I18n.t("Öffnen")
            var text = von + I18n.t("Diese Seite möchte eine andere App öffnen") + " (" + String(scheme.prefix(40)) + ":)."
            if let art = Self.kontaktLink(url, scheme) {
                switch art {
                case .anruf: titel = I18n.t("Diese Nummer anrufen?"); knopf = I18n.t("Anrufen")
                case .nachricht: titel = I18n.t("Eine Nachricht schreiben?")
                case .facetime: titel = I18n.t("Mit FaceTime anrufen?"); knopf = I18n.t("Anrufen")
                case .karten: titel = I18n.t("In der Karten-App öffnen?")
                }
                let ziel = art == .karten ? "" : Self.kontaktZiel(url)
                text = von + ziel
                if ziel.isEmpty { text = seite }
            }
            let (i, _) = await frageZeigen(titel, text, knoepfe: [(I18n.t("Abbrechen"), .cancel), (knopf, .default)])
            appFrage = Date()
            guard i == 1 else { return }
        }
        _ = await UIApplication.shared.open(url)
    }
    /// Gleiche Liste wie DIREKT in mac-app/lib/anmeldung.js
    static func appDirekt(_ scheme: String) -> Bool {
        scheme.range(of: "^(claude|claude-dev|msauth(\\.[a-z0-9.-]+)?|com\\.googleusercontent\\.apps\\.[a-z0-9.-]+|com\\.anthropic\\.[a-z0-9.-]+)$", options: .regularExpression) != nil
    }

    enum KontaktLink { case anruf, nachricht, facetime, karten }
    /// Telefonnummern, Nachrichten, FaceTime und Karten: gehen nach der Rückfrage auf (Apple-Regel 2.5.9)
    static func kontaktLink(_ url: URL, _ scheme: String) -> KontaktLink? {
        switch scheme {
        case "tel", "telprompt": return .anruf
        case "sms": return .nachricht
        case "facetime", "facetime-audio": return .facetime
        case "maps": return .karten
        default: return nil
        }
    }
    /// Nummer oder Adresse aus dem Link, damit man vor dem Tippen sieht, wohin er geht. Nur Zeichen, die dort vorkommen.
    static func kontaktZiel(_ url: URL) -> String {
        let teile = url.absoluteString.split(separator: ":", maxSplits: 1)
        guard teile.count == 2 else { return "" }
        let ziel = String(teile[1]).split(whereSeparator: { "?&;".contains($0) }).first.map(String.init) ?? ""
        let klar = ziel.removingPercentEncoding ?? ziel
        return String(klar.filter { $0.isASCII && ($0.isLetter || $0.isNumber || "+-.() @_*#".contains($0)) }.prefix(60))
    }

    /// Apps, die eine Webseite öffnen darf. Andere Browser, App Store und Systemteile bleiben zu.
    static func appRueckweg(_ scheme: String) -> Bool {
        let zu: Set<String> = ["http", "https", "file", "ftp", "javascript", "data", "blob", "about", "itms", "itmss", "itms-apps", "itms-appss", "itms-services",
            "apps", "app-settings", "app-prefs", "prefs", "shortcuts", "workflow", "x-web-search", "x-safari-http", "x-safari-https", "safari", "com-apple-safari", "googlechrome",
            "googlechromes", "firefox", "firefox-focus", "focus", "microsoft-edge", "microsoft-edge-http", "microsoft-edge-https", "opera",
            "opera-http", "opera-https", "brave", "vivaldi", "duckduckgo", "ddgquickhaptic", "arc", "orion", "onionbrowser", "tor",
            "yandexbrowser", "ucbrowser", "puffin", "dolphin", "kiwi", "music", "youtube", "vnd.youtube", "instagram", "tiktok",
            "snssdk1233", "snssdk1128", "twitter", "fb", "spotify", "netflix", "nflx"]
        guard scheme.count >= 2, scheme.count <= 64, scheme.range(of: "^[a-z][a-z0-9+.-]*$", options: .regularExpression) != nil else { return false }
        if zu.contains(scheme) { return false }
        for p in ["x-safari", "safari", "chrome", "firefox", "edge", "opera", "brave", "vivaldi"] where scheme.hasPrefix(p) { return false }
        return true
    }

    // MARK: Wie in Safari (20.12.): Rückfragen der Seite, Fehlerseite, Suchen, HTTP-Anmeldung

    /// «Auf der Seite suchen»: Suchleiste von iOS über der Tastatur
    func suchen() {
        guard hasPage, blocked == nil else { return }
        webView.findInteraction?.presentFindNavigator(showingReplace: false)
    }

    private func frageZeigen(_ titel: String, _ text: String, knoepfe: [(String, UIAlertAction.Style)], feld: String? = nil) async -> (Int, String) {
        guard let oben = lumenOben() else { return (knoepfe.count - 1, "") }
        return await withCheckedContinuation { (fertig: CheckedContinuation<(Int, String), Never>) in
            let a = UIAlertController(title: titel.isEmpty ? nil : titel, message: String(text.prefix(1200)), preferredStyle: .alert)
            if let feld { a.addTextField { $0.text = feld } }
            for (i, k) in knoepfe.enumerated() {
                a.addAction(UIAlertAction(title: k.0, style: k.1) { _ in fertig.resume(returning: (i, a.textFields?.first?.text ?? "")) })
            }
            oben.present(a, animated: true)
        }
    }
    private func seitenName(_ frame: WKFrameInfo) -> String { frame.request.url?.host ?? webView.url?.host ?? "" }

    // Ohne diese Fenster taten Knöpfe wie «Wirklich löschen?» auf Webseiten nichts
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async {
        if imHintergrund(webView) != nil { return }   // Rückfragen stellt nur die Seite, die man sieht
        _ = await frageZeigen(seitenName(frame), message, knoepfe: [("OK", .default)])
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async -> Bool {
        if imHintergrund(webView) != nil { return false }
        let (i, _) = await frageZeigen(seitenName(frame), message, knoepfe: [(I18n.t("Abbrechen"), .cancel), ("OK", .default)])
        return i == 1
    }
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo) async -> String? {
        if imHintergrund(webView) != nil { return nil }
        let (i, text) = await frageZeigen(seitenName(frame), prompt, knoepfe: [(I18n.t("Abbrechen"), .cancel), ("OK", .default)], feld: defaultText ?? "")
        return i == 1 ? text : nil
    }

    // Router und Firmenseiten: Benutzername und Passwort im kleinen Fenster (nichts wird gespeichert)
    func webView(_ webView: WKWebView, respondTo challenge: URLAuthenticationChallenge) async -> (URLSession.AuthChallengeDisposition, URLCredential?) {
        let m = challenge.protectionSpace.authenticationMethod
        guard imHintergrund(webView) == nil, [NSURLAuthenticationMethodHTTPBasic, NSURLAuthenticationMethodHTTPDigest, NSURLAuthenticationMethodNTLM].contains(m),
              !challenge.protectionSpace.isProxy(), challenge.previousFailureCount < 3, let oben = lumenOben() else { return (.performDefaultHandling, nil) }
        let host = challenge.protectionSpace.host
        let realm = challenge.protectionSpace.realm ?? ""
        var text = I18n.t("{0} verlangt einen Benutzernamen und ein Passwort.", host) + (realm.isEmpty ? "" : " «\(realm.prefix(80))»")
        if challenge.protectionSpace.protocol == "http" { text += "\n\n" + I18n.t("Achtung: Die Verbindung zu dieser Seite ist nicht verschlüsselt.") }
        return await withCheckedContinuation { (fertig: CheckedContinuation<(URLSession.AuthChallengeDisposition, URLCredential?), Never>) in
            let a = UIAlertController(title: I18n.t("Anmelden"), message: text, preferredStyle: .alert)
            a.addTextField { $0.placeholder = I18n.t("Benutzername"); $0.textContentType = .username; $0.autocapitalizationType = .none }
            a.addTextField { $0.placeholder = I18n.t("Passwort"); $0.isSecureTextEntry = true; $0.textContentType = .password }
            a.addAction(UIAlertAction(title: I18n.t("Abbrechen"), style: .cancel) { _ in fertig.resume(returning: (.cancelAuthenticationChallenge, nil)) })
            a.addAction(UIAlertAction(title: I18n.t("Anmelden"), style: .default) { _ in
                let n = a.textFields?[0].text ?? "", p = a.textFields?[1].text ?? ""
                fertig.resume(returning: (.useCredential, URLCredential(user: n, password: p, persistence: .forSession)))
            })
            oben.present(a, animated: true)
        }
    }

    // Fehlerseite statt leerer Seite (kein Internet, falsche Adresse, Zertifikat), wie am Mac (ui/fehler.js)
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { fehlerSeite(webView, error) }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { fehlerSeite(webView, error) }
    private func fehlerSeite(_ wv: WKWebView, _ error: Error) {
        let e = error as NSError
        guard wv === webView, blocked == nil, e.domain == NSURLErrorDomain, e.code != NSURLErrorCancelled else { return }
        guard let ziel = (e.userInfo[NSURLErrorFailingURLErrorKey] as? URL) ?? wv.url, ["http", "https"].contains(ziel.scheme ?? "") else { return }
        let art: String
        switch e.code {
        case NSURLErrorNotConnectedToInternet, NSURLErrorDataNotAllowed, NSURLErrorInternationalRoamingOff: art = "offline"
        case NSURLErrorCannotFindHost, NSURLErrorDNSLookupFailed, NSURLErrorBadURL, NSURLErrorUnsupportedURL: art = "adresse"
        case NSURLErrorSecureConnectionFailed, NSURLErrorServerCertificateHasBadDate, NSURLErrorServerCertificateUntrusted,
             NSURLErrorServerCertificateHasUnknownRoot, NSURLErrorServerCertificateNotYetValid, NSURLErrorClientCertificateRejected: art = "zertifikat"
        case NSURLErrorTimedOut, NSURLErrorCannotConnectToHost, NSURLErrorNetworkConnectionLost: art = "verbindung"
        default: art = "andere"
        }
        let texte: [String: (String, String)] = [
            "offline": ("Keine Verbindung zum Internet", "Dieses Gerät ist gerade nicht mit dem Internet verbunden. Sobald die Verbindung wieder da ist, lädt Lumen die Seite von selbst."),
            "adresse": ("Diese Adresse gibt es nicht", "Lumen findet keine Webseite unter dieser Adresse. Vielleicht ist sie falsch geschrieben, oder die Seite gibt es nicht mehr."),
            "verbindung": ("Die Seite antwortet nicht", "Die Seite ist gerade nicht erreichbar. Oft ist sie nur kurz überlastet oder wird gewartet."),
            "zertifikat": ("Die Verbindung ist nicht sicher", "Lumen öffnet diese Seite nicht, weil ihre Sicherheitsbescheinigung nicht stimmt. Das kann ein Fehler der Seite sein oder ein Netz, das mitlesen will."),
            "andere": ("Diese Seite konnte nicht geladen werden", "Beim Laden ist ein Fehler passiert.")]
        let (titel, text) = texte[art] ?? texte["andere"]!
        func h(_ x: String) -> String { x.replacingOccurrences(of: "&", with: "&amp;").replacingOccurrences(of: "<", with: "&lt;").replacingOccurrences(of: ">", with: "&gt;").replacingOccurrences(of: "\"", with: "&quot;") }
        let zielJS = Self.jsString(ziel.absoluteString)
        let html = """
        <!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>\(h(I18n.t(titel)))</title>
        <style>:root{color-scheme:light dark}body{margin:0;font:17px -apple-system,system-ui,sans-serif;background:#fbf4e8;color:#26304f;display:flex;min-height:100vh;align-items:center}
        main{padding:28px}h1{font:600 26px/1.2 Georgia,serif;margin:0 0 12px}p{color:#5f574b;line-height:1.5}.adr{font-size:14px;color:#8a7f70;word-break:break-all}
        button{font:600 17px -apple-system,sans-serif;border:0;border-radius:12px;padding:12px 20px;background:#a8781f;color:#fff;margin:14px 10px 0 0}button.sec{background:#efe4d0;color:#26304f}
        @media (prefers-color-scheme:dark){body{background:#16181d;color:#ece7df}p{color:#c9c1b2}button.sec{background:#2a2e38;color:#ece7df}}</style></head>
        <body><main><h1>\(h(I18n.t(titel)))</h1><p>\(h(I18n.t(text)))</p><p class="adr">\(h(ziel.host ?? ""))</p>
        <button id="n">\(h(I18n.t("Nochmals versuchen")))</button>\(art == "offline" || art == "zertifikat" ? "<button class=\"sec\" id=\"w\">" + h(I18n.t("WLAN-Anmeldeseite öffnen")) + "</button>" : "")</main>
        <script>const u=\(zielJS);document.getElementById('n').onclick=()=>location.replace(u);const w=document.getElementById('w');if(w)w.onclick=()=>location.assign('http://captive.apple.com/');
        \(art == "offline" ? "addEventListener('online',()=>setTimeout(()=>location.replace(u),800));" : "")</script></body></html>
        """
        wv.loadSimulatedRequest(URLRequest(url: ziel), responseHTML: html)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if let h = imHintergrund(webView) { h.wartend = h.wartend ?? h.url; h.ansichtWeg(); return }
        if hasPage, blocked == nil { webView.reload() }
    }

    // MARK: Downloads – nur Dokumente; Bilder werden zuerst geprüft; Videos, Musik und Archive nicht.

    static let documentTypes: Set<String> = ["pdf", "txt", "rtf", "doc", "docx", "xls", "xlsx", "ppt", "pptx",
                                                     "odt", "ods", "odp", "pages", "numbers", "key", "epub", "csv", "ics", "vcf"]
    static let imageTypes: Set<String> = ["jpg", "jpeg", "png", "gif", "webp", "heic", "bmp", "tif", "tiff"]

    static var downloadsFolder: URL {
        let u = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Downloads", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String) async -> URL? {
        let ext = (suggestedFilename as NSString).pathExtension.lowercased()
        let mime = response.mimeType?.lowercased() ?? ""
        let isImage = Self.imageTypes.contains(ext) || mime.hasPrefix("image/")
        let isDoc = Self.documentTypes.contains(ext)
        let s = store.settings
        // Billette und Tickets (SBB, Flug, Konzert): an Wallet übergeben statt sperren (20.12.)
        if ext == "pkpass" || mime == "application/vnd.apple.pkpass" {
            let temp = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".pkpass")
            wallet[ObjectIdentifier(download)] = temp
            return temp
        }
        // PDF, Office, EPUB, iWork: erst prüfen (Bilder und Text darin), dann speichern
        if s.enabled, isDoc, ext == "pdf" || DokumentPruefung.zipTypen.contains(ext) {
            let temp = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + "." + ext)
            downloads[ObjectIdentifier(download)] = (temp, suggestedFilename, false)
            return temp
        }
        if !s.enabled || isDoc {
            return direktZiel(download, suggestedFilename)
        }
        if isImage {
            guard s.imageFilter else { return direktZiel(download, suggestedFilename) }
            let temp = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + "." + (ext.isEmpty ? "img" : ext))
            downloads[ObjectIdentifier(download)] = (temp, suggestedFilename, true)
            return temp
        }
        if !s.blockMediaDownloads {
            return direktZiel(download, suggestedFilename)
        }
        showToast("Dieser Download ist gesperrt. Erlaubt sind Dokumente und geprüfte Bilder.")
        return nil
    }

    var laufendeZiele: Set<String> { Set(direkt.values.map(\.lastPathComponent)) }
    private func direktZiel(_ download: WKDownload, _ name: String) -> URL? {
        let u = uniqueDestination(Self.downloadsFolder, name)
        if let u { direkt[ObjectIdentifier(download)] = u }
        return u
    }

    /// «Speichern unter»: erst nach der Prüfung, die Datei liegt dann schon in Lumen › Downloads
    func gesichertZeigen(_ url: URL) {
        gesichert = url
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: 8_000_000_000)
            if self.gesichert == url { self.gesichert = nil }
        }
    }
    func inDateienSichern() {
        guard let u = gesichert, FileManager.default.fileExists(atPath: u.path) else { gesichert = nil; return }
        gesichert = nil
        Task { @MainActor in _ = await FilePicker.export(u) }
    }

    // MARK: Ton dieser Seite
    static let stummJs = """
    (() => { const an = !!window.__lumenStumm; const alle = () => document.querySelectorAll('video,audio').forEach(m => { m.muted = an; });
      alle(); if (!window.__lumenStummBeob) { window.__lumenStummBeob = 1; document.addEventListener('play', e => { if (window.__lumenStumm && e.target && 'muted' in e.target) e.target.muted = true; }, true); } })()
    """
    func tonUmschalten() {
        stumm.toggle()
        tonAnwenden()
    }
    private func tonAnwenden() {
        webView.evaluateJavaScript("window.__lumenStumm = \(stumm ? "true" : "false");" + Self.stummJs, in: nil, in: .page) { _ in }
    }

    func downloadDidFinish(_ download: WKDownload) {
        if let u = direkt.removeValue(forKey: ObjectIdentifier(download)) { gesichertZeigen(u) }
        if let temp = wallet.removeValue(forKey: ObjectIdentifier(download)) {
            Task { @MainActor in await walletZeigen(temp) }
            return
        }
        guard let info = downloads.removeValue(forKey: ObjectIdentifier(download)) else {
            showToast("Download gespeichert (Dateien-App › Lumen › Downloads).")
            return
        }
        if !info.isImage {
            Task { @MainActor in
                showToast("Lumen prüft das Dokument …")
                let ext = (info.name as NSString).pathExtension.lowercased()
                let strict = store.settings.strict
                let r = await DokumentPruefung.pruefen(info.temp, ext: ext, strict: strict)
                if r == .ok || (r == .unlesbar && !strict), let dest = uniqueDestination(Self.downloadsFolder, info.name) {
                    try? FileManager.default.moveItem(at: info.temp, to: dest)
                    showToast("Dokument geprüft und gespeichert (Dateien-App › Lumen › Downloads).")
                    gesichertZeigen(dest)
                } else {
                    try? FileManager.default.removeItem(at: info.temp)
                    if r == .bild { store.stats.images += 1; Report.count("images") }
                    showToast(r == .unlesbar ? "Dieses Dokument konnte nicht geprüft werden und wurde nicht gespeichert."
                                             : "Dieses Dokument enthält unpassende Inhalte und wurde nicht gespeichert.")
                }
            }
            return
        }
        Task { @MainActor in
            let ok = await Classifier.shared.isImageFileOK(info.temp, strict: store.settings.strict)
            if ok, let dest = uniqueDestination(Self.downloadsFolder, info.name) {
                try? FileManager.default.moveItem(at: info.temp, to: dest)
                showToast("Bild geprüft und gespeichert.")
                gesichertZeigen(dest)
            } else {
                try? FileManager.default.removeItem(at: info.temp)
                store.stats.images += 1
                Report.count("images")
                showToast("Dieses Bild wurde nicht gespeichert.")
            }
        }
    }

    /// Ticket mit Apples eigenem Fenster «Zu Wallet hinzufügen» zeigen; das Symbol des Tickets wird vorher geprüft
    private func walletZeigen(_ datei: URL) async {
        defer { try? FileManager.default.removeItem(at: datei) }
        guard let daten = try? Data(contentsOf: datei), let pass = try? PKPass(data: daten),
              let vc = PKAddPassesViewController(pass: pass), let oben = lumenOben() else {
            showToast("Dieses Ticket konnte nicht geöffnet werden.")
            return
        }
        if store.settings.enabled, store.settings.imageFilter, let png = pass.icon.pngData() {
            let r = await Classifier.shared.classify(src: "", dataUrl: "data:image/png;base64," + png.base64EncodedString())
            if let sc = r["scores"] as? [String: Double], (sc["porn"] ?? 0) + (sc["hentai"] ?? 0) >= 0.5 {
                showToast("Dieses Ticket wurde nicht geöffnet.")
                return
            }
        }
        oben.present(vc, animated: true)
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        if let temp = wallet.removeValue(forKey: ObjectIdentifier(download)) { try? FileManager.default.removeItem(at: temp) }
        direkt.removeValue(forKey: ObjectIdentifier(download))
        if let info = downloads.removeValue(forKey: ObjectIdentifier(download)) {
            try? FileManager.default.removeItem(at: info.temp)
        }
    }

    func uniqueDestination(_ folder: URL, _ name: String) -> URL? {
        let safe = name.replacingOccurrences(of: "/", with: "-")
        var url = folder.appendingPathComponent(safe.isEmpty ? "Download" : safe)
        let base = url.deletingPathExtension().lastPathComponent, ext = url.pathExtension
        var n = 2
        while FileManager.default.fileExists(atPath: url.path) {
            url = folder.appendingPathComponent(ext.isEmpty ? "\(base) \(n)" : "\(base) \(n).\(ext)")
            n += 1
        }
        return url
    }
}

/// Zeigt den Browser in SwiftUI an.
/// Zurück und vor innerhalb einer Website wischt WebKit selbst (vom Rand, wie Safari). Hier nur, was dort fehlt:
/// Auf der ersten Seite führt das Wischen vom linken Rand zur Browser-Startseite. Nur vom Rand, damit Web-Apps
/// wie WhatsApp und Karten ihre eigenen Wischbewegungen behalten.
@MainActor
final class RandWischen: NSObject, UIGestureRecognizerDelegate {
    private weak var model: BrowserModel?
    init(_ model: BrowserModel) { self.model = model }

    func anbringen(_ view: UIView) {
        let g = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(ziehen(_:)))
        g.edges = .left
        g.delegate = self
        view.addGestureRecognizer(g)
    }

    func gestureRecognizerShouldBegin(_ g: UIGestureRecognizer) -> Bool {
        guard let m = model else { return false }
        return m.hasPage && m.blocked == nil && !m.webView.canGoBack
    }
    func gestureRecognizer(_ g: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }

    @objc private func ziehen(_ g: UIScreenEdgePanGestureRecognizer) {
        guard let m = model, let flaeche = g.view?.window else { return }
        let weg = max(0, g.translation(in: flaeche).x), breite = flaeche.bounds.width
        switch g.state {
        case .began, .changed: m.gezogen = weg
        case .ended where weg > breite * 0.35 || g.velocity(in: flaeche).x > 700:
            withAnimation(.easeOut(duration: 0.2)) { m.gezogen = breite }
            Task { @MainActor in
                try? await Task.sleep(nanoseconds: 210_000_000)
                m.anfang()
                m.gezogen = 0
            }
        default: withAnimation(.easeOut(duration: 0.2)) { m.gezogen = 0 }
        }
    }
}

struct WebViewContainer: UIViewRepresentable {
    @ObservedObject var model: BrowserModel
    func makeUIView(context: Context) -> WKWebView { model.webView }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

// MARK: Bildschirmprüfung (Grundschutz, wie am Mac, 21.12.)
// Alle 2 Sekunden den sichtbaren Bereich prüfen, wenn er sich geändert hat: als Ganzes und in vier Teilen (iPad: mehr, siehe Pruefraster).
// So fallen auch Bilder auf, die eine Seite über Umwege zeigt (Canvas, WebGL, CSS). Alles bleibt auf dem iPhone.
extension BrowserModel {
    static func bpUrteil(_ r: [String: Any], nurEindeutig: Bool) -> Bool {
        guard r["ok"] as? Bool == true, let sc = r["scores"] as? [String: Any] else { return false }
        func v(_ k: String) -> Double { (sc[k] as? NSNumber)?.doubleValue ?? 0 }
        let ex = v("porn") + v("hentai")
        if nurEindeutig { return ex >= 0.6 }   // Messenger: ein Ferienfoto verdeckt nicht den ganzen Chat
        return ex >= 0.6 || v("sexy") >= 0.8 || ex + v("sexy") >= 0.9
    }
    private func bpAufnahme() async -> UIImage? {
        await withCheckedContinuation { (k: CheckedContinuation<UIImage?, Never>) in
            let c = WKSnapshotConfiguration(); c.snapshotWidth = NSNumber(value: Pruefraster.bildbreite(webView.bounds.width))
            webView.takeSnapshot(with: c) { img, _ in k.resume(returning: img) }
        }
    }
    private static func bpSignatur(_ img: UIImage) -> [UInt8] {
        let f = UIGraphicsImageRendererFormat(); f.scale = 1
        let klein = UIGraphicsImageRenderer(size: CGSize(width: 16, height: 16), format: f).image { _ in img.draw(in: CGRect(x: 0, y: 0, width: 16, height: 16)) }
        return Array((klein.jpegData(compressionQuality: 0.5) ?? Data()).prefix(4096))
    }
    /// Steckt hinter dem Treffer wirklich ein Bild? (25.12., wie bpBildDabei am Mac) Eindeutiges zählt immer. Bei «aufreizend» braucht es
    /// ein Bild, und ist es im Ausschnitt nur klein, entscheidet das Bild allein, nach der strengen Schwelle.
    private func bpBildDabei(_ teil: UIImage, _ r: [String: Any]) async -> Bool {
        func werte(_ r: [String: Any]) -> (ex: Double, sexy: Double)? {
            guard r["ok"] as? Bool == true, let sc = r["scores"] as? [String: Any] else { return nil }
            func v(_ k: String) -> Double { (sc[k] as? NSNumber)?.doubleValue ?? 0 }
            return (v("porn") + v("hentai"), v("sexy"))
        }
        guard let w = werte(r), w.ex < 0.6, let cg = teil.cgImage else { return true }
        let f = await Task.detached(priority: .userInitiated) { Bildflaeche.suchen(cg) }.value
        if f.anteil < Bildflaeche.ohneBild { return false }
        if f.anteil >= Bildflaeche.wenigBild { return true }
        for o in f.stellen {
            guard let bild = cg.cropping(to: o), let jpg = Classifier.shrink(UIImage(cgImage: bild)) else { return true }
            let e = await Classifier.shared.classify(src: "bildschirm", dataUrl: "data:image/jpeg;base64," + jpg.base64EncodedString())
            guard let n = werte(e), n.ex < 0.3, n.sexy < 0.45 else { return true }   // nicht geprüft: im Zweifel verdecken
        }
        return false
    }
    /// Nur Teile prüfen, die sich seit dem letzten Urteil geändert haben (22.12., Akku, wie am Mac). Ändert sich ein Viertel, wird auch
    /// das ganze Bild nochmals geprüft. Gemerkt wird nur, was wirklich geprüft und unauffällig war.
    private func bpKacheln(_ img: UIImage, alle: Bool = false) async -> Bool {
        guard let cg = img.cgImage, cg.width > 50, cg.height > 50 else { return false }
        let teile = Pruefraster.teile(breite: cg.width, hoehe: cg.height, seite: webView.bounds.size)
        let stuecke = teile.map { t in cg.cropping(to: t).map { UIImage(cgImage: $0) } }
        let finger = stuecke.map { $0.map(Self.bpSignatur) ?? [] }
        let url = webView.url
        var sauber = !alle && bpSig.count == teile.count ? bpSig : Array(repeating: [], count: teile.count)
        var neu = finger.indices.map { finger[$0].isEmpty || finger[$0] != sauber[$0] }
        if neu.contains(true) { neu[0] = true }
        for i in teile.indices where neu[i] {
            sauber[i] = []
            guard let teil = stuecke[i], let jpg = Classifier.shrink(teil) else { continue }
            let r = await Classifier.shared.classify(src: "bildschirm", dataUrl: "data:image/jpeg;base64," + jpg.base64EncodedString())
            if Self.bpUrteil(r, nurEindeutig: messengerOffen(url)), await bpBildDabei(teil, r) { return true }
            if r["ok"] as? Bool == true { sauber[i] = finger[i] }
        }
        if webView.url == url, !webView.isLoading { bpSig = sauber }
        return false
    }
    func bildschirmPruefen() async {
        let s = store.settings
        guard !bpLaeuft, s.enabled, s.imageFilter, s.bildschirmPruefung, blocked == nil, !webView.isLoading,
              UIApplication.shared.applicationState == .active, webView.window != nil,
              let url = webView.url, let scheme = url.scheme, scheme == "http" || scheme == "https",
              !DomainFilter.eigeneSeite(url), !DomainFilter.hostMatches(DomainFilter.cleanHost(url), effectiveSettings().allowlist), bpSeite != url else { return }
        // YouTube-Video: Der Videofilter prüft jedes laufende Bild selbst, samt Titel und Kanal; ein einziger Fehlalarm hier
        // verwischte sonst die ganze Seite (22.12., wie am Mac)
        if s.videoFilter, url.path == "/watch", DomainFilter.hostMatches(DomainFilter.cleanHost(url), ["youtube.com"]) { return }
        bpLaeuft = true
        defer { bpLaeuft = false }
        guard let bild = await bpAufnahme() else { return }
        guard await bpKacheln(bild) else { return }
        try? await Task.sleep(nanoseconds: 400_000_000)
        guard webView.url == url, let zweit = await bpAufnahme(), await bpKacheln(zweit, alle: true) else { return }
        bpSeite = url
        let text = Self.jsString("Lumen hat auf dieser Seite unpassende Bilder erkannt und sie verwischt.")
        let zurueck = Self.jsString("Zurück")
        _ = try? await webView.evaluateJavaScript("""
        (() => { if (document.getElementById('lumen-bp')) return; const st = document.createElement('style');
          st.textContent = 'html body > *:not(#lumen-bp){filter:blur(40px) grayscale(1)!important;pointer-events:none!important}';
          (document.head || document.documentElement).append(st);
          const d = document.createElement('div'); d.id = 'lumen-bp';
          d.style.cssText = 'position:fixed;z-index:2147483647;left:50%;top:40%;transform:translate(-50%,-50%);width:80%;max-width:420px;background:#fbf4e8;color:#26304f;font:16px/1.45 -apple-system,system-ui,sans-serif;padding:22px 24px;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.25);text-align:center';
          d.textContent = \(text);
          const b = document.createElement('button'); b.textContent = \(zurueck);
          b.style.cssText = 'display:block;margin:14px auto 0;border:0;border-radius:10px;padding:10px 24px;background:#a8781f;color:#fff;font:inherit';
          b.onclick = () => history.length > 1 ? history.back() : location.replace('about:blank'); d.append(b); (document.body || document.documentElement).append(d); })(); true
        """)
        store.stats.images += 1
        Report.count("images")
    }
}
