import SwiftUI
import UIKit

/// Sofort-Meldungen an die Vertrauensperson vom iPhone aus (Gegenstück zu mac-app/lib/meldung.js, Empfänger ist begleiter/sw.js).
/// Kein eigener Server: Lumen schickt die Meldung direkt an den Mitteilungsdienst ihres Handys (Web-Push). Der Inhalt ist nach
/// RFC 8291 verschlüsselt, nur ihr Begleiter kann ihn lesen. Er enthält Art, Zeit und «iPhone», nie eine Adresse oder ein Bild;
/// der Wochenbericht (nur mit Zustimmung) dazu seine Zahlen, die Bitte um Hilfe die eigene Handynummer, falls eine eingetragen ist.
/// Grenze: iOS beendet Lumen im Hintergrund. Gemeldet wird nur, was geschieht, solange Lumen offen ist.
@MainActor
enum Meldung {
    typealias Abo = WebPush.Abo
    struct Siegel: Codable, Equatable { var p: String; var s: String }
    struct Post: Codable, Equatable { var id: String; var t: String; var k: String; var d: Int; var z: Double; var an: [String]; var x: Siegel?; var ruf: Ruf? }
    /// Eigene Handynummer zur Bitte um Hilfe (l = Land für die Vorwahl)
    struct Ruf: Codable, Equatable { var nr: String; var l: String }
    struct Stand: Codable { var kennung = ""; var abos: [Abo] = []; var schlange: [Post] = []; var zuletzt: [String: Double] = [:]; var sperren: [Double] = []; var leben = ""; var schutzAus = false
        /// Ohne die ausgeschalteten: Die bleiben nur, bis ihre letzte Meldung draussen ist
        var da: [Abo] { abos.filter { $0.weg != true } }
    }

    private static let minute = 60_000.0, tag = 86_400_000.0
    /// Wie oft dieselbe Art höchstens gemeldet wird (gleich wie PAUSE in meldung.js)
    private static let pause: [String: Double] = ["umgehung": 30 * minute, "sperren": 30 * minute, "hilfe": 2 * minute, "antwort": minute, "bericht": minute, "leben": 0, "test": 0, "verbunden": 0, "aus": 0]
    private static let ablage = "meldung"
    private static let maxAbos = 5
    private nonisolated static let frist = 7 * 24 * 3600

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
    static var abos: [Abo] { aktuell()?.da ?? [] }
    static var bereit: Bool { !abos.isEmpty }

    // MARK: Melden

    @discardableResult
    static func melden(_ t: String, _ k: String = "", _ d: Int = 0, _ x: Siegel? = nil, ruf: Ruf? = nil) -> Bool {
        guard var s = aktuell(), !s.da.isEmpty, let p = pause[t] else { return false }
        let art = t + ":" + k, z = jetzt
        if p > 0, let v = s.zuletzt[art], z >= v, z - v < p { return false }
        s.zuletzt[art] = z
        s.zuletzt = s.zuletzt.filter { z - $0.value < tag }
        s.schlange.append(Post(id: UUID().uuidString, t: t, k: String(k.prefix(20)), d: d, z: z, an: s.da.map(\.id), x: x, ruf: ruf))
        s.schlange = Array(s.schlange.suffix(40))
        sichern(s)
        abschicken()
        return true
    }

