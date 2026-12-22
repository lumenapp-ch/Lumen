import SwiftUI
import Combine
import JavaScriptCore

/// «Mein Tagesablauf»: ein Schalter für Morgen, Arbeit, Abend und Ruhetag. Die Regeln sind dieselben wie am Mac (mac-app/lib/tagesablauf.js),
/// gespeichert wird im Tagebuch (gleicht sich verschlüsselt mit ab). Hier ruht nur, was stört; der Schutz bleibt davon unberührt.
@MainActor
enum Tagesablauf {
    static let geaendert = Notification.Name("lumen.tagesablauf")
    /// Nur für Bildschirmfotos: feste Uhrzeit statt jetzt
    static var vorschauZeit: Date?
    static var seitenName = ""   // Lumen-Seite (z. B. Mail), die gerade ruht; leer = Webseite

    private static let ctx: JSContext? = {
        guard let c = JSContext() else { return nil }
        c.exceptionHandler = { _, e in NSLog("Tagesablauf-JS: %@", e?.toString() ?? "") }
        c.evaluateScript(Web.text("tagesablauf-lib.js"))
        c.evaluateScript("function TAruf(f, a, ms) { var x = JSON.parse(a).map(function (v) { return v === '__jetzt' ? (ms ? new Date(ms) : new Date()) : v === null ? undefined : v; }); var r = TA[f].apply(null, x); return JSON.stringify(r === undefined ? null : r); }")
        return c
    }()
    /// Ruft eine Regel auf; «.jetzt» steht für die Uhrzeit
    private static let jetzt = "__jetzt"
    private static func js(_ f: String, _ args: [Any]) -> Any? {
        guard let d = try? JSONSerialization.data(withJSONObject: args), let s = String(data: d, encoding: .utf8),
              let r = ctx?.objectForKeyedSubscript("TAruf")?.call(withArguments: [f, s, (vorschauZeit?.timeIntervalSince1970 ?? 0) * 1000])?.toString(),
              let o = try? JSONSerialization.jsonObject(with: Data(r.utf8), options: [.fragmentsAllowed]), !(o is NSNull) else { return nil }
        return o
    }

    private static var roh: Any { Diary.shared.teil("tagesablauf") ?? NSNull() }
    private static var an: Bool { ((Diary.shared.teil("tagesablauf")?["cfg"] as? [String: Any])?["an"] as? Bool) == true }
    private static func speichern(_ x: [String: Any]) {
        Diary.shared.setzeTeil("tagesablauf", x)
        melden()
    }
    static func melden() {
        NotificationCenter.default.post(name: geaendert, object: nil)
        Navigation.shared.startPage.run("typeof refresh === 'function' && refresh()")
    }

    // MARK: Was ruht gerade?

    private static var listen: [String: Any] {
        ["ablenkung": Guard.distractSites + AppStore.shared.settings.focusSites, "immer": Guard.churchSites + Anlauf.hosts]
    }
    static func ruht(_ url: URL) -> String? { an ? js("ruhtUrl", [roh, url.absoluteString, listen, jetzt]) as? String : nil }
    static func ruhtSeite(_ name: String) -> String? {
        guard an else { return nil }
        if name.hasPrefix("w_"), let u = WebApps.url(name).flatMap({ URL(string: $0) }) { return ruht(u) }
        return js("ruhtSeite", [roh, name, jetzt]) as? String
    }

    // MARK: Karte

