import CryptoKit
import Foundation
import SwiftUI
import UIKit
import UserNotifications

// Schwierige Zeiten lernen, Wochenbericht und Abendruhe – gleiche Regeln wie am Mac (main.js, Lumen 1.0).

private func jsWeekday(_ d: Date) -> Int { Calendar(identifier: .gregorian).component(.weekday, from: d) - 1 } // 0 = Sonntag
private func noon(_ key: String) -> Date? { Day.date(key).map { $0.addingTimeInterval(12 * 3600) } }

/// Zeigt im Browser an, ob gerade (oder gleich) eine schwierige Zeit ist.
@MainActor
final class RiskBadge: ObservableObject {
    static let shared = RiskBadge()
    @Published var state: Int = 0   // 0 = nein, 1 = bald, 2 = jetzt
}

@MainActor
enum Risk {
    struct Slot { var days: [Int]; let from: Int; let to: Int; let n: Int }
    struct Profile { let events: Int; let slots: [Slot] }

    private static var cache: (t: Date, p: Profile, pat: [String: Any]) = (.distantPast, Profile(events: 0, slots: []), [:])
    private static var warned = Set<String>()
    static let weekdays = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"]

    /// Notfall-Momente, Rückfälle und unpassende Suchen der letzten 60 Tage, gruppiert in 2-Stunden-Fenster.
    /// Verdeckte Bilder und gesperrte Texte zählen nicht (wie am Mac: lib/schwierige-zeiten.js).
    static func profile() -> Profile {
        let since = Date().addingTimeInterval(-60 * 86400)
        var events: [(Int, Int)] = []
        for (k, v) in Diary.shared.days {
            guard let d = noon(k), d >= since, let x = v as? [String: Any] else { continue }
            let wd = jsWeekday(d)
            var gesehen = Set<Int>()   // pro Tag und 2-Stunden-Fenster höchstens ein Moment (wie lib/schwierige-zeiten.js)
            func dazu(_ zeit: Any?) {
                if let z = zeit as? String, let h = Int(z.prefix(2)), gesehen.insert(h / 2).inserted { events.append((wd, h)) }
            }
            for e in x["notfall"] as? [[String: Any]] ?? [] {
                dazu(e["zeit"])
            }
            for e in x["sperren"] as? [[String: Any]] ?? [] where e["art"] as? String == "suche" {
                dazu(e["zeit"])
            }
            if (x["rein"] as? Bool) == false { dazu(x["fallZeit"]) }
        }
        var byHour: [Int: Int] = [:], byWdHour: [String: Int] = [:]
        for (wd, h) in events {
            let b = (h / 2) * 2
            byHour[b, default: 0] += 1
            byWdHour["\(wd):\(b)", default: 0] += 1
        }
        var slots: [Slot] = []
        // jeden Tag: mindestens 3 Momente im selben 2-Stunden-Fenster
        for (b, n) in byHour.sorted(by: { $0.key < $1.key }) where n >= 3 {
            slots.append(Slot(days: Array(0...6), from: b, to: b + 2, n: n))
        }
        // bestimmte Wochentage: mindestens 2 Momente
        for (key, n) in byWdHour.sorted(by: { $0.key < $1.key }) where n >= 2 {
            let parts = key.split(separator: ":").compactMap { Int($0) }
            let wd = parts[0], b = parts[1]
            if slots.contains(where: { $0.from == b && $0.days.count == 7 }) { continue }
            if let i = slots.firstIndex(where: { $0.from == b && $0.days.count < 7 }) { slots[i].days.append(wd) }
            else { slots.append(Slot(days: [wd], from: b, to: b + 2, n: n)) }
        }
        return Profile(events: events.count, slots: slots)
    }

    static func describe(_ p: Profile) -> [String] {
        p.slots.map { x in
            let days = x.days.count == 7 ? I18n.t("täglich") : x.days.sorted().map { I18n.t(weekdays[$0]) }.joined(separator: ", ")
            return days + " " + I18n.t("{0} Uhr", String(format: "%02d–%02d", x.from, x.to % 24))
        }
    }

