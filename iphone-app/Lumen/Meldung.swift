import SwiftUI
import UIKit

/// Sofort-Meldungen an die Vertrauensperson vom iPhone aus (Gegenstück zu mac-app/lib/meldung.js, Empfänger ist begleiter/sw.js).
/// Kein eigener Server: Lumen schickt die Meldung direkt an den Mitteilungsdienst ihres Handys (Web-Push). Der Inhalt ist nach
/// RFC 8291 verschlüsselt, nur ihr Begleiter kann ihn lesen. Er enthält Art, Zeit und «iPhone», nie eine Adresse oder ein Bild;
/// der Wochenbericht (nur mit Zustimmung) dazu seine Zahlen.
/// Grenze: iOS beendet Lumen im Hintergrund. Gemeldet wird nur, was geschieht, solange Lumen offen ist.
@MainActor
enum Meldung {
    typealias Abo = WebPush.Abo
    struct Siegel: Codable, Equatable { var p: String; var s: String }
    struct Post: Codable, Equatable { var id: String; var t: String; var k: String; var d: Int; var z: Double; var an: [String]; var x: Siegel? }
    struct Stand: Codable { var kennung = ""; var abos: [Abo] = []; var schlange: [Post] = []; var zuletzt: [String: Double] = [:]; var sperren: [Double] = []; var leben = ""; var schutzAus = false }

    private static let minute = 60_000.0, tag = 86_400_000.0
    /// Wie oft dieselbe Art höchstens gemeldet wird (gleich wie PAUSE in meldung.js)
    private static let pause: [String: Double] = ["umgehung": 30 * minute, "sperren": 30 * minute, "hilfe": 2 * minute, "antwort": minute, "bericht": minute, "leben": 0, "test": 0, "verbunden": 0]
    private static let ablage = "meldung"
    private static let maxAbos = 5, frist = 7 * 24 * 3600

    private static var geladen: Stand?
    private static var laeuft = false, nochmal = false, zuletztVersucht = 0.0
    private static var jetzt: Double { (Date().timeIntervalSince1970 * 1000).rounded() }

    // MARK: Ablage (Schlüsselbund, nur dieses iPhone)

    /// nil, solange der Schlüsselbund nicht lesbar ist (iPhone seit dem Neustart nicht entsperrt): dann nichts überschreiben
    private static func stand() -> Stand? {
        if let g = geladen { return g }
        switch SchutzAblage.lesen(ablage) {
        case .daten(let d): geladen = (try? JSONDecoder().decode(Stand.self, from: d)) ?? Stand()
        case .fehlt: geladen = Stand()
        case .fehler: return nil
        }
        return geladen
    }
    private static func sichern(_ s: Stand) {
        geladen = s
        if let d = try? JSONEncoder().encode(s) { SchutzAblage.schreiben(d, ablage, behalten: true) }
    }

    /// Verbunden ist nur, was zum heutigen Freigabe-Schlüssel gehört: Neue Codes, neue Vertrauensperson, neue Verbindung
    private static func aktuell() -> Stand? {
        guard !Kinder.shared.aktiv, var s = stand() else { return nil }
        guard let k = RemoteCode.kennung() else {
            return nil   // keine Codes eingerichtet (RemoteCode.remove hat vergessen() aufgerufen) oder Schlüsselbund noch zu
        }
        if s.kennung != k { s = Stand(kennung: k); sichern(s) }
        return s
    }
    /// Freigabe-Codes entfernt: Damit gehört auch kein Handy mehr dazu
    static func vergessen() { SchutzAblage.loeschen(ablage); geladen = nil }
    static var abos: [Abo] { aktuell()?.abos ?? [] }
    static var bereit: Bool { !abos.isEmpty }

    // MARK: Melden

    @discardableResult
    static func melden(_ t: String, _ k: String = "", _ d: Int = 0, _ x: Siegel? = nil) -> Bool {
        guard var s = aktuell(), !s.abos.isEmpty, let p = pause[t] else { return false }
        let art = t + ":" + k, z = jetzt
        if p > 0, let v = s.zuletzt[art], z >= v, z - v < p { return false }
        s.zuletzt[art] = z
        s.zuletzt = s.zuletzt.filter { z - $0.value < tag }
        s.schlange.append(Post(id: UUID().uuidString, t: t, k: String(k.prefix(20)), d: d, z: z, an: s.abos.map(\.id), x: x))
        s.schlange = Array(s.schlange.suffix(40))
        sichern(s)
        abschicken()
        return true
    }

