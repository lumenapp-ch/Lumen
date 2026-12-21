// Umzug und Sicherung wirklich zurückspielen: neuer Mac, alte Sicherung auf dem aktuellen Mac, alte Formate, kaputte Dateien.
// Aufruf: node test/umzug-test.js (jedes «Gerät» hat einen eigenen Tresor-Schlüssel, wie zwei echte Macs)
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path');
const L = n => require('../lib/' + n);
const U = L('umzug'), td = L('tagebuch-datei'), Z = L('tagebuch-zusammen'), pwLib = L('passwoerter'), pf = L('profil');
const PW = 'geheimes-passwort', T0 = Date.now() - 5 * 864e5, BILD = 'data:image/png;base64,iVBORw0KGgo=';
const mac = () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lu-umzug-')); return { dir, ss: L('tresor').create(dir, { platform: 'linux' }) }; };
const J = (m, n, o) => fs.writeFileSync(path.join(m.dir, n), JSON.stringify(o)), lies = (m, n) => JSON.parse(fs.readFileSync(path.join(m.dir, n), 'utf8'));
const geheim = (m, n, o) => td.schreiben(path.join(m.dir, n), o, m.ss), offen = (m, n) => td.lesen(path.join(m.dir, n), m.ss).daten;
const rueber = (a, b, opt) => U.einspielen(b.dir, b.ss, U.oeffnen(JSON.parse(JSON.stringify(U.packen(a.dir, a.ss, PW))), PW), opt);
const heute = '2026-12-21';

const alt = mac();
geheim(alt, 'tagebuch.json', { days: { '2026-12-01': { notizen: 'Erster' }, [heute]: { _t: T0, notizen: 'Heute am alten Mac', rein: false } }, config: { v19: true, _t: T0, why: 'Familie', routine: ['Beten'] }, milestones: [7],
  plaene: { reinheit: { id: 'reinheit', start: '2026-12-01', done: { 1: 1, 2: 1 }, _t: T0 } }, kurs: { start: '2026-12-05', done: { 1: 'x' }, _t: T0 }, zeitweg: { r: { a: 1 } }, schwerePlan: { abend: { t: 'Spazieren', _t: T0 } }, programmeFrueher: [{ id: 'x' }] });
J(alt, 'notizen.json', { ordner: [{ id: 'rez', name: 'Rezepte' }], notizen: [{ id: 'n1', geaendert: T0, titel: 'Alt' }, { id: 'beide', geaendert: T0, titel: 'ältere Fassung' }] });
J(alt, 'webapps.json', [{ id: 'w_chor', url: 'https://chor.example.org/', host: 'chor.example.org', name: 'Chor' }, { id: 'w_zu', url: 'https://gesperrt.example/', host: 'gesperrt.example', name: 'X' }]);
J(alt, 'werkzeuge.json', { start: ['w_chor'], leiste: ['notizen', 'w_chor', 'tagebuch'], leisteGewaehlt: true });
J(alt, 'dokumente.json', { zuletzt: [{ pfad: '/Users/alt/a.pdf' }], notizen: { 'a.pdf|9': [{ t: 'Wichtig' }] }, entwurf: {}, unterschriften: [BILD] });
J(alt, 'ermutigungen.json', [{ t: 'Mut', d: 1, at: T0 }]);
J(alt, 'termine.json', { termine: [{ id: 'term1', t: 'Zahnarzt', geaendert: T0 }] });
J(alt, 'mail.json', { user: 'lukas@example.org', imapHost: 'imap.example.org', pass: alt.ss.encryptString('mailpw').toString('base64') }); // Format mit einem Konto
{ const p = pwLib.create(alt.dir, alt.ss); p.put({ host: 'a.ch', user: 'lukas', pw: 'eins' }); p.put({ host: 'a.ch', user: 'lukas', pw: 'zwei' }); p.never('bank.ch');
  const q = pf.create(alt.dir, alt.ss); q.setAdresse({ 'given-name': 'Lukas', 'postal-code': '8000' }); q.setFoto(BILD); }

