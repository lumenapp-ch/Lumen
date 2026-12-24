import Foundation
import Network
import UIKit

/// «Zuhause schützen» (24.12.): Anleitung für einen Familienfilter im Router und eine Prüfung, ob er wirkt. Seite und Urteil wie am Mac
/// (mac-app/ui/zuhause.html, mac-app/lib/zuhause.js). Am iPhone prüft Lumen nur auf Tippen, denn es ist oft in fremden WLANs.
/// Gefragt werden nur der Router selbst und das System, mit gewöhnlichen Adressanfragen. Nichts davon geht an uns.
@MainActor
enum Zuhause {
    static var an: Bool { AppStore.shared.settings.zuhauseSchutz && !Kinder.shared.aktiv }

    private struct Dienst { let name: String, v4: [String], v6: [String], privat: String, seite: String
        var json: [String: Any] { ["name": name, "v4": v4, "v6": v6, "privat": privat, "seite": seite] }
    }
    private static let dienste: [String: Dienst] = [
        "cleanbrowsing": Dienst(name: "CleanBrowsing Family", v4: ["185.228.168.168", "185.228.169.168"], v6: ["2a0d:2a00:1::", "2a0d:2a00:2::"],
                                privat: "family-filter-dns.cleanbrowsing.org", seite: "https://cleanbrowsing.org/filters/"),
        "cloudflare": Dienst(name: "Cloudflare für Familien", v4: ["1.1.1.3", "1.0.0.3"], v6: ["2606:4700:4700::1113", "2606:4700:4700::1003"],
                             privat: "family.cloudflare-dns.com", seite: "https://blog.cloudflare.com/introducing-1-1-1-1-for-families/")
    ]

