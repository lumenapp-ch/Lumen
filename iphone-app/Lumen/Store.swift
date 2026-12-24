import Foundation
import CryptoKit
import SwiftUI

// Alle Einstellungen und Daten der App. Alles bleibt auf dem iPhone.

struct FilterSettings: Codable, Equatable {
    var enabled = true
    var blockDomains = true
    var blockExtended = false
    var blockKeywords = true
    var safeSearch = true
    var imageFilter = true
    var messengerPruefen = false    // true = Bilder in Chats erst nach der Prüfung zeigen, volle Strenge (wie Mac, 22.12.)
    var bildschirmPruefung = true   // sichtbaren Bereich zusätzlich prüfen (Grundschutz, wie Mac, 21.12.)
    var videoFilter = true
    var textFilter = true
    var strict = true
    var blockMediaDownloads = true
    var allowlist: [String] = []
    var blocklist: [String] = []
    var focusGuard = true
    var focusMinutes = 15          // nur noch für ältere Versionen auf anderen Geräten
    var atemAb = 3                 // Atempause ab dem wievielten Öffnen am Tag (2, 3 oder 5)
    var atemSeiten = ["youtube", "sozial", "news"]   // Gruppen: youtube, sozial, news, shopping
    var focusLongMinutes = 60      // Minuten Surfen am Stück bis zu einer kurzen Pause (0 = aus)
    var focusSites: [String] = []  // zusätzliche ablenkende Seiten
    var eveningFrom = ""           // Abendruhe ab (z. B. "21:30"), leer = aus
    var eveningTo = "06:00"
    var youtubeRuhig = true        // YouTube in Ruhe (wie Mac 1.22)
    var shopMode = true            // Einkaufen in Kleidergeschäften (wie Mac 1.14)
    var versuchePause = true       // Notfall-Pause von selbst nach mehreren eindeutigen Versuchen
    var zuhauseSchutz = false      // Seite «Zuhause schützen» (WLAN-Filter im Router, wie Mac)
    var riskLearning = true        // schwierige Zeiten lernen und dann strenger sein
    var reportEmail = ""           // Wochenbericht an die Vertrauensperson
    var reportDay = 1              // 0 = Sonntag, 1 = Montag …
    var kurzInstagram = 30         // Reels und Shorts: Minuten am Tag und je Freigabe, je Dienst
    var kurzFacebook = 15
    var kurzYoutube = 15
    var dienstRegeln: [String: String] = [:]   // Schutzregeln je Dienst (offen, schutz, freigabe, zu), nur Abweichungen
    var messenger: [String] = []               // gewählte Messenger (am iPhone: nur Telegram im Browser)
    var modus = "kampf"            // «kampf» oder «glaube» (Sicher surfen und im Glauben wachsen, wie Mac 1.51)

    init() {}

