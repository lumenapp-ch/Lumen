// Misst das Nachschlagen mit echten Antworten von Wikipedia: node bau/netz.js [uebung|probe] [sprachen]
// Fragt höflich (höchstens eine Abfrage je Sekunde, achtet auf Retry-After) und merkt sich Antworten in LUMI_NETZ (Ordner).
const fs = require('fs'), path = require('path'), { createHash } = require('crypto'), { execFile } = require('child_process'), W = path.join(__dirname, '..'), O = process.env.LUMI_NETZ || path.join(require('os').tmpdir(), 'lumi-netz');
const netz = require('../netz.js'), filter = require('../../mac-app/lib/textfilter.js'), suche = require('../../mac-app/lib/suchfilter.js'); fs.mkdirSync(O, { recursive: true });
const ab = f => { const b = fs.readFileSync(path.join(W, 'modell', f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const warte = ms => new Promise(r => setTimeout(r, ms)); let frei = 0;
exports.heikel = (t, istFrage) => !!((istFrage && suche.bad(t)) || filter.bad(t, true));
exports.holen = async u => {
  const f = path.join(O, createHash('md5').update(u).digest('hex') + '.json'); if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f));
  if (process.env.LUMI_NUR_GEMERKT) throw new Error('noch nicht geholt');
  for (let i = 0; i < 20; i++) {
    const jetzt = Date.now(), dran = Math.max(jetzt, frei); frei = dran + 600; await warte(dran - jetzt);
    const r = await new Promise((ja, nein) => execFile('curl', ['-s', '-m', '25', '-A', 'LumenLumi/0.1 (Lumen App; kontakt.lumen@icloud.com)', '-w', '\n%{http_code} %header{retry-after}', u], { maxBuffer: 3e7 }, (e, o) => (e ? nein(e) : ja(o))));
    const k = r.lastIndexOf('\n'), [code, ra] = r.slice(k + 1).split(' ');
    if (code === '200') { fs.writeFileSync(f, r.slice(0, k)); return JSON.parse(r.slice(0, k)); }
    if (code !== '429') throw new Error('Wikipedia ' + code); frei = Math.max(frei, Date.now() + Math.min(60, (+ra || 5) + 1) * 1000);
  }
  throw new Error('Wikipedia 429');
};
if (require.main === module) (async () => {
  // LUMI_ONNX: dasselbe Modell über onnxruntime (@huggingface/transformers), viel schneller zum Messen; sonst modell.js wie auf der Seite
  let vektor;
  if (process.env.LUMI_ONNX) { const { pipeline, env } = require('@huggingface/transformers'); env.localModelPath = process.env.LUMI_ONNX + '/'; env.allowRemoteModels = false; const p = await pipeline('feature-extraction', 'lumi/klein', { dtype: 'q8' }); vektor = async s => (await p(s, { pooling: 'mean', normalize: true })).data; }
  else { const m = require('../modell.js').laden({ plan: JSON.parse(fs.readFileSync(path.join(W, 'modell/modell.json'))), woerterTxt: fs.readFileSync(path.join(W, 'modell/woerter.txt'), 'utf8'), woerterBin: ab('woerter.bin'), schichtenBin: ab('schichten.bin') }); vektor = s => m.vektor(s); }
  let gut = 0; const nur = process.argv[3], satz = require('./fragen.js')['netz_' + (process.argv[2] || 'uebung')].filter(f => !nur || nur.split(',').includes(f[1])), aus = [], merk = {};
  const eine = async ([q, l, soll], i) => {
    const a = netz.angebot(q, exports.heikel); let e = a;
    if (a.art === 'nachschauen') try { e = await netz.nachschauen(q, a, { sprache: l, holen: exports.holen, heikel: exports.heikel, vektor }); } catch (f) { e = { art: 'FEHLER ' + f.message }; }
    const ok = typeof soll === 'string' ? soll.split('|').includes(e.art) : e.art === 'netz' && soll.test(e.text + ' ' + (e.stelle || '')); if (ok) gut++; if (ok && e.art === 'netz') merk[l + ' ' + a.worte.toLowerCase()] = e;
    aus[i] = `${ok ? '  ' : '✗ '}${q}  [${a.worte || a.art}]\n     ${e.art}${e.titel ? ` ${e.p.toFixed(3)} «${e.titel}» ${e.text.slice(0, 110)}${e.stelle ? '\\n        › ' + e.stelle.slice(0, 260) : ''}` : e.beste ? ` ${e.beste.p.toFixed(3)} «${e.beste.titel}»` : ''}`;
  };
  const reihe = satz.map((f, i) => [f, i]); await Promise.all([1, 2, 3].map(async () => { while (reihe.length) await eine(...reihe.shift()); }));
  // --merken: gute Antworten für die Versuchsseite ablegen, die selbst nicht ins Internet darf
  if (process.argv.includes('--merken')) { const f = path.join(W, 'seite/gemerkt.json'), g = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {}; Object.assign(g, merk); fs.writeFileSync(f, JSON.stringify(g, null, 1) + '\n'); }
  console.log(aus.join('\n') + '\n' + gut + ' von ' + satz.length);
})();
