// Passkeys in Lumen (Mac, 21.12.): eigener Speicher für WebAuthn-Schlüssel, verschlüsselt wie die Passwörter (lib/tresor.js).
// Apples Passkeys (iCloud-Schlüsselbund) darf ein fremder Browser erst mit einer Freigabe von Apple benutzen. Darum legt Lumen
// eigene Passkeys an, wie 1Password oder Bitwarden. Der private Schlüssel verlässt diese Datei nie in eine Webseite:
// Sie bekommt nur Unterschriften, und nur für ihre eigene Adresse. Welche Adresse fragt, bestimmt immer main.js.
const crypto = require('crypto');
const path = require('path');
const sicher = require('./sicher-schreiben');

const b64u = b => Buffer.from(b).toString('base64url');
const ausB64u = s => Buffer.from(String(s || ''), 'base64url');
const sha = b => crypto.createHash('sha256').update(b).digest();

// CBOR (nur was WebAuthn braucht): Ganzzahlen, Bytes, Text, Map
function kopf(typ, n) { typ <<= 5; if (n < 24) return Buffer.from([typ | n]); if (n < 256) return Buffer.from([typ | 24, n]); const b = Buffer.alloc(3); b[0] = typ | 25; b.writeUInt16BE(n, 1); return b; }
function cbor(v) {
  if (typeof v === 'number') return v >= 0 ? kopf(0, v) : kopf(1, -1 - v);
  if (typeof v === 'string') { const b = Buffer.from(v, 'utf8'); return Buffer.concat([kopf(3, b.length), b]); }
  if (Buffer.isBuffer(v)) return Buffer.concat([kopf(2, v.length), v]);
  return Buffer.concat([kopf(5, v.size), ...[...v].flatMap(([k, x]) => [cbor(k), cbor(x)])]);
}

// Darf eine Seite (host) einen Passkey für rpId anlegen oder benutzen? Nur für sich selbst oder ihre eigene Hauptadresse,
// nie für ganze Endungen (co.uk, github.io). registrierbar: Public Suffix List (lib/psl-bundle.js)
function rpErlaubt(host, rpId, registrierbar) {
  host = String(host || '').toLowerCase(); rpId = String(rpId || '').toLowerCase();
  if (!host || !rpId || !/^[a-z0-9.-]+$/.test(rpId) || /^\d+(\.\d+){3}$/.test(host)) return false;
  if (host === rpId) return true;
  return host.endsWith('.' + rpId) && !!registrierbar(rpId);
}

function clientDaten(typ, challenge, origin) { return Buffer.from(`{"type":${JSON.stringify(typ)},"challenge":${JSON.stringify(challenge)},"origin":${JSON.stringify(origin)},"crossOrigin":false}`); }
// UP = Mensch hat zugestimmt, UV = mit Touch ID geprüft, BE/BS = Schlüssel kann gesichert werden (Umzugsdatei)
const FLAG = { UP: 1, UV: 4, BE: 8, BS: 16, AT: 64 };
function authDaten(rpId, uv, daten) {
  const z = Buffer.alloc(4); // Zähler immer 0, wie bei allen gesicherten Passkeys
  return Buffer.concat([sha(rpId), Buffer.from([FLAG.UP | (uv ? FLAG.UV : 0) | FLAG.BE | FLAG.BS | (daten ? FLAG.AT : 0)]), z, daten || Buffer.alloc(0)]);
}

function create(dir, safeStorage) {
  const datei = path.join(dir, 'passkeys.json');
  let db = null;
  const laden = () => {
    if (db) return db;
    try { db = sicher.lesenStreng(datei); } catch { db = {}; }
    if (!db || typeof db !== 'object') db = {};
    if (!Array.isArray(db.items)) db.items = [];
    return db;
  };
  const speichern = () => sicher.schreiben(datei, JSON.stringify(db), 0o600);
  const enc = s => safeStorage.encryptString(s).toString('base64');
  const dec = s => { try { return safeStorage.decryptString(Buffer.from(s, 'base64')); } catch { return null; } };
  const oeffentlich = i => ({ id: i.id, rpId: i.rpId, name: i.name || '', anzeige: i.anzeige || '', t: i.t, zuletzt: i.zuletzt || 0 });
  return {
    available: () => { try { return safeStorage.isEncryptionAvailable(); } catch { return false; } },
    list: () => laden().items.map(oeffentlich).sort((a, b) => a.rpId.localeCompare(b.rpId) || a.name.localeCompare(b.name)),
    // Passende Passkeys; erlaubt: Liste der IDs, die die Seite nennt (leer = alle dieser Seite)
    fuer(rpId, erlaubt) { return laden().items.filter(i => i.rpId === rpId && (!erlaubt || !erlaubt.length || erlaubt.includes(i.id))).map(oeffentlich); },
    entfernen(id) { const d = laden(); d.items = d.items.filter(i => i.id !== id); speichern(); return true; },
    anlegen({ rpId, origin, challenge, userId, name, anzeige, uv }) {
      const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
      const id = crypto.randomBytes(32), jwk = publicKey.export({ format: 'jwk' });
      const cose = cbor(new Map([[1, 2], [3, -7], [-1, 1], [-2, ausB64u(jwk.x)], [-3, ausB64u(jwk.y)]]));
      const len = Buffer.alloc(2); len.writeUInt16BE(id.length);
      const ad = authDaten(rpId, uv, Buffer.concat([Buffer.alloc(16), len, id, cose]));
      const d = laden(), alt = d.items;
      // Gleiches Konto auf derselben Seite: der neue Passkey ersetzt den alten (so verlangt es WebAuthn)
      d.items = alt.filter(i => !(i.rpId === rpId && i.userId === userId));
      d.items.push({ id: b64u(id), rpId, userId, name: String(name || '').slice(0, 200), anzeige: String(anzeige || '').slice(0, 200), t: Date.now(),
        key: enc(privateKey.export({ type: 'pkcs8', format: 'pem' })) });
      try { speichern(); } catch (e) { d.items = alt; throw e; } // nie einen Passkey melden, der nicht gesichert ist
      return { id: b64u(id), clientDataJSON: b64u(clientDaten('webauthn.create', challenge, origin)),
        attestationObject: b64u(cbor(new Map([['fmt', 'none'], ['attStmt', new Map()], ['authData', ad]]))),
        authenticatorData: b64u(ad), publicKey: b64u(publicKey.export({ type: 'spki', format: 'der' })) };
    },
    unterschreiben(id, { rpId, origin, challenge, uv }) {
      const i = laden().items.find(x => x.id === id && x.rpId === rpId); if (!i) return null;
      const pem = dec(i.key); if (!pem) return null;
      const ad = authDaten(rpId, uv), cd = clientDaten('webauthn.get', challenge, origin);
      const sig = crypto.sign('sha256', Buffer.concat([ad, sha(cd)]), pem);
      i.zuletzt = Date.now(); try { speichern(); } catch {}
      return { id: i.id, clientDataJSON: b64u(cd), authenticatorData: b64u(ad), signature: b64u(sig), userHandle: i.userId };
    }
  };
}
module.exports = { create, rpErlaubt };
