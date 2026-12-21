import Foundation

/// Mails lesen und schreiben (MIME, RFC 5322/2045/2047): Kopfzeilen, Teile, Kodierungen, Zeichensätze.
enum Mime {
    struct Teil {
        var kopf: [(String, String)] = []
        var koerper = Data()
        func h(_ n: String) -> String? { kopf.first { $0.0.caseInsensitiveCompare(n) == .orderedSame }?.1 }
        var typ: String { (h("Content-Type") ?? "text/plain").split(separator: ";").first.map { $0.trimmingCharacters(in: .whitespaces).lowercased() } ?? "text/plain" }
        func param(_ kopfName: String, _ p: String) -> String? {
            guard let v = h(kopfName) else { return nil }
            for teil in Mime.parameterTeile(v).dropFirst() {
                let kv = teil.split(separator: "=", maxSplits: 1).map { $0.trimmingCharacters(in: .whitespaces) }
                guard kv.count == 2, kv[0].lowercased() == p.lowercased() || kv[0].lowercased() == p.lowercased() + "*" else { continue }
                var w = kv[1]
                if w.hasPrefix("\"") && w.hasSuffix("\"") && w.count >= 2 { w = String(w.dropFirst().dropLast()) }
                if kv[0].hasSuffix("*"), let r = w.range(of: "''") { w = String(w[r.upperBound...]).removingPercentEncoding ?? w }
                return w
            }
            return nil
        }
    }

    static func parameterTeile(_ v: String) -> [String] {
        var out: [String] = [], cur = "", q = false
        for c in v {
            if c == "\"" { q.toggle() }
            if c == ";" && !q { out.append(cur); cur = "" } else { cur.append(c) }
        }
        out.append(cur)
        return out
    }

    /// Kopf und Körper trennen; Kopfzeilen entfalten
    static func zerlegen(_ d: Data) -> Teil {
        var t = Teil()
        let crlf = Data("\r\n\r\n".utf8), lf = Data("\n\n".utf8)
        let r1 = d.range(of: crlf), r2 = d.range(of: lf)
        let r = [r1, r2].compactMap { $0 }.min { $0.lowerBound < $1.lowerBound }
        let kopfDaten = r.map { d[d.startIndex..<$0.lowerBound] } ?? d[...]
        t.koerper = r.map { Data(d[$0.upperBound...]) } ?? Data()
        let kopfText = String(data: Data(kopfDaten), encoding: .utf8) ?? String(data: Data(kopfDaten), encoding: .isoLatin1) ?? ""
        var zeilen: [String] = []
        for z in kopfText.replacingOccurrences(of: "\r\n", with: "\n").split(separator: "\n", omittingEmptySubsequences: false) {
            if let f = z.first, f == " " || f == "\t", !zeilen.isEmpty { zeilen[zeilen.count - 1] += " " + z.trimmingCharacters(in: .whitespaces) }
            else { zeilen.append(String(z)) }
        }
        for z in zeilen {
            guard let i = z.firstIndex(of: ":") else { continue }
            t.kopf.append((String(z[..<i]).trimmingCharacters(in: .whitespaces), String(z[z.index(after: i)...]).trimmingCharacters(in: .whitespaces)))
        }
        return t
    }

    static func unterTeile(_ t: Teil) -> [Teil] {
        guard t.typ.hasPrefix("multipart/"), let b = t.param("Content-Type", "boundary"), !b.isEmpty else { return [] }
        let grenze = Data(("--" + b).utf8)
        var out: [Teil] = []
        var pos = t.koerper.startIndex
        var start: Data.Index?
        while let r = t.koerper.range(of: grenze, in: pos..<t.koerper.endIndex) {
            if let s = start {
                var ende = r.lowerBound
                if ende > s, t.koerper[ende - 1] == 0x0A { ende -= 1; if ende > s, t.koerper[ende - 1] == 0x0D { ende -= 1 } }
                out.append(zerlegen(Data(t.koerper[s..<max(s, ende)])))
            }
            var nach = r.upperBound
            if nach + 1 < t.koerper.endIndex, t.koerper[nach] == 0x2D, t.koerper[nach + 1] == 0x2D { return out }   // «--» = Ende
            while nach < t.koerper.endIndex, t.koerper[nach] != 0x0A { nach += 1 }
            nach = min(t.koerper.endIndex, nach + 1)
            start = nach; pos = nach
        }
        if let s = start, s < t.koerper.endIndex { out.append(zerlegen(Data(t.koerper[s...]))) }   // abgeschnittene Mail (Vorschau)
        return out
    }

