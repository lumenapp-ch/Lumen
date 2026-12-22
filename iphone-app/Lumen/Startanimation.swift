import SwiftUI

/// Animation beim Öffnen (Wunsch 21.12.), wie am Mac (mac-app/ui/splash.html), am Handy etwas kürzer und ohne Ton:
/// das Bergfoto der Website wird hell, das Kreuz leuchtet auf, der Satz kommt, dann öffnet sich Lumen (Wahl 22.12., Entwurf B).
/// Nur beim echten Start, nicht beim Zurückkommen aus dem Hintergrund. Antippen überspringt sie.
struct Startanimation: View {
    let fertig: () -> Void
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
        let hell = sanft(seg(t, 0, 1.0))        // Morgendämmerung: vom Dunkel ins Licht
        let da = sanft(seg(t, 0.15, 0.7))
        let leuchten = sin(seg(t, 0.6, 1.4) * .pi)
        let satz = sanft(seg(t, 0.5, 1.0))
        let fort = sanft(seg(t, 1.55, 1.8))     // zuerst gehen Zeichen und Satz …
        let weg = sanft(seg(t, 1.8, 2.2))      // … dann das Bild
        return GeometryReader { g in
            ZStack(alignment: .topLeading) {
                Image("Startfoto").resizable().scaledToFill()
                    .frame(width: g.size.width, height: g.size.height).clipped()
                LinearGradient(colors: [Self.nacht.opacity(0.5), Self.nacht.opacity(0.25)], startPoint: .top, endPoint: .bottom)
                Self.nacht.opacity(0.55 * (1 - hell))
                VStack(alignment: .leading, spacing: 26) {
                    WeissesZeichen(leuchten: leuchten).frame(width: 84, height: 115).opacity(da)
                    (Text("Der Browser,") + Text(verbatim: "\n") + Text("der auf deiner Seite steht."))
                        .font(.system(size: 25, weight: .semibold, design: .serif))
                        .foregroundStyle(.white)
                        .shadow(color: Self.nacht.opacity(0.6), radius: 8, y: 1)
                        .opacity(satz).offset(y: (1 - satz) * 8)
                }
                .padding(.horizontal, 32)
                .padding(.top, g.size.height * 0.14)
                .opacity(1 - fort)
            }
            .opacity(1 - weg)
        }
    }

    private static let nacht = Color(hex: 0x141c34)
}

/// L mit Kreuz ohne Kachel, weiss auf dem Foto (gleiche Masse wie in splash.html: Ausschnitt 300/184, 448 x 614)
private struct WeissesZeichen: View {
    var leuchten: Double

    var body: some View {
        Canvas { k, groesse in
            k.scaleBy(x: groesse.width / 448, y: groesse.height / 614)
            k.translateBy(x: -300, y: -184)
            var l = Path()
            l.addRoundedRect(in: CGRect(x: 300, y: 184, width: 122, height: 614), cornerSize: CGSize(width: 28, height: 28))
            l.addRoundedRect(in: CGRect(x: 300, y: 680, width: 448, height: 118), cornerSize: CGSize(width: 28, height: 28))
            k.fill(l, with: .color(.white))
            var kreuz = Path()
            kreuz.addRoundedRect(in: CGRect(x: 586, y: 420, width: 28, height: 210), cornerSize: CGSize(width: 14, height: 14))
            kreuz.addRoundedRect(in: CGRect(x: 530, y: 482, width: 140, height: 28), cornerSize: CGSize(width: 14, height: 14))
            var schein = k
            schein.addFilter(.blur(radius: 2 + 6 * leuchten))
            schein.fill(kreuz, with: .color(Color(hex: 0xf6d27a).opacity(0.3 + 0.7 * leuchten)))
            k.fill(kreuz, with: .color(Color(hex: 0xf6d27a)))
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
