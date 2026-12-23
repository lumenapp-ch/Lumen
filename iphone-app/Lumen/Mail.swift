import Foundation
import UIKit

/// Mail wie am Mac (1.69–2.0): mehrere Konten, Posteingang/Werbung/Gesendet/Entwürfe/Papierkorb/eigene Ordner,
/// Text und Bilder durch den Lumen-Filter, Zählpixel werden nie geladen. Die Seite mail.html/js kommt unverändert vom Mac.
/// Passwörter (App-Passwörter) liegen verschlüsselt mit dem Lumen-Tresor (Schlüssel im Schlüsselbund) in mail.json.
@MainActor
enum Mail {
    static let farben = ["#3f6690", "#4f7a4a", "#b0602e", "#6c4f8e", "#a9503f", "#a8781f", "#2f7f86", "#c0567e"]
    static let symbole = ["buchstaben", "brief", "haus", "arbeit", "familie", "kirche", "verein", "stern"]
    static let presets: [String: (String, Int, String, Int)] = [
        "icloud.com": ("imap.mail.me.com", 993, "smtp.mail.me.com", 587), "me.com": ("imap.mail.me.com", 993, "smtp.mail.me.com", 587), "mac.com": ("imap.mail.me.com", 993, "smtp.mail.me.com", 587),
        "gmail.com": ("imap.gmail.com", 993, "smtp.gmail.com", 465), "googlemail.com": ("imap.gmail.com", 993, "smtp.gmail.com", 465),
        "outlook.com": ("outlook.office365.com", 993, "smtp.office365.com", 587), "hotmail.com": ("outlook.office365.com", 993, "smtp.office365.com", 587), "live.com": ("outlook.office365.com", 993, "smtp.office365.com", 587),
        "gmx.ch": ("imap.gmx.net", 993, "mail.gmx.net", 587), "gmx.net": ("imap.gmx.net", 993, "mail.gmx.net", 587), "gmx.de": ("imap.gmx.net", 993, "mail.gmx.net", 587),
        "bluewin.ch": ("imaps.bluewin.ch", 993, "smtpauths.bluewin.ch", 465), "yahoo.com": ("imap.mail.yahoo.com", 993, "smtp.mail.yahoo.com", 465)]

