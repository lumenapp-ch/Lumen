// Baut begleiter/kurs-sprachen.js: die Kurstexte «Gemeinsam unterwegs» (kurs-daten.js) in fr/it/en für die Begleiter-Web-App.
// Quelle der Übersetzungen ist das Wörterbuch von Lumen (mac-app/i18n/*.json); in Lumen selbst gilt dieses direkt.
// Aufruf: node mac-app/build/begleiter-kurs-sprachen.js   (test/begleiten-test.js prüft, dass die Datei aktuell ist)
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const UI = path.join(__dirname, '..', 'ui');
const ZIEL = path.join(__dirname, '..', '..', 'begleiter', 'kurs-sprachen.js');

function texte() {
  const w = {}; vm.runInNewContext(fs.readFileSync(path.join(UI, 'kurs-daten.js'), 'utf8'), { window: w });
  const K = w.LUMEN_KURS, s = new Set();
  const add = x => { if (typeof x === 'string' && x.trim()) s.add(x.trim()); };
  add(K.titel); K.etappen.forEach(add); K.checkin.vp.forEach(add);
  add(K.null.t); add(K.null.kurz); K.null.p.forEach(add); K.null.regeln.forEach(add);
  for (const l of K.lektionen) {
    ['t', 'kurz', 'ut', 'u', 'tip', 'sens'].forEach(k => add(l[k]));
    ['p', 'vp', 'vpv', 'hilft', 'nicht'].forEach(k => (l[k] || []).forEach(add));
    if (l.z) { add(l.z.t); add(l.z.an); l.z.p.forEach(add); l.z.vp.forEach(add); }
  }
  return [...s];
}

function inhalt() {
  const liste = texte(), D = {};
  for (const l of ['fr', 'it', 'en']) {
    const T = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'i18n', l + '.json'), 'utf8'));
    D[l] = {};
    for (const k of liste) if (T[k]) D[l][k] = T[k];
  }
  return '// Erzeugt von mac-app/build/begleiter-kurs-sprachen.js aus dem Wörterbuch von Lumen. Nicht von Hand ändern.\n' +
    '// Kurstexte «Gemeinsam unterwegs» in fr/it/en; ergänzt das Wörterbuch aus sprachen.js (muss davor geladen sein).\n' +
    '(function (g) {\n  const D = ' + JSON.stringify(D, null, 1) + ';\n' +
    '  if (typeof document === \'undefined\') return;\n' +
    '  g.LUMEN_T = Object.assign({}, g.LUMEN_T || {}, D[g.LUMEN_LANG] || {});\n})(self);\n';
}
module.exports = { inhalt, texte, ZIEL };
if (require.main === module) {
  fs.writeFileSync(ZIEL, inhalt());
  console.log('begleiter/kurs-sprachen.js geschrieben');
}
