// Prüft die kurzen Kurse «Erste Hilfe in 7 Tagen» und «Frei und geliebt»: Aufbau, Fassungen, Sprachen
const assert = require('assert'), fs = require('fs'), path = require('path');
const UI = path.join(__dirname, '..', 'ui'), lies = f => JSON.parse(fs.readFileSync(path.join(UI, f), 'utf8'));
const PLAN = new Set([...fs.readFileSync(path.join(UI, 'programm.js'), 'utf8').match(/const PLAN = (\[.*?\]\]);/)[1].matchAll(/\['([a-z]+)'/g)].map(m => m[1]));
// «frauen» wartet, bis der Text gegengelesen und übersetzt ist (meta.yaml: wartet); ist er im Bau, wird er mitgeprüft
const KURSE = { erstehilfe: 7, frauen: 28 }, GLAUBE = /\b(Gott|Gottes|Herr,|Jesus|Christus|Maria|Beichte|Amen|Heilige[nr]?|Gebet|Psalm|Kirche)\b/;
const de = lies('programme.json');
if (!de.frauen) delete KURSE.frauen;
for (const s of ['', '.en', '.fr', '.it']) {
  const P = lies(`programme${s}.json`), W = lies(`wege-ausrichtung${s}.json`), l = s.slice(1) || 'de';
  for (const [k, n] of Object.entries(KURSE)) {
    const K = P[k]; assert(K, `${l}: Kurs ${k} fehlt`);
    assert.equal(K.tage.length, n, `${l} ${k}: ${n} Tage`); assert(K.titel && K.untertitel && K.text && K.kampf && K.rang, `${l} ${k}: Rahmen`);
    for (const ar of ['katholisch', 'christlich', 'ohne']) K.tage.forEach((g, i) => {
      const c = ((W[k].christlich || {}).tage || {})[i + 1], o = ((W[k].ohne || {}).tage || {})[i + 1];
      const t = ar === 'katholisch' ? g : { ...g, ...c, ...(ar === 'ohne' ? o : {}) }, wo = `${l} ${k} ${ar} Tag ${i + 1}`;
      for (const f of ['t', 'i', 'a', 'f', 'g']) assert(typeof t[f] === 'string' && t[f].length > 3, `${wo}: ${f}`);
      assert(t.v.length === 2 && t.v.every(Boolean), wo + ': Wort'); assert(!t.plan || PLAN.has(t.plan), wo + ': Plan ' + t.plan);
      assert.equal(t.plan, de[k].tage[i].plan, wo + ': Plan wie Deutsch'); assert.equal(!!t.vor, !!de[k].tage[i].vor, wo + ': Vorsatz wie Deutsch'); assert.equal(!!t.hilfe, !!de[k].tage[i].hilfe, wo + ': Hilfe wie Deutsch');
      if (ar === 'ohne' && !s) for (const f of ['t', 'i', 'vor', 'a', 'f']) assert(!GLAUBE.test(t[f] || ''), `${wo} ${f}: ${(t[f] || '').match(GLAUBE)}`);
      if (ar === 'christlich' && !s) for (const f of ['i', 'vor', 'a', 'g']) assert(!/Beichte|Priester|Heilige[nr]? (Frau|Mutter)|bittet für/.test(t[f] || ''), `${wo} ${f}: katholisch`);
    });
  }
}
// Kirchenjahr: Feste stehen unter ihrem Datum, Gaudete auf dem 3. Adventssonntag (Tag 15)
for (const s of ['', '.en', '.fr', '.it']) {
  const { advent: A, fasten: F } = lies(`kirchenweg${s}.json`);
  assert.equal(A.tage.length, 28, s + ' Advent 28 Tage'); assert.equal(F.tage.length, 46, s + ' Fastenzeit 46 Tage');
  assert.deepEqual(Object.keys(A.fest || {}), ['12-6', '12-8', '12-12'], s + ' Feste im Advent');
  assert(/Gaudete/.test(A.tage[14].t), s + ' Gaudete an Tag 15');
  for (const t of [...A.tage, ...F.tage, ...Object.values(A.fest), ...Object.values(F.fest)]) assert(t.t && t.i && t.a && t.f && t.g && t.v.length === 2, s + ' Kirchenjahr: ' + t.t);
}
// «Gemeinsam unterwegs»: eigene Zusätze für «christlich» (lsc) und «ohne» (lso) ersetzen nur, was es in ls gibt; «ohne» bleibt ohne Glaubenssprache
global.window = {}; require('../ui/kurs-daten.js');
for (const l of window.LUMEN_KURS.lektionen) for (const f of ['lsc', 'lso']) for (const [k, v] of Object.entries(l[f] || {})) {
  assert(l.ls[k], `${l.t} ${f} ${k}`); if (f === 'lso') assert(!GLAUBE.test(v), `${l.t} ${f} ${k}: Glaube`);
}
console.log('Kurse ok');
