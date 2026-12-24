// Umzug und Sicherung: alle persönlichen Lumen-Daten in einer Datei, mit eigenem Passwort verschlüsselt
// (AES-256-GCM, Schlüssel per scrypt). Passwörter, Profil und Mail-Passwort sind am Mac mit dem Lumen-Tresor (lib/tresor.js)
// verschlüsselt, der auf einem neuen Mac anders ist: Sie werden für die Datei entschlüsselt und dort neu verschlüsselt.
// Filter- und Schutzeinstellungen gehören der Vertrauensperson und sind absichtlich nicht dabei, ebenso der Bereich
// «Ich begleite» (Schlüssel anderer Menschen).
const fs = require('fs');
const sicher = require('./sicher-schreiben');
const path = require('path');
const crypto = require('crypto');

const DATEIEN = ['tagebuch.json', 'darstellung.json', 'werkzeuge.json', 'aufgaben.json', 'notizen.json', 'haushalt.json', 'bookmarks.json', 'spaeter-lesen.json', 'fokuszeiten.json', 'karte.json', 'timer.json', 'wetter.json', 'uebersetzen.json', 'verlauf.json', 'bericht.json', 'mail.json', 'passwoerter.json', 'passkeys.json', 'profil.json', 'privat.json', 'termine.json', 'kontakte.json',
  'webapps.json', 'dokumente.json', 'ermutigungen.json', 'nachrichten.json', 'mitteilungen.json', 'assistent.json'];
const KDF = { N: 1 << 15, maxmem: 64 << 20 };

const tagebuchDatei = require('./tagebuch-datei');
const zusammen = require('./tagebuch-zusammen');
const ab = require('./abgleich');
const PD = require('./passwort-doppelt');
const { baseDomain } = require('./hauptadresse');
function lesen(dir, n, safeStorage) {
  if (n === 'tagebuch.json' || n === 'haushalt.json' || n === 'kontakte.json') { // verschlüsselt mit dem Lumen-Tresor (lib/tagebuch-datei.js)
    const r = tagebuchDatei.lesen(path.join(dir, n), safeStorage);
    if (r.fehler) throw new Error(n === 'haushalt.json' ? 'Das Haushaltsbuch liess sich nicht öffnen' : n === 'kontakte.json' ? 'Die Kontakte liessen sich nicht öffnen' : 'Das Tagebuch liess sich nicht öffnen');
    return r.daten;
  }
  try { return JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')); } catch { return null; }
}

// opt.fehlt (Liste): bekommt je Eintrag, der sich nicht lesen liess und darum in der Datei fehlt, einen Namen
function packen(dir, safeStorage, pw, opt = {}) {
  const fehlt = opt.fehlt || [];
  const dec = b => { try { return safeStorage.decryptString(Buffer.from(b, 'base64')); } catch { fehlt.push('Eintrag'); return null; } };
  const files = {};
  for (const n of DATEIEN) { const j = lesen(dir, n, safeStorage); if (j != null) files[n] = j; else if (fs.existsSync(path.join(dir, n))) fehlt.push(n); }
  // Dateitresor (1.96): Dateien entschlüsselt nur innerhalb der Umzugsdatei
  if (fs.existsSync(path.join(dir, 'dateitresor', 'index.bin'))) {
    const T = require('./dateitresor').create(dir, { safeStorage }); if (T.fehler()) throw new Error('Der Dateitresor liess sich nicht öffnen');
    const p = files.dateitresor = T.paket();
    for (const d of p.dokumente) if (!p.dateien[d.fid]) fehlt.push(d.titel || 'Dokument');
  }
  // Zuletzt geöffnete Dokumente sind Pfade auf diesem Mac: bleiben hier. Notizen, Entwürfe und Unterschriften kommen mit
  if (files['dokumente.json']) { const { zuletzt: _weg, ...d } = files['dokumente.json']; files['dokumente.json'] = d; }
  // Schlüsselbund-Geheimnisse im Klartext nur innerhalb der verschlüsselten Datei
  if (files['passwoerter.json'] && Array.isArray(files['passwoerter.json'].items)) files['passwoerter.json'] = { ...files['passwoerter.json'], items: files['passwoerter.json'].items.map(i => ({ ...i, pw: dec(i.pw), ...(i.alt ? { alt: i.alt.map(a => ({ ...a, pw: dec(a.pw) })).filter(a => a.pw != null) } : {}), klar: true })).filter(i => i.pw != null) };
  if (files['passkeys.json'] && Array.isArray(files['passkeys.json'].items)) files['passkeys.json'] = { items: files['passkeys.json'].items.map(i => ({ ...i, key: dec(i.key) })).filter(i => i.key != null) };
  if (files['profil.json']) { const p = files['profil.json']; files['profil.json'] = { klar: true, a: p.a ? dec(p.a) : null, z: p.z ? dec(p.z) : null, f: p.f ? dec(p.f) : null }; }
  if (files['mail.json'] && files['mail.json'].pass) files['mail.json'] = { ...files['mail.json'], pass: dec(files['mail.json'].pass) };
  if (files['mail.json'] && Array.isArray(files['mail.json'].konten)) files['mail.json'] = { konten: files['mail.json'].konten.map(k => ({ ...k, pass: k.pass ? dec(k.pass) : null })).filter(k => k.pass != null) };
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), key = crypto.scryptSync(pw, salt, 32, KDF);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(JSON.stringify({ t: Date.now(), files })), c.final()]);
  return { lumen: 'umzug', v: 1, salt: salt.toString('base64'), iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64'), anzahl: Object.keys(files).length };
}

