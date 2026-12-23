// Sätze mit Auszeichnung (<b>, <small> …) erscheinen ganz in der gewählten Sprache, nicht halb deutsch über ein Muster wie «{0} von {1}».
// Braucht jsdom (NODE_PATH). Aufruf: node test/uebersetzung-ganze-saetze-test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), { JSDOM } = require('jsdom');
const M = path.join(__dirname, '..'), lies = f => fs.readFileSync(path.join(M, f), 'utf8');
const FAELLE = [['ui/rueckmeldung.html', '#ja', 'label'], ['ui/kurs.html', 'li b', 'li']];
for (const l of ['en', 'fr', 'it']) {
  const T = JSON.parse(lies(`i18n/${l}.json`));
  for (const [seite, finde, um] of FAELLE) {
    const quelle = new JSDOM(lies(seite)).window.document;
    const el = [...quelle.querySelectorAll(finde)].map(x => x.closest(um)).find(x => /einverstanden|Ein Fall wird/.test(x.textContent));
    assert(el, seite + ': Text nicht gefunden');
    const d = new JSDOM('<!DOCTYPE html><body></body>', { runScripts: 'outside-only' }).window;
    d.LUMEN_LANG = l; d.LUMEN_T = T; d.eval(lies('ui/i18n.js'));
    d.document.body.innerHTML = el.outerHTML; d.lumenUebersetzen(d.document.body);
    const text = d.document.body.textContent;
    assert(!/\b(einverstanden|Nachricht|liest|aufgefangen|Absturz|wird|und)\b/.test(text), `${l} ${seite}: noch deutsch: ${text.trim()}`);
  }
}
console.log('Ganze Sätze übersetzt: ok');