    static func dekodiert(_ t: Teil) -> Data {
        let cte = (t.h("Content-Transfer-Encoding") ?? "").lowercased()
        if cte.contains("base64") {
            let s = String(decoding: t.koerper, as: UTF8.self).filter { !$0.isWhitespace }
            var b = String(s.prefix(s.count - s.count % 4))
            if b.isEmpty { b = s }
            return Data(base64Encoded: b) ?? Data()
        }
        if cte.contains("quoted-printable") { return qp(t.koerper, unterstrich: false) }
        return t.koerper
    }
    static func qp(_ d: Data, unterstrich: Bool) -> Data {
        var out = Data(), i = d.startIndex
        func hex(_ c: UInt8) -> UInt8? {
            switch c { case 48...57: return c - 48; case 65...70: return c - 55; case 97...102: return c - 87; default: return nil }
        }
        while i < d.endIndex {
            let c = d[i]
            if c == 0x3D {
                if i + 1 < d.endIndex, d[i + 1] == 0x0A { i += 2; continue }
                if i + 2 < d.endIndex, d[i + 1] == 0x0D, d[i + 2] == 0x0A { i += 3; continue }
                if i + 2 < d.endIndex, let a = hex(d[i + 1]), let b = hex(d[i + 2]) { out.append(a << 4 | b); i += 3; continue }
            }
            out.append(unterstrich && c == 0x5F ? 0x20 : c); i += 1
        }
        return out
    }
    static func text(_ d: Data, charset: String?) -> String {
        let cs = (charset ?? "utf-8").lowercased().trimmingCharacters(in: CharacterSet(charactersIn: "\" "))
        if cs == "utf-8" || cs == "utf8" || cs == "us-ascii" { return String(data: d, encoding: .utf8) ?? String(decoding: d, as: UTF8.self) }
        let e = CFStringConvertIANACharSetNameToEncoding(cs as CFString)
        if e != kCFStringEncodingInvalidId, let s = String(data: d, encoding: String.Encoding(rawValue: CFStringConvertEncodingToNSStringEncoding(e))) { return s }
        return String(data: d, encoding: .utf8) ?? String(data: d, encoding: .isoLatin1) ?? ""
    }
    /// =?utf-8?B?…?= und =?iso-8859-1?Q?…?= in Kopfzeilen
    static func wort(_ s: String) -> String {
        guard s.contains("=?") else { return s }
        let re = try! NSRegularExpression(pattern: "=\\?([^?]+)\\?([bBqQ])\\?([^?]*)\\?=(\\s+(?==\\?))?")
        var out = "", pos = s.startIndex
        for m in re.matches(in: s, range: NSRange(s.startIndex..., in: s)) {
            guard let r = Range(m.range, in: s), let cr = Range(m.range(at: 1), in: s), let er = Range(m.range(at: 2), in: s), let tr = Range(m.range(at: 3), in: s) else { continue }
            out += s[pos..<r.lowerBound]
            let cs = String(s[cr]).split(separator: "*").first.map(String.init) ?? "utf-8"
            let roh = String(s[tr])
            let d: Data = s[er].lowercased() == "b" ? (Data(base64Encoded: roh.padding(toLength: (roh.count + 3) / 4 * 4, withPad: "=", startingAt: 0)) ?? Data()) : qp(Data(roh.utf8), unterstrich: true)
            out += text(d, charset: cs)
            pos = r.upperBound
        }
        out += s[pos...]
        return out
    }

    struct Adresse { var name: String; var adresse: String }
    static func adressen(_ roh: String?) -> [Adresse] {
        guard let roh, !roh.isEmpty else { return [] }
        var teile: [String] = [], cur = "", q = false, w = 0
        for c in roh {
            if c == "\"" { q.toggle() }
            if !q { if c == "<" { w += 1 } else if c == ">" { w -= 1 } }
            if c == "," && !q && w <= 0 { teile.append(cur); cur = "" } else { cur.append(c) }
        }
        teile.append(cur)
        return teile.compactMap { t in
            let t = t.trimmingCharacters(in: .whitespaces)
            if t.isEmpty { return nil }
            if let a = t.lastIndex(of: "<"), let e = t.lastIndex(of: ">"), a < e {
                var n = String(t[..<a]).trimmingCharacters(in: .whitespaces)
                if n.hasPrefix("\"") && n.hasSuffix("\"") && n.count >= 2 { n = String(n.dropFirst().dropLast()).replacingOccurrences(of: "\\\"", with: "\"") }
                return Adresse(name: wort(n), adresse: String(t[t.index(after: a)..<e]).trimmingCharacters(in: .whitespaces))
            }
            return Adresse(name: "", adresse: t)
        }
    }
    static func datum(_ s: String?) -> Date? {
        guard var s = s?.trimmingCharacters(in: .whitespaces), !s.isEmpty else { return nil }
        if let k = s.range(of: "\\s*\\([^)]*\\)$", options: .regularExpression) { s.removeSubrange(k) }
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX")
        for fmt in ["EEE, d MMM yyyy HH:mm:ss Z", "d MMM yyyy HH:mm:ss Z", "EEE, d MMM yyyy HH:mm Z", "EEE, d MMM yy HH:mm:ss Z", "EEE, d MMM yyyy HH:mm:ss zzz"] {
            f.dateFormat = fmt; if let d = f.date(from: s) { return d }
        }
        return nil
    }

