import Foundation

/// Später lesen (23.12.): gemerkte Seiten, gleich wie am Mac (spaeter-lesen.json) und im Abgleich («spaeterlesen»).
/// Zeiten in Millisekunden seit 1970, damit beide Geräte dieselben Werte haben.
struct GemerkteSeite: Codable, Identifiable, Equatable {
    var url: String
    var titel: String
    var at: Int
    var min = 0
    var gelesen = 0
    var geaendert = 0
    var id: String { url }
    var host: String {
        let h = URL(string: url)?.host?.lowercased() ?? ""
        return h.hasPrefix("www.") ? String(h.dropFirst(4)) : h
    }
}

@MainActor
final class SpaeterLesen: ObservableObject {
    static let shared = SpaeterLesen()
    @Published private(set) var liste: [GemerkteSeite] = []

    private struct Datei: Codable { var liste: [GemerkteSeite] }
    private static let datei: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("spaeter-lesen.json")
    }()
    private static var jetzt: Int { Int(Date().timeIntervalSince1970 * 1000) }

    private init() {
        guard let d = try? Data(contentsOf: Self.datei) else { return }
        if let j = try? JSONDecoder().decode(Datei.self, from: d) { liste = j.liste; return }
        // kaputte Datei beiseitelegen, nie überschreiben
        try? FileManager.default.moveItem(at: Self.datei, to: Self.datei.deletingPathExtension().appendingPathExtension("kaputt-\(Self.jetzt).json"))
    }
    private func sichern(_ neu: [GemerkteSeite]) {
        liste = Array(neu.sorted { $0.at > $1.at }.prefix(1000))
        guard let d = try? JSONEncoder().encode(Datei(liste: liste)) else { return }
        try? d.write(to: Self.datei, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    func hat(_ url: URL?) -> Bool {
        guard let u = url?.absoluteString else { return false }
        return liste.contains { $0.url == u && $0.gelesen == 0 }
    }
    func merken(_ url: URL, titel: String, minuten: Int = 0) {
        guard url.scheme == "https" || url.scheme == "http", url.absoluteString.count <= 2000 else { return }
        let u = url.absoluteString, z = Self.jetzt, alt = liste.first { $0.url == u }
        let name = String(titel.trimmingCharacters(in: .whitespacesAndNewlines).prefix(160))
        sichern([GemerkteSeite(url: u, titel: name.isEmpty ? alt?.titel ?? u : name, at: z, min: minuten > 0 ? minuten : alt?.min ?? 0, gelesen: 0, geaendert: z)] + liste.filter { $0.url != u })
    }
    func entfernen(_ url: String) { sichern(liste.filter { $0.url != url }) }
    func gelesen(_ url: String, _ an: Bool) {
        sichern(liste.map { x in
            guard x.url == url else { return x }
            var y = x; y.gelesen = an ? Self.jetzt : 0; y.geaendert = Self.jetzt; return y
        })
    }
    func gelesenLeeren() { sichern(liste.filter { $0.gelesen == 0 }) }

    // MARK: Abgleich

    func abLesen() -> [String: Any] {
        ["liste": liste.map { ["url": $0.url, "titel": $0.titel, "at": $0.at, "min": $0.min, "gelesen": $0.gelesen, "geaendert": $0.geaendert] as [String: Any] }]
    }
    func abSchreiben(_ m: [String: Any]) {
        func zahl(_ v: Any?) -> Int { (v as? NSNumber)?.intValue ?? 0 }
        var da = Set<String>()
        sichern(((m["liste"] as? [[String: Any]]) ?? []).compactMap { x in
            guard let u = x["url"] as? String, u.range(of: "^https?://[^\\s]{1,2000}$", options: [.regularExpression, .caseInsensitive]) != nil, da.insert(u).inserted else { return nil }
            return GemerkteSeite(url: u, titel: String((x["titel"] as? String ?? u).prefix(160)), at: zahl(x["at"]), min: max(0, min(600, zahl(x["min"]))),
                                 gelesen: zahl(x["gelesen"]), geaendert: zahl(x["geaendert"]))
        })
    }
}
