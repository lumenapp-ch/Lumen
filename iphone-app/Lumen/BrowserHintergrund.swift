import SwiftUI

/// Hintergrundbild auf der Browser-Startseite (Wunsch 22.12.): dasselbe wie auf «Heute», wählbar unter Darstellung.
/// «oben» (Grundeinstellung): im oberen Teil, läuft sanft in die ruhige Fläche aus. «ganz»: füllt die Seite, leicht abgedunkelt.
@MainActor
final class BrowserHintergrund: ObservableObject {
    @Published private(set) var bild: UIImage?
    @Published private(set) var ganz = false
    private var stand = ""

    init() { neu() }

    func neu() {
        ganz = Look.browserBildGanz
        let datei = Look.hintergrundDatei
        // das eigene Foto heisst immer gleich: Zeit der Datei mitvergleichen
        let zeit = datei.flatMap { try? FileManager.default.attributesOfItem(atPath: $0.path)[.modificationDate] as? Date }
        let s = "\(datei?.path ?? "")|\(zeit?.timeIntervalSince1970 ?? 0)"
        guard s != stand else { return }
        stand = s
        bild = datei.flatMap { UIImage(contentsOfFile: $0.path) }
    }
}

/// Fläche hinter der Browser-Startseite
struct BrowserHintergrundFlaeche: View {
    @ObservedObject var grund: BrowserHintergrund
    /// Unterkante des Zeichens: dort ist das Bild oben ausgelaufen, der Gruss darunter steht immer auf ruhigem Grund
    let bis: CGFloat
    @Environment(\.colorScheme) private var schema

    var body: some View {
        ZStack(alignment: .top) {
            Theme.startflaeche
            if let b = grund.bild {
                if grund.ganz {
                    fuellend(b)
                    Color(hex: 0x141c34).opacity(schema == .dark ? 0.55 : 0.42)
                } else {
                    fuellend(b)
                        .overlay(Color.black.opacity(schema == .dark ? 0.25 : 0))
                        .mask(LinearGradient(stops: [.init(color: .black, location: 0), .init(color: .black, location: 0.45), .init(color: .clear, location: 1)],
                                             startPoint: .top, endPoint: .bottom))
                        .frame(height: min(480, max(150, bis)))
                }
                // Uhr und Akku des iPhones bleiben lesbar: hell unter dunkler Schrift, dunkel unter heller
                LinearGradient(colors: [(schema == .dark ? Color.black : Color.white).opacity(0.6), .clear], startPoint: .top, endPoint: .bottom)
                    .frame(height: 110)
            }
        }
        .ignoresSafeArea()
        .accessibilityHidden(true)
    }

    private func fuellend(_ b: UIImage) -> some View {
        Color.clear.overlay(Image(uiImage: b).resizable().scaledToFill()).clipped()
    }
}
