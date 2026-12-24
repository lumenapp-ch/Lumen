import Foundation
import CryptoKit
import Security
import SwiftUI
import UIKit

// iPhone eines Kindes (22.12.): Die Eltern legen in «Ich begleite» auf ihrem Handy ein Kind an und zeigen einen QR-Code.
// Dieses iPhone scannt ihn und bekommt damit den Schutz nach Alter und den Schlüssel der Eltern. Kein Server, kein Konto.
// - Jede Begleitperson hat einen eigenen Schlüssel. Mehrere sind möglich, jede lässt sich einzeln entfernen.
// - «Nur erlaubte Seiten» ist eine eigene Liste: der Filter für Bilder, Videos und Texte bleibt dort an
//   (anders als bei «Immer erlaubt», wo er ganz aus ist).
// - Alles liegt im Schlüsselbund, nur auf diesem iPhone. So ist der Schutz nach dem Löschen und Neuladen von Lumen wieder da.
// - Die Eltern sehen nur, was das Kind selbst mit «Eltern fragen» schickt.

struct KindProfil: Codable, Equatable {
    struct Eltern: Codable, Equatable, Identifiable {
        var id: String      // Kennung des Schlüssels (nicht umkehrbar)
        var name: String
        var key: String     // Base32
        var seit: Double
    }
    struct Frei: Codable, Equatable {
        var host: String
        var bis: Double     // 0 = immer, sonst Sekunden seit 1970
        var text: Bool      // auch die Textprüfung ist auf dieser Seite freigegeben
    }
    var name: String
    var alter: Int
    var seit: Double
    var eltern: [Eltern]
    var nur: Bool           // nur erlaubte Seiten
    var sm: Bool            // soziale Medien gesperrt
    var yt: Bool            // YouTube gesperrt
    var ab: String          // Abendruhe, leer = aus
    var bis: String
    var seiten: [String]
    var frei: [Frei]
}

/// Inhalt des QR-Codes der Eltern (begleiter/app.js, kindqr)
struct KindCode {
    enum Fehler: Error { case falsch, abgelaufen }
    var key: String, name: String, eltern: String, alter: Int
    var nur: Bool, sm: Bool, yt: Bool, ab: String, bis: String, seiten: [String]

    @MainActor static func lesen(_ text: String, jetzt: Date = Date()) throws -> KindCode {
        guard text.hasPrefix(Begleiter.base + "begleiter/#i="), text.count < 4000, let i = text.range(of: "#i=") else { throw Fehler.falsch }
        var s = String(text[i.upperBound...]).replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while s.count % 4 != 0 { s += "=" }
        guard let d = Data(base64Encoded: s), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any],
              (o["v"] as? NSNumber)?.intValue == 1, let k = o["k"] as? String, RemoteCode.vonBase32(k).count == 20,
              let t = (o["t"] as? NSNumber)?.doubleValue, let r = o["r"] as? [String: Any] else { throw Fehler.falsch }
        let her = jetzt.timeIntervalSince1970 - t
        guard her < 600, her > -120 else { throw Fehler.abgelaufen }
        func an(_ x: String) -> Bool { (r[x] as? NSNumber)?.intValue == 1 }
        func zeit(_ x: String) -> String {
            let v = r[x] as? String ?? ""
            return v.range(of: "^([01][0-9]|2[0-3]):[0-5][0-9]$", options: .regularExpression) != nil ? v : ""
        }
        let alter = Int(o["a"] as? String ?? "") ?? 12
        return KindCode(key: k, name: sauber(o["n"], 25), eltern: sauber(o["e"], 25), alter: [9, 12, 15, 16].contains(alter) ? alter : 12,
                        nur: an("nur"), sm: an("sm"), yt: an("yt"), ab: zeit("ab"), bis: zeit("bis").isEmpty ? "06:00" : zeit("bis"),
                        seiten: Array(AppStore.cleanDomains(r["s"] as? [String] ?? []).prefix(60)))
    }
    @MainActor private static func sauber(_ x: Any?, _ n: Int) -> String {
        String((x as? String ?? "").replacingOccurrences(of: "[<>\\p{Cc}]", with: "", options: .regularExpression).trimmingCharacters(in: .whitespacesAndNewlines).prefix(n))
    }
}

@MainActor
final class Kinder: ObservableObject {
    static let shared = Kinder()
    @Published private(set) var profil: KindProfil?
    var aktiv: Bool { profil != nil }

