// Vertrauensperson aus der Ferne: Gerät (lib/fern.js) und Begleiter (WebCrypto wie in begleiter/app.js) kommen auf dasselbe,
// in den Links steht nichts Geheimes, und das iPhone rechnet nach denselben Regeln. node test/fern-test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const fern = require('../lib/fern'), begleiter = require('../lib/begleiter'), totp = require('../lib/totp'), meldung = require('../lib/meldung');
const R = path.join(__dirname, '..', '..'), lies = f => fs.readFileSync(path.join(R, f), 'utf8').replace(/\r\n/g, '\n');
const app = lies('begleiter/app.js'), sw = lies('iphone-app/Lumen/Fern.swift');
(async () => {
  // Den echten Code des Begleiters ausführen
  const teil = (von, bis) => app.slice(app.indexOf(von), app.indexOf(bis, app.indexOf(von)));
  const rechnen = new Function('crypto', 'enc', 'bytesToB64u', 'bytesToBase32', teil('const FERN_KURVE', 'async function fern()') + 'return fernRechnen;')(
    crypto.webcrypto, new TextEncoder(), u => Buffer.from(u).toString('base64url'), u => totp.base32(Buffer.from(u)));
  const offen = fern.neu('Lukas'), v = begleiter.dec(offen.link.split('#v=')[1]);
  assert.deepStrictEqual(Object.keys(v).sort(), ['n', 'p', 'v']);
  assert.ok(!offen.link.includes(offen.d) && !JSON.stringify(v).includes(Buffer.from(offen.d, 'hex').toString('base64url')), 'Link ohne geheimen Teil');
  const vp = await rechnen(new Uint8Array(Buffer.from(v.p, 'base64url')));
  const key = totp.fromBase32(vp.key);
  const antwort = (mehr = {}) => 'Text davor ' + begleiter.BASE + 'begleiter/#w=' + begleiter.enc({ v: 1, i: offen.i, p: vp.p, c: fern.probe(key, offen.i), n: 'Paul', ...mehr });
  const a = fern.pruefen(offen, antwort());
  assert.strictEqual(a.key, key.toString('hex')); assert.strictEqual(a.pw, vp.pw); assert.strictEqual(a.vp, 'Paul');
  assert.ok(/^[A-Z2-7]{4}-[A-Z2-7]{4}-[A-Z2-7]{4}$/.test(a.pw));
  assert.ok(!antwort().includes(a.pw) && !JSON.stringify(begleiter.dec(antwort().split('#w=')[1])).includes(vp.key));
  // Falsches wird abgelehnt
  assert.strictEqual(fern.pruefen(offen, 'https://example.ch').fehler, 'keine');
  assert.strictEqual(fern.pruefen(offen, offen.link).fehler, 'keine');
  assert.strictEqual(fern.pruefen(offen, antwort({ c: 'x'.repeat(22) })).fehler, 'keine');
  assert.strictEqual(fern.pruefen(offen, antwort({ p: Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 7)]).toString('base64url') })).fehler, 'keine');
  assert.strictEqual(fern.pruefen(fern.neu('Lukas'), antwort()).fehler, 'andere');
  assert.strictEqual(fern.pruefen(null, antwort()).fehler, 'andere');
  // Dieselbe Antwort bringt ihr Handy für Sofort-Meldungen mit (&s=). Unlesbares wird übergangen, verbunden wird trotzdem
  const b64 = n => crypto.randomBytes(n).toString('base64url'), abo = { e: 'https://web.push.apple.com/abc', p: b64(65), a: b64(16), vp: b64(65), vd: b64(32), g: 'iPhone' };
  const blob = meldung.linkVerschluesseln(abo, key);
  assert.strictEqual(a.abo, '');
  assert.strictEqual(fern.pruefen(offen, antwort() + '&s=' + blob + ' Text danach').abo, blob);
  const fremd = fern.pruefen(offen, antwort() + '&s=' + meldung.linkVerschluesseln(abo, crypto.randomBytes(20)));
  assert.ok(fremd.key && fremd.abo === '', 'Handy mit fremdem Schlüssel übergangen');
  for (const [n, q] of [['Begleiter', app], ['iPhone', sw]]) assert.ok(/['"]?&s=/.test(q), n + ': &s=');
  // Alle drei Fassungen nutzen dieselben festen Texte
  for (const t of ['lumen-fern-v1', 'lumen-fern|']) for (const [n, q] of [['Begleiter', app], ['iPhone', sw]]) assert.ok(q.includes(t), n + ': ' + t);
  // Website leitet die neuen Links an den Begleiter weiter
  assert.ok(lies('website/bauen.js').split('[kabexmfivw]=').length === 3);
  console.log('fern-test: ok');
})().catch(e => { console.error(e); process.exit(1); });
