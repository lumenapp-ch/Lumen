// node mac-app/test/hintergrund-test.js – «Wechselt von selbst» und eigenes Foto: Regeln in ui/hintergrund.js (22.12.2026)
process.env.TZ = 'Europe/Zurich';
const assert = require('assert'), fs = require('fs'), path = require('path');
const UI = path.join(__dirname, '..', 'ui');
global.window = {};
require(path.join(UI, 'bilder.js'));
const B = window.LUMEN_BILDER; delete global.window;
const H = require(path.join(UI, 'hintergrund.js'));
const liste = JSON.parse(fs.readFileSync(path.join(UI, 'bilder', 'liste.json'), 'utf8'));
const um = (t, l = {}) => H.wechsel(new Date(t), l, B);

// Zwei Jahre lang, zu jeder Tageszeit, in allen Ausrichtungen: jedes Bild gibt es, und es wiederholt sich nicht am nächsten Tag
for (const ausrichtung of ['katholisch', 'christlich', 'ohne']) for (const h of [7, 12, 23]) {
  let vor = '';
  for (let i = 0; i < 730; i++) {
    const r = H.wechsel(new Date(2027, 0, 1 + i, h), { ausrichtung }, B);
    assert.ok(liste.includes(r.id) && fs.existsSync(path.join(UI, 'bilder', r.id + '.jpg')) && fs.existsSync(path.join(UI, 'bilder', r.id + '-klein.jpg')), 'Bild fehlt: ' + r.id);
    if (!r.name) assert.notStrictEqual(r.id, vor, `zweimal ${r.id} (${ausrichtung}, Tag ${i}, ${h} Uhr)`);
    if (ausrichtung === 'ohne') assert.ok(!/^kunst|krippe|kreuz|verkuendigung|kirchenbaenke/.test(r.id), 'religiöses Bild ohne Konfession: ' + r.id);
    vor = r.id;
  }
}
// Feste
assert.strictEqual(um('2026-12-24T10:00').id, 'kirche-krippe');
assert.strictEqual(um('2026-12-24T10:00', { ausrichtung: 'ohne' }).id, 'winter-rote-christbaumkugel');
assert.strictEqual(um('2027-03-28T12:00').name, 'Ostern');
assert.strictEqual(um('2027-03-26T12:00').name, 'Karfreitag');
assert.strictEqual(um('2027-05-16T12:00').name, 'Pfingsten');
// Nach Mitternacht gilt noch das Nachtbild des Abends
assert.strictEqual(um('2027-06-11T01:00').id, um('2027-06-10T23:00').id);
// Eigene Themen, auch unbekannte aus einem neueren Lumen
assert.strictEqual(B[um('2027-07-10T12:00', { bildThemen: ['blumen'] }).id].thema, 'blumen');
assert.ok(liste.includes(um('2027-07-10T12:00', { bildThemen: ['gibtesnicht'] }).id));

// Welches Bild gilt?
const d = new Date('2027-07-10T12:00');
assert.deepStrictEqual(H.jetzt(d, { bild: '' }, B), { id: '', name: '' });
assert.strictEqual(H.jetzt(d, { bild: 'berge-fuji' }, B).id, 'berge-fuji');            // bestehende Wahl ohne «bildArt»
assert.strictEqual(H.jetzt(d, { bild: 'berge-fuji', bildArt: 'eigen', eigenesFoto: '' }, B).id, 'berge-fuji'); // Foto liegt auf einem anderen Gerät
const eigen = H.jetzt(d, { bildArt: 'eigen', eigenesFoto: '/__eigen/1.jpg', eigenesMass: [44, 40] }, B);
assert.ok(H.kopf('', false, eigen.eigen).includes('url("/__eigen/1.jpg") center 40%/cover'));
for (const id of liste) assert.ok(H.kopf(id).includes(`bilder/${id}.jpg`));

// Das Foto bleibt auf dem Gerät: nicht im Abgleich, nicht in der Umzugsdatei
const main = fs.readFileSync(path.join(UI, '..', 'main.js'), 'utf8');
assert.ok(/lesen\(\) \{ const \{ eigenMass, \.\.\.l \} = lookLoad\(\); return l; \}/.test(main));
assert.ok(!/hintergrund-eigen/.test(fs.readFileSync(path.join(UI, '..', 'lib', 'umzug.js'), 'utf8')));
console.log('Hintergrundbilder ok');
