// Freigabe-Codes: Der Wächter prüft sie selbst, jeder gilt einmal, und nach zu vielen falschen ist Schluss.
// node test/freigabe-code-test.js
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), assert = require('assert');
const totp = require('../lib/totp'), begleiter = require('../lib/begleiter');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-code-'));
let t = Date.UTC(2026, 0, 5, 12);
const neu = () => { const x = require('../lib/schutz').create({ dir, app: path.join(dir, 'gibtsnicht.app'), plist: path.join(dir, 'x.plist'), win: false, root: false, now: () => t }); x.setupInbox(); return x; };
let schutz = neu();
const key = crypto.randomBytes(20);
const frage = async (cmd, mehr) => {
  const id = crypto.randomBytes(16).toString('hex');
  fs.writeFileSync(path.join(schutz.INBOX, cmd + '-' + id + '.json'), JSON.stringify({ cmd, id, ...mehr }));
  await schutz.inbox();
  return JSON.parse(fs.readFileSync(path.join(dir, 'antwort', id + '.json'))).ergebnis;
};
const richtig = () => totp.code(key, totp.windowNow(t));
const falsch = () => { const gut = [-1, 0, 1].map(d => totp.code(key, totp.windowNow(t) + d)); let c = 0; while (gut.includes(String(c).padStart(6, '0'))) c++; return String(c).padStart(6, '0'); };
(async () => {
  assert.strictEqual(await frage('freigabeCode', { code: '000000' }), 'keinSchluessel');
  fs.writeFileSync(path.join(dir, 'freigabe.key'), key.toString('hex'));
  const c = richtig();
  assert.strictEqual(await frage('freigabeCode', { code: c }), 'ok');
  assert.strictEqual(await frage('freigabeCode', { code: c }), 'falsch', 'jeder Code gilt nur einmal');
  // Antwort-Code auf eine Anfrage
  const a = 'ab'.repeat(8), z = 'example.ch';
  assert.strictEqual(await frage('freigabeCode', { code: begleiter.anfrageCode(key, a, z, 'immer'), a, z }), 'immer');
  assert.strictEqual(await frage('anfrage', { code: begleiter.anfrageCode(key, a, z, 'stunde'), a, z }), 'stunde');
  // Grenze pro Viertelstunde, gemeinsam für alle Stellen, auch nach einem Neustart des Wächters
  t += 60 * 60000;
  for (let i = 0; i < 10; i++) assert.strictEqual(await frage(['freigabeCode', 'anfrage'][i % 2], { code: falsch(), a, z }), 'falsch');
  assert.strictEqual(await frage('freigabeCode', { code: richtig() }), 'zuviele');
  assert.strictEqual(await frage('pinNeu', { code: richtig(), pin: 'neues-passwort' }), 'zuviele');
  schutz = neu();
  assert.strictEqual(await frage('freigabeCode', { code: richtig() }), 'zuviele');
  // Grenze pro Tag
  let n = 11;
  for (; n < 200; n++) { t += 5 * 60000; if (await frage('freigabeCode', { code: falsch() }) === 'zuviele' && n > 60) break; }
  assert.ok(JSON.parse(fs.readFileSync(path.join(dir, 'code-versuche.json'))).length <= 40);
  t += 25 * 3600000;
  assert.strictEqual(await frage('freigabeCode', { code: richtig() }), 'ok');
  // Nichts Lesbares über gültige Codes
  assert.ok(!fs.existsSync(path.join(dir, 'codes.json')));
  if (process.platform !== 'win32') assert.strictEqual(fs.statSync(path.join(dir, 'code-versuche.json')).mode & 0o077, 0);
  // Antrag zum Entfernen verfällt nach 20 falschen Codes
  const senden = async (cmd, mehr) => { const id = crypto.randomBytes(16).toString('hex'); fs.writeFileSync(path.join(schutz.INBOX, cmd + '-' + id + '.json'), JSON.stringify({ cmd, id, ...mehr })); await schutz.inbox(); };
  const stand = () => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'entfernen.json'))); } catch { return null; } };
  await senden('start'); t += 25 * 3600000; await senden('senden');
  assert.strictEqual(stand().status, 'gesendet');
  for (let i = 0; i < 20; i++) { if (i % 5 === 0) t += 3600000; await senden('code', { code: falsch() }); }
  assert.strictEqual(stand(), null);
  // Handy eines Kindes: jeder Elternteil hat einen eigenen Schlüssel, mehrere offene Anfragen zählen als ein Versuch
  t += 25 * 3600000;
  const zwei = crypto.randomBytes(20), l = ['aa', 'bb', 'cc'].map((x, i) => ({ a: x.repeat(8), z: 's' + i + '.ch' }));
  fs.writeFileSync(path.join(dir, 'freigabe.key'), key.toString('hex') + '\n' + zwei.toString('hex'));
  const antwort = async mehr => { const id = crypto.randomBytes(16).toString('hex'); fs.writeFileSync(path.join(schutz.INBOX, 'freigabeCode-' + id + '.json'), JSON.stringify({ cmd: 'freigabeCode', id, ...mehr })); await schutz.inbox(); return JSON.parse(fs.readFileSync(path.join(dir, 'antwort', id + '.json'))); };
  let r = await antwort({ code: begleiter.anfrageCode(zwei, l[1].a, l[1].z, 'immer'), l });
  assert.deepStrictEqual([r.ergebnis, r.a], ['immer', l[1].a]);
  for (const k of [key, zwei]) assert.strictEqual((await antwort({ code: totp.code(k, totp.windowNow(t)), l })).ergebnis, 'ok');
  const vorher = JSON.parse(fs.readFileSync(path.join(dir, 'code-versuche.json'))).length;
  assert.strictEqual((await antwort({ code: '1', l })).ergebnis, 'falsch');
  assert.ok(JSON.parse(fs.readFileSync(path.join(dir, 'code-versuche.json'))).length <= vorher + 1);
  fs.writeFileSync(path.join(dir, 'freigabe.key'), key.toString('hex'));
  assert.strictEqual((await antwort({ code: begleiter.anfrageCode(zwei, l[0].a, l[0].z, 'stunde'), l })).ergebnis, 'falsch', 'entfernter Elternteil');
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('freigabe-code-test: ok');
})().catch(e => { console.log('FEHLER', e.message); process.exit(1); });
