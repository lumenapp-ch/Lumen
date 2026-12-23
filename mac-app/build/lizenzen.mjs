// Lizenzen der Programmteile von anderen: schreibt ui/lizenzen-daten.js für die Seite «Lizenzen und Quellen».
// MIT-, BSD-, Apache- und ähnliche Lizenzen verlangen, dass ihr Text mit dem Programm mitkommt. Beim Zusammenpacken
// (esbuild, minify) gehen die Hinweise in den Dateien oft verloren, darum stehen sie hier gesammelt.
// Welche Pakete wirklich in Lumen landen, sagt esbuild selbst (metafile), dazu die Ordner, die fertig kopiert werden.
// Aufruf: node build/lizenzen.mjs   (nach npm ci; für die KI-Hilfe auch npm ci in ki-motor/, sonst fehlt sie in der Liste)
import * as esbuild from 'esbuild';
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IOS = path.resolve(APP, '../iphone-app');

// Gebündelte Skripte: Einstieg, Plattform, wo es läuft (beide = Mac und iPhone)
const BUENDEL = [
  ['build/classifier-src.js', 'browser', 'beide'], // Bilderkennung (das iPhone hat eine eigene Fassung mit denselben Paketen)
  ['build/pdfwerk-src.js', 'browser', 'beide'],
  ['build/qr-src.js', 'browser', 'beide'],
  ['build/pw-src.js', 'browser', 'beide'],
  ['build/content-preload-src.js', 'browser', 'mac'],
  ['build/diktat-src.js', 'browser', 'mac'],
  ['build/mail-src.js', 'node', 'mac'],
  ['build/werbeblocker-src.js', 'node', 'mac']
];
// Fertig kopierte Pakete (nicht gebündelt)
const KOPIERT = [
  ['pdfjs-dist', 'beide'], ['leaflet', 'beide'],
  ['onnxruntime-web', 'mac'], ['tesseract.js', 'mac'], ['tesseract.js-core', 'mac'],
  ['@tesseract.js-data/deu', 'mac'], ['@tesseract.js-data/eng', 'mac'], ['@tesseract.js-data/fra', 'mac'], ['@tesseract.js-data/ita', 'mac'],
  ['electron', 'mac']
];

const NM = path.join(APP, 'node_modules');
const pakete = new Map(); // Ordner -> { name, version, lizenz, wo }
const wo = (alt, neu) => (alt === 'beide' || neu === 'beide') ? 'beide' : neu;
function paketOrdner(datei) {
  const teile = datei.split(path.sep), i = teile.lastIndexOf('node_modules');
  if (i < 0) return null;
  const n = teile[i + 1].startsWith('@') ? 2 : 1;
  return teile.slice(0, i + 1 + n).join(path.sep);
}
function merke(ordner, w) {
  const pj = path.join(ordner, 'package.json');
  if (!fs.existsSync(pj)) return;
  const p = JSON.parse(fs.readFileSync(pj, 'utf8'));
  if (!p.name || p.private) return;
  const alt = pakete.get(ordner);
  let lizenz = p.license || (p.licenses && p.licenses.map(l => l.type || l).join(' OR ')) || '';
  if (typeof lizenz === 'object') lizenz = lizenz.type || '';
  pakete.set(ordner, { name: p.name, version: p.version || '', lizenz, wo: alt ? wo(alt.wo, w) : w });
}

for (const [ein, platform, w] of BUENDEL) {
  const r = await esbuild.build({
    entryPoints: [path.join(APP, ein)], bundle: true, write: false, metafile: true, platform, logLevel: 'silent',
    nodePaths: [NM], external: ['electron'], loader: { '.css': 'text' },
    alias: ein.includes('pw-src') && fs.existsSync(IOS + '/Werkzeuge/passwort-bruecke.js') ? { electron: IOS + '/Werkzeuge/passwort-bruecke.js' } : {},
    define: { 'process.env.NODE_ENV': '"production"' }
  });
  for (const datei of Object.keys(r.metafile.inputs)) {
    const o = paketOrdner(path.resolve(APP, datei));
    if (o) merke(o, w);
  }
}
for (const [name, w] of KOPIERT) merke(path.join(NM, name), w);
// KI-Hilfe (nur Mac mit Apple-Chip): node-llama-cpp und alles, was es mitbringt
const KI = path.join(APP, 'ki-motor', 'node_modules');
if (fs.existsSync(KI)) {
  const lock = JSON.parse(fs.readFileSync(path.join(APP, 'ki-motor', 'package-lock.json'), 'utf8'));
  for (const [k, v] of Object.entries(lock.packages || {})) {
    if (!k || v.dev || v.optional) continue;
    merke(path.join(APP, 'ki-motor', k), 'mac');
  }
  merke(path.join(KI, '@node-llama-cpp', 'mac-arm64-metal'), 'mac');
} else console.warn('Hinweis: ki-motor/node_modules fehlt, die KI-Hilfe fehlt in der Liste (npm ci in ki-motor/).');

