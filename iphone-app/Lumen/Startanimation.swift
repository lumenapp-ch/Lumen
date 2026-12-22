import SwiftUI

/// Animation beim Öffnen (Wunsch 21.12.), wie am Mac (mac-app/ui/splash.html), am Handy etwas kürzer und ohne Ton:
/// der Schriftzug «Lumen» gross in der Mitte auf der Farbe der Seite, sein Kreuz leuchtet auf, der Satz kommt, dann öffnet sich Lumen
/// (Wahl 22.12., Variante 1: Beim Öffnen geht es nur um Lumen, das Hintergrundbild steht erst auf der Startseite).
/// Nur beim echten Start, nicht beim Zurückkommen aus dem Hintergrund. Antippen überspringt sie.
struct Startanimation: View {
    let fertig: () -> Void
    @Environment(\.colorScheme) private var schema
    @State private var beginn = Date()
    @State private var vorbei = false

    static let dauer = 2.25

    /// Bei «Animationen aus» (Darstellung) oder «Bewegung reduzieren» (iPhone) öffnet Lumen direkt.
    static var gewuenscht: Bool { Look.animationen && !UIAccessibility.isReduceMotionEnabled }

    var body: some View {
        TimelineView(.animation(paused: vorbei)) { zeit in
            bild(Self.festeZeit ?? zeit.date.timeIntervalSince(beginn))
        }
        .ignoresSafeArea()
        .contentShape(Rectangle())
        .onTapGesture { ende() }
        .accessibilityHidden(true)
        .task {
            beginn = Date()
            guard Self.festeZeit == nil else { return }
            try? await Task.sleep(nanoseconds: UInt64(Self.dauer * 1_000_000_000))
            ende()
        }
    }

    private func ende() {
        guard !vorbei else { return }
        vorbei = true
        fertig()
    }

    /// Nur für Bildschirmfotos der Bauprüfung: «-LumenVorschau startanimation» hält das fertige Bild an.
    private static var festeZeit: Double? {
        #if DEBUG
        return UserDefaults.standard.string(forKey: "LumenVorschau") == "startanimation" ? 1.5 : nil
        #else
        return nil
        #endif
    }

    // MARK: Zeitablauf
    private func seg(_ t: Double, _ a: Double, _ b: Double) -> Double { min(1, max(0, (t - a) / (b - a))) }
    private func sanft(_ x: Double) -> Double { 1 - pow(1 - x, 3) }

    private func bild(_ t: Double) -> some View {
        let da = sanft(seg(t, 0.05, 0.6))
        let leuchten = sin(seg(t, 0.5, 1.4) * .pi)
        let satz = sanft(seg(t, 0.4, 0.95))
        let fort = sanft(seg(t, 1.5, 1.8))     // zuerst gehen Schriftzug und Satz …
        let weg = sanft(seg(t, 1.65, 2.2))     // … dann die Fläche
        let dunkel = schema == .dark
        return ZStack {
            Color("Startfarbe")   // wie das Startbild von iOS davor: kein Farbsprung
            VStack(spacing: 24) {
                Schriftzug(leuchten: leuchten, hell: dunkel).frame(maxWidth: 300).opacity(da).offset(y: (1 - da) * 10)
                (Text("Der Browser,") + Text(verbatim: "\n") + Text("der auf deiner Seite steht."))
                    .font(.system(size: 22, weight: .medium, design: .serif))
                    .multilineTextAlignment(.center)
                    .foregroundStyle(dunkel ? .white : Color(hex: 0x26304f))
                    .opacity(satz).offset(y: (1 - satz) * 8)
            }
            .padding(.horizontal, 32)
            .padding(.bottom, 40)
            .opacity(1 - fort)
        }
        .opacity(1 - weg)
    }
}

/// Der gezeichnete Schriftzug «Lumen», dunkelblau, im Dunkelmodus weiss. Die Buchstaben sind das Bild «Schriftzug»,
/// das Kreuz ist gezeichnet, damit es leuchten kann (gleiche Masse wie in splash.html: Ausschnitt -4/100, 2148 x 612)
private struct Schriftzug: View {
    var leuchten: Double
    var hell = false   // weisse Schrift im Dunkelmodus

