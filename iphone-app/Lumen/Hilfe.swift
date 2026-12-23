import Foundation
import JavaScriptCore
import UIKit

/// Anlaufstellen (Mac 2.3): anrufen über tel:, Webseiten im Lumen-Browser. Hilfeseiten sind immer erreichbar.
@MainActor
enum Anlauf {
    /// Hosts aller eingebauten Hilfsangebote (wie HILFE_HOSTS am Mac), werden nie gesperrt.
    static let hosts: [String] = {
        guard let u = Bundle.main.url(forResource: "anlaufstellen-daten", withExtension: "js", subdirectory: "Web"),
              let src = try? String(contentsOf: u, encoding: .utf8), let ctx = JSContext() else { return [] }
        ctx.evaluateScript("var window = {};")
        ctx.evaluateScript(src)
        let js = """
        (function(){ var H = {}, flach = function(v){ return v && typeof v === 'object' ? Object.keys(v).map(function(k){ return v[k]; }) : [v]; };
          (window.LUMEN_ANLAUF.stellen || []).forEach(function(x){ [].concat(flach(x.web), flach(x.chat), flach(x.mail)).forEach(function(u){
            var m = /^https?:\\/\\/([^\\/?#:]+)/i.exec(String(u || '')); if (!m) return; var h = m[1].toLowerCase().replace(/^www\\./, '');
            if (h !== 'apps.apple.com') H[h] = 1; }); });
          return Object.keys(H); })()
        """
        return ctx.evaluateScript(js)?.toArray() as? [String] ?? []
    }()

    static func handle(_ cmd: String, _ arg: Any?, page: String) async -> Any? {
        guard ["anlaufstellen.html", "kurs.html", "beichte.html"].contains(page) else { return nil }
        switch cmd {
        case "anrufen":
            let n = String((arg as? String ?? "").filter { $0.isNumber || $0 == "+" }.prefix(20))
            guard n.count >= 2, let u = URL(string: "tel:" + n) else { return false }
            _ = await UIApplication.shared.open(u)   // Notrufnummern gehen auch, wenn Lumen gesperrt ist
            return true
        case "oeffnen":
            guard let s = arg as? String, s.count <= 500, s.hasPrefix("https://"), let u = URL(string: s) else { return false }
            Navigation.shared.closePages()
            Navigation.shared.openInBrowser(url: u)
            return true
        case "route":   // Beichte (Mac 2.5): Route zur Kirche, am iPhone in Apple Karten
            let ziel = (arg as? String ?? "").split(whereSeparator: { $0.isWhitespace }).joined(separator: " ").prefix(160)
            guard page == "beichte.html", !ziel.isEmpty,
                  let q = String(ziel).addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed),
                  let u = URL(string: "https://maps.apple.com/?daddr=" + q) else { return false }
            _ = await UIApplication.shared.open(u)
            return true
        case "ort":     // eingegebenen Ort in Koordinaten umwandeln (wie am Mac über Nominatim)
            let q = (arg as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            guard page == "beichte.html", !q.isEmpty,
                  let enc = String(q.prefix(80)).addingPercentEncoding(withAllowedCharacters: .alphanumerics),
                  let u = URL(string: "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ch,de,at,li,fr,it,gb,ie,us,ca&accept-language=de&q=" + enc) else { return nil }
            var req = URLRequest(url: u, timeoutInterval: 12)
            req.setValue("Lumen-iPhone", forHTTPHeaderField: "User-Agent")
            guard let (d, _) = try? await URLSession.shared.data(for: req) else { return ["offline": true] }
            guard let a = try? JSONSerialization.jsonObject(with: d) as? [[String: Any]], let r = a.first,
                  let lat = Double("\(r["lat"] ?? "")"), let lon = Double("\(r["lon"] ?? "")") else { return nil }
            let name = String(describing: r["display_name"] ?? q).split(separator: ",").prefix(2).joined(separator: ",").trimmingCharacters(in: .whitespaces)
            return ["lat": lat, "lon": lon, "name": name]
        case "pos":     // «In meiner Nähe»: Standort einmal über CoreLocation
            guard page == "beichte.html" else { return nil }
            return await Locator.current(still: (arg as? [String: Any])?["still"] as? Bool ?? false)
        default: return false
        }
    }
}

/// Kurs «Gemeinsam unterwegs» (Mac 2.3, neu aufgebaut 2.21, lib/kurs.js): zwölf Lektionen, Stand in dd.kurs im Tagebuch.
@MainActor
enum Kurs {
    static let n = 12