    private static func kontext() -> [String: Any] {
        let x = Diary.shared.day(Diary.todayKey())
        let tb = (x["tasks"] as? [[Any]] ?? []).flatMap { $0 }.compactMap { $0 as? [String: Any] }.filter { !($0["t"] as? String ?? "").isEmpty }
        let ag = Tasks.heute()
        let offen = { (l: [[String: Any]], q: String) in l.filter { $0["d"] as? Bool != true }.map { ["t": $0["t"] as? String ?? "", "q": q] } }
        let kurs = Program.alleInfos().first { $0["bald"] as? Bool != true && $0["fertig"] as? Bool != true }
        return ["ar": Look.ausrichtung, "aufgaben": offen(tb, "tagebuch") + offen(ag, "aufgaben"), "aufgabenTotal": tb.count + ag.count,
                "abend": ["gefuehle", "minus", "plus"].contains { !((x[$0] as? String) ?? "").isEmpty },
                "kurs": kurs.map { ["titel": $0["titel"] ?? "", "n": $0["n"] ?? 1, "erledigt": $0["erledigt"] ?? false] as [String: Any] as Any } ?? NSNull(),
                "termin": js("gottesdienst", [LumenCalendar.termineHeute(), Diary.todayKey()]) ?? NSNull()]
    }
    static func ansicht() -> [String: Any] {
        guard an else { return ["an": false, "teil": NSNull(), "ruht": [String]()] }
        return js("ansicht", [roh, kontext(), jetzt]) as? [String: Any] ?? [:]
    }

    @discardableResult
    static func tun(_ cmd: String, _ arg: Any? = nil) -> Bool {
        guard let r = js("befehl", [roh, cmd, arg ?? NSNull(), kontext(), jetzt]) as? [String: Any] else { return false }
        if let n = r["roh"] as? [String: Any] { speichern(n) }
        if let o = r["oeffne"] as? [String: Any], let s = o["seite"] as? String { Navigation.shared.openSeite(s, hash: o["hash"] as? String ?? "") }
        return true
    }

    // MARK: Seite «Mein Tagesablauf» und Ruheseite

    static func handle(_ cmd: String, _ arg: Any?, page: String) -> Any? {
        guard page == "tagesablauf.html" else { return nil }
        let vorschlag = { js("vorschlag", [["zeiten": FocusTimes.zeiten]]) as? [String: Any] ?? [:] }
        let hat = Diary.shared.teil("tagesablauf")?["cfg"] is [String: Any]
        switch cmd {
        case "setzen":
            let basis: Any = hat ? roh : ["cfg": vorschlag()]
            if let a = arg as? [String: Any], let r = js("befehl", [basis, "setzen", a, [String: Any](), jetzt]) as? [String: Any], let n = r["roh"] as? [String: Any] { speichern(n) }
        case "zu": tun("zu")
        case "stand": break
        default: return nil
        }
        let da = Diary.shared.teil("tagesablauf")?["cfg"] as? [String: Any]
        let cfg = da.flatMap { js("sauber", [$0]) as? [String: Any] } ?? vorschlag(), k = kontext(), sc = FocusTimes.schlafCfg()
        var karten: [String: Any] = [:]
        for t in ["morgen", "arbeit", "abend", "ruhetag"] {
            var x = js("karte", [t, cfg, k]) as? [String: Any] ?? [:]
            x["ruhe"] = js("ruheText", [(cfg[t] as? [String: Any])?["ruht"] ?? [String]()]) ?? ""
            karten[t] = x
        }
        return ["cfg": cfg, "jetzt": ansicht(), "karten": karten, "schlaf": sc["an"] as? Bool == true ? sc["ab"] ?? "" : "", "name": Look.vorname] as [String: Any]
    }

    static func ruheSeite(_ arg: Any?) -> Any? {
        guard let a = arg as? [String: Any], let cmd = a["cmd"] as? String, let art = a["art"] as? String else { return nil }
        if cmd == "info" {
            var o = js("ruheSeite", [roh, art, jetzt]) as? [String: Any] ?? [:]
            o["name"] = ["whatsapp": "WhatsApp", "telegram": "Telegram", "threema": "Threema"][seitenName] ?? ""
            return o
        }
        guard cmd == "kurz" || cmd == "offen" else { return nil }
        tun(cmd, art)   // schon vorbei: einfach öffnen
        if !seitenName.isEmpty {
            let s = seitenName; seitenName = ""
            BrowserModel.shared.goHome()
            Navigation.shared.openSeite(s)
            return ["url": "about:blank"]
        }
        return ["url": BrowserModel.shared.lastBlockedURL?.absoluteString ?? "lumen://app/start.html"]
    }
}

