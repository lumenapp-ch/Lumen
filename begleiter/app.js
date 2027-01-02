// Lumen Begleiter – App für das Handy der Vertrauensperson.
// Kein Server: Alles, was hier ankommt, steckt im #-Teil eines Links (wird nie an eine Webseite gesendet),
// und alles, was hier gespeichert wird, bleibt im Speicher dieses Browsers auf diesem Handy.
//
// Dieselbe Datei läuft auch eingebaut in der Lumen-App (Bereich «Ich begleite», mac-app/ui/begleiten.html, Kopie
// begleiten-app.js). Dann stellt die App window.LumenEinbettung bereit (mac-app/ui/begleiten-bruecke.js): Speicher im
// verschlüsselten App-Speicher, Sperre mit Touch ID / Face ID / Code, und die Kennung des eigenen Schutzes, damit niemand
// sich selbst begleiten (und freigeben) kann.
'use strict';
(async () => {
const H = window.LumenEinbettung || null;
const BASE = H ? H.base : location.origin + location.pathname;
const $ = id => document.getElementById(id);
const app = $('app');
const ICON = H ? H.icon : 'icon-192.png';
const GERAET = 'diesem Gerät'; // die Web-App läuft auch am Laptop
const RESET = 'Begleiter auf diesem Gerät zurücksetzen';
// Laptop oder PC im Browser (das iPad gibt sich als Mac aus, hat aber einen Touchscreen)
const COMPUTER = !H && /Windows NT|X11|Macintosh/.test(navigator.userAgent) && !(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
// Sprache: Texte sind deutsch geschrieben, i18n.js übersetzt alles, was auf der Seite erscheint (Wörterbuch sprachen.js,
// eingebaut zusätzlich das von Lumen). tr() braucht es nur für Texte, die nicht auf der Seite stehen (Nachrichten,
// Textfelder, Mitteilungen) und für zusammengesetzte Zeilen. {a}, {b} … werden nach dem Übersetzen eingesetzt
// (Buchstaben statt Ziffern, damit i18n.js daraus keine Muster für die ganze Seite macht).
const tr = (s, ...a) => { const v = window.t ? window.t(s) : s; return a.length ? v.replace(/\{([a-e])\}/g, (_, i) => a[i.charCodeAt(0) - 97] ?? '') : v; };
const LOC = window.LUMEN_LOCALE || 'de-CH';
const SPRACHE = window.LUMEN_LANG || 'de';

// ---------- Speicher ----------
const KEY = 'lumenBegleiter';
let S = await (async () => { try { return JSON.parse(H ? (await H.laden()) || '{}' : localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
// Eingebaut: Ist der Bereich durch die App gesperrt (Touch ID, Face ID, eigener Code)? Sonst braucht er eine eigene PIN.
const hostSperre = H ? !!(await H.gesichert().catch(() => false)) : false;
// Eingebaut und bei der Einrichtung «Ich will nur jemanden begleiten» gewählt: eigener Schutz lässt sich später einrichten
// iPhone: Verbindungen und Sofort-Meldungen kommen über den Briefkasten in iCloud direkt in die Lumen-App (Briefkasten.swift)
const ICLOUD = H && H.icloud ? !!(await H.icloud().catch(() => false)) : false;
const perBrief = x => ICLOUD && !!(x && x.fern && x.fern.b);
if (H && window.LumenSpeicher) { // eingebaut liegen auch die Meldungen im geschützten Speicher der App
  LumenSpeicher.lesen = async (k, standard) => (S.sp && S.sp[k] !== undefined ? S.sp[k] : standard);
  LumenSpeicher.schreiben = async (k, v) => { S.sp = { ...S.sp, [k]: v }; save(); };
}
const nurBegleiten = H && H.nurBegleiten ? !!(await H.nurBegleiten().catch(() => false)) : false;
// Mehrere begleitete Personen: jede mit eigenem Schlüssel, eigenen Berichten, Anfragen und Ermutigungen.
// P ist die gerade gewählte Person. Eine neue Person kommt erst in die Liste, wenn sie einen Schlüssel hat.
function personNeu(o = {}) { return { id: o.id || bytesToB64u(crypto.getRandomValues(new Uint8Array(6))), key: o.key || '', name: o.name || '', berichte: o.berichte || [], anfragen: o.anfragen || [], erm: o.erm || [], ...(o.kind ? { kind: o.kind } : {}), ...(o.filme ? { filme: o.filme } : {}), ...(o.geraete ? { geraete: o.geraete } : {}), ...(o.pw ? { pw: o.pw } : {}), ...(o.bc ? { bc: o.bc } : {}), ...(o.fern ? { fern: o.fern } : {}) }; }
if (!Array.isArray(S.personen)) { // ältere Version mit nur einer Person übernehmen
  S.personen = S.key ? [personNeu(S)] : []; S.aktiv = S.personen[0] && S.personen[0].id;
  for (const k of ['key', 'name', 'berichte', 'anfragen', 'erm']) delete S[k];
}
for (const x of S.personen) if (Array.isArray(x.berichte)) x.berichte = x.berichte.map(b => b && { ...b, d: berichtLesen(b.d) }).filter(b => b && b.d);
// Zwei getrennte Bereiche: 'person' (als Vertrauensperson) und 'kind' (als Eltern). B ist der gerade offene, null = noch nichts eingerichtet.
let P, B = null;
const inB = b => S.personen.filter(x => !!x.kind === (b === 'kind'));
const merken = () => { B = P.kind ? 'kind' : 'person'; S.aktiv = P.id; S.zuletzt = { ...S.zuletzt, [B]: P.id }; };
function waehle(id) {
  P = S.personen.find(x => x.id === id) || inB(B)[0] || S.personen[0] || personNeu();
  if (P.key || S.personen.includes(P)) merken(); else { B = null; S.aktiv = P.id; }
}
function bereich(b) { // Bereich wechseln: zuletzt gewählte Person dort, sonst leer (dann erscheint das Einrichten)
  const l = inB(b); B = b;
  P = l.find(x => x.id === (S.zuletzt || {})[b]) || l[0] || personNeu();
  if (l.length) merken();
}
waehle(S.aktiv);
// Sicherheit (21.12.): Im Browser liegen die Schlüssel der begleiteten Personen mit der PIN verschlüsselt (PBKDF2 + AES-GCM),
// nicht mehr im Klartext im Browserspeicher. Ohne PIN-Eingabe sind sie nach jedem Öffnen nur verschlüsselt da.
// In der Lumen-App (H) schützt Lumen selbst den Speicher (verschlüsselt, Touch ID/Face ID).
let pinSchluessel = null; // CryptoKey nach der PIN-Eingabe (nur im Speicher, nicht auslesbar)
const save = () => {
  if (P.key && !S.personen.includes(P)) { S.personen.push(P); merken(); }
  if (H) { H.speichern(JSON.stringify(S)).catch(() => {}); return; }
  speicherText().then(t => { if (t) try { localStorage.setItem(KEY, t); } catch {} }).catch(() => {});
  kennungenTeilen().catch(() => {});
};
async function speicherText() {
  if (!(S.pin && S.pin.v === 2)) return JSON.stringify(S);
  const kopie = { ...S, personen: S.personen.map(x => ({ ...x, key: '', ...(x.pw ? { pw: '' } : {}), ...(x.bc ? { bc: '' } : {}), ...(x.nr ? { nr: '' } : {}) })) };
  if (pinSchluessel) { // entsperrt: Schlüssel neu verschlüsseln
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const klar = enc.encode(JSON.stringify(Object.fromEntries([...S.personen.filter(x => x.key).map(x => [x.id, x.key]), ...S.personen.filter(x => x.pw).map(x => ['pw:' + x.id, x.pw]), ...S.personen.filter(x => x.bc).map(x => ['bc:' + x.id, x.bc]), ...S.personen.filter(x => x.nr).map(x => ['nr:' + x.id, x.nr])])));
    kopie.schluessel = { iv: bytesToB64u(iv), d: bytesToB64u(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, pinSchluessel, klar))) };
  } else if (!S.schluessel) return null; // gesperrt und nichts Verschlüsseltes da: lieber nichts überschreiben
  return JSON.stringify(kopie);
}
async function pinAbleiten(pin, salt) {
  const roh = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b64uToBytes(salt), iterations: 600000 }, roh, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
// PIN prüfen und Schlüssel entschlüsseln. true = richtig
async function pinOeffnen(pin) {
  if (!S.pin) return true;
  if (S.pin.v === 2) {
    try {
      const k = await pinAbleiten(pin, S.pin.salt), b = S.schluessel || {};
      const m = b.d ? JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64uToBytes(b.iv) }, k, b64uToBytes(b.d)))) : {};
      for (const x of S.personen) { if (m[x.id]) x.key = m[x.id]; if (m['pw:' + x.id]) x.pw = m['pw:' + x.id]; if (m['bc:' + x.id]) x.bc = m['bc:' + x.id]; if (m['nr:' + x.id]) x.nr = m['nr:' + x.id]; }
      pinSchluessel = k; return true;
    } catch { return false; }
  }
  if (await pinHash(pin, S.pin.salt) !== S.pin.hash) return false;
  if (!H) await pinSetzen(pin); // ältere PIN: jetzt auf verschlüsselte Ablage umstellen
  return true;
}
async function pinSetzen(pin) {
  const salt = bytesToB64u(crypto.getRandomValues(new Uint8Array(16)));
  if (H) { S.pin = { salt, hash: await pinHash(pin, salt) }; save(); return; }
  pinSchluessel = await pinAbleiten(pin, salt); S.pin = { v: 2, salt }; save();
}
// Für den Service Worker: welche Kennung (aus Lumen) zu welchem Namen gehört
async function kennung(keyB32) { return bytesToB64u(await hmac('SHA-256', base32ToBytes(keyB32), enc.encode('lumen-person'))).slice(0, 11); }
async function kennungenTeilen() {
  if ((H && !ICLOUD) || !window.LumenSpeicher || !crypto.subtle) return;
  if (S.pin && S.pin.v === 2 && !pinSchluessel) return; // noch gesperrt: Schlüssel fehlen, die Liste würde geleert (Mitteilungen ohne Namen)
  const m = {}; for (const x of S.personen) if (x.key) m[await kennung(x.key)] = { name: x.name || tr('Deine Person'), id: x.id, ...(x.nr ? { nr: 1 } : {}) }; // nr: nur ob eine Nummer da ist
  await LumenSpeicher.schreiben('personen', m);
}
const personNachName = (n, b = 'person') => n && inB(b).find(x => x.name && x.name.toLowerCase() === String(n).toLowerCase());
if (!H && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
// Keine Selbstfreigabe: Gehört ein Schlüssel zum Schutz auf diesem Gerät, wird er nie übernommen (nur eingebaut bekannt)
async function eigenerSchluessel(keyB32) {
  if (!H) return false;
  let l = []; try { l = (await H.eigeneKennungen()) || []; } catch {}
  return l.length > 0 && l.includes(await kennung(keyB32));
}
function eigenesLumen() {
  history.replaceState(null, '', '#heute'); angekommen = null;
  if (!S.personen.includes(P)) waehle(S.aktiv);
  app.innerHTML = kopf('Ich begleite') + `<div class="card warnkarte"><h2>Das ist dein eigenes Lumen</h2>
    <p>Dieser Schlüssel gehört zum Schutz auf diesem Gerät. Du kannst dich nicht selbst begleiten. Codes und Freigaben für dich bekommt nur deine eigene Vertrauensperson.</p>
    <p class="small">Es wurde nichts gespeichert.</p><a class="btn pri" href="#heute">Verstanden</a></div>`;
}

// ---------- Hilfsfunktionen ----------
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = new TextEncoder();
function b64uToBytes(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); return Uint8Array.from(b, c => c.charCodeAt(0)); }
function bytesToB64u(u) { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
const decJson = s => { try { return JSON.parse(new TextDecoder().decode(b64uToBytes(s))); } catch { return null; } };
// Bericht aus einem Link: nur bekannte Angaben in der erwarteten Form, alles andere fällt weg. null = kein Bericht
function berichtLesen(o) {
  const tag = t => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t) && !isNaN(new Date(t + 'T12:00:00'));
  if (!o || !tag(o.von) || !tag(o.bis)) return null;
  const zahl = v => Math.min(Math.max(Math.round(+v) || 0, 0), 1e7), d = { von: o.von, bis: o.bis, n: String(o.n || '').slice(0, 40) };
  if (o.h === 'i') d.h = 'i';
  d.md = o.md === 'g' ? 'g' : 'k';
  d.tg = String(o.tg || '').replace(/[^a-z-]/g, '-').slice(0, 7);
  if (Array.isArray(o.w)) d.w = o.w.slice(-12).map(zahl);
  for (const k of ['r', 'f', 'o', 'st', 'nf', 'nw', 'fo', 'be', 'p', 'i', 'min', 'fr', 'vg', 've', 'ae', 'gl', 'g', 'an', 'ao', 'gs', 'wa']) d[k] = zahl(o[k]);
  if (o.ma !== undefined) d.ma = zahl(o.ma);
  return d;
}
const encJson = o => bytesToB64u(enc.encode(JSON.stringify(o)));
function base32ToBytes(s) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; s = String(s).toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0, val = 0; const out = [];
  for (const ch of s) { val = (val << 5) | A.indexOf(ch); bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return new Uint8Array(out);
}
async function hmac(hash, keyBytes, data) {
  const k = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}
function bytesToBase32(u) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = 0, val = 0, out = '';
  for (const b of u) { val = ((val << 8) | b) & 0xffff; bits += 8; while (bits >= 5) { out += A[(val >>> (bits - 5)) & 31]; bits -= 5; } }
  return bits ? out + A[(val << (5 - bits)) & 31] : out;
}
function kuerzen(h) { const o = h[h.length - 1] & 15; const v = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]; return String(v % 1e6).padStart(6, '0'); }
const schluessel = () => P.key ? base32ToBytes(P.key) : null;
async function totpJetzt(t = Date.now()) {
  const k = schluessel(); if (!k) return null;
  const w = Math.floor(t / 30000), m = new Uint8Array(8); let x = w;
  for (let i = 7; i >= 0; i--) { m[i] = x & 255; x = Math.floor(x / 256); }
  return kuerzen(await hmac('SHA-1', k, m));
}
async function anfrageCode(a, z, dauer) { const k = schluessel(); return k ? kuerzen(await hmac('SHA-1', k, enc.encode(`lumen-anfrage|${a}|${z}|${dauer}`))) : null; }
async function siegelOk(p, s) { const k = schluessel(); if (!k || !s) return false; const h = await hmac('SHA-256', k, enc.encode('lumen-bericht|' + p)); return bytesToB64u(h).slice(0, 22) === s; }
const zeigCode = c => c ? c.slice(0, 3) + ' ' + c.slice(3) : '';
const datum = (k, o = { day: 'numeric', month: 'long' }) => { try { return new Date(k + 'T12:00:00').toLocaleDateString(LOC, o); } catch { return k; } };
const vor = t => { const d = Math.floor((Date.now() - t) / 86400000); return d <= 0 ? tr('heute') : d === 1 ? tr('gestern') : tr('vor {a} Tagen', d); };
const name = () => P.name || tr('deine Person');
let toastT = null;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.add('hidden'), 2600); }
async function kopieren(t) { try { await navigator.clipboard.writeText(t); toast('Kopiert'); } catch { prompt('Zum Kopieren:', t); } }
function teilenKnoepfe(text, betreff) {
  const t = encodeURIComponent(text);
  return `<div class="row"><a class="btn pri" href="https://wa.me/?text=${t}" target="_blank" rel="noopener">WhatsApp</a><a class="btn" href="sms:?&body=${t}">SMS</a></div>
  <div class="row"><a class="btn" href="mailto:?subject=${encodeURIComponent(betreff)}&body=${t}">E-Mail</a><button class="btn" data-kopie="${esc(text)}">Kopieren</button></div>
  ${navigator.share ? `<button class="btn" data-teilen="${esc(text)}">Anders teilen …</button>` : ''}`;
}
document.addEventListener('click', e => {
  const x = H && e.target.closest('a[href^="https://wa.me/"],a[href^="sms:"],a[href^="mailto:"],a[data-extern]');
  if (x) { e.preventDefault(); H.extern(x.href); return; }
  // Link auf die Seite, deren Adresse schon gilt (z. B. «Weiter» nach dem Einrichten): trotzdem neu zeigen
  const gl = e.target.closest('a[href^="#"]'); if (gl && gl.getAttribute('href') === location.hash) { e.preventDefault(); zeige(); return; }
  const k = e.target.closest('[data-kopie]'); if (k) return kopieren(k.dataset.kopie);
  const s = e.target.closest('[data-teilen]'); if (s) navigator.share({ text: s.dataset.teilen }).catch(() => {});
});
const SVG = {
  musik: '<svg viewBox="0 0 24 24"><circle cx="7" cy="17.5" r="2.5"/><circle cx="17" cy="15.5" r="2.5"/><path d="M9.5 17.5V7l10-2v10.5"/></svg>',
  film: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.2v5.6l5-2.8z"/></svg>',
  schild: '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
  uhr: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
  herz: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.3-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.7-7 10-7 10z"/></svg>',
  bericht: '<svg viewBox="0 0 24 24"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg>',
  personen: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.4-4 3-6 6.5-6s6.1 2 6.5 6"/><path d="M15.5 5.3a3.5 3.5 0 010 6.4M17.5 14.4c2.3.8 3.7 2.7 4 5.6"/></svg>',
  kind: '<svg viewBox="0 0 24 24"><circle cx="8" cy="6.5" r="3.5"/><path d="M2 20c.2-5 2.2-8 6-8 2 0 3.5.8 4.5 2.3"/><circle cx="17" cy="13" r="2.5"/><path d="M12.5 20c.3-2.7 1.9-4 4.5-4s4.2 1.3 4.5 4"/></svg>',
  pfeil: '<svg class="ic" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  hoerer: '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z"/></svg>',
  glocke: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/></svg>'
};
const kopf = (titel, unter) => `<div class="hd"><img src="${ICON}" alt=""><div><h1>${esc(titel)}</h1>${unter ? `<span>${esc(unter)}</span>` : ''}</div></div>`;

