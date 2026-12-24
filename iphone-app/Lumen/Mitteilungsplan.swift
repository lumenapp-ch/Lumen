import JavaScriptCore
import UIKit
import UserNotifications

/// «Mitteilungen und Zeiten»: was Lumen meldet, nach Themen ein- und ausschaltbar, und der Wochenplan für die Nacht.
/// Die Regeln sind dieselben wie am Mac (mac-app/lib/mitteilungen.js). iOS plant im Voraus, darum plant Lumen beim Öffnen,
/// nach jeder Änderung und nach einem Eintrag im Tagebuch neu. Hinweise zum Schutz, Wecker und Timer gehen nicht hier durch: Sie kommen immer.
@MainActor
enum Mitteilungsplan {
    private static let datei: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("mitteilungen.json")
    }()
    private static let ctx: JSContext? = {
        guard let c = JSContext() else { return nil }
        c.exceptionHandler = { _, e in NSLog("Mitteilungen-JS: %@", e?.toString() ?? "") }
        c.evaluateScript(Web.text("mitteilungen-lib.js"))
        c.evaluateScript("function MTruf(f, a) { var x = JSON.parse(a).map(function (v) { return v && typeof v === 'object' && v.__zeit ? new Date(v.__zeit) : v; }); var r = MT[f].apply(null, x); return JSON.stringify(r === undefined ? null : r); }")
        return c
    }()
    private static func js(_ f: String, _ args: [Any]) -> Any? {
        guard let d = try? JSONSerialization.data(withJSONObject: args), let s = String(data: d, encoding: .utf8),
              let r = ctx?.objectForKeyedSubscript("MTruf")?.call(withArguments: [f, s])?.toString(),
              let o = try? JSONSerialization.jsonObject(with: Data(r.utf8), options: [.fragmentsAllowed]), !(o is NSNull) else { return nil }
        return o
    }
    private static func zeit(_ d: Date) -> [String: Any] { ["__zeit": (d.timeIntervalSince1970 * 1000).rounded()] }

    // MARK: Einstellungen

    private static var gelesen: [String: Any]?
    /// Noch nichts gewählt: Was bisher im Tagebuch eingestellt war, gilt weiter. Gespeichert wird erst eine eigene Wahl.
    private static var cfg: [String: Any] {
        if let gelesen { return gelesen }
        if let d = try? Data(contentsOf: datei), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] {
            gelesen = js("sauber", [o]) as? [String: Any] ?? [:]
            return gelesen ?? [:]
        }
        return js("uebernehmen", [[String: Any](), Diary.shared.config, FocusTimes.schlafRoh]) as? [String: Any] ?? [:]
    }
    private static var schlaf: [String: Any] { js("schlafUebernehmen", [FocusTimes.schlafRoh, Diary.shared.config]) as? [String: Any] ?? [:] }
    /// Nur, was die Regeln brauchen: die letzten Tage und der erste Eintrag
    private static var tagebuch: [String: Any] {
        let alle = Diary.shared.days
        var tage: [String: Any] = [:]
        for i in 0...8 { let k = Diary.todayKey(Date().addingTimeInterval(-Double(i) * 86400)); if let x = alle[k] { tage[k] = x } }
        if let k = alle.keys.min(), tage[k] == nil { tage[k] = [String: Any]() }
        return ["days": tage, "config": Diary.shared.config]
    }

    /// Die laufende oder nächste Nacht: { an, ab, bis }
    static func schlafCfg() -> [String: Any] {
        let s = schlaf, n = js("heutige", [s, zeit(Date())]) as? [String: Any] ?? [:]
        return ["an": s["an"] as? Bool ?? false, "ab": n["ab"] as? String ?? "22:15", "bis": n["auf"] as? String ?? "06:15"]
    }
    static func imSchlaf(_ jetzt: Date) -> Bool {
        guard FocusTimes.schlafRoh["an"] as? Bool == true else { return false }
        return js("imSchlaf", [schlaf, zeit(jetzt)]) as? Bool ?? false
    }
    /// Schlafenszeit an allen Abenden spätestens um 22 Uhr; nil: war schon so
    static func ab22() -> [String: Any]? { js("ab22", [schlaf]) as? [String: Any] }
    /// Ab wann sich der Tag im Tagebuch abschliessen lässt
    static func abschlussAb() -> String { js("abschlussAb", [cfg, schlaf, Diary.shared.config, zeit(Date())]) as? String ?? "21:00" }

    // MARK: Mitteilungen einplanen

    /// Kommt diese Art zu diesem Zeitpunkt? («Heute alles still» gilt nur für heute.)
    static func darf(_ art: String, _ wann: Date = Date()) -> Bool { js("darf", [cfg, art, zeit(wann)]) as? Bool ?? true }

    /// titel und text sind schon in der Sprache von Lumen
    static func inhalt(_ art: String, _ titel: String, _ text: String, ton: Bool = true, info: [String: String] = [:]) -> UNMutableNotificationContent {
        let c = UNMutableNotificationContent()
        c.title = titel
        c.body = text
        if cfg["diskret"] as? Bool == true || art == "schwer", let t = js("text", [cfg, art, titel, text]) as? [String: Any] {
            c.title = I18n.satz(t["titel"] as? String ?? "Lumen")
            c.body = I18n.satz(t["text"] as? String ?? "")
        }
        if ton { c.sound = .default }
        c.userInfo = info
        return c
    }
    /// Einmal zu einem Zeitpunkt; leer, wenn abgeschaltet oder vorbei
    static func einmal(_ art: String, id: String, _ c: UNNotificationContent, wann: Date) -> [UNNotificationRequest] {
        let s = wann.timeIntervalSinceNow
        guard s > 1, darf(art, wann) else { return [] }
        return [UNNotificationRequest(identifier: id, content: c, trigger: UNTimeIntervalNotificationTrigger(timeInterval: s, repeats: false))]
    }
    /// Jede Woche (0 = Sonntag). Fällt der nächste Termin auf «Heute alles still», kommen stattdessen die drei Wochen danach einzeln.
    static func jedeWoche(_ art: String, id: String, _ c: UNNotificationContent, tag: Int, minuten: Int) -> [UNNotificationRequest] {
        var dc = DateComponents()
        dc.weekday = tag + 1
        dc.hour = minuten / 60
        dc.minute = minuten % 60
        let cal = Calendar(identifier: .gregorian)
        guard let naechster = cal.nextDate(after: Date(), matching: dc, matchingPolicy: .nextTime) else { return [] }
        let spaeter = (1...3).compactMap { cal.date(byAdding: .day, value: 7 * $0, to: naechster) }
        guard let erster = spaeter.first, darf(art, erster) else { return [] }
        if darf(art, naechster) {
            return [UNNotificationRequest(identifier: id, content: c, trigger: UNCalendarNotificationTrigger(dateMatching: dc, repeats: true))]
        }
        return spaeter.enumerated().flatMap { i, d in einmal(art, id: "\(id).\(i)", c, wann: d) }
    }

    private static var kette: Task<Void, Never>?
    /// Alles mit diesen Anfängen durch «neu» ersetzen, der Reihe nach, damit sich zwei Pläne nicht in die Quere kommen
    static func ersetzen(_ anfang: [String], _ neu: [UNNotificationRequest]) {
        let vorher = kette
        kette = Task { @MainActor in
            await vorher?.value
            let center = UNUserNotificationCenter.current()
            let da: [String] = await withCheckedContinuation { k in
                center.getPendingNotificationRequests { k.resume(returning: $0.map(\.identifier)) }
            }
            let bleibt = Set(neu.map(\.identifier))
            center.removePendingNotificationRequests(withIdentifiers: da.filter { id in !bleibt.contains(id) && anfang.contains { id.hasPrefix($0) } })
            for r in neu { center.add(r, withCompletionHandler: nil) }
        }
    }

    /// Morgen, Abend und Wochenrückblick
    static func planen() {
        guard AppStore.shared.setupDone else { return }
        let cal = Calendar(identifier: .gregorian)
        var neu: [UNNotificationRequest] = []
        for x in js("geplant", [cfg, schlaf, tagebuch, zeit(Date())]) as? [[String: Any]] ?? [] {
            guard let id = x["id"] as? String, let h = (x["h"] as? NSNumber)?.intValue, let m = (x["m"] as? NSNumber)?.intValue else { continue }
            let c = UNMutableNotificationContent()
            c.title = I18n.satz(x["titel"] as? String ?? "")
            c.body = I18n.satz(x["text"] as? String ?? "")
            c.sound = .default
            c.userInfo = ["seite": x["seite"] as? String ?? "tagebuch"]
            var dc = DateComponents()
            if let w = (x["w"] as? NSNumber)?.intValue { dc.weekday = w + 1 }
            else if let d = Diary.noon(x["datum"] as? String ?? "") { dc = cal.dateComponents([.year, .month, .day], from: d) }
            else { continue }
            dc.hour = h
            dc.minute = m
            neu.append(UNNotificationRequest(identifier: "lumen.mt." + id, content: c, trigger: UNCalendarNotificationTrigger(dateMatching: dc, repeats: x["w"] != nil)))
        }
        // Dazu, was Versionen bis 2.46 geplant hatten
        ersetzen(["lumen.mt.", "lumen.morgen", "lumen.abend", "lumen.ende", "lumen.woche", "lumen.schlaf"], neu)
    }
    private static var baldT: Task<Void, Never>?
    /// Nach einem Eintrag im Tagebuch: Was schon gemacht ist, daran erinnert Lumen heute nicht mehr
    static func bald() {
        baldT?.cancel()
        baldT = Task { @MainActor in try? await Task.sleep(nanoseconds: 1_500_000_000); if !Task.isCancelled { planen() } }
    }
    private static var geplantAm = ""
    /// Beim Zurückkommen: an einem neuen Tag alles, sonst nur Morgen und Abend
    static func zurueck() { if geplantAm == Diary.todayKey() { planen() } else { allesPlanen() } }
    static func allesPlanen() {
        geplantAm = Diary.todayKey()
        planen()
        FocusTimes.scheduleNotifications()
        Tasks.scheduleReminders()
        LumenCalendar.erinnerungenPlanen()
        Kontakte.erinnerungenPlanen()
        Dateitresor.erinnerungenPlanen()
        Risk.scheduleWarnings()
    }
    /// Beim Start von Lumen nach der Einrichtung und bei der ersten eigenen Wahl; iOS fragt nur einmal
    static func erlaubnisFragen() {
        #if DEBUG
        if UserDefaults.standard.string(forKey: "LumenVorschau") != nil { return }   // Bildschirmfotos ohne Mitteilungs-Frage
        #endif
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { ja, _ in
            if ja { Task { @MainActor in allesPlanen() } }
        }
    }

    // MARK: Seite und Tipp auf eine Mitteilung

    static func handle(_ cmd: String, _ arg: Any?, page: String) async -> Any? {
        guard page == "mitteilungen.html" else { return nil }
        if cmd == "erlauben" {
            if let u = URL(string: UIApplication.openNotificationSettingsURLString) { _ = await UIApplication.shared.open(u) }
            return nil
        }
        if cmd != "stand" {
            guard let r = js("befehl", [cfg, schlaf, tagebuch, cmd, arg ?? NSNull(), zeit(Date())]) as? [String: Any],
                  let c = r["cfg"] as? [String: Any], let s = r["schlaf"] as? [String: Any] else { return nil }
            gelesen = c
            if let d = try? JSONSerialization.data(withJSONObject: c) { try? d.write(to: datei, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication]) }
            FocusTimes.schlafSetzen(s)
            allesPlanen()
        }
        var o = js("ansicht", [cfg, schlaf, tagebuch, zeit(Date())]) as? [String: Any] ?? [:]
        o["geraet"] = "ios"
        let erlaubnis: Int = await withCheckedContinuation { k in
            UNUserNotificationCenter.current().getNotificationSettings { k.resume(returning: $0.authorizationStatus.rawValue) }
        }
        if cmd != "stand", erlaubnis == UNAuthorizationStatus.notDetermined.rawValue { erlaubnisFragen() }
        o["erlaubt"] = erlaubnis != UNAuthorizationStatus.denied.rawValue
        return o
    }
    static func oeffnen(_ seite: String) {
        let da = FileManager.default.fileExists(atPath: Web.url(seite + ".html").path)
        if seite == "tagebuch" || seite.isEmpty || !da { Navigation.shared.openJournal() } else { Navigation.shared.openSeite(seite) }
    }
}
