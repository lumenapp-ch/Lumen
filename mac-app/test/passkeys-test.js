// Passkey-Speicher (lib/passkeys.js) und Regeln für Menschen-Prüfungen (lib/bot-pruefung.js), 21.12.  Aufruf: node test/passkeys-test.js
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path');
const pk = require('../lib/passkeys'), bot = require('../lib/bot-pruefung'), { registrierbar } = require('../lib/psl-bundle');
const ss = p => ({ isEncryptionAvailable: () => true, encryptString: s => Buffer.from(p + Buffer.from(s).toString('hex')), decryptString: b => { b = b.toString(); if (!b.startsWith(p)) throw new Error('falsch'); return Buffer.from(b.slice(p.length), 'hex').toString(); } });

// Adressen: nur eigene Seite und Hauptadresse
for (const [h, r] of [['github.com', 'github.com'], ['login.example.co.uk', 'example.co.uk'], ['a.b.example.com', 'b.example.com']]) assert.ok(pk.rpErlaubt(h, r, registrierbar), h + ' → ' + r);
for (const [h, r] of [['evil.com', 'github.com'], ['evilgithub.com', 'github.com'], ['github.com', 'login.github.com'], ['a.co.uk', 'co.uk'], ['x.github.io', 'github.io'], ['a.com', 'com'], ['1.2.3.4', '3.4'], ['', ''], ['a.com', '']]) assert.ok(!pk.rpErlaubt(h, r, registrierbar), h + ' ↛ ' + r);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-pk-')), S = pk.create(dir, ss('A')), sha = b => crypto.createHash('sha256').update(b).digest(), B = s => Buffer.from(s, 'base64url');
const neu = (userId, name) => S.anlegen({ rpId: 'example.com', origin: 'https://www.example.com', challenge: 'YWJj', userId, name, uv: true });
const a = neu('dTE', 'lukas');
const pruefe = (r, pub, uv) => { const ad = B(r.authenticatorData); assert.ok(ad.subarray(0, 32).equals(sha('example.com'))); assert.strictEqual(ad[32], uv ? 0x1d : 0x19);
  assert.ok(crypto.verify('sha256', Buffer.concat([ad, sha(B(r.clientDataJSON))]), pub, B(r.signature)), 'Unterschrift gültig'); };
const pub = crypto.createPublicKey({ key: B(a.publicKey), format: 'der', type: 'spki' });
const g = S.unterschreiben(a.id, { rpId: 'example.com', origin: 'https://www.example.com', challenge: 'eHl6', uv: true });
pruefe(g, pub, true); assert.strictEqual(g.userHandle, 'dTE');
assert.deepStrictEqual(JSON.parse(B(g.clientDataJSON)), { type: 'webauthn.get', challenge: 'eHl6', origin: 'https://www.example.com', crossOrigin: false });
pruefe(S.unterschreiben(a.id, { rpId: 'example.com', origin: 'https://example.com', challenge: 'eHl6', uv: false }), pub, false);
assert.strictEqual(S.unterschreiben(a.id, { rpId: 'andere.com', origin: 'https://andere.com', challenge: 'x' }), null, 'nie für eine andere Seite');
// Aufbau: Kennung und Schlüssel stehen am richtigen Ort in den Daten
const ad = B(a.authenticatorData); assert.strictEqual(ad[32], 0x5d); assert.strictEqual(ad.readUInt16BE(53), 32); assert.strictEqual(ad.subarray(55, 87).toString('base64url'), a.id);
assert.strictEqual(ad.subarray(87).length, 77); assert.ok(B(a.attestationObject).includes(ad));
// Gleiches Konto: ersetzt; anderes Konto: dazu. Kein privater Schlüssel im Klartext oder in der Liste.
const b = neu('dTE', 'lukas'); neu('dTI', 'anna');
assert.strictEqual(S.fuer('example.com').length, 2); assert.strictEqual(S.fuer('example.com', [a.id]).length, 0); assert.strictEqual(S.fuer('example.com', [b.id]).length, 1); assert.strictEqual(S.fuer('www.example.com').length, 0);
assert.ok(!/PRIVATE KEY/.test(fs.readFileSync(path.join(dir, 'passkeys.json'), 'utf8')) && !S.list().some(i => i.key));
// Umzug auf einen neuen Mac: neu verschlüsselt, Vorhandenes bleibt
const U = require('../lib/umzug'), dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-pk2-'));
pk.create(dir2, ss('B')).anlegen({ rpId: 'alt.ch', origin: 'https://alt.ch', challenge: 'x', userId: 'eA', uv: true });
U.einspielen(dir2, ss('B'), U.oeffnen(U.packen(dir, ss('A'), 'geheim'), 'geheim'));
const S2 = pk.create(dir2, ss('B')); assert.strictEqual(S2.list().length, 3);
assert.ok(S2.unterschreiben(b.id, { rpId: 'example.com', origin: 'https://example.com', challenge: 'x', uv: true }));
S.entfernen(b.id); assert.strictEqual(S.list().length, 1);

// Menschen-Prüfungen: Rahmen und leere Unterrahmen des Dienstes, sonst nichts
for (const x of [['https://challenges.cloudflare.com/cdn-cgi/x'], ['https://newassets.hcaptcha.com/c'], ['about:blank', 'https://challenges.cloudflare.com'], ['https://www.google.com/recaptcha/api2/anchor']]) assert.ok(bot.pruefRahmen(...x), x[0]);
for (const x of [['https://challenges.cloudflare.com.evil.com/'], ['https://evil.com/https://challenges.cloudflare.com/'], ['about:blank', 'https://evil.com'], ['about:blank'], ['https://www.google.com/search'], ['https://evil.com/cdn-cgi/challenge-platform/']]) assert.ok(!bot.pruefRahmen(...x), x[0]);
assert.ok(bot.istPruefseite(403, { 'CF-Mitigated': ['challenge'] })); assert.ok(!bot.istPruefseite(200, { 'cf-mitigated': ['challenge'] })); assert.ok(!bot.istPruefseite(403, { server: ['cloudflare'] }));
console.log('passkeys-test: ok');
