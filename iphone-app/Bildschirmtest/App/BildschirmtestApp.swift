import Photos
import SwiftUI
import UserNotifications

@main
struct BildschirmtestApp: App {
    @UIApplicationDelegateAdaptor(Delegat.self) private var delegat
    var body: some Scene { WindowGroup { Hauptseite() } }
}

final class Delegat: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .sound] }
}

struct Hauptseite: View {
    @StateObject private var m = Mitschauer.shared
    @StateObject private var p = Protokoll.shared
    @State private var probe = ""

    var body: some View {
        NavigationStack {
            List {
                Section {
                    Button(m.laeuft ? "Mitschauen stoppen" : "Mitschauen starten") { m.laeuft ? m.stoppe() : m.starte() }
                        .font(.headline)
                    if !m.meldung.isEmpty { Text(m.meldung).foregroundStyle(.red) }
                } footer: {
                    Text("Nur ein Test: Es wird nichts gesperrt. Kein Bild und kein Text wird gespeichert oder verschickt. Das Protokoll enthält nur Zeiten und Zahlen.")
                }
                Section {
                    Button("Probebild in Fotos sichern") { sichereProbebild() }
                    if !probe.isEmpty { Text(probe).foregroundStyle(.secondary) }
                } footer: {
                    Text("Ein rosa Bild ohne Inhalt. Öffne es bei laufendem Mitschauen in der Fotos-App: Fast sofort sollte eine Mitteilung kommen. Suche bitte nie echte Bilder zum Testen.")
                }
                ForEach(p.laeufe) { l in
                    Section(l.beginn.formatted(date: .abbreviated, time: .shortened)) {
                        LabeledContent("Dauer", value: Duration.seconds((l.ende ?? l.zuletzt).timeIntervalSince(l.beginn)).formatted(.time(pattern: .hourMinuteSecond)))
                        LabeledContent("Akku", value: "\(Int(l.akkuBeginn)) % → \(Int(l.akkuZuletzt)) %")
                        LabeledContent("Prüfungen", value: "\(l.pruefungen)")
                        LabeledContent("Treffer", value: "\(l.treffer.filter(\.echt).count), Probebild \(l.treffer.filter(\.probe).count)")
                        LabeledContent("Mitteilungen", value: "\(l.treffer.filter { $0.gemeldet == true }.count)")
                        if let n = l.textPruefungen { LabeledContent("Text gelesen", value: "\(n)-mal") }
                        if let f = l.textFehler { Text("Textlesen: \(f)").foregroundStyle(.red) }
                        if l.fehler > 0 { Text("\(l.fehler) Fehler: \(l.letzterFehler)").foregroundStyle(.red) }
                        Text(l.ende == nil ? "Läuft" : l.grund).foregroundStyle(.secondary)
                    }
                }
                if !p.laeufe.isEmpty {
                    ShareLink("Protokoll teilen", item: p.alsText)
                    Button("Protokoll löschen", role: .destructive) { p.loesche() }
                }
            }
            .navigationTitle("Bildschirmtest 2")
        }
    }

    private func sichereProbebild() {
        let f = UIGraphicsImageRendererFormat(); f.scale = 1
        let bild = UIGraphicsImageRenderer(size: CGSize(width: 1200, height: 2600), format: f).image { c in
            UIColor(red: 1, green: 0, blue: 1, alpha: 1).setFill(); c.fill(CGRect(x: 0, y: 0, width: 1200, height: 2600))
        }
        PHPhotoLibrary.shared().performChanges({ PHAssetChangeRequest.creationRequestForAsset(from: bild) }) { ok, e in
            Task { @MainActor in probe = ok ? "Gesichert." : "Nicht gesichert: \(e?.localizedDescription ?? "")" }
        }
    }
}