    static func lektionen(_ k: [String: Any], heute: String) -> [[String: Any]] {
        let done = k["done"] as? [String: Any] ?? [:]
        let start = Day.date(k["start"] as? String ?? "") ?? Date()
        var out: [[String: Any]] = []
        for i in 1...n {
            let ab = Day.key(Calendar.current.date(byAdding: .day, value: 7 * (i - 1), to: start) ?? start)
            let frei = i == 1 || (done[String(i - 1)] != nil && ((k["tempo"] as? String) == "frei" || heute >= ab))
            out.append(["n": i, "ab": ab, "frei": frei, "done": done[String(i)] ?? NSNull()])
        }
        return out
    }

    static func stand() -> [String: Any] {
        let heute = Diary.todayKey()
        let vp = !AppStore.shared.settings.reportEmail.isEmpty
        let ar = Look.ausrichtung
        guard let k = Diary.shared.teil("kurs"), k["start"] is String else { return ["aktiv": false, "heute": heute, "vp": vp, "ar": ar] }
        // Lebensstand nur, wenn er bei «90 Tage Freiheit» mit Erlaubnis angegeben wurde (wie main.js kursStand)
        let pf = ((Program.plaeneVon(Diary.shared.data)["reinheit"] as? [String: Any])?["profil"] as? [String: Any])?["ls"] as? String
        let ls: Any = (pf != nil && pf != "keine") ? pf! : NSNull()
        return ["aktiv": true, "heute": heute, "start": k["start"]!, "tempo": k["tempo"] as? String ?? "woche",
                "lektionen": lektionen(k, heute: heute), "fertig": (k["done"] as? [String: Any] ?? [:]).count >= n, "vp": vp, "ar": ar, "ls": ls]
    }

    static func handle(_ cmd: String, _ arg: Any?, page: String) -> Any? {
        guard page == "kurs.html" else { return nil }
        let jetzt = Date().timeIntervalSince1970 * 1000
        if cmd == "stand" { return stand() }
        if cmd == "beginnen" {
            Diary.shared.setzeTeil("kurs", ["start": Diary.todayKey(), "done": [String: Any](), "tempo": (arg as? String) == "frei" ? "frei" : "woche", "_t": jetzt])
            return stand()
        }
        guard var k = Diary.shared.teil("kurs"), k["start"] is String else { return stand() }
        switch cmd {
        case "besprochen":
            guard let a = arg as? [String: Any], let i = (a["n"] as? NSNumber)?.intValue, (1...n).contains(i) else { return stand() }
            let heute = Diary.todayKey()
            guard lektionen(k, heute: heute)[i - 1]["frei"] as? Bool == true else { return stand() }
            var done = k["done"] as? [String: Any] ?? [:]
            if (a["wert"] as? Bool) == true { done[String(i)] = heute } else { for j in i...n { done.removeValue(forKey: String(j)) } }
            k["done"] = done; k["_t"] = jetzt
            Diary.shared.setzeTeil("kurs", k)
        case "tempo":
            k["tempo"] = (arg as? String) == "frei" ? "frei" : "woche"; k["_t"] = jetzt
            Diary.shared.setzeTeil("kurs", k)
        case "beenden":
            Diary.shared.setzeTeil("kurs", ["_t": jetzt])
        case "schicken":
            // vorbereitete Mail im eigenen Mail-Programm; Lumen sendet nichts selbst
            guard let a = arg as? [String: Any], let b = a["betreff"] as? String, let t = a["text"] as? String else { return false }
            let an = AppStore.shared.settings.reportEmail
            var c = URLComponents(); c.scheme = "mailto"; c.path = an
            c.queryItems = [URLQueryItem(name: "subject", value: String(b.prefix(120))), URLQueryItem(name: "body", value: String(t.prefix(4000)))]
            if let u = c.url { UIApplication.shared.open(u) }
            return true
        default: break
        }
        return stand()
    }
}

/// Rückmeldung (Mac 2.3/2.4): ohne Namen über Web3Forms (die Seite sendet selbst; der Dienst sieht die IP-Adresse) oder als vorbereitete Mail.
@MainActor
enum Rueckmeldung {
    static let schluessel = "c7b02241-4b90-4a6a-b662-910b9a53db4c"
    static let kontakt = "kontakt.lumen@icloud.com"

    static var technik: String {
        let v = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? ""
        return "Lumen \(v) · iOS \(UIDevice.current.systemVersion) · \(UIDevice.current.model) · \(Look.sprache)"
    }

