// Vertrauensperson aus der Ferne verbinden (ohne Server).
// 1. Dieses Gerät erzeugt ein Schlüsselpaar und verschickt nur den öffentlichen Teil (Link #v=).
// 2. Die Vertrauensperson öffnet den Link im Begleiter. Er erzeugt ein eigenes Paar, rechnet aus beiden den
//    Freigabe-Schlüssel und das Passwort der Einstellungen und schickt seinen öffentlichen Teil zurück (Link #w=).
//    Hat sie Mitteilungen erlaubt, hängt ihr Handy für Sofort-Meldungen daran (&s=, verschlüsselt mit dem Freigabe-Schlüssel).
// 3. Dieses Gerät rechnet dasselbe aus. Erst jetzt gilt das Passwort, vorher wäre Lumen zugesperrt, falls nie jemand antwortet.
// In keinem der Links steht etwas Geheimes. Gegenstücke: begleiter/app.js (fern…) und iphone-app/Lumen/Fern.swift.
const crypto = require('crypto');
const begleiter = require('./begleiter');
const { base32 } = require('./totp');
const { aboAusLink } = require('./meldung');

const kennung = pub => crypto.createHash('sha256').update(pub).digest('base64url').slice(0, 11);

// Neuer Link: { i, d (geheim, hex), p, link }
function neu(name) {
  const paar = crypto.createECDH('prime256v1'), pub = paar.generateKeys();
  const p = pub.toString('base64url');
  return { i: kennung(pub), d: paar.getPrivateKey('hex'), p, link: begleiter.link('v', begleiter.enc({ v: 1, p, n: String(name || '').slice(0, 40) })) };
}
// Aus dem gemeinsamen Geheimnis: Freigabe-Schlüssel (20 Bytes) und Passwort (12 Zeichen, 60 Bit)
function ableiten(geheim, pubGeraet, pubVp) {
  const salt = crypto.createHash('sha256').update(pubGeraet).update(pubVp).digest();
  const b = Buffer.from(crypto.hkdfSync('sha256', geheim, salt, 'lumen-fern-v1', 40));
  return { key: b.subarray(0, 20), pw: base32(b.subarray(20)).slice(0, 12).match(/.{4}/g).join('-') };
}
const probe = (key, i) => crypto.createHmac('sha256', key).update('lumen-fern|' + i).digest('base64url').slice(0, 22);
const antwortText = text => { const m = /#(?:[^\s#]*&)?w=([A-Za-z0-9_-]{80,600})/.exec(String(text || '')); return m ? m[1] : ''; };
const aboText = text => { const m = /#w=[A-Za-z0-9_-]{80,600}&s=([A-Za-z0-9_-]{60,4000})/.exec(String(text || '')); return m ? m[1] : ''; };

// Antwort zu unserem Link prüfen: { key (hex), pw, vp, abo } oder { fehler: 'keine' | 'andere' }
function pruefen(offen, text) {
  const o = begleiter.dec(antwortText(text));
  if (!o || o.v !== 1 || typeof o.p !== 'string' || typeof o.c !== 'string') return { fehler: 'keine' };
  if (!offen || o.i !== offen.i) return { fehler: 'andere' };
  try {
    const vp = Buffer.from(o.p, 'base64url'); if (vp.length !== 65 || vp[0] !== 4) return { fehler: 'keine' };
    const paar = crypto.createECDH('prime256v1'); paar.setPrivateKey(offen.d, 'hex');
    const a = ableiten(paar.computeSecret(vp), Buffer.from(offen.p, 'base64url'), vp);
    const soll = Buffer.from(probe(a.key, offen.i)), ist = Buffer.from(o.c);
    if (soll.length !== ist.length || !crypto.timingSafeEqual(soll, ist)) return { fehler: 'keine' };
    const abo = aboText(text);
    return { key: a.key.toString('hex'), pw: a.pw, vp: typeof o.n === 'string' ? o.n.trim().slice(0, 25) : '', abo: abo && aboAusLink(abo, a.key) ? abo : '' };
  } catch { return { fehler: 'keine' }; }
}
module.exports = { neu, ableiten, probe, pruefen, antwortText, kennung };
