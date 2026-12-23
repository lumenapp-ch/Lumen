import Foundation

/// Mail-Verbindungen am iPhone (wie build/mail-src.js am Mac, ohne fremde Bibliotheken):
/// Leitung = TCP mit TLS (auch STARTTLS für iCloud-Ausgang), Imap = Lesen, Smtp = Senden.
/// Alles läuft blockierend auf einer eigenen Warteschlange je Konto, nie auf dem Haupt-Thread.

struct MailFehler: Error, CustomStringConvertible {
    let text: String, auth: Bool, stufe: String
    init(_ t: String, auth: Bool = false, stufe: String = "imap") { text = t; self.auth = auth; self.stufe = stufe }
    var description: String { text }
}

final class Leitung {
    private let ein: InputStream, aus: OutputStream
    private var puffer = Data()
    var frist: TimeInterval = 45

    init(host: String, port: Int, tls: Bool) throws {
        var r: InputStream?, w: OutputStream?
        Stream.getStreamsToHost(withName: host, port: port, inputStream: &r, outputStream: &w)
        guard let r, let w else { throw MailFehler("Der Mail-Server ist nicht erreichbar.") }
        ein = r; aus = w
        if tls { tlsEin() }
        ein.open(); aus.open()
        let ende = Date().addingTimeInterval(30)
        while ein.streamStatus == .opening || aus.streamStatus == .opening {
            if Date() > ende { throw MailFehler("timeout") }
            usleep(10_000)
        }
        if ein.streamStatus == .error || aus.streamStatus == .error { throw MailFehler("ECONNREFUSED " + (ein.streamError?.localizedDescription ?? "")) }
    }
    deinit { ein.close(); aus.close() }

    func tlsEin() {
        ein.setProperty(StreamSocketSecurityLevel.negotiatedSSL, forKey: .socketSecurityLevelKey)
        aus.setProperty(StreamSocketSecurityLevel.negotiatedSSL, forKey: .socketSecurityLevelKey)
    }
    func verwerfen() { puffer.removeAll() }
    var offen: Bool { ein.streamStatus == .open && aus.streamStatus == .open }

    func schreiben(_ d: Data) throws {
        var rest = d[...]
        var ende = Date().addingTimeInterval(frist)
        while !rest.isEmpty {
            if aus.streamStatus == .error || aus.streamStatus == .closed { throw MailFehler("ECONNRESET") }
            guard aus.hasSpaceAvailable else { if Date() > ende { throw MailFehler("timeout") }; usleep(5_000); continue }
            let n = rest.withUnsafeBytes { aus.write($0.bindMemory(to: UInt8.self).baseAddress!, maxLength: rest.count) }
            if n < 0 { throw MailFehler("ECONNRESET " + (aus.streamError?.localizedDescription ?? "")) }
            rest = rest.dropFirst(n)
            if n > 0 { ende = Date().addingTimeInterval(frist) }   // grosse Anhänge: die Frist gilt für Stillstand, nicht für die ganze Mail
        }
    }
    func schreiben(_ s: String) throws { try schreiben(Data(s.utf8)) }

    private func nachfuellen() throws {
        let ende = Date().addingTimeInterval(frist)
        var b = [UInt8](repeating: 0, count: 32768)
        while true {
            if ein.hasBytesAvailable {
                let n = ein.read(&b, maxLength: b.count)
                if n > 0 { puffer.append(b, count: n); return }
                if n < 0 { throw MailFehler("ECONNRESET " + (ein.streamError?.localizedDescription ?? "")) }
                throw MailFehler("ECONNRESET")
            }
            if ein.streamStatus == .atEnd || ein.streamStatus == .closed { throw MailFehler("ECONNRESET") }
            if ein.streamStatus == .error { throw MailFehler("ECONNRESET " + (ein.streamError?.localizedDescription ?? "")) }
            if Date() > ende { throw MailFehler("timeout") }
            usleep(5_000)
        }
    }
    /// Eine Zeile ohne CRLF
    func zeile() throws -> Data {
        while true {
            if let i = puffer.firstIndex(of: 0x0A) {
                var z = puffer[puffer.startIndex..<i]
                if z.last == 0x0D { z = z.dropLast() }
                let out = Data(z)
                puffer = Data(puffer[(i + 1)...])
                return out
            }
            try nachfuellen()
        }
    }
    func bytes(_ n: Int) throws -> Data {
        while puffer.count < n { try nachfuellen() }
        let out = Data(puffer.prefix(n))
        puffer = Data(puffer.dropFirst(n))
        return out
    }
}

private func txt(_ d: Data) -> String { String(data: d, encoding: .utf8) ?? String(decoding: d, as: UTF8.self) }
private func quote(_ s: String) -> String { "\"" + s.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "\"", with: "\\\"") + "\"" }

