import Foundation
import Security

/// Zweite, massgebende Ablage für die Schutz-Einstellungen: der Schlüsselbund dieses iPhones (nur dieses Gerät).
/// Die Dateien im App-Ordner bleiben als Kopie. Weichen sie ab, gilt der Schlüsselbund.
struct SchutzStand: Equatable {
    var einstellungen: Data?
    var sperre: Data?          // Passwort-Prüfwert der Vertrauensperson
    var eingerichtet = false
}

enum SchutzAblage {
    private static let dienst = "ch.lumen.schutz"
    enum Ergebnis { case daten(Data), fehlt, fehler }

    /// Welcher Stand gilt beim Start?
    /// - Mit Passwort in der Ablage gilt sie immer, auch wenn die Dateien fehlen (Lumen neu installiert).
    /// - Ohne Passwort gilt sie nur, solange es die Dateien gibt; eine Neuinstallation beginnt dann frisch.
    /// - Fehlt ein Teil in der Ablage (erstes Update, neues iPhone), gilt die Datei.
    static func massgebend(ablage: SchutzStand, datei: SchutzStand, mitPasswort: Bool) -> SchutzStand {
        let dateienDa = datei.einstellungen != nil || datei.sperre != nil || datei.eingerichtet
        guard mitPasswort || dateienDa else { return SchutzStand() }
        return SchutzStand(einstellungen: ablage.einstellungen ?? datei.einstellungen,
                           sperre: ablage.sperre ?? datei.sperre,
                           eingerichtet: ablage.eingerichtet || datei.eingerichtet)
    }

    private static func suche(_ name: String) -> [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: dienst, kSecAttrAccount as String: name]
    }

    static func lesen(_ name: String) -> Ergebnis {
        var q = suche(name)
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var out: CFTypeRef?
        let s = SecItemCopyMatching(q as CFDictionary, &out)
        if s == errSecSuccess, let d = out as? Data { return .daten(d) }
        return s == errSecItemNotFound ? .fehlt : .fehler
    }

    /// Misslingt das Schreiben, wird der alte Eintrag entfernt: Sonst käme beim nächsten Start ein veralteter Stand zurück.
    /// behalten: der alte Eintrag ist besser als keiner (Sofort-Meldungen: sonst wäre das Handy still abgehängt).
    @discardableResult
    static func schreiben(_ d: Data, _ name: String, behalten: Bool = false) -> Bool {
        var s = SecItemUpdate(suche(name) as CFDictionary, [kSecValueData as String: d] as CFDictionary)
        if s == errSecItemNotFound {
            var q = suche(name)
            q[kSecValueData as String] = d
            q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
            s = SecItemAdd(q as CFDictionary, nil)
        }
        if s != errSecSuccess && !behalten { loeschen(name) }
        return s == errSecSuccess
    }

    static func loeschen(_ name: String) { SecItemDelete(suche(name) as CFDictionary) }
}
