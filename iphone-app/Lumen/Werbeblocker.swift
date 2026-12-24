import SwiftUI
import WebKit
import JavaScriptCore

/// Werbeblocker (24.12.): WebKit sperrt Werbung und Tracker mit den Regeln aus mac-app/build/werbeblocker-ios.mjs, Cookie-Hinweise
/// lehnt WebEigen/cookies.js ab. Entscheide (Ausnahmen, Anmelde- und Bankseiten, YouTube) trifft WebEigen/werbeblocker-kern.js.
/// Die Regeln liegen in eigenen Listen neben der Sperrliste: Eine Ausnahme hier lockert den Schutz nie. Alles bleibt auf dem iPhone.
@MainActor
final class Werbeblocker: ObservableObject {
    static let shared = Werbeblocker()

    struct Wahl: Codable, Equatable {
        var an = true
        var cookies = true
        /// Seiten, auf denen nichts blockiert wird
        var ausnahmen: [String] = []
        /// Seiten, auf denen man den Cookie-Hinweis selbst beantwortet
        var cookieAus: [String] = []
    }
    @Published private(set) var wahl: Wahl {
        didSet { if let d = try? JSONEncoder().encode(wahl) { UserDefaults.standard.set(d, forKey: Self.schluessel) } }
    }
    private static let schluessel = "werbeblocker"
    private static let dateien = ["werbung-sperren", "werbung-ausblenden", "tracker-sperren"]

    private weak var ziel: WKUserContentController?
    private var listen: [WKContentRuleList] = []
    private var laedt = false
    private var eingehaengt = false
    private var seite: URL?

    private init() {
        wahl = UserDefaults.standard.data(forKey: Self.schluessel).flatMap { try? JSONDecoder().decode(Wahl.self, from: $0) } ?? Wahl()
    }

    // MARK: Regeln

    /// Aufgerufen, sobald die Sperrliste steht: Sie hat Vorrang, die Werbung kommt danach.
    func starten(_ ucc: WKUserContentController) {
        ziel = ucc
        listenLaden()
    }

    /// Regeln beim ersten Mal (und nach neuen Listen) übersetzen, danach liegen sie fertig auf dem Gerät. Eine nach der anderen spart Speicher.
    private func listenLaden() {
        guard wahl.an, !laedt, listen.isEmpty, ziel != nil, let speicher = WKContentRuleListStore.default() else { return }
        laedt = true
        Task { @MainActor in
            defer { laedt = false }
            let vorne = "lumen-werbung-" + Self.stand + "-"
            var fertig: [WKContentRuleList] = []
            for d in Self.dateien {
                if let l = await Self.liste(speicher, vorne + d, datei: d) { fertig.append(l) }
            }
            listen = fertig
            anwenden(seite)
            speicher.getAvailableContentRuleListIdentifiers { namen in
                for n in namen ?? [] where n.hasPrefix("lumen-werbung-") && !n.hasPrefix(vorne) { speicher.removeContentRuleList(forIdentifier: n) { _ in } }
            }
        }
    }
    private static let stand: String = {
        let o = (try? JSONSerialization.jsonObject(with: Data(Web.text("werbung-stand.json").utf8))) as? [String: Any]
        return o?["id"] as? String ?? "0"
    }()
    private static func liste(_ speicher: WKContentRuleListStore, _ name: String, datei: String) async -> WKContentRuleList? {
        let da: WKContentRuleList? = await withCheckedContinuation { k in speicher.lookUpContentRuleList(forIdentifier: name) { l, _ in k.resume(returning: l) } }
        if let da { return da }
        guard let json = await gepackt(datei) else { return nil }
        return await withCheckedContinuation { k in speicher.compileContentRuleList(forIdentifier: name, encodedContentRuleList: json) { l, _ in k.resume(returning: l) } }
    }
    private static func gepackt(_ datei: String) async -> String? {
        await Task.detached(priority: .utility) {
            guard let d = try? Data(contentsOf: Web.url(datei + ".deflate")), let roh = try? (d as NSData).decompressed(using: .zlib) as Data else { return nil }
            return String(data: roh, encoding: .utf8)
        }.value
    }

