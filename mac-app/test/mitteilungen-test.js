// Regeln zu «Mitteilungen und Zeiten» (lib/mitteilungen.js): node test/mitteilungen-test.js
process.env.TZ = 'Europe/Zurich';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const M = require('../lib/mitteilungen');
const D = s => new Date(s.length > 10 ? s : s + 'T12:00:00'), ids = l => l.map(x => x.id).sort(), hm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const DO = '2026-12-24', leer = { days: {}, config: {} };
const tage = (von, n, x) => Object.fromEntries(Array.from({ length: n }, (_, i) => { const d = D(von); d.setDate(d.getDate() + i); return [d.toISOString().slice(0, 10), x]; }));
const morgen = { config: { routine: ['Beten', 'Bewegen'] }, days: { '2026-12-23': { routine: { Beten: true } } } };

// Themen: alles an, kaputte Datei schadet nicht, Unbekanntes fällt weg
for (const x of [null, 'x', [], { themen: 5, aus: 'mail', vorher: 7, still: 'heute' }]) assert.deepStrictEqual(M.sauber(x), M.sauber({}));
assert.deepStrictEqual(M.sauber({ aus: ['mail', 'schutz'] }).aus, ['mail']);
assert.strictEqual(M.darf({}, 'mail', D(DO)), true); assert.strictEqual(M.darf({ aus: ['mail'] }, 'mail', D(DO)), false); assert.strictEqual(M.darf({ themen: { mail: false } }, 'chats', D(DO)), false);
// Heute still gilt bis 4 Uhr früh, danach ist alles wieder normal
assert.strictEqual(M.darf({ still: DO }, 'kalender', D(DO)), false); assert.strictEqual(M.darf({ still: DO }, 'kalender', D('2026-12-25T02:00')), false); assert.strictEqual(M.darf({ still: DO }, 'kalender', D('2026-12-25T07:00')), true);
// Diskret nennt weder Namen noch Inhalt, schwere Momente nie
assert.ok(!/Anna|Zahn/.test(JSON.stringify(M.text({ diskret: true }, 'kalender', 'Anna', 'Zahnarzt'))));
assert.strictEqual(M.text({}, 'schwer', 'x', 'y').titel, 'Kurze Pause?'); assert.deepStrictEqual(M.text({}, 'mail', 'a', 'b'), { titel: 'a', text: 'b' });

// Frühere Einstellungen gelten weiter
const alt = M.uebernehmen({ mitteilungen: false }, { morning: '', weekReview: '' }, {});
assert.deepStrictEqual([alt.themen.mail, alt.aus], [false, ['morgen', 'woche']]);
assert.strictEqual(M.uebernehmen({}, { evening: '' }, {}).themen.schlaf, false, 'wer am Abend nichts wollte, bekommt auch keinen Hinweis zur Bettzeit');
assert.ok(M.schlafSauber({ an: true, ab: '22:30', bis: '06:30' }).plan.every(n => n.ab === '22:30' && n.bis === '06:30'), 'eine Zeit für alle Tage bleibt');
assert.strictEqual(M.schlafSauber({}).an, false); assert.strictEqual(M.schlafSauber({}).plan[5].ab, '23:00');
const ueb = M.schlafUebernehmen({}, { morning: '06:00', evening: '22:00' }); assert.ok(ueb.plan.every(n => n.ab === '22:30' && n.bis === '05:45'));
assert.strictEqual(M.schlafUebernehmen({}, { morning: '07:00', evening: '21:30' }).plan[1].ab, '22:15', 'die alte Vorgabe zählt nicht als Wahl');

// Wochenplan: jede Nacht gehört zum Abend davor, auch nach Mitternacht
const plan = { an: true, plan: [0, 1, 2, 3, 4, 5, 6].map(d => d === 5 ? { ab: '00:30', bis: '09:00' } : { ab: '22:00', bis: '06:00' }) };
assert.strictEqual(M.imSchlaf(plan, D('2026-12-24T21:59')), false); assert.strictEqual(M.imSchlaf(plan, D('2026-12-24T22:00')), true); assert.strictEqual(M.imSchlaf(plan, D('2026-12-25T05:59')), true); assert.strictEqual(M.imSchlaf(plan, D('2026-12-25T06:00')), false);
assert.strictEqual(M.imSchlaf(plan, D('2026-12-26T00:15')), false, 'Freitag erst nach Mitternacht'); assert.strictEqual(M.imSchlaf(plan, D('2026-12-26T08:59')), true);
assert.strictEqual(M.imSchlaf({ ...plan, an: false }, D('2026-12-24T23:00')), false);
const sp = { ...plan, spaeter: DO }; assert.strictEqual(M.imSchlaf(sp, D('2026-12-24T22:20')), false); assert.strictEqual(M.imSchlaf(sp, D('2026-12-24T22:31')), true); assert.strictEqual(M.imSchlaf(sp, D('2026-12-26T22:05')), true, 'nur heute');
assert.strictEqual(M.heutige(plan, D('2026-12-25T02:00')).tag, DO);
assert.ok(M.ab22(M.schlafSauber({})).plan.every(n => n.ab === '22:00')); assert.strictEqual(M.ab22(plan) === null, false); assert.strictEqual(M.ab22({ an: true, ab: '21:30', bis: '06:00' }), null);

