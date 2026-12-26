import CoreMedia
import Foundation
import ScreenCaptureKit
import UIKit
import UserNotifications

/// Startet Apples Bildschirm-Aufnahme (iOS 27), nimmt zweimal pro Sekunde das neuste Bild und lässt es prüfen.
final class Mitschauer: NSObject, ObservableObject, SCContentSharingPickerObserver, SCStreamDelegate, SCStreamOutput {
    static let shared = Mitschauer()
    static let abstand = 0.5
    static let textAbstand = 1.5

    @MainActor @Published var laeuft = false
    @MainActor @Published var meldung = ""

    @MainActor private var endeGeplant: Task<Void, Never>?

    private let schlange = DispatchQueue(label: "bildschirmtest.pruefen", qos: .utility)
    private var stream: SCStream?
    // Ab hier nur auf der Schlange benutzt
    private var pruefer: Pruefer?
    private var neustes: CMSampleBuffer?
    private var bilder = 0
    private var uhr: DispatchSourceTimer?
    private var letzterTakt = Date()
    /// Ein Vorfall dauert, bis drei Sekunden lang nichts mehr auffällt. Gemeldet wird gleich beim ersten Treffer, einmal pro Vorfall.
    private var letzterTreffer: [String: Date] = [:]
    private var letzterText = Date.distantPast
    private var textLaeuft = false
    // Nur auf der Textschlange benutzt
    private let textSchlange = DispatchQueue(label: "bildschirmtest.text", qos: .utility)
    private var textpruefer: Textpruefer?

    private override init() {
        super.init()
        for (n, t) in [(UIApplication.protectedDataWillBecomeUnavailableNotification, "iPhone gesperrt"),
                       (UIApplication.protectedDataDidBecomeAvailableNotification, "iPhone entsperrt"),
                       (UIApplication.didEnterBackgroundNotification, "Test-App im Hintergrund"),
                       (UIApplication.willEnterForegroundNotification, "Test-App wieder offen"),
                       (UIApplication.didReceiveMemoryWarningNotification, "Speicher knapp")] {
            NotificationCenter.default.addObserver(forName: n, object: nil, queue: .main) { _ in
                MainActor.assumeIsolated { Self.ereignis(t) }
            }
        }
    }

    @MainActor private static func ereignis(_ t: String) {
        let z = DateFormatter(); z.dateFormat = "HH:mm:ss"
        let s = z.string(from: Date()) + " " + t
        Protokoll.shared.aendere { $0.ereignisse.append(s) }
    }

