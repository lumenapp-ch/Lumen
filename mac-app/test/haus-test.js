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
for (const k of D.VERZICHT) assert.ok(D.DIENSTE.some(d => d.id === k));
console.log('Dein Haus: alles in Ordnung');
