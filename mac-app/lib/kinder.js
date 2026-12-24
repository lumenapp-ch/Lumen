// Handy eines Kindes (Android; am iPhone macht dasselbe iphone-app/Lumen/Kinder.swift).
// Die Eltern legen in «Ich begleite» auf ihrem Gerät ein Kind an und zeigen einen QR-Code. Das Handy des Kindes scannt ihn
// und bekommt damit den Schutz nach Alter und den Schlüssel der Eltern. Kein Server, kein Konto, keine Meldungen von selbst:
// Die Eltern sehen nur, was das Kind mit «Eltern fragen» selbst schickt.
// Das Profil liegt in den geschützten Einstellungen (s.kind), die Schlüssel der Eltern nur beim Wächter (freigabe.key, eine Zeile je Elternteil).
const dienste = require('./dienste');
const totp = require('./totp');
const begleiter = require('./begleiter');
const { personKennung } = require('./meldung');

const ALTER = [9, 12, 15, 16], GILT = 600, STUNDE = 3600000, MAX_ELTERN = 6;
const uhrzeit = x => (/^([01]\d|2[0-3]):[0-5]\d$/.test(x || '') ? x : '');
const sauber = (x, n) => String(typeof x === 'string' ? x : '').replace(/[<>\u0000-\u001f\u007f-\u009f]/g, '').trim().slice(0, n);
const domain = d => {
  d = String(d || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^\*\./, '').replace(/^www\./, '').replace(/[/:?#].*$/, '');
  return /^[a-z0-9.-]+\.[a-z0-9-]+$/.test(d) ? d : '';
};
const seitenListe = (l, n = 200) => [...new Set((Array.isArray(l) ? l : []).map(domain).filter(Boolean))].slice(0, n);
/** QR-Code der Eltern (begleiter/app.js, kindqr). Ergebnis: { fehler } oder { key, id, eltern, name, alter, nur, sm, yt, ab, bis, seiten } */
function lesen(text, jetzt = Date.now()) {
  const falsch = { fehler: 'falsch' };
  const m = String(text || '').length < 4000 && String(text).startsWith(begleiter.BASE + 'begleiter/') && /#i=([A-Za-z0-9_-]+)$/.exec(String(text));
  const o = m && begleiter.dec(m[1]);
  if (!o || typeof o !== 'object' || o.v !== 1 || typeof o.k !== 'string' || typeof o.t !== 'number' || !o.r || typeof o.r !== 'object') return falsch;
  let key = null; try { key = totp.fromBase32(o.k); } catch { return falsch; }
  if (key.length !== 20) return falsch;
  const her = jetzt / 1000 - o.t; if (!(her < GILT && her > -120)) return { fehler: 'abgelaufen' };
  const an = x => o.r[x] === 1, alter = parseInt(o.a, 10);
  return { key: key.toString('hex'), id: personKennung(key), eltern: sauber(o.e, 25), name: sauber(o.n, 25), alter: ALTER.includes(alter) ? alter : 12,
    nur: an('nur'), sm: an('sm'), yt: an('yt'), ab: uhrzeit(o.r.ab), bis: uhrzeit(o.r.bis) || '06:00', seiten: seitenListe(o.r.s, 60) };
}
const REGELN = ['alter', 'nur', 'sm', 'yt', 'ab', 'bis', 'seiten'];
const elternteil = (c, jetzt) => ({ id: c.id, name: c.eltern, seit: jetzt });
function profilAus(c, jetzt = Date.now()) {
  return { name: c.name, seit: jetzt, eltern: [elternteil(c, jetzt)], ...Object.fromEntries(REGELN.map(k => [k, c[k]])), frei: [], apps: [] };
}
/** Neue Regeln von einem schon bekannten Elternteil */
const erneuern = (p, c) => ({ ...p, name: c.name || p.name, ...Object.fromEntries(REGELN.map(k => [k, c[k]])) });

// ---- Seiten ----
/** www. und die Handy-Fassung einer Seite zählen als dieselbe Seite (de.m.wikipedia.org = de.wikipedia.org) */
function kern(host) {
  let h = String(host || '').toLowerCase();
  for (const v of ['www.', 'm.', 'mobile.']) if (h.startsWith(v) && h.slice(v.length).includes('.')) h = h.slice(v.length);
  return h.replace('.m.', '.');
}
const passt = (host, liste) => { const h = kern(host); return liste.some(x => { const k = kern(x); return h === k || h.endsWith('.' + k); }); };
const hostVon = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.hostname : ''; } catch { return ''; } };
const freiJetzt = (p, jetzt = Date.now()) => (p.frei || []).filter(f => !f.bis || f.bis > jetzt);
/** Von den Eltern auf Anfrage geöffnet: hebt eine Sperre auf, Bilder und Videos prüft Lumen dort weiter */
const offeneHosts = (p, jetzt) => freiJetzt(p, jetzt).map(f => f.host);
const geoeffnet = (p, host, jetzt) => passt(host, offeneHosts(p, jetzt));
const textFrei = (p, host, jetzt) => passt(host, freiJetzt(p, jetzt).filter(f => f.text).map(f => f.host));
const immerOffen = p => [...new Set([...(p.seiten || []), ...(p.frei || []).filter(f => !f.bis).map(f => f.host)])];
/** «Nur erlaubte Seiten»: Muss das Kind diese Seite zuerst anfragen? (Hilfsangebote und die Lumen-Seite nimmt main.js aus) */
const istNoch = (p, url, jetzt) => { const h = hostVon(url); return !!(p.nur && h && !passt(h, p.seiten || []) && !geoeffnet(p, h, jetzt)); };
/** Rückmeldungen an Lumen schreiben die Eltern (Datenschutz): das Formular auf der Lumen-Website bleibt beim Kind zu */
const rueckmeldeSeite = url => { try { const u = new URL(url); return u.hostname === new URL(begleiter.BASE).hostname && /\/rueckmeldung[^/]*\/?$/i.test(u.pathname); } catch { return false; } };
/** Alle Adressen eines Dienstes unter einer (youtu.be = youtube.com) */
const YOUTUBE = ['youtube.com', 'youtu.be'];
function ziel(host) {
  if (passt(host, YOUTUBE)) return 'youtube.com';
  const d = dienste.finde(kern(host)); return d && SOZIAL.includes(d.id) ? d.hosts[0] : kern(host);
}
function oeffnen(p, host, immer, text, jetzt = Date.now()) {
  const frei = (p.frei || []).filter(f => !(f.bis && f.bis < jetzt) && !(f.host === host && (immer || f.bis)));
  return { ...p, frei: [...frei, { host, bis: immer ? 0 : jetzt + STUNDE, text: !!text }].slice(-300) };
}

