import Foundation
import JavaScriptCore
import UIKit
import UniformTypeIdentifiers
import UserNotifications
import Vision
import VisionKit
import AVFoundation

/// Dateitresor wie am Mac (2.1): wichtige Dokumente verschlüsselt, mit Ablaufdaten und durchsuchbarem Text.
/// Die Seiten dateitresor.html/js und scanner.js laufen unverändert; die Liste führt Web/dateitresor-werk.js
/// (gleiche Logik wie lib/dateitresor.js), die Dateien verschlüsselt Swift einzeln (Lumen-Tresor, Schlüssel im Schlüsselbund).
/// Scannen mit dem Dokumenten-Scanner von iOS (VisionKit), Text erkennt Apple Vision auf dem iPhone.
@MainActor
enum Dateitresor {
    private static let ordner: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Lumen", isDirectory: true).appendingPathComponent("dateitresor", isDirectory: true)
        for sub in ["d", "v"] { try? FileManager.default.createDirectory(at: u.appendingPathComponent(sub, isDirectory: true), withIntermediateDirectories: true) }
        return u
    }()
    private static var indexFile: URL { ordner.appendingPathComponent("index.lumen") }
    private static func dDatei(_ fid: String) -> URL { ordner.appendingPathComponent("d/\(fid).bin") }
    private static func vDatei(_ vid: String) -> URL { ordner.appendingPathComponent("v/\(vid).bin") }
    private static var fehler = false
    static let maxDatei = 200 * 1024 * 1024

    private static let ctx: JSContext? = {
        guard let c = JSContext() else { return nil }
        c.exceptionHandler = { _, e in print("Dateitresor:", e?.toString() ?? "") }
        let zufall: @convention(block) (Int) -> String = { n in
            var b = [UInt8](repeating: 0, count: max(1, min(64, n)))
            _ = SecRandomCopyBytes(kSecRandomDefault, b.count, &b)
            return b.map { String(format: "%02x", $0) }.joined()
        }
        let lesen: @convention(block) () -> Any = { MainActor.assumeIsolated { Dateitresor.indexLesen() } }
        let schreiben: @convention(block) (String) -> Void = { j in MainActor.assumeIsolated { Dateitresor.indexSchreiben(j) } }
        c.setObject(zufall, forKeyedSubscript: "__zufall" as NSString)
        c.setObject(lesen, forKeyedSubscript: "__indexLesen" as NSString)
        c.setObject(schreiben, forKeyedSubscript: "__indexSchreiben" as NSString)
        c.evaluateScript(Web.text("dateitresor-lib.js"))
        c.evaluateScript(Web.text("dateitresor-werk.js"))
        return c
    }()

    private static func indexLesen() -> Any {
        guard let d = try? Data(contentsOf: indexFile) else { return "" }
        guard let p = Tresor.entschluesseln(d), let s = String(data: p, encoding: .utf8) else { fehler = true; return NSNull() }
        return s
    }
    private static func indexSchreiben(_ json: String) {
        guard !fehler, let e = Tresor.verschluesseln(Data(json.utf8)) else { return }
        try? e.write(to: indexFile, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        geaendert()
    }
    private static func werk(_ cmd: String, _ arg: Any? = nil) -> Any? {
        guard let c = ctx, let h = c.objectForKeyedSubscript("DTW")?.objectForKeyedSubscript("handle") else { return nil }
        let r = h.call(withArguments: [cmd, arg ?? NSNull()])
        guard let r, !r.isUndefined, !r.isNull else { return nil }
        return r.toObject()
    }

    // MARK: Dateien

    private static func ablegen(_ d: Data, _ u: URL) -> Bool {
        guard let e = Tresor.verschluesseln(d) else { return false }
        return (try? e.write(to: u, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])) != nil
    }
    private static func holen(_ u: URL) -> Data? { (try? Data(contentsOf: u)).flatMap { Tresor.entschluesseln($0) } }
    private static func wegwerfen(_ u: URL) { try? FileManager.default.removeItem(at: u) }

    static func bytes(_ x: Any?, max: Int = maxDatei) -> Data? {
        guard let s = x as? String, s.hasPrefix("data:"), let i = s.firstIndex(of: ",") else { return nil }
        guard let d = Data(base64Encoded: String(s[s.index(after: i)...])), !d.isEmpty, d.count <= max else { return nil }
        return d
    }
    static func typ(_ d: Data) -> String {
        let b = [UInt8](d.prefix(4))
        if b.count >= 4 && b[0] == 0x25 && b[1] == 0x50 && b[2] == 0x44 && b[3] == 0x46 { return "pdf" }
        if b.count >= 2 && b[0] == 0x89 && b[1] == 0x50 { return "png" }
        if b.count >= 2 && b[0] == 0xff && b[1] == 0xd8 { return "jpg" }
        return ""
    }
    private static let mime = ["pdf": "application/pdf", "png": "image/png", "jpg": "image/jpeg"]
    private static func dataURL(_ d: Data, _ t: String) -> String { "data:\(mime[t] ?? "application/octet-stream");base64," + d.base64EncodedString() }

    /// Kurzlebige Adressen lumen://app/__dt/<token> (einmal, 120 s, nur entsperrt), wie am Mac
    private static var tokens: [String: (Data, String, Date)] = [:]
    static func ausliefern(_ token: String) -> (Data, String)? {
        guard let t = tokens.removeValue(forKey: token), t.2 > Date(), !Privat.shared.gesperrt("dateitresor") else { return nil }
        return (t.0, mime[t.1] ?? "application/octet-stream")
    }
    private static func token(_ d: Data, _ t: String) -> String {
        tokens = tokens.filter { $0.value.2 > Date() }
        var b = [UInt8](repeating: 0, count: 16); _ = SecRandomCopyBytes(kSecRandomDefault, 16, &b)
        let k = b.map { String(format: "%02x", $0) }.joined()
        tokens[k] = (d, t, Date().addingTimeInterval(120))
        return "lumen://app/__dt/" + k
    }

    // MARK: Befehle der Seite

    static func handle(_ cmd: String, _ arg: Any?, page: String) async -> Any? {
        guard page == "dateitresor.html", !Privat.shared.gesperrt("dateitresor") else { return nil }
        let a = arg as? [String: Any] ?? [:]
        switch cmd {
        case "faehig":
            return ["scanner": VNDocumentCameraViewController.isSupported ? "nativ" : "web", "ocr": "nativ", "export": true, "kalender": true, "plattform": "ios"]
        case "kamera":
            if AVCaptureDevice.authorizationStatus(for: .video) == .authorized { return true }
            return await AVCaptureDevice.requestAccess(for: .video)
        case "scannen":
            guard let top = lumenOben() else { return ["abbruch": true] }
            let seiten = await DokScanner.shared.starten(von: top)
            guard let seiten, !seiten.isEmpty else { return ["abbruch": true] }
            return ["seiten": seiten]
        default: break
        }
        if fehler { return ["fehler": "Der Dateitresor liess sich nicht öffnen. Lumen ändert nichts daran."] }
        switch cmd {
        case "ansicht":
            guard var r = werk("ansicht") as? [String: Any] else { return ["fehler": "Der Dateitresor liess sich nicht öffnen."] }
            r["oeffne"] = oeffne.isEmpty ? NSNull() : oeffne; oeffne = ""
            r["abgleich"] = Abgleich.bereichAn("dateitresor")
            return r
        case "suchen":
            return werk("suchen", arg)
        case "vorschauen":
            var out: [String: String] = [:]
            for id in (arg as? [String] ?? []).prefix(200) {
                guard let d = werk("dok", id) as? [String: Any], let vid = d["vid"] as? String, !vid.isEmpty, let b = holen(vDatei(vid)) else { continue }
                out[id] = dataURL(b, "jpg")
            }
            return out
        case "datei":
            guard let id = arg as? String, let d = werk("dok", id) as? [String: Any], let fid = d["fid"] as? String else { return nil }
            guard let b = holen(dDatei(fid)) else { return ["fehler": "Diese Datei liess sich nicht öffnen."] }
            let t = d["typ"] as? String ?? "pdf"
            return ["url": token(t == "pdf" ? PDFWerk.lesbar(b) : b, t), "typ": t, "name": (d["name"] as? String).flatMap { $0.isEmpty ? nil : $0 } ?? d["titel"] ?? "", "text": d["text"] ?? ""]
        case "waehlen":
            let typen: [UTType] = [.pdf, .png, .jpeg, .image]
            var out: [[String: Any]] = []
            for u in await FilePicker.openMehrere(typen, mehrere: true).prefix(40) { out.append(await dateiLesen(u)) }
            return out
        case "hereinlegen":
            return [Any]()
        case "bildPruefen":
            guard let b = bytes(arg, max: 8_000_000) else { return true }
            return !(await PDFWerk.bildOK(b))
        case "hinzufuegen":
            guard let buf = bytes(a["daten"]) else { return ["fehler": "Die Datei ist leer oder zu gross."] }
            let t = typ(buf); guard !t.isEmpty else { return ["fehler": "Der Tresor nimmt PDFs und Bilder (PNG, JPEG)."] }
            if t != "pdf", a["geprueft"] as? Bool != true, !(await PDFWerk.bildOK(buf)) { return ["fehler": "Lumen hat dieses Bild nicht übernommen."] }
            let vorschau = bytes(a["vorschau"], max: 2_000_000)
            if let v = vorschau, !(await PDFWerk.bildOK(v)) { return ["fehler": "Lumen hat diese Datei nicht übernommen."] }
            guard let fid = werk("neueId") as? String else { return ["fehler": "Der Dateitresor liess sich nicht öffnen."] }
            let vid = vorschau != nil ? (werk("neueId") as? String ?? "") : ""
            guard ablegen(buf, dDatei(fid)) else { return ["fehler": "Die Datei konnte nicht gesichert werden."] }
            if let v = vorschau, !vid.isEmpty { _ = ablegen(v, vDatei(vid)) }
            var meta = a; meta.removeValue(forKey: "daten"); meta.removeValue(forKey: "vorschau")
            meta["fid"] = fid; meta["vid"] = vid; meta["typ"] = t; meta["groesse"] = buf.count
            guard let d = werk("hinzufuegen", meta) as? [String: Any], let id = d["id"] as? String else {
                wegwerfen(dDatei(fid)); if !vid.isEmpty { wegwerfen(vDatei(vid)) }
                return ["fehler": "Die Datei konnte nicht gesichert werden."]
            }
            kalender(d)
            return ["ok": true, "id": id, "ansicht": werk("ansicht") ?? NSNull()]
        case "aendern":
            guard let id = a["id"] as? String, let d = werk("aendern", ["id": id, "felder": a["felder"] ?? [String: Any]()]) as? [String: Any] else { return ["fehler": "Das Dokument gibt es nicht mehr."] }
            kalender(d)
            return ["ok": true, "ansicht": werk("ansicht") ?? NSNull()]
        case "inhalt":
            guard let id = a["id"] as? String, let buf = bytes(a["daten"]) else { return ["fehler": "Die Datei ist leer oder zu gross."] }
            let t = typ(buf); guard !t.isEmpty else { return ["fehler": "Die Datei ist leer oder zu gross."] }
            if t != "pdf", !(await PDFWerk.bildOK(buf)) { return ["fehler": "Lumen hat dieses Bild nicht übernommen."] }
            let vorschau = bytes(a["vorschau"], max: 2_000_000)
            guard let fid = werk("neueId") as? String else { return ["fehler": "Der Dateitresor liess sich nicht öffnen."] }
            let vid = vorschau != nil ? (werk("neueId") as? String ?? "") : ""
            guard ablegen(buf, dDatei(fid)) else { return ["fehler": "Die Datei konnte nicht gesichert werden."] }
            if let v = vorschau, !vid.isEmpty { _ = ablegen(v, vDatei(vid)) }
            guard let alt = werk("inhalt", ["id": id, "fid": fid, "vid": vid, "typ": t, "groesse": buf.count]) as? [String: Any] else { return ["fehler": "Das Dokument gibt es nicht mehr."] }
            if let f = alt["fid"] as? String, !f.isEmpty { wegwerfen(dDatei(f)) }
            if let v = alt["vid"] as? String, !v.isEmpty { wegwerfen(vDatei(v)) }
            if let felder = a["felder"] { _ = werk("aendern", ["id": id, "felder": felder]) }
            return ["ok": true, "ansicht": werk("ansicht") ?? NSNull()]
        case "loeschen":
            guard let id = arg as? String else { return nil }
            guard let d = werk("dok", id) as? [String: Any] else { return ["ok": true, "ansicht": werk("ansicht") ?? NSNull()] }
            guard await bestaetigen("«\(d["titel"] as? String ?? "")» aus dem Dateitresor löschen?", "Die verschlüsselte Datei wird von diesem iPhone entfernt.") else { return ["ok": false] }
            kalender(d, weg: true)
            if let w = werk("loeschen", id) as? [String: Any] {
                if let f = w["fid"] as? String { wegwerfen(dDatei(f)) }
                if let v = w["vid"] as? String, !v.isEmpty { wegwerfen(vDatei(v)) }
            }
            return ["ok": true, "ansicht": werk("ansicht") ?? NSNull()]
        case "kategorie":
            let ok = werk("kategorie", arg) as? Bool ?? false
            return ["ok": ok, "ansicht": werk("ansicht") ?? NSNull()]
        case "erledigt":
            _ = werk("erledigt", arg)
            return ["ok": true, "ansicht": werk("ansicht") ?? NSNull()]
        case "exportieren":
            guard let id = arg as? String, let d = werk("dok", id) as? [String: Any], let fid = d["fid"] as? String, let b = holen(dDatei(fid)) else { return ["fehler": "Diese Datei liess sich nicht öffnen."] }
            let t = d["typ"] as? String ?? "pdf"
            let name = sauber(d["titel"] as? String ?? "Dokument") + "." + t
            return await QRTool.teilen(b, name: name) ? ["ok": true, "pfad": ""] : NSNull()
        case "inDokumente":
            guard let buf = bytes(a["daten"]), typ(buf) == "pdf" else { return ["fehler": "Die Datei ist leer oder zu gross."] }
            let name = sauber(a["name"] as? String ?? "Scan")
            var u = Reading.docsFolder.appendingPathComponent(name + ".pdf"), i = 2
            while FileManager.default.fileExists(atPath: u.path) { u = Reading.docsFolder.appendingPathComponent("\(name) \(i).pdf"); i += 1 }
            guard (try? buf.write(to: u, options: .completeFileProtectionUntilFirstUserAuthentication)) != nil else { return ["fehler": "Die Datei konnte nicht gesichert werden."] }
            if a["oeffnen"] as? Bool == true { Navigation.shared.closePages(); Task { @MainActor in try? await Task.sleep(nanoseconds: 400_000_000); Navigation.shared.openSeite("dokumente") } }
            return ["ok": true, "pfad": u.lastPathComponent]
        default:
            return nil
        }
    }

    private static var oeffne = ""
    static func oeffnen(_ id: String) { oeffne = id; Navigation.shared.openSeite("dateitresor") }

    private static func sauber(_ s: String) -> String {
        let t = String(s.unicodeScalars.filter { !"/\\:*?\"<>|".unicodeScalars.contains($0) && $0.value >= 32 }).trimmingCharacters(in: .whitespaces)
        return t.isEmpty ? "Dokument" : String(t.prefix(120))
    }

    private static func dateiLesen(_ u: URL) async -> [String: Any] {
        let name = u.lastPathComponent
        guard let d = try? Data(contentsOf: u) else { return ["name": name, "fehler": "Die Datei liess sich nicht lesen."] }
        guard d.count <= maxDatei else { return ["name": name, "fehler": "Die Datei ist zu gross."] }
        var t = typ(d), daten = d
        if t == "pdf" { daten = PDFWerk.lesbar(d) }   // geschützte PDFs kommen lesbar in den Tresor, dort verschlüsselt Lumen sie selbst
        if t.isEmpty, let bild = UIImage(data: d), let j = bild.jpegData(compressionQuality: 0.9) { daten = j; t = "jpg" }   // z. B. HEIC-Fotos
        guard !t.isEmpty else { return ["name": name, "fehler": "Der Tresor nimmt PDFs und Bilder (PNG, JPEG)."] }
        if t != "pdf", !(await PDFWerk.bildOK(daten)) { return ["name": name, "fehler": "Lumen hat dieses Bild nicht übernommen."] }
        return ["name": name, "typ": t, "daten": dataURL(daten, t), "geprueft": t != "pdf"]
    }

    private static func bestaetigen(_ titel: String, _ text: String) async -> Bool {
        guard let top = lumenOben() else { return false }
        return await withCheckedContinuation { c in
            let a = UIAlertController(title: titel, message: text, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: String(localized: "Abbrechen"), style: .cancel) { _ in c.resume(returning: false) })
            a.addAction(UIAlertAction(title: String(localized: "Löschen"), style: .destructive) { _ in c.resume(returning: true) })
            top.present(a, animated: true)
        }
    }

    /// Ablaufdatum auch im Lumen-Kalender (ganztägiger Termin, nur auf diesem Gerät)
    private static func kalender(_ d: [String: Any], weg: Bool = false) {
        guard let id = d["id"] as? String else { return }
        let alt = werk("termin", id) as? String ?? ""
        if !weg, d["kalender"] as? Bool == true, let ab = d["ablauf"] as? String, !ab.isEmpty {
            var x: [String: Any] = ["t": I18n.t("{0} läuft ab", d["titel"] as? String ?? ""), "datum": ab, "ganz": true, "erin": NSNull(), "farbe": "wein", "notiz": "Dateitresor"]
            if !alt.isEmpty { x["id"] = alt }
            if let r = LumenCalendar.terminSetzen(x), r["ok"] as? Bool == true, let nid = r["id"] as? String, nid != alt { _ = werk("terminSetzen", ["id": id, "termin": nid]) }
        } else if !alt.isEmpty {
            LumenCalendar.terminLoeschen(alt); _ = werk("terminSetzen", ["id": id, "termin": ""])
        }
    }

    // MARK: Erinnerungen

    private static var planT: Task<Void, Never>?
    private static func geaendert() {
        planT?.cancel()
        planT = Task { @MainActor in try? await Task.sleep(nanoseconds: 600_000_000); if !Task.isCancelled { erinnerungenPlanen() } }
    }
    static func erinnerungenPlanen() {
        guard FileManager.default.fileExists(atPath: indexFile.path) else { return }
        let liste = (werk("geplant") as? [[String: Any]] ?? []).map { x -> [String: Any] in
            var y = x // in der Sprache von Lumen
            for k in ["title", "body"] { if let s = x[k] as? String { y[k] = I18n.satz(s) } }
            return y
        }
        let center = UNUserNotificationCenter.current()
        center.getPendingNotificationRequests { reqs in
            center.removePendingNotificationRequests(withIdentifiers: reqs.map(\.identifier).filter { $0.hasPrefix("lumen.dt.") })
            for x in liste {
                guard let id = x["id"] as? String, let ms = (x["zeit"] as? NSNumber)?.doubleValue else { continue }
                let s = ms / 1000 - Date().timeIntervalSince1970; guard s > 1 else { continue }
                let c = UNMutableNotificationContent()
                c.title = x["title"] as? String ?? ""; c.body = x["body"] as? String ?? ""; c.sound = .default
                c.userInfo = ["dok": x["dok"] as? String ?? ""]
                center.add(UNNotificationRequest(identifier: "lumen.dt." + id, content: c, trigger: UNTimeIntervalNotificationTrigger(timeInterval: s, repeats: false)))
            }
        }
    }
}

