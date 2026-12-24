// Anleitung «Musik und Geräte» (Einschränkungen, die Geräte und Musikdienste selbst mitbringen): Hilfeseiten öffnen sich, Häkchen bleiben gemerkt, jeder Schritt ist vollständig.
const assert = require('assert'), fs = require('fs'), path = require('path');
const lies = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8').replace(/\r\n/g, '\n');
const D = require('../lib/dienste');
const app = lies('..', 'begleiter', 'app.js'), main = lies('main.js'), swift = lies('..', 'iphone-app', 'Lumen', 'Begleiten.swift');
const teil = app.slice(app.indexOf('const APPLE_HILFE'), app.indexOf('let geraetAuf'));
assert.ok(teil.length > 5000, 'Anleitung nicht gefunden');
global.self = global; require('../../begleiter/sprachen.js');
const erlaubt = new RegExp(/\^https:\\\/\\\/\(help\\\.netflix[^\n]*?\)\/(?=\.test\(u\))/.exec(main)[0].slice(0, -1));
for (const sprache of ['de', 'en', 'fr', 'it']) {
  const W = global.LUMEN_BEGLEITER_T[sprache] || {}, fehlt = [];
  const tr = (s, ...a) => { if (sprache !== 'de' && !W[s]) fehlt.push(s); return (W[s] || s).replace(/\{([ab])\}/g, (_, k) => a[k === 'a' ? 0 : 1]); };
  const { geraetSchritte, GERAETE, MUSIK, GERAET_HILFE } = new Function('SPRACHE', 'tr', teil + 'return { geraetSchritte, GERAETE, MUSIK, GERAET_HILFE };')(sprache, tr);
  for (const u of Object.values(GERAET_HILFE)) {
    assert.ok(!u.includes('undefined') && !['freigabe', 'zu'].includes(D.stufe(u, {})), u + ' ist gesperrt');
    assert.ok(erlaubt.test(u), u + ' öffnet «Ich begleite» am Mac nicht');
    assert.ok(swift.includes('"' + new URL(u).hostname + '"'), u + ' öffnet «Ich begleite» am iPhone nicht');
  }
  // Jede Auswahl gibt vollständige Schritte mit eindeutigen Kennungen, zuletzt immer die Probe
  for (const kind of [false, true]) for (const d of Object.keys(GERAETE)) for (const m of [[], ['apple'], ['spotify'], ['youtube'], Object.keys(MUSIK)]) {
    const L = geraetSchritte(d, m, 'Lukas', kind), wo = [sprache, d, m, kind].join(' ');
    assert.ok(L.length >= 2 && L[L.length - 1].k === 'probe', wo);
    assert.strictEqual(new Set(L.map(x => x.k)).size, L.length, 'doppelte Kennung: ' + wo);
    for (const x of L) { assert.ok(x.t && x.w && x.s.length && x.s.every(Boolean) && (!x.h || x.von), wo + ' ' + x.k); assert.ok(!/undefined|\{\w\}/.test(JSON.stringify(x)), wo + ' ' + x.k); }
  }
  assert.deepStrictEqual([...new Set(fehlt)], [], sprache + ': Übersetzung fehlt');
}
assert.ok(erlaubt.test('https://support.apple.com/125399') && !erlaubt.test('https://support.apple.com.example.com/') && !erlaubt.test('https://www.apple.com/'));
// iPhone-App: Schritte für Android sind herausgeschnitten (App-Store-Regel 2.3.10), alles andere bleibt lauffähig
const schnitt = /[^\n]*\n  \/\/ <nicht-iphone>\n[\s\S]*?  \/\/ <\/nicht-iphone>\n/;
assert.ok(schnitt.test(app) && !/Android|Play Store|Family Link/.test(app.replace(schnitt, '').replace(", android: 'Android'", '').replace(/^\s*\/\/.*$/gm, '')), 'Android ausserhalb des Teils, den die iPhone-App weglässt');
// Die Häkchen überstehen das Neuladen: personNeu übernimmt nur, was dort steht
assert.ok(app.includes('...(o.geraete ? { geraete: o.geraete } : {})') && app.includes("geraete: () => { geraetAuf = null; geraete(); }"));
console.log('Anleitung «Musik und Geräte»: ok');
