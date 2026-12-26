import Foundation
import CryptoKit
import Security
import SwiftUI
import CoreImage.CIFilterBuiltins

/// Vertrauensperson aus der Ferne verbinden, ohne Server (Gegenstück zu mac-app/lib/fern.js und begleiter/app.js, fern…).
/// Dieses iPhone verschickt nur den öffentlichen Teil eines Schlüsselpaars (Link #v=). Die Vertrauensperson antwortet mit ihrem
/// öffentlichen Teil (Link #w=). Beide rechnen daraus Freigabe-Schlüssel und Passwort aus; in den Links steht nichts Geheimes.
/// Hat sie Mitteilungen erlaubt, hängt in derselben Antwort ihr Handy für Sofort-Meldungen (&s=, verschlüsselt mit diesem Schlüssel).
/// Das Passwort gilt erst mit der Antwort, sonst wären die Einstellungen zugesperrt, falls nie jemand antwortet.
@MainActor
final class Fern: ObservableObject {
    static let shared = Fern()

    struct Offen: Codable { var i: String; var d: Data; var p: Data }
    /// g = "i": Die Einladung kommt von einem iPhone. Nur dann bietet der Begleiter den Bildschirmzeit-Code an.
    private struct Hin: Codable { var v = 1; var p: String; var n: String; var g = "i" }
    private struct Antwort: Codable { var v: Int; var i: String; var p: String; var c: String; var n: String? }

    /// Geprüfte Antwort mit Handy für Sofort-Meldungen. Gilt erst nach der Zustimmung (Regel 5.1.2) und wird nicht abgelegt:
    /// Schliesst man Lumen vorher, tippt man die Antwort einfach nochmals an.
    struct Zusage { let i: String; let key: Data; let pw: String; let name: String; let abo: WebPush.Abo? }
    /// Was nach dem Verbinden kommt: Ist sie da? › Code setzen oder beim nächsten Treffen
    enum Schritt { case frage, code, spaeter, gesetzt }

    @Published private(set) var offen: Offen?
    @Published private(set) var zusage: Zusage?
    /// Nach «Verbinden», bevor etwas hinausgeht: Frage nach der eigenen Handynummer (freiwillig)
    @Published var nummerFrage = false
    @Published var schritt: Schritt?
    /// In diesem Programmlauf eben verbunden: Einrichtung und Blatt zeigen, wie es weitergeht
    var verbunden: Bool { schritt != nil }
    /// Eine erste Sofort-Meldung ist unterwegs
    private(set) var gemeldet = false
    /// Der Bildschirmzeit-Code fehlt noch. Lumen kann ihn nicht sehen, darum bestätigt ihn die Vertrauensperson.
    @Published private(set) var codeOffen = UserDefaults.standard.bool(forKey: "lumen.fernCodeOffen") {
        didSet { UserDefaults.standard.set(codeOffen, forKey: "lumen.fernCodeOffen") }
    }
    @Published private(set) var fehler = ""
    @Published private(set) var laeuft = false
    /// Blatt über der App (Antwort angetippt, Einstellungen oder Erinnerung beim Start)
    @Published var zeigen = false

    private init() { offen = Self.laden() }

    #if DEBUG
    /// Bildschirmfotos der Bauprüfung: ohne Schlüsselbund
    func vorschau(_ art: String) {
        let paar = P256.KeyAgreement.PrivateKey(), pub = paar.publicKey.x963Representation
        schritt = ["verbunden": .frage, "code": .code, "spaeter": .spaeter, "gesetzt": .gesetzt][art]
        offen = verbunden ? nil : Offen(i: Self.kennung(pub), d: paar.rawRepresentation, p: pub)
        nummerFrage = art == "nummer"
        zusage = art == "zusage" || art == "nummer" ? Zusage(i: "", key: Data(), pw: "", name: "Paul", abo: .init(id: "", e: "", p: "", a: "", vp: "", vd: "", g: "", seit: 0)) : nil
    }
    #endif

    // MARK: Link

    /// Neuer Link. Nur mit entsperrten Einstellungen oder in der Einrichtung; damit ist auch das spätere Verbinden erlaubt.
    func neu() {
        guard offen == nil, !Kinder.shared.aktiv, AppStore.shared.isUnlocked || !AppStore.shared.setupDone else { return }
        let paar = P256.KeyAgreement.PrivateKey(), pub = paar.publicKey.x963Representation
        let o = Offen(i: Self.kennung(pub), d: paar.rawRepresentation, p: pub)
        guard Self.sichern(o) else { fehler = I18n.t("Das hat nicht geklappt."); return }
        schritt = nil; zusage = nil; fehler = ""; offen = o
    }