function oeffnen(f, pw) {
  if (!f || f.lumen !== 'umzug') throw new Error('keine Umzugsdatei');
  const key = crypto.scryptSync(pw, Buffer.from(f.salt, 'base64'), 32, KDF);
  const dc = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(f.iv, 'base64'));
  dc.setAuthTag(Buffer.from(f.tag, 'base64'));
  return JSON.parse(Buffer.concat([dc.update(Buffer.from(f.data, 'base64')), dc.final()]).toString('utf8'));
}

// Übernehmen: Was auf diesem Mac schon steht, geht nie verloren. Listen (Notizen, Passwörter, Termine …) werden je Eintrag
// zusammengeführt wie beim ersten Abgleich zweier Geräte: Fehlendes kommt dazu, bei zwei Fassungen gilt die neuere, ohne
// Zeitangabe die von hier. Reine Einstellungen (Darstellung, Seitenleiste …) kommen aus der Sicherung.
// So schadet auch das Laden einer alten Sicherung nicht, und der Abgleich hält Fehlendes nicht für gelöscht.
// opt.fehler (Liste): was sich nicht übernehmen liess; der Rest wird trotzdem übernommen.
// opt.webApps(liste, vorhanden): prüft Web-Apps aus der Sicherung (Filter und Schutzregeln, main.js)
function einspielen(dir, safeStorage, inhalt, opt = {}) {
  const enc = s => safeStorage.encryptString(String(s)).toString('base64');
  const dec = b => { try { return safeStorage.decryptString(Buffer.from(b, 'base64')); } catch { return null; } };
  const files = (inhalt && inhalt.files) || {}; const fertig = [];
  const schreiben = (n, j) => sicher.schreiben(path.join(dir, n), JSON.stringify(j), 0o600);
  const geheim = (n, j) => tagebuchDatei.schreiben(path.join(dir, n), j, safeStorage);
  const key = crypto.randomBytes(32); // nur zum Vergleichen in lib/abgleich.js
  const liste = (hier, neu, id, zeit) => ab.dreiWege(key, Array.isArray(hier) ? hier : [], Array.isArray(neu) ? neu : [], {}, id, { zeit }).liste;
  const nachId = x => x && x.id != null ? String(x.id) : null;
  const uebernehmen = {
    'tagebuch.json': (j, cur) => geheim('tagebuch.json', cur ? zusammen.wiederherstellen(cur, j) : j),
    'haushalt.json': (j, cur) => {
      const benutzt = cur && ['buchungen', 'wiederkehrend', 'ziele'].some(k => Array.isArray(cur[k]) && cur[k].length);
      geheim('haushalt.json', benutzt ? ab.zusammenHaushalt(key, cur, { ...cur, ...j }, {}, false).obj : j);
    },
    'kontakte.json': (j, cur) => { // Verknüpfung mit Apple-Kontakten gilt nur auf dem alten Mac: auf dem neuen neu verknüpfen (Doppelte werden erkannt)
      const neu = (j.kontakte || []).map(({ apple, appleT, syncT, ...x }) => x);
      if (!cur) return geheim('kontakte.json', { ...j, kontakte: neu, apple: { ...(j.apple || {}), an: false, zuletzt: 0, weg: [] } });
      const l = liste((cur.kontakte || []), neu, nachId, x => x.geaendert || x.erstellt || 0), da = new Map((cur.kontakte || []).map(k => [nachId(k), k]));
      geheim('kontakte.json', { ...j, ...cur, gruppen: [...new Set([...(cur.gruppen || []), ...(j.gruppen || [])])],
        kontakte: l.map(k => { const o = da.get(nachId(k)); return o && o.apple ? { ...k, apple: o.apple, appleT: o.appleT, syncT: o.syncT } : k; }) });
    },
    'notizen.json': (j, cur) => schreiben('notizen.json', cur ? { ...j, ...cur, ordner: liste(cur.ordner, j.ordner, nachId), notizen: liste(cur.notizen, j.notizen, nachId, x => Math.max(+x.geaendert || 0, +x.erstellt || 0, +x.geloescht || 0)) } : j),
    'aufgaben.json': (j, cur) => schreiben('aufgaben.json', cur ? { ...j, ...cur, liste: liste(cur.liste, j.liste, nachId) } : j),
    'termine.json': (j, cur) => schreiben('termine.json', cur ? { ...j, ...cur, termine: liste(cur.termine, j.termine, nachId, x => +x.geaendert || 0) } : j),
    'fokuszeiten.json': (j, cur) => schreiben('fokuszeiten.json', cur ? { ...j, ...cur, zeiten: liste(cur.zeiten, j.zeiten, nachId) } : j),
    'timer.json': (j, cur) => schreiben('timer.json', cur ? { ...j, ...cur, wecker: liste(cur.wecker, j.wecker, nachId) } : j),
    'bookmarks.json': (j, cur) => schreiben('bookmarks.json', liste(cur, j, x => x && x.url)),
    'spaeter-lesen.json': (j, cur) => schreiben('spaeter-lesen.json', cur ? { ...j, ...cur, liste: liste(cur.liste, j.liste, x => x && x.url, x => +x.geaendert || 0) } : j),
    'verlauf.json': (j, cur) => schreiben('verlauf.json', liste(cur, j, x => x && typeof x.u === 'string' ? x.t + '|' + x.u : null).sort((a, b) => a.t - b.t)),
    'ermutigungen.json': (j, cur) => schreiben('ermutigungen.json', liste(cur, j, x => x && x.t + '|' + x.d).sort((a, b) => (+a.at || 0) - (+b.at || 0)).slice(-50)),
    'webapps.json': (j, cur) => {
      const da = Array.isArray(cur) ? cur : [], neu = (Array.isArray(j) ? j : []).filter(w => w && !da.some(x => x && x.id === w.id));
      schreiben('webapps.json', opt.webApps ? opt.webApps([...da, ...neu], da) : [...da, ...neu]);
    },
    'werkzeuge.json': (j, cur) => { // Reihenfolge aus der Sicherung; hier hinzugefügte Web-Apps bleiben in der Seitenleiste
      const dazu = Array.isArray(j.leiste) && cur && Array.isArray(cur.leiste) ? cur.leiste.filter(k => String(k).startsWith('w_') && !j.leiste.includes(k)) : [];
      schreiben('werkzeuge.json', dazu.length ? { ...j, leiste: [...j.leiste, ...dazu] } : j);
    },
    'dokumente.json': (j, cur) => {
      const a = cur || {}, { zuletzt: _weg, ...b } = j;
      schreiben('dokumente.json', { ...b, ...a, notizen: zusammen.ergaenzen(a.notizen, b.notizen), entwurf: zusammen.ergaenzen(a.entwurf, b.entwurf), unterschriften: [...new Set([...(a.unterschriften || []), ...(b.unterschriften || [])])].slice(0, 4) });
    },
    'passwoerter.json': (j, cur) => { // Doppelte wie im Abgleich vereinen: kein Passwort geht verloren (lib/passwort-doppelt.js)
      const klar = [], rest = []; // rest: hier nicht entschlüsselbar, bleibt unverändert stehen
      for (const i of (cur && cur.items) || []) {
        const pw = dec(i.pw), alt = (i.alt || []).map(a => ({ pw: dec(a.pw), t: a.t }));
        if (pw == null || alt.some(a => a.pw == null)) rest.push(i); else klar.push({ ...i, pw, ...(alt.length ? { alt } : {}) });
      }
      const neu = (j.items || []).filter(i => i && i.pw != null).map(({ klar: _k, ...i }) => i);
      const m = cur ? PD.zusammen((...x) => ab.dreiWege(key, ...x), { items: klar, never: cur.never || [] }, { items: neu, never: j.never || [] }, {}, false, baseDomain).obj : { items: neu, never: j.never || [] };
      schreiben('passwoerter.json', { ...j, ...(cur || {}), never: m.never, items: [...m.items.map(i => ({ ...i, pw: enc(i.pw), ...(Array.isArray(i.alt) ? { alt: i.alt.map(a => ({ ...a, pw: enc(a.pw) })) } : {}) })), ...rest] });
    },
    'passkeys.json': (j, cur) => { // dazunehmen, nichts Vorhandenes ersetzen
      const da = cur && Array.isArray(cur.items) ? cur.items : [];
      schreiben('passkeys.json', { items: [...da, ...(j.items || []).filter(i => i && i.key != null && !da.some(x => x.id === i.id)).map(i => ({ ...i, key: enc(i.key) }))] });
    },
    'profil.json': (j, cur) => { // je Feld: hier Eingetragenes bleibt. Lässt sich ein Teil hier nicht lesen, gilt die Sicherung
      const o = { ...(cur || {}), u: Date.now() }, obj = t => { try { return JSON.parse(t) || {}; } catch { return {}; } };
      for (const k of ['a', 'z', 'f']) if (j[k]) o[k] = enc(JSON.stringify(zusammen.ergaenzen(cur && cur[k] ? obj(dec(cur[k])) : {}, obj(j[k]))));
      schreiben('profil.json', o);
    },
    'mail.json': (j, cur) => { // auch das alte Format mit einem einzigen Konto
      const alsListe = m => Array.isArray(m && m.konten) ? m.konten : m && m.user && m.pass ? [{ ...m, id: 'k1' }] : [];
      const da = alsListe(cur), ids = new Set(da.map(k => k.id)), wer = k => String(k.user || '').toLowerCase();
      const neu = alsListe(j).filter(k => k.pass != null && !da.some(x => wer(x) === wer(k))).map(k => {
        let id = k.id || 'k1'; for (let n = 2; ids.has(id); n++) id = 'k' + n;
        ids.add(id); return { ...k, id, pass: enc(k.pass) };
      });
      schreiben('mail.json', { konten: [...da, ...neu] });
    },
    dateitresor: j => require('./dateitresor').create(dir, { safeStorage }).paketEinspielen(j) // dazunehmen, nichts Vorhandenes ersetzen
  };
  for (const [n, j] of Object.entries(files)) {
    if ((n !== 'dateitresor' && !DATEIEN.includes(n)) || j == null || typeof j !== 'object') continue;
    try {
      const f = Object.hasOwn(uebernehmen, n) ? uebernehmen[n] : null;
      if (f) f(j, n === 'dateitresor' ? null : lesen(dir, n, safeStorage)); else schreiben(n, j);
      fertig.push(n);
    } catch (e) { if (!opt.fehler) throw e; opt.fehler.push(n.replace('.json', '') + ': ' + e.message); }
  }
  return fertig;
}
module.exports = { packen, oeffnen, einspielen, DATEIEN };
