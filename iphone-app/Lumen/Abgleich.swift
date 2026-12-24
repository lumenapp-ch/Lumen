import AVFoundation
import CryptoKit
import Foundation
import JavaScriptCore
import UIKit

/// Abgleich zwischen Geräten wie am Mac (1.82+, lib/abgleich.js): je Bereich eine verschlüsselte Datei im Ordner
/// iCloud Drive/Lumen/Abgleich. Der Tresor-Schlüssel ist zufällig und liegt in iCloud nur mit dem Abgleich-Satz verpackt
/// (scrypt N=2^15, r=8, p=1 + AES-256-GCM). Gleiches Dateiformat wie am Mac, darum gleichen iPhone und Mac sich gegenseitig ab.
/// Am iPhone wählt man den Ordner einmal in der Dateien-App (Lumen hat kein eigenes iCloud-Recht).
@MainActor
enum Abgleich {
    enum Fehler: Error { case text(String), tresor }

    static let bereiche = ["tagebuch", "notizen", "passwoerter", "aufgaben", "kalender", "haushalt", "kontakte", "lesezeichen", "spaeterlesen", "webapps", "profil", "darstellung", "dateitresor", "verlauf", "mail", "schutz"]
    static let standard: [String: Bool] = ["tagebuch": true, "notizen": true, "passwoerter": true, "aufgaben": true, "kalender": true, "haushalt": false, "kontakte": true,
                                           "lesezeichen": true, "spaeterlesen": true, "webapps": true, "profil": false, "darstellung": false, "dateitresor": false, "verlauf": true, "mail": true, "schutz": true]
    static let heikel = ["passwoerter", "profil", "haushalt", "dateitresor", "mail"]
    private static let heikelText = ["mail": "deine Mail-Konten mit deinen anderen Geräten abgleichen", "passwoerter": "deine Passwörter mit deinen anderen Geräten abgleichen", "profil": "Mein Profil mit deinen anderen Geräten abgleichen", "haushalt": "dein Haushaltsbuch mit deinen anderen Geräten abgleichen",
                                     "dateitresor": "den Dateitresor mit deinen anderen Geräten abgleichen"]

    // MARK: Zustand (lokal: abgleich-geraete.json, Schlüssel mit dem Lumen-Tresor verschlüsselt)

