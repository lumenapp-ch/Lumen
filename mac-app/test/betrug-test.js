// Warnung vor Betrugsseiten, Liste und Vergleich: node test/betrug-test.js
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const B = require('../lib/betrug');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-betrug-'));
(async () => {
  assert.deepStrictEqual(B.kandidaten('www.login.bank.evil.com'), ['login.bank.evil.com', 'bank.evil.com', 'evil.com']);
  assert.deepStrictEqual(B.kandidaten('evil.co.uk'), ['evil.co.uk'], 'nie die blosse Endung');
  assert.deepStrictEqual(B.kandidaten('localhost'), []);
  const jetzt = Date.now(), liste = B.bauen(['evil.com', 'www.Post-Paket.top', 'google.com', 'pages.dev', 'bank-login.pages.dev', 'Unsinn', '10.0.0.7', ...Array.from({ length: 2000 }, (_, i) => `falsch${i}.example`)], jetzt);
  const p = B.pruefen(liste); assert.strictEqual(p.n, 2004);
  assert.strictEqual(B.pruefen(liste.subarray(0, 100)), null, 'halbe Datei'); assert.strictEqual(B.pruefen(Buffer.from('<html>Fehler</html>')), null);
  { const b = Buffer.from(liste); b[12] = 255; assert.strictEqual(B.pruefen(b), null, 'nicht sortiert'); }

  B.init(dir); assert.strictEqual(B.treffer('https://evil.com/'), '', 'ohne Liste keine Warnung');
  assert.strictEqual(await B.holen(async () => ({ ok: true, arrayBuffer: async () => Buffer.from('kaputt') }), 'x', jetzt), false);
  assert.ok(!fs.existsSync(path.join(dir, 'betrug.bin')));
  assert.strictEqual(await B.holen(async () => ({ ok: true, arrayBuffer: async () => liste }), 'x', jetzt), true);
  assert.strictEqual(await B.holen(async () => { throw new Error('nicht nochmals'); }, 'x', jetzt), false);
  for (const u of ['https://evil.com/login', 'http://www.evil.com', 'https://a.b.evil.com', 'https://post-paket.top/x', 'https://bank-login.pages.dev', 'https://falsch1999.example', 'http://10.0.0.7/']) assert.ok(B.treffer(u), u);
  for (const u of ['https://google.com', 'https://notevil.com', 'https://andere.pages.dev', 'https://srf.ch', 'lumen://app/start.html', 'unsinn']) assert.strictEqual(B.treffer(u), '', u);
  B.oeffnen('a.b.evil.com'); assert.strictEqual(B.treffer('https://a.b.evil.com/x'), ''); assert.ok(B.treffer('https://evil.com'), 'nur diese Adresse ist erlaubt');
  // Lesbare Adressen stehen nicht in der Datei
  assert.ok(!liste.toString('latin1').includes('evil'));
  // Schnell genug für jeden Seitenaufruf
  const t = process.hrtime.bigint(); for (let i = 0; i < 1000; i++) B.treffer('https://sub.seite' + i + '.ch/'); assert.ok(Number(process.hrtime.bigint() - t) / 1e6 < 500);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('Betrugsseiten: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
