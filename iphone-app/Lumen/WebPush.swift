import CryptoKit
import Foundation

/// Rechnen für die Sofort-Meldungen (gleich wie mac-app/lib/meldung.js), ohne Oberfläche:
/// Werkzeuge/meldung-test prüft es mit dem Beispiel aus der Norm und einem Link aus der Mac-App.
enum WebPush {
    struct Abo: Codable, Equatable { var id: String; var e: String; var p: String; var a: String; var vp: String; var vd: String; var g: String; var seit: Double; var ok: Double?; var fehler: String?; var weg: Bool? }

    // Nur bekannte Mitteilungsdienste der Browser: Ein Link darf Lumen nicht an beliebige Adressen schicken lassen
    static let dienste = ["push.apple.com", "fcm.googleapis.com", "android.googleapis.com", "push.services.mozilla.com", "notify.windows.com"]
    private static let kontakt = "mailto:kontakt.lumen@icloud.com"

    static func b64url(_ d: Data) -> String {
        d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
    static func vonB64url(_ s: String) -> Data? {
        var t = s.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while t.count % 4 != 0 { t += "=" }
        return Data(base64Encoded: t)
    }
    static func dienstErlaubt(_ e: String) -> Bool {
        guard let u = URL(string: e), u.scheme == "https", u.port == nil, u.user == nil, let h = u.host?.lowercased() else { return false }
        return dienste.contains { h == $0 || (!$0.hasSuffix("googleapis.com") && h.hasSuffix("." + $0)) }
    }

    static func aboAusLink(_ blob: String, _ freigabe: Data) -> Abo? {
        struct Inhalt: Decodable { var e: String; var p: String; var a: String; var vp: String; var vd: String; var g: String? }
        guard let roh = vonB64url(blob), roh.count >= 48, roh.count <= 3000 else { return nil }
        let key = HKDF<SHA256>.deriveKey(inputKeyMaterial: SymmetricKey(data: freigabe), salt: Data(), info: Data("lumen-meldung-abo".utf8), outputByteCount: 32)
        guard let box = try? AES.GCM.SealedBox(combined: roh), let klar = try? AES.GCM.open(box, using: key),
              let o = try? JSONDecoder().decode(Inhalt.self, from: klar), o.e.count <= 1000, dienstErlaubt(o.e),
              vonB64url(o.p)?.count == 65, vonB64url(o.a)?.count == 16, vonB64url(o.vp)?.count == 65, vonB64url(o.vd)?.count == 32 else { return nil }
        let g = String((o.g ?? "").filter { $0.isLetter || $0.isNumber || " .'-".contains($0) }.prefix(30))
        return Abo(id: UUID().uuidString, e: o.e, p: o.p, a: o.a, vp: o.vp, vd: o.vd, g: g, seit: (Date().timeIntervalSince1970 * 1000).rounded())
    }

    /// RFC 8291, aes128gcm. salt und eigen sind nur für die Prüfung mit dem Beispiel aus der Norm vorgegeben.
    static func verschluesseln(_ klar: Data, p256dh: String, auth: String, salt fest: Data? = nil, eigen: P256.KeyAgreement.PrivateKey = .init()) -> Data? {
        guard let ua = vonB64url(p256dh), let geheim = vonB64url(auth), geheim.count == 16,
              let empfaenger = try? P256.KeyAgreement.PublicKey(x963Representation: ua),
              let shared = try? eigen.sharedSecretFromKeyAgreement(with: empfaenger) else { return nil }
        let pub = eigen.publicKey.x963Representation
        let salt = fest ?? zufall(16)
        let ikm = shared.hkdfDerivedSymmetricKey(using: SHA256.self, salt: geheim, sharedInfo: Data("WebPush: info\0".utf8) + ua + pub, outputByteCount: 32)
        let cek = HKDF<SHA256>.deriveKey(inputKeyMaterial: ikm, salt: salt, info: Data("Content-Encoding: aes128gcm\0".utf8), outputByteCount: 16)
        let n = HKDF<SHA256>.deriveKey(inputKeyMaterial: ikm, salt: salt, info: Data("Content-Encoding: nonce\0".utf8), outputByteCount: 12).withUnsafeBytes { Data($0) }
        guard let nonce = try? AES.GCM.Nonce(data: n), let box = try? AES.GCM.seal(klar + Data([2]), using: cek, nonce: nonce) else { return nil }
        return salt + Data([0, 0, 16, 0, UInt8(pub.count)]) + pub + box.ciphertext + box.tag   // Blockgrösse 4096
    }

    /// Ausweis beim Mitteilungsdienst (VAPID, RFC 8292) mit dem Schlüssel aus dem Begleiter
    static func vapid(_ endpoint: String, pub: String, priv: String, jetzt: Date = Date()) -> String? {
        guard let u = URL(string: endpoint), let host = u.host, let d = vonB64url(priv), let key = try? P256.Signing.PrivateKey(rawRepresentation: d),
              b64url(key.publicKey.x963Representation) == pub else { return nil }
        let inhalt: [String: Any] = ["aud": "https://" + host, "exp": Int(jetzt.timeIntervalSince1970) + 12 * 3600, "sub": kontakt]
        guard let j = try? JSONSerialization.data(withJSONObject: inhalt, options: .withoutEscapingSlashes) else { return nil }
        let t = b64url(Data(#"{"typ":"JWT","alg":"ES256"}"#.utf8)) + "." + b64url(j)
        guard let sig = try? key.signature(for: Data(t.utf8)) else { return nil }
        return "vapid t=" + t + "." + b64url(sig.rawRepresentation) + ", k=" + pub
    }
    private static func zufall(_ n: Int) -> Data { SymmetricKey(size: SymmetricKeySize(bitCount: n * 8)).withUnsafeBytes { Data($0) } }
}
