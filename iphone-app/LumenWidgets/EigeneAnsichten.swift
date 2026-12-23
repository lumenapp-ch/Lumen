#if (LUMEN_WIDGET && WIDGETS_EIGENE) || DEBUG
import AppIntents
import SwiftUI
import WidgetKit

// Widgets mit eigenen Inhalten: Web-Apps, Termine, Aufgaben, Wetter. Termine und Aufgaben verdeckt iOS bei gesperrtem iPhone (privacySensitive).

/// Aufgabe im Widget abhaken; Lumen übernimmt es beim nächsten Öffnen
struct AufgabeAbhaken: AppIntent {
    static let title: LocalizedStringResource = "Aufgabe abhaken"
    static let isDiscoverable = false
    @Parameter(title: "Aufgabe") var id: String
    init() {}
    init(id: String) { self.id = id }
    func perform() async throws -> some IntentResult {
        WidgetStand.abhaken(id)
        return .result()
    }
}

private func farbe(_ hex: String) -> Color {
    let v = UInt32(hex.dropFirst(), radix: 16) ?? 0xa8781f
    return Color(red: Double((v >> 16) & 0xff) / 255, green: Double((v >> 8) & 0xff) / 255, blue: Double(v & 0xff) / 255)
}

/// Kurzer Hinweis, wenn es nichts zu zeigen gibt
struct HinweisAnsicht: View {
    @Environment(\.colorScheme) private var schema
    let titel, text: String
    var body: some View {
        let f = Farben(schema)
        VStack(alignment: .leading, spacing: 0) {
            Text(titel).font(.caption.weight(.bold)).foregroundStyle(f.akzent).lineLimit(1).widgetAccentable()
            Spacer(minLength: 6)
            Text(text).font(.system(size: 15, weight: .medium)).foregroundStyle(f.text).minimumScaleFactor(0.75)
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}

struct WebAppsAnsicht: View {
    @Environment(\.colorScheme) private var schema
    let apps: [WidgetStand.App]
    var body: some View {
        VStack(spacing: 12) {
            ForEach(0..<2, id: \.self) { zeile in
                HStack(spacing: 0) {
                    ForEach(0..<4, id: \.self) { spalte in
                        let i = zeile * 4 + spalte
                        Group {
                            if i < apps.count {
                                Link(destination: Ziel.url("webapp/" + apps[i].id)) { symbol(apps[i]) }.accessibilityLabel(apps[i].name)
                            } else { Color.clear.frame(width: 54, height: 54) }
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
    private func symbol(_ a: WidgetStand.App) -> some View {
        let f = Farben(schema)
        return ZStack {
            RoundedRectangle(cornerRadius: 13, style: .continuous).fill(a.bild == nil ? f.feld : .white)
            if let d = a.bild, let b = UIImage(data: d) {
                bild(Image(uiImage: b).resizable()).scaledToFit().padding(7)
            } else {
                Text(a.name.prefix(1).uppercased()).font(.system(size: 25, weight: .semibold, design: .serif)).foregroundStyle(f.akzent)
            }
        }
        .frame(width: 54, height: 54)
        .overlay(RoundedRectangle(cornerRadius: 13, style: .continuous).stroke(f.rand, lineWidth: 0.7))
    }
    @ViewBuilder private func bild(_ b: Image) -> some View {
        if #available(iOS 18.0, *) { b.widgetAccentedRenderingMode(.fullColor) } else { b }
    }
}

struct TermineAnsicht: View {
    @Environment(\.colorScheme) private var schema
    let stand: WidgetStand, texte: Texte, jetzt: Date
    var body: some View {
        let f = Farben(schema), heute = stand.termine(am: jetzt, ab: jetzt)
        let tag2 = Calendar.current.date(byAdding: .day, value: 1, to: Calendar.current.startOfDay(for: jetzt)) ?? jetzt
        let morgen = stand.termine(am: tag2, ab: tag2).filter { !heute.contains($0) }
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text(texte.wort("heute")).font(.caption.weight(.bold)).foregroundStyle(f.akzent).widgetAccentable()
                Spacer(minLength: 4)
                Text(texte.datum(jetzt)).font(.caption.weight(.semibold)).foregroundStyle(f.leise)
            }
            .lineLimit(1).minimumScaleFactor(0.8)
            Spacer(minLength: 6)
            if heute.isEmpty {
                Text(texte.wort("frei")).font(.system(size: 17, weight: .medium, design: .serif)).foregroundStyle(f.text)
            }
            VStack(alignment: .leading, spacing: 5) {
                ForEach(Array(heute.prefix(heute.count > 3 ? 2 : 3).enumerated()), id: \.offset) { _, t in
                    HStack(spacing: 9) {
                        RoundedRectangle(cornerRadius: 2).fill(farbe(t.farbe)).frame(width: 4, height: 22)
                        Text(t.titel).font(.system(size: 15)).foregroundStyle(f.text).lineLimit(1).privacySensitive()
                        Spacer(minLength: 6)
                        Text(t.ganz || t.von < Calendar.current.startOfDay(for: jetzt) ? texte.wort("ganz") : texte.zeit(t.von))
                            .font(.system(size: 13)).foregroundStyle(f.leise).fixedSize()
                    }
                    .accessibilityElement(children: .combine)
                }
                if heute.count > 3 { Text(texte.wort("mehr").replacingOccurrences(of: "{0}", with: "\(heute.count - 2)")).font(.caption).foregroundStyle(f.leise) }
            }
            Spacer(minLength: 6)
            if let m = morgen.first {
                (Text(texte.wort("morgen") + ": ") + Text(m.titel + (morgen.count > 1 ? " +\(morgen.count - 1)" : "")))
                    .font(.caption).foregroundStyle(f.leise).lineLimit(1).privacySensitive()
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

/// Sperrbildschirm: der nächste Termin von heute
struct SperrTermin: View {
    let stand: WidgetStand, texte: Texte, jetzt: Date
    var fehlt = false
    var body: some View {
        let t = stand.termine(am: jetzt, ab: jetzt).first { !$0.ganz } ?? stand.termine(am: jetzt, ab: jetzt).first
        VStack(alignment: .leading, spacing: 1) {
            Text(texte.wort("naechster")).font(.system(size: 12, weight: .semibold)).opacity(0.8).widgetAccentable()
            Text(t?.titel ?? texte.wort(fehlt ? "oeffnen" : stand.termine == nil ? "geschuetzt" : "frei")).font(.system(size: 14, weight: .semibold)).lineLimit(2).minimumScaleFactor(0.8)
                .privacySensitive(t != nil)
            if let t { Text(t.ganz ? texte.wort("ganz") : texte.zeit(t.von)).font(.system(size: 12)).opacity(0.8) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}

struct AufgabenAnsicht: View {
    @Environment(\.colorScheme) private var schema
    let aufgaben: [WidgetStand.Aufgabe], texte: Texte, hoechstens: Int
    var body: some View {
        let f = Farben(schema), offen = aufgaben.filter { !$0.fertig }.count
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text(texte.wort("aufgaben")).font(.caption.weight(.bold)).foregroundStyle(f.akzent).widgetAccentable()
                Spacer(minLength: 4)
                Text("\(offen)").font(.caption.weight(.semibold)).foregroundStyle(f.leise)
            }
            Spacer(minLength: 6)
            if aufgaben.isEmpty {
                Text(texte.wort("alles")).font(.system(size: 17, weight: .medium, design: .serif)).foregroundStyle(f.text)
                Spacer(minLength: 0)
            }
            VStack(alignment: .leading, spacing: 7) {
                ForEach(aufgaben.prefix(hoechstens), id: \.id) { a in
                    Button(intent: AufgabeAbhaken(id: a.id)) {
                        HStack(spacing: 8) {
                            Image(systemName: a.fertig ? "checkmark.circle.fill" : "circle").font(.system(size: 20)).foregroundStyle(f.akzent).widgetAccentable()
                            Text(a.titel).font(.system(size: 14)).strikethrough(a.fertig).foregroundStyle(a.fertig ? f.leise : f.text).lineLimit(1).privacySensitive()
                            Spacer(minLength: 0)
                        }
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(a.fertig ? .isSelected : [])
                }
            }
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

extension WidgetStand.Wetter {
    /// Vorhersage für die Stunde, nil = zu alt
    func jetzt(_ d: Date) -> WidgetStand.Stunde? { stunden.last { $0.zeit <= d && d.timeIntervalSince($0.zeit) < 3600 } }
    func tag(_ d: Date) -> WidgetStand.Tag? { tage.last { $0.zeit <= d && d.timeIntervalSince($0.zeit) < 25 * 3600 } }
}

struct WetterAnsicht: View {
    @Environment(\.colorScheme) private var schema
    let wetter: WidgetStand.Wetter, stunde: WidgetStand.Stunde, texte: Texte, jetzt: Date
    var body: some View {
        let f = Farben(schema)
        VStack(alignment: .leading, spacing: 0) {
            Text(wetter.ort).font(.caption.weight(.bold)).foregroundStyle(f.akzent).lineLimit(1).minimumScaleFactor(0.8).widgetAccentable()
            Spacer(minLength: 2)
            HStack {
                Text("\(stunde.grad)°").font(.system(size: 42, weight: .light)).foregroundStyle(f.text).minimumScaleFactor(0.7)
                Spacer(minLength: 2)
                Text(stunde.bild).font(.system(size: 38)).accessibilityHidden(true)
            }
            Spacer(minLength: 2)
            Text(stunde.text).font(.system(size: 14, weight: .medium)).foregroundStyle(f.text).lineLimit(1).minimumScaleFactor(0.75)
            if let t = wetter.tag(jetzt) {
                Text(texte.wort("hochtief").replacingOccurrences(of: "{0}", with: "\(t.hoch)").replacingOccurrences(of: "{1}", with: "\(t.tief)"))
                    .font(.caption).foregroundStyle(f.leise).lineLimit(1).minimumScaleFactor(0.7)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}
#endif