    @MainActor func starte() {
        meldung = ""
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in }
        let p = SCContentSharingPicker.shared
        p.add(self)
        p.isActive = true
        p.present()
    }

    // MARK: Nur bei bestimmten Apps (Automation in «Kurzbefehle»)

    @MainActor func appGeoeffnet() {
        endeGeplant?.cancel(); endeGeplant = nil
        Self.ereignis("Automation: App geöffnet")
    }

    @MainActor func appGeschlossen() {
        guard stream != nil else { return }
        Self.ereignis("Automation: App geschlossen")
        endeGeplant?.cancel()
        endeGeplant = Task { @MainActor in
            try? await Task.sleep(for: .seconds(30))
            if !Task.isCancelled { stoppe("Automation: App geschlossen") }
        }
    }

    @MainActor func stoppe(_ grund: String = "In der Test-App gestoppt") {
        guard let s = stream else { return }
        Task { @MainActor in
            try? await s.stopCapture()
            beendet(grund)
        }
    }

    @MainActor private func beendet(_ grund: String) {
        guard stream != nil else { return }
        stream = nil
        laeuft = false
        endeGeplant?.cancel(); endeGeplant = nil
        schlange.async { self.uhr?.cancel(); self.uhr = nil; self.neustes = nil }
        Protokoll.shared.beende(grund)
        SCContentSharingPicker.shared.isActive = false
        melde("Mitschauen beendet", "Mit Sperre wären die gewählten Apps jetzt zu.")
    }

    // MARK: Auswahl von Apple

    func contentSharingPicker(_ picker: SCContentSharingPicker, didCancelFor stream: SCStream?) {
        Task { @MainActor in self.meldung = "Abgebrochen." }
    }

    func contentSharingPickerStartDidFailWithError(_ error: any Error) {
        Task { @MainActor in self.meldung = "Apples Abfrage liess sich nicht öffnen: \(error.localizedDescription)" }
    }

    func contentSharingPicker(_ picker: SCContentSharingPicker, didUpdateWith filter: SCContentFilter, for stream: SCStream?) {
        Task { @MainActor in await self.beginne(filter) }
    }

    @MainActor private func beginne(_ filter: SCContentFilter) async {
        guard stream == nil else { return }
        do {
            let k = SCStreamConfiguration()
            // Gross genug zum Lesen von Text, klein genug für Speicher und Akku
            let szene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
            let g = szene?.screen.nativeBounds.size ?? CGSize(width: 1206, height: 2622)
            k.width = 720
            k.height = Int(720 * g.height / g.width / 2) * 2
            // Die Bildrate lässt sich auf iOS nicht begrenzen (minimumFrameInterval gibt es nur auf dem Mac).
            // Geprüft wird trotzdem nur zweimal pro Sekunde, immer das neuste Bild.
            let s = SCStream(filter: filter, configuration: k, delegate: self)
            try s.addStreamOutput(self, type: .screen, sampleHandlerQueue: schlange)
            let neu = try await Task.detached(priority: .userInitiated) { try Pruefer() }.value
            let text = try Textpruefer()
            textSchlange.sync { textpruefer = text }
            schlange.sync { pruefer = neu; bilder = 0; neustes = nil; letzterTakt = Date(); letzterTreffer = [:]; letzterText = .distantPast; textLaeuft = false }
            stream = s
            Protokoll.shared.beginne()
            try await s.startCapture()
            laeuft = true
            schlange.async { self.starteUhr() }
        } catch {
            stream = nil
            Protokoll.shared.beende("Start misslungen: \(Self.text(error))")
            meldung = "Start misslungen: \(Self.text(error))"
        }
    }

    // MARK: Bilder

    func stream(_ stream: SCStream, didOutputSampleBuffer sampleBuffer: CMSampleBuffer, of type: SCStreamOutputType) {
        guard type == .screen, sampleBuffer.isValid, sampleBuffer.imageBuffer != nil else { return }
        bilder += 1
        neustes = sampleBuffer
    }

    private func starteUhr() {
        let u = DispatchSource.makeTimerSource(queue: schlange)
        u.schedule(deadline: .now() + 1, repeating: Self.abstand)
        u.setEventHandler { [weak self] in self?.takt() }
        u.resume()
        uhr = u
    }

    private func takt() {
        let jetzt = Date()
        let luecke = jetzt.timeIntervalSince(letzterTakt)
        letzterTakt = jetzt
        var ergebnis: Pruefer.Ergebnis?
        var fehler = ""
        var ms = 0.0
        if let puffer = neustes?.imageBuffer, let pruefer {
            neustes = nil
            autoreleasepool {
                do { ergebnis = try pruefer.pruefe(puffer) } catch { fehler = Self.text(error) }
            }
            ms = Date().timeIntervalSince(jetzt) * 1000
            if !textLaeuft, jetzt.timeIntervalSince(letzterText) >= Self.textAbstand, ergebnis?.unveraendert != true { liesText(puffer) }
        }
        let n = bilder, mb = Self.speicher(), waerme = ProcessInfo.processInfo.thermalState.rawValue
        let e = ergebnis, f = fehler, dauer = ms
        let treffer = e.map { $0.art != .nichts } ?? false
        let gemeldet = treffer && neuerVorfall(e!.art == .probe ? "probe" : "bild")
        // Auch knapp Harmloses festhalten (nur Zahlen), sonst lässt sich nicht sagen, ob etwas übersehen wurde
        let knapp = e.map { !$0.unveraendert && ($0.werte.eindeutig >= 0.15 || $0.werte.freizuegig >= 0.25 || ($0.reizSchnitt ?? -9) >= -1) } ?? false
        Task { @MainActor in
            Protokoll.shared.aendere(sofort: gemeldet) { l in
                l.bilder = n
                l.speicherMax = max(l.speicherMax, mb)
                l.waermeMax = max(l.waermeMax, waerme)
                l.groessteLuecke = max(l.groessteLuecke, luecke)
                if !f.isEmpty { l.fehler += 1; l.letzterFehler = f }
                guard let e else { return }
                l.pruefungen += 1
                if e.unveraendert { l.unveraendert = (l.unveraendert ?? 0) + 1; if !gemeldet { return } }
                l.msSumme += dauer
                l.msMax = max(l.msMax, dauer)
                if treffer || knapp {
                    l.merke(.init(eindeutig: e.werte.eindeutig, freizuegig: e.werte.freizuegig, probe: e.art == .probe,
                                  art: treffer ? e.art.rawValue : "knapp", reiz: e.reizSchnitt, bildAnteil: e.bildAnteil, gemeldet: gemeldet))
                }
            }
        }
        if gemeldet {
            melde(e!.art == .probe ? "Probebild erkannt" : "Etwas erkannt (\(e!.art.rawValue))", "Lumen hätte die App jetzt geschlossen.")
        }
    }

    /// Text eilt weniger und dauert länger: eigene Schlange, damit die Bildprüfung nie darauf wartet
    private func liesText(_ puffer: CVPixelBuffer) {
        letzterText = Date(); textLaeuft = true
        textSchlange.async { [self] in
            let start = Date()
            var r: (treffer: Bool, zeichen: Int)?
            var fehler = ""
            autoreleasepool { do { r = try textpruefer?.pruefe(puffer) } catch { fehler = Self.text(error) } }
            let ms = Date().timeIntervalSince(start) * 1000
            schlange.async { [self] in
                textLaeuft = false
                guard uhr != nil else { return }
                let treffer = r?.treffer ?? false, zeichen = r?.zeichen ?? 0, f = fehler
                let gemeldet = treffer && neuerVorfall("text")
                Task { @MainActor in
                    Protokoll.shared.aendere(sofort: gemeldet) { l in
                        if !f.isEmpty { l.textFehler = f; return }
                        l.textPruefungen = (l.textPruefungen ?? 0) + 1
                        l.textMitInhalt = (l.textMitInhalt ?? 0) + (zeichen > 20 ? 1 : 0)
                        l.textMsSumme = (l.textMsSumme ?? 0) + ms
                        l.textMsMax = max(l.textMsMax ?? 0, ms)
                        if treffer { l.merke(.init(eindeutig: 0, freizuegig: 0, probe: false, art: "Text", gemeldet: gemeldet)) }
                    }
                }
                if gemeldet { melde("Etwas erkannt (Text)", "Lumen hätte die App jetzt geschlossen.") }
            }
        }
    }

    private func neuerVorfall(_ was: String) -> Bool {
        let jetzt = Date(), pause = was == "text" ? 6.0 : 3.0
        defer { letzterTreffer[was] = jetzt }
        return jetzt.timeIntervalSince(letzterTreffer[was] ?? .distantPast) > pause
    }

    // MARK: Ende

    func stream(_ stream: SCStream, didStopWithError error: any Error) {
        let t = Self.text(error)
        Task { @MainActor in self.beendet("Vom iPhone gestoppt: \(t)") }
    }

    func streamDidBecomeActive(_ stream: SCStream) { Task { @MainActor in Self.ereignis("Aufnahme aktiv") } }
    func streamDidBecomeInactive(_ stream: SCStream) { Task { @MainActor in Self.ereignis("Aufnahme ruht") } }

    // MARK: Hilfen

    private func melde(_ titel: String, _ text: String) {
        let c = UNMutableNotificationContent()
        c.title = titel; c.body = text; c.sound = .default
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: UUID().uuidString, content: c, trigger: nil))
    }

    private static func text(_ e: any Error) -> String { let n = e as NSError; return "\(n.localizedDescription) [\(n.domain) \(n.code)]" }

    private static func speicher() -> Double {
        var i = task_vm_info_data_t()
        var n = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<natural_t>.size)
        let r = withUnsafeMutablePointer(to: &i) { $0.withMemoryRebound(to: integer_t.self, capacity: Int(n)) { task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &n) } }
        return r == KERN_SUCCESS ? Double(i.phys_footprint) / 1_048_576 : 0
    }
}
