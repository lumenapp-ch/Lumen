#if LUMEN_WIDGET || DEBUG
import SwiftUI
import WidgetKit

// Aussehen der Widgets («Warmes Creme», dunkel im Dunkelmodus). Die App benutzt diese Datei nur im Debug-Bau für die Bildprüfung.

/// Farben an einem Ort, damit sich das Aussehen leicht wechseln lässt
struct Farben {
    let oben, unten, text, akzent, leise, feld, rand: Color
    init(_ s: ColorScheme) {
        func c(_ hell: UInt32, _ dunkel: UInt32) -> Color {
            let h = s == .dark ? dunkel : hell
            return Color(red: Double((h >> 16) & 0xff) / 255, green: Double((h >> 8) & 0xff) / 255, blue: Double(h & 0xff) / 255)
        }
        oben = c(0xfffaf0, 0x262421); unten = c(0xf6ead3, 0x1b1a18); text = c(0x26304f, 0xece6da)
        akzent = c(0x8f640d, 0xd9b46a); leise = c(0x736856, 0xa59b8b); feld = c(0xffffff, 0x34312c); rand = c(0xe2cfa6, 0x4a443a)
    }
}

struct Hintergrund: View {
    @Environment(\.colorScheme) private var schema
    var body: some View {
        let f = Farben(schema)
        LinearGradient(colors: [f.oben, f.unten], startPoint: .top, endPoint: .bottom)
    }
}

/// Adressen, mit denen ein Widget eine Stelle in Lumen öffnet (WidgetZiel.swift in der App)
enum Ziel {
    static func url(_ weg: String) -> URL { URL(string: "lumenapp://" + (weg.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? ""))! }
    static let suche = url("suche")
    static func evangelium(_ stelle: String) -> URL { url("evangelium/" + stelle) }
    static let heute = url("heute")
    static func bibel(_ stelle: String) -> URL { stelle.isEmpty ? heute : url("bibel/" + stelle) }
}

/// Kleine Überschrift, beim Evangelium mit dem Punkt in der Farbe des Kirchenjahrs
private struct Kopf: View {
    @Environment(\.colorScheme) private var schema
    let titel: String
    var rechts = "", farbe = ""
    var body: some View {
        let f = Farben(schema)
        HStack(spacing: 6) {
            if let p = punkt { Circle().fill(p).overlay(Circle().stroke(f.rand, lineWidth: farbe == "w" ? 1 : 0)).frame(width: 8, height: 8).accessibilityHidden(true) }
            Text(titel).font(.caption.weight(.bold)).foregroundStyle(f.akzent).widgetAccentable()
            Spacer(minLength: 4)
            Text(rechts).font(.caption.weight(.semibold)).foregroundStyle(f.leise)
        }
        .lineLimit(1).minimumScaleFactor(0.8)
    }
    private var punkt: Color? {
        switch farbe {
        case "v": return Color(red: 0.55, green: 0.38, blue: 0.70)
        case "r": return Color(red: 0.75, green: 0.29, blue: 0.23)
        case "g": return Color(red: 0.37, green: 0.61, blue: 0.31)
        case "ro": return Color(red: 0.91, green: 0.64, blue: 0.72)
        case "w": return .white
        default: return nil
        }
    }
}