/// Antwort einer IMAP-Zeile: Text (Literale durch \u{1} ersetzt) und die Literale selbst
struct ImapZeile {
    var text: String
    var literale: [Data]
}

final class Imap {
    private let l: Leitung
    private var n = 0
    private(set) var faehig: Set<String> = []
    var zuletzt = Date()
    var gewaehlt = ""
    var anzahl = 0

    init(host: String, port: Int, user: String, pass: String) throws {
        l = try Leitung(host: host, port: port, tls: true)
        let gruss = txt(try l.zeile())
        guard gruss.hasPrefix("* OK") || gruss.hasPrefix("* PREAUTH") else { throw MailFehler("Greeting never received") }
        let r = try befehl("LOGIN " + quote(user) + " " + quote(pass))
        guard r.ok else { throw MailFehler(r.status, auth: true) }
        let c = try befehl("CAPABILITY")
        for z in c.zeilen where z.text.hasPrefix("* CAPABILITY") { faehig = Set(z.text.uppercased().split(separator: " ").map(String.init)) }
    }
    var offen: Bool { l.offen }

    struct Antwort { var zeilen: [ImapZeile]; var ok: Bool; var status: String }

    private func zeileMitLiteralen() throws -> ImapZeile {
        var z = ImapZeile(text: "", literale: [])
        while true {
            let roh = txt(try l.zeile())
            if let m = roh.range(of: "\\{(\\d+)\\}$", options: .regularExpression), let n = Int(roh[m].dropFirst().dropLast()) {
                z.text += roh[..<m.lowerBound] + "\u{1}"
                z.literale.append(try l.bytes(n))
                continue
            }
            z.text += roh
            return z
        }
    }
    /// Befehl senden; `literal`: Daten, die nach der Aufforderung «+» folgen (APPEND)
    func befehl(_ cmd: String, literal: Data? = nil) throws -> Antwort {
        n += 1; zuletzt = Date()
        let tag = "L" + String(n)
        try l.schreiben(tag + " " + cmd + "\r\n")
        var zeilen: [ImapZeile] = []
        var literalGesendet = literal == nil
        while true {
            let z = try zeileMitLiteralen()
            if z.text.hasPrefix("+") && !literalGesendet, let literal {
                try l.schreiben(literal); try l.schreiben("\r\n"); literalGesendet = true; continue
            }
            if z.text.hasPrefix(tag + " ") {
                let rest = String(z.text.dropFirst(tag.count + 1))
                return Antwort(zeilen: zeilen, ok: rest.hasPrefix("OK"), status: rest)
            }
            zeilen.append(z)
        }
    }
    func waehlen(_ ordner: String) throws {
        if gewaehlt == ordner { _ = try befehl("NOOP"); return }
        let r = try befehl("SELECT " + quote(ordner))
        guard r.ok else { gewaehlt = ""; throw MailFehler("Ordner nicht gefunden: " + r.status) }
        gewaehlt = ordner
        for z in r.zeilen where z.text.hasSuffix(" EXISTS") { anzahl = Int(z.text.split(separator: " ")[1]) ?? 0 }
    }
    func abmelden() { _ = try? befehl("LOGOUT") }

    struct Ordner { var pfad: String; var name: String; var sonder: String; var waehlbar: Bool }
    func ordner() throws -> [Ordner] {
        let r = try befehl("LIST \"\" \"*\"")
        var out: [Ordner] = []
        for z in r.zeilen where z.text.hasPrefix("* LIST ") {
            let t = z.text
            guard let fz = t.range(of: "\\(([^)]*)\\)", options: .regularExpression) else { continue }
            let flags = t[fz].lowercased()
            var rest = t[fz.upperBound...].trimmingCharacters(in: .whitespaces)
            // Trennzeichen überspringen ("/" oder NIL)
            if rest.hasPrefix("\"") { if let e = rest.dropFirst().firstIndex(of: "\"") { rest = String(rest[rest.index(after: e)...]).trimmingCharacters(in: .whitespaces) } }
            else if rest.uppercased().hasPrefix("NIL") { rest = String(rest.dropFirst(3)).trimmingCharacters(in: .whitespaces) }
            var pfad = rest
            if rest == "\u{1}", let lit = z.literale.last { pfad = txt(lit) }
            else if rest.hasPrefix("\"") && rest.hasSuffix("\"") && rest.count >= 2 { pfad = String(rest.dropFirst().dropLast()).replacingOccurrences(of: "\\\"", with: "\"").replacingOccurrences(of: "\\\\", with: "\\") }
            var sonder = ""
            for s in ["\\sent", "\\trash", "\\junk", "\\drafts", "\\archive", "\\all"] where flags.contains(s) { sonder = "\\" + s.dropFirst(1).prefix(1).uppercased() + s.dropFirst(2) }
            let name = Imap.utf7(String(pfad.split(separator: "/").last ?? Substring(pfad)).components(separatedBy: ".").last ?? pfad)
            out.append(Ordner(pfad: pfad, name: name, sonder: sonder, waehlbar: !flags.contains("\\noselect") && !flags.contains("\\nonexistent")))
        }
        return out
    }
    /// Modifiziertes UTF-7 der Ordnernamen (RFC 3501) lesbar machen
    static func utf7(_ s: String) -> String {
        guard s.contains("&") else { return s }
        var out = "", i = s.startIndex
        while i < s.endIndex {
            let c = s[i]
            if c == "&", let e = s[i...].firstIndex(of: "-") {
                let teil = s[s.index(after: i)..<e]
                if teil.isEmpty { out += "&" } else {
                    var b = teil.replacingOccurrences(of: ",", with: "/")
                    while b.count % 4 != 0 { b += "=" }
                    if let d = Data(base64Encoded: b), let u = String(data: d, encoding: .utf16BigEndian) { out += u }
                }
                i = s.index(after: e)
            } else { out.append(c); i = s.index(after: i) }
        }
        return out
    }

