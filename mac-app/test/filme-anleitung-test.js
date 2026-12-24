// Anleitung «Filme und Serien» (Altersgrenze bei Netflix, Disney+, Prime Video): Begleiter, Sperrseite und Hilfeseiten passen zusammen.
const assert = require('assert'), fs = require('fs'), path = require('path');
const lies = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const D = require('../lib/dienste');
const app = lies('..', 'begleiter', 'app.js'), main = lies('main.js'), swift = lies('..', 'iphone-app', 'Lumen', 'Begleiten.swift'), seiten = lies('..', 'iphone-app', 'Lumen', 'Pages.swift');
// 1. Die verlinkten Hilfeseiten sind offen, die Filme selbst weiterhin nur mit Freigabe
const links = [...app.slice(app.indexOf('const FILM_HILFE'), app.indexOf('const FILM_DIENSTE')).matchAll(/https:\/\/[^'`]+/g)].map(m => m[0].replace('${SPRACHE}', 'de'));
assert.ok(links.length >= 8, 'Hilfeseiten nicht gefunden');
const erlaubt = new RegExp(/\^https:\\\/\\\/\(help\\\.netflix[^\n]*?\)\/(?=\.test\(u\))/.exec(main)[0].slice(0, -1));
for (const u of links) {
  assert.strictEqual(D.stufe(u, {}), 'offen', u + ' ist gesperrt');
  assert.ok(erlaubt.test(u), u + ' öffnet «Ich begleite» am Mac nicht');
  const h = new URL(u).hostname; assert.ok(swift.includes(h), h + ' öffnet «Ich begleite» am iPhone nicht');
}
for (const u of ['https://www.netflix.com/browse', 'https://netflix.com/', 'https://www.disneyplus.com/home', 'https://www.primevideo.com/', 'https://www.primevideo.com/detail/x', 'https://www.primevideo.com/helpx', 'https://help.netflix.com.example.com/'])
  assert.strictEqual(D.stufe(u, {}), u.includes('example') ? 'offen' : 'freigabe', u);
assert.ok(!erlaubt.test('https://www.netflix.com/browse') && !erlaubt.test('https://help.netflix.com.example.com/'));
// 2. Die Sperrseite erfährt auf jedem Gerät, dass es ein Film-Dienst ist, und nennt die Dienste gleich wie die Anleitung
assert.ok(/streaming: !!bu && dienste\.streaming\(bu\)/.test(main) && seiten.includes('"streaming": !bu.isEmpty && Dienste.streaming(bu)'));
const namen = [...app.match(/const FILM_DIENSTE = \{([^}]+)\}/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
assert.ok(lies('ui', 'blocked.js').includes(`[${namen.map(n => `'${n}'`).join(', ')}].includes(i.dienst)`));
for (const u of ['https://www.netflix.com/', 'https://www.disneyplus.com/', 'https://www.primevideo.com/']) assert.ok(namen.includes(D.name(u)), D.name(u));
// 3. Die Bitte an die Vertrauensperson nennt den Weg so, wie er im Begleiter in ihrer Sprache steht
global.self = global; require('../../begleiter/sprachen.js');
const satz = 'Kannst du mir helfen, {0} sicherer einzustellen? In deinem Lumen Begleiter steht unter «Hilfe» › «Filme und Serien» Schritt für Schritt, wie es geht. Am besten machen wir es kurz zusammen.';
for (const l of ['en', 'fr', 'it']) { const T = JSON.parse(lies('i18n', l + '.json')), W = global.LUMEN_BEGLEITER_T[l]; for (const k of ['Hilfe', 'Filme und Serien']) assert.ok(T[satz].includes(W[k]), `${l}: «${W[k]}» fehlt in der Nachricht`); }
console.log('Anleitung «Filme und Serien»: ok');
