import Foundation

/// Vorschläge in der Adressleiste (wie Safari/Chrome, Mac 2.14): aus dem eigenen Verlauf
/// und den Lesezeichen, nur auf dem Gerät. Gesperrte Seiten werden nie vorgeschlagen.
struct AdressVorschlag: Identifiable, Hashable {
    var id: String { weg }
    let url: String
    let weg: String       // Anzeige ohne https:// und www.
    let titel: String
    let lesezeichen: Bool
}

@MainActor
enum AdressVorschlaege {
    static func ohneWww(_ u: String) -> String {
        var s = u
        for p in ["https://", "http://"] where s.lowercased().hasPrefix(p) { s.removeFirst(p.count) }
        if s.lowercased().hasPrefix("www.") { s.removeFirst(4) }
        if s.hasSuffix("/") { s.removeLast() }
        return s
    }

    private static func ok(_ u: String) -> Bool {
        guard let url = URL(string: u), let sch = url.scheme?.lowercased(), sch == "http" || sch == "https", url.host != nil else { return false }
        let s = AppStore.shared.settings
        guard s.enabled else { return true }
        let m = BrowserModel.shared
        if DomainFilter.shared.check(url, m.effectiveSettings()) == .block { return false }
        if Suche.badUrl(url) { return false }
        let st = Dienste.stufe(u)
        return st != "zu" && st != "freigabe"
    }

    private struct Eintrag { var url: String; var weg: String; var titel: String; var n: Int; var t: Double; var lz: Bool; var host: Bool }

    /// Bis zu 5 Vorschläge; `ergaenzt` = Weg des ersten Vorschlags, wenn er mit dem Getippten beginnt.
    static func suchen(_ text: String) -> (liste: [AdressVorschlag], ergaenzt: String?) {
        let q = text.trimmingCharacters(in: .whitespaces).lowercased()
        guard !q.isEmpty, !q.contains(" ") || q.count >= 3 else { return ([], nil) }
        let qs = ohneWww(q)
        var map: [String: Eintrag] = [:]
        func add(_ u: String, _ ti: String, _ t: Double, lz: Bool) {
            guard let url = URL(string: u), let host = url.host, url.scheme?.hasPrefix("http") == true else { return }
            let weg = ohneWww(u)
            var e = map["s:" + weg] ?? Eintrag(url: u, weg: weg, titel: ti, n: 0, t: 0, lz: false, host: false)
            e.n += 1; e.t = max(e.t, t); if !ti.isEmpty { e.titel = ti }; if lz { e.lz = true }
            map["s:" + weg] = e
            let h = host.lowercased().hasPrefix("www.") ? String(host.dropFirst(4)) : host.lowercased()
            var he = map["h:" + h] ?? Eintrag(url: (url.scheme ?? "https") + "://" + host + "/", weg: h, titel: "", n: 0, t: 0, lz: false, host: true)
            he.n += 1; he.t = max(he.t, t)
            map["h:" + h] = he
        }
        for i in History.letzte(5000) {
            add(i["u"] as? String ?? "", i["ti"] as? String ?? "", (i["t"] as? NSNumber)?.doubleValue ?? 0, lz: false)
        }
        for b in AppStore.shared.bookmarks { add(b.url, b.title, 0, lz: true) }
        let jetzt = Date().timeIntervalSince1970 * 1000
        var bewertet: [(Eintrag, Double, Bool)] = []
        for e in map.values {
            let w = e.weg.lowercased()
            var s = 0.0
            let anfang = w.hasPrefix(qs)
            if anfang { s += 1000 }
            else if qs.count >= 2, e.titel.lowercased().split(whereSeparator: { !$0.isLetter && !$0.isNumber }).contains(where: { $0.count >= 2 && $0.hasPrefix(qs) }) { s += 300 }
            else if qs.count >= 3, w.contains(qs) || e.titel.lowercased().contains(qs) { s += 200 }
            else { continue }
            if e.host { s += 120 }
            s += log2(1 + Double(e.n)) * 60
            if e.t > 0 { s += max(0, 100 - (jetzt - e.t) / 86_400_000 * 3) }
            if e.lz { s += 150 }
            s -= Double(w.count) * 0.5
            bewertet.append((e, s, anfang))
        }
        bewertet.sort { $0.1 > $1.1 }
        var liste: [Eintrag] = []
        var gesehen = Set<String>()
        var ergaenzung: Eintrag?
        let ohneSchema = !q.contains("://")
        for (e, _, anfang) in bewertet {
            if liste.count >= 5 && ergaenzung != nil { break }
            guard !gesehen.contains(e.weg), ok(e.url) else { continue }
            if ergaenzung == nil, ohneSchema, anfang, (qs.contains("/") || e.host) { ergaenzung = e }
            if liste.count < 5 { liste.append(e); gesehen.insert(e.weg) }
        }
        if ergaenzung == nil, ohneSchema, let e = liste.first(where: { $0.weg.lowercased().hasPrefix(qs) }) { ergaenzung = e }
        if let e = ergaenzung {
            liste.removeAll { $0.weg == e.weg }
            liste.insert(e, at: 0)
            if liste.count > 5 { liste.removeLast() }
        }
        return (liste.map { AdressVorschlag(url: $0.url, weg: $0.weg, titel: $0.titel, lesezeichen: $0.lz) }, ergaenzung?.weg)
    }
}
