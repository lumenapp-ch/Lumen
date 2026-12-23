// Prüft Kontakte und Kalender über Apples Schnittstellen (lib/apple-daten.js): nie über die Kontakte- oder Kalender-App,
// keine Kontakte gehen verloren. Ohne Angabe mit nachgebautem Hilfsprogramm (läuft überall); mit «--echt <Lumen Daten Helper>»
// zusätzlich am echten Mac mit echtem Adressbuch (nur auf Prüf-Rechnern: legt Kontakte und Termine an und löscht sie wieder).
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const AD = require('../lib/apple-daten'), KA = require('../lib/kontakte-apple'), K = require('../lib/kontakte'), T = require('../lib/termine');
const lib = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// Kein Weg mehr, der die Apps von selbst öffnet
assert.ok(!/osascript|Application\(/.test(lib('lib/kontakte-apple.js') + lib('lib/apple-daten.js')));
assert.strictEqual(lib('lib/termine.js').split("Application('Calendar')").length, 2, 'nur «im Kalender zeigen» öffnet die Kalender-App');
assert.ok(!/Application\('Contacts'\)/.test(lib('main.js')));

// Wie main.js (ktAppleAbgleich), nur ohne Speichern
async function abgleich(a, fragen) {
  const r = await KA.lesen(fragen); if (!r.ok) return r;
  const stand = KA.zeiten(a, r.kontakte), { raus, stat } = K.appleZusammen(a, r.kontakte); a.apple.stand = stand;
  if (a.apple.modus === 'beide' && stat.nachApple) {
    const w = await KA.schreiben(raus); assert.ok(w.ok, JSON.stringify(w));
    for (const k of raus.neu.concat(raus.aendern)) if (w.ids[k.id]) { k.apple = w.ids[k.id]; k.syncT = Math.max(Date.now(), k.geaendert); k.appleT = w.stand[k.apple][1]; }
    Object.assign(a.apple.stand, w.stand); stat.fehler = w.fehler;
  }
  return { ok: true, stat };
}
const pause = ms => new Promise(r => setTimeout(r, ms));
const T0 = 1000;

async function nachbau() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-daten-')), db = path.join(dir, 'db.json'), helfer = path.join(dir, 'helfer');
  fs.writeFileSync(helfer, `#!/usr/bin/env node
const fs = require('fs'), a = JSON.parse(fs.readFileSync(0, 'utf8')), d = JSON.parse(fs.readFileSync(${JSON.stringify(db)}, 'utf8'));
const o = x => process.stdout.write(JSON.stringify(x));
if (d.grund) return o({ ok: false, grund: d.grund === 'fragen' && a.fragen ? 'erlaubnis' : d.grund });
if (a.was === 'kontakteLesen') return o({ ok: true, kontakte: d.k });
const ids = {}, um = ({ lid, ...k }) => k; let fehler = 0;
for (const k of a.neu) { const id = 'N' + (++d.n) + ':ABPerson'; d.k.push({ ...um(k), id }); ids[k.lid] = id; }
for (const k of a.aendern) { const i = d.k.findIndex(x => x.id === k.id); if (i < 0 || d.k[i].vn === 'Gesperrt') { fehler++; continue; } d.k[i] = um(k); ids[k.lid] = k.id; }
d.k = d.k.filter(x => !a.loeschen.includes(x.id)); fs.writeFileSync(${JSON.stringify(db)}, JSON.stringify(d));
o({ ok: true, ids, fehler, kontakte: d.k.filter(k => Object.values(ids).includes(k.id)) });`, { mode: 0o755 });
  const lies = () => JSON.parse(fs.readFileSync(db, 'utf8')), setz = f => { const d = lies(); f(d); fs.writeFileSync(db, JSON.stringify(d)); };
  const A = (id, vn, nn, w, mehr) => ({ id, vn, nn, firma: '', geb: '', tel: w ? [{ w, l: '_$!<Mobile>!$_' }] : [], mail: [], adr: [], ...mehr });
  AD._testPfad(path.join(dir, 'fehlt')); assert.strictEqual((await KA.lesen()).grund, 'fehlt');
  AD._testPfad(helfer);
  fs.writeFileSync(db, JSON.stringify({ n: 0, k: [], grund: 'fragen' }));
  assert.strictEqual((await KA.lesen(false)).grund, 'fragen'); assert.strictEqual((await KA.lesen(true)).grund, 'erlaubnis');

  // Wechsel von 2.41: schon verknüpfte Kontakte mit Notiz, Gruppe und Beziehung bleiben genau so
  fs.writeFileSync(db, JSON.stringify({ n: 0, k: [A('A1:ABPerson', 'Maria', 'Muster', '079 1'), A('A2:ABPerson', 'Peter', 'Muster', '079 2'), A('A3:ABPerson', 'Eva', 'Muster', '079 33')] }));
  const v = (id, vn, w, mehr) => ({ vn, nn: 'Muster', tel: [{ a: 'mobil', w, al: '_$!<Mobile>!$_' }], apple: id, appleT: T0, syncT: T0 + 5, geaendert: T0 + 5, ...mehr });
  const a = K.bereinigen({ apple: { an: true, modus: 'beide' }, kontakte: [v('A1:ABPerson', 'Maria', '079 1', { notiz: 'Mag Rosen', gruppe: 'Familie', rel: 'Mama' }), v('A2:ABPerson', 'Peter', '079 22', { geaendert: T0 + 99 }), v('A3:ABPerson', 'Eva', '079 3', { notiz: 'Alt' })] });
  let r = await abgleich(a); const nimm = vn => a.kontakte.find(k => k.vn === vn);
  assert.strictEqual(a.kontakte.length, 3); assert.strictEqual(nimm('Maria').notiz, 'Mag Rosen'); assert.strictEqual(nimm('Maria').gruppe, 'Familie');
  assert.strictEqual(lies().k[1].tel[0].w, '079 22', 'in Lumen geändert: geht nach Apple');
  assert.strictEqual(nimm('Eva').tel[0].w, '079 33', 'in Apple geändert: kommt nach Lumen'); assert.strictEqual(nimm('Eva').notiz, 'Alt');
  r = await abgleich(a); assert.deepStrictEqual([r.stat.neu, r.stat.aktualisiert, r.stat.entfernt, r.stat.nachApple], [0, 0, 0, 0], 'danach ist Ruhe');
  assert.deepStrictEqual(K.bereinigen(JSON.parse(JSON.stringify(a))).apple.stand, a.apple.stand);

  // Auf beiden Seiten geändert: nichts geht verloren
  const m = nimm('Maria'); await pause(1100); m.mail = [{ a: 'privat', w: 'maria@beispiel.ch' }]; m.geaendert = Date.now(); setz(d => d.k[0].tel.push({ w: '031 555 55 55', l: '_$!<Home>!$_' }));
  await abgleich(a); assert.strictEqual(m.tel.length, 2); assert.strictEqual(lies().k[0].tel.length, 2); assert.strictEqual(lies().k[0].mail[0].w, 'maria@beispiel.ch');
  // Apple lehnt eine Änderung ab: Lumen behält sie und versucht sie später wieder
  setz(d => { d.k[1].vn = 'Gesperrt'; }); await abgleich(a); const g = nimm('Gesperrt'); g.nn = 'Neu'; g.geaendert = Date.now() + 5;
  for (let i = 0; i < 2; i++) { r = await abgleich(a); assert.strictEqual(r.stat.fehler, 1); assert.strictEqual(g.nn, 'Neu'); }
  setz(d => { d.k[1].vn = 'Peter'; });

  // Adressbuch plötzlich leer (iCloud abgemeldet): nichts löschen, nichts doppelt anlegen; danach geht es normal weiter
  const alle = lies().k; setz(d => { d.k = []; }); r = await abgleich(a); assert.strictEqual(r.stat.fehlen, 3); assert.strictEqual(a.kontakte.length, 3); assert.strictEqual(lies().k.length, 0);
  setz(d => { d.k = alle; }); r = await abgleich(a); assert.strictEqual(a.kontakte.length, 3); assert.ok(!r.stat.fehlen); assert.strictEqual(lies().k.length, 3);
  // Einer von mehreren in Apple gelöscht: hier auch weg. Viele auf einmal: behalten
  const viele = K.bereinigen({ apple: { an: true, modus: 'beide' }, kontakte: Array.from({ length: 20 }, (_, i) => v('V' + i, 'Nr' + i, '079 ' + i)) });
  const auf = n => Array.from({ length: n }, (_, i) => ({ id: 'V' + i, vn: 'Nr' + i, nn: 'Muster', tel: [{ a: 'mobil', w: '079 ' + i }], mail: [], adr: [], geb: '', t: T0 }));
  assert.strictEqual(K.appleZusammen(viele, auf(10)).stat.fehlen, 10); assert.strictEqual(viele.kontakte.length, 20);
  assert.strictEqual(K.appleZusammen(viele, auf(19)).stat.entfernt, 1); assert.strictEqual(viele.kontakte.length, 19);
  AD._testPfad(null); fs.rmSync(dir, { recursive: true });
  console.log('apple-daten-test: alles gut');
}

