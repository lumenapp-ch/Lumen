// «Zuerst verstehen»: gleicher Aufbau in vier Sprachen, Bibelstellen wortgleich mit den Bibel-Dateien. Aufruf: node test/verstehen-inhalt-test.js
const assert = require('assert'), fs = require('fs'), path = require('path');
const UI = path.join(__dirname, '..', 'ui');
const lade = l => { global.window = {}; require(path.join(UI, `verstehen${l}.js`)); return window.LUMEN_VERSTEHEN; };
const gleich = s => s.toLowerCase().replace(/[^\p{L}]+/gu, ' ').trim();
const bibel = l => { const d = path.join(UI, 'bibel', l), t = {}; for (const [n, f] of [['Spr', 22], ['Joh', 50], ['Röm', 52], ['1 Kor', 53], ['2 Kor', 54]]) t[n] = JSON.parse(fs.readFileSync(path.join(d, f + '.json'), 'utf8')); return t; };
const vers = (x, k, v) => { const s = JSON.stringify(x); let r = null; (function lauf(y, p) { if (!Array.isArray(y)) { if (y && typeof y === 'object') for (const z of Object.values(y)) lauf(z, p); return; } if (typeof y[0] === 'number' && typeof y[1] === 'string') { if (y[0] === v && p === k) r = y[1]; return; } if (typeof y[0] === 'number' && Array.isArray(y[1])) return y[1].forEach(z => lauf(z, y[0])); y.forEach(z => lauf(z, p)); })(x, 0); assert(r, `Vers ${k},${v} fehlt (${s.slice(0, 80)})`); return r; };
const de = lade(''), marken = s => (s.match(/<[a-z0-9]+|\{\d\}/g) || []).join();
function vergleich(a, b, wo) {
  assert.strictEqual(typeof b, typeof a, wo);
  if (typeof a === 'string') { assert(b.trim(), wo); return assert.strictEqual(marken(b), marken(a), wo); }
  if (typeof a === 'object') { assert.deepStrictEqual(Object.keys(b), Object.keys(a), wo); for (const k in a) vergleich(a[k], b[k], wo + '.' + k); }
}
for (const l of ['', '.en', '.fr', '.it']) {
  const V = l ? lade(l) : de, B = bibel(l.slice(1));
  vergleich(de, V, l || '.de');
  const h7 = [...V.kap[6].h.matchAll(/<blockquote>(.*?)<cite>/g)].map(m => m[1]);
  for (const [text, b, k, v] of [[V.kap[0].b[0], 'Joh', 8, 36], [V.kap[5].b[0], 'Röm', 12, 2], [h7[0], '1 Kor', 6, 19], [h7[2], '2 Kor', 12, 9], [h7[3], 'Spr', 24, 16]])
    assert(gleich(vers(B[b], k, v)).includes(gleich(text)), `${l || '.de'} ${b} ${k},${v}: ${text}`);
  const schritte = V.tag.zeiten.flatMap(z => z.s);
  assert.strictEqual(new Set(schritte).size, 15); assert(schritte.every(s => !s.includes('\n')));
  for (const k of [...V.kap, V.tag]) assert(fs.existsSync(path.join(UI, 'bilder', k.bild + '.jpg')) && fs.existsSync(path.join(UI, 'bilder', k.bild + '-klein.jpg')), k.bild);
}
console.log('Zuerst verstehen, Inhalt: ok');
