import Contacts
import CryptoKit
import Foundation
import JavaScriptCore
import UIKit
import UniformTypeIdentifiers
import UserNotifications

/// Kontakte wie am Mac (2.0): gleiche Logik aus mac-app/lib/kontakte.js (Web/kontakte-lib.js) und die Befehle
/// in Web/kontakte-werk.js, hier in JavaScriptCore. Verschlüsselt in kontakte.lumen gespeichert.
/// Verknüpfung mit den iPhone-Kontakten (Contacts-Framework) statt der Mac-Kontakte-App.
@MainActor
enum Kontakte {
    private static let ordner: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Lumen", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }()
    private static let file = ordner.appendingPathComponent("kontakte.lumen")
    /// Für jeden iPhone-Kontakt ein Prüfwert und wann er sich zuletzt geändert hat
    /// (iOS gibt fremden Apps kein Änderungsdatum, darum merkt sich Lumen den Stand selbst)
    private static let standFile = ordner.appendingPathComponent("kontakte-apple-stand.json")
    private static var fehler = false

    private static let ctx: JSContext? = {
        guard let c = JSContext() else { return nil }
        c.exceptionHandler = { _, e in print("Kontakte:", e?.toString() ?? "") }
        let zufall: @convention(block) (Int) -> String = { n in
            var b = [UInt8](repeating: 0, count: max(1, min(64, n)))
            _ = SecRandomCopyBytes(kSecRandomDefault, b.count, &b)
            return b.map { String(format: "%02x", $0) }.joined()
        }
        let lesen: @convention(block) () -> Any = { MainActor.assumeIsolated { Kontakte.lesen() } }
        let schreiben: @convention(block) (String) -> Void = { j in MainActor.assumeIsolated { Kontakte.schreiben(j) } }
        let ar: @convention(block) () -> String = { MainActor.assumeIsolated { Look.ausrichtung } }
        let appleLesen: @convention(block) () -> String = { MainActor.assumeIsolated { Kontakte.appleLesen() } }
        let appleSchreiben: @convention(block) (String) -> String = { j in MainActor.assumeIsolated { Kontakte.appleSchreiben(j) } }
        c.setObject(zufall, forKeyedSubscript: "__zufall" as NSString)
        c.setObject(lesen, forKeyedSubscript: "__lesen" as NSString)
        c.setObject(schreiben, forKeyedSubscript: "__schreiben" as NSString)
        c.setObject(ar, forKeyedSubscript: "__ar" as NSString)
        c.setObject(appleLesen, forKeyedSubscript: "__appleLesen" as NSString)
        c.setObject(appleSchreiben, forKeyedSubscript: "__appleSchreiben" as NSString)
        c.evaluateScript(Web.text("kontakte-lib.js"))
        c.evaluateScript(Web.text("kontakte-werk.js"))
        return c
    }()

    /// '' = noch keine Kontakte, null = verschlüsselt, aber nicht lesbar (nie überschreiben)
    private static func lesen() -> Any {
        guard let d = try? Data(contentsOf: file) else { return "" }
        guard let p = Tresor.entschluesseln(d), let s = String(data: p, encoding: .utf8) else { fehler = true; return NSNull() }
        return s
    }
    private static func schreiben(_ json: String) {
        guard !fehler, let e = Tresor.verschluesseln(Data(json.utf8)) else { return }
        try? e.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        geaendert()
    }

    private static func werk(_ cmd: String, _ arg: Any? = nil) -> Any? {
        guard let c = ctx, let h = c.objectForKeyedSubscript("KT")?.objectForKeyedSubscript("handle") else { return nil }
        let r = h.call(withArguments: [cmd, arg ?? NSNull()])
        guard let r, !r.isUndefined, !r.isNull else { return nil }
        return r.toObject()
    }

    private static var da: Bool { FileManager.default.fileExists(atPath: file.path) }

