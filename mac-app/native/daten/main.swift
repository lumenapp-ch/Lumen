// Lumen Daten Helper: liest und schreibt am Mac die Kontakte und den Kalender über Apples Schnittstellen
// (Contacts, EventKit). Die Kontakte-App und die Kalender-App gehen dabei nie auf.
// Lumen startet es für einen einzigen Auftrag: JSON über stdin, Antwort als JSON über stdout, dann endet es.
//   {"was":"kontakteLesen","fragen":false}
//   {"was":"kontakteSchreiben","neu":[…],"aendern":[…],"loeschen":["…"]}
//   {"was":"kalenderLesen","von":"2026-12-01","bis":"2027-01-01","fragen":true}
//   {"was":"kalenderSpeichern","id":"","c":"Privat","t":"…","s":ISO,"e":ISO,"a":false,"ort":"","notiz":""}
//   {"was":"kalenderLoeschen","id":"…","c":"Privat"}
// Fehler: {"ok":false,"grund":"fragen"|"erlaubnis"|"lesen"|"zuViele"|"kalender"|"termin"|"speichern"}
// «fragen» = macOS hat noch nie gefragt, und dieser Auftrag darf nicht fragen (läuft im Hintergrund).
// Die Notizen der Kontakte gibt Apple nur mit besonderer Bewilligung heraus: Sie werden weder gelesen noch verändert.
import Contacts
import CoreGraphics
import EventKit
import Foundation

typealias Obj = [String: Any]

func antworten(_ o: Obj) -> Never {
    let d = (try? JSONSerialization.data(withJSONObject: o)) ?? Data("{\"ok\":false,\"grund\":\"lesen\"}".utf8)
    FileHandle.standardOutput.write(d)
    exit(0)
}
func fehler(_ grund: String, _ mehr: Obj = [:]) -> Never { antworten(mehr.merging(["ok": false, "grund": grund]) { a, _ in a }) }

func warten(_ start: (@escaping (Bool) -> Void) -> Void) -> Bool {
    let s = DispatchSemaphore(value: 0)
    var ja = false
    start { ja = $0; s.signal() }
    s.wait()
    return ja
}

// MARK: Kontakte

let kontakteStore = CNContactStore()
let felder: [CNKeyDescriptor] = [CNContactIdentifierKey, CNContactGivenNameKey, CNContactFamilyNameKey, CNContactOrganizationNameKey, CNContactBirthdayKey,
                                 CNContactPhoneNumbersKey, CNContactEmailAddressesKey, CNContactPostalAddressesKey].map { $0 as CNKeyDescriptor }

func kontakteErlaubt(fragen: Bool) {
    switch CNContactStore.authorizationStatus(for: .contacts) {
    case .authorized: return
    case .notDetermined:
        guard fragen else { fehler("fragen") }
        if !warten({ f in kontakteStore.requestAccess(for: .contacts) { ja, _ in f(ja) } }) { fehler("erlaubnis") }
    default: fehler("erlaubnis")
    }
}

/// Einzelne Karten, nicht die von macOS zusammengefassten: Sonst schriebe Lumen Angaben einer Karte in eine andere
func holen(_ ids: [String]?, hoechstens: Int = .max) throws -> [CNContact] {
    let r = CNContactFetchRequest(keysToFetch: felder)
    r.unifyResults = false
    if let ids { r.predicate = CNContact.predicateForContacts(withIdentifiers: ids) }
    var l: [CNContact] = []
    try kontakteStore.enumerateContacts(with: r) { c, stop in l.append(c); if l.count > hoechstens { stop.pointee = true } }
    return l
}

func alsObj(_ c: CNContact) -> Obj {
    var geb = ""
    if let b = c.birthday, let m = b.month, let d = b.day {
        if let j = b.year, j != 1604, j != NSDateComponentUndefined { geb = String(format: "%04d-%02d-%02d", j, m, d) } else { geb = String(format: "--%02d-%02d", m, d) }
    }
    return ["id": c.identifier, "vn": c.givenName, "nn": c.familyName, "firma": c.organizationName, "geb": geb,
            "tel": c.phoneNumbers.map { ["w": $0.value.stringValue, "l": $0.label ?? ""] },
            "mail": c.emailAddresses.map { ["w": $0.value as String, "l": $0.label ?? ""] },
            "adr": c.postalAddresses.map { ["strasse": $0.value.street, "plz": $0.value.postalCode, "ort": $0.value.city, "land": $0.value.country, "l": $0.label ?? ""] }]
}

