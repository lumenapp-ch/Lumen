// Erzeugt lib/textfilter.js (Textprüfung für Mails, PDFs, Dokumente und lib/nachpruefung.js) aus den Wortlisten der
// Seitenprüfung in chrome-erweiterung/src/content.js, damit beide gleich urteilen. Nach jeder Änderung dort laufen lassen:
//   node mac-app/build/textfilter-erzeugen.js      (test/inhaltsfilter-test.js prüft, dass beide übereinstimmen)
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../chrome-erweiterung/src/content.js'), 'utf8');
const a = src.indexOf('  const B = '), b = src.indexOf('  // SEITENURTEIL-ENDE');
if (a < 0 || b < 0) throw new Error('Wortlisten in content.js nicht gefunden');
const teil = src.slice(a, b).split('\n').map(z => z.replace(/^  /, '')).join('\n').replace("require('./seitenmodell.js')", 'SEITENMODELL');
const modell = fs.readFileSync(path.join(__dirname, '../../chrome-erweiterung/src/seitenmodell.js'), 'utf8');
const out = `// Textprüfung für Mails, PDFs und Dokumente: ERZEUGT aus chrome-erweiterung/src/content.js (build/textfilter-erzeugen.js), nicht von Hand ändern
'use strict';
const shopPage = false;
const SEITENMODELL = (() => { const module = { exports: {} };
${modell}return module.exports; })();
${teil}
function bad(text, strict) { const t = String(text || '').slice(0, 100000); return kiDienst('', t) || (topicVerdict(scoreText(kiSauber(t, t, 2)), strict) && !inhaltHarmlos('', t)); }
module.exports = { bad, scoreText, seitenUrteil, wortUrteil, hartArten, seitenWert: SEITENMODELL.seitenWert };
`;
const ziel = path.join(__dirname, '../lib/textfilter.js');
if (process.argv[2] === '--pruefen') { if (fs.readFileSync(ziel, 'utf8') !== out) { console.error('lib/textfilter.js ist nicht aktuell: node mac-app/build/textfilter-erzeugen.js'); process.exit(1); } }
else fs.writeFileSync(ziel, out);