    /// FETCH-Antworten: UID, FLAGS und der erste Literal-Block
    struct Abruf { var uid: Int; var gelesen: Bool; var daten: Data }
    func abrufe(_ r: Antwort) -> [Abruf] {
        r.zeilen.compactMap { z in
            guard z.text.contains(" FETCH ("), let ur = z.text.range(of: "UID (\\d+)", options: .regularExpression),
                  let uid = Int(z.text[ur].dropFirst(4)) else { return nil }
            let flags = z.text.range(of: "FLAGS \\(([^)]*)\\)", options: .regularExpression).map { String(z.text[$0]) } ?? ""
            return Abruf(uid: uid, gelesen: flags.contains("\\Seen"), daten: z.literale.first ?? Data())
        }
    }
}

final class Smtp {
    private let l: Leitung
    init(host: String, port: Int) throws {
        l = try Leitung(host: host, port: port, tls: port == 465)
        let (c, t) = try antwort()
        guard c == 220 else { throw MailFehler("Greeting never received " + t, stufe: "smtp") }
        var (c2, t2) = try befehl("EHLO lumen.local")
        guard c2 == 250 else { throw MailFehler(t2, stufe: "smtp") }
        if port != 465 {
            if t2.uppercased().contains("STARTTLS") {
                let (c3, t3) = try befehl("STARTTLS")
                guard c3 == 220 else { throw MailFehler(t3, stufe: "smtp") }
                l.tlsEin(); l.verwerfen() // nichts verwenden, was vor der Verschlüsselung ankam
                (c2, t2) = try befehl("EHLO lumen.local")
                guard c2 == 250 else { throw MailFehler(t2, stufe: "smtp") }
            } else { throw MailFehler("Der Ausgangsserver bietet keine Verschlüsselung an.", stufe: "smtp") }
        }
    }
    private func antwort() throws -> (Int, String) {
        var text = ""
        while true {
            let z = txt(try l.zeile())
            text += (text.isEmpty ? "" : "\n") + z
            if z.count < 4 || z[z.index(z.startIndex, offsetBy: 3)] != "-" { return (Int(z.prefix(3)) ?? 0, text) }
        }
    }
    @discardableResult
    func befehl(_ s: String) throws -> (Int, String) { try l.schreiben(s + "\r\n"); return try antwort() }
    func anmelden(_ user: String, _ pass: String) throws {
        let p = Data(("\u{0}" + user + "\u{0}" + pass).utf8).base64EncodedString()
        let (c, t) = try befehl("AUTH PLAIN " + p)
        guard c == 235 else { throw MailFehler(t, auth: true, stufe: "smtp") }
    }
    func senden(von: String, an: [String], roh: Data) throws {
        var (c, t) = try befehl("MAIL FROM:<" + von + ">")
        guard c == 250 else { throw MailFehler(t, stufe: "smtp") }
        for a in an { (c, t) = try befehl("RCPT TO:<" + a + ">"); guard c == 250 || c == 251 else { throw MailFehler(t, stufe: "smtp") } }
        (c, t) = try befehl("DATA")
        guard c == 354 else { throw MailFehler(t, stufe: "smtp") }
        // Punkte am Zeilenanfang verdoppeln
        var s = txt(roh).replacingOccurrences(of: "\r\n.", with: "\r\n..")
        if s.hasPrefix(".") { s = "." + s }
        l.frist = 180   // der Anbieter prüft grosse Mails, bevor er antwortet
        defer { l.frist = 45 }
        try l.schreiben(s + "\r\n.\r\n")
        (c, t) = try antwort()
        guard c == 250 else { throw MailFehler(t, stufe: "smtp") }
    }
    func ende() { _ = try? befehl("QUIT") }
}
