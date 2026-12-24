import Foundation
import JavaScriptCore

/// «Meine Routinen» (routinen.html): Morgen, Heimkommen und Abend mit je ein bis drei kleinen Schritten. Die Regeln sind dieselben wie am Mac
/// (mac-app/lib/routinen.js). Gewählt in der Konfiguration des Tagebuchs, abgehakt am Tag; was ausfällt, zählt Lumen nicht.
@MainActor
enum Routinen {
    private static let ctx: JSContext? = {
        guard let c = JSContext() else { return nil }
        c.exceptionHandler = { _, e in NSLog("Routinen-JS: %@", e?.toString() ?? "") }
        c.evaluateScript(Web.text("routinen-lib.js"))
        c.evaluateScript("function RRuf(f, a) { var r = RR[f].apply(null, JSON.parse(a)); return JSON.stringify(r === undefined ? null : r); }")
        return c
    }()
    private static func js(_ f: String, _ args: [Any]) -> Any? {
        guard let d = try? JSONSerialization.data(withJSONObject: args), let s = String(data: d, encoding: .utf8),
              let r = ctx?.objectForKeyedSubscript("RRuf")?.call(withArguments: [f, s])?.toString() else { return nil }
        return try? JSONSerialization.jsonObject(with: Data(r.utf8), options: [.fragmentsAllowed])
    }

    static func handle(_ cmd: String, _ arg: Any?, page: String) -> Any? {
        guard page == "routinen.html" else { return nil }
        let tagebuch = Diary.shared
        guard let x = js("befehl", [tagebuch.config["routinen"] ?? NSNull(), tagebuch.day(Diary.todayKey())["routinen"] ?? NSNull(), cmd, arg as? [String: Any] ?? [:]]) as? [String: Any] else { return nil }
        if let neu = x["config"] {
            var c = tagebuch.config
            c["routinen"] = neu; c["_t"] = Date().timeIntervalSince1970 * 1000
            tagebuch.setTop("config", c)
        }
        if let neu = x["tag"] { tagebuch.log { $0["routinen"] = neu } }
        if x["config"] != nil || x["tag"] != nil { tagebuch.changed() }
        let s = AppStore.shared.settings
        let slots = s.riskLearning && s.modus != "glaube" ? Risk.profile().slots.map { ["from": $0.from, "n": $0.n] } : []
        return ["r": x["r"] ?? [String: Any](), "t": x["t"] ?? [String: Any](), "schwer": js("schwer", [slots]) ?? "",
                "mitteilungen": Bundle.main.url(forResource: "mitteilungen", withExtension: "html", subdirectory: "Web") != nil] as [String: Any]
    }
}
