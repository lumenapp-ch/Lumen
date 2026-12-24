import AppIntents
import SwiftUI
import WidgetKit

@main
struct LumenWidgets: WidgetBundle {
    var body: some Widget {
        SucheWidget()
        EvangeliumWidget()
        WortWidget()
        HeiligerWidget()
        DurchatmenWidget()
        if #available(iOS 18.0, *) { DurchatmenKnopf() }
        #if WIDGETS_EIGENE
        WebAppsWidget()
        TermineWidget()
        AufgabenWidget()
        WetterWidget()
        #endif
    }
}

// MARK: - Einstellungen (Widget gedrückt halten › «Widget bearbeiten»)

/// Das Widget kennt die in Lumen gewählte Sprache nicht (kein gemeinsamer Speicher), darum ist sie hier wählbar.
enum Sprachwahl: String, AppEnum {
    case geraet, de, en, fr, it
    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Sprache"
    static let caseDisplayRepresentations: [Sprachwahl: DisplayRepresentation] = [
        .geraet: "Wie das iPhone", .de: "Deutsch", .en: "English", .fr: "Français", .it: "Italiano"]
}

struct SpracheIntent: WidgetConfigurationIntent {
    static let title: LocalizedStringResource = "Sprache"
    @Parameter(title: "Sprache", default: .geraet) var sprache: Sprachwahl
}

/// Knöpfe des Such-Widgets. Eigene Web-Apps fehlen hier: Dafür brauchen App und Widget einen gemeinsamen Speicher.
enum Knopf: String, AppEnum, CaseIterable {
    case whatsapp, youtube, bibel, kalender, notizen, aufgaben, gebete, heute, mail, karte, wetter, timer
    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Knopf"
    static let caseDisplayRepresentations: [Knopf: DisplayRepresentation] = [
        .whatsapp: "WhatsApp", .youtube: "YouTube", .bibel: "Bibel", .kalender: "Kalender", .notizen: "Notizen", .aufgaben: "Aufgaben",
        .gebete: "Gebete", .heute: "Tagesheiliger", .mail: "Mail", .karte: "Karte", .wetter: "Wetter", .timer: "Timer und Wecker"]
    var name: String { String(localized: Self.caseDisplayRepresentations[self]?.title ?? "") }
}

struct SucheIntent: WidgetConfigurationIntent {
    static let title: LocalizedStringResource = "Lumen Suche"
    @Parameter(title: "Knopf 1", default: .whatsapp) var eins: Knopf
    @Parameter(title: "Knopf 2", default: .youtube) var zwei: Knopf
    @Parameter(title: "Knopf 3", default: .bibel) var drei: Knopf
    @Parameter(title: "Knopf 4", default: .kalender) var vier: Knopf
    @Parameter(title: "Sprache", default: .geraet) var sprache: Sprachwahl
}

// MARK: - Zeitplan: jeden Tag um Mitternacht der neue Text

struct Eintrag: TimelineEntry {
    let date: Date
    let texte: Texte
    var knoepfe: [Knopf] = []
}

private func tage(_ mach: (Date) -> Eintrag) -> Timeline<Eintrag> {
    let heute = Texte.kalender.startOfDay(for: Date())
    let tage = (0..<5).compactMap { Texte.kalender.date(byAdding: .day, value: $0, to: heute) }
    return Timeline(entries: tage.map(mach), policy: .atEnd)
}

struct TextPlan: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> Eintrag { Eintrag(date: Date(), texte: .fuer("")) }
    func snapshot(for i: SpracheIntent, in context: Context) async -> Eintrag { Eintrag(date: Date(), texte: .fuer(i.sprache.rawValue)) }
    func timeline(for i: SpracheIntent, in context: Context) async -> Timeline<Eintrag> {
        tage { Eintrag(date: $0, texte: .fuer(i.sprache.rawValue)) }
    }
}