/// Dokumenten-Scanner von iOS (Ränder, Begradigen, mehrere Seiten) → Seiten als JPEG-data-URLs
@MainActor
final class DokScanner: NSObject, VNDocumentCameraViewControllerDelegate {
    static let shared = DokScanner()
    private var fertig: CheckedContinuation<[String]?, Never>?

    func starten(von vc: UIViewController) async -> [String]? {
        guard VNDocumentCameraViewController.isSupported, fertig == nil else { return nil }
        return await withCheckedContinuation { c in
            fertig = c
            let k = VNDocumentCameraViewController(); k.delegate = self
            vc.present(k, animated: true)
        }
    }
    private func ende(_ s: [String]?) { let f = fertig; fertig = nil; f?.resume(returning: s) }

    nonisolated func documentCameraViewController(_ c: VNDocumentCameraViewController, didFinishWith scan: VNDocumentCameraScan) {
        var seiten: [String] = []
        for i in 0..<min(scan.pageCount, 60) {
            let bild = scan.imageOfPage(at: i)
            // höchstens 2400 Pixel lang: genug für Text, nicht zu gross fürs PDF
            let f = min(1, 2400 / max(bild.size.width, bild.size.height))
            let r = UIGraphicsImageRenderer(size: CGSize(width: bild.size.width * f, height: bild.size.height * f))
            let klein = r.image { _ in bild.draw(in: CGRect(origin: .zero, size: r.format.bounds.size)) }
            if let d = klein.jpegData(compressionQuality: 0.85) { seiten.append("data:image/jpeg;base64," + d.base64EncodedString()) }
        }
        MainActor.assumeIsolated { c.dismiss(animated: true); ende(seiten) }
    }
    nonisolated func documentCameraViewControllerDidCancel(_ c: VNDocumentCameraViewController) {
        MainActor.assumeIsolated { c.dismiss(animated: true); ende(nil) }
    }
    nonisolated func documentCameraViewController(_ c: VNDocumentCameraViewController, didFailWithError error: Error) {
        MainActor.assumeIsolated { c.dismiss(animated: true); ende(nil) }
    }
}