    /// Eigenes Muster: nach wie vielen reinen Tagen wurde es bisher schwer? (streakPattern am Mac)
    static func pattern() -> [String: Any] {
        let cal = Calendar(identifier: .gregorian)
        let rein = { (d: Date) in Diary.shared.day(Day.key(d))["rein"] as? Bool }
        var lens: [Int] = []
        for k in Diary.shared.days.keys.sorted() where Diary.shared.day(k)["rein"] as? Bool == false {
            guard var d = noon(k) else { continue }
            var n = 0
            d = cal.date(byAdding: .day, value: -1, to: d)!
            while rein(d) == true { n += 1; d = cal.date(byAdding: .day, value: -1, to: d)! }
            if n >= 1 { lens.append(n) }
        }
        var cur = 0
        var d = Date()
        if rein(d) != true { d = cal.date(byAdding: .day, value: -1, to: d)! }
        while rein(d) == true { cur += 1; d = cal.date(byAdding: .day, value: -1, to: d)! }
        let day = cur + 1
        let sorted = lens.sorted()
        let median: Int? = sorted.isEmpty ? nil : sorted[(sorted.count - 1) / 2]
        var critical = false
        if sorted.count >= 2, let m = median { critical = day >= m - 2 && day <= m + 1 }
        func opt(_ v: Int?) -> Any { v.map { $0 as Any } ?? NSNull() }
        return ["falls": lens.count, "lens": Array(lens.suffix(8)), "median": opt(median), "min": opt(sorted.first),
                "max": opt(sorted.last), "day": day, "streak": cur, "critical": critical]
    }

    /// Ist jetzt (oder in leadMinutes) eine schwierige Zeit?
    static func now(leadMinutes: Double = 20) -> (slot: Slot, active: Bool)? {
        guard AppStore.shared.settings.riskLearning, AppStore.shared.settings.modus != "glaube" else { return nil }
        if Date().timeIntervalSince(cache.t) > 60 { cache = (Date(), profile(), pattern()) }
        // Kritische Phase nach dem eigenen Muster: ganzer Tag strenger
        if cache.pat["critical"] as? Bool == true { return (Slot(days: [], from: -1, to: -1, n: 0), true) }
        let now = Date(), soon = now.addingTimeInterval(leadMinutes * 60)
        let cal = Calendar(identifier: .gregorian)
        for x in cache.p.slots {
            for (d, active) in [(now, true), (soon, false)] {
                let h = cal.component(.hour, from: d)
                if x.days.contains(jsWeekday(d)) && h >= x.from && h < x.to { return (x, active) }
            }
        }
        return nil
    }

    private static func warningText(active: Bool) -> (String, String) {
        let why = Diary.shared.config["why"] as? String ?? ""
        return (active ? I18n.t("Jetzt ist oft eine schwierige Zeit") : I18n.t("Gleich beginnt oft eine schwierige Zeit"),
                (why.isEmpty ? "" : I18n.t("Denk an dein Warum: {0}", why) + " ") + I18n.t("Lumen ist jetzt strenger. Plane etwas Gutes für diese Zeit."))
    }

    /// Alle 15 Sekunden: Anzeige im Browser und einmal pro Zeitfenster eine Mitteilung.
    static func tick() {
        let r = now()
        RiskBadge.shared.state = r == nil ? 0 : (r!.active ? 2 : 1)
        guard let r else { return }
        let key = Day.key() + ":\(r.slot.from)"
        guard !warned.contains(key) else { return }
        warned.insert(key)
        var (title, body) = warningText(active: r.active)
        if r.slot.from == -1 {
            let why = Diary.shared.config["why"] as? String ?? ""
            title = I18n.t("Tag {0}: eine kritische Phase für dich", "\(cache.pat["day"] ?? "")")
            body = I18n.t("Bisher wurde es meist nach etwa {0} Tagen schwer. Lumen ist heute strenger.", "\(cache.pat["median"] ?? "")") + (why.isEmpty ? "" : " " + I18n.t("Dein Warum: {0}", why))
        }
        let c = UNMutableNotificationContent()
        c.title = title
        c.body = body
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "lumen.risk.now", content: c, trigger: nil))
    }

    /// Auch wenn Lumen nicht offen ist: jede Woche 20 Minuten vor einer schwierigen Zeit erinnern.
    static func scheduleWarnings() {
        cache = (Date(), profile(), pattern())
        let center = UNUserNotificationCenter.current()
        center.getPendingNotificationRequests { reqs in
            let old = reqs.map(\.identifier).filter { $0.hasPrefix("lumen.risk.w") }
            center.removePendingNotificationRequests(withIdentifiers: old)
        }
        guard AppStore.shared.settings.riskLearning, AppStore.shared.settings.modus != "glaube" else { return }
        let (title, body) = warningText(active: false)
        for x in cache.p.slots {
            for wd in x.days {
                var dc = DateComponents()
                // 20 Minuten vor Beginn
                let startMin = x.from * 60 - 20
                let dayShift = startMin < 0 ? -1 : 0
                dc.weekday = ((wd + dayShift + 7) % 7) + 1
                dc.hour = ((startMin + 1440) % 1440) / 60
                dc.minute = ((startMin + 1440) % 1440) % 60
                let c = UNMutableNotificationContent()
                c.title = title
                c.body = body
                center.add(UNNotificationRequest(identifier: "lumen.risk.w\(wd).\(x.from)", content: c,
                                                 trigger: UNCalendarNotificationTrigger(dateMatching: dc, repeats: true)))
            }
        }
    }
}

