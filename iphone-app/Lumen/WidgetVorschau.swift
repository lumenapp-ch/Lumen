#if DEBUG
import SwiftUI

/// Bildprüfung im Simulator («-LumenVorschau widgets»): die Widgets in ihren echten Grössen, mit den Texten aus dem Widget-Paket
struct WidgetVorschau: View {
    static var an: Bool { UserDefaults.standard.string(forKey: "LumenVorschau")?.hasPrefix("widgets") == true }
    private var seite2: Bool { UserDefaults.standard.string(forKey: "LumenVorschau") == "widgets2" }
    private let paket = Bundle(url: Bundle.main.builtInPlugInsURL!.appendingPathComponent("LumenWidgets.appex")) ?? .main
    private let tag = Date()

    private var eigene: Bool { UserDefaults.standard.string(forKey: "LumenVorschau") == "widgets3" }
    private var beispiel: WidgetStand {
        let k = Calendar.current, h = k.startOfDay(for: tag)
        func um(_ stunden: Double) -> Date { h.addingTimeInterval(stunden * 3600) }
        var s = WidgetStand()
        s.apps = ["Notion", "Trello", "Wikipedia", "Duolingo", "DeepL"].map { .init(id: "w_" + $0.lowercased(), name: $0, bild: nil) }
        s.termine = [.init(titel: "Zahnarzt", von: um(23.5), bis: um(23.98), ganz: false, farbe: "#3f6f9f"), .init(titel: "Ferien", von: h, bis: um(24), ganz: true, farbe: "#4f7a4a"),
                     .init(titel: "Lukas", von: um(33), bis: um(34), ganz: false, farbe: "#8e2f3c")]
        s.aufgaben = [.init(id: "1", titel: "Milch holen", fertig: false), .init(id: "2", titel: "Paket holen", fertig: false), .init(id: "3", titel: "Brot kaufen", fertig: true)]
        s.tag = WidgetStand.tagKey(tag)
        s.wetter = .init(ort: "Bern", stunden: [.init(zeit: tag.addingTimeInterval(-60), grad: 3, bild: "⛅️", text: I18n.t("Teils bewölkt"))], tage: [.init(zeit: h, hoch: 5, tief: -1)])
        return s
    }

    var body: some View {
        let t = Texte.fuer("", in: paket)
        VStack(spacing: 22) {
            if eigene {
                let s = beispiel
                flaeche(338, 158) { WebAppsAnsicht(apps: s.apps) }
                flaeche(338, 158) { TermineAnsicht(stand: s, texte: t, jetzt: tag) }
                HStack(spacing: 22) {
                    flaeche(158, 158) { AufgabenAnsicht(aufgaben: s.aufgaben(am: tag, haken: [:]), texte: t, hoechstens: 3) }
                    flaeche(158, 158) { WetterAnsicht(wetter: s.wetter!, stunde: s.wetter!.stunden[0], texte: t, jetzt: tag) }
                }
                HStack(spacing: 22) {
                    SperrTermin(stand: s, texte: t, jetzt: tag).frame(width: 158, height: 72).foregroundStyle(.white)
                    flaeche(158, 158) { HinweisAnsicht(titel: t.wort("aufgaben"), text: t.wort("geschuetzt")) }
                }
            } else if seite2 {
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