    private struct Stand: Codable {
        var dienst = "cleanbrowsing"
        var router = ""
        var urteil: String?
        var zeit: Double?
    }
    private static let datei: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("zuhause.json")
    }()
    private static func laden() -> Stand { (try? Data(contentsOf: datei)).flatMap { try? JSONDecoder().decode(Stand.self, from: $0) } ?? Stand() }
    private static func sichern(_ s: Stand) {
        guard let d = try? JSONEncoder().encode(s) else { return }
        try? d.write(to: datei, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    static func handle(_ cmd: String, _ arg: Any?, page: String) async -> Any? {
        guard page == "zuhause.html" else { return nil }
        guard an else { return ["aus": true] }
        var s = laden()
        switch cmd {
        case "info":
            var letzte: Any = NSNull()
            if let u = s.urteil, let z = s.zeit { letzte = ["urteil": u, "zeit": z] as [String: Any] }
            return ["dienste": dienste.mapValues(\.json), "dienst": s.dienst, "router": s.router, "letzte": letzte, "plattform": "ios"] as [String: Any]
        case "pruefen":
            let r = await pruefen()
            s = laden()
            s.urteil = r["urteil"] as? String; s.zeit = r["zeit"] as? Double
            sichern(s)
            return r
        case "wahl":
            guard let a = arg as? [String: Any] else { return nil }
            if let d = a["dienst"] as? String, dienste[d] != nil { s.dienst = d }
            if let r = a["router"] as? String, r.range(of: "^[a-z]{0,12}$", options: .regularExpression) != nil { s.router = r }
            sichern(s)
            return true
        case "kopieren":
            guard let t = arg as? String, t.count < 200 else { return nil }
            UIPasteboard.general.string = t
            return true
        case "router":
            guard let gw = await wlanRouter() else { return false }
            guard let u = URL(string: s.router == "fritzbox" ? "http://fritz.box/" : "http://\(gw)/") else { return false }
            Navigation.shared.openInBrowser(url: u)
            return true
        case "webseite":
            guard let d = arg as? String, let u = dienste[d].flatMap({ URL(string: $0.seite) }) else { return nil }
            Navigation.shared.openInBrowser(url: u)
            return true
        default: return nil
        }
    }

    // MARK: Prüfung

    // Bekannte Seiten, die jeder Familienfilter sperrt, und eine harmlose Gegenprobe (wie lib/zuhause.js)
    nonisolated private static let sperren = ["pornhub.com", "xvideos.com"], harmlos = "wikipedia.org"
    private static let safeIps: Set<String> = ["216.239.38.120"], ytIps: Set<String> = ["216.239.38.119", "216.239.38.120"]

    private static func pruefen() async -> [String: Any] {
        let zeit = Date().timeIntervalSince1970 * 1000
        guard let gw = await wlanRouter() else { return ["urteil": "offline", "zeit": zeit] }
        // Beim ersten Mal wartet die Anfrage auf die Erlaubnis fürs lokale Netzwerk: darum die erste Frage geduldig wiederholen
        var erste: [String]?
        for _ in 0..<7 {
            erste = await NamensFrage.router(gw, harmlos)
            if erste != nil { break }
        }
        var router: [String: Any]?
        if let e = erste, !istSperre(e) {
            async let a = NamensFrage.router(gw, sperren[0]), b = NamensFrage.router(gw, sperren[1])
            async let g = NamensFrage.router(gw, "www.google.com"), y = NamensFrage.router(gw, "www.youtube.com")
            let proben = await [a, b], google = await g ?? [], youtube = await y ?? []
            router = ["gesperrt": proben.allSatisfy { $0.map(istSperre) ?? false },
                      "safe": !safeIps.isDisjoint(with: google), "yt": !ytIps.isDisjoint(with: youtube)]
        }
        // Der Weg, den das iPhone selbst nimmt (auch IPv6, VPN oder Privat-Relay)
        let probe = await NamensFrage.system(harmlos)
        let systemDa = probe.map { !istSperre($0) } ?? false
        async let c = NamensFrage.system(sperren[0]), d = NamensFrage.system(sperren[1])
        let system = await [c, d], geraetSperrt = systemDa && system.allSatisfy { $0.map(istSperre) ?? false }
        let routerSperrt = router?["gesperrt"] as? Bool ?? false
        let urteil: String
        if router == nil && !systemDa { urteil = "offline" }
        else if routerSperrt { urteil = geraetSperrt || !systemDa ? "ok" : "teil" }
        else { urteil = geraetSperrt ? "geraet" : "nein" }
        var r: [String: Any] = ["urteil": urteil, "zeit": zeit, "gateway": gw]
        if let router { r["router"] = router }
        return r
    }
    /// Keine echte Adresse: gesperrt
    nonisolated private static func istSperre(_ ips: [String]) -> Bool { ips.allSatisfy { $0 == "0.0.0.0" || $0 == "::" || $0 == "::1" || $0.hasPrefix("127.") } }

    /// Adresse des Routers im WLAN; nil ohne WLAN
    private static func wlanRouter() async -> String? {
        let m = NWPathMonitor(requiredInterfaceType: .wifi)
        defer { m.cancel() }
        let einmal = Einmal<String?>()
        return await withCheckedContinuation { k in
            einmal.k = k
            m.pathUpdateHandler = { p in
                guard p.status == .satisfied else { einmal.fertig(nil); return }
                for g in p.gateways {
                    if case .hostPort(host: let h, port: _) = g, case .ipv4(let a) = h { einmal.fertig(a.rawValue.map { String($0) }.joined(separator: ".")); return }
                }
                einmal.fertig(nil)
            }
            m.start(queue: .global())
            DispatchQueue.global().asyncAfter(deadline: .now() + 3) { einmal.fertig(nil) }
        }
    }
}

/// Antwort genau einmal weitergeben, auch wenn Netz und Zeitgrenze zugleich eintreffen
private final class Einmal<T>: @unchecked Sendable {
    private let schloss = NSLock()
    var k: CheckedContinuation<T, Never>?
    func fertig(_ w: T) {
        schloss.lock(); let x = k; k = nil; schloss.unlock()
        x?.resume(returning: w)
    }
}

/// Eine Adressanfrage (DNS, A). nil: keine Antwort; leer: der Namensserver kennt oder nennt die Adresse nicht.
enum NamensFrage {
    /// Direkt an den Router (UDP, Port 53)
    static func router(_ server: String, _ host: String) async -> [String]? {
        let nr = UInt16.random(in: 1...UInt16.max)
        let v = NWConnection(host: NWEndpoint.Host(server), port: 53, using: .udp)
        defer { v.cancel() }
        let einmal = Einmal<[String]?>()
        return await withCheckedContinuation { k in
            einmal.k = k
            v.stateUpdateHandler = { z in
                if case .failed = z { einmal.fertig(nil) }
                guard case .ready = z else { return }
                v.send(content: paket(host, nr), completion: .contentProcessed { f in if f != nil { einmal.fertig(nil) } })
                v.receiveMessage { d, _, _, _ in einmal.fertig(d.flatMap { antwort([UInt8]($0), nr) }) }
            }
            v.start(queue: .global())
            DispatchQueue.global().asyncAfter(deadline: .now() + 3) { einmal.fertig(nil) }
        }
    }
    static func paket(_ host: String, _ nr: UInt16) -> Data {
        var p: [UInt8] = [UInt8(nr >> 8), UInt8(nr & 255), 1, 0, 0, 1, 0, 0, 0, 0, 0, 0]
        for t in host.split(separator: ".") { p.append(UInt8(min(t.utf8.count, 63))); p += Array(t.utf8.prefix(63)) }
        return Data(p + [0, 0, 1, 0, 1])
    }
    static func antwort(_ b: [UInt8], _ nr: UInt16) -> [String]? {
        guard b.count >= 12, b[0] == UInt8(nr >> 8), b[1] == UInt8(nr & 255), b[2] & 0x80 != 0 else { return nil }
        let code = b[3] & 15
        guard code == 0 else { return [2, 3, 5].contains(code) ? [] : nil }
        var i = 12
        func name() -> Bool {   // Namen nur überspringen
            while i < b.count {
                let n = Int(b[i])
                if n == 0 { i += 1; return true }
                if n & 0xC0 == 0xC0 { i += 2; return i <= b.count }
                i += n + 1
            }
            return false
        }
        for _ in 0..<(Int(b[4]) << 8 | Int(b[5])) { guard name() else { return nil }; i += 4 }
        var ips: [String] = []
        for _ in 0..<(Int(b[6]) << 8 | Int(b[7])) {
            guard name(), i + 10 <= b.count else { return nil }
            let art = Int(b[i]) << 8 | Int(b[i + 1]), n = Int(b[i + 8]) << 8 | Int(b[i + 9])
            i += 10
            guard i + n <= b.count else { return nil }
            if art == 1, n == 4 { ips.append(b[i..<i + 4].map { String($0) }.joined(separator: ".")) }
            i += n
        }
        return ips
    }
    /// So, wie das iPhone die Adresse selbst findet
    static func system(_ host: String) async -> [String]? {
        let einmal = Einmal<[String]?>()
        return await withCheckedContinuation { k in
            einmal.k = k
            DispatchQueue.global().async {
                var frage = addrinfo(), liste: UnsafeMutablePointer<addrinfo>?
                frage.ai_socktype = SOCK_STREAM
                let f = getaddrinfo(host, nil, &frage, &liste)
                defer { if let liste { freeaddrinfo(liste) } }
                guard f == 0 else { einmal.fertig(f == EAI_NONAME || f == EAI_NODATA ? [] : nil); return }
                var ips: [String] = [], p = liste
                while let a = p {
                    var text = [CChar](repeating: 0, count: Int(NI_MAXHOST))
                    if getnameinfo(a.pointee.ai_addr, a.pointee.ai_addrlen, &text, socklen_t(text.count), nil, 0, NI_NUMERICHOST) == 0 { ips.append(String(cString: text)) }
                    p = a.pointee.ai_next
                }
                einmal.fertig(ips)
            }
            DispatchQueue.global().asyncAfter(deadline: .now() + 6) { einmal.fertig(nil) }
        }
    }
}