// Umschalter zwischen den beiden Bereichen, auf jeder Hauptseite an derselben Stelle. Die Zahl zeigt offene Anfragen.
const offene = x => x.anfragen.filter(a => !a.antwort && Date.now() - a.at < (x.kind ? 7 : 3) * 86400000).length + (offenerAntrag(x) ? 1 : 0) + (offenerRuf(x) ? 1 : 0);
// Bitte um Hilfe: steht zuoberst, bis man «Erledigt» tippt, höchstens eine Woche (so lange wartet auch die Mitteilung)
const offenerRuf = x => x.hilferuf && !x.hilferuf.ok && Date.now() - x.hilferuf.z < 7 * 86400000 ? x.hilferuf : null;
// Antrag zum Entfernen: bleibt bei der Person gespeichert und oben sichtbar, bis er verfällt oder ausgeblendet wird
const ANTRAG_DAUER = 7 * 86400000; // gleich wie SENT_EXPIRES im Wächter (mac-app/lib/schutz.js)
// Vom iPhone (h = 'i') fragt Lumen nach einem Ja oder Nein: a = Antwort, s = verschickt, w = Beginn der Wartezeit,
// b = holt die Antwort selbst aus iCloud, da = 1 dort abgelegt, 0 hat nicht geklappt (dann als Nachricht)
const antragEnde = a => (a.w || a.t) + ANTRAG_DAUER;
const antragDa = x => x.antrag && !x.antrag.weg && Date.now() < antragEnde(x.antrag) ? x.antrag : null;
function offenerAntrag(x) { const a = antragDa(x); return a && !(a.a && (a.s || a.a === 'nein')) ? a : null; }
const antragBis = t => datum(new Date(t + ANTRAG_DAUER).toLocaleDateString('sv-SE'));
function bereichLeiste() {
  if (!S.personen.length) return '';
  const k = (b, t, i) => { const n = inB(b).reduce((m, x) => m + offene(x), 0); return `<button data-bereich="${b}" class="${b === B ? 'on' : ''}" aria-pressed="${b === B}">${i}<span>${t}</span>${n ? `<b aria-label="${esc(tr('Offene Anfragen: {a}', n))}">${n}</b>` : ''}</button>`; };
  return `<div class="bereich" role="group" aria-label="Bereich">${k('person', 'Vertrauensperson', SVG.personen)}${k('kind', 'Mein Kind', SVG.kind)}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-bereich]'); if (!b || b.dataset.bereich === B) return;
  bereich(b.dataset.bereich); save(); if (location.hash === '#heute') zeige(); else location.hash = 'heute';
});

// ---------- Ankommende Links verarbeiten (#k= Einrichtung, #a= Anfrage, #b= Bericht, #e= Ermutigung, #x= Antrag) ----------
let ziel = location.hash.slice(1) || 'heute', angekommen = null;
function eingang() {
  const h = location.hash.slice(1); if (!/^[kabexmfivwj]=/.test(h)) return;
  const q = new URLSearchParams(h);
  if (q.get('k')) {
    const key = q.get('k').toUpperCase().replace(/[^A-Z2-7]/g, '');
    if (base32ToBytes(key).length >= 10) angekommen = { art: 'k', key, n: (q.get('n') || '').slice(0, 40), kind: kindAus(q.get('kd')), pw: pwAus(q) };
    ziel = 'einrichten';
  } else if (q.get('m')) {
    angekommen = { art: 'm', t: q.get('m').replace(/[^\w-]/g, '') }; ziel = 'mlink';
  } else if (q.get('f')) {
    angekommen = { art: 'f', t: q.get('f').replace(/[^\w-]/g, '').slice(0, 400) }; ziel = 'freigabelink';
  } else if (q.get('i')) { // Einrichtungs-Code für das iPhone eines Kindes: enthält den Schlüssel, hier nichts speichern
    ziel = 'kindcode';
  } else if (q.get('v')) { // Link «aus der Ferne»: Jemand möchte, dass wir seine Vertrauensperson werden
    angekommen = { art: 'v', t: q.get('v'), ja: q.get('ja') === '1', ich: (q.get('ich') || '').slice(0, 25) }; ziel = 'fern';
  } else if (q.get('w')) { // Bestätigung: gehört zurück in Lumen auf das Gerät der begleiteten Person
    angekommen = { art: 'w', t: q.get('w'), s: q.get('s') || '' }; ziel = 'fernzurueck';
  } else if (q.get('a')) {
    const a = decJson(q.get('a'));
    if (a && /^[0-9a-f]{16}$/.test(a.a) && typeof a.z === 'string') {
      const b = a.kd ? 'kind' : 'person', pn = personNachName(a.n, b); if (pn) waehle(pn.id); else if (B !== b) bereich(b);
      if (anfrageAufnehmen(a, P)) save();
      ziel = 'anfrage/' + a.a;
    } else ziel = 'heute';
  } else if (q.get('b')) {
    const [p, s] = q.get('b').split('.'); const d = berichtLesen(decJson(p));
    if (d) {
      const pn = personNachName(d.n); if (pn) waehle(pn.id); else if (B !== 'person') bereich('person');
      berichtAufnehmen(P, p, s, d);
      if (d.n && !P.name) P.name = d.n;
      save(); ziel = 'bericht/' + d.bis;
    } else ziel = 'berichte';
  } else if (q.get('e')) {
    const e = decJson(q.get('e')); angekommen = e && typeof e.t === 'string' ? { art: 'e', t: e.t.slice(0, 600), v: String(e.v || '').slice(0, 40), d: +e.d || 0 } : null; ziel = 'fuerdich';
  } else if (q.get('x')) {
    const x = decJson(q.get('x')); // zugeordnet wird erst auf der Seite: Vor der PIN sind die Schlüssel noch nicht lesbar
    angekommen = x && typeof x === 'object' ? { art: 'x', n: String(x.n || '').slice(0, 40), t: Math.min(+x.t || Date.now(), Date.now()), p: /^[\w-]{11}$/.test(x.p) ? x.p : '', ...(x.h === 'i' ? { h: 'i', ...(x.b === 1 ? { b: 1 } : {}) } : {}) } : null;
    ziel = angekommen ? 'entfernen' : 'heute';
  } else if (q.get('j')) { // Ja oder Nein zum Löschen: gehört zurück in Lumen auf dem iPhone der begleiteten Person
    angekommen = { art: 'j', t: q.get('j') }; ziel = 'loeschantwort';
  }
  history.replaceState(null, '', '#' + ziel); // Daten aus der Adresszeile nehmen
}

// ---------- Anfragen, die als Sofort-Meldung direkt aufs Handy kamen (der Service Worker legt sie ab) ----------
function anfrageAufnehmen(a, person, brief) { // brief: kam über iCloud, unsere Freigabe geht auf demselben Weg zurück
  if (!a || !/^[0-9a-f]{16}$/.test(a.a) || typeof a.z !== 'string') return false;
  const b = a.kd ? 'kind' : 'person', zu = person || personNachName(a.n, b) || (B === b ? P : inB(b)[0]) || P;
  if (zu.anfragen.some(x => x.a === a.a)) return false;
  zu.anfragen.unshift({ a: a.a, z: a.z.slice(0, 300), u: String(a.u || '').slice(0, 120), k: String(a.k || '').slice(0, 80), g: String(a.g || '').slice(0, 200), n: String(a.n || '').slice(0, 40), t: +a.t || Date.now(), at: Date.now(), ...(brief ? { br: 1 } : {}), ...(a.ti ? { ti: String(a.ti).slice(0, 100) } : {}), ...(a.tx ? { tx: String(a.tx).slice(0, 240) } : {}), ...(a.kd ? { kd: 1, p: (Array.isArray(a.p) ? a.p : []).filter(x => typeof x === 'string').slice(0, 6).map(x => x.slice(0, 11)) } : {}) });
  zu.anfragen = zu.anfragen.slice(0, 30);
  return true;
}
function berichtAufnehmen(zu, p, s, d, selbst) {
  zu.berichte = zu.berichte.filter(x => !(x.d.von === d.von && x.d.bis === d.bis && x.d.h === d.h));
  zu.berichte.unshift({ p, s: s || '', d, at: Date.now(), ...(selbst ? { selbst: 1 } : {}) }); zu.berichte.sort((x, y) => y.d.bis.localeCompare(x.d.bis)); zu.berichte = zu.berichte.slice(0, 60);
}
// Wochenberichte, die von selbst aufs Handy kamen
async function pushBerichteHolen() {
  if (!window.LumenSpeicher) return false;
  let liste = []; try { liste = await LumenSpeicher.lesen('berichteEingang', []); } catch { return false; }
  if (!liste.length) return false;
  const karte = await LumenSpeicher.lesen('personen', {});
  let neu = false;
  for (const e of liste) {
    const d = e.x && berichtLesen(decJson(e.x.p)); if (!d) continue;
    const id = karte[e.p] && karte[e.p].id;
    berichtAufnehmen(S.personen.find(x => x.id === id) || personNachName(d.n) || inB('person')[0] || P, e.x.p, e.x.s, d, true); neu = true;
  }
  await LumenSpeicher.schreiben('berichteEingang', []);
  if (neu) save();
  return neu;
}
async function pushAnfragenHolen() {
  if (!window.LumenSpeicher) return false;
  let liste = []; try { liste = await LumenSpeicher.lesen('anfragenEingang', []); } catch { return false; }
  if (!liste.length) return false;
  const karte = await LumenSpeicher.lesen('personen', {});
  let neu = false;
  for (const e of liste) { const id = karte[e.p] && karte[e.p].id; if (anfrageAufnehmen(e.x, S.personen.find(x => x.id === id), ICLOUD)) neu = true; }
  await LumenSpeicher.schreiben('anfragenEingang', []);
  if (neu) save();
  return neu;
}

// Antrag zum Entfernen, der als Sofort-Meldung kam: auch ohne Link aus einer Nachricht zeigen
async function pushAntraegeHolen() {
  const l = (await meldungenLesen()).filter(m => m.t === 'umgehung' && (m.k === 'antragGesendet' || (m.h === 'i' && /^antrag(Wartezeit|Zurueck)$/.test(m.k))) && Date.now() - m.z < ANTRAG_DAUER).reverse(); // älteste zuerst
  if (!l.length) return false;
  const karte = await LumenSpeicher.lesen('personen', {});
  let neu = false;
  for (const m of l) {
    const x = S.personen.find(y => y.id === (karte[m.p] && karte[m.p].id));
    if (x && m.h === 'i') { if (antragVomIPhone(x, m)) neu = true; continue; }
    if (x && !(x.antrag && m.z <= x.antrag.t + 60000)) { x.antrag = { t: m.z }; neu = true; } // derselbe Antrag, vielleicht schon ausgeblendet: so lassen
  }
  if (neu) save();
  return neu;
}

// Bitte vom iPhone, Lumen löschen zu dürfen. d = ihre Kennung (Zeitpunkt), die auch in unserer Antwort steht. true = etwas ist neu
function antragVomIPhone(x, m) {
  const t = m.d || m.z, alt = x.antrag;
  if (alt && alt.t > t) return false;
  if (alt && alt.t === t) {
    if (m.k === 'antragZurueck' && !alt.weg) { alt.weg = 1; return true; }
    if (m.k === 'antragWartezeit' && !alt.w) { alt.w = m.z; if (alt.a === 'nein') { delete alt.a; delete alt.s; delete alt.da; } return true; }
    return false;
  }
  if (m.k === 'antragZurueck') return false;
  x.antrag = { t, h: 'i', ...(m.b ? { b: 1 } : {}), ...(m.k === 'antragWartezeit' ? { w: m.z } : {}) }; return true;
}

// Bitte um Hilfe, die als Sofort-Meldung kam. Erst nach der PIN, sonst liesse sich die Nummer nicht verschlüsselt ablegen
async function hilferufHolen() {
  if ((H && !ICLOUD) || !window.LumenSpeicher || !entsperrt()) return false;
  let liste = []; try { liste = await LumenSpeicher.lesen('hilferufEingang', []); } catch { return false; }
  if (!liste.length) return false;
  await LumenSpeicher.schreiben('hilferufEingang', []);
  const karte = await LumenSpeicher.lesen('personen', {});
  let neu = false;
  for (const r of liste) {
    const x = S.personen.find(y => y.id === (karte[r.p] && karte[r.p].id)); if (!x) continue;
    if (r.nr) { x.nr = r.nr; x.nrLand = r.l || ''; }
    if (!x.hilferuf || r.z > x.hilferuf.z) x.hilferuf = { z: r.z };
    neu = true;
  }
  if (neu) save();
  return neu;
}

// ---------- PIN-Sperre ----------
async function pinHash(pin, salt) { return bytesToB64u(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(salt + '|' + pin)))); }
// Eingebaut ohne Sperre der App (kein Touch ID/Windows Hello und kein eigener Code): PIN ist Pflicht
const entsperrt = () => H ? (hostSperre || (!!S.pin && sessionStorage.getItem('lbOffen') === '1')) : (!S.pin || (S.pin.v === 2 ? !!pinSchluessel : sessionStorage.getItem('lbOffen') === '1'));
function pinNeuBild() {
  $('tab').classList.add('hidden');
  app.innerHTML = `<div class="lock"><img src="${ICON}" alt=""><h1>Ich begleite</h1><p class="small">Dieser Bereich enthält die Schlüssel der Menschen, die du begleitest. Lege zuerst eine eigene PIN fest, damit niemand anderes ihn öffnen kann.</p>
    <input type="password" inputmode="numeric" autocomplete="off" id="pinIn" maxlength="8" placeholder="4 bis 8 Ziffern" aria-label="Neue PIN"><input type="password" inputmode="numeric" autocomplete="off" id="pinIn2" maxlength="8" placeholder="PIN wiederholen" aria-label="PIN wiederholen"><div class="err" id="pinErr"></div><button class="btn pri" id="pinOk">PIN festlegen</button></div>`;
  $('pinOk').onclick = async () => {
    const p = $('pinIn').value;
    if (!/^\d{4,8}$/.test(p)) { $('pinErr').textContent = 'Bitte 4 bis 8 Ziffern.'; return; }
    if (p !== $('pinIn2').value) { $('pinErr').textContent = 'Die beiden PINs sind nicht gleich.'; return; }
    await pinSetzen(p); sessionStorage.setItem('lbOffen', '1'); zeige();
  };
  $('pinIn').focus();
}
function sperrBild() {
  if (H && !S.pin) return pinNeuBild();
  $('tab').classList.add('hidden');
  app.innerHTML = `<div class="lock"><img src="${ICON}" alt=""><h1>${H ? 'Ich begleite' : 'Lumen Begleiter'}</h1><p class="small">Bitte deine PIN eingeben.</p>
    <input type="password" inputmode="numeric" autocomplete="off" id="pinIn" maxlength="8"><div class="err" id="pinErr"></div><button class="btn pri" id="pinOk">Öffnen</button></div>`;
  let fehl = 0;
  const go = async () => {
    $('pinOk').disabled = true; const ok = await pinOeffnen($('pinIn').value); $('pinOk').disabled = false;
    if (ok) { sessionStorage.setItem('lbOffen', '1'); $('tab').classList.remove('hidden'); await kennungenTeilen().catch(() => {}); await hilferufHolen().catch(() => false); zeige(); }
    else { fehl++; $('pinErr').textContent = 'Die PIN stimmt nicht.'; $('pinIn').value = ''; if (fehl >= 5) { $('pinOk').disabled = true; setTimeout(() => { $('pinOk').disabled = false; fehl = 0; }, 30000); $('pinErr').textContent = 'Zu viele Versuche. Bitte 30 Sekunden warten.'; } }
  };
  $('pinOk').onclick = go; $('pinIn').onkeydown = e => { if (e.key === 'Enter') go(); }; $('pinIn').focus();
}

// ---------- Seiten ----------
let codeTimer = null;
function codeLaufen(elCode, elBar, elRest) {
  clearInterval(codeTimer);
  const tick = async () => {
    if (!document.body.contains(elCode)) return clearInterval(codeTimer);
    const c = await totpJetzt(); const rest = 30 - Math.floor(Date.now() / 1000) % 30;
    elCode.textContent = zeigCode(c); elBar.style.width = (rest / 30 * 100) + '%'; elRest.textContent = `gilt noch ${rest} Sekunden`;
  };
  tick(); codeTimer = setInterval(tick, 1000);
}
const letzterBericht = () => P.berichte[0] && P.berichte[0].d;

// App auf dem Home-Bildschirm ohne Einladung: Nach «Annehmen» in Safari liegt sie in der Zwischenablage (fern), sonst in der Nachricht
const einladungKarte = () => `<div class="card"><h2>Hast du eine Einladung bekommen?</h2><p>Hast du sie eben in Safari angenommen? Dann genügt ein Tipp. Sonst halte den Link in der Nachricht gedrückt und kopiere ihn zuerst.</p><button class="btn pri" id="eIn">Einladung einfügen</button><div id="eFeld" class="hidden"><input type="text" id="lIn" placeholder="https://…" aria-label="Link" autocomplete="off" spellcheck="false"><button class="btn" id="lOk">Link öffnen</button></div></div>`;
function einladungKnoepfe() {
  if (!$('eIn')) return;
  $('lOk').onclick = () => linkOeffnen($('lIn').value);
  $('eIn').onclick = async () => {
    let t = ''; try { t = await navigator.clipboard.readText(); } catch {}
    if (/#[kv]=/.test(t)) return linkOeffnen(t);
    $('eFeld').classList.remove('hidden'); $('lIn').focus();
  };
}
// Noch nichts eingerichtet: zuerst fragen, worum es geht
function wahl() {
  const k = (h, i, t, u, b) => `<a class="card wahlk" href="${h}">${i}<div><h2>${t}</h2><p>${u}</p><span>${b}</span></div></a>`;
  app.innerHTML = kopf(H ? 'Ich begleite' : 'Lumen Begleiter', 'Wen möchtest du begleiten?') +
    (!H && istApp() ? einladungKarte() : '') +
    k('#einrichten', SVG.personen, 'Als Vertrauensperson', 'Jemand hat dich um Hilfe gebeten. Du gibst Seiten frei und machst Mut.', 'Verbinden') +
    k('#kind/neu', SVG.kind, 'Mein Kind', 'Du bestimmst, was dein Kind auf seinem iPhone öffnen darf.', 'Kind hinzufügen') +
    `<p class="small center">Du kannst auch beides tun.</p>`;
  einladungKnoepfe();
}
function kindLeer() {
  app.innerHTML = kopf(H ? 'Ich begleite' : 'Begleiter', 'Mein Kind') + bereichLeiste() +
    `<div class="card"><h2>iPhone deines Kindes schützen</h2><p>Wähle das Alter und zeig deinem Kind einen QR-Code. Danach gibst du Seiten von hier aus frei.</p><a class="btn pri" href="#kind/neu">Kind hinzufügen</a></div>`;
}

function heute() {
  if (!S.personen.length) return wahl();
  if (!P.key) return B === 'kind' ? kindLeer() : einrichtenLeer(true);
  if (P.kind) return heuteKind();
  if (angekommen && angekommen.art === 'x') angekommen = null;
  const b = letzterBericht();
  const offen = P.anfragen.find(x => !x.antwort && Date.now() - x.at < 3 * 86400000);
  const erm = P.erm[0];
  let schutz;
  if (!b) schutz = `<div class="li">${SVG.schild}<div>Noch kein Wochenbericht<em>Er kommt von selbst, wenn Sofort-Meldungen eingeschaltet sind, sonst per E-Mail mit einem Link.</em></div></div>`;
  else {
    const probleme = (b.g ? 1 : 0) + (b.wa ? 1 : 0) + (b.gl ? 1 : 0) + (b.gs ? 0 : 1);
    schutz = probleme ? `<div class="li warn">${SVG.warn}<div><span class="dot bad"></span>Bitte den Bericht ansehen<em>${tr('Bericht vom {a}: {b}', datum(b.bis), [b.g ? 'Lumen wurde gelöscht' : '', b.wa ? 'Wächter war aus' : '', b.gl ? 'Schutz gelockert' : '', b.gs ? '' : 'Schutz nicht eingerichtet'].filter(Boolean).map(x => tr(x)).join(', '))}</em></div></div>`
      : `<div class="li">${SVG.schild}<div><span class="dot"></span>Schutz lief die ganze Woche<em>laut Bericht vom ${datum(b.bis, { weekday: 'long', day: 'numeric', month: 'long' })}</em></div></div>`;
  }
  app.innerHTML = kopf(H ? 'Ich begleite' : 'Begleiter', tr('für {a}', name())) + bereichLeiste() + personenLeiste() +
    inB('person').filter(offenerRuf).map(x => `<a class="card li antrag rufkarte" href="#hilferuf" data-antrag="${esc(x.id)}">${SVG.herz}<div><b>${tr('{a} hat dich um Hilfe gebeten', esc(x.name || tr('Deine Person')))}</b><em>${vorKurz(x.hilferuf.z)} · ${tr('Tippe hier, um dich zu melden')}</em></div>${SVG.pfeil}</a>`).join('') +
    inB('person').filter(x => offenerAntrag(x) && x.antrag.h).map(x => `<a class="card antrag bitte" href="#entfernen" data-antrag="${esc(x.id)}"><b>${tr('{a} möchte Lumen löschen', esc(x.name || tr('Deine Person')))}</b><em>${x.antrag.a ? 'Dein Ja ist noch nicht verschickt.' : x.antrag.w ? tr('Die Wartezeit läuft bis {a}. Du kannst noch antworten.', antragBis(x.antrag.w)) : 'Lumen wartet auf dein Ja oder Nein.'}</em><span class="btn gold">${x.antrag.a ? 'Ja jetzt schicken' : 'Ansehen und antworten'}</span></a>`).join('') +
    inB('person').filter(x => offenerAntrag(x) && !x.antrag.h).map(x => `<a class="card li antrag" href="#entfernen" data-antrag="${esc(x.id)}">${SVG.warn}<div><b>${tr('{a} möchte Lumen entfernen', esc(x.name || tr('Deine Person')))}</b><em>${tr('Wartet auf deine Antwort, bis {a}', antragBis(x.antrag.t))}</em></div>${SVG.pfeil}</a>`).join('') +
    `<div class="card"><div class="lbl">Freigabe-Code</div><div class="code" id="c"></div><div class="bar"><i id="cb"></i></div><div class="small center" id="cr" style="margin-top:7px"></div>
      <p class="small center" style="margin:8px 0 0">Diesen Code nennst du ${esc(name())}, z. B. am Telefon, für eine Freigabe oder zum Entfernen von Lumen.</p></div>
     <div class="card"><div class="lbl">Auf einen Blick</div>${schutz}
      ${offen ? `<a class="li" href="#anfrage/${offen.a}" style="text-decoration:none;color:inherit">${SVG.uhr}<div>Offene Anfrage<em>${esc(offen.z.startsWith('datei:') ? 'Download: ' + (offen.u || '') : offen.z.replace(/^kanal:/, 'Telegram '))}</em></div>${SVG.pfeil}</a>`
        : `<div class="li">${SVG.uhr}<div>Keine offene Anfrage<em>${S.push || perBrief(P) ? 'Anfragen kommen direkt als Mitteilung' : 'Anfragen kommen als Link per Nachricht'}</em></div></div>`}
      <div id="mlZeile"></div>
      <div class="li">${SVG.herz}<div>${erm ? tr('Letzte Ermutigung {a}', vor(erm.at)) : 'Noch keine Ermutigung geschickt'}<em>${erm && Date.now() - erm.at < 3 * 86400000 ? 'Schön, dass du da bist.' : 'Vielleicht heute ein kurzes Wort?'}</em></div></div></div>
     ${P.bc || (P.fern && P.fern.g === 'i') ? `<a class="card li" href="#code" style="text-decoration:none;color:inherit;padding:14px 16px">${SVG.schild}<div>${P.bc ? 'Code für die Bildschirmzeit<em>Gesetzt. Nur du kennst ihn.</em>' : 'Beim nächsten Treffen: Code setzen<em>Dann bleibt der Schutz auch an schweren Tagen.</em>'}</div>${SVG.pfeil}</a>` : ''}
     <a class="btn pri" href="#ermutigen">Ermutigung schreiben</a>
     ${P.pw ? `<details class="card" style="margin-top:12px"><summary class="lbl" style="margin:0">Passwort für die Einstellungen</summary><div class="req center" translate="no" style="letter-spacing:.05em">${esc(P.pw)}</div><p class="small" style="margin:6px 0 0">Nur du siehst es. Damit ändert ihr zusammen etwas in Lumen.</p>${P.fern ? `<p class="small" style="margin:8px 0 0">${P.fern.g === 'i' ? '' : '<b>Beim nächsten Treffen:</b> Setze auch das Passwort des Computers oder den Code der Bildschirmzeit neu. Dann ist Lumen noch besser geschützt.'}</p>${perBrief(P) && P.fern.ok ? '' : '<a class="btn" href="#fernfertig">Antwort nochmals schicken</a>'}` : ''}</details>` : ''}
     ${H ? `<details class="card"><summary class="lbl" style="margin:0">Link aus einer Nachricht einfügen</summary><p class="small">Anfragen, Berichte und Anträge kommen als Link. Halte den Link gedrückt, wähle «Kopieren» und füge ihn hier ein.</p><input type="text" id="lIn" placeholder="https://…" autocomplete="off" spellcheck="false"><button class="btn" id="lOk">Link öffnen</button></details>`
       : istApp() ? `<details class="card"><summary class="lbl" style="margin:0">Link aus einer Nachricht einfügen</summary><p class="small">Links aus WhatsApp oder E-Mail öffnen sich im Browser. Halte den Link gedrückt, wähle «Kopieren» und füge ihn hier ein.</p><input type="text" id="lIn" placeholder="https://…" autocomplete="off" spellcheck="false"><button class="btn" id="lOk">Link öffnen</button></details>`
       : ios() ? `<div class="tip"><b>Für Sofort-Meldungen:</b> Lege den Begleiter auf den Home-Bildschirm und öffne ihn von dort. Er beginnt dort leer. <button class="btn" id="uebertragen" style="margin-top:8px">Verbindung für die App kopieren</button></div>` : ''}
     ${!H ? `<details class="card"><summary class="lbl" style="margin:0">In die Lumen-App übernehmen</summary><p class="small">Den Begleiter gibt es auch in der Lumen-App (Bereich «Ich begleite»). Kopiere die Verbindung und füge sie dort unter «Link einfügen» ein. Behalte den Text für dich: Wer ihn hat, kann Seiten freigeben.</p><button class="btn" id="zurApp">Verbindung kopieren</button></details>` : ''}`;
  app.querySelectorAll('[data-antrag]').forEach(a => a.addEventListener('click', () => { waehle(a.dataset.antrag); save(); }));
  codeLaufen($('c'), $('cb'), $('cr'));
  if ($('lOk')) $('lOk').onclick = () => linkOeffnen($('lIn').value);
  if ($('uebertragen')) $('uebertragen').onclick = () => kopieren(verbindungen());
  if ($('zurApp')) $('zurApp').onclick = () => kopieren(verbindungen());
  meldungZeile();
}

// Alle Verbindungen als Links (zum Übertragen in die Home-Bildschirm-App, in die Lumen-App oder zurück in die Web-App)
const verbindungen = () => S.personen.filter(x => x.key).map(x => `${BASE}#k=${x.key}&n=${encodeURIComponent(x.name || '')}${x.pw ? '&p=' + x.pw : ''}${x.kind ? '&kd=' + encJson(x.kind) : ''}`).join('\n');

// ---------- Aus der Ferne verbinden ----------
// Der Link (#v=) trägt nur den öffentlichen Schlüssel des anderen Geräts, unsere Bestätigung (#w=) nur unseren. Beide Seiten
// rechnen daraus denselben Freigabe-Schlüssel und das Passwort der Einstellungen (Gegenstücke: mac-app/lib/fern.js, Fern.swift).
// Texte hier bewusst kurz (Wunsch 22.12.): pro Bildschirm ein Satz und ein Knopf.
const pwAus = q => (/^[A-Z2-7]{4}-[A-Z2-7]{4}-[A-Z2-7]{4}$/.test(q.get('p') || '') ? q.get('p') : '');
const FERN_KURVE = { name: 'ECDH', namedCurve: 'P-256' };
const sha256 = async b => new Uint8Array(await crypto.subtle.digest('SHA-256', b));
async function fernRechnen(pubGeraet) {
  const andere = await crypto.subtle.importKey('raw', pubGeraet, FERN_KURVE, false, []);
  const paar = await crypto.subtle.generateKey(FERN_KURVE, false, ['deriveBits']); // geheimer Teil bleibt nur im Speicher
  const eigen = new Uint8Array(await crypto.subtle.exportKey('raw', paar.publicKey));
  const geheim = await crypto.subtle.deriveBits({ name: 'ECDH', public: andere }, paar.privateKey, 256);
  const beide = new Uint8Array(pubGeraet.length + eigen.length); beide.set(pubGeraet); beide.set(eigen, pubGeraet.length);
  const ikm = await crypto.subtle.importKey('raw', geheim, 'HKDF', false, ['deriveBits']);
  const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: await sha256(beide), info: enc.encode('lumen-fern-v1') }, ikm, 320));
  return { key: bytesToBase32(b.slice(0, 20)), pw: bytesToBase32(b.slice(20)).slice(0, 12).match(/.{4}/g).join('-'), p: bytesToB64u(eigen) };
}
// Einladung (#v=). Am iPhone kommen Mitteilungen nur in der App auf dem Home-Bildschirm an, und die hat einen eigenen Speicher.
// Darum entsteht der Schlüssel erst dort: In Safari wird nur «Annehmen» gesagt, die Einladung reist in der Startadresse mit
// (einladung.webmanifest hat keine start_url, dann nimmt das iPhone die offene Adresse). In ihr steht nichts Geheimes.
// Kommt sie dort trotzdem nicht an, liegt sie in der Zwischenablage. Wer einen QR-Code scannt, hat sonst nichts zum Einfügen.
const zugesagt = (v, ich) => '#' + new URLSearchParams({ v, ja: 1, ...(ich ? { ich } : {}) });
const safariHier = () => !H && ios() && !istApp();
async function fern() {
  const a = angekommen && angekommen.art === 'v' ? angekommen : null, o = a ? decJson(a.t) : null;
  let pub = null; try { pub = o && o.v === 1 ? b64uToBytes(o.p) : null; } catch {}
  if (!pub || pub.length !== 65) { angekommen = null; location.hash = 'heute'; return; }
  const n = String(o.n || '').slice(0, 40), i = bytesToB64u(await sha256(pub)).slice(0, 11);
  if (H && ((await H.eigeneKennungen().catch(() => [])) || []).includes(i)) return eigenesLumen(); // eigener Link, selbst geöffnet
  // Die App auf dem Home-Bildschirm startet immer mit der Einladung: Was schon beantwortet oder entfernt ist, führt nach «Heute»
  const da = S.personen.find(x => x.fern && x.fern.i === i);
  if (da) { angekommen = null; waehle(da.id); save(); location.hash = da.fern.ok && istApp() ? 'heute' : 'fernfertig'; return; }
  if (a.ja && istApp() && (S.fernWeg || []).includes(i)) { angekommen = null; location.hash = 'heute'; return; }
  const annehmen = async (wer, ich, tipp) => {
    const x = await fernRechnen(pub);
    if (B !== 'person') bereich('person');
    if (ich) S.ich = ich;
    P = personNeu({ key: x.key, pw: x.pw, name: wer, fern: { i, p: x.p, ...(o.g === 'i' ? { g: 'i' } : {}), ...(o.b === 1 ? { b: 1, von: o.p } : {}) } }); save(); waehle(P.id); save();
    if (o.b === 1 && tipp) P.fern.mit = await rufenErlauben() ? 1 : 0; // nur gleich nach einem Tipp, sonst lehnt das iPhone ungefragt ab
    angekommen = null; location.hash = 'fernfertig';
  };
  const schief = 'Das hat nicht geklappt. Bitte versuche es nochmals.';
  if (o.b === 1 && !a.ja && !a.browser && safariHier()) return inDieApp(a, n);
  if (a.ja && safariHier()) return aufsHandy(a, n, () => annehmen(n || tr('Deine Person'), a.ich).catch(() => toast(schief)));
  if (a.ja && n) try { return await annehmen(n, a.ich); } catch {} // schon in Safari zugesagt
  app.innerHTML = kopf(n ? tr('Willst du {a} begleiten?', n) : 'Willst du mich begleiten?') +
    `<div class="card"><p>Du wirst Vertrauensperson. Du machst Mut, bist da, wenn es schwer wird, und gibst Seiten frei.</p>
      <p class="small">${H ? 'Kostenlos. Alles bleibt auf diesem Gerät.' : 'Kostenlos und ohne Konto. Alles bleibt auf deinem Gerät.'}</p>
      ${n ? '' : '<label for="fN">Name der Person</label><input type="text" id="fN" maxlength="40" placeholder="z. B. Lukas" autocomplete="off">'}
      <label for="fIch">Dein Vorname</label><input type="text" id="fIch" maxlength="25" value="${esc(S.ich || a.ich)}" placeholder="z. B. Paul" autocomplete="given-name">
      <button class="btn pri" id="fJa">Annehmen</button><a class="btn" href="#heute">Nein, danke</a><div class="err" id="fF" role="alert"></div></div>
     ${COMPUTER ? `<div class="tip">${n ? tr('Ein Hilferuf von {a} kommt hier nur an, wenn der Computer an ist und der Browser läuft. Am Handy erreicht er dich zuverlässiger: Öffne die Einladung lieber dort.', esc(n)) : 'Ein Hilferuf kommt hier nur an, wenn der Computer an ist und der Browser läuft. Am Handy erreicht er dich zuverlässiger: Öffne die Einladung lieber dort.'}</div>` : ''}
     ${safariHier() && o.b !== 1 ? `<p class="small center"><a href="lumenapp://begleiten#v=${esc(a.t)}">Ich habe die Lumen-App</a></p>` : ''}`;
  $('fJa').onclick = async () => {
    const wer = n || $('fN').value.trim(), ich = $('fIch').value.trim().slice(0, 25);
    if (!wer) { $('fF').textContent = 'Bitte gib den Namen ein.'; return; }
    if (safariHier()) { // neu laden, damit Safari das Manifest ohne Startadresse nimmt (manifest-wahl.js)
      const v = n ? a.t : encJson({ ...o, n: wer });
      await Promise.race([(async () => { try { await navigator.clipboard.writeText(BASE + zugesagt(v, ich)); } catch {} })(), new Promise(f => setTimeout(f, 800))]);
      history.replaceState(null, '', zugesagt(v, ich)); location.reload(); return;
    }
    $('fJa').disabled = true;
    try { await annehmen(wer, ich, true); } catch { $('fJa').disabled = false; $('fF').textContent = schief; }
  };
}
// Einladung von einem iPhone, in Safari geöffnet: Der kurze Weg führt in die Lumen-App, dort genügt «Annehmen»
function inDieApp(a, n) {
  const laden = new URL('../' + (SPRACHE === 'de' ? '' : SPRACHE + '/') + '#download', BASE).href;
  app.innerHTML = kopf(n ? tr('{a} lädt dich ein', n) : 'Du bist eingeladen') +
    `<div class="card"><p>Hast du Lumen schon? Dann öffne die Einladung in der App.</p><a class="btn pri" id="fApp" href="lumenapp://begleiten#v=${esc(a.t)}">In Lumen öffnen</a>
      <a class="btn" href="${esc(laden)}">Lumen zuerst laden</a><p class="small" style="margin:10px 0 0">Tippe nach dem Laden nochmals auf den Link in der Nachricht.</p></div>
     <button class="btn still" id="fBrowser">Ohne App im Browser weiter</button>`;
  $('fBrowser').onclick = () => { a.browser = 1; fern(); };
}
const TEILEN = '<svg class="ic" viewBox="0 0 24 24" role="img" aria-label="Teilen"><path d="M12 15V3.5M8 7l4-3.5L16 7M7.5 10.5H6v10h12v-10h-1.5"/></svg>';
function aufsHandy(a, n, hier) {
  history.replaceState(null, '', zugesagt(a.t, a.ich)); // diese Adresse übernimmt der Home-Bildschirm
  app.innerHTML = kopf('Hol dir den Begleiter aufs Handy') +
    `<div class="card"><p>${n ? tr('Nur so kann {a} dich im schweren Moment rufen.', esc(n)) : 'Nur so kann dich die Person im schweren Moment rufen.'}</p>
      <ol class="hand"><li><span>Tippe unten in Safari auf «Teilen».</span>${TEILEN}</li><li><span>Wähle «Zum Home-Bildschirm».</span></li><li><span>Tippe auf «Hinzufügen».</span></li><li><span>Öffne den Begleiter auf dem Home-Bildschirm. Dort geht es weiter.</span><img src="${ICON}" alt=""></li></ol>
      <p class="small" style="margin:10px 0 0">Fragt der Begleiter dort nach einer Einladung? Tippe auf «Einladung einfügen».</p>
      <p class="small" style="margin:10px 0 0">Siehst du «Teilen» nicht? Tippe zuerst auf die drei Punkte.</p></div>
     <button class="btn" id="fHier">Ohne Home-Bildschirm weiter</button>`;
  $('fHier').onclick = hier;
}
// Nach «Annehmen»: zuerst Mitteilungen, dann eine einzige Antwort. Sie trägt den öffentlichen Schlüssel (w) und, wenn
// Mitteilungen erlaubt sind, das verschlüsselte Abo für die Sofort-Meldungen (s, gleich wie in kopplungsLink).
const rufenGeht = () => !H && pushGeht() && !safariHier();
// Mitteilungen erlauben: in der Lumen-App die des iPhones, im Browser Web-Push. true = {a} kann uns rufen
async function rufenErlauben() {
  if (H) return ICLOUD ? !!(await H.mitteilungen().catch(() => false)) : false;
  if (!rufenGeht()) return false;
  try {
    if (await Notification.requestPermission() !== 'granted') { P.fern.ohne = 1; return false; }
    await pushAbo(); S.push = S.push || { seit: Date.now() }; save(); return true;
  } catch { return false; }
}
const fernAntwort = async x => ({ v: 1, i: x.fern.i, p: x.fern.p, c: bytesToB64u(await hmac('SHA-256', base32ToBytes(x.key), enc.encode('lumen-fern|' + x.fern.i))).slice(0, 22), n: (S.ich || '').slice(0, 25) });
// Lumen-App: Antwort in den Briefkasten legen. Das andere iPhone holt sie von selbst ab
async function perBriefAntworten(x) {
  if (!perBrief(x) || !x.fern.von) return false;
  if (!x.fern.ok && await H.antworten({ p: x.fern.von, i: x.fern.i, w: { ...await fernAntwort(x), m: 1 } }).catch(() => false)) { x.fern.ok = 1; save(); }
  return !!x.fern.ok;
}
function fernDa() {
  const n = esc(name());
  app.innerHTML = kopf(tr('Du begleitest {a}', name())) +
    `<div class="card"><div class="li">${SVG.schild}<div>${tr('Verbunden')}<em>${tr('seit heute')}</em></div></div>
      <a class="li" href="#code" style="text-decoration:none;color:inherit">${SVG.uhr}<div>${tr('Noch offen')}<em>${tr('Code auf dem iPhone von {a} setzen', n)}</em></div>${SVG.pfeil}</a></div>
     <div class="tip">${P.fern.mit ? tr('Braucht {a} dich, leuchtet dein Handy auf.', n) : tr('Mitteilungen sind aus. Erlaube sie in den iPhone-Einstellungen unter Lumen, sonst siehst du einen Hilferuf von {a} erst, wenn du Lumen öffnest.', n)}</div>
     <a class="btn pri" href="#heute">Fertig</a>`;
}
async function fernFertig() {
  if (!P.fern || !P.key) { location.hash = 'heute'; return; }
  if (perBrief(P)) {
    const x = P; if (!x.fern.ok) app.innerHTML = kopf('Einen Moment …');
    const da = await perBriefAntworten(x);
    if (x !== P || location.hash !== '#fernfertig') return;
    if (da) return fernDa();
  }
  if (rufenGeht() && !S.push && !P.fern.ohne) return fernRufen();
  const wer = P, w = await fernAntwort(P);
  let abo = ''; if (rufenGeht() && S.push) try { abo = '&s=' + await kopplungsBlob(P, await pushAbo(), P.fern.b); } catch {}
  if (wer !== P || location.hash !== '#fernfertig') return; // inzwischen weitergetippt
  const teil = `#w=${encJson({ ...w, ...(perBrief(P) ? { m: 1 } : {}) })}${abo}`, link = BASE + teil;
  if (P.fern.b) { // Das andere iPhone kann die Antwort scannen
    app.innerHTML = kopf(tr('Zeig {a} diesen Code', name())) +
      `<div class="card center"><p>${tr('{a} scannt ihn in Lumen. Danach seid ihr verbunden.', esc(name()))}</p><div id="fQr" class="fqr">${self.lumenQrSvg('lumenapp://verbinden' + teil, 'L')}</div></div>
       <details class="card"${COMPUTER ? ' open' : ''}><summary class="lbl" style="margin:0">${tr('Ist {a} nicht da?', esc(name()))}</summary><p class="small">Dann schick die Antwort als Link.</p>${teilenKnoepfe(tr('Ich begleite dich gern. Öffne diese Antwort in Lumen:') + ' ' + link, tr('Lumen: meine Antwort'))}</details>
       <a class="btn pri" href="#heute" id="fFertig">Fertig</a>`;
    $('fFertig').onclick = () => { if (!perBrief(P)) P.fern.ok = 1; save(); };
    return;
  }
  app.innerHTML = kopf('Jetzt nur noch deine Antwort') +
    `<div class="card" id="fAntwort"><p>${tr('Schick sie {a}. Ein Tipp darauf, und ihr seid verbunden.', esc(name()))}</p>${teilenKnoepfe(tr('Ich begleite dich gern. Öffne diese Antwort in Lumen:') + ' ' + link, tr('Lumen: meine Antwort'))}</div>
     ${abo ? `<p class="small center">${tr('Sobald {a} sie öffnet, bekommst du hier eine erste Mitteilung.', esc(name()))}</p>` : ''}
     <a class="btn" href="#heute" id="fFertig">Fertig</a>`;
  const ok = () => { P.fern.ok = 1; save(); };
  $('fFertig').onclick = ok;
  $('fAntwort').addEventListener('click', e => { if (e.target.closest('a,button')) { ok(); $('fFertig').classList.add('pri'); } });
}
function fernRufen() {
  app.innerHTML = kopf(tr('Darf {a} dich rufen?', name())) +
    `<div class="card"><p>${tr('Wenn es schwer wird, kann {a} dich mit einem Tipp um Hilfe bitten. Dafür braucht der Begleiter Mitteilungen.', esc(name()))}</p>
      <button class="btn pri" id="fMit">Mitteilungen erlauben</button><button class="btn" id="fOhne">Lieber ohne Mitteilungen</button></div>`;
  const ohne = () => { P.fern.ohne = 1; save(); fernFertig(); };
  $('fOhne').onclick = ohne;
  $('fMit').onclick = async () => {
    $('fMit').disabled = true;
    try {
      if (await Notification.requestPermission() !== 'granted') { toast('Mitteilungen sind aus. Du kannst sie später unter «Hilfe» einschalten.'); return ohne(); }
      await pushAbo(); S.push = { seit: Date.now() }; save(); fernFertig();
    } catch { toast('Mitteilungen gehen gerade nicht. Du kannst sie später unter «Hilfe» einschalten.'); ohne(); }
  };
}
// Der Antwort-Link öffnet sich beim Gerät der begleiteten Person zuerst im Browser: weiter nach Lumen
function fernZurueck() {
  const a = angekommen && angekommen.art === 'w' ? angekommen : null; if (!a || !/^[A-Za-z0-9_-]{80,600}$/.test(a.t)) { location.hash = 'heute'; return; }
  const teil = '#w=' + a.t + (/^[A-Za-z0-9_-]{60,4000}$/.test(a.s) ? '&s=' + a.s : ''), n = String((decJson(a.t) || {}).n || '').slice(0, 25), i = !H && ios();
  app.innerHTML = kopf(n ? tr('{a} hat Ja gesagt', n) : 'Deine Vertrauensperson hat Ja gesagt') +
    `<div class="card"><p>${i ? 'Öffne die Antwort in Lumen. Dann seid ihr verbunden.' : 'Füge die Antwort in Lumen ein. Dann seid ihr verbunden.'}</p>${i ? `<a class="btn pri" href="lumenapp://verbinden${esc(teil)}">In Lumen öffnen</a>` : ''}<button class="btn${i ? '' : ' pri'}" data-kopie="${esc(BASE + teil)}">Antwort kopieren</button></div>`;
}

