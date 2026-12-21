import Foundation
import JavaScriptCore
import LocalAuthentication
import Security
import UIKit

/// Eigener Passwortspeicher wie am Mac (lib/passwoerter.js): «Passwort sichern?» nach dem Anmelden, Ausfüllen nach Face ID.
/// Passwörter liegen im Schlüsselbund dieses iPhones (nur dieses Gerät, nur entsperrt), die Liste ohne Passwörter in passwoerter.json.
/// Apple lässt fremde Apps nicht in die App «Passwörter» schreiben; darum ein eigener Speicher. Nichts verlässt das Gerät.
@MainActor
enum Passwoerter {
    struct Eintrag: Codable { var id: String; var host: String; var user: String; var notiz: String; var t: Double; var u: Double
        /// Zeiten der früheren Passwörter, neuste zuerst; die Passwörter selbst liegen im Schlüsselbund unter «id.alt»
        var alt: [Double]? = nil }
    private struct Datei: Codable { var items: [Eintrag] = []; var never: [String] = []; var vereint: Int? = nil }

    private static let dienst = "ch.lumenapp.lumen.passwoerter"
    private static let file: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("passwoerter.json")
    }()
    private static var cache: Datei?
    private static var db: Datei {
        get {
            if cache == nil { cache = (try? Data(contentsOf: file)).flatMap { try? JSONDecoder().decode(Datei.self, from: $0) } ?? Datei() }
            return cache!
        }
        set { cache = newValue; if let d = try? JSONEncoder().encode(newValue) { try? d.write(to: file, options: [.atomic, .completeFileProtection]) } }
    }

    // MARK: Adressen (gleiche Regeln wie am Mac)

    /// Hauptadressen und Regeln für Doppelte aus der Mac-App (Web/passwort-lib.js), damit beide Geräte gleich entscheiden
    private static let regeln: JSContext? = {
        guard let c = JSContext() else { return nil }
        c.exceptionHandler = { _, e in NSLog("Passwort-Regeln: %@", e?.toString() ?? "") }
        c.evaluateScript(Web.text("passwort-lib.js"))
        c.evaluateScript("""
        var R = {
          haupt: function (h) { return HA.baseDomain(h); },
          vereinen: function (l) { return PD.zusammenfuehren(l, HA.baseDomain); },
          importieren: function (l, z, ids, jetzt) { return PD.importieren(l, z, HA.baseDomain, function () { return ids.pop(); }, jetzt); },
          mitPasswort: function (i, pw, jetzt) { return PD.mitPasswort(i, pw, jetzt); },
          finden: function (l, h, u) { var i = PD.finden(l, h, u, HA.baseDomain); return i ? i.id : ''; },
          passend: function (l, h) { return PD.passend(l, h, HA.baseDomain).map(function (i) { return i.id; }); }
        };
        """)
        return c
    }()
    private static func js(_ f: String, _ args: [Any]) -> Any? {
        guard let r = regeln?.objectForKeyedSubscript("R")?.objectForKeyedSubscript(f)?.call(withArguments: args), !r.isUndefined, !r.isNull else { return nil }
        return r.toObject()
    }
    private static var hauptCache: [String: String] = [:]
    static func baseDomain(_ h: String) -> String {
        if let x = hauptCache[h] { return x }
        let x = js("haupt", [h]) as? String ?? sauber(h) // ohne Regeln: nur genau dieselbe Adresse
        if hauptCache.count > 5000 { hauptCache.removeAll() }
        hauptCache[h] = x; return x
    }
    private static func sauber(_ h: String) -> String {
        h.lowercased().replacingOccurrences(of: "^https?://", with: "", options: .regularExpression)
            .replacingOccurrences(of: "/.*$", with: "", options: .regularExpression)
            .replacingOccurrences(of: "^www\\.", with: "", options: .regularExpression)
    }

    // MARK: Schlüsselbund

    private static func basis(_ id: String) -> [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: dienst, kSecAttrAccount as String: id]
    }
    private static func pwLesen(_ id: String) -> String? {
        var q = basis(id); q[kSecReturnData as String] = true; q[kSecMatchLimit as String] = kSecMatchLimitOne
        var r: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &r) == errSecSuccess, let d = r as? Data else { return nil }
        return String(data: d, encoding: .utf8)
    }
    @discardableResult private static func pwSchreiben(_ id: String, _ pw: String) -> Bool {
        let d = Data(pw.utf8)
        if SecItemUpdate(basis(id) as CFDictionary, [kSecValueData as String: d] as CFDictionary) == errSecSuccess { return true }
        var q = basis(id); q[kSecValueData as String] = d
        q[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        return SecItemAdd(q as CFDictionary, nil) == errSecSuccess
    }
    private static func pwLoeschen(_ id: String) { SecItemDelete(basis(id) as CFDictionary); SecItemDelete(basis(id + ".alt") as CFDictionary) }
    /// Frühere Passwörter eines Eintrags [{ pw, t }]; nil, wenn sie sich gerade nicht lesen lassen
    private static func altLesen(_ i: Eintrag) -> [[String: Any]]? {
        guard let z = i.alt, !z.isEmpty else { return [] }
        guard let s = pwLesen(i.id + ".alt"), let a = try? JSONSerialization.jsonObject(with: Data(s.utf8)) as? [[String: Any]] else { return nil }
        return a
    }

    // MARK: Speicher

    private static func neueId() -> String { (0..<6).map { _ in String(format: "%02x", UInt8.random(in: 0...255)) }.joined() }
    private static func pub(_ i: Eintrag) -> [String: Any] { ["id": i.id, "host": i.host, "user": i.user, "notiz": i.notiz, "t": i.t, "u": i.u] }

    /// Eintrag im Klartext (nur im Speicher), Form wie am Mac; nil, wenn der Schlüsselbund ihn gerade nicht hergibt
    private static func klar(_ i: Eintrag) -> [String: Any]? {
        guard let pw = pwLesen(i.id), let alt = altLesen(i) else { return nil }
        var p = pub(i); p["pw"] = pw; if !alt.isEmpty { p["alt"] = alt }
        return p
    }
    /// Klartext-Eintrag ablegen: Passwörter in den Schlüsselbund (frühere zuerst), der Rest kommt in die Liste. nil = nicht gesichert
    private static func ablegen(_ x: [String: Any], id: String) -> Eintrag? {
        guard let pw = x["pw"] as? String, !pw.isEmpty, pw.count <= 1000, let h = x["host"] as? String else { return nil }
        let host = sauber(String(h.prefix(200)))
        guard !host.isEmpty else { return nil }
        let alt = (x["alt"] as? [[String: Any]] ?? []).compactMap { a -> [String: Any]? in
            guard let p = a["pw"] as? String, !p.isEmpty else { return nil }
            return ["pw": p, "t": (a["t"] as? NSNumber)?.doubleValue ?? 0]
        }
        if !alt.isEmpty {
            guard let d = try? JSONSerialization.data(withJSONObject: alt), let s = String(data: d, encoding: .utf8), pwSchreiben(id + ".alt", s) else { return nil }
        }
        guard pwSchreiben(id, pw) else { return nil }
        if alt.isEmpty { SecItemDelete(basis(id + ".alt") as CFDictionary) }
        let t = (x["t"] as? NSNumber)?.doubleValue ?? Date().timeIntervalSince1970 * 1000
        return Eintrag(id: id, host: host, user: String((x["user"] as? String ?? "").prefix(200)), notiz: String((x["notiz"] as? String ?? "").prefix(notizMax)),
                       t: t, u: (x["u"] as? NSNumber)?.doubleValue ?? t, alt: alt.isEmpty ? nil : alt.map { $0["t"] as? Double ?? 0 })
    }
    private static let notizMax = 5000

    /// Einträge umbauen (Regeln in Web/passwort-lib.js). Was sich nicht lesen oder nicht sichern lässt, bleibt, wie es war.
    /// Ergebnis: Anzahl zusammengeführter Einträge und alte → neue Kennung; nil, wenn nichts geändert wurde, weil etwas fehlschlug.
    private static func umbauen(_ f: String = "vereinen", _ mehr: [Any] = [], aendern: (([String: Any]) -> [String: Any])? = nil, dazu: [String: Any]? = nil) -> (n: Int, zu: [String: String])? {
        var d = db, offen: [[String: Any]] = [], vorher: [String: (Eintrag, [String: Any])] = [:], rest: [Eintrag] = []
        for i in d.items {
            if vorher[i.id] == nil, let k = klar(i) { offen.append(aendern?(k) ?? k); vorher[i.id] = (i, k) } else { rest.append(i) }
        }
        if let dazu { offen.append(dazu) }
        guard let r = js(f, [offen as Any] + mehr) as? [String: Any], let items = r["items"] as? [[String: Any]] else { return nil }
        // Erst alles Neue sichern, dann die Liste schreiben, erst zuletzt Überzähliges aus dem Schlüsselbund nehmen
        var neu: [Eintrag] = []
        for x in items {
            guard let id = x["id"] as? String else { return nil }
            if let v = vorher[id], (v.1 as NSDictionary).isEqual(to: x) { neu.append(v.0); continue }
            guard let e = ablegen(x, id: id) else { return nil }
            neu.append(e)
        }
        let ids = Set((neu + rest).map(\.id))
        d.items = neu + rest; db = d
        for id in vorher.keys where !ids.contains(id) { pwLoeschen(id) }
        return ((r["n"] as? NSNumber)?.intValue ?? 0, r["zu"] as? [String: String] ?? [:])
    }
    private static var vereint = false
    /// Bestehende Doppelte einmal je Start zusammenführen, sobald der Schlüsselbund offen ist
    private static func bereit() {
        guard !vereint, UIApplication.shared.isProtectedDataAvailable else { return }
        vereint = true
        if db.items.count > 1, let r = umbauen(), r.n > 0 { db.vereint = (db.vereint ?? 0) + r.n }
    }
    private static func alsListe(_ l: [Eintrag]) -> [[String: Any]] { l.map { pub($0) } }
    private static func finden(_ host: String, _ user: String) -> Eintrag? {
        guard let id = js("finden", [alsListe(db.items), host, user]) as? String, !id.isEmpty else { return nil }
        return db.items.first { $0.id == id }
    }

    static func liste() -> [Eintrag] { bereit(); return db.items.sorted { $0.host == $1.host ? $0.user < $1.user : $0.host < $1.host } }
    static func fuerHost(_ host: String) -> [[String: Any]] {
        bereit()
        let ids = js("passend", [alsListe(db.items), host]) as? [String] ?? []
        return ids.compactMap { id in db.items.first { $0.id == id }.map { ["id": $0.id, "user": $0.user] } }
    }
    static func pwFuerHost(_ id: String, _ host: String) -> String? {
        guard let i = db.items.first(where: { $0.id == id }), baseDomain(i.host) == baseDomain(host) else { return nil }
        return pwLesen(id)
    }
    static func zustand(_ host: String, _ user: String, _ pw: String) -> String {
        bereit()
        let b = baseDomain(host)
        if db.never.contains(b) { return "never" }
        guard let i = finden(host, user) else {
            // Ohne Benutzername (nicht erkannt), aber das Passwort ist für diese Seite schon gespeichert
            return user.trimmingCharacters(in: .whitespaces).isEmpty && db.items.contains { baseDomain($0.host) == b && pwLesen($0.id) == pw } ? "same" : "new"
        }
        return pwLesen(i.id) == pw ? "same" : "changed"
    }
    @discardableResult static func sichern(host h: String, user u: String, pw: String, notiz: String? = nil) -> [String: Any]? {
        let host = sauber(h), user = String(u.prefix(200))
        guard !host.isEmpty, !pw.isEmpty, pw.count <= 1000 else { return nil }
        bereit()
        let b = baseDomain(host), jetzt = Date().timeIntervalSince1970 * 1000
        let notiz = notiz.map { String($0.prefix(notizMax)) }
        var id = neueId(), erg: (n: Int, zu: [String: String])?
        if let da = finden(host, user) {
            id = da.id
            guard retten(da, pw) else { return nil }
            erg = umbauen(aendern: { x in x["id"] as? String == id ? mitPasswort(x, pw, jetzt, notiz) : x })
        } else {
            erg = umbauen(dazu: ["id": id, "host": host, "user": user, "pw": pw, "notiz": notiz ?? "", "t": jetzt, "u": jetzt])
        }
        guard let r = erg else { return nil }
        db.never.removeAll { $0 == b }
        return eintrag(r.zu[id] ?? id)
    }
    /// Nicht mehr lesbarer Eintrag bekommt ein neues Passwort; was darin noch lesbar ist, bleibt
    private static func retten(_ i: Eintrag, _ pw: String) -> Bool {
        if klar(i) != nil { return true }
        if pwLesen(i.id) == nil { guard pwSchreiben(i.id, pw) else { return false } }
        if altLesen(i) == nil, let k = db.items.firstIndex(where: { $0.id == i.id }) { db.items[k].alt = nil }
        return true
    }
    /// Neues Passwort setzen, das bisherige bleibt als früheres im Eintrag
    private static func mitPasswort(_ x: [String: Any], _ pw: String, _ jetzt: Double, _ notiz: String?) -> [String: Any] {
        var y = js("mitPasswort", [x, pw, jetzt]) as? [String: Any] ?? x
        if let notiz { y["notiz"] = notiz }
        return y
    }
    private static func eintrag(_ id: String) -> [String: Any]? { db.items.first { $0.id == id }.map { pub($0) } }

    // MARK: Abgleich zwischen Geräten (2.22, gleiches Format wie AB.passwoerter am Mac: items mit pw, never)

    static func abLesen() throws -> [String: Any] {
        var items: [[String: Any]] = []
        for i in db.items {
            guard let p = klar(i) else { throw Abgleich.Fehler.text("Die Passwörter lassen sich nur abgleichen, wenn das iPhone entsperrt ist.") }
            items.append(p)
        }
        return ["items": items, "never": db.never]
    }
    static func abSchreiben(_ m: [String: Any]) {
        let bisher = db.items
        var neu: [Eintrag] = []
        for x in (m["items"] as? [[String: Any]] ?? []).prefix(5000) {
            var id = String((x["id"] as? String ?? "").prefix(40))
            if id.range(of: "^[A-Za-z0-9_-]+$", options: .regularExpression) == nil || neu.contains(where: { $0.id == id }) { id = neueId() }
            if let e = ablegen(x, id: id) { neu.append(e) }
            else if let v = bisher.first(where: { $0.id == id }) { neu.append(v) } // liess sich nicht sichern: das Bisherige behalten
        }
        var d = db
        d.items = neu
        d.never = Array((m["never"] as? [Any] ?? []).compactMap { $0 as? String }.prefix(500))
        db = d
        for i in bisher where !neu.contains(where: { $0.id == i.id }) { pwLoeschen(i.id) }
    }

    static func nie(_ host: String) { var d = db; let b = baseDomain(host); if !d.never.contains(b) { d.never.append(b) }; db = d }
    static func generieren() -> String {
        let a = Array("abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789")
        func teil() -> String { String((0..<6).map { _ in a[Int(UInt8.random(in: 0...255)) % a.count] }) }
        return [teil(), teil(), teil()].joined(separator: "-")
    }

    // MARK: Face ID

    private static var offenBis = Date.distantPast
    static var bioDa: Bool { var e: NSError?; return LAContext().canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &e) }
    /// Face ID (oder iPhone-Code), höchstens alle 5 Minuten; ist die Seite «Passwörter» eben entsperrt worden, genügt das
    private static func entsperren(_ grund: String) async -> Bool {
        if Date() < offenBis { return true }
        if Privat.shared.offen && Privat.shared.geschuetzt("passwoerter") { return true }
        guard await Privat.shared.bestaetigen(grund) else { return false }
        offenBis = Date().addingTimeInterval(300); return true
    }

    // MARK: Webseiten im Browser (nur Hauptrahmen, nur https, nur Passwörter dieser Adresse)

    private struct Offen { let token: String; let host: String; let user: String; let pw: String; let state: String; let t: Date }
    private static var offen: Offen?
    private static var name: (host: String, user: String, t: Date)?

    /// Texte in der Sprache von Lumen (wie lt.js am Mac), am iPhone mit Face ID statt Touch ID
    static func skript() -> String {
        let texte = ["Anmelden als {0}", "Gespeicherte Anmeldung wählen", "(ohne Benutzername)", "🔑 Starkes Passwort vorschlagen", "🔑 Vorgeschlagen. Lumen bietet das Speichern an.",
                     "🔑 Passwort sichern?", "🔑 Passwort aktualisieren?", "Aktualisieren", "Sichern", "Nicht jetzt", "Nie für diese Seite",
                     "Verschlüsselt nur auf diesem Gerät. Nächstes Mal füllt Lumen es nach Touch ID aus.", "Verschlüsselt nur auf diesem Gerät. Nächstes Mal füllt Lumen es mit einem Tipp aus."]
        var t: [String: String] = [:]
        for k in texte { t[k] = I18n.t(k).replacingOccurrences(of: "Touch ID", with: "Face ID") }
        let json = (try? JSONSerialization.data(withJSONObject: t)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        return "globalThis.__lumenPwT = \(json);\n" + Web.text("passwort.js")
    }

    static func seite(_ m: [String: Any], frame: WKFrameInfoLite) async -> Any? {
        guard frame.isMainFrame, frame.scheme == "https", !frame.host.isEmpty, let cmd = m["cmd"] as? String else { return nil }
        let host = sauber(frame.host), arg = m["arg"] as? [String: Any] ?? [:]
        switch cmd {
        case "for": return fuerHost(host)
        case "bio": return bioDa
        case "gen": return generieren()
        case "fill":
            guard let id = arg["id"] as? String, pwFuerHost(id, host) != nil else { return nil }
            guard await entsperren(I18n.t("Dein Passwort für {0} einfüllen", host)) else { return nil }
            return pwFuerHost(id, host)
        case "merke":
            let u = (arg["user"] as? String ?? "").trimmingCharacters(in: .whitespaces)
            if !u.isEmpty { name = (baseDomain(host), String(u.prefix(200)), Date()) }
            return true
        case "offer":
            guard let pw = arg["pw"] as? String, !pw.isEmpty else { return nil }
            var user = String((arg["user"] as? String ?? "").prefix(200))
            if user.isEmpty, let n = name, n.host == baseDomain(host), Date().timeIntervalSince(n.t) < 600 { user = n.user }
            let st = zustand(host, user, pw)
            if st == "same" || st == "never" { return ["state": st] }
            let token = neueId()
            offen = Offen(token: token, host: host, user: user, pw: pw, state: st, t: Date())
            return ["state": st, "token": token, "host": host, "user": user, "bio": bioDa]
        case "pending":
            guard let o = offen, Date().timeIntervalSince(o.t) < 180 else { return nil }
            return ["state": o.state, "token": o.token, "host": o.host, "user": o.user, "bio": bioDa]
        case "decide":
            guard let o = offen, o.token == arg["token"] as? String else { return false }
            offen = nil
            switch arg["action"] as? String {
            case "save": return sichern(host: o.host, user: o.user, pw: o.pw) != nil
            case "never": nie(o.host); return true
            default: return true
            }
        default: return nil
        }
    }

    // MARK: Seite «Passwörter» (passwoerter.html aus der Mac-App)

    private static func mehrfach() -> Set<String> {
        var nach: [String: [String]] = [:]
        for i in db.items { if let pw = pwLesen(i.id) { nach[pw, default: []].append(i.id) } }
        return Set(nach.values.filter { $0.count > 1 }.flatMap { $0 })
    }

    static func handle(_ cmd: String, _ arg: Any?, page: String) async -> Any? {
        guard page == "passwoerter.html", !Privat.shared.gesperrt("passwoerter") else { return nil }
        switch cmd {
        case "list":
            let l = liste(), m = mehrfach(), n = db.vereint ?? 0
            if n > 0 { db.vereint = nil }
            return ["ok": true, "geschuetzt": Privat.shared.geschuetzt("passwoerter"), "vereint": n,
                    "items": l.map { var p = pub($0); p["mehrfach"] = m.contains($0.id); if let a = $0.alt, !a.isEmpty { p["frueher"] = a }; return p }] as [String: Any]
        case "sperren": Privat.shared.sperren(); return true
        case "kopieren":
            guard let s = arg as? String, s.count < 300 else { return nil }
            UIPasteboard.general.string = s; return true
        case "oeffnen":
            guard let s = arg as? String else { return nil }
            let h = sauber(s); guard !h.isEmpty, let u = URL(string: "https://" + h) else { return nil }
            Navigation.shared.blatt = nil
            Navigation.shared.openInBrowser(url: u); return true
        case "gen": return generieren()
        case "reveal", "copy":
            guard await entsperren(I18n.t("deine gespeicherten Passwörter anzeigen")), let pw = pwOderFrueher(arg as? String ?? "") else { return ["ok": false] }
            if cmd == "reveal" { return ["ok": true, "pw": pw] }
            // Wie am Mac: nach einer Minute wieder aus der Zwischenablage, nur auf diesem iPhone
            UIPasteboard.general.setItems([[UIPasteboard.typeAutomatic: pw]], options: [.localOnly: true, .expirationDate: Date().addingTimeInterval(60)])
            return ["ok": true]
        case "save":
            guard let a = arg as? [String: Any] else { return nil }
            return sichern(host: a["host"] as? String ?? "", user: a["user"] as? String ?? "", pw: a["pw"] as? String ?? "", notiz: a["notiz"] as? String)
        case "edit":
            guard let a = arg as? [String: Any], let id = a["id"] as? String, let da = db.items.first(where: { $0.id == id }) else { return nil }
            let pw = a["pw"] as? String ?? "", jetzt = Date().timeIntervalSince1970 * 1000
            if !pw.isEmpty {
                guard pw.count <= 1000, await entsperren(I18n.t("deine gespeicherten Passwörter anzeigen")) else { return nil }
                guard retten(da, pw) else { return nil }
            } else if klar(da) == nil { return nil }
            let erg = umbauen(aendern: { x in
                guard x["id"] as? String == id else { return x }
                var y = pw.isEmpty ? x : mitPasswort(x, pw, jetzt, nil)
                if let u = a["user"] as? String { y["user"] = String(u.prefix(200)) }
                if let h = a["host"] as? String, !sauber(h).isEmpty { y["host"] = sauber(h) }
                if let n = a["notiz"] as? String { y["notiz"] = String(n.prefix(notizMax)) }
                y["u"] = jetzt; return y
            })
            guard let r = erg else { return nil }
            return eintrag(r.zu[id] ?? id)
        case "remove":
            guard let id = arg as? String else { return nil }
            pwLoeschen(id); var d = db; d.items.removeAll { $0.id == id }; db = d; return true
        case "import":
            guard let text = arg as? String, text.count < 5_000_000 else { return nil }
            return importCsv(text)
        default: return nil
        }
    }

    /// «id» = geltendes Passwort, «id:nr» = früheres Passwort (nr wie in «frueher» der Liste)
    private static func pwOderFrueher(_ s: String) -> String? {
        let t = s.split(separator: ":").map(String.init)
        guard t.count == 2, let nr = Int(t[1]) else { return pwLesen(s) }
        guard let i = db.items.first(where: { $0.id == t[0] }), let a = altLesen(i), a.indices.contains(nr) else { return nil }
        return a[nr]["pw"] as? String
    }

    private static func importCsv(_ text: String) -> [String: Any] {
        let rows = csv(text)
        guard rows.count >= 2 else { return ["ok": false, "n": 0] }
        let h = rows[0].map { $0.trimmingCharacters(in: .whitespaces).lowercased() }
        func col(_ n: String...) -> Int { h.firstIndex { n.contains($0) } ?? -1 }
        let cU = col("url", "website", "login_uri"), cN = col("username", "login_username", "benutzername"), cP = col("password", "login_password", "passwort"),
            cT = col("notes", "note", "notizen"), cTi = col("title", "name")
        guard cP >= 0, cU >= 0 || cTi >= 0 else { return ["ok": false, "n": 0, "error": "Unbekanntes Format"] }
        func f(_ r: [String], _ i: Int) -> String { i >= 0 && i < r.count ? r[i] : "" }
        var zeilen: [[String: Any]] = []
        for r in rows.dropFirst() {
            let url = !f(r, cU).isEmpty ? f(r, cU) : f(r, cTi)
            let host = sauber(URL(string: url.hasPrefix("http") ? url : "https://" + url)?.host ?? "")
            guard !host.isEmpty, !f(r, cP).isEmpty, f(r, cP).count <= 1000 else { continue }
            zeilen.append(["host": host, "user": String(f(r, cN).prefix(200)), "pw": f(r, cP), "notiz": String(f(r, cT).prefix(notizMax))])
        }
        bereit()
        guard let r = umbauen("importieren", [zeilen, zeilen.map { _ in neueId() }, Date().timeIntervalSince1970 * 1000]) else { return ["ok": false, "n": 0] }
        let seiten = Set(zeilen.map { baseDomain($0["host"] as? String ?? "") })
        db.never.removeAll { seiten.contains($0) }
        return ["ok": true, "n": zeilen.count, "doppelt": r.n]
    }
    private static func csv(_ t: String) -> [[String]] {
        var rows: [[String]] = [], row: [String] = [], f = "", q = false
        let c = Array(t); var i = 0
        while i < c.count {
            let ch = c[i]
            if q {
                if ch == "\"" { if i + 1 < c.count && c[i + 1] == "\"" { f.append("\""); i += 1 } else { q = false } } else { f.append(ch) }
            } else if ch == "\"" { q = true }
            else if ch == "," { row.append(f); f = "" }
            else if ch == "\n" || ch == "\r" || ch == "\r\n" { row.append(f); rows.append(row); row = []; f = ""; if ch == "\r", i + 1 < c.count, c[i + 1] == "\n" { i += 1 } }
            else { f.append(ch) }
            i += 1
        }
        if !f.isEmpty || !row.isEmpty { row.append(f); rows.append(row) }
        return rows.filter { $0.contains { !$0.isEmpty } }
    }
}

/// Das Nötige aus WKFrameInfo (Hauptrahmen, Herkunft), damit Passwörter nur an die eigene Adresse gehen
struct WKFrameInfoLite { let isMainFrame: Bool; let scheme: String; let host: String }
