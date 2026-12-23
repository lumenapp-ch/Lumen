// Schwierige Zeiten: nur echte schwere Momente zählen, nicht verdeckte Bilder. node test/schwierige-zeiten.test.js
const assert = require('assert'), fs = require('fs'), path = require('path');
const { profil } = require('../lib/schwierige-zeiten');
const jetzt = new Date('2026-12-23T14:00:00');
const key = n => { const d = new Date(jetzt); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const tage = f => Object.fromEntries(Array.from({ length: 60 }, (_, i) => [key(i), f(i)]).filter(x => x[1]));

for (const art of ['bild', 'text', 'explizit', 'kanal', 'live', 'abend'])
  assert.deepStrictEqual(profil(tage(() => ({ sperren: [{ zeit: '14:10', art }] })), jetzt), { events: 0, slots: [] }, art + ' darf keine schwierige Zeit ergeben');
const notfall = profil(tage(i => i < 3 && { notfall: [{ zeit: '22:15' }] }), jetzt);
assert.deepStrictEqual(notfall.slots, [{ days: [0, 1, 2, 3, 4, 5, 6], from: 22, to: 24, n: 3 }], 'drei Notfälle abends');
assert.strictEqual(profil(tage(i => i < 3 && { sperren: [{ zeit: '23:05', art: 'suche' }] }), jetzt).slots.length, 1, 'unpassende Suchen zählen');
assert.strictEqual(profil(tage(i => i < 3 && { rein: false, fallZeit: '21:40' }), jetzt).events, 3, 'eingetragene Fälle zählen');
assert.strictEqual(profil(tage(i => i === 1 && { sperren: ['22:01', '22:04', '22:09'].map(zeit => ({ zeit, art: 'suche' })), notfall: [{ zeit: '22:10' }] }), jetzt).events, 1, 'mehrere Versuche an einem Abend samt Pause sind ein Moment');
assert.deepStrictEqual(profil(tage(i => (i === 1 || i === 8) && { notfall: [{ zeit: '16:00' }] }), jetzt).slots, [{ days: [2], from: 16, to: 18, n: 2 }], 'zweimal am selben Wochentag');
assert.strictEqual(profil({ '2026-09-01': { notfall: [{ zeit: '10:00' }, { zeit: '10:10' }, { zeit: '10:20' }] } }, jetzt).events, 0, 'älter als 60 Tage zählt nicht');

// Der Fokus-Wächter kürzt seine Minuten in schwierigen Zeiten nicht mehr (Mac/Windows und iPhone)
const lies = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const mac = lies('main.js'), tick = mac.slice(mac.indexOf('function focusTick()'), mac.indexOf('function focusTick()') + 2600);
assert.ok(!/riskNow|Math\.min\(5/.test(tick), 'Mac: keine 5-Minuten-Regel');
assert.ok(!/min\(5, s\.focusMinutes\)|min\(20, s\.focusLongMinutes\)/.test(lies('../iphone-app/Lumen/Guard.swift')), 'iPhone: keine 5-Minuten-Regel');
console.log('Schwierige Zeiten: alles in Ordnung');
