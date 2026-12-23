#if WIDGETS_EIGENE || DEBUG
import Foundation

// Was Lumen den Widgets im gemeinsamen Speicher (App Group) hinlegt. Nur mit WIDGETS_EIGENE im Paket: Der gemeinsame Speicher
// braucht ein Apple-Entwicklerkonto. Alles bleibt auf dem iPhone und kommt nicht ins Backup.
struct WidgetStand: Codable, Equatable {
    struct App: Codable, Equatable { let id, name: String; let bild: Data? }
    struct Termin: Codable, Equatable { let titel: String; let von, bis: Date; let ganz: Bool; let farbe: String }
    struct Aufgabe: Codable, Equatable { let id, titel: String; var fertig: Bool }
    struct Stunde: Codable, Equatable { let zeit: Date; let grad: Int; let bild, text: String }
    struct Tag: Codable, Equatable { let zeit: Date; let hoch, tief: Int }
    struct Wetter: Codable, Equatable { let ort: String; let stunden: [Stunde]; let tage: [Tag] }

    var sprache = "", thema = "creme"
    /// Tag, an dem die Aufgaben geschrieben wurden: Erledigtes von gestern zeigt das Widget nicht mehr
    var tag = ""
    /// Für welche Widgets hier etwas liegt («kind» in EigeneWidgets.swift): nur für die, die beim Verlassen von Lumen auf dem Bildschirm lagen
    static let alleArten = ["webapps", "termine", "aufgaben", "wetter"]
    var arten: [String] = []
    var apps: [App] = []
    /// nil, obwohl das Widget in «arten» steht = der Bereich ist in Lumen mit Face ID geschützt, dann steht auch hier nichts davon
    var termine: [Termin]?
    var aufgaben: [Aufgabe]?
    var wetter: Wetter?

    static let gruppe = "group.ch.lumenapp.lumen"
    private static let ordner = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: gruppe)
    private static var datei: URL? { ordner?.appendingPathComponent("widgets.json") }
    /// Im Widget angetippte Aufgaben (erledigt oder doch nicht), bis Lumen sie beim nächsten Öffnen übernimmt: Kennung → Zeitpunkt
    private static var hakenDatei: URL? { ordner?.appendingPathComponent("abgehakt.json") }

    static func laden() -> WidgetStand? {
        guard let u = datei, let d = try? Data(contentsOf: u) else { return nil }
        return try? JSONDecoder().decode(WidgetStand.self, from: d)
    }
    /// Gibt zurück, ob sich etwas geändert hat
    func speichern() -> Bool {
        guard let u = Self.datei, self != Self.laden(), let d = try? JSONEncoder().encode(self) else { return false }
        return Self.schreiben(d, u)
    }
    static func loeschen() { if let u = datei { try? FileManager.default.removeItem(at: u) } }
    static func abgehakt() -> [String: Date] {
        guard let u = hakenDatei, let d = try? Data(contentsOf: u) else { return [:] }
        return (try? JSONDecoder().decode([String: Date].self, from: d)) ?? [:]
    }
    static func abhaken(_ id: String) {
        var l = abgehakt()
        if l.removeValue(forKey: id) == nil { l[id] = Date() }
        if let u = hakenDatei, let d = try? JSONEncoder().encode(l) { _ = schreiben(d, u) }
    }
    static func hakenLeeren() { if let u = hakenDatei { try? FileManager.default.removeItem(at: u) } }

    private static func schreiben(_ d: Data, _ ziel: URL) -> Bool {
        var u = ziel
        // Lesbar, sobald das iPhone nach dem Einschalten einmal entsperrt war: Widgets zeichnen auch bei gesperrtem Bildschirm
        guard (try? d.write(to: u, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])) != nil else { return false }
        var w = URLResourceValues(); w.isExcludedFromBackup = true
        try? u.setResourceValues(w)
        return true
    }

    static func tagKey(_ d: Date) -> String {
        let c = Calendar.current.dateComponents([.year, .month, .day], from: d)
        return "\(c.year ?? 0)-\(c.month ?? 0)-\(c.day ?? 0)"
    }

    // MARK: Was zu einer bestimmten Zeit zu sehen ist

    func termine(am tag: Date, ab jetzt: Date) -> [Termin] {
        let a = Calendar.current.startOfDay(for: tag), b = Calendar.current.date(byAdding: .day, value: 1, to: a) ?? a
        return (termine ?? []).filter { $0.von < b && $0.bis > max(a, jetzt) }.sorted { ($0.ganz ? 0 : 1, $0.von) < ($1.ganz ? 0 : 1, $1.von) }
    }
    func aufgaben(am jetzt: Date, haken: [String: Date]) -> [Aufgabe] {
        let heute = Self.tagKey(jetzt)
        return (aufgaben ?? []).compactMap { a in
            var x = a
            if x.fertig && tag != heute { return nil }
            if let wann = haken[a.id] { if Self.tagKey(wann) != heute { return nil }; x.fertig.toggle() }
            return x
        }
    }
}
#endif
