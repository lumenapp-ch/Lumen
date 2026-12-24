// Abgleich zwischen Geräten (ab 1.82): pro Bereich eine verschlüsselte Datei in einem Cloud-Ordner (iCloud Drive).
// Kein eigener Server. Der Tresor-Schlüssel ist zufällig (32 Byte) und liegt in der Cloud nur verpackt mit dem
// Abgleich-Satz der Person (lib/schluessel.js + AES-256-GCM). Jede Bereichsdatei ist mit dem Tresor-Schlüssel verschlüsselt
// (AES-256-GCM, Bereich und Tresor-ID als zusätzliche Daten, damit Dateien nicht vertauscht werden können).
// Zusammenführen: Drei-Wege-Vergleich je Eintrag mit dem Stand des letzten Abgleichs (nur HMAC-Prüfwerte lokal),
// so gehen Löschungen und Änderungen auf beiden Seiten richtig durch. Gleichzeitige Änderung: neuere gewinnt.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const schluessel = require('./schluessel');

const ENDUNG = '.lumen';
const BEREICHE = ['tagebuch', 'notizen', 'passwoerter', 'aufgaben', 'kalender', 'haushalt', 'kontakte', 'lesezeichen', 'spaeterlesen', 'webapps', 'profil', 'darstellung', 'dateitresor', 'verlauf', 'mail', 'schutz'];

const b64 = b => Buffer.from(b).toString('base64');
const unb64 = s => Buffer.from(String(s || ''), 'base64');

function aesZu(key, klartext, aad) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
  if (aad) c.setAAD(Buffer.from(aad));
  const data = Buffer.concat([c.update(klartext), c.final()]);
  return { iv: b64(iv), tag: b64(c.getAuthTag()), data: b64(data) };
}
function aesAuf(key, f, aad) {
  const dc = crypto.createDecipheriv('aes-256-gcm', key, unb64(f.iv));
  if (aad) dc.setAAD(Buffer.from(aad));
  dc.setAuthTag(unb64(f.tag));
  return Buffer.concat([dc.update(unb64(f.data)), dc.final()]);
}

// ---- Tresor: zufälliger Schlüssel, mit dem Abgleich-Satz verpackt ----
const satzSchluessel = (satz, salt, kdf) => schluessel.ableiten(String(satz).normalize('NFC'), salt, kdf);
function tresorNeu(satz) {
  const key = crypto.randomBytes(32), salt = crypto.randomBytes(16), id = crypto.randomBytes(9).toString('base64url');
  return { key, meta: tresorVerpacken(key, id, satz, salt) };
}
function tresorVerpacken(key, id, satz, salt = crypto.randomBytes(16)) {
  return { lumen: 'tresor', v: 3, id, salt: b64(salt), kdf: { ...schluessel.KDF }, ...aesZu(satzSchluessel(satz, salt, schluessel.KDF), key, 'lumen-tresor:' + id), t: Date.now() };
}
function tresorOeffnen(meta, satz) {
  if (!meta || meta.lumen !== 'tresor' || !meta.id) throw new Error('kein Tresor');
  const auf = s => aesAuf(satzSchluessel(s, unb64(meta.salt), meta.kdf), meta, 'lumen-tresor:' + meta.id);
  let key;
  try { key = auf(satz); }
  catch (e) { const c = codeForm(satz); if (!c || c === satz) throw e; key = auf(c); } // Ersatz-Code klein, ohne Striche oder mit O statt 0 getippt
  if (key.length !== 32) throw new Error('Schlüssel ungültig');
  return key;
}

