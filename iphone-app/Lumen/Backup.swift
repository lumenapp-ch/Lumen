import Foundation
import CryptoKit
import CommonCrypto
import UIKit
import UniformTypeIdentifiers

/// Verschlüsselte Tagebuch-Sicherung im selben Format wie am Mac (.lumensicherung):
/// {lumen:'tagebuch', v:2, kdf, salt, iv, tag, data}, AES-256-GCM, Schlüssel per PBKDF2 (mac-app/lib/schluessel.js).
/// Nur Apples eigene Bausteine (CryptoKit, CommonCrypto). Sicherungen von früher (scrypt, ohne kdf.art) öffnet darum nur der Computer.
@MainActor
enum Backup {
    static func run(_ cmd: String, password pw: String) async -> [String: Any] {
        cmd == "backup" ? await backup(pw) : await restore(pw)
    }

    // MARK: Sichern

    private static func backup(_ pw: String) async -> [String: Any] {
        guard pw.count >= 10 else { return ["ok": false, "error": "Das Passwort braucht mindestens 10 Zeichen."] }
        Diary.shared.flushUsage()
        guard let plain = try? JSONSerialization.data(withJSONObject: Diary.shared.data) else { return ["ok": false] }
        let salt = random(16), iv = random(12)
        let out: [String: Any]
        do {
            guard let key = await deriveKey(pw, salt: salt, kdf: kdfNeu) else { return ["ok": false, "error": "Die Sicherung liess sich nicht verschlüsseln."] }
            let box = try AES.GCM.seal(plain, using: SymmetricKey(data: key), nonce: AES.GCM.Nonce(data: iv))
            out = ["lumen": "tagebuch", "v": 2, "kdf": kdfNeu, "salt": salt.base64EncodedString(), "iv": iv.base64EncodedString(),
                   "tag": box.tag.base64EncodedString(), "data": box.ciphertext.base64EncodedString()]
        } catch { return ["ok": false, "error": "Die Sicherung liess sich nicht verschlüsseln."] }
        let name = "Lumen-Tagebuch-" + Diary.todayKey() + ".lumensicherung"
        let tmp = FileManager.default.temporaryDirectory.appendingPathComponent(name)
        do { try JSONSerialization.data(withJSONObject: out).write(to: tmp, options: .atomic) }
        catch { return ["ok": false, "error": "Konnte nicht speichern: " + error.localizedDescription] }
        defer { try? FileManager.default.removeItem(at: tmp) }
        // Ort in der Dateien-App wählen lassen (iCloud Drive, Auf meinem iPhone, ...)
        guard await FilePicker.export(tmp) else { return ["ok": false] }
        Diary.shared.markBackup()
        return ["ok": true, "file": name]
    }

    // MARK: Zurückspielen

    private static func restore(_ pw: String) async -> [String: Any] {
        guard !pw.isEmpty else { return ["ok": false, "error": "Bitte das Passwort der Sicherung eingeben."] }
        guard let url = await FilePicker.open() else { return ["ok": false] }
        let fail: [String: Any] = ["ok": false, "error": "Die Sicherung liess sich nicht öffnen. Stimmt das Passwort?"]
        let access = url.startAccessingSecurityScopedResource()
        defer { if access { url.stopAccessingSecurityScopedResource() } }
        guard let raw = try? Data(contentsOf: url),
              let f = try? JSONSerialization.jsonObject(with: raw) as? [String: Any], f["lumen"] as? String == "tagebuch",
              let salt = Data(base64Encoded: f["salt"] as? String ?? ""), let iv = Data(base64Encoded: f["iv"] as? String ?? ""),
              let tag = Data(base64Encoded: f["tag"] as? String ?? ""), let ct = Data(base64Encoded: f["data"] as? String ?? "")
        else { return fail }
        guard istNeu(f["kdf"]) else {
            return ["ok": false, "error": "Diese Sicherung stammt von einer älteren Lumen-Version. Lade sie am Computer in Lumen und sichere das Tagebuch dort neu, dann lässt sie sich auch hier öffnen."]
        }
        guard let key = await deriveKey(pw, salt: salt, kdf: f["kdf"]) else { return fail }
        guard let nonce = try? AES.GCM.Nonce(data: iv),
              let box = try? AES.GCM.SealedBox(nonce: nonce, ciphertext: ct, tag: tag),
              let plain = try? AES.GCM.open(box, using: SymmetricKey(data: key)),
              let restored = try? JSONSerialization.jsonObject(with: plain) as? [String: Any],
              restored["days"] is [String: Any]
        else { return fail }
        return ["ok": true, "added": Diary.shared.merge(restored)]
    }

    // MARK: Hilfen