// ---------- Bildschirmzeit-Code ----------
// Nur die Vertrauensperson tippt ihn auf dem iPhone ein. Hier bleibt er mit der PIN verschlüsselt gemerkt (speicherText),
// er steht in keinem Link und in keiner Übertragung.
let codeWahl = null; // { c, schritt } während des Setzens
const EINFACH = /^(\d)\1{3}$|^(19|20)\d\d$|^(\d\d)\3$/, REIHE = '01234567890 09876543210';
function codeVorschlag() {
  for (;;) { const z = crypto.getRandomValues(new Uint16Array(1))[0]; if (z >= 60000) continue; const c = String(z % 10000).padStart(4, '0'); if (!EINFACH.test(c) && !REIHE.includes(c)) return c; }
}
const codeSicher = () => hostSperre || !!S.pin;
function code() {
  if (!P.key || P.kind || !S.personen.includes(P)) { location.hash = 'heute'; return; }
  const n = esc(name()), W = codeWahl, zurueck = '<a class="back" href="#heute">‹ Heute</a>';
  if (!W) {
    app.innerHTML = zurueck + kopf('Code für die Bildschirmzeit', tr('für {a}', name())) + (P.bc
      ? `<div class="card"><div class="code" id="bcZeig" translate="no" aria-live="polite">••••</div><button class="btn pri" id="bcAuf">Code ansehen</button>
          <p class="small" style="margin:12px 0 0">${tr('Fragt {a} nach dem Code? Redet zuerst miteinander.', n)}</p></div>
         <button class="btn" id="bcNeu">Neuen Code setzen</button><button class="btn nein" id="bcWeg">Code hier vergessen</button>`
      : `<div class="card"><p>${tr('Mit diesem Code kannst nur noch du die Bildschirmzeit auf dem iPhone von {a} ändern. So bleibt der Schutz, auch an schweren Tagen.', n)}</p>
          <p>${tr('Nehmt euch dafür fünf Minuten Zeit und das iPhone von {a} dazu.', n)}</p><button class="btn pri" id="bcLos">Wir sind zusammen</button><a class="btn" href="#heute">Beim nächsten Treffen</a></div>`);
    const los = () => { codeWahl = { c: codeVorschlag(), schritt: 1 }; code(); };
    if ($('bcLos')) $('bcLos').onclick = los;
    if (!P.bc) return;
    $('bcNeu').onclick = los;
    $('bcAuf').onclick = () => { const zu = $('bcAuf').dataset.auf === '1'; $('bcZeig').textContent = zu ? '••••' : P.bc; $('bcAuf').dataset.auf = zu ? '' : '1'; $('bcAuf').textContent = zu ? 'Code ansehen' : 'Code verbergen'; };
    let scharf = false;
    $('bcWeg').onclick = () => { if (!scharf) { scharf = true; $('bcWeg').textContent = 'Wirklich vergessen? Nochmals tippen'; return; } delete P.bc; save(); toast('Vergessen'); code(); };
    return;
  }
  const weiter = s => { W.schritt = s; code(); window.scrollTo(0, 0); };
  if (W.schritt === 1) {
    app.innerHTML = zurueck + kopf('Dein Code', tr('für das iPhone von {a}', name())) +
      `<div class="card"><div class="code" translate="no">${esc(W.c)}</div><button class="btn" id="bcAnders">Anderer Vorschlag</button>
        <details style="margin-top:8px"><summary>Eigenen Code wählen</summary><input type="text" inputmode="numeric" id="bcEigen" maxlength="4" autocomplete="off" aria-label="Eigener Code" placeholder="4 Ziffern"><button class="btn" id="bcNimm">Diesen Code nehmen</button></details></div>
       <div class="card"><p><b>${tr('Auf dem iPhone von {a}:', n)}</b></p><ol class="hand"><li><span>Einstellungen › Bildschirmzeit öffnen.</span></li><li><span>Ganz unten «Code & Verwaltung», dann «Bildschirmzeit-Einstellungen sperren».</span></li><li><span>Den Code zweimal eintippen, ohne dass jemand zuschaut.</span></li></ol>
        <p class="small" style="margin:10px 0 0">${tr('Gibt es schon einen Code? Dann gibt {a} ihn ein, und du änderst ihn. Vor iOS 27 heissen die Menüs etwas anders.', n)}</p></div>
       <button class="btn pri" id="bcWeiter">Weiter</button>`;
    $('bcAnders').onclick = () => { W.c = codeVorschlag(); code(); };
    $('bcNimm').onclick = () => { const v = $('bcEigen').value; if (!/^\d{4}$/.test(v)) { toast('Bitte 4 Ziffern.'); return; } if (EINFACH.test(v) || REIHE.includes(v)) { toast('Der ist leicht zu erraten. Nimm lieber einen anderen.'); return; } W.c = v; code(); };
    $('bcWeiter').onclick = () => weiter(2);
  } else if (W.schritt === 2) {
    app.innerHTML = kopf('Jetzt dein Apple Account') +
      `<div class="card"><p>Das iPhone fragt, mit welchem Apple Account man den Code zurücksetzen darf.</p>
        <p>${tr('Gib deinen eigenen ein, nie den von {a}. Sonst lässt sich dein Code zurücksetzen.', n)}</p>
        <p class="small" style="margin:0">Hast du keinen? Dann überspring die Frage auf dem iPhone. Vergiss den Code dann nicht, sonst hilft auch Apple kaum weiter.</p></div>
       <button class="btn pri" id="bcWeiter">Erledigt, Code merken</button><button class="btn" id="bcRueck">Zurück</button>`;
    $('bcRueck').onclick = () => weiter(1);
    $('bcWeiter').onclick = () => codeSicher() ? merkeCode() : weiter(3);
  } else {
    app.innerHTML = kopf('Schütze den Code mit einer PIN') +
      `<div class="card"><p>So sieht ihn niemand, der dein Gerät in die Hand nimmt. Der Begleiter fragt ab jetzt beim Öffnen danach.</p>
        <input type="password" inputmode="numeric" autocomplete="off" id="pinIn" maxlength="8" placeholder="4 bis 8 Ziffern" aria-label="Neue PIN"><input type="password" inputmode="numeric" autocomplete="off" id="pinIn2" maxlength="8" placeholder="PIN wiederholen" aria-label="PIN wiederholen" style="margin-top:8px"><div class="err" id="pinErr" role="alert"></div>
        <button class="btn pri" id="pinOk">PIN festlegen</button></div>`;
    $('pinOk').onclick = async () => {
      const p = $('pinIn').value;
      if (!/^\d{4,8}$/.test(p)) { $('pinErr').textContent = 'Bitte 4 bis 8 Ziffern.'; return; }
      if (p !== $('pinIn2').value) { $('pinErr').textContent = 'Die beiden PINs sind nicht gleich.'; return; }
      if (p === W.c) { $('pinErr').textContent = 'Bitte nimm eine andere Zahl als den Code.'; return; }
      $('pinOk').disabled = true; await pinSetzen(p); sessionStorage.setItem('lbOffen', '1'); merkeCode();
    };
  }
}
function merkeCode() {
  P.bc = codeWahl.c; codeWahl = null; save();
  app.innerHTML = kopf('Lumen ist jetzt fest') + `<div class="card"><h2>Gut gemacht, ihr zwei.</h2><p>${hostSperre ? 'Den Code hast nur du. Du findest ihn hier unter «Heute».' : 'Den Code hast nur du. Du findest ihn hier unter «Heute», mit deiner PIN geschützt.'}</p></div><a class="btn pri" href="#heute">Fertig</a>`;
}

