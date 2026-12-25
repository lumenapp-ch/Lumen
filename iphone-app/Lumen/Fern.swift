import Foundation
import CryptoKit
import Security
import SwiftUI
import CoreImage.CIFilterBuiltins

/// Vertrauensperson aus der Ferne verbinden, ohne Server (Gegenstück zu mac-app/lib/fern.js und begleiter/app.js, fern…).
/// Dieses iPhone verschickt nur den öffentlichen Teil eines Schlüsselpaars (Link #v=). Die Vertrauensperson antwortet mit ihrem
/// öffentlichen Teil (Link #w=). Beide rechnen daraus Freigabe-Schlüssel und Passwort aus; in den Links steht nichts Geheimes.
/// Das Passwort gilt erst mit der Bestätigung, sonst wären die Einstellungen zugesperrt, falls nie jemand antwortet.
@MainActor
final class Fern: ObservableObject {
    static let shared = Fern()

    struct Offen: Codable { var i: String; var d: Data; var p: Data }
    private struct Hin: Codable { var v = 1; var p: String; var n: String }
    private struct Antwort: Codable { var v: Int; var i: String; var p: String; var c: String; var n: String? }

    @Published private(set) var offen: Offen?
    /// In diesem Programmlauf eben verbunden: Einrichtung und Blatt zeigen «Alles bereit»
    @Published private(set) var verbunden = false
    @Published private(set) var fehler = ""
    @Published private(set) var laeuft = false
    /// Blatt über der App (Bestätigung angetippt, Einstellungen oder Erinnerung beim Start)
    @Published var zeigen = false

    private init() { offen = Self.laden() }

    #if DEBUG
    /// Bildschirmfotos der Bauprüfung: ohne Schlüsselbund
    func vorschau(fertig: Bool) {
        let paar = P256.KeyAgreement.PrivateKey(), pub = paar.publicKey.x963Representation
        offen = fertig ? nil : Offen(i: Self.kennung(pub), d: paar.rawRepresentation, p: pub)
        verbunden = fertig
    }
    #endif

    // MARK: Link

    /// Neuer Link. Nur mit entsperrten Einstellungen oder in der Einrichtung; damit ist auch das spätere Verbinden erlaubt.
    func neu() {
        guard offen == nil, !Kinder.shared.aktiv, AppStore.shared.isUnlocked || !AppStore.shared.setupDone else { return }
        let paar = P256.KeyAgreement.PrivateKey(), pub = paar.publicKey.x963Representation
        let o = Offen(i: Self.kennung(pub), d: paar.rawRepresentation, p: pub)
        guard Self.sichern(o) else { fehler = I18n.t("Das hat nicht geklappt."); return }
        verbunden = false; fehler = ""; offen = o
    }

    func verwerfen() { guard offen != nil else { return }; Self.vergessen(); offen = nil; fehler = "" }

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

    // MARK: Bestätigung

    /// lumenapp://verbinden#w=… oder derselbe Link im Browser von Lumen. Prüft selbst; ein fremder Link bewirkt nichts.
    func oeffnen(_ url: URL) {
        guard !Kinder.shared.aktiv, offen != nil, Self.antwortText(url.absoluteString) != nil else { return }
        if AppStore.shared.setupDone { zeigen = true }
        Task { await annehmen(url.absoluteString) }
    }