// Lizenztext je Paket (LICENSE, LICENCE, COPYING, NOTICE …); gleiche Texte nur einmal speichern
const texte = [], textNr = new Map();
function lizenzText(ordner) {
  const dateien = fs.readdirSync(ordner).filter(f => /^(licen[cs]e|copying|notice)(\.|-|$)/i.test(f)).sort();
  let t = dateien.map(f => fs.readFileSync(path.join(ordner, f), 'utf8').trim()).filter(Boolean).join('\n\n');
  if (!t) { // manche Pakete haben die Lizenz nur in der README
    const rm = fs.readdirSync(ordner).find(f => /^readme/i.test(f));
    if (rm) { const m = /\n#+\s*licen[cs]e\s*\n([\s\S]*?)(\n#+\s|$)/i.exec(fs.readFileSync(path.join(ordner, rm), 'utf8')); if (m) t = m[1].trim(); }
  }
  if (!t) t = ersatzText(ordner);
  return t.replace(/\r\n/g, '\n');
}
// Pakete ohne eigene Lizenzdatei: Standardtext der genannten Lizenz (Apache 2.0 aus einem anderen Paket, MIT mit dem Urheber aus package.json)
let apacheText = null;
function ersatzText(ordner) {
  const p = JSON.parse(fs.readFileSync(path.join(ordner, 'package.json'), 'utf8'));
  const l = String(p.license || '');
  if (/Apache-2\.0/.test(l)) {
    if (apacheText === null) {
      apacheText = '';
      for (const kand of ['tesseract.js', 'tesseract.js-core', 'onnxruntime-web', 'jsqr', 'pdfjs-dist']) {
        const d = path.join(NM, kand); if (!fs.existsSync(d)) continue;
        const f = fs.readdirSync(d).find(x => /^licen[cs]e/i.test(x));
        const t = f ? fs.readFileSync(path.join(d, f), 'utf8') : '';
        if (/Apache License\s+Version 2\.0/.test(t)) { apacheText = t.trim(); break; }
      }
    }
    return apacheText;
  }
  if (/^MIT$/.test(l)) {
    const wer = typeof p.author === 'string' ? p.author : (p.author && p.author.name) || p.name + ' contributors';
    return `MIT License\n\nCopyright (c) ${wer}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;
  }
  return '';
}
const liste = [];
for (const [ordner, p] of [...pakete].sort((a, b) => a[1].name.localeCompare(b[1].name))) {
  const t = lizenzText(ordner);
  let nr = -1;
  if (t) {
    const h = crypto.createHash('sha1').update(t).digest('hex');
    if (!textNr.has(h)) { textNr.set(h, texte.length); texte.push(t); }
    nr = textNr.get(h);
  }
  if (liste.some(x => x[0] === p.name && x[1] === p.version)) continue;
  liste.push([p.name, p.version, p.lizenz, nr, p.wo]);
}
// Bildmodell von Lumen (ui/bild-modell.bin): kein npm-Paket, Lizenz liegt in build/bildmodell/
texte.push(fs.readFileSync(path.join(APP, 'build', 'bildmodell', 'LICENSE'), 'utf8').trim());
liste.push(['TinyCLIP', 'ViT-40M-32', 'MIT', texte.length - 1, 'beide']);
const ohne = liste.filter(x => x[3] < 0).map(x => x[0]);
if (ohne.length) console.warn('Ohne Lizenztext (nur Name der Lizenz):', ohne.join(', '));
const kopf = '// Erzeugt mit build/lizenzen.mjs. Nicht von Hand ändern.\n';
fs.writeFileSync(path.join(APP, 'ui', 'lizenzen-daten.js'),
  kopf + 'window.LUMEN_LIZENZ_PAKETE = ' + JSON.stringify({ pakete: liste, texte }) + ';\n');
console.log(`ok: ${liste.length} Pakete, ${texte.length} verschiedene Lizenztexte`);
