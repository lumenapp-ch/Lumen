import Foundation
import SwiftUI
import UIKit

// Notfall-Knopf und Fokus-Wächter – gleiche Regeln wie am Mac (main.js, Lumen 0.9).
// Notfall: Browser 12 Minuten gesperrt, Gedanken und Auslöser gehen ins Tagebuch.
// Fokus: nach 15 Minuten auf Nachrichten, YouTube, sozialen Medien oder Shopping drei Fragen.

@MainActor
final class Guard: ObservableObject {
    static let shared = Guard()

    @Published private(set) var mode: String?        // nil | "sos" | "focus"
    private var focusKind: String?
    private var extra: [String: Any] = [:]
    private var browse = 0, kurz = 0, away = 0
    private var nachsehen: Task<Void, Never>?

    private var timer: Timer?

    lazy var page = PageModel(start: "ueberlagerung.html")

    static let distractSites = ["srf.ch", "20min.ch", "blick.ch", "watson.ch", "nzz.ch", "tagesanzeiger.ch", "bazonline.ch", "luzernerzeitung.ch", "aargauerzeitung.ch", "nau.ch", "cash.ch",
        "spiegel.de", "bild.de", "welt.de", "n-tv.de", "tagesschau.de", "zdf.de", "faz.net", "sueddeutsche.de", "focus.de", "t-online.de", "stern.de", "zeit.de", "orf.at", "krone.at",
        "cnn.com", "bbc.com", "bbc.co.uk", "nytimes.com", "theguardian.com", "foxnews.com", "reuters.com", "apnews.com", "aljazeera.com", "news.google.com", "msn.com",
        "youtube.com", "reddit.com", "instagram.com", "facebook.com", "tiktok.com", "x.com", "twitter.com", "threads.net", "9gag.com", "twitch.tv", "pinterest.com", "tumblr.com", "vimeo.com", "dailymotion.com",
        "amazon.de", "amazon.com", "galaxus.ch", "digitec.ch", "zalando.ch", "aliexpress.com", "temu.com", "wish.com", "ricardo.ch", "tutti.ch", "ebay.de", "ebay.ch", "anibis.ch",
        "transfermarkt.de", "transfermarkt.ch", "kicker.de", "sport1.de", "ran.de"]
    // Kirchliches zählt nie als Ablenkung
    static let churchSites = ["vaticannews.va", "vatican.va", "catholon.com", "kath.ch", "katholisch.de", "domradio.de", "kath.net", "catholicnewsagency.com", "ewtn.de", "ewtn.com",
        "die-tagespost.de", "kirche-in-not.ch", "kirche-in-not.de", "petrusbruderschaft.de", "fssp.org", "pius.info", "bistum-chur.ch", "bistum-basel.ch", "bistum-stgallen.ch",
        "kathpedia.com", "erzabtei-beuron.de", "stundenbuch.katholisch.de", "bibleserver.com", "radiovaticana.va", "opusdei.org", "kirchenzeitung.ch", "livenet.ch", "adoremus.ch"]
    static let churchWords = try! NSRegularExpression(pattern:
        "\\b(messe|heilige messe|hl\\. messe|rosenkranz|predigt|katechese|katechismus|heilige[rn]?|gebet|beten|papst|kirche|kirchlich|evangelium|bibel|jesus|christus|maria|gottesdienst|anbetung|beichte|eucharistie|liturgie|vatikan|bischof|priester|kloster|novene|vesper|laudes|lobpreis|glaube|catholic|katholisch|rosary|sermon|homily|mass)\\b",
        options: [.caseInsensitive])

    private init() {
        // Ein laufender Notfall bleibt auch nach einem Neustart bestehen.
        if Diary.shared.sosActive { mode = "sos" }
        timer = Timer.scheduledTimer(withTimeInterval: 15, repeats: true) { _ in
            Task { @MainActor in Guard.shared.tick() }
        }
    }

    /// Erzeugt den Wächter beim App-Start.
    func start() {
        Risk.scheduleWarnings()
        Sync.soon(after: 8)
        Abgleich.bald(6)
        FocusTimes.scheduleNotifications()
        TimerTool.start()
        Tasks.scheduleReminders()
    }

    // MARK: Anzeige

    private func payload() -> [String: Any]? {
        guard let mode else { return nil }
        var p = Diary.shared.focusInfo()
        p["mode"] = mode
        p["kind"] = focusKind.map { $0 as Any } ?? NSNull()
        p["until"] = Diary.shared.sosUntil
        for (k, v) in Diary.shared.sosState() where k != "until" { p[k] = v }
        for (k, v) in extra { p[k] = v }
        return p
    }

    private func open(_ newMode: String, extra: [String: Any] = [:]) {
        if mode == "focus" && newMode == "sos" { return }   // Fokus-Fragen zuerst beantworten
        mode = newMode
        self.extra = extra
        BrowserModel.shared.webView.pauseAllMediaPlayback(completionHandler: nil)
        page.emit("overlay", payload())
    }

