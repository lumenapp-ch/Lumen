// «Dein Haus»: Verzicht gilt sofort, wieder offen erst am nächsten Morgen; ein falscher Tipp lässt sich zehn Minuten lang zurücknehmen.
const assert = require('assert'), D = require('../lib/dienste.js');
const jetzt = new Date(2026, 11, 23, 23, 30).getTime(), min = 60000, insta = 'https://www.instagram.com/direct/inbox/';
let v = D.verzichtSetzen({}, 'instagram', true, jetzt);
assert.ok(D.verzichtet(insta, v, jetzt) && !D.verzichtet('https://www.tiktok.com/', v, jetzt) && !D.verzichtet('https://example.org/', v, jetzt));
assert.deepStrictEqual(D.verzichtSetzen(v, 'instagram', false, jetzt + 5 * min), {}); // vertippt
v = D.verzichtSetzen(v, 'instagram', false, jetzt + 20 * min);
const morgen = new Date(2026, 11, 24, 5).getTime();
assert.strictEqual(v.instagram.bis, morgen);
assert.ok(D.verzichtet(insta, v, morgen - 1) && !D.verzichtet(insta, v, morgen));
assert.strictEqual(D.verzichtSetzen(v, 'instagram', false, jetzt + 25 * min).instagram.bis, morgen); // nochmals tippen verschiebt nichts
assert.deepStrictEqual(D.verzichtSetzen(v, 'instagram', true, jetzt + 25 * min), { instagram: { seit: jetzt } }); // doch weiter verzichten
assert.deepStrictEqual(D.verzichtSetzen(v, '', false, morgen + 1), {}); // abgelaufen: aufgeräumt
assert.deepStrictEqual(D.verzichtSetzen({ x: { seit: 1 }, instagram: 'kaputt' }, 'fremd', true, jetzt), {});
// Nach einem Fall: zwei Wochen weglassen, früher wieder offen erst am nächsten Morgen
v = D.verzichtTage({}, 'tiktok', 14, jetzt); const ende = new Date(2027, 0, 6, 5).getTime();
assert.strictEqual(v.tiktok.bis, ende); assert.ok(D.verzichtet('https://www.tiktok.com/', v, ende - 1) && !D.verzichtet('https://www.tiktok.com/', v, ende));
assert.strictEqual(D.verzichtSetzen(v, 'tiktok', false, jetzt + 20 * min).tiktok.bis, morgen);
assert.deepStrictEqual(D.verzichtTage({ instagram: { seit: 5 } }, 'instagram', 14, jetzt), { instagram: { seit: 5 } }); // ohne Ende bleibt ohne Ende
assert.deepStrictEqual(D.verzichtTage({}, 'fremd', 14, jetzt), {});
for (const k of D.VERZICHT) assert.ok(D.DIENSTE.some(d => d.id === k));
console.log('Dein Haus: alles in Ordnung');

// 90 Tage: jeder Tag hat eine Säule, ohne Glauben steht nirgends Gebet oder Vergebung
{
  const S = require('../ui/saeulen.js'), a = require('assert'), P = require('../ui/programme.json').reinheit;
  for (let n = 1; n <= 90; n++) for (const x of ['katholisch', 'christlich', 'ohne']) { const w = S.weg(n, x); a.ok(w && w.name && w.schritt && w.bild, n + x); a.strictEqual(P.wochen[w.woche - 1][0], (w.woche - 1) * 7 + 1); if (x === 'ohne') a.ok(!/Gebet|Vergebung|Glaube/.test(w.name + w.schritt), w.schritt); }
  a.strictEqual(S.weg(91), null); a.strictEqual(S.weg(0), null);
  console.log('90 Tage und Säulen: ok');
}