func text(_ o: Obj, _ k: String) -> String { o[k] as? String ?? "" }
func knapp(_ s: String) -> String { s.trimmingCharacters(in: .whitespacesAndNewlines) }

/// Setzt nur, was sich geändert hat. Was Lumen nicht aufnehmen kann (mehr als 8 Nummern, ungültige Adressen, Kanton …), bleibt stehen.
func setzen(_ c: CNMutableContact, _ k: Obj) {
    if knapp(c.givenName) != text(k, "vn") { c.givenName = text(k, "vn") }
    if knapp(c.familyName) != text(k, "nn") { c.familyName = text(k, "nn") }
    if knapp(c.organizationName) != text(k, "firma") { c.organizationName = text(k, "firma") }
    let geb = text(k, "geb")
    if geb != text(alsObj(c), "geb") {
        let p = geb.split(separator: "-").compactMap { Int($0) }
        if p.count == 3 { c.birthday = DateComponents(calendar: Calendar(identifier: .gregorian), year: p[0], month: p[1], day: p[2]) }
        else if p.count == 2 { c.birthday = DateComponents(calendar: Calendar(identifier: .gregorian), month: p[0], day: p[1]) }
        else if geb.isEmpty { c.birthday = nil }
    }
    func liste<W>(_ alt: [CNLabeledValue<W>], _ neu: [Obj], _ max: Int, passt: (W) -> Bool, gleich: (W, Obj) -> Bool, bauen: (W?, Obj) -> W) -> [CNLabeledValue<W>] where W: NSCopying & NSSecureCoding {
        var da: [CNLabeledValue<W>] = [], bleibt: [CNLabeledValue<W>] = []
        for x in alt { if passt(x.value), da.count < max { da.append(x) } else { bleibt.append(x) } }
        var out: [CNLabeledValue<W>] = []
        for n in neu {
            let l = text(n, "l")
            if let i = da.firstIndex(where: { gleich($0.value, n) }) {
                let x = da.remove(at: i)
                let wert = bauen(x.value, n)
                out.append((x.label ?? "") == l ? x.settingValue(wert) : x.settingLabel(l, value: wert))
            } else { out.append(CNLabeledValue(label: l, value: bauen(nil, n))) }
        }
        return out + bleibt
    }
    let tel = k["tel"] as? [Obj] ?? [], mail = k["mail"] as? [Obj] ?? [], adr = k["adr"] as? [Obj] ?? []
    c.phoneNumbers = liste(c.phoneNumbers, tel, 8, passt: { !knapp($0.stringValue).isEmpty },
                           gleich: { knapp($0.stringValue) == text($1, "w") }, bauen: { alt, n in alt ?? CNPhoneNumber(stringValue: text(n, "w")) })
    c.emailAddresses = liste(c.emailAddresses, mail, 8, passt: { knapp($0 as String).range(of: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$", options: .regularExpression) != nil },
                             gleich: { knapp($0 as String) == text($1, "w") }, bauen: { alt, n in alt ?? text(n, "w") as NSString })
    c.postalAddresses = liste(c.postalAddresses, adr, 5, passt: { !(knapp($0.street) + knapp($0.postalCode) + knapp($0.city) + knapp($0.country)).isEmpty },
                              gleich: { knapp($0.street) == text($1, "strasse") && (knapp($0.city) == text($1, "ort") || knapp($0.postalCode) == text($1, "plz")) },
                              bauen: { alt, n in
        let a = (alt?.mutableCopy() as? CNMutablePostalAddress) ?? CNMutablePostalAddress()
        if knapp(a.street) != text(n, "strasse") { a.street = text(n, "strasse") }
        if knapp(a.postalCode) != text(n, "plz") { a.postalCode = text(n, "plz") }
        if knapp(a.city) != text(n, "ort") { a.city = text(n, "ort") }
        if knapp(a.country) != text(n, "land") { a.country = text(n, "land"); a.isoCountryCode = "" }
        return a.copy() as? CNPostalAddress ?? a
    })
}

func kontakteSchreiben(_ a: Obj) -> Never {
    kontakteErlaubt(fragen: false)
    var ids: [String: String] = [:], fehlt = 0
    func speichern(_ f: (CNSaveRequest) -> Void) -> Bool {
        let r = CNSaveRequest(); f(r)
        do { try kontakteStore.execute(r); return true } catch { return false }
    }
    // Jeder Kontakt einzeln: Lehnt Apple einen ab (z. B. ein Adressbuch nur zum Lesen), kommen die anderen trotzdem an
    for k in a["neu"] as? [Obj] ?? [] {
        let c = CNMutableContact(); setzen(c, k)
        if speichern({ $0.add(c, toContainerWithIdentifier: nil) }) { ids[text(k, "lid")] = c.identifier } else { fehlt += 1 }
    }
    for k in a["aendern"] as? [Obj] ?? [] {
        guard let alt = try? holen([text(k, "id")]).first, let c = alt.mutableCopy() as? CNMutableContact else { fehlt += 1; continue }
        setzen(c, k)
        if speichern({ $0.update(c) }) { ids[text(k, "lid")] = c.identifier } else { fehlt += 1 }
    }
    for id in a["loeschen"] as? [String] ?? [] {
        guard let alt = try? holen([id]).first, let c = alt.mutableCopy() as? CNMutableContact else { continue }
        if !speichern({ $0.delete(c) }) { fehlt += 1 }
    }
    // So, wie es jetzt wirklich im Adressbuch steht: Lumen erkennt daran, dass die Änderung von ihm selbst kam
    let stand = ids.isEmpty ? [] : ((try? holen(Array(ids.values))) ?? []).map(alsObj)
    antworten(["ok": true, "ids": ids, "fehler": fehlt, "kontakte": stand])
}

// MARK: Kalender

let kalenderStore = EKEventStore()

func kalenderErlaubt(fragen: Bool) {
    let s = EKEventStore.authorizationStatus(for: .event)
    if s == .notDetermined && !fragen { fehler("fragen") }
    if #available(macOS 14.0, *) {
        if s == .fullAccess { return }
        guard s == .notDetermined || (s == .writeOnly && fragen) else { fehler("erlaubnis") }
        if !warten({ f in kalenderStore.requestFullAccessToEvents { ja, _ in f(ja) } }) { fehler("erlaubnis") }
    } else {
        if s == .authorized { return }
        guard s == .notDetermined else { fehler("erlaubnis") }
        if !warten({ f in kalenderStore.requestAccess(to: .event) { ja, _ in f(ja) } }) { fehler("erlaubnis") }
    }
}

let iso: ISO8601DateFormatter = { let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]; return f }()

