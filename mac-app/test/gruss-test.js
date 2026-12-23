// Festtagsgruss (ui/gruss.js): richtige Tage, passende Fassung je Ausrichtung, Verse wörtlich aus der eingebauten Bibel, einmal je Fest.
const assert = require('assert'), fs = require('fs'), path = require('path');
const ui = path.join(__dirname, '..', 'ui'), G = require('../ui/gruss.js'), D = (y, m, d, h = 10) => new Date(y, m - 1, d, h);
const s = (d, a) => { const f = G.fest(d, a); return f && f.schluessel; };
// Tage: Heiligabend erst ab 16 Uhr, Ostern und Pfingsten mit Montag
assert.strictEqual(s(D(2026, 12, 24, 15)), null); assert.strictEqual(s(D(2026, 12, 24, 16)), '2026-weihnachten'); assert.strictEqual(s(D(2026, 12, 26, 23)), '2026-weihnachten'); assert.strictEqual(s(D(2026, 12, 27, 0)), null);
assert.strictEqual(s(D(2027, 1, 1, 0)), '2027-neujahr'); assert.strictEqual(s(D(2027, 1, 2)), null);
for (const [y, m, t] of [[2026, 11, 29], [2027, 11, 28], [2028, 12, 3], [2033, 11, 27]]) assert.strictEqual(s(D(y, m, t)), y + '-advent');
for (const [y, m, t] of [[2027, 3, 28], [2028, 4, 16], [2029, 4, 1], [2038, 4, 25]]) { assert.strictEqual(s(D(y, m, t)), y + '-ostern'); assert.strictEqual(s(D(y, m, t + 1)), y + '-ostern'); assert.strictEqual(s(D(y, m, t + 49)), y + '-pfingsten'); assert.strictEqual(s(D(y, m, t + 51)), null); }
// Höchstens fünf Grüsse im Jahr
for (const [a, n] of [['katholisch', 5], ['christlich', 5], ['ohne', 4]]) { const k = new Set(); for (let i = 0; i < 365; i++) k.add(s(new Date(2027, 0, 1 + i, 20), a)); k.delete(null); assert.strictEqual(k.size, n, a); }
// «Ohne Konfession»: keine Verse, kein Pfingsten
assert.strictEqual(G.fest(D(2027, 5, 16), 'ohne'), null); for (const g of Object.values(G.OHNE)) { assert.strictEqual(g.length, 5); assert(!/Gott|Christus|gesegnet/i.test(g[0] + g[1])); }
for (const g of [...Object.values(G.GLAUBE), ...Object.values(G.OHNE)]) for (const e of ['.jpg', '-klein.jpg']) assert(fs.existsSync(path.join(ui, 'bilder', g[2] + e)), g[2]);
// Verse stehen wörtlich in der Bibel von Lumen (gekürzt erlaubt, ss statt ß)
const glatt = x => x.toLowerCase().replace(/ß/g, 'ss').replace(/[^\p{L}]+/gu, ' ').trim(), ORT = { advent: [27, 9, 2], weihnachten: [49, 2, 10], neujahr: [4, 6, 24], ostern: [49, 24, 6], pfingsten: [51, 1, 8] };
for (const l of ['de', 'en', 'fr', 'it']) for (const [id, [b, k, v]] of Object.entries(ORT)) {
  const text = l === 'de' ? G.GLAUBE[id][5] : JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'i18n', l + '.json'), 'utf8'))[G.GLAUBE[id][5]];
  const vers = new Map(new Map(JSON.parse(fs.readFileSync(path.join(ui, 'bibel', l === 'de' ? '' : l, b + '.json'), 'utf8'))).get(k)).get(v);
  assert(glatt(vers).includes(glatt(text)), l + ' ' + id + ': ' + text);
}
console.log('alle Tests ok');