/// Texterkennung mit Apple Vision, für ocr.js (Dateitresor, Scannen, PDF-Bearbeiter):
/// → { text, zeilen: [{ t, x, y, w, h, woerter: [{ t, x, y, w, h, sicherheit }] }] } in Pixeln des Bildes
enum Texterkennung {
    static func handle(_ cmd: String, _ arg: Any?) async -> Any? {
        guard cmd == "erkennen", let a = arg as? [String: Any], let d = await MainActor.run(body: { Dateitresor.bytes(a["bild"], max: 30_000_000) }),
              let bild = UIImage(data: d)?.cgImage else { return ["fehler": "Die Texterkennung ging nicht."] }
        let sp = a["sprache"] as? String ?? "de"
        let sprachen = ["de": ["de-DE", "en-US"], "fr": ["fr-FR", "en-US"], "it": ["it-IT", "en-US"], "en": ["en-US", "de-DE"]][sp] ?? ["de-DE", "en-US"]
        return await Task.detached(priority: .userInitiated) { erkennen(bild, sprachen) }.value
    }

    nonisolated static func erkennen(_ bild: CGImage, _ sprachen: [String]) -> [String: Any] {
        let W = CGFloat(bild.width), H = CGFloat(bild.height)
        var zeilen: [[String: Any]] = []
        let req = VNRecognizeTextRequest { r, _ in
            for o in (r.results as? [VNRecognizedTextObservation]) ?? [] {
                guard let c = o.topCandidates(1).first else { continue }
                let s = c.string, conf = Int((c.confidence * 100).rounded())
                func kasten(_ b: CGRect) -> [String: Any] { ["x": b.minX * W, "y": (1 - b.maxY) * H, "w": b.width * W, "h": b.height * H] }
                var woerter: [[String: Any]] = []
                s.enumerateSubstrings(in: s.startIndex..<s.endIndex, options: .byWords) { w, r, _, _ in
                    guard let w, let box = try? c.boundingBox(for: r) else { return }
                    var x = kasten(box.boundingBox); x["t"] = w; x["sicherheit"] = conf
                    woerter.append(x)
                }
                if woerter.isEmpty { var x = kasten(o.boundingBox); x["t"] = s; x["sicherheit"] = conf; woerter.append(x) }
                var z = kasten(o.boundingBox); z["t"] = s; z["woerter"] = woerter
                zeilen.append(z)
            }
        }
        req.recognitionLevel = .accurate
        req.usesLanguageCorrection = true
        req.recognitionLanguages = sprachen
        try? VNImageRequestHandler(cgImage: bild).perform([req])
        return ["text": zeilen.compactMap { $0["t"] as? String }.joined(separator: "\n"), "zeilen": zeilen]
    }
}

