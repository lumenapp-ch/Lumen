import Foundation
import JavaScriptCore

/// Suchfilter, Umwege (Archive, Übersetzer, Web-Proxys) und Jugendschutz-Suche: gleicher Code wie am Mac
/// (mac-app/lib/suchfilter.js und lib/filter.js), läuft in JavaScriptCore. Alles lokal.
enum Suche {
    private static let lock = NSLock()
    private static let ctx: JSContext? = {
        guard let c = JSContext() else { return nil }
        c.evaluateScript(polyfill)
        c.evaluateScript("var module = { exports: {} }; var exports = module.exports; var require = function () { return {}; };")
        c.evaluateScript(Web.text("suchfilter.js"))
        c.evaluateScript("var S = module.exports; module = { exports: {} }; exports = module.exports;")
        c.evaluateScript(Web.text("filter.js"))
        c.evaluateScript("var F = module.exports;")
        c.evaluateScript("module = { exports: {} }; exports = module.exports;")
        c.evaluateScript(Web.text("versuche.js"))
        c.evaluateScript("""
        var VE = module.exports, VZ = VE.zaehler([]);
        VE.laden = function (l) { VZ = VE.zaehler(l); };
        VE.versuch = function (w, p) { return VZ.versuch(w, p); };
        VE.stufe = function () { return VZ.stufe(); };
        VE.liste = function () { return VZ.liste(); };
        """)
        // Atempause (Atempause.swift)
        c.evaluateScript("var AT = (function () { var module = { exports: {} };\n" + Web.text("atempause.js") + "\nreturn module.exports; })();")
        c.evaluateScript("""
        AT.lesen = function (s, tag) { var x = null; try { x = JSON.parse(s); } catch (e) {} return AT.bereit(x, tag); };
        AT.auf = function (s, tag, k, t, ab, z) { var st = AT.lesen(s, tag), n = AT.oeffnen(st, k, t, ab, z); return { n: n, stand: JSON.stringify(st) }; };
        var AT_DA = AT.da;
        AT.da = function (s, tag, k, t) { var st = AT.lesen(s, tag); AT_DA(st, k, t); return { n: 0, stand: JSON.stringify(st) }; };
        """)
        // Mail-Anhänge: Programme erkennen, Namen säubern (MailAnhang.swift)
        c.evaluateScript("var MA = (function () { var module = { exports: {} };\n" + Web.text("mail-anhang.js") + "\nreturn module.exports; })();")
        return c
    }()
    static func mailName(_ n: String) -> String { str(call("MA", "name", [n])) ?? "attachment" }
    /// Ohne Antwort lieber sperren als öffnen
    static func mailArt(_ n: String, _ typ: String) -> String { str(call("MA", "art", [n, typ])) ?? "programm" }
    static func atem(_ fn: String, _ args: [Any]) -> Any? {
        guard let v = call("AT", fn, args), !v.isNull, !v.isUndefined else { return nil }
        return v.toObject()
    }
    /// JavaScriptCore kennt «URL» und «URLSearchParams» nicht (gibt es nur in Webseiten): kleine Nachbildung
    private static let polyfill = #"""
if (typeof URLSearchParams === 'undefined') {
  var URLSearchParams = function (q) {
    this._p = []; q = String(q || '').replace(/^\?/, '');
    var dec = function (s) { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch (e) { return s; } };
    var self = this;
    if (q) q.split('&').forEach(function (kv) { if (!kv) return; var i = kv.indexOf('='); self._p.push(i < 0 ? [dec(kv), ''] : [dec(kv.slice(0, i)), dec(kv.slice(i + 1))]); });
  };
  URLSearchParams.prototype.get = function (k) { for (var i = 0; i < this._p.length; i++) if (this._p[i][0] === k) return this._p[i][1]; return null; };
  URLSearchParams.prototype.has = function (k) { return this.get(k) !== null; };
  URLSearchParams.prototype.set = function (k, v) { this._p = this._p.filter(function (p) { return p[0] !== k; }); this._p.push([k, String(v)]); };
  URLSearchParams.prototype['delete'] = function (k) { this._p = this._p.filter(function (p) { return p[0] !== k; }); };
  URLSearchParams.prototype.keys = function () { return this._p.map(function (p) { return p[0]; }); };
  URLSearchParams.prototype.toString = function () { return this._p.map(function (p) { return encodeURIComponent(p[0]) + '=' + encodeURIComponent(p[1]); }).join('&'); };
}
if (typeof URL === 'undefined') {
  var URL = function (u) {
    var m = /^([a-z][a-z0-9+.-]*:)\/\/(?:[^@\/?#]*@)?([^:\/?#]*)(?::(\d+))?([^?#]*)(\?[^#]*)?(#.*)?$/i.exec(String(u));
    if (!m) throw new TypeError('Invalid URL');
    this.protocol = m[1].toLowerCase(); this.hostname = m[2].toLowerCase(); this.port = m[3] || '';
    this.pathname = m[4] || '/'; this.hash = m[6] || '';
    this.host = this.hostname + (this.port ? ':' + this.port : ''); this.origin = this.protocol + '//' + this.host;
    this.searchParams = new URLSearchParams(m[5] || ''); this._search = m[5] || ''; this._q = this.searchParams.toString();
  };
  Object.defineProperty(URL.prototype, 'search', { get: function () { var q = this.searchParams.toString(); return q === this._q ? this._search : (q ? '?' + q : ''); } });
  Object.defineProperty(URL.prototype, 'href', { get: function () { return this.origin + this.pathname + this.search + this.hash; } });
  URL.prototype.toString = function () { return this.href; };
}
"""#
    private static func call(_ obj: String, _ fn: String, _ args: [Any]) -> JSValue? {
        lock.lock(); defer { lock.unlock() }
        return ctx?.objectForKeyedSubscript(obj)?.objectForKeyedSubscript(fn)?.call(withArguments: args)
    }
    private static func str(_ v: JSValue?) -> String? { v.flatMap { $0.isString ? $0.toString() : nil } }

    /// true = Suchbegriff sperren
    static func bad(_ q: String) -> Bool { call("S", "bad", [q])?.toBool() ?? false }
    /// true = Suche in dieser Adresse sperren (Suchmaschinen, Suchfelder mit ?q= …)
    static func badUrl(_ url: URL) -> Bool { call("S", "badUrl", [url.absoluteString])?.toBool() ?? false }
    /// 'bad', 'streng' oder 'ok'
    static func videoUrteil(_ titel: String, _ kanal: String, _ text: String) -> String { str(call("S", "videoUrteil", [titel, kanal, text])) ?? "ok" }
    /// Suchbegriff in der Adresse (?q= …), sonst nil
    static func begriff(_ url: URL) -> String? { str(call("S", "queryOf", [url.absoluteString])).flatMap { $0.isEmpty ? nil : $0 } }
    // Notfall-Pause von selbst (Versuche.swift, Regeln in mac-app/lib/versuche.js)
    static func versuchSuche(_ q: String) -> Double { call("VE", "suche", [q])?.toDouble() ?? 0 }
    static func versuchSeite(_ host: String) -> Double { call("VE", "seite", [host])?.toDouble() ?? 0 }
    static func versucheLaden(_ l: [[String: Any]]) { _ = call("VE", "laden", [l]) }
    static func versuch(_ was: String, _ p: Double) -> String? { str(call("VE", "versuch", [was, p])) }
    static func versucheStufe() -> String { str(call("VE", "stufe", [])) ?? "" }
    static func versucheListe() -> [[String: Any]] { call("VE", "liste", [])?.toArray() as? [[String: Any]] ?? [] }
    /// Hauptteil einer Adresse: «bilder.beispiel.ch» → «beispiel.ch»
    static func stamm(_ host: String) -> String { str(call("F", "stamm", [host])) ?? host }
    /// Web-Proxy oder «Seite entsperren»-Dienst
    static func proxyHost(_ host: String) -> Bool { call("F", "proxyHost", [host])?.toBool() ?? false }
    /// Nur ein Verdacht, den der Inhalt der Seite widerlegen kann (Nachpruefung.swift)
    static func nurVerdacht(_ host: String) -> Bool { call("F", "nurVerdacht", [host])?.toBool() ?? false }
    /// Stichwort im Namen der Adresse (gleiche Regel und Ausnahmen wie am Mac)
    static func stichwort(_ host: String) -> Bool { call("F", "stichwort", [host])?.toBool() ?? true }
    /// Adresse in einheitlicher Schreibweise, nil wenn sie es schon ist
    static func einheitlich(_ url: URL) -> URL? { str(call("F", "einheitlich", [url.absoluteString])).flatMap { URL(string: $0) } }
    /// KI-Dienst, der Menschen auszieht, erotischer KI-Chat oder virtueller Partner (am Namen der Adresse erkannt)
    static func kiAdresse(_ url: URL) -> Bool { call("F", "kiAdresse", [url.absoluteString])?.toBool() ?? false }
    /// Öffentliche IP-Nummer als Adresse (umgeht jede Sperrliste); Heimnetz und Router bleiben offen (wie mac-app/lib/filter.js)
    static func oeffentlicheIp(_ host: String) -> Bool { call("F", "oeffentlicheIp", [host])?.toBool() ?? false }
    /// Adresse, die eine Archiv-, Übersetzer- oder Cache-Seite eingebettet zeigt
    static func eingebettet(_ url: URL) -> URL? { str(call("F", "eingebetteteAdresse", [url.absoluteString])).flatMap { $0.isEmpty ? nil : URL(string: $0) } }
    /// .block (Bildersuche ohne Jugendschutz), Adresse mit erzwungener Jugendschutz-Suche, oder nil
    static func sucheSicher(_ url: URL) -> FilterDecision? {
        guard let v = call("F", "sucheSicher", [url.absoluteString]), v.isString, let t = v.toString() else { return nil }
        if t == "block" { return .block }
        return URL(string: t).map { .redirect($0) }
    }
}