    private struct Anfrage: Codable { var a: String; var z: String; var u: String; var art: String; var t: Double }
    private static let anfragenKey = "kindAnfragen"
    private var anfragen: [Anfrage] {
        get {
            let l = UserDefaults.standard.data(forKey: Self.anfragenKey).flatMap { try? JSONDecoder().decode([Anfrage].self, from: $0) } ?? []
            return l.filter { Date().timeIntervalSince1970 - $0.t < 7 * 86400 }
        }
        set { UserDefaults.standard.set(try? JSONEncoder().encode(Array(newValue.suffix(30))), forKey: Self.anfragenKey) }
    }

    private init() { profil = Self.laden() }

    // MARK: Schlüsselbund

    private static var query: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "Lumen", kSecAttrAccount as String: "ch.lumenapp.lumen.kind"]
    }
    private static func laden() -> KindProfil? {
        var q = query
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var out: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess, let d = out as? Data else { return nil }
        return try? JSONDecoder().decode(KindProfil.self, from: d)
    }
    @discardableResult
    private func sichern(_ p: KindProfil) -> Bool {
        guard let d = try? JSONEncoder().encode(p) else { return false }
        var st = SecItemUpdate(Self.query as CFDictionary, [kSecValueData as String: d] as CFDictionary)
        if st == errSecItemNotFound {
            var q = Self.query
            q[kSecValueData as String] = d
            q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
            st = SecItemAdd(q as CFDictionary, nil)
        }
        guard st == errSecSuccess else { return false }
        profil = p
        return true
    }

    // MARK: Einrichten

    /// Seite und Schlüssel dieser Dienste in den Schutzregeln (dienste.js)
    private static let sozial: [(key: String, hosts: [String])] = [
        ("instagram", ["instagram.com"]), ("facebook", ["facebook.com"]), ("x", ["x.com", "twitter.com"]), ("threads", ["threads.net", "threads.com"]),
        ("reddit", ["reddit.com"]), ("tiktok", ["tiktok.com"]), ("snapchat", ["snapchat.com"])]
    private static let youtube = ["youtube.com", "youtu.be"]

    enum Ergebnis: Equatable { case neu, geaendert, weitere, fehler(String) }

    /// Gescannten Code übernehmen. Ein bekannter Schlüssel ändert nur die Regeln; ein unbekannter braucht offene Einstellungen.
    func uebernehmen(_ text: String) async -> Ergebnis {
        let c: KindCode
        do { c = try KindCode.lesen(text) } catch KindCode.Fehler.abgelaufen {
            return .fehler(String(localized: "Dieser Code ist abgelaufen. Tippe auf dem Handy der Eltern auf «Neuen Code zeigen»."))
        } catch { return .fehler(String(localized: "Das ist kein Code der Eltern aus Lumen.")) }
        let store = AppStore.shared
        let id = RemoteCode.kennung(SymmetricKey(data: RemoteCode.vonBase32(c.key)))
        let e = KindProfil.Eltern(id: id, name: c.eltern, key: c.key, seit: Date().timeIntervalSince1970)
        let geht = String(localized: "Das hat nicht geklappt.")
        if var p = profil {
            if p.eltern.contains(where: { $0.id == id }) {
                p.name = c.name.isEmpty ? p.name : c.name
                p.alter = c.alter; p.nur = c.nur; p.sm = c.sm; p.yt = c.yt; p.ab = c.ab; p.bis = c.bis; p.seiten = c.seiten
                guard sichern(p) else { return .fehler(geht) }
                anwenden()
                return .geaendert
            }
            guard store.isUnlocked else { return .fehler(String(localized: "Dieser Code gehört zu einer neuen Begleitperson. Öffne zuerst die Einstellungen mit dem Eltern-Code.")) }
            guard p.eltern.count < 6 else { return .fehler(geht) }
            p.eltern.append(e)
            guard sichern(p) else { return .fehler(geht) }
            return .weitere
        }
        guard store.isUnlocked || !store.setupDone else { return .fehler(geht) }
        let p = KindProfil(name: c.name, alter: c.alter, seit: Date().timeIntervalSince1970, eltern: [e], nur: c.nur, sm: c.sm, yt: c.yt,
                           ab: c.ab, bis: c.bis, seiten: c.seiten, frei: [])
        // Die Einstellungen öffnet nur noch ein Code der Eltern: das Passwort ist zufällig und niemandem bekannt
        guard await store.setPin(RemoteCode.base32(Data.random(20))), sichern(p) else { return .fehler(geht) }
        anwenden()
        store.forgetChanges()
        if store.setupDone { store.lockNow() }
        return .neu
    }

    /// Schutz nach dem Profil einstellen. Bilder, Videos und Texte prüft Lumen bei Kindern immer und streng.
    func anwenden() {
        guard let p = profil else { return }
        AppStore.shared.updateSettings(force: true) { s in
            s.enabled = true; s.blockDomains = true; s.blockKeywords = true; s.safeSearch = true
            s.imageFilter = true; s.bildschirmPruefung = true; s.messengerPruefen = true; s.videoFilter = true; s.textFilter = true
            s.strict = true; s.blockMediaDownloads = true; s.youtubeRuhig = true
            s.allowlist = []            // dort wäre der Filter ganz aus
            s.shopMode = p.alter >= 16
            s.focusGuard = p.alter >= 15
            s.modus = "glaube"          // ohne Tageszähler, Notfall-Knopf und Plan «Freiheit»
            s.riskLearning = false; s.reportEmail = ""; s.messenger = []
            s.eveningFrom = p.ab; s.eveningTo = p.bis
            for d in Self.sozial { s.dienstRegeln[d.key] = p.sm ? "zu" : nil }
            s.dienstRegeln["youtube.com"] = p.yt ? "zu" : nil
        }
        neuZeichnen()
    }

    private func neuZeichnen() {
        BrowserModel.shared.updateRules()
        for m in PageModel.all.allObjects { m.stilSkript(); m.webView.reload() }
    }

    /// Beim Start: Lumen wurde gelöscht und neu geladen, der Schutz der Eltern liegt noch im Schlüsselbund
    func wiederherstellen() async {
        #if DEBUG
        if UserDefaults.standard.string(forKey: "LumenVorschau") != nil { return }   // Bildschirmfotos der Einrichtung
        #endif
        guard aktiv, !AppStore.shared.setupDone else { return }
        guard await AppStore.shared.setPin(RemoteCode.base32(Data.random(20))) else { return }
        anwenden()
        AppStore.shared.nurBegleiten = false
        AppStore.shared.setupDone = true
    }

    /// Änderungen in den Einstellungen dieses iPhones (nur offen, also durch die Eltern)
    func aendern(_ f: (inout KindProfil) -> Void) {
        guard AppStore.shared.isUnlocked, var p = profil else { return }
        f(&p)
        p.seiten = Array(AppStore.cleanDomains(p.seiten).prefix(200))
        if sichern(p) { anwenden() }
    }
    func elternWeg(_ id: String) {
        guard AppStore.shared.isUnlocked, var p = profil, p.eltern.count > 1 else { return }
        p.eltern.removeAll { $0.id == id }
        sichern(p)
    }
    /// Kinderschutz ganz beenden: Lumen beginnt wieder bei der Einrichtung. Tagebuch und Notizen bleiben.
    func beenden() {
        guard AppStore.shared.isUnlocked else { return }
        SecItemDelete(Self.query as CFDictionary)
        profil = nil
        anfragen = []
        #if FAMILY_CONTROLS || DEBUG
        AppBlocker.shared.beenden()
        #endif
        Navigation.shared.closePages()
        BrowserModel.shared.goHome()
        AppStore.shared.neuBeginnen()
        neuZeichnen()
    }

    // MARK: Erlaubte Seiten

    /// www. und die Handy-Fassung einer Seite zählen als dieselbe Seite (de.m.wikipedia.org = de.wikipedia.org)
    static func kern(_ host: String) -> String {
        var h = host.lowercased()
        for v in ["www.", "m.", "mobile."] where h.hasPrefix(v) && h.dropFirst(v.count).contains(".") { h.removeFirst(v.count) }
        return h.replacingOccurrences(of: ".m.", with: ".")
    }
    private static func passt(_ host: String, _ liste: [String]) -> Bool {
        let h = kern(host)
        return liste.contains { let k = kern($0); return h == k || h.hasSuffix("." + k) }
    }
    private var freiJetzt: [KindProfil.Frei] {
        let n = Date().timeIntervalSince1970
        return (profil?.frei ?? []).filter { $0.bis == 0 || $0.bis > n }
    }
    /// Von den Eltern auf Anfrage geöffnet (hebt auch eine Sperre auf, der Bild- und Videofilter bleibt an)
    func geoeffnet(_ host: String) -> Bool { aktiv && Self.passt(host, freiJetzt.map(\.host)) }
    func textFrei(_ host: String) -> Bool { aktiv && Self.passt(host, freiJetzt.filter(\.text).map(\.host)) }
    var geoeffneteHosts: [String] { freiJetzt.map(\.host) }
    /// Alle immer offenen Seiten: Liste der Eltern und auf Anfrage für immer geöffnete
    var immerOffen: [String] { (profil?.seiten ?? []) + (profil?.frei ?? []).filter { $0.bis == 0 }.map(\.host) }

    /// Neue Seite bei «Nur erlaubte Seiten»: erst fragen. Hilfsangebote und die eigene Lumen-Seite sind immer offen.
    func istNoch(_ url: URL) -> Bool {
        guard let p = profil, p.nur, url.scheme == "https" || url.scheme == "http", let host = url.host else { return false }
        return !(DomainFilter.eigeneSeite(url) || DomainFilter.hostMatches(host, Anlauf.hosts) || Self.passt(host, p.seiten) || geoeffnet(host))
    }
    /// Schutzregeln der Dienste: von den Eltern geöffnete Dienste laufen mit Schutz statt gesperrt
    func dienstRegeln(_ r: [String: String]) -> [String: String] {
        guard aktiv, !freiJetzt.isEmpty else { return r }
        var r = r
        for d in Self.sozial where r[d.key] == "zu" && d.hosts.contains(where: { geoeffnet($0) }) { r[d.key] = "schutz" }
        if r["youtube.com"] == "zu", geoeffnet("youtube.com") { r["youtube.com"] = nil }
        return r
    }

    // MARK: Anfragen und Antworten

    /// Art der Sperre in Worten, für die Eltern (deutsch, der Begleiter übersetzt)
    private static func grundText(_ art: String) -> String {
        switch art {
        case "noch": return ""
        case "text": return "Unpassender Text"
        case "eigene": return "Eigene Sperrliste"
        case "dienst", "dienstzu": return "Gesperrter Dienst"
        default: return "Unpassende Seite"
        }
    }
    /// Alle Adressen eines Dienstes unter einer (youtu.be = youtube.com)
    private static func ziel(_ host: String) -> String {
        if passt(host, youtube) { return "youtube.com" }
        for d in sozial where passt(host, d.hosts) { return d.hosts[0] }
        return kern(host)
    }

    /// «Eltern fragen»: das Kind schickt den Link selbst (Nachrichten, WhatsApp …). Es geht nur mit, was hier steht.
    func fragen(art: String, grund: String) async -> [String: Any] {
        guard let p = profil, let url = BrowserModel.shared.lastBlockedURL, let host = url.host else { return ["ok": false, "error": "Keine gesperrte Seite gefunden."] }
        let z = Self.ziel(host)
        var l = anfragen
        let da = l.last { $0.z == z && $0.art == art }
        let q = da ?? Anfrage(a: Data.random(8).map { String(format: "%02x", $0) }.joined(), z: z, u: url.absoluteString, art: art, t: Date().timeIntervalSince1970)
        if da == nil { l.append(q); anfragen = l }
        var c = URLComponents(url: url, resolvingAgainstBaseURL: false)
        c?.query = nil; c?.fragment = nil; c?.user = nil; c?.password = nil   // keine Suchwörter mitschicken
        let g = String(grund.trimmingCharacters(in: .whitespacesAndNewlines).prefix(200))
        let o: [String: Any] = ["a": q.a, "z": z, "u": String((c?.string ?? z).prefix(120)), "k": Self.grundText(art), "g": g, "n": p.name,
                                "t": Int(q.t * 1000), "kd": 1, "p": p.eltern.map(\.id)]
        guard let d = try? JSONSerialization.data(withJSONObject: o) else { return ["ok": false, "error": "Nicht möglich."] }
        let b = d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
        let text = [I18n.t("Darf ich {0} öffnen?", z), g, I18n.t("Zum Antworten auf den Link tippen:"), Begleiter.base + "begleiter/#a=" + b].filter { !$0.isEmpty }.joined(separator: "\n")
        guard let top = lumenOben() else { return ["ok": false, "error": "Nicht möglich."] }
        let ok: Bool = await withCheckedContinuation { c in
            let vc = UIActivityViewController(activityItems: [text], applicationActivities: nil)
            vc.completionWithItemsHandler = { _, fertig, _, _ in c.resume(returning: fertig) }
            vc.popoverPresentationController?.sourceView = top.view
            top.present(vc, animated: true)
        }
        return ["ok": ok, "abbruch": !ok]
    }

    /// Code der Eltern: Antwort auf eine Anfrage (1 Stunde oder immer) oder der laufende Eltern-Code (1 Stunde, diese Seite)
    func freigeben(_ eingabe: String) async -> [String: Any] {
        let store = AppStore.shared
        if let bis = store.pinWartenBis { return ["ok": false, "error": store.wartenText(bis)] }
        let code = eingabe.filter { !$0.isWhitespace }
        guard code.count == 6, code.allSatisfy(\.isNumber), let p = profil else { return ["ok": false, "error": "Der Code hat 6 Ziffern."] }
        let keys = p.eltern.map { RemoteCode.vonBase32($0.key) }
        for q in anfragen.reversed() {
            for dauer in ["stunde", "immer"] where keys.contains(where: { Self.antwort($0, q.a, q.z, dauer) == code }) {
                anfragen = anfragen.filter { $0.a != q.a }   // jede Antwort gilt nur einmal
                return await oeffnen(q.z, immer: dauer == "immer", text: q.art == "text", URL(string: q.u))
            }
        }
        guard let url = BrowserModel.shared.lastBlockedURL, let host = url.host else { return ["ok": false, "error": "Keine gesperrte Seite gefunden."] }
        if RemoteCode.verify(code) { return await oeffnen(Self.ziel(host), immer: false, text: BrowserModel.shared.blocked == .text, url) }
        await store.falscheEingabe()
        return ["ok": false, "error": "Der Code stimmt nicht. Schau noch einmal genau hin."]
    }
    /// Gleich gerechnet wie anfrageCode in begleiter/app.js
    static func antwort(_ key: Data, _ a: String, _ z: String, _ dauer: String) -> String {
        let h = Array(HMAC<Insecure.SHA1>.authenticationCode(for: Data("lumen-anfrage|\(a)|\(z)|\(dauer)".utf8), using: SymmetricKey(data: key)))
        return RemoteCode.kuerzen(h)
    }
    private func oeffnen(_ host: String, immer: Bool, text: Bool, _ url: URL?) async -> [String: Any] {
        guard var p = profil else { return ["ok": false, "error": "Nicht möglich."] }
        let jetzt = Date().timeIntervalSince1970
        p.frei.removeAll { ($0.bis != 0 && $0.bis < jetzt) || ($0.host == host && (immer || $0.bis != 0)) }
        p.frei.append(.init(host: host, bis: immer ? 0 : jetzt + 3600, text: text))
        p.frei = Array(p.frei.suffix(300))
        guard sichern(p) else { return ["ok": false, "error": "Nicht möglich."] }
        BrowserModel.shared.updateRules()
        try? await Task.sleep(nanoseconds: 600_000_000)   // kurz warten, bis die neue Sperrliste aktiv ist
        if let url { BrowserModel.shared.open(url: url) }
        return ["ok": true]
    }

    // MARK: Inhalte

    /// Bereiche, die beim Kind nicht erscheinen: Kurse und Hilfen für Erwachsene, Begleiten, Abgleich, Mail
    var versteckt: Set<String> {
        guard let p = profil else { return [] }
        var v: Set<String> = ["programm", "kurs", "wochenbericht", "warum", "verstehen", "saeule", "haus", "routinen", "begleiten", "haushalt", "mail", "abgleich", "rueckmeldung", "statistik", "hilfe", "whatsapp", "telegram", "threema", "zoom"]
        if p.alter < 16 { v.insert("beichte") }
        if p.nur { v.insert("nachschlagen") }   // Das Lexikon käme sonst an der Liste vorbei
        return v
    }

    #if DEBUG
    /// Nur für Bildschirmfotos im Simulator (dort gibt es ohne Signatur keinen Schlüsselbund)
    func vorschau(nur: Bool = true) {
        let e = KindProfil.Eltern(id: "beispiel", name: "Mama", key: RemoteCode.base32(Data(repeating: 7, count: 20)), seit: Date().timeIntervalSince1970)
        profil = KindProfil(name: "Mia", alter: 12, seit: Date().timeIntervalSince1970, eltern: [e], nur: nur, sm: true, yt: true, ab: "", bis: "06:30",
                            seiten: ["klexikon.zum.de", "blinde-kuh.de", "wdrmaus.de"], frei: [])
        anwenden()
    }
    #endif
}

