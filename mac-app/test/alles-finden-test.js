// «Alles finden»: Treffer, Reihenfolge, Ausschnitte, und dass nichts Heikles oder Gesperrtes hineinkommt
const assert = require('assert'), fs = require('fs'), path = require('path');
const A = require('../lib/alles-finden');
const T = s => new Date(s).getTime(), jetzt = T('2026-12-22T10:00');
const roh = {
  dateitresor: { kategorien: { versicherungen: 'Versicherungen', ausweise: 'Ausweise' }, dokumente: [
    { id: 'd1', titel: 'Hausrat Police 2027', kat: 'versicherungen', text: 'Prämie für das Jahr 2027, Strasse 5', nummer: 'H-4711', notiz: '', name: 'scan.pdf', erstellt: T('2026-11-03'), geaendert: T('2026-11-03') },
    { id: 'd2', titel: 'Identitätskarte', kat: 'ausweise', text: '', erstellt: T('2025-01-03') }] },
  notizen: { ordner: [{ id: 'i', name: 'Ideen' }], notizen: [
    { id: 'n1', titel: 'Ferien', ordner: 'i', html: '<p>Velo in die <b>Grosse Straße</b> bringen</p><img src="data:image/png;base64,police">', geaendert: T('2026-12-20') },
    { id: 'n2', titel: 'Alte Police', html: '', geloescht: 5, geaendert: 1 }] },
  kalender: { termine: [{ id: 't1', t: 'Zahnarzt', datum: '2027-01-12', von: '14:30', ort: 'Bern' }, { id: 't2', t: 'Chorprobe', datum: '2025-01-07', von: '19:30', wdh: 'woechentlich' }],
    vorkommen: [{ id: 't2', s: '2026-12-29T19:30', wdh: true }, { id: 't2', s: '2027-01-05T19:30', wdh: true }],
    apple: [{ id: 'AB:1', t: 'Elternabend', s: '2020-03-01T18:00:00Z', a: false }, { id: 'AB:1', t: 'Elternabend', s: '2099-03-02T18:00:00Z', a: false }, { id: 'AB:1', t: 'Elternabend', s: '2099-03-01T18:00:00Z', a: false }] },
  aufgaben: { liste: [{ id: 'a1', t: 'Police kündigen', erledigt: true }, { id: 'a2', t: 'Police prüfen', erledigt: false }] },
  mail: { listen: { 'alle|INBOX': [{ konto: 'k1', ordner: 'INBOX', uid: 7, subject: 'Ihre neue Police', von: 'Muster Versicherung', date: '2026-12-01T09:00:00Z', vorschau: 'Im Anhang' }], 'k1|INBOX': [{ konto: 'k1', ordner: 'INBOX', uid: 7, subject: 'Ihre neue Police', date: '2026-12-01T09:00:00Z' }] } },
  tagebuch: { days: { '2026-12-10': { plus: 'Gutes Gespräch über Vertrauen', dank: ['Sonne', '', ''], rein: false, notfall: [{ gedanken: 'Geheimwort' }], sperren: [{ art: 'Geheimwort' }] }, '2026-12-11': { rein: true } } },
  kontakte: { kontakte: [{ id: 'k9', vn: 'Lukas', nn: 'Muster', tel: [{ a: 'mobil', w: '+41 79 123 45 67' }], mail: [], adr: [] }] }
};
const K = A.korpus(roh), S = q => A.suchen(K, q, { jetzt }), ids = q => S(q).flatMap(g => g.treffer.map(t => t.id));
const flach = m => m.map(x => x.t).join('');

// Ganze Frage, zusammengesetztes Wort
assert.deepEqual(A.woerter('Wo war die Versicherungspolice?'), ['versicherungspolice']);
assert.ok(ids('Wo war die Versicherungspolice?').includes('d1'));
assert.ok(ids("Where is my police?").includes('d1'));
// Dieselbe Mail nur einmal, Papierkorb und Bilddaten nie
assert.equal(ids('police').filter(x => x === 'k1|7|INBOX').length, 1);
assert.ok(!ids('police').includes('n1')); assert.ok(!ids('police').includes('n2'));
// Offenes vor Erledigtem
const auf = S('police').find(g => g.b === 'aufgaben').treffer.map(t => t.id); assert.deepEqual(auf, ['a2', 'a1']);
// Umlaute, ß, mehrere Wörter, Nummern, Telefon ohne Leerzeichen
assert.deepEqual(ids('identitatskarte'), ['d2']);
assert.ok(ids('pramie 2027').includes('d1')); assert.ok(ids('H-4711').includes('d1'));
assert.deepEqual(ids('0791234567'), ['k9']);
const n = S('grosse strasse').find(g => g.b === 'notizen').treffer[0];
assert.ok(n.auszug.some(x => x.m && x.t === 'Straße'), JSON.stringify(n.auszug));
// Markierung lässt den Text unverändert
assert.equal(flach(S('hausrat')[0].treffer[0].titel), 'Hausrat Police 2027');
// Termin mit Datum
assert.deepEqual([S('zahnarzt')[0].treffer[0].datum, S('zahnarzt')[0].treffer[0].zeit], ['2027-01-12', '14:30']);
// Reihen: nur der nächste Termin
assert.deepEqual(ids('chorprobe'), ['2026-12-29|t2']);
assert.equal(ids('elternabend').length, 1); assert.ok(ids('elternabend')[0].startsWith('2099-03-01|'));
// Tagebuch: normale Einträge ja, Notfälle und Sperren nie
assert.deepEqual(ids('vertrauen'), ['2026-12-10']); assert.deepEqual(ids('geheimwort'), []);
// Gesperrte Bereiche fehlen im Korpus und hinterlassen keine Spur
const nur = A.korpus({ kalender: roh.kalender }); assert.deepEqual(Object.keys(nur), ['kalender']); assert.deepEqual(A.suchen(nur, 'police'), []);
// Zu kurz, leer, Sonderzeichen
for (const q of ['', ' ', 'a', '((', '.*', '\\']) assert.deepEqual(S(q), []);
// Tempo: 200 lange Dokumente, 2000 Notizen
const lang = 'Vertrag über die Miete der Wohnung mit Nebenkosten und Prämien. '.repeat(1500);
const gross = { dateitresor: { dokumente: Array.from({ length: 200 }, (_, i) => ({ id: 'x' + i, titel: 'Dokument ' + i, text: lang })) }, notizen: { notizen: Array.from({ length: 2000 }, (_, i) => ({ id: 'y' + i, titel: 'Notiz ' + i, html: '<p>' + lang.slice(0, 900) + '</p>' })) } };
let t0 = Date.now(); const G = A.korpus(gross), bau = Date.now() - t0; t0 = Date.now(); A.suchen(G, 'nebenkosten miete'); const such = Date.now() - t0;
console.log('Korpus ' + bau + ' ms, Suche ' + such + ' ms'); assert.ok(such < 400, 'Suche zu langsam: ' + such);
// Läuft ohne Node (JavaScriptCore am iPhone) und schreibt oder lädt nichts
const quelle = fs.readFileSync(path.join(__dirname, '../lib/alles-finden.js'), 'utf8');
assert.ok(!/require\(|fetch\(|XMLHttp|localStorage|writeFile/.test(quelle)); assert.ok(!/passw(oe|ö)rter'/.test(quelle));
console.log('Alles finden: ok');
