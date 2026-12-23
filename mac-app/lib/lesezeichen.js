// Lesezeichen mit Ordnern und Übernahme aus anderen Browsern (23.12.). Reines JavaScript ohne Node und Electron: Am iPhone läuft
// dieselbe Datei in JavaScriptCore (Lesezeichen.swift), damit beide Geräte gleich übernehmen.
// Ein Lesezeichen ist { url, title, ordner? }. Ordner haben eine Ebene und bestehen nur aus ihrem Namen.
(function (raus) {
  'use strict';
  var MAX = 5000, MAX_ORDNER = 40;
  function text(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n); }
  function ordnerName(s) { return text(s, MAX_ORDNER); }
  function urlOk(u) { return typeof u === 'string' && u.length <= 2000 && /^(https?:\/\/[^\s]+|lumen:\/\/app\/bibel[^\s]*)$/i.test(u); }
  function eintrag(x) {
    if (!x || !urlOk(x.url)) return null;
    var o = ordnerName(x.ordner), r = { url: x.url, title: text(x.title, 120) || x.url };
    if (o) r.ordner = o;
    return r;
  }
  function sauber(liste) {
    var da = {}, out = [];
    (Array.isArray(liste) ? liste : []).forEach(function (x) {
      var e = eintrag(x);
      if (!e || Object.prototype.hasOwnProperty.call(da, e.url) || out.length >= MAX) return;
      da[e.url] = 1; out.push(e);
    });
    return out;
  }
  function ordner(liste) {
    var out = [];
    (liste || []).forEach(function (b) { if (b.ordner && out.indexOf(b.ordner) < 0) out.push(b.ordner); });
    return out;
  }

  // ---------- Datei aus Safari, Chrome, Edge oder Firefox («Lesezeichen exportieren», Netscape-Format) ----------
  var ZEICHEN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  function entschluesseln(s) {
    return String(s).replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]+);/gi, function (m, k) {
      if (k[0] !== '#') return ZEICHEN[k.toLowerCase()] || m;
      var n = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      try { return String.fromCodePoint(n); } catch (e) { return m; }
    });
  }
  // Namen der obersten Ebene, die nur «alle Lesezeichen» heissen: kein eigener Ordner
  var OBEN = /^(bookmarks?( (bar|toolbar|menu))?|favou?rites( bar)?|lesezeichen(-?(leiste|symbolleiste|menü))?|favoriten(leiste)?|favoris|signets|barre (de|des) (favoris|signets|marque-pages)|preferiti|segnalibri|barra dei (preferiti|segnalibri)|other bookmarks|weitere lesezeichen|autres favoris|altri preferiti|bookmarksbar|bookmarksmenu|com\.apple\.readinglist)$/i;
  function ausHtml(html) {
    var out = [], spaeter = [], stapel = [], warte = null, m;
    var re = /<h3\b[^>]*>([\s\S]*?)<\/h3>|<a\b([^>]*)>([\s\S]*?)<\/a>|<dl\b[^>]*>|<\/dl>/gi;
    html = String(html || '').slice(0, 40000000);
    while ((m = re.exec(html))) {
      if (m[1] !== undefined) { warte = text(entschluesseln(m[1].replace(/<[^>]*>/g, '')), MAX_ORDNER); continue; }
      if (m[2] !== undefined) {
        var h = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[2]); if (!h) continue;
        var lese = stapel.some(function (s) { return /^(com\.apple\.readinglist|reading list|leseliste|liste de lecture|elenco lettura)$/i.test(s); });
        (lese ? spaeter : out).push({ url: entschluesseln(h[1] != null ? h[1] : h[2]).trim(), title: entschluesseln(m[3].replace(/<[^>]*>/g, '')), ordner: innerster(stapel) });
        continue;
      }
      if (/^<dl/i.test(m[0])) { stapel.push(warte || ''); warte = null; }
      else { stapel.pop(); warte = null; }
    }
    return { liste: out, spaeter: spaeter };
  }
  function innerster(stapel) {
    for (var i = stapel.length - 1; i >= 0; i--) if (stapel[i] && !OBEN.test(stapel[i])) return stapel[i];
    return '';
  }

  // ---------- Datei «Bookmarks» von Chrome, Edge, Brave (JSON) ----------
  function ausChrome(json) {
    var out = [];
    function geh(k, name) {
      if (!k || typeof k !== 'object') return;
      if (k.type === 'url') { out.push({ url: k.url, title: k.name, ordner: name }); return; }
      (k.children || []).forEach(function (c) { geh(c, c && c.type === 'folder' ? c.name || name : name); });
    }
    var r = (json && json.roots) || {};
    ['bookmark_bar', 'other', 'synced'].forEach(function (k) { geh(r[k], ''); });
    return { liste: out, spaeter: [] };
  }

  // ---------- Bookmarks.plist von Safari, von plutil als XML ausgegeben ----------
  function ausSafariXml(xml) {
    var re = /<(dict|array)\/>|<(dict|array)>|<\/(dict|array)>|<key>([\s\S]*?)<\/key>|<string>([\s\S]*?)<\/string>|<string\/>|<(?:integer|real|date|data)>[\s\S]*?<\/(?:integer|real|date|data)>|<(?:true|false)\/>/g;
    var wurzel = null, stapel = [], schluessel = null, m;
    function lege(w) {
      var o = stapel[stapel.length - 1];
      if (!o) { wurzel = w; return; }
      if (Array.isArray(o.w)) o.w.push(w); else if (o.k != null) { o.w[o.k] = w; o.k = null; }
    }
    while ((m = re.exec(String(xml || '')))) {
      if (m[1]) lege(m[1] === 'array' ? [] : {});
      else if (m[2]) { var w = m[2] === 'array' ? [] : {}; lege(w); stapel.push({ w: w, k: null }); }
      else if (m[3]) stapel.pop();
      else if (m[4] !== undefined) { schluessel = stapel[stapel.length - 1]; if (schluessel) schluessel.k = entschluesseln(m[4]); }
      else if (m[5] !== undefined) lege(entschluesseln(m[5]));
      else lege('');
    }
    var out = [], spaeter = [];
    (function geh(k, name, lese) {
      if (!k || typeof k !== 'object') return;
      if (k.URLString) { (lese ? spaeter : out).push({ url: k.URLString, title: (k.URIDictionary && k.URIDictionary.title) || k.Title || '', ordner: name }); return; }
      (Array.isArray(k.Children) ? k.Children : []).forEach(function (c) {
        var t = c && c.Children ? text(c.Title, MAX_ORDNER) : '';
        geh(c, t && !OBEN.test(t) ? t : name, lese || t === 'com.apple.ReadingList');
      });
    })(wurzel, '', false);
    return { liste: out, spaeter: spaeter };
  }

  // Übernehmen: Vorhandenes bleibt, wie es ist. Lose Einträge kommen in einen Ordner mit dem Namen des Browsers, damit die Leiste ruhig bleibt.
  // darf(url) → false: Diese Adresse ist in Lumen gesperrt und wird nicht übernommen.
  function uebernehmen(alt, neu, quelle, darf) {
    var liste = sauber(alt), da = {}, dazu = 0, doppelt = 0, gesperrt = 0;
    liste.forEach(function (b) { da[b.url] = 1; });
    (neu || []).forEach(function (x) {
      var e = eintrag(x); if (!e || !/^https?:/i.test(e.url)) return;
      if (Object.prototype.hasOwnProperty.call(da, e.url)) { doppelt++; return; }
      if (liste.length >= MAX) return;
      if (darf && !darf(e.url, e.title)) { gesperrt++; return; }
      if (!e.ordner && quelle) e.ordner = ordnerName(quelle);
      da[e.url] = 1; liste.push(e); dazu++;
    });
    return { liste: liste, dazu: dazu, doppelt: doppelt, gesperrt: gesperrt };
  }

  // ---------- Abgleich ----------
  // Lesezeichen in Ordnern reisen in einem eigenen Feld. Ältere Lumen-Versionen kennen keine Ordner und behalten nur 500 Lesezeichen;
  // sie lassen das Feld weg, und fehlt es, bleibt hier alles, wie es ist. So geht beim Übergang nichts verloren.
  function abLesen(liste) { return { liste: liste.filter(function (b) { return !b.ordner; }), inOrdnern: liste.filter(function (b) { return !!b.ordner; }) }; }
  function abAlle(m) { return ((m && m.liste) || []).concat((m && m.inOrdnern) || []); }
  // drei(lokal, fern, basis) → { liste, basis }
  function abZusammen(drei, l, f, b) {
    b = b || {}; if (!b.l || !b.o || typeof b.l !== 'object' || typeof b.o !== 'object') b = { l: b, o: {} };
    var lose = drei(l.liste, f.liste, b.l);
    var o = Array.isArray(f.inOrdnern) ? drei(l.inOrdnern, f.inOrdnern, b.o) : { liste: l.inOrdnern || [], basis: b.o };
    var drin = {}; o.liste.forEach(function (x) { drin[x.url] = 1; });
    return { obj: { liste: lose.liste.filter(function (x) { return !Object.prototype.hasOwnProperty.call(drin, x.url); }), inOrdnern: o.liste }, basis: { l: lose.basis, o: o.basis } };
  }

  // ---------- Später lesen ----------
  // { url, titel, at, min, gelesen (Zeit oder 0), geaendert }
  function spaeterSauber(liste) {
    var da = {}, out = [];
    (Array.isArray(liste) ? liste : []).forEach(function (x) {
      if (!x || !/^https?:/i.test(x.url || '') || !urlOk(x.url) || Object.prototype.hasOwnProperty.call(da, x.url)) return;
      da[x.url] = 1;
      var at = +x.at || 0;
      out.push({ url: x.url, titel: text(x.titel, 160) || x.url, at: at, min: Math.max(0, Math.min(600, Math.round(+x.min || 0))), gelesen: +x.gelesen || 0, geaendert: +x.geaendert || at });
    });
    out.sort(function (a, b) { return b.at - a.at; });
    return out.slice(0, 1000);
  }
  function minuten(woerter) { var n = +woerter || 0; return n < 60 ? 0 : Math.max(1, Math.round(n / 220)); }

  var api = { MAX: MAX, ordnerName: ordnerName, urlOk: urlOk, sauber: sauber, ordner: ordner, ausHtml: ausHtml, ausChrome: ausChrome, ausSafariXml: ausSafariXml, uebernehmen: uebernehmen, abLesen: abLesen, abAlle: abAlle, abZusammen: abZusammen, spaeterSauber: spaeterSauber, minuten: minuten };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raus.LumenLesezeichen = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