// MARK: Ansichten

/// QR-Code der Eltern scannen und das Ergebnis melden
struct KindScanKnopf: View {
    var titel: LocalizedStringKey = "QR-Code der Eltern scannen"
    var fertig: (Kinder.Ergebnis) -> Void = { _ in }
    @State private var meldung = ""
    @State private var gut = false
    @State private var busy = false

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Button { scannen() } label: { Label(titel, systemImage: "qrcode.viewfinder") }.disabled(busy)
            if !meldung.isEmpty { Text(verbatim: meldung).font(.footnote).foregroundStyle(gut ? Theme.accent : Theme.bad) }
        }
    }

    private func scannen() {
        busy = true; meldung = ""
        Task {
            defer { busy = false }
            guard await QRTool.kameraErlaubt() else {
                gut = false; meldung = String(localized: "Lumen hat keinen Zugriff auf die Kamera. Du kannst ihn in den iPhone-Einstellungen unter Lumen › Kamera erlauben."); return
            }
            guard let t = await QRScanner.scannen() else { return }
            let r = await Kinder.shared.uebernehmen(t)
            gut = true
            switch r {
            case .fehler(let f): gut = false; meldung = f
            case .geaendert: meldung = String(localized: "Die neuen Regeln gelten jetzt.")
            case .weitere: meldung = String(localized: "Die Begleitperson ist dazugekommen.")
            case .neu: break
            }
            fertig(r)
        }
    }
}

