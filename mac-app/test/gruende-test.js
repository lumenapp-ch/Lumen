// «Mein Warum»: drei feste Plätze und ein Plus (ui/gruende.js). Gespeichert wird ein Text mit einem Grund je Zeile.
const assert = require('assert'), fs = require('fs'), path = require('path'), { JSDOM } = require('jsdom');
const UI = path.join(__dirname, '../ui'), G = require('../ui/gruende.js');

assert.deepStrictEqual(G.liste('Für mich\n\n  Für dich \n'), ['Für mich', 'Für dich']);
assert.deepStrictEqual(G.liste('Ich will frei sein.'), ['Ich will frei sein.'], 'ein früherer Satz bleibt der erste Grund');
assert.deepStrictEqual([1, 2, 3, 4].map(n => G.desTages('a\nb\nc', n)), ['a', 'b', 'c', 'a']); assert.strictEqual(G.desTages('', 5), ''); assert.ok('ab'.includes(G.desTages('a\nb')));
assert.strictEqual(G.text([' a  b ', '', 'c', 'c']), 'a b\nc');

const { window: w } = new JSDOM('<div id="b"></div>', { runScripts: 'outside-only' }); w.eval(fs.readFileSync(path.join(UI, 'gruende.js'), 'utf8'));
const b = w.document.getElementById('b'), felder = () => [...b.querySelectorAll('textarea')]; let wert = 'Für meine Familie';
const schreib = (i, x) => { felder()[i].value = x; felder()[i].dispatchEvent(new w.Event('input')); };
w.lumenGruende.feld(b, wert, x => { wert = x; }, { vorschlaege: true });
assert.strictEqual(felder().length, 3, 'drei feste Plätze'); assert.strictEqual(felder()[0].value, 'Für meine Familie'); assert.strictEqual(b.querySelectorAll('.gr-weg').length, 0);
const v = b.querySelectorAll('.gr-wahl button'); assert.strictEqual(v.length, 4);
v[0].click(); assert.strictEqual(felder()[1].value, v[0].textContent); assert.strictEqual(v[0].getAttribute('aria-pressed'), 'true');
schreib(2, 'eingefügt\nmit Umbruch'); assert.strictEqual(wert.split('\n').length, 3, 'ein Umbruch macht keinen neuen Grund');
b.querySelector('.gr-plus').click(); schreib(3, 'Viertens'); assert.ok(wert.endsWith('\nViertens'));
v[0].click(); assert.strictEqual(wert, 'Für meine Familie\neingefügt mit Umbruch\nViertens', 'nochmals antippen nimmt den Vorschlag weg');
b.querySelector('.gr-weg').click(); assert.strictEqual(felder().length, 3);
for (let i = 0; i < 7; i++) b.querySelector('.gr-plus').click(); assert.strictEqual(felder().length, 10); assert.ok(b.querySelector('.gr-plus').hidden);

// Jede Seite, die Gründe zeigt oder schreiben lässt, lädt das Skript vorher; dasselbe gilt für das Notfall-Fenster am iPhone
for (const [seite, js] of [['programm', 'programm'], ['browser', 'browser'], ['haus', 'haus'], ['tagebuch', 'tagebuch'], ['start', 'start']]) {
  const h = fs.readFileSync(path.join(UI, seite + '.html'), 'utf8'), a = h.indexOf('src="gruende.js"'); assert.ok(a > 0 && a < h.indexOf(`src="${js}.js"`), seite);
}
assert.ok(fs.readFileSync(path.join(__dirname, '../../iphone-app/Werkzeuge/mac-seiten-uebernehmen.py'), 'utf8').includes('<script src="gruende.js"></script><script src="sos.js">'));
console.log('Gründe: alles gut');