    /// Gesperrte Seite: erst mehrere in kurzer Zeit werden gemeldet, eine einzelne passiert oft ohne Absicht
    static func sperre() {
        guard var s = aktuell(), !s.da.isEmpty else { return }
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
        guard !s.da.isEmpty else {   // ausgeschaltet: nur noch die letzte Meldung nachschicken
            if jetzt - zuletztVersucht > minute { abschicken() }
            return
        }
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
            if jetzt - m.z > Double(frist) * 1000 { aendern { $0.schlange.removeAll { $0.id == m.id }; aufraeumen(&$0) }; continue }   // verfällt nach einer Woche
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
            aufraeumen(&s)
        }
    }
    /// Ausgeschaltetes Handy ganz vergessen, sobald nichts mehr dorthin unterwegs ist
    private static func aufraeumen(_ s: inout Stand) {
        let offen = Set(s.schlange.flatMap(\.an))
        s.abos.removeAll { $0.weg == true && !offen.contains($0.id) }
    }

    /// h = "i": Meldung kommt von einem iPhone. Der Begleiter zeigt dann «geöffnet» statt «läuft».
    private static func inhalt(_ m: Post, kennung: String) -> Data {
        var o: [String: Any] = ["v": 1, "t": m.t, "k": m.k, "d": m.d, "z": m.z, "g": UIDevice.current.model, "p": kennung, "h": "i"]
        if let x = m.x { o["x"] = ["p": x.p, "s": x.s] }
        if let r = m.ruf { o["x"] = ["nr": r.nr, "l": r.l] }
        return (try? JSONSerialization.data(withJSONObject: o)) ?? Data()
    }

    // MARK: Verbinden

    /// Link aus dem Begleiter (#m=…), auch als lumenapp://meldung#m=…
    nonisolated static func blob(_ text: String) -> String? {
        let t = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if let r = t.range(of: "#m=[A-Za-z0-9_-]{60,4000}", options: .regularExpression) { return String(t[r].dropFirst(3)) }
        return t.range(of: "^[A-Za-z0-9_-]{60,4000}$", options: .regularExpression) != nil ? t : nil
    }

    /// Passt der Link zu diesem iPhone? Verbindet noch nicht.
    private static func lesen(_ text: String) -> (abo: Abo?, fehler: String) {
        guard !Kinder.shared.aktiv, let b = blob(text) else { return (nil, I18n.t("Das ist kein Link aus dem Lumen Begleiter.")) }
        guard let key = RemoteCode.eigener(), aktuell() != nil else { return (nil, I18n.t("Zuerst die Freigabe-Codes einrichten und den Begleiter damit verbinden.")) }
        guard let neu = WebPush.aboAusLink(b, key) else { return (nil, I18n.t("Dieser Link passt nicht zu diesem iPhone. Bitte erstelle ihn neu, in dem Begleiter, der mit diesem iPhone verbunden ist.")) }
        return (neu, "")
    }

    private static func verbinden(_ neu: Abo) {
        guard var s = aktuell() else { return }
        if let i = s.abos.firstIndex(where: { $0.e == neu.e }) {
            var a = neu; a.id = s.abos[i].id; s.abos[i] = a
            s.schlange.removeAll { $0.t == "aus" }   // war ausgeschaltet und ist wieder da
        } else { s.abos = Array(s.abos.suffix(maxAbos - 1)) + [neu] }
        sichern(s)
        melden("verbunden")
    }

    /// Handy aus der Antwort auf die Einladung (Fern.swift). Dort ist schon gefragt worden, und der Freigabe-Schlüssel liegt ab.
    static func ausAntwort(_ neu: Abo) { verbinden(neu) }

    /// Zuerst sagen, was hinausgeht, und fragen. Ohne «Verbinden» geht nichts hinaus (Regel 5.1.2).
    /// fertig: leerer Text = verbunden, nil = nicht jetzt, sonst der Grund
    static func anfragen(_ text: String, fertig: @escaping (String?) -> Void) {
        let r = lesen(text)
        guard let neu = r.abo else { fertig(r.fehler); return }
        #if FAMILY_CONTROLS || DEBUG
        let was = I18n.t("Deine Vertrauensperson bekommt dann verschlüsselt eine Meldung, wenn du sie um Hilfe bittest, wenn in kurzer Zeit mehrere Seiten gesperrt werden, wenn mehrmals ein falsches Passwort eingegeben wird, wenn der Schutz oder der Bildschirmzeit-Zugriff ausgeschaltet wird, und einmal am Tag, dass du Lumen geöffnet hast. Nie eine Adresse oder ein Bild. Ausschalten kannst du sie jederzeit unter «Mehr». Das erfährt sie dann.")
        #else   // ohne Apples Erlaubnis gibt es keinen Bildschirmzeit-Zugriff (Regel 2.5.19)
        let was = I18n.t("Deine Vertrauensperson bekommt dann verschlüsselt eine Meldung, wenn du sie um Hilfe bittest, wenn in kurzer Zeit mehrere Seiten gesperrt werden, wenn mehrmals ein falsches Passwort eingegeben wird, wenn der Schutz ausgeschaltet wird, und einmal am Tag, dass du Lumen geöffnet hast. Nie eine Adresse oder ein Bild. Ausschalten kannst du sie jederzeit unter «Mehr». Das erfährt sie dann.")
        #endif
        let a = UIAlertController(title: I18n.t("Sofort-Meldungen verbinden?"), message: was, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: I18n.t("Nicht jetzt"), style: .cancel) { _ in fertig(nil) })
        a.addAction(UIAlertAction(title: I18n.t("Verbinden"), style: .default) { _ in verbinden(neu); fertig("") })
        guard let oben = lumenOben() else { fertig(nil); return }
        oben.present(a, animated: true)
    }

    /// Link angetippt (Nachrichten, Browser von Lumen): fragen, verbinden und sagen, ob es geklappt hat
    static func oeffnen(_ url: URL) {
        guard AppStore.shared.setupDone, let f = url.fragment, f.hasPrefix("m=") else { return }
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: 500_000_000)
            anfragen("#" + f) { r in if let r { ergebnis(r) } }
        }
    }
    private static func ergebnis(_ fehler: String) {
        let a = UIAlertController(title: fehler.isEmpty ? I18n.t("Sofort-Meldungen verbunden") : I18n.t("Sofort-Meldungen nicht verbunden"),
                                  message: fehler.isEmpty ? I18n.t("Das Handy der Vertrauensperson bekommt jetzt Sofort-Meldungen. Eine erste Meldung ist unterwegs.") : fehler, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default))
        if fehler.isEmpty, !Report.selbst {   // gleich zeigen, was der Wochenbericht enthält, und dort fragen
            a.addAction(UIAlertAction(title: I18n.t("Wochenbericht ansehen"), style: .default) { _ in Navigation.shared.openSeite("wochenbericht") })
        }
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: 500_000_000)   // die Frage davor muss erst zu sein
            lumenOben()?.present(a, animated: true)
        }
    }

    /// Ausschalten geht ohne Passwort (Regel 5.1.1: Zustimmung leicht zurücknehmen), aber nicht heimlich:
    /// Die Vertrauensperson bekommt eine letzte Meldung darüber. Alles andere in der Warteschlange fällt weg.
    static func ausschalten() {
        guard bereit else { return }
        aendern { $0.schlange = [] }
        melden("aus")
        aendern { s in for i in s.abos.indices { s.abos[i].weg = true } }
        Report.nichtMehrSelbst()
    }

    // MARK: Seiten (Notfall, Wochenbericht)

    static func handle(_ cmd: String, page: String) async -> Any? {
        guard page == "ueberlagerung.html" else { return nil }
        switch cmd {
        case "get": return ["bereit": bereit, "abos": abos.map { ["id": $0.id, "g": $0.g] }] as [String: Any]
        case "hilfe":
            guard bereit else { return ["ok": false, "error": I18n.t("Die Vertrauensperson hat Sofort-Meldungen noch nicht eingeschaltet.")] as [String: Any] }
            let nr = Diary.shared.meineNummer
            let neu = melden("hilfe", ruf: nr.isEmpty ? nil : Ruf(nr: nr, l: Locale.current.region?.identifier ?? ""))
            // Erst «weiss Bescheid» sagen, wenn der Mitteilungsdienst sie angenommen hat (höchstens 8 Sekunden warten)
            if !neu, hilfe() == .unterwegs { abschicken() }   // nochmals getippt: gleich nochmals versuchen
            for _ in 0..<16 {
                guard hilfe() == .unterwegs else { break }
                try? await Task.sleep(nanoseconds: 500_000_000)
            }
            switch hilfe() {
            case .angenommen: return ["ok": true, "schon": !neu, "nummer": !nr.isEmpty] as [String: Any]
            case .unterwegs: return ["ok": true, "wartet": true] as [String: Any]
            case .abgelehnt: return ["ok": false, "error": I18n.t("Das hat nicht geklappt. Ruf sie direkt an.")] as [String: Any]
            }
        default: return nil
        }
    }
    private enum Weg { case unterwegs, angenommen, abgelehnt }
    /// Wie es um die letzte Bitte um Hilfe steht. Angenommen: mindestens ein Handy hat sie.
    private static func hilfe() -> Weg {
        guard let s = stand(), let seit = s.zuletzt["hilfe:"] else { return .abgelehnt }
        let offen = Set(s.schlange.filter { $0.t == "hilfe" }.flatMap(\.an))
        if s.da.contains(where: { ($0.ok ?? 0) >= seit && !offen.contains($0.id) }) { return .angenommen }
        return offen.isEmpty ? .abgelehnt : .unterwegs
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

    var body: some View {
        Section {
            if !RemoteCode.isSetUp {
                Text("Zuerst «Freigabe aus der Ferne» einrichten.").font(.footnote).foregroundStyle(Theme.muted)
            } else {
                ForEach(abos, id: \.id) { a in
                    Label {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(verbatim: a.g.isEmpty ? I18n.t("Verbundenes Handy") : a.g)
                            if let z = a.ok { Text("Letzte Meldung verschickt: \(Date(timeIntervalSince1970: z / 1000).formatted(date: .abbreviated, time: .shortened))").font(.caption).foregroundStyle(Theme.muted) }
                        }
                    } icon: { Image(systemName: "iphone.radiowaves.left.and.right") }
                }
                Button("Link aus dem Begleiter einfügen") {
                    Meldung.anfragen(UIPasteboard.general.string ?? "") { f in
                        guard let f else { return }
                        hinweis = f.isEmpty ? I18n.t("Verbunden. Eine erste Meldung ist unterwegs.") : f
                        abos = Meldung.abos
                    }
                }
                if !abos.isEmpty {
                    Button("Testmeldung senden") { Meldung.melden("test"); hinweis = I18n.t("Testmeldung ist unterwegs.") }
                    Button("Dein Wochenbericht") { Navigation.shared.openSeite("wochenbericht") }
                    MeldungAusKnopf { abos = Meldung.abos; hinweis = "" }
                }
                if !hinweis.isEmpty { Text(verbatim: hinweis).font(.footnote).foregroundStyle(Theme.muted) }
            }
        } header: { Text("Sofort-Meldungen") } footer: {
            Text("Deine Vertrauensperson öffnet im Begleiter «Hilfe», dann «Sofort-Meldungen», und schickt dir den Link. Lumen fragt dich dann, bevor etwas hinausgeht. Was gemeldet wird, steht unter «Mehr» bei «Sofort-Meldungen».")
        }
        .onReceive(Timer.publish(every: 3, on: .main, in: .common).autoconnect()) { _ in let n = Meldung.abos; if n != abos { abos = n } }
    }
}