    static func handle(_ cmd: String, _ arg: Any?, page: String) async -> Any? {
        guard page == "kontakte.html", !Privat.shared.gesperrt("kontakte") else { return nil }
        let a = arg as? [String: Any] ?? [:]
        switch cmd {
        case "ansicht":
            let r = werk("ansicht")
            Task { @MainActor in try? await Task.sleep(nanoseconds: 800_000_000); if await zugriff(fragen: false) { _ = werk("appleFaellig") } }
            return r
        case "apple", "appleJetzt":
            if (a["an"] as? Bool) != false, !(await zugriff(fragen: true)) {
                return ["fehler": "Lumen darf deine Kontakte noch nicht sehen. Erlaube es in den iPhone-Einstellungen unter Apps → Lumen → Kontakte."]
            }
            return werk(cmd, arg)
        case "import":
            var text = a["text"] as? String
            if text == nil {
                let typen: [UTType] = [.vCard, UTType(filenameExtension: "vcf") ?? .data]
                guard let u = await FilePicker.openMehrere(typen, mehrere: false).first else { return nil }
                guard let d = try? Data(contentsOf: u), d.count <= 30_000_000 else { return ["fehler": "Die Datei ist zu gross."] }
                text = String(data: d, encoding: .utf8) ?? String(data: d, encoding: .isoLatin1)
            }
            return werk("import", ["text": text ?? ""])
        case "export":
            guard let r = werk("exportText", arg) as? [String: Any], let name = r["name"] as? String, let text = r["text"] as? String else { return false }
            return await QRTool.teilen(Data(text.utf8), name: name)
        case "anrufen":
            let n = String((a["nummer"] as? String ?? "").filter { $0.isNumber || $0 == "+" }.prefix(30))
            guard n.count >= 3, let u = URL(string: "tel:" + n) else { return false }
            await UIApplication.shared.open(u)
            return true
        case "mail":
            guard let m = a["adresse"] as? String, m.range(of: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$", options: .regularExpression) != nil else { return false }
            // Mit eingerichteter Lumen-Mail dort schreiben (gefiltert), sonst mit der Mail-App des iPhones
            if Mail.eingerichtet { Mail.vorlage = m; Navigation.shared.openSeite("mail"); return true }
            guard let u = URL(string: "mailto:" + m) else { return false }
            await UIApplication.shared.open(u)
            return true
        case "karte":
            guard let s = a["adresse"] as? String, !s.trimmingCharacters(in: .whitespaces).isEmpty else { return false }
            MapTool.zeige(s.components(separatedBy: .whitespacesAndNewlines).filter { !$0.isEmpty }.joined(separator: " "))
            return true
        case "kalender":
            Navigation.shared.closePages()
            Task { @MainActor in try? await Task.sleep(nanoseconds: 400_000_000); Navigation.shared.showCalendar = true }
            return true
        case "exportText", "kalenderDaten", "geplant", "abHolen", "appleFaellig":
            return nil
        default:
            return werk(cmd, arg)
        }
    }

    // MARK: Für Kalender, Mail, Abgleich

    /// Geburtstage und Namenstage im Zeitraum (für den Lumen-Kalender)
    static func kalender(von: String, bis: String) -> [String: Any] {
        guard da, !Privat.shared.gesperrt("kontakte") || !Privat.shared.gesperrt("kalender") else { return ["geburtstage": [Any](), "namenstage": [Any]()] }
        return werk("kalender", ["von": von, "bis": bis]) as? [String: Any] ?? ["geburtstage": [Any](), "namenstage": [Any]()]
    }
    static func adressen() -> [[String: Any]] {
        guard da else { return [] }
        return werk("adressen") as? [[String: Any]] ?? []
    }
    static func oeffne(_ id: String) {
        _ = werk("oeffne", id)
        Navigation.shared.openSeite("kontakte")
    }

    // MARK: Geburtstags-Erinnerungen

    private static var planT: Task<Void, Never>?
    private static func geaendert() {
        planT?.cancel()
        planT = Task { @MainActor in
            try? await Task.sleep(nanoseconds: 600_000_000)
            if !Task.isCancelled { erinnerungenPlanen() }
            Navigation.shared.calendarPage.emit("kontakte-neu", NSNull())
        }
    }
    static func erinnerungenPlanen() {
        guard da else { return }
        let liste = (werk("geplant") as? [[String: Any]] ?? []).map { x -> [String: Any] in
            var y = x // in der Sprache von Lumen
            for k in ["title", "body"] { if let s = x[k] as? String { y[k] = I18n.satz(s) } }
            return y
        }
        let center = UNUserNotificationCenter.current()
        center.getPendingNotificationRequests { reqs in
            center.removePendingNotificationRequests(withIdentifiers: reqs.map(\.identifier).filter { $0.hasPrefix("lumen.geb.") })
            for x in liste {
                guard let id = x["id"] as? String, let ms = (x["zeit"] as? NSNumber)?.doubleValue else { continue }
                let s = ms / 1000 - Date().timeIntervalSince1970
                guard s > 1 else { continue }
                let c = UNMutableNotificationContent()
                c.title = x["title"] as? String ?? ""
                c.body = x["body"] as? String ?? ""
                c.sound = .default
                c.userInfo = ["kontakt": x["kontakt"] as? String ?? ""]
                center.add(UNNotificationRequest(identifier: "lumen.geb." + id, content: c, trigger: UNTimeIntervalNotificationTrigger(timeInterval: s, repeats: false)))
            }
        }
    }

    // MARK: iPhone-Kontakte

    private static let store = CNContactStore()

    static func zugriff(fragen: Bool) async -> Bool {
        switch CNContactStore.authorizationStatus(for: .contacts) {
        case .authorized: return true
        case .notDetermined:
            guard fragen else { return false }
            return (try? await store.requestAccess(for: .contacts)) ?? false
        default:
            if #available(iOS 18.0, *), CNContactStore.authorizationStatus(for: .contacts) == .limited { return true }
            return false
        }
    }

    private static let LABEL: [String: String] = [CNLabelPhoneNumberMobile: "mobil", CNLabelPhoneNumberiPhone: "mobil", CNLabelHome: "privat",
                                                  CNLabelWork: "arbeit", CNLabelPhoneNumberMain: "privat", CNLabelOther: "andere", CNLabelSchool: "andere"]
    private static let LABEL_SCHREIBEN: [String: String] = ["mobil": CNLabelPhoneNumberMobile, "privat": CNLabelHome, "arbeit": CNLabelWork, "andere": CNLabelOther]
    private static func art(_ label: String?, _ std: String) -> String { label.flatMap { LABEL[$0] } ?? std }

    private static let schluessel: [CNKeyDescriptor] = [CNContactGivenNameKey, CNContactFamilyNameKey, CNContactOrganizationNameKey, CNContactBirthdayKey,
                                                        CNContactPhoneNumbersKey, CNContactEmailAddressesKey, CNContactPostalAddressesKey].map { $0 as CNKeyDescriptor }

    private static func ladeStand() -> [String: [String: Any]] {
        guard let d = try? Data(contentsOf: standFile), let o = try? JSONSerialization.jsonObject(with: d) as? [String: [String: Any]] else { return [:] }
        return o
    }
    private static func sichereStand(_ s: [String: [String: Any]]) {
        guard let d = try? JSONSerialization.data(withJSONObject: s) else { return }
        try? d.write(to: standFile, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    /// → JSON { ok, kontakte: [{ id, vn, nn, firma, geb, t, tel, mail, adr }] } im Lumen-Format (wie lib/kontakte-apple.js)
    private static func appleLesen() -> String {
        func json(_ o: Any) -> String { (try? JSONSerialization.data(withJSONObject: o)).flatMap { String(data: $0, encoding: .utf8) } ?? "{\"ok\":false}" }
        var liste: [CNContact] = []
        do {
            try store.enumerateContacts(with: CNContactFetchRequest(keysToFetch: schluessel)) { c, stop in
                liste.append(c); if liste.count > 5000 { stop.pointee = true }
            }
        } catch { return json(["ok": false, "error": "Die iPhone-Kontakte liessen sich nicht lesen."]) }
        if liste.count > 5000 { return json(["ok": false, "error": "In den iPhone-Kontakten sind mehr als 5000 Einträge. Lumen verknüpft höchstens 5000."]) }
        var stand = ladeStand(), neuStand: [String: [String: Any]] = [:]
        let jetzt = Date().timeIntervalSince1970 * 1000
        var out: [[String: Any]] = []
        for c in liste {
            var geb = ""
            if let b = c.birthday, let m = b.month, let d = b.day {
                geb = b.year.map { String(format: "%04d-%02d-%02d", $0, m, d) } ?? String(format: "--%02d-%02d", m, d)
            }
            let tel = c.phoneNumbers.map { ["a": art($0.label, "mobil"), "w": $0.value.stringValue, "al": $0.label ?? ""] }
            let mail = c.emailAddresses.map { ["a": art($0.label, "privat"), "w": $0.value as String, "al": $0.label ?? ""] }
            let adr = c.postalAddresses.map { ["a": art($0.label, "privat"), "strasse": $0.value.street, "plz": $0.value.postalCode, "ort": $0.value.city, "land": $0.value.country, "al": $0.label ?? ""] }
            var k: [String: Any] = ["id": c.identifier, "vn": c.givenName, "nn": c.familyName, "firma": c.organizationName, "geb": geb, "tel": tel, "mail": mail, "adr": adr]
            let pruef = SHA256.hash(data: (try? JSONSerialization.data(withJSONObject: k, options: .sortedKeys)) ?? Data()).map { String(format: "%02x", $0) }.joined()
            let alt = stand[c.identifier]
            let t = (alt?["h"] as? String) == pruef ? ((alt?["t"] as? NSNumber)?.doubleValue ?? jetzt) : jetzt
            neuStand[c.identifier] = ["h": pruef, "t": t]
            k["t"] = t
            out.append(k)
        }
        stand = neuStand
        sichereStand(stand)
        return json(["ok": true, "kontakte": out])
    }

    /// raus: { neu, aendern, loeschen } (Lumen-Kontakte) → JSON { ok, neu: {lumenId: appleId}, t: {lumenId: zeit}, fehler }
    private static func appleSchreiben(_ j: String) -> String {
        func json(_ o: Any) -> String { (try? JSONSerialization.data(withJSONObject: o)).flatMap { String(data: $0, encoding: .utf8) } ?? "{\"ok\":false}" }
        guard let d = j.data(using: .utf8), let raus = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return json(["ok": false]) }
        let neu = (raus["neu"] as? [[String: Any]] ?? []).prefix(2000), aendern = (raus["aendern"] as? [[String: Any]] ?? []).prefix(2000)
        let loeschen = (raus["loeschen"] as? [String] ?? []).prefix(500)
        func lab(_ x: [String: Any], _ std: String) -> String { (x["al"] as? String).flatMap { $0.isEmpty ? nil : $0 } ?? LABEL_SCHREIBEN[x["a"] as? String ?? ""] ?? std }
        func setzen(_ c: CNMutableContact, _ k: [String: Any]) {
            c.givenName = k["vn"] as? String ?? ""; c.familyName = k["nn"] as? String ?? ""; c.organizationName = k["firma"] as? String ?? ""
            let g = k["geb"] as? String ?? ""
            if let m = g.range(of: "^(\\d{4}|-)-(\\d\\d)-(\\d\\d)$", options: .regularExpression).map({ String(g[$0]) }) {
                let p = m.split(separator: "-", omittingEmptySubsequences: true).map(String.init)
                var dc = DateComponents()
                if p.count == 3 { dc.year = Int(p[0]); dc.month = Int(p[1]); dc.day = Int(p[2]) } else if p.count == 2 { dc.month = Int(p[0]); dc.day = Int(p[1]) }
                c.birthday = dc
            } else { c.birthday = nil }
            c.phoneNumbers = (k["tel"] as? [[String: Any]] ?? []).map { CNLabeledValue(label: lab($0, CNLabelPhoneNumberMobile), value: CNPhoneNumber(stringValue: $0["w"] as? String ?? "")) }
            c.emailAddresses = (k["mail"] as? [[String: Any]] ?? []).map { CNLabeledValue(label: lab($0, CNLabelHome), value: ($0["w"] as? String ?? "") as NSString) }
            c.postalAddresses = (k["adr"] as? [[String: Any]] ?? []).map { x in
                let a = CNMutablePostalAddress(); a.street = x["strasse"] as? String ?? ""; a.postalCode = x["plz"] as? String ?? ""
                a.city = x["ort"] as? String ?? ""; a.country = x["land"] as? String ?? ""
                return CNLabeledValue(label: lab(x, CNLabelHome), value: a as CNPostalAddress)
            }
        }
        var erg: [String: Any] = ["ok": true], neuIds: [String: String] = [:], zeiten: [String: Double] = [:]
        var fehlerZahl = 0
        let req = CNSaveRequest()
        var neuKontakte: [(String, CNMutableContact)] = []
        for k in neu {
            let c = CNMutableContact(); setzen(c, k); req.add(c, toContainerWithIdentifier: nil)
            neuKontakte.append((k["id"] as? String ?? "", c))
        }
        var geaenderte: [(String, String)] = []
        for k in aendern {
            guard let aid = k["apple"] as? String,
                  let alt = try? store.unifiedContact(withIdentifier: aid, keysToFetch: schluessel), let c = alt.mutableCopy() as? CNMutableContact
            else { fehlerZahl += 1; continue }
            setzen(c, k); req.update(c); geaenderte.append((k["id"] as? String ?? "", aid))
        }
        for aid in loeschen {
            guard let alt = try? store.unifiedContact(withIdentifier: aid, keysToFetch: [CNContactIdentifierKey as CNKeyDescriptor]),
                  let c = alt.mutableCopy() as? CNMutableContact else { continue }
            req.delete(c)
        }
        do { try store.execute(req) } catch { return json(["ok": false, "error": "Die iPhone-Kontakte liessen sich nicht speichern."]) }
        // Neuer Stand: was Lumen eben geschrieben hat, gilt nicht als Änderung auf dem iPhone
        let jetzt = Date().timeIntervalSince1970 * 1000
        for (lid, c) in neuKontakte { neuIds[lid] = c.identifier; zeiten[lid] = jetzt }
        for (lid, _) in geaenderte { zeiten[lid] = jetzt }
        _ = appleLesen()   // Prüfwerte nachführen
        var stand = ladeStand()
        for (lid, aid) in geaenderte { stand[aid]?["t"] = jetzt; _ = lid }
        for (_, c) in neuKontakte { stand[c.identifier]?["t"] = jetzt }
        sichereStand(stand)
        erg["neu"] = neuIds; erg["t"] = zeiten
        if fehlerZahl > 0 { erg["fehler"] = "\(fehlerZahl)" }
        return json(erg)
    }
}

// MARK: Abgleich (wie AB.kontakte am Mac)
extension Kontakte {
    /// Für «Alles finden»; nil, solange es keine Kontakte gibt
    static func fuerSuche() -> [String: Any]? { da ? (try? abLesen()) as? [String: Any] : nil }
    static func abLesen() throws -> Any {
        guard let r = werk("abLesen") as? [String: Any], r["fehler"] == nil else { throw Abgleich.Fehler.text("Die Kontakte liessen sich auf diesem iPhone nicht öffnen.") }
        return r
    }
    static func abSchreiben(_ m: [String: Any]) {
        let r = werk("abSchreiben", m) as? [String: Any]
        if r?["apple"] as? Bool == true {
            Task { @MainActor in try? await Task.sleep(nanoseconds: 3_000_000_000); if await zugriff(fragen: false) { _ = werk("appleJetzt") } }
        }
    }
}

extension Kontakte {
    /// Adressen für die Vorschläge beim Schreiben einer Mail
    static func adressen() -> Any { werk("adressen") ?? [] }
}
