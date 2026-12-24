import SwiftUI

/// Öffnet, was ein Widget verlangt (lumenapp://…). Auch andere Apps können solche Adressen aufrufen,
/// darum nur feste Ziele: keine freien Webadressen, und private Bereiche fragen wie immer nach Face ID.
@MainActor
enum WidgetZiel {
    private static let seiten: Set<String> = ["whatsapp", "youtube", "bibel", "kalender", "notizen", "aufgaben", "gebete", "heute", "mail", "karte", "wetter", "timer"]

    static func oeffnen(_ url: URL, nav: Navigation) {
        guard url.scheme == "lumenapp", let was = url.host else { return }
        let rest = String(url.path.dropFirst())
        switch was {
        case "suche":
            nav.closePages()
            nav.tab = .browser
            nav.sucheFokus = true
        case "durchatmen": durchatmen(nav)
        case "heute": heute(nav, "")
        case "evangelium":
            // «Ohne Konfession» zeigt auf «Heute» keine Lesungen: dann direkt in die Bibel
            if Look.ausrichtung == "ohne", let a = anker(rest) { nav.closePages(); nav.openBible(a) } else { heute(nav, "#ev") }
        case "bibel":
            guard let a = anker(rest) else { return }
            nav.closePages()
            nav.openBible(a)
        #if WIDGETS_EIGENE || DEBUG
        case "webapp" where WebApps.ist(rest): nav.openSeite(rest)   // nur Web-Apps, die in Lumen schon angelegt sind
        #endif
        case "seite" where seiten.contains(rest): seite(rest, nav)
        default: break
        }
    }

    /// Notfall-Knopf von ausserhalb. Läuft die Pause schon, beginnt sie nicht von vorn (Diary.startSos).
    /// Im Glaubens-Modus und beim Kind gibt es keinen Notfall: Dort öffnet sich Lumen bei den Gebeten.
    static func durchatmen(_ nav: Navigation) {
        nav.eilig = true
        nav.closePages()
        if AppStore.shared.settings.modus == "glaube" { nav.openSeite("gebete") } else { nav.openSOS() }
    }

    private static func seite(_ name: String, _ nav: Navigation) {
        switch name {
        case "youtube": nav.closePages(); nav.openInBrowser("https://www.youtube.com")
        case "heute": heute(nav, "")
        case "whatsapp" where !Messenger.whatsappDa: nav.closePages(); nav.tab = .browser
        default: nav.openSeite(name)
        }
    }

    private static func heute(_ nav: Navigation, _ anker: String) {
        let offen = nav.offen("heute")
        nav.closePages()
        nav.tab = .start
        nav.heuteAnker = anker
        if offen { nav.heutePage.load("heute.html" + anker) }
        nav.showHeute = true
    }

    /// «1 Kor 10,13» → «#1%20Kor/10/13»
    private static func anker(_ stelle: String) -> String? {
        guard let m = stelle.wholeMatch(of: #/((?:\d )?\p{L}{1,6}) (\d{1,3}),(\d{1,3})(?:[-–]\d{1,3})?/#),
              let buch = String(m.1).addingPercentEncoding(withAllowedCharacters: .alphanumerics) else { return nil }
        return "#\(buch)/\(m.2)/\(m.3)"
    }
}
