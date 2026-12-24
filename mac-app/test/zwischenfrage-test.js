// Zwischenfrage: wann sie kommt, was gesendet würde und wann «Du hast es dir gewünscht» erscheint (Regeln aus ui/zwischenfrage.js)
const assert = require('assert'), fs = require('fs'), path = require('path');
const Z = require('../ui/zwischenfrage.js'), N = require('../lib/neuigkeiten.js'), P = require('../build/neuigkeiten.js');
const { TAG } = Z, t0 = Date.UTC(2027, 0, 4, 9);

// Erst nach zwei Wochen, danach drei Monate Ruhe und eine andere Frage
let s = Z.stand(null, t0);
assert.ok(!Z.faellig(s, t0) && !Z.faellig(s, t0 + 13.9 * TAG) && Z.faellig(s, t0 + 14 * TAG));
let a = Z.beantwortet(s, t0 + 14 * TAG, 'sperren', 24400);
assert.ok(!Z.faellig(a, t0 + 104 * TAG) && Z.faellig(a, t0 + 105 * TAG)); assert.strictEqual(a.runde, 1);
// ×: zwei Wochen, beim zweiten Mal drei Monate. «Nicht mehr fragen»: nie
let x = Z.spaeter(s, t0); assert.strictEqual(x.naechste, t0 + 14 * TAG); assert.strictEqual(x.runde, 0);
assert.strictEqual(Z.spaeter(x, t0).naechste, t0 + 91 * TAG);
assert.ok(!Z.faellig(Z.nieMehr(s), t0 + 9999 * TAG));
// Drei Tage unbeachtet: am vierten verschwindet sie
let g = s; for (const d of ['2027-01-20', '2027-01-21', '2027-01-21', '2027-01-22']) { assert.ok(!Z.unbeachtet(g, d)); g = Z.gesehen(g, d); }
assert.ok(!Z.unbeachtet(g, '2027-01-22') && Z.unbeachtet(g, '2027-01-23'));
// Verstellte Uhr und kaputter Stand
assert.strictEqual(Z.stand({ seit: t0 + 400 * TAG, naechste: t0 + 500 * TAG }, t0).naechste, t0 + 14 * TAG);
assert.strictEqual(Z.stand({ seit: t0, naechste: t0 + 5000 * TAG }, t0).naechste, t0 + 91 * TAG);
assert.strictEqual(Z.stand({}, t0).seit, t0);

// «Du hast es dir gewünscht»: nur dasselbe Thema, nur eine Version nach der Antwort, nur was schon installiert ist
const liste = [{ build: 24600, punkte: [{ wunsch: 'tempo', de: 'schnell' }] }, { build: 24500, punkte: [{ wunsch: 'sperren', de: 'neu' }] }, { build: 24400, punkte: [{ wunsch: 'sperren', de: 'alt' }] }];
assert.strictEqual(Z.erfuellt(a, liste, 24400), null); assert.strictEqual(Z.erfuellt(a, liste, 24500).de, 'neu');
assert.strictEqual(Z.erfuellt(Z.wunschWeg(a), liste, 24600), null);
assert.strictEqual(Z.erfuellt(Z.beantwortet(s, t0, '', 24400), liste, 24600), null, '«Etwas anderes» verspricht nichts');
for (const [w] of [...Z.HILFT, ...Z.KURSE]) assert.ok(!w || Z.ERFUELLT[w], w);
// Neuigkeiten: nur Punkte mit Wunsch und nur für das eigene Gerät; Tippfehler fallen vor dem Release auf
const p = o => ({ geraete: ['mac'], de: 'Eins', en: 'One', fr: 'Un', it: 'Uno', ...o }), e = q => [{ version: '9.9.9', schutz: false, punkte: q }];
assert.strictEqual(N.wuensche('mac', e([p({ wunsch: 'tempo' }), p()]))[0].punkte.length, 1); assert.strictEqual(N.wuensche('iphone', e([p({ wunsch: 'tempo' })])).length, 0);
assert.deepStrictEqual(P.pruefen(e([p({ wunsch: 'tempo' })]), { version: '9.9.9' }), []); assert.strictEqual(P.pruefen(e([p({ wunsch: 'tmepo' })]), { version: '9.9.9' }).length, 1);

// Was an Lumen geht: Frage, Antwort, Auswahl, Text, Version. Immer deutsch
const m = Z.nachricht(0, 62, Z.HILFT[0], ' Newsseiten ', 'Lumen 2.44.0 · Mac · fr');
assert.strictEqual(m, 'Frage: Wie gut hilft dir Lumen?\nAntwort: Gut (62 von 100)\nAuswahl: Weniger sperren\nNachfrage: Wo sperrt Lumen zu viel?\n\nNewsseiten\n\n---\nLumen 2.44.0 · Mac · fr');
assert.ok(!/Antwort:/.test(Z.nachricht(1, 12, Z.KURSE[0], '', 'x')));
// Auf die Website nur mit Häkchen, nur mit eigenen Worten und nur zu Lumen selbst; die Zufriedenheit zählt nicht (kein Filtern)
const web = (r, v, t, an) => Z.nachricht(r, v, r % 2 ? Z.KURSE[0] : Z.HILFT[0], t, 'x', an).includes('Auf der Website zeigen: ja, ohne Namen');
assert.ok(web(0, 95, 'Danke euch', true) && web(0, 5, 'Hilft mir nicht', true));
assert.ok(!web(0, 95, 'Danke euch', false) && !web(0, 95, 'Danke euch') && !web(0, 95, '', true) && !web(1, 95, 'Danke euch', true));
// Bilder und iPhone-Gegenstück sind da
const R = path.join(__dirname, '..', '..'), lies = f => fs.readFileSync(path.join(R, f), 'utf8');
for (const b of ['frage-berge-nacht', 'frage-berge-daemmerung', 'frage-berge-gold', 'frage-berge-tag', ...Z.KURSE.filter(k => k[4]).map(k => k[4] + '-klein')]) assert.ok(fs.existsSync(path.join(R, 'mac-app/ui/bilder', b + '.jpg')), b);
const sw = lies('iphone-app/Lumen/Hilfe.swift').split('enum Zwischenfrage')[1];
assert.ok(/!Kinder\.shared\.aktiv, !Alter\.unter18/.test(sw), 'iPhone: nie bei Kindern'); for (const k of Object.keys(Z.beantwortet(s, t0, 'tempo', 1))) assert.ok(sw.includes(`"${k}"`), 'Swift merkt sich nicht: ' + k);
console.log('alle Tests ok');