struct EvangeliumAnsicht: View {
    @Environment(\.colorScheme) private var schema
    let texte: Texte, tag: Date, gross: Bool
    var body: some View {
        let f = Farben(schema), e = texte.evangelium(tag)
        VStack(alignment: .leading, spacing: 0) {
            Kopf(titel: texte.wort("ev"), rechts: e?.stelle ?? "", farbe: e?.farbe ?? "")
            Spacer(minLength: 6)
            Text(e.map { gross ? $0.lang : $0.kurz } ?? texte.wort("leer"))
                .font(.system(size: gross ? 17 : 18.5, weight: .medium, design: .serif))
                .lineSpacing(gross ? 3 : 2)
                .foregroundStyle(f.text)
                .minimumScaleFactor(0.75)
            Spacer(minLength: 6)
            Text([texte.datum(tag), e?.zeit ?? ""].filter { !$0.isEmpty }.joined(separator: " · "))
                .font(.caption.weight(.medium)).foregroundStyle(f.leise).lineLimit(1).minimumScaleFactor(0.8)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}

/// Klein (und mittel): eine Überschrift, ein Satz, eine Zeile Herkunft
struct SatzAnsicht: View {
    @Environment(\.colorScheme) private var schema
    let titel, satz, unten: String
    var body: some View {
        let f = Farben(schema)
        VStack(alignment: .leading, spacing: 0) {
            Kopf(titel: titel)
            Spacer(minLength: 4)
            Text(satz).font(.system(size: 17, weight: .medium, design: .serif)).foregroundStyle(f.text).minimumScaleFactor(0.65)
            Spacer(minLength: 4)
            Text(unten).font(.caption.weight(.medium)).foregroundStyle(f.leise).lineLimit(1).minimumScaleFactor(0.75)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}

struct SucheAnsicht: View {
    @Environment(\.colorScheme) private var schema
    let texte: Texte, tag: Date
    /// Kürzel und Name der Knöpfe; leer im kleinen Widget
    let knoepfe: [(id: String, name: String)]
    var bundle: Bundle = .main

    var body: some View {
        if knoepfe.isEmpty { klein } else { mittel }
    }
    private var klein: some View {
        let f = Farben(schema)
        return VStack(alignment: .leading) {
            Image(systemName: "magnifyingglass").font(.system(size: 26, weight: .semibold)).foregroundStyle(f.akzent)
                .frame(width: 56, height: 56).background(f.feld, in: Circle()).overlay(Circle().stroke(f.rand)).widgetAccentable()
            Spacer(minLength: 6)
            Text(texte.wort("suche")).font(.system(size: 17, weight: .medium, design: .serif)).foregroundStyle(f.text).minimumScaleFactor(0.75)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
    private var mittel: some View {
        let f = Farben(schema)
        return VStack(spacing: 0) {
            Link(destination: Ziel.suche) {
                HStack(spacing: 9) {
                    Image(systemName: "magnifyingglass").fontWeight(.semibold).foregroundStyle(f.akzent).widgetAccentable()
                    Text(texte.wort("suche")).foregroundStyle(f.leise)
                    Spacer(minLength: 0)
                }
                .font(.system(size: 16)).lineLimit(1)
                .padding(.horizontal, 15).frame(height: 44)
                .background(f.feld, in: Capsule()).overlay(Capsule().stroke(f.rand))
            }
            Spacer(minLength: 8)
            HStack {
                ForEach(Array(knoepfe.enumerated()), id: \.offset) { i, k in
                    if i > 0 { Spacer(minLength: 0) }
                    Link(destination: Ziel.url("seite/" + k.id)) { symbol(k.id) }.accessibilityLabel(k.name)
                }
            }
            .padding(.horizontal, 6)
        }
    }
    private func symbol(_ id: String) -> some View {
        bild(id).frame(width: 56, height: 56)
            .overlay {
                // Der Kalender zeigt wie in Lumen das heutige Datum und den Wochentag
                if id == "kalender" {
                    let dunkel = schema == .dark
                    Text("\(Texte.kalender.component(.day, from: tag))").font(.system(size: 30, weight: .medium))
                        .foregroundStyle(dunkel ? Color(red: 0.96, green: 0.97, blue: 0.98) : Color(red: 0.11, green: 0.12, blue: 0.15)).offset(y: 8.4)
                    Text(wochentag).font(.system(size: 9, weight: .bold)).foregroundStyle(.white).offset(y: -18.9)
                }
            }
    }
    private var wochentag: String {
        tag.formatted(Date.FormatStyle(locale: Locale(identifier: texte.sprache)).weekday(.abbreviated)).replacingOccurrences(of: ".", with: "").prefix(3).uppercased()
    }
    @ViewBuilder private func bild(_ id: String) -> some View {
        let b = Image("symbol-" + id, bundle: bundle).resizable()
        // Getönter Home-Bildschirm: Symbole behalten ihre Farben, sonst werden sie zu leeren Flächen
        if #available(iOS 18.0, *) { b.widgetAccentedRenderingMode(.fullColor) } else { b }
    }
}

struct SperrWort: View {
    let wort: Texte.Wort
    var body: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(wort.text).font(.system(size: 14, weight: .semibold)).lineLimit(3).minimumScaleFactor(0.75).widgetAccentable()
            Text(wort.stelle).font(.system(size: 12)).lineLimit(1).opacity(0.8)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}
#endif