    private static func random(_ n: Int) -> Data {
        var b = [UInt8](repeating: 0, count: n)
        _ = SecRandomCopyBytes(kSecRandomDefault, n, &b)
        return Data(b)
    }

    /// Verfahren für neue Dateien, gleich wie in mac-app/lib/schluessel.js
    static let kdfNeu: [String: Any] = ["art": "pbkdf2", "i": 600_000]
    static func istNeu(_ kdf: Any?) -> Bool { (kdf as? [String: Any])?["art"] as? String == "pbkdf2" }

    /// Schlüssel aus Passwort oder Ersatz-Code, läuft im Hintergrund. nil bei einem unbekannten Verfahren.
    static func deriveKey(_ pw: String, salt: Data, kdf: Any?) async -> Data? {
        // Die Zahl steht unverschlüsselt in der Datei: nichts Schwächeres annehmen und nichts, was Lumen lange blockiert
        guard istNeu(kdf), let i = ((kdf as? [String: Any])?["i"] as? NSNumber)?.intValue, (600_000...5_000_000).contains(i) else { return nil }
        return await Task.detached(priority: .userInitiated) { pbkdf2(Data(pw.utf8), salt, runden: i) }.value
    }

    /// PBKDF2-HMAC-SHA256 aus CommonCrypto, 32 Bytes
    nonisolated static func pbkdf2(_ pw: Data, _ salt: Data, runden: Int) -> Data? {
        var out = [UInt8](repeating: 0, count: 32)
        let status = pw.withUnsafeBytes { pp in
            salt.withUnsafeBytes { sp in
                CCKeyDerivationPBKDF(CCPBKDFAlgorithm(kCCPBKDF2),
                                     pp.baseAddress?.assumingMemoryBound(to: CChar.self), pw.count,
                                     sp.baseAddress?.assumingMemoryBound(to: UInt8.self), salt.count,
                                     CCPseudoRandomAlgorithm(kCCPRFHmacAlgSHA256), UInt32(runden), &out, 32)
            }
        }
        return status == Int32(kCCSuccess) ? Data(out) : nil
    }
}

/// Dateien-Auswahl für Sichern und Laden.
@MainActor
final class FilePicker: NSObject, UIDocumentPickerDelegate {
    private var done: (([URL]?) -> Void)?
    private static var current: FilePicker?

    static func export(_ file: URL) async -> Bool {
        await present(UIDocumentPickerViewController(forExporting: [file], asCopy: true)) != nil
    }

    static func open() async -> URL? {
        let type = UTType(filenameExtension: "lumensicherung") ?? .data
        return await present(UIDocumentPickerViewController(forOpeningContentTypes: [type, .json, .data], asCopy: true))?.first
    }

    /// PDF oder Text zum Lesen wählen (Dokumente-Werkzeug)
    static func openDocument() async -> URL? {
        var types: [UTType] = [.pdf, .plainText]
        if let md = UTType(filenameExtension: "md") { types.append(md) }
        return await present(UIDocumentPickerViewController(forOpeningContentTypes: types, asCopy: true))?.first
    }

    /// Ordner wählen (z. B. iCloud Drive) und als Lesezeichen merken.
    /// Mehrere Dateien wählen (PDF-Bearbeiter: Seiten einfügen, zusammenfügen)
    static func openMehrere(_ typen: [UTType], mehrere: Bool) async -> [URL] {
        let vc = UIDocumentPickerViewController(forOpeningContentTypes: typen.isEmpty ? [.pdf] : typen, asCopy: true)
        vc.allowsMultipleSelection = mehrere
        return await present(vc) ?? []
    }

    /// Tabelle (CSV) wählen, z. B. Kontoauszug fürs Haushaltsbuch
    static func openCSV() async -> URL? {
        let typen: [UTType] = [.commaSeparatedText, .plainText, UTType(filenameExtension: "csv") ?? .data]
        return await present(UIDocumentPickerViewController(forOpeningContentTypes: typen, asCopy: true))?.first
    }

    static func folder() async -> URL? {
        await present(UIDocumentPickerViewController(forOpeningContentTypes: [.folder]))?.first
    }

    private static func present(_ vc: UIDocumentPickerViewController) async -> [URL]? {
        guard var top = UIApplication.shared.connectedScenes.compactMap({ ($0 as? UIWindowScene)?.keyWindow }).first?.rootViewController
        else { return nil }
        while let next = top.presentedViewController { top = next }
        let p = FilePicker()
        current = p
        vc.delegate = p
        return await withCheckedContinuation { c in
            p.done = { urls in
                c.resume(returning: urls)
                current = nil
            }
            top.present(vc, animated: true)
        }
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        done?(urls); done = nil
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        done?(nil); done = nil
    }
}
