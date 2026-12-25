// Überlieferte Messe (1962): Kalender für viele Jahre, jede Schriftstelle steht in allen vier Bibeln, jeder Name ist übersetzt,
// sie ist voreingestellt, und wer die neue Messe wählt, bekommt sie überall.
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const UI = path.join(__dirname, '..', 'ui'), lies = f => fs.readFileSync(path.join(UI, f), 'utf8'), BIBELN = ['', 'en/', 'fr/', 'it/'];
let wahl = '1962';
const w = { localStorage: { getItem: () => wahl, setItem: (k, v) => { wahl = v; } } }; w.window = w; vm.createContext(w);
for (const f of ['kirchenjahr.js', 'lesungen.js', 'heilige.js', 'messe-1962.js']) vm.runInContext(lies(f), w);
const T = (j, m, t) => new Date(j, m - 1, t, 9), kj = d => w.lumenKirchenjahr(d), stellen = d => w.lumenLesungen(d).r.map(r => r[1]).join(' / '), name = d => kj(d).fest || kj(d).heilige;

// Tage, deren Rang und Verlegung man in jedem Direktorium nachschlagen kann
const soll = [
  [T(2026, 12, 20), '4. Adventssonntag', '1 Kor 4,1-5 / Lk 3,1-6'], [T(2027, 1, 3), 'Heiligster Name Jesu', 'Apg 4,8-12 / Lk 2,21'], [T(2027, 1, 10), 'Heilige Familie', 'Kol 3,12-17 / Lk 2,42-52'],
  [T(2027, 1, 24), 'Septuagesima', '1 Kor 9,24-27; 10,1-5 / Mt 20,1-16'], [T(2027, 2, 10), 'Aschermittwoch', 'Joel 2,12-19 / Mt 6,16-21'], [T(2027, 3, 28), 'Ostersonntag', '1 Kor 5,7-8 / Mk 16,1-7'],
  [T(2027, 4, 5), 'Mariä Verkündigung', 'Jes 7,10-15 / Lk 1,26-38'], // 25. März ist 2027 Gründonnerstag
  [T(2027, 3, 25), 'Gründonnerstag', '1 Kor 11,20-32 / Joh 13,1-15'], [T(2027, 5, 27), 'Fronleichnam', '1 Kor 11,23-29 / Joh 6,56-59'], [T(2027, 6, 29), 'Hl. Petrus und hl. Paulus, Apostel', 'Apg 12,1-11 / Mt 16,13-19'],
  [T(2027, 10, 31), 'Christkönig', 'Kol 1,12-20 / Joh 18,33-37'], [T(2027, 11, 21), 'Letzter Sonntag nach Pfingsten', 'Kol 1,9-14 / Mt 24,15-35'],
  [T(2024, 12, 8), 'Unbefleckte Empfängnis der Jungfrau Maria', 'Spr 8,22-35 / Lk 1,26-28'], // geht dem 2. Adventssonntag vor
  [T(2025, 11, 3), 'Allerseelen'], [T(2024, 2, 25), '2. Fastensonntag'], [T(2028, 2, 25), 'Hl. Matthias, Apostel'], // Schaltjahr
  [T(2025, 9, 14), 'Kreuzerhöhung'], [T(2025, 9, 21), '15. Sonntag nach Pfingsten'], [T(2025, 9, 24), 'Quatembermittwoch im September'],
  [T(2027, 4, 13), 'Hl. Hermenegild', 'Weish 5,1-5 / Lk 14,26-33'], [T(2027, 4, 29), 'Hl. Petrus von Verona', '2 Tim 2,8-10; 3,10-12 / Joh 15,1-7'], [T(2027, 6, 25), 'Hl. Wilhelm, Abt', 'Sir 45,1-6 / Mt 19,27-29'],
  [T(2028, 8, 9), 'Vigil des hl. Laurentius', 'Sir 51,1-8.12 / Mt 16,24-27'], [T(2027, 10, 14), 'Hl. Kallistus I.', '1 Petr 5,1-4.10-11 / Mt 16,13-19'], [T(2027, 11, 23), 'Hl. Klemens I.', 'Phil 3,17-21; 4,1-3 / Mt 16,13-19']
];
for (const [d, n, s] of soll) { assert.strictEqual(name(d), n, d.toDateString()); if (s) assert.strictEqual(stellen(d), s, d.toDateString()); }

const bibel = {}, verse = (o, b, c) => { const k = o + b, x = bibel[k] || (bibel[k] = new Map(JSON.parse(lies(`bibel/${k}.json`)).map(([c, v]) => [c, new Set(v.map(y => y[0]))]))); return x.get(c) || new Set(); };
const namen = new Set(), geprueft = new Set();
for (const d = T(2024, 1, 1); d.getFullYear() < 2064; d.setDate(d.getDate() + 1)) {
  const k = kj(d), L = w.lumenLesungen(d), wo = d.toDateString();
  assert(k.farbe && k.zeit, wo); for (const n of [k.fest, k.heilige, k.zeit, k.farbe]) if (n) namen.add(n);
  assert(L.r.some(r => r[0] === 'l1') && L.r.some(r => r[0] === 'ev' && r[2] >= 47 && r[2] <= 50), wo + ': Lesung und Evangelium');
  for (const r of L.r) {
    namen.add(w.lumenLesungsname(r)); if (r[4]) namen.add(r[4]);
    if (geprueft.has(r[1])) continue; geprueft.add(r[1]);
    for (const o of BIBELN) for (const [c, a, , z] of r[3]) for (let v = a; v <= z; v++) assert(verse(o, r[2], c).has(v), `${r[1]}: ${c},${v} fehlt in ${o || 'de'}`);
  }
}
const gleich = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'build', 'sprachen', 'ausnahmen.json'), 'utf8')).gleich;
for (const l of ['en', 'fr', 'it']) { const D = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'i18n', l + '.json'), 'utf8')); for (const n of namen) assert(D[n] || (gleich[l] || []).includes(n), `${l}: «${n}» ist nicht übersetzt`); }

// Wer erst nach 1962 heiliggesprochen wurde, steht dort nicht als Tagesheiliger
assert.strictEqual(w.lumenHeiliger(T(2027, 10, 22)), null); assert.strictEqual(w.lumenHeiliger(T(2027, 6, 13))[0], 'Hl. Antonius von Padua');
// Neue Ordnung und andere Ausrichtungen bleiben unberührt
const alt = w.lumenJahr(T(2027, 2, 24), 'christlich').zeit; assert.strictEqual(alt, 'Passionszeit'); assert.strictEqual(w.lumenMesse('christlich'), 'neu');
wahl = null; assert.strictEqual(w.lumenMesse(), '1962', 'Voreinstellung');
wahl = 'neu'; const d = T(2027, 1, 24);
assert.strictEqual(kj(d).fest, 'Sonntag'); assert.strictEqual(w.lumenLesungen(d), w.LUMEN_LESUNGEN['2027-01-24']); assert.strictEqual(w.lumenHeiliger(d)[0], w.LUMEN_HEILIGE['1-24'][0]);
console.log(`Überlieferte Messe: ${geprueft.size} Schriftstellen in vier Bibeln, ${namen.size} Namen, 40 Jahre ohne Fehler`);
