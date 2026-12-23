// Wiederkehrende Aufgaben: das nächste Datum nach dem Abhaken (lib/aufgaben.js)
const assert = require('assert');
const { naechstes, monatstag } = require('../lib/aufgaben');
const n = (datum, wdh, heute, monatstag) => naechstes({ datum, wdh, monatstag }, heute);

assert.strictEqual(n('2026-12-23', 'taeglich', '2026-12-23'), '2026-12-24');
assert.strictEqual(n('2026-12-18', 'taeglich', '2026-12-23'), '2026-12-24', 'fünf Tage überfällig: einmal abhaken genügt');
assert.strictEqual(n('2026-12-25', 'taeglich', '2026-12-23'), '2026-12-26', 'im Voraus erledigt');
assert.strictEqual(n('2026-12-02', 'woechentlich', '2026-12-23'), '2026-12-30', 'der Wochentag bleibt');
assert.strictEqual(n('2026-12-31', 'woechentlich', '2026-12-31'), '2027-01-07');
assert.strictEqual(n('2027-01-31', 'monatlich', '2027-01-31'), '2027-02-28', 'der Februar fällt nicht aus');
assert.strictEqual(n('2027-02-28', 'monatlich', '2027-02-28', 31), '2027-03-31', 'danach wieder am 31.');
assert.strictEqual(n('2028-01-30', 'monatlich', '2028-01-30'), '2028-02-29');
assert.strictEqual(n('2026-09-15', 'monatlich', '2026-12-23'), '2027-01-15');
assert.strictEqual(n('2027-03-27', 'taeglich', '2027-03-27'), '2027-03-28', 'Zeitumstellung');

const alt = { datum: '2027-02-28', wdh: 'monatlich', monatstag: 31 };
assert.strictEqual(monatstag({ datum: '2027-02-28', wdh: 'monatlich' }, alt), 31, 'nur die Notiz geändert: der 31. bleibt');
assert.strictEqual(monatstag({ datum: '2027-02-14', wdh: 'monatlich' }, alt), 14, 'neues Datum gewählt');
assert.strictEqual(monatstag({ datum: '2027-02-28', wdh: 'taeglich' }, alt), 0);
console.log('ok: wiederkehrende Aufgaben');