func farbe(_ c: CGColor?) -> Any {
    guard let c, let raum = CGColorSpace(name: CGColorSpace.sRGB), let k = c.converted(to: raum, intent: .defaultIntent, options: nil)?.components, k.count >= 3 else { return NSNull() }
    let z = k.prefix(3).map { Int((min(1, max(0, $0)) * 255).rounded()) }
    return String(format: "#%02x%02x%02x", z[0], z[1], z[2])
}

func kalenderLesen(_ a: Obj) -> Never {
    kalenderErlaubt(fragen: a["fragen"] as? Bool ?? false)
    let f = DateFormatter(); f.calendar = Calendar(identifier: .gregorian); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"
    guard let von = f.date(from: text(a, "von")), let bis = f.date(from: text(a, "bis")), bis > von else { fehler("lesen") }
    let kal = kalenderStore.calendars(for: .event), g = Calendar(identifier: .gregorian)
    let termine = kal.isEmpty ? [] : kalenderStore.events(matching: kalenderStore.predicateForEvents(withStart: von, end: bis, calendars: kal))
    let events = termine.compactMap { e -> Obj? in
        guard let s = e.startDate, var ende = e.endDate else { return nil }
        // Ganztägig: Lumen rechnet bis zum Beginn des nächsten Tages, Apple bis kurz vor Mitternacht
        if e.isAllDay { ende = g.date(byAdding: .day, value: 1, to: g.startOfDay(for: max(s, ende.addingTimeInterval(-1)))) ?? ende }
        return ["id": e.calendarItemExternalIdentifier ?? "", "t": e.title ?? "", "s": iso.string(from: s), "e": iso.string(from: ende),
                "a": e.isAllDay, "c": e.calendar?.title ?? "", "ort": e.location ?? "", "notiz": e.notes ?? "", "wdh": e.hasRecurrenceRules || e.isDetached]
    }
    antworten(["ok": true, "events": events, "kalender": kal.map { ["name": $0.title, "farbe": farbe($0.cgColor), "schreibbar": $0.allowsContentModifications] as Obj }])
}

