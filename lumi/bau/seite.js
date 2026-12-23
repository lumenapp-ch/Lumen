// Legt die Versuchsseite fertig in einen Ordner: node bau/seite.js <Ordner>
const fs = require('fs'), path = require('path'), vm = require('vm'), W = path.join(__dirname, '..'), UI = path.join(W, '../mac-app/ui'), Z = process.argv[2];
const c = vm.createContext({}); c.window = c.self = c;
vm.runInContext(fs.readFileSync(path.join(UI, 'anlaufstellen-daten.js'), 'utf8'), c); vm.runInContext(fs.readFileSync(path.join(W, 'seite/worte.js'), 'utf8'), c);
for (const [l, k] of Object.entries(c.LUMI_KRISE)) { const e = c.LUMEN_ANLAUF.krise[l]; if (e.tel !== k.tel || e.not !== k.not.join(' oder ')) throw new Error('Krisentelefon ' + l + ' stimmt nicht mit anlaufstellen-daten.js überein'); }
const form = (a, p = '') => Object.entries(a).map(([k, v]) => p + k + (v && typeof v === 'object' ? form(v, p + k + '.') : ':' + ((String(v).match(/\{\w+\}/g) || []).sort().join('')))).join('|');
const soll = form(c.LUMI_WORTE.de); for (const l of ['en', 'fr', 'it']) if (form(c.LUMI_WORTE[l]) !== soll) throw new Error('worte.js: ' + l + ' hat andere Einträge als de');
fs.mkdirSync(Z, { recursive: true });
const D = { ...Object.fromEntries(['index.html', 'seite.js', 'arbeiter.js', 'worte.js'].map(f => [f, path.join(W, 'seite', f)])), 'kern.js': path.join(W, 'kern.js'), 'modell.js': path.join(W, 'modell.js'), 'netz.js': path.join(W, 'netz.js'), 'gemerkt.json': path.join(W, 'seite/gemerkt.json') };
for (const f of ['assistent-kern.js', 'assistent-sprachen.js', 'rechnen-kern.js']) D[f] = path.join(UI, f);
for (const f of ['modell.json', 'woerter.txt']) D[f] = path.join(W, 'modell', f);
for (const l of ['de', 'en', 'fr', 'it']) D[`texte-${l}.json`] = path.join(W, 'texte', l + '.json');
D['not.json'] = path.join(W, 'texte/not.json'); D['schrift-titel.woff2'] = path.join(UI, 'fonts/lumen-schrift-normal.woff2'); D['schrift-text.woff2'] = path.join(UI, 'fonts/source-sans-3-latin-wght-normal.woff2');
for (const [n, q] of Object.entries(D)) fs.copyFileSync(q, path.join(Z, n));
for (const f of ['woerter', 'schichten']) fs.writeFileSync(path.join(Z, f + '-zahlen.txt'), fs.readFileSync(path.join(W, 'modell', f + '.bin')).toString('base64'));
// Der Inhaltsfilter von Lumen, so verpackt, dass er im Browser läuft
const fil = f => '(() => { const module = { exports: {} }, exports = module.exports;\n' + fs.readFileSync(path.join(W, '../mac-app/lib', f), 'utf8') + '\nreturn module.exports; })()';
fs.writeFileSync(path.join(Z, 'filter.js'), 'self.lumiFilter = { text: ' + fil('textfilter.js') + ', suche: ' + fil('suchfilter.js') + ' };\n');
console.log(Object.keys(D).length + 3 + ' Dateien in ' + Z);