    /// Gesperrte Seite: erst mehrere in kurzer Zeit werden gemeldet, eine einzelne passiert oft ohne Absicht
    static func sperre() {
        guard var s = aktuell(), !s.abos.isEmpty else { return }
        let z = jetzt
        s.sperren = s.sperren.filter { z - $0 < 10 * minute } + [z]
        sichern(s)
        if s.sperren.count >= 3, melden("sperren", "", s.sperren.count), var n = stand() { n.sperren = []; sichern(n) }
    }

    /// Mehrmals falsches Passwort (gleiche Schwelle wie am Mac)
    static func falschesPasswort(_ versuche: [Double]) {
        let n = versuche.filter { jetzt / 1000 - $0 < 3600 }.count
        if n >= 3 { melden("umgehung", "pin", n) }
    }

    /// Alle 15 Sekunden aus dem Wächter der App: Lebenszeichen, ausgeschalteter Filter, Warteschlange
    static func tick() {
        guard var s = aktuell(), !s.abos.isEmpty else { return }
        let aus = !AppStore.shared.settings.enabled
        if aus != s.schutzAus {
            s.schutzAus = aus; sichern(s)
            if aus { melden("umgehung", "schutzAus") }
        }
        if s.leben != Day.key(), UIApplication.shared.applicationState == .active, var n = stand() {
            n.leben = Day.key(); sichern(n)
            melden("leben", "", aus ? 0 : 1)
        }
        if !(stand()?.schlange.isEmpty ?? true), jetzt - zuletztVersucht > minute { abschicken() }
    }

    private static func abschicken() {
        if laeuft { nochmal = true; return }
        laeuft = true; zuletztVersucht = jetzt
        // Kurz Zeit erbitten, falls Lumen gleich in den Hintergrund geht
        let nachlauf = Nachlauf()
        Task { @MainActor in
            repeat { nochmal = false; await rundgang() } while nochmal
            laeuft = false
            nachlauf.ende()
        }
    }

    @MainActor
    private final class Nachlauf {
        private var id = UIBackgroundTaskIdentifier.invalid
        init() { id = UIApplication.shared.beginBackgroundTask { [weak self] in MainActor.assumeIsolated { self?.ende() } } }
        func ende() {
            guard id != .invalid else { return }
            UIApplication.shared.endBackgroundTask(id)
            id = .invalid
        }
    }

    private static func rundgang() async {
        guard let s = aktuell() else { return }
        for m in s.schlange {
            if jetzt - m.z > Double(frist) * 1000 { aendern { $0.schlange.removeAll { $0.id == m.id } }; continue }   // verfällt nach einer Woche
            for ziel in m.an {
                guard let a = stand()?.abos.first(where: { $0.id == ziel }) else { fertig(m.id, ziel); continue }
                let r = await senden(a, inhalt(m, kennung: s.kennung), dringend: m.t != "leben")
                switch r {
                case 200..<300: aendern { x in if let i = x.abos.firstIndex(where: { $0.id == ziel }) { x.abos[i].ok = jetzt; x.abos[i].fehler = nil } }; fertig(m.id, ziel)
                case 404, 410: aendern { $0.abos.removeAll { $0.id == ziel } }; fertig(m.id, ziel)   // Mitteilungen abgeschaltet oder Begleiter gelöscht
                case 0, 429, 500...: aendern { x in if let i = x.abos.firstIndex(where: { $0.id == ziel }) { x.abos[i].fehler = "spaeter" } }   // später nochmals
                default: aendern { x in if let i = x.abos.firstIndex(where: { $0.id == ziel }) { x.abos[i].fehler = "abgelehnt" } }; fertig(m.id, ziel)
                }
            }
        }
    }
    private static func aendern(_ f: (inout Stand) -> Void) { if var s = stand() { f(&s); sichern(s) } }
    private static func fertig(_ post: String, _ ziel: String) {
        aendern { s in
            if let i = s.schlange.firstIndex(where: { $0.id == post }) { s.schlange[i].an.removeAll { $0 == ziel } }
            s.schlange.removeAll { $0.an.isEmpty }
        }
    }