    static func handle(_ cmd: String, _ arg: Any?, page: String) -> Any? {
        guard page == "rueckmeldung.html", !Alter.unter18 else { return nil }
        let a = arg as? [String: Any] ?? [:]
        let art = ["fehler": "Fehler", "idee": "Idee", "lob": "Danke"][a["art"] as? String ?? ""] ?? "Rückmeldung"
        let text = String((a["text"] as? String ?? "").prefix(6000)) + ((a["technik"] as? Bool) == true ? "\n\n---\n" + technik : "")
        switch cmd {
        case "info": return ["technik": technik]
        case "anonym": return ["key": schluessel, "betreff": "Lumen: " + art, "text": text]
        case "senden":
            var c = URLComponents(); c.scheme = "mailto"; c.path = kontakt
            c.queryItems = [URLQueryItem(name: "subject", value: "Lumen: " + art), URLQueryItem(name: "body", value: text)]
            guard let u = c.url else { return false }
            UIApplication.shared.open(u)
            return true
        default: return nil
        }
    }
}

/// Zwischenfrage «Wie gut hilft dir Lumen?» auf der Startseite. Regeln und Karte: mac-app/ui/zwischenfrage.js. Hier nur der Stand auf diesem
/// iPhone und ob es passt (wie zwischenfrage() in main.js). Nie auf dem iPhone eines Kindes und nicht unter 18.
@MainActor
enum Zwischenfrage {
    private static let schluessel = "zwischenfrage"

    static func handle(_ arg: Any?) -> Any {
        guard AppStore.shared.setupDone, !Kinder.shared.aktiv, !Alter.unter18, let a = arg as? [String: Any] else { return NSNull() }
        if a["cmd"] as? String == "setzen" {
            guard let s = sauber(a["stand"]) else { return false }
            UserDefaults.standard.set(s, forKey: schluessel)
            return true
        }
        guard a["cmd"] as? String == "holen" else { return NSNull() }
        let stand: Any = sauber(UserDefaults.standard.dictionary(forKey: schluessel)).map { $0 as Any } ?? NSNull()
        return ["stand": stand, "ruhig": ruhig, "key": Rueckmeldung.schluessel, "technik": geraet] as [String: Any]
    }

    private static var geraet: String {
        let v = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? ""
        return "Lumen \(v) · \(UIDevice.current.model) · \(Look.sprache)"
    }

    /// Sperrseite, «War diese Sperre richtig?»: was die Seite nach «Einverstanden und senden» melden darf. Nie bei Kindern und unter 18.
    /// Adresse ohne Zugangsdaten, Suchwörter und Anker.
    static func melden(_ url: URL?) -> Any {
        guard !Kinder.shared.aktiv, !Alter.unter18, let u = url, let c = URLComponents(url: u, resolvingAgainstBaseURL: false),
              c.scheme == "https" || c.scheme == "http", let host = c.host, !host.isEmpty else { return NSNull() }
        var a = (host.hasPrefix("www.") ? String(host.dropFirst(4)) : host) + c.percentEncodedPath
        if a.hasSuffix("/") { a.removeLast() }
        return ["adresse": String(a.prefix(300)), "key": Rueckmeldung.schluessel, "technik": geraet]
    }

    /// Nicht, wenn heute oder gestern ein Notfall, eine Sperre oder ein Fall war. Aus dem Tagebuch geht nur dieses Ja oder Nein an die Seite.
    private static var ruhig: Bool {
        let d = Diary.shared
        if d.sosActive { return false }
        for n in [0, 1] {
            guard let tag = Calendar.current.date(byAdding: .day, value: -n, to: Date()) else { return false }
            let x = d.day(Diary.todayKey(tag))
            if !(x["notfall"] as? [Any] ?? []).isEmpty || !(x["sperren"] as? [Any] ?? []).isEmpty || (x["rein"] as? Bool) == false { return false }
        }
        return true
    }

    private static func sauber(_ x: Any?) -> [String: Any]? {
        guard let a = x as? [String: Any] else { return nil }
        func zahl(_ k: String) -> Double { max(0, ((a[k] as? NSNumber)?.doubleValue ?? 0).rounded()) }
        var wunsch = a["wunsch"] as? String ?? ""
        if wunsch.range(of: "^[a-z-]{1,24}$", options: .regularExpression) == nil { wunsch = "" }
        let tage = (a["tage"] as? [String] ?? []).filter { $0.range(of: "^\\d{4}-\\d\\d-\\d\\d$", options: .regularExpression) != nil }
        return ["seit": zahl("seit"), "naechste": zahl("naechste"), "runde": zahl("runde"), "weg": zahl("weg"), "nie": (a["nie"] as? Bool) == true,
                "tage": Array(tage.suffix(3)), "wunsch": wunsch, "wunschBuild": zahl("wunschBuild")]
    }
}