    // Fehlende Werte (z. B. nach einem Update) bekommen den Standardwert.
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        let d = FilterSettings()
        enabled = try c.decodeIfPresent(Bool.self, forKey: .enabled) ?? d.enabled
        blockDomains = try c.decodeIfPresent(Bool.self, forKey: .blockDomains) ?? d.blockDomains
        blockExtended = try c.decodeIfPresent(Bool.self, forKey: .blockExtended) ?? d.blockExtended
        blockKeywords = try c.decodeIfPresent(Bool.self, forKey: .blockKeywords) ?? d.blockKeywords
        safeSearch = try c.decodeIfPresent(Bool.self, forKey: .safeSearch) ?? d.safeSearch
        imageFilter = try c.decodeIfPresent(Bool.self, forKey: .imageFilter) ?? d.imageFilter
        messengerPruefen = try c.decodeIfPresent(Bool.self, forKey: .messengerPruefen) ?? d.messengerPruefen
        bildschirmPruefung = try c.decodeIfPresent(Bool.self, forKey: .bildschirmPruefung) ?? d.bildschirmPruefung
        videoFilter = try c.decodeIfPresent(Bool.self, forKey: .videoFilter) ?? d.videoFilter
        textFilter = try c.decodeIfPresent(Bool.self, forKey: .textFilter) ?? d.textFilter
        strict = try c.decodeIfPresent(Bool.self, forKey: .strict) ?? d.strict
        blockMediaDownloads = try c.decodeIfPresent(Bool.self, forKey: .blockMediaDownloads) ?? d.blockMediaDownloads
        allowlist = try c.decodeIfPresent([String].self, forKey: .allowlist) ?? d.allowlist
        blocklist = try c.decodeIfPresent([String].self, forKey: .blocklist) ?? d.blocklist
        focusGuard = try c.decodeIfPresent(Bool.self, forKey: .focusGuard) ?? d.focusGuard
        focusMinutes = try c.decodeIfPresent(Int.self, forKey: .focusMinutes) ?? d.focusMinutes
        atemAb = try c.decodeIfPresent(Int.self, forKey: .atemAb) ?? d.atemAb
        atemSeiten = try c.decodeIfPresent([String].self, forKey: .atemSeiten) ?? d.atemSeiten
        focusLongMinutes = try c.decodeIfPresent(Int.self, forKey: .focusLongMinutes) ?? d.focusLongMinutes
        focusSites = try c.decodeIfPresent([String].self, forKey: .focusSites) ?? d.focusSites
        eveningFrom = try c.decodeIfPresent(String.self, forKey: .eveningFrom) ?? d.eveningFrom
        eveningTo = try c.decodeIfPresent(String.self, forKey: .eveningTo) ?? d.eveningTo
        versuchePause = try c.decodeIfPresent(Bool.self, forKey: .versuchePause) ?? d.versuchePause
        zuhauseSchutz = try c.decodeIfPresent(Bool.self, forKey: .zuhauseSchutz) ?? d.zuhauseSchutz
        riskLearning = try c.decodeIfPresent(Bool.self, forKey: .riskLearning) ?? d.riskLearning
        shopMode = try c.decodeIfPresent(Bool.self, forKey: .shopMode) ?? d.shopMode
        youtubeRuhig = try c.decodeIfPresent(Bool.self, forKey: .youtubeRuhig) ?? d.youtubeRuhig
        reportEmail = try c.decodeIfPresent(String.self, forKey: .reportEmail) ?? d.reportEmail
        reportDay = try c.decodeIfPresent(Int.self, forKey: .reportDay) ?? d.reportDay
        modus = try c.decodeIfPresent(String.self, forKey: .modus) ?? d.modus
        kurzInstagram = try c.decodeIfPresent(Int.self, forKey: .kurzInstagram) ?? d.kurzInstagram
        kurzFacebook = try c.decodeIfPresent(Int.self, forKey: .kurzFacebook) ?? d.kurzFacebook
        kurzYoutube = try c.decodeIfPresent(Int.self, forKey: .kurzYoutube) ?? d.kurzYoutube
        dienstRegeln = try c.decodeIfPresent([String: String].self, forKey: .dienstRegeln) ?? d.dienstRegeln
        messenger = try c.decodeIfPresent([String].self, forKey: .messenger) ?? d.messenger
    }
}

struct Bookmark: Codable, Identifiable, Hashable {
    var id = UUID()
    var title: String
    var url: String
    /// Name des Ordners (eine Ebene, wie am Mac); nil: ohne Ordner
    var ordner: String? = nil
}

struct Stats: Codable, Equatable {
    var pages = 0
    var images = 0
}

struct LockData: Codable, Equatable {
    var pinHash: String?
    var pinSalt: String?
    /// Zeitpunkte falscher Eingaben (Sekunden seit 1970), für die wachsende Wartezeit
    var fehl: [Double]? = nil
}

enum Day {
    static let formatter: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()
    static func key(_ date: Date = Date()) -> String { formatter.string(from: date) }
    static func date(_ key: String) -> Date? { formatter.date(from: key) }
}

@MainActor
final class AppStore: ObservableObject {
    static let shared = AppStore()

    @Published var settings: FilterSettings { didSet { save(settings, "settings", schutz: true) ; DomainFilter.shared.prepare(settings) } }
    @Published var bookmarks: [Bookmark] { didSet { save(bookmarks, "bookmarks") } }
    @Published var stats: Stats { didSet { save(stats, "stats") } }
    @Published private(set) var lock: LockData { didSet { save(lock, "lock", schutz: true) } }
    @Published var setupDone: Bool { didSet { UserDefaults.standard.set(setupDone, forKey: "setupDone"); eingerichtetMerken() } }
    /// Einrichtung «Ich will nur jemanden begleiten»: Lumen zeigt nur den Bereich «Ich begleite», ohne eigenen Schutz
    @Published var nurBegleiten: Bool = UserDefaults.standard.bool(forKey: "nurBegleiten") { didSet { UserDefaults.standard.set(nurBegleiten, forKey: "nurBegleiten") } }
    @Published private(set) var unlockedUntil = Date.distantPast