    private func close() {
        mode = nil
        focusKind = nil
        extra = [:]
        page.emit("overlay", ["mode": NSNull()])
    }

    // MARK: Notfall

    func startSos(vonSelbst: Bool = false) {
        if AppStore.shared.settings.modus == "glaube" { return }   // wie Mac: im Glaubens-Modus kein Notfall
        Versuche.leeren()
        Diary.shared.startSos(vonSelbst: vonSelbst)
        Diary.shared.changed()
        Risk.scheduleWarnings()
        if mode == "focus" { focusKind = nil; mode = nil }
        open("sos")
        Navigation.shared.browserZeigen()
    }

    // MARK: Nachrichten aus der Notfall- und Fokus-Seite

    func handleUI(_ cmd: String, _ arg: Any?) -> Any? {
        switch cmd {
        case "state":
            let ov: Any = payload().map { $0 as Any } ?? NSNull()
            return ["overlay": ov, "bookmarks": [Any]()] as [String: Any]
        case "sos":
            startSos()
        case "sosWon":
            if mode == "sos", Diary.shared.sosWon() { close() }
        case "sosEnde":   // nach der Pause von selbst: «Für heute genug» oder «Weiter mit Lumen»
            guard mode == "sos", !Diary.shared.sosActive else { break }
            close()
            if arg as? String == "genug" {
                BrowserModel.shared.goHome()
                Navigation.shared.closePages()
                Navigation.shared.tab = .start
            }
        case "sosNote":
            return Diary.shared.sosNote(arg)
        case "closeOverlay":
            if mode == "sos" && !Diary.shared.sosActive { close() }
        case "openDiary":
            Navigation.shared.closePages()
            Navigation.shared.openJournal()
        case "openStatus":
            Navigation.shared.showHelp = false
            Navigation.shared.showStatus = true
        case "move":
            return Diary.shared.noteMove(arg)
        case "openKarte":
            Navigation.shared.closePages()
            Navigation.shared.showKarte = true
        case "sosAnlauf":   // Notfall: mit echten Menschen reden ist ein guter Ausweg
            if mode == "sos" && !Diary.shared.sosActive { close() }
            Navigation.shared.openSeite("anlaufstellen")
        case "openWarum":
            Navigation.shared.showWarum = true
        case "home":
            Navigation.shared.closePages()
            Navigation.shared.tab = .start
        case "seite":
            Navigation.shared.openSeite(arg as? String ?? "")
        case "openLink":
            if let u = arg as? String, u.hasPrefix("https://") || u.hasPrefix("http://") { Navigation.shared.closePages(); Navigation.shared.openInBrowser(u) }
        case "openDatenschutz":
            Navigation.shared.openSeite("datenschutz")
        case "openLizenzen":
            Navigation.shared.openSeite("lizenzen")
        case "openHelp":
            Navigation.shared.openSeite("hilfe")
        case "openLook":
            Navigation.shared.openSeite("darstellung")
        case "einfuehrungOeffne":
            // Schritte der Einführung (Mac 1.72)
            switch arg as? String ?? "" {
            case "suche": Navigation.shared.closePages(); Navigation.shared.tab = .more
            case "hintergrund": Navigation.shared.openSeite("darstellung")
            case "begleiter": Navigation.shared.openSeite("settings")
            case "status": Navigation.shared.openSeite("status")
            case "verstehen": Navigation.shared.openSeite("verstehen")
            case "haus": Navigation.shared.openSeite("haus")
            case let k where ["webapp-neu", "werkzeuge"].contains(k): Navigation.shared.openSeite(k)
            case let k where ["patron", "tagebuch"].contains(k): Navigation.shared.openSeite(k)
            default: break
            }
            if arg as? String != "suche" { Navigation.shared.hinterEinfuehrung() }   // «Zurück» führt wieder zur Einführung, wie am Mac
        case "closePage", "closeToBrowser":
            Navigation.shared.closePages()
        case "focusDone":
            guard mode == "focus" else { break }
            Diary.shared.log { d in
                var list = d["fokus"] as? [[String: Any]] ?? []
                list.append(["zeit": Diary.timeNow(), "art": "long"])
                d["fokus"] = list
            }
            Diary.shared.changed()
            browse = 0
            kurz = 0
            if arg as? String != "weiter" { BrowserModel.shared.goHome() }
            close()
        default:
            break
        }
        return true
    }

    // MARK: Fokus-Wächter (alle 15 Sekunden)

    private static func hostIn(_ host: String, _ list: [String]) -> Bool {
        let h = host.hasPrefix("www.") ? String(host.dropFirst(4)) : host
        return list.contains { h == $0 || h.hasSuffix("." + $0) }
    }

