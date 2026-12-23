// Warnung vor Betrugsseiten (23.12.): nachgemachte Bank-, Post- oder Paketseiten. Nur Mac und Windows; am iPhone warnt Apples WebKit.
// Die Liste enthält keine lesbaren Adressen, sondern sortierte Prüfwerte (6 Byte SHA-256). Lumen holt sie einmal am Tag dort, wo es auch
// seine Updates holt, und vergleicht auf dem Gerät. Welche Seite jemand öffnet, erfährt darum niemand.
// Gebaut wird sie täglich auf GitHub (build/betrugsliste.mjs) aus der freien Phishing.Database (MIT).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sicher = require('./sicher-schreiben');
const { baseDomain } = require('./hauptadresse');

const KOPF = 'LBT1', BREITE = 6; // Kopf: «LBT1», Anzahl (4 Byte), Tag seit 1970 (4 Byte), dann die Prüfwerte
const DATEI = 'betrug.bin';
const HOLEN_NACH = 22 * 3600000;

const wert = host => crypto.createHash('sha256').update('lumen-betrug:' + host).digest().subarray(0, BREITE);
const hostSauber = h => String(h || '').toLowerCase().replace(/\.$/, '').replace(/^www\./, '');

// Grosse Dienste stehen immer wieder in solchen Listen, weil jemand dort eine einzelne Betrugsseite angelegt hatte.
// Vor der ganzen Adresse warnt Lumen dann nie, wohl aber vor eigenen Unteradressen (z. B. bank-login.pages.dev).
const NIE = new Set(['google.com', 'google.ch', 'docs.google.com', 'drive.google.com', 'forms.gle', 'sites.google.com', 'accounts.google.com', 'youtube.com', 'youtu.be',
  'apple.com', 'icloud.com', 'microsoft.com', 'live.com', 'office.com', 'outlook.com', 'onedrive.live.com', 'sharepoint.com', 'microsoftonline.com', 'login.microsoftonline.com', 'forms.office.com', '1drv.ms',
  'github.com', 'github.io', 'gitlab.com', 'gitlab.io', 'dropbox.com', 'paypal.com', 'paypal.me', 'amazon.com', 'amazon.de', 'amazonaws.com', 's3.amazonaws.com', 'ebay.com', 'ebay.de', 'ebay.ch', 'facebook.com', 'instagram.com', 'whatsapp.com', 'wa.me',
  'linkedin.com', 'twitter.com', 'x.com', 't.co', 'telegram.org', 't.me', 'discord.com', 'discord.gg', 'wordpress.com', 'blogspot.com', 'wixsite.com', 'weebly.com', 'jimdofree.com', 'notion.so', 'notion.site', 'canva.com',
  'bit.ly', 'tinyurl.com', 'cloudflare.com', 'pages.dev', 'workers.dev', 'netlify.app', 'vercel.app', 'web.app', 'firebaseapp.com', 'herokuapp.com', 'azurewebsites.net', 'typeform.com', 'jotform.com', 'mailchimp.com',
  'post.ch', 'swisspost.ch', 'sbb.ch', 'admin.ch', 'swisscom.ch', 'sunrise.ch', 'ubs.com', 'postfinance.ch', 'raiffeisen.ch', 'twint.ch', 'ricardo.ch', 'tutti.ch', 'digitec.ch', 'galaxus.ch', 'migros.ch', 'coop.ch',
  'dhl.com', 'dhl.de', 'dpd.com', 'ups.com', 'fedex.com', 'wikipedia.org', 'vatican.va', 'lumenapp-ch.github.io']);

// Adresse selbst und jede darüber, bis zur Hauptadresse: login.bank.evil.com → login.bank.evil.com, bank.evil.com, evil.com
function kandidaten(host) {
  host = hostSauber(host);
  if (!host || !host.includes('.') || host.includes(':')) return [];
  if (/^[\d.]+$/.test(host)) return [host];
  const haupt = baseDomain(host), out = [];
  for (let h = host; ; h = h.slice(h.indexOf('.') + 1)) {
    if (!NIE.has(h)) out.push(h);
    if (h === haupt || !h.includes('.') || h.length <= haupt.length) break;
  }
  return out;
}