    /// Vor jeder Seite: Regeln ein- oder aushängen. So wirkt eine Ausnahme sofort und ohne neues Übersetzen.
    func anwenden(_ url: URL?) {
        seite = url
        guard let ziel, !listen.isEmpty else { return }
        let soll = url.map { wirkt($0) } ?? wahl.an
        guard soll != eingehaengt else { return }
        eingehaengt = soll
        for l in listen { if soll { ziel.add(l) } else { ziel.remove(l) } }
    }

    // MARK: Einstellungen (persönlich, ohne Passwort: Der Schutz hängt nicht daran)

    func setzen(an: Bool? = nil, cookies: Bool? = nil) {
        if let an { wahl.an = an }
        if let cookies { wahl.cookies = cookies }
        listenLaden()
        anwenden(seite)
    }
    func blockieren(_ host: String, _ an: Bool) {
        guard !host.isEmpty else { return }
        wahl.ausnahmen.removeAll { host == $0 || host.hasSuffix("." + $0) }
        if !an { wahl.ausnahmen.append(host) }
        anwenden(seite)
    }
    func cookieSelbst(_ host: String, _ selbst: Bool) {
        guard !host.isEmpty else { return }
        wahl.cookieAus.removeAll { host == $0 || host.hasSuffix("." + $0) }
        if selbst { wahl.cookieAus.append(host) }
    }
    func istAusnahme(_ host: String) -> Bool { wahl.ausnahmen.contains { host == $0 || host.hasSuffix("." + $0) } }
    func istCookieSelbst(_ host: String) -> Bool { wahl.cookieAus.contains { host == $0 || host.hasSuffix("." + $0) } }

    // MARK: Entscheide in JavaScript

    private static let ctx: JSContext? = {
        guard let c = JSContext() else { return nil }
        c.evaluateScript(Dienste.urlPolyfill)
        c.evaluateScript(Web.text("werbeblocker-kern.js"))
        return c
    }()
    private static func kern(_ fn: String, _ args: [Any]) -> JSValue? {
        ctx?.objectForKeyedSubscript("WB")?.objectForKeyedSubscript(fn)?.call(withArguments: args)
    }
    private var p: [String: Any] { ["an": wahl.an, "cookies": wahl.cookies, "ausnahmen": wahl.ausnahmen, "cookieAus": wahl.cookieAus] }

    func wirkt(_ url: URL) -> Bool { Self.kern("wirkt", [url.absoluteString, p])?.toBool() ?? false }
    /// Anmelden, Bank, Bot-Prüfung, YouTube: Hier greift der Werbeblocker nie ein
    func nieHier(_ url: URL) -> Bool { !(Self.kern("wirkt", [url.absoluteString, ["an": true]])?.toBool() ?? false) }

    // MARK: Cookie-Hinweise (Nachrichten aus cookies.js)

    private var cookieRegeln: Task<Bool, Never>?
    private func cookieRegelnDa() async -> Bool {
        if cookieRegeln == nil {
            cookieRegeln = Task { @MainActor in
                guard let r = await Self.gepackt("cookies-regeln"), let l = await Self.gepackt("cookies-ausblenden") else { return false }
                _ = Self.kern("laden", [r, l])
                return true
            }
        }
        return await cookieRegeln?.value ?? false
    }