    var body: some View {
        Image("Schriftzug").renderingMode(.template).resizable().scaledToFit()
            .foregroundStyle(hell ? .white : Color(hex: 0x26304f))
            .overlay {
                Canvas { k, groesse in
                    let m = groesse.width / 2148
                    func balken(_ x: Double, _ y: Double, _ b: Double, _ h: Double) -> Path {
                        Path(roundedRect: CGRect(x: (x + 4) * m, y: (y - 100) * m, width: b * m, height: h * m), cornerRadius: 13 * m)
                    }
                    let gold = Color(hex: hell ? 0xf6d27a : 0xc8902f)
                    var kreuz = balken(209, 324, 26, 212)
                    kreuz.addPath(balken(156, 378, 132, 26))
                    var schein = k
                    schein.addFilter(.blur(radius: 1 + 5 * leuchten))
                    schein.fill(kreuz, with: .color(gold.opacity(leuchten)))
                    k.fill(kreuz, with: .color(gold))
                }
            }
    }
}

/// Das App-Symbol, gezeichnet im 1024er-Raster von splash.html, damit Strahl und Kreuz einzeln leuchten können
struct Zeichen: View {
    var strahl: Double = 1
    var leuchten: Double = 0

    var body: some View {
        Canvas { k, groesse in
            k.scaleBy(x: groesse.width / 1024, y: groesse.height / 1024)
            k.fill(Path(roundedRect: CGRect(x: 0, y: 0, width: 1024, height: 1024), cornerRadius: 228, style: .continuous),
                   with: .linearGradient(Gradient(colors: [Color(hex: 0xfdf8ee), Color(hex: 0xf0deb9)]), startPoint: .zero, endPoint: CGPoint(x: 1024, y: 1024)))
            // Schein um das Kreuz
            let r = 170 * (1 + 0.45 * leuchten), mitte = CGPoint(x: 600, y: 525)
            k.fill(Path(ellipseIn: CGRect(x: mitte.x - r, y: mitte.y - r, width: 2 * r, height: 2 * r)),
                   with: .radialGradient(Gradient(stops: [.init(color: Color(hex: 0xfde49a).opacity(0.95), location: 0),
                                                          .init(color: Color(hex: 0xfbe3a6).opacity(0.5), location: 0.55),
                                                          .init(color: Color(hex: 0xfbe3a6).opacity(0), location: 1)]),
                                         center: mitte, startRadius: 0, endRadius: r))
            // Lichtstrahl von oben rechts bis zum Kreuz
            var licht = k
            licht.clip(to: Path(CGRect(x: 0, y: 0, width: 1024, height: 112 + 408 * strahl)))
            var p = Path()
            p.move(to: CGPoint(x: 905, y: 112))
            p.addLine(to: CGPoint(x: 614, y: 462))
            p.addQuadCurve(to: CGPoint(x: 624, y: 486), control: CGPoint(x: 612, y: 478))
            p.addQuadCurve(to: CGPoint(x: 640, y: 486), control: CGPoint(x: 634, y: 492))
            p.closeSubpath()
            licht.fill(p, with: .linearGradient(Gradient(stops: [.init(color: Color(hex: 0xf8dd8f).opacity(0), location: 0),
                                                                 .init(color: Color(hex: 0xf5d06a), location: 0.45),
                                                                 .init(color: Color(hex: 0xc9973a), location: 1)]),
                                                startPoint: CGPoint(x: 905, y: 112), endPoint: CGPoint(x: 615, y: 475)))
            // L
            var l = Path()
            l.addRoundedRect(in: CGRect(x: 300, y: 184, width: 122, height: 614), cornerSize: CGSize(width: 28, height: 28))
            l.addRoundedRect(in: CGRect(x: 300, y: 680, width: 448, height: 118), cornerSize: CGSize(width: 28, height: 28))
            k.fill(l, with: .color(Color(hex: 0x26304f)))
            // Kreuz, leuchtet auf, wenn der Strahl ankommt
            var kreuz = Path()
            kreuz.addRoundedRect(in: CGRect(x: 586, y: 420, width: 28, height: 210), cornerSize: CGSize(width: 14, height: 14))
            kreuz.addRoundedRect(in: CGRect(x: 530, y: 482, width: 140, height: 28), cornerSize: CGSize(width: 14, height: 14))
            var schein = k
            schein.addFilter(.blur(radius: 4 + 12 * leuchten))
            schein.fill(kreuz, with: .color(Color(hex: 0xf6c458).opacity(0.35 + 0.65 * leuchten)))
            k.fill(kreuz, with: .color(Color(hex: 0xc8902f)))
            k.fill(kreuz, with: .color(Color(hex: 0xf6c458).opacity(0.6 * leuchten)))
        }
    }
}
