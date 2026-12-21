import Foundation
import PDFKit
import UIKit
import Compression

/// Heruntergeladene Dokumente prüfen, bevor sie gespeichert werden (21.12., wie am Mac):
/// PDF: Seiten als Bild und Text; Office, EPUB, Pages/Numbers/Keynote (ZIP): eingebettete Bilder und Text.
/// Alles auf dem Gerät.
enum DokumentPruefung {
    static let zipTypen: Set<String> = ["docx", "xlsx", "xlsm", "pptx", "odt", "ods", "odp", "epub", "pages", "numbers", "key"]
    private static let bildEndungen: Set<String> = ["jpg", "jpeg", "png", "gif", "webp", "heic", "bmp", "tif", "tiff"]

    enum Ergebnis { case ok, bild, text, unlesbar }

    static func pruefen(_ datei: URL, ext: String, strict: Bool) async -> Ergebnis {
        if ext == "pdf" { return await pdf(datei, strict: strict) }
        if zipTypen.contains(ext) { return await zip(datei, strict: strict) }
        return .ok
    }

    // MARK: PDF

    private static func pdf(_ datei: URL, strict: Bool) async -> Ergebnis {
        guard let doc = PDFDocument(url: datei) else { return .unlesbar }
        if doc.isLocked { return .unlesbar }
        if let text = doc.string, await TextFilter.bad(String(text.prefix(100_000))) { return .text }
        // Höchstens 60 Seiten; bei langen Dokumenten gleichmässig verteilt
        let n = doc.pageCount, max = 60
        let seiten = n <= max ? Array(0..<n) : (0..<max).map { $0 * n / max }
        for i in seiten {
            guard let seite = doc.page(at: i) else { continue }
            let bild = seite.thumbnail(of: CGSize(width: 448, height: 448), for: .mediaBox)
            if await bildSchlecht(bild, strict: strict) { return .bild }
        }
        return .ok
    }

    // MARK: ZIP-Dokumente

    private static func zip(_ datei: URL, strict: Bool) async -> Ergebnis {
        guard let daten = try? Data(contentsOf: datei, options: .mappedIfSafe), let eintraege = ZipLeser.eintraege(daten) else { return .unlesbar }
        var text = "", bilder = 0
        for e in eintraege {
            let ext = (e.name as NSString).pathExtension.lowercased()
            if bildEndungen.contains(ext), bilder < 80, e.groesse < 30_000_000 {
                guard let d = ZipLeser.inhalt(daten, e), let img = UIImage(data: d) else { continue }
                bilder += 1
                if img.size.width < 48 || img.size.height < 48 { continue }
                if await bildSchlecht(img, strict: strict) { return .bild }
            } else if ["xml", "xhtml", "html", "htm"].contains(ext), text.count < 200_000, e.groesse < 20_000_000,
                      let d = ZipLeser.inhalt(daten, e), let s = String(data: d, encoding: .utf8) {
                text += " " + s.replacingOccurrences(of: "<[^>]+>", with: " ", options: .regularExpression)
            }
        }
        if !text.isEmpty, await TextFilter.bad(String(text.prefix(200_000))) { return .text }
        return .ok
    }

    private static func bildSchlecht(_ img: UIImage, strict: Bool) async -> Bool {
        guard let jpg = Classifier.shrink(img) else { return false }
        let r = await Classifier.shared.classify(src: "dokument", dataUrl: "data:image/jpeg;base64," + jpg.base64EncodedString())
        guard r["ok"] as? Bool == true, let s = r["scores"] as? [String: Any] else { return strict }
        return Verdict.isBad(s, strict: strict)
    }
}

/// Kleiner ZIP-Leser (Zentralverzeichnis; gespeichert oder Deflate). Reicht für Office-, EPUB- und iWork-Dateien.
enum ZipLeser {
    struct Eintrag { let name: String; let methode: UInt16; let gepackt: Int; let groesse: Int; let kopf: Int }

    private static func u16(_ d: Data, _ o: Int) -> Int { o + 2 <= d.count ? Int(d[d.startIndex + o]) | Int(d[d.startIndex + o + 1]) << 8 : 0 }
    private static func u32(_ d: Data, _ o: Int) -> Int { u16(d, o) | u16(d, o + 2) << 16 }

    static func eintraege(_ d: Data) -> [Eintrag]? {
        // Ende des Zentralverzeichnisses suchen (höchstens 64 KB Kommentar)
        let unten = Swift.max(0, d.count - 65_557)
        var eocd = -1, i = d.count - 22
        while i >= unten { if u32(d, i) == 0x06054b50 { eocd = i; break }; i -= 1 }
        guard eocd >= 0 else { return nil }
        let anzahl = u16(d, eocd + 10)
        var o = u32(d, eocd + 16)
        var liste: [Eintrag] = []
        for _ in 0..<anzahl {
            guard o + 46 <= d.count, u32(d, o) == 0x02014b50 else { break }
            let methode = UInt16(u16(d, o + 10)), gepackt = u32(d, o + 20), groesse = u32(d, o + 24)
            let nl = u16(d, o + 28), xl = u16(d, o + 30), kl = u16(d, o + 32), kopf = u32(d, o + 42)
            guard o + 46 + nl <= d.count else { break }
            let name = String(data: d.subdata(in: d.startIndex + o + 46 ..< d.startIndex + o + 46 + nl), encoding: .utf8) ?? ""
            liste.append(Eintrag(name: name, methode: methode, gepackt: gepackt, groesse: groesse, kopf: kopf))
            o += 46 + nl + xl + kl
        }
        return liste
    }

    static func inhalt(_ d: Data, _ e: Eintrag) -> Data? {
        let k = e.kopf
        guard k + 30 <= d.count, u32(d, k) == 0x04034b50 else { return nil }
        let start = k + 30 + u16(d, k + 26) + u16(d, k + 28)
        guard start + e.gepackt <= d.count, e.groesse > 0 else { return nil }
        let roh = d.subdata(in: d.startIndex + start ..< d.startIndex + start + e.gepackt)
        if e.methode == 0 { return roh }
        guard e.methode == 8 else { return nil }
        // COMPRESSION_ZLIB ist rohes Deflate (RFC 1951), genau das Format in ZIP-Dateien
        var aus = Data(count: e.groesse)
        let n = aus.withUnsafeMutableBytes { (ziel: UnsafeMutableRawBufferPointer) -> Int in
            roh.withUnsafeBytes { (quelle: UnsafeRawBufferPointer) -> Int in
                guard let z = ziel.bindMemory(to: UInt8.self).baseAddress, let q = quelle.bindMemory(to: UInt8.self).baseAddress else { return 0 }
                return compression_decode_buffer(z, e.groesse, q, roh.count, nil, COMPRESSION_ZLIB)
            }
        }
        return n == e.groesse ? aus : nil
    }
}