/// Eigene Handynummer für den Hilferuf: freiwillig, jederzeit zu ändern oder zu löschen
struct NummerSection: View {
    @State private var nummer = Diary.shared.meineNummer
    @State private var gesichert = Diary.shared.meineNummer
    var body: some View {
        Section {
            TextField("079 …", text: $nummer).keyboardType(.phonePad).textContentType(.telephoneNumber)
                .accessibilityLabel(Text("Deine Handynummer"))
            if nummer != gesichert {
                Button("Speichern") { sichern(nummer) }.disabled(!nummer.isEmpty && Diary.nummerSauber(nummer).isEmpty)
            } else if !gesichert.isEmpty {
                Button("Nummer entfernen", role: .destructive) { sichern("") }
            }
        } header: { Text("Deine Handynummer") } footer: {
            Text("Freiwillig: Bittest du um Hilfe, kann dich deine Vertrauensperson mit einem Tipp anrufen. Die Nummer geht nur dann mit, und nur sie kann sie lesen.")
        }
        .listRowBackground(Theme.card)
    }
    private func sichern(_ t: String) { Diary.shared.meineNummerSetzen(t); gesichert = Diary.shared.meineNummer; nummer = gesichert }
}

/// Ausschalten mit Rückfrage, ohne Passwort. Die Vertrauensperson erfährt es.
struct MeldungAusKnopf: View {
    var danach: () -> Void
    @State private var fragen = false
    var body: some View {
        Button("Sofort-Meldungen ausschalten", role: .destructive) { fragen = true }
            .alert("Sofort-Meldungen ausschalten?", isPresented: $fragen) {
                Button("Ausschalten", role: .destructive) { Meldung.ausschalten(); danach() }
                Button("Abbrechen", role: .cancel) {}
            } message: {
                Text("Deine Vertrauensperson bekommt eine letzte Meldung darüber. Der Wochenbericht geht dann auch nicht mehr von selbst hinaus.")
            }
    }
}

