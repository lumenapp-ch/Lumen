import CoreMedia
import Foundation
import ScreenCaptureKit
import UIKit
import UserNotifications

/// Startet Apples Bildschirm-Aufnahme (iOS 27), nimmt alle zwei Sekunden das neuste Bild und lässt es prüfen.
final class Mitschauer: NSObject, ObservableObject, SCContentSharingPickerObserver, SCStreamDelegate, SCStreamOutput {
    static let shared = Mitschauer()
    static let abstand = 2.0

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
    private var letzteMeldung = Date.distantPast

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
            // Kleine Bilder genügen der Bilderkennung und sparen Speicher und Akku
            let szene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
            let g = szene?.screen.nativeBounds.size ?? CGSize(width: 1206, height: 2622)
            k.width = 480
            k.height = Int(480 * g.height / g.width / 2) * 2
            // Die Bildrate lässt sich auf iOS nicht begrenzen (minimumFrameInterval gibt es nur auf dem Mac).
            // Geprüft wird trotzdem nur alle zwei Sekunden, immer das neuste Bild.
            let s = SCStream(filter: filter, configuration: k, delegate: self)
            try s.addStreamOutput(self, type: .screen, sampleHandlerQueue: schlange)
            let neu = try Pruefer()
            schlange.sync { pruefer = neu; bilder = 0; neustes = nil; letzterTakt = Date() }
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
        }
        let n = bilder, mb = Self.speicher(), waerme = ProcessInfo.processInfo.thermalState.rawValue
        let e = ergebnis, f = fehler, dauer = ms
        Task { @MainActor in
            Protokoll.shared.aendere { l in
                l.bilder = n
                l.speicherMax = max(l.speicherMax, mb)
                l.waermeMax = max(l.waermeMax, waerme)
                l.groessteLuecke = max(l.groessteLuecke, luecke)
                if !f.isEmpty { l.fehler += 1; l.letzterFehler = f }
                guard let e else { return }
                l.pruefungen += 1
                l.msSumme += dauer
                l.msMax = max(l.msMax, dauer)
                if e.treffer || e.probebild { l.treffer.append(.init(eindeutig: e.eindeutig, freizuegig: e.freizuegig, probe: e.probebild)) }
            }
        }
        if let e, e.treffer || e.probebild, jetzt.timeIntervalSince(letzteMeldung) > 15 {
            letzteMeldung = jetzt
            melde(e.probebild ? "Probebild erkannt" : "Etwas erkannt", "Lumen hätte die App jetzt geschlossen.")
        }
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