/// Einrichtung auf dem iPhone des Kindes: scannen, Bildschirmzeit, dem Kind zeigen, was die Eltern sehen
struct KindEinrichtung: View {
    @EnvironmentObject var store: AppStore
    @ObservedObject private var kinder = Kinder.shared
    @State var schritt = 0
    var zurueck: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            switch schritt {
            case 0:
                Image(systemName: "figure.and.child.holdinghands").font(.system(size: 44, weight: .light)).foregroundStyle(Theme.accent)
                Text("iPhone eines Kindes").font(.title.weight(.semibold))
                Text("Das richten die Eltern ein. Nimm zuerst dein eigenes Handy und danach dieses iPhone.").foregroundStyle(Theme.muted)
                VStack(alignment: .leading, spacing: 14) {
                    GuideStep(n: 1, text: "Öffne auf **deinem** Handy Lumen, dann «Ich begleite», und tippe auf **Kind hinzufügen**.")
                    GuideStep(n: 2, text: "Wähle Alter und Regeln. Dann erscheint ein QR-Code.")
                    GuideStep(n: 3, text: "Scanne ihn mit diesem iPhone.")
                }
                .card()
                KindScanKnopf { r in if r == .neu || r == .geaendert { schritt = 1 } }
                    .buttonStyle(LumenButtonStyle())
                Text("Lumen braucht dafür die Kamera. Es geht nichts ins Internet.").font(.footnote).foregroundStyle(Theme.muted)
                Button("Zurück", action: zurueck).buttonStyle(LumenButtonStyle(secondary: true))
            case 1:
                Text("Noch für die Eltern").font(.title.weight(.semibold))
                #if FAMILY_CONTROLS || DEBUG
                KindAppSchutz()
                #else
                Text("Der Schutz im Lumen-Browser steht. Löschen und andere Apps kann Lumen nicht selbst sperren. Das stellst du einmal in Apples Bildschirmzeit ein.")
                    .foregroundStyle(Theme.muted)
                #endif
                VStack(alignment: .leading, spacing: 14) {
                    GuideStep(n: 1, text: "**Einstellungen › Bildschirmzeit** einschalten und einen Code wählen, den dein Kind nicht kennt.")
                    GuideStep(n: 2, text: "*Apps löschen* und *Apps installieren*: **Nicht erlauben**.")
                    GuideStep(n: 3, text: "**Erlaubte Apps**: Safari ausschalten.")
                    GuideStep(n: 4, text: "**App-Limits**: Zeiten für Spiele und andere Apps setzen, wenn du willst.")
                }
                .card()
                Text("Die ausführliche Anleitung steht in Lumen unter Einstellungen › Ganzes iPhone schützen.").font(.footnote).foregroundStyle(Theme.muted)
                Button("Weiter") { schritt = 2 }.buttonStyle(LumenButtonStyle())
            default:
                Text("Lest das am besten zusammen.").font(.footnote.weight(.semibold)).foregroundStyle(Theme.accent)
                KindInfoInhalt()
                Button("Lumen starten") {
                    store.setupDone = true
                    Mitteilungsplan.erlaubnisFragen()
                }
                .buttonStyle(LumenButtonStyle())
            }
        }
    }
}