    struct Mail {
        var betreff = "", von: [Adresse] = [], an: [Adresse] = [], datum: Date?
        var text = "", html = "", messageId = "", references: [String] = []
        var bilder: [(cid: String, typ: String, daten: Data)] = []
        var werbung = false
    }
    static func lesen(_ d: Data) -> Mail {
        let t = zerlegen(d)
        var m = Mail()
        m.betreff = wort(t.h("Subject") ?? "")
        m.von = adressen(t.h("From").map(wort))
        m.an = adressen(t.h("To").map(wort))
        m.datum = datum(t.h("Date"))
        m.messageId = t.h("Message-ID") ?? ""
        m.references = (t.h("References") ?? "").split(whereSeparator: { $0 == " " || $0 == "\t" }).map(String.init).filter { $0.hasPrefix("<") }
        let h = t.kopf.map { $0.0.lowercased() + ": " + $0.1.lowercased() }.joined(separator: "\n")
        m.werbung = h.range(of: "list-unsubscribe:|precedence:\\s*(bulk|list)|list-id:|x-spam-flag:\\s*yes|x-spam-status:\\s*yes", options: .regularExpression) != nil
        func gehe(_ p: Teil, tiefe: Int) {
            guard tiefe < 8 else { return }
            let typ = p.typ
            if typ.hasPrefix("multipart/") { for u in unterTeile(p) { gehe(u, tiefe: tiefe + 1) }; return }
            if typ == "message/rfc822" { return }
            let anhang = (p.h("Content-Disposition") ?? "").lowercased().hasPrefix("attachment")
            if typ == "text/plain" && !anhang && m.text.isEmpty { m.text = text(dekodiert(p), charset: p.param("Content-Type", "charset")); return }
            if typ == "text/html" && !anhang && m.html.isEmpty { m.html = text(dekodiert(p), charset: p.param("Content-Type", "charset")); return }
            if typ.hasPrefix("image/"), m.bilder.count < 40 {
                let cid = (p.h("Content-ID") ?? "").trimmingCharacters(in: CharacterSet(charactersIn: "<> "))
                let d = dekodiert(p); if d.count < 4_000_000 { m.bilder.append((cid, typ, d)) }
            }
        }
        gehe(t, tiefe: 0)
        return m
    }
    /// Kurze Vorschau aus den ersten Kilobytes
    static func vorschau(_ m: Mail) -> String {
        var t = m.text
        if t.isEmpty && !m.html.isEmpty {
            t = m.html.replacingOccurrences(of: "<style[\\s\\S]*?</style>", with: " ", options: [.regularExpression, .caseInsensitive])
                .replacingOccurrences(of: "<[^>]+>", with: " ", options: .regularExpression)
                .replacingOccurrences(of: "&nbsp;", with: " ").replacingOccurrences(of: "&[a-z#0-9]+;", with: " ", options: [.regularExpression, .caseInsensitive])
        }
        t = t.replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression).trimmingCharacters(in: .whitespaces)
        if t.range(of: "^[A-Za-z0-9+/=]{60,}", options: .regularExpression) != nil { return "" }
        return String(t.prefix(160))
    }

    // MARK: Schreiben

    static func kopfWort(_ s: String) -> String {
        guard s.unicodeScalars.contains(where: { $0.value > 126 || $0.value < 32 }) else { return s }
        return "=?UTF-8?B?" + Data(s.utf8).base64EncodedString() + "?="
    }
    static func bauen(vonName: String, von: String, an: String, betreff: String, text: String, inReplyTo: String? = nil, references: [String] = []) -> Data {
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "EEE, d MMM yyyy HH:mm:ss Z"
        let domain = von.split(separator: "@").last.map(String.init) ?? "lumen.local"
        let n = kopfWort(vonName.replacingOccurrences(of: "\"", with: ""))
        let absender = vonName.isEmpty ? von : (n.hasPrefix("=?") ? n : "\"" + n + "\"") + " <" + von + ">"
        var k = [
            "From: " + absender,
            "To: " + an,
            "Subject: " + kopfWort(betreff),
            "Date: " + f.string(from: Date()),
            "Message-ID: <" + UUID().uuidString.lowercased() + "@" + domain + ">",
            "MIME-Version: 1.0",
            "Content-Type: text/plain; charset=utf-8",
            "Content-Transfer-Encoding: base64"
        ]
        if let inReplyTo, !inReplyTo.isEmpty { k.append("In-Reply-To: " + inReplyTo) }
        if !references.isEmpty { k.append("References: " + references.joined(separator: " ")) }
        let b64 = Data(text.replacingOccurrences(of: "\r\n", with: "\n").replacingOccurrences(of: "\n", with: "\r\n").utf8).base64EncodedString(options: [.lineLength76Characters, .endLineWithCarriageReturn, .endLineWithLineFeed])
        return Data((k.joined(separator: "\r\n") + "\r\n\r\n" + b64 + "\r\n").utf8)
    }
}