// ---------- iPhone eines Kindes ----------
// Eltern legen hier ein Kind an. Der QR-Code trägt Schlüssel, Namen und Regeln direkt aufs iPhone des Kindes (Kinder.swift);
// nichts davon geht über einen Server. Jeder Elternteil hat einen eigenen Schlüssel.
const KIND_ALTER = [['9', 'bis 9'], ['12', '10 bis 12'], ['15', '13 bis 15'], ['16', 'ab 16']];
const KIND_VORSCHLAG = {
  9: { nur: 1, sm: 1, yt: 1, ab: '19:30', bis: '07:00' }, 12: { nur: 1, sm: 1, yt: 1, ab: '20:30', bis: '06:30' },
  15: { nur: 0, sm: 1, yt: 0, ab: '21:30', bis: '06:00' }, 16: { nur: 0, sm: 0, yt: 0, ab: '', bis: '06:00' }
};
// Erste erlaubte Seiten: nur ein Vorschlag, die Eltern sehen und ändern die Liste vor dem Einrichten
const KIND_SEITEN = {
  de: ['klexikon.zum.de', 'fragfinn.de', 'blinde-kuh.de', 'wdrmaus.de', 'anton.app'], fr: ['fr.vikidia.org', 'lumni.fr', '1jour1actu.com', 'anton.app'],
  it: ['it.vikidia.org', 'focusjunior.it', 'anton.app'], en: ['kids.britannica.com', 'natgeokids.com', 'dkfindout.com', 'anton.app']
};
const KIND_GILT = 10 * 60000;
const kindVorschlag = alter => ({ ...KIND_VORSCHLAG[alter], s: KIND_VORSCHLAG[alter].nur ? [...(KIND_SEITEN[SPRACHE] || KIND_SEITEN.de)] : [] });
const kindSeiten = t => [...new Set(String(t).split(/[\s,;]+/).map(x => x.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[/:?#].*$/, '')).filter(x => /^[a-z0-9.-]+\.[a-z0-9-]+$/.test(x)))].slice(0, 40);
// Kind aus «Verbindung kopieren» (Umzug zwischen Web-App und Lumen): kommt wieder als Kind an, nur geprüfte Werte
function kindAus(t) {
  const o = t && decJson(t); if (!o || !KIND_ALTER.some(([k]) => k === o.a)) return null;
  const r = o.r || {}, zeit = (z, sonst) => /^\d\d:\d\d$/.test(z) ? z : sonst;
  return { a: o.a, r: { nur: r.nur ? 1 : 0, sm: r.sm ? 1 : 0, yt: r.yt ? 1 : 0, ab: zeit(r.ab, ''), bis: zeit(r.bis, '06:00'), s: kindSeiten(Array.isArray(r.s) ? r.s.join(' ') : '') } };
}
let kindForm = null; // { n, a, r } bis zum Speichern
function kind(arg) {
  if (arg === 'neu' || !kindForm) kindForm = arg !== 'neu' && P.key && P.kind ? { n: P.name, a: P.kind.a, r: JSON.parse(JSON.stringify(P.kind.r)) } : { n: '', a: '12', r: kindVorschlag('12'), neu: true };
  const F = kindForm, R = F.r;
  const an = (k, t, u) => `<label class="wahlz"><input type="checkbox" data-r="${k}"${R[k] ? ' checked' : ''}><span>${t}<em>${u}</em></span></label>`;
  app.innerHTML = `<a class="back" href="${F.neu ? '#heute' : '#regeln'}">‹ Zurück</a>` + kopf(F.neu ? 'Kind schützen' : 'Regeln ändern', F.neu ? 'iPhone deines Kindes' : F.n) +
    `<div class="card"><label for="kN" style="margin-top:0">Vorname deines Kindes</label><input type="text" id="kN" maxlength="25" value="${esc(F.n)}" placeholder="z. B. Mia" autocomplete="off">
      <label>Alter</label><div class="alter">${KIND_ALTER.map(([k, t]) => `<button class="chip${k === F.a ? ' on' : ''}" data-alter="${k}" aria-pressed="${k === F.a}">${t}</button>`).join('')}</div></div>
     <div class="card"><div class="lbl">Unser Vorschlag für dieses Alter</div>
      ${an('nur', 'Nur erlaubte Seiten', 'Jede neue Seite fragt dein Kind bei dir an')}
      ${an('sm', 'Soziale Medien sperren', 'Instagram, TikTok, Snapchat, Facebook, X, Threads und Reddit')}
      ${an('yt', 'YouTube sperren', 'Sonst läuft es im eingeschränkten Modus und mit Prüfung')}
      <label class="wahlz"><input type="checkbox" id="kAb"${R.ab ? ' checked' : ''}><span>Abendruhe<em>Dann bleibt der Browser zu, Tagebuch und Bibel gehen weiter</em></span></label>
      <div class="row zeiten${R.ab ? '' : ' hidden'}"><label>Ab <input type="time" id="kVon" value="${esc(R.ab || '21:00')}"></label><label>Bis <input type="time" id="kBis" value="${esc(R.bis)}"></label></div>
      <p class="small" style="margin:10px 0 0">Bilder, Videos und Texte prüft Lumen immer streng. Hilfsangebote für Kinder sind immer offen.</p></div>
     <div class="card${R.nur ? '' : ' hidden'}" id="kSeitenK"><div class="lbl">Erlaubte Seiten am Anfang</div><p class="small">Das ist nur ein Vorschlag. Schau dir die Seiten kurz selbst an und nimm weg, was du nicht willst. Eine Adresse pro Zeile.</p>
      <textarea id="kS" rows="6" autocapitalize="none" autocorrect="off" spellcheck="false" translate="no">${esc((R.s || []).join('\n'))}</textarea></div>
     ${F.neu ? `<div class="card"><div class="lbl">Zuerst Lumen laden</div><p class="small" style="margin:0">Lade Lumen auf das iPhone deines Kindes, bevor du weitergehst. Der QR-Code gilt nur 10 Minuten.</p>
      ${F.a === '16' ? '' : `<details class="af"><summary><span class="af-k"><span class="af-16" aria-hidden="true">16+</span><span>Dein Kind ist jünger als 16?</span></span></summary><p>Kein Problem. Lumen ist als Browser im App Store ab 16 freigegeben, und du kannst für dein Kind eine Ausnahme erlauben.</p>
       <ol><li><div class="af-b af-1" aria-hidden="true"><span><img src="${ICON}" alt=""><i></i><b><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="11" width="13" height="9" rx="2.4"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg></b></span></div><div><b>Dein Kind fragt an</b><span>Es tippt im App Store bei Lumen auf «Laden» und schickt dir eine Anfrage.</span></div></li><li><div class="af-b af-2" aria-hidden="true"><u></u><span><img src="${ICON}" alt=""><b>?</b></span></div><div><b>Du wirst gefragt</b><span>Die Anfrage kommt in «Nachrichten» an. Antworte innert 24 Stunden, sonst muss dein Kind nochmals fragen.</span></div></li><li><div class="af-b af-3" aria-hidden="true"><span><img src="${ICON}" alt=""><b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></b></span></div><div><b>Du erlaubst es</b><span>Gleich dort oder auf dem iPhone deines Kindes mit deinem Apple-Account.</span></div></li></ol>
       <div class="af-v"><div class="lbl">So klappt es</div><div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>Dein Kind hat einen eigenen Apple-Account in eurer Familienfreigabe</span></div><div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>Du stehst in den Kontakten deines Kindes</span></div><div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>Eure Geräte haben die neuste Software</span></div></div>
       <a class="btn" href="https://support.apple.com/125399" target="_blank" rel="noopener" data-extern>Anleitung von Apple</a></details>`}</div>` : ''}
     ${F.neu ? `<div class="tip"><b>Kein Filter erkennt alles. Lumen ersetzt nicht deine Aufsicht.</b> Sprich mit deinem Kind darüber, was es im Internet sieht, und schau ab und zu selbst mit.</div>` : ''}
     <div class="err" id="kF"></div><button class="btn pri" id="kW">Weiter zum QR-Code</button>`;
  const lesen = () => {
    F.n = $('kN').value.trim().slice(0, 25); app.querySelectorAll('[data-r]').forEach(x => { R[x.dataset.r] = x.checked ? 1 : 0; });
    R.ab = $('kAb').checked ? ($('kVon').value || '21:00') : ''; R.bis = $('kBis').value || '06:00'; R.s = kindSeiten($('kS').value);
  };
  app.querySelectorAll('[data-alter]').forEach(b => b.onclick = () => { lesen(); F.a = b.dataset.alter; F.r = kindVorschlag(F.a); kind(); });
  app.querySelector('[data-r="nur"]').onchange = e => { lesen(); if (e.target.checked && !R.s.length) R.s = kindVorschlag('12').s; kind(); };
  $('kAb').onchange = () => { lesen(); kind(); };
  $('kW').onclick = () => {
    lesen();
    if (!F.n) { $('kF').textContent = 'Bitte gib den Vornamen ein.'; $('kN').focus(); return; }
    if (R.ab && R.ab === R.bis) { $('kF').textContent = 'Anfang und Ende der Abendruhe sind gleich.'; return; }
    if (F.neu) P = personNeu({ key: bytesToBase32(crypto.getRandomValues(new Uint8Array(20))) });
    P.name = F.n; P.kind = { a: F.a, r: R }; save(); waehle(P.id); save(); kindForm = null; kindGezeigt = 0;
    location.hash = 'kindqr';
  };
}
// QR-Code fürs iPhone des Kindes: gilt 10 Minuten, danach zeichnet «Neuen Code zeigen» einen neuen
let kindGezeigt = 0, kindTimer = null;
function kindqr() {
  if (!P.kind || !P.key) { location.hash = 'heute'; return; }
  if (!kindGezeigt || Date.now() - kindGezeigt > KIND_GILT) kindGezeigt = Date.now();
  const r = P.kind.r, daten = { v: 1, k: P.key, n: P.name, t: Math.floor(kindGezeigt / 1000), a: P.kind.a, r: { nur: r.nur, sm: r.sm, yt: r.yt, ab: r.ab, bis: r.bis, ...(r.nur ? { s: r.s } : {}) } };
  if (S.ich) daten.e = S.ich;
  app.innerHTML = `<a class="back" href="#regeln">‹ Zurück</a>` + kopf('QR-Code zeigen', tr('für {a}', P.name)) +
    `<div class="card center" id="kQ">${self.lumenQrSvg(BASE + '#i=' + encJson(daten))}<p class="small" style="margin:8px 0 0">Gilt 10 Minuten</p></div>
     <div class="card"><div class="lbl">Auf dem iPhone deines Kindes</div><ol style="padding-left:20px;margin:0"><li>Lumen öffnen</li><li>«iPhone eines Kindes» antippen</li><li>Diesen Code scannen</li></ol>
      <p class="small" style="margin:10px 0 0">Ist Lumen dort schon eingerichtet? Dann öffne in Lumen die Einstellungen und tippe auf «QR-Code der Eltern scannen».</p></div>
     <div class="tip">Scanne den Code selbst und lass ihn von niemandem fotografieren. Er enthält deinen Schlüssel.</div>
     <a class="btn pri" href="#heute">Fertig</a>`;
  clearTimeout(kindTimer);
  kindTimer = setTimeout(() => {
    if (!$('kQ')) return;
    $('kQ').innerHTML = '<p>Dieser Code ist abgelaufen.</p><button class="btn pri" id="kNeu">Neuen Code zeigen</button>';
    $('kNeu').onclick = () => { kindGezeigt = 0; kindqr(); };
  }, KIND_GILT - (Date.now() - kindGezeigt));
}
// Einrichtungs-Code mit der Kamera statt in Lumen gescannt
function kindcode() {
  app.innerHTML = kopf('Code für Lumen') + `<div class="card"><p>Dieser Code gehört in die Lumen-App auf dem iPhone deines Kindes. Öffne dort Lumen, tippe auf «iPhone eines Kindes» und scanne ihn noch einmal.</p><p class="small">Hier wurde nichts gespeichert.</p><a class="btn" href="#heute">Weiter</a></div>`;
}
// Anfrage eines Kindes, aber ohne passenden Schlüssel hier (z. B. Link in Safari geöffnet, das Kind ist in der Lumen-App angelegt)
let fremd = null;
function fremdeAnfrage(a) {
  fremd = a; P.anfragen = P.anfragen.filter(x => x !== a); save(); // nicht bei einer anderen Person liegen lassen
  const { a: id, z, u, k, g, n, t, p } = a;
  app.innerHTML = kopf(tr('Anfrage von {a}', n || tr('deinem Kind'))) + `<div class="card"><p>Du hast dein Kind in der Lumen-App angelegt? Dann beantworte die Anfrage dort.</p>
    ${!H && ios() ? `<a class="btn pri" href="lumenapp://begleiten#a=${encJson({ a: id, z, u, k, g, n, t, p, kd: 1 })}">In Lumen öffnen</a>` : ''}
    <p class="small" style="margin-top:10px">${H ? 'Der Schlüssel für diese Anfrage ist auf diesem Gerät nicht vorhanden.' : 'Oder kopiere den Link aus der Nachricht und füge ihn in Lumen unter «Ich begleite» ein.'}</p><a class="btn" href="#heute">Weiter</a></div>`;
}
function heuteKind() {
  const offen = P.anfragen.filter(x => !x.antwort && Date.now() - x.at < 7 * 86400000);
  app.innerHTML = kopf(H ? 'Ich begleite' : 'Begleiter', tr('für {a}', name())) + bereichLeiste() + personenLeiste() +
    `<div class="card"><div class="lbl">Anfragen</div>${offen.length ? offen.map(x => `<a class="li" href="#anfrage/${x.a}" style="text-decoration:none;color:inherit">${SVG.uhr}<div><span translate="no">${esc(x.z)}</span>${x.g ? `<em translate="no">«${esc(x.g)}»</em>` : ''}</div>${SVG.pfeil}</a>`).join('') : '<p class="small" style="margin:0">Keine offene Anfrage. Dein Kind schickt dir den Link per Nachricht.</p>'}
      <label for="lIn">Link aus einer Nachricht einfügen</label><input type="text" id="lIn" placeholder="https://…" autocomplete="off"><button class="btn" id="lOk">Öffnen</button></div>
     <div class="card"><div class="lbl">Eltern-Code</div><div class="code" id="c"></div><div class="bar"><i id="cb"></i></div><div class="small center" id="cr" style="margin-top:7px"></div>
      <p class="small center" style="margin:8px 0 0">Er öffnet auf dem iPhone deines Kindes eine gesperrte Seite für 1 Stunde oder die Einstellungen. Gib ihn am besten selbst ein.</p></div>`;
  codeLaufen($('c'), $('cb'), $('cr'));
  $('lOk').onclick = () => linkOeffnen($('lIn').value);
}
// Regeln des Kindes, QR-Code und weitere Kinder
function regeln() {
  if (!P.kind) { location.hash = 'heute'; return; }
  const r = P.kind.r;
  const z = (an, t, u) => `<div class="li">${an ? SVG.schild : SVG.uhr}<div>${t}<em>${u}</em></div></div>`;
  app.innerHTML = kopf('Regeln', tr('für {a}', name())) + bereichLeiste() + personenLeiste() +
    `<div class="card"><div class="lbl">Regeln, die du gewählt hast</div>${z(1, r.nur ? 'Nur erlaubte Seiten' : 'Alle Seiten mit Filter', r.nur ? 'Jede neue Seite fragt dein Kind bei dir an' : 'Bilder, Videos und Texte werden streng geprüft')}
      ${z(1, r.sm ? 'Soziale Medien gesperrt' : 'Soziale Medien mit Schutzregeln', r.yt ? 'YouTube gesperrt' : 'YouTube im eingeschränkten Modus')}${z(0, r.ab ? tr('Abendruhe von {a} bis {b}', r.ab, r.bis) : 'Keine Abendruhe', 'im Lumen-Browser')}
      <a class="btn" href="#kind">Regeln ändern</a><a class="btn" href="#kindqr">QR-Code zeigen</a><p class="small" style="margin:10px 0 0">Geänderte Regeln gelten, sobald das iPhone deines Kindes den neuen Code gescannt hat.</p></div>
     <a class="btn" href="#kind/neu">Weiteres Kind hinzufügen</a>
     <button class="btn nein" id="kWeg">Kind entfernen</button>`;
  let scharf = false;
  $('kWeg').onclick = () => {
    if (!scharf) { scharf = true; $('kWeg').textContent = 'Wirklich entfernen? Dann kannst du hier keine Codes mehr machen.'; return; }
    S.personen = S.personen.filter(x => x !== P); waehle(); save(); toast('Entfernt'); location.hash = 'heute';
  };
}
const GUT_ZU_WISSEN = `<div class="card"><div class="lbl">Gut zu wissen</div>
      <details><summary>Was du siehst und was nicht</summary><p>Du siehst nur, welche Seite dein Kind anfragt und was es dazu schreibt. Tagebuch, Nachrichten, Suchen und besuchte Seiten siehst du nicht. Dein Kind sieht dieselbe Liste auf seinem iPhone.</p></details>
      <details><summary>Zweiter Elternteil</summary><p>Er legt das Kind in seinem eigenen Lumen genauso an. Dann öffnest du auf dem iPhone deines Kindes die Einstellungen in Lumen und tippst auf «Weitere Begleitperson». So könnt ihr beide freigeben, auch wenn ein Handy verloren geht.</p></details>
      <details><summary>Damit Lumen nicht gelöscht wird</summary><p>Bestätige Lumen auf dem iPhone deines Kindes mit deinem Apple Account, danach fragt Lumen beim Einrichten. Dann kann dein Kind Lumen nicht löschen, und du kannst dort auch andere Apps sperren. Stelle zusätzlich Apples Bildschirmzeit ein. Lumen zeigt die Schritte unter Einstellungen › Ganzes iPhone schützen.</p></details></div>`;

// ---------- Mehrere Personen ----------
function personenLeiste() {
  const l = inB(B); if (l.length < 2) return '';
  return `<div class="personen">${l.map(x => `<button class="chip${x === P ? ' on' : ''}" data-person="${esc(x.id)}">${esc(x.name || 'Person')}</button>`).join('')}${B === 'kind' ? '<a class="chip" href="#kind/neu">+ Kind</a>' : '<a class="chip" href="#neu">+ Person</a>'}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-person]'); if (!b) return;
  waehle(b.dataset.person); save(); zeige();
});

// ---------- Links, die ausserhalb der App ankommen (iPhone: Home-Bildschirm-App hat eigenen Speicher) ----------
const istApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = () => /iPhone|iPad/.test(navigator.userAgent);
async function linkOeffnen(t) {
  t = String(t || '').trim(); const i = t.indexOf('#');
  const teile = t.split(/\s+/).filter(x => x.includes('#k='));
  if (teile.length > 1) { // mehrere Personen auf einmal übertragen
    let eigen = false;
    for (const x of teile) { const q = new URLSearchParams(x.slice(x.indexOf('#') + 1)); const key = (q.get('k') || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
      if (base32ToBytes(key).length < 10 || S.personen.some(y => y.key === key)) continue;
      if (await eigenerSchluessel(key)) { eigen = true; continue; }
      P = personNeu({ key, name: (q.get('n') || '').slice(0, 40), kind: kindAus(q.get('kd')), pw: pwAus(q) }); save(); }
    waehle(S.aktiv); save();
    if (eigen) return eigenesLumen();
    toast('Übernommen'); location.hash = 'heute'; zeige(); return;
  }
  if (i < 0 || !/^#[kabexmvwj]=/.test(t.slice(i))) { toast('Das ist kein Link aus Lumen.'); return; }
  location.hash = t.slice(i);
}

// ---------- Sofort-Meldungen ----------
const pushGeht = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
async function meldungenLesen() { try { return window.LumenSpeicher ? await LumenSpeicher.lesen('meldungen', []) : []; } catch { return []; } }
async function lebenLesen() { try { return window.LumenSpeicher ? await LumenSpeicher.lesen('leben', {}) : {}; } catch { return {}; } }
// Der Computer meldet sich täglich von selbst, das iPhone nur, wenn Lumen dort geöffnet wird
const zuLang = x => Date.now() - x.z > (x.h === 'i' ? 7 : 2) * 86400000;
async function meldungZeile() {
  const el = $('mlZeile'); if (!el) return;
  if (H && !perBrief(P)) { el.innerHTML = `<a class="li" href="#hilfe/meldungen" style="text-decoration:none;color:inherit">${SVG.glocke}<div>Sofort-Meldungen<em>gibt es in der Web-App auf dem Home-Bildschirm</em></div>${SVG.pfeil}</a>`; return; }
  if (!H && !S.push) { el.innerHTML = `<a class="li" href="#hilfe/meldungen" style="text-decoration:none;color:inherit">${SVG.glocke}<div>Sofort-Meldungen aus<em>Einschalten, damit du sofort erfährst, wenn etwas ist</em></div>${SVG.pfeil}</a>`; return; }
  const k = await kennung(P.key), leben = Object.values(await lebenLesen()).filter(x => x.p === k), l = (await meldungenLesen()).filter(x => x.p === k);
  const letzte = leben.reduce((m, x) => !m || x.z > m.z ? x : m, null), zuletzt = letzte ? letzte.z : 0, alt = letzte && zuLang(letzte);
  const frisch = x => Date.now() - x.an < 3 * 86400000;
  const neu = l.find(x => !['leben', 'test', 'verbunden', 'antwort'].includes(x.t) && frisch(x) && !(x.t === 'hilfe' && P.hilferuf)); // Hilferuf: eigene Karte oben, danach erledigt
  const lieb = !alt && !neu && l.find(x => x.t === 'antwort' && frisch(x)); // «Danke» oder «Bete für mich»: keine Warnung
  if (lieb) { el.innerHTML = `<a class="li" href="#meldungen" style="text-decoration:none;color:inherit">${SVG.herz}<div>${esc(LumenSpeicher.text(lieb, name(), tr).titel)}<em>${vor(lieb.an)}, ${zeitVon(lieb.z)}</em></div>${SVG.pfeil}</a>`; return; }
  el.innerHTML = `<a class="li${alt || neu ? ' warn' : ''}" href="#meldungen" style="text-decoration:none;color:inherit">${alt || neu ? SVG.warn : SVG.glocke}<div>${alt ? `<span class="dot bad"></span>${tr('Seit {a} Tagen kein Lebenszeichen', Math.floor((Date.now() - zuletzt) / 86400000))}` : neu ? `<span class="dot bad"></span>${esc(LumenSpeicher.text(neu, name(), tr).text)}` : zuletzt ? `<span class="dot"></span>${letzte.h === 'i' ? 'Lumen geöffnet' : 'Lumen läuft'}` : 'Sofort-Meldungen an'}<em>${alt ? (letzte.h === 'i' ? 'Auf dem iPhone meldet sich Lumen nur, wenn es geöffnet wird. Frag am besten nach.' : 'Computer aus, in den Ferien oder Lumen gestoppt? Frag am besten nach.') : neu ? vor(neu.an) + ', ' + zeitVon(neu.z) : zuletzt ? tr('letztes Lebenszeichen {a}, {b}', vor(zuletzt), zeitVon(zuletzt)) : 'Noch keine Meldung angekommen'}</em></div>${SVG.pfeil}</a>`;
}
const zeitVon = t => new Date(t).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
async function meldungen() {
  const k = P.key ? await kennung(P.key) : '';
  const alle = await meldungenLesen(), l = alle.filter(x => !k || x.p === k || !x.p);
  const leben = Object.values(await lebenLesen()).filter(x => !k || x.p === k);
  app.innerHTML = `<a class="back" href="#heute">‹ Heute</a>` + kopf('Meldungen', name()) +
    (leben.length ? `<div class="card"><div class="lbl">Geräte</div>${leben.map(x => { const alt = zuLang(x); return `<div class="li${alt ? ' warn' : ''}">${alt ? SVG.warn : SVG.schild}<div><span class="dot${alt ? ' bad' : ''}"></span>${esc(x.g || 'Computer')}<em>${tr('letztes Lebenszeichen {a}, {b}', vor(x.z), zeitVon(x.z))}${alt ? ' · ' + tr('bitte nachfragen') : ''}</em></div></div>`; }).join('')}</div>` : '') +
    (l.length ? `<div class="card list">${l.slice(0, 60).map(x => { const tx = LumenSpeicher.text(x, name(), tr); return `<div class="li${tx.warn ? ' warn' : ''}">${tx.warn ? SVG.warn : tx.herz ? SVG.herz : SVG.glocke}<div>${esc(tx.titel)}<em>${esc(tx.text)} · ${datum(new Date(x.z).toLocaleDateString('sv-SE'))}, ${zeitVon(x.z)}</em></div></div>`; }).join('')}</div>`
      : `<div class="card empty">Noch keine Meldung.${S.push || perBrief(P) ? '' : '<br><a href="#hilfe/meldungen">Sofort-Meldungen einschalten</a>'}</div>`) +
    `<p class="small center">Meldungen enthalten nur die Art und die Uhrzeit, nie eine Adresse. Bei einer Bitte um Hilfe kommt die Handynummer mit, falls eine eingetragen ist. Alles bleibt auf diesem Gerät.</p>`;
}
// ---------- Hilferuf: öffnet sich, wenn man auf die Mitteilung «… bittet dich um Hilfe» tippt ----------
// Anrufen steht zuoberst. Die Nummer kam verschlüsselt mit der Bitte oder wird hier einmal eingetragen (P.nr, hinter der PIN).
// Der Begleiter ruft und schreibt nie von selbst: Er öffnet Telefon, WhatsApp oder SMS mit dem fertigen Satz.
const RUF_SAETZE = ['Ich bin für dich da. Ich rufe dich gleich an.', 'Ich bin da. Schreib mir, wie es dir geht.', 'Ich bete gerade für dich. Halte durch.'];
const vorKurz = t => { const m = Math.floor((Date.now() - t) / 60000), h = Math.floor(m / 60); return m < 2 ? tr('gerade eben') : h < 1 ? tr('vor {a} Minuten', m) : h === 1 ? tr('vor 1 Stunde') : h < 24 ? tr('vor {a} Stunden', h) : vor(t); };
// Für WhatsApp braucht es die Landesvorwahl, ohne + (gleich wie international() in mac-app/ui/helfer.js, test/hilferuf-test.js prüft es)
const VORWAHL = { CH: '41', LI: '423', DE: '49', AT: '43', FR: '33', IT: '39', LU: '352', BE: '32', NL: '31', GB: '44', IE: '353', US: '1', CA: '1', ES: '34', PT: '351', PL: '48', AU: '61', NZ: '64' };
function international(t, land) {
  const z = String(t || '').replace(/\D/g, ''), n = (/^\s*\+/.test(t) ? '+' : '') + z.slice(0, 15); if (!z) return '';
  if (n[0] === '+') return n.slice(1);
  if (n.startsWith('00')) return n.slice(2);
  const v = VORWAHL[land]; if (!v) return '';
  if (land === 'US' || land === 'CA') return n.length === 10 ? v + n : n.length === 11 && n[0] === '1' ? n : '';
  if (n[0] === '0') return v + (land === 'IT' ? n : n.slice(1));
  return land === 'IT' && n[0] === '3' ? v + n : ['ES', 'PT', 'PL', 'LU', 'LI'].includes(land) ? v + n : '';
}
const waehlbar = x => { const i = international(x.nr, x.nrLand); return i ? '+' + i : String(x.nr).replace(/[^\d+]/g, ''); };
async function hilferuf(p) {
  await hilferufHolen().catch(() => false);
  if (p) { // aus der Mitteilung: Die Kennung sagt, um wen es geht
    const karte = await LumenSpeicher.lesen('personen', {}).catch(() => ({})), k = karte[decodeURIComponent(p)], x = k && S.personen.find(y => y.id === k.id);
    if (x) { waehle(x.id); save(); }
  }
  if (!/^#hilferuf/.test(location.hash)) return; // inzwischen weitergetippt
  if (!P.hilferuf) { location.hash = 'heute'; return; }
  hilferufBild();
}
function hilferufBild(form) {
  const r = P.hilferuf, n = esc(name()), spaet = Date.now() - r.z > 3600000;
  const oben = `<div class="hd"><img src="${ICON}" alt=""><div><b>${H ? 'Ich begleite' : 'Lumen Begleiter'}</b></div><span class="wann">${vorKurz(r.z)}</span></div>`;
  if (r.tipp && !form) {
    app.innerHTML = oben + `<h1 class="rufh">Schön, dass du da bist</h1><p class="rufp">${tr('Du hast dich bei {a} gemeldet. Frag morgen kurz nach, wie es geht, ohne Vorwurf.', n)}</p>
      <button class="btn pri" id="hrOk">Erledigt</button><button class="btn" id="hrNoch">Nicht erreicht, nochmals versuchen</button>`;
    $('hrOk').onclick = () => { r.ok = 1; delete r.tipp; save(); location.hash = 'heute'; };
    $('hrNoch').onclick = () => { delete r.tipp; save(); hilferufBild(); };
    return;
  }
  const an = P.nr ? international(P.nr, P.nrLand) : '';
  app.innerHTML = oben + (spaet
    ? `<h1 class="rufh">${tr('{a} hat dich um Hilfe gebeten', n)}</h1><p class="rufp">${tr('Um {a}.', zeitVon(r.z))} <b>Melde dich trotzdem.</b> <span>Es tut gut zu wissen, dass jemand daran denkt.</span></p>`
    : `<h1 class="rufh">${tr('{a} braucht dich jetzt', n)}</h1><p class="rufp">Es ist gerade ein schwerer Moment. Deine Stimme hilft am meisten.</p>`) +
    (P.nr && !form ? `<a class="btn ruf" data-getan href="tel:${waehlbar(P)}">${SVG.hoerer}<span>${tr('{a} anrufen', n)}<small translate="no">${esc(P.nr)}</small></span></a>`
      : `<div class="card"><h2>${tr('Nummer von {a}', n)}</h2><p class="small">Einmal eintragen, dann genügt ab jetzt ein Tipp.</p><input type="tel" id="hrNr" maxlength="30" autocomplete="off" placeholder="079 …" value="${esc(P.nr)}" aria-label="${tr('Nummer von {a}', n)}"><div class="err" id="hrF" role="alert"></div><button class="btn pri" id="hrSpeichern">Speichern und anrufen</button></div>`) +
    `<div class="tip rufp"><b>Du musst nichts lösen.</b> <span>Frag: «Wo bist du gerade?», und bleib dran, bis es leichter wird.</span></div>
     <div class="card" style="margin-top:12px"><h2>Kannst du gerade nicht reden?</h2>${RUF_SAETZE.map((s, i) => { const t = encodeURIComponent(tr(s));
      return `<details class="rufsatz" name="rufsatz"><summary>${tr(s)}</summary><div class="row"><a class="btn" data-getan href="https://wa.me/${an}?text=${t}" target="_blank" rel="noopener">WhatsApp</a><a class="btn" data-getan href="sms:${P.nr ? waehlbar(P) : ''}?&body=${t}">SMS</a></div></details>`; }).join('')}</div>
     ${P.nr && !form ? '<button class="btn still" id="hrAendern">Nummer ändern</button>' : ''}<a class="btn still" href="#heute">Später</a>`;
  // Erst das Telefon oder die Nachricht öffnen lassen, dann steht beim Zurückkommen die nächste Seite da
  const getan = () => { r.tipp = Date.now(); save(); setTimeout(() => { if (/^#hilferuf/.test(location.hash) && P.hilferuf === r) hilferufBild(); }, 700); };
  app.querySelectorAll('[data-getan]').forEach(a => a.addEventListener('click', getan));
  if ($('hrAendern')) $('hrAendern').onclick = () => { hilferufBild(true); $('hrNr').focus(); };
  if ($('hrSpeichern')) $('hrSpeichern').onclick = () => {
    const { nr } = LumenSpeicher.nummer({ nr: $('hrNr').value });
    if (!nr) { $('hrF').textContent = 'Bitte gib eine Telefonnummer ein.'; return; }
    P.nr = nr; P.nrLand = (/-([A-Z]{2})\b/.exec(navigator.language) || [])[1] || P.nrLand || ''; getan(); location.href = 'tel:' + waehlbar(P);
  };
}

// Eigenes Schlüsselpaar (VAPID) und Abo auf diesem Handy, gilt für alle begleiteten Personen
async function pushAbo() {
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  const passt = sub && S.vapid && sub.options && sub.options.applicationServerKey && bytesToB64u(new Uint8Array(sub.options.applicationServerKey)) === S.vapid.pub;
  if (!passt) {
    if (sub) await sub.unsubscribe().catch(() => {});
    if (!S.vapid) {
      const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
      const pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)), jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
      S.vapid = { pub: bytesToB64u(pub), d: jwk.d }; save();
    }
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(S.vapid.pub) });
  }
  return sub.toJSON();
}
// kurz: gepackt statt JSON, damit die Antwort als QR-Code gut lesbar bleibt (iPhone ab der Einladung mit b = 1, WebPush.swift): 1, vd, p, a, Länge g, g, e
async function kopplungsBlob(person, sub, kurz) {
  const ikm = await crypto.subtle.importKey('raw', base32ToBytes(person.key), 'HKDF', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('lumen-meldung-abo') }, ikm, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const inhalt = { e: sub.endpoint, p: sub.keys.p256dh, a: sub.keys.auth, vp: S.vapid.pub, vd: S.vapid.d, g: (S.ich ? tr(COMPUTER ? 'Computer von {a}' : 'Handy von {a}', S.ich) : tr(COMPUTER ? 'Computer' : 'Handy')).slice(0, 30), t: Date.now() };
  const g = enc.encode(inhalt.g), klar = kurz ? Uint8Array.from([1, ...b64uToBytes(inhalt.vd), ...b64uToBytes(inhalt.p), ...b64uToBytes(inhalt.a), g.length, ...g, ...enc.encode(inhalt.e)]) : enc.encode(JSON.stringify(inhalt));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, klar));
  const roh = new Uint8Array(iv.length + ct.length); roh.set(iv); roh.set(ct, iv.length);
  return bytesToB64u(roh);
}
const kopplungsLink = async (person, sub) => BASE + '#m=' + await kopplungsBlob(person, sub);
async function pushEinschalten(box) {
  const zeig = h => { box.innerHTML = h; };
  if (!pushGeht() || (ios() && !istApp())) {
    return zeig(`<p class="small">${ios() ? 'Auf dem iPhone geht das nur, wenn der Begleiter auf dem Home-Bildschirm liegt (iOS 16.4 oder neuer): In Safari auf «Teilen» tippen, dann «Zum Home-Bildschirm». Danach den Begleiter von dort öffnen und hier nochmals tippen.' : 'Dieser Browser kann keine Mitteilungen empfangen. Nimm Chrome oder einen anderen aktuellen Browser.'}</p>`);
  }
  zeig('<p class="small">Einen Moment …</p>');
  try {
    const ok = await Notification.requestPermission();
    if (ok !== 'granted') return zeig('<p class="small">Mitteilungen sind nicht erlaubt. Erlaube sie in den Einstellungen des Geräts für den Begleiter und tippe nochmals.</p>');
    const sub = await pushAbo();
    S.push = { seit: S.push ? S.push.seit : Date.now() }; save();
    const link = await kopplungsLink(P, sub);
    zeig(`<p><b>Fast fertig.</b> Schick diesen Link an ${esc(name())}. ${esc(name())} öffnet ihn in Lumen, dann ist dein Gerät verbunden und eine erste Meldung kommt hier an.</p>
      <p class="small">Der Link ist verschlüsselt und passt nur zu dem Gerät, mit dem dieser Begleiter verbunden ist. Man kann ihn auch in Lumen unter Einstellungen, «Sofort-Meldungen», einfügen.</p>${teilenKnoepfe(tr('Bitte öffne diesen Link in Lumen, damit ich Sofort-Meldungen bekomme:') + ' ' + link, tr('Lumen: Sofort-Meldungen'))}`);
  } catch (e) { zeig(`<p class="small">Das hat nicht geklappt (${esc(e.message || e)}). Bitte später nochmals versuchen.</p>`); }
}

function mlink() {
  app.innerHTML = kopf('Link für Lumen') + `<div class="card"><p>Dieser Link verbindet ein Gerät mit Lumen für Sofort-Meldungen. Er gehört <b>in Lumen</b>: dort öffnen oder in den Einstellungen unter «Sofort-Meldungen» einfügen.</p>${!H && ios() && angekommen && angekommen.art === 'm' ? `<a class="btn pri" href="lumenapp://meldung#m=${esc(angekommen.t)}">In Lumen öffnen</a>` : ''}<a class="btn" href="#heute">Weiter</a></div>`;
}

function einrichtenLeer(start) { // start: Hauptseite des Bereichs, solange dort noch niemand verbunden ist
  if (P.key) P = personNeu(); // nie den Schlüssel einer bestehenden Person oder eines Kindes überschreiben
  B = 'person'; tabLeiste();
  const weitere = inB('person').length > 0;
  app.innerHTML = (start ? '' : `<a class="back" href="#heute">‹ Zurück</a>`) + (weitere ? kopf('Weitere Person', 'zusätzlich begleiten') : kopf(H ? 'Ich begleite' : 'Lumen Begleiter', 'für Vertrauenspersonen')) + (start ? bereichLeiste() : '') +
    `<div class="card"><h2>${weitere ? 'Noch jemanden begleiten' : 'Willkommen'}</h2><p>${H ? 'Hier hilfst du jemandem, der Lumen nutzt. An deinem eigenen Schutz ändert sich nichts.' : 'Hier hilfst du jemandem, der Lumen nutzt. Du brauchst kein Konto, und alles bleibt auf deinem Gerät.'}</p></div>
     ${!H && istApp() ? einladungKarte() : ''}
     <div class="card"><h2>So verbindet ihr euch</h2><p class="small">Auf dem iPhone der Person, die du begleitest:</p>
      <ol class="hand"><li><span>Öffnet in Lumen die Seite «Lade deine Vertrauensperson ein». Sie kommt beim Einrichten. Später steht sie unter «Mehr», «Einstellungen», «Per Link verbinden».</span></li><li><span>${H ? (H.qrDa ? 'Scanne den QR-Code dort mit dem Knopf unten. Bist du nicht da, lass dir den Link schicken.' : 'Lass dir den Link schicken und füge ihn unten ein.') : 'Tippt dort auf «Sie hat kein iPhone» und scanne den QR-Code mit der Kamera deines Handys. Bist du nicht da oder am Laptop, lass dir den Link schicken.'}</span></li><li><span>${ICLOUD ? 'Tippe auf «Annehmen». Dann seid ihr verbunden.' : 'Tippe auf «Annehmen» und zeig oder schick deine Antwort.'}</span></li></ol></div>
     ${H && H.qrDa ? `<button class="btn pri" id="qrOk">QR-Code scannen</button>` : ''}
     ${H ? `<div class="card" style="margin-top:12px"><div class="lbl">Link einfügen</div><p class="small">Hast du einen Link aus Lumen bekommen oder kommst du aus der Begleiter-Web-App («Verbindung kopieren»)? Füge ihn hier ein.</p><textarea id="lIn" rows="2" placeholder="https://…" autocomplete="off" spellcheck="false"></textarea><button class="btn${H.qrDa ? '' : ' pri'}" id="lOk">Link öffnen</button></div>` : ''}
     <details class="card"><summary class="lbl" style="margin:0">Lumen läuft auf einem Computer</summary><ol style="padding-left:20px;margin:10px 0 6px"><li>Öffne dort in Lumen die Einstellungen (mit deinem Passwort).</li><li>Unter «Vertrauensperson» bei «Freigabe aus der Ferne» den QR-Code anzeigen.</li><li>${H ? (H.qrDa ? 'Tippe oben auf «QR-Code scannen».' : 'Scanne ihn mit der Handy-Kamera, kopiere den Link und füge ihn oben ein.') : 'Scanne ihn mit der Kamera dieses Handys und öffne den Link.'}</li></ol>
     <p class="small">Geht das Scannen nicht? Der Computer zeigt neben dem QR-Code einen Schlüssel. Tippe ihn hier ein:</p><input type="text" id="kIn" aria-label="Schlüssel" placeholder="z. B. ABCD EFGH …" autocomplete="off" autocapitalize="characters" spellcheck="false">
     <label for="nIn">Name der Person, die du begleitest</label><input type="text" id="nIn" maxlength="40" placeholder="z. B. Lukas">
     <div class="err" id="kErr"></div><button class="btn" id="kOk">Einrichten</button></details>
     ${weitere ? '' : `<details class="card"><summary class="lbl" style="margin:0">Deine Rolle</summary><p>Du bist extrem wichtig. Ein Filter allein hält nicht lange. Was wirklich trägt, ist ein Mensch, der treu dranbleibt. Dass dich jemand gefragt hat, ist ein grosser Vertrauensbeweis.</p><div class="lbl">Was hilft</div><ul style="padding-left:20px;margin:4px 0 10px"><li>Bleib erreichbar und frag regelmässig nach, zum Beispiel einmal pro Woche.</li><li>Wenn er oder sie fällt: ruhig bleiben, zuhören, fragen, was geholfen hätte, und zum Weitermachen ermutigen.</li><li>Gib Seiten nur frei, wenn du dir sicher bist. Im Zweifel lieber nachfragen.</li></ul><div class="lbl">Was du lassen solltest</div><ul style="padding-left:20px;margin:4px 0 0"><li>Nicht verurteilen, nicht beschämen, keine Einzelheiten verlangen.</li><li>Das Passwort für dich behalten und nie weitergeben, auch nicht auf Bitten in einem schweren Moment.</li></ul></details>`}`;
  if (H) $('lOk').onclick = () => linkOeffnen($('lIn').value); else einladungKnoepfe();
  if ($('qrOk')) $('qrOk').onclick = async () => { const t = await H.qr().catch(() => null); if (t) linkOeffnen(t); };
  $('kOk').onclick = async () => {
    const k = $('kIn').value.toUpperCase().replace(/[^A-Z2-7]/g, '');
    if (base32ToBytes(k).length < 10) { $('kErr').textContent = 'Der Schlüssel ist zu kurz. Bitte genau so eintippen, wie Lumen ihn zeigt.'; return; }
    if (await eigenerSchluessel(k)) return eigenesLumen();
    const gleich = S.personen.find(x => x.key === k);
    if (gleich) waehle(gleich.id); else P.key = k;
    P.name = $('nIn').value.trim().slice(0, 40) || P.name; save(); toast('Eingerichtet'); location.hash = 'heute';
  };
}

async function einrichten() {
  const a = angekommen && angekommen.art === 'k' ? angekommen : null;
  if (!a) return einrichtenLeer();
  if (await eigenerSchluessel(a.key)) return eigenesLumen();
  const gleich = S.personen.find(x => x.key === a.key);
  if (a.kind) { // eigenes Kind, aus der Web-App oder aus Lumen übernommen
    if (gleich) gleich.kind = gleich.kind || a.kind; else { P = personNeu({ key: a.key, name: a.n, kind: a.kind }); save(); }
    waehle((gleich || P).id); save(); angekommen = null; toast('Übernommen'); location.hash = 'heute'; return;
  }
  if (B !== 'person') bereich('person');
  if (gleich) { waehle(gleich.id); if (a.n) P.name = a.n; save(); angekommen = null; return fertig(); }
  if (!P.key) { P.key = a.key; if (a.pw) P.pw = a.pw; if (a.n) P.name = a.n; save(); angekommen = null; return fertig(); }
  const wer = a.n || 'eine Person';
  app.innerHTML = kopf('Neuer Schlüssel') + `<div class="card"><p>Dieser Link verbindet den Begleiter mit ${esc(wer)}. Du begleitest bereits ${inB('person').map(x => esc(x.name || 'eine Person')).join(', ')}.</p>
    <p class="small">Übernimm ihn nur, wenn du den QR-Code gerade selbst in Lumen gescannt hast.</p>
    <button class="btn pri" id="neuP">${esc(wer)} zusätzlich begleiten</button>
    <button class="btn" id="ja">Statt ${esc(P.name || 'der bisherigen Person')} verwenden</button><a class="btn" href="#heute">Abbrechen</a>
    <p class="small">«Statt» ersetzt den Schlüssel: Codes für den bisherigen Computer gelten dann nicht mehr.</p></div>`;
  $('neuP').onclick = () => { P = personNeu({ key: a.key, name: a.n, pw: a.pw }); save(); waehle(P.id); save(); angekommen = null; fertig(); };
  $('ja').onclick = () => { P.key = a.key; if (a.pw) P.pw = a.pw; else delete P.pw; delete P.fern; if (a.n) P.name = a.n; save(); angekommen = null; fertig(); };
  function fertig() {
    history.replaceState(null, '', '#heute');
    app.innerHTML = kopf('Eingerichtet', tr('für {a}', name())) + `<div class="card"><h2>Alles bereit</h2><p>Ab jetzt siehst du hier den Freigabe-Code. Anfragen, Wochenberichte und Antworten kommen als Links per Nachricht oder E-Mail. Ein Tipp darauf öffnet sie hier.</p>
      ${H ? '' : `<div class="tip"><b>Tipp:</b> ${/iPhone|iPad/.test(navigator.userAgent) ? 'Tippe unten in Safari auf «Teilen» und dann «Zum Home-Bildschirm».' : 'Tippe im Browser-Menü auf «Zum Startbildschirm hinzufügen».'} So findest du den Begleiter wie eine App.</div>
      <div class="tip">Du kannst die App mit einer PIN schützen: unter «Hilfe» ganz unten.</div>`}
      <a class="btn pri" href="#heute">Weiter</a></div>`;
  }
}

// Freigabe-Link (#f=) gehört in Lumen auf das Gerät der begleiteten Person, nicht in den Begleiter
function freigabeLinkHier() {
  app.innerHTML = kopf('Freigabe-Link', '') + (!H && ios() && angekommen && angekommen.art === 'f'
    ? `<div class="card"><p>Hast du in Lumen um diese Freigabe gebeten? Dann öffne sie dort, und die Seite geht auf.</p><a class="btn pri" href="lumenapp://freigabe#f=${esc(angekommen.t)}">In Lumen öffnen</a><p class="small" style="margin:12px 0 0">Kam die Bitte von deinem Mac oder PC, öffne den Link dort in Lumen.</p></div>`
    : `<div class="card"><p>Dieser Link gehört in Lumen, auf das Gerät, von dem die Bitte um Freigabe kam. Dort öffnet ein Tipp darauf die freigegebene Seite oder Datei.</p><a class="btn pri" href="#heute">Zu Heute</a></div>`);
}
const freigabeLink = (a, dauer, c) => BASE + '#f=' + encJson({ a, d: dauer, c });

async function anfrage(id) {
  let a = P.anfragen.find(x => x.a === id);
  if (!a) { // kam vielleicht gerade als Mitteilung, oder gehört zu einer anderen begleiteten Person
    await pushAnfragenHolen().catch(() => {}); await pushBerichteHolen().catch(() => {});
    const pn = S.personen.find(x => x.anfragen.some(y => y.a === id));
    if (pn) { waehle(pn.id); a = P.anfragen.find(x => x.a === id); }
  }
  if (!a && fremd && fremd.a === id) return fremdeAnfrage(fremd);
  if (!a) { location.hash = 'heute'; return; }
  if (a.kd && a.p) { // Anfrage eines Kindes: am Schlüssel erkennen, von welchem Kind sie kommt
    let zu = null; for (const x of S.personen) if (x.key && a.p.includes(await kennung(x.key))) { zu = x; break; }
    if (zu && zu !== P) { P.anfragen = P.anfragen.filter(x => x !== a); if (!zu.anfragen.some(x => x.a === a.a)) zu.anfragen.unshift(a); waehle(zu.id); save(); }
    if (!zu) return fremdeAnfrage(a);
  }
  if (H && await H.eigeneAnfrage(a.a).catch(() => false)) { // Anfrage vom Schutz auf diesem Gerät: nie hier beantworten
    for (const x of S.personen) x.anfragen = x.anfragen.filter(y => y.a !== a.a);
    P.anfragen = P.anfragen.filter(y => y.a !== a.a); save();
    app.innerHTML = kopf('Ich begleite') + `<div class="card warnkarte"><h2>Das ist deine eigene Anfrage</h2><p>Diese Anfrage kommt von Lumen auf diesem Gerät. Du kannst sie nicht selbst beantworten. Schick sie deiner eigenen Vertrauensperson.</p><a class="btn pri" href="#heute">Verstanden</a></div>`;
    return;
  }
  const datei = a.z.startsWith('datei:');
  const zielName = a.z.startsWith('kanal:') ? 'Telegram-Kanal ' + a.z.slice(6) : datei ? (a.u || 'Download') : a.z;
  const wer = a.n || name(), aufZeit = /^Braucht eine Freigabe/.test(a.k || ''); // TikTok, Reels, Shorts und Streaming gibt es nur auf Zeit
  const was = datei ? 'diese Datei herunterladen' : a.z.startsWith('kanal:') ? 'diesem Kanal beitreten' : 'diese gesperrte Seite öffnen';
  let html = `<a class="back" href="#heute">‹ Heute</a>` +
    `<div class="card"><div class="lbl">${esc(tr('Anfrage von {a}', wer))} · ${vor(a.t)}</div><p class="small">${esc(wer)} möchte ${was}:</p>
      <div class="req">${esc(zielName)}${a.ti ? `<b class="vt" translate="no">${esc(a.ti)}</b>` : ''}${a.tx ? `<p class="vx" translate="no">${esc(a.tx)}</p>` : ''}</div>${!datei && a.u && a.u !== a.z && !a.u.startsWith('Telegram') ? `<p class="small">Genaue Adresse: ${esc(a.u)}</p>` : ''}
      ${a.ti || a.tx ? (datei ? '' : '<p class="small">Du siehst nur einen kurzen Text, keine Bilder. Anstössige Wörter hat Lumen durch Punkte ersetzt.</p>') : /^Anstössige Inhalte/.test(a.k || '') ? '<p class="small">Diese Seite steht auf der Sperrliste. Lumen lädt sie gar nicht erst, darum gibt es keine Vorschau. Gib sie nur frei, wenn du sie kennst.</p>' : ''}
      ${datei ? '<p class="small">Das ist ein Programm oder Installer. Lumen hält es zurück, bis du es freigibst. Die Freigabe gilt nur für genau diese Datei.</p>' : ''}
      ${a.k && !datei ? `<p class="small">Lumen sagt: «${esc(tr(a.k))}».</p>` : ''}${a.g ? `<p class="small">Grund von ${esc(wer)}: «${esc(a.g)}»</p>` : '<p class="small">Ohne Grund angegeben.</p>'}</div>`;
  if (!P.key && safariHier()) { // begleitet in der Lumen-App: Dort liegt der Schlüssel
    const { a: i, z, u, k, g, n, t, ti, tx } = a;
    app.innerHTML = html + `<div class="card"><p>${tr('Begleitest du {a} in der Lumen-App? Dann beantworte die Anfrage dort.', esc(wer))}</p><a class="btn pri" href="lumenapp://begleiten#a=${encJson({ a: i, z, u, k, g, n, t, ti, tx })}">In Lumen öffnen</a><a class="btn" href="#einrichten">Hier einrichten</a></div>`; return;
  }
  if (!P.key) { app.innerHTML = html + `<div class="card"><p>Der Begleiter ist auf diesem Gerät noch nicht eingerichtet. Ohne Schlüssel kann er keine Freigabe machen.</p><a class="btn pri" href="#einrichten">Einrichten</a></div>`; return; }
  if (a.antwort) {
    const dauer = datei ? (a.antwort === 'nein' ? '' : 'freigeben') : a.antwort === 'immer' ? 'dauerhaft' : a.antwort === 'stunde' ? (aufZeit ? 'für kurze Zeit' : 'für 1 Stunde') : '';
    if (dauer) {
      const c = await anfrageCode(a.a, a.z, a.antwort);
      const link = freigabeLink(a.a, a.antwort, c);
      if (a.kd) {
        const tx = tr(a.antwort === 'immer' ? 'Du darfst {a} immer öffnen. Dein Code: {b}' : 'Du darfst {a} für 1 Stunde öffnen. Dein Code: {b}', zielName, zeigCode(c)) + '\n' + tr('Öffne die Seite in Lumen und gib den Code ein.');
        app.innerHTML = html + `<div class="card"><div class="lbl">Dein Code für ${esc(wer)}</div><div class="code">${zeigCode(c)}</div><p class="small center">Er gilt nur für diese Seite und nur einmal.</p>${teilenKnoepfe(tx, tr('Lumen: Freigabe'))}
          <button class="btn" id="neu">Antwort ändern</button></div><div class="tip">Seid ihr gerade zusammen? Dann tippe den Code direkt auf dem iPhone deines Kindes ein.</div>`;
        $('neu').onclick = () => { delete a.antwort; save(); anfrage(id); };
        return;
      }
      const direkt = a.br && !datei && perBrief(P);
      if (direkt && a.da === undefined) { // von iPhone zu iPhone: Die Seite geht dort von selbst auf
        app.innerHTML = html + '<div class="card"><p>Deine Antwort wird geschickt …</p></div>';
        a.da = await H.freigeben({ p: await kennung(P.key), a: a.a, c }).catch(() => false) ? 1 : 0; save();
        if (location.hash === '#anfrage/' + id) anfrage(id);
        return;
      }
      const text = datei ? tr('Ich gebe {a} frei. Tippe auf diesen Link, dann liegt die Datei in deinem Ordner Downloads:', zielName) + `\n${link}\n\n` + tr('(Oder gib den Code {a} in Lumen ein.)', zeigCode(c))
        : tr('Ich gebe {a} frei ({b}). Tippe auf diesen Link, dann öffnet sich die Seite in Lumen:', zielName, tr(dauer)) + `\n${link}\n\n` + tr('(Oder gib den Code {a} auf der gesperrten Seite ein.)', zeigCode(c));
      if (direkt && a.da) {
        app.innerHTML = html + `<div class="card"><div class="lbl">Deine Antwort: ${dauer} freigeben</div><h2>${esc(tr('Deine Antwort ist unterwegs zu {a}', wer))}</h2><p>${esc(tr('Die Seite geht dort von selbst auf, sobald {a} Lumen offen hat. Du musst nichts weiter tun.', wer))}</p><a class="btn pri" href="#heute">Fertig</a></div>
          <details class="card"><summary class="lbl" style="margin:0">Hat es nicht geklappt?</summary><p class="small">Dann schick den Freigabe-Link als Nachricht.</p>${teilenKnoepfe(text, tr('Lumen: Freigabe'))}<p class="small center" style="margin-top:12px">Code zum Eingeben, falls der Link nicht geht:</p><div class="code">${zeigCode(c)}</div></details>`;
        return;
      }
      html += `<div class="card"><div class="lbl">Deine Antwort: ${datei ? 'freigeben' : dauer + ' freigeben'}</div>
        <p>Schick ${esc(wer)} jetzt den Freigabe-Link. Ein Tipp darauf in Lumen genügt, ${esc(wer)} muss nichts abtippen.</p>${teilenKnoepfe(text, tr('Lumen: Freigabe'))}
        <p class="small center" style="margin-top:12px">Code zum Eingeben, falls der Link nicht geht:</p><div class="code">${zeigCode(c)}</div>
        <p class="small center">Link und Code gelten nur für ${datei ? 'diese Datei' : 'diese Seite'} und nur einmal.</p>
        <button class="btn" id="neu">Antwort ändern</button></div>`;
    } else {
      const text = tr('Ich möchte {a} lieber nicht freigeben. Lass uns bei Gelegenheit kurz darüber reden.', zielName);
      html += `<div class="card"><div class="lbl">Deine Antwort: lieber nicht</div><p>Du musst nichts weiter tun. ${datei ? 'Die Datei bleibt zurückgehalten.' : 'Die Seite bleibt gesperrt.'} Wenn du magst, schreib ${esc(wer)} ein paar freundliche Worte dazu:</p>${teilenKnoepfe(text, tr('Lumen: Anfrage'))}<button class="btn" id="neu">Antwort ändern</button></div>`;
    }
    app.innerHTML = html;
    $('neu').onclick = () => { delete a.antwort; delete a.da; save(); anfrage(id); };
    return;
  }
  html += datei
    ? `<div class="card"><div class="lbl">Deine Antwort</div><button class="btn pri" data-d="stunde">Freigeben</button><button class="btn nein" data-d="nein">Lieber nicht</button>
      <p class="small" style="margin:12px 0 0">Du schickst ${esc(wer)} danach einen Freigabe-Link. Er gilt nur für diese eine Datei.</p></div>
      <div class="tip">Gib nur Programme frei, die du kennst. Ein anderer Browser, ein VPN oder ein «Cleaner» kann den Schutz umgehen. Im Zweifel frag nach, wofür es ist.</div>`
    : `<div class="card"><div class="lbl">Deine Antwort</div>${aufZeit ? '<button class="btn pri" data-d="stunde">Für kurze Zeit freigeben</button>' : `<button class="btn pri" data-d="immer">Dauerhaft freigeben</button><button class="btn" data-d="stunde">Nur für 1 Stunde</button>`}<button class="btn nein" data-d="nein">Lieber nicht</button>
      <p class="small" style="margin:12px 0 0">${a.kd ? 'Du bekommst danach einen Code für dein Kind. Er gilt nur für diese eine Seite.' : a.br && perBrief(P) ? esc(tr('Deine Antwort geht direkt an {a}. Sie gilt nur für diese eine Seite.', wer)) : `Du schickst ${esc(wer)} danach einen Freigabe-Link. Er gilt nur für diese eine Seite.`}</p></div>
      <div class="tip">${aufZeit ? 'Hier gilt eine Freigabe nur auf Zeit. Danach ist alles wieder zu.' : esc(tr('Dauerhaft heisst: Die Seite bleibt offen, {a} muss nicht nochmals fragen. Bilder und Videos prüft Lumen dort weiter.', wer))}</div><p class="small">Bist du unsicher, frag zuerst nach.</p>`;
  app.innerHTML = html;
  app.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { a.antwort = b.dataset.d; save(); anfrage(id); });
}

async function bericht(bis) {
  const e = P.berichte.find(x => x.d.bis === bis) || P.berichte[0];
  if (!e) { location.hash = 'berichte'; return; }
  const d = e.d, ok = await siegelOk(e.p, e.s), glaube = d.md === 'g', wer = d.n || name(), vomIPhone = d.h === 'i'; // am iPhone gibt es keinen Wächter
  const tn = i => { const t = new Date(d.von + 'T12:00:00'); t.setDate(t.getDate() + i); return t.toLocaleDateString(LOC, { weekday: 'short' }).replace(/\.$/, '').slice(0, 3); };
  const zeile = (t, v, warn) => `<div class="num${warn ? ' warn' : ''}"><span>${t}</span><b>${v}</b></div>`;
  const std = m => `${Math.floor(m / 60)} Std. ${m % 60} Min.`;
  let html = `<a class="back" href="#berichte">‹ Berichte</a>` + kopf('Wochenbericht', `${tr('{a} bis {b}', datum(d.von), datum(d.bis))} · ${wer}`);
  if (e.selbst) html += `<p class="small" style="margin:-6px 0 12px">Von selbst angekommen</p>`;
  if (!glaube && d.tg) {
    const vor = Array.isArray(d.w) && d.w.length ? d.w[d.w.length - 1] : null;
    html += `<div class="card"><div class="lbl">Die Woche</div><p class="serif" style="font-size:34px;line-height:1.1;margin:2px 0 4px;color:var(--act)">${tr('{a} von 7', d.r)}</p><p style="margin:0 0 12px">${vor === null ? 'gute Tage' : tr('gute Tage, eine Woche vorher waren es {a}', vor)}</p><div class="days">${[...d.tg].map((c, i) => `<div><b class="${c === 'g' ? 'g' : c === 'f' ? 'f' : ''}"></b>${tn(i)}</div>`).join('')}</div>
      <div class="small">${[tr('{a} von 7 Tagen gut', d.r), d.f ? tr('{a} schwer', d.f) : '', d.o ? tr('{a} nicht eingetragen', d.o) : '', tr(d.st === 1 ? 'aktueller Lauf {a} Tag' : 'aktueller Lauf {a} Tage', d.st)].filter(Boolean).join(' · ')}</div>
      ${Array.isArray(d.w) && d.w.length ? `<div class="weeks">${[...d.w, d.r].map((n, i, l) => `<div><i style="height:${Math.max(4, n / 7 * 64)}px"></i>${i === l.length - 1 ? 'diese' : '−' + (l.length - 1 - i)}</div>`).join('')}</div><div class="small center">gute Tage pro Woche</div>` : ''}</div>`;
  }
  html += `<div class="card" style="padding-top:8px">` +
    (glaube ? '' : zeile('Notfall-Knopf, davon widerstanden', `${d.nf} · ${d.nw}`)) +
    zeile('Fokus-Unterbrechungen', d.fo) + zeile('Bewegung statt Bildschirm', d.be + '-mal') +
    zeile('Gesperrte Seiten', d.p) + zeile('Verwischte Bilder', d.i) + (d.pa ? zeile('Pausen in anderen Apps', d.pa) : '') + zeile('Surfzeit', std(d.min || 0)) +
    zeile('Freigaben von dir', d.fr) + ((d.vg || d.ve) ? zeile('Verlauf gelöscht', `${d.vg}× ganz${d.ve ? `, ${d.ve} Einträge` : ''}`) : '') +
    zeile('Einstellungen geändert', d.ae) + zeile('Schutz gelockert', d.gl, d.gl > 0) +
    (d.g ? zeile('Lumen gelöscht (sofort wiederhergestellt)', d.g + '-mal', true) : '') +
    (d.an ? zeile('Antrag zum Entfernen gestellt', d.an + '-mal', true) : '') +
    (d.ao ? zeile('Antrag zum Entfernen', 'wartet auf dich', true) : '') +
    (d.ma !== undefined ? zeile('Sofort-Meldungen', d.ma ? `${d.ma} ${d.ma === 1 ? 'Gerät' : 'Geräte'} verbunden` : 'kein Gerät verbunden', !d.ma) : '') +
    (vomIPhone ? '' : zeile('Lumen-Wächter', d.gs ? (d.wa ? `${d.wa} Min. aus` : 'lief immer') : 'nicht eingerichtet', !d.gs || d.wa > 0)) +
    `<div class="seal ${ok ? 'ok' : 'no'}">${SVG.schild.replace('<svg', '<svg')}${ok ? (vomIPhone ? 'Echt: versiegelt von Lumen auf dem iPhone' : 'Echt: versiegelt von Lumen auf dem Computer') : P.key ? 'Ohne gültiges Siegel. Im Zweifel nachfragen.' : 'Siegel kann ohne Einrichtung nicht geprüft werden.'}</div></div>`;
  const tips = [];
  if (d.g || d.wa || (!d.gs && !vomIPhone)) tips.push(`Der Schutz war nicht die ganze Zeit aktiv. Frag ${esc(wer)} ruhig und ohne Vorwurf, was passiert ist.`);
  if (d.gl) tips.push('Der Schutz wurde gelockert. Das geht nur mit deinem Passwort. Weisst du noch, wofür?');
  if (!glaube && d.f) tips.push(`Ein schwerer Tag ist kein Ende. Ein kurzes «Ich bin da, steh wieder auf» hilft oft mehr als jede Frage.`);
  if (!glaube && !d.f && d.r >= 5) tips.push(`Eine gute Woche. Sag es ${esc(wer)}. Anerkennung stärkt.`);
  if (!glaube && d.nw) tips.push(`${d.nw}-mal hat ${esc(wer)} im schwierigen Moment widerstanden. Das ist echte Stärke.`);
  if (tips.length) html += `<div class="card"><div class="lbl">Was jetzt?</div>${tips.map(t => `<p>${t}</p>`).join('')}</div>`;
  const satz = tr(glaube || !d.f ? 'Danke, dass du dranbleibst. Wie geht es dir diese Woche?' : 'Danke für deine Ehrlichkeit. Ich bin da für dich.');
  html += `<div class="card"><div class="lbl">Vorschlag für eine Nachricht</div><p>«${esc(satz)}»</p><button class="btn pri" id="erm">${esc(tr('{a} ermutigen', wer))}</button></div>`;
  html += `<p class="small center">Der Bericht enthält Zahlen und für jeden Tag, ob er rein war. Texte aus dem Tagebuch bleiben immer privat.</p>`;
  app.innerHTML = html;
  $('erm').onclick = () => { ermVorschlag = satz; location.hash = 'ermutigen'; };
}

function berichte() {
  const l = P.berichte;
  app.innerHTML = kopf('Berichte', l.length ? `${l.length} ${l.length === 1 ? 'Woche' : 'Wochen'} auf diesem Gerät` : '') + bereichLeiste() +
    (l.length ? `<div class="card list">${l.map(e => `<a href="#bericht/${e.d.bis}">${SVG.bericht.replace('<svg', '<svg class="ic"')}<div>${tr('{a} bis {b}', datum(e.d.von), datum(e.d.bis))}<em>${e.d.md === 'g' ? tr('{a} gesperrte Seiten', e.d.p) : tr('{a} von 7 Tagen gut', e.d.r)}${e.d.g || e.d.wa || e.d.gl ? ' · ' + tr('bitte ansehen') : ''}</em></div>${SVG.pfeil}</a>`).join('')}</div>`
      : `<div class="card empty">Noch kein Bericht.<br>Der Wochenbericht kommt von selbst, wenn Sofort-Meldungen eingeschaltet sind, sonst per E-Mail mit einem Link.</div>`);
}

const VORSCHLAEGE = ['Ich bete für dich.', 'Stark, diese Woche!', 'Ein schwerer Tag ist nicht das Ende. Steh wieder auf, ich bin da.', 'Ich bin stolz auf dich.', 'Du bist nicht allein.', 'Gott hat dich nicht aufgegeben. Ich auch nicht.'];
const WORTE = ['«Fürchte dich nicht, ich bin mit dir.» (Jes 41,10)', '«Meine Gnade genügt dir.» (2 Kor 12,9)', '«Alles vermag ich durch den, der mich stärkt.» (Phil 4,13)', '«Kommt alle zu mir, die ihr mühselig und beladen seid; ich will euch erquicken.» (Mt 11,28)', '«Der Herr ist mein Hirte, mir wird nichts mangeln.» (Ps 23,1)', '«Seid stark und unverzagt.» (Jos 1,9)'];
let ermVorschlag = ''; // aus dem Wochenbericht übernommen
function ermutigen() {
  app.innerHTML = kopf('Ermutigen', 'erscheint auf der Lumen-Startseite') + bereichLeiste() +
    `<div class="card"><div class="lbl">Vorschläge</div>${VORSCHLAEGE.map(v => `<button class="chip" data-v="${esc(v)}">${esc(v)}</button>`).join('')}<button class="chip" data-wort="1">Ein Bibelwort</button></div>
     <div class="card"><div class="lbl">Deine Worte an ${esc(name())}</div><textarea id="t" maxlength="500" placeholder="Ein paar Worte …"></textarea>
     <label for="v">Dein Name (freiwillig)</label><input type="text" id="v" maxlength="40" value="${esc(S.ich || '')}" placeholder="z. B. Paul">
     <button class="btn pri" id="los">Weiter zum Senden</button><div id="senden"></div></div>
     <p class="small center">Öffnet ${esc(name())} den Link in Lumen, erscheint die Ermutigung still auf der Startseite.</p>
     <p class="small center">Mit einem Tipp kommt ein «Danke» oder «Bete für mich» zu dir zurück.</p>`;
  if (ermVorschlag) { $('t').value = ermVorschlag; ermVorschlag = ''; }
  app.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const t = $('t'); t.value = (t.value.trim() ? t.value.trim() + ' ' : '') + tr(b.dataset.v); b.classList.add('on'); });
  app.querySelector('[data-wort]').onclick = e => { const t = $('t'); t.value = (t.value.trim() ? t.value.trim() + '\n' : '') + tr(WORTE[Math.floor(Math.random() * WORTE.length)]); e.target.classList.add('on'); };
  $('los').onclick = () => {
    const t = $('t').value.trim(); if (!t) { toast('Bitte zuerst ein paar Worte schreiben.'); return; }
    S.ich = $('v').value.trim().slice(0, 40); P.erm.unshift({ at: Date.now() }); P.erm = P.erm.slice(0, 50); save();
    const link = BASE + '#e=' + encJson({ t, v: S.ich, d: Date.now() });
    const text = `${t}${S.ich ? '\n– ' + S.ich : ''}\n\n${tr('Für deine Lumen-Startseite:')} ${link}`;
    $('senden').innerHTML = `<p class="small" style="margin-top:14px">Wie möchtest du es schicken?</p>${teilenKnoepfe(text, tr('Ein Wort für dich'))}`;
    $('los').classList.add('hidden');
  };
}

function fuerDich() {
  const e = angekommen && angekommen.art === 'e' ? angekommen : null;
  if (!e) { location.hash = 'heute'; return; }
  $('tab').classList.add('hidden');
  app.innerHTML = kopf('Ein Wort für dich', e.v ? tr('von {a}', e.v) : 'von deiner Vertrauensperson') +
    `<div class="card"><p class="serif" style="font-size:21px;line-height:1.4;white-space:pre-wrap">${esc(e.t)}</p></div>
     ${!H && ios() ? `<a class="btn pri" href="lumenapp://ermutigung#e=${encJson({ t: e.t, v: e.v, d: e.d })}">In Lumen öffnen</a>` : ''}
     <p class="small center" style="margin-top:12px">Öffnest du diesen Link in Lumen, steht die Ermutigung auch auf deiner Startseite.</p>`;
}

// Zu wem gehört der geöffnete Antrag? Entscheidend ist die Kennung des Schlüssels: Nur bei der richtigen Person stimmt der Code.
// '' = zugeordnet und gemerkt, 'eigen' | 'leer' | 'fremd' | 'wer' (ältere Lumen-Version ohne Kennung und mehrere Personen)
async function antragZuordnen(a) {
  const l = inB('person').filter(x => x.key);
  if (a.p && H && ((await H.eigeneKennungen().catch(() => [])) || []).includes(a.p)) return 'eigen';
  if (!l.length) return 'leer';
  let x = null;
  if (a.p) { for (const y of l) if (await kennung(y.key) === a.p) x = y; if (!x) return 'fremd'; }
  else { x = personNachName(a.n) || (l.length === 1 ? l[0] : null); if (!x) return 'wer'; }
  antragMerken(x, a); return '';
}
function antragMerken(x, a) { // ein alter Link verdrängt keinen neueren Antrag
  if (a.h) { if (Date.now() < a.t + ANTRAG_DAUER && !(x.antrag && x.antrag.t >= a.t)) x.antrag = { t: a.t, h: 'i', ...(a.b ? { b: 1 } : {}) }; else if (x.antrag && x.antrag.t === a.t) delete x.antrag.weg; } else
  if (Date.now() < a.t + ANTRAG_DAUER) x.antrag = { t: Math.max(a.t, x.antrag ? x.antrag.t : 0) };
  if (a.n && !x.name) x.name = a.n; angekommen = null; waehle(x.id); save(); }
async function entfernen() {
  const a = angekommen && angekommen.art === 'x' ? angekommen : null, art = a ? await antragZuordnen(a) : '';
  if (art === 'eigen') return eigenesLumen();
  if (!a && !offenerAntrag(P)) { const x = inB('person').find(offenerAntrag) || (antragDa(P) ? P : null); if (!x) { location.hash = 'heute'; return; } waehle(x.id); save(); }
  const wer = art ? a.n || tr('Deine Person') : name(), t = a ? a.t : P.antrag.t, oben = `<a class="back" href="#heute">‹ Heute</a>` + kopf('Antrag zum Entfernen', wer);
  if (a ? a.h : P.antrag.h) return loeschen(art, wer, a);
  if (Date.now() >= t + ANTRAG_DAUER) {
    app.innerHTML = oben + `<div class="card"><h2>Dieser Antrag ist verfallen</h2><p>Nach 7 Tagen ohne Antwort bleibt Lumen. Du musst nichts tun.</p></div>`; return;
  }
  if (art === 'wer') {
    app.innerHTML = oben + `<div class="card"><h2>Von wem ist der Antrag?</h2><p>Jede Person hat ihren eigenen Code.</p>${inB('person').filter(x => x.key).map(x => `<button class="chip" data-wer="${esc(x.id)}">${esc(x.name || 'Person')}</button>`).join('')}</div>`;
    app.querySelectorAll('[data-wer]').forEach(b => b.onclick = () => { antragMerken(S.personen.find(x => x.id === b.dataset.wer), a); entfernen(); }); return;
  }
  app.innerHTML = oben +
    `<div class="card"><p>${esc(wer)} hat beantragt, Lumen vom Computer zu entfernen. Nach 24 Stunden Bedenkzeit wurde der Antrag nochmals bestätigt.</p>
      <p><b>Du entscheidest.</b> Wenn du nicht einverstanden bist, tu einfach nichts. Dann bleibt Lumen, und der Antrag verfällt nach 7 Tagen.</p>
      <div class="tip">Am besten sprecht ihr zuerst miteinander. Frag, was dahintersteht. Ist es ein schwerer Moment, oder eine überlegte Entscheidung?</div></div>` +
    (art === 'fremd' ? `<div class="card warnkarte"><h2>Mit diesem Computer noch nicht verbunden</h2><p>Der Antrag kommt von einem Computer, den dein Begleiter nicht kennt. Dein Freigabe-Code würde dort nicht stimmen.</p><p class="small">Verbinde dich zuerst: In Lumen auf dem Computer unter «Einstellungen» den QR-Code für den Begleiter zeigen und hier scannen.</p><a class="btn" href="#neu">Verbinden</a></div>`
      : art === 'leer' ? `<div class="card"><p>Der Begleiter ist auf diesem Gerät noch nicht eingerichtet. Nimm deine Code-App oder richte den Begleiter ein.</p><a class="btn" href="#einrichten">Einrichten</a></div>`
      : `<div class="card"><div class="lbl">Wenn du zustimmst</div><p class="small">Ruf ${esc(wer)} an und nenn den aktuellen Code. Er gilt nur etwa eine Minute.</p><div class="code" id="c"></div><div class="bar"><i id="cb"></i></div><div class="small center" id="cr" style="margin-top:7px"></div></div>
        <button class="btn" id="aWeg">Erledigt, nicht mehr anzeigen</button><p class="small center" style="margin-top:8px">Das blendet den Antrag nur hier aus. Lumen bleibt, solange du den Code nicht nennst.</p>`);
  if (art) return;
  codeLaufen($('c'), $('cb'), $('cr'));
  $('aWeg').onclick = () => { P.antrag.weg = 1; save(); location.hash = 'heute'; };
}

// ---------- Lumen am iPhone löschen ----------
// Ohne unser Ja sind Schutz und Passwort nach dem Neuladen wieder da (iphone-app/Lumen/Loeschen.swift). Die Antwort geht als Link
// zurück (#j=), mit dem gemeinsamen Schlüssel besiegelt und nur für diese eine Bitte. Haben beide die Lumen-App, geht sie von selbst über iCloud.
const HAKEN = '<svg class="ic" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
async function loeschLink(t, antwort) {
  const c = bytesToB64u(await hmac('SHA-256', schluessel(), enc.encode(`lumen-loeschen|${t}|${antwort}`))).slice(0, 22);
  return BASE + '#j=' + encJson({ v: 1, t, a: antwort, c });
}
async function loeschen(art, wer, a) {
  const zurueck = `<a class="back" href="#heute">‹ Heute</a>`, titel = tr('{a} möchte Lumen löschen', wer), x = art ? null : P.antrag;
  if (art === 'fremd') { app.innerHTML = zurueck + kopf(titel) + `<div class="card warnkarte"><h2>Mit diesem iPhone nicht verbunden</h2><p>Die Bitte kommt von einem iPhone, das dein Begleiter nicht kennt. Dein Ja würde dort nicht gelten.</p><a class="btn" href="#heute">Zu Heute</a></div>`; return; }
  if (art) { app.innerHTML = zurueck + kopf(titel) + `<div class="card"><p>Der Begleiter ist auf diesem Gerät noch nicht eingerichtet. Öffne die Bitte auf dem Gerät, das mit Lumen verbunden ist.</p><a class="btn" href="#einrichten">Einrichten</a></div>`; return; }
  if (!antragDa(P) || (a && a.t < x.t)) { app.innerHTML = zurueck + kopf(titel) + `<div class="card"><h2>Diese Bitte gilt nicht mehr</h2><p>Sie ist abgelaufen, zurückgenommen oder durch eine neue ersetzt. Der Schutz bleibt, du musst nichts tun.</p></div>`; return; }
  $('tab').classList.add('hidden'); window.scrollTo(0, 0);
  const setze = o => { Object.assign(x, o); for (const k in o) if (o[k] === undefined) delete x[k]; save(); loeschen('', wer); };
  const direkt = x.b && perBrief(P);
  if (x.a && direkt && x.da === undefined) {
    app.innerHTML = zurueck + kopf(titel) + '<div class="card"><p>Deine Antwort wird geschickt …</p></div>';
    const da = await H.loeschAntwort({ p: await kennung(P.key), j: (await loeschLink(x.t, x.a)).split('#j=')[1] }).catch(() => false) ? 1 : 0;
    x.da = da; if (da) x.s = 1; save();
    if (location.hash === '#entfernen') loeschen('', wer);
    return;
  }
  if (x.a && direkt && x.da) {
    const ja = x.a === 'ja';
    app.innerHTML = zurueck + `<div class="fertig">${ja ? HAKEN : SVG.herz}</div>` + kopf(ja ? tr('Dein Ja ist bei {a}', wer) : 'Lumen bleibt') +
      `<p class="gross">${ja ? tr('Du musst nichts mehr schicken. Beginnt {a} später neu, bekommst du wieder eine Einladung.', esc(wer)) : tr('{a} sieht deine Antwort in Lumen. Ein paar Worte von dir helfen jetzt am meisten.', esc(wer))}</p>` +
      (ja ? '<div class="tip">Habt ihr das Löschen von Apps in der Bildschirmzeit gesperrt? Dann erlaube es dort mit deinem Code.</div>' : '') +
      `<a class="btn${ja ? '' : ' gold'}" href="#ermutigen">${tr(ja ? '{a} ein paar Worte schreiben' : '{a} schreiben', esc(wer))}</a>${ja ? '' : '<button class="btn still" id="lAendern">Antwort ändern</button>'}`;
    if (!ja) $('lAendern').onclick = () => setze({ a: undefined, s: undefined, da: undefined }); return;
  }
  if (x.a === 'ja' && x.s) {
    app.innerHTML = zurueck + kopf('Dein Ja ist unterwegs') + `<div class="card"><p>${tr('Sobald {a} den Link antippt, lässt sich Lumen löschen. Beginnt {a} später neu, bekommst du wieder eine Einladung.', esc(wer))}</p>
      <a class="btn pri" href="#heute">Zurück zu Heute</a><button class="btn" id="lNochmals">Nochmals schicken</button></div>`;
    $('lNochmals').onclick = () => setze({ s: undefined }); return;
  }
  if (x.a === 'ja') {
    const text = tr('Ja, du darfst Lumen löschen. Tippe auf diesen Link, dann weiss es auch Lumen:') + '\n' + await loeschLink(x.t, 'ja');
    app.innerHTML = zurueck + kopf(tr('Schick {a} dein Ja', wer)) + `<div class="card"><p>${tr('Es gilt erst, wenn {a} den Link in deiner Nachricht antippt, und danach 7 Tage lang.', esc(wer))}</p>${teilenKnoepfe(text, tr('Lumen löschen'))}</div>
      <div class="tip">Habt ihr das Löschen von Apps in der Bildschirmzeit gesperrt? Dann erlaube es dort mit deinem Code.</div><button class="btn still" id="lAendern">Antwort ändern</button>`;
    app.querySelectorAll('.card .row a, .card [data-teilen]').forEach(b => b.addEventListener('click', () => { x.s = 1; save(); setTimeout(() => { if (location.hash === '#entfernen') loeschen('', wer); }, 1200); }));
    $('lAendern').onclick = () => setze({ a: undefined }); return;
  }
  if (x.a === 'nein') {
    const text = tr('Ich möchte, dass Lumen bleibt. Lass uns kurz darüber reden. Mit diesem Link weiss es auch Lumen:') + '\n' + await loeschLink(x.t, 'nein');
    app.innerHTML = zurueck + kopf('Lumen bleibt') + `<div class="card"><p>${tr('Schreib {a} ein paar Worte. Das hilft jetzt am meisten.', esc(wer))}</p>${teilenKnoepfe(text, tr('Lumen löschen'))}</div><button class="btn still" id="lAendern">Antwort ändern</button>`;
    $('lAendern').onclick = () => setze({ a: undefined }); return;
  }
  const punkt = (b, t) => `<li>${b}<span>${t}</span></li>`;
  app.innerHTML = zurueck + kopf(titel) + (x.w ? `<div class="card warnkarte"><p>${tr('In Lumen steht, dass du nicht mehr erreichbar bist. Darum läuft eine Wartezeit bis {a}. Danach geht das Löschen auch ohne dein Ja.', antragBis(x.w))}</p></div>` : '') +
    `<p class="gross">Du entscheidest. Ruf am besten zuerst kurz an: Ist es ein schwerer Moment oder gut überlegt?</p>
    <div class="card"><ul class="folgen">${punkt(HAKEN, `<b>${tr('Sagst du Ja,')}</b> ${tr('verschwindet nach dem Löschen alles: Schutz, dein Passwort und das Tagebuch.')}`)}${punkt(SVG.schild, `<b>${tr('Sagst du Nein,')}</b> ${tr('bleibt der Schutz, auch wenn {a} die App löscht und neu lädt.', esc(wer))}`)}</ul></div>
    <div class="unten"><button class="btn gold" id="lJa">${tr('Ja, {a} darf Lumen löschen', esc(wer))}</button><button class="btn" id="lNein">Nein, Lumen soll bleiben</button></div>`;
  $('lJa').onclick = () => setze({ a: 'ja', s: undefined, da: undefined });
  $('lNein').onclick = () => setze({ a: 'nein', s: undefined, da: undefined });
}
// Die Antwort öffnet sich beim iPhone der begleiteten Person zuerst im Browser: weiter nach Lumen
function loeschAntwort() {
  const a = angekommen && angekommen.art === 'j' && /^[A-Za-z0-9_-]{40,400}$/.test(angekommen.t) ? angekommen.t : ''; if (!a) { location.hash = 'heute'; return; }
  const i = !H && ios(), ja = (decJson(a) || {}).a === 'ja';
  app.innerHTML = kopf(ja ? 'Deine Vertrauensperson hat Ja gesagt' : 'Deine Vertrauensperson hat geantwortet') +
    `<div class="card"><p>${i ? 'Öffne die Antwort in Lumen, damit sie gilt.' : 'Diese Antwort gehört in Lumen auf dem iPhone. Kopiere sie und füge sie dort bei «Lumen löschen» ein.'}</p>${i ? `<a class="btn pri" href="lumenapp://loeschen#j=${esc(a)}">In Lumen öffnen</a>` : ''}<button class="btn${i ? '' : ' pri'}" data-kopie="${esc(BASE + '#j=' + a)}">Antwort kopieren</button></div>`;
}

// Kurs «Gemeinsam unterwegs»: Leitfaden je Lektion (Inhalt in kurs-daten.js, gleich wie in Lumen); Lektion 0 nur für die Vertrauensperson
function kurs(arg) {
  const K = window.LUMEN_KURS; if (!K) { location.hash = 'hilfe'; return; }
  const KT = s => (window.kursTr ? window.kursTr(s) : s);
  const a = parseInt(arg, 10), n = Math.max(0, Math.min(K.lektionen.length, Number.isInteger(a) ? a : (S.kursN != null ? S.kursN : 0)));
  S.kursN = n; save();
  const wahl = `<div class="kurswahl"><a href="#kurs/0" class="${n === 0 ? 'on' : ''}" aria-label="${esc(KT(K.null.t))}">0</a>${K.lektionen.map((x, i) => `<a href="#kurs/${i + 1}" class="${i + 1 === n ? 'on' : ''}" aria-label="Lektion ${i + 1}: ${esc(KT(x.t))}">${i + 1}</a>`).join('')}</div>`;
  const ernst = `<div class="card"><div class="lbl">Wenn es ernst wird</div><p>Bei Lebensgefahr 144 (in der Schweiz), 112 (in ganz Europa) oder 911 (in den USA und Kanada). Wer in der Schweiz reden muss: Die Dargebotene Hand, Telefon 143, Tag und Nacht. Nummern für andere Länder stehen in Lumen unter «Anlaufstellen».</p></div>`;
  const nav = `<div class="nav2">${n > 0 ? `<a class="btn" href="#kurs/${n - 1}">‹ ${n - 1 ? 'Lektion ' + (n - 1) : `<span>${esc(KT(K.null.t))}</span>`}</a>` : '<span></span>'}${n < K.lektionen.length ? `<a class="btn" href="#kurs/${n + 1}">Lektion ${n + 1} ›</a>` : ''}</div>`;
  const li = arr => arr.map(x => `<li>${esc(KT(x))}</li>`).join('');
  let karte;
  if (n === 0) {
    const z = K.null;
    karte = `<div class="card"><div class="lbl">Vor dem Start</div><h2 class="kursh">${esc(KT(z.t))}</h2><p>${esc(KT(z.kurz))}</p>${z.p.map(p => `<p>${esc(KT(p))}</p>`).join('')}
      <div class="lbl" style="margin-top:12px">Sechs Grundregeln</div><ol class="kursf">${li(z.regeln)}</ol>
      <div class="lbl" style="margin-top:12px">So läuft jedes Gespräch</div><ol class="kursf"><li>Check-in mit vier kurzen Fragen</li><li>Drei Fragen zum Thema der Woche</li><li>Ein kleiner Schritt für die nächste Woche</li></ol></div>`;
  } else {
    const l = K.lektionen[n - 1];
    karte = `<div class="card"><div class="lbl">Lektion ${n} · ${esc(KT(K.etappen[l.et]))}</div><h2 class="kursh">${esc(KT(l.t))}</h2>
      <p>Darum geht es: ${esc(KT(l.kurz))}</p>
      <div class="tip" style="margin-top:10px"><b>Zum Verstehen:</b> ${esc(KT(l.sens))}</div>
      <div class="lbl" style="margin-top:12px">Zum Einstieg</div><ul class="kursf">${li(K.checkin.vp)}</ul>
      <div class="lbl" style="margin-top:12px">Fragen, die du stellen kannst</div><ol class="kursf">${li(l.vp)}</ol>
      <details style="margin-top:6px"><summary>Zum Vertiefen</summary><ol class="kursf">${li(l.vpv)}</ol></details>
      ${l.z ? `<div class="lbl" style="margin-top:12px">Übung zu zweit</div><p><b>${esc(KT(l.z.t))}</b></p><p>${esc(KT(l.z.an))}</p><ol class="kursf">${li(l.z.vp)}</ol>` : ''}
      <div class="lbl" style="margin-top:12px">Was hilft</div><ul class="kursf">${li(l.hilft)}</ul>
      <div class="lbl" style="margin-top:12px">Lieber nicht</div><ul class="kursf">${li(l.nicht)}</ul>
      <div class="tip"><b>Für dich:</b> ${esc(KT(l.tip))}</div>
      <details style="margin-top:8px"><summary>Was ${esc(name())} in dieser Lektion liest</summary>${l.p.map(p => `<p>${esc(KT(p))}</p>`).join('')}<p><b>Übung «${esc(KT(l.ut))}»:</b> ${esc(KT(l.u))}</p>${l.z ? `<p><b>Übung «${esc(KT(l.z.t))}»:</b> ${l.z.p.map(p => esc(KT(p))).join(' ')}</p>` : ''}</details>
     </div>`;
  }
  app.innerHTML = `<a class="back" href="#hilfe">‹ Hilfe</a>` + kopf('Gemeinsam unterwegs', 'Leitfaden für eure Gespräche') +
    `<p class="small">Wähle die Lektion, die gerade dran ist. Beginne mit Lektion 0. ${esc(name().replace(/^./, c => c.toUpperCase()))} kann dir die Fragen auch per Mail schicken.</p>` + wahl + karte + ernst + nav;
}

// ---------- Filme und Serien (Netflix, Disney+, Prime Video) ----------
// Lumen kann in kopiergeschützte Filme nicht hineinsehen. Diese Anleitung führt durch die Altersgrenze des Dienstes selbst.
// Schritte und Menünamen stammen aus den Hilfeseiten der Dienste (24.12.2026), in jeder Sprache so, wie der Dienst sie nennt.
// Gemerkt werden nur Dienst, Alter und Häkchen, bei der begleiteten Person auf diesem Gerät (P.filme).
const FILM_ALTER = [6, 12, 16];
const FILM_HILFE = {
  netflix: `https://help.netflix.com/${SPRACHE}/node/114276`, netflixPin: `https://help.netflix.com/${SPRACHE}/node/122551`,
  disney: { de: 'https://help.disneyplus.com/de/article/disneyplus-de-de-parental-controls', fr: 'https://help.disneyplus.com/fr/article/disneyplus-fr-fr-parental-controls', it: 'https://help.disneyplus.com/it/article/disneyplus-it-it-parental-controls' }[SPRACHE] || 'https://help.disneyplus.com/article/disneyplus-parental-controls',
  prime: 'https://www.primevideo.com/help?nodeId=G7JSLWWBNGD4DSTU', primePin: 'https://www.primevideo.com/help?nodeId=G5VD9FKYCXW8RDK9'
};
const FILM_DIENSTE = { netflix: 'Netflix', disney: 'Disney+', prime: 'Prime Video' };
// Je Schritt: t Titel, w Warum, s Handgriffe, h Hilfeseite. Schritt 2 (Grenze) und 5 (Probe) hängen am gewählten Alter.
function filmSchritte(dienst, alter, n, kind) {
  const eigen = { t: tr('Eigenes Profil für {a}', n) }, grenze = { t: tr('Altersgrenze auf {a} stellen', alter) };
  const stufe = [tr('Stufe {a} wählen und speichern. Heissen die Stufen bei euch anders, nehmt die nächsttiefere.', alter)];
  const andere = { t: tr('Andere Profile mit PIN schützen'), w: tr('Sonst reicht ein Wechsel ins nächste Profil.') };
  const hand = { t: tr('Das Konto gehört in deine Hand') }, passwort = tr('Ein neues Passwort setzen, das nur du kennst.');
  const neu = tr('Gibt es noch keines? Dann legt für {a} ein neues Profil an.', n);
  const probe = { t: tr('Kurz ausprobieren'), w: tr('Öffnet am Fernseher und am Handy das Profil für {a} und sucht einen Film, der erst ab {b} ist. Er sollte nicht erscheinen.', n, alter === 6 ? 12 : alter === 12 ? 16 : 18),
    s: [tr('Erscheint er doch? Einmal abmelden und wieder anmelden.'), tr('Auf manchen älteren Geräten wirken PIN-Sperren nicht. Dort Netflix und Co. besser löschen.')] };
  if (dienst === 'netflix') return [
    { ...eigen, w: tr('Das oberste Profil in der Liste ist das Hauptprofil. Du schützt es später mit einer PIN, darum braucht {a} ein anderes.', n), s: [tr('Nutzt {a} bisher das oberste? Dann legt ein neues Profil an.', n), tr('Das alte bleibt und bekommt in Schritt 3 eine PIN.')] },
    { ...grenze, w: tr('Alles darüber verschwindet aus dem Profil für {a}.', n), s: [tr('Auf netflix.com «Konto» öffnen, dann «Profile».'), tr('«Kindersicherung anpassen» wählen und das Profil für {a} antippen.', n), tr('Mit dem Passwort oder einem Code bestätigen.'), ...stufe], h: FILM_HILFE.netflix },
    { ...andere, s: [tr('Unter «Profile» jedes andere Profil öffnen, «Profilsperre» wählen und eine PIN setzen.'), tr('Beim Hauptprofil zusätzlich «PIN abfragen, um neue Profile hinzuzufügen» ankreuzen.'), tr('Die PIN kennst nur du.')], h: FILM_HILFE.netflixPin },
    { ...hand, w: tr('Mit dem Passwort oder einem Code per Mail oder SMS lässt sich die Grenze wieder ändern.'), s: [passwort, tr('Mail-Adresse und Handynummer des Kontos auf deine ändern.')] }, probe];
  if (dienst === 'disney') return [
    { ...eigen, w: kind ? tr('Für kleine Kinder reicht der Junior-Modus. Eine Altersgrenze gibt es nur in einem Profil ohne ihn.') : tr('Ohne Junior-Modus, denn dort lässt sich keine Altersgrenze wählen.'), s: [neu] },
    { ...grenze, w: tr('Alles darüber erscheint weder auf der Startseite noch in der Suche. Werbeclips sind davon nicht betroffen.'), s: [tr('«Profile bearbeiten» öffnen und das Profil für {a} wählen.', n), tr('Unter «Kindersicherung» auf «Altersfreigabe» tippen.'), tr('Das Passwort eingeben.'), ...stufe], h: FILM_HILFE.disney },
    { ...andere, s: [tr('Bei jedem anderen Profil unter «Kindersicherung» eine «Profil-PIN» setzen.'), tr('Unter «Konto» die «Profileinrichtungssperre» einschalten. Dann braucht ein neues Profil das Passwort.')], h: FILM_HILFE.disney },
    { ...hand, w: tr('Mit dem Passwort lässt sich die Grenze wieder ändern.'), s: [passwort, tr('Die Mail-Adresse des Kontos auf deine ändern.')] }, probe];
  return [
    { ...eigen, w: tr('Die Altersgrenze gilt je Profil, dafür auf allen Geräten, die es nutzen.'), s: [neu] },
    { ...grenze, w: tr('So sieht {a} nur, was bis zu dieser Stufe freigegeben ist.', n), s: [tr('Auf primevideo.com das Profilmenü öffnen, dann die Profile verwalten.'), tr('Das Profil für {a} bearbeiten.', n), tr('Die Altersfreigabe öffnen.'), ...stufe], h: FILM_HILFE.prime },
    { t: tr('PIN fürs Konto setzen'), w: tr('Die PIN gilt auf allen Geräten.'), s: [tr('Das Profil der Person öffnen, der das Konto gehört.'), tr('Dort in den Profil-Einstellungen eine Konto-PIN erstellen.'), tr('Ein Fire TV hat eine eigene Kindersicherung. Bitte dort separat einstellen.')], h: FILM_HILFE.primePin },
    { ...hand, w: tr('Das Passwort öffnet auch den Einkauf bei Amazon. Braucht {a} das Konto dafür, ist Prime Video für euch vielleicht nicht der richtige Dienst.', n), s: [passwort] }, probe];
}
// Karte mit Schritten zum Abhaken (Filme und Serien, Musik und Geräte). Je Schritt: k Kennung, t Titel, w Warum, s Handgriffe,
// dazu nach Wunsch m Marke (fest oder Erinnerung), x Hinweis, h Hilfeseite und von (wessen Hilfeseite)
function schritteKarte(L, ok, auf) {
  const fertig = L.filter(x => ok[x.k]).length;
  return `<div class="card"><div class="lbl">${tr('{a} von {b} Schritten erledigt', fertig, L.length)}</div><div class="bar"><i style="width:${fertig / L.length * 100}%"></i></div>
      <div class="schritte">${L.map((x, i) => `<div class="st${ok[x.k] ? ' ok' : ''}"><button class="k" data-fi="${x.k}" aria-expanded="${auf === x.k}"><span class="n">${ok[x.k] ? `<svg viewBox="0 0 24 24" role="img" aria-label="erledigt"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>` : i + 1}</span><span>${x.t}</span></button>${auf === x.k ? `<div class="in">${x.m || ''}<p>${x.w}</p><ol>${x.s.map(y => `<li>${y}</li>`).join('')}</ol>${x.x ? `<p class="small">${x.x}</p>` : ''}${x.l || ''}${x.h ? `<p><a href="${x.h}" target="_blank" rel="noopener" data-extern>${tr('Hilfe von {a} dazu', x.von)}</a></p>` : ''}<button class="btn${ok[x.k] ? '' : ' pri'}" data-fok="${x.k}">${ok[x.k] ? 'Doch noch nicht erledigt' : 'Erledigt'}</button></div>` : ''}</div>`).join('')}</div></div>`;
}
let filmAuf = null; // offener Schritt (null = der erste, der noch fehlt)
function filme() {
  if (!S.personen.includes(P)) { location.hash = 'hilfe'; return; }
  const kind = B === 'kind', n = esc(name()), z = P.filme = { d: 'netflix', alter: kind ? 6 : 12, ok: {}, ...P.filme };
  if (!FILM_DIENSTE[z.d]) z.d = 'netflix';
  const ok = z.ok[z.d] = z.ok[z.d] || [], dienst = FILM_DIENSTE[z.d], L = filmSchritte(z.d, z.alter, n, kind), fertig = L.filter((_, i) => ok[i]).length;
  const naechster = () => L.findIndex((_, i) => !ok[i]);
  if (filmAuf === null) filmAuf = naechster();
  const rat = kind ? { 6: tr('Für jüngere Kinder.'), 12: tr('Für ältere Kinder. Das meiste Heikle fällt weg.'), 16: tr('Hier kommen Sexszenen und Nacktheit eher vor. Wir raten davon ab.') }
    : { 6: tr('Sehr sicher, aber kaum noch Filme für Erwachsene.'), 12: tr('Unsere Empfehlung. Das meiste Heikle fällt weg, und es bleibt eine gute Auswahl.'), 16: tr('Hier kommen Sexszenen und Nacktheit eher vor. Wir raten davon ab.') };
  const nachricht = tr('{a} ist jetzt für dich eingestellt: Filme und Serien bis {b}. Stört dich trotzdem etwas, sag es mir. Du bist nicht allein damit.', dienst, z.alter);
  app.innerHTML = `<a class="back" href="#hilfe">‹ Hilfe</a>` + kopf('Filme und Serien', tr('für {a}', name())) +
    `<div class="card"><p>Bei Netflix und Co. kann Lumen nicht hineinsehen. Mit einer Altersgrenze fällt trotzdem das meiste Heikle weg.</p><p style="margin:0">Macht es am besten zusammen an einem Computer.</p></div>
     <div class="card"><div class="lbl">Welcher Dienst?</div><div>${Object.entries(FILM_DIENSTE).map(([k, x]) => `<button class="chip${k === z.d ? ' on' : ''}" aria-pressed="${k === z.d}" data-fd="${k}" translate="no">${x}</button>`).join('')}</div>
      <div class="lbl" style="margin-top:10px">Filme bis zu welchem Alter?</div><div>${FILM_ALTER.map(a => `<button class="chip${a === z.alter ? ' on' : ''}" aria-pressed="${a === z.alter}" data-fa="${a}">${tr('bis {a}', a)}</button>`).join('')}</div><p class="small" style="margin:2px 0 0">${rat[z.alter]}</p></div>
     ${fertig === L.length ? `<div class="card" id="filmFertig" tabindex="-1"><h2>${tr('{a} ist eingestellt', dienst)}</h2><p>${tr('Auch bei Filmen bis {a} kann eine heikle Szene vorkommen. Sperrt solche Titel einzeln oder sprecht kurz darüber.', z.alter)}</p>
      <div class="tip" style="margin:0 0 4px">${esc(nachricht)}</div><button class="btn pri" data-kopie="${esc(nachricht)}">${tr('Nachricht für {a} kopieren', n)}</button><button class="btn" id="filmNeu">Nochmals durchgehen</button></div>` : ''}
     ${schritteKarte(L.map((x, i) => ({ ...x, k: i, von: dienst })), ok, filmAuf)}
     <div class="tip">Andere Dienste: Gibt es dort keine Altersgrenze mit PIN, bleibt der Dienst besser gesperrt.</div>
     <p class="small" style="margin:14px 4px 0">Lumen kann nicht prüfen, ob die Grenze noch gilt. Schau ab und zu nach. Deine Häkchen bleiben auf diesem Gerät.</p>`;
  const neu = (fokus) => { save(); filme(); const f = app.querySelector(fokus); if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest' }); } };
  const je = (attr, fn) => app.querySelectorAll(`[data-${attr}]`).forEach(b => { b.onclick = () => fn(b.getAttribute('data-' + attr)); });
  je('fd', d => { z.d = d; filmAuf = null; neu(`[data-fd="${d}"]`); });
  // Anderes Alter: Grenze und Probe müssen bei jedem Dienst nochmals gemacht werden, Profil und PIN bleiben erledigt
  je('fa', a => { if (+a !== z.alter) { z.alter = +a; for (const k in z.ok) { z.ok[k][1] = false; z.ok[k][4] = false; } filmAuf = null; } neu(`[data-fa="${a}"]`); });
  je('fi', i => { filmAuf = filmAuf === +i ? -1 : +i; neu(`[data-fi="${i}"]`); });
  je('fok', i => { ok[i] = !ok[i]; if (ok[i]) filmAuf = naechster(); neu(filmAuf < 0 ? '#filmFertig' : `[data-fi="${filmAuf}"]`); });
  if ($('filmNeu')) $('filmNeu').onclick = () => { z.ok[z.d] = []; filmAuf = 0; neu('[data-fi="0"]'); };
}

// ---------- Musik und Geräte: was iPhone, Mac, Windows, Android, Apple TV und die Musikdienste selbst mitbringen ----------
// Gemerkt werden nur Gerät, Dienste und Häkchen, bei der begleiteten Person auf diesem Gerät (P.geraete). Kennungen (k) nie umbenennen.
const APPLE_HILFE = 'https://support.apple.com/' + ({ de: 'de-de', fr: 'fr-fr', it: 'it-it' }[SPRACHE] || 'en-gb');
const GERAET_HILFE = {
  code: APPLE_HILFE + '/126533', kind: APPLE_HILFE + '/105121', nackt: APPLE_HILFE + '/105071',
  iphone: APPLE_HILFE + '/guide/iphone/iph3ff83f3b1/ios', mac: APPLE_HILFE + '/guide/mac-help/mchl8490d51e/mac', tv: APPLE_HILFE + '/guide/tv/atvbbaf126df/tvos',
  musikWin: APPLE_HILFE + '/guide/music-windows/mus84ee80ad/windows', spotify: `https://support.spotify.com/${{ de: 'de', fr: 'fr', it: 'it' }[SPRACHE] || 'uk'}/article/explicit-content/`,
  youtube: 'https://support.google.com/youtube/answer/174084?hl=' + SPRACHE, play: 'https://support.google.com/googleplay/answer/1075738?hl=' + SPRACHE, android: 'https://support.google.com/android/answer/16766047?hl=' + SPRACHE
};
const GERAETE = { iphone: 'iPhone, iPad', mac: 'Mac', win: 'Windows', android: 'Android', tv: 'Apple TV' };
const MUSIK = { apple: 'Apple Music', spotify: 'Spotify', youtube: 'YouTube' };
const FEST = '<span class="marke">Fest</span>', WEICH = '<span class="marke w">Nur eine Erinnerung</span>';
// Fest = lässt sich nur mit dem Code oder Konto der Vertrauensperson zurückstellen, sonst ist es nur eine Erinnerung
function geraetSchritte(d, dienste, n, kind) {
  const hat = k => dienste.includes(k), apple = 'Apple', L = [], pc = d === 'mac' || d === 'win';
  const alter = kind ? tr('Bei Filmen und Serien eine Altersgrenze wählen, die zum Alter passt.') : tr('Bei Filmen und Serien eine Altersgrenze wählen. Wir empfehlen 12.');
  const anstoessig = tr('Bei Musik anstössige Inhalte ausschalten.');
  const inhalt = (s1, h) => ({ k: 'inhalt', m: FEST, t: tr('Musik, Filme und Bücher einschränken'), w: hat('apple') ? tr('Das gilt für alles von Apple, auch für Apple Music.') : tr('Das gilt für alles, was von Apple kommt.'),
    s: [s1, tr('«Inhaltsbeschränkungen» öffnen.'), anstoessig, alter], h, von: apple });
  const nackt = s1 => ({ k: 'nackt', m: WEICH, t: tr('Warnung vor Nacktbildern einschalten'), w: tr('Nacktbilder in Nachrichten und AirDrop erscheinen dann zuerst verschwommen. Geprüft wird nur auf dem Gerät.'), s: [s1, tr('Ganz unten «Warnung vor sensiblen Inhalten» einschalten.')], h: GERAET_HILFE.nackt, von: apple });
  const konto = (t, s2) => ({ k: 'konto', m: FEST, t, w: tr('Am Computer hält Lumen selbst am meisten ab. Dafür braucht es für {a} ein Konto ohne Administratorrechte.', n), s: [tr('Du bekommst ein eigenes Administratorkonto mit deinem Passwort.'), s2], x: tr('Habt ihr das beim Einrichten von Lumen schon gemacht, ist der Schritt erledigt.') });
  if (d === 'iphone') {
    L.push({ k: 'code', m: FEST, t: tr('Einen Code setzen, den nur du kennst'), w: tr('Ohne Code lässt sich alles mit wenigen Fingertipps zurückstellen.'),
      s: [kind ? tr('Auf deinem iPhone: Einstellungen › Familie, dann {a} antippen.', n) : tr('Auf dem iPhone, das ihr absichert: Einstellungen › Bildschirmzeit.'), tr('Ganz unten «Code & Verwaltung», dann «Bildschirmzeit-Einstellungen sperren».'), tr('Einen vierstelligen Code eingeben und bestätigen.'),
        ...(kind ? [] : [tr('Bei der Wiederherstellung deinen eigenen Apple Account angeben. Sonst lässt sich dein Code zurücksetzen.')])],
      x: tr('Gilt ab iOS 27. Auf älteren iPhones heissen die Menüs etwas anders.'), l: kind ? '' : '<a class="btn" href="#code">Code vorschlagen und merken</a>', h: GERAET_HILFE.code, von: apple });
    L.push(kind ? inhalt(tr('Einstellungen › Familie, {a} antippen, dann «Inhalts- und Datenschutzbeschränkungen».', n), GERAET_HILFE.kind) : inhalt(tr('Einstellungen › Bildschirmzeit › «Inhalts- und Datenschutzbeschränkungen».'), GERAET_HILFE.iphone));
    if (!kind) L.push(nackt(tr('Einstellungen › «Datenschutz & Sicherheit».')));
  }
  if (d === 'mac') L.push(konto(tr('Lumen auf dem Mac schützen'), tr('Das Konto für {a} wird zum Standardkonto.', n)),
    { ...inhalt(tr('Systemeinstellungen › Bildschirmzeit › «Inhalts- und Datenschutzbeschränkungen».'), GERAET_HILFE.mac), x: tr('Setze in der Bildschirmzeit auch hier einen Code, den nur du kennst.') }, nackt(tr('Systemeinstellungen › «Datenschutz & Sicherheit».')));
  if (d === 'win') {
    L.push(konto(tr('Lumen auf dem PC schützen'), tr('Das Konto für {a} wird zum Standardbenutzer.', n)));
    if (hat('apple')) L.push({ k: 'apple', m: WEICH, t: tr('Apple Music: anstössige Lieder ausschalten'), w: tr('Lieder und Musikvideos mit anstössigem Inhalt werden gesperrt.'),
      s: [tr('In Apple Music oben links «Seitenleistenaktionen», dann «Einstellungen».'), tr('«Einschränkungen» wählen und «Inhaltsbeschränkungen» aufklappen.'), tr('«Anstössige Musik erlauben» und «Musikvideos erlauben» ausschalten.'), tr('Auf «Sperren» klicken.')],
      x: tr('Fester geht es im Browser: Auf music.apple.com gibt es unter Profil › Einstellungen › «Kindersicherung» einen vierstelligen Code.'), h: GERAET_HILFE.musikWin, von: apple });
  }
  // Android nur in der Web-App und am Computer: mac-seiten-uebernehmen.py nimmt den Teil fürs iPhone heraus (App-Store-Regel 2.3.10)
  // <nicht-iphone>
  if (d === 'android') {
    L.push({ k: 'play', m: WEICH, t: tr('Play Store mit PIN einschränken'), w: tr('Neue Apps, Spiele und Filme über der Altersgrenze lassen sich nicht mehr laden. Was schon auf dem Handy ist, bleibt.'),
      s: [tr('Play Store öffnen, oben auf das Profilbild, dann «Einstellungen».'), tr('«Familie» › «Inhaltsbeschränkungen», dann «Zu den Jugendschutzeinstellungen».'), tr('«PIN für Jugendschutzeinstellungen einrichten». Die PIN kennst nur du.'), tr('Bei Apps und Filmen das Alter wählen.')],
      x: kind ? tr('Verwaltest du das Konto mit Family Link? Dann stellst du es dort ein, unter «Einstellungen» › «Google Play».') : tr('Trotz PIN ist diese Sperre nicht ganz dicht. Darum gilt sie hier nur als Erinnerung.'), h: GERAET_HILFE.play, von: 'Google' },
    { k: 'a17', m: FEST, t: tr('Ab Android 17: Websites filtern'), w: tr('Ist das Handy älter oder fehlt der Punkt, hak den Schritt einfach ab.'),
      s: [tr('Einstellungen › «Jugendschutzeinstellungen».'), tr('«PIN für Jugendschutzeinstellungen einrichten». Die PIN kennst nur du.'), tr('Als Wiederherstellungskonto deines angeben.'), tr('Unter «Filter für Webinhalte» anstössige Websites und Suchergebnisse sperren.')],
      x: tr('Der Filter wirkt in Chrome und in der Google-App, nicht in anderen Browsern.'), h: GERAET_HILFE.android, von: 'Google' });
    if (hat('apple')) L.push({ k: 'apple', m: WEICH, t: tr('Apple Music: anstössige Lieder ausschalten'), w: tr('Auch in der App für Android lassen sich anstössige Inhalte ausschalten.'),
      s: [tr('In Apple Music die «Einstellungen» öffnen.'), tr('Die Inhaltsbeschränkungen suchen und einen Code setzen, den nur du kennst.'), anstoessig], x: tr('Die Menüs können je nach Version anders heissen.') });
  }
  // </nicht-iphone>
  if (d === 'tv') L.push({ k: 'code', m: FEST, t: tr('Einschränkungen mit Code einschalten'), w: tr('Der Code gilt für alle, die diesen Fernseher nutzen.'),
    s: [tr('Einstellungen › Allgemein › Einschränkungen.'), tr('Einschalten und einen vierstelligen Code setzen, den nur du kennst.'), anstoessig, alter], x: tr('Apps von anderen Anbietern halten sich nicht unbedingt daran.'), h: GERAET_HILFE.tv, von: apple });
  if (hat('spotify') && d !== 'tv') L.push({ k: 'spotify', m: WEICH, t: tr('Spotify: anstössige Lieder ausschalten'), w: tr('Lieder mit dem Zeichen «E» werden grau und übersprungen.'),
    s: pc ? [tr('In Spotify oben auf das Profilbild, dann «Einstellungen».'), tr('Unter «Unangemessene Inhalte» die Wiedergabe ausschalten.')] : [tr('In Spotify oben auf das Profilbild, dann «Einstellungen und Datenschutz».'), tr('«Inhalte und Darstellung» öffnen.'), tr('«Explizite Inhalte erlauben» ausschalten.')],
    x: tr('Habt ihr Premium Family? Dann lässt es sich auf der Family-Seite für jedes Mitglied ausschalten.'), h: GERAET_HILFE.spotify, von: 'Spotify' });
  if (hat('youtube')) L.push(pc ? { k: 'youtube', m: FEST, t: tr('YouTube nur in Lumen anschauen'), w: tr('In Lumen ist der eingeschränkte Modus immer an, und Lumen prüft die Videos zusätzlich.'), s: [tr('Schaut kurz, dass YouTube nur in Lumen geöffnet wird.')] } :
    { k: 'youtube', m: WEICH, t: tr('YouTube: eingeschränkten Modus einschalten'), w: tr('Viele heikle Videos verschwinden aus der Suche und den Vorschlägen, aber nicht alle.'),
      s: d === 'tv' ? [tr('In YouTube links die Einstellungen öffnen.'), tr('«Eingeschränkter Modus» einschalten.')] : [tr('In YouTube oben rechts auf das Profilbild.'), tr('Einstellungen › Allgemein.'), tr('«Eingeschränkter Modus» einschalten.')],
      x: d === 'tv' ? '' : tr('In Lumen selbst ist dieser Modus immer an.'), h: GERAET_HILFE.youtube, von: 'YouTube' });
  L.push({ k: 'probe', t: tr('Kurz ausprobieren'), w: tr('So seht ihr gleich, ob es stimmt.'), s: [d === 'tv' ? tr('Sucht einen Film über der Altersgrenze. Er sollte sich nicht abspielen lassen.') : hat('apple') || hat('spotify') ? tr('Sucht ein Lied mit dem Zeichen «E». Es sollte fehlen oder sich nicht abspielen lassen.') : tr('Öffnet die Einstellungen nochmals und schaut, ob alles so geblieben ist.'),
    d === 'win' ? tr('Schau in ein paar Wochen nochmals nach.') : tr('Versucht, die Einstellungen zu ändern. Wo ein Code gesetzt ist, sollte das Gerät danach fragen.')] });
  return L;
}
let geraetAuf = null; // offener Schritt (null = der erste, der noch fehlt, '' = keiner)
function geraete() {
  if (!S.personen.includes(P)) { location.hash = 'hilfe'; return; }
  const kind = B === 'kind', n = esc(name()), z = P.geraete = { d: 'iphone', m: ['apple'], ok: {}, ...P.geraete };
  const wahl = Object.keys(GERAETE).filter(k => !kind || !['mac', 'win'].includes(k)); // Lumen für Kinder gibt es nur am iPhone
  if (!wahl.includes(z.d)) z.d = 'iphone';
  const ok = z.ok[z.d] = z.ok[z.d] || {}, musik = Object.keys(MUSIK).filter(k => z.d !== 'tv' || k === 'youtube');
  const L = geraetSchritte(z.d, z.m, n, kind), offen = () => (L.find(x => !ok[x.k]) || { k: '' }).k;
  if (geraetAuf === null || (geraetAuf && !L.some(x => x.k === geraetAuf))) geraetAuf = offen();
  const nachricht = tr('Wir haben heute einiges eingestellt, damit dir weniger Unpassendes begegnet. Stört dich trotzdem etwas, sag es mir. Du bist nicht allein damit.');
  const chip = (attr, k, x, an) => `<button class="chip${an ? ' on' : ''}" aria-pressed="${an}" data-${attr}="${k}" translate="no">${x}</button>`;
  app.innerHTML = `<a class="back" href="#hilfe">‹ Hilfe</a>` + kopf('Musik und Geräte', tr('für {a}', name())) +
    `<div class="card"><p>Lumen schützt beim Surfen. Musik, Filme und Apps daneben haben oft eigene Schalter, die kaum jemand kennt.</p><p style="margin:0">Nehmt euch zehn Minuten Zeit und das Gerät dazu.</p></div>
     <div class="card"><div class="lbl">Welches Gerät?</div><div>${wahl.map(k => chip('gd', k, GERAETE[k], k === z.d)).join('')}</div>
      <div class="lbl" style="margin-top:10px">Was wird dort genutzt?</div><div>${musik.map(k => chip('gm', k, MUSIK[k], z.m.includes(k))).join('')}</div></div>
     ${offen() ? '' : `<div class="card" id="filmFertig" tabindex="-1"><h2>${tr('{a}: alles eingestellt', GERAETE[z.d])}</h2><p>Gesperrt wird nur, was die Anbieter als anstössig markieren. Ein anzügliches Lied kann trotzdem durchrutschen.</p>
      ${L.some(x => x.m === WEICH) ? '<p>Was nur eine Erinnerung ist, lässt sich jederzeit zurückstellen. Sprecht ab und zu darüber.</p>' : ''}<div class="tip" style="margin:0 0 4px">${esc(nachricht)}</div><button class="btn pri" data-kopie="${esc(nachricht)}">${tr('Nachricht für {a} kopieren', n)}</button><button class="btn" id="filmNeu">Nochmals durchgehen</button></div>`}
     ${schritteKarte(L, ok, geraetAuf)}
     <div class="tip"><b>Fest</b> <span>heisst: Zurückstellen geht nur mit deinem Code oder Konto. Eine Erinnerung hilft auch, weil weniger von selbst erscheint.</span></div>
     <p class="small" style="margin:14px 4px 0">Lumen stellt hier nichts selbst ein und kann nicht prüfen, ob es noch gilt. Deine Häkchen bleiben auf diesem Gerät.</p>`;
  const neu = (fokus) => { save(); geraete(); const f = app.querySelector(fokus); if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest' }); } };
  const je = (attr, fn) => app.querySelectorAll(`[data-${attr}]`).forEach(b => { b.onclick = () => fn(b.getAttribute('data-' + attr)); });
  je('gd', d => { z.d = d; geraetAuf = null; neu(`[data-gd="${d}"]`); });
  je('gm', k => { z.m = z.m.includes(k) ? z.m.filter(x => x !== k) : [...z.m, k]; if (!geraetAuf) geraetAuf = null; neu(`[data-gm="${k}"]`); });
  je('fi', k => { geraetAuf = geraetAuf === k ? '' : k; neu(`[data-fi="${k}"]`); });
  je('fok', k => { ok[k] = !ok[k]; if (ok[k]) geraetAuf = offen(); neu(geraetAuf ? `[data-fi="${geraetAuf}"]` : '#filmFertig'); });
  if ($('filmNeu')) $('filmNeu').onclick = () => { z.ok[z.d] = {}; geraetAuf = null; neu('[data-fi]'); };
}
const FILM_LINK = `<div class="card"><a class="li" href="#filme" style="text-decoration:none;color:inherit">${SVG.film}<div>Filme und Serien<em>Netflix, Disney+ und Prime Video absichern</em></div>${SVG.pfeil}</a><a class="li" href="#geraete" style="text-decoration:none;color:inherit">${SVG.musik}<div>Musik und Geräte<em>Apple Music, Spotify, YouTube und das Handy selbst</em></div>${SVG.pfeil}</a></div>`;

function hilfe(scrollZu) {
  const ios = /iPhone|iPad/.test(navigator.userAgent);
  const kind = B === 'kind', leer = !B; // jeder Bereich hat seine eigene Hilfe, die Einstellungen unten sind gemeinsam
  app.innerHTML = kopf('Hilfe', kind ? 'Mein Kind' : leer ? '' : 'gut begleiten') + bereichLeiste() + (leer ? '' : FILM_LINK) + (kind ? GUT_ZU_WISSEN : leer ? '' :
    `<div class="card">
      <a class="btn pri" href="#kurs">Kurs «Gemeinsam unterwegs»: Leitfaden</a>
     </div>
     <div class="card">
      <details open><summary>Deine Rolle</summary><p>Du bist kein Aufpasser, sondern ein Freund an der Seite. ${esc(name())} hat dich selbst gewählt. Lumen gibt dir nur das in die Hand, was ${esc(name())} mit dir teilen will: Freigaben, Zahlen und eine Verbindung für gute Worte.</p></details>
      <details><summary>Wenn eine Anfrage kommt</summary><ul><li>Mit eingeschalteten Sofort-Meldungen kommt sie direkt als Mitteilung, sonst als Link per Nachricht.</li><li>Gibst du frei, schickst du einen Freigabe-Link zurück. Ein Tipp darauf in Lumen genügt, niemand muss einen Code abtippen.</li><li>Du siehst Adresse, Titel und einen kurzen Text der Seite, nie Bilder. Bist du unsicher, frag zuerst nach.</li><li>Programme und Installer nur freigeben, wenn du weisst, wofür sie sind.</li><li>«Dauerhaft freigeben» heisst: Die Seite bleibt offen. Bilder und Videos prüft Lumen dort weiter.</li><li>Ablehnen ist in Ordnung. Sag kurz und freundlich, warum.</li></ul></details>
      <details><summary>Wenn der Bericht einen schweren Tag zeigt</summary><ul><li>Kein Vorwurf, keine Predigt. Scham macht es schlimmer.</li><li>Frag nach dem Moment davor: müde, allein, gestresst?</li><li>Erinnere an den Neuanfang. Jeder Tag zählt neu.</li></ul></details>
      <details><summary>Warnzeichen im Bericht</summary><p>Rot markiert ist, wenn Lumen gelöscht wurde, der Wächter aus war oder der Schutz gelockert wurde. Das kann harmlose Gründe haben (z. B. ein Computer-Update). Frag einfach nach.</p></details>
      <details><summary>Antrag zum Entfernen</summary><p>Lumen lässt sich nur mit deiner Zustimmung entfernen. Nach 24 Stunden Bedenkzeit bekommst du eine Nachricht. Stimmst du zu, nennst du den Code am Telefon. Tust du nichts, bleibt Lumen.</p><p>Vom iPhone kommt die Bitte direkt hierher auf «Heute», mit einem Knopf für Ja und einem für Nein. Ohne dein Ja ist der Schutz nach dem Löschen und Neuladen wieder da.</p></details>
      <details><summary>Sofort-Meldungen</summary><p>Lumen meldet dir sofort, wenn jemand Lumen umgehen will (z. B. löschen, VPN, fremder Browser, falsches Passwort), wenn in kurzer Zeit mehrere Seiten gesperrt werden oder wenn ${esc(name())} im Notfall um Hilfe bittet. Einmal am Tag kommt ein leises «Lumen läuft». Bleibt es mehr als 2 Tage aus, ist der Computer vielleicht nur aus, oder Lumen läuft nicht mehr. Frag einfach nach, ohne Vorwurf. Das iPhone meldet nur, solange Lumen dort offen ist.</p></details>
      <details><summary>Datenschutz</summary><p>Es gibt keinen Server und kein Konto. Anfragen, Berichte und Ermutigungen reisen nur in den Links, die ihr euch selbst schickt. Der Teil des Links, der die Daten trägt, wird nie an eine Webseite gesendet. ${H ? 'Alles bleibt verschlüsselt in Lumen auf diesem Gerät. Es geht weder in den Abgleich zwischen deinen Geräten noch in die Sicherung.' : 'Alles bleibt im Speicher dieses Browsers auf deinem Gerät.'}</p><p>Sofort-Meldungen gehen von Lumen über den Mitteilungsdienst deines Geräts (Apple, Google, Mozilla oder Microsoft) direkt hierher. Sie sind verschlüsselt, nur dieser Begleiter kann sie lesen, und sie enthalten nur die Art, die Uhrzeit und den Namen des Computers (beim iPhone nur «iPhone»). Bittet die Person dich selbst um eine Freigabe, steht in der Meldung zusätzlich, worum es geht (Name der Seite oder Datei) und ihr Grund. Bittet sie um Hilfe, steht ihre Handynummer dabei, falls sie eine eingetragen hat. Der Wochenbericht kommt auf demselben Weg, wenn die Person zugestimmt hat. Er enthält Zahlen und für jeden Tag, ob er rein war, aber keine Texte aus dem Tagebuch.</p></details>
      <details${H ? ' hidden' : ''}><summary>Als App auf den Home-Bildschirm</summary><p>${ios ? 'In Safari unten auf «Teilen» tippen, dann «Zum Home-Bildschirm».' : 'Im Browser-Menü «Zum Startbildschirm hinzufügen» wählen.'} Öffne Links aus Nachrichten und E-Mails im selben Browser, dann landet alles hier.</p></details>
     </div>
     ${H ? `<div class="card" id="meldungenKarte"><div class="lbl">Sofort-Meldungen</div>
      <p class="small">Sofort-Meldungen kommen ohne eigenen Server nur in der Begleiter-Web-App an, nicht hier in Lumen. Wenn du sie willst: Öffne die Web-App, lege sie auf den Home-Bildschirm und füge dort die Verbindung ein. Alles andere kannst du weiter hier machen.</p>
      <a class="btn" data-extern="1" href="${esc(BASE)}">Begleiter-Web-App öffnen</a>${S.personen.some(x => x.key) ? '<button class="btn" id="zurWeb">Verbindung für die Web-App kopieren</button>' : ''}
      <label for="ich">Dein Vorname (für Ermutigungen)</label><input type="text" id="ich" maxlength="25" value="${esc(S.ich || '')}" placeholder="z. B. Paul"></div>` : `<div class="card" id="meldungenKarte"><div class="lbl">Sofort-Meldungen</div>
      <p class="small">${S.push ? 'Auf diesem Gerät eingeschaltet. Jeder Person, die du begleitest, schickst du einmal einen Link.' : 'Erfahre sofort, wenn jemand Lumen umgehen will, wenn mehrere Seiten gesperrt werden oder wenn ' + esc(name()) + ' um Hilfe bittet.'}</p>
      <div id="pushBox"></div>${P.key ? `<button class="btn pri" id="pushOk">${S.push ? 'Link für ' + esc(name()) + ' erstellen' : 'Sofort-Meldungen einschalten'}</button>` : ''}
      <label for="ich">Dein Vorname (erscheint in Lumen als Name dieses Geräts)</label><input type="text" id="ich" maxlength="25" value="${esc(S.ich || '')}" placeholder="z. B. Paul"></div>`}`) +
    `<div class="card"><div class="lbl">Einstellungen</div>
      ${H ? '' : `<label for="spr">Sprache</label><select id="spr" translate="no">${[['de', 'Deutsch'], ['fr', 'Français'], ['it', 'Italiano'], ['en', 'English']].map(([k, n]) => `<option value="${k}"${k === SPRACHE ? ' selected' : ''}>${n}</option>`).join('')}</select>`}
      ${kind ? `<label for="ich">Dein Vorname (dein Kind sieht ihn auf seinem iPhone)</label><input type="text" id="ich" maxlength="25" value="${esc(S.ich || '')}" placeholder="z. B. Paul">` : leer ? '' : `<label for="nm">Name der Person, die du begleitest</label><input type="text" id="nm" maxlength="40" value="${esc(P.name || '')}">
      <button class="btn" id="nmOk">Speichern</button>`}
      ${hostSperre ? '<label>Sperre</label><p class="small">Dieser Bereich öffnet sich nur mit der Sperre von Lumen (Face ID, Touch ID oder eigener Code). Einstellen kannst du sie unter «Face ID und Code» bzw. «Touch ID und Code».</p>' : `<label>PIN für ${H ? 'diesen Bereich' : 'diese App'}</label><p class="small">${S.pin ? (H ? 'Der Bereich ist mit einer PIN geschützt und sperrt sich nach 2 Minuten wieder.' : 'Die App ist mit einer PIN geschützt.') : 'Schützt den Begleiter, falls jemand anderes dein Gerät in die Hand nimmt.'}</p>
      <input type="password" inputmode="numeric" id="pn" maxlength="8" placeholder="${S.pin ? 'Neue PIN' : '4 bis 8 Ziffern'}"><button class="btn" id="pnOk">${S.pin ? 'PIN ändern' : 'PIN festlegen'}</button>${S.pin && !H ? (S.personen.some(x => x.bc) ? '<p class="small" style="margin:8px 0 0">Die PIN bleibt nötig, solange hier ein Code für die Bildschirmzeit gemerkt ist.</p>' : '<button class="btn" id="pnWeg">PIN entfernen</button>') : ''}`}
      ${kind || leer ? '' : `<label>Einrichtung</label><p class="small"><span>${P.key ? 'Mit Lumen verbunden.' : 'Noch nicht verbunden.'}</span>${inB('person').length > 1 ? ` <span>Du begleitest ${inB('person').length} Personen.</span>` : ''}</p>${P.key ? '<a class="btn" href="#neu">Weitere Person begleiten</a>' + (S.personen.length > 1 ? `<button class="btn nein" id="wegP">${esc(name())} entfernen</button>` : '') : '<a class="btn pri" href="#einrichten">Einrichten</a>'}`}
      ${S.personen.length ? `<button class="btn nein" id="reset">${RESET}</button>${inB('kind').length && inB('person').length ? '<p class="small center" style="margin:8px 0 0">Das betrifft beide Bereiche: alle Personen und alle Kinder.</p>' : ''}` : ''}
     </div>${nurBegleiten ? `<div class="card"><div class="lbl">Dein eigener Schutz</div><p class="small">Du nutzt Lumen gerade nur zum Begleiten. Willst du Lumen auch für dich selbst einrichten, mit Filter und eigener Vertrauensperson?</p><button class="btn" id="schutzEin">Lumen für mich einrichten</button></div>` : ''}<p class="small center">${[tr(H ? 'Ich begleite' : 'Lumen Begleiter'), tr('ohne Server'), tr('Daten bleiben auf {a}', tr(GERAET))].join(' · ')}</p>`;
  if ($('spr')) $('spr').onchange = async () => {
    const v = $('spr').value; try { localStorage.setItem('lbSprache', v); } catch {}
    if (window.LumenSpeicher) await LumenSpeicher.schreiben('sprache', v).catch(() => {});
    location.reload();
  };
  if ($('nmOk')) $('nmOk').onclick = () => { P.name = $('nm').value.trim().slice(0, 40); save(); toast('Gespeichert'); };
  if ($('ich')) $('ich').onchange = () => { S.ich = $('ich').value.trim().slice(0, 25); save(); };
  if ($('schutzEin')) $('schutzEin').onclick = () => H.schutzEinrichten();
  if ($('zurWeb')) $('zurWeb').onclick = () => kopieren(verbindungen());
  if ($('pushOk')) $('pushOk').onclick = () => { S.ich = $('ich').value.trim().slice(0, 25); pushEinschalten($('pushBox')); };
  if (scrollZu === 'meldungen' && $('meldungenKarte')) setTimeout(() => $('meldungenKarte').scrollIntoView({ block: 'start' }), 50);
  if ($('wegP')) {
    let scharf = false;
    $('wegP').onclick = () => {
      if (!scharf) { scharf = true; $('wegP').textContent = 'Wirklich entfernen? Nochmals tippen'; return; }
      if (P.fern) S.fernWeg = [...(S.fernWeg || []), P.fern.i].slice(-20); // sonst fragt die App beim nächsten Öffnen wieder
      S.personen = S.personen.filter(x => x !== P); waehle(); save(); toast('Entfernt'); location.hash = 'heute';
    };
  }
  if ($('pnOk')) $('pnOk').onclick = async () => {
    const p = $('pn').value; if (!/^\d{4,8}$/.test(p)) { toast('Bitte 4 bis 8 Ziffern.'); return; }
    await pinSetzen(p); sessionStorage.setItem('lbOffen', '1'); toast('PIN festgelegt'); hilfe();
  };
  if ($('pnWeg')) $('pnWeg').onclick = () => { delete S.pin; delete S.schluessel; pinSchluessel = null; save(); toast('PIN entfernt'); hilfe(); };
  if ($('reset')) {
    let scharf = false;
    $('reset').onclick = () => {
      if (!scharf) { scharf = true; $('reset').textContent = 'Wirklich zurücksetzen? Nochmals tippen'; setTimeout(() => { scharf = false; if ($('reset')) $('reset').textContent = RESET; }, 5000); return; }
      S = { personen: [], pin: H ? S.pin : undefined }; pinSchluessel = null; waehle(); save(); toast('Zurückgesetzt'); location.hash = 'heute';
    };
  }
}

// ---------- Ablauf ----------
const NUR_IN = { berichte: 'person', bericht: 'person', ermutigen: 'person', meldungen: 'person', entfernen: 'person', hilferuf: 'person', kurs: 'person', neu: 'person', fern: 'person', fernfertig: 'person', code: 'person', regeln: 'kind', kind: 'kind', kindqr: 'kind' };
// Untere Leiste: Vertrauensperson mit Berichten und Ermutigen, Eltern mit Regeln
function tabLeiste() {
  const seite = (location.hash.slice(1) || 'heute').split('/')[0];
  const an = { bericht: 'berichte', kurs: 'hilfe', filme: 'hilfe', geraete: 'hilfe', kind: B === 'kind' && P.kind ? 'regeln' : 'heute', kindqr: 'regeln' }[seite] || (['berichte', 'ermutigen', 'regeln', 'hilfe'].includes(seite) ? seite : 'heute');
  document.querySelectorAll('.tab a').forEach(a => {
    const r = a.dataset.r; a.classList.toggle('on', r === an);
    a.classList.toggle('hidden', !S.personen.length ? !['heute', 'hilfe'].includes(r) : B === 'kind' ? ['berichte', 'ermutigen'].includes(r) : r === 'regeln');
  });
}
function zeige() {
  if (!entsperrt()) return sperrBild();
  const r = location.hash.slice(1) || 'heute';
  const [seite, arg] = r.split('/');
  const soll = NUR_IN[seite]; if (soll && soll !== B) bereich(soll); // z. B. Mitteilung geöffnet, während das Kind gewählt war
  if (!S.personen.includes(P) && inB(B).length && !['neu', 'einrichten', 'kind'].includes(seite)) bereich(B); // «Weitere Person» abgebrochen
  $('tab').classList.toggle('hidden', ['fern', 'fernfertig', 'fernzurueck', 'loeschantwort', 'hilferuf'].includes(seite)); tabLeiste(); // beim Verbinden nur ein Weg
  clearInterval(codeTimer); window.scrollTo(0, 0);
  ({ heute, berichte, ermutigen, hilfe: () => hilfe(arg), einrichten, fuerdich: fuerDich, entfernen, hilferuf: () => hilferuf(arg), meldungen, mlink, freigabelink: freigabeLinkHier, neu: () => einrichtenLeer(), fern, fernfertig: fernFertig, fernzurueck: fernZurueck, loeschantwort: loeschAntwort, code: () => { codeWahl = null; code(); }, kind: () => { kindForm = null; kind(arg); }, regeln, kindqr, kindcode, kurs: () => kurs(arg), filme: () => { filmAuf = null; filme(); }, geraete: () => { geraetAuf = null; geraete(); }, anfrage: () => anfrage(arg), bericht: () => bericht(arg) }[seite] || heute)();
}
window.addEventListener('hashchange', () => { eingang(); zeige(); });
eingang(); zeige();
if (H) {
  // Links, die Lumen hierher weitergibt (z. B. eine Anfrage, im Lumen-Browser geöffnet)
  H.onLink(t => linkOeffnen(t));
  // Eigene PIN: nach 2 Minuten ohne Benutzung oder im Hintergrund wieder zu
  if (!hostSperre) {
    const zu = () => { if (sessionStorage.getItem('lbOffen') === '1') { sessionStorage.removeItem('lbOffen'); zeige(); } };
    let weg = 0, ruhe = null; const neu = () => { clearTimeout(ruhe); ruhe = setTimeout(zu, 120000); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) weg = Date.now(); else if (weg && Date.now() - weg > 120000) zu(); });
    ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, neu, true)); neu();
  }
}
if (!H && window.LumenSpeicher) LumenSpeicher.schreiben('sprache', SPRACHE).catch(() => {}); // für Mitteilungen im Service Worker
const pushHolen = async () => { const a = await pushAnfragenHolen().catch(() => false), b = await pushBerichteHolen().catch(() => false), c = await pushAntraegeHolen().catch(() => false), d = await hilferufHolen().catch(() => false); return a || b || c || d; };
// Lumen-App am iPhone: Briefe holen (beim Öffnen, wenn eine Mitteilung kommt und alle 30 Sekunden, solange die Seite offen ist)
let briefLaeuft = false;
async function briefeHolen() {
  if (!ICLOUD || briefLaeuft || !entsperrt()) return;
  briefLaeuft = true;
  try {
    for (const x of S.personen) if (perBrief(x) && !x.fern.ok) await perBriefAntworten(x); // beim Annehmen war kein Internet da
    const r = await H.briefe() || {}, alt = new Set(S.gesehen || []), neu = (r.liste || []).filter(x => x && x.m && typeof x.r === 'string' && !alt.has(x.r));
    let ziel = '';
    if (neu.length) {
      await kennungenTeilen();
      const rang = z => (/^#hilferuf/.test(z) ? 3 : /^#(anfrage|entfernen)/.test(z) ? 2 : 1);
      for (const x of neu) { const z = (await LumenSpeicher.empfangen(x.m)).ziel; if (!ziel || rang(z) >= rang(ziel)) ziel = z; }
      S.gesehen = [...alt, ...neu.map(x => x.r)].slice(-1000); save();
      await pushHolen();
    }
    if (r.tipp) { // Mitteilung angetippt: gleich dorthin
      const ruf = S.personen.find(offenerRuf);
      if (ruf && !/^#hilferuf/.test(ziel)) { waehle(ruf.id); ziel = '#hilferuf'; }
      ziel = ziel || '#meldungen'; if (location.hash === ziel) zeige(); else location.hash = ziel;
    } else if (neu.length && /^#(heute|meldungen|berichte)?$/.test(location.hash || '#')) zeige();
  } catch {} finally { briefLaeuft = false; }
}
if (ICLOUD) {
  H.onBrief(briefeHolen);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) briefeHolen(); });
  setInterval(() => { if (!document.hidden) briefeHolen(); }, 30000);
  briefeHolen();
}
if (!H) pushHolen().then(neu => { if (neu || /^#anfrage\//.test(location.hash)) zeige(); });
if (!H && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('message', e => {
    if (!e.data || !e.data.meldung) return;
    pushHolen().then(neu => { if (neu || /^#(heute|meldungen)?$/.test(location.hash || '#')) zeige(); });
  });
}
kennungenTeilen().catch(() => {});
})();
