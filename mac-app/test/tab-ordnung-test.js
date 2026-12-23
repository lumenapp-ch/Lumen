// Tabs anheften und gruppieren, nur die Ordnung: node test/tab-ordnung-test.js
const assert = require('assert');
const T = require('../lib/tab-ordnung');
const t = (id, gruppe = null, fest = false) => ({ id, gruppe, fest });
const ids = l => l.map(x => x.id).join('');
const G = [{ id: 'g1', farbe: 'gold' }, { id: 'g2', farbe: 'blau' }];

// Angeheftete links, Gruppen beisammen, leere Gruppen weg
let r = T.ordnen([t('a'), t('b', 'g1'), t('c'), t('d', 'g1'), t('e', null, true)], G);
assert.strictEqual(ids(r.tabs), 'eabdc'); assert.deepStrictEqual(r.gruppen.map(g => g.id), ['g1']);
r = T.ordnen([t('a', 'g1', true), t('b', 'weg')], G); assert.ok(r.tabs.every(x => x.gruppe === null)); assert.strictEqual(r.gruppen.length, 0);

// Ziehen: zwischen zwei der Gruppe = hinein; weg davon = hinaus; am Rand der eigenen = bleibt
let l = [t('a'), t('b', 'g1'), t('c', 'g1'), t('d')];
let v = T.verschieben(l, 'a', 1); assert.strictEqual(ids(v), 'bacd'); assert.strictEqual(v[1].gruppe, 'g1');
l = [t('a'), t('b', 'g1'), t('c', 'g1'), t('d')];
v = T.verschieben(l, 'b', 3); assert.strictEqual(ids(v), 'acdb'); assert.strictEqual(v[3].gruppe, null);
l = [t('a'), t('b', 'g1'), t('c', 'g1'), t('d')];
v = T.verschieben(l, 'b', 2); assert.strictEqual(ids(v), 'acbd'); assert.strictEqual(v[2].gruppe, 'g1');
l = [t('a', null, true), t('b')]; v = T.verschieben(l, 'a', 1); assert.strictEqual(ids(T.ordnen(v, []).tabs), 'ab', 'angeheftet bleibt links');

// Eingeklappt, Farben, Merken
assert.strictEqual(ids(T.sichtbar([t('a'), t('b', 'g1')], [{ id: 'g1', zu: true }])), 'a');
assert.strictEqual(T.farbeNeu(G), 'gruen'); assert.ok(T.FARBEN.includes(T.farbeNeu(Array(9).fill({ farbe: 'gold' }))));
const viele = [{ u: 'fest', f: 1 }, ...Array.from({ length: 40 }, (_, i) => ({ u: 'x' + i })), { u: 'g', g: 'g1' }];
const m = T.merken(viele); assert.strictEqual(m.length, 17); assert.strictEqual(m[0].u, 'fest'); assert.strictEqual(m[1].u, 'x25');
const f = T.lesen({ tabs: [{ u: 'https://a.ch', g: 'g1' }, { u: 'https://b.ch', g: 'fremd' }, { u: 'boese' }, null], gruppen: [{ id: 'g1', name: '  Ferien   2027 ', farbe: 'pink', zu: 1 }, { id: 3 }] }, u => /^https/.test(u));
assert.deepStrictEqual(f, { tabs: [{ u: 'https://a.ch', ti: '', g: 'g1' }, { u: 'https://b.ch', ti: '' }], gruppen: [{ id: 'g1', name: 'Ferien 2027', farbe: 'gold', zu: true }] });
assert.deepStrictEqual(T.lesen(null, () => true), { tabs: [], gruppen: [] });
console.log('Tab-Ordnung: alles in Ordnung');
