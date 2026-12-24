import Foundation
import JavaScriptCore

/// Darstellung (persönlich, ohne Passwort): Abendlicht, Schriftgrösse, Animationen, Startbild, Sprache – wie am Mac.
@MainActor
enum Look {
    private static let defaults: [String: Any] = ["ausrichtung": "katholisch", "thema": "creme", "stil": "warm", "startklang": true, "farbe": "gold", "dichte": "normal",
                                                   "illu": true, "uhr": "digital", "abend": "aus", "abendAb": "20:00", "schrift": "normal",
                                                   "anim": true, "bild": "", "bildArt": "fest", "sprache": "de", "wischen": true, "iphone": "nativ"]
    private static let ordner: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }()
    private static let file = ordner.appendingPathComponent("darstellung.json")
    /// Hintergrundbilder (Web/bilder/liste.json), sobald es welche gibt
    private static let bilder: [String] = {
        guard let d = Web.text("bilder/liste.json").data(using: .utf8),
              let a = try? JSONSerialization.jsonObject(with: d) as? [String] else { return [] }
        return a
    }()
    private static var cache: [String: Any]?

    /// Vorname aus der Darstellung (leer, wenn keiner eingetragen ist)
    static var vorname: String { load()["name"] as? String ?? "" }
    private static func load() -> [String: Any] {
        if let cache { return cache }
        var l = defaults
        if let d = try? Data(contentsOf: file), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] {
            for (k, v) in o { l[k] = v }
        }
        // Abendmodus standardmässig aus (wie am Mac, 21.12.): «auto» gilt nur, wenn es selbst gewählt wurde
        if l["abend"] as? String == "auto", l["abendWahl"] as? Bool != true { l["abend"] = "aus" }
        // Neue Installationen: Sprache vom iPhone (wie am Mac nur beim ersten Start; bestehende bleiben Deutsch)
        if !FileManager.default.fileExists(atPath: file.path) {
            let sys = String((Locale.preferredLanguages.first ?? "de").prefix(2))
            l["sprache"] = ["de", "fr", "it", "en"].contains(sys) ? sys : "en"
        }
        cache = l
        return l
    }

    /// Sprache der Lumen-Seiten (de, fr, it, en)
    static var sprache: String { load()["sprache"] as? String ?? "de" }

    /// Grundfarbe für die App-Teile ausserhalb der Seiten (Leiste unten, Blätter)
    static var thema: String { load()["thema"] as? String ?? "creme" }

    /// Gewählte Glaubensausrichtung (katholisch, christlich, ohne)
    /// iPhone-Stil (schlicht wie Apples Apps) oder bisheriger Lumen-Stil
    static var nativ: Bool { (load()["iphone"] as? String ?? "nativ") != "lumen" }

    /// Bewegte Übergänge an (Darstellung)
    static var animationen: Bool { load()["anim"] as? Bool ?? true }

    /// Hintergrundbild für das Öffnen (22.12.): das von jetzt («Wechselt von selbst») oder das gewählte, sonst nil
    static var bild: String? {
        if load()["bildArt"] as? String == "wechsel", let b = wechselBild() { return b }
        guard let b = load()["bild"] as? String, bilder.contains(b) else { return nil }
        return b
    }

    /// Gleiche Regeln wie auf der Startseite und am Mac (mac-app/ui/hintergrund.js)
    private static func wechselBild() -> String? {
        guard let c = JSContext() else { return nil }
        c.evaluateScript("var window = this;")
        c.evaluateScript(Web.text("bilder.js"))
        c.evaluateScript(Web.text("hintergrund.js"))
        c.setObject(["ausrichtung": ausrichtung, "bildThemen": load()["bildThemen"] as? [String] ?? []] as [String: Any], forKeyedSubscript: "wahl" as NSString)
        guard let id = c.evaluateScript("LUMEN_HINTERGRUND.wechsel(new Date(), wahl, LUMEN_BILDER).id"), id.isString,
              let b = id.toString(), bilder.contains(b) else { return nil }
        return b
    }

    // MARK: Eigenes Foto (22.12.): bleibt als Datei auf diesem iPhone, nicht im Abgleich

    private static let eigenDatei = ordner.appendingPathComponent("hintergrund-eigen.jpg")
    private static var eigenZeit: Int? {
        guard let a = try? FileManager.default.attributesOfItem(atPath: eigenDatei.path), let d = a[.modificationDate] as? Date else { return nil }
        return Int(d.timeIntervalSince1970 * 1000)
    }
    /// Für lumen://app/__eigen/…
    static func eigenDaten() -> Data? { try? Data(contentsOf: eigenDatei) }
    /// Eigenes Foto, wenn es als Hintergrund gewählt ist (für das Öffnen)
    static var eigenesFoto: String? { load()["bildArt"] as? String == "eigen" && eigenZeit != nil ? eigenDatei.path : nil }

    /// Speichert das Foto erst nach dem Bildfilter, auch wenn er gerade aus ist (wie am Mac): true, false oder "gesperrt"
    static func foto(_ arg: Any?, page: String) async -> Any? {
        guard page == "darstellung.html" else { return nil }
        if let s = arg as? String, s.isEmpty {
            if eigenZeit != nil { do { try FileManager.default.removeItem(at: eigenDatei) } catch { return false } }
            var l = load(); l["bildArt"] = "fest"; l.removeValue(forKey: "eigenMass")
            sichern(l); melden(l)
            return true
        }
        let vorn = "data:image/jpeg;base64,"
        guard let o = arg as? [String: Any], let s = o["foto"] as? String, s.count < 6_000_000, s.hasPrefix(vorn),
              let bytes = Data(base64Encoded: String(s.dropFirst(vorn.count))) else { return false }
        let r = await Classifier.shared.classify(src: "", dataUrl: s)
        guard r["ok"] as? Bool == true, let sc = r["scores"] as? [String: Any], !Verdict.isBad(sc, strict: true) else { return "gesperrt" }
        do { try bytes.write(to: eigenDatei, options: .atomic) } catch { return false }
        let m = (o["mass"] as? [Any] ?? []).compactMap { ($0 as? NSNumber)?.doubleValue }.filter { $0.isFinite }
        var l = load()
        l["bildArt"] = "eigen"
        l["eigenMass"] = m.count == 2 ? [Int(min(62, max(30, m[0])).rounded()), Int(min(100, max(0, m[1])).rounded())] : [55, 40]
        sichern(l); melden(l)
        return true
    }

    private static func sichern(_ l: [String: Any]) {
        cache = l
        defer { NotificationCenter.default.post(name: geaendertNotiz, object: nil) }
        if let d = try? JSONSerialization.data(withJSONObject: l) { try? d.write(to: file, options: .atomic) }
    }
    @discardableResult private static func melden(_ l: [String: Any]) -> [String: Any] {
        let o = out(l)
        for p in PageModel.all.allObjects { p.stilSkript(); p.emit("look-changed", o) }
        return o
    }

    /// Bild auf der Browser-Startseite: auf der ganzen Seite statt nur oben (Standard: oben)
    static var browserBildGanz: Bool { (load()["browserBild"] as? String) == "ganz" }

    /// Dasselbe Bild wie oben auf «Heute» (ui/look.js): eigenes Foto, wechselnd oder gewählt, sonst die Berge; bei «Kein Bild» nil
    static var hintergrundDatei: URL? {
        if let e = eigenesFoto { return URL(fileURLWithPath: e) }
        if let b = bild { return Web.url("bilder/\(b).jpg") }
        return load()["kopfbild"] as? Bool == false ? nil : Web.url("bilder/berge-nebelmeer.jpg")
    }
    static let geaendertNotiz = Notification.Name("LumenDarstellungGeaendert")

    /// Suchfeld im Browser oben statt unten (Standard: unten wie Safari)
    static var suchfeldOben: Bool { (load()["suchfeld"] as? String) == "oben" }

    static var ausrichtung: String { load()["ausrichtung"] as? String ?? "katholisch" }

    static func handle(_ cmd: String, _ arg: Any?, page: String) -> Any? {
        if cmd == "get" { return out(load()) }
        guard cmd == "set", var a = arg as? [String: Any] else { return nil }
        // wie am Mac: Einrichtung darf nur Name, Ausrichtung und Aussehen setzen, Patron-Seite nur Patron, Jahresheiliger und Novene
        if page == "wizard.html" { a = a.filter { ["name", "ausrichtung", "iphone", "thema", "farbe"].contains($0.key) } }
        if page == "patron.html" { a = a.filter { ["patron", "jahresheiliger", "novene"].contains($0.key) } }
        guard ["darstellung.html", "wizard.html", "patron.html"].contains(page) else { return nil }
        var l = load()
        let pick = { (k: String, ok: [String]) in if let v = a[k] as? String, ok.contains(v) { l[k] = v } }
        // «auto» ohne abendWahl ist die alte Voreinstellung (z. B. Abgleich mit einem Gerät auf älterem Stand)
        if a["abend"] as? String == "auto", a["abendWahl"] as? Bool != true { a["abend"] = "aus" }
        pick("abend", ["auto", "immer", "aus"])
        if l["abend"] as? String == "auto" { l["abendWahl"] = true }
        if let v = a["abendAb"] as? String, v.range(of: "^\\d{1,2}:\\d{2}$", options: .regularExpression) != nil { l["abendAb"] = v }
        pick("schrift", ["normal", "gross", "sehrgross"])
        pick("uhr", ["digital", "analog", "aus"])
        pick("kacheln", ["saeule-heute", "saeule-kurs", "heute-saeule", "heute-kurs", "kurs-saeule", "kurs-heute"]) // die zwei Kacheln auf «Heute», zuerst die grosse
        pick("symbole", ["auto", "hell", "dunkel", "linie", "app"]) // «auto» wie Lumen selbst; «app» ist die frühere Wahl und gilt als «auto»
        if let v = a["name"] as? String { l["name"] = String(v.replacingOccurrences(of: "[<>\\n\\r]", with: "", options: .regularExpression).trimmingCharacters(in: .whitespaces).prefix(30)) }
        for k in ["anim", "wischen", "illu", "kopfbild", "startklang", "sekunden", "kontrast"] where a[k] != nil { l[k] = (a[k] as? Bool) ?? ((a[k] as? NSNumber)?.boolValue ?? false) }
        if let v = a["bild"] as? String, v.isEmpty || bilder.contains(v) { l["bild"] = v }
        pick("bildArt", ["fest", "wechsel", "eigen"])
        if let v = a["bildThemen"] as? [Any] {
            var t: [String] = []
            for case let x as String in v where !t.contains(x) && x.range(of: "^[a-z]{2,20}$", options: .regularExpression) != nil { t.append(x) }
            if !t.isEmpty { l["bildThemen"] = Array(t.prefix(20)) }
        }
        pick("sprache", ["de", "fr", "it", "en"])
        pick("farbe", ["gold", "salbei", "himmelblau", "weinrot", "kirchenjahr"])
        pick("dichte", ["normal", "kompakt", "luftig"])
        pick("stil", ["warm", "ruhig"])
        pick("thema", ["creme", "weiss", "dunkel", "system"])
        pick("iphone", ["nativ", "lumen"])
        pick("suchfeld", ["unten", "oben"])
        pick("browserBild", ["oben", "ganz"])
        pick("ausrichtung", ["katholisch", "christlich", "ohne"])
        let idOK = { (v: Any?) -> String? in (v as? String).flatMap { $0.range(of: "^[a-z0-9]{2,20}$", options: .regularExpression) != nil ? $0 : nil } }
        if let j = a["jahresheiliger"] as? [String: Any], let jahr = (j["jahr"] as? NSNumber)?.intValue, (1000...9999).contains(jahr), let id = idOK(j["id"]) { l["jahresheiliger"] = ["jahr": jahr, "id": id] }
        if let n = a["novene"] as? [String: Any], let id = idOK(n["id"]), let jahr = (n["jahr"] as? NSNumber)?.intValue, (1000...9999).contains(jahr), let tage = n["tage"] as? [Any] {
            l["novene"] = ["id": id, "jahr": jahr, "tage": Array(tage.compactMap { ($0 as? NSNumber)?.intValue }.filter { (1...9).contains($0) }.prefix(9))]
        }
        if let v = a["patron"] as? String, v.isEmpty || idOK(v) != nil { l["patron"] = v }
        let alteSprache = sprache
        sichern(l)
        if alteSprache != sprache {
            // Neue Sprache: alle Lumen-Seiten neu laden (wie am Mac)
            I18n.neu()
            Navigation.shared.sprache = sprache
            UserDefaults.standard.set([sprache], forKey: "AppleLanguages")
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { for p in PageModel.all.allObjects { p.webView.reload() } }
        }
        Theme.nativ = nativ
        Navigation.shared.thema = l["thema"] as? String ?? "creme"
        Navigation.shared.objectWillChange.send()
        return melden(l)
    }

    private static func out(_ l: [String: Any]) -> [String: Any] {
        var o = l
        // iPhone-Stil: Creme wird zu Weiss/Grau wie in Apples Apps (die Seiten rechnen ihre Farben mit «weiss» um)
        if (l["iphone"] as? String ?? "nativ") != "lumen" {
            o["iphoneStil"] = "nativ"
            o["themaWahl"] = l["thema"] ?? "creme"
            if (l["thema"] as? String ?? "creme") == "creme" { o["thema"] = "weiss" }
        }
        o["bilder"] = bilder
        o["eigenesFoto"] = eigenZeit.map { "/__eigen/\($0).jpg" } ?? ""
        o["eigenesMass"] = l["eigenMass"] ?? ([55, 40] as [Int])
        o["modus"] = AppStore.shared.settings.modus
        o["anzeigeName"] = l["name"] ?? NSNull()
        return o
    }
}