    func verwerfen() { guard offen != nil else { return }; Self.vergessen(); offen = nil; zusage = nil; fehler = "" }

    var link: URL? {
        guard let o = offen, let d = try? JSONEncoder().encode(Hin(p: Self.b64url(o.p), n: String(Look.vorname.prefix(40)))) else { return nil }
        return URL(string: Begleiter.base + "begleiter/#v=" + Self.b64url(d))
    }

    // MARK: Noch keine Vertrauensperson (Einrichtung: «Ich habe noch niemanden»)

    /// Einmal pro Woche auf der Startseite daran erinnern (gleich wie vpFrage in main.js). «Später» schweigt wieder eine Woche.
    static func vpFrage(_ tun: String) -> Bool {
        let store = AppStore.shared
        guard store.setupDone, !store.hasPin, !Kinder.shared.aktiv, shared.offen == nil else { return false }
        let d = UserDefaults.standard, k = "vpFrageSeit", jetzt = Date().timeIntervalSince1970
        var seit = d.double(forKey: k)
        if tun == "spaeter" || tun == "oeffnen" || seit <= 0 || seit > jetzt { seit = jetzt; d.set(seit, forKey: k) }
        if tun == "oeffnen" { shared.neu(); shared.zeigen = true; return true }
        return jetzt - seit >= 7 * 86400
    }

    // MARK: Antwort

    /// lumenapp://verbinden#w=… oder derselbe Link im Browser von Lumen. Prüft selbst; ein fremder Link bewirkt nichts.
    func oeffnen(_ url: URL) {
        guard !Kinder.shared.aktiv, offen != nil, Self.antwortText(url.absoluteString) != nil else { return }
        if AppStore.shared.setupDone { zeigen = true }
        Task { await annehmen(url.absoluteString) }
    }

    /// Prüft die Antwort. Bringt sie ein Handy für Sofort-Meldungen mit, fragt Lumen zuerst (zusage), sonst sind beide gleich verbunden.
    func annehmen(_ text: String) async {
        guard !laeuft else { return }
        laeuft = true; defer { laeuft = false }
        fehler = ""
        guard let t = Self.antwortText(text), let d = Self.vonB64url(t.w), let a = try? JSONDecoder().decode(Antwort.self, from: d), a.v == 1 else {
            fehler = I18n.t("Das ist keine Antwort aus Lumen."); return
        }
        guard let o = offen, a.i == o.i else { fehler = I18n.t("Diese Antwort gehört zu einer anderen Einladung."); return }
        guard let vp = Self.vonB64url(a.p), let r = Self.ableiten(o, vp), Self.gleich(Self.probe(r.key, o.i), a.c) else {
            fehler = I18n.t("Das ist keine Antwort aus Lumen."); return
        }
        let name = String((a.n ?? "").filter { $0.isLetter || $0.isNumber || " .'’-".contains($0) }.prefix(30)).trimmingCharacters(in: .whitespaces)
        let z = Zusage(i: o.i, key: r.key, pw: r.pw, name: name, abo: t.s.flatMap { WebPush.aboAusLink($0, r.key) })
        nummerFrage = false
        if z.abo != nil { zusage = z } else { await abschliessen(z, meldungen: false) }
    }

    /// «Verbinden» oder «Ohne Meldungen verbinden»
    func zustimmen(meldungen: Bool) async {
        guard !laeuft, let z = zusage else { return }
        if meldungen, !nummerFrage, Diary.shared.meineNummer.isEmpty { nummerFrage = true; return }
        laeuft = true; defer { laeuft = false }
        fehler = ""
        await abschliessen(z, meldungen: meldungen)
    }

    /// Antwort auf die Frage nach der eigenen Nummer (leer = «Lieber nicht»). Zugestimmt wurde schon davor mit «Verbinden».
    func nummerAntwort(_ t: String) async {
        guard nummerFrage else { return }
        if !t.isEmpty { Diary.shared.meineNummerSetzen(t) }
        await zustimmen(meldungen: nummerFrage)
    }

