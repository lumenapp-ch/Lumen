import SwiftUI
import WebKit

/// Eine offene Seite im Browser (23.12.). Verwaltet werden sie in BrowserModel (seiten, aktivId, neueSeite, waehlen, schliessen).
/// Nur die gewählte Seite lädt: Was eine andere im Hintergrund öffnen will, wartet, bis man sie wieder wählt. So prüft der Schutz
/// jede Seite in dem Moment, in dem man sie sieht.
@MainActor
final class BrowserSeite: ObservableObject, Identifiable {
    let id: UUID
    @Published var titel = ""
    @Published var url: URL?
    /// Vorschaubild für die Übersicht: nur im Speicher und nur, wenn die Bilderkennung nichts fand
    @Published var bild: UIImage?

    var ansicht: WKWebView?
    var beobachter: [NSKeyValueObservation] = []
    /// false: Startseite
    var hatSeite = false
    /// Host, der hier zuletzt wirklich geladen hat (für die Atempause). ansicht.url taugt dafür nicht: Nach load() steht dort
    /// schon die neue Adresse, bevor decidePolicyFor fragt. nil: Startseite oder Sperrseite
    var geladen: String? { didSet { if geladen != nil { gesperrt = false } } }
    /// Hier steht die Sperrseite nach einer gesperrten Adresse: Lumen merkt sie sich nicht über einen Neustart
    var gesperrt = false
    /// Beim Wählen zu laden (im Hintergrund geöffnet, umgeleitet oder aus dem letzten Start)
    var wartend: URL?
    /// Verlauf der Seite, wenn ihre Ansicht für den Speicher geschlossen wurde
    var zustand: Any?
    var stumm = false
    var zurStartseiteAb: URL?
    /// Seite, aus der diese aufging: Zurück am Anfang führt wieder dorthin
    var von: UUID?
    var zuletzt = Date()

    init(id: UUID = UUID()) { self.id = id }

    var host: String {
        let h = url?.host?.lowercased() ?? ""
        return h.hasPrefix("www.") ? String(h.dropFirst(4)) : h
    }

    /// Schliesst die Ansicht. Die leere Seite beendet auch Ton und Video.
    func ansichtWeg() {
        beobachter = []
        ansicht?.stopLoading()
        ansicht?.navigationDelegate = nil
        ansicht?.uiDelegate = nil
        ansicht?.loadHTMLString("", baseURL: nil)
        ansicht = nil
    }

    // MARK: Über Neustarts merken (nur Adresse und Titel, bleibt auf dem Gerät)

    private struct Gemerkt: Codable { var u: String; var t: String }
    private static let datei: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("offene-seiten.json")
    }()
    static func laden() -> [BrowserSeite] {
        guard let d = try? Data(contentsOf: datei), let l = try? JSONDecoder().decode([Gemerkt].self, from: d) else { return [] }
        return l.prefix(100).compactMap { g in
            guard let u = URL(string: g.u), u.scheme == "https" || u.scheme == "http" else { return nil }
            let s = BrowserSeite()
            s.url = u; s.wartend = u; s.titel = g.t; s.hatSeite = true; s.zuletzt = .distantPast
            return s
        }
    }
    static func sichern(_ seiten: [BrowserSeite]) {
        let l = seiten.filter { $0.hatSeite && !$0.gesperrt }.compactMap { s in (s.wartend ?? s.url).map { Gemerkt(u: $0.absoluteString, t: String(s.titel.prefix(200))) } }
        guard let d = try? JSONEncoder().encode(l) else { return }
        try? d.write(to: datei, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }
}