/// «Mehr» › «Sofort-Meldungen»: was hinausgeht, und der Weg, es wieder auszuschalten. Steht ausserhalb der Einstellungen,
/// weil dort das Passwort der Vertrauensperson nötig ist.
struct MeldungSeite: View {
    @State private var an = Meldung.bereit
    var body: some View {
        List {
            Section {
                if an {
                    Text("Deine Vertrauensperson bekommt eine Meldung, wenn …")
                    Label("du sie im Notfall um Hilfe bittest", systemImage: "hand.raised")
                    Label("in kurzer Zeit mehrere Seiten gesperrt werden", systemImage: "nosign")
                    Label("mehrmals ein falsches Passwort eingegeben wird", systemImage: "key")
                    #if FAMILY_CONTROLS || DEBUG
                    Label("der Schutz oder der Bildschirmzeit-Zugriff ausgeschaltet wird", systemImage: "shield.slash")
                    #else
                    Label("der Schutz ausgeschaltet wird", systemImage: "shield.slash")
                    #endif
                    Label("du Lumen am Tag zum ersten Mal öffnest", systemImage: "sun.max")
                } else {
                    Text("Sofort-Meldungen sind ausgeschaltet. Um sie wieder einzuschalten, schickt dir deine Vertrauensperson einen neuen Link aus dem Begleiter.")
                }
            } footer: {
                if an { Text("Die Meldung ist verschlüsselt und nennt nie eine Adresse, ein Bild oder dein Tagebuch. Das iPhone meldet nur, solange Lumen offen ist.") }
            }
            .listRowBackground(Theme.card)
            if an { NummerSection() }
            if an { Section { MeldungAusKnopf { an = Meldung.bereit } }.listRowBackground(Theme.card) }
        }
        .scrollContentBackground(.hidden)
        .background(Theme.bg)
    }
}
