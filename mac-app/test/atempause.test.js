// Atempause: erst ab dem dritten Öffnen, neu laden und Rückkehr innert 10 Minuten zählen nicht (lib/atempause.js). node test/atempause.test.js
const assert = require('assert'), A = require('../lib/atempause');
const G = ['youtube', 'sozial', 'news'], min = 60000;
assert.deepStrictEqual(A.seite('m.youtube.com', G), { k: 'youtube.com', name: 'YouTube' });
assert.strictEqual(A.seite('www.twitter.com', G).k, 'x.com');
for (const h of ['de.wikipedia.org', 'chess.com', 'web.de', 'gmx.ch', 'mail.yahoo.com', 'netflix.com', 'amazon.de', 'kath.ch', '']) assert.strictEqual(A.seite(h, G), null, h);
assert.strictEqual(A.seite('amazon.de', ['shopping']).k, 'amazon.de'); assert.strictEqual(A.seite('beispiel.ch', [], ['www.beispiel.ch']).k, 'beispiel.ch');
let s = A.bereit(null, '2026-12-23'), t = 1e12; const auf = (k = 'youtube.com', z) => A.oeffnen(s, k, t, 3, z);
assert.strictEqual(auf(), 0); t += 2 * min; assert.strictEqual(auf(), 0, 'neu laden zählt nicht'); assert.strictEqual(s.besuche['youtube.com'].n, 1);
for (let i = 0; i < 20; i++) { t += 5 * min; A.da(s, 'youtube.com', t); } assert.strictEqual(auf(), 0, 'nach 100 Minuten Video keine Meldung'); assert.strictEqual(s.besuche['youtube.com'].n, 1);
t += 11 * min; assert.strictEqual(auf(), 0); assert.strictEqual(s.besuche['youtube.com'].n, 2);
t += 11 * min; assert.strictEqual(auf('youtube.com', false), 0, 'Link aus einer Mail zählt nicht'); assert.strictEqual(s.besuche['youtube.com'].n, 2);
t += 11 * min; assert.strictEqual(auf('nau.ch'), 0, 'jede Seite zählt für sich'); assert.strictEqual(auf(), 3, 'drittes Mal: Atempause');
t += min; assert.strictEqual(auf(), 0, 'gleich danach nicht nochmals'); t += 30 * min; assert.strictEqual(auf(), 4);
assert.deepStrictEqual(A.bereit(s, '2026-12-24'), { tag: '2026-12-24', besuche: {} }, 'am nächsten Tag bei null');
console.log('Atempause: alles in Ordnung');