/// Wochenbericht für die Vertrauensperson: nur Zahlen, das Tagebuch bleibt privat.
@MainActor
enum Report {
    private static let file: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("bericht.json")
    }()
    private static var data: [String: Any] = {
        if let d = try? Data(contentsOf: file), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] { return o }
        return ["days": [String: Any]()]
    }()

    private static func save() {
        if let d = try? JSONSerialization.data(withJSONObject: data) { try? d.write(to: file, options: .atomic) }
    }

    static func count(_ key: String, _ n: Int = 1) {
        var days = data["days"] as? [String: Any] ?? [:]
        var today = days[Day.key()] as? [String: Any] ?? [:]
        today[key] = ((today[key] as? NSNumber)?.intValue ?? 0) + n
        days[Day.key()] = today
        data["days"] = days
        save()
    }

    struct Week {
        var from = "", to = ""
        var rein = 0, gefallen = 0, offen = 0, notfall = 0, widerstanden = 0, fokus = 0, pages = 0, images = 0, minutes = 0, streak = 0
        var freigaben = 0, aenderungen = 0, gelockert = 0, vorher = 0, bewegung = 0, pinFehler = 0, verlaufGeloescht = 0, verlaufEintraege = 0
    }

    static func week(end: Date = Date()) -> Week {
        var r = Week()
        r.to = Day.key(end)
        let b = data["days"] as? [String: Any] ?? [:]
        let cal = Calendar(identifier: .gregorian)
        for i in stride(from: 6, through: 0, by: -1) {
            let k = Day.key(cal.date(byAdding: .day, value: -i, to: end)!)
            if i == 6 { r.from = k }
            let x = Diary.shared.day(k), y = b[k] as? [String: Any] ?? [:]
            switch x["rein"] as? Bool { case true?: r.rein += 1; if x["vorher"] as? Bool == true { r.vorher += 1 }; case false?: r.gefallen += 1; default: r.offen += 1 }
            let nf = x["notfall"] as? [[String: Any]] ?? []
            r.notfall += nf.count
            r.widerstanden += nf.filter { $0["widerstanden"] as? Bool == true }.count
            r.fokus += (x["fokus"] as? [Any] ?? []).count
            r.bewegung += (x["bewegung"] as? [Any] ?? []).count
            r.pages += (y["pages"] as? NSNumber)?.intValue ?? 0
            r.images += (y["images"] as? NSNumber)?.intValue ?? 0
            r.minutes += ((y["seconds"] as? NSNumber)?.intValue ?? 0) / 60
            r.freigaben += (y["freigaben"] as? NSNumber)?.intValue ?? 0
            r.aenderungen += (y["aenderungen"] as? NSNumber)?.intValue ?? 0
            r.gelockert += (y["gelockert"] as? NSNumber)?.intValue ?? 0
            r.pinFehler += (y["pinFehler"] as? NSNumber)?.intValue ?? 0
            r.verlaufGeloescht += (y["verlaufGeloescht"] as? NSNumber)?.intValue ?? 0
            r.verlaufEintraege += (y["verlaufEintraege"] as? NSNumber)?.intValue ?? 0
        }
        var d = Date()
        if Diary.shared.day(Day.key(d))["rein"] as? Bool != true { d = cal.date(byAdding: .day, value: -1, to: d)! }
        while Diary.shared.day(Day.key(d))["rein"] as? Bool == true {
            r.streak += 1
            d = cal.date(byAdding: .day, value: -1, to: d)!
        }
        return r
    }

    static func text(_ r: Week) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "de_CH")
        f.dateFormat = "d. MMMM"
        let fmt = { (k: String) in noon(k).map { f.string(from: $0) } ?? k }
        return "Lumen-Wochenbericht vom \(fmt(r.from)) bis \(fmt(r.to))\n\n" +
            "Tage in Reinheit: \(r.rein) von 7\(r.vorher > 0 ? " (davon \(r.vorher) vor Lumen nachgetragen)" : "") (aktueller Lauf: \(r.streak) Tage)\n" +
            "Gefallen: \(r.gefallen), nicht eingetragen: \(r.offen)\n" +
            "Notfall-Knopf gedrückt: \(r.notfall), davon widerstanden: \(r.widerstanden)\n" +
            "Fokus-Unterbrechungen: \(r.fokus)\n" +
            "Gesperrte Seiten: \(r.pages), verwischte Bilder: \(r.images)\n" +
            "Surfzeit im Lumen-Browser: \(r.minutes / 60) Std. \(r.minutes % 60) Min.\n" +
            "Bewegung statt Bildschirm: \(r.bewegung)-mal\n" +
            "Seiten freigegeben (mit deinem Passwort): \(r.freigaben)\n" +
            "Einstellungen geändert: \(r.aenderungen)\(r.gelockert > 0 ? ", davon Schutz gelockert: \(r.gelockert)" : "")\n" +
            (r.pinFehler > 0 ? "Falsch eingegebenes Passwort: \(r.pinFehler)-mal\n" : "") + "\n" +
            "Der Bericht enthält nur Zahlen. Das Tagebuch selbst bleibt privat."
    }

    static func mailURL() -> URL? {
        let to = AppStore.shared.settings.reportEmail
        guard !to.isEmpty else { return nil }
        var c = URLComponents()
        c.scheme = "mailto"
        c.path = to
        c.queryItems = [URLQueryItem(name: "subject", value: "Lumen-Wochenbericht"), URLQueryItem(name: "body", value: text(week()))]
        return c.url
    }

    /// Öffnet die fertige E-Mail an die Vertrauensperson (muss nur noch abgeschickt werden).
    @discardableResult
    static func send() -> Bool {
        guard let u = mailURL() else { return false }
        UIApplication.shared.open(u)
        data["lastReport"] = Day.key()
        save()
        return true
    }

    // MARK: Von selbst senden (wie berichtSelbst in main.js): nur mit Zustimmung und verbundenem Handy der Vertrauensperson

    static var selbst: Bool { data["selbst"] as? String == "ja" }
    /// Sofort-Meldungen ausgeschaltet: Verbindet sie sich später wieder, fragt Lumen von neuem
    static func nichtMehrSelbst() { if selbst { data["selbst"] = ""; save() } }

    /// Alle Zahlen, die hinausgehen. Die Seite «Dein Wochenbericht» zeigt genau diese (begleiterDaten in main.js, h = "i": iPhone).
    static func daten(bis: Date = Date()) -> [String: Any] {
        let r = week(end: bis), cal = Calendar(identifier: .gregorian), glaube = AppStore.shared.settings.modus == "glaube"
        let vor = { (n: Int) in cal.date(byAdding: .day, value: -n, to: bis)! }
        let tage = (0..<7).map { i -> String in
            switch Diary.shared.day(Day.key(vor(6 - i)))["rein"] as? Bool { case true?: return "g"; case false?: return "f"; default: return "o" }
        }.joined()
        let wochen = glaube ? [] : (1...5).reversed().map { week(end: vor(7 * $0)).rein }
        return ["v": 1, "h": "i", "n": String(Look.vorname.prefix(40)), "von": r.from, "bis": r.to, "md": glaube ? "g" : "k", "tg": glaube ? "" : tage,
                "r": r.rein, "f": r.gefallen, "o": r.offen, "st": r.streak, "nf": r.notfall, "nw": r.widerstanden, "fo": r.fokus, "be": r.bewegung,
                "p": r.pages, "i": r.images, "min": r.minutes, "fr": r.freigaben, "ae": r.aenderungen, "gl": r.gelockert,
                "vg": r.verlaufGeloescht, "ve": r.verlaufEintraege, "w": wochen]
    }

    /// Versiegelt mit dem Freigabe-Schlüssel (siegel in lib/begleiter.js), damit der Begleiter ihn als echt erkennt
    private static func senden(bis: Date) -> Bool {
        guard let key = RemoteCode.eigener() else { return false }
        var d = daten(bis: bis)
        d["ma"] = Meldung.abos.count
        guard let j = try? JSONSerialization.data(withJSONObject: d) else { return false }
        let p = WebPush.b64url(j)
        guard p.count <= 2500 else { return false }
        let s = WebPush.b64url(Data(HMAC<SHA256>.authenticationCode(for: Data(("lumen-bericht|" + p).utf8), using: SymmetricKey(data: key))))
        return Meldung.melden("bericht", Day.key(bis), 0, .init(p: p, s: String(s.prefix(22))))
    }

    /// Letzter Berichtstag um 9 Uhr
    private static func faellig(_ jetzt: Date = Date()) -> Date {
        let cal = Calendar(identifier: .gregorian), neun = cal.date(bySettingHour: 9, minute: 0, second: 0, of: jetzt)!
        let zurueck = (jsWeekday(jetzt) - AppStore.shared.settings.reportDay + 7) % 7
        let f = cal.date(byAdding: .day, value: -zurueck, to: neun)!
        return f > jetzt ? cal.date(byAdding: .day, value: -7, to: f)! : f
    }

    /// War Lumen am Berichtstag zu, geht er beim nächsten Öffnen hinaus
    private static func selbstSenden() {
        let f = faellig(), tag = Day.key(f)
        guard f.timeIntervalSince1970 * 1000 >= (data["selbstSeit"] as? NSNumber)?.doubleValue ?? 0, (data["lastReport"] as? String ?? "") < tag,
              senden(bis: Calendar(identifier: .gregorian).date(byAdding: .day, value: -1, to: f)!) else { return }
        data["lastReport"] = tag
        data["gesendet"] = Date().timeIntervalSince1970 * 1000
        save()
    }

    /// Seite «Dein Wochenbericht» (mac-app/ui/wochenbericht.js)
    static func handle(_ cmd: String, page: String) -> Any? {
        guard page == "wochenbericht.html", !Kinder.shared.aktiv else { return nil }
        switch cmd {
        case "ein": data["selbst"] = "ja"; data["selbstSeit"] = Date().timeIntervalSince1970 * 1000; save()
        case "nein": data["selbst"] = "nein"; save()
        case "aus":   // Die Vertrauensperson erfährt es, damit sie nicht vergeblich wartet
            if selbst { Meldung.melden("bericht", "aus") }
            data["selbst"] = "nein"; save()
        case "jetzt":
            guard selbst else { return ["ok": false, "error": I18n.t("Nicht möglich.")] as [String: Any] }
            guard senden(bis: Date()) else { return ["ok": false, "error": I18n.t("Er ging gerade erst hinaus.")] as [String: Any] }
            data["gesendet"] = Date().timeIntervalSince1970 * 1000; save()
        default: break
        }
        let naechster = Calendar(identifier: .gregorian).date(byAdding: .day, value: 7, to: faellig())!
        return ["ok": true, "bereit": Meldung.bereit, "selbst": data["selbst"] as? String ?? "", "gesendet": data["gesendet"] ?? 0,
                "naechster": naechster.timeIntervalSince1970 * 1000, "mail": !AppStore.shared.settings.reportEmail.isEmpty, "daten": daten()] as [String: Any]
    }

    /// Am gewählten Wochentag ab 9 Uhr einmal den Bericht vorbereiten (wie am Mac).
    static func tick() {
        if selbst, Meldung.bereit { selbstSenden(); return }
        let s = AppStore.shared.settings
        guard !s.reportEmail.isEmpty, UIApplication.shared.applicationState == .active else { return }
        let now = Date(), cal = Calendar(identifier: .gregorian)
        guard jsWeekday(now) == s.reportDay, cal.component(.hour, from: now) >= 9,
              data["lastReport"] as? String != Day.key() else { return }
        send()
    }
}

