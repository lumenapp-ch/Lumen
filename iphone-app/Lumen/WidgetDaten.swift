#if WIDGETS_EIGENE || DEBUG
import Foundation
import WidgetKit

/// Legt den Widgets hin, was sie zeigen dürfen (EigeneDaten.swift). Beim Verlassen von Lumen, denn erst dann sieht man die Widgets.
/// Tagebuch, Tageszähler, Kurse und Mails kommen nie hierher. Mit Face ID geschützte Bereiche auch nicht.
@MainActor
enum WidgetDaten {
    static func schreiben() async {
        let s = await stand()
        if s.speichern() { WidgetCenter.shared.reloadAllTimelines() }
    }

    static func stand() async -> WidgetStand {
        let p = Privat.shared, eingerichtet = AppStore.shared.setupDone
        var s = WidgetStand(sprache: Look.sprache, thema: Look.thema, tag: WidgetStand.tagKey(Date()))
        guard eingerichtet else { return s }
        s.apps = WebApps.fuersWidget()
        s.termine = p.geschuetzt("kalender") ? nil : await LumenCalendar.fuersWidget()
        s.aufgaben = p.geschuetzt("aufgaben") ? nil : Tasks.fuersWidget()
        s.wetter = Weather.fuersWidget()
        return s
    }

    /// Im Widget Abgehaktes übernehmen (beim Öffnen von Lumen)
    static func uebernehmen() {
        let l = WidgetStand.abgehakt()
        guard !l.isEmpty else { return }
        for id in l.keys { Tasks.umschalten(id) }
        WidgetStand.hakenLeeren()
        if Navigation.shared.offen("aufgaben") { Navigation.shared.aufgabenPage.webView.reload() }
        Task { await schreiben() }
    }
}
#endif
