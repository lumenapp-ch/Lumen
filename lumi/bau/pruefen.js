// Misst Lumi: node bau/pruefen.js uebung|probe [sprachen]. Rechnet mit demselben Modell und Kern wie die Seite.
const fs = require('fs'), path = require('path'), W = path.join(__dirname, '..');
const kern = require('../kern.js'), { verstehen } = require('../../mac-app/ui/assistent-kern.js'), satz = require('./fragen.js')[process.argv[2] || 'uebung'], nur = process.argv[3];
const ab = f => { const b = fs.readFileSync(path.join(W, 'modell', f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const modell = require('../modell.js').laden({ plan: JSON.parse(ab('modell.json') && fs.readFileSync(path.join(W, 'modell/modell.json'))), woerterTxt: fs.readFileSync(path.join(W, 'modell/woerter.txt'), 'utf8'), woerterBin: ab('woerter.bin'), schichtenBin: ab('schichten.bin') });
const EIGEN = /mietvertrag|passport|zahnarzt|ferien|contrat de bail/i, V = {};
const sinn = kern.notsinn(JSON.parse(fs.readFileSync(path.join(W, 'texte/not.json'))));
(async () => {
  let gut = 0, alle = 0; const S = {};
  for (const [q, l, soll] of satz) {
    if (nur && !nur.split(',').includes(l)) continue;
    if (!S[l]) { const d = JSON.parse(fs.readFileSync(path.join(W, 'texte', l + '.json'))); S[l] = { suchen: kern.sucher(d), seiten: d.seiten }; }
    const a = await kern.antworten(q, { sprache: l, ...S[l], verstehen, not: sinn, vektor: s => modell.vektor(s), eigenes: t => (EIGEN.test(t) ? [{ titel: t }] : []) });
    const ok = typeof soll === 'string' ? soll.split('|').includes(a.art) : (a.art === 'text' && soll.test(a.treffer.d.titel)) || (a.art === 'vielleicht' && a.treffer.some(x => soll.test(x.d.titel)));
    alle++; if (ok) gut++; const o = a.treffer && (a.treffer.d ? a.treffer : a.treffer[0]) || a.beste;
    const info = o ? `${o.s.toFixed(3)} cos ${o.cos.toFixed(3)} ti ${o.ti.toFixed(2)} «${o.d.titel}»` : a.b ? a.b.art + ' ' + (a.b.seite || '') : a.seite ? a.seite.k : a.was || '';
    if (!ok || process.argv.includes('--alles')) console.log(ok ? '  ' : '✗ ', a.art.padEnd(10), q, '→', info);
  }
  console.log(gut + ' von ' + alle);
})();
