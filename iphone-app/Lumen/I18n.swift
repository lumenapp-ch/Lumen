import Foundation

/// Lumen in vier Sprachen (wie mac-app/lib/i18n.js): Wörterbuch für die Seiten (sprache.js)
/// und Inhalte je Sprache (heilige.js → heilige.fr.js, bibel/12.json → bibel/fr/12.json).
@MainActor
enum I18n {
    private static var cache: (String, String)?

    static func skript() -> String {
        let l = Look.sprache
        if let c = cache, c.0 == l { return c.1 }
        var t = "{}"
        if Geraet.iPad, let d = try? JSONSerialization.data(withJSONObject: Geraet.woerterbuch(l)), let s = String(data: d, encoding: .utf8) { t = s }
        else if l != "de", let s = try? String(contentsOf: Web.url("i18n/\(l).json"), encoding: .utf8) { t = s }
        let lang = (try? JSONSerialization.data(withJSONObject: [l], options: [])).flatMap { String(data: $0, encoding: .utf8) } ?? "[\"de\"]"
        // Land aus den iPhone-Einstellungen, nur für die Notrufnummern (bleibt auf dem Gerät)
        let land = (Locale.current.region?.identifier ?? "").filter { $0.isASCII && $0.isLetter }
        let js = "window.LUMEN_LANG=\(lang)[0];window.LUMEN_LAND='\(land)';window.LUMEN_T=\(t);" + (Geraet.iPad ? "document.documentElement.classList.add('ipad');" : "")
        cache = (l, js)
        return js
    }

    static func neu() { cache = nil; woerter = nil; muster = nil }

    /// Ein Text in der gewählten Sprache (Muster mit {0}), für Texte aus Swift (Mitteilungen, Termine)
    private static var woerter: [String: String]?
    static func t(_ de: String, _ args: String...) -> String {
        let l = Look.sprache
        if woerter == nil {
            // Das Wörterbuch enthält auch «__bibel» (ein Objekt), darum nur die Texte übernehmen
            if Geraet.iPad { woerter = Geraet.woerterbuch(l).compactMapValues { $0 as? String } }
            else { woerter = l == "de" ? [:] : ((try? Data(contentsOf: Web.url("i18n/\(l).json"))).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }?.compactMapValues { $0 as? String } ?? [:]) }
        }
        var s = woerter?[de] ?? de
        for (i, a) in args.enumerated() { s = s.replacingOccurrences(of: "{\(i)}", with: a) }
        return s
    }

    /// Fertigen deutschen Satz übersetzen (Mitteilungen, Meldungen im Browser), mit Zahlen (#) und Mustern ({0}) wie ui/i18n.js.
    /// Texte, die nur in Localizable.xcstrings stehen, findet er auch. Unbekanntes bleibt, wie es ist.
    private static var muster: [(NSRegularExpression, String)]?
    static func satz(_ de: String) -> String {
        guard Look.sprache != "de" || Geraet.iPad, !de.isEmpty else { return de }
        let direkt = t(de)
        if direkt != de { return direkt }
        let w = woerter ?? [:], ganz = NSRange(de.startIndex..., in: de)
        if let re = try? NSRegularExpression(pattern: "[0-9]+(?:[.,'’:][0-9]+)*") {
            let zahlen = re.matches(in: de, range: ganz).compactMap { Range($0.range, in: de).map { String(de[$0]) } }
            if !zahlen.isEmpty, let v = w[re.stringByReplacingMatches(in: de, range: ganz, withTemplate: "#")] {
                let teile = v.components(separatedBy: "#")
                return teile.enumerated().map { i, x in x + (i < teile.count - 1 ? (i < zahlen.count ? zahlen[i] : "#") : "") }.joined()
            }
        }
        if muster == nil {
            func fest(_ k: String) -> String { k.replacingOccurrences(of: "\\{[0-9]\\}", with: "", options: .regularExpression) }
            // Genauere Muster zuerst; solche fast ohne festen Text («{0} von {1}») würden zu viel treffen
            muster = w.filter { $0.key.range(of: "\\{[0-9]\\}", options: .regularExpression) != nil && fest($0.key).filter(\.isLetter).count >= 6 }
                .sorted { let a = fest($0.key).count, b = fest($1.key).count; return a == b ? $0.key < $1.key : a > b }
                .compactMap { k, v in
                    let p = NSRegularExpression.escapedPattern(for: k).replacingOccurrences(of: "\\\\\\{([0-9])\\\\?\\}", with: "(?<p$1>.*?)", options: .regularExpression)
                    return (try? NSRegularExpression(pattern: "^" + p + "$", options: .dotMatchesLineSeparators)).map { ($0, v) }
                }
        }
        for (re, v) in muster ?? [] {
            guard let m = re.firstMatch(in: de, range: ganz) else { continue }
            var s = v
            for i in 0..<10 where v.contains("{\(i)}") {
                let r = m.range(withName: "p\(i)")
                if let b = Range(r, in: de) { let x = String(de[b]); s = s.replacingOccurrences(of: "{\(i)}", with: x == de ? x : t(x)) }
            }
            return s
        }
        return Bundle.main.localizedString(forKey: de, value: de, table: nil)
    }

    static func lokaleDatei(_ file: URL) -> URL {
        let l = Look.sprache
        guard l != "de" else { return file }
        let dir = file.deletingLastPathComponent(), ext = file.pathExtension
        let base = file.deletingPathExtension().lastPathComponent
        let a = dir.appendingPathComponent(base + "." + l + (ext.isEmpty ? "" : "." + ext))
        if FileManager.default.fileExists(atPath: a.path) { return a }
        let b = dir.appendingPathComponent(l).appendingPathComponent(file.lastPathComponent)
        if dir.lastPathComponent == "bibel", FileManager.default.fileExists(atPath: b.path) { return b }
        return file
    }
}
