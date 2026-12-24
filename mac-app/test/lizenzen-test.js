// node mac-app/test/lizenzen-test.js – Lizenzseite vollständig, Karte hält die Regeln von OpenStreetMap ein (Prüfung 21.12.2026)
const assert = require('assert'), fs = require('fs'), path = require('path');
const UI = path.join(__dirname, '..', 'ui'), R = path.join(__dirname, '..', '..');
const lies = f => fs.readFileSync(path.join(UI, f), 'utf8');

// Liste der Programmteile: vorhanden, mit Lizenztext für die wichtigsten Teile
global.window = {};
require(path.join(UI, 'lizenzen-daten.js'));
const P = window.LUMEN_LIZENZ_PAKETE;
assert.ok(P && P.pakete.length > 50, 'lizenzen-daten.js fehlt oder ist leer (node build/lizenzen.mjs)');
for (const n of ['leaflet', 'pdfjs-dist', 'pdf-lib', 'nsfwjs', '@tensorflow/tfjs-core', 'qrcode', 'jsqr', 'tesseract.js', '@ghostery/adblocker', 'electron']) {
  const p = P.pakete.find(x => x[0] === n);
  assert.ok(p, 'fehlt in der Lizenzliste: ' + n);
  assert.ok(p[3] >= 0 && P.texte[p[3]].length > 100, 'ohne Lizenztext: ' + n);
}
// Am iPhone: nichts unter GPL (App Store) und keine reinen Mac-Teile als «beide» markiert
for (const p of P.pakete.filter(x => x[4] === 'beide')) assert.ok(!/GPL/.test(p[2]), 'GPL-Teil am iPhone: ' + p[0]);
assert.ok(!P.pakete.some(x => x[0] === 'electron' && x[4] === 'beide'));

// Schriften: OFL-Text liegt bei
assert.ok(/SIL OPEN FONT LICENSE Version 1\.1/.test(lies('fonts/OFL.txt')));
assert.ok(fs.existsSync(path.join(R, 'website', 'fonts', 'OFL.txt')));

// Bilder: jedes Bild nennt eine Lizenz, die die Lizenzseite versteht
window.LUMEN_BILDER = null;
require(path.join(UI, 'bilder.js'));
for (const g of Object.values(require('../ui/gruss.js').GRUESSE)) assert.ok(window.LUMEN_FESTBILDER[g[2]], 'Festbild ohne Quelle: ' + g[2]);
for (const [k, b] of Object.entries({ ...window.LUMEN_BILDER, ...window.LUMEN_FESTBILDER })) assert.ok(/Pexels|Unsplash|CC BY-SA [34]\.0|CC0|gemeinfrei|Public Domain/.test(b.quelle || ''), 'Bild ohne Lizenz: ' + k);

// Karte: keine Suche beim Tippen (Nominatim verbietet das), kein Esri-Luftbild, Nachweis nach den OSM-Regeln
const karte = lies('karte.js');
assert.ok(!/addEventListener\('input'[^\n]*suche\(/.test(karte), 'Karte sucht schon beim Tippen');
assert.ok(!/arcgis/i.test(karte + lies('karte.html')), 'Esri-Luftbild ist noch drin');
for (const f of ['karte.js', 'beichte.js', 'wetter.js']) assert.ok(/OpenStreetMap-Mitwirkende/.test(lies(f)), 'OSM-Nachweis fehlt in ' + f);
assert.ok(/fixthemap/.test(karte), 'Link «Karte verbessern» fehlt (FOSSGIS)');

// Rechtliches nennt Esri nicht mehr und verweist auf die Lizenzseite
for (const f of [path.join(R, 'DATENSCHUTZ.md'), path.join(R, 'IMPRESSUM.md'), path.join(UI, 'datenschutz.html')]) assert.ok(!/Esri/.test(fs.readFileSync(f, 'utf8')), 'Esri noch in ' + f);
assert.ok(/lizenzen\.html/.test(lies('datenschutz.html')));

// Übersetzungen der neuen Texte
for (const l of ['fr', 'it', 'en']) {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'i18n', l + '.json'), 'utf8'));
  for (const k of ['Lizenzen und Quellen', 'Programmteile von anderen', 'Karte verbessern', 'Text von Wikipedia-Mitwirkenden, Lizenz', 'Alle Lizenzen und Quellen ansehen ›']) assert.ok(d[k], `${l}: ${k}`);
}
console.log('lizenzen ok');
