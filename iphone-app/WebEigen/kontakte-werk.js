// Kontakte am iPhone: Befehle wie am Mac (main.js, ipcMain 'kontakte'), Logik aus kontakte-lib.js.
// Swift stellt bereit: __lesen() → JSON-Text oder '' (entschlüsselt), __schreiben(text), __appleLesen() → JSON, __appleSchreiben(JSON) → JSON.
var KT = (function () {
  var kt = null, fehler = false, laeuft = false;
  function laden() {
    if (kt) return kt;
    var roh = __lesen();
    if (roh === null) { fehler = true; kt = ktLib.bereinigen({}); return kt; }
    try { kt = ktLib.bereinigen(roh ? JSON.parse(roh) : {}); } catch (e) { fehler = true; kt = ktLib.bereinigen({}); }
    return kt;
  }
  function sichern() { if (!fehler) __schreiben(JSON.stringify(kt)); }
  var oeffne = '';
  function ansicht() {
    var a = laden(), rest = {};
    for (var k in a) if (k !== 'erinnert') rest[k] = a[k];
    var q = oeffne; oeffne = '';
    return { daten: rest, bald: ktLib.bald(a, new Date(), 8, 60), fehler: fehler, mac: true, iphone: true, laeuft: laeuft, oeffne: q, ar: __ar() };
  }
  // Mit den iPhone-Kontakten abgleichen (gleiche Zusammenführung wie am Mac)
  function appleAbgleich() {
    var a = laden(); if (!a.apple.an || fehler) return { ok: false };
    laeuft = true;
    try {
      var r = JSON.parse(__appleLesen());
      if (!r.ok) { a.apple.fehler = r.error || ''; sichern(); return r; }
      // Notizen liest Apple fremden Apps am iPhone nicht vor: die Lumen-Notiz bleibt
      var perApple = {}; a.kontakte.forEach(function (k) { if (k.apple) perApple[k.apple] = k; });
      r.kontakte.forEach(function (x) { var L = perApple[x.id]; x.notiz = L ? L.notiz : ''; });
      var z = ktLib.appleZusammen(a, r.kontakte), raus = z.raus, stat = z.stat;
      if (a.apple.modus === 'beide' && stat.nachApple) {
        var w = JSON.parse(__appleSchreiben(JSON.stringify(raus)));
        if (!w.ok) { a.apple.fehler = w.error || ''; a.apple.weg = raus.loeschen; sichern(); return w; }
        var jetzt = Date.now();
        raus.neu.concat(raus.aendern).forEach(function (k) {
          if (w.neu && w.neu[k.id]) k.apple = w.neu[k.id];
          if (k.apple) { k.syncT = Math.max(jetzt, k.geaendert); k.appleT = (w.t && w.t[k.id]) || k.appleT || 0; }
        });
        a.apple.weg = [];
        a.apple.fehler = w.fehler ? w.fehler + ' Änderungen liessen sich nicht in die iPhone-Kontakte schreiben.' : '';
      } else a.apple.fehler = '';
      if (stat.fehlen) a.apple.fehler = ktLib.appleFehlen(stat.fehlen);
      a.apple.zuletzt = Date.now(); sichern();
      return { ok: true, stat: stat };
    } finally { laeuft = false; }
  }
  function handle(cmd, arg) {
    var a = laden();
    if (fehler && cmd !== 'ansicht') return { fehler: 'Die Kontakte liessen sich nicht entschlüsseln. Lumen ändert nichts daran.' };
    // Abgleich zwischen Geräten (wie AB.kontakte am Mac): die Verknüpfung mit Apple-Kontakten bleibt je Gerät
    if (cmd === 'abLesen') {
      var a0 = laden(); if (fehler) return { fehler: true };
      return { kontakte: a0.kontakte.map(function (k) { var o = {}; for (var q in k) if (q !== 'apple' && q !== 'appleT' && q !== 'syncT') o[q] = k[q]; return o; }), gruppen: a0.gruppen };
    }
    if (cmd === 'abSchreiben' && arg) {
      var a1 = laden(); if (fehler) return false;
      var gr = (Array.isArray(arg.gruppen) ? arg.gruppen : []).filter(function (x) { return typeof x === 'string'; }).map(function (x) { return x.slice(0, 40); }).slice(0, 20);
      var neu = (Array.isArray(arg.kontakte) ? arg.kontakte : []).slice(0, 5000).map(function (x) { var y = Object.assign({}, x); delete y.apple; return ktLib.kontaktSauber(y, gr.length ? gr : a1.gruppen); }).filter(Boolean);
      var alt = {}; a1.kontakte.forEach(function (k) { alt[k.id] = k; });
      var bleibt = {}; neu.forEach(function (k) { bleibt[k.id] = true; });
      if (a1.apple.an && a1.apple.modus === 'beide') a1.kontakte.forEach(function (k) { if (k.apple && !bleibt[k.id]) a1.apple.weg.push(k.apple); });
      a1.kontakte = neu.map(function (k) { var o = alt[k.id]; if (o && o.apple) { k.apple = o.apple; k.appleT = o.appleT; k.syncT = o.syncT; } return k; });
      if (gr.length) a1.gruppen = gr;
      sichern();
      return { apple: !!(a1.apple.an && a1.apple.modus === 'beide') };
    }
    if (cmd === 'ansicht') return ansicht();
    if (cmd === 'oeffne') { oeffne = String(arg || '').slice(0, 40); return true; }
    if (cmd === 'speichern' && arg && arg.k) {
      var alt = arg.k.id ? a.kontakte.find(function (x) { return x.id === arg.k.id; }) : null;
      var x = ktLib.kontaktSauber(Object.assign({}, alt || {}, arg.k, { id: alt ? alt.id : undefined, apple: alt && alt.apple, appleT: alt && alt.appleT, syncT: alt && alt.syncT, erstellt: alt ? alt.erstellt : Date.now(), geaendert: Date.now() }), a.gruppen);
      if (!x) return { fehler: 'Bitte mindestens einen Namen oder eine Firma eingeben.' };
      if (alt) ['tel', 'mail', 'adr'].forEach(function (f) { x[f].forEach(function (y) { var z = alt[f].find(function (o) { return o.al && (f === 'adr' ? o.strasse === y.strasse : o.w === y.w) && o.a === y.a; }); if (z) y.al = z.al; else delete y.al; }); });
      if (alt) { Object.keys(alt).forEach(function (k) { delete alt[k]; }); Object.assign(alt, x); }
      else { if (a.kontakte.length >= 5000) return { fehler: 'Lumen speichert höchstens 5000 Kontakte.' }; a.kontakte.push(x); }
      sichern(); if (a.apple.an && a.apple.modus === 'beide') appleAbgleich();
      return Object.assign(ansicht(), { id: x.id });
    }
    if (cmd === 'loeschen' && arg) {
      var k = a.kontakte.find(function (x) { return x.id === arg.id; }); if (!k) return ansicht();
      if (k.apple && a.apple.an && a.apple.modus === 'beide') a.apple.weg.push(k.apple);
      a.kontakte = a.kontakte.filter(function (x) { return x !== k; }); sichern();
      if (k.apple && a.apple.an && a.apple.modus === 'beide') appleAbgleich();
      return ansicht();
    }
    if (cmd === 'gruppen' && Array.isArray(arg)) {
      var neu = []; arg.forEach(function (g) { g = String(g || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 40); if (g && neu.indexOf(g) < 0) neu.push(g); });
      neu = neu.slice(0, 20);
      a.kontakte.forEach(function (k) { if (k.gruppe && neu.indexOf(k.gruppe) < 0) k.gruppe = ''; });
      a.gruppen = neu; sichern(); return ansicht();
    }
    if (cmd === 'einstellung' && arg) {
      if (arg.erin) { var e2 = arg.erin; if (typeof e2.an === 'boolean') a.erin.an = e2.an; if (ktLib.ERIN_TAGE.indexOf(e2.tage) >= 0) a.erin.tage = e2.tage; if (/^([01]\d|2[0-3]):[0-5]\d$/.test(e2.zeit || '')) a.erin.zeit = e2.zeit; if (typeof e2.amTag === 'boolean') a.erin.amTag = e2.amTag; if (typeof e2.beten === 'boolean') a.erin.beten = e2.beten; }
      if (typeof arg.namenstage === 'boolean') a.namenstage = arg.namenstage;
      sichern(); return ansicht();
    }
    if (cmd === 'apple' && arg) {
      if (arg.modus === 'holen' || arg.modus === 'beide') a.apple.modus = arg.modus;
      if (typeof arg.an === 'boolean') {
        a.apple.an = arg.an; a.apple.fehler = '';
        if (!arg.an) { a.kontakte.forEach(function (k) { delete k.apple; delete k.appleT; delete k.syncT; }); a.apple.zuletzt = 0; a.apple.weg = []; }
      }
      sichern();
      if (a.apple.an) return Object.assign(ansicht(), { ergebnis: appleAbgleich() });
      return ansicht();
    }
    if (cmd === 'appleJetzt') return Object.assign(ansicht(), { ergebnis: appleAbgleich() });
    if (cmd === 'appleFaellig') { if (a.apple.an && Date.now() - a.apple.zuletzt > 5 * 60000) appleAbgleich(); return true; }
    if (cmd === 'import') {
      var text = typeof (arg && arg.text) === 'string' && arg.text.length <= 30e6 ? arg.text : '';
      var liste = ktLib.vcardLesen(text); if (!liste.length) return { fehler: 'In der Datei sind keine Kontakte.' };
      var st = ktLib.hinzufuegen(a, liste); sichern();
      if (a.apple.an && a.apple.modus === 'beide' && st.neu + st.ergaenzt) appleAbgleich();
      return Object.assign(ansicht(), { importiert: st });
    }
    if (cmd === 'exportText') {
      var ids = Array.isArray(arg && arg.ids) ? arg.ids : null;
      var l = a.kontakte.filter(function (k) { return !ids || ids.indexOf(k.id) >= 0; }); if (!l.length) return null;
      return { name: (l.length === 1 ? ktLib.name(l[0]) : 'Kontakte aus Lumen').replace(/[\/\\:*?"<>|]+/g, ' ') + '.vcf', text: ktLib.vcardSchreiben(l) };
    }
    // Für Kalender, Mail und Mitteilungen
    if (cmd === 'kalender') return fehler ? { geburtstage: [], namenstage: [] } : { geburtstage: ktLib.vorkommen(a, arg.von, arg.bis), namenstage: ktLib.namenstagListe(a) };
    if (cmd === 'adressen') { var out = []; a.kontakte.forEach(function (k) { k.mail.forEach(function (m) { out.push({ n: ktLib.name(k), m: m.w }); }); }); return out.slice(0, 10000); }
    if (cmd === 'geplant') return geplant(a);
    // Abgleich zwischen Geräten (Bereich «kontakte»)
    if (cmd === 'abHolen') return { kontakte: a.kontakte.map(function (k) { var o = Object.assign({}, k); delete o.apple; delete o.appleT; delete o.syncT; return o; }), gruppen: a.gruppen };
    return null;
  }
  // Geburtstags-Erinnerungen der nächsten 40 Tage als geplante Mitteilungen (am Mac prüft ein Takt, am iPhone plant iOS)
  function geplant(a) {
    var e = a.erin, out = []; if (!e.an || fehler) return out;
    var hm = e.zeit.split(':').map(Number), heute = new Date(), beten = e.beten && __ar() !== 'ohne';
    a.kontakte.forEach(function (k) {
      var x = ktLib.naechster(k, new Date(heute.getFullYear(), heute.getMonth(), heute.getDate())); if (!x) return;
      var ziele = []; if (e.amTag) ziele.push(['t', 0]); if (e.tage) ziele.push(['v', e.tage]);
      ziele.forEach(function (z) {
        var wann = new Date(x.datum); wann.setDate(wann.getDate() - z[1]); wann.setHours(hm[0], hm[1], 0, 0);
        if (wann <= heute || wann - heute > 40 * 864e5) return;
        var name = ktLib.name(k), vn = k.vn || name, wird = x.alter ? vn + ' wird ' + x.alter + '. ' : '';
        var title = z[0] === 't' ? 'Heute hat ' + name + ' Geburtstag' : z[1] === 1 ? 'Morgen hat ' + name + ' Geburtstag' : 'In ' + z[1] + ' Tagen hat ' + name + ' Geburtstag';
        var body = z[0] === 't' ? (beten ? wird + 'Denk heute im Gebet an ' + vn + ' und schreib ein paar Zeilen.' : (wird ? wird + 'Schreib ein paar Zeilen.' : 'Schreib ' + vn + ' ein paar Zeilen.')) : wird + 'Vielleicht eine Karte oder ein kleines Geschenk?';
        out.push({ id: k.id + '-' + z[0], kontakt: k.id, zeit: wann.getTime(), title: title, body: body });
      });
    });
    return out.sort(function (p, q) { return p.zeit - q.zeit; }).slice(0, 50);
  }
  return { handle: handle };
})();