    func annehmen(_ text: String) async {
        guard !laeuft else { return }
        laeuft = true; defer { laeuft = false }
        fehler = ""
        guard let t = Self.antwortText(text), let d = Self.vonB64url(t), let a = try? JSONDecoder().decode(Antwort.self, from: d), a.v == 1 else {
            fehler = I18n.t("Das ist keine Bestätigung aus Lumen."); return
        }
        guard let o = offen, a.i == o.i else { fehler = I18n.t("Diese Bestätigung gehört zu einem anderen Link."); return }
        guard let vp = Self.vonB64url(a.p), let r = Self.ableiten(o, vp), Self.gleich(Self.probe(r.key, o.i), a.c) else {
            fehler = I18n.t("Das ist keine Bestätigung aus Lumen."); return
        }
        // Zuerst der Schlüssel (damit geht notfalls ein neues Passwort), dann das Passwort, zuletzt den offenen Link vergessen
        guard RemoteCode.uebernehmen(r.key), await AppStore.shared.setPinFern(r.pw) else { fehler = I18n.t("Das hat nicht geklappt."); return }
        Self.vergessen()
        offen = nil; verbunden = true
    }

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
    private static func antwortText(_ s: String) -> String? {
        guard s.utf8.count < 5000, let r = s.range(of: "#w=[A-Za-z0-9_-]{80,600}", options: .regularExpression) else { return nil }
        return String(s[r].dropFirst(3))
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

/// Bewusst kurz: ein Satz, ein Knopf. Gleich in der Einrichtung und als Blatt.
struct FernInhalt: View {
    @ObservedObject private var fern = Fern.shared
    /// Knopf am Schluss («Weiter» in der Einrichtung, «Fertig» im Blatt)
    let knopf: LocalizedStringKey
    let weiter: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            if fern.verbunden {
                Image(systemName: "checkmark.circle").font(.system(size: 48, weight: .light)).foregroundStyle(Theme.accent)
                Text("Alles bereit").font(.title.weight(.semibold))
                Text("Deine Vertrauensperson begleitet dich ab jetzt.").foregroundStyle(Theme.muted)
                Button(knopf, action: weiter).buttonStyle(LumenButtonStyle())
                Text("Beim nächsten Treffen richtet sie auch die Bildschirmzeit ein. Dann ist Lumen noch besser geschützt.")
                    .font(.footnote).foregroundStyle(Theme.muted)
            } else if let link = fern.link {
                Text("Schick deiner Vertrauensperson diesen Link").font(.title.weight(.semibold))
                Text("Sie öffnet ihn und schickt dir eine Bestätigung zurück. Die kommt als Nachricht, zum Beispiel im Chat.").foregroundStyle(Theme.muted)
                ShareLink(item: link, message: Text("Magst du mich mit Lumen begleiten? Öffne einfach diesen Link:")) {
                    Label("Link schicken", systemImage: "square.and.arrow.up")
                }
                .buttonStyle(LumenButtonStyle())
                DisclosureGroup("Als QR-Code zeigen") {
                    if let bild = Self.qr(link.absoluteString) {
                        Image(uiImage: bild).interpolation(.none).resizable().scaledToFit().frame(maxWidth: 220)
                            .padding(12).background(Color.white).clipShape(RoundedRectangle(cornerRadius: 12))
                            .frame(maxWidth: .infinity).padding(.top, 10)
                            .accessibilityLabel(Text("QR-Code"))
                    }
                }
                .tint(Theme.accent)
                VStack(alignment: .leading, spacing: 10) {
                    Text("Bestätigung bekommen? Tippe sie im Chat an oder füge sie hier ein.").font(.callout)
                    Button(fern.laeuft ? "Verbinde …" : "Bestätigung einfügen") {
                        let t = UIPasteboard.general.string ?? ""
                        Task { await fern.annehmen(t) }
                    }
                    .buttonStyle(LumenButtonStyle(secondary: true)).disabled(fern.laeuft)
                }
                .padding(.top, 6)
                if !fern.fehler.isEmpty { Text(fern.fehler).font(.footnote).foregroundStyle(Theme.bad) }
            } else if !fern.fehler.isEmpty {
                Text(fern.fehler).foregroundStyle(Theme.bad)
            }
        }
    }

    private static func qr(_ text: String) -> UIImage? {
        let f = CIFilter.qrCodeGenerator()
        f.message = Data(text.utf8)
        guard let out = f.outputImage?.transformed(by: CGAffineTransform(scaleX: 6, y: 6)),
              let cg = CIContext().createCGImage(out, from: out.extent) else { return nil }
        return UIImage(cgImage: cg)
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

/// Einstellungen: Verbindung per Link, auch solange die Bestätigung noch fehlt
struct FernSection: View {
    @ObservedObject private var fern = Fern.shared
    var body: some View {
        Section {
            Button(fern.offen == nil ? "Per Link verbinden" : "Bestätigung fehlt noch") { fern.neu(); fern.zeigen = true }
        } header: { Text("Vertrauensperson nicht am selben Ort?") }
    }
}