    /// h = "i": Meldung kommt von einem iPhone. Der Begleiter zeigt dann «geöffnet» statt «läuft».
    private static func inhalt(_ m: Post, kennung: String) -> Data {
        var o: [String: Any] = ["v": 1, "t": m.t, "k": m.k, "d": m.d, "z": m.z, "g": UIDevice.current.model, "p": kennung, "h": "i"]
        if let x = m.x { o["x"] = ["p": x.p, "s": x.s] }
        return (try? JSONSerialization.data(withJSONObject: o)) ?? Data()
    }

    // MARK: Verbinden

    /// Link aus dem Begleiter (#m=…), auch als lumenapp://meldung#m=…
    nonisolated static func blob(_ text: String) -> String? {
        let t = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if let r = t.range(of: "#m=[A-Za-z0-9_-]{60,4000}", options: .regularExpression) { return String(t[r].dropFirst(3)) }
        return t.range(of: "^[A-Za-z0-9_-]{60,4000}$", options: .regularExpression) != nil ? t : nil
    }

    /// Leerer Text = verbunden, sonst der Grund
    static func koppeln(_ text: String) -> String {
        guard !Kinder.shared.aktiv, let b = blob(text) else { return I18n.t("Das ist kein Link aus dem Lumen Begleiter.") }
        guard let key = RemoteCode.eigener(), var s = aktuell() else { return I18n.t("Zuerst die Freigabe-Codes einrichten und den Begleiter damit verbinden.") }
        guard let neu = WebPush.aboAusLink(b, key) else { return I18n.t("Dieser Link passt nicht zu diesem iPhone. Bitte erstelle ihn neu, in dem Begleiter, der mit diesem iPhone verbunden ist.") }
        if let i = s.abos.firstIndex(where: { $0.e == neu.e }) {
            var a = neu; a.id = s.abos[i].id; s.abos[i] = a
        } else { s.abos = Array(s.abos.suffix(maxAbos - 1)) + [neu] }
        sichern(s)
        melden("verbunden")
        return ""
    }

    /// Link angetippt (Nachrichten, Browser von Lumen): verbinden und sagen, ob es geklappt hat
    static func oeffnen(_ url: URL) {
        guard AppStore.shared.setupDone, let f = url.fragment, f.hasPrefix("m=") else { return }
        let fehler = koppeln("#" + f)
        let a = UIAlertController(title: fehler.isEmpty ? I18n.t("Sofort-Meldungen verbunden") : I18n.t("Sofort-Meldungen nicht verbunden"),
                                  message: fehler.isEmpty ? I18n.t("Das Handy der Vertrauensperson bekommt jetzt Sofort-Meldungen. Eine erste Meldung ist unterwegs.") : fehler, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default))
        if fehler.isEmpty, !Report.selbst {   // gleich zeigen, was der Wochenbericht enthält, und dort fragen
            a.addAction(UIAlertAction(title: I18n.t("Wochenbericht ansehen"), style: .default) { _ in Navigation.shared.openSeite("wochenbericht") })
        }
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: 500_000_000)
            lumenOben()?.present(a, animated: true)
        }
    }

    /// Handys entfernen braucht das Passwort nochmals: Wer nur die offenen Einstellungen antrifft, soll sie nicht still abhängen
    static func entfernen(pin: String) async -> Bool {
        guard AppStore.shared.isUnlocked, await AppStore.shared.unlock(pin) else { return false }
        aendern { $0.abos = []; $0.schlange = [] }
        return true
    }

    // MARK: Seiten (Notfall, Wochenbericht)

    static func handle(_ cmd: String, page: String) -> Any? {
        guard page == "ueberlagerung.html" else { return nil }
        switch cmd {
        case "get": return ["bereit": bereit, "abos": abos.map { ["id": $0.id, "g": $0.g] }] as [String: Any]
        case "hilfe":
            guard bereit else { return ["ok": false, "error": I18n.t("Die Vertrauensperson hat Sofort-Meldungen noch nicht eingeschaltet.")] as [String: Any] }
            return ["ok": true, "schon": !melden("hilfe")] as [String: Any]
        default: return nil
        }
    }

    // MARK: Senden

    /// HTTP-Status; 0 = kein Internet, 400 = Verbindung unbrauchbar
    private nonisolated static func senden(_ a: Abo, _ klar: Data, dringend: Bool) async -> Int {
        guard WebPush.dienstErlaubt(a.e), let u = URL(string: a.e), let kopf = WebPush.vapid(a.e, pub: a.vp, priv: a.vd),
              let body = WebPush.verschluesseln(klar, p256dh: a.p, auth: a.a) else { return 400 }
        var r = URLRequest(url: u, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        r.httpMethod = "POST"
        r.httpBody = body
        r.httpShouldHandleCookies = false
        for (k, v) in ["Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", "TTL": String(frist), "Urgency": dringend ? "high" : "normal", "Authorization": kopf] { r.setValue(v, forHTTPHeaderField: k) }
        guard let (_, antwort) = try? await netz.data(for: r) else { return 0 }
        return (antwort as? HTTPURLResponse)?.statusCode ?? 0
    }
    private nonisolated static let netz = URLSession(configuration: .ephemeral)
}

