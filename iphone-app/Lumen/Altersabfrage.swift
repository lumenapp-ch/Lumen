import Foundation

// Altersabfrage für die USA (Apples «Declared Age Range»). Texas verlangt sie seit 4.6.2026, Kalifornien und Alabama ab 1.1.2027,
// Utah ab 6.5.2027, Louisiana ab 1.7.2027. Ob sie bei einer Person nötig ist, weiss nur Apple; sonst fragt Lumen nichts.
// Braucht die Berechtigung com.apple.developer.declared-age-range (aktives Entwicklerkonto) und das SDK ab iOS 26.4. Beides setzt
// archivieren.sh zusammen mit ALTERSABFRAGE. Ohne diese Bedingung ist nichts davon im Programm (Regel 2.5.19).

/// Was Lumen sich merkt: nur, ob jemand unter 18 ist, und nur auf diesem iPhone. Kein Alter, kein Geburtsdatum.
enum Alter {
    #if ALTERSABFRAGE
    static let schluessel = "lumen.unter18", geprueft = "lumen.alterGeprueft"
    static var unter18: Bool { UserDefaults.standard.bool(forKey: schluessel) }
    #else
    static var unter18: Bool { false }
    #endif

    /// Minderjährige schicken dem Herausgeber nichts (wie auf dem iPhone eines Kindes)
    static var versteckt: Set<String> { unter18 ? ["rueckmeldung"] : [] }

    /// Urteil aus Apples Altersspanne. nil = sagt nichts aus, dann bleibt alles, wie es ist.
    static func urteil(von: Int?, bis: Int?) -> Bool? {
        if let von, von >= 18 { return false }
        return bis == nil ? nil : true   // 18 ist die einzige Grenze: Wer eine obere hat, liegt darunter
    }
}

#if ALTERSABFRAGE
import DeclaredAgeRange
import UIKit

@MainActor
enum Altersabfrage {
    private static var laeuft = false

    /// Nach dem Öffnen: Verlangt das Gesetz am Ort der Person eine Altersabfrage, Apple fragen. Höchstens alle 30 Tage,
    /// damit der 18. Geburtstag ankommt. Bei einem Fehler (kein Netz, kein Apple Account) beim nächsten Öffnen nochmals.
    static func pruefen() async {
        let zuletzt = UserDefaults.standard.double(forKey: Alter.geprueft)
        guard !laeuft, Date().timeIntervalSince1970 - zuletzt > 30 * 86400 else { return }
        laeuft = true
        defer { laeuft = false }
        guard #available(iOS 26.2, *), await noetig(), let oben = lumenOben() else { return }
        do {
            let antwort = try await AgeRangeService.shared.requestAgeRange(ageGates: 18, in: oben)
            UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: Alter.geprueft)
            // Nicht geteilt: Es bleibt, wie es ist
            guard case let .sharing(spanne) = antwort, let u18 = Alter.urteil(von: spanne.lowerBound, bis: spanne.upperBound),
                  u18 != Alter.unter18 else { return }
            UserDefaults.standard.set(u18, forKey: Alter.schluessel)
            // Offene Seiten neu laden, damit die Strenge und die Liste der Werkzeuge gleich stimmen
            if BrowserModel.shared.hasPage { BrowserModel.shared.webView.reload() }
            Navigation.shared.neuLaden()
        } catch {}
    }

    @available(iOS 26.2, *)
    private static func noetig() async -> Bool {
        if #available(iOS 26.4, *), let pflicht = try? await AgeRangeService.shared.requiredRegulatoryFeatures,
           pflicht.contains(.declaredAgeRangeRequired) { return true }
        return (try? await AgeRangeService.shared.isEligibleForAgeFeatures) ?? false
    }
}
#endif