// Morgenroutine: nicht gewählt, gemacht, eine Woche nicht gemacht, wieder geweckt
const stand = (dd, roh, d) => M.morgenStand(dd, roh, D(d || DO));
assert.strictEqual(stand(leer), 'keine'); assert.strictEqual(stand({ days: {}, config: { routine: [] } }), 'keine'); assert.strictEqual(stand(morgen), 'an');
assert.strictEqual(stand(morgen, {}, '2026-12-23'), 'gemacht');
const lang = { config: morgen.config, days: tage('2026-12-01', 23, { plus: 'x' }) };
assert.strictEqual(stand(lang), 'ruht'); assert.strictEqual(stand(lang, { wieder: DO }), 'an'); assert.strictEqual(stand(lang, { wieder: DO }, '2026-12-31'), 'ruht');
assert.strictEqual(stand({ config: { routinen: { morgen: { s: ['Wasser'], an: false } } }, days: {} }), 'keine', '«ruht» auf «Meine Routinen»');
assert.strictEqual(stand({ config: { routinen: { morgen: { s: ['Wasser'] } } }, days: { [DO]: { routinen: { morgen: { t: ['Wasser'] } } } } }), 'gemacht');

// Mac und Windows: am Abend genau eine Mitteilung, morgens nur mit Routine
const tag = (roh, schlaf, dd, d = DO) => M.faellig(roh, schlaf, dd, D(d + 'T00:00'), D(d + 'T23:59'));
let l = tag({}, {}, leer); assert.strictEqual(l.length, 1); assert.deepStrictEqual([l[0].titel, hm(l[0].wann), l[0].seite], ['Bald ist Bettzeit', '21:45', 'tagebuch']); assert.match(l[0].text, /^Um 22:15 Uhr .*Rückblick\.$/);
l = tag({}, {}, morgen); assert.deepStrictEqual(l.map(x => x.art), ['morgen', 'bett']); assert.strictEqual(hm(l[0].wann), '06:30');
assert.strictEqual(tag({}, {}, { config: morgen.config, days: { [DO]: { routine: { Beten: true } } } }).length, 1, 'schon gemacht');
assert.match(tag({}, {}, { config: {}, days: { [DO]: { plus: 'gut' } } })[0].text, /Leg den Bildschirm/, 'Rückblick schon geschrieben');
assert.strictEqual(tag({ themen: { schlaf: false } }, {}, leer)[0].titel, 'Dein Rückblick'); assert.strictEqual(tag({ themen: { schlaf: false, tag: false } }, {}, leer).length, 0);
assert.strictEqual(tag({ still: DO }, {}, morgen).length, 0); assert.strictEqual(hm(tag({ vorher: 60 }, {}, leer)[0].wann), '21:15');
assert.deepStrictEqual(tag({}, {}, leer, '2026-12-27').map(x => x.art).sort(), ['bett', 'woche']);
const ar = { config: { routinen: { abend: { s: ['Handy weg'] } } }, days: {} }; assert.match(tag({}, {}, ar)[0].text, /Abendroutine/); assert.strictEqual(tag({}, {}, ar)[0].seite, 'routinen');
l = M.faellig({}, plan, leer, D('2026-12-25T23:00'), D('2026-12-26T00:01')); assert.strictEqual(l.length, 1, 'Bettzeit 0:30 meldet sich um Mitternacht'); assert.strictEqual(M.faellig({}, plan, leer, D('2026-12-26T00:01'), D('2026-12-26T00:40')).length, 0, 'nur einmal');

