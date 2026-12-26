import Foundation
import UIKit

/// Was beim Mitschauen geschah: Zeiten und Zahlen, nie Bilder oder Texte vom Bildschirm. Bleibt auf dem iPhone.
@MainActor
final class Protokoll: ObservableObject {
    static let shared = Protokoll()

    struct Lauf: Codable, Identifiable {
        var id = UUID()
        var beginn = Date()
        var zuletzt = Date()
        var ende: Date?
        var grund = ""
        var akkuBeginn = 0.0
        var akkuZuletzt = 0.0
        var bilder = 0
        var pruefungen = 0
        var fehler = 0
        var letzterFehler = ""
        var msSumme = 0.0
        var msMax = 0.0
        var speicherMax = 0.0
        var waermeMax = 0
        var groessteLuecke = 0.0
        var treffer: [Treffer] = []
        var ereignisse: [String] = []
        // Seit der zweiten Fassung. Freiwillig, damit ältere Protokolle lesbar bleiben
        var fassung: Int?
        var unveraendert: Int?
        var textPruefungen: Int?
        var textMitInhalt: Int?
        var textMsSumme: Double?
        var textMsMax: Double?
        var textFehler: String?

        mutating func merke(_ t: Treffer) { if treffer.count < 5000 { treffer.append(t) } }
    }
    struct Treffer: Codable {
        var zeit = Date()
        var eindeutig: Double
        var freizuegig: Double
        var probe: Bool
        var art: String?          // Bild, Video, Text, Probebild oder «knapp» (kein Treffer)
        var reiz: Double?
        var bildAnteil: Double?
        var gemeldet: Bool?
        var echt: Bool { !probe && art != "knapp" }
    }

    @Published private(set) var laeufe: [Lauf] = []
    private var gesichert = Date.distantPast
    private let datei = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("protokoll.json")

    static var akku: Double { UIDevice.current.isBatteryMonitoringEnabled = true; return Double(UIDevice.current.batteryLevel) * 100 }

    private init() {
        if let d = try? Data(contentsOf: datei), let l = try? JSONDecoder().decode([Lauf].self, from: d) { laeufe = l }
        // Ein Lauf ohne Ende heisst: Das iPhone hat die App im Hintergrund beendet
        for i in laeufe.indices where laeufe[i].ende == nil {
            laeufe[i].ende = laeufe[i].zuletzt
            laeufe[i].grund = "App wurde beendet (vom iPhone oder von Hand)"
        }
        sichern()
    }

    func beginne() {
        var l = Lauf()
        l.fassung = 2
        l.akkuBeginn = Protokoll.akku; l.akkuZuletzt = l.akkuBeginn
        laeufe.insert(l, at: 0)
        sichern()
    }

    /// Geschrieben wird höchstens alle fünf Sekunden, ausser es ist wichtig (Ereignis, Meldung, Ende)
    func aendere(sofort: Bool = true, _ f: (inout Lauf) -> Void) {
        guard !laeufe.isEmpty, laeufe[0].ende == nil else { return }
        f(&laeufe[0])
        laeufe[0].zuletzt = Date()
        laeufe[0].akkuZuletzt = Protokoll.akku
        if sofort || Date().timeIntervalSince(gesichert) > 5 { sichern() }
    }

    func beende(_ grund: String) { aendere { $0.ende = Date(); $0.grund = grund } }
    func loesche() { laeufe.removeAll { $0.ende != nil }; sichern() }

    private func sichern() {
        gesichert = Date()
        guard let d = try? JSONEncoder().encode(laeufe) else { return }
        // Auch bei gesperrtem iPhone schreibbar, damit das Ende nicht verloren geht
        try? d.write(to: datei, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    var alsText: String {
        let z = DateFormatter(); z.dateFormat = "dd.MM. HH:mm:ss"
        let g = "\(UIDevice.current.systemName) \(UIDevice.current.systemVersion)"
        return (["Bildschirmtest, \(g)"] + laeufe.map { l in
            var t = ["", "Beginn \(z.string(from: l.beginn)), Ende \(z.string(from: l.ende ?? l.zuletzt)) (\(l.ende == nil ? "läuft" : l.grund))"]
            t.append("Akku \(Int(l.akkuBeginn)) % → \(Int(l.akkuZuletzt)) %, Wärme höchstens Stufe \(l.waermeMax) von 3")
            t.append("Bilder \(l.bilder), Prüfungen \(l.pruefungen), Fehler \(l.fehler) \(l.letzterFehler)")
            t.append(String(format: "Prüfdauer im Schnitt %.0f ms, höchstens %.0f ms, Speicher höchstens %.0f MB, grösste Lücke %.0f s", l.pruefungen > 0 ? l.msSumme / Double(l.pruefungen) : 0, l.msMax, l.speicherMax, l.groessteLuecke))
            if let n = l.textPruefungen { t.append(String(format: "Text gelesen %d-mal, davon %d mit Inhalt, im Schnitt %.0f ms, höchstens %.0f ms", n, l.textMitInhalt ?? 0, (l.textMsSumme ?? 0) / Double(max(1, n)), l.textMsMax ?? 0)) }
            if let f = l.textFehler { t.append("Fehler beim Textlesen: \(f)") }
            t += l.ereignisse
            t += l.treffer.map { String(format: "%@ %@ (%.2f / %.2f)%@%@", z.string(from: $0.zeit), $0.art ?? ($0.probe ? "Probebild" : "Treffer"), $0.eindeutig, $0.freizuegig, $0.reiz.map { String(format: " Schnitt %.1f", $0) } ?? "", $0.gemeldet == true ? ", gemeldet" : "") }
            return t.joined(separator: "\n")
        }).joined(separator: "\n")
    }
}