    static let unlockMinutes = 5.0

    private init() {
        let schutz = Self.schutzLaden()
        settings = schutz.settings
        bookmarks = Self.load("bookmarks") ?? Self.startLesezeichen()
        stats = Self.load("stats") ?? Stats()
        lock = schutz.lock
        setupDone = schutz.eingerichtet
        // Beide Ablagen auf denselben Stand bringen (erstes Update, Neuinstallation, abweichende Datei)
        if schutz.abgleichen {
            save(settings, "settings", schutz: true)
            save(lock, "lock", schutz: true)
            UserDefaults.standard.set(setupDone, forKey: "setupDone")
            eingerichtetMerken()
        }
        DomainFilter.shared.prepare(settings)
    }

    /// Schutz-Einstellungen und Passwort-Prüfwert: Der Schlüsselbund geht vor, die Datei ist die Kopie.
    private static func schutzLaden() -> (settings: FilterSettings, lock: LockData, eingerichtet: Bool, abgleichen: Bool) {
        func lies<T: Decodable>(_ name: String, _ typ: T.Type) -> (Data?, lesbar: Bool) {
            switch SchutzAblage.lesen(name) {
            case .daten(let d): return ((try? JSONDecoder().decode(typ, from: d)) != nil ? d : nil, true)
            case .fehlt: return (nil, true)
            case .fehler: return (nil, false)
            }
        }
        let (e, ok1) = lies("settings", FilterSettings.self), (l, ok2) = lies("lock", LockData.self)
        let (f, ok3) = lies("setupDone", Bool.self)
        let decoder = JSONDecoder()
        let ablage = SchutzStand(einstellungen: e, sperre: l, eingerichtet: f.flatMap { try? decoder.decode(Bool.self, from: $0) } ?? false)
        /// Eine kaputte Datei beiseitelegen statt überschreiben
        func ausDatei<T: Decodable>(_ name: String, _ typ: T.Type) -> Data? {
            let u = dir.appendingPathComponent(name + ".json")
            guard let d = try? Data(contentsOf: u) else { return nil }
            if (try? decoder.decode(typ, from: d)) != nil { return d }
            let weg = dir.appendingPathComponent(name + ".json.kaputt")
            try? FileManager.default.removeItem(at: weg)
            try? FileManager.default.moveItem(at: u, to: weg)
            return nil
        }
        let datei = SchutzStand(einstellungen: ausDatei("settings", FilterSettings.self),
                                sperre: ausDatei("lock", LockData.self),
                                eingerichtet: UserDefaults.standard.bool(forKey: "setupDone"))
        let mitPasswort = l.flatMap { try? decoder.decode(LockData.self, from: $0) }?.pinHash != nil
        let gilt = SchutzAblage.massgebend(ablage: ablage, datei: datei, mitPasswort: mitPasswort)
        return (gilt.einstellungen.flatMap { try? decoder.decode(FilterSettings.self, from: $0) } ?? FilterSettings(),
                gilt.sperre.flatMap { try? decoder.decode(LockData.self, from: $0) } ?? LockData(),
                gilt.eingerichtet,
                // Ist der Schlüsselbund gerade nicht lesbar, nichts überschreiben.
                ok1 && ok2 && ok3 && gilt != SchutzStand() && (ablage != datei))
    }

    private func eingerichtetMerken() {
        if setupDone, let d = try? JSONEncoder().encode(true) { SchutzAblage.schreiben(d, "setupDone") } else { SchutzAblage.loeschen("setupDone") }
    }

