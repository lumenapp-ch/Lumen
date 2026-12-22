#if DEBUG
import SwiftUI

/// Bildprüfung im Simulator («-LumenVorschau widgets»): die Widgets in ihren echten Grössen, mit den Texten aus dem Widget-Paket
struct WidgetVorschau: View {
    static var an: Bool { UserDefaults.standard.string(forKey: "LumenVorschau")?.hasPrefix("widgets") == true }
    private var seite2: Bool { UserDefaults.standard.string(forKey: "LumenVorschau") == "widgets2" }
    private let paket = Bundle(url: Bundle.main.builtInPlugInsURL!.appendingPathComponent("LumenWidgets.appex")) ?? .main
    private let tag = Date()

    var body: some View {
        let t = Texte.fuer("", in: paket)
        VStack(spacing: 22) {
            if seite2 {
                flaeche(338, 354) { EvangeliumAnsicht(texte: t, tag: tag, gross: true) }
                HStack(spacing: 22) {
                    flaeche(158, 158) { SucheAnsicht(texte: t, tag: tag, knoepfe: []) }
                    if let w = t.tageswort(tag, hoechstens: 75) { SperrWort(wort: w).frame(width: 158, height: 72).foregroundStyle(.white) }
                }
            } else {
                flaeche(338, 158) { SucheAnsicht(texte: t, tag: tag, knoepfe: ["whatsapp", "youtube", "bibel", "kalender"].map { ($0, $0) }, bundle: paket) }
                flaeche(338, 158) { EvangeliumAnsicht(texte: t, tag: tag, gross: false) }
                HStack(spacing: 22) {
                    if let w = t.tageswort(tag, hoechstens: 105) { flaeche(158, 158) { SatzAnsicht(titel: t.wort("wort"), satz: w.text, unten: w.stelle) } }
                    flaeche(158, 158) { SatzAnsicht(titel: t.wort("heilig"), satz: t.heiliger(tag) ?? "", unten: t.datum(tag, kurz: true)) }
                }
                flaeche(338, 158) { SucheAnsicht(texte: t, tag: tag, knoepfe: ["notizen", "aufgaben", "gebete", "karte"].map { ($0, $0) }, bundle: paket) }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(LinearGradient(colors: [Color(hex: 0xb9cbdc), Color(hex: 0x7288a6)], startPoint: .top, endPoint: .bottom).ignoresSafeArea())
    }

    private func flaeche<I: View>(_ b: CGFloat, _ h: CGFloat, @ViewBuilder _ inhalt: () -> I) -> some View {
        inhalt().padding(16).frame(width: b, height: h).background(Hintergrund()).clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
    }
}
#endif
