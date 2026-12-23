// Aus einem Passwort oder Ersatz-Code einen Schlüssel machen, für Dateien, die Mac, Windows und iPhone gemeinsam lesen
// (Tagebuch-Sicherung, tresor.json im Abgleich). Neu mit PBKDF2-HMAC-SHA256: Das bringt iOS selbst mit (CommonCrypto), das iPhone
// braucht dafür keinen eigenen Verschlüsselungs-Code. Die Datei nennt ihr Verfahren im Feld «kdf».
// Dateien von früher (ohne kdf.art) sind mit scrypt gemacht. Der Computer öffnet sie weiterhin, das iPhone nicht mehr.
const crypto = require('crypto');
const KDF = { art: 'pbkdf2', i: 600000 };
const ALT = { N: 1 << 15, r: 8, p: 1, maxmem: 64 << 20 };
const istNeu = kdf => !!kdf && kdf.art === KDF.art;
function ableiten(pw, salt, kdf) {
  if (!istNeu(kdf)) return crypto.scryptSync(String(pw), salt, 32, ALT);
  // Die Zahl steht unverschlüsselt in der Datei: nichts Schwächeres annehmen und nichts, was Lumen lange blockiert
  if (!Number.isInteger(kdf.i) || kdf.i < KDF.i || kdf.i > 5e6) throw new Error('Unbekanntes Verfahren');
  return crypto.pbkdf2Sync(String(pw), salt, kdf.i, 32, 'sha256');
}
module.exports = { KDF, istNeu, ableiten };
