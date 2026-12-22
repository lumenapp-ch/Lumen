// Eigener Passwortspeicher: Passwörter werden verschlüsselt (am Mac mit lib/tresor.js, unter Windows mit safeStorage/DPAPI).
// Die Datei enthält nie ein Passwort im Klartext. Fremde Seiten bekommen nur Passwörter ihrer eigenen Adresse.
const fs = require('fs');
const sicher = require('./sicher-schreiben');
const path = require('path');
const crypto = require('crypto');
const { baseDomain } = require('./hauptadresse');
const PD = require('./passwort-doppelt');

function hostOf(url) { try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.hostname.toLowerCase().replace(/^www\./, '') : ''; } catch { return ''; } }

function create(dir, safeStorage) {
  const file = path.join(dir, 'passwoerter.json');
  let db = null;
  const load = () => {
    if (db) return db;
    try { db = sicher.lesenStreng(file); } catch { db = {}; }
    if (!db || typeof db !== 'object') db = {};
    if (!Array.isArray(db.items)) db.items = [];
    if (!Array.isArray(db.never)) db.never = [];
    const n = vereinen().n; // bestehende Doppelte gleich beim ersten Öffnen zusammenführen
    if (n) { db.vereint = (db.vereint || 0) + n; save(); }
    return db;
  };
  const save = () => { try { sicher.schreiben(file, JSON.stringify(db), 0o600); } catch {} };
  const enc = pw => safeStorage.encryptString(String(pw)).toString('base64');
  const dec = b => { try { return safeStorage.decryptString(Buffer.from(b, 'base64')); } catch { return null; } };
  const pub = i => ({ id: i.id, host: i.host, user: i.user, notiz: i.notiz || '', t: i.t, u: i.u || i.t, ...(i.alt && i.alt.length ? { frueher: i.alt.map(a => a.t) } : {}) });
  // Eintrag im Klartext (nur im Speicher); null, wenn sich etwas darin nicht entschlüsseln lässt
  const klar = i => {
    const pw = dec(i.pw), alt = (i.alt || []).map(a => ({ pw: dec(a.pw), t: a.t }));
    if (pw == null || alt.some(a => a.pw == null)) return null;
    const { alt: _weg, ...rest } = i; return { ...rest, pw, ...(alt.length ? { alt } : {}) };
  };
  const zu = i => ({ ...i, pw: enc(i.pw), ...(i.alt ? { alt: i.alt.map(a => ({ pw: enc(a.pw), t: a.t })) } : {}) });
  // Einträge umbauen: fn bekommt die lesbaren Einträge im Klartext. Was sich nicht entschlüsseln lässt, bleibt unberührt.
  function umbauen(fn) {
    if (!api.available()) return { n: 0, zu: {} };
    const vorher = new Map(), offen = [], rest = [];
    for (const i of db.items) { const k = klar(i); if (k) { offen.push(k); vorher.set(k, i); } else rest.push(i); }
    const r = fn(offen);
    db.items = [...r.items.map(k => vorher.get(k) || zu(k)), ...rest];
    return r;
  }
  // Nicht mehr entschlüsselbarer Eintrag bekommt ein neues Passwort: was darin noch lesbar ist, bleibt
  const retten = (i, pw) => { const alt = (i.alt || []).filter(a => dec(a.pw) != null); if (dec(i.pw) == null) i.pw = enc(pw); if (alt.length) i.alt = alt; else delete i.alt; };
  const vereinen = () => umbauen(l => PD.zusammenfuehren(l, baseDomain));
  // Den Eintrag id ändern, danach Doppelte zusammenführen. Gibt den Eintrag zurück, in dem er jetzt steht.
  function aendern(id, fn) {
    const r = umbauen(l => PD.zusammenfuehren(l.map(i => i.id === id ? fn(i) : i), baseDomain));
    save(); const i = db.items.find(x => x.id === (r.zu[id] || id)); return i ? pub(i) : null;
  }
  const api = {
    available: () => { try { return safeStorage.isEncryptionAvailable(); } catch { return false; } },
    list: () => load().items.map(pub).sort((a, b) => a.host.localeCompare(b.host) || a.user.localeCompare(b.user)),
    forHost(host) { return PD.passend(load().items, host, baseDomain).map(i => ({ id: i.id, user: i.user })); },
    get(id) { const i = load().items.find(x => x.id === id); return i ? dec(i.pw) : null; },
    getForHost(id, host) { const i = load().items.find(x => x.id === id); return i && baseDomain(i.host) === baseDomain(host) ? dec(i.pw) : null; },
    state(host, user, pw) {
      const d = load(), b = baseDomain(host);
      if (d.never.includes(b)) return 'never';
      const i = PD.finden(d.items, host, user, baseDomain);
      // Ohne Benutzername (nicht erkannt), aber das Passwort ist für diese Seite schon gespeichert
      if (!i) return !PD.name(user) && d.items.some(x => baseDomain(x.host) === b && dec(x.pw) === pw) ? 'same' : 'new';
      return dec(i.pw) === pw ? 'same' : 'changed';
    },
    put({ host, user, pw, notiz }) {
      host = String(host || '').toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
      user = String(user || '').slice(0, 200); pw = String(pw || '');
      if (!host || !pw || pw.length > 1000 || !api.available()) return null;
      const d = load(), b = baseDomain(host), now = Date.now();
      const da = PD.finden(d.items, host, user, baseDomain);
      d.never = d.never.filter(n => n !== b);
      notiz = notiz == null ? null : String(notiz).slice(0, PD.NOTIZ_MAX);
      if (da && !klar(da)) retten(da, pw);
      if (da) return aendern(da.id, i => ({ ...PD.mitPasswort(i, pw, now), ...(notiz != null ? { notiz } : {}) }));
      const i = { id: crypto.randomBytes(6).toString('hex'), host, user, pw: enc(pw), notiz: notiz || '', t: now };
      d.items.push(i); return aendern(i.id, x => x);
    },
    edit(id, { user, pw, notiz, host }) {
      const i = load().items.find(x => x.id === id); if (!i || !api.available()) return null;
      const neu = {};
      if (user != null) neu.user = String(user).slice(0, 200);
      if (host) neu.host = String(host).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
      if (notiz != null) neu.notiz = String(notiz).slice(0, PD.NOTIZ_MAX);
      const now = Date.now();
      if (!klar(i)) { if (!pw) { Object.assign(i, neu, { u: now }); save(); return pub(i); } retten(i, pw); }
      return aendern(id, x => ({ ...(pw ? PD.mitPasswort(x, String(pw), now) : x), ...neu, u: now }));
    },
    // Früheres Passwort eines Eintrags (nr wie in «frueher» der Liste)
    getFrueher(id, nr) { const i = load().items.find(x => x.id === id), a = i && (i.alt || [])[nr]; return a ? dec(a.pw) : null; },
    // Wie viele Doppelte beim Öffnen zusammengeführt wurden (einmal melden)
    vereint() { const n = load().vereint || 0; if (n) { delete db.vereint; save(); } return n; },
    // IDs der Anmeldungen, deren Passwort auch bei einer anderen Anmeldung steht (nur Vergleich im Speicher)
    mehrfach() {
      const nach = new Map();
      for (const i of load().items) { const pw = dec(i.pw); if (pw == null) continue; const h = crypto.createHash('sha256').update(pw).digest('hex'); nach.set(h, (nach.get(h) || []).concat(i.id)); }
      return [...nach.values()].filter(v => v.length > 1).flat();
    },
    remove(id) { const d = load(); d.items = d.items.filter(x => x.id !== id); save(); return true; },
    never(host) { const d = load(), b = baseDomain(host); if (!d.never.includes(b)) d.never.push(b); save(); return true; },
    // CSV im Format der App «Passwörter» von Apple (Title,URL,Username,Password,Notes,OTPAuth): nur auf ausdrücklichen Wunsch, zum Import dort
    exportCsv() {
      const q = v => { v = String(v == null ? '' : v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      const zeilen = ['Title,URL,Username,Password,Notes,OTPAuth'];
      let n = 0;
      for (const i of load().items) { const pw = dec(i.pw); if (pw == null) continue; zeilen.push([i.host, 'https://' + i.host + '/', i.user, pw, i.notiz || '', ''].map(q).join(',')); n++; }
      return { csv: zeilen.join('\n') + '\n', n };
    },
    importCsv(text) {
      const rows = parseCsv(String(text || ''));
      if (rows.length < 2) return { ok: false, n: 0 };
      const h = rows[0].map(x => x.trim().toLowerCase());
      const col = (...names) => h.findIndex(x => names.includes(x));
      const cU = col('url', 'website', 'login_uri'), cN = col('username', 'login_username', 'benutzername'), cP = col('password', 'login_password', 'passwort'),
        cT = col('notes', 'note', 'notizen'), cTi = col('title', 'name');
      if (cP < 0 || (cU < 0 && cTi < 0)) return { ok: false, n: 0, error: 'Unbekanntes Format' };
      const d = load(), zeilen = [];
      if (!api.available()) return { ok: false, n: 0 };
      for (const r of rows.slice(1)) {
        const url = (cU >= 0 && r[cU]) || (cTi >= 0 && r[cTi]) || '';
        const host = hostOf(/^https?:/.test(url) ? url : 'https://' + url) || '';
        if (!host || !r[cP] || r[cP].length > 1000) continue;
        zeilen.push({ host, user: String((cN >= 0 && r[cN]) || '').slice(0, 200), pw: r[cP], notiz: String((cT >= 0 && r[cT]) || '').slice(0, PD.NOTIZ_MAX) });
      }
      const doppelt = umbauen(l => PD.importieren(l, zeilen, baseDomain, () => crypto.randomBytes(6).toString('hex'), Date.now())).n;
      const seiten = new Set(zeilen.map(z => baseDomain(z.host))); d.never = d.never.filter(n => !seiten.has(n));
      save(); return { ok: true, n: zeilen.length, doppelt };
    }
  };
  return api;
}
function parseCsv(t) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x !== ''));
}
function generate() {
  const a = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const part = () => Array.from(crypto.randomBytes(6), b => a[b % a.length]).join('');
  return [part(), part(), part()].join('-');
}
// Benutzername nur angedeutet («lu…@example.com»): für Knöpfe in Webseiten, die den ganzen Namen nicht lesen sollen (Android)
function angedeutet(user) {
  const t = String(user || ''), i = t.lastIndexOf('@'); if (!t) return '';
  return i > 0 ? t.slice(0, Math.min(2, i)) + '…' + t.slice(i) : t.slice(0, 2) + '…';
}
module.exports = { create, baseDomain, hostOf, generate, parseCsv, angedeutet };
