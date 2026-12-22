import SwiftUI

/// Animation beim Öffnen (Wunsch 21.12.), wie am Mac (mac-app/ui/splash.html), am Handy etwas kürzer und ohne Ton:
/// das Bergfoto der Website wird hell, der Schriftzug «Lumen» kommt, sein Kreuz leuchtet auf, der Satz kommt, dann öffnet sich Lumen (Wahl 22.12., Entwurf B).
/// Statt der Berge erscheint das Hintergrundbild, das unter «Darstellung» gewählt ist (auch das wechselnde oder das eigene Foto); bei «Kein Bild» die Farbe der Seite.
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

    // MARK: Hintergrund
    private enum Hintergrund {
        case berge
        case bild(UIImage, schleier: Double)
        case farbe
    }

    /// Einmal je Programmstart bestimmt
    private static let hintergrund: Hintergrund = {
        if let pfad = Look.eigenesFoto, let b = UIImage(contentsOfFile: pfad) { return .bild(b, schleier: schleier(b)) }
        if let name = Look.bild, let b = UIImage(contentsOfFile: Web.url("bilder/\(name).jpg").path) {
            return .bild(b, schleier: schleier(b))
        }
        return Look.keinBild ? .farbe : .berge
    }()

    /// Je heller das Bild hinter dem Schriftzug ist, desto kräftiger der dunkle Schleier (wie in splash.html)
    private static func schleier(_ bild: UIImage) -> Double {
        let b = 64, h = 40
        var hell = 1.0   // lässt sich das Bild nicht messen, gilt der kräftige Schleier
        if let cg = bild.cgImage,
           let k = CGContext(data: nil, width: b, height: h, bitsPerComponent: 8, bytesPerRow: b,
                             space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue) {
            k.draw(cg, in: CGRect(x: 0, y: 0, width: b, height: h))
            if let d = k.data?.assumingMemoryBound(to: UInt8.self) {
                // Hochformat zeigt nur die Mitte des Bildes; der Schriftzug steht oben
                var werte: [Double] = []
                for y in 2..<17 { for x in 20..<44 { werte.append(Double(d[y * b + x]) / 255) } }
                werte.sort()
                hell = werte[Int(Double(werte.count) * 0.97)]
            }
        }
        return min(0.72, max(0.3, (hell - 0.4) / (hell - 0.1)))
    }

    @ViewBuilder private func flaeche(_ groesse: CGSize, hell: Double) -> some View {
        switch Self.hintergrund {
        case .berge:
            Image("Startfoto").resizable().scaledToFill().frame(width: groesse.width, height: groesse.height).clipped()
            LinearGradient(colors: [Self.nacht.opacity(0.5), Self.nacht.opacity(0.25)], startPoint: .top, endPoint: .bottom)
            Self.nacht.opacity(0.55 * (1 - hell))
        case .bild(let foto, let schleier):
            Image(uiImage: foto).resizable().scaledToFill().frame(width: groesse.width, height: groesse.height).clipped()
            LinearGradient(stops: [.init(color: Self.nacht.opacity(schleier), location: 0.45),
                                   .init(color: Self.nacht.opacity(min(schleier, 0.3)), location: 0.85)], startPoint: .top, endPoint: .bottom)
            Self.nacht.opacity(0.55 * (1 - hell))
        case .farbe:
            Color(uiColor: .systemBackground)
        }
    }

    /// Dunkle Schrift nur auf heller Fläche ohne Bild
    private var dunkleSchrift: Bool {
        if case .farbe = Self.hintergrund { return schema != .dark }
        return false
    }

    // MARK: Zeitablauf
    private func seg(_ t: Double, _ a: Double, _ b: Double) -> Double { min(1, max(0, (t - a) / (b - a))) }
    private func sanft(_ x: Double) -> Double { 1 - pow(1 - x, 3) }

    private func bild(_ t: Double) -> some View {
        let hell = sanft(seg(t, 0, 1.0))        // Morgendämmerung: vom Dunkel ins Licht
        let da = sanft(seg(t, 0.15, 0.7))
        let leuchten = sin(seg(t, 0.6, 1.4) * .pi)
        let satz = sanft(seg(t, 0.5, 1.0))
        let fort = sanft(seg(t, 1.55, 1.8))     // zuerst gehen Schriftzug und Satz …
        let weg = sanft(seg(t, 1.8, 2.2))      // … dann das Bild
        return GeometryReader { g in
            ZStack(alignment: .topLeading) {
                flaeche(g.size, hell: hell)
                VStack(alignment: .leading, spacing: 26) {
                    Schriftzug(leuchten: leuchten, dunkel: dunkleSchrift).frame(maxWidth: 300).opacity(da)
                    (Text("Der Browser,") + Text(verbatim: "\n") + Text("der auf deiner Seite steht."))
                        .font(.system(size: 25, weight: .semibold, design: .serif))
                        .foregroundStyle(dunkleSchrift ? Color(hex: 0x26304f) : .white)
                        .shadow(color: Self.nacht.opacity(dunkleSchrift ? 0 : 0.6), radius: 8, y: 1)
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

/// Der gezeichnete Schriftzug «Lumen», weiss auf dem Bild. Die Buchstaben sind das Bild «Schriftzug»,
/// das Kreuz ist gezeichnet, damit es leuchten kann (gleiche Masse wie in splash.html: Ausschnitt -4/100, 2148 x 612)
private struct Schriftzug: View {
    var leuchten: Double
    var dunkel = false   // auf heller Fläche ohne Bild

    var body: some View {
        Image("Schriftzug").renderingMode(.template).resizable().scaledToFit()
            .foregroundStyle(dunkel ? Color(hex: 0x26304f) : .white)
            .overlay {
                Canvas { k, groesse in
                    let m = groesse.width / 2148
                    func balken(_ x: Double, _ y: Double, _ b: Double, _ h: Double) -> Path {
                        Path(roundedRect: CGRect(x: (x + 4) * m, y: (y - 100) * m, width: b * m, height: h * m), cornerRadius: 13 * m)
                    }
                    let gold = Color(hex: dunkel ? 0xc8902f : 0xf6d27a)
                    var kreuz = balken(209, 324, 26, 212)
                    kreuz.addPath(balken(156, 378, 132, 26))
                    var schein = k
                    schein.addFilter(.blur(radius: 2 + 6 * leuchten))
                    schein.fill(kreuz, with: .color(gold.opacity(0.3 + 0.7 * leuchten)))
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