func termin(_ a: Obj) -> EKEvent {
    let c = text(a, "c")
    guard !text(a, "id").isEmpty, let e = kalenderStore.calendarItems(withExternalIdentifier: text(a, "id")).compactMap({ $0 as? EKEvent }).first(where: { $0.calendar?.title == c })
    else { fehler("termin") }
    // Reihen ändert man in der Kalender-App, damit nie aus Versehen alle Wiederholungen betroffen sind
    if e.hasRecurrenceRules { fehler("termin") }
    return e
}

func kalenderSpeichern(_ a: Obj) -> Never {
    kalenderErlaubt(fragen: true)
    guard let s = iso.date(from: text(a, "s")), let ende = iso.date(from: text(a, "e")) else { fehler("speichern") }
    let e: EKEvent
    if text(a, "id").isEmpty {
        guard let k = kalenderStore.calendars(for: .event).first(where: { $0.title == text(a, "c") && $0.allowsContentModifications }) else { fehler("kalender") }
        e = EKEvent(eventStore: kalenderStore); e.calendar = k
    } else { e = termin(a) }
    let ganz = a["a"] as? Bool ?? false
    e.title = text(a, "t"); e.isAllDay = ganz; e.startDate = s; e.endDate = ganz ? ende.addingTimeInterval(-60) : ende
    // Lumen kürzt lange Texte: nur schreiben, wenn sie wirklich geändert wurden
    if String(knapp(e.location ?? "").utf16.prefix(200)) != text(a, "ort") { e.location = text(a, "ort") }
    if String(knapp(e.notes ?? "").utf16.prefix(2000)) != text(a, "notiz") { e.notes = text(a, "notiz") }
    do { try kalenderStore.save(e, span: .thisEvent, commit: true) } catch { fehler("speichern") }
    antworten(["ok": true, "id": e.calendarItemExternalIdentifier ?? ""])
}

func kalenderLoeschen(_ a: Obj) -> Never {
    kalenderErlaubt(fragen: true)
    let e = termin(a)
    do { try kalenderStore.remove(e, span: .thisEvent, commit: true) } catch { fehler("speichern") }
    antworten(["ok": true])
}

// MARK: Auftrag

let eingabe = FileHandle.standardInput.readDataToEndOfFile()
guard let auftrag = (try? JSONSerialization.jsonObject(with: eingabe)) as? Obj else { fehler("lesen") }
switch text(auftrag, "was") {
case "kontakteLesen":
    kontakteErlaubt(fragen: auftrag["fragen"] as? Bool ?? false)
    guard let l = try? holen(nil, hoechstens: 5000) else { fehler("lesen") }
    if l.count > 5000 { fehler("zuViele") }
    antworten(["ok": true, "kontakte": l.map(alsObj)])
case "kontakteSchreiben": kontakteSchreiben(auftrag)
case "kalenderLesen": kalenderLesen(auftrag)
case "kalenderSpeichern": kalenderSpeichern(auftrag)
case "kalenderLoeschen": kalenderLoeschen(auftrag)
default: fehler("lesen")
}
