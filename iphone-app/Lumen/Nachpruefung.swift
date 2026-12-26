import Foundation
import JavaScriptCore
import WebKit

/// Nachprüfung verdächtiger Adressen (Regeln in mac-app/lib/nachpruefung.js): Ist eine Adresse nur wegen eines Wortes im Namen oder
/// der erweiterten Liste gesperrt, liest Lumen die Seite und ihre Startseite und entscheidet nach dem Inhalt. Alles auf dem Gerät.
/// Auf dem iPhone eines Kindes gibt es sie nicht: Dort bleibt es bei der Sperre, bis die Eltern die Seite öffnen.
@MainActor
final class Nachpruefung {
    static let shared = Nachpruefung()

    /// Nur im Arbeitsspeicher: harmlos einen Tag, sonst zehn Minuten
    private var geprueft: [String: Date] = [:]
    private var durchgefallen: [String: Date] = [:]
    private var laufend: [String: Task<Void, Never>] = [:]

    var offen: Set<String> {
        guard !Kinder.shared.aktiv else { return [] }
        let jetzt = Date()
        return Set(geprueft.filter { $0.value > jetzt }.keys)
    }
    /// Muss die Seite vor dem Entscheid gelesen werden?
    func noetig(_ url: URL, _ s: FilterSettings) -> String? {
        guard !Kinder.shared.aktiv, s.enabled, DomainFilter.shared.check(url, s, geprueft: offen) == .block,
              let host = DomainFilter.shared.verdacht(url, s), (durchgefallen[host] ?? .distantPast) < Date() else { return nil }
        return host
    }

    func pruefen(_ host: String, _ url: URL, kennung: String?) async {
        if let t = laufend[host] { await t.value; return }
        let t = Task { @MainActor in
            let seiten = await Regeln.shared.seiten(url.absoluteString)
            guard !seiten.isEmpty else { return }
            var texte: [String] = []
            await withTaskGroup(of: String?.self) { g in
                for a in seiten { g.addTask { await Self.lesen(a, kennung) } }
                // Reihenfolge ist egal: Jede Seite trägt ihre Adresse vorne
                for await x in g { if let x { texte.append(x) } }
            }
            guard texte.count == seiten.count else { return }   // nicht lesbar: bleibt zu, beim nächsten Mal nochmals versuchen
            for x in texte {
                let teile = x.split(separator: "\n", maxSplits: 1, omittingEmptySubsequences: false)
                guard teile.count == 2, await Regeln.shared.harmlos(String(teile[1]), String(teile[0])) else {
                    durchgefallen[host] = Date().addingTimeInterval(600); return
                }
            }
            geprueft[host] = Date().addingTimeInterval(24 * 3600)
        }
        laufend[host] = t
        await t.value
        laufend[host] = nil
    }

    /// Adresse, Zeilenumbruch, HTML. nil: nicht erreichbar, keine Webseite oder Weiterleitung auf eine andere Website
    private nonisolated static func lesen(_ adresse: String, _ kennung: String?) async -> String? {
        // Apple lässt Abrufe ausserhalb der Webansicht nur verschlüsselt zu; fast alle Websites antworten auch so
        let sicher = adresse.lowercased().hasPrefix("http://") ? "https://" + adresse.dropFirst(7) : adresse
        guard let u = URL(string: sicher) else { return nil }
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = 7; c.timeoutIntervalForResource = 7
        c.httpShouldSetCookies = false; c.httpCookieAcceptPolicy = .never
        var rq = URLRequest(url: u)
        rq.setValue("text/html", forHTTPHeaderField: "Accept")
        if let kennung { rq.setValue(kennung, forHTTPHeaderField: "User-Agent") }
        let sitzung = URLSession(configuration: c)
        defer { sitzung.finishTasksAndInvalidate() }
        guard let (d, r) = try? await sitzung.data(for: rq), let h = r as? HTTPURLResponse, h.statusCode == 200, d.count < 8_000_000,
              let typ = h.mimeType?.lowercased(), typ == "text/html" || typ == "application/xhtml+xml",
              let ziel = h.url?.host?.lowercased(), Suche.stamm(ziel) == Suche.stamm(u.host?.lowercased() ?? "") else { return nil }
        let roh = d.prefix(1_500_000)
        var satz = String.Encoding.utf8
        if let n = h.textEncodingName {
            let k = CFStringConvertIANACharSetNameToEncoding(n as CFString)
            if k != kCFStringEncodingInvalidId { satz = String.Encoding(rawValue: CFStringConvertEncodingToNSStringEncoding(k)) }
        }
        return adresse + "\n" + (String(data: roh, encoding: satz) ?? String(decoding: roh, as: UTF8.self))
    }

    /// Das Urteil rechnet neben der Oberfläche, damit nichts stockt
    private actor Regeln {
        static let shared = Regeln()
        private lazy var modul: JSValue? = {
            guard let c = JSContext() else { return nil }
            c.evaluateScript("var TF = (function () { var module = { exports: {} };\n" + Self.text("textfilter.js") + "\nreturn module.exports; })();")
            c.evaluateScript("var NP = (function () { var module = { exports: {} }, require = function () { return TF; };\n" + Self.text("nachpruefung.js") + "\nreturn module.exports; })();")
            return c.objectForKeyedSubscript("NP")
        }()
        private static func text(_ n: String) -> String {
            (try? String(contentsOf: Bundle.main.resourceURL!.appendingPathComponent("Web/" + n), encoding: .utf8)) ?? ""
        }
        func seiten(_ url: String) -> [String] { modul?.objectForKeyedSubscript("seiten")?.call(withArguments: [url])?.toArray() as? [String] ?? [] }
        func harmlos(_ html: String, _ url: String) -> Bool {
            // Ohne klares Ja bleibt die Seite zu
            guard let v = modul?.objectForKeyedSubscript("harmlos")?.call(withArguments: [html, url]), v.isBoolean else { return false }
            return v.toBool()
        }
    }
}
