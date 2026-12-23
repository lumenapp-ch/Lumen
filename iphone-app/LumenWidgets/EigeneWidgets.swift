#if WIDGETS_EIGENE
import SwiftUI
import WidgetKit

struct EigenerEintrag: TimelineEntry {
    let date: Date
    var stand: WidgetStand?
    var haken: [String: Date] = [:]
    var texte: Texte { .fuer(stand?.sprache ?? "") }
    /// Seit dieses Widget auf dem Bildschirm liegt, war Lumen noch nicht offen
    func fehlt(_ art: String) -> Bool { stand?.arten.contains(art) != true }
}

/// Zeitplan aus dem, was Lumen zuletzt hingelegt hat. Das Widget selbst geht nie ins Internet.
struct EigenerPlan: TimelineProvider {
    enum Art { case fest, termine, stunden }
    let art: Art

    private func eintrag(_ d: Date) -> EigenerEintrag { EigenerEintrag(date: d, stand: WidgetStand.laden(), haken: WidgetStand.abgehakt()) }
    func placeholder(in context: Context) -> EigenerEintrag { EigenerEintrag(date: Date()) }
    func getSnapshot(in context: Context, completion: @escaping (EigenerEintrag) -> Void) { completion(eintrag(Date())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<EigenerEintrag>) -> Void) {
        let jetzt = Date(), k = Calendar.current, heute = k.startOfDay(for: jetzt), e = eintrag(jetzt)
        var zeiten = (1...4).compactMap { k.date(byAdding: .day, value: $0, to: heute) }
        switch art {
        case .fest: break
        case .termine: zeiten += (e.stand?.termine ?? []).map(\.bis).filter { $0 > jetzt }.sorted().prefix(20)
        case .stunden: zeiten = (e.stand?.wetter?.stunden ?? []).map(\.zeit).filter { $0 > jetzt } + [(e.stand?.wetter?.stunden.last?.zeit ?? jetzt).addingTimeInterval(3600)]
        }
        let l = [jetzt] + Set(zeiten).filter { $0 > jetzt }.sorted()
        completion(Timeline(entries: l.map { EigenerEintrag(date: $0, stand: e.stand, haken: e.haken) }, policy: .atEnd))
    }
}

struct WebAppsWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "webapps", provider: EigenerPlan(art: .fest)) { e in
            Group {
                if let l = e.stand?.apps, !l.isEmpty { WebAppsAnsicht(apps: l) }
                else { HinweisAnsicht(titel: e.texte.wort("webapps"), text: e.texte.wort(e.fehlt("webapps") ? "oeffnen" : "keineapps")) }
            }
            .lumenRahmen(e.stand)
        }
        .configurationDisplayName("Meine Web-Apps")
        .description("Deine Web-Apps, geschützt in Lumen geöffnet.")
        .supportedFamilies([.systemMedium])
    }
}

struct TermineWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "termine", provider: EigenerPlan(art: .termine)) { TermineInhalt(e: $0) }
            .configurationDisplayName("Termine")
            .description("Was heute noch ansteht, aus dem Lumen-Kalender.")
            .supportedFamilies([.systemMedium, .accessoryRectangular])
    }
}
private struct TermineInhalt: View {
    @Environment(\.widgetFamily) private var groesse
    let e: EigenerEintrag
    var body: some View {
        Group {
            if groesse == .accessoryRectangular { SperrTermin(stand: e.stand ?? WidgetStand(), texte: e.texte, jetzt: e.date, fehlt: e.fehlt("termine")) }
            else if let s = e.stand, s.termine != nil { TermineAnsicht(stand: s, texte: e.texte, jetzt: e.date) }
            else { HinweisAnsicht(titel: e.texte.wort("termine"), text: e.texte.wort(e.fehlt("termine") ? "oeffnen" : "geschuetzt")) }
        }
        .widgetURL(Ziel.url("seite/kalender"))
        .lumenRahmen(e.stand)
    }
}

struct AufgabenWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "aufgaben", provider: EigenerPlan(art: .fest)) { AufgabenInhalt(e: $0) }
            .configurationDisplayName("Aufgaben")
            .description("Deine Aufgaben, direkt hier abhaken.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}
private struct AufgabenInhalt: View {
    let e: EigenerEintrag
    var body: some View {
        Group {
            if let s = e.stand, s.aufgaben != nil { AufgabenAnsicht(aufgaben: s.aufgaben(am: e.date, haken: e.haken), texte: e.texte, hoechstens: 3) }
            else { HinweisAnsicht(titel: e.texte.wort("aufgaben"), text: e.texte.wort(e.fehlt("aufgaben") ? "oeffnen" : "geschuetzt")) }
        }
        .widgetURL(Ziel.url("seite/aufgaben"))
        .lumenRahmen(e.stand)
    }
}

struct WetterWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "wetter", provider: EigenerPlan(art: .stunden)) { WetterInhalt(e: $0) }
            .configurationDisplayName("Wetter")
            .description("Das Wetter an deinem Ort in Lumen.")
            .supportedFamilies([.systemSmall, .accessoryCircular])
    }
}
private struct WetterInhalt: View {
    @Environment(\.widgetFamily) private var groesse
    let e: EigenerEintrag
    var body: some View {
        let w = e.stand?.wetter, h = w?.jetzt(e.date)
        Group {
            if groesse == .accessoryCircular {
                ZStack { AccessoryWidgetBackground(); Text(h.map { "\($0.grad)°" } ?? "–").font(.system(size: 22, weight: .semibold)).widgetAccentable() }
            } else if let w, let h { WetterAnsicht(wetter: w, stunde: h, texte: e.texte, jetzt: e.date) }
            else { HinweisAnsicht(titel: e.texte.wort("wetter"), text: e.texte.wort(e.fehlt("wetter") ? "oeffnen" : "wetteralt")) }
        }
        .widgetURL(Ziel.url("seite/wetter"))
        .lumenRahmen(e.stand)
    }
}

private extension View {
    /// Hintergrund und Hell/Dunkel, wie in Lumen gewählt («System» folgt dem iPhone)
    func lumenRahmen(_ s: WidgetStand?) -> some View { modifier(Rahmen(thema: s?.thema ?? "system")) }
}
private struct Rahmen: ViewModifier {
    @Environment(\.colorScheme) private var schema
    let thema: String
    func body(content: Content) -> some View {
        let s: ColorScheme = thema == "dunkel" ? .dark : thema == "system" ? schema : .light
        content.environment(\.colorScheme, s).containerBackground(for: .widget) { Hintergrund().environment(\.colorScheme, s) }
    }
}
#endif
