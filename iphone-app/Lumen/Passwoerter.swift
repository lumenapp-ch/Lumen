import Foundation
import LocalAuthentication
import Security
import UIKit

/// Eigener Passwortspeicher wie am Mac (lib/passwoerter.js): «Passwort sichern?» nach dem Anmelden, Ausfüllen nach Face ID.
/// Passwörter liegen im Schlüsselbund dieses iPhones (nur dieses Gerät, nur entsperrt), die Liste ohne Passwörter in passwoerter.json.
/// Apple lässt fremde Apps nicht in die App «Passwörter» schreiben; darum ein eigener Speicher. Nichts verlässt das Gerät.
@MainActor
enum Passwoerter {
    struct Eintrag: Codable { var id: String; var host: String; var user: String; var notiz: String; var t: Double; var u: Double }
    private struct Datei: Codable { var items: [Eintrag] = []; var never: [String] = [] }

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

    private static let geteilt: Set<String> = ["github.io", "gitlab.io", "blogspot.com", "wordpress.com", "netlify.app", "vercel.app", "pages.dev", "workers.dev", "herokuapp.com",
        "web.app", "firebaseapp.com", "appspot.com", "azurewebsites.net", "cloudfront.net", "amazonaws.com", "glitch.me", "repl.co", "onrender.com",
        "fly.dev", "surge.sh", "neocities.org", "wixsite.com", "weebly.com", "jimdofree.com", "tumblr.com", "substack.com", "ngrok.io", "ngrok-free.app"]
    static func baseDomain(_ h: String) -> String {
        let host = h.lowercased().replacingOccurrences(of: "^www\\.", with: "", options: .regularExpression)
        if host.range(of: "^\\d+\\.\\d+\\.\\d+\\.\\d+$", options: .regularExpression) != nil || !host.contains(".") { return host }
        let p = host.split(separator: ".").map(String.init)
        let zwei = p.suffix(2).joined(separator: ".")
        if p.count > 2 && geteilt.contains(zwei) { return p.suffix(3).joined(separator: ".") }
        if p.count > 2 && p[p.count - 1].count == 2 && ["co", "com", "org", "net", "ac", "gov", "edu"].contains(p[p.count - 2]) { return p.suffix(3).joined(separator: ".") }
        return zwei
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
    private static func pwLoeschen(_ id: String) { SecItemDelete(basis(id) as CFDictionary) }

    // MARK: Speicher

    private static func neueId() -> String { (0..<6).map { _ in String(format: "%02x", UInt8.random(in: 0...255)) }.joined() }
    private static func pub(_ i: Eintrag) -> [String: Any] { ["id": i.id, "host": i.host, "user": i.user, "notiz": i.notiz, "t": i.t, "u": i.u] }

    static func liste() -> [Eintrag] { db.items.sorted { $0.host == $1.host ? $0.user < $1.user : $0.host < $1.host } }
    static func fuerHost(_ host: String) -> [[String: Any]] { let b = baseDomain(host); return db.items.filter { baseDomain($0.host) == b }.map { ["id": $0.id, "user": $0.user] } }
    static func pwFuerHost(_ id: String, _ host: String) -> String? {
        guard let i = db.items.first(where: { $0.id == id }), baseDomain(i.host) == baseDomain(host) else { return nil }
        return pwLesen(id)
    }
    static func zustand(_ host: String, _ user: String, _ pw: String) -> String {
        let b = baseDomain(host)
        if db.never.contains(b) { return "never" }
        guard let i = db.items.first(where: { baseDomain($0.host) == b && $0.user == user }) else { return "new" }
        return pwLesen(i.id) == pw ? "same" : "changed"
    }
    @discardableResult static func sichern(host h: String, user u: String, pw: String, notiz: String? = nil) -> [String: Any]? {
        let host = sauber(h), user = String(u.prefix(200))
        guard !host.isEmpty, !pw.isEmpty, pw.count <= 1000 else { return nil }
        var d = db; let b = baseDomain(host), jetzt = Date().timeIntervalSince1970 * 1000
        if let k = d.items.firstIndex(where: { baseDomain($0.host) == b && $0.user == user }) {
            guard pwSchreiben(d.items[k].id, pw) else { return nil }
            d.items[k].u = jetzt; if let notiz { d.items[k].notiz = String(notiz.prefix(1000)) }
            d.never.removeAll { $0 == b }; db = d; return pub(d.items[k])
        }
        let i = Eintrag(id: neueId(), host: host, user: user, notiz: String((notiz ?? "").prefix(1000)), t: jetzt, u: jetzt)
        guard pwSchreiben(i.id, pw) else { return nil }
        d.items.append(i); d.never.removeAll { $0 == b }; db = d; return pub(i)
    }
    // MARK: Abgleich zwischen Geräten (2.22, gleiches Format wie AB.passwoerter am Mac: items mit pw, never)

    static func abLesen() throws -> [String: Any] {
        var items: [[String: Any]] = []
        for i in db.items {
            guard let pw = pwLesen(i.id) else { throw Abgleich.Fehler.text("Die Passwörter lassen sich nur abgleichen, wenn das iPhone entsperrt ist.") }
            var p = pub(i); p["pw"] = pw; items.append(p)
        }
        return ["items": items, "never": db.never]
    }
    static func abSchreiben(_ m: [String: Any]) {
        let alt = Set(db.items.map(\.id)), jetzt = Date().timeIntervalSince1970 * 1000
        var neu: [Eintrag] = []
        for x in (m["items"] as? [[String: Any]] ?? []).prefix(5000) {
            guard let pw = x["pw"] as? String, !pw.isEmpty, pw.count <= 1000, let h = x["host"] as? String else { continue }
            let host = sauber(String(h.prefix(200)))
            guard !host.isEmpty else { continue }
            var id = String((x["id"] as? String ?? "").prefix(40))
            if id.range(of: "^[A-Za-z0-9_-]+$", options: .regularExpression) == nil || neu.contains(where: { $0.id == id }) { id = neueId() }
            guard pwSchreiben(id, pw) else { continue }
            let t = (x["t"] as? NSNumber)?.doubleValue ?? jetzt
            neu.append(Eintrag(id: id, host: host, user: String((x["user"] as? String ?? "").prefix(200)), notiz: String((x["notiz"] as? String ?? "").prefix(1000)),
                               t: t, u: (x["u"] as? NSNumber)?.doubleValue ?? t))
        }
        for id in alt.subtracting(neu.map(\.id)) { pwLoeschen(id) }
        var d = db
        d.items = neu
        d.never = Array((m["never"] as? [Any] ?? []).compactMap { $0 as? String }.prefix(500))
        db = d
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
            let m = mehrfach()
            return ["ok": true, "geschuetzt": Privat.shared.geschuetzt("passwoerter"),
                    "items": liste().map { var p = pub($0); p["mehrfach"] = m.contains($0.id); return p }] as [String: Any]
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
            guard await entsperren(I18n.t("deine gespeicherten Passwörter anzeigen")), let pw = pwLesen(arg as? String ?? "") else { return ["ok": false] }
            if cmd == "reveal" { return ["ok": true, "pw": pw] }
            // Wie am Mac: nach einer Minute wieder aus der Zwischenablage, nur auf diesem iPhone
            UIPasteboard.general.setItems([[UIPasteboard.typeAutomatic: pw]], options: [.localOnly: true, .expirationDate: Date().addingTimeInterval(60)])
            return ["ok": true]
        case "save":
            guard let a = arg as? [String: Any] else { return nil }
            return sichern(host: a["host"] as? String ?? "", user: a["user"] as? String ?? "", pw: a["pw"] as? String ?? "", notiz: a["notiz"] as? String)
        case "edit":
            guard let a = arg as? [String: Any], let id = a["id"] as? String, db.items.contains(where: { $0.id == id }) else { return nil }
            if let pw = a["pw"] as? String, !pw.isEmpty {
                guard await entsperren(I18n.t("deine gespeicherten Passwörter anzeigen")), pwSchreiben(id, pw) else { return nil }
            }
            var d = db
            guard let k = d.items.firstIndex(where: { $0.id == id }) else { return nil }
            if let u = a["user"] as? String { d.items[k].user = String(u.prefix(200)) }
            if let h = a["host"] as? String, !h.isEmpty { d.items[k].host = sauber(h) }
            if let n = a["notiz"] as? String { d.items[k].notiz = String(n.prefix(1000)) }
            d.items[k].u = Date().timeIntervalSince1970 * 1000
            db = d; return pub(d.items[k])
        case "remove":
            guard let id = arg as? String else { return nil }
            pwLoeschen(id); var d = db; d.items.removeAll { $0.id == id }; db = d; return true
        case "import":
            guard let text = arg as? String, text.count < 5_000_000 else { return nil }
            return importCsv(text)
        default: return nil
        }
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
        var n = 0
        for r in rows.dropFirst() {
            let url = !f(r, cU).isEmpty ? f(r, cU) : f(r, cTi)
            let host = URL(string: url.hasPrefix("http") ? url : "https://" + url)?.host ?? ""
            guard !host.isEmpty, !f(r, cP).isEmpty else { continue }
            if sichern(host: host, user: f(r, cN), pw: f(r, cP), notiz: f(r, cT)) != nil { n += 1 }
        }
        return ["ok": true, "n": n]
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