// iPhone: Der Plan im Voraus ergibt an jedem Tag dasselbe wie am Mac
function kommt(g, von, tageN) {
  const out = [];
  for (let i = 0; i < tageN; i++) { const d = new Date(von.getFullYear(), von.getMonth(), von.getDate() + i), k = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    for (const x of g) if (x.datum ? x.datum === k : x.w === d.getDay()) { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), x.h, x.m); if (t > von) out.push(k + ' ' + hm(t) + ' ' + x.titel + '|' + x.text); } }
  return out.sort();
}
const mac = (roh, s, dd, von, n) => M.faellig ? Array.from({ length: n }, (_, i) => new Date(von.getFullYear(), von.getMonth(), von.getDate() + i)).flatMap((d, i) => {
  const ab = i ? d : von, bis = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59); return M.faellig(roh, s, dd, new Date(ab.getTime() - (i ? 1 : 0)), bis).map(x => { const w = x.wann; return [w.getFullYear(), String(w.getMonth() + 1).padStart(2, '0'), String(w.getDate()).padStart(2, '0')].join('-') + ' ' + hm(w) + ' ' + x.titel + '|' + x.text; });
}).sort() : [];
for (const uhr of ['01:00', '08:00', '21:50', '23:30']) for (const [n, roh, s, dd] of [
  ['leer', {}, {}, leer], ['mit Morgen', {}, {}, morgen], ['still', { still: DO }, {}, morgen], ['später', {}, { ...plan, spaeter: DO }, leer], ['nach Mitternacht', {}, plan, morgen],
  ['Rückblick gemacht', {}, {}, { config: {}, days: { [DO]: { plus: 'x' } } }], ['ohne Schlaf', { themen: { schlaf: false }, aus: ['woche'] }, {}, leer], ['alles aus', { themen: { schlaf: false, tag: false } }, {}, morgen]]) {
  const von = D(DO + 'T' + uhr), g = M.geplant(roh, s, dd, von);
  assert.ok(g.length <= 20, n + ': ' + g.length + ' geplant'); assert.strictEqual(new Set(ids(g)).size, g.length, n + ': Kennung doppelt');
  // Der Morgen nach einer Woche Pause hängt davon ab, was bis dahin geschieht: beide Seiten ohne Eintrag gerechnet
  assert.deepStrictEqual(kommt(g, von, 14), mac(roh, s, dd, von, 14), n + ' um ' + uhr);
}

// Abschluss des Tages: nie später als die Mitteilung am Abend, nie vor 18 Uhr
assert.strictEqual(M.abschlussAb({}, {}, {}, D(DO)), '21:00'); assert.strictEqual(M.abschlussAb({}, { an: true, ab: '20:30', bis: '05:00' }, {}, D(DO)), '20:00'); assert.strictEqual(M.abschlussAb({}, plan, { abschlussAb: '22:30' }, D('2026-12-25')), '22:30');

// Befehle der Seite
const b = (roh, s, cmd, arg, d = DO) => M.befehl(roh, s, leer, cmd, arg, D(d));
assert.strictEqual(b({}, {}, 'thema', { k: 'mail', an: false }).cfg.themen.mail, false); assert.strictEqual(b({}, {}, 'thema', { k: 'schutz', an: false }), null); assert.strictEqual(b({}, {}, 'unbekannt'), null);
assert.deepStrictEqual(b({ themen: { menschen: false }, aus: ['geburtstage', 'ermutigung'] }, {}, 'thema', { k: 'menschen', an: true }).cfg.aus, [], 'wieder einschalten zeigt wieder etwas');
assert.strictEqual(b({}, {}, 'spaeter', { an: true }).schlaf.spaeter, DO); assert.strictEqual(M.ansicht({}, b({}, {}, 'spaeter', { an: true }).schlaf, leer, D(DO)).spaeter, true);
assert.strictEqual(b({}, {}, 'plan', { plan: Array(7).fill({ ab: '25:00', bis: 'x' }) }).schlaf.plan[1].ab, '22:15', 'Unsinn ändert nichts');
assert.strictEqual(M.ansicht({}, {}, leer, D('2026-12-25T01:00')).abend, 4);

// Läuft ohne Node (JavaScriptCore am iPhone)
const c = vm.createContext({}); vm.runInContext('var MT = (function () { var module = { exports: {} };\n' + fs.readFileSync(path.join(__dirname, '../lib/mitteilungen.js'), 'utf8') + '\nreturn module.exports; })();', c);
assert.strictEqual(vm.runInContext('MT.geplant({}, {}, {}, new Date()).length > 0', c), true);
console.log('Mitteilungen und Wochenplan: Regeln ok');