#if FAMILY_CONTROLS || DEBUG
/// Bildschirmzeit-Zugriff auf dem iPhone des Kindes: Apple verlangt dafür den Apple Account der Eltern (Familienfreigabe)
struct KindAppSchutz: View {
    @ObservedObject private var blocker = AppBlocker.shared
    @State private var laeuft = false

    var body: some View {
        Text("Der Schutz im Lumen-Browser steht. Bestätige hier einmal mit deinem Apple Account, dann kann dein Kind Lumen nicht löschen, und du kannst andere Apps in Lumen sperren.")
            .foregroundStyle(Theme.muted)
        if blocker.authorized {
            Label("Bestätigt. Andere Apps sperrst du in den Einstellungen unter «Apps sperren».", systemImage: "checkmark.circle.fill").foregroundStyle(Theme.accent)
        } else {
            Button("Mit Apple Account der Eltern bestätigen") {
                laeuft = true
                Task { await blocker.authorize(); laeuft = false }
            }
            .buttonStyle(LumenButtonStyle())
            .disabled(laeuft)
            if !blocker.message.isEmpty { Text(I18n.satz(blocker.message)).font(.footnote).foregroundStyle(Theme.bad) }
        }
        Text("Stelle danach noch Apples Bildschirmzeit ein. Das geht auch ohne diese Bestätigung.").foregroundStyle(Theme.muted)
    }
}
#endif