struct SuchePlan: AppIntentTimelineProvider {
    private func eintrag(_ d: Date, _ i: SucheIntent) -> Eintrag {
        Eintrag(date: d, texte: .fuer(i.sprache.rawValue), knoepfe: [i.eins, i.zwei, i.drei, i.vier])
    }
    func placeholder(in context: Context) -> Eintrag { eintrag(Date(), SucheIntent()) }
    func snapshot(for i: SucheIntent, in context: Context) async -> Eintrag { eintrag(Date(), i) }
    func timeline(for i: SucheIntent, in context: Context) async -> Timeline<Eintrag> { tage { eintrag($0, i) } }
}

// MARK: - Die vier Widgets

struct SucheWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "suche", intent: SucheIntent.self, provider: SuchePlan()) { SucheInhalt(e: $0) }
            .configurationDisplayName("Lumen Suche")
            .description("Geschützt suchen, mit vier Knöpfen deiner Wahl.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular])
    }
}
private struct SucheInhalt: View {
    @Environment(\.widgetFamily) private var groesse
    let e: Eintrag
    var body: some View {
        Group {
            if groesse == .accessoryCircular {
                ZStack {
                    AccessoryWidgetBackground()
                    Image(systemName: "magnifyingglass").font(.system(size: 26, weight: .semibold)).widgetAccentable()
                }
                .accessibilityElement().accessibilityLabel(e.texte.wort("suche"))
            } else {
                SucheAnsicht(texte: e.texte, tag: e.date, knoepfe: groesse == .systemMedium ? e.knoepfe.map { ($0.rawValue, $0.name) } : [])
            }
        }
        .widgetURL(Ziel.suche)
        .containerBackground(for: .widget) { Hintergrund() }
    }
}

struct EvangeliumWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "evangelium", intent: SpracheIntent.self, provider: TextPlan()) { EvangeliumInhalt(e: $0) }
            .configurationDisplayName("Evangelium")
            .description("Das Evangelium vom Tag, auch ohne Internet.")
            .supportedFamilies([.systemMedium, .systemLarge])
    }
}
private struct EvangeliumInhalt: View {
    @Environment(\.widgetFamily) private var groesse
    let e: Eintrag
    var body: some View {
        EvangeliumAnsicht(texte: e.texte, tag: e.date, gross: groesse == .systemLarge)
            .widgetURL(Ziel.evangelium(e.texte.evangelium(e.date)?.bibel ?? ""))
            .containerBackground(for: .widget) { Hintergrund() }
    }
}

struct WortWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "wort", intent: SpracheIntent.self, provider: TextPlan()) { WortInhalt(e: $0) }
            .configurationDisplayName("Wort für heute")
            .description("Jeden Tag ein guter Satz aus der Bibel oder von einem Heiligen.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}
private struct WortInhalt: View {
    @Environment(\.widgetFamily) private var groesse
    let e: Eintrag
    var body: some View {
        let wort = e.texte.tageswort(e.date, hoechstens: groesse == .accessoryRectangular ? 75 : groesse == .systemSmall ? 105 : 170)
        Group {
            if let wort {
                if groesse == .accessoryRectangular { SperrWort(wort: wort) }
                else { SatzAnsicht(titel: e.texte.wort("wort"), satz: wort.text, unten: wort.stelle) }
            }
        }
        .widgetURL(Ziel.bibel(wort?.bibel ?? ""))
        .containerBackground(for: .widget) { Hintergrund() }
    }
}

struct HeiligerWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "heiliger", intent: SpracheIntent.self, provider: TextPlan()) { HeiligerInhalt(e: $0) }
            .configurationDisplayName("Tagesheiliger")
            .description("Der Heilige oder das Fest von heute.")
            .supportedFamilies([.systemSmall, .accessoryInline])
    }
}
private struct HeiligerInhalt: View {
    @Environment(\.widgetFamily) private var groesse
    let e: Eintrag
    var body: some View {
        let name = e.texte.heiliger(e.date) ?? ""
        Group {
            if groesse == .accessoryInline { Text(name) }
            else { SatzAnsicht(titel: e.texte.wort("heilig"), satz: name, unten: e.texte.datum(e.date, kurz: true)) }
        }
        .widgetURL(Ziel.heute)
        .containerBackground(for: .widget) { Hintergrund() }
    }
}