// Aus Adressen die Datei bauen (build/betrugsliste.mjs und Tests)
function bauen(hosts, jetzt = Date.now()) {
  const werte = new Map();
  for (const roh of hosts) {
    const h = hostSauber(String(roh).trim());
    if (!/^[a-z0-9.-]+\.[a-z0-9-]+$/.test(h) || NIE.has(h)) continue;
    const w = wert(h); werte.set(w.toString('hex'), w);
  }
  const l = [...werte.keys()].sort().map(k => werte.get(k)), kopf = Buffer.alloc(12);
  kopf.write(KOPF, 0, 'latin1'); kopf.writeUInt32BE(l.length, 4); kopf.writeUInt32BE(Math.floor(jetzt / 86400000), 8);
  return Buffer.concat([kopf, ...l]);
}
// Nur eine ganze, sortierte Datei annehmen
function pruefen(b) {
  if (!Buffer.isBuffer(b) || b.length < 12 || b.toString('latin1', 0, 4) !== KOPF) return null;
  const n = b.readUInt32BE(4);
  if (b.length !== 12 + n * BREITE || n > 5000000) return null;
  for (let i = 1; i < n; i++) if (b.compare(b, 12 + (i - 1) * BREITE, 12 + i * BREITE, 12 + i * BREITE, 12 + (i + 1) * BREITE) <= 0) return null;
  return { n, tag: b.readUInt32BE(8) };
}
function enthaelt(b, n, host) {
  const w = wert(host); let lo = 0, hi = n - 1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1, c = w.compare(b, 12 + m * BREITE, 12 + (m + 1) * BREITE);
    if (!c) return true;
    if (c < 0) hi = m - 1; else lo = m + 1;
  }
  return false;
}

let datei = null, daten = null, anzahl = 0, standTag = 0;
const erlaubt = new Set(); // «Trotzdem öffnen»: gilt, bis Lumen beendet wird
function init(ordner) {
  datei = path.join(ordner, DATEI);
  try { uebernehmen(fs.readFileSync(datei)); } catch {}
}
function uebernehmen(b) { const p = pruefen(b); if (!p) return false; daten = b; anzahl = p.n; standTag = p.tag; return true; }
// → die Adresse, vor der gewarnt wird, sonst ''
function treffer(url) {
  if (!daten) return '';
  let h; try { const u = new URL(url); if (!/^https?:$/.test(u.protocol)) return ''; h = hostSauber(u.hostname); } catch { return ''; }
  if (erlaubt.has(h)) return '';
  return kandidaten(h).some(k => enthaelt(daten, anzahl, k)) ? h : '';
}
const oeffnen = host => { erlaubt.add(hostSauber(host)); };

let laeuft = false;
// holeFn(url) → Response. Höchstens einmal am Tag; schlägt es fehl, gilt die letzte Liste weiter.
async function holen(holeFn, url, jetzt = Date.now()) {
  if (laeuft || !datei || !url) return false;
  let alter = Infinity; try { alter = jetzt - fs.statSync(datei).mtimeMs; } catch {}
  if (daten && alter >= 0 && alter < HOLEN_NACH) return false;
  laeuft = true;
  try {
    const r = await holeFn(url); if (!r || !r.ok) return false;
    const b = Buffer.from(await r.arrayBuffer()), p = pruefen(b);
    if (!p || p.n < 1 || p.tag < standTag) return false;
    sicher.schreiben(datei, b);
    return uebernehmen(b);
  } catch { return false; } finally { laeuft = false; }
}
const stand = () => ({ anzahl, tag: standTag });

module.exports = { init, treffer, oeffnen, holen, stand, bauen, pruefen, kandidaten, NIE };