// ---- Ersatz-Code: Lumen denkt sich den Abgleich-Satz selbst aus ----
// 24 Zeichen zu je 5 Bit (120 Bit Zufall), ohne I, L, O und U.
// Mit dem Tresor-Schlüssel verschlüsselt steht er auch in tresor.json («ersatz»), damit ihn jedes verbundene Gerät wieder
// zeigen kann. Das verrät nichts Neues: Wer diesen Schlüssel hat, kann die Inhalte ohnehin schon lesen.
// Ein selbst gewählter Satz (vor dem Ersatz-Code) wird nie so abgelegt.
const CODE_ZEICHEN = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const inGruppen = s => s.match(/.{4}/g).join('-');
function codeNeu() {
  for (;;) { const c = [...crypto.randomBytes(24)].map(b => CODE_ZEICHEN[b & 31]).join(''); if (/[A-Z]/.test(c)) return inGruppen(c); }
}
function codeForm(text) {
  const c = String(text || '').toUpperCase().replace(/[\s\u2010-\u2015-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return c.length === 24 && [...c].every(z => CODE_ZEICHEN.includes(z)) ? inGruppen(c) : null;
}
function tresorMitCode(key, id, code) { return { ...tresorVerpacken(key, id, code), ersatz: aesZu(key, code, 'lumen-ersatz:' + id) }; }
function tresorNeuMitCode() {
  const key = crypto.randomBytes(32), id = crypto.randomBytes(9).toString('base64url'), code = codeNeu();
  return { key, code, meta: tresorMitCode(key, id, code) };
}
// Der Ersatz-Code, wenn er hinterlegt ist und den Tresor wirklich öffnet, sonst null
function codeLesen(key, meta) {
  try {
    const code = aesAuf(key, meta.ersatz, 'lumen-ersatz:' + meta.id).toString('utf8');
    return codeForm(code) === code && tresorOeffnen(meta, code).equals(key) ? code : null;
  } catch { return null; }
}

// Tresor von früher (scrypt) mit demselben Ersatz-Code neu verpacken, damit ihn auch das iPhone öffnen kann; sonst null.
// Ein selbst gewählter Satz ist nirgends gespeichert und bleibt darum, wie er ist: Das iPhone verbindet sich dann per QR-Code.
function tresorErneuern(key, meta) {
  if (!meta || schluessel.istNeu(meta.kdf)) return null;
  const code = codeLesen(key, meta);
  return code ? tresorMitCode(key, meta.id, code) : null;
}

// ---- Neu anfangen: den bisherigen Abgleich beiseitelegen (Unterordner «Alt …»), nichts wird gelöscht ----
function beiseitelegen(ordner, jetzt = new Date()) {
  const z = n => String(n).padStart(2, '0');
  const ziel = path.join(ordner, `Alt ${jetzt.getFullYear()}-${z(jetzt.getMonth() + 1)}-${z(jetzt.getDate())} ${z(jetzt.getHours())}-${z(jetzt.getMinutes())}-${z(jetzt.getSeconds())}`);
  const liste = fs.readdirSync(ordner).filter(n => !/^Alt \d/.test(n) && (/\.lumen(\.icloud)?$/.test(n) || /^\.?tresor( \d+)?\.json(\.icloud)?$/.test(n) || /^\.?koppeln-/.test(n) || n === 'dateitresor'));
  // Der Tresor zuletzt: bricht das Verschieben ab, bleibt der alte Abgleich erkennbar und «Neu anfangen» geht nochmals
  liste.sort((a, b) => /tresor.*\.json/.test(a) - /tresor.*\.json/.test(b));
  fs.mkdirSync(ziel, { recursive: true });
  for (const n of liste) fs.renameSync(path.join(ordner, n), path.join(ziel, n));
  return ziel;
}

// ---- Koppeln per QR-Code (2.22): ein weiteres Gerät verbinden, ohne den Abgleich-Satz einzutippen ----
// Der Code enthält nur ein Einmal-Geheimnis (128 Bit). Der Tresor-Schlüssel liegt damit verpackt (HKDF-SHA256 + AES-256-GCM)
// als koppeln-<kid>.json im Abgleich-Ordner, höchstens 10 Minuten lang. Wer nur den Code fotografiert, kommt ohne Zugang
// zum iCloud der Person nicht an die Datei; wer nur iCloud hat, nicht an das Geheimnis.
const KOPPELN_MS = 10 * 60 * 1000;
const KOPPELN_RE = /^lumen-koppeln:1:([A-Za-z0-9_-]{6,40}):([A-Za-z0-9_-]{8}):([A-Za-z0-9_-]{22})$/;
const koppelnName = kid => 'koppeln-' + kid + '.json';
function koppelnSchluessel(geheim, kid, tresorId) {
  return Buffer.from(crypto.hkdfSync('sha256', geheim, Buffer.from(kid), Buffer.from('lumen-koppeln:' + tresorId), 32));
}
function kopplungNeu(key, tresorId, jetzt = Date.now()) {
  const kid = crypto.randomBytes(6).toString('base64url'), geheim = crypto.randomBytes(16);
  const datei = { lumen: 'koppeln', v: 1, tresor: tresorId, kid, bis: jetzt + KOPPELN_MS, ...aesZu(koppelnSchluessel(geheim, kid, tresorId), key, 'lumen-koppeln:' + tresorId + ':' + kid) };
  return { kid, bis: datei.bis, name: koppelnName(kid), datei, text: 'lumen-koppeln:1:' + tresorId + ':' + kid + ':' + geheim.toString('base64url') };
}
function kopplungLesen(text) {
  const m = KOPPELN_RE.exec(String(text || '').trim());
  return m ? { tresor: m[1], kid: m[2], geheim: Buffer.from(m[3], 'base64url') } : null;
}
function kopplungOeffnen(code, datei, jetzt = Date.now()) {
  if (!code || !datei || datei.lumen !== 'koppeln' || datei.kid !== code.kid || datei.tresor !== code.tresor) throw new Error('falscher Code');
  if (!(+datei.bis > jetzt)) { const e = new Error('abgelaufen'); e.code = 'ABGELAUFEN'; throw e; }
  const key = aesAuf(koppelnSchluessel(code.geheim, code.kid, code.tresor), datei, 'lumen-koppeln:' + code.tresor + ':' + code.kid);
  if (key.length !== 32) throw new Error('Schlüssel ungültig');
  return key;
}
// Abgelaufene Kopplungsdateien (auch von anderen Geräten) wegräumen
function kopplungenAufraeumen(ordner, jetzt = Date.now()) {
  let n = 0;
  for (const f of (() => { try { return fs.readdirSync(ordner); } catch { return []; } })()) {
    if (!/^koppeln-[A-Za-z0-9_-]{8}\.json$/.test(f)) continue;
    let bis = 0; try { bis = +JSON.parse(fs.readFileSync(path.join(ordner, f), 'utf8')).bis || 0; } catch {}
    if (bis < jetzt) { try { fs.unlinkSync(path.join(ordner, f)); n++; } catch {} }
  }
  return n;
}

// ---- Verlauf und Mail-Konten (2.22): gleiche Form auf Mac und iPhone ----
const VERLAUF_TAGE = 90, VERLAUF_MAX = 8000;
function verlaufSauber(liste, jetzt = Date.now()) {
  const cut = jetzt - VERLAUF_TAGE * 86400000;
  return (Array.isArray(liste) ? liste : []).filter(h => h && typeof h.u === 'string' && /^https?:\/\/[^\s]{1,4000}$/i.test(h.u) && +h.t > cut)
    .map(h => ({ u: h.u, ti: String(h.ti || '').slice(0, 300), t: +h.t })).sort((a, b) => a.t - b.t).slice(-VERLAUF_MAX);
}
const MAIL_HOST = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i;
// Ein Mail-Konto in der Form, die beide Geräte gleich schreiben (Passwort im Klartext nur innerhalb der verschlüsselten Datei)
function mailKontoSauber(k) {
  if (!k || typeof k.user !== 'string' || !k.user.includes('@') || typeof k.pass !== 'string' || !k.pass) return null;
  const host = h => typeof h === 'string' && h.length <= 253 && MAIL_HOST.test(h) ? h : '';
  const port = (p, d) => Number.isInteger(+p) && +p > 0 && +p < 65536 ? +p : d;
  const o = { id: /^[A-Za-z0-9_-]{1,40}$/.test(k.id) ? k.id : 'k' + k.user.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30),
    user: k.user.trim().slice(0, 200), name: String(k.name || '').slice(0, 80), imapHost: host(k.imapHost), imapPort: port(k.imapPort, 993), smtpHost: host(k.smtpHost), smtpPort: port(k.smtpPort, 587), pass: k.pass.slice(0, 1000) };
  if (typeof k.imapUser === 'string' && k.imapUser && k.imapUser !== o.user) o.imapUser = k.imapUser.slice(0, 200);
  if (typeof k.farbe === 'string' && /^[a-z]{1,20}$/.test(k.farbe)) o.farbe = k.farbe;
  if (typeof k.sym === 'string' && /^[a-z]{1,20}$/.test(k.sym)) o.sym = k.sym;
  if (typeof k.titel === 'string' && k.titel.trim()) o.titel = k.titel.slice(0, 40);
  if (Array.isArray(k.aliase) && k.aliase.length) o.aliase = k.aliase.filter(x => typeof x === 'string' && x.includes('@')).map(x => x.toLowerCase().slice(0, 200)).slice(0, 20);
  return o;
}
function zusammenVerlauf(key, l, f, b, fernZuerst) {
  const r = dreiWege(key, l.liste, f.liste, b, x => x && typeof x.u === 'string' ? x.t + '|' + x.u : null, { fernZuerst });
  return { obj: { liste: verlaufSauber(r.liste) }, basis: r.basis };
}
function zusammenMail(key, l, f, b, fernZuerst) {
  const r = dreiWege(key, l.konten, f.konten, b, x => x && typeof x.user === 'string' ? x.user.toLowerCase() : null, { fernZuerst });
  return { obj: { konten: r.liste.map(mailKontoSauber).filter(Boolean).slice(0, 20) }, basis: r.basis };
}

// ---- Bereichsdateien ----
function verschluesseln(key, tresorId, bereich, obj) {
  const z = aesZu(key, Buffer.from(JSON.stringify(obj)), 'lumen-abgleich:' + tresorId + ':' + bereich);
  return JSON.stringify({ lumen: 'abgleich', v: 2, tresor: tresorId, bereich, ...z });
}
function entschluesseln(key, tresorId, bereich, text) {
  const f = JSON.parse(text);
  if (!f || f.lumen !== 'abgleich' || f.bereich !== bereich) throw new Error('falsche Datei');
  if (f.tresor !== tresorId) { const e = new Error('anderer Tresor'); e.code = 'TRESOR'; throw e; }
  return JSON.parse(aesAuf(key, f, 'lumen-abgleich:' + tresorId + ':' + bereich).toString('utf8'));
}

// ---- Ordner in der Cloud: Platzhalter (ausgelagerte iCloud-Dateien) und Konfliktkopien erkennen ----
// iCloud legt ausgelagerte Dateien als «.name.icloud» ab; dann wird nichts geschrieben, bis die Datei geladen ist.
// Konfliktkopien heissen «notizen 2.lumen»: sie werden mit zusammengeführt und danach entfernt.
function dateienVon(ordner, bereich) {
  let liste = []; try { liste = fs.readdirSync(ordner); } catch { return { haupt: null, kopien: [], platzhalter: false }; }
  const haupt = liste.includes(bereich + ENDUNG) ? path.join(ordner, bereich + ENDUNG) : null;
  const re = new RegExp('^' + bereich + ' \\d+\\' + ENDUNG + '$');
  const kopien = liste.filter(n => re.test(n)).map(n => path.join(ordner, n));
  const platzhalter = liste.some(n => n === '.' + bereich + ENDUNG + '.icloud' || (n.startsWith('.' + bereich + ' ') && n.endsWith(ENDUNG + '.icloud')));
  return { haupt, kopien, platzhalter };
}
function schreibenSicher(datei, text) {
  fs.mkdirSync(path.dirname(datei), { recursive: true });
  const tmp = path.join(path.dirname(datei), '.' + path.basename(datei) + '.' + process.pid + '.tmp');
  fs.writeFileSync(tmp, text, { mode: 0o600 }); fs.renameSync(tmp, datei);
}

// ---- Drei-Wege-Zusammenführen ----
function stabil(v) {
  if (Array.isArray(v)) return '[' + v.map(stabil).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + stabil(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
// Prüfwert mit dem Tresor-Schlüssel: lokal gespeicherte Werte verraten nichts über den Inhalt (z. B. Passwörter)
const pruefwert = (key, v) => crypto.createHmac('sha256', key).update(stabil(v)).digest('base64').slice(0, 22);

// lokal/fern: Arrays von Einträgen, idVon(eintrag) -> Schlüssel. basis: { id: prüfwert } vom letzten Abgleich.
// opt.zeit(e) -> Zeitstempel für «neuere gewinnt»; opt.kopie(verlierer) -> Kopie mit neuer ID (oder null).
function dreiWege(key, lokal, fern, basis, idVon, opt = {}) {
  basis = basis || {};
  const L = new Map(), F = new Map();
  for (const e of lokal || []) { const id = idVon(e); if (id != null && !L.has(id)) L.set(id, e); }
  for (const e of fern || []) { const id = idVon(e); if (id != null && !F.has(id)) F.set(id, e); }
  // Reihenfolge: hier geänderte Listen behalten ihre Reihenfolge, sonst gilt die vom anderen Gerät (kein Hin und Her)
  const reihe = opt.fernZuerst ? [...F.keys(), ...[...L.keys()].filter(k => !F.has(k))] : [...L.keys(), ...[...F.keys()].filter(k => !L.has(k))];
  const raus = [], extra = []; let konflikte = 0;
  for (const id of reihe) {
    const l = L.get(id), f = F.get(id);
    const hl = l === undefined ? null : pruefwert(key, l), hf = f === undefined ? null : pruefwert(key, f), hb = basis[id] || null;
    let wahl;
    if (hl === hf) wahl = l;
    else if (hl === hb) wahl = f;            // nur fern geändert (oder dort gelöscht)
    else if (hf === hb) wahl = l;            // nur hier geändert (oder hier gelöscht)
    else if (l === undefined) wahl = f;      // hier gelöscht, dort geändert: Änderung bleibt
    else if (f === undefined) wahl = l;
    else {                                   // beide geändert
      konflikte++;
      const zl = opt.zeit ? +opt.zeit(l) || 0 : 0, zf = opt.zeit ? +opt.zeit(f) || 0 : 0;
      wahl = zf > zl ? f : l;
      const verlierer = wahl === l ? f : l;
      if (opt.kopie) { const k = opt.kopie(verlierer); if (k) extra.push(k); }
    }
    if (wahl !== undefined) raus.push(wahl);
  }
  const alle = raus.concat(extra);
  const neueBasis = {};
  for (const e of alle) neueBasis[idVon(e)] = pruefwert(key, e);
  return { liste: alle, basis: neueBasis, konflikte };
}
// Einzelne Werte (Darstellung, Profil): jeder Schlüssel ist ein Eintrag
function dreiWegeObjekt(key, lokal, fern, basis, fernZuerst) {
  const zuListe = o => Object.entries(o || {}).map(([k, v]) => ({ k, v }));
  const r = dreiWege(key, zuListe(lokal), zuListe(fern), basis, e => e.k, { fernZuerst });
  const obj = {}; for (const e of r.liste) obj[e.k] = e.v;
  return { obj, basis: r.basis };
}

function gleich(a, b) { return stabil(a) === stabil(b); }

// Eigene Termine des Kalenders: je Termin, bei gleichzeitiger Änderung gilt die neuere
function zusammenTermine(key, l, f, b, fernZuerst) {
  const r = dreiWege(key, l.termine, f.termine, b, x => x && x.id, { fernZuerst, zeit: x => x.geaendert || 0 });
  return { obj: { termine: r.liste }, basis: r.basis };
}
// Haushaltsbuch: Buchungen, Kategorien, Daueraufträge und Sparziele je Eintrag, die übrigen Werte einzeln
function zusammenHaushalt(key, l, f, b, fernZuerst) {
  b = b || {};
  const teil = n => dreiWege(key, l[n], f[n], b[n], x => x && x.id, { fernZuerst });
  const bu = teil('buchungen'), ka = teil('kategorien'), wi = teil('wiederkehrend'), zi = teil('ziele');
  const werte = x => ({ waehrung: x.waehrung, verbergen: x.verbergen, gesamtBudget: x.gesamtBudget, lernen: x.lernen });
  const ei = dreiWegeObjekt(key, werte(l), werte(f), b.e, fernZuerst);
  // Daueraufträge, die zwei Geräte vor dem Abgleich je selbst gebucht haben (ältere Buchungen mit zufälliger ID): nur einmal behalten
  const gesehen = new Set();
  const buchungen = bu.liste.filter(x => { if (!x || !x.wdh) return true; const k = x.wdh + '|' + x.datum; if (gesehen.has(k)) return false; gesehen.add(k); return true; });
  return { obj: { v: 1, ...ei.obj, kategorien: ka.liste, buchungen, wiederkehrend: wi.liste, ziele: zi.liste }, basis: { buchungen: bu.basis, kategorien: ka.basis, wiederkehrend: wi.basis, ziele: zi.basis, e: ei.basis } };
}

// Einen Bereich abgleichen. A = { lesen(), zusammen(key, lokal, fern, basis, fernZuerst) -> { obj, basis }, pruefen?(m, lokal), schreiben(m, lokal) }
// Ob sich die Datei in der Cloud geändert hat, sagt ihre Zeit. Zwei Fassungen kurz nacheinander können aber dieselbe Zeit
// tragen, dann bliebe die Änderung des anderen Geräts unbemerkt liegen. Darum zählt nach jedem Abgleich zuerst der Inhalt
// (Prüfwert der Datei), bis er bei einer Datei, die schon RUHE_MS alt ist, einmal bestätigt ist («fest»). Danach genügt die Zeit.
// st = { tresor, basis: {}, stand: {} } (wird angepasst). Gibt true zurück, wenn sich hier etwas geändert hat.
const RUHE_MS = 5000;
const inhaltswert = text => crypto.createHash('sha256').update(text).digest('base64').slice(0, 22);
function mtime(f) { try { return fs.statSync(f).mtimeMs; } catch { return 0; } }
async function bereichAbgleichen({ ordner, name, A, key, st, erzwingen, herunterladen }) {
  const d = dateienVon(ordner, name), ziel = path.join(ordner, name + ENDUNG);
  if (d.platzhalter && !d.haupt) { if (herunterladen) herunterladen(name); return false; }
  const lokal = A.lesen(), hLokal = pruefwert(key, lokal), stand = st.stand[name] || {};
  if (!erzwingen && d.haupt && !d.kopien.length && stand.lokal === hLokal && stand.fern === mtime(d.haupt)) {
    if (stand.fest) return false;
    if (stand.inhalt === inhaltswert(fs.readFileSync(d.haupt, 'utf8'))) {
      if (Date.now() - stand.fern > RUHE_MS) stand.fest = true;
      return false;
    }
  }
  let m = lokal, basis = st.basis[name] || {}, fernHaupt = null, text = '';
  if (d.haupt) {
    text = fs.readFileSync(d.haupt, 'utf8');
    fernHaupt = entschluesseln(key, st.tresor, name, text);
    const r = A.zusammen(key, m, fernHaupt, basis, stand.lokal === hLokal); m = r.obj; basis = r.basis;
  }
  for (const k of d.kopien) { // iCloud-Konfliktkopie: ohne Löschungen dazunehmen
    try { const r = A.zusammen(key, m, entschluesseln(key, st.tresor, name, fs.readFileSync(k, 'utf8')), {}); m = r.obj; } catch {}
  }
  let geaendert = false;
  if (!gleich(m, lokal)) {
    if (A.pruefen) await A.pruefen(m, lokal);
    await A.schreiben(m, lokal); geaendert = true;
  }
  const jetzt = A.lesen();
  if (!fernHaupt || !gleich(jetzt, fernHaupt)) schreibenSicher(ziel, text = verschluesseln(key, st.tresor, name, jetzt));
  for (const k of d.kopien) { try { fs.unlinkSync(k); } catch {} }
  st.basis[name] = A.zusammen(key, jetzt, jetzt, {}).basis; // gleicher Stand hier und in der Cloud
  st.stand[name] = { lokal: pruefwert(key, jetzt), fern: mtime(ziel), inhalt: inhaltswert(text) };
  return geaendert;
}

module.exports = { codeNeu, codeForm, codeLesen, tresorMitCode, tresorNeuMitCode, tresorErneuern, beiseitelegen, verlaufSauber, mailKontoSauber, zusammenVerlauf, zusammenMail, KOPPELN_MS, koppelnName, kopplungNeu, kopplungLesen, kopplungOeffnen, kopplungenAufraeumen, zusammenTermine, zusammenHaushalt, bereichAbgleichen, BEREICHE, ENDUNG, tresorNeu, tresorVerpacken, tresorOeffnen, verschluesseln, entschluesseln, dateienVon, schreibenSicher, dreiWege, dreiWegeObjekt, pruefwert, stabil, gleich };