    private static let ordner: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }()
    private static let file = ordner.appendingPathComponent("mail.json")
    private static let cacheFile = ordner.appendingPathComponent("mail-liste.lumen")

    // MARK: Konten

    private static var acc: [[String: Any]] = {
        guard let d = try? Data(contentsOf: file), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return [] }
        return o["konten"] as? [[String: Any]] ?? []
    }()
    private static func speichern() {
        guard let d = try? JSONSerialization.data(withJSONObject: ["konten": acc]) else { return }
        try? d.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }
    struct Konto: Sendable {
        let id, user, imapUser, imapHost, smtpHost, name, pass: String
        let imapPort, smtpPort: Int
        let aliase: [String]
    }
    private static func konto(_ k: [String: Any]) -> Konto? {
        guard let id = k["id"] as? String, let user = k["user"] as? String, let p = k["pass"] as? String,
              let e = Data(base64Encoded: p), let pd = Tresor.entschluesseln(e), let pass = String(data: pd, encoding: .utf8) else { return nil }
        return Konto(id: id, user: user, imapUser: (k["imapUser"] as? String) ?? user, imapHost: k["imapHost"] as? String ?? "", smtpHost: k["smtpHost"] as? String ?? "",
                     name: k["name"] as? String ?? "", pass: pass, imapPort: (k["imapPort"] as? NSNumber)?.intValue ?? 993, smtpPort: (k["smtpPort"] as? NSNumber)?.intValue ?? 587,
                     aliase: k["aliase"] as? [String] ?? [])
    }
    private static var konten: [Konto] { acc.compactMap(konto) }
    private static func kontoMit(_ id: Any?) -> Konto? { konten.first { $0.id == id as? String } }
    private static func kurz(_ k: [String: Any]) -> String {
        if let t = (k["titel"] as? String)?.trimmingCharacters(in: .whitespaces), !t.isEmpty { return t }
        let user = k["user"] as? String ?? ""
        let d = (user.split(separator: "@").last.map(String.init) ?? "").lowercased()
        return ["icloud.com": "iCloud", "me.com": "iCloud", "mac.com": "iCloud", "gmail.com": "Gmail", "googlemail.com": "Gmail", "bluewin.ch": "Bluewin",
                "gmx.ch": "GMX", "gmx.net": "GMX", "gmx.de": "GMX", "yahoo.com": "Yahoo"][d] ?? user
    }
    static var eingerichtet: Bool { !acc.isEmpty }

    // MARK: Abgleich zwischen Geräten (2.22): Konten mit Passwort, nur in der verschlüsselten Abgleich-Datei im Klartext

    static func abLesen() throws -> [String: Any] {
        var out: [[String: Any]] = []
        for k in acc {
            guard let p = k["pass"] as? String, let e = Data(base64Encoded: p), let pd = Tresor.entschluesseln(e), let pass = String(data: pd, encoding: .utf8) else {
                throw Abgleich.Fehler.text("Die Mail-Konten liessen sich auf diesem iPhone nicht entschlüsseln.")
            }
            var x = k; x["pass"] = pass; out.append(x)
        }
        return ["konten": out]
    }
    static func abSchreiben(_ m: [String: Any]) {
        let alt = acc.compactMap { $0["id"] as? String }
        acc = (m["konten"] as? [[String: Any]] ?? []).prefix(20).compactMap { k -> [String: Any]? in
            guard let pass = k["pass"] as? String, !pass.isEmpty, let e = Tresor.verschluesseln(Data(pass.utf8)) else { return nil }
            var x = k; x["pass"] = e.base64EncodedString(); return x
        }
        speichern()
        for id in Set(alt + acc.compactMap { $0["id"] as? String }) { schliessen(id) }
        Task { try? await Task.sleep(nanoseconds: 1_000_000_000); await pruefen() }
    }

    // MARK: Verbindungen (je Konto eine Warteschlange, Verbindung bleibt 5 Minuten offen)

    private final class Pool: @unchecked Sendable {
        let q: DispatchQueue
        var imap: Imap?
        var sonder: [String: String]?
        init(_ id: String) { q = DispatchQueue(label: "lumen.mail." + id) }
    }
    private static var pools: [String: Pool] = [:]
    private static func pool(_ k: Konto) -> Pool {
        if let p = pools[k.id] { return p }
        let p = Pool(k.id); pools[k.id] = p; return p
    }
    private static func schliessen(_ id: String) {
        guard let p = pools.removeValue(forKey: id) else { return }
        p.q.async { p.imap?.abmelden(); p.imap = nil }
    }
    /// Arbeit mit offener IMAP-Verbindung; bei getrennter Verbindung einmal neu verbinden
    private static func mitImap<T: Sendable>(_ k: Konto, _ arbeit: @escaping @Sendable (Imap, Pool) throws -> T) async throws -> T {
        let p = pool(k)
        return try await withCheckedThrowingContinuation { c in
            p.q.async {
                func verbinden() throws -> Imap {
                    if let i = p.imap, i.offen, Date().timeIntervalSince(i.zuletzt) < 300 { return i }
                    p.imap?.abmelden()
                    let i = try Imap(host: k.imapHost, port: k.imapPort, user: k.imapUser, pass: k.pass)
                    p.imap = i; return i
                }
                do {
                    let i = try verbinden()
                    do { c.resume(returning: try arbeit(i, p)) }
                    catch let e as MailFehler where e.text.hasPrefix("ECONNRESET") || e.text == "timeout" {
                        p.imap = nil
                        c.resume(returning: try arbeit(try verbinden(), p))
                    }
                } catch { p.imap = nil; c.resume(throwing: error) }
            }
        }
    }
    private nonisolated static func sonderOrdner(_ i: Imap, _ p: Pool) throws -> [String: String] {
        if let s = p.sonder { return s }
        let l = try i.ordner()
        var m: [String: String] = [:]
        for f in l {
            if f.sonder == "\\Sent" { m["sent"] = f.pfad }
            if f.sonder == "\\Trash" { m["trash"] = f.pfad }
            if f.sonder == "\\Drafts" { m["drafts"] = f.pfad }
            if f.sonder == "\\Junk" { m["junk"] = f.pfad }
        }
        func name(_ re: String) -> String? { l.first { $0.name.range(of: re, options: [.regularExpression, .caseInsensitive]) != nil }?.pfad }
        if m["drafts"] == nil { m["drafts"] = name("^(drafts|entwürfe|entwurf)$") }
        if m["sent"] == nil { m["sent"] = name("^(sent|gesendet|sent messages|sent items|gesendete objekte)$") }
        if m["trash"] == nil { m["trash"] = name("^(trash|papierkorb|deleted messages|deleted items|gelöschte objekte)$") }
        p.sonder = m
        return m
    }
    private nonisolated static let sonderNamen = "^(inbox|sent|gesendet|sent messages|sent items|sent mail|gesendete objekte|trash|papierkorb|deleted messages|deleted items|gelöschte objekte|drafts|entwürfe|entwurf|junk|spam|junk-e-mail|archive|all mail|alle nachrichten|notes|notizen|outbox|postausgang|\\[gmail\\]|\\[google mail\\])$"
    private nonisolated static func eigene(_ i: Imap) throws -> [[String: String]] {
        try i.ordner().filter { $0.waehlbar && $0.sonder.isEmpty && $0.name.range(of: sonderNamen, options: [.regularExpression, .caseInsensitive]) == nil && $0.pfad.uppercased() != "INBOX" }
            .sorted { $0.pfad.localizedCompare($1.pfad) == .orderedAscending }.prefix(80).map { ["path": $0.pfad, "name": $0.name] }
    }
    private nonisolated static func ordnerFuer(_ i: Imap, _ p: Pool, _ art: String) throws -> String? {
        if art == "INBOX" || art.isEmpty { return "INBOX" }
        if art.hasPrefix("o:") { let pf = String(art.dropFirst(2)); return try eigene(i).contains { $0["path"] == pf } ? pf : nil }
        return try sonderOrdner(i, p)[art]
    }

    // MARK: Fehlertexte wie am Mac

    private static func fehlerText(_ e: Error, _ user: String) -> String {
        let m = (e as? MailFehler)?.text ?? e.localizedDescription
        let d = (user.split(separator: "@").last.map(String.init) ?? "").lowercased()
        if m.range(of: "\\b552\\b|message size|size limit|too large|exceeds", options: [.regularExpression, .caseInsensitive]) != nil { return "Die Mail ist deinem Anbieter zu gross. Sende weniger oder kleinere Anhänge." }
        let auth = (e as? MailFehler)?.auth == true || m.range(of: "AUTHENTICATIONFAILED|authentication failed|invalid credentials|login failed|\\b535\\b|\\b534\\b|Invalid login|Username and Password not accepted", options: [.regularExpression, .caseInsensitive]) != nil
        if auth {
            if ["icloud.com", "me.com", "mac.com"].contains(d) { return "Apple hat die Anmeldung abgelehnt. Gib das App-Passwort ein (sieht so aus: abcd-efgh-ijkl-mnop), nicht dein normales Apple-Passwort. Erstelle sonst ein neues." }
            if ["gmail.com", "googlemail.com"].contains(d) { return "Google hat die Anmeldung abgelehnt. Gib das App-Passwort von Google ein (16 Buchstaben), nicht dein normales Passwort." }
            if d.hasPrefix("gmx.") { return "GMX hat die Anmeldung abgelehnt. Prüfe das Passwort und ob bei GMX «POP3/IMAP-Abruf» erlaubt ist." }
            return "Anmeldung abgelehnt. Prüfe E-Mail-Adresse und Passwort." + (user.isEmpty ? "" : " (\(user))")
        }
        if m.range(of: "ECONNREFUSED|ECONNRESET|timeout|Greeting never received|nicht erreichbar", options: [.regularExpression, .caseInsensitive]) != nil {
            return "Der Mail-Server ist nicht erreichbar. Bist du online?" + ((e as? MailFehler)?.stufe == "smtp" ? " (Ausgang)" : "")
        }
        if (e as? MailFehler)?.stufe == "smtp" { return "Empfangen geht, aber Senden nicht: " + String(m.prefix(140)) }
        return "Fehler: " + String(m.prefix(160))
    }

    // MARK: Liste merken (verschlüsselt, nur auf diesem iPhone)

    private static var cache: [String: Any] = {
        guard let d = try? Data(contentsOf: cacheFile), let p = Tresor.entschluesseln(d), let o = try? JSONSerialization.jsonObject(with: p) as? [String: Any] else { return [:] }
        return o
    }()
    private static func cacheSchreiben(_ key: String, _ l: [[String: Any]]) {
        cache[key] = l
        guard let d = try? JSONSerialization.data(withJSONObject: cache), let e = Tresor.verschluesseln(d) else { return }
        try? e.write(to: cacheFile, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }
    private static var proKonto: [String: Int] = [:]

    // MARK: Filter

    private static var streng: Bool { AppStore.shared.settings.strict || Risk.now(leadMinutes: 0)?.active == true }
    private static func sauber(_ s: String) -> Bool { !(AppStore.shared.settings.enabled && TextFilter.bad(s)) }

    static let tracker = try! NSRegularExpression(pattern: "/(open|opened|track|tracking|pixel|beacon|wf/open|e/o|o\\.gif|t\\.gif|spacer\\.gif)(\\b|/|\\?|\\.)|[?&](open_id|trk|tracking_id)=|(^https?://)([^/]*\\.)?(list-manage\\.com/track|mailtrack\\.io|mailstat\\.us|mandrillapp\\.com/track|sendgrid\\.net/wf/open|hubspotemail\\.net|t\\.sidekickopen|emltrk\\.com|pixel\\.)", options: [.caseInsensitive])

    /// Bilder prüfen: nur unbedenkliche Bilder werden eingebettet, Zählpixel nie geladen (wie mailCleanHtml am Mac)
    private static func htmlSaeubern(_ m: Mime.Mail) async -> (String, Int, Int) {
        var html = m.html, shown = 0, hidden = 0
        func weg(_ p: String) { html = html.replacingOccurrences(of: p, with: "", options: [.regularExpression, .caseInsensitive]) }
        weg("<script[\\s\\S]*?</script>"); weg("<(iframe|object|embed|form|link|meta|base)[^>]*>"); weg("\\son\\w+\\s*=\\s*(\"[^\"]*\"|'[^']*'|[^\\s>]+)")
        let imgRe = try! NSRegularExpression(pattern: "<img\\b[^>]*>", options: [.caseInsensitive])
        let srcRe = try! NSRegularExpression(pattern: "src\\s*=\\s*[\"']([^\"']+)[\"']", options: [.caseInsensitive])
        var srcs: [String] = [], pixel = Set<String>()
        for t in imgRe.matches(in: html, range: NSRange(html.startIndex..., in: html)).compactMap({ Range($0.range, in: html).map { String(html[$0]) } }) {
            guard let sm = srcRe.firstMatch(in: t, range: NSRange(t.startIndex..., in: t)), let r = Range(sm.range(at: 1), in: t) else { continue }
            let src = String(t[r])
            if !srcs.contains(src), srcs.count < 40 { srcs.append(src) }
            guard src.lowercased().hasPrefix("http") else { continue }
            func mass(_ k: String) -> Int? {
                for p in ["\\b" + k + "\\s*=\\s*[\"']?\\s*(\\d+)", "[\\s;\"']" + k + "\\s*:\\s*(\\d+)\\s*px"] {
                    if let x = try? NSRegularExpression(pattern: p, options: .caseInsensitive).firstMatch(in: t, range: NSRange(t.startIndex..., in: t)), let rr = Range(x.range(at: 1), in: t) { return Int(t[rr]) }
                }
                return nil
            }
            let w = mass("width"), h = mass("height")
            if (w ?? 99) <= 3 || (h ?? 99) <= 3 || t.range(of: "display\\s*:\\s*none|visibility\\s*:\\s*hidden", options: [.regularExpression, .caseInsensitive]) != nil
                || tracker.firstMatch(in: src, range: NSRange(src.startIndex..., in: src)) != nil { pixel.insert(src) }
        }
        let s = AppStore.shared.settings
        var ersatz: [String: String] = [:]
        for src in srcs {
            if pixel.contains(src) { ersatz[src] = ""; continue }
            var bytes: Data?, typ = ""
            if src.lowercased().hasPrefix("cid:") {
                let id = String(src.dropFirst(4)).trimmingCharacters(in: CharacterSet(charactersIn: "<>"))
                if let b = m.bilder.first(where: { $0.cid == id }) { bytes = b.daten; typ = b.typ }
            } else if src.lowercased().hasPrefix("http"), s.enabled, let u = URL(string: src) {
                var rq = URLRequest(url: u, timeoutInterval: 15); rq.setValue("Mozilla/5.0", forHTTPHeaderField: "User-Agent"); rq.httpShouldHandleCookies = false
                if let (d, r) = try? await URLSession.shared.data(for: rq), (r as? HTTPURLResponse)?.statusCode == 200 { bytes = d; typ = (r as? HTTPURLResponse)?.value(forHTTPHeaderField: "Content-Type") ?? "" }
            }
            guard let b = bytes, b.count <= 5_000_000 else { ersatz[src] = ""; continue }
            let mt = typ.lowercased().hasPrefix("image/") ? String(typ.split(separator: ";")[0]) : "image/png"
            let url = "data:" + mt + ";base64," + b.base64EncodedString()
            var ok = b.count < 2500
            if !ok {
                if s.enabled && s.imageFilter {
                    let r = await Classifier.shared.classify(src: "", dataUrl: url)
                    if r["ok"] as? Bool == true, let sc = r["scores"] as? [String: Any] { ok = !Verdict.isBad(sc, strict: streng) } else { ok = !streng }
                } else { ok = true }
            }
            if ok { shown += 1; ersatz[src] = url } else { hidden += 1; ersatz[src] = "" }
        }
        let ph = "data:image/svg+xml;base64," + Data("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"160\" height=\"40\"><rect width=\"160\" height=\"40\" rx=\"8\" fill=\"#f6ead2\"/><text x=\"80\" y=\"25\" font-family=\"sans-serif\" font-size=\"12\" fill=\"#8a7a5f\" text-anchor=\"middle\">\(I18n.t("Bild ausgeblendet"))</text></svg>".utf8).base64EncodedString()
        let tagRe = try! NSRegularExpression(pattern: "(<img[^>]+src\\s*=\\s*[\"'])([^\"']+)([\"'])", options: [.caseInsensitive])
        var out = "", pos = html.startIndex
        for x in tagRe.matches(in: html, range: NSRange(html.startIndex..., in: html)) {
            guard let r = Range(x.range, in: html), let a = Range(x.range(at: 1), in: html), let sr = Range(x.range(at: 2), in: html), let b = Range(x.range(at: 3), in: html) else { continue }
            out += html[pos..<r.lowerBound] + html[a]
            let e = ersatz[String(html[sr])] ?? ""
            out += (e.isEmpty ? ph : e) + html[b]
            pos = r.upperBound
        }
        out += html[pos...]
        out = out.replacingOccurrences(of: "url\\(\\s*[\"']?https?:[^)]*\\)", with: "none", options: [.regularExpression, .caseInsensitive])
        return (out, shown, hidden)
    }

    /// Ganze Mail holen; die Anhänge bleiben zum Öffnen und Weiterleiten kurz im Arbeitsspeicher
    private static func holen(_ k: Konto, _ ordner: String, _ uid: Int) async throws -> Mime.Mail {
        let roh: Data = try await mitImap(k) { i, _ in
            try i.waehlen(ordner)
            let r = try i.befehl("UID FETCH \(uid) (UID FLAGS BODY[])")
            guard let x = i.abrufe(r).first else { throw MailFehler("Nicht gefunden.") }
            return x.daten
        }
        let m = Mime.lesen(roh, mitAnhaengen: true)
        MailAnhang.merken(MailAnhang.key(k.id, ordner, uid), m.anhaenge)
        return m
    }

    // MARK: Befehle der Seite (wie ipcMain 'mail' am Mac)

    static var vorlage = ""
    static func handle(_ cmd: String, _ arg: Any?, page: String) async -> Any? {
        guard page == "mail.html", !Privat.shared.gesperrt("mail") else { return nil }
        let a = arg as? [String: Any] ?? [:]
        switch cmd {
        case "adressen": return Kontakte.adressen()
        case "vorlage":
            let q = vorlage; vorlage = ""
            return q.range(of: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$", options: .regularExpression) != nil ? q : ""
        case "konten":
            return acc.map { k -> [String: Any] in
                let id = k["id"] as? String ?? ""
                return ["id": id, "user": k["user"] ?? "", "aliase": k["aliase"] ?? [], "name": k["name"] ?? "", "titel": kurz(k), "farbe": k["farbe"] ?? farben[0],
                        "sym": symbole.contains(k["sym"] as? String ?? "") ? k["sym"]! : "buchstaben", "ok": konto(k) != nil, "ungelesen": proKonto[id] ?? 0]
            }
        case "preset":
            let user = (a["user"] as? String) ?? (arg as? String) ?? ""
            guard let p = presets[(user.split(separator: "@").last.map(String.init) ?? "").lowercased()] else { return NSNull() }
            return ["imapHost": p.0, "imapPort": p.1, "smtpHost": p.2, "smtpPort": p.3]
        case "setKonto": return await kontoSetzen(a)
        case "alias":
            guard let id = a["id"] as? String else { return nil }
            let ad = (a["adresse"] as? String ?? "").trimmingCharacters(in: .whitespaces).lowercased()
            let weg = a["weg"] as? Bool ?? false
            if !weg && ad.range(of: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$", options: .regularExpression) == nil { return ["ok": false, "error": "Bitte eine ganze E-Mail-Adresse eingeben."] }
            acc = acc.map { x in
                guard x["id"] as? String == id else { return x }
                var y = x; var l = (x["aliase"] as? [String] ?? []).filter { $0 != ad }
                if !weg && ad != (x["user"] as? String ?? "").lowercased() { l.append(ad) }
                y["aliase"] = l; return y
            }
            speichern(); return ["ok": true]
        case "aussehen":
            guard let id = a["id"] as? String else { return nil }
            acc = acc.map { x in
                guard x["id"] as? String == id else { return x }
                var y = x
                if let f = a["farbe"] as? String, farben.contains(f) { y["farbe"] = f }
                if let s = a["sym"] as? String, symbole.contains(s) { y["sym"] = s }
                return y
            }
            speichern(); return true
        case "umbenennen":
            guard let id = a["id"] as? String else { return nil }
            acc = acc.map { x in guard x["id"] as? String == id else { return x }; var y = x; y["titel"] = String((a["titel"] as? String ?? "").prefix(40)); return y }
            speichern(); return true
        case "abmelden":
            guard let id = a["id"] as? String else { return nil }
            acc.removeAll { $0["id"] as? String == id }; speichern(); schliessen(id)
            for k in cache.keys where k.hasPrefix(id + "|") { cache.removeValue(forKey: k) }
            cacheSchreiben("_", []); proKonto.removeValue(forKey: id)
            return true
        case "ordner":
            var out: [String: Any] = [:]
            for k in konten { out[k.id] = (try? await mitImap(k) { i, _ in try eigene(i) }) ?? [] }
            return out
        case "liste": return await liste(a)
        case "dateiWaehlen": return await MailAnhang.waehlen(schon: (a["schon"] as? NSNumber)?.intValue ?? 0)
        case "anhangWeg": MailAnhang.weg(a); return true
        default: break
        }
        guard let k = kontoMit(a["konto"]) ?? konten.first else { return ["ok": false, "error": "Kein Mail-Konto eingerichtet."] }
        do {
            switch cmd {
            case "lesen":
                guard let uid = (a["uid"] as? NSNumber)?.intValue else { return nil }
                let ordner = a["ordner"] as? String ?? "INBOX"
                let m = try await holen(k, ordner, uid)
                Task { try? await Task.sleep(nanoseconds: 1_500_000_000); await pruefen() }
                if AppStore.shared.settings.enabled && TextFilter.bad(m.betreff + " " + String(m.text.prefix(20000))) {
                    AppStore.shared.stats.pages += 1
                    return ["ok": true, "gesperrt": true, "subject": ""]
                }
                let (html, shown, hidden) = m.html.isEmpty ? ("", 0, 0) : await htmlSaeubern(m)
                if hidden > 0 { AppStore.shared.stats.images += hidden }
                // in Teilen, sonst braucht der Swift-Compiler auf manchen Macs zu lange
                let nameAdr: (String, String) -> String = { name, adr in name.isEmpty ? adr : name + " <" + adr + ">" }
                let von: String = m.von.map { nameAdr($0.name, $0.adresse) }.joined(separator: ", ")
                let an: String = m.an.map { nameAdr($0.name, $0.adresse) }.joined(separator: ", ")
                let anAdr: String = m.an.map(\.adresse).joined(separator: ", ")
                var r: [String: Any] = ["ok": true, "links": links(m), "subject": m.betreff, "from": von]
                r["fromAddr"] = m.von.first?.adresse ?? ""
                r["to"] = an; r["toAddr"] = anAdr; r["date"] = iso(m.datum)
                r["html"] = html; r["text"] = m.text; r["hidden"] = hidden; r["shown"] = shown
                let liste: ([Mime.Adresse]) -> [[String: String]] = { l in l.map { ["n": $0.name, "a": $0.adresse] } }
                r["anListe"] = liste(m.an); r["ccListe"] = liste(m.kopie); r["bccListe"] = liste(m.blindkopie); r["antwortAn"] = liste(m.antwortAn)
                r["anhaenge"] = MailAnhang.liste(m.anhaenge)
                r["messageId"] = m.messageId; r["references"] = m.references; r["konto"] = k.id; r["kontoUser"] = k.user
                return r
            case "loeschen":
                guard let uid = (a["uid"] as? NSNumber)?.intValue else { return nil }
                let ordner = a["ordner"] as? String ?? "INBOX"
                try await mitImap(k) { i, p in
                    let pk = try? sonderOrdner(i, p)["trash"]
                    try i.waehlen(ordner)
                    if let pk, pk != ordner {
                        if i.faehig.contains("MOVE") { _ = try i.befehl("UID MOVE \(uid) \"\(pk)\"") }
                        else { _ = try i.befehl("UID COPY \(uid) \"\(pk)\""); _ = try i.befehl("UID STORE \(uid) +FLAGS.SILENT (\\Deleted)"); _ = try i.befehl(i.faehig.contains("UIDPLUS") ? "UID EXPUNGE \(uid)" : "EXPUNGE") }
                    } else { _ = try i.befehl("UID STORE \(uid) +FLAGS.SILENT (\\Deleted)") }
                }
                Task { try? await Task.sleep(nanoseconds: 1_500_000_000); await pruefen() }
                return ["ok": true]
            case "senden":
                let (an, kopie, blind) = MailAnhang.empfaenger(a)
                let von = ([k.user] + k.aliase).first { $0.lowercased() == (a["von"] as? String ?? "").lowercased() } ?? k.user
                let empf = Mime.adressen([an, kopie, blind].filter { !$0.isEmpty }.joined(separator: ", ")).map(\.adresse).filter { $0.contains("@") }
                if let f = MailAnhang.fehler(a["anhaenge"]) { return ["ok": false, "error": f] }
                guard !empf.isEmpty else { return ["ok": false, "error": "Bitte eine gültige Adresse eingeben."] }
                let roh = Mime.bauen(vonName: k.name, von: von, an: an, kopie: kopie, betreff: String((a["subject"] as? String ?? "").prefix(300)),
                                     text: String((a["text"] as? String ?? "").prefix(200_000)), anhaenge: MailAnhang.zumSenden(a["anhaenge"]), inReplyTo: a["inReplyTo"] as? String, references: a["references"] as? [String] ?? [])
                try await smtp(k) { s in try s.senden(von: von, an: empf, roh: roh) }
                if let e = a["entwurf"] as? [String: Any], let uid = (e["uid"] as? NSNumber)?.intValue { try? await entwurfWeg(k, e["ordner"] as? String ?? "", uid) }
                return ["ok": true]
            case "entwurf":
                let von = ([k.user] + k.aliase).first { $0.lowercased() == (a["von"] as? String ?? "").lowercased() } ?? k.user
                let (an, kopie, blind) = MailAnhang.empfaenger(a)
                if let f = MailAnhang.fehler(a["anhaenge"]) { return ["ok": false, "error": f] }
                let roh = Mime.bauen(vonName: k.name, von: von, an: an, kopie: kopie, blindkopie: blind, betreff: String((a["subject"] as? String ?? "").prefix(300)),
                                     text: String((a["text"] as? String ?? "").prefix(200_000)), anhaenge: MailAnhang.zumSenden(a["anhaenge"]))
                let ok: Bool = try await mitImap(k) { i, p in
                    guard let o = try sonderOrdner(i, p)["drafts"] else { return false }
                    let r = try i.befehl("APPEND \"\(o)\" (\\Draft \\Seen) {\(roh.count)}", literal: roh)
                    if !r.ok { throw MailFehler(r.status) }
                    return true
                }
                if !ok { return ["ok": false, "error": "Dieses Konto hat keinen Ordner «Entwürfe»."] }
                if let alt = a["alt"] as? [String: Any], let uid = (alt["uid"] as? NSNumber)?.intValue { try? await entwurfWeg(k, alt["ordner"] as? String ?? "", uid) }
                return ["ok": true]
            case "anhangPruefen", "anhangZeigen", "anhangOeffnen", "anhangSichern", "anhaengeVon":
                guard let uid = (a["uid"] as? NSNumber)?.intValue else { return nil }
                let o = a["ordner"] as? String ?? "INBOX", key = MailAnhang.key(k.id, o, uid)
                let alle: [Mime.Anhang]
                if let da = MailAnhang.gemerkt(key) { alle = da } else { alle = try await holen(k, o, uid).anhaenge }
                return await MailAnhang.handle(cmd, a, key: key, alle: alle)
            default: return nil
            }
        } catch { return ["ok": false, "error": fehlerText(error, k.user)] }
    }

    private static func iso(_ d: Date?) -> String { d.map { ISO8601DateFormatter().string(from: $0) } ?? "" }
    private static func links(_ m: Mime.Mail) -> [[String: String]] {
        var out: [[String: String]] = [], gesehen = Set<String>()
        if !m.html.isEmpty {
            let re = try! NSRegularExpression(pattern: "<a\\b[^>]*href\\s*=\\s*[\"'](https?:[^\"']+)[\"'][^>]*>([\\s\\S]*?)</a>", options: [.caseInsensitive])
            for x in re.matches(in: m.html, range: NSRange(m.html.startIndex..., in: m.html)) {
                guard out.count < 25, let ur = Range(x.range(at: 1), in: m.html), let tr = Range(x.range(at: 2), in: m.html) else { continue }
                let u = String(m.html[ur]); guard !gesehen.contains(u), let h = URL(string: u)?.host else { continue }
                gesehen.insert(u)
                let t = String(m.html[tr]).replacingOccurrences(of: "<[^>]+>", with: "", options: .regularExpression).replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression).trimmingCharacters(in: .whitespaces)
                let host = h.replacingOccurrences(of: "^www\\.", with: "", options: .regularExpression)
                out.append(["url": u, "text": t.isEmpty ? host : String(t.prefix(80)), "host": host])
            }
        } else {
            let re = try! NSRegularExpression(pattern: "https?://[^\\s<>\"']+")
            for x in re.matches(in: m.text, range: NSRange(m.text.startIndex..., in: m.text)) {
                guard out.count < 25, let r = Range(x.range, in: m.text) else { continue }
                let u = String(m.text[r]); guard !gesehen.contains(u), let h = URL(string: u)?.host else { continue }
                gesehen.insert(u); out.append(["url": u, "text": h, "host": h])
            }
        }
        return out
    }

    private static func smtp(_ k: Konto, _ arbeit: @escaping @Sendable (Smtp) throws -> Void) async throws {
        try await withCheckedThrowingContinuation { (c: CheckedContinuation<Void, Error>) in
            DispatchQueue.global(qos: .userInitiated).async {
                do {
                    let s = try Smtp(host: k.smtpHost, port: k.smtpPort)
                    try s.anmelden(k.user, k.pass)
                    try arbeit(s); s.ende()
                    c.resume()
                } catch let e as MailFehler { c.resume(throwing: MailFehler(e.text, auth: e.auth, stufe: "smtp")) }
                catch { c.resume(throwing: MailFehler(error.localizedDescription, stufe: "smtp")) }
            }
        }
    }
    private static func entwurfWeg(_ k: Konto, _ ordner: String, _ uid: Int) async throws {
        _ = try await mitImap(k) { i, p -> Bool in
            guard let o = try sonderOrdner(i, p)["drafts"], o == ordner else { return false }   // nur im Entwürfe-Ordner
            try i.waehlen(o)
            _ = try i.befehl("UID STORE \(uid) +FLAGS.SILENT (\\Deleted)")
            _ = try i.befehl(i.faehig.contains("UIDPLUS") ? "UID EXPUNGE \(uid)" : "EXPUNGE")
            return true
        }
    }

    private static func liste(_ a: [String: Any]) async -> [String: Any] {
        let ziel = a["konto"] as? String ?? "alle"
        let ks = ziel == "alle" ? konten : [kontoMit(ziel)].compactMap { $0 }
        if ks.isEmpty { return ["ok": false, "error": "Kein Mail-Konto eingerichtet."] }
        var fach = a["fach"] as? String ?? "INBOX"
        if !(["sent", "trash", "drafts"].contains(fach) || (fach.hasPrefix("o:") && ziel != "alle" && fach.count < 300)) { fach = "INBOX" }
        let key = ziel + "|" + fach
        if a["cache"] as? Bool == true { return ["ok": true, "list": cache[key] ?? [], "cache": true] }
        var out: [[String: Any]] = [], fehler: [String] = [], gefiltert = 0
        await withTaskGroup(of: (Konto, Result<(String, [Imap.Abruf]), Error>).self) { g in
            for k in ks {
                let f = fach
                g.addTask {
                    do {
                        let r: (String, [Imap.Abruf]) = try await mitImap(k) { i, p in
                            guard let o = try ordnerFuer(i, p, f) else { return ("", []) }
                            try i.waehlen(o)
                            guard i.anzahl > 0 else { return (o, []) }
                            let von = max(1, i.anzahl - 59)
                            return (o, i.abrufe(try i.befehl("FETCH \(von):* (UID FLAGS BODY.PEEK[]<0.6144>)")))
                        }
                        return (k, .success(r))
                    } catch { return (k, .failure(error)) }
                }
            }
            for await (k, r) in g {
                switch r {
                case .failure(let e): fehler.append(fehlerText(e, k.user))
                case .success(let (o, l)):
                    for x in l {
                        let m = Mime.lesen(x.daten)
                        let v = Mime.vorschau(m), von = m.von.first
                        if !sauber(m.betreff + " " + (von?.name ?? "") + " " + v) { gefiltert += 1; continue }
                        out.append(["konto": k.id, "ordner": o, "uid": x.uid, "subject": m.betreff, "von": (von?.name.isEmpty == false ? von!.name : von?.adresse) ?? "",
                                    "adresse": von?.adresse ?? "", "an": m.an.first?.adresse ?? "", "date": iso(m.datum), "seen": x.gelesen, "werbung": m.werbung, "vorschau": v])
                    }
                }
            }
        }
        out.sort { ($0["date"] as? String ?? "") > ($1["date"] as? String ?? "") }
        if fehler.isEmpty || !out.isEmpty { cacheSchreiben(key, out) }
        if fach == "INBOX" {
            for k in ks { proKonto[k.id] = out.filter { $0["konto"] as? String == k.id && $0["seen"] as? Bool == false && $0["werbung"] as? Bool == false }.count }
        }
        return ["ok": true, "list": out, "gefiltert": gefiltert, "fehler": fehler]
    }

    /// Zähler ungelesener Mails nachführen (für «Mehr» und die Kachel)
    static func pruefen() async {
        guard !konten.isEmpty else { return }
        _ = await liste(["konto": "alle", "fach": "INBOX"])
    }
    static var ungelesen: Int { proKonto.values.reduce(0, +) }

    private static func kontoSetzen(_ a: [String: Any]) async -> [String: Any] {
        guard let user0 = a["user"] as? String, let pass0 = a["pass"] as? String, !pass0.isEmpty else { return ["ok": false, "error": "Bitte Adresse und Passwort eingeben."] }
        let user = user0.trimmingCharacters(in: .whitespaces), pass = pass0.trimmingCharacters(in: .whitespaces)
        guard user.contains("@") else { return ["ok": false, "error": "Bitte die ganze E-Mail-Adresse eingeben."] }
        let p = presets[(user.split(separator: "@").last.map(String.init) ?? "").lowercased()]
        let imapHost = (a["imapHost"] as? String).flatMap { $0.isEmpty ? nil : $0.trimmingCharacters(in: .whitespaces) } ?? p?.0 ?? ""
        let smtpHost = (a["smtpHost"] as? String).flatMap { $0.isEmpty ? nil : $0.trimmingCharacters(in: .whitespaces) } ?? p?.2 ?? ""
        let imapPort = (a["imapPort"] as? NSNumber)?.intValue ?? Int(a["imapPort"] as? String ?? "") ?? p?.1 ?? 993
        let smtpPort = (a["smtpPort"] as? NSNumber)?.intValue ?? Int(a["smtpPort"] as? String ?? "") ?? p?.3 ?? 587
        guard !imapHost.isEmpty, !smtpHost.isEmpty else { return ["ok": false, "error": "Bitte die Server-Angaben deines Anbieters eingeben."] }
        // iCloud will beim Eingang oft nur den Namen vor dem @, beim Ausgang die ganze Adresse: beide probieren
        var namen = [user]
        let teile = user.split(separator: "@").map(String.init)
        if teile.count == 2, ["icloud.com", "me.com", "mac.com"].contains(teile[1].lowercased()) { namen.append(teile[0]) }
        let probe = Konto(id: "probe", user: user, imapUser: user, imapHost: imapHost, smtpHost: smtpHost, name: "", pass: pass, imapPort: imapPort, smtpPort: smtpPort, aliase: [])
        let ergebnis: Result<String, Error> = await withCheckedContinuation { c in
            DispatchQueue.global(qos: .userInitiated).async {
                var letzter: Error = MailFehler("Anmeldung fehlgeschlagen", auth: true)
                for n in namen {
                    do { let i = try Imap(host: imapHost, port: imapPort, user: n, pass: pass); i.abmelden(); c.resume(returning: .success(n)); return }
                    catch let e as MailFehler { letzter = e; if !e.auth { break } }
                    catch { letzter = error; break }
                }
                c.resume(returning: .failure(letzter))
            }
        }
        let imapUser: String
        switch ergebnis {
        case .failure(let e): return ["ok": false, "error": fehlerText(e, user)]
        case .success(let n): imapUser = n
        }
        do { try await smtp(probe) { _ in } } catch { return ["ok": false, "error": fehlerText(error, user)] }
        guard let enc = Tresor.verschluesseln(Data(pass.utf8)) else { return ["ok": false, "error": "Verschlüsselung nicht verfügbar."] }
        let alt = acc.first { ($0["user"] as? String ?? "").lowercased() == user.lowercased() }
        let id = alt?["id"] as? String ?? "k" + String(Int(Date().timeIntervalSince1970 * 1000), radix: 36)
        var neu = alt ?? [:]
        neu["id"] = id; neu["name"] = String((a["name"] as? String ?? "").prefix(80)); neu["user"] = user
        neu["imapHost"] = imapHost; neu["imapPort"] = imapPort; neu["smtpHost"] = smtpHost; neu["smtpPort"] = smtpPort
        if imapUser != user { neu["imapUser"] = imapUser } else { neu.removeValue(forKey: "imapUser") }
        if neu["farbe"] == nil { neu["farbe"] = farben.first { f in !acc.contains { $0["farbe"] as? String == f } } ?? farben[acc.count % farben.count] }
        neu["pass"] = enc.base64EncodedString()
        if alt != nil { acc = acc.map { $0["id"] as? String == id ? neu : $0 } } else { acc.append(neu) }
        speichern(); schliessen(id)
        Task { try? await Task.sleep(nanoseconds: 500_000_000); await pruefen() }
        return ["ok": true, "id": id]
    }
}

// MARK: «Alles finden»: nur die schon geladenen Listen, durch denselben Textfilter wie die Mail-Seite; keine Anfrage an den Mail-Server
extension Mail {
    static func fuerSuche() -> [String: Any]? {
        guard eingerichtet else { return nil }
        var listen: [String: Any] = [:]
        for (k, v) in cache {
            guard let l = v as? [[String: Any]] else { continue }
            listen[k] = l.filter { m in sauber(["subject", "von", "vorschau"].compactMap { m[$0] as? String }.joined(separator: " ")) }
        }
        return ["listen": listen]
    }
}
