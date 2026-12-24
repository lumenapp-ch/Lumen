// Säulen (ui/saeulen.js): Jeder Tag hat eine Säule und 18 Schritte zur Wahl, in jeder Ausrichtung und in allen vier Sprachen.
const assert = require('assert'), fs = require('fs'), path = require('path');
const S = require('../ui/saeulen.js'), tag = (j, m, t) => new Date(j, m - 1, t, 12);
const UI = path.join(__dirname, '..', 'ui'), W = ['en', 'fr', 'it'].map(l => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'i18n', l + '.json'), 'utf8')));

// Montag bis Sonntag, 21. bis 27.12.2026
const woche = o => Array.from({ length: 7 }, (_, i) => S.fuerTag(tag(2026, 12, 21 + i), o).name);
assert.deepStrictEqual(woche({}), ['Schutz', 'Gewohnheiten', 'Gemeinschaft', 'Gewohnheiten', 'Verzicht', 'Gemeinschaft', 'Glaube']);
assert.strictEqual(woche({ ausrichtung: 'ohne' })[6], 'Mein Warum');

// 18 verschiedene Schritte je Säule, jeder in allen Sprachen; Bilder vorhanden
for (const ausrichtung of ['katholisch', 'christlich', 'ohne']) for (const modus of ['', 'glaube']) {
  assert.strictEqual(S.auswahl(ausrichtung).length, 5);
  for (const s of S.auswahl(ausrichtung)) {
    const l = S.schritte(s, { ausrichtung, modus });
    assert.strictEqual(l.length, 18); assert.strictEqual(new Set(l).size, 18, 'doppelter Schritt: ' + s);
    for (const t of [...l, S.NAME[s], ...S.GRUPPE]) W.forEach((w, i) => assert.ok(w[t], `Übersetzung ${i} fehlt: ${t}`));
    for (const e of ['.jpg', '-klein.jpg']) assert.ok(fs.existsSync(path.join(UI, 'bilder', S.BILD[s][0] + e)), 'Bild fehlt: ' + S.BILD[s][0] + e);
  }
}
// Wer nicht katholisch gewählt hat, bekommt nichts Katholisches; ohne Glauben auch kein Gebet
const alle = o => S.auswahl(o.ausrichtung).flatMap(s => S.schritte(s, o)).join(' ');
assert.ok(!/Rosenkranz|Beichte|Messe|Kreuzzeichen|Schutzengel|Engel des Herrn/.test(alle({ ausrichtung: 'christlich' })));
assert.ok(!/Gott|Bete|Jesus|Kirche|Evangelium|Psalm/.test(alle({ ausrichtung: 'ohne' })));
assert.ok(!/schwere Momente|Notfall/.test(alle({ ausrichtung: 'katholisch', modus: 'glaube' })));

// Derselbe Wochentag bringt 18 Wochen lang jede Woche etwas anderes, und in einer Woche kommt nichts doppelt (auch über Sommerzeit und Jahreswechsel)
for (let i = 0; i < 7; i++) assert.strictEqual(new Set(Array.from({ length: 18 }, (_, w) => S.fuerTag(tag(2026, 12, 21 + i + 7 * w), {}).schritt)).size, 18);
for (let w = 0; w < 60; w++) assert.strictEqual(new Set(Array.from({ length: 7 }, (_, i) => S.fuerTag(tag(2026, 12, 21 + i + 7 * w), {}).schritt)).size, 7);

// Eigene Wahl: anderer Schritt, andere Säule, eigener Text; Unbrauchbares fällt auf den Vorschlag zurück
const d = tag(2026, 12, 23), v = S.fuerTag(d, {});
assert.strictEqual(S.fuerTag(d, {}, { s: 'verzicht', i: 3 }).schritt, S.schritte('verzicht', {})[3]);
assert.deepStrictEqual([S.fuerTag(d, {}, { s: 'schutz', t: 'Eigenes' }).schritt, S.fuerTag(d, {}, { s: 'schutz', t: 'Eigenes' }).eigen], ['Eigenes', true]);
for (const x of [null, { ok: true }, { s: 'x', i: 1 }, { s: 'schutz', i: 18 }, { s: 'schutz', i: -1 }, { s: 'schutz' }, { s: 'warum', i: 0 }]) assert.deepStrictEqual(S.fuerTag(d, {}, x), v);
assert.notStrictEqual(S.fuerTag(d, { ausrichtung: 'ohne' }, { s: 'glaube', i: 0 }).saeule, 'glaube');
console.log('Säulen: alles in Ordnung');
