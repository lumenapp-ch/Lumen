import Foundation

// Adressfilter: Sperrliste, Stichwörter, eigene Listen und SafeSearch – alles lokal.
// Gleiche Regeln wie in der Mac-App (lib/filter.js).

enum FilterDecision: Equatable {
    case allow
    case block
    case redirect(URL)
}

final class DomainFilter: @unchecked Sendable {
    static let shared = DomainFilter()

    private let queue = DispatchQueue(label: "lumen.filter")
    private var base: Set<String>?
    private var extended: Set<String>?

    /// Lädt die Listen im Hintergrund, damit die erste Seite nicht warten muss.
    func prepare(_ s: FilterSettings) {
        queue.async {
            if s.blockDomains && self.base == nil { self.base = Self.loadBase() }
            if s.blockDomains && s.blockExtended && self.extended == nil { self.extended = Self.loadExtended() }
        }
    }

    private static func lines(_ text: String) -> Set<String> {
        Set(text.split(separator: "\n").map { String($0) })
    }
    private static func loadBase() -> Set<String> {
        guard let text = try? String(contentsOf: Bundle.main.resourceURL!.appendingPathComponent("Web/domains.txt"),
                                     encoding: .utf8) else { return [] }
        return lines(text)
    }
    private static func loadExtended() -> Set<String> {
        guard let data = try? Data(contentsOf: Bundle.main.resourceURL!.appendingPathComponent("Web/domains_extended.deflate")),
              let raw = try? (data as NSData).decompressed(using: .zlib) as Data,
              let text = String(data: raw, encoding: .utf8) else { return [] }
        return lines(text)
    }

    private static func inSet(_ host: String, _ set: Set<String>) -> Bool {
        let parts = host.split(separator: ".")
        guard parts.count >= 2 else { return false }
        for i in 0..<(parts.count - 1) where set.contains(parts[i...].joined(separator: ".")) { return true }
        return false
    }

    static func hostMatches(_ host: String, _ list: [String]) -> Bool {
        let h = host.lowercased()
        return list.contains { h == $0 || h.hasSuffix("." + $0) }
    }

    /// Eigene Lumen-Website (mit Begleiter): keine Bild-, Video- und Textprüfung. Nur genau
    /// https://lumenapp-ch.github.io/Lumen/…, nicht github.io allgemein (wie mac-app/lib/eigene-seite.js).
    static func eigeneSeite(_ url: URL?) -> Bool {
        guard let u = url, u.scheme?.lowercased() == "https", u.host?.lowercased() == "lumenapp-ch.github.io",
              u.port == nil, u.user == nil, u.password == nil else { return false }
        let p = u.path.lowercased()
        return p == "/lumen" || p.hasPrefix("/lumen/")
    }

    /// Rückmeldeformular der eigenen Website (alle Sprachen): auf dem iPhone eines Kindes zu, damit der Herausgeber nichts von ihm bekommt
    static func rueckmeldeSeite(_ url: URL?) -> Bool {
        guard let u = url, u.host?.lowercased() == "lumenapp-ch.github.io" else { return false }
        return u.lastPathComponent.lowercased().hasPrefix("rueckmeldung")
    }

    static func cleanHost(_ url: URL) -> String {
        var h = (url.host ?? "").lowercased()
        while h.hasSuffix(".") { h.removeLast() }
        if h.hasPrefix("www.") { h.removeFirst(4) }
        return h
    }

    /// - geprueft: Adressen, die die Nachprüfung bestanden haben (Nachpruefung.swift); sie heben nur einen Verdacht auf, keine sichere Sperre
    func check(_ url: URL, _ s: FilterSettings, geprueft: Set<String> = [], tiefe: Int = 0) -> FilterDecision {
        guard let scheme = url.scheme?.lowercased(), scheme == "http" || scheme == "https" else { return .allow }
        guard s.enabled else { return .allow }
        // Einheitliche Schreibweise der Adresse, damit alle Regeln dasselbe vergleichen
        if tiefe < 2, (url.host ?? "").hasSuffix("."), let gleich = Suche.einheitlich(url) {
            let r = check(gleich, s, geprueft: geprueft, tiefe: tiefe + 1)
            return r == .allow ? .redirect(gleich) : r
        }
        let host = Self.cleanHost(url)
        if Self.hostMatches(host, s.allowlist) { return .allow }
        if Self.hostMatches(host, s.blocklist) { return .block }
        let ok = geprueft.contains(host) && Suche.nurVerdacht(host)
        if s.blockKeywords, !ok, Suche.stichwort(host) { return .block }
        if s.blockKeywords, Suche.kiAdresse(url) { return .block }
        if s.blockDomains, !ok, Suche.oeffentlicheIp(url.host ?? "") { return .block }
        if s.blockDomains {
            let sets: [Set<String>] = queue.sync {
                if base == nil { base = Self.loadBase() }
                if s.blockExtended && !ok && extended == nil { extended = Self.loadExtended() }
                return s.blockExtended && !ok ? [base!, extended!] : [base!]
            }
            if sets.contains(where: { Self.inSet(host, $0) }) { return .block }
            // Web-Proxys zeigen beliebige Seiten unter der eigenen Adresse (wie mac-app/lib/filter.js)
            if !ok, Suche.proxyHost(host) { return .block }
        }
        // Archive, Übersetzer, Cache: die eingebettete Adresse mitprüfen
        if tiefe < 2, let innen = Suche.eingebettet(url) {
            var ohne = s; ohne.safeSearch = false
            if check(innen, ohne, geprueft: geprueft, tiefe: tiefe + 1) == .block { return .block }
        }
        if s.safeSearch, let r = Suche.sucheSicher(url) { return r }
        return .allow
    }

    /// Name der Seite, wenn sie nur aus Verdacht gesperrt ist (wie filter.verdacht am Mac), sonst nil
    func verdacht(_ url: URL, _ s: FilterSettings) -> String? {
        guard check(url, s) == .block else { return nil }
        let host = Self.cleanHost(url)
        return check(url, s, geprueft: [host]) == .block ? nil : host
    }
}
