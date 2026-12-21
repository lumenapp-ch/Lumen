import CryptoKit
import Foundation
import Security

/// Verschlüsselung für persönliche Daten (Profil, Haushaltsbuch) wie lib/tresor.js am Mac:
/// AES-GCM mit einem zufälligen Schlüssel, der nur im Schlüsselbund dieses iPhones liegt.
enum Tresor {
    private static let dienst = "ch.lumen.tresor"
    private static let schluessel: SymmetricKey? = {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: dienst,
                                kSecReturnData as String: true, kSecMatchLimit as String: kSecMatchLimitOne]
        var out: CFTypeRef?
        let status = SecItemCopyMatching(q as CFDictionary, &out)
        if status == errSecSuccess, let d = out as? Data, d.count == 32 { return SymmetricKey(data: d) }
        // Nur wenn es wirklich keinen Schlüssel gibt, einen neuen anlegen. Bei jedem anderen Fehler (z. B. iPhone seit dem
        // Neustart noch nicht entsperrt) den alten nie löschen, sonst wären alle verschlüsselten Daten für immer verloren.
        // Ohne Schlüssel bleibt der Tresor für diesen Start aus; die Bereiche schreiben dann nichts.
        guard status == errSecItemNotFound else { return nil }
        let neu = SymmetricKey(size: .bits256)
        let d = neu.withUnsafeBytes { Data($0) }
        SecItemDelete([kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: dienst] as CFDictionary)
        let add: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: dienst, kSecValueData as String: d,
                                  kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly]
        return SecItemAdd(add as CFDictionary, nil) == errSecSuccess ? neu : nil
    }()

    static var bereit: Bool { schluessel != nil }

    static func verschluesseln(_ d: Data) -> Data? {
        guard let k = schluessel else { return nil }
        return try? AES.GCM.seal(d, using: k).combined
    }
    static func entschluesseln(_ d: Data) -> Data? {
        guard let k = schluessel, let box = try? AES.GCM.SealedBox(combined: d) else { return nil }
        return try? AES.GCM.open(box, using: k)
    }
}
