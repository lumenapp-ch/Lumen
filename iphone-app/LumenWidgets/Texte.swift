#if LUMEN_WIDGET || DEBUG
import Foundation

/// Texte der Widgets (Texte-<sprache>.json, erzeugt von Werkzeuge/widget-texte.js). Alles liegt im Widget, nichts kommt aus dem Internet
/// und nichts aus den Daten der Person: Andere sehen den Bildschirm mit. Eigene Inhalte stehen getrennt davon in EigeneDaten.swift.
struct Texte {
    let sprache: String
    private let d: [String: Any]
    private static let sprachen = ["de", "en", "fr", "it"]
    private static var geladen: [String: Texte] = [:]
    private static let sperre = NSLock()

    /// Sprache des iPhones; kennt Lumen keine davon, Englisch
    static var vomGeraet: String {
        Locale.preferredLanguages.map { String($0.prefix(2)) }.first { sprachen.contains($0) } ?? "en"
    }
    static func fuer(_ sprache: String, in bundle: Bundle = .main) -> Texte {
        sperre.lock(); defer { sperre.unlock() }
        let s = sprachen.contains(sprache) ? sprache : vomGeraet
        if let t = geladen[s] { return t }
        var d: [String: Any] = [:]
        if let u = bundle.url(forResource: "Texte-" + s, withExtension: "json"), let x = try? Data(contentsOf: u),
           let o = try? JSONSerialization.jsonObject(with: x) as? [String: Any] { d = o }
        let t = Texte(sprache: s, d: d)
        geladen[s] = t
        return t
    }

    func wort(_ k: String) -> String { (d["t"] as? [String: String])?[k] ?? "" }

    struct Evangelium { let stelle, kurz, lang, zeit, farbe, bibel: String }
    func evangelium(_ tag: Date) -> Evangelium? {
        let c = Self.kalender.dateComponents([.year, .month, .day], from: tag)
        let k = String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
        guard let e = (d["evangelium"] as? [String: [String]])?[k], e.count == 6 else { return nil }
        return Evangelium(stelle: e[0], kurz: e[1], lang: e[2], zeit: e[3], farbe: e[4], bibel: e[5])
    }

    func heiliger(_ tag: Date) -> String? {
        let c = Self.kalender.dateComponents([.month, .day], from: tag)
        // Hat der Tag keinen Heiligen, steht dort die Zeit im Kirchenjahr
        return (d["heilige"] as? [String: String])?["\(c.month ?? 0)-\(c.day ?? 0)"] ?? evangelium(tag)?.zeit
    }

    struct Wort { let text, stelle, bibel: String }
    /// Dasselbe Wort wie in der App (lumenWord); ist es zu lang oder zu persönlich fürs Widget, das nächste passende
    func tageswort(_ tag: Date, hoechstens laenge: Int) -> Wort? {
        guard let l = d["worte"] as? [Any], !l.isEmpty else { return nil }
        var utc = Calendar(identifier: .gregorian); utc.timeZone = TimeZone(identifier: "UTC")!
        let c = Self.kalender.dateComponents([.year, .month, .day], from: tag)
        guard let a = utc.date(from: DateComponents(year: 2026, month: 1, day: 1)), let b = utc.date(from: c),
              let n = utc.dateComponents([.day], from: a, to: b).day else { return nil }
        let start = ((n % l.count) + l.count) % l.count
        for i in 0..<l.count {
            if let w = l[(start + i) % l.count] as? [String], w.count == 3, w[0].count <= laenge { return Wort(text: w[0], stelle: w[1], bibel: w[2]) }
        }
        return nil
    }

    private var locale: Locale { Locale(identifier: ["de": "de_CH", "fr": "fr_CH", "it": "it_CH"][sprache] ?? "en_GB") }
    func datum(_ tag: Date, kurz: Bool = false) -> String {
        let f = DateFormatter()
        f.calendar = Self.kalender
        f.locale = locale
        f.setLocalizedDateFormatFromTemplate(kurz ? "dMMMM" : "EEEEdMMMM")
        let s = f.string(from: tag)
        return s.prefix(1).uppercased() + s.dropFirst()
    }

    func zeit(_ d: Date) -> String {
        let f = DateFormatter()
        f.locale = locale
        f.dateFormat = "HH:mm"
        return f.string(from: d)
    }

    static let kalender: Calendar = { var c = Calendar(identifier: .gregorian); c.timeZone = .current; return c }()
}
#endif
