import Foundation

/// Atempause ab dem dritten Öffnen am Tag (23.12.): gleiche Regeln wie am Mac (mac-app/lib/atempause.js, in JavaScriptCore).
/// Gilt für Seiten im Lumen-Browser. Der Stand (Seite, Zahl, Uhrzeit) gilt nur für heute und bleibt auf diesem iPhone.
@MainActor
enum Atempause {
    struct Offen { let name: String; let n: Int; let url: URL; let ab: Date }
    /// Die Seite, die nach der Atempause aufgeht
    static var offen: Offen?
    /// Diese Seite öffnet eine andere App oder die Mail von Lumen: zählt nicht
    static var fremderLink = false
    private static let speicher = "atempause"

    private static func stand() -> String { UserDefaults.standard.string(forKey: speicher) ?? "" }
    private static func seite(_ host: String) -> [String: Any]? {
        let s = AppStore.shared.settings
        return Suche.atem("seite", [host, s.atemSeiten, s.focusSites]) as? [String: Any]
    }
    private static func rufen(_ fn: String, _ k: String, _ zaehlt: Bool = true) -> Int {
        let r = Suche.atem(fn, [stand(), Diary.todayKey(), k, Date().timeIntervalSince1970 * 1000, AppStore.shared.settings.atemAb, zaehlt]) as? [String: Any]
        if let neu = r?["stand"] as? String { UserDefaults.standard.set(neu, forKey: speicher) }
        return (r?["n"] as? NSNumber)?.intValue ?? 0
    }
    /// Man ist gerade auf dieser Seite (alle 15 Sekunden vom Wächter)
    static func da(_ host: String) {
        if let k = seite(host)?["k"] as? String { _ = rufen("da", k) }
    }

    /// true = zuerst durchatmen. von = Host, der auf dieser Seite gerade geladen ist (BrowserSeite.geladen)
    static func noetig(_ url: URL, von dort: String?) -> Bool {
        let fremd = fremderLink
        fremderLink = false
        let s = AppStore.shared.settings
        guard s.enabled, s.focusGuard, AppStore.shared.setupDone, let host = url.host?.lowercased(), let a = seite(host), let k = a["k"] as? String else { return false }
        let klar = url.absoluteString.removingPercentEncoding ?? url.absoluteString
        if DomainFilter.hostMatches(host, Guard.churchSites) || Guard.churchWords.firstMatch(in: klar, range: NSRange(klar.startIndex..., in: klar)) != nil { return false }
        if let dort, seite(dort)?["k"] as? String == k { da(host); return false }   // innerhalb der Seite, neu laden
        let n = rufen("auf", k, !fremd)
        guard n > 0 else { return false }
        offen = Offen(name: a["name"] as? String ?? k, n: n, url: url, ab: Date())
        return true
    }

    /// Befehle der Atempause-Seite (blocked.html#atem)
    static func handle(_ arg: Any?) -> Any? {
        guard let o = offen else { return nil }
        if arg as? String != "weiter" { return ["name": o.name, "n": o.n, "sekunden": 10] as [String: Any] }
        guard Date().timeIntervalSince(o.ab) >= 9 else { return false }
        offen = nil
        da(o.url.host ?? "")
        BrowserModel.shared.open(url: o.url)
        return true
    }
}