/// Für das Kind: was Lumen tut und was die Eltern sehen. Immer erreichbar unter «Mehr».
struct KindInfoInhalt: View {
    @ObservedObject private var kinder = Kinder.shared

    private func zeile(_ symbol: String, _ text: LocalizedStringKey) -> some View {
        Label { Text(text) } icon: { Image(systemName: symbol).foregroundStyle(Theme.accent) }
    }

    var body: some View {
        if let p = kinder.profil {
            VStack(alignment: .leading, spacing: 18) {
                Text("Hallo \(p.name)").font(.largeTitle.weight(.semibold))
                Text("Deine Eltern haben Lumen für dich eingerichtet, damit du im Internet gut unterwegs bist.").foregroundStyle(Theme.muted)
                VStack(alignment: .leading, spacing: 12) {
                    Text("Das sehen deine Eltern auf ihrem Handy").font(.headline)
                    zeile("hand.raised", "Welche Seite du anfragst")
                    zeile("text.bubble", "Was du dazu schreibst")
                }
                .frame(maxWidth: .infinity, alignment: .leading).card()
                VStack(alignment: .leading, spacing: 12) {
                    Text("Das sehen sie dort nicht").font(.headline)
                    zeile("book.closed", "Dein Tagebuch und deine Notizen")
                    zeile("message", "Deine Nachrichten")
                    zeile("magnifyingglass", "Was du suchst und welche Seiten du besuchst")
                    zeile("location", "Wo du bist")
                }
                .frame(maxWidth: .infinity, alignment: .leading).card()
                VStack(alignment: .leading, spacing: 12) {
                    Text("Das gilt im Lumen-Browser").font(.headline)
                    zeile(p.nur ? "checkmark.shield" : "globe", p.nur ? "Neue Seiten öffnen sich, wenn deine Eltern Ja sagen." : "Du kannst alle Seiten öffnen, Lumen prüft Bilder, Videos und Texte.")
                    if p.sm { zeile("person.2.slash", "Soziale Medien sind zu.") }
                    if p.yt { zeile("play.slash", "YouTube ist zu.") }
                    if !p.ab.isEmpty { zeile("moon", "Von \(p.ab) bis \(p.bis) ist Abendruhe.") }
                }
                .frame(maxWidth: .infinity, alignment: .leading).card()
                Text("Hat dich etwas erschreckt oder geht es dir nicht gut? Erzähl es jemandem, dem du vertraust. Unter Mehr › Anlaufstellen findest du Menschen, die dir zuhören.")
                    .font(.callout)
            }
        }
    }
}

