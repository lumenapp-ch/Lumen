import Foundation

/// Werkzeuge wie in der Mac-Seitenleiste (Mac 1.29–1.74): Liste, Startsymbole, Messenger und eigene Web-Apps.
@MainActor
enum Werkzeuge {
    static let alle = ["tagebuch", "programm", "routinen", "begleiten", "anlaufstellen", "beichte", "heute", "gebete", "patron", "bibel", "statistik", "kalender", "mail", "whatsapp", "telegram", "threema", "zoom",
                       "aufgaben", "notizen", "haushalt", "kontakte", "dateitresor", "rechner", "qr", "karte", "wetter", "dokumente", "uebersetzer", "timer", "tagesablauf",
                       "passwoerter", "profil", "sicherung", "zuhause", "darstellung", "sprachassistent"]
    static let standard = ["tagebuch", "heute", "bibel", "programm", "kalender", "karte"]
    /// Seiten, die es am iPhone nicht gibt: Umzug (Mac), Sprachassistent (iOS hört nicht im Hintergrund; dafür Siri-Kurzbefehle).
    /// «Zuhause schützen» erscheint wie am Mac erst, wenn es in den Einstellungen eingeschaltet ist.
    static var nichtAmIPhone: Set<String> { Set(["sicherung", "sprachassistent"] + (Zuhause.an ? [] : ["zuhause"])).union(Kinder.shared.versteckt).union(Alter.versteckt) }

    private static let file: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("werkzeuge.json")
    }()
    private static var startCache: [String]?
    static let favoritenNotiz = Notification.Name("LumenFavoritenGeaendert")

    static func start() -> [String] {
        if startCache == nil, let d = try? Data(contentsOf: file), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] {
            // Seit 23.12. ohne eigenes Symbol: an derselben Stelle steht die Seite, auf der sie jetzt sind (wie am Mac)
            var seen = Set<String>()
            startCache = (o["start"] as? [String])?.map { ["kurs": "programm", "fokuszeiten": "tagesablauf"][$0] ?? $0 }.filter { seen.insert($0).inserted }
        }
        let l = startCache ?? standard
        return Array(l.filter { (alle.contains($0) || WebApps.ist($0)) && !nichtAmIPhone.contains($0) && (!Messenger.alle.contains($0) || Messenger.an.contains($0)) }.prefix(10))
    }

    static func handle(_ cmd: String, _ arg: Any?, page: String) async -> Any? {
        guard ["werkzeuge.html", "mehr.html"].contains(page) else { return nil }
        switch cmd {
        case "start": return start()
        case "messenger": return Messenger.an + (Zuhause.an ? ["zuhause"] : [])
        case "amIPhone": return Array(nichtAmIPhone)
        case "kind": return Kinder.shared.aktiv
        case "meldungenDa": return Meldung.bereit
        #if FAMILY_CONTROLS || DEBUG
        case "appsperreDa": return true
        #endif
        case "durchatmenDa": return AppStore.shared.settings.modus != "glaube"
        case "wochenberichtDa": return !Kinder.shared.aktiv && (Meldung.bereit || !AppStore.shared.settings.reportEmail.isEmpty)
        #if STANDARDBROWSER || DEBUG
        case "standardbrowser": return Standardbrowser.da
        #endif
        case "webapps": return WebApps.liste()
        case "beliebt": return WebApps.beliebt()
        case "webappPruefen": return await WebApps.pruefen(arg)
        case "webappNeu": return await WebApps.neu(arg)
        case "webappWeg": return WebApps.weg(arg as? String ?? "")
        case "paket": return await WebApps.paket(arg as? String ?? "")
        case "setzen":
            guard let a = arg as? [String] else { return nil }
            var seen = Set<String>()
            startCache = Array(a.filter { (alle.contains($0) || WebApps.ist($0)) && seen.insert($0).inserted }.prefix(10))
            if let d = try? JSONSerialization.data(withJSONObject: ["start": startCache!]) { try? d.write(to: file, options: .atomic) }
            Navigation.shared.startPage.run("typeof refresh === 'function' && refresh()")
            NotificationCenter.default.post(name: favoritenNotiz, object: nil)
            return startCache
        default: return nil
        }
    }

    /// Befehle der Startseite, die es seit Mac 1.29 gibt
    static func startCmd(_ cmd: String, _ arg: Any?) -> Any?? {
        switch cmd {
        case "symbole": return .some(start())
        case "ermutigung": return .some(Begleiter.ermutigung())
        case "vpFrage": return .some(Fern.vpFrage(arg as? String ?? ""))
        case "zwischenfrage": return .some(Zwischenfrage.handle(arg))
        case "ermutigungWeg": Begleiter.ermutigungWeg(); return .some(true)
        case "meinWort": return .some(NSNull())
        case "nachrichten": return .some([String: Any]())
        case "seite":
            Navigation.shared.openSeite(arg as? String ?? ""); return .some(true)
        case "mail": return .some(false)
        default: return nil
        }
    }
}
