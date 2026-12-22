// Prüft den 90-Tage-Weg «90 Tage Freiheit»: Aufbau, Varianten, Fassungen und Sprachen
const assert = require('assert'), fs = require('fs'), path = require('path');
const UI = path.join(__dirname, '..', 'ui');
const lies = f => JSON.parse(fs.readFileSync(path.join(UI, f), 'utf8'));
const PLAN = (fs.readFileSync(path.join(UI, 'programm.js'), 'utf8').match(/const PLAN = (\[.*?\]\]);/) || [])[1];
const planKeys = new Set(JSON.parse(PLAN.replace(/'/g, '"')).map(p => p[0]));
const LS = ['single', 'beziehung', 'verheiratet', 'getrennt', 'geweiht', 'keine'], GS = ['mann', 'frau'];
const mischen = (t, o) => { if (!o) return t; const x = { ...t, ...o }; for (const f of ['ls', 'gs']) if (t[f] || o[f]) x[f] = { ...(t[f] || {}), ...(o[f] || {}) }; return x; };

function pruefeTag(t, wo) {
  for (const f of ['t', 'i', 'a', 'g']) assert(typeof t[f] === 'string' && t[f].length >= 3, wo + ' Feld ' + f);
  assert(Array.isArray(t.v) && t.v.length === 2 && t.v[0] && t.v[1], wo + ' Wort');
  if (t.plan) assert(planKeys.has(t.plan), wo + ' unbekannter Plan-Abschnitt ' + t.plan);
  for (const [k, v] of Object.entries(t.ls || {})) { assert(k.split('+').every((x, i) => (i ? GS : LS).includes(x)), wo + ' ls ' + k); assert(v && typeof v === 'object', wo + ' ls ' + k); }
  for (const k of Object.keys(t.gs || {})) assert(GS.includes(k), wo + ' gs ' + k);
}

const sprachen = ['', '.fr', '.it', '.en'].filter(s => { try { return lies('programme' + s + '.json').reinheit.wochen; } catch { return false; } });
assert(sprachen.includes(''), 'deutsche Fassung fehlt');
const de = lies('programme.json').reinheit;
for (const s of sprachen) {
  const R = lies('programme' + s + '.json').reinheit, W = lies('wege-ausrichtung' + s + '.json').reinheit;
  assert.strictEqual(R.tage.length, 90, s + ' 90 Tage');
  assert.strictEqual(R.wochen.length, 13, s + ' 13 Wochen'); assert.strictEqual(R.abschnitte.length, 4, s + ' 4 Etappen');
  R.tage.forEach((t, i) => {
    pruefeTag(t, `${s || 'de'} Tag ${i + 1}`);
    assert.strictEqual(t.plan, de.tage[i].plan, `${s} Tag ${i + 1}: Plan-Abschnitt wie Deutsch`);
    assert.strictEqual(!!t.vor, !!de.tage[i].vor, `${s} Tag ${i + 1}: Vorsatz wie Deutsch`);
  });
  for (const ar of ['christlich', 'ohne']) {
    assert(W[ar] && W[ar].tage, s + ' Fassung ' + ar);
    for (const n of Object.keys(W[ar].tage)) assert(+n >= 1 && +n <= 90, s + ' ' + ar + ' Tag ' + n);
  }
  // Bewegung: drei Stufen, 13 Wochen mit Ziel je Stufe und Hinweis, Notfall-Vorschlag; Plan-Abschnitte bekannt
  const B = R.bewegung; assert(B && B.wochen.length === 13, s + ' Bewegung 13 Wochen');
  for (const k of ['sanft', 'mittel', 'sportlich']) assert(B.stufen[k], s + ' Stufe ' + k);
  assert(B.notfall && B.notfall.length > 10, s + ' Notfall-Bewegung');
  B.wochen.forEach((w, i) => {
    for (const k of ['sanft', 'mittel', 'sportlich', 'h']) assert(typeof w[k] === 'string' && w[k].length > 10, `${s} Bewegung Woche ${i + 1} ${k}`);
    if (w.plan) assert(planKeys.has(w.plan), `${s} Bewegung Woche ${i + 1} Plan ${w.plan}`);
    assert.strictEqual(w.plan, de.bewegung.wochen[i].plan, `${s} Bewegung Woche ${i + 1} Plan wie Deutsch`);
  });
  // Fassung «ohne»: Grundtag + christlich + ohne ergibt vollständige Tage
  const tage = R.tage.map((t, i) => mischen(mischen(t, W.christlich.tage[i + 1]), W.ohne.tage[i + 1]));
  tage.forEach((t, i) => pruefeTag(t, `${s || 'de'} ohne Tag ${i + 1}`));
  if (!s) { // keine Gebetssprache in den Impulsen der Fassung «ohne» (Deutsch)
    const GOTT = /\b(Gott|Herr,|Jesus|Christus|Maria|Beichte|Amen|Heilige[nr]?|Gebet)\b/;
    tage.forEach((t, i) => { for (const f of ['t', 'i', 'vor', 'a', 'f']) assert(!GOTT.test(t[f] || ''), `ohne Tag ${i + 1} ${f}: ${(t[f] || '').match(GOTT)}`); });
  }
}
// «Was brauche ich wirklich?»: kurz an Tag 4, ganz an Tag 27, Rückfrage an Tag 35 und 42, in jeder Sprache gleich
for (const s of sprachen) {
  const m = {}; lies('programme' + s + '.json').reinheit.tage.forEach((t, i) => { if (t.apps) m[i + 1] = t.apps; });
  assert.deepStrictEqual(m, { 4: 'eine', 27: 'wahl', 35: 'rueck', 42: 'noch' }, (s || 'de') + ' App-Übung');
}
assert(planKeys.has('appwahl'), 'Meine Apps im Plan');
// Wöchentlicher Rückblick an jedem 7. Tag
for (let n = 7; n <= 84; n += 7) assert(/Woche|Wochen/.test(de.tage[n - 1].t) || /Wochenrückblick/.test(de.tage[n - 1].a), 'Rückblick Tag ' + n);
console.log('90-Tage-Weg ok:', sprachen.map(s => s || 'de').join(', '));