struct KindInfoSeite: View {
    var body: some View {
        ScrollView { KindInfoInhalt().padding(20) }
            .foregroundStyle(Theme.text)
            .background(Theme.bg)
    }
}

/// Einstellungen auf dem iPhone des Kindes (offen nur mit dem Eltern-Code)
struct KindEinstellungen: View {
    @ObservedObject private var kinder = Kinder.shared
    @State private var seiten = ""
    @State private var weg: KindProfil.Eltern?
    @State private var beenden = false

    private func schalter(_ key: WritableKeyPath<KindProfil, Bool>) -> Binding<Bool> {
        Binding(get: { kinder.profil?[keyPath: key] ?? false }, set: { v in kinder.aendern { $0[keyPath: key] = v } })
    }

    var body: some View {
        if let p = kinder.profil {
            Section {
                Toggle("Nur erlaubte Seiten", isOn: schalter(\.nur))
                Toggle("Soziale Medien sperren", isOn: schalter(\.sm))
                Toggle("YouTube sperren", isOn: schalter(\.yt))
            } header: { Text("Schutz für \(p.name)") } footer: {
                Text("Bilder, Videos und Texte prüft Lumen bei Kindern immer streng.")
            }
            Section {
                TextEditor(text: $seiten).frame(minHeight: 110).font(.footnote.monospaced())
                    .textInputAutocapitalization(.never).autocorrectionDisabled()
                Button("Erlaubte Seiten speichern") {
                    let l = seiten.split(whereSeparator: \.isNewline).map(String.init)
                    kinder.aendern { q in q.seiten = l; q.frei.removeAll { $0.bis == 0 } }
                    seiten = kinder.immerOffen.joined(separator: "\n")
                }
            } header: { Text("Erlaubte Seiten (eine Adresse pro Zeile)") } footer: {
                Text("Auch auf erlaubten Seiten prüft Lumen Bilder und Videos weiter.")
            }
            .onAppear { seiten = kinder.immerOffen.joined(separator: "\n") }
            Section {
                ForEach(p.eltern) { e in
                    HStack {
                        VStack(alignment: .leading, spacing: 2) {
                            if e.name.isEmpty { Text("Eltern") } else { Text(verbatim: e.name) }
                            Text("seit \(Date(timeIntervalSince1970: e.seit).formatted(date: .abbreviated, time: .omitted))").font(.caption).foregroundStyle(Theme.muted)
                        }
                        Spacer()
                        if p.eltern.count > 1 {
                            Button("Entfernen", role: .destructive) { weg = e }.buttonStyle(.borderless).font(.footnote)
                        }
                    }
                }
                KindScanKnopf(titel: "Weitere Begleitperson")
            } header: { Text("Wer begleitet") } footer: {
                Text("Legt das Kind zuerst auf dem Handy der neuen Begleitperson an und scannt dann ihren QR-Code. Jede Begleitperson hat ihren eigenen Code.")
            }
            Section {
                KindScanKnopf()
            } footer: { Text("Übernimmt neue Regeln vom Handy der Eltern.") }
            Section {
                Button("Kinderschutz beenden", role: .destructive) { beenden = true }
            } footer: { Text("Danach beginnt Lumen wieder bei der Einrichtung. Tagebuch und Notizen bleiben.") }
            .confirmationDialog("Kinderschutz beenden", isPresented: $beenden, titleVisibility: .visible) {
                Button("Kinderschutz beenden", role: .destructive) { kinder.beenden() }
            }
            .alert("Begleitperson entfernen?", isPresented: Binding(get: { weg != nil }, set: { if !$0 { weg = nil } })) {
                Button("Entfernen", role: .destructive) { if let w = weg { kinder.elternWeg(w.id) }; weg = nil }
                Button("Abbrechen", role: .cancel) { weg = nil }
            } message: { Text("Ihre Codes gelten dann auf diesem iPhone nicht mehr.") }
        }
    }
}

/// Bestehendes Lumen zum iPhone eines Kindes machen (aus den offenen Einstellungen)
struct KindUmstellen: View {
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Text("iPhone eines Kindes").font(.title.weight(.semibold))
                Text("Danach gelten auf diesem iPhone die Regeln der Eltern. Das bisherige Passwort gilt nicht mehr, die Einstellungen öffnet nur noch der Eltern-Code. Kurse und Hilfen für Erwachsene werden ausgeblendet.")
                    .foregroundStyle(Theme.muted)
                KindScanKnopf { r in if r == .neu { dismiss(); Navigation.shared.closePages(); Navigation.shared.zeige("kindinfo") } }
                    .buttonStyle(LumenButtonStyle())
                Button("Abbrechen") { dismiss() }.buttonStyle(LumenButtonStyle(secondary: true))
            }
            .padding(24)
        }
        .foregroundStyle(Theme.text)
        .background(Theme.bg)
    }
}