// ---- Dienste und Apps ----
const SOZIAL = ['instagram', 'facebook', 'x', 'threads', 'reddit', 'tiktok', 'snapchat'];
const SOZIAL_APPS = ['com.instagram.android', 'com.instagram.lite', 'com.instagram.barcelona', 'com.facebook.katana', 'com.facebook.lite', 'com.twitter.android', 'com.twitter.android.lite',
  'com.reddit.frontpage', 'com.zhiliaoapp.musically', 'com.zhiliaoapp.musically.go', 'com.ss.android.ugc.trill', 'com.snapchat.android'];
const YOUTUBE_APPS = ['com.google.android.youtube', 'com.google.android.youtube.tv'];
/** Von den Eltern geöffnete Dienste laufen mit Schutz statt gesperrt. Reels und Shorts bleiben bei Kindern immer zu, wie am iPhone (Dienste.kurzImmerZu). */
function dienstRegeln(p, regeln, jetzt) {
  const r = { ...(regeln || {}), [dienste.KURZ]: 'zu' };
  for (const h of offeneHosts(p, jetzt)) {
    if (passt(h, YOUTUBE)) { for (const y of YOUTUBE) delete r[y]; continue; }
    const d = dienste.finde(h); if (d && SOZIAL.includes(d.id)) r[d.id] = 'schutz';
  }
  return r;
}
/** Schutz nach dem Profil. Bilder, Videos und Texte prüft Lumen bei Kindern immer und streng. */
function einstellungen(p) {
  const regeln = {};
  if (p.sm) for (const d of SOZIAL) regeln[d] = 'zu';
  if (p.yt) for (const y of YOUTUBE) regeln[y] = 'zu';
  return {
    enabled: true, blockDomains: true, blockKeywords: true, safeSearch: true, imageFilter: true, bildschirmPruefung: true, videoFilter: true, textFilter: true,
    systemWide: true, vpnSperren: true, fremdeBrowserSperren: true, youtubeRuhig: true, strictness: 'strict',
    allowlist: [], appAusnahmen: [], // dort wäre der Filter ganz aus
    shopMode: p.alter >= 16, focusGuard: p.alter >= 15,
    modus: 'glaube', // ohne Tageszähler, Notfall-Knopf und Plan «Freiheit»
    riskLearning: false, reportEmail: '', messenger: [], eveningFrom: p.ab, eveningTo: p.bis,
    dienstRegeln: dienste.regelnSaeubern(regeln),
    appBilderAn: !!p.bilderAn, appBilderApps: p.bilder || [], // Bilder in gewählten Apps prüfen, nur Fassung von der Website
    blockedApps: [...new Set([...(p.sm ? SOZIAL_APPS : []), ...(p.yt ? YOUTUBE_APPS : []), ...(p.apps || [])])]
  };
}
/** Bereiche, die beim Kind nicht erscheinen: Kurse und Hilfen für Erwachsene, Begleiten, Abgleich, Mail */
function versteckt(p) {
  const v = ['programm', 'kurs', 'wochenbericht', 'warum', 'verstehen', 'saeule', 'haus', 'routinen', 'fern', 'begleiten', 'haushalt', 'mail', 'abgleich', 'rueckmeldung', 'statistik', 'hilfe', 'whatsapp', 'telegram', 'threema', 'zoom', 'zuhause', 'sicherung'];
  if (p.alter < 16) v.push('beichte');
  if (p.nur) v.push('nachschlagen', 'nachrichten'); // Lexikon und Nachrichten kämen sonst an der Liste vorbei
  return v;
}
/** Änderungen der Eltern direkt auf dem Handy des Kindes */
function aendern(p, a) {
  const n = { ...p };
  for (const k of ['nur', 'sm', 'yt']) if (k in a) n[k] = !!a[k];
  if ('ab' in a) n.ab = uhrzeit(a.ab);
  if ('bis' in a) n.bis = uhrzeit(a.bis) || '06:00';
  if (Array.isArray(a.seiten)) { n.seiten = seitenListe(a.seiten); n.frei = (n.frei || []).filter(f => f.bis); }
  const apps = l => [...new Set(l.map(String).filter(x => /^[A-Za-z][\w.]{2,150}$/.test(x)))].slice(0, 300);
  if (Array.isArray(a.apps)) n.apps = apps(a.apps);
  if ('bilderAn' in a) n.bilderAn = !!a.bilderAn;
  if (Array.isArray(a.bilder)) n.bilder = apps(a.bilder);
  return n;
}
// Art der Sperre in Worten, für die Eltern (deutsch, der Begleiter übersetzt)
const GRUND = { noch: '', text: 'Unpassender Text', eigene: 'Eigene Sperrliste', dienst: 'Gesperrter Dienst', dienstzu: 'Gesperrter Dienst' };
/** Was mit «Eltern fragen» verschickt wird. Ohne Suchwörter und ohne Zugangsdaten. */
function anfrage(p, q, url, art, grund) {
  let u = q.ziel; try { const x = new URL(url); u = x.origin + x.pathname; } catch {}
  return { a: q.a, z: q.ziel, u: u.slice(0, 120), k: art in GRUND ? GRUND[art] : 'Unpassende Seite', g: sauber(grund, 200), n: p.name, t: q.at, kd: 1, p: p.eltern.map(e => e.id) };
}

module.exports = { lesen, profilAus, erneuern, elternteil, kern, passt, offeneHosts, geoeffnet, textFrei, immerOffen, istNoch, rueckmeldeSeite, ziel, oeffnen, dienstRegeln, einstellungen, versteckt, aendern, anfrage, MAX_ELTERN, SOZIAL, SOZIAL_APPS };