// 1. Neuer Mac, schon ein paar Stunden benutzt
{
  const neu = mac(), jetzt = Date.now();
  geheim(neu, 'tagebuch.json', { days: { [heute]: { _t: jetzt, zeit: { surf: 600, ablenkung: 0 }, tasks: [[{ t: '', d: false }]] } }, config: { v19: true, _t: jetzt, routine: [] }, plaene: { reinheit: { id: 'reinheit', start: heute, done: {}, _t: jetzt } } });
  J(neu, 'notizen.json', { ordner: [], notizen: [{ id: 'neu', geaendert: jetzt, titel: 'Neu' }, { id: 'beide', geaendert: jetzt, titel: 'neuere Fassung' }] });
  J(neu, 'termine.json', { termine: [{ id: 'neut', t: 'Neu', geaendert: jetzt }] });
  J(neu, 'mail.json', { konten: [{ id: 'k1', user: 'zweite@example.org', pass: neu.ss.encryptString('b').toString('base64') }] });
  J(neu, 'werkzeuge.json', { leiste: ['w_neu'] });
  pwLib.create(neu.dir, neu.ss).put({ host: 'neu.ch', user: 'lukas', pw: 'drei' });
  pf.create(neu.dir, neu.ss).setAdresse({ 'family-name': 'Muster' });
  const fehler = [];
  rueber(alt, neu, { fehler, webApps: l => l.filter(w => w.id !== 'w_zu') });
  assert.deepEqual(fehler, []);
  const t = offen(neu, 'tagebuch.json');
  assert.equal(t.days[heute].notizen, 'Heute am alten Mac'); assert.equal(t.days[heute].rein, false); assert.equal(t.days[heute].zeit.surf, 600); assert.ok(t.days['2026-12-01']);
  assert.equal(t.config.why, 'Familie'); assert.deepEqual(t.config.routine, ['Beten']);
  assert.equal(Object.keys(t.plaene.reinheit.done).length, 2, 'Fortschritt im Weg bleibt'); assert.ok(t.kurs.done[1] && t.zeitweg.r.a && t.schwerePlan.abend && t.programmeFrueher.length === 1);
  const n = lies(neu, 'notizen.json'); assert.deepEqual(n.notizen.map(x => x.titel).sort(), ['Alt', 'Neu', 'neuere Fassung']); assert.equal(n.ordner[0].id, 'rez');
  assert.deepEqual(lies(neu, 'webapps.json').map(w => w.id), ['w_chor'], 'gesperrte Web-App kommt nicht durch');
  assert.deepEqual(lies(neu, 'werkzeuge.json').leiste, ['notizen', 'w_chor', 'tagebuch', 'w_neu']);
  const d = lies(neu, 'dokumente.json'); assert.ok(d.notizen['a.pdf|9'] && d.unterschriften.length === 1 && !d.zuletzt);
  assert.equal(lies(neu, 'ermutigungen.json').length, 1); assert.equal(lies(neu, 'termine.json').termine.length, 2);
  const p = pwLib.create(neu.dir, neu.ss), a = p.list().find(x => x.host === 'a.ch');
  assert.equal(p.list().length, 2); assert.equal(p.get(a.id), 'zwei'); assert.equal(p.getFrueher(a.id, 0), 'eins'); assert.equal(p.state('bank.ch', 'x', 'y'), 'never');
  const q = pf.create(neu.dir, neu.ss); assert.deepEqual(q.adresse(), { 'family-name': 'Muster', 'given-name': 'Lukas', 'postal-code': '8000' }); assert.equal(q.foto(), BILD);
  const m = lies(neu, 'mail.json').konten; assert.equal(m.length, 2); assert.equal(new Set(m.map(k => k.id)).size, 2); assert.equal(neu.ss.decryptString(Buffer.from(m[1].pass, 'base64')), 'mailpw');
  // Zweimal laden ändert nichts mehr
  const vor = JSON.stringify(lies(neu, 'notizen.json')); rueber(alt, neu, { fehler }); assert.equal(JSON.stringify(lies(neu, 'notizen.json')), vor); assert.equal(pwLib.create(neu.dir, neu.ss).list().length, 2);
}
// 2. Leerer neuer Mac: alles unverändert da
{ const neu = mac(); rueber(alt, neu); assert.equal(offen(neu, 'tagebuch.json').days[heute].notizen, 'Heute am alten Mac'); assert.equal(lies(neu, 'notizen.json').notizen.length, 2); assert.equal(pwLib.create(neu.dir, neu.ss).list().length, 1); }
// 3. Alte Sicherung auf demselben Mac: später Geschriebenes und geänderte Passwörter bleiben
{
  const paket = JSON.parse(JSON.stringify(U.packen(alt.dir, alt.ss, PW)));
  const p = pwLib.create(alt.dir, alt.ss); p.put({ host: 'a.ch', user: 'lukas', pw: 'drei' });
  const t = offen(alt, 'tagebuch.json'); t.days[heute].notizen = 'Später geändert'; t.days[heute]._t = Date.now(); t.config.why = 'Neues Warum'; geheim(alt, 'tagebuch.json', t);
  U.einspielen(alt.dir, alt.ss, U.oeffnen(paket, PW));
  assert.equal(offen(alt, 'tagebuch.json').days[heute].notizen, 'Später geändert'); assert.equal(offen(alt, 'tagebuch.json').config.why, 'Neues Warum');
  const q = pwLib.create(alt.dir, alt.ss), a = q.list()[0]; assert.equal(q.get(a.id), 'drei'); assert.equal(a.frueher.length, 2);
  // Falsches Passwort und beschädigte Datei: Fehler, bevor irgendetwas geschrieben wird
  assert.throws(() => U.oeffnen(paket, 'falsch-falsch')); assert.throws(() => U.oeffnen({ ...paket, data: 'AAAA' + paket.data.slice(4) }, PW)); assert.throws(() => U.oeffnen({ lumen: 'tagebuch' }, PW));
}
// 4. Ältere Tagebuch-Form (ein einzelner Plan) und eine kaputte Datei: der Rest kommt trotzdem
{
  const t = Z.wiederherstellen({ days: {}, config: { v19: true } }, { days: { a: { x: 1 } }, programm: { id: 'reinheit', start: '2026-01-01', done: { 1: 1 } } }); assert.ok(t.plaene.reinheit.done[1] && !t.programm);
  const neu = mac(), fehler = []; fs.writeFileSync(path.join(neu.dir, 'tagebuch.json'), '{"lumenTagebuch":1,"d":"kaputt"}');
  U.einspielen(neu.dir, neu.ss, { files: { 'tagebuch.json': { days: {} }, 'aufgaben.json': { liste: [{ id: 'a' }] } } }, { fehler });
  assert.equal(fehler.length, 1); assert.equal(lies(neu, 'aufgaben.json').liste.length, 1); assert.ok(fs.readFileSync(path.join(neu.dir, 'tagebuch.json'), 'utf8').includes('kaputt'), 'nicht lesbares Tagebuch bleibt unberührt');
  J(neu, 'passwoerter.json', { items: [{ id: 'x', host: 'x.ch', user: '', pw: Buffer.from('v10kaputt').toString('base64') }] }); fs.rmSync(path.join(neu.dir, 'tagebuch.json'));
  const fehlt = []; U.packen(neu.dir, neu.ss, PW, { fehlt }); assert.equal(fehlt.length, 1, 'nicht lesbare Einträge werden gemeldet');
}
console.log('Umzug und Sicherung: bestanden');