    /// Zeit im Browser und auf Ablenkungsseiten pro Tag (ohne Adressen), wie am Mac.
    private func countUsage(_ s: FilterSettings, _ b: BrowserModel) {
        let url = b.url
        guard mode == nil, UIApplication.shared.applicationState == .active, Navigation.shared.tab == .browser,
              b.hasPage, b.blocked == nil, url?.scheme == "http" || url?.scheme == "https" else {
            Diary.shared.flushUsage()
            return
        }
        let host = (url?.host ?? "").lowercased()
        let text = b.title
        let church = Self.hostIn(host, Self.churchSites)
            || Self.churchWords.firstMatch(in: text, range: NSRange(text.startIndex..., in: text)) != nil
        Diary.shared.addUsage(surf: 15, distract: !church && Self.hostIn(host, Self.distractSites + s.focusSites) ? 15 : 0)
    }

    /// Reels und Shorts: Zeit des Tages zählen, solange dort ein Video läuft, und danach schliessen
    private func kurzZeit(_ b: BrowserModel) {
        guard AppStore.shared.settings.enabled, UIApplication.shared.applicationState == .active, b.blocked == nil,
              let u = b.url?.absoluteString, let id = Dienste.kurzZaehlt(u) else { return }
        b.webView.evaluateJavaScript("[...document.querySelectorAll('video')].some(v => !v.paused && !v.ended)") { r, _ in
            guard r as? Bool == true else { return }
            Task { @MainActor in
                Dienste.kurzDazu(id, 15)
                if Dienste.kurzUm.contains(id) { BrowserModel.shared.dienstPruefen(BrowserModel.shared.url) }
            }
        }
    }

    private func tick() {
        Risk.tick()
        Report.tick()
        Meldung.tick()
        let s = AppStore.shared.settings
        let b = BrowserModel.shared
        countUsage(s, b)
        if !AppStore.shared.isUnlocked { AppStore.shared.finishChanges() }
        Sync.tick()
        Abgleich.tick()
        TimerTool.tick()
        kurzZeit(b)
        b.dienstPruefen(b.url)   // abgelaufene Freigaben (TikTok & Co.) schliessen
        guard s.enabled, s.focusGuard, mode == nil, AppStore.shared.setupDone else { return }
        let url = b.url
        let isWeb = url?.scheme == "http" || url?.scheme == "https"
        let watching = UIApplication.shared.applicationState == .active && Navigation.shared.tab == .browser
            && b.hasPage && b.blocked == nil && isWeb
        if !watching {
            away += 15
            if away >= 10 * 60 { browse = 0; kurz = 0 }
            return
        }
        away = 0
        browse += 15
        Report.count("seconds", 15)
        Atempause.da(url?.host ?? "")
        let adresse = url?.absoluteString ?? ""
        videoStand { stand in
            let g = Guard.shared
            if stand == "kurz" || Suche.atem("kurzSeite", [adresse]) as? Bool == true { g.kurz += 15 }
            g.videoFrage(stand)
            // Ist es so weit, schaut Lumen alle 2 Sekunden, ob das Video zu Ende ist: Die Frage kommt zwischen den Videos
            guard g.reif, g.mode == nil, g.nachsehen == nil else { return }
            g.nachsehen = Task { @MainActor in
                while !Task.isCancelled, g.reif, g.mode == nil {
                    try? await Task.sleep(nanoseconds: 2_000_000_000)
                    g.videoStand { g.videoFrage($0) }
                }
                g.nachsehen = nil
            }
        }
    }

    /// Nach etwa einer Stunde, bei Kurzvideos am laufenden Band schon nach einer Viertelstunde (KURZ_MIN in atempause.js)
    private var reif: Bool {
        let lang = AppStore.shared.settings.focusLongMinutes
        return lang > 0 && (browse >= lang * 60 || kurz >= 15 * 60)
    }

    /// Was läuft gerade? "lang" = ausgesuchtes Video, auch kurz angehalten; "kurz" = Kurzvideo; "" = nichts
    private func videoStand(_ fertig: @escaping @MainActor (String) -> Void) {
        let web = BrowserModel.shared.webView
        web.evaluateJavaScript(Suche.atem("videoStand", []) as? String ?? "''") { r, _ in
            let stand = r as? String ?? ""
            if !stand.isEmpty { Task { @MainActor in fertig(stand) }; return }
            // Eingebettete Videos stecken in einem Rahmen, den das Skript nicht sieht
            web.requestMediaPlaybackState { z in Task { @MainActor in fertig(z == .playing ? "lang" : "") } }
        }
    }

    private func videoFrage(_ stand: String) {
        let s = AppStore.shared.settings, b = BrowserModel.shared
        guard reif, stand != "lang", mode == nil, s.enabled, s.focusGuard, b.hasPage, b.blocked == nil,
              UIApplication.shared.applicationState == .active, Navigation.shared.tab == .browser else { return }
        let nurKurz = browse < s.focusLongMinutes * 60
        focusKind = nurKurz ? "kurz" : "long"
        b.webView.pauseAllMediaPlayback { }
        open("focus", extra: ["kind": nurKurz ? "kurz" : "long", "minutes": (nurKurz ? kurz : browse) / 60])
    }
}