/// Kleine Karte unter der Suche: eine Sache, die jetzt dran ist (nur, wenn «Mein Tagesablauf» eingeschaltet ist)
struct TagesKarte: View {
    @State private var tag: [String: Any] = [:]
    private let takt = Timer.publish(every: 30, on: .main, in: .common).autoconnect()
    private static let symbol = ["morgen": "sunrise", "arbeit": "briefcase", "abend": "moon", "ruhetag": "leaf"]

    private func laden() { tag = Tagesablauf.ansicht() }

    var body: some View {
        VStack(spacing: 0) {   // kein Group: leer würde es nie «onAppear» bekommen
            if let k = tag["karte"] as? [String: Any], let teil = k["teil"] as? String { karte(k, teil).padding(.top, 30) }
        }
        .onAppear(perform: laden)
        .onReceive(takt) { _ in laden() }
        .onReceive(NotificationCenter.default.publisher(for: Tagesablauf.geaendert)) { _ in laden() }
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.didBecomeActiveNotification)) { _ in laden() }
    }

    private func karte(_ k: [String: Any], _ teil: String) -> some View {
        let punkte = k["punkte"] as? [[String: Any]] ?? [], p = punkte.first { $0["jetzt"] as? Bool == true }
        let eigen = p?["eigen"] as? Bool == true, titel = p?["t"] as? String ?? k["titel"] as? String ?? ""
        let knopf = k["knopf"] as? [String: Any], ruhe = tag["ruhe"] as? String ?? "", ausnahme = tag["ausnahme"] as? Bool == true
        return VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 7) {
                Image(systemName: Self.symbol[teil] ?? "sun.max").accessibilityHidden(true)
                Text(verbatim: I18n.satz(k["label"] as? String ?? "")).fontWeight(.bold)
                Spacer(minLength: 8)
                Text(verbatim: I18n.satz(k["bis"] as? String ?? "")).foregroundStyle(Theme.muted)
            }
            .font(.footnote).foregroundStyle(Theme.accent)
            Text(verbatim: eigen ? titel : I18n.satz(titel)).font(.system(.title3, design: .serif).weight(.semibold)).foregroundStyle(Theme.titel)
                .lineLimit(2).padding(.top, 8).accessibilityAddTraits(.isHeader)
            if let s = p?["s"] as? String, !s.isEmpty { Text(verbatim: I18n.satz(s)).font(.subheadline).foregroundStyle(Theme.muted).padding(.top, 2) }
            if let knopf, let id = knopf["k"] as? String {
                Button { Tagesablauf.tun("punkt", id) } label: { Text(verbatim: I18n.satz(knopf["t"] as? String ?? "")) }
                    .buttonStyle(LumenButtonStyle()).padding(.top, 13)
            }
            if !ruhe.isEmpty || ausnahme {
                HStack(alignment: .firstTextBaseline, spacing: 10) {
                    Text(verbatim: I18n.satz(ruhe.isEmpty ? "Für jetzt geöffnet" : ruhe)).foregroundStyle(Theme.muted)
                    Spacer(minLength: 4)
                    Button { Tagesablauf.tun(ausnahme ? "zu" : "kurz") } label: {
                        Text(verbatim: I18n.t(ausnahme ? "Wieder ruhen lassen" : "Kurz öffnen")).fontWeight(.semibold).foregroundStyle(Theme.accent).padding(.vertical, 8).contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                }
                .font(.footnote).padding(.top, 6)
            }
        }
        .padding(16)
        .frame(maxWidth: 460, alignment: .leading)
        .background(Theme.card)
        .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 20, style: .continuous).stroke(Theme.border.opacity(0.7)))
        .shadow(color: Theme.shadow.opacity(0.08), radius: 11, y: 6)
    }
}
