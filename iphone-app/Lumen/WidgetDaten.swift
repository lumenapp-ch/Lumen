#if WIDGETS_EIGENE || DEBUG
import Foundation
import WidgetKit

/// Legt den Widgets hin, was sie zeigen dürfen (EigeneDaten.swift). Beim Verlassen von Lumen, denn erst dann sieht man die Widgets.
/// Tagebuch, Tageszähler, Kurse und Mails kommen nie hierher. Mit Face ID geschützte Bereiche auch nicht.
@MainActor
enum WidgetDaten {
    /// Nur für Widgets, die wirklich auf dem Bildschirm liegen (so steht es in der Datenschutzerklärung). Liegt keines dort, ist die Datei weg.
    static func schreiben() async {
        guard let arten = await aufgelegt() else { return }   // iOS gibt keine Auskunft: lassen, wie es ist
        guard !arten.isEmpty else { return WidgetStand.loeschen() }
        let s = await stand(arten)
        if s.speichern() { WidgetCenter.shared.reloadAllTimelines() }
    }

    /// Welche der eigenen Widgets auf dem Home- oder Sperrbildschirm liegen
    nonisolated private static func aufgelegt() async -> [String]? {
        await withCheckedContinuation { (weiter: CheckedContinuation<[String]?, Never>) in
            WidgetCenter.shared.getCurrentConfigurations { ergebnis in
                let da = (try? ergebnis.get()).map { Set($0.map(\.kind)) }
                weiter.resume(returning: da.map { d in WidgetStand.alleArten.filter { d.contains($0) } })
            }
        }
    }

    private static func stand(_ arten: [String]) async -> WidgetStand {
        let p = Privat.shared, eingerichtet = AppStore.shared.setupDone
        var s = WidgetStand(sprache: Look.sprache, thema: Look.thema, tag: WidgetStand.tagKey(Date()))
        guard eingerichtet else { return s }
        s.arten = arten
        if arten.contains("webapps") { s.apps = WebApps.fuersWidget() }
        if arten.contains("termine"), !p.geschuetzt("kalender") { s.termine = await LumenCalendar.fuersWidget() }
        if arten.contains("aufgaben"), !p.geschuetzt("aufgaben") { s.aufgaben = Tasks.fuersWidget() }
        if arten.contains("wetter") { s.wetter = Weather.fuersWidget() }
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