    /// Erste Lesezeichen in der Sprache des iPhones (Wikipedia und Nachrichten passend zur Sprache)
    private static func startLesezeichen() -> [Bookmark] {
        let l = String((Locale.preferredLanguages.first ?? "de").prefix(2))
        let wiki = ["fr", "it", "en"].contains(l) ? l : "de"
        let news = ["fr": "https://www.rts.ch/info/", "it": "https://www.rsi.ch/info/", "en": "https://www.swissinfo.ch/eng/"][l] ?? "https://www.srf.ch/news"
        return [
            Bookmark(title: "Wikipedia", url: "https://\(wiki).wikipedia.org/"),
            Bookmark(title: "DeepL", url: "https://www.deepl.com/"),
            Bookmark(title: String(localized: "Nachrichten"), url: news)
        ]
    }

    // MARK: Speichern

    private static var dir: URL {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }
    private static func load<T: Decodable>(_ name: String) -> T? {
        guard let data = try? Data(contentsOf: dir.appendingPathComponent(name + ".json")) else { return nil }
        return try? JSONDecoder().decode(T.self, from: data)
    }
    private func save<T: Encodable>(_ value: T, _ name: String, schutz: Bool = false) {
        guard let data = try? JSONEncoder().encode(value) else { return }
        if schutz { SchutzAblage.schreiben(data, name) }
        try? data.write(to: Self.dir.appendingPathComponent(name + ".json"), options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    // MARK: Passwort der Vertrauensperson

    var hasPin: Bool { lock.pinHash != nil }
    var isUnlocked: Bool { !hasPin || Date() < unlockedUntil }

    nonisolated private static func hash(_ pin: String, salt: String) -> String {
        var digest = Data(SHA256.hash(data: Data((salt + ":" + pin).utf8)))
        for _ in 0..<20000 { digest = Data(SHA256.hash(data: digest)) }
        return digest.map { String(format: "%02x", $0) }.joined()
    }

    /// Sicherheit (21.12.): Nach falschen Eingaben wächst die Wartezeit (wie beim iPhone-Code). Ab 5 Fehlern in 24 Stunden
    /// 1 Minute, ab 10 dann 5, ab 15 dann 15, ab 20 dann 60 Minuten. Jeder Fehler zählt im Wochenbericht.
    var pinWartenBis: Date? {
        let jetzt = Date().timeIntervalSince1970
        let f = (lock.fehl ?? []).filter { jetzt - $0 < 86400 }
        guard let letzter = f.max() else { return nil }
        let minuten: Double = f.count >= 20 ? 60 : f.count >= 15 ? 15 : f.count >= 10 ? 5 : f.count >= 5 ? 1 : 0
        let bis = Date(timeIntervalSince1970: letzter + minuten * 60)
        return bis > Date() ? bis : nil
    }

    /// Hinweis, solange nach falschen Eingaben gewartet werden muss
    func wartenText(_ bis: Date) -> String {
        let f = DateFormatter(); f.locale = Locale(identifier: "de_CH"); f.dateFormat = "HH:mm"
        return I18n.t("Zu viele falsche Eingaben. Bitte warte bis {0} Uhr.", f.string(from: bis))
    }

    /// Prüft das Passwort. Bei Erfolg bleiben die Einstellungen 5 Minuten offen.
    func unlock(_ pin: String) async -> Bool {
        guard let h = lock.pinHash, let salt = lock.pinSalt else { return true }
        if pinWartenBis != nil { return false }
        if Kinder.shared.aktiv, RemoteCode.verify(pin) {   // iPhone eines Kindes: der laufende Eltern-Code öffnet die Einstellungen
            if lock.fehl != nil { lock.fehl = nil }
            finishChanges()
            unlockedUntil = Date().addingTimeInterval(Self.unlockMinutes * 60)
            return true
        }
        let ok = await Task.detached { Self.hash(pin, salt: salt) == h }.value
        if ok {
            if lock.fehl != nil { lock.fehl = nil }
            finishChanges()
            unlockedUntil = Date().addingTimeInterval(Self.unlockMinutes * 60)
        } else {
            await falscheEingabe()
        }
        return ok
    }

    /// Falsches Passwort oder falscher Code: zählt für die wachsende Wartezeit
    func falscheEingabe() async {
        let jetzt = Date().timeIntervalSince1970
        lock.fehl = Array(((lock.fehl ?? []).filter { jetzt - $0 < 86400 } + [jetzt]).suffix(50))
        Report.count("pinFehler")
        Meldung.falschesPasswort(lock.fehl ?? [])
        try? await Task.sleep(nanoseconds: 1_500_000_000) // bremst Ausprobieren
    }

    /// Kinderschutz beendet: ohne Passwort zurück zur Einrichtung (Kinder.beenden prüft, dass die Einstellungen offen sind)
    func neuBeginnen() {
        guard isUnlocked else { return }
        changeBase = nil
        settings = FilterSettings()
        lock = LockData()
        unlockedUntil = .distantPast
        setupDone = false
    }

    func lockNow() {
        unlockedUntil = .distantPast
        finishChanges()
    }

    // Für den Wochenbericht: wurden Einstellungen geändert oder der Schutz gelockert? (nur Zahlen)
    private var changeBase: FilterSettings?
    /// Eine Freigabe zählt im Bericht separat, nicht als Änderung.
    func forgetChanges() { changeBase = nil }
    func finishChanges() {
        guard let a = changeBase else { return }
        changeBase = nil
        let b = settings
        guard a != b else { return }
        let off: [KeyPath<FilterSettings, Bool>] = [\.messengerPruefen, \.enabled, \.imageFilter, \.textFilter, \.videoFilter, \.safeSearch, \.blockDomains, \.focusGuard, \.riskLearning, \.youtubeRuhig, \.versuchePause]
        let looser = off.contains { a[keyPath: $0] && !b[keyPath: $0] }
            || Set(b.allowlist).subtracting(a.allowlist).count > 0
            || (a.strict && !b.strict)
            || (!a.shopMode && b.shopMode)
            || (a.modus != "glaube" && b.modus == "glaube")
            || b.kurzInstagram > a.kurzInstagram || b.kurzFacebook > a.kurzFacebook || b.kurzYoutube > a.kurzYoutube || Dienste.lockerer(a.dienstRegeln, b.dienstRegeln)
        Report.count("aenderungen")
        if looser { Report.count("gelockert") }
    }

    @discardableResult
    func setPin(_ pin: String) async -> Bool {
        guard isUnlocked || !setupDone else { return false }
        guard await setPinFern(pin) else { return false }
        Fern.shared.verwerfen()   // neues Passwort vor Ort: ein offener Link gilt nicht mehr
        return true
    }
    /// Passwort aus der Verbindung aus der Ferne: erlaubt hat sie, wer den Link bei offenen Einstellungen erstellt hat (Fern.neu).
    func setPinFern(_ pin: String) async -> Bool {
        guard pin.count >= 6 else { return false }
        let salt = UUID().uuidString
        let h = await Task.detached { Self.hash(pin, salt: salt) }.value
        lock = LockData(pinHash: h, pinSalt: salt)
        return true
    }

    /// Passwort vergessen: Ein Freigabe-Code aus dem Begleiter der Vertrauensperson erlaubt ein neues Passwort.
    func resetPin(code: String, pin: String) async -> Bool {
        guard pinWartenBis == nil else { return false }
        guard pin.count >= 6, RemoteCode.verify(code) else {
            let jetzt = Date().timeIntervalSince1970
            lock.fehl = Array(((lock.fehl ?? []).filter { jetzt - $0 < 86400 } + [jetzt]).suffix(50))
            Report.count("pinFehler")
            Meldung.falschesPasswort(lock.fehl ?? [])
            try? await Task.sleep(nanoseconds: 1_500_000_000) // bremst Ausprobieren
            return false
        }
        let salt = UUID().uuidString
        let h = await Task.detached { Self.hash(pin, salt: salt) }.value
        lock = LockData(pinHash: h, pinSalt: salt)
        unlockedUntil = Date().addingTimeInterval(Self.unlockMinutes * 60)
        Report.count("aenderungen")
        return true
    }

    /// Nur während der Einrichtung oder wenn entsperrt.
    func updateSettings(force: Bool = false, _ change: (inout FilterSettings) -> Void) {
        guard force || isUnlocked || !setupDone else { return }
        if setupDone && changeBase == nil && !force { changeBase = settings }
        var s = settings
        change(&s)
        s.allowlist = Self.cleanDomains(s.allowlist)
        s.blocklist = Self.cleanDomains(s.blocklist)
        s.focusSites = Self.cleanDomains(s.focusSites)
        s.reportEmail = s.reportEmail.trimmingCharacters(in: .whitespaces)
        if s.reportEmail.range(of: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$", options: .regularExpression) == nil { s.reportEmail = "" }
        s.reportDay = max(0, min(6, s.reportDay))
        settings = s
        Abgleich.bald()   // Schutz-Abgleich: Änderung bald an die anderen Geräte
    }

    /// Messenger auf der Browser-Startseite ein oder aus. Kein Schutz, darum wie die Web-Apps auch bei gesperrten Einstellungen
    /// (24.12.: `updateSettings` lehnte Telegram dort stumm ab) und im Wochenbericht keine Änderung.
    func messengerSetzen(_ k: String, _ an: Bool) {
        func setzen(_ s: inout FilterSettings) {
            s.messenger.removeAll { $0 == k }
            if an { s.messenger.append(k) }
        }
        if var b = changeBase { setzen(&b); changeBase = b }
        updateSettings(force: true) { setzen(&$0) }
    }

    nonisolated static func normalizeDomain(_ input: String) -> String {
        var d = input.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        if d.isEmpty { return "" }
        if d.contains("://"), let h = URL(string: d)?.host { d = h }
        if d.hasPrefix("*.") { d.removeFirst(2) }
        if d.hasPrefix("www.") { d.removeFirst(4) }
        if let slash = d.firstIndex(of: "/") { d = String(d[..<slash]) }
        if let colon = d.firstIndex(of: ":") { d = String(d[..<colon]) }
        let ok = d.range(of: "^[a-z0-9.-]+\\.[a-z0-9-]+$", options: .regularExpression) != nil
        return ok ? d : ""
    }
    nonisolated static func cleanDomains(_ list: [String]) -> [String] {
        var seen = Set<String>()
        return list.map(normalizeDomain).filter { !$0.isEmpty && seen.insert($0).inserted }
    }

    // MARK: Lesezeichen

    /// Ordner umbenennen oder (neu: nil) auflösen, in einem Schritt gespeichert
    func ordnerAendern(_ alt: String, _ neu: String?) {
        bookmarks = bookmarks.map { b in
            guard b.ordner == alt else { return b }
            var x = b; x.ordner = neu; return x
        }
    }

    func isBookmarked(_ url: URL?) -> Bool {
        guard let s = url?.absoluteString else { return false }
        return bookmarks.contains { $0.url == s }
    }
    func toggleBookmark(url: URL?, title: String) {
        guard let url else { return }
        let s = url.absoluteString
        if let i = bookmarks.firstIndex(where: { $0.url == s }) { bookmarks.remove(at: i) }
        else { bookmarks.append(Bookmark(title: title.isEmpty ? (url.host ?? s) : title, url: s)) }
    }

}

// MARK: Abgleich (wie AB.lesezeichen am Mac)
extension AppStore {
    /// Lesezeichen in Ordnern stehen in einem eigenen Feld, siehe abLesen in mac-app/lib/lesezeichen.js
    func abLesen() -> [String: Any] {
        ["liste": bookmarks.filter { $0.ordner == nil }.map { ["url": $0.url, "title": $0.title] },
         "inOrdnern": bookmarks.filter { $0.ordner != nil }.map { ["url": $0.url, "title": $0.title, "ordner": $0.ordner ?? ""] }]
    }
    func abSchreiben(_ m: [String: Any]) {
        let alt = Dictionary(bookmarks.map { ($0.url, $0.id) }, uniquingKeysWith: { a, _ in a })
        var da = Set<String>()
        bookmarks = (((m["liste"] as? [[String: Any]]) ?? []) + ((m["inOrdnern"] as? [[String: Any]]) ?? [])).compactMap { x -> Bookmark? in
            guard let u = x["url"] as? String, u.range(of: "^https?://[^\\s]{1,2000}$", options: [.regularExpression, .caseInsensitive]) != nil, da.insert(u).inserted else { return nil }
            let o = Lesezeichen.name(x["ordner"] as? String ?? "")
            return Bookmark(id: alt[u] ?? UUID(), title: String((x["title"] as? String ?? u).prefix(120)), url: u, ordner: o.isEmpty ? nil : o)
        }.prefix(Lesezeichen.max).map { $0 }
    }
}
