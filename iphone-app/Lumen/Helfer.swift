import ContactsUI
import UIKit

/// Notfall: Vertrauensperson mit einem Tipp anrufen oder ihr schreiben (gleiche Karte wie am Mac, mac-app/ui/helfer.js).
/// Lumen ruft und schreibt nie von selbst: Es öffnet Telefon, Nachrichten oder WhatsApp, abschicken muss man sie dort selbst.
@MainActor
enum Helfer {
    static func handle(_ arg: Any?) async -> Any? {
        let a = arg as? [String: Any] ?? [:]
        switch a["cmd"] as? String ?? "" {
        case "info":
            let c = Diary.shared.data["config"] as? [String: Any] ?? [:]
            let wege: [String: Any] = ["anrufen": true, "nachrichten": true, "whatsapp": Messenger.whatsappDa, "kontakte": "system"]
            return ["helfer": sauber(c["helfer"]), "meine": Diary.shared.meineNummer, "contact": c["contact"] as? String ?? "", "land": Locale.current.region?.identifier ?? "", "wege": wege] as [String: Any]
        case "speichern":
            let l = sauber(a["arg"])
            Diary.shared.helferSetzen(l)
            return ["helfer": l]
        case "meineNummer":
            Diary.shared.meineNummerSetzen(a["arg"] as? String ?? "")
            return ["meine": Diary.shared.meineNummer]
        case "kontakte":
            guard let w = await KontaktWahl.zeigen() else { return nil }
            return ["n": w.name, "t": w.nummer]
        case "kopieren":
            guard let s = a["arg"] as? String else { return false }
            UIPasteboard.general.string = String(s.prefix(500))
            return true
        case "oeffnen":
            let o = a["arg"] as? [String: Any] ?? [:]
            guard let u = adresse(weg: o["weg"] as? String ?? "", nummer: o["nr"] as? String ?? "", text: o["text"] as? String ?? "") else { return false }
            return await UIApplication.shared.open(u)
        default:
            return nil
        }
    }

    private static func sauber(_ x: Any?) -> [[String: String]] {
        let erlaubt = Set("0123456789+ ()/.-")
        let l = (x as? [[String: Any]] ?? []).map { h -> [String: String] in
            let n = (h["n"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            let t = (h["t"] as? String ?? "").filter { erlaubt.contains($0) }.trimmingCharacters(in: .whitespaces)
            return ["n": String(n.prefix(60)), "t": String(t.prefix(30))]
        }
        return Array(l.filter { !$0["n", default: ""].isEmpty && $0["t", default: ""].filter(\.isNumber).count >= 3 }.prefix(2))
    }

    private static func adresse(weg: String, nummer: String, text: String) -> URL? {
        let ziffern = Set("0123456789+")
        let nr = String(nummer.filter { ziffern.contains($0) }.prefix(16))
        guard nr.count >= 3 else { return nil }
        var frei = CharacterSet.alphanumerics
        frei.insert(charactersIn: "-._~")
        let t = String(text.prefix(300)).addingPercentEncoding(withAllowedCharacters: frei) ?? ""
        switch weg {
        case "anrufen": return URL(string: "tel:" + nr)
        case "nachrichten": return URL(string: "sms:" + nr + "&body=" + t)
        case "whatsapp": return URL(string: "whatsapp://send?phone=" + nr.replacingOccurrences(of: "+", with: "") + "&text=" + t)
        default: return nil
        }
    }
}

/// Auswahl aus den iPhone-Kontakten. Lumen sieht nur den gewählten Eintrag, eine Erlaubnis braucht es dafür nicht.
@MainActor
private final class KontaktWahl: NSObject, CNContactPickerDelegate {
    struct Wahl { let name: String; let nummer: String }
    private static var laufend: KontaktWahl?
    private var fertig: CheckedContinuation<Wahl?, Never>?

    static func zeigen() async -> Wahl? {
        guard laufend == nil, let oben = lumenOben() else { return nil }
        let w = KontaktWahl()
        laufend = w
        defer { laufend = nil }
        return await withCheckedContinuation { c in
            w.fertig = c
            let p = CNContactPickerViewController()
            p.delegate = w
            p.displayedPropertyKeys = [CNContactPhoneNumbersKey]
            p.predicateForEnablingContact = NSPredicate(format: "phoneNumbers.@count > 0")
            p.predicateForSelectionOfContact = NSPredicate(format: "phoneNumbers.@count == 1")
            oben.present(p, animated: true)
        }
    }

    private func ende(_ w: Wahl?) {
        fertig?.resume(returning: w)
        fertig = nil
    }
    private nonisolated static func name(_ c: CNContact) -> String {
        c.givenName.isEmpty ? (c.familyName.isEmpty ? c.organizationName : c.familyName) : (c.givenName + " " + c.familyName).trimmingCharacters(in: .whitespaces)
    }

    nonisolated func contactPickerDidCancel(_ picker: CNContactPickerViewController) {
        MainActor.assumeIsolated { ende(nil) }
    }
    nonisolated func contactPicker(_ picker: CNContactPickerViewController, didSelect contact: CNContact) {
        let w = Wahl(name: Self.name(contact), nummer: contact.phoneNumbers.first?.value.stringValue ?? "")
        MainActor.assumeIsolated { ende(w) }
    }
    nonisolated func contactPicker(_ picker: CNContactPickerViewController, didSelect contactProperty: CNContactProperty) {
        let w = Wahl(name: Self.name(contactProperty.contact), nummer: (contactProperty.value as? CNPhoneNumber)?.stringValue ?? "")
        MainActor.assumeIsolated { ende(w) }
    }
}
