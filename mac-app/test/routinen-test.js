// «Meine Routinen»: Regeln (lib/routinen.js), Texte in vier Sprachen mit gleichem Aufbau, Bilder und Quellen vorhanden.
const assert = require('assert'), fs = require('fs'), path = require('path');
const R = require('../lib/routinen'), UI = path.join(__dirname, '..', 'ui');

// Regeln
const abend = { a: ' Nach dem  Abwasch ', s: ['Handy im Gang laden', 'Lesen', 'Lesen', 'Gebet', 'Zu viel'], k: 'Lesen', an: true };
let x = R.befehl(undefined, undefined, 'setzen', { z: 'abend', ...abend });
assert.deepStrictEqual(x.config, { abend: { a: 'Nach dem Abwasch', s: ['Handy im Gang laden', 'Lesen', 'Gebet'], k: 'Lesen', an: true } });
const r = x.config;
assert.strictEqual(R.befehl(r, null, 'stand').config, undefined, 'nur lesen speichert nichts');
assert.strictEqual(R.befehl(r, null, 'setzen', { z: 'nacht', ...abend }).config, undefined, 'unbekannte Tageszeit');
assert.strictEqual(R.befehl(r, null, 'setzen', { z: 'morgen', a: 'x', s: [] }).config, undefined, 'ohne Schritt keine Routine');
x = R.befehl(r, null, 'tun', { z: 'abend', x: 'Lesen', an: true }); assert.deepStrictEqual(x.tag, { abend: { t: ['Lesen'], k: false } }); assert.ok(!x.config);
assert.deepStrictEqual(R.befehl(r, x.tag, 'tun', { z: 'abend', x: 'Lesen', an: false }).tag.abend.t, []);
assert.ok(!R.befehl(r, null, 'tun', { z: 'abend', x: 'Fremd', an: true }).tag, 'nur eigene Schritte');
assert.strictEqual(R.befehl(r, null, 'klein', { z: 'abend', an: true }).tag.abend.k, true);
assert.strictEqual(R.befehl(r, null, 'an', { z: 'abend', an: false }).config.abend.an, false);
assert.deepStrictEqual(R.befehl(r, x.tag, 'weg', { z: 'abend' }).config, {});
assert.deepStrictEqual(R.heute({ abend: { t: ['Lesen', 'Alt'] } }, r).abend.t, ['Lesen'], 'gelöschte Schritte fallen weg');
assert.deepStrictEqual(R.sauber({ abend: 'kaputt', morgen: { a: 1, s: 'x' } }), {});
assert.strictEqual(R.schwer([{ from: 6, n: 2 }, { from: 22, n: 5 }]), 'abend'); assert.strictEqual(R.schwer([{ from: 12, n: 9 }]), ''); assert.strictEqual(R.schwer(null), '');

// Texte
const laden = l => { global.window = {}; const p = path.join(UI, `routinen-texte${l}.js`); delete require.cache[p]; require(p); return window.LUMEN_ROUTINEN; };
const pfade = (o, k = '') => o && typeof o === 'object' ? Object.keys(o).flatMap(i => pfade(o[i], k + '.' + i)) : [k + ':' + typeof o];
const de = laden(''), alle = { de, en: laden('.en'), fr: laden('.fr'), it: laden('.it') };
for (const [l, t] of Object.entries(alle)) {
  assert.deepStrictEqual(pfade(t), pfade(de), l + ': gleicher Aufbau');
  for (const [z, Z] of Object.entries(t.zeiten)) {
    const s = Z.s.map(y => y.t), ohne = Z.s.map(y => y.ohne ? y.ohne[0] : y.t);
    for (const liste of [Z.a, s, ohne]) { assert.strictEqual(new Set(liste).size, liste.length, `${l} ${z}: doppelt`); for (const y of liste) assert.ok(y && y.length <= 60, `${l} ${z}: zu lang: ${y}`); }
    for (const [, i] of Z.bsp) assert.ok(i.length <= 3 && i.every(j => s[j]), `${l} ${z}: Beispiel`);
  }
}
assert.deepStrictEqual(Object.keys(de.zeiten), R.ZEITEN);
// Bilder und Adressen der Quellen
const js = fs.readFileSync(path.join(UI, 'routinen.js'), 'utf8');
for (const [, b] of js.match(/const BILD = \{([^}]+)\}/)[1].matchAll(/: '([^']+)'/g)) for (const e of ['', '-klein']) assert.ok(fs.existsSync(path.join(UI, 'bilder', b + e + '.jpg')), b + e);
const quelle = js.match(/const QUELLE = \{([\s\S]+?)\};/)[1]; for (const k of [...Object.keys(de.luecken), ...Object.keys(de.tragen)]) if (!['fernandez', 'bothe'].includes(k)) assert.match(quelle, new RegExp(`\\b${k}: 'https://`), 'Quelle ' + k);
console.log('Meine Routinen: Regeln und Texte in Ordnung');