    func cookies(_ type: String, _ m: [String: Any], _ message: WKScriptMessage) async -> Any? {
        guard wahl.an, wahl.cookies, let u = message.frameInfo.request.url?.absoluteString, let oben = message.webView?.url?.absoluteString else { return "" }
        switch type {
        case "cookies":
            guard Self.kern("cookiesAn", [u, oben, p])?.toBool() == true, await cookieRegelnDa() else { return "" }
            return Self.kern("cookies", [u, oben, message.frameInfo.isMainFrame, p])?.toString() ?? ""
        case "cookiesRest":
            guard Self.kern("cookiesAn", [u, oben, p])?.toBool() == true, await cookieRegelnDa() else { return "" }
            return Self.kern("ausblenden", [u, oben, (m["namen"] as? [String] ?? []).prefix(20000).map { $0 }, p])?.toString() ?? ""
        default:   // cookiesEval: nur fest mitgelieferte Prüfschritte, in der Welt der Seite
            guard let js = Self.kern("pruefschritt", [m["id"] as? String ?? ""])?.toString(), !js.isEmpty, let v = message.webView else { return false }
            return await withCheckedContinuation { (k: CheckedContinuation<Bool, Never>) in
                v.callAsyncJavaScript("return await " + js, arguments: [:], in: message.frameInfo, in: .page) { r in
                    if case .success(let w) = r { k.resume(returning: (w as? NSNumber)?.boolValue ?? false) } else { k.resume(returning: false) }
                }
            }
        }
    }
}

/// Blatt aus dem Menü «Mehr» im Browser
struct WerbeblockerBlatt: View {
    @ObservedObject var model = BrowserModel.shared
    @ObservedObject private var w = Werbeblocker.shared
    @Environment(\.dismiss) private var zu
    @State private var vorher: Werbeblocker.Wahl?

    private var url: URL? { model.hasPage && model.blocked == nil ? model.url : nil }
    private var host: String { model.aktiv.host }

    var body: some View {
        NavigationStack {
            Form {
                if let url, !host.isEmpty {
                    Section {
                        if w.nieHier(url) {
                            Text("Auf Anmelde-, Bank- und YouTube-Seiten greift der Werbeblocker nie ein, damit sie sicher funktionieren.")
                                .font(.footnote).foregroundStyle(Theme.muted)
                        } else {
                            Toggle(isOn: Binding(get: { !w.istAusnahme(host) }, set: { w.blockieren(host, $0) })) { Text(verbatim: I18n.t("Auf {0} blockieren", host)) }
                                .disabled(!w.wahl.an)
                            Toggle(isOn: Binding(get: { w.istCookieSelbst(host) }, set: { w.cookieSelbst(host, $0) })) {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text("Cookie-Hinweis selbst beantworten")
                                    Text("Wenn die Seite ohne Zustimmung leer bleibt").font(.caption).foregroundStyle(Theme.muted)
                                }
                            }
                            .disabled(!w.wahl.an || !w.wahl.cookies || w.istAusnahme(host))
                        }
                    } header: { Text("Diese Seite") }
                }
                Section {
                    Toggle("Werbung und Tracker blockieren", isOn: Binding(get: { w.wahl.an }, set: { w.setzen(an: $0) }))
                    Toggle("Cookie-Hinweise automatisch ablehnen", isOn: Binding(get: { w.wahl.cookies }, set: { w.setzen(cookies: $0) })).disabled(!w.wahl.an)
                } header: { Text("Alle Seiten") } footer: {
                    Text("Alles geschieht auf deinem iPhone. Der Schutz vor unpassenden Seiten bleibt immer an, auch wenn du hier etwas ausschaltest.")
                }
                if !w.wahl.ausnahmen.isEmpty {
                    Section {
                        ForEach(w.wahl.ausnahmen, id: \.self) { h in Text(verbatim: h) }
                            .onDelete { i in i.map { w.wahl.ausnahmen[$0] }.forEach { w.blockieren($0, true) } }
                    } header: { Text("Hier blockiert Lumen nichts") } footer: { Text("Zum Entfernen nach links wischen.") }
                }
            }
            .scrollContentBackground(.hidden).background(Theme.bg)
            .navigationTitle("Werbeblocker").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Fertig") { zu() } } }
        }
        .tint(Theme.accent)
        .onAppear { vorher = w.wahl }
        .onDisappear { if let vorher, vorher != w.wahl, url != nil { model.reload() } }   // die Seite zeigt gleich die neue Wahl
    }
}