/// Abendruhe: abends nur noch Tagebuch, Bibel und kirchliche Seiten.
@MainActor
enum Evening {
    private static func minutes(_ hm: String) -> Int? {
        let p = hm.split(separator: ":").compactMap { Int($0) }
        return p.count == 2 ? p[0] * 60 + p[1] : nil
    }
    static func active(_ s: FilterSettings, at d: Date = Date()) -> Bool {
        guard !s.eveningFrom.isEmpty, let f = minutes(s.eveningFrom),
              let t = minutes(s.eveningTo.isEmpty ? "06:00" : s.eveningTo), f != t else { return false }
        let cal = Calendar(identifier: .gregorian)
        let c = cal.component(.hour, from: d) * 60 + cal.component(.minute, from: d)
        return f < t ? (c >= f && c < t) : (c >= f || c < t)
    }
    static func allowed(_ url: URL, _ s: FilterSettings) -> Bool {
        let host = DomainFilter.cleanHost(url)
        return DomainFilter.hostMatches(host, Guard.churchSites) || DomainFilter.hostMatches(host, s.allowlist)
    }
}

/// Verlauf: lokal, 90 Tage, höchstens 8000 Einträge (wie am Mac). Löschen nur mit dem Passwort der Vertrauensperson.
@MainActor
enum History {
    private static let file: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("verlauf.json")
    }()
    private static var items: [[String: Any]] = {
        guard let d = try? Data(contentsOf: file), let a = try? JSONSerialization.jsonObject(with: d) as? [[String: Any]] else { return [] }
        let cut = (Date().timeIntervalSince1970 - 90 * 86400) * 1000
        return Array(a.filter { (($0["t"] as? NSNumber)?.doubleValue ?? 0) > cut }.suffix(8000))
    }()
    private static var saveTask: Task<Void, Never>?

    private static func save() {
        saveTask?.cancel()
        saveTask = Task { @MainActor in
            try? await Task.sleep(nanoseconds: 1_500_000_000)
            guard !Task.isCancelled, let d = try? JSONSerialization.data(withJSONObject: items) else { return }
            try? d.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        }
        Navigation.shared.historyPage.emit("history-changed", nil)
    }

    private static var now: Double { Date().timeIntervalSince1970 * 1000 }

    static func record(_ url: URL?, title: String) {
        guard let url, url.scheme == "http" || url.scheme == "https" else { return }
        let u = url.absoluteString
        if let last = items.last, last["u"] as? String == u, now - ((last["t"] as? NSNumber)?.doubleValue ?? 0) < 60000 { return }
        items.append(["u": u, "ti": title, "t": now])
        if items.count > 8000 { items.removeFirst(items.count - 8000) }
        save()
    }

    static func updateTitle(_ url: URL?, _ title: String) {
        guard let u = url?.absoluteString, !title.isEmpty else { return }
        for i in stride(from: items.count - 1, through: max(0, items.count - 20), by: -1) where items[i]["u"] as? String == u {
            items[i]["ti"] = title
            save()
            return
        }
    }

    /// Vom Textfilter gesperrte Seiten verschwinden wieder aus dem Verlauf.
    static func forget(_ url: URL?) {
        guard let u = url?.absoluteString else { return }
        let start = max(0, items.count - 30)
        items = Array(items[..<start]) + items[start...].filter { $0["u"] as? String != u }
        save()
    }

    /// Abgleich zwischen Geräten (2.22): gleiche Liste wie am Mac (u, ti, t)
    static func abLesen() -> [String: Any] { ["liste": items] }
    static func abSchreiben(_ m: [String: Any]) {
        items = (m["liste"] as? [[String: Any]] ?? []).filter { ($0["u"] as? String)?.hasPrefix("http") == true && $0["t"] is NSNumber }.suffix(8000).map { $0 }
        save()
    }

    /// Letzte Einträge für die Vorschläge in der Adressleiste (nur lokal).
    static func letzte(_ n: Int) -> [[String: Any]] { Array(items.suffix(n)) }

    static func handle(_ cmd: String, _ arg: Any?) -> Any? {
        let canDelete = true   // Löschen frei (Wunsch der Person, Mac 1.4x); der Wochenbericht nennt nur, wie oft gelöscht wurde
        switch cmd {
        case "list":
            return Array(items.reversed())
        case "open":
            if let s = arg as? String, let u = URL(string: s), u.scheme == "http" || u.scheme == "https", Guard.shared.mode == nil {
                Navigation.shared.showHistory = false
                Navigation.shared.openInBrowser(url: u)
            }
            return true
        case "canDelete":
            return canDelete
        case "delete", "clear":
            guard canDelete else {
                return ["ok": false, "error": "Zum Löschen bitte zuerst die Einstellungen mit dem Passwort der Vertrauensperson entsperren."] as [String: Any]
            }
            if cmd == "clear" { if !items.isEmpty { Report.count("verlaufGeloescht") }; items.removeAll() }
            else if let t = (arg as? NSNumber)?.doubleValue,
                    let i = items.firstIndex(where: { ($0["t"] as? NSNumber)?.doubleValue == t }) { items.remove(at: i); Report.count("verlaufEintraege") }
            save()
            return ["ok": true]
        default:
            return nil
        }
    }
}
