// Prüft, dass Lumen beim Speichern, bei beschädigten Dateien und bei Updates keine Daten verliert.
// node test/datenverlust-test.js
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const sicher = require('../lib/sicher-schreiben');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'datenverlust-'));

// 1. Schreiben ersetzt die Datei in einem Schritt; schlägt es fehl, bleibt die alte Datei ganz
{ const d = tmp(), f = path.join(d, 'notizen.json');
  sicher.schreibenJson(f, { notizen: [1, 2, 3] });
  assert.deepEqual(JSON.parse(fs.readFileSync(f, 'utf8')).notizen, [1, 2, 3]);
  const orig = fs.writeFileSync;
  fs.writeFileSync = (p, ...r) => { orig(p, String(r[0]).slice(0, 5)); const e = new Error('ENOSPC: no space left on device'); e.code = 'ENOSPC'; throw e; };
  try { assert.throws(() => sicher.schreibenJson(f, { notizen: [] })); } finally { fs.writeFileSync = orig; }
  assert.deepEqual(JSON.parse(fs.readFileSync(f, 'utf8')).notizen, [1, 2, 3], 'volle Festplatte: alte Datei bleibt');
  assert.deepEqual(fs.readdirSync(d), ['notizen.json'], 'keine .tmp-Reste'); }

// 2. Kaputte Datei wird beiseitegelegt statt überschrieben
{ const d = tmp(), f = path.join(d, 'aufgaben.json');
  fs.writeFileSync(f, '{"liste":[{"id":"a"');
  assert.throws(() => sicher.lesenStreng(f));
  assert.ok(!fs.existsSync(f)); const k = fs.readdirSync(d).filter(n => n.startsWith('aufgaben.json.kaputt-'));
  assert.equal(k.length, 1); assert.equal(fs.readFileSync(path.join(d, k[0]), 'utf8'), '{"liste":[{"id":"a"');
  assert.equal(sicher.lesenJson(path.join(d, 'fehlt.json')), null);
  assert.throws(() => sicher.lesenStreng(path.join(d, 'fehlt.json')), /ENOENT/);
  for (let i = 0; i < 5; i++) { fs.writeFileSync(f, 'x' + i); sicher.lesenJson(f); }
  assert.ok(fs.readdirSync(d).filter(n => n.startsWith('aufgaben.json.kaputt-')).length <= 3, 'höchstens 3 alte Fassungen'); }

// 3. Passwortspeicher mit halb geschriebener Datei: alter Inhalt bleibt erhalten
{ const d = tmp(), ss = { isEncryptionAvailable: () => true, encryptString: s => Buffer.from('E' + s), decryptString: b => Buffer.from(b).toString().slice(1) };
  let p = require('../lib/passwoerter').create(d, ss);
  for (let i = 0; i < 5; i++) p.put({ host: 's' + i + '.ch', user: 'u', pw: 'pw' + i });
  const f = path.join(d, 'passwoerter.json'), voll = fs.readFileSync(f, 'utf8');
  fs.writeFileSync(f, voll.slice(0, voll.length / 2));
  p = require('../lib/passwoerter').create(d, ss); p.put({ host: 'neu.ch', user: 'u', pw: 'x' });
  const k = fs.readdirSync(d).find(n => n.startsWith('passwoerter.json.kaputt-'));
  assert.ok(k, 'halbe Datei beiseitegelegt'); assert.equal(fs.readFileSync(path.join(d, k), 'utf8'), voll.slice(0, voll.length / 2)); }

// 4. Updates: Baunummer zählt, auch wenn die Versionsnummer neu beginnt
{ const u = require('../lib/updater');
  assert.equal(u.buildAusVersion('2.17.1'), 21701); assert.equal(u.buildAusVersion('1.0.0'), 10000);
  assert.equal(u.buildVon({ version: '1.0.0', lumenBuild: 30000 }), 30000); assert.equal(u.buildVon({ version: '2.18.0' }), 21800);
  // Ohne Baunummer im Manifest: wie bisher über die Version
  assert.equal(u.istNeuer({ version: '2.18.0' }, { version: '2.17.1' }), true);
  assert.equal(u.istNeuer({ version: '2.17.1' }, { version: '2.17.1' }), false);
  // Baunummer ohne gültige Signatur zählt nie
  assert.equal(u.istNeuer({ version: '1.0.0', build: 99999, signature2: 'AAAA' }, { version: '2.17.1' }), false);
  // Signierter Text: Baunummer gehört dazu, die alte Signatur bleibt gleich (ältere Lumen nehmen das Manifest weiter an)
  const m = { version: '1.0.0', build: 30000, arm64: { sha256: 'a' }, x64: { sha256: 'b' } };
  assert.equal(u.signedText(m), '1.0.0\na\nb'); assert.equal(u.signedText2(m), 'lumen-build-2\n1.0.0\n30000\na\nb'); }

console.log('Datenverlust: alle Prüfungen bestanden');
