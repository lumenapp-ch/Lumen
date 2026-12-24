import SwiftUI

/// Lumen auf dem iPad. Im Projekt steht LUMEN_GERAETE = 1 (nur iPhone, `iPad` ist falsch).
/// Fürs iPad mit LUMEN_GERAETE = "1,2" bauen; archivieren.sh tut das mit LUMEN_IPAD=ja, so geht Lumen in den App Store.
@MainActor
enum Geraet {
    static let iPad = UIDevice.current.userInterfaceIdiom == .pad

    /// Sätze, in denen «iPhone» auch am iPad stimmt: Rechtstexte, Vergleich mit Mac oder anderen Geräten, das iPhone des Kindes,
    /// und Knöpfe am Mac («iPhone verbinden»)
    private static let lassen = try? NSRegularExpression(pattern: "<strong>|Mac|macOS|Windows|Android|Handy|«iPhone|anderen iPhone|iPhone verbinden|iPad|iPhone und Android|es Kindes|WhatsApp, Threema|fürs iPhone|TestFlight|Lumen auf dem iPhone|^iPhone:|^iPhone$|Vision")

    static func text(_ schluessel: String, _ s: String) -> String {
        guard iPad, s.contains("iPhone") || s.contains("Face ID"),
              schluessel.hasPrefix("«iPhone» ist schlicht")   // Darstellung: Der Stil heisst am iPad «iPad»
                || lassen?.firstMatch(in: schluessel, range: NSRange(schluessel.startIndex..., in: schluessel)) == nil else { return s }
        var t = s.replacingOccurrences(of: "iPhone", with: "iPad")
        // Viele iPads haben Touch ID statt Face ID
        let bio = Privat.shared.biometrieName
        if !bio.isEmpty, !t.contains(bio) { t = t.replacingOccurrences(of: "Face ID", with: bio) }
        return t
    }

    /// Wörterbuch der Seiten mit «iPad» statt «iPhone». Auf Deutsch enthält es nur die geänderten Sätze.
    static func woerterbuch(_ sprache: String) -> [String: Any] {
        guard let d = try? Data(contentsOf: Web.url("i18n/\(sprache == "de" ? "en" : sprache).json")),
              let w = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return [:] }
        var aus: [String: Any] = sprache == "de" ? [:] : w
        for (k, v) in w {
            guard let alt = sprache == "de" ? k : v as? String else { continue }
            let neu = text(k, alt)
            if neu != alt { aus[k] = neu }
        }
        return aus
    }
}

/// Teile für die Bildschirmprüfung. Am iPhone wie immer vier Viertel, auf breiten Bildschirmen so viele,
/// dass ein Teil höchstens so gross ist wie am iPhone. Sonst gingen kleinere Bilder auf dem iPad unter.
enum Pruefraster {
    static func bildbreite(_ punkte: CGFloat) -> Int { punkte <= 500 ? 448 : Int((punkte * 448 / 390).rounded()) }
    static func teile(breite w: Int, hoehe h: Int, seite: CGSize) -> [CGRect] {
        let breit = seite.width > 500
        let sp = breit ? max(2, Int((seite.width / 380).rounded(.up))) : 2
        let ze = breit ? max(2, Int((seite.height / 480).rounded(.up))) : 2
        var t = [CGRect(x: 0, y: 0, width: w, height: h)]
        for z in 0..<ze { for s in 0..<sp {
            let x = w * s / sp, y = h * z / ze
            t.append(CGRect(x: x, y: y, width: w * (s + 1) / sp - x, height: h * (z + 1) / ze - y))
        } }
        return t
    }
}

#if DEBUG
/// Bauprüfung: «-LumenQuer ja» dreht das iPad ins Querformat. Gelingt es nicht in den ersten 6 Sekunden
/// (langsamer Simulator auf GitHub), geht es im Hintergrund weiter, während die Seite schon aufgeht.
@MainActor
func iPadQuer() async {
    guard Geraet.iPad, UserDefaults.standard.string(forKey: "LumenQuer") == "ja" else { return }
    for _ in 0..<20 {
        if iPadDrehen(melden: false) { return }
        try? await Task.sleep(nanoseconds: 300_000_000)
    }
    Task { @MainActor in
        for _ in 0..<30 {
            if iPadDrehen(melden: true) { return }
            try? await Task.sleep(nanoseconds: 2_000_000_000)
        }
    }
}

/// Einmal um das Querformat bitten; true, sobald das Fenster quer steht. Lehnt iPadOS ab, steht der Grund im Protokoll.
@MainActor
private func iPadDrehen(melden: Bool) -> Bool {
    guard let s = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first(where: { $0.activationState == .foregroundActive }) else { return false }
    if s.interfaceOrientation.isLandscape { return true }
    s.requestGeometryUpdate(.iOS(interfaceOrientations: .landscapeRight)) { fehler in
        if melden { NSLog("LumenQuer abgelehnt: %@", fehler.localizedDescription) }
    }
    return false
}
#endif
