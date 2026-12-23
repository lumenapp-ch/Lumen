import Foundation
import UIKit
import UniformTypeIdentifiers

/// Anhänge in Mail (wie main.js am Mac): Bilder prüft Lumen, bevor man sie öffnen kann, Programme bleiben gesperrt,
/// Gesichertes liegt nach denselben Regeln wie andere Downloads unter Lumen › Downloads.
/// Welche Dateien gesperrt sind, steht in mac-app/lib/mail-anhang.js (über Suche.swift).
@MainActor
enum MailAnhang {
    static let hoechstens = 20 * 1024 * 1024
    private static let programm = "Programme öffnet Lumen nicht aus Mails."
    private static let zuGross = "Zusammen dürfen die Anhänge höchstens 20 MB gross sein."

    // MARK: Anhänge der geöffneten Mail (nur im Arbeitsspeicher, höchstens drei Mails)

    private static var speicher: [(key: String, liste: [Mime.Anhang])] = []
    private static var urteile: [String: String] = [:]     // je Bild: "" = unbedenklich, sonst der Grund
    private static var gesichert: [String: URL] = [:]

    static func key(_ konto: String, _ ordner: String, _ uid: Int) -> String { konto + "|" + ordner + "|" + String(uid) }
    static func merken(_ key: String, _ l: [Mime.Anhang]) {
        speicher.removeAll { $0.key == key }
        speicher.append((key, l))
        func summe() -> Int { speicher.reduce(0) { n, s in n + s.liste.reduce(0) { $0 + $1.daten.count } } }
        while speicher.count > 1 && (speicher.count > 3 || summe() > 40_000_000) { speicher.removeFirst() }
    }
    static func gemerkt(_ key: String) -> [Mime.Anhang]? { speicher.first { $0.key == key }?.liste }
    static func liste(_ l: [Mime.Anhang]) -> [[String: Any]] {
        var out: [[String: Any]] = []
        for (i, x) in l.enumerated() where !x.imText {
            out.append(["i": i, "name": Suche.mailName(x.name), "size": x.daten.count, "art": Suche.mailArt(x.name, x.typ)])
        }
        return out
    }

    static func handle(_ cmd: String, _ a: [String: Any], key: String, alle: [Mime.Anhang]) async -> [String: Any] {
        if cmd == "anhaengeVon" { return await mitnehmen(a, key: key, alle: alle) }
        guard let i = (a["i"] as? NSNumber)?.intValue, alle.indices.contains(i) else {
            return ["ok": false, "error": "Der Anhang ist nicht mehr da. Öffne die Mail nochmals."]
        }
        let x = alle[i], name = Suche.mailName(x.name), art = Suche.mailArt(x.name, x.typ), id = key + "|" + String(i)
        if art == "programm" { return ["ok": false, "error": programm] }
        switch cmd {
        case "anhangSichern":
            let (ziel, grund) = await sichern(x, name: name, art: art, id: id)
            guard let ziel else { return ["ok": false, "error": grund] }
            return ["ok": true, "name": ziel.lastPathComponent]
        case "anhangOeffnen":
            guard art == "seite" else { return ["ok": false, "error": programm] }
            let (ziel, grund) = await sichern(x, name: name, art: art, id: id)
            guard let ziel else { return ["ok": false, "error": grund] }
            Reading.pageQ["dokumente"] = "Downloads/" + ziel.lastPathComponent
            Task { @MainActor in
                try? await Task.sleep(nanoseconds: 200_000_000)
                Navigation.shared.openSeite("dokumente")
            }
            return ["ok": true, "name": ziel.lastPathComponent]
        default:   // anhangPruefen, anhangZeigen
            guard art == "bild" else { return ["ok": true] }
            let grund = await bildUrteil(x, id: id)
            if !grund.isEmpty { return ["ok": false, "error": grund] }
            if cmd == "anhangPruefen" { return ["ok": true] }
            // Als JPEG verkleinert zeigen: sehr grosse Fotos sprengen sonst den Speicher der Seite
            guard let b = UIImage(data: x.daten), let jpg = verkleinert(b) else { return ["ok": false, "error": "Bild konnte nicht geprüft werden."] }
            return ["ok": true, "url": "data:image/jpeg;base64," + jpg.base64EncodedString()]
        }
    }

