// «Alles finden» (22.12.): eine Suche über die eigenen Sachen (Dateitresor, Notizen, Kalender, Aufgaben, Mail, Tagebuch, Kontakte).
// Reine Logik ohne Dateien und ohne Netz; läuft am Mac in main.js und am iPhone in JavaScriptCore (AllesFinden.swift).
//
// Schutz:
// - Es gibt KEIN Suchverzeichnis auf der Platte. Der Aufrufer reicht die ohnehin geladenen Daten herein, gesucht wird im
//   Arbeitsspeicher. korpus() wird beim Schliessen der Suche und beim Sperren weggeworfen.
// - Gesperrte Bereiche gibt der Aufrufer gar nicht erst herein. Diese Datei weiss darum nie, ob es dort Treffer gäbe.
// - Passwörter, Zahlungsangaben und die Schlüssel aus «Ich begleite» kommen hier nicht vor.
// - Im Tagebuch bleiben Notfälle, Sperren und die Ja/Nein-Antwort des Tages draussen: Wer etwas Alltägliches sucht,
//   soll nicht plötzlich vor einem schweren Moment stehen.

var BEREICHE = ['dateitresor', 'notizen', 'kalender', 'aufgaben', 'mail', 'tagebuch', 'kontakte'];
var MAX_JE_BEREICH = 30;

function norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss'); }
function glatt(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
function liste(x) { return Array.isArray(x) ? x : []; }

function ohneHtml(h) {
  return String(h || '').replace(/<img\b[^>]*>/gi, ' ').replace(/<(br|\/p|\/div|\/li|\/h2|\/h3|\/blockquote)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}

// Füllwörter ganzer Fragen («Wo war die Versicherungspolice?»), in allen vier Sprachen
var FUELL = {};
('wo war ist sind waren hat habe hatte ich der die das den dem ein eine einen einer mein meine meinen meiner nochmal schon wann was wie welche welcher von vom zu zum zur im in am an mit fur und suche finde '
  + 'where is are was were the a an my i did do does when what which of to for in on at with and find search '
  + 'ou est sont etait le la les l un une des mon ma mes quand quoi quel quelle de du a au aux dans en avec pour et cherche trouve '
  + 'dove e era sono il lo gli i un uno una mio mia miei mie quando cosa che quale di del della al alla nel nella con per cerca trova').split(' ').forEach(function (w) { FUELL[w] = 1; });

function woerter(q) {
  var alle = norm(q).split(/[^a-z0-9@._\-+\u00c0-\uffff]+/).map(function (w) { return w.replace(/^[._\-]+|[._\-]+$/g, ''); }).filter(Boolean);
  // Füllwörter nur weglassen, wenn es nach einer Frage aussieht (3 und mehr Wörter) und danach noch etwas übrig bleibt
  if (alle.length >= 3) { var kern = alle.filter(function (w) { return !FUELL[w]; }); if (kern.length) alle = kern; }
  return alle.slice(0, 8);
}

// ---------- Daten zu einheitlichen Einträgen machen ----------
// { b: Bereich, id, titel, sub, text, datum: 'JJJJ-MM-TT' | '', zeit: 'HH:MM' | '', t: Zeitpunkt in ms }
function tagT(k, zeit) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(k || ''); if (!m) return 0; var z = /^(\d\d):(\d\d)$/.exec(zeit || ''); return new Date(+m[1], m[2] - 1, +m[3], z ? +z[1] : 12, z ? +z[2] : 0).getTime(); }
function p2(n) { return (n < 10 ? '0' : '') + n; }
function tagKey(t) { var d = new Date(t); return isNaN(d) ? '' : d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }

var BAUEN = {
  dateitresor: function (r) { // { dokumente, kategorien: { id: Name } }
    var kat = r.kategorien || {};
    return liste(r.dokumente).map(function (d) {
      return { id: d.id, titel: glatt(d.titel), sub: kat[d.kat] || '', text: [d.notiz, d.nummer, d.name, d.text].filter(Boolean).join('\n'), datum: tagKey(d.erstellt), zeit: '', t: +d.geaendert || +d.erstellt || 0 };
    });
  },
  notizen: function (r) { // { notizen, ordner }
    var o = {}; liste(r.ordner).forEach(function (x) { o[x.id] = x.name; });
    return liste(r.notizen).filter(function (n) { return n && !n.geloescht; }).map(function (n) {
      return { id: n.id, titel: glatt(n.titel), sub: o[n.ordner] || '', text: ohneHtml(n.html), datum: tagKey(n.geaendert), zeit: '', t: +n.geaendert || 0 };
    });
  },
  // { termine: eigene (lib/termine.js), vorkommen: die des nächsten Jahres, apple: Termine aus dem Apple-Kalender [{ id, t, s, a, ort }] }
  // Von einer Reihe zählt nur der nächste Termin (sonst der letzte). id = 'JJJJ-MM-TT|…', damit der Kalender den Tag zeigen kann.
  kalender: function (r) {
    var naechste = {}, je = {}, out = [], jetzt = Date.now();
    liste(r.vorkommen).forEach(function (v) { if (v.wdh && (!naechste[v.id] || v.s < naechste[v.id])) naechste[v.id] = v.s; });
    liste(r.termine).forEach(function (t) {
      var datum = String(naechste[t.id] || t.datum || '').slice(0, 10), zeit = t.ganz ? '' : t.von || '';
      out.push({ id: datum + '|' + t.id, titel: glatt(t.t), sub: glatt(t.ort), text: String(t.notiz || ''), datum: datum, zeit: zeit, t: tagT(datum, zeit) });
    });
    liste(r.apple).forEach(function (t) {
      var alt = je['_' + t.id], z = new Date(t.s).getTime(), za = alt ? new Date(alt.s).getTime() : 0;
      if (!alt || (z >= jetzt ? za < jetzt || z < za : za < jetzt && z > za)) je['_' + t.id] = t;
    });
    Object.keys(je).forEach(function (k) {
      var t = je[k], d = new Date(t.s); if (isNaN(d)) return;
      out.push({ id: tagKey(d) + '|' + t.id, titel: glatt(t.t), sub: glatt(t.ort), text: '', datum: tagKey(d), zeit: t.a ? '' : p2(d.getHours()) + ':' + p2(d.getMinutes()), t: d.getTime(), apple: true });
    });
    return out;
  },
  aufgaben: function (r) { // { liste }
    return liste(r.liste).map(function (x) { return { id: x.id, titel: glatt(x.t), sub: '', text: String(x.notiz || ''), datum: x.datum || '', zeit: x.zeit || '', t: tagT(x.datum, x.zeit) || +x.erledigtAm || 0, fertig: !!x.erledigt }; });
  },
  mail: function (r) { // { listen: { schluessel: [Mail …] } }, dieselbe Mail kann in mehreren Listen stehen
    var da = {}, out = [];
    Object.keys(r.listen || {}).forEach(function (k) {
      liste(r.listen[k]).forEach(function (m) {
        if (!m || !m.uid) return;
        var id = [m.konto, m.uid, m.ordner].join('|'); if (da[id]) return; da[id] = 1;
        var t = new Date(m.date).getTime() || 0;
        out.push({ id: id, titel: glatt(m.subject), sub: glatt(m.von || m.adresse), text: [m.adresse, m.an, m.vorschau].filter(function (x) { return typeof x === 'string' && x; }).join('\n'), datum: tagKey(t), zeit: '', t: t });
      });
    });
    return out;
  },
  tagebuch: function (r) { // { days }
    return Object.keys(r.days || {}).filter(function (k) { return /^\d{4}-\d\d-\d\d$/.test(k); }).map(function (k) {
      var d = r.days[k] || {}, teile = [d.leitsatz, d.plus, d.minus, d.gefuehle, d.notizen].concat(liste(d.dank));
      liste(d.own).concat(liste(d.routineExtra)).forEach(function (x) { if (x) teile.push(x.t); });
      liste(d.tasks).forEach(function (g) { liste(g).forEach(function (x) { if (x) teile.push(x.t); }); });
      if (d.woche && typeof d.woche === 'object') Object.keys(d.woche).forEach(function (w) { teile.push(d.woche[w]); });
      return { id: k, titel: '', sub: '', text: teile.filter(function (x) { return typeof x === 'string' && x.trim(); }).join('\n'), datum: k, zeit: '', t: tagT(k) };
    }).filter(function (e) { return e.text; });
  },
  kontakte: function (r) { // { kontakte }
    return liste(r.kontakte).map(function (k) {
      var w = function (l) { return liste(l).map(function (x) { return x && x.w; }).filter(Boolean); };
      var name = [k.vn, k.nn].filter(Boolean).join(' ');
      var adr = liste(k.adr).map(function (a) { return glatt([a.strasse, a.plz, a.ort, a.land].filter(Boolean).join(' ')); });
      var tel = w(k.tel), mail = w(k.mail);
      // Telefonnummern auch ohne Leerzeichen auffindbar machen
      return { id: k.id, titel: glatt(name || k.firma), sub: glatt([name ? k.firma : '', k.rel].filter(Boolean).join(' · ')), text: tel.concat(mail, adr, [k.notiz]).filter(Boolean).join('\n'), mehr: tel.map(function (x) { var z = x.replace(/[^\d+]/g, ''); return z + ' ' + z.replace(/^(\+|00)(41|49|43|33|39)/, '0'); }).join(' '), datum: '', zeit: '', t: 0 };
    });
  }
};

// Alles für die Suche vorbereiten. roh = { dateitresor: …, notizen: … }; fehlende (gesperrte) Bereiche einfach weglassen.
function korpus(roh) {
  var k = {};
  BEREICHE.forEach(function (b) {
    if (!roh || !roh[b]) return;
    k[b] = BAUEN[b](roh[b]).map(function (e) { e.b = b; e.nt = norm(e.titel); e.ns = norm(e.sub); e.nx = norm(e.text) + (e.mehr ? '\n' + e.mehr : ''); return e; });
  });
  return k;
}

// ---------- Suchen ----------
var BUCHSTABE = /[a-z0-9\u00c0-\uffff]/;
function amWortanfang(h, w) { for (var i = h.indexOf(w); i >= 0; i = h.indexOf(w, i + 1)) if (i === 0 || !BUCHSTABE.test(h[i - 1])) return true; return false; }
function wortPunkte(e, w) {
  if (e.nt.indexOf(w) === 0) return 90;
  if (amWortanfang(e.nt, w)) return 80;
  if (e.nt.indexOf(w) >= 0) return 65;
  if (amWortanfang(e.ns, w)) return 60;
  if (e.ns.indexOf(w) >= 0) return 50;
  if (w.length < 2) return 0;
  if (amWortanfang(e.nx, w)) return 45;
  return w.length >= 3 && e.nx.indexOf(w) >= 0 ? 35 : 0;
}
// Zusammengesetzte Wörter: «Versicherungspolice» findet auch «Police 2027» unter «Versicherungen» (nur Titel und Ordner, ab 5 Buchstaben)
function teilwort(e, w) {
  if (w.length < 9) return 0;
  var t = (e.nt + ' ' + e.ns).split(/[^a-z0-9\u00c0-\uffff]+/);
  for (var i = 0; i < t.length; i++) { var x = t[i].replace(/(en|n|e|s)$/, ''); if (x.length >= 5 && w.indexOf(x) >= 0) return 30; }
  return 0;
}
function bewerten(e, ws, jetzt) {
  var min = 100, summe = 0;
  for (var i = 0; i < ws.length; i++) {
    var p = wortPunkte(e, ws[i]) || teilwort(e, ws[i]); if (!p) return 0;
    min = Math.min(min, p); summe += p;
  }
  var p2 = min * 0.6 + summe / ws.length * 0.4;
  if (ws.length > 1 && (e.nt.indexOf(ws.join(' ')) >= 0 || e.nx.indexOf(ws.join(' ')) >= 0)) p2 += 8;
  if (e.fertig) p2 -= 10;
  // Neueres leicht bevorzugen (höchstens 8 Punkte)
  if (e.t) p2 += Math.max(0, 8 - Math.abs(jetzt - e.t) / 864e5 / 45);
  return p2;
}

// Stelle im Text, an der ein Wort steht (Umlaute und ß zählen gleich), als Ausschnitt mit Markierungen: [{ t, m }]
function lage(text, w) {
  var n = norm(text), i = n.indexOf(w); if (i < 0) return null;
  for (var j = i; j >= 0; j = n.indexOf(w, j + 1)) if (j === 0 || !BUCHSTABE.test(n[j - 1])) { i = j; break; }
  if (n.length === text.length) return [i, i + w.length];
  var pos = 0, a = -1; // Längen verschieben sich (ß → ss, zerlegte Umlaute): Zeichen für Zeichen mitzählen
  for (var c = 0; c < text.length; c++) { if (a < 0 && pos >= i) a = c; if (pos >= i + w.length) return [a < 0 ? c : a, c]; pos += norm(text[c]).length; }
  return [a < 0 ? text.length : a, text.length];
}
function markiert(text, ws) {
  var st = []; ws.forEach(function (w) { var l = lage(text, w); if (l && l[1] > l[0]) st.push(l); });
  st.sort(function (x, y) { return x[0] - y[0]; });
  var out = [], pos = 0;
  st.forEach(function (l) { if (l[0] < pos) return; if (l[0] > pos) out.push({ t: text.slice(pos, l[0]), m: 0 }); out.push({ t: text.slice(l[0], l[1]), m: 1 }); pos = l[1]; });
  if (pos < text.length) out.push({ t: text.slice(pos), m: 0 });
  return out;
}
function auszug(text, ws, laenge) {
  var l = null;
  for (var i = 0; i < ws.length && !l; i++) l = lage(text, ws[i]);
  var von = l ? Math.max(0, l[0] - 28) : 0;
  if (von > 0) { var leer = text.slice(von, l[0]).search(/\s/); if (leer >= 0) von += leer + 1; }
  var s = glatt(text.slice(von, von + laenge)); if (!s) return [];
  var m = markiert(s, ws);
  if (von > 0) m.unshift({ t: '… ', m: 0 });
  if (von + laenge < text.length) m.push({ t: ' …', m: 0 });
  return m;
}

// → [{ b, zahl, treffer: [{ id, titel: [{t,m}], sub, auszug: [{t,m}], datum, zeit, fertig, apple, p }] }], bester Bereich zuerst
function suchen(k, q, opt) {
  var ws = woerter(q), jetzt = (opt && opt.jetzt) || Date.now();
  if (!ws.length || ws.join('').length < 2) return [];
  var out = [];
  BEREICHE.forEach(function (b) {
    if (!k || !k[b]) return;
    var l = []; k[b].forEach(function (e) { var p = bewerten(e, ws, jetzt); if (p > 0) l.push([p, e]); });
    if (!l.length) return;
    l.sort(function (x, y) { return y[0] - x[0] || y[1].t - x[1].t; });
    out.push({ b: b, zahl: l.length, p: l[0][0], treffer: l.slice(0, MAX_JE_BEREICH).map(function (x) {
      var e = x[1];
      return { id: e.id, titel: markiert(e.titel.slice(0, 160), ws), sub: e.sub.slice(0, 120), auszug: auszug(e.text, ws, 150), datum: e.datum, zeit: e.zeit, fertig: !!e.fertig, apple: !!e.apple, p: Math.round(x[0]) };
    }) });
  });
  return out.sort(function (x, y) { return y.p - x.p; });
}

module.exports = { BEREICHE: BEREICHE, korpus: korpus, suchen: suchen, woerter: woerter, norm: norm };