    private func abschliessen(_ z: Zusage, meldungen: Bool) async {
        guard offen?.i == z.i else { zusage = nil; return }
        // Zuerst der Schlüssel (damit geht notfalls ein neues Passwort), dann das Passwort, zuletzt den offenen Link vergessen
        guard RemoteCode.uebernehmen(z.key), await AppStore.shared.setPinFern(z.pw) else { fehler = I18n.t("Das hat nicht geklappt."); return }
        Self.vergessen()
        gemeldet = false
        if meldungen, let abo = z.abo { Meldung.ausAntwort(abo); gemeldet = true }
        nummerFrage = false
        offen = nil; zusage = nil; codeOffen = true; schritt = .frage
    }

    // MARK: Bildschirmzeit-Code

    func codeSpaeter() { schritt = .spaeter }
    func codeGesetzt() { codeOffen = false; schritt = .gesetzt }
    /// Einstellungen: offenen Schritt nachholen
    func codeNachholen() { schritt = .code; zeigen = true }

    // MARK: Rechnen (gleich wie lib/fern.js)

    private static func ableiten(_ o: Offen, _ vp: Data) -> (key: Data, pw: String)? {
        guard vp.count == 65, let eigen = try? P256.KeyAgreement.PrivateKey(rawRepresentation: o.d),
              let andere = try? P256.KeyAgreement.PublicKey(x963Representation: vp),
              let geheim = try? eigen.sharedSecretFromKeyAgreement(with: andere) else { return nil }
        let salt = Data(SHA256.hash(data: o.p + vp))
        let b = geheim.hkdfDerivedSymmetricKey(using: SHA256.self, salt: salt, sharedInfo: Data("lumen-fern-v1".utf8), outputByteCount: 40)
            .withUnsafeBytes { Data($0) }
        let z = Array(RemoteCode.base32(Data(b.suffix(20))).prefix(12))
        return (Data(b.prefix(20)), [z[0..<4], z[4..<8], z[8..<12]].map { String($0) }.joined(separator: "-"))
    }
    private static func probe(_ key: Data, _ i: String) -> String {
        String(b64url(Data(HMAC<SHA256>.authenticationCode(for: Data(("lumen-fern|" + i).utf8), using: SymmetricKey(data: key)))).prefix(22))
    }
    private static func kennung(_ pub: Data) -> String { String(b64url(Data(SHA256.hash(data: pub))).prefix(11)) }
    private static func gleich(_ a: String, _ b: String) -> Bool {
        let x = Array(a.utf8), y = Array(b.utf8)
        return x.count == y.count && zip(x, y).reduce(UInt8(0)) { $0 | ($1.0 ^ $1.1) } == 0
    }
    /// w = Antwort, s = ihr Handy für Sofort-Meldungen (fehlt, wenn sie keine Mitteilungen erlaubt hat)
    private static func antwortText(_ s: String) -> (w: String, s: String?)? {
        guard s.utf8.count < 6000, let r = s.range(of: "#w=[A-Za-z0-9_-]{80,600}", options: .regularExpression) else { return nil }
        let rest = s[r.upperBound...]
        let abo = rest.hasPrefix("&s=") ? String(rest.dropFirst(3).prefix { $0.isASCII && ($0.isLetter || $0.isNumber || $0 == "-" || $0 == "_") }) : ""
        return (String(s[r].dropFirst(3)), abo.isEmpty ? nil : abo)
    }
    private static func b64url(_ d: Data) -> String {
        d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
    private static func vonB64url(_ s: String) -> Data? {
        var t = s.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while t.count % 4 != 0 { t += "=" }
        return Data(base64Encoded: t)
    }

    // MARK: Ablage (Schlüsselbund, nur dieses iPhone)

    private static func query() -> [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "Lumen", kSecAttrAccount as String: "ch.lumenapp.lumen.fern"]
    }
    private static func sichern(_ o: Offen) -> Bool {
        guard let d = try? JSONEncoder().encode(o) else { return false }
        vergessen()
        var q = query()
        q[kSecValueData as String] = d
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        return SecItemAdd(q as CFDictionary, nil) == errSecSuccess
    }
    private static func laden() -> Offen? {
        var q = query(), out: CFTypeRef?
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess, let d = out as? Data else { return nil }
        return try? JSONDecoder().decode(Offen.self, from: d)
    }
    private static func vergessen() { SecItemDelete(query() as CFDictionary) }
}

