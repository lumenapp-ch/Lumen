// Bibelseite: Einführungen und Zwischentitel gibt es in allen vier Sprachen, jeder Titel steht vor einem Vers, den es gibt,
// und Aufschriften, Sinnzeilen und Absätze lassen kein Wort des Bibeltexts weg.
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const UI = path.join(__dirname, '..', 'ui'), SPRACHEN = ['de', 'en', 'fr', 'it'];
const buch = (l, b) => new Map(JSON.parse(fs.readFileSync(path.join(UI, 'bibel', l === 'de' ? '' : l, b + '.json'), 'utf8')));
const inhalt = l => { const w = {}; vm.runInNewContext(fs.readFileSync(path.join(UI, `bibel-inhalte${l === 'de' ? '' : '.' + l}.js`), 'utf8'), { window: w }); return w.LUMEN_BIBEL_INHALT; };
const stellen = I => Object.entries(I.titel).flatMap(([b, k]) => Object.entries(k).flatMap(([c, v]) => Object.keys(v).map(n => [+b, +c, +n])));
const I = Object.fromEntries(SPRACHEN.map(l => [l, inhalt(l)])), soll = JSON.stringify(stellen(I.de));

for (const l of SPRACHEN) {
  const idx = JSON.parse(fs.readFileSync(path.join(UI, 'bibel', l === 'de' ? '' : l, 'index.json'), 'utf8'));
  for (const [b, name] of idx) for (const art of ['satz', 'worum']) assert((I[l][art][b] || '').length > 10, `${l}: ${art} fehlt für ${name}`);
  assert.strictEqual(JSON.stringify(stellen(I[l])), soll, l + ': andere Zwischentitel als auf Deutsch');
  const cache = {};
  for (const [b, c, n] of stellen(I[l])) {
    const verse = (cache[b] = cache[b] || buch(l, b)).get(c);
    assert(verse && verse.some(([v]) => v === n), `${l}: Titel vor einem Vers, den es nicht gibt (${b}/${c},${n})`);
    assert(I[l].titel[b][c][n].trim(), `${l}: leerer Titel (${b}/${c},${n})`);
  }
  for (const b of [47, 48, 49, 50]) for (const c of (cache[b] || buch(l, b)).keys()) assert(I[l].titel[b][c] && I[l].titel[b][c][1], `${l}: ${b}/${c} beginnt ohne Titel`);
}

// Psalmen: Aufschrift und Sinnzeilen ergeben zusammen wieder genau den Vers
const js = fs.readFileSync(path.join(UI, 'bibel.js'), 'utf8');
const teil = (von, bis) => { const a = js.indexOf(von), e = js.indexOf(bis, a); assert(a >= 0 && e > a, 'nicht gefunden: ' + von); return js.slice(a, e); };
for (const l of SPRACHEN) {
  const w = { window: { LUMEN_LANG: l } };
  vm.runInNewContext(teil('function sinnzeilen', '// «Ein Psalm') + teil('const AUFSCHRIFT', '// Wörter, mit denen') + ';window.s=sinnzeilen;window.a=AUFSCHRIFT;', w);
  let mitAufschrift = 0;
  for (const [c, verse] of buch(l, 21)) for (const [n, text] of verse) {
    let rest = text, auf = '';
    if (n === 1) for (let m; (m = w.window.a.exec(rest));) { auf += m[0]; rest = rest.slice(m[0].length); }
    if (auf) mitAufschrift++;
    const eng = s => s.replace(/\s+/g, '');
    assert.strictEqual(eng(auf) + eng(w.window.s(rest).join(' ')), eng(text), `${l}: Psalm ${c},${n} nicht vollständig`);
  }
  assert(mitAufschrift > 80, `${l}: nur ${mitAufschrift} Psalmen mit Aufschrift erkannt`);
}
console.log(`Bibelseite: 73 Einführungen und ${stellen(I.de).length} Zwischentitel in vier Sprachen, Psalmen vollständig.`);
