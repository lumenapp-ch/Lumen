// Schlüssel aus Passwörtern: neues Verfahren (PBKDF2, wie CommonCrypto am iPhone) und Dateien von früher (scrypt)
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), path = require('path');
const s = require('../lib/schluessel');
const salt = Buffer.from('000102030405060708090a0b0c0d0e0f', 'hex');
assert.deepStrictEqual(s.KDF, { art: 'pbkdf2', i: 600000 });
assert.deepStrictEqual(s.ableiten('Prüfung 12345', salt, s.KDF), crypto.pbkdf2Sync('Prüfung 12345', salt, 600000, 32, 'sha256'));
const alt = crypto.scryptSync('Prüfung 12345', salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 << 20 });
assert.deepStrictEqual(s.ableiten('Prüfung 12345', salt, undefined), alt, 'Tagebuch-Sicherung bis 2.41');
assert.deepStrictEqual(s.ableiten('Prüfung 12345', salt, { N: 32768, r: 8, p: 1 }), alt, 'Tresor bis 2.41');
for (const i of [1, 599999, 5000001, '600000', null]) assert.throws(() => s.ableiten('x', salt, { art: 'pbkdf2', i }), /Verfahren/);
// Das iPhone schreibt und liest dasselbe und enthält kein scrypt mehr
const swift = path.join(__dirname, '..', '..', 'iphone-app', 'Lumen');
if (fs.existsSync(swift)) {
  assert.ok(fs.readFileSync(path.join(swift, 'Backup.swift'), 'utf8').includes('["art": "pbkdf2", "i": 600_000]'));
  for (const f of fs.readdirSync(swift).filter(f => f.endsWith('.swift'))) assert.ok(!/ScryptCore|roMix/.test(fs.readFileSync(path.join(swift, f), 'utf8')), f);
}
console.log('schluessel-test: ok');