/// Bewusst kurz: ein Gedanke, ein Knopf. Gleich in der Einrichtung und als Blatt.
struct FernInhalt: View {
    @ObservedObject private var fern = Fern.shared
    /// Knopf am Schluss («Weiter» in der Einrichtung, «Fertig» im Blatt)
    let knopf: LocalizedStringKey
    let weiter: () -> Void
    @State private var kopiert = false
    @State private var nummer = ""

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            switch fern.schritt {
            case .frage: verbunden
            case .code: code
            case .spaeter: spaeter
            case .gesetzt: gesetzt
            case nil:
                if let z = fern.zusage { if fern.nummerFrage { nummerFragen(z) } else { zustimmung(z) } } else if let link = fern.link { einladung(link) }
                if !fern.fehler.isEmpty { Text(fern.fehler).font(.footnote).foregroundStyle(Theme.bad) }
            }
        }
    }

    // MARK: Einladen

    @ViewBuilder private func einladung(_ link: URL) -> some View {
        Text("Lade deine Vertrauensperson ein").font(.title.weight(.semibold))
        Text("Ist sie bei dir? Dann scannt sie den Code mit der Kamera ihres Handys.").foregroundStyle(Theme.muted)
        if let bild = Self.qr(link.absoluteString) {
            Image(uiImage: bild).interpolation(.none).resizable().scaledToFit().frame(maxWidth: 200)
                .padding(12).background(Color.white).clipShape(RoundedRectangle(cornerRadius: 12))
                .overlay(RoundedRectangle(cornerRadius: 12).stroke(Theme.border))
                .frame(maxWidth: .infinity)
                .accessibilityLabel(Text("QR-Code"))
        }
        Text("**Ist sie nicht da?** Dann schick ihr den Link.")
        VStack(spacing: 10) {
            ShareLink(item: link, message: Text("Magst du mich mit Lumen begleiten? Öffne einfach diese Einladung:")) {
                Label("Link schicken", systemImage: "square.and.arrow.up")
            }
            .buttonStyle(LumenButtonStyle())
            Button(kopiert ? "Kopiert" : "Link kopieren") {
                UIPasteboard.general.string = link.absoluteString
                kopiert = true
                Task { try? await Task.sleep(nanoseconds: 2_000_000_000); kopiert = false }
            }
            .buttonStyle(LumenButtonStyle(secondary: true))
        }
        VStack(alignment: .leading, spacing: 10) {
            Text("Ihre Antwort kommt in eurem Chat. Tippe sie dort an oder füge sie hier ein.").font(.callout).foregroundStyle(Theme.muted)
            Button(fern.laeuft ? "Verbinde …" : "Antwort einfügen") {
                let t = UIPasteboard.general.string ?? ""
                Task { await fern.annehmen(t) }
            }
            .buttonStyle(LumenButtonStyle(secondary: true)).disabled(fern.laeuft)
        }
        .padding(.top, 6)
    }

    // MARK: Zustimmen

    /// Zuerst sagen, was hinausgeht. Ohne Tipp geht nichts hinaus (Regel 5.1.2).
    @ViewBuilder private func zustimmung(_ z: Fern.Zusage) -> some View {
        Group { if z.name.isEmpty { Text("Deine Vertrauensperson begleitet dich") } else { Text("\(z.name) begleitet dich") } }
            .font(.title.weight(.semibold))
        Text("Das erfährt deine Vertrauensperson ab jetzt von Lumen, verschlüsselt:").foregroundStyle(Theme.muted)
        VStack(alignment: .leading, spacing: 14) {
            punkt("hand.raised", "wenn du sie um Hilfe bittest")
            punkt("nosign", "wenn kurz nacheinander mehrere Seiten gesperrt werden")
            punkt("key", "wenn mehrmals ein falsches Passwort eingegeben wird")
            #if FAMILY_CONTROLS || DEBUG
            punkt("shield", "wenn der Schutz oder der Bildschirmzeit-Zugriff ausgeschaltet wird")
            #else   // ohne Apples Erlaubnis gibt es keinen Bildschirmzeit-Zugriff (Regel 2.5.19)
            punkt("shield", "wenn der Schutz ausgeschaltet wird")
            #endif
            punkt("sun.max", "einmal am Tag, dass du Lumen geöffnet hast")
        }
        .frame(maxWidth: .infinity, alignment: .leading).card()
        Text("**Nie eine Adresse oder ein Bild.** Ausschalten kannst du das jederzeit unter «Mehr». Das erfährt sie dann.")
            .font(.callout).foregroundStyle(Theme.muted)
        VStack(spacing: 10) {
            Button(fern.laeuft ? "Verbinde …" : "Verbinden") { Task { await fern.zustimmen(meldungen: true) } }
                .buttonStyle(LumenButtonStyle())
            Button("Ohne Meldungen verbinden") { Task { await fern.zustimmen(meldungen: false) } }
                .buttonStyle(LumenButtonStyle(secondary: true))
        }
        .disabled(fern.laeuft)
    }
    @ViewBuilder private func nummerFragen(_ z: Fern.Zusage) -> some View {
        Group { if z.name.isEmpty { Text("Wie kann sie dich erreichen?") } else { Text("Wie kann \(z.name) dich erreichen?") } }
            .font(.title.weight(.semibold))
        Text("Bittest du um Hilfe, kann dich deine Vertrauensperson mit einem Tipp anrufen.").foregroundStyle(Theme.muted)
        VStack(alignment: .leading, spacing: 8) {
            Text("Deine Handynummer").font(.headline).accessibilityHidden(true)
            TextField("079 …", text: $nummer).keyboardType(.phonePad).textContentType(.telephoneNumber).font(.title3)
                .accessibilityLabel(Text("Deine Handynummer"))
        }
        .frame(maxWidth: .infinity, alignment: .leading).card()
        Text("Sie geht nur mit, wenn du um Hilfe bittest, und nur deine Vertrauensperson kann sie lesen.").font(.callout).foregroundStyle(Theme.muted)
        VStack(spacing: 10) {
            Button(fern.laeuft ? "Verbinde …" : "Weiter") { Task { await fern.nummerAntwort(nummer) } }
                .buttonStyle(LumenButtonStyle()).disabled(Diary.nummerSauber(nummer).isEmpty)
            Button("Lieber nicht") { Task { await fern.nummerAntwort("") } }
                .buttonStyle(LumenButtonStyle(secondary: true))
        }
        .disabled(fern.laeuft)
    }
    private func punkt(_ bild: String, _ text: LocalizedStringKey) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 12) {
            Image(systemName: bild).foregroundStyle(Theme.accent).frame(width: 24).accessibilityHidden(true)
            Text(text)
        }
    }

    // MARK: Verbunden, dann der Bildschirmzeit-Code

    @ViewBuilder private var verbunden: some View {
        haken
        Text("Ihr seid verbunden").font(.title.weight(.semibold))
        Text("Deine Vertrauensperson ist ab jetzt an deiner Seite.").foregroundStyle(Theme.muted)
        if fern.gemeldet { Text("Eine erste Mitteilung ist zu ihr unterwegs.").foregroundStyle(Theme.muted) }
        VStack(alignment: .leading, spacing: 8) {
            Text("Noch ein Schritt: Lumen fest machen").font(.headline)
            Text("Sie setzt auf deinem iPhone einen Code für die Bildschirmzeit. Dann lässt sich der Schutz nicht einfach ausschalten.")
                .font(.callout).foregroundStyle(Theme.muted)
        }
        .frame(maxWidth: .infinity, alignment: .leading).card()
        Text("Ist sie gerade bei dir?").font(.headline)
        VStack(spacing: 10) {
            Button("Ja, sie ist da") { fern.schritt = .code }.buttonStyle(LumenButtonStyle())
            Button("Beim nächsten Treffen") { fern.codeSpaeter() }.buttonStyle(LumenButtonStyle(secondary: true))
        }
    }

    @ViewBuilder private var code: some View {
        Text("Gib das iPhone jetzt deiner Vertrauensperson").font(.title.weight(.semibold))
        Label("**Diesen Code tippt nur sie ein.** Schau bitte kurz weg.", systemImage: "eye.slash")
            .font(.callout).padding(12).frame(maxWidth: .infinity, alignment: .leading)
            .background(RoundedRectangle(cornerRadius: 12).fill(Theme.accent.opacity(0.12)))
        VStack(alignment: .leading, spacing: 14) { CodeSchritte() }
            .frame(maxWidth: .infinity, alignment: .leading).card()
        Text("Gibt es schon einen Code? Dann ändert ihn zusammen: Du tippst den alten ein, sie den neuen. Vor iOS 27 heissen die Menüs etwas anders.")
            .font(.footnote).foregroundStyle(Theme.muted)
        VStack(spacing: 10) {
            Button("Der Code ist gesetzt") { fern.codeGesetzt() }.buttonStyle(LumenButtonStyle())
            Button("Beim nächsten Treffen") { fern.codeSpaeter() }.buttonStyle(LumenButtonStyle(secondary: true))
        }
    }

    @ViewBuilder private var spaeter: some View {
        Image(systemName: "calendar").font(.system(size: 44, weight: .light)).foregroundStyle(Theme.accent).accessibilityHidden(true)
        Text("Gut, beim nächsten Treffen").font(.title.weight(.semibold))
        Text("Lumen filtert schon jetzt. Bis der Code gesetzt ist, liesse sich der Schutz noch ausschalten.").foregroundStyle(Theme.muted)
        Text("In den Einstellungen und im Begleiter steht der Schritt, bis er erledigt ist.").foregroundStyle(Theme.muted)
        VStack(spacing: 10) {
            Button(knopf, action: weiter).buttonStyle(LumenButtonStyle())
            Button("Sie ist jetzt da") { fern.schritt = .code }.buttonStyle(LumenButtonStyle(secondary: true))
        }
    }

    @ViewBuilder private var gesetzt: some View {
        haken
        Text("Alles bereit").font(.title.weight(.semibold))
        Text("Den Code kennt nur deine Vertrauensperson. Lumen ist jetzt fest, und du bist nicht allein.").foregroundStyle(Theme.muted)
        Button(knopf, action: weiter).buttonStyle(LumenButtonStyle())
    }

    private var haken: some View {
        Image(systemName: "checkmark.circle").font(.system(size: 48, weight: .light)).foregroundStyle(Theme.accent).accessibilityHidden(true)
    }

    private static func qr(_ text: String) -> UIImage? {
        let f = CIFilter.qrCodeGenerator()
        f.message = Data(text.utf8)
        guard let out = f.outputImage?.transformed(by: CGAffineTransform(scaleX: 6, y: 6)),
              let cg = CIContext().createCGImage(out, from: out.extent) else { return nil }
        return UIImage(cgImage: cg)
    }
}

