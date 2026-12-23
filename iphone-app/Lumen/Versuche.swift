import Foundation
import WebKit

/// Notfall-Pause von selbst (23.12.): gleiche Regeln wie am Mac (mac-app/lib/versuche.js, in JavaScriptCore).
/// Eindeutige Suche oder Seite = 1, Suche in diese Richtung = 0,5; ab 2 Vorwarnung, ab 3 innert 15 Minuten die 12-Minuten-Pause.
/// Es zählt nur, was jemand selbst eintippt oder in den Treffern einer Suche antippt. Gespeichert werden nur Uhrzeit und Punkte.
@MainActor
enum Versuche {
    /// Zeitpunkt der letzten Eingabe in ein Suchfeld von Lumen (die nächste Seite hat man selbst geöffnet)
    static var getippt = Date.distantPast
    private static var geladen = false
    private static var wartet = false

    static var an: Bool {
        let s = AppStore.shared.settings
        return s.enabled && s.versuchePause && s.modus != "glaube" && AppStore.shared.setupDone && !Kinder.shared.aktiv
    }
    private static func bereit() {
        guard !geladen else { return }
        geladen = true
        Suche.versucheLaden(Diary.shared.data["versuche"] as? [[String: Any]] ?? [])
    }
    static var warnung: Bool { bereit(); return an && Suche.versucheStufe() == "warnung" }

    /// "" = nichts, "warnung" oder "pause"
    @discardableResult
    static func suche(_ text: String) -> String { zaehlen("s:" + text, Suche.versuchSuche(text)) }

    private static func zaehlen(_ was: String, _ punkte: Double) -> String {
        guard punkte > 0, an, !Diary.shared.sosActive else { return "" }
        bereit()
        guard let st = Suche.versuch(was, punkte) else { return "" }
        Diary.shared.versucheSetzen(Suche.versucheListe())
        if st == "pause", !wartet { wartet = true; Task { await pause() } }
        return st
    }

    /// Eine neue Hauptseite soll laden: zählt sie als Versuch?
    static func seite(_ a: WKNavigationAction, _ web: WKWebView) -> String {
        guard an, let u = a.request.url, let host = u.host?.lowercased() else { return "" }
        let selbst = Date().timeIntervalSince(getippt) < 4
        getippt = .distantPast
        let jetzt = web.url?.host?.lowercased() ?? ""
        if let q = Suche.begriff(u) {
            return selbst || (!jetzt.isEmpty && ohneWww(jetzt) == ohneWww(host)) ? suche(q) : ""
        }
        guard selbst || (a.navigationType == .linkActivated && DomainFilter.hostMatches(ohneWww(jetzt), suchseiten)) || (a.navigationType == .linkActivated && ohneWww(jetzt).hasPrefix("google.")) else { return "" }
        return zaehlen("h:" + ohneWww(host), Suche.versuchSeite(host))
    }
    private static let suchseiten = ["bing.com", "duckduckgo.com", "ecosia.org", "startpage.com", "qwant.com", "swisscows.com", "search.brave.com", "search.yahoo.com"]
    private static func ohneWww(_ h: String) -> String { h.hasPrefix("www.") ? String(h.dropFirst(4)) : h }

    /// Läuft gerade ein Anruf im Browser, wartet die Pause, bis er zu Ende ist
    private static func pause() async {
        defer { wartet = false }
        try? await Task.sleep(nanoseconds: 300_000_000)
        let w = BrowserModel.shared.webView
        while w.cameraCaptureState == .active || w.microphoneCaptureState == .active {
            try? await Task.sleep(nanoseconds: 3_000_000_000)
        }
        guard an, !Diary.shared.sosActive else { return }
        Guard.shared.startSos(vonSelbst: true)
    }
    static func leeren() {
        bereit()
        Suche.versucheLaden([])
        Diary.shared.versucheSetzen([])
    }
}