const laufen = n => { try { return execFileSync('/usr/bin/pgrep', ['-x', n], { encoding: 'utf8' }).trim(); } catch { return ''; } };
async function echt(helfer) {
  AD._testPfad(helfer);
  const zu = wo => { assert.strictEqual(laufen('Contacts'), '', 'Kontakte-App offen: ' + wo); assert.strictEqual(laufen('Calendar'), '', 'Kalender-App offen: ' + wo); };
  zu('vorher');
  let r = await KA.lesen(true); console.log('Lesen:', r.ok ? r.kontakte.length + ' Kontakte' : r); assert.ok(r.ok); const vorher = r.kontakte.length;
  const a = K.bereinigen({ apple: { an: true, modus: 'beide' }, kontakte: [
    { vn: 'Lukas', nn: 'Pruefung', firma: 'Beispiel AG', geb: '1990-05-10', notiz: 'nur in Lumen', tel: [{ a: 'mobil', w: '+41 79 111 22 33' }, { a: 'arbeit', w: '031 111 22 33' }], mail: [{ a: 'privat', w: 'lukas@beispiel.ch' }], adr: [{ a: 'privat', strasse: 'Kirchweg 3', plz: '3000', ort: 'Bern', land: 'Schweiz' }] },
    { vn: 'Anna', nn: 'Pruefung', geb: '--02-29' }] });
  r = await abgleich(a, true); assert.strictEqual(r.stat.fehler, 0); assert.strictEqual(a.kontakte.length, vorher + 2);
  const lukas = a.kontakte.find(k => k.vn === 'Lukas'), anna = a.kontakte.find(k => k.vn === 'Anna'); console.log('Kennung:', lukas.apple);
  r = await abgleich(a); assert.deepStrictEqual([r.stat.neu, r.stat.aktualisiert, r.stat.entfernt, r.stat.nachApple], [0, 0, 0, 0], 'nach dem Schreiben ist Ruhe: ' + JSON.stringify(r.stat));
  let da = (await KA.lesen()).kontakte.find(k => k.id === lukas.apple); assert.strictEqual(da.geb, '1990-05-10'); assert.strictEqual(da.tel.length, 2); assert.strictEqual(da.adr[0].ort, 'Bern'); assert.strictEqual(da.tel[1].a, 'arbeit');
  assert.strictEqual((await KA.lesen()).kontakte.find(k => k.id === anna.apple).geb, '--02-29');
  lukas.tel = [lukas.tel[0]]; lukas.nn = 'Pruefung-Neu'; lukas.geaendert = Date.now() + 1; await abgleich(a);
  da = (await KA.lesen()).kontakte.find(k => k.id === lukas.apple); assert.strictEqual(da.nn, 'Pruefung-Neu'); assert.strictEqual(da.tel.length, 1); assert.strictEqual(da.mail.length, 1);
  zu('nach den Kontakten');
  // Kalender
  const heute = new Date(), key = K.tagKey, in30 = new Date(heute); in30.setDate(in30.getDate() + 30);
  r = await T.appleLesen(key(heute), key(in30), true); console.log('Kalender:', JSON.stringify(r).slice(0, 400)); assert.ok(r.ok);
  const c = (r.kalender.find(k => k.schreibbar) || {}).name;
  if (c) {
    const morgen = new Date(heute); morgen.setDate(morgen.getDate() + 1); const d1 = key(morgen); morgen.setDate(morgen.getDate() + 1); const d2 = key(morgen), nach = new Date(morgen); nach.setDate(nach.getDate() + 1);
    const holen = async t => (await T.appleLesen(key(heute), key(in30))).events.filter(e => e.t === t);
    let w = await T.appleSchreiben('speichern', { c, t: 'Lumen ganz', ganz: true, datum: d1, bisDatum: d2, notiz: 'Notiz' }); assert.ok(w.ok, JSON.stringify(w));
    let e = await holen('Lumen ganz'); assert.strictEqual(e.length, 1); assert.strictEqual(key(new Date(e[0].s)), d1); assert.strictEqual(new Date(e[0].e).getTime(), new Date(key(nach) + 'T00:00').getTime()); assert.strictEqual(e[0].notiz, 'Notiz');
    w = await T.appleSchreiben('speichern', { id: e[0].id, c, t: 'Lumen Zeit', datum: d1, bisDatum: d1, von: '14:00', bis: '15:30', ort: 'Bern' }); assert.ok(w.ok, JSON.stringify(w));
    e = await holen('Lumen Zeit'); assert.strictEqual(e.length, 1); assert.strictEqual(new Date(e[0].e) - new Date(e[0].s), 90 * 60000); assert.strictEqual(e[0].a, false); assert.strictEqual(e[0].ort, 'Bern');
    assert.ok((await T.appleSchreiben('loeschen', { id: e[0].id, c })).ok); assert.strictEqual((await holen('Lumen Zeit')).length, 0);
  } else console.log('Kein beschreibbarer Kalender auf diesem Rechner');
  zu('nach dem Kalender');
  // Passen die Kennungen zu denen, die Lumen bis 2.41 über die Kontakte-App gelernt hat? (nur Auskunft, öffnet die App)
  try { const alt = execFileSync('/usr/bin/osascript', ['-l', 'JavaScript', '-e', "JSON.stringify(Application('Contacts').people.id())"], { encoding: 'utf8', timeout: 90000 }); console.log('Kennungen über die Kontakte-App:', alt.trim().slice(0, 400), 'gleich:', alt.includes(lukas.apple)); } catch (e) { console.log('Vergleich mit der Kontakte-App nicht möglich:', String(e.stderr || e.message).slice(0, 200)); }
  a.apple.weg = [lukas.apple, anna.apple]; a.kontakte = a.kontakte.filter(k => k !== lukas && k !== anna); await abgleich(a);
  assert.strictEqual((await KA.lesen()).kontakte.length, vorher);
  console.log('apple-daten-test --echt: alles gut');
}
(async () => { await nachbau(); const i = process.argv.indexOf('--echt'); if (i > 0) await echt(path.resolve(process.argv[i + 1])); })().catch(e => { console.error(e); process.exit(1); });