    private static let stFile: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("abgleich-geraete.json")
    }()
    private static var st: [String: Any] = {
        var s = (try? Data(contentsOf: stFile)).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } ?? [:]
        var b = standard; for (k, v) in s["bereiche"] as? [String: Bool] ?? [:] { b[k] = v }
        s["bereiche"] = b
        return s
    }()
    private static func speichern() {
        guard let d = try? JSONSerialization.data(withJSONObject: st) else { return }
        try? d.write(to: stFile, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }
    private static var an: Bool { st["an"] as? Bool ?? false }
    static func bereichAn(_ n: String) -> Bool { an && (st["bereiche"] as? [String: Bool])?[n] == true }
    private static var tresorId: String { st["tresor"] as? String ?? "" }
    private static var keyCache: Data?
    private static var schluessel: Data? {
        if let keyCache { return keyCache }
        guard let s = st["schluessel"] as? String, let e = Data(base64Encoded: s), let k = Tresor.entschluesseln(e), k.count == 32 else { return nil }
        keyCache = k
        return k
    }
    private static var basis: [String: Any] { get { st["basis"] as? [String: Any] ?? [:] } set { st["basis"] = newValue } }
    private static var stand: [String: Any] { get { st["stand"] as? [String: Any] ?? [:] } set { st["stand"] = newValue } }
    private static var laeuft = false

    // MARK: Ordner (Sicherheits-Lesezeichen aus der Dateien-App)

    private static func ordnerURL() -> URL? {
        guard let s = st["ordner"] as? String, let bm = Data(base64Encoded: s) else { return nil }
        var alt = false
        return try? URL(resolvingBookmarkData: bm, options: [], relativeTo: nil, bookmarkDataIsStale: &alt)
    }
    /// Zugriff auf iCloud Drive/Lumen/Abgleich, egal ob die Person «iCloud Drive», «Lumen» oder «Abgleich» gewählt hat
    private static func mitOrdner<T>(_ body: (URL) throws -> T) throws -> T {
        guard let dir = ordnerURL() else { throw Fehler.text("Bitte den Ordner in iCloud Drive neu wählen.") }
        let ok = dir.startAccessingSecurityScopedResource()
        defer { if ok { dir.stopAccessingSecurityScopedResource() } }
        let n = dir.lastPathComponent
        let ziel = n == "Abgleich" ? dir : (n == "Lumen" ? dir : dir.appendingPathComponent("Lumen", isDirectory: true)).appendingPathComponent("Abgleich", isDirectory: true)
        try? FileManager.default.createDirectory(at: ziel, withIntermediateDirectories: true)
        return try body(ziel)
    }
    private static func lesen(_ u: URL) -> Data? {
        var out: Data?, err: NSError?
        NSFileCoordinator().coordinate(readingItemAt: u, options: [], error: &err) { x in out = try? Data(contentsOf: x) }
        return out
    }
    private static func schreiben(_ d: Data, _ u: URL) throws {
        var err: NSError?, fehler: Error?
        NSFileCoordinator().coordinate(writingItemAt: u, options: .forReplacing, error: &err) { x in
            do { try d.write(to: x, options: .atomic) } catch { fehler = error }
        }
        if let e = err ?? fehler { throw Fehler.text("Konnte nicht in iCloud schreiben: " + e.localizedDescription) }
    }
    private static func inhaltswert(_ d: Data) -> String { String(Data(SHA256.hash(data: d)).base64EncodedString().prefix(22)) }
    private static func mtime(_ u: URL) -> Double {
        ((try? FileManager.default.attributesOfItem(atPath: u.path)[.modificationDate]) as? Date)?.timeIntervalSince1970 ?? 0
    }
    /// Ausgelagerte iCloud-Datei («.name.icloud»): herunterladen lassen und später nochmals versuchen
    private static func platzhalter(_ ordner: URL, _ name: String) -> Bool {
        let p = ordner.appendingPathComponent("." + name + ".icloud")
        guard FileManager.default.fileExists(atPath: p.path) else { return false }
        try? FileManager.default.startDownloadingUbiquitousItem(at: ordner.appendingPathComponent(name))
        return true
    }

    // MARK: Verschlüsselung (gleich wie lib/abgleich.js)

    private static func aesZu(_ key: Data, _ klar: Data, _ aad: String) -> [String: Any]? {
        guard let box = try? AES.GCM.seal(klar, using: SymmetricKey(data: key), nonce: AES.GCM.Nonce(data: Data.random(12)), authenticating: Data(aad.utf8)) else { return nil }
        return ["iv": Data(box.nonce).base64EncodedString(), "tag": box.tag.base64EncodedString(), "data": box.ciphertext.base64EncodedString()]
    }
    private static func aesAuf(_ key: Data, _ f: [String: Any], _ aad: String) -> Data? {
        guard let iv = Data(base64Encoded: f["iv"] as? String ?? ""), let tag = Data(base64Encoded: f["tag"] as? String ?? ""),
              let ct = Data(base64Encoded: f["data"] as? String ?? ""), let n = try? AES.GCM.Nonce(data: iv),
              let box = try? AES.GCM.SealedBox(nonce: n, ciphertext: ct, tag: tag) else { return nil }
        return try? AES.GCM.open(box, using: SymmetricKey(data: key), authenticating: Data(aad.utf8))
    }
    private static func satzSchluessel(_ satz: String, _ salt: Data, _ kdf: Any?) async -> Data? {
        await Backup.deriveKey(satz.precomposedStringWithCanonicalMapping, salt: salt, kdf: kdf)
    }
    private static func tresorVerpacken(_ key: Data, id: String, satz: String) async -> [String: Any]? {
        let salt = Data.random(16)
        guard let s = await satzSchluessel(satz, salt, Backup.kdfNeu), var m = aesZu(s, key, "lumen-tresor:" + id) else { return nil }
        m["lumen"] = "tresor"; m["v"] = 3; m["id"] = id; m["salt"] = salt.base64EncodedString()
        m["kdf"] = Backup.kdfNeu; m["t"] = (Date().timeIntervalSince1970 * 1000).rounded()
        return m
    }
    private static func tresorOeffnen(_ m: [String: Any], _ satz: String) async -> Data? {
        guard m["lumen"] as? String == "tresor", let id = m["id"] as? String, let salt = Data(base64Encoded: m["salt"] as? String ?? "") else { return nil }
        guard let s = await satzSchluessel(satz, salt, m["kdf"]) else { return nil }
        if let k = aesAuf(s, m, "lumen-tresor:" + id) { return k.count == 32 ? k : nil }
        // Ersatz-Code klein, ohne Striche oder mit O statt 0 getippt
        guard let c = codeForm(satz), c != satz, let s2 = await satzSchluessel(c, salt, m["kdf"]), let k = aesAuf(s2, m, "lumen-tresor:" + id) else { return nil }
        return k.count == 32 ? k : nil
    }
    private static func verschluesseln(_ key: Data, _ bereich: String, _ obj: Any) -> Data? {
        guard let j = try? JSONSerialization.data(withJSONObject: obj, options: [.fragmentsAllowed]),
              var z = aesZu(key, j, "lumen-abgleich:" + tresorId + ":" + bereich) else { return nil }
        z["lumen"] = "abgleich"; z["v"] = 2; z["tresor"] = tresorId; z["bereich"] = bereich
        return try? JSONSerialization.data(withJSONObject: z)
    }
    private static func entschluesseln(_ key: Data, _ bereich: String, _ d: Data) throws -> Any {
        guard let f = try? JSONSerialization.jsonObject(with: d) as? [String: Any], f["lumen"] as? String == "abgleich", f["bereich"] as? String == bereich else { throw Fehler.text("Falsche Datei in iCloud.") }
        guard f["tresor"] as? String == tresorId else { throw Fehler.tresor }
        guard let p = aesAuf(key, f, "lumen-abgleich:" + tresorId + ":" + bereich), let o = try? JSONSerialization.jsonObject(with: p, options: [.fragmentsAllowed]) else {
            throw Fehler.text("Datei in iCloud liess sich nicht öffnen.")
        }
        return o
    }

    // MARK: Zusammenführen (JavaScript wie am Mac, Prüfwerte mit HMAC über den Tresor-Schlüssel)

    private static var hmacKey = Data()
    private static let ctx: JSContext? = {
        guard let c = JSContext() else { return nil }
        c.exceptionHandler = { _, e in NSLog("Abgleich-JS: %@", e?.toString() ?? "") }
        let hmac: @convention(block) (String) -> String = { s in
            MainActor.assumeIsolated { Data(HMAC<SHA256>.authenticationCode(for: Data(s.utf8), using: SymmetricKey(data: Abgleich.hmacKey))).base64EncodedString() }
        }
        c.setObject(hmac, forKeyedSubscript: "__hmac" as NSString)
        c.evaluateScript(Web.text("schutz-abgleich-lib.js"))
        c.evaluateScript(Web.text("passwort-lib.js"))
        c.evaluateScript(Web.text("lesezeichen-lib.js"))
        c.evaluateScript(Web.text("abgleich-werk.js"))
        return c
    }()
    private static func js(_ f: String, _ args: [Any]) -> Any? {
        guard let c = ctx, let fn = c.objectForKeyedSubscript("AB")?.objectForKeyedSubscript(f), let r = fn.call(withArguments: args), !r.isUndefined else { return nil }
        return r.isNull ? NSNull() : r.toObject()
    }
    static func stabil(_ v: Any) -> String { js("stabil", [v]) as? String ?? "" }
    private static func pruefwert(_ v: Any) -> String { js("pruefwert", [v]) as? String ?? "" }
    private static func gleich(_ a: Any?, _ b: Any?) -> Bool { stabil(a ?? NSNull()) == stabil(b ?? NSNull()) }
    private static func zusammen(_ name: String, _ l: Any, _ f: Any, _ b: Any?, _ fz: Bool) -> (Any, Any) {
        if name == "tagebuch" { return (Sync.merge(l as? [String: Any] ?? [:], f as? [String: Any] ?? [:]), [String: Any]()) }
        let r = js("zusammen", [name, l, f, b ?? [String: Any](), fz]) as? [String: Any] ?? [:]
        return (r["obj"] ?? l, r["basis"] ?? [String: Any]())
    }

    // MARK: Bereiche lesen und schreiben (wie AB in main.js)

    private static func bereichLesen(_ n: String) throws -> Any {
        switch n {
        case "tagebuch": return Diary.shared.abLesen()
        case "notizen": return Notes.abLesen()
        case "passwoerter": return try Passwoerter.abLesen()
        case "aufgaben": return Tasks.abLesen()
        case "kalender": return LumenCalendar.abLesen()
        case "haushalt": return try Haushalt.abLesen()
        case "kontakte": return try Kontakte.abLesen()
        case "lesezeichen": return AppStore.shared.abLesen()
        case "spaeterlesen": return SpaeterLesen.shared.abLesen()
        case "webapps": return WebApps.abLesen()
        case "profil": return Profil.abLesen()
        case "darstellung": return Look.handle("get", nil, page: "darstellung.html") ?? [:]
        case "dateitresor": return try Dateitresor.abLesen()
        case "verlauf": return js("sauber", [n, History.abLesen()]) ?? [:]
        case "mail": return js("sauber", [n, try Mail.abLesen()]) ?? [:]
        case "schutz":
            let r = js("schutzLesen", [schutzJetzt(), st["schutzOffen"] ?? [String: Any](), st["schutzFremd"] ?? [String: Any]()]) as? [String: Any] ?? [:]
            st["schutzOffen"] = r["offen"] ?? [String: Any]()
            return r["obj"] ?? [:]
        default: throw Fehler.text("Unbekannter Bereich")
        }
    }
    private static func bereichSchreiben(_ n: String, _ m: [String: Any], alt l: [String: Any]) async {
        switch n {
        case "tagebuch": Diary.shared.abSchreiben(m)
        case "notizen": await Notes.abSchreiben(m, alt: l)
        case "passwoerter": Passwoerter.abSchreiben(m)
        case "aufgaben": Tasks.abSchreiben(m)
        case "kalender": LumenCalendar.abSchreiben(m)
        case "haushalt": Haushalt.abSchreiben(m)
        case "kontakte": Kontakte.abSchreiben(m)
        case "lesezeichen": AppStore.shared.abSchreiben(m)
        case "spaeterlesen": SpaeterLesen.shared.abSchreiben(m)
        case "webapps": WebApps.abSchreiben(m, alt: l)
        case "profil": await Profil.abSchreiben(m, alt: l)
        case "darstellung":
            var x = m; for k in nurHierDarstellung { x.removeValue(forKey: k) }
            _ = Look.handle("set", x, page: "darstellung.html")
        case "dateitresor": await Dateitresor.abSchreiben(m)
        case "verlauf": History.abSchreiben(m)
        case "mail": Mail.abSchreiben(m)
        case "schutz":
            let r = js("schutzSchreiben", [m, schutzJetzt()]) as? [String: Any] ?? [:]
            st["schutzFremd"] = r["fremd"] ?? [String: Any]()
            st["schutzOffen"] = r["offen"] ?? [String: Any]()
            schutzAnwenden(r["patch"] as? [String: Any] ?? [:])
        default: break
        }
    }
    // MARK: Schutz (2.22): strenger gilt sofort, lockerer wartet auf das Passwort der Vertrauensperson

    private static func schutzJetzt() -> [String: Any] {
        guard let d = try? JSONEncoder().encode(AppStore.shared.settings), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return [:] }
        return o
    }
    private static func schutzAnwenden(_ patch: [String: Any]) {
        guard !patch.isEmpty else { return }
        var o = schutzJetzt(); for (k, v) in patch { o[k] = v }
        guard let d = try? JSONSerialization.data(withJSONObject: o), let neu = try? JSONDecoder().decode(FilterSettings.self, from: d) else { return }
        AppStore.shared.updateSettings(force: true) { $0 = neu }
    }

    /// Gehört nicht in den Abgleich: mitgelieferte Listen und das eigene Foto (bleibt auf dem Gerät)
    private static let nurHierDarstellung = ["bilder", "modus", "anzeigeName", "eigenesFoto", "eigenesMass", "eigenMass"]
    /// Darstellung: nur gespeicherte Werte vergleichen, nicht die mitgelieferten Bilderlisten
    private static func ohneExtras(_ n: String, _ o: Any) -> Any {
        guard n == "darstellung", var d = o as? [String: Any] else { return o }
        for k in nurHierDarstellung { d.removeValue(forKey: k) }
        return d
    }

    /// Einen Bereich abgleichen (wie bereichAbgleichen in lib/abgleich.js). true = hier hat sich etwas geändert.
    private static func bereichAbgleichen(_ ordner: URL, _ name: String, _ key: Data, erzwingen: Bool) async throws -> Bool {
        let datei = name + ".lumen", ziel = ordner.appendingPathComponent(datei)
        let liste = (try? FileManager.default.contentsOfDirectory(atPath: ordner.path)) ?? []
        let da = liste.contains(datei)
        let kopien = liste.filter { $0.range(of: "^" + name + " \\d+\\.lumen$", options: .regularExpression) != nil }.map { ordner.appendingPathComponent($0) }
        if !da && platzhalter(ordner, datei) { return false }
        let lokal = ohneExtras(name, try bereichLesen(name)), hLokal = pruefwert(lokal)
        let s = stand[name] as? [String: Any] ?? [:]
        // Gleiche Dateizeit heisst nicht immer gleicher Inhalt: erst nach bestätigtem Inhalt («fest») genügt die Zeit (wie am Mac)
        if !erzwingen, da, kopien.isEmpty, s["lokal"] as? String == hLokal, let zeit = (s["fern"] as? NSNumber)?.doubleValue, zeit == mtime(ziel) {
            if s["fest"] as? Bool == true { return false }
            guard let d = lesen(ziel) else { return false }
            if s["inhalt"] as? String == inhaltswert(d) {
                if Date().timeIntervalSince1970 - zeit > 5 { var sd = stand, neu = s; neu["fest"] = true; sd[name] = neu; stand = sd }
                return false
            }
        }
        var m: Any = lokal, b: Any? = basis[name], fernHaupt: Any?, inhalt = ""
        if da {
            // Gerade nicht lesbar (z. B. ohne Netz): später nochmals, nie mit dem hiesigen Stand überschreiben
            guard let d = lesen(ziel) else { return false }
            inhalt = inhaltswert(d)
            let f = try entschluesseln(key, name, d); fernHaupt = f
            (m, b) = zusammen(name, m, f, b, s["lokal"] as? String == hLokal)
        }
        for k in kopien {   // iCloud-Konfliktkopie: ohne Löschungen dazunehmen
            if let d = lesen(k), let f = try? entschluesseln(key, name, d) { m = zusammen(name, m, f, [String: Any](), false).0 }
        }
        var geaendert = false
        if !gleich(m, lokal), let mm = m as? [String: Any] {
            await bereichSchreiben(name, mm, alt: lokal as? [String: Any] ?? [:]); geaendert = true
        }
        let jetzt = ohneExtras(name, try bereichLesen(name))
        if fernHaupt == nil || !gleich(jetzt, fernHaupt) {
            guard let e = verschluesseln(key, name, jetzt) else { throw Fehler.text("Verschlüsseln ging nicht.") }
            try schreiben(e, ziel); inhalt = inhaltswert(e)
        }
        for k in kopien { try? FileManager.default.removeItem(at: k) }
        var bs = basis; bs[name] = zusammen(name, jetzt, jetzt, [String: Any](), false).1; basis = bs
        var sd = stand; sd[name] = ["lokal": pruefwert(jetzt), "fern": mtime(ziel), "inhalt": inhalt]; stand = sd
        return geaendert
    }

    // MARK: Abgleichen

    @discardableResult
    static func jetzt(erzwingen: Bool = false) async -> [String: Any] {
        if Kinder.shared.aktiv { return status() }   // iPhone eines Kindes: kein Abgleich, der Schutz kommt nur von den Eltern
        guard an, !laeuft else { return ["ok": false] }
        guard let key = schluessel else {
            st["fehler"] = "Der Schlüssel für den Abgleich fehlt auf diesem iPhone. Bitte schalte den Abgleich hier aus und verbinde neu."
            speichern(); return ["ok": false, "error": st["fehler"]!]
        }
        laeuft = true; hmacKey = key
        defer { laeuft = false; speichern() }
        var geaendert: [String] = [], fehlerB: [String: String] = [:]
        do {
            try await mitOrdnerAsync { ordner in
                let tf = ordner.appendingPathComponent("tresor.json")
                let meta = lesen(tf).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }
                if let meta, meta["id"] as? String != tresorId { throw Fehler.tresor }
                if meta == nil && platzhalter(ordner, "tresor.json") { return }
                if meta == nil, st["zuletzt"] != nil {
                    throw Fehler.text("Der Abgleich wurde auf einem anderen Gerät beendet und in iCloud gelöscht. Deine Daten auf diesem iPhone sind noch da.")
                }
                if meta == nil, let v = st["verpackt"], let d = try? JSONSerialization.data(withJSONObject: v) { try schreiben(d, tf) }
                if let meta, let neu = await tresorErneuern(key, meta), let d = try? JSONSerialization.data(withJSONObject: neu) { try schreiben(d, tf); st["verpackt"] = neu }
                kopplungenAufraeumen(ordner)
                for n in bereiche where (st["bereiche"] as? [String: Bool])?[n] == true {
                    do { if try await bereichAbgleichen(ordner, n, key, erzwingen: erzwingen) { geaendert.append(n) } }
                    catch Fehler.tresor { throw Fehler.tresor }
                    catch Fehler.text(let t) { fehlerB[n] = String(t.prefix(160)) }
                    catch { fehlerB[n] = String(error.localizedDescription.prefix(160)) }
                }
            }
            st["fehler"] = ""; st["zuletzt"] = (Date().timeIntervalSince1970 * 1000).rounded()
        } catch Fehler.tresor {
            st["fehler"] = "In iCloud wurde der Abgleich neu eingerichtet. Bitte hier ausschalten und neu verbinden."
        } catch Fehler.text(let t) {
            st["fehler"] = t
            if t.hasPrefix("Der Abgleich wurde auf einem anderen Gerät beendet") { keyCache = nil; st = ["bereiche": st["bereiche"] ?? standard, "fehler": t] }
        } catch { st["fehler"] = error.localizedDescription }
        st["fehlerB"] = fehlerB
        let f = st["fehler"] as? String ?? ""
        if !geaendert.isEmpty { for p in PageModel.all.allObjects { p.emit("abgleich", ["geaendert": geaendert]) } }
        return ["ok": f.isEmpty, "geaendert": geaendert, "error": f]
    }
    private static func mitOrdnerAsync(_ body: (URL) async throws -> Void) async throws {
        guard let dir = ordnerURL() else { throw Fehler.text("Bitte den Ordner in iCloud Drive neu wählen.") }
        let ok = dir.startAccessingSecurityScopedResource()
        defer { if ok { dir.stopAccessingSecurityScopedResource() } }
        let n = dir.lastPathComponent
        let ziel = n == "Abgleich" ? dir : (n == "Lumen" ? dir : dir.appendingPathComponent("Lumen", isDirectory: true)).appendingPathComponent("Abgleich", isDirectory: true)
        try? FileManager.default.createDirectory(at: ziel, withIntermediateDirectories: true)
        try await body(ziel)
    }

    /// Der Wächter tickt alle 15 Sekunden: jede Minute abgleichen (wie der Takt am Mac)
    private static var ticks = 0
    static func tick() {
        ticks += 1
        if ticks % 4 == 0, an { Task { await jetzt() } }
    }

    /// Nach Änderungen und beim Öffnen der App: in 20 Sekunden abgleichen
    private static var baldT: Task<Void, Never>?
    static func bald(_ s: Double = 20) {
        guard an else { return }
        baldT?.cancel()
        baldT = Task { @MainActor in
            try? await Task.sleep(nanoseconds: UInt64(s * 1e9))
            if !Task.isCancelled { await jetzt() }
        }
    }

    // MARK: Dateien des Dateitresors (Abgleich/dateitresor/d-<fid>.bin, Format LDT1 wie lib/dateitresor.js)

    private static let magic = Data("LDT1".utf8)
    private static func dtAad(_ fid: String, _ art: String) -> Data { Data(("lumen-dateitresor:" + tresorId + ":" + art + ":" + fid).utf8) }
    private static func dtName(_ fid: String, _ art: String) -> String { (art == "v" ? "v-" : "d-") + fid + ".bin" }
    static func dtFernAblegen(_ fid: String, _ art: String, _ inhalt: () -> Data?) {
        guard let key = schluessel, fid.range(of: "^[a-f0-9]{24}$", options: .regularExpression) != nil else { return }
        try? mitOrdner { o in
            let dir = o.appendingPathComponent("dateitresor", isDirectory: true)
            try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            let u = dir.appendingPathComponent(dtName(fid, art))
            if FileManager.default.fileExists(atPath: u.path) || FileManager.default.fileExists(atPath: dir.appendingPathComponent("." + dtName(fid, art) + ".icloud").path) { return }
            guard let klar = inhalt(), let box = try? AES.GCM.seal(klar, using: SymmetricKey(data: key), nonce: AES.GCM.Nonce(data: Data.random(12)), authenticating: dtAad(fid, art)) else { return }
            try? schreiben(magic + Data(box.nonce) + box.tag + box.ciphertext, u)
        }
    }
    static func dtFernHolen(_ fid: String, _ art: String) -> Data? {
        guard let key = schluessel else { return nil }
        return (try? mitOrdner { o -> Data? in
            let dir = o.appendingPathComponent("dateitresor", isDirectory: true)
            if platzhalter(dir, dtName(fid, art)) { return nil }
            guard let b = lesen(dir.appendingPathComponent(dtName(fid, art))), b.count >= 32, b.prefix(4) == magic,
                  let n = try? AES.GCM.Nonce(data: b.subdata(in: 4..<16)),
                  let box = try? AES.GCM.SealedBox(nonce: n, ciphertext: b.subdata(in: 32..<b.count), tag: b.subdata(in: 16..<32)) else { return nil }
            return try? AES.GCM.open(box, using: SymmetricKey(data: key), authenticating: dtAad(fid, art))
        }) ?? nil
    }

    /// Bilder vom anderen Gerät (Notizen, Profilbild, Vorschauen) gehen durch denselben Bildfilter wie hier
    static func bildOK(_ url: String) async -> Bool {
        guard url.count < 6_000_000, url.range(of: "^data:image/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$", options: .regularExpression) != nil else { return false }
        let s = AppStore.shared.settings
        guard s.enabled && s.imageFilter else { return true }
        let r = await Classifier.shared.classify(src: "", dataUrl: url)
        guard r["ok"] as? Bool == true, let sc = r["scores"] as? [String: Any] else { return false }
        return !Verdict.isBad(sc, strict: s.strict)
    }

    // MARK: Seite «Abgleich» (mac-app/ui/abgleich.html, Brücke window.lumen.abgleich)

    private static func status() -> [String: Any] {
        ["an": an, "icloud": true, "iphone": true, "ordner": ordnerURL() != nil, "bereiche": st["bereiche"] ?? standard,
         "zuletzt": st["zuletzt"] ?? 0, "fehler": st["fehler"] ?? "", "fehlerB": st["fehlerB"] ?? [:], "laeuft": laeuft,
         "tresorDa": tresorDa(), "alt": Sync.istAn, "verschluesselung": true, "kannQr": true, "kannScannen": true,
         "schutzOffen": (st["bereiche"] as? [String: Bool] ?? standard)["schutz"] == false ? [String]() : (js("schutzNamen", [st["schutzOffen"] ?? [String: Any]()]) as? [String] ?? []),
         "passwortNoetig": AppStore.shared.hasPin]
    }
    private static func tresorDa() -> Bool {
        (try? mitOrdner { o in FileManager.default.fileExists(atPath: o.appendingPathComponent("tresor.json").path) || FileManager.default.fileExists(atPath: o.appendingPathComponent(".tresor.json.icloud").path) }) ?? false
    }
    private static func bestaetigen(_ wofuer: String) async -> Bool {
        await Privat.shared.bestaetigen(String(localized: "Lumen möchte \(I18n.t(wofuer))"))
    }

    static func handle(_ cmd: String, _ arg: Any?) async -> Any? {
        let a = arg as? [String: Any] ?? [:]
        switch cmd {
        case "status": return status()
        case "ordner":
            return await ordnerWaehlen() ? status() : ["fehler": "abbruch"]
        case "einrichten":
            let satz = a["satz"] as? String ?? ""
            if ordnerURL() == nil, !(await ordnerWaehlen()) {
                return ["ok": false, "error": "Bitte in der Dateien-App «iCloud Drive» wählen und auf «Öffnen» tippen."]
            }
            do {
                return try await einrichten(satz)
            } catch Fehler.text(let t) { return ["ok": false, "error": t] } catch { return ["ok": false, "error": error.localizedDescription] }
        case "jetzt": return await jetzt(erzwingen: true)
        case "bereich":
            guard let n = a["name"] as? String, bereiche.contains(n) else { return status() }
            let ein = a["an"] as? Bool ?? false
            if ein, heikel.contains(n), !(await bestaetigen(heikelText[n] ?? "")) { return status() }
            var b = st["bereiche"] as? [String: Bool] ?? standard
            if n == "schutz" {   // «Eigener Schutz auf diesem Gerät» nur mit dem Passwort der Vertrauensperson
                if !ein, b["schutz"] != false, !(await AppStore.shared.unlock(a["pin"] as? String ?? "")) {
                    return status().merging(["error": AppStore.shared.pinWartenBis.map { AppStore.shared.wartenText($0) } ?? I18n.t("Das Passwort stimmt nicht.")]) { $1 }
                }
                var bs = basis; bs.removeValue(forKey: "schutz"); basis = bs   // beim Wiederverbinden gilt der strengere Stand beider Seiten
                st["schutzOffen"] = [String: Any](); st["schutzFremd"] = [String: Any]()
            }
            b[n] = ein; st["bereiche"] = b
            if ein { var sd = stand; sd.removeValue(forKey: n); stand = sd }
            speichern()
            if ein { Task { await jetzt() } }
            return status()
        case "neu":   // Einschalten ohne eigenen Satz: Lumen erzeugt Schlüssel und Ersatz-Code selbst
            if an { return ["ok": false, "error": "Der Abgleich ist auf diesem iPhone schon an."] }
            if ordnerURL() == nil, !(await ordnerWaehlen()) {
                return ["ok": false, "error": "Bitte in der Dateien-App «iCloud Drive» wählen und auf «Öffnen» tippen."]
            }
            if tresorDa() { return ["ok": false, "vorhanden": true] }
            guard await bestaetigen("den Abgleich mit deinen anderen Geräten einschalten") else { return ["ok": false, "error": "Nicht bestätigt."] }
            if tresorDa() { return ["ok": false, "vorhanden": true] }
            let key = Data.random(32), code = codeNeu(), id = b64url(Data.random(9))
            guard let meta = await tresorMitCode(key, id: id, code: code) else { return ["ok": false, "error": "Das ging nicht."] }
            do { try tresorSchreiben(meta); try einschalten(key, meta) }
            catch Fehler.text(let t) { return ["ok": false, "error": t] } catch { return ["ok": false, "error": error.localizedDescription] }
            codeOffen = code
            Task { await jetzt(erzwingen: true) }
            return ["ok": true, "code": code]
        case "neuAnfangen":   // Ersatz-Code verloren und kein Gerät mehr verbunden: bisherige Dateien beiseitelegen
            guard !an, tresorDa(), await frageNeu() else { return status() }
            do { try mitOrdner { try beiseitelegen($0) } }
            catch Fehler.text(let t) { return status().merging(["error": t]) { $1 } } catch { return status().merging(["error": error.localizedDescription]) { $1 } }
            st["fehler"] = ""; speichern()
            return status()
        case "code", "codeNeu":   // Ersatz-Code zeigen oder einen neuen erstellen
            guard an, let key = schluessel else { return ["ok": false, "error": "Der Abgleich ist nicht eingeschaltet."] }
            guard await bestaetigen(cmd == "code" ? "den Ersatz-Code für den Abgleich zeigen" : "einen neuen Ersatz-Code für den Abgleich erstellen") else { return ["ok": false, "error": "Nicht bestätigt."] }
            do {
                let m: [String: Any]? = try mitOrdner { o in
                    if platzhalter(o, "tresor.json") { return nil }
                    return lesen(o.appendingPathComponent("tresor.json")).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }
                }
                guard let m else { return ["ok": false, "error": "iCloud lädt den Abgleich gerade noch. Bitte in einer Minute nochmals versuchen."] }
                guard m["id"] as? String == tresorId else { return ["ok": false, "error": "In iCloud wurde der Abgleich neu eingerichtet. Bitte hier ausschalten und neu verbinden."] }
                if cmd == "code" {
                    codeOffen = await codeLesen(key, m)
                    guard let c = codeOffen else { return ["ok": false, "fehlt": true] }
                    return ["ok": true, "code": c]
                }
                let code = codeNeu()
                guard let neu = await tresorMitCode(key, id: tresorId, code: code) else { return ["ok": false, "error": "Das ging nicht."] }
                try tresorSchreiben(neu)
                st["verpackt"] = neu; speichern(); codeOffen = code
                return ["ok": true, "code": code]
            } catch Fehler.text(let t) { return ["ok": false, "error": t] } catch { return ["ok": false, "error": error.localizedDescription] }
        case "codeKopieren":   // nur den eben gezeigten Code, zwei Minuten lang und nur auf diesem iPhone
            guard let code = codeOffen else { return ["ok": false] }
            UIPasteboard.general.setItems([[UIPasteboard.typeAutomatic: code]], options: [.localOnly: true, .expirationDate: Date().addingTimeInterval(120)])
            return ["ok": true, "offen": false]
        case "codeZu":
            codeOffen = nil; return ["ok": true]
        case "aus":
            let w = await frageAus()
            if w == 2 { return status() }
            if w == 1 {
                try? mitOrdner { o in
                    for n in (try? FileManager.default.contentsOfDirectory(atPath: o.path)) ?? [] where n.hasSuffix(".lumen") || n == "tresor.json" || n.hasPrefix("koppeln-") || n.hasSuffix(".icloud") {
                        try? FileManager.default.removeItem(at: o.appendingPathComponent(n))
                    }
                }
            }
            keyCache = nil; st = ["bereiche": st["bereiche"] ?? standard, "ordner": st["ordner"] ?? NSNull()]; speichern()
            return status()
        case "schutzLockern":   // Lockern vom anderen Gerät übernehmen
            let offen = st["schutzOffen"] as? [String: Any] ?? [:]
            if offen.isEmpty { return status() }
            guard await AppStore.shared.unlock(a["pin"] as? String ?? "") else {
                return status().merging(["error": AppStore.shared.pinWartenBis.map { AppStore.shared.wartenText($0) } ?? I18n.t("Das Passwort stimmt nicht.")]) { $1 }
            }
            schutzAnwenden(js("schutzLockern", [offen]) as? [String: Any] ?? [:])
            st["schutzOffen"] = [String: Any](); speichern()
            return status()
        case "altAus":
            Sync.aus(); return status()
        // Weiteres Gerät per QR-Code verbinden (2.22, wie am Mac)
        case "scannen": return await scannenUndVerbinden()
        case "qr":
            guard an, let key = schluessel else { return ["ok": false, "error": "Der Abgleich ist nicht eingeschaltet."] }
            guard await bestaetigen("einen Code zeigen, mit dem sich ein weiteres Gerät verbindet") else { return ["ok": false, "error": "Nicht bestätigt."] }
            koppelnEnde()
            guard let k = kopplungNeu(key) else { return ["ok": false, "error": "Das ging nicht."] }
            do { try mitOrdner { try schreiben(k.daten, $0.appendingPathComponent(k.name)) } }
            catch Fehler.text(let t) { return ["ok": false, "error": t] } catch { return ["ok": false, "error": error.localizedDescription] }
            koppeln = (k.kid, k.name, k.bis)
            return ["ok": true, "text": k.text, "bis": k.bis, "kid": k.kid]
        case "qrStand":
            guard let k = koppeln, a["kid"] as? String == k.kid else { return ["benutzt": false, "abgelaufen": true] }
            if jetztMs() > k.bis { koppelnEnde(); return ["benutzt": false, "abgelaufen": true] }
            let weg = (try? mitOrdner { o in
                !FileManager.default.fileExists(atPath: o.appendingPathComponent(k.name).path) && !FileManager.default.fileExists(atPath: o.appendingPathComponent("." + k.name + ".icloud").path)
            }) ?? false
            if weg { koppeln = nil; bald(5) }
            return ["benutzt": weg, "abgelaufen": false]
        case "qrEnde":
            koppelnEnde(); return ["ok": true]
        default: return nil
        }
    }

    /// Mit dem Ersatz-Code (oder einem früher selbst gewählten Satz) verbinden
    private static func einrichten(_ satz: String) async throws -> [String: Any] {
        let meta0: [String: Any]? = try mitOrdner { o in
            let tf = o.appendingPathComponent("tresor.json")
            if !FileManager.default.fileExists(atPath: tf.path), platzhalter(o, "tresor.json") {
                throw Fehler.text("iCloud lädt den Abgleich gerade noch. Bitte in einer Minute nochmals versuchen.")
            }
            return lesen(tf).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }
        }
        guard let meta = meta0 else { throw Fehler.text("In deinem iCloud liegt noch kein Abgleich. Schalte ihn zuerst auf dem anderen Gerät ein und versuch es in einer Minute nochmals.") }
        guard Backup.istNeu(meta["kdf"]) else {
            throw Fehler.text("Dieser Abgleich stammt von einer älteren Lumen-Version. Verbinde dich mit dem QR-Code, oder erneuere Lumen auf deinem Computer und versuch es hier nach dem nächsten Abgleich nochmals.")
        }
        guard let key = await tresorOeffnen(meta, satz) else { throw Fehler.text("Der Code passt nicht. Bitte nochmals genau vergleichen.") }
        try einschalten(key, meta)
        let r = await jetzt(erzwingen: true)
        return ["ok": r["ok"] ?? false, "error": r["error"] ?? "", "geaendert": r["geaendert"] ?? []]
    }
    private static func einschalten(_ key: Data, _ meta: [String: Any]) throws {
        guard let e = Tresor.verschluesseln(key) else { throw Fehler.text("Der Schlüssel liess sich auf diesem iPhone nicht sichern.") }
        keyCache = key
        st["an"] = true; st["tresor"] = meta["id"]; st["verpackt"] = meta; st["schluessel"] = e.base64EncodedString()
        st["basis"] = [String: Any](); st["stand"] = [String: Any](); st["fehler"] = ""; st.removeValue(forKey: "zuletzt")
        speichern()
    }
    private static func tresorSchreiben(_ meta: [String: Any]) throws {
        let d = try JSONSerialization.data(withJSONObject: meta)
        try mitOrdner { try schreiben(d, $0.appendingPathComponent("tresor.json")) }
    }

    // MARK: Ersatz-Code (gleich wie codeNeu/codeForm/codeLesen/beiseitelegen in lib/abgleich.js)
    // 24 Zeichen zu je 5 Bit, ohne I, L, O und U. Mit dem Tresor-Schlüssel verschlüsselt steht er auch in tresor.json («ersatz»),
    // damit ihn jedes verbundene Gerät wieder zeigen kann. Ein selbst gewählter Satz wird nie so abgelegt.

    private static var codeOffen: String?   // der gerade gezeigte Code
    private static let codeZeichen = Array("0123456789ABCDEFGHJKMNPQRSTVWXYZ")
    private static func inGruppen(_ c: [Character]) -> String { stride(from: 0, to: c.count, by: 4).map { String(c[$0..<min($0 + 4, c.count)]) }.joined(separator: "-") }
    private static func codeNeu() -> String {
        while true {
            let c = Data.random(24).map { codeZeichen[Int($0 & 31)] }
            if c.contains(where: { $0.isLetter }) { return inGruppen(c) }
        }
    }
    private static func codeForm(_ text: String) -> String? {
        let c = Array(text.uppercased().replacingOccurrences(of: "[\\s\\u2010-\\u2015-]", with: "", options: .regularExpression)
            .replacingOccurrences(of: "O", with: "0").replacingOccurrences(of: "[IL]", with: "1", options: .regularExpression))
        return c.count == 24 && c.allSatisfy { codeZeichen.contains($0) } ? inGruppen(c) : nil
    }
    private static func tresorMitCode(_ key: Data, id: String, code: String) async -> [String: Any]? {
        guard var m = await tresorVerpacken(key, id: id, satz: code), let e = aesZu(key, Data(code.utf8), "lumen-ersatz:" + id) else { return nil }
        m["ersatz"] = e
        return m
    }
    private static func codeLesen(_ key: Data, _ m: [String: Any]) async -> String? {
        guard let id = m["id"] as? String, let e = m["ersatz"] as? [String: Any], let d = aesAuf(key, e, "lumen-ersatz:" + id),
              let code = String(data: d, encoding: .utf8), codeForm(code) == code, await tresorOeffnen(m, code) == key else { return nil }
        return code
    }
    /// Tresor von früher (scrypt) mit demselben Ersatz-Code neu verpacken. Der Code liegt mit dem Tresor-Schlüssel verschlüsselt bei,
    /// dafür braucht es kein scrypt. Ein selbst gewählter Satz ist nirgends gespeichert und bleibt, wie er ist.
    private static func tresorErneuern(_ key: Data, _ m: [String: Any]) async -> [String: Any]? {
        guard !Backup.istNeu(m["kdf"]), let id = m["id"] as? String, let e = m["ersatz"] as? [String: Any], let d = aesAuf(key, e, "lumen-ersatz:" + id),
              let code = String(data: d, encoding: .utf8), codeForm(code) == code else { return nil }
        return await tresorMitCode(key, id: id, code: code)
    }
    /// Den bisherigen Abgleich in den Unterordner «Alt …» legen, nichts wird gelöscht. Der Tresor zuletzt.
    private static func beiseitelegen(_ o: URL) throws {
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd HH-mm-ss"
        let ziel = o.appendingPathComponent("Alt " + f.string(from: Date()), isDirectory: true)
        let tresor = "^\\.?tresor( \\d+)?\\.json(\\.icloud)?$"
        let passt = { (n: String, re: String) in n.range(of: re, options: .regularExpression) != nil }
        let liste = try FileManager.default.contentsOfDirectory(atPath: o.path)
            .filter { !passt($0, "^Alt \\d") && (passt($0, "\\.lumen(\\.icloud)?$") || passt($0, tresor) || passt($0, "^\\.?koppeln-") || $0 == "dateitresor") }
        try FileManager.default.createDirectory(at: ziel, withIntermediateDirectories: true)
        for n in liste.filter({ !passt($0, tresor) }) + liste.filter({ passt($0, tresor) }) {
            try FileManager.default.moveItem(at: o.appendingPathComponent(n), to: ziel.appendingPathComponent(n))
        }
    }

    // MARK: Koppeln per QR-Code (gleich wie kopplungNeu/kopplungOeffnen in lib/abgleich.js)
    // Der Code enthält nur ein Einmal-Geheimnis (128 Bit). Der Tresor-Schlüssel liegt damit verpackt (HKDF-SHA256 + AES-256-GCM)
    // als koppeln-<kid>.json im Abgleich-Ordner, höchstens 10 Minuten lang.

    private static let koppelnMs: Double = 10 * 60 * 1000
    private static var koppeln: (kid: String, name: String, bis: Double)?
    private static func jetztMs() -> Double { (Date().timeIntervalSince1970 * 1000).rounded() }
    private static func b64url(_ d: Data) -> String {
        d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
    private static func unb64url(_ s: String) -> Data? {
        var t = s.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while t.count % 4 != 0 { t += "=" }
        return Data(base64Encoded: t)
    }
    private static func koppelnSchluessel(_ geheim: Data, _ kid: String, _ tid: String) -> Data {
        HKDF<SHA256>.deriveKey(inputKeyMaterial: SymmetricKey(data: geheim), salt: Data(kid.utf8), info: Data(("lumen-koppeln:" + tid).utf8), outputByteCount: 32)
            .withUnsafeBytes { Data($0) }
    }
    private static func kopplungNeu(_ key: Data) -> (text: String, kid: String, name: String, bis: Double, daten: Data)? {
        let kid = b64url(Data.random(6)), geheim = Data.random(16), bis = jetztMs() + koppelnMs
        guard var z = aesZu(koppelnSchluessel(geheim, kid, tresorId), key, "lumen-koppeln:" + tresorId + ":" + kid) else { return nil }
        z["lumen"] = "koppeln"; z["v"] = 1; z["tresor"] = tresorId; z["kid"] = kid; z["bis"] = bis
        guard let d = try? JSONSerialization.data(withJSONObject: z) else { return nil }
        return ("lumen-koppeln:1:" + tresorId + ":" + kid + ":" + b64url(geheim), kid, "koppeln-" + kid + ".json", bis, d)
    }
    private static func kopplungLesen(_ text: String) -> (tresor: String, kid: String, geheim: Data)? {
        let t = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard t.range(of: "^lumen-koppeln:1:[A-Za-z0-9_-]{6,40}:[A-Za-z0-9_-]{8}:[A-Za-z0-9_-]{22}$", options: .regularExpression) != nil else { return nil }
        let p = t.split(separator: ":").map(String.init)
        guard p.count == 5, let g = unb64url(p[4]), g.count == 16 else { return nil }
        return (p[2], p[3], g)
    }
    private static func koppelnEnde() {
        guard let k = koppeln else { return }
        koppeln = nil
        try? mitOrdner { o in try? FileManager.default.removeItem(at: o.appendingPathComponent(k.name)) }
    }
    /// Abgelaufene Kopplungsdateien (auch von anderen Geräten) wegräumen
    private static func kopplungenAufraeumen(_ o: URL) {
        for n in (try? FileManager.default.contentsOfDirectory(atPath: o.path)) ?? [] where n.range(of: "^koppeln-[A-Za-z0-9_-]{8}\\.json$", options: .regularExpression) != nil {
            let u = o.appendingPathComponent(n)
            let bis = (lesen(u).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }?["bis"] as? NSNumber)?.doubleValue ?? 0
            if bis < jetztMs() { try? FileManager.default.removeItem(at: u) }
        }
    }
    private static func kameraErlaubt() async -> Bool {
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized: return true
        case .notDetermined: return await AVCaptureDevice.requestAccess(for: .video)
        default: return false
        }
    }
    /// Code vom anderen Gerät scannen, Kopplungsdatei aus iCloud holen und den Abgleich hier einschalten
    private static func scannenUndVerbinden() async -> [String: Any] {
        guard !an else { return ["ok": false, "error": "Der Abgleich ist auf diesem iPhone schon an."] }
        guard await kameraErlaubt() else {
            return ["ok": false, "error": "Lumen hat keinen Zugriff auf die Kamera. Du kannst ihn in den iPhone-Einstellungen unter Lumen › Kamera erlauben."]
        }
        guard let text = await QRScanner.scannen() else { return ["ok": false, "abbruch": true] }
        guard let code = kopplungLesen(text) else {
            return ["ok": false, "error": "Das ist kein Lumen-Code zum Verbinden. Am Mac findest du ihn unter Einstellungen › Abgleich zwischen Geräten › «iPhone verbinden»."]
        }
        if ordnerURL() == nil, !(await ordnerWaehlen()) {
            return ["ok": false, "error": "Bitte in der Dateien-App «iCloud Drive» wählen und auf «Öffnen» tippen."]
        }
        let name = "koppeln-" + code.kid + ".json"
        var datei: [String: Any]?, meta: [String: Any]?
        for versuch in 0..<12 {   // iCloud bringt die frische Datei vom Mac manchmal erst nach einigen Sekunden
            do {
                (datei, meta) = try mitOrdner { o -> ([String: Any]?, [String: Any]?) in
                    _ = platzhalter(o, name); _ = platzhalter(o, "tresor.json")
                    let j = { (n: String) in lesen(o.appendingPathComponent(n)).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } }
                    return (j(name), j("tresor.json"))
                }
            } catch Fehler.text(let t) { return ["ok": false, "error": t] } catch { return ["ok": false, "error": error.localizedDescription] }
            if datei != nil && meta != nil { break }
            if versuch < 11 { try? await Task.sleep(nanoseconds: 2_500_000_000) }
        }
        guard let d = datei, let m = meta else {
            return ["ok": false, "error": "Lumen findet den Code noch nicht in iCloud. Prüfe, ob auf beiden Geräten dasselbe iCloud-Konto mit iCloud Drive eingeschaltet ist, und scanne in einer Minute nochmals."]
        }
        guard ((d["bis"] as? NSNumber)?.doubleValue ?? 0) > jetztMs() else {
            return ["ok": false, "error": "Der Code ist abgelaufen. Lass dir am Mac einen neuen zeigen."]
        }
        guard d["lumen"] as? String == "koppeln", d["kid"] as? String == code.kid, d["tresor"] as? String == code.tresor, m["id"] as? String == code.tresor,
              let key = aesAuf(koppelnSchluessel(code.geheim, code.kid, code.tresor), d, "lumen-koppeln:" + code.tresor + ":" + code.kid), key.count == 32 else {
            return ["ok": false, "error": "Der Code passt nicht zum Abgleich in deinem iCloud. Ist auf beiden Geräten dasselbe iCloud-Konto angemeldet?"]
        }
        do { try einschalten(key, m) } catch Fehler.text(let t) { return ["ok": false, "error": t] } catch { return ["ok": false, "error": error.localizedDescription] }
        try? mitOrdner { o in try? FileManager.default.removeItem(at: o.appendingPathComponent(name)) }   // Einmal-Code: gleich wegräumen
        let r = await jetzt(erzwingen: true)
        return ["ok": r["ok"] ?? false, "gekoppelt": true, "error": r["error"] ?? "", "geaendert": r["geaendert"] ?? []]
    }

    private static func ordnerWaehlen() async -> Bool {
        guard let dir = await FilePicker.folder() else { return false }
        let ok = dir.startAccessingSecurityScopedResource()
        defer { if ok { dir.stopAccessingSecurityScopedResource() } }
        guard let bm = try? dir.bookmarkData(options: [], includingResourceValuesForKeys: nil, relativeTo: nil) else { return false }
        st["ordner"] = bm.base64EncodedString(); speichern()
        return true
    }

    private static func frageNeu() async -> Bool {
        guard let top = lumenOben() else { return false }
        return await withCheckedContinuation { c in
            let a = UIAlertController(title: I18n.t("Abgleich neu anfangen?"),
                                      message: I18n.t("Auf deinen Geräten bleibt alles erhalten. Der bisherige Abgleich in iCloud wird beiseitegelegt, nicht gelöscht. Geräte, die noch damit verbunden sind, musst du danach neu verbinden."),
                                      preferredStyle: .alert)
            a.addAction(UIAlertAction(title: I18n.t("Neu anfangen"), style: .default) { _ in c.resume(returning: true) })
            a.addAction(UIAlertAction(title: String(localized: "Abbrechen"), style: .cancel) { _ in c.resume(returning: false) })
            top.present(a, animated: true)
        }
    }

    /// 0 = nur hier ausschalten, 1 = auch in iCloud löschen, 2 = abbrechen
    private static func frageAus() async -> Int {
        guard let top = lumenOben() else { return 2 }
        return await withCheckedContinuation { c in
            let a = UIAlertController(title: I18n.t("Abgleich ausschalten?"),
                                      message: I18n.t("Deine Daten auf diesem iPhone bleiben in jedem Fall erhalten. Wenn du die Daten in iCloud löschst, hört der Abgleich auch auf deinen anderen Geräten auf."),
                                      preferredStyle: .actionSheet)
            a.addAction(UIAlertAction(title: I18n.t("Nur auf diesem iPhone ausschalten"), style: .default) { _ in c.resume(returning: 0) })
            a.addAction(UIAlertAction(title: I18n.t("Ausschalten und Daten in iCloud löschen"), style: .destructive) { _ in c.resume(returning: 1) })
            a.addAction(UIAlertAction(title: String(localized: "Abbrechen"), style: .cancel) { _ in c.resume(returning: 2) })
            a.popoverPresentationController?.sourceView = top.view
            top.present(a, animated: true)
        }
    }
}
