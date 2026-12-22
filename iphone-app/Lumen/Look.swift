import Foundation

/// Darstellung (persönlich, ohne Passwort): Abendlicht, Schriftgrösse, Animationen, Startbild, Sprache – wie am Mac.
@MainActor
enum Look {
    private static let defaults: [String: Any] = ["ausrichtung": "katholisch", "thema": "creme", "stil": "warm", "startklang": true, "farbe": "gold", "dichte": "normal",
                                                   "glas": false, "illu": true, "uhr": "digital", "abend": "aus", "abendAb": "20:00", "schrift": "normal",
                                                   "anim": true, "bild": "", "sprache": "de", "wischen": true, "iphone": "nativ"]
    private static let file: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u.appendingPathComponent("darstellung.json")
    }()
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

    /// Gewähltes Hintergrundbild, sonst nil (für das Öffnen, 22.12.)
    static var bild: String? {
        guard let b = load()["bild"] as? String, bilder.contains(b) else { return nil }
        return b
    }

    /// «Kein Bild» ausdrücklich gewählt
    static var keinBild: Bool { bild == nil && load()["kopfbild"] as? Bool == false }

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
        pick("symbole", ["app", "linie"]) // App- oder Linien-Symbole (Mac 2.29, 21.12.)
        if let v = a["name"] as? String { l["name"] = String(v.replacingOccurrences(of: "[<>\\n\\r]", with: "", options: .regularExpression).trimmingCharacters(in: .whitespaces).prefix(30)) }
        for k in ["anim", "wischen", "glas", "illu", "bildKlar", "kopfbild", "startklang", "sekunden", "kontrast"] where a[k] != nil { l[k] = (a[k] as? Bool) ?? ((a[k] as? NSNumber)?.boolValue ?? false) }
        if let v = a["bild"] as? String, v.isEmpty || bilder.contains(v) { l["bild"] = v }
        pick("sprache", ["de", "fr", "it", "en"])
        pick("farbe", ["gold", "salbei", "himmelblau", "weinrot", "kirchenjahr"])
        pick("dichte", ["normal", "kompakt", "luftig"])
        if let v = a["glasStaerke"] as? NSNumber { l["glasStaerke"] = max(0, min(100, Int(v.doubleValue.rounded()))) }
        pick("stil", ["warm", "ruhig"])
        pick("thema", ["creme", "weiss", "dunkel", "system"])
        pick("iphone", ["nativ", "lumen"])
        pick("suchfeld", ["unten", "oben"])
        pick("ausrichtung", ["katholisch", "christlich", "ohne"])
        let idOK = { (v: Any?) -> String? in (v as? String).flatMap { $0.range(of: "^[a-z0-9]{2,20}$", options: .regularExpression) != nil ? $0 : nil } }
        if let j = a["jahresheiliger"] as? [String: Any], let jahr = (j["jahr"] as? NSNumber)?.intValue, (1000...9999).contains(jahr), let id = idOK(j["id"]) { l["jahresheiliger"] = ["jahr": jahr, "id": id] }
        if let n = a["novene"] as? [String: Any], let id = idOK(n["id"]), let jahr = (n["jahr"] as? NSNumber)?.intValue, (1000...9999).contains(jahr), let tage = n["tage"] as? [Any] {
            l["novene"] = ["id": id, "jahr": jahr, "tage": Array(tage.compactMap { ($0 as? NSNumber)?.intValue }.filter { (1...9).contains($0) }.prefix(9))]
        }
        if let v = a["patron"] as? String, v.isEmpty || idOK(v) != nil { l["patron"] = v }
        let alteSprache = sprache
        cache = l
        if let d = try? JSONSerialization.data(withJSONObject: l) { try? d.write(to: file, options: .atomic) }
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
        let o = out(l)
        for p in PageModel.all.allObjects { p.stilSkript(); p.emit("look-changed", o) }
        return o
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
        o["modus"] = AppStore.shared.settings.modus
        o["anzeigeName"] = l["name"] ?? NSNull()
        return o
    }
}
