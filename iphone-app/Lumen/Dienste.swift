import Foundation
import JavaScriptCore
import UIKit

/// Schutzregeln für Dienste wie Instagram oder TikTok: gleicher Code wie am Mac (mac-app/lib/dienste.js).
@MainActor
enum Dienste {
    private static let ctx: JSContext? = {
        guard let c = JSContext() else { return nil }
        // JavaScriptCore hat kein «URL» (gibt es nur in Webseiten): kleine Nachbildung für https-Adressen
        c.evaluateScript(urlPolyfill)
        c.evaluateScript("var module = { exports: {} }; var exports = module.exports;")
        c.evaluateScript(Web.text("dienste.js"))
        c.evaluateScript("var D = module.exports;")
        return c
    }()
    static let urlPolyfill = #"""
if (typeof URL === 'undefined') {
  var URL = function (u, base) {
    var m = /^([a-z][a-z0-9+.-]*:)\/\/(?:[^@\/?#]*@)?([^:\/?#]*)(?::(\d+))?([^?#]*)(\?[^#]*)?(#.*)?$/i.exec(String(u));
    if (!m) throw new TypeError('Invalid URL');
    this.protocol = m[1].toLowerCase(); this.hostname = m[2].toLowerCase(); this.port = m[3] || '';
    this.pathname = m[4] || '/'; this.search = m[5] || ''; this.hash = m[6] || '';
    this.host = this.hostname + (this.port ? ':' + this.port : ''); this.origin = this.protocol + '//' + this.host;
    this.href = this.origin + this.pathname + this.search + this.hash;
  };
  URL.prototype.toString = function () { return this.href; };
}
"""#
    private static func settingsJS() -> [String: Any] { (["dienstRegeln": Kinder.shared.dienstRegeln(AppStore.shared.settings.dienstRegeln).merging(kurzImmerZu ? ["kurzvideos": "zu"] : [:]) { $1 }, "allowlist": AppStore.shared.settings.allowlist, "kurzUm": kurzUm] as [String: Any]).merging(kurzZeiten) { $1 } }
    private static var kurzZeiten: [String: Any] { let s = AppStore.shared.settings; return ["kurzInstagram": s.kurzInstagram, "kurzFacebook": s.kurzFacebook, "kurzYoutube": s.kurzYoutube] }
    /// Reels und Shorts: Zeit des Tages (wie kurzTick in main.js), gezählt nur, solange ein Video läuft
    private static var kurzStand: [String: Any] { ["tag": UserDefaults.standard.string(forKey: "kurzTag") ?? "", "sek": UserDefaults.standard.dictionary(forKey: "kurzSek") ?? [:]] }
    private static var kurzRegeln: [String: Any] { (["dienstRegeln": AppStore.shared.settings.dienstRegeln] as [String: Any]).merging(kurzZeiten) { $1 } }
    static var kurzUm: [String] { call("kurzVorbei", [kurzStand, Diary.todayKey(), kurzRegeln])?.toArray() as? [String] ?? [] }
    static func kurzIstUm(_ url: String) -> Bool { call("kurzVon", [url]).flatMap { $0.isObject ? $0.objectForKeyedSubscript("id")?.toString() : nil }.map { kurzUm.contains($0) } ?? false }
    /// Kennung des Dienstes, dessen Zeit auf dieser Seite läuft
    static func kurzZaehlt(_ url: String) -> String? { call("kurzZaehlt", [url, settingsJS()]).flatMap { $0.isString ? $0.toString() : nil } }
    static func kurzDazu(_ id: String, _ sek: Int) {
        guard let v = call("kurzStand", [kurzStand, Diary.todayKey()]), v.isObject else { return }
        var z = v.objectForKeyedSubscript("sek")?.toDictionary() as? [String: Any] ?? [:]
        z[id] = ((z[id] as? NSNumber)?.intValue ?? 0) + sek
        UserDefaults.standard.set(v.objectForKeyedSubscript("tag")?.toString() ?? "", forKey: "kurzTag")
        UserDefaults.standard.set(z, forKey: "kurzSek")
    }
    private static func call(_ fn: String, _ args: [Any]) -> JSValue? {
        ctx?.objectForKeyedSubscript("D")?.objectForKeyedSubscript(fn)?.call(withArguments: args)
    }
    /// offen, schutz, freigabe oder zu
    static func stufe(_ url: String) -> String { call("stufe", [url, settingsJS()])?.toString() ?? "offen" }
    /// Was jemand für sich selbst weglässt («Dein Haus»), wieder offen erst am nächsten Morgen
    static func verzichtet(_ url: String) -> Bool {
        guard let v = Diary.shared.config["verzicht"] as? [String: Any], !v.isEmpty else { return false }
        return call("verzichtet", [url, v, Date().timeIntervalSince1970 * 1000])?.toBool() ?? false
    }
    /// Nach einem Fall: für eine feste Zeit weglassen (verzichtTage in lib/dienste.js)
    static func verzichtTage(_ v: Any?, _ id: String, _ tage: Int) -> [String: Any] {
        call("verzichtTage", [v as? [String: Any] ?? [:], id, tage, Date().timeIntervalSince1970 * 1000])?.toDictionary() as? [String: Any] ?? [:]
    }
    static func verzichtSetzen(_ v: Any?, _ id: String, _ an: Bool) -> [String: Any] {
        call("verzichtSetzen", [v as? [String: Any] ?? [:], id, an, Date().timeIntervalSince1970 * 1000])?.toDictionary() as? [String: Any] ?? [:]
    }
    static func teilZu(_ url: String) -> Bool { call("teilZu", [url, settingsJS()])?.toBool() ?? false }
    static func startZiel(_ url: String) -> String? { call("startZiel", [url, settingsJS()]).flatMap { $0.isString ? $0.toString() : nil } }
    static func name(_ url: String) -> String { call("name", [url])?.toString() ?? "" }
    static func regelText(_ url: String) -> String { call("regelText", [url, settingsJS()])?.toString() ?? "" }
    /// Braucht die Adresse eine Freigabe? Schlüssel des Dienstes oder nur seiner Kurzvideos (Reels, Shorts)
    static func freigabeFuer(_ url: String) -> String? { call("freigabeFuer", [url, settingsJS()]).flatMap { $0.isString ? $0.toString() : nil } }
    /// «Reels» oder «Shorts», sonst leer
    static func kurzName(_ url: String) -> String {
        guard let v = call("kurzVon", [url]), v.isObject else { return "" }
        return v.objectForKeyedSubscript("kurzName")?.toString() ?? ""
    }
    /// Was man auf YouTube von den Shorts sieht: zu, eingang (Menüpunkt) oder frei
    static func shortsSicht(_ url: String) -> String {
        guard stufe(url) == "schutz" else { return "zu" }
        return call("kurzSicht", [url, settingsJS(), freieSchluessel])?.toString() ?? "zu"
    }
    /// So lange gilt eine Freigabe (Reels und Shorts wählbar, sonst 30 Minuten, Streaming 3 Stunden)
    static func minuten(_ url: String) -> Int { max(1, Int(call("minuten", [url, settingsJS()])?.toInt32() ?? 30)) }
    /// Film-Dienst mit Kopierschutz (Netflix, Disney+ …)?
    static func streaming(_ url: String) -> Bool { call("streaming", [url])?.toBool() ?? false }
    static func basis(_ host: String) -> String { call("basis", [host])?.toString() ?? host }
    static func schluessel(_ url: String) -> String? { call("schluessel", [url]).flatMap { $0.isString ? $0.toString() : nil } }
    /// Seitenstil des Dienstes (blendet z. B. Reels aus), falls Schutz gilt
    static func css(_ url: String) -> String? {
        let r = call("stil", [url, settingsJS(), freieSchluessel])?.toString() ?? ""
        return r.isEmpty ? nil : r
    }
    /// Zusatz-Skript des Dienstes (z. B. Spotify), falls Schutz gilt
    static func js(_ url: String) -> String? {
        guard stufe(url) == "schutz", let c = ctx else { return nil }
        let r = c.evaluateScript("(u => { try { const d = D.finde(new URL(u).hostname); return d && d.js || ''; } catch (e) { return ''; } })")?.call(withArguments: [url])?.toString() ?? ""
        return r.isEmpty ? nil : r
    }
    static func beliebt() -> [[String: Any]] {
        guard let c = ctx, let a = c.evaluateScript("JSON.stringify(D.BELIEBT.map(x => ({ k: x.k, url: x.url, name: x.name, gruppe: x.gruppe || '', icons: x.icons || [] })))")?.toString(),
              let d = a.data(using: .utf8), let l = try? JSONSerialization.jsonObject(with: d) as? [[String: Any]] else { return [] }
        return l
    }
    /// Liste für die Einstellungen der Vertrauensperson
    /// Wurde eine Schutzregel gelockert? (für den Wochenbericht, wie Mac)
    static func lockerer(_ a: [String: String], _ b: [String: String]) -> Bool {
        call("lockerer", [["dienstRegeln": a], ["dienstRegeln": b]])?.toBool() ?? false
    }
    static func liste() -> [[String: Any]] {
        guard let a = ctx?.evaluateScript("JSON.stringify(D.liste())")?.toString(), let d = a.data(using: .utf8),
              let l = try? JSONSerialization.jsonObject(with: d) as? [[String: Any]] else { return [] }
        return l
    }
    /// Freigaben auf Zeit (30 Min., Streaming 3 Std.) für Dienste mit Stufe «freigabe»
    static var frei: [String: Date] = [:]
    static func istFrei(_ schluessel: String) -> Bool { (frei[schluessel] ?? .distantPast) > Date() }
    private static var freieSchluessel: [String] { frei.keys.filter { istFrei($0) } }
    /// Reels und Shorts: für Kinder und Minderjährige immer gesperrt
    static var kurzImmerZu: Bool { Kinder.shared.aktiv || Alter.unter18 }
}

/// Messenger wie am Mac (1.44). Am iPhone gibt es die eigenen Apps; im Lumen-Browser läuft nur Telegram gut.
@MainActor
enum Messenger {
    static let alle = ["whatsapp", "telegram", "threema", "zoom"]
    static let urls = ["telegram": "https://web.telegram.org/k/"]
    static var an: [String] { AppStore.shared.settings.messenger.filter { urls[$0] != nil } }
    /// WhatsApp hat am iPhone keine Webversion: ist die App installiert, öffnet die Kachel auf der Browser-Startseite direkt sie
    static let whatsappApp = URL(string: "whatsapp://")!
    #if DEBUG
    static var vorschau = false
    static var whatsappDa: Bool { vorschau || UIApplication.shared.canOpenURL(whatsappApp) }
    #else
    static var whatsappDa: Bool { UIApplication.shared.canOpenURL(whatsappApp) }
    #endif
    static var symbolSeiten: [String: String] {
        var s = urls.filter { an.contains($0.key) }
        if whatsappDa { s["whatsapp"] = "https://web.whatsapp.com/" }
        return s
    }
}

/// Eigene Web-Apps (Mac 1.73/1.74): Liste in webapps.json, geöffnet im Lumen-Browser mit Filter und Schutzregeln.
@MainActor
enum WebApps {
    private static let file: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("webapps.json")
    }()
    private static let toene = ["gold", "sonne", "rot", "salbei", "blau", "lila", "terra", "navy"]
    private static var cache: [[String: Any]]?

    static func laden() -> [[String: Any]] {
        if cache == nil, let d = try? Data(contentsOf: file), let l = try? JSONSerialization.jsonObject(with: d) as? [[String: Any]] { cache = l }
        return (cache ?? []).filter { w in
            (w["id"] as? String)?.range(of: "^w_[a-z0-9_]{1,60}$", options: .regularExpression) != nil
                && (w["url"] as? String)?.hasPrefix("https://") == true && w["host"] is String
        }
    }
    private static func speichern(_ l: [[String: Any]]) {
        cache = l
        if let d = try? JSONSerialization.data(withJSONObject: l) { try? d.write(to: file, options: .atomic) }
        geaendert()
    }
    static func ist(_ k: String) -> Bool { k.hasPrefix("w_") && laden().contains { $0["id"] as? String == k } }
    static func url(_ k: String) -> String? { laden().first { $0["id"] as? String == k }?["url"] as? String }
    private static func name(_ x: Any?) -> String {
        String((x as? String ?? "").replacingOccurrences(of: "[<>&\"'`\\\\]", with: "", options: .regularExpression)
            .replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression).trimmingCharacters(in: .whitespaces).prefix(24))
    }
    static func liste() -> [[String: Any]] {
        laden().map { ["id": $0["id"] ?? "", "name": name($0["name"]), "host": $0["host"] ?? "", "stufe": Dienste.stufe($0["url"] as? String ?? "")] }
    }
    #if WIDGETS_EIGENE || DEBUG
    /// Fürs Widget: die ersten acht Web-Apps in der Reihenfolge von Lumen, Logos klein gerechnet (Widgets haben wenig Speicher)
    static func fuersWidget() -> [WidgetStand.App] {
        laden().filter { Dienste.stufe($0["url"] as? String ?? "") != "zu" }.prefix(8).map { w in
            let icon = w["icon"] as? String ?? ""
            let bild = icon.hasPrefix("data:image/") ? icon.firstIndex(of: ",").flatMap { Data(base64Encoded: String(icon[icon.index(after: $0)...])) }.flatMap(UIImage.init(data:)) : nil
            let klein = bild.flatMap { b -> Data? in
                let m = max(b.size.width, b.size.height), s = min(1, 120 / max(m, 1)), g = CGSize(width: b.size.width * s, height: b.size.height * s)
                guard m > 0 else { return nil }
                let art = UIGraphicsImageRendererFormat(); art.scale = 1
                return UIGraphicsImageRenderer(size: g, format: art).pngData { _ in b.draw(in: CGRect(origin: .zero, size: g)) }
            }
            return .init(id: w["id"] as? String ?? "", name: name(w["name"]), bild: klein)
        }
    }
    #endif

    static func beliebt() -> [[String: Any]] {
        let da = Set(laden().compactMap { $0["id"] as? String })
        return Dienste.beliebt().map { x -> [String: Any] in
            var y = x; y["da"] = da.contains("w_\(x["k"] ?? "")"); y["stufe"] = Dienste.stufe(x["url"] as? String ?? ""); return y
        }.filter { $0["stufe"] as? String != "zu" }
    }
    /// Skript für die Lumen-Seiten (lumen://app/webapps.js), wie am Mac
    static func skript() -> String {
        let l = laden().map { w -> [String: Any] in
            let icon = (w["icon"] as? String) ?? ""
            return ["id": w["id"] ?? "", "name": name(w["name"]), "host": w["host"] ?? "", "ton": toene.contains(w["ton"] as? String ?? "") ? w["ton"]! : "navy",
                    "icon": icon.hasPrefix("data:image/") ? icon : "", "voll": w["voll"] as? Bool ?? false,
                    "gruppe": w["gruppe"] as? String == "Microsoft 365" ? "Microsoft 365" : ""]
        }
        let j = (try? JSONSerialization.data(withJSONObject: l)).flatMap { String(data: $0, encoding: .utf8) } ?? "[]"
        var m: [String: Any] = [:]
        for (k, v) in msymLaden() where Messenger.alle.contains(k) { if let i = v["icon"] as? String, i.hasPrefix("data:image/") { m[k] = ["icon": i, "voll": v["voll"] as? Bool ?? false] } }
        let mj = (try? JSONSerialization.data(withJSONObject: m)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        return "window.lumenWebApps && window.lumenWebApps(" + j.replacingOccurrences(of: "<", with: "\\u003c") + ", " + mj.replacingOccurrences(of: "<", with: "\\u003c") + ");"
    }
    /// Echtes Logo auch für die Messenger (Mac 21.12.): von der Seite des Dienstes geholt, 30 Tage gemerkt
    private static let msymFile: URL = file.deletingLastPathComponent().appendingPathComponent("messenger-symbole.json")
    private static var msymCache: [String: [String: Any]]?
    private static func msymLaden() -> [String: [String: Any]] {
        if msymCache == nil { msymCache = (try? Data(contentsOf: msymFile)).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: [String: Any]] } ?? [:] }
        return msymCache ?? [:]
    }
    private static var msymLaeuft = false
    /// Fehlende Symbole täglich neu versuchen; bekannte Dienste mit fester Symboladresse (YouTube) einmal nachholen (Mac 21.12.)
    static func symboleNachholen() async {
        var l = laden(), neu = false
        let jetzt = Date().timeIntervalSince1970 * 1000
        for i in l.indices {
            let host = l[i]["host"] as? String ?? "", url = l[i]["url"] as? String ?? ""
            let bel = Dienste.beliebt().first { !($0["icons"] as? [String] ?? []).isEmpty && Dienste.basis(URL(string: $0["url"] as? String ?? "")?.host ?? "") == Dienste.basis(host) }
            let fehlt = !(l[i]["icon"] as? String ?? "").hasPrefix("data:image/") && jetzt - (l[i]["symVersuch"] as? Double ?? 0) > 86_400_000
            guard fehlt || (bel != nil && l[i]["symFest"] as? Bool != true) else { continue }
            let sym = await symbol((bel?["url"] as? String) ?? url, bel?["icons"] as? [String] ?? [])
            l[i]["symVersuch"] = jetzt
            if let sym { l[i]["icon"] = sym.0; l[i]["voll"] = sym.1; if bel != nil { l[i]["symFest"] = true } }
            neu = true
        }
        if neu { speichern(l) }
    }
    static func messengerSymboleHolen() async {
        guard !msymLaeuft else { return }
        msymLaeuft = true; defer { msymLaeuft = false }
        var d = msymLaden(), neu = false
        let jetzt = Date().timeIntervalSince1970
        for (k, url) in Messenger.symbolSeiten {
            let alt = d[k], at = alt?["at"] as? Double ?? 0, hat = (alt?["icon"] as? String ?? "").hasPrefix("data:image/")
            if hat && jetzt - at < 30 * 86400 { continue }
            if alt != nil && !hat && jetzt - at < 86400 { continue }
            if let (icon, voll) = await symbol(url) { d[k] = ["icon": icon, "voll": voll, "at": jetzt] }
            else if !hat { d[k] = ["icon": "", "at": jetzt] } else { continue }
            neu = true
        }
        guard neu else { return }
        msymCache = d
        if let data = try? JSONSerialization.data(withJSONObject: d) { try? data.write(to: msymFile, options: .atomic) }
        geaendert()
    }
    private static func adresse(_ roh: Any?) -> String? {
        var u = (roh as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !u.isEmpty, u.count <= 500 else { return nil }
        if u.range(of: "^[a-z]+://", options: [.regularExpression, .caseInsensitive]) == nil { u = "https://" + u }
        u = u.replacingOccurrences(of: "^http:", with: "https:", options: [.regularExpression, .caseInsensitive])
        guard var c = URLComponents(string: u), c.scheme == "https", let h = c.host, h.range(of: "\\.[a-z]{2,}$", options: [.regularExpression, .caseInsensitive]) != nil,
              c.user == nil, c.password == nil, c.port == nil else { return nil }
        c.fragment = nil
        return c.url?.absoluteString
    }
    private static func pruefenURL(_ url: String) -> [String: Any] {
        if AppStore.shared.settings.enabled, let u = URL(string: url), DomainFilter.shared.check(u, AppStore.shared.settings) == .block {
            return ["ok": false, "fehler": "Diese Seite ist in Lumen gesperrt und lässt sich nicht hinzufügen."]
        }
        let st = Dienste.stufe(url)
        if st == "zu" { return ["ok": false, "fehler": Dienste.regelText(url)] }
        return ["ok": true, "name": Dienste.name(url), "stufe": st, "text": Dienste.regelText(url)]
    }
    /// Gleiche Prüfung wie bei den Web-Apps, bevor ein Messenger auf die Startseite kommt; nil: darf hin
    static func messengerFehler(_ k: String) -> String? {
        guard !Kinder.shared.aktiv, let u = Messenger.urls[k] else { return "Diese Seite ist in Lumen gesperrt und lässt sich nicht hinzufügen." }
        let r = pruefenURL(u)
        return r["ok"] as? Bool == true ? nil : r["fehler"] as? String ?? "Das hat nicht geklappt."
    }
    static func pruefen(_ arg: Any?) async -> Any? {
        guard let u = adresse(arg) else { return ["ok": false, "leer": true] }
        var r = pruefenURL(u); r["url"] = u; return r
    }
    /// Das echte Symbol der Seite holen (Apple-Touch-Symbol oder Favicon)
    private static func symbol(_ url: String, _ extra: [String] = []) async -> (String, Bool)? {
        guard let base = URL(string: url), let origin = URL(string: "/", relativeTo: base)?.absoluteURL else { return nil }
        var kand: [(URL, Bool)] = []
        // Cookie-Zustimmungsseite (z. B. consent.youtube.com) überspringen, deren Symbol wäre falsch (Mac 21.12.)
        if let (d, r) = try? await URLSession.shared.data(for: URLRequest(url: base, timeoutInterval: 8)), !(r.url?.host ?? "").hasPrefix("consent."), let html = String(data: d.prefix(400_000), encoding: .utf8) {
            let re = try? NSRegularExpression(pattern: "<link\\b[^>]*>", options: .caseInsensitive)
            var gef: [(URL, Int, Bool)] = []
            for m in re?.matches(in: html, range: NSRange(html.startIndex..., in: html)) ?? [] {
                let tag = String(html[Range(m.range, in: html)!])
                func attr(_ n: String) -> String? {
                    guard let r = tag.range(of: "\\b\(n)=[\"']?([^\"'>\\s]+)", options: [.regularExpression, .caseInsensitive]) else { return nil }
                    return String(tag[r]).replacingOccurrences(of: "^\(n)=[\"']?", with: "", options: [.regularExpression, .caseInsensitive])
                }
                guard let rel = attr("rel"), rel.lowercased().contains("icon"), !rel.lowercased().contains("mask"),
                      let href = attr("href"), let abs = URL(string: href.replacingOccurrences(of: "&amp;", with: "&"), relativeTo: base)?.absoluteURL,
                      abs.scheme == "https" else { continue }
                let sz = Int(attr("sizes")?.prefix { $0.isNumber } ?? "") ?? 16, apple = rel.lowercased().contains("apple-touch")
                gef.append((abs, (apple ? 1000 : 0) + sz, apple || sz >= 96))
            }
            kand = gef.sorted { $0.1 > $1.1 }.prefix(6).map { ($0.0, $0.2) }
        }
        kand = extra.compactMap { URL(string: $0) }.filter { $0.scheme == "https" }.map { ($0, true) } + kand
        kand += [(origin.appendingPathComponent("apple-touch-icon.png"), true), (origin.appendingPathComponent("favicon.ico"), false)]
        for (u, voll) in kand {
            guard let (d, r) = try? await URLSession.shared.data(for: URLRequest(url: u, timeoutInterval: 8)), (r as? HTTPURLResponse)?.statusCode == 200, !d.isEmpty, d.count <= 300_000 else { continue }
            let typ = (r.mimeType ?? "").lowercased()
            guard ["image/png", "image/x-icon", "image/vnd.microsoft.icon", "image/svg+xml", "image/jpeg", "image/webp", "image/gif"].contains(typ) else { continue }
            return ("data:\(typ);base64," + d.base64EncodedString(), voll)
        }
        return nil
    }
    // Gibt es die Adresse? Nur «Server nicht gefunden» zählt; ohne Netz oder bei anderen Fehlern lieber hinzufügen
    static func gibtEs(_ url: String) async -> Bool {
        guard let u = URL(string: url) else { return false }
        var r = URLRequest(url: u, timeoutInterval: 8); r.httpMethod = "HEAD"
        do { _ = try await URLSession.shared.data(for: r); return true }
        catch let e as URLError { return !(e.code == .cannotFindHost || e.code == .dnsLookupFailed) }
        catch { return true }
    }
    // Ähnlichster bekannter Dienst bei einem Tippfehler (höchstens 2 Buchstaben anders)
    static func aehnlich(_ b: String) -> [String: Any]? {
        let a = Array(b.split(separator: ".").first.map(String.init) ?? "")
        guard a.count >= 4 else { return nil }
        func ab(_ x: [Character], _ y: [Character]) -> Int {
            var d = Array(0...y.count)
            for i in 1...max(1, x.count) where i <= x.count {
                var p = d[0]; d[0] = i
                for j in stride(from: 1, through: y.count, by: 1) { let t = d[j]; d[j] = min(d[j] + 1, d[j - 1] + 1, p + (x[i - 1] == y[j - 1] ? 0 : 1)); p = t }
            }
            return d[y.count]
        }
        var best: [String: Any]? = nil, bd = 3
        for x in Dienste.beliebt() {
            let k = Array(Dienste.basis(URL(string: x["url"] as? String ?? "")?.host ?? "").split(separator: ".").first.map(String.init) ?? "")
            guard !k.isEmpty else { continue }
            let d = ab(a, k); if d < bd { bd = d; best = x }
        }
        return best
    }
    static func neu(_ arg: Any?, still: Bool = false) async -> Any? {
        let a = arg as? [String: Any] ?? [:]
        var bel = (a["k"] as? String).flatMap { k in Dienste.beliebt().first { $0["k"] as? String == k } }
        guard let url = (bel?["url"] as? String) ?? adresse(a["url"]) else { return ["ok": false, "fehler": "Bitte eine Adresse wie notion.so eingeben."] }
        let pr = pruefenURL(url)
        guard pr["ok"] as? Bool == true else { return pr }
        if Messenger.urls.values.contains(where: { url.hasPrefix($0) }) { return ["ok": false, "fehler": "Das gibt es in Lumen schon, unter Messenger."] }
        let host = URL(string: url)?.host?.lowercased() ?? "", b = Dienste.basis(host)
        var l = laden()
        if bel == nil, (URL(string: url)?.path.count ?? 0) <= 1 {
            let g = Dienste.beliebt().filter { Dienste.basis(URL(string: $0["url"] as? String ?? "")?.host ?? "") == b }
            if g.count == 1 { bel = g[0] }
        }
        if l.count >= 30 { return ["ok": false, "fehler": "Du hast schon 30 Web-Apps. Entferne zuerst eine."] }
        if bel == nil, !(await gibtEs(url)) { // vertippte Adresse (z. B. «youtoube.com») lud sonst endlos (21.12.)
            if let v = aehnlich(b), let n = v["name"] as? String, let h = URL(string: v["url"] as? String ?? "")?.host {
                return ["ok": false, "fehler": "Die Adresse \(host) gibt es nicht. Meintest du \(n)? Dann \(h.replacingOccurrences(of: "www.", with: "")) eingeben."]
            }
            return ["ok": false, "fehler": "Die Adresse \(host) gibt es nicht. Bitte die Schreibweise prüfen."]
        }
        let id = bel != nil ? "w_\(bel!["k"]!)" : "w_" + String(b.replacingOccurrences(of: "[^a-z0-9]", with: "_", options: .regularExpression).prefix(50))
        if l.contains(where: { $0["id"] as? String == id || (bel == nil && $0["url"] as? String == url) }) { return ["ok": false, "fehler": "Diese Web-App ist schon da."] }
        let wurl = (bel?["url"] as? String) ?? url
        let sym = await symbol(wurl, bel?["icons"] as? [String] ?? [])
        let nm = !name(a["name"]).isEmpty && bel == nil ? name(a["name"]) : ((bel?["name"] as? String) ?? (pr["name"] as? String ?? ""))
        l.append(["id": id, "url": wurl, "host": URL(string: wurl)?.host ?? host, "name": nm, "ton": toene.contains(a["ton"] as? String ?? "") ? a["ton"]! : "navy",
                  "icon": sym?.0 ?? "", "voll": sym?.1 ?? false, "symFest": sym != nil && !(bel?["icons"] as? [String] ?? []).isEmpty, "symVersuch": Date().timeIntervalSince1970 * 1000, "gruppe": bel?["gruppe"] ?? "", "at": Date().timeIntervalSince1970 * 1000])
        if !still { zuletztDazu(id) }
        if still { cache = l; if let d = try? JSONSerialization.data(withJSONObject: l) { try? d.write(to: file, options: .atomic) } } else { speichern(l) }
        return ["ok": true, "id": id, "icon": sym != nil]
    }
    static func paket(_ gruppe: String) async -> Any? {
        var ok = false
        for x in Dienste.beliebt() where x["gruppe"] as? String == gruppe {
            if let r = await neu(["k": x["k"] ?? ""], still: true) as? [String: Any], r["ok"] as? Bool == true { ok = true }
        }
        geaendert()
        return ["ok": ok]
    }
    static func weg(_ id: String) -> Bool {
        guard ist(id) else { return false }
        speichern(laden().filter { $0["id"] as? String != id })
        return true
    }
    static let geaendertNotiz = Notification.Name("LumenWebAppsGeaendert")
    private static func geaendert() {
        for p in PageModel.all.allObjects where ["start.html", "mehr.html", "werkzeuge.html"].contains(p.webView.url?.lastPathComponent ?? "") { p.webView.reload() }
        NotificationCenter.default.post(name: geaendertNotiz, object: nil)
    }
    /// Für die Kacheln auf der Browser-Startseite: WhatsApp (wenn installiert), Messenger und eigene Web-Apps mit echtem Logo,
    /// die am häufigsten benutzten zuerst (gezählt nur auf diesem iPhone)
    static func kacheln() -> [[String: Any]] {
        let ms = msymLaden(), oft = zaehler
        var l: [[String: Any]] = Messenger.whatsappDa ? [["id": "whatsapp", "name": "WhatsApp", "icon": ms["whatsapp"]?["icon"] as? String ?? "", "ton": "salbei"]] : []
        l += Messenger.an.map { k in
            ["id": k, "name": k.prefix(1).uppercased() + k.dropFirst(), "icon": ms[k]?["icon"] as? String ?? "", "ton": "blau"]
        }
        l += laden().map { w in
            ["id": w["id"] ?? "", "name": name(w["name"]), "icon": (w["icon"] as? String) ?? "", "ton": w["ton"] as? String ?? "navy"]
        }
        var r = l.enumerated().sorted { a, b in
            let x = oft[a.element["id"] as? String ?? ""] ?? 0, y = oft[b.element["id"] as? String ?? ""] ?? 0
            return x == y ? a.offset < b.offset : x > y
        }.map { $0.element }
        // Eben Hinzugefügtes bleibt eine Woche in der ersten Reihe, sonst verschwände es ungenutzt gleich hinter «Alle»
        let u = UserDefaults.standard
        if let neu = u.string(forKey: "webAppNeu"), Date().timeIntervalSince1970 - u.double(forKey: "webAppNeuAt") < 7 * 86400,
           let i = r.firstIndex(where: { $0["id"] as? String == neu }), i > 2 { r.insert(r.remove(at: i), at: 2) }
        return r
    }
    static func zuletztDazu(_ id: String) {
        UserDefaults.standard.set(id, forKey: "webAppNeu")
        UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: "webAppNeuAt")
    }
    private static var zaehler: [String: Int] { UserDefaults.standard.dictionary(forKey: "webAppsBenutzt") as? [String: Int] ?? [:] }
    /// Echtes Logo eines eingeschalteten Dienstes («instagram», «telegram»), sonst nil
    static func logo(_ k: String) -> UIImage? {
        let s = (k == "telegram" ? msymLaden()[k]?["icon"] : laden().first { $0["id"] as? String == "w_" + k }?["icon"]) as? String ?? ""
        guard s.hasPrefix("data:image/"), !s.hasPrefix("data:image/svg"), let i = s.firstIndex(of: ",") else { return nil }
        return Data(base64Encoded: String(s[s.index(after: i)...])).flatMap { UIImage(data: $0) }
    }
    /// Telegram ein oder aus: Kacheln und Listen nachführen
    static func neuAnzeigen() { geaendert() }
    static func benutzt(_ id: String) {
        var z = zaehler; z[id, default: 0] += 1
        UserDefaults.standard.set(z, forKey: "webAppsBenutzt")
    }
}

/// Lumen Begleiter (Mac 1.52): Ermutigungen der Vertrauensperson kommen per Link (#e=…) an.
@MainActor
enum Begleiter {
    static let base = "https://lumenapp-ch.github.io/Lumen/"
    private static let file: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("ermutigungen.json")
    }()
    private static func liste() -> [[String: Any]] {
        guard let d = try? Data(contentsOf: file), let l = try? JSONSerialization.jsonObject(with: d) as? [[String: Any]] else { return [] }
        return l
    }
    private static func speichern(_ l: [[String: Any]]) {
        if let d = try? JSONSerialization.data(withJSONObject: Array(l.suffix(50))) { try? d.write(to: file, options: .atomic) }
    }
    static func ermutigung() -> Any {
        guard let x = liste().last, x["weg"] as? Bool != true, let at = (x["at"] as? NSNumber)?.doubleValue,
              Date().timeIntervalSince1970 * 1000 - at < 14 * 86_400_000 else { return NSNull() }
        return ["t": x["t"] ?? "", "v": x["v"] ?? "", "at": at, "geschickt": x["geschickt"] as? [String] ?? [], "push": Meldung.bereit] as [String: Any]
    }
    /// Antwort («Danke», «Bete für mich»): Lumen legt nur den Text ins Teilen-Blatt, geschickt wird er von der Person selbst.
    static func antworten(_ arg: Any?) async -> [String: Any] {
        guard let a = arg as? [String: Any], let art = a["art"] as? String, ["danke", "gebet", "reden"].contains(art),
              let text = a["text"] as? String, !text.isEmpty, let at = (liste().last?["at"] as? NSNumber)?.doubleValue else { return ["ok": false] }
        if a["weg"] as? String == "push" {   // Handy der Vertrauensperson ist verbunden: direkt und verschlüsselt, nur die Art
            guard Meldung.bereit else { return ["ok": false] }
            Meldung.melden("antwort", art)
            geschickt(art, at)
            return ["ok": true]
        }
        guard let top = lumenOben() else { return ["ok": false] }
        // «Kopieren» zählt nicht als geschickt: Der Knopf bleibt dann stehen
        let ok: Bool = await withCheckedContinuation { c in
            let vc = UIActivityViewController(activityItems: [String(text.prefix(300))], applicationActivities: nil)
            vc.completionWithItemsHandler = { ziel, fertig, _, _ in c.resume(returning: fertig && ziel != .copyToPasteboard) }
            vc.popoverPresentationController?.sourceView = top.view
            top.present(vc, animated: true)
        }
        if ok { geschickt(art, at) }
        return ["ok": ok]
    }
    private static func geschickt(_ art: String, _ at: Double) {
        var l = liste()
        guard let i = l.lastIndex(where: { ($0["at"] as? NSNumber)?.doubleValue == at }) else { return }
        var g = l[i]["geschickt"] as? [String] ?? []
        if !g.contains(art) { g.append(art) }
        l[i]["geschickt"] = g; speichern(l)
    }
    /// «In Lumen öffnen» auf der Begleiter-Seite (lumenapp://ermutigung#e=…): gleiche Prüfung wie bei einem Link im Browser
    static func oeffnen(_ url: URL) {
        guard url.scheme == "lumenapp", url.host == "ermutigung", let f = url.fragment, aufnehmen(base + "#" + f) else { return }
        Navigation.shared.closePages(); Navigation.shared.tab = .start
    }
    static func ermutigungWeg() {
        var l = liste(); guard !l.isEmpty else { return }
        l[l.count - 1]["weg"] = true; speichern(l)
    }
    /// Ermutigung aus einem geöffneten Link lesen (nur Text, kurz). true = erkannt.
    @discardableResult
    static func aufnehmen(_ url: String) -> Bool {
        guard url.hasPrefix(base), let r = url.range(of: "#e=([A-Za-z0-9_-]{4,3000})", options: .regularExpression) else { return false }
        var s = String(url[r].dropFirst(3)).replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while s.count % 4 != 0 { s += "=" }
        guard let d = Data(base64Encoded: s), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any],
              let t = (o["t"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines), !t.isEmpty else { return false }
        let er: [String: Any] = ["t": String(t.prefix(600)), "v": String((o["v"] as? String ?? "").prefix(40)), "d": (o["d"] as? NSNumber) ?? Date().timeIntervalSince1970 * 1000]
        var l = liste()
        if l.contains(where: { $0["t"] as? String == er["t"] as? String && "\($0["d"] ?? "")" == "\(er["d"] ?? "")" }) { return true }
        var e = er; e["at"] = Date().timeIntervalSince1970 * 1000
        l.append(e); speichern(l)
        Navigation.shared.startPage.run("typeof ermutigung === 'function' && ermutigung()")
        return true
    }
}

// MARK: Abgleich (wie AB.webapps am Mac)
extension WebApps {
    static func abLesen() -> [String: Any] { ["liste": laden()] }
    static func abSchreiben(_ m: [String: Any], alt l: [String: Any]) {
        let hier = Set(((l["liste"] as? [[String: Any]]) ?? []).compactMap { $0["id"] as? String })
        let liste = ((m["liste"] as? [[String: Any]]) ?? []).filter { w in
            guard let id = w["id"] as? String, id.range(of: "^w_[a-z0-9_]{1,60}$", options: .regularExpression) != nil,
                  let u = w["url"] as? String, u.range(of: "^https://[^\\s]+$", options: .regularExpression) != nil, w["host"] is String else { return false }
            return hier.contains(id) || pruefenURL(u)["ok"] as? Bool == true
        }.prefix(30).map { w -> [String: Any] in
            var x = w
            x["name"] = name(w["name"])
            let ic = w["icon"] as? String ?? ""
            x["icon"] = ic.range(of: "^data:image/(png|jpeg|webp|x-icon|vnd\\.microsoft\\.icon|svg\\+xml|gif);base64,[A-Za-z0-9+/=]{1,400000}$", options: .regularExpression) != nil ? ic : ""
            x["ton"] = toene.contains(w["ton"] as? String ?? "") ? w["ton"]! : "navy"
            return x
        }
        speichern(Array(liste))
    }
}
