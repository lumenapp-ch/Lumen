// Dateitresor am iPhone: die Liste (Index) wie am Mac (lib/dateitresor.js, create()), ohne Dateien.
// Swift liest und schreibt den verschlüsselten Index (__indexLesen/__indexSchreiben) und die Dateien selbst.
var DTW = (function () {
  var daten = null, fehler = '';
  var neueId = function () { return __zufall(12); };
  function laden() {
    if (daten) return daten;
    if (fehler) throw new Error(fehler);
    var roh = __indexLesen();
    if (roh === null) { fehler = 'Der Dateitresor liess sich nicht öffnen. Lumen ändert nichts daran.'; throw new Error(fehler); }
    daten = dtLib.bereinigen(roh ? JSON.parse(roh) : {});
    return daten;
  }
  function speichern() { __indexSchreiben(JSON.stringify(daten)); }
  var katIds = function () { var s = {}; dtLib.KATEGORIEN.concat(laden().kategorien.map(function (k) { return k.id; })).forEach(function (k) { s[k] = 1; }); return { has: function (k) { return !!s[k]; } }; };
  var zeile = function (s, n) { return String(s == null ? '' : s).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n); };
  function ansicht() {
    var a = laden(), heute = new Date();
    return {
      kategorien: a.kategorien, standard: dtLib.KATEGORIEN,
      dokumente: a.dokumente.map(function (d) { var o = {}; for (var k in d) if (k !== 'text') o[k] = d[k]; o.hatText = !!d.text.trim(); o.auszug = zeile(d.text, 220); o.tage = dtLib.tageBis(d.ablauf, heute); return o; }),
      bald: dtLib.baldFaellig(a, heute), heute: dtLib.tagKey(heute)
    };
  }
  function geplant() { // Ablauf-Erinnerungen: bei Erreichen der Frist, 7 Tage vorher und am Ablauftag (je 9 Uhr)
    var a = laden(), out = [], jetzt = Date.now();
    a.dokumente.forEach(function (d) {
      if (!d.ablauf || !d.erinnern || a.lokal.erledigt[d.id] === d.ablauf) return;
      [[d.erinnern, 'frist'], [7, 'woche'], [0, 'heute']].forEach(function (s) {
        if (s[1] === 'woche' && d.erinnern < 7) return;
        var w = new Date(d.ablauf + 'T09:00'); w.setDate(w.getDate() - s[0]);
        if (w.getTime() <= jetzt || w.getTime() - jetzt > 400 * 864e5) return;
        out.push({ id: d.id + '-' + s[1], dok: d.id, zeit: w.getTime(), title: d.titel, body: s[0] === 0 ? 'Läuft heute ab.' : s[0] === 1 ? 'Läuft morgen ab.' : 'Läuft in ' + s[0] + ' Tagen ab.' });
      });
    });
    return out.sort(function (p, q) { return p.zeit - q.zeit; }).slice(0, 40);
  }
  function handle(cmd, arg) {
    try { laden(); } catch (e) { return { fehler: e.message }; }
    var a = daten;
    if (cmd === 'ansicht') return ansicht();
    if (cmd === 'suchen') return dtLib.suchen(a, String(arg.q || '').slice(0, 200), arg.katNamen && typeof arg.katNamen === 'object' ? arg.katNamen : {});
    if (cmd === 'dok') return a.dokumente.find(function (x) { return x.id === arg; }) || null;
    if (cmd === 'hinzufuegen') {
      if (a.dokumente.length >= 5000) return { fehler: 'Der Dateitresor ist voll.' };
      var x = Object.assign({}, arg, { id: neueId(), erstellt: Date.now(), geaendert: Date.now() });
      var d = dtLib.dokumentSauber(x, katIds()); if (!d) return { fehler: 'Diese Dateiart nimmt der Tresor nicht.' };
      a.dokumente.unshift(d); speichern(); return d;
    }
    if (cmd === 'neueId') return neueId();
    // Abgleich zwischen Geräten (wie AB.dateitresor am Mac): Dokumente «nur hier» reisen nicht mit
    if (cmd === 'abLesen') return { kategorien: a.kategorien, dokumente: a.dokumente.filter(function (d) { return !d.nurHier; }) };
    if (cmd === 'abSchreiben' && arg) {
      var hier = a.dokumente.filter(function (d) { return d.nurHier; });
      var neu = dtLib.bereinigen(Object.assign({}, arg, { lokal: a.lokal, dokumente: (arg.dokumente || []).filter(function (d) { return !hier.some(function (h) { return h.id === d.id; }); }).concat(hier) }));
      var benutzt = {}; neu.dokumente.forEach(function (d) { if (d.fid) benutzt[d.fid] = 1; if (d.vid) benutzt[d.vid] = 1; });
      var weg = []; a.dokumente.forEach(function (d) { if (d.fid && !benutzt[d.fid]) weg.push([d.fid, 'd']); if (d.vid && !benutzt[d.vid]) weg.push([d.vid, 'v']); });
      daten = neu; speichern(); return weg;
    }
    if (cmd === 'aendern') {
      var i = a.dokumente.findIndex(function (d) { return d.id === arg.id; }); if (i < 0) return null;
      var neu = Object.assign({}, a.dokumente[i]), f = arg.felder || {};
      ['titel', 'kat', 'ablauf', 'erinnern', 'kalender', 'nummer', 'notiz', 'nurHier', 'text', 'seiten'].forEach(function (k) { if (k in f) neu[k] = f[k]; });
      neu.geaendert = Date.now();
      var d2 = dtLib.dokumentSauber(neu, katIds()); if (!d2) return null;
      if (d2.ablauf !== a.dokumente[i].ablauf) { delete a.lokal.gemeldet[arg.id]; delete a.lokal.erledigt[arg.id]; }
      a.dokumente[i] = d2; speichern(); return d2;
    }
    if (cmd === 'inhalt') { // neue Datei-IDs übernehmen; gibt die alten zurück, damit Swift sie entfernt
      var d3 = a.dokumente.find(function (x) { return x.id === arg.id; }); if (!d3) return null;
      var alt = { fid: d3.fid, vid: d3.vid };
      d3.fid = arg.fid; d3.vid = arg.vid || ''; if (dtLib.TYPEN[arg.typ]) d3.typ = arg.typ; d3.groesse = arg.groesse; d3.geaendert = Date.now();
      speichern(); return alt;
    }
    if (cmd === 'loeschen') {
      var d4 = a.dokumente.find(function (x) { return x.id === arg; }); if (!d4) return null;
      a.dokumente = a.dokumente.filter(function (x) { return x !== d4; });
      delete a.lokal.gemeldet[arg]; delete a.lokal.erledigt[arg]; speichern(); return d4;
    }
    if (cmd === 'kategorie') {
      var k = arg;
      if (k && k.weg) {
        if (dtLib.KATEGORIEN.indexOf(k.id) >= 0) return false;
        a.kategorien = a.kategorien.filter(function (x) { return x.id !== k.id; });
        a.dokumente.forEach(function (d) { if (d.kat === k.id) d.kat = 'sonstiges'; });
      } else {
        var alt2 = a.kategorien.find(function (x) { return x.id === k.id; });
        var n2 = dtLib.kategorieSauber(Object.assign({}, alt2 || { id: 'k' + neueId().slice(0, 10) }, k.name != null ? { name: k.name } : {}, k.sym ? { sym: k.sym } : {}));
        if (!n2 || !n2.name) return false;
        if (alt2) Object.assign(alt2, n2); else if (a.kategorien.length < 40) a.kategorien.push(n2); else return false;
      }
      speichern(); return true;
    }
    if (cmd === 'erledigt') { var d5 = a.dokumente.find(function (x) { return x.id === arg; }); if (!d5) return false; a.lokal.erledigt[arg] = d5.ablauf; speichern(); return true; }
    if (cmd === 'termin') return a.lokal.termine[arg] || '';
    if (cmd === 'terminSetzen') { if (arg.termin) a.lokal.termine[arg.id] = arg.termin; else delete a.lokal.termine[arg.id]; speichern(); return true; }
    if (cmd === 'geplant') return geplant();
    if (cmd === 'alle') return a.dokumente;
    return null;
  }
  return { handle: handle };
})();