    private static func verkleinert(_ b: UIImage) -> Data? {
        let m = max(b.size.width, b.size.height), f = m > 2400 ? 2400 / m : 1
        let gr = CGSize(width: max(1, b.size.width * f), height: max(1, b.size.height * f))
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: gr, format: format).image { _ in b.draw(in: CGRect(origin: .zero, size: gr)) }.jpegData(compressionQuality: 0.88)
    }

    private static func temp(_ x: Mime.Anhang, _ name: String) -> URL? {
        let ext = (name as NSString).pathExtension.lowercased()
        let u = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + "." + (ext.isEmpty ? "dat" : ext))
        do { try x.daten.write(to: u, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication]); return u } catch { return nil }
    }

    private static func bildUrteil(_ x: Mime.Anhang, id: String) async -> String {
        if let u = urteile[id] { return u }
        let s = AppStore.shared.settings
        var grund = ""
        if s.enabled && s.imageFilter {
            guard let u = temp(x, Suche.mailName(x.name)) else { return "Bild konnte nicht geprüft werden." }
            defer { try? FileManager.default.removeItem(at: u) }
            if await !Classifier.shared.isImageFileOK(u, strict: s.strict) {
                grund = "Das Bild ist unangemessen."
                AppStore.shared.stats.images += 1
                Report.count("images")
            }
        }
        if urteile.count > 300 { urteile.removeAll() }
        urteile[id] = grund
        return grund
    }

    /// Nach denselben Regeln wie ein Download im Browser (BrowserModel.download)
    private static func sichern(_ x: Mime.Anhang, name: String, art: String, id: String) async -> (URL?, String) {
        if let da = gesichert[id], FileManager.default.fileExists(atPath: da.path) { return (da, "") }
        let s = AppStore.shared.settings, ext = (name as NSString).pathExtension.lowercased()
        if art == "bild" {
            let grund = await bildUrteil(x, id: id)
            if !grund.isEmpty { return (nil, grund) }
        } else if s.enabled {
            if ext == "pdf" || DokumentPruefung.zipTypen.contains(ext) {
                guard let u = temp(x, name) else { return (nil, "Die Datei konnte nicht gesichert werden.") }
                defer { try? FileManager.default.removeItem(at: u) }
                let r = await DokumentPruefung.pruefen(u, ext: ext, strict: s.strict)
                if r == .bild { AppStore.shared.stats.images += 1; Report.count("images") }
                if r == .unlesbar && s.strict { return (nil, "Dieses Dokument konnte nicht geprüft werden und wurde nicht gespeichert.") }
                if r == .bild || r == .text { return (nil, "Dieses Dokument enthält unpassende Inhalte und wurde nicht gespeichert.") }
            } else if s.blockMediaDownloads && !BrowserModel.documentTypes.contains(ext) && ext != "md" && ext != "eml" {
                return (nil, "Dieser Download ist gesperrt. Erlaubt sind Dokumente und geprüfte Bilder.")
            }
        }
        guard let ziel = BrowserModel.shared.uniqueDestination(BrowserModel.downloadsFolder, name),
              (try? x.daten.write(to: ziel, options: .atomic)) != nil else { return (nil, "Die Datei konnte nicht gesichert werden.") }
        gesichert[id] = ziel
        return (ziel, "")
    }

    // MARK: Dateien zum Senden (die Seite kennt nur Nummer, Name und Grösse)

    private static var ausgang: [String: Mime.Anhang] = [:]
    private static var nummer = 0

    private static func dazu(_ x: Mime.Anhang) -> [String: Any] {
        nummer += 1
        let id = "a\(nummer)", name = Suche.mailName(x.name)
        ausgang[id] = Mime.Anhang(name: name, typ: x.typ, daten: x.daten)
        return ["id": id, "name": name, "size": x.daten.count]
    }
    static func weg(_ a: [String: Any]) {
        if a["alle"] as? Bool == true { ausgang.removeAll() } else if let id = a["id"] as? String { ausgang.removeValue(forKey: id) }
    }
    static func waehlen(schon: Int) async -> [String: Any] {
        let urls = await FilePicker.openMehrere([.item], mehrere: true)
        var summe = schon
        for u in urls { summe += (try? u.resourceValues(forKeys: [.fileSizeKey]).fileSize) ?? 0 }
        if summe > hoechstens { return ["ok": false, "error": zuGross] }
        var l: [[String: Any]] = []
        for u in urls {
            guard let d = try? Data(contentsOf: u) else { return ["ok": false, "error": "Die Datei konnte nicht gelesen werden."] }
            l.append(dazu(Mime.Anhang(name: u.lastPathComponent, typ: UTType(filenameExtension: u.pathExtension)?.preferredMIMEType ?? "", daten: d)))
        }
        return ["ok": true, "liste": l]
    }
    /// Beim Weiterleiten und beim Weiterschreiben eines Entwurfs; Gesperrtes geht nicht mit
    private static func mitnehmen(_ a: [String: Any], key: String, alle: [Mime.Anhang]) async -> [String: Any] {
        let entwurf = a["entwurf"] as? Bool == true
        var l: [[String: Any]] = [], fehlt = 0
        for n in (a["nur"] as? [NSNumber] ?? []).prefix(50) {
            let i = n.intValue
            guard alle.indices.contains(i) else { continue }
            let x = alle[i], art = Suche.mailArt(x.name, x.typ)
            if !entwurf {
                if art == "programm" { fehlt += 1; continue }
                if art == "bild" {
                    let grund = await bildUrteil(x, id: key + "|" + String(i))
                    if !grund.isEmpty { fehlt += 1; continue }
                }
            }
            l.append(dazu(x))
        }
        return ["ok": true, "liste": l, "weg": fehlt]
    }
    static func zumSenden(_ ids: Any?) -> [Mime.Anhang] { (ids as? [String] ?? []).compactMap { ausgang[$0] } }
    static func fehler(_ ids: Any?) -> String? {
        let l = zumSenden(ids)
        if l.count < (ids as? [String] ?? []).count { return "Ein Anhang ist nicht mehr da. Bitte hänge ihn nochmals an." }
        return l.reduce(0) { $0 + $1.daten.count } > hoechstens ? zuGross : nil
    }
    static func empfaenger(_ a: [String: Any]) -> (String, String, String) {
        func t(_ k: String) -> String { String((a[k] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines).prefix(4000)) }
        return (t("to"), t("cc"), t("bcc"))
    }
}