/// Einstellungen: Handy der Vertrauensperson für Sofort-Meldungen verbinden
struct MeldungSection: View {
    @State private var abos = Meldung.abos
    @State private var hinweis = ""
    @State private var fragen = false
    @State private var pin = ""

    var body: some View {
        Section {
            if !RemoteCode.isSetUp {
                Text("Zuerst «Freigabe aus der Ferne» einrichten.").font(.footnote).foregroundStyle(Theme.muted)
            } else {
                ForEach(abos, id: \.id) { a in
                    Label {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(verbatim: a.g.isEmpty ? I18n.t("Verbundenes Handy") : a.g)
                            if let z = a.ok { Text("Letzte Meldung angekommen: \(Date(timeIntervalSince1970: z / 1000).formatted(date: .abbreviated, time: .shortened))").font(.caption).foregroundStyle(Theme.muted) }
                        }
                    } icon: { Image(systemName: "iphone.radiowaves.left.and.right") }
                }
                Button("Link aus dem Begleiter einfügen") {
                    let f = Meldung.koppeln(UIPasteboard.general.string ?? "")
                    hinweis = f.isEmpty ? I18n.t("Verbunden. Eine erste Meldung ist unterwegs.") : f
                    abos = Meldung.abos
                }
                if !abos.isEmpty {
                    Button("Testmeldung senden") { Meldung.melden("test"); hinweis = I18n.t("Testmeldung ist unterwegs.") }
                    Button("Dein Wochenbericht") { Navigation.shared.openSeite("wochenbericht") }
                    Button("Handys entfernen", role: .destructive) { pin = ""; fragen = true }
                }
                if !hinweis.isEmpty { Text(verbatim: hinweis).font(.footnote).foregroundStyle(Theme.muted) }
            }
        } header: { Text("Sofort-Meldungen") } footer: {
            Text("Deine Vertrauensperson öffnet im Begleiter «Hilfe», dann «Sofort-Meldungen», und schickt dir den Link. Sie erfährt danach verschlüsselt, wenn du sie um Hilfe bittest, mehrere Seiten gesperrt wurden oder jemand den Schutz ausschaltet. Nie eine Adresse. Das iPhone meldet nur, solange Lumen offen ist.")
        }
        .alert("Handys entfernen", isPresented: $fragen) {
            SecureField("Passwort der Vertrauensperson", text: $pin)
            Button("Entfernen", role: .destructive) {
                Task {
                    let ok = await Meldung.entfernen(pin: pin)
                    pin = ""; abos = Meldung.abos
                    hinweis = ok ? I18n.t("Entfernt. Das Handy bekommt keine Sofort-Meldungen mehr.") : I18n.t("Das Passwort stimmt nicht.")
                }
            }
            Button("Abbrechen", role: .cancel) { pin = "" }
        }
        .onReceive(Timer.publish(every: 3, on: .main, in: .common).autoconnect()) { _ in let n = Meldung.abos; if n != abos { abos = n } }
    }
}
