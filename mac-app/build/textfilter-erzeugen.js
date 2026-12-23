// Erzeugt lib/textfilter.js (Textprüfung für Mails, PDFs und Dokumente im Hauptprozess) aus den Wortlisten der
// Seitenprüfung in chrome-erweiterung/src/content.js, damit beide gleich urteilen. Nach jeder Änderung dort laufen lassen:
//   node mac-app/build/textfilter-erzeugen.js      (test/inhaltsfilter-test.js prüft, dass beide übereinstimmen)
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../chrome-erweiterung/src/content.js'), 'utf8');
const a = src.indexOf('  const B = '), b = src.indexOf('  // Urteil über eine ganze Seite');
if (a < 0 || b < 0) throw new Error('Wortlisten in content.js nicht gefunden');
const teil = src.slice(a, b).split('\n').map(z => z.replace(/^  /, '')).join('\n');
const out = `// Textprüfung für Mails, PDFs und Dokumente: ERZEUGT aus chrome-erweiterung/src/content.js (build/textfilter-erzeugen.js), nicht von Hand ändern
'use strict';
const shopPage = false;
${teil}
function bad(text, strict) { const t = String(text || '').slice(0, 100000); return kiDienst('', t) || topicVerdict(scoreText(kiSauber(t, t, 2)), strict); }
module.exports = { bad, scoreText };
`;
const ziel = path.join(__dirname, '../lib/textfilter.js');
if (process.argv[2] === '--pruefen') { if (fs.readFileSync(ziel, 'utf8') !== out) { console.error('lib/textfilter.js ist nicht aktuell: node mac-app/build/textfilter-erzeugen.js'); process.exit(1); } }
else fs.writeFileSync(ziel, out);