/// Bildschirmzeit-Code setzen, so wie die Menüs ab iOS 27 heissen. Gleich nach dem Verbinden und unter «Ganzes iPhone schützen».
/// Der Apple Account entscheidet, wer den Code zurücksetzen kann (support.apple.com/126533): darum nie der dieses iPhones.
struct CodeSchritte: View {
    var body: some View {
        GuideStep(n: 1, text: "**Einstellungen › Bildschirmzeit** öffnen und einschalten.")
        GuideStep(n: 2, text: "Ganz unten **Code & Verwaltung**, dann **Bildschirmzeit-Einstellungen sperren**.")
        GuideStep(n: 3, text: "Einen Code eintippen. Der Begleiter schlägt unter «Heute» einen vor.")
        GuideStep(n: 4, text: "Fragt das iPhone nach einem Apple Account: **den der Vertrauensperson** nehmen, nie den dieses iPhones. Sonst lässt sich der Code zurücksetzen.")
    }
}

struct FernBlatt: View {
    @ObservedObject private var fern = Fern.shared
    var body: some View {
        NavigationStack {
            ScrollView { FernInhalt(knopf: "Fertig") { fern.zeigen = false }.padding(28) }
                .background(Theme.background.ignoresSafeArea())
                .foregroundStyle(Theme.text)
                .toolbar { ToolbarItem(placement: .cancellationAction) { if !fern.verbunden { Button("Später") { fern.zeigen = false } } } }
        }
    }
}

/// Einstellungen: Verbindung per Link, auch solange die Antwort noch fehlt, und der offene Bildschirmzeit-Code
struct FernSection: View {
    @ObservedObject private var fern = Fern.shared
    var body: some View {
        if fern.codeOffen {
            Section {
                Button { fern.codeNachholen() } label: { Label("Noch offen: Bildschirmzeit-Code setzen", systemImage: "lock.iphone") }
            } footer: { Text("Das macht deine Vertrauensperson, wenn sie bei dir ist.") }
        }
        Section {
            Button(fern.offen == nil ? "Per Link verbinden" : "Antwort fehlt noch") { fern.neu(); fern.zeigen = true }
        } header: { Text("Vertrauensperson nicht am selben Ort?") }
    }
}
