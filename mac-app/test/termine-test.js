// Prüft eigene Termine: Speichern, Wiederholungen, Erinnerungen (Apple-Kalender: test/apple-daten-test.js)
const assert = require('assert'), os = require('os'), fs = require('fs'), path = require('path');
const { Termine } = require('../lib/termine');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'termine-'));
const T = new Termine(dir);
assert.strictEqual(T.setzen({ t: '' , datum: '2026-12-19' }).ok, false);
const r1 = T.setzen({ t: 'Zahnarzt', datum: '2026-12-22', von: '14:00', bis: '15:00', ort: 'Bern', erin: 30 });
assert.ok(r1.ok);
T.setzen({ t: 'Joggen', datum: '2026-12-01', von: '07:30', bis: '08:15', wdh: 'woechentlich' });
T.setzen({ t: 'Miete', datum: '2026-01-31', ganz: true, wdh: 'monatlich' });
T.setzen({ t: 'Ferien', datum: '2026-12-27', bisDatum: '2026-12-30', ganz: true });
T.setzen({ t: 'Geburtstag', datum: '2020-03-05', ganz: true, wdh: 'jaehrlich', wdhBis: '2027-12-31' });
const dez = T.vorkommen('2026-12-01', '2027-01-01');
assert.strictEqual(dez.filter(x => x.t === 'Joggen').length, 5, 'Joggen jeden Dienstag im Dezember');
assert.strictEqual(dez.find(x => x.t === 'Miete').s, '2026-12-31T00:00');
assert.strictEqual(dez.find(x => x.t === 'Ferien').e, '2026-12-31T00:00');
assert.strictEqual(T.vorkommen('2027-02-01', '2027-03-01').find(x => x.t === 'Miete').s, '2027-02-28T00:00', 'Monatsende im Februar');
assert.strictEqual(T.vorkommen('2028-03-01', '2028-04-01').filter(x => x.t === 'Geburtstag').length, 0, 'Wiederholung endet');
assert.strictEqual(T.vorkommen('2026-12-01', '2027-01-01', 'bern').length, 1, 'Suche');
// Datei neu lesen
const T2 = new Termine(dir); assert.strictEqual(T2.laden().termine.length, 5);
// Erinnerung 30 Minuten vorher, nur einmal
assert.strictEqual(T2.faellig(new Date(2026, 11, 22, 13, 20)).length, 0);
assert.strictEqual(T2.faellig(new Date(2026, 11, 22, 13, 31)).length, 1);
assert.strictEqual(T2.faellig(new Date(2026, 11, 22, 13, 32)).length, 0);
assert.strictEqual(T2.faellig(new Date(2026, 11, 22, 14, 30)).length, 0, 'zu spät: keine Flut nach dem Aufwachen');
T2.loeschen(r1.id); assert.strictEqual(new Termine(dir).laden().termine.length, 4);
// Aus einer Reihe nur einen Tag löschen; Bearbeiten und Neuladen behalten die Lücke
{
  const T = new Termine(fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-aus-'))), r = T.setzen({ t: 'Chorprobe', datum: '2026-12-02', von: '19:30', bis: '21:00', wdh: 'woechentlich' });
  const tage = x => x.vorkommen('2026-12-01', '2027-01-01').map(y => y.s.slice(8, 10)).join();
  assert.strictEqual(tage(T), '02,09,16,23,30'); assert.ok(T.einmalWeg(r.id, '2026-12-16').ok); assert.strictEqual(tage(T), '02,09,23,30');
  T.setzen({ id: r.id, t: 'Chor', datum: '2026-12-02', von: '20:00', bis: '21:00', wdh: 'woechentlich' }); assert.strictEqual(tage(T), '02,09,23,30', 'nach dem Bearbeiten');
  assert.strictEqual(tage(new Termine(path.dirname(T.datei))), '02,09,23,30', 'nach dem Neustart');
  assert.strictEqual(T.einmalWeg('gibtsnicht', '2026-12-16').ok, false); assert.strictEqual(T.einmalWeg(r.id, 'quatsch').ok, false);
  const z = T.setzen({ t: 'Zweimal', datum: '2026-12-01', von: '08:00', bis: '09:00', wdh: 'taeglich', wdhBis: '2026-12-02' });
  T.einmalWeg(z.id, '2026-12-01'); T.einmalWeg(z.id, '2026-12-02'); assert.ok(!T.laden().termine.some(x => x.id === z.id), 'nichts mehr übrig: Reihe ganz weg');
  fs.rmSync(path.dirname(T.datei), { recursive: true });
}
fs.rmSync(dir, { recursive: true });
console.log('termine: alle Prüfungen bestanden');