// MARK: Abgleich (wie AB.dateitresor am Mac): Liste im Bereich, Dateien einzeln verschlüsselt in Abgleich/dateitresor/
extension Dateitresor {
    /// Für «Alles finden»: Liste samt erkanntem Text (nur im Speicher), nil ohne Tresor
    static func fuerSuche() -> [String: Any]? {
        guard !fehler, FileManager.default.fileExists(atPath: indexFile.path), let l = werk("alle") as? [[String: Any]] else { return nil }
        return ["dokumente": l, "eigene": (werk("ansicht") as? [String: Any])?["kategorien"] ?? [Any]()]
    }
    static func abLesen() throws -> Any {
        if fehler { throw Abgleich.Fehler.text("Der Dateitresor liess sich auf diesem iPhone nicht öffnen.") }
        guard let r = werk("abLesen") as? [String: Any] else { throw Abgleich.Fehler.text("Der Dateitresor liess sich nicht öffnen.") }
        for d in (r["dokumente"] as? [[String: Any]]) ?? [] {
            if let fid = d["fid"] as? String { Abgleich.dtFernAblegen(fid, "d") { holen(dDatei(fid)) } }
            if let vid = d["vid"] as? String, !vid.isEmpty { Abgleich.dtFernAblegen(vid, "v") { holen(vDatei(vid)) } }
        }
        return r
    }
    static func abSchreiben(_ m: [String: Any]) async {
        for d in (m["dokumente"] as? [[String: Any]]) ?? [] {
            guard let fid = d["fid"] as? String, fid.range(of: "^[a-f0-9]{24}$", options: .regularExpression) != nil else { continue }
            if !FileManager.default.fileExists(atPath: dDatei(fid).path), let b = Abgleich.dtFernHolen(fid, "d") { _ = ablegen(b, dDatei(fid)) }
            if let vid = d["vid"] as? String, vid.range(of: "^[a-f0-9]{24}$", options: .regularExpression) != nil,
               !FileManager.default.fileExists(atPath: vDatei(vid).path), let b = Abgleich.dtFernHolen(vid, "v"),
               await Abgleich.bildOK("data:image/jpeg;base64," + b.base64EncodedString()) { _ = ablegen(b, vDatei(vid)) }
        }
        let weg = werk("abSchreiben", m) as? [[String]] ?? []
        for w in weg where w.count == 2 { wegwerfen(w[1] == "v" ? vDatei(w[0]) : dDatei(w[0])) }
        for d in werk("alle") as? [[String: Any]] ?? [] { kalender(d) }
        erinnerungenPlanen()
    }
}
