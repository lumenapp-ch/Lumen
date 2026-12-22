import Foundation
import JavaScriptCore

/// «Alles finden» (22.12.): das Suchfeld unter «Mehr» findet auch die eigenen Sachen (Dokumente, Notizen, Kalender, Aufgaben,
/// Mail, Tagebuch, Kontakte). Gleiche Suche wie am Mac (mac-app/lib/alles-finden.js), läuft in JavaScriptCore.
/// Kein Suchverzeichnis im Speicher des iPhones: Der vorbereitete Text lebt nur im Arbeitsspeicher und verschwindet beim
/// Verlassen von «Mehr», beim Sperren und nach einer Minute. Gesperrte Bereiche kommen gar nicht hinein. Nichts geht ins Netz.
@MainActor
enum AllesFinden {
    /// Name für die Sperrseite (Privat.swift), kein eigener Bereich in den Einstellungen
    static let bereich = "__suche"
    static let bereiche = ["dateitresor", "notizen", "kalender", "aufgaben", "mail", "tagebuch", "kontakte"]
    /// Beim Kind erscheinen seine ausgeblendeten Bereiche (z. B. Mail) auch hier nicht
    private static var sichtbar: [String] { bereiche.filter { !Kinder.shared.versteckt.contains($0) } }
    private static let kategorien = ["ausweise": "Ausweise", "versicherungen": "Versicherungen", "vertraege": "Verträge", "finanzen": "Finanzen und Steuern",
                                     "gesundheit": "Gesundheit", "zeugnisse": "Zeugnisse", "wohnen": "Wohnen", "sonstiges": "Sonstiges"]
    private static var ctx: JSContext?
    private static var gebaut = Date.distantPast
    /// Zählt jedes Wegwerfen: Wird während des Lesens gesperrt, gilt das Gelesene nicht mehr
    private static var stand = 0
    private static var aufraeumen: Task<Void, Never>?

    static func weg() { ctx = nil; stand += 1; aufraeumen?.cancel(); aufraeumen = nil }

    static func handle(_ cmd: String, _ arg: Any?, page: String) async -> Any? {
        guard page == "mehr.html" else { return nil }
        switch cmd {
        case "inhalte":
            let zu = sichtbar.filter { Privat.shared.gesperrt($0) }
            let gruppen = await suchen(String((arg as? String ?? "").prefix(200)))
            return ["gruppen": gruppen, "zu": zu]
        case "entsperren":
            Navigation.shared.sucheEntsperren = true
            return true
        case "fund":
            guard let a = arg as? [String: Any], let b = a["b"] as? String, let id = a["id"] as? String, sichtbar.contains(b), id.count <= 400 else { return nil }
            await oeffnen(b, id)
            return true
        default: return nil
        }
    }

    private static func suchen(_ q: String) async -> Any {
        if ctx == nil || Date().timeIntervalSince(gebaut) > 60 { await bauen() }
        guard let c = ctx, let r = c.evaluateScript("(q => JSON.stringify(module.exports.suchen(K, q)))")?.call(withArguments: [q]), r.isString,
              let d = r.toString()?.data(using: .utf8), let o = try? JSONSerialization.jsonObject(with: d) else { return [Any]() }
        aufraeumen?.cancel()
        aufraeumen = Task { @MainActor in
            try? await Task.sleep(nanoseconds: 60_000_000_000)
            if !Task.isCancelled { weg() }
        }
        return o
    }

    private static func bauen() async {
        weg()
        let s = stand
        var roh: [String: Any] = [:]
        for b in sichtbar where !Privat.shared.gesperrt(b) { if let r = await lesen(b) { roh[b] = r } }
        guard s == stand, JSONSerialization.isValidJSONObject(roh), let d = try? JSONSerialization.data(withJSONObject: roh), let json = String(data: d, encoding: .utf8),
              let c = JSContext() else { return }
        c.exceptionHandler = { _, e in print("Alles finden:", e?.toString() ?? "") }
        c.evaluateScript("var module = { exports: {} }, K = null;")
        c.evaluateScript(Web.text("alles-finden-lib.js"))
        _ = c.evaluateScript("(j => { K = module.exports.korpus(JSON.parse(j)); })")?.call(withArguments: [json])
        ctx = c
        gebaut = Date()
    }

    private static func lesen(_ b: String) async -> [String: Any]? {
        switch b {
        case "dateitresor":
            guard var r = Dateitresor.fuerSuche() else { return nil }
            var k = kategorien.mapValues { I18n.t($0) }
            for x in (r["eigene"] as? [[String: Any]]) ?? [] { if let id = x["id"] as? String { k[id] = x["name"] as? String ?? "" } }
            r["kategorien"] = k
            return r
        case "notizen": return Notes.abLesen()
        case "kalender": return await LumenCalendar.fuerSuche()
        case "aufgaben": return Tasks.abLesen()
        case "mail": return Mail.fuerSuche()
        case "tagebuch": return ["days": Diary.shared.days]
        case "kontakte": return Kontakte.fuerSuche()
        default: return nil
        }
    }

    /// Seite des Treffers öffnen und dort genau hinspringen (die Seiten lesen «#zeige=…», ui/alles-finden.js)
    private static func oeffnen(_ b: String, _ id: String) async {
        let nav = Navigation.shared
        if b == "tagebuch" {
            guard id.range(of: "^\\d{4}-\\d\\d-\\d\\d$", options: .regularExpression) != nil else { return }
            nav.closePages()
            nav.openJournal()
            try? await Task.sleep(nanoseconds: 700_000_000)
            nav.journal.emit("do", "goto:" + id)
            return
        }
        let ziel = b + ".html#zeige=" + (id.addingPercentEncoding(withAllowedCharacters: CharacterSet(charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.")) ?? "")
        if b == "aufgaben" { nav.aufgabenZiel = ziel }   // lädt die Seite beim Erscheinen selbst
        nav.openSeite(b)
        if Tagesablauf.ruhtSeite(b) != nil { return }   // ruht gerade: dann steht schon die Ruheseite da
        if b == "aufgaben" { return }
        try? await Task.sleep(nanoseconds: 700_000_000)   // openSeite schliesst zuerst andere Blätter und lädt dann die Seite
        (b == "kalender" ? nav.calendarPage : nav.seite(b)).load(ziel)
    }
}
