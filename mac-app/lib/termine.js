// Eigene Termine des Lumen-Kalenders (bleiben auf diesem Mac) und Anbindung an den Apple-Kalender (EventKit)
const fs = require('fs');
const path = require('path');

const FARBEN = ['gold', 'salbei', 'himmel', 'wein', 'violett', 'navy'];
const WDH = ['', 'taeglich', 'woechentlich', 'zweiwoechentlich', 'monatlich', 'jaehrlich'];
const ERIN = [0, 10, 30, 60, 1440];
const istDatum = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && !isNaN(new Date(s + 'T00:00'));
const istZeit = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || '');
const p2 = n => String(n).padStart(2, '0');
const key = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const lokal = d => key(d) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes());
const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// behalten: Zeitpunkt der letzten Änderung übernehmen (beim Laden und beim Abgleich), sonst ist es eine neue Änderung
function bereinigen(x, behalten) {
  if (!x || typeof x.t !== 'string' || !x.t.trim() || !istDatum(x.datum)) return null;
  const ganz = !!x.ganz, bisDatum = istDatum(x.bisDatum) && x.bisDatum >= x.datum ? x.bisDatum : x.datum;
  let von = ganz ? '' : (istZeit(x.von) ? x.von : '09:00'), bis = ganz ? '' : (istZeit(x.bis) ? x.bis : '');
  if (!ganz && (!bis || (bisDatum === x.datum && bis <= von))) { const [h, m] = von.split(':').map(Number); bis = p2(Math.min(23, h + 1)) + ':' + p2(h >= 23 ? 59 : m); }
  return {
    id: /^[a-z0-9]{4,24}$/.test(x.id || '') ? x.id : neueId(), t: x.t.trim().slice(0, 200), ganz, datum: x.datum, bisDatum, von, bis,
    wdh: WDH.includes(x.wdh) ? x.wdh : '', wdhBis: istDatum(x.wdhBis) && x.wdhBis >= x.datum ? x.wdhBis : '',
    erin: ERIN.includes(x.erin) ? x.erin : null, farbe: FARBEN.includes(x.farbe) ? x.farbe : 'gold',
    ort: String(x.ort || '').trim().slice(0, 200), notiz: String(x.notiz || '').trim().slice(0, 2000), geaendert: behalten && +x.geaendert > 0 && +x.geaendert < 1e14 ? +x.geaendert : Date.now(),
    ...(x.wdh && Array.isArray(x.aus) && x.aus.some(istDatum) ? { aus: x.aus.filter(istDatum).slice(-1000) } : {})
  };
}

class Termine {
  constructor(dir) { this.datei = path.join(dir, 'termine.json'); this.d = null; }
  laden() {
    if (this.d) return this.d;
    try { const j = JSON.parse(fs.readFileSync(this.datei, 'utf8')); this.d = { termine: (j.termine || []).map(x => bereinigen(x, true)).filter(Boolean), ebenen: j.ebenen || {}, appleAus: Array.isArray(j.appleAus) ? j.appleAus.filter(s => typeof s === 'string').slice(0, 50) : [], ansicht: j.ansicht || 'monat', erinnert: j.erinnert || {} }; }
    catch { this.d = { termine: [], ebenen: {}, appleAus: [], ansicht: 'monat', erinnert: {} }; }
    return this.d;
  }
  speichern() { const tmp = this.datei + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(this.d), { mode: 0o600 }); fs.renameSync(tmp, this.datei); }
  setzen(x) {
    const t = bereinigen(x); if (!t) return { ok: false, error: 'Titel oder Datum fehlt.' };
    const d = this.laden(), i = d.termine.findIndex(y => y.id === t.id);
    if (i >= 0 && t.wdh && !x.aus && d.termine[i].aus) t.aus = d.termine[i].aus; // einzeln gelöschte Tage bleiben beim Bearbeiten weg
    if (i >= 0) d.termine[i] = t; else { if (d.termine.length >= 5000) return { ok: false, error: 'Zu viele Termine.' }; d.termine.push(t); }
    for (const k of Object.keys(d.erinnert)) if (k.startsWith(t.id + '|')) delete d.erinnert[k];
    this.speichern(); return { ok: true, id: t.id };
  }
  // Aus einer Reihe nur ein Vorkommen löschen: Der Tag kommt auf die Liste «aus», die Reihe läuft weiter
  einmalWeg(id, tag) {
    const d = this.laden(), t = d.termine.find(x => x.id === id);
    if (!t || !t.wdh || !istDatum(tag)) return { ok: false, error: 'Termin nicht gefunden.' };
    t.aus = [...new Set([...(t.aus || []), tag])].sort().slice(-1000); t.geaendert = Date.now();
    if (t.wdhBis && !zeiten(t, new Date(t.datum + 'T00:00'), new Date(new Date(t.wdhBis + 'T00:00').getTime() + 2 * 864e5)).length) return this.loeschen(id);
    this.speichern(); return { ok: true };
  }
  loeschen(id) { const d = this.laden(), n = d.termine.length; d.termine = d.termine.filter(t => t.id !== id); if (d.termine.length !== n) this.speichern(); return { ok: true }; }
  // Alle Vorkommen im Zeitraum [von, bis) als Liste mit lokaler Start- und Endzeit
  vorkommen(von, bis, such) {
    const a = new Date(von + 'T00:00'), b = new Date(bis + 'T00:00'), out = [], q = String(such || '').trim().toLowerCase();
    for (const t of this.laden().termine) {
      if (q && !(t.t + ' ' + t.ort + ' ' + t.notiz).toLowerCase().includes(q)) continue;
      for (const [s, e] of zeiten(t, a, b)) out.push({ id: t.id, t: t.t, s: lokal(s), e: lokal(e), a: t.ganz, farbe: t.farbe, ort: t.ort, notiz: t.notiz, wdh: !!t.wdh, wdhArt: t.wdh, wdhBis: t.wdhBis, erin: t.erin, sd: t.datum + 'T' + (t.ganz ? '00:00' : t.von), ed: t.bisDatum + 'T' + (t.ganz ? '00:00' : t.bis) });
      if (out.length > 3000) break;
    }
    return out;
  }
  // Erinnerungen, die jetzt fällig sind (höchstens 10 Minuten verspätet, damit nach dem Aufwachen keine Flut kommt)
  faellig(jetzt = new Date()) {
    const d = this.laden(), out = [], a = new Date(jetzt); a.setDate(a.getDate() - 1); const b = new Date(jetzt); b.setDate(b.getDate() + 2);
    for (const t of d.termine) {
      if (t.erin == null) continue;
      for (const [s] of zeiten(t, a, b)) {
        const wann = new Date(+s - t.erin * 60000), k = t.id + '|' + lokal(s);
        if (wann <= jetzt && jetzt - wann < 10 * 60000 && !d.erinnert[k]) { d.erinnert[k] = Date.now(); out.push({ ...t, start: s }); }
      }
    }
    if (out.length) { const alt = Date.now() - 3 * 864e5; for (const [k, v] of Object.entries(d.erinnert)) if (v < alt) delete d.erinnert[k]; this.speichern(); }
    return out;
  }
  einstellung(k, v) { const d = this.laden(); d[k] = v; this.speichern(); }
}

// Start- und Endzeiten eines Termins (mit Wiederholungen), die den Zeitraum [a, b) berühren
function zeiten(t, a, b) {
  const s0 = new Date(t.datum + 'T' + (t.ganz ? '00:00' : t.von)), e0 = t.ganz ? new Date(t.bisDatum + 'T00:00') : new Date(t.bisDatum + 'T' + t.bis);
  if (t.ganz) e0.setDate(e0.getDate() + 1);
  const dauer = Math.max(60000, e0 - s0), out = [], ende = t.wdhBis ? new Date(t.wdhBis + 'T23:59') : null;
  if (!t.wdh) { if (s0 < b && e0 > a) out.push([s0, e0]); return out; }
  const schritt = (n) => { const d = new Date(s0); if (t.wdh === 'taeglich') d.setDate(d.getDate() + n); else if (t.wdh === 'woechentlich') d.setDate(d.getDate() + 7 * n); else if (t.wdh === 'zweiwoechentlich') d.setDate(d.getDate() + 14 * n);
    else if (t.wdh === 'monatlich') { d.setDate(1); d.setMonth(d.getMonth() + n); const max = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(s0.getDate(), max)); }
    else { d.setDate(1); d.setFullYear(d.getFullYear() + n); const max = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(s0.getDate(), max)); }
    return d; };
  // Grob zum Zeitraum springen, statt ab dem ersten Termin zu zählen
  const tageProSchritt = { taeglich: 1, woechentlich: 7, zweiwoechentlich: 14, monatlich: 28, jaehrlich: 365 }[t.wdh];
  let n = Math.max(0, Math.floor((a - s0 - dauer) / 864e5 / tageProSchritt) - 2);
  if (t.wdh === 'monatlich') n = Math.max(0, (a.getFullYear() - s0.getFullYear()) * 12 + a.getMonth() - s0.getMonth() - 2);
  if (t.wdh === 'jaehrlich') n = Math.max(0, a.getFullYear() - s0.getFullYear() - 1);
  for (let i = 0; i < 1000; i++, n++) {
    const s = schritt(n); if (s >= b || (ende && s > ende)) break;
    const e = new Date(+s + dauer); if (e > a && !(t.aus && t.aus.includes(key(s)))) out.push([s, e]);
  }
  return out;
}

// ---------- Apple-Kalender über Apples Schnittstelle (EventKit, lib/apple-daten.js) ----------
// Die Kalender-App bleibt dabei zu. Nur «appleZeigen» öffnet sie, weil die Person den Termin dort sehen will.
// Die Werte gehen als Argument (JSON) an das Skript, nie in den Skripttext, damit Titel keinen Code einschleusen können.
const JXA_ZEIGEN = `function run(argv) {
  const p = JSON.parse(argv[0]), Cal = Application('Calendar'); Cal.activate();
  try { Cal.calendars.whose({ name: p.c })[0].events.whose({ uid: p.id })[0].show(); }
  catch (e) { if (p.s) Cal.viewCalendar({ at: new Date(p.s) }); }
  return JSON.stringify({ ok: true });
}`;
const FEHLER_AUTOMATION = 'Lumen darf den Kalender noch nicht nutzen: Systemeinstellungen → Datenschutz & Sicherheit → Automation → Lumen → «Kalender» einschalten.';
const FEHLER = {
  mac: 'Der Apple-Kalender geht nur auf dem Mac.', fehlt: 'Der Apple-Kalender ist in dieser Lumen-Version nicht dabei. Er kommt mit dem nächsten Update.',
  fragen: 'Lumen braucht für den Kalender einmal deine Erlaubnis. Öffne dazu den Lumen-Kalender.',
  erlaubnis: 'Lumen darf den Kalender noch nicht nutzen: Systemeinstellungen → Datenschutz & Sicherheit → Kalender → Lumen → «Vollzugriff» wählen.',
  zeit: 'Der Kalender hat zu lange gebraucht. Versuch es gleich nochmals.', kalender: 'Kalender nicht gefunden.', termin: 'Termin nicht gefunden.', speichern: 'Konnte nicht gespeichert werden.'
};
async function daten(was, arg, timeout) {
  const r = await require('./apple-daten').auftrag(was, arg, timeout);
  return r.ok ? r : { ok: false, error: FEHLER[r.grund] || 'Kalender konnte nicht gelesen werden.' };
}
function zeigen(arg) {
  return new Promise(resolve => {
    if (process.platform !== 'darwin') return resolve({ ok: false, error: FEHLER.mac });
    require('child_process').execFile('/usr/bin/osascript', ['-l', 'JavaScript', '-e', JXA_ZEIGEN, JSON.stringify(arg)], { timeout: 30000 }, (err, out, serr) => {
      if (err) return resolve({ ok: false, error: /-1743|not allowed|nicht erlaubt|Not authorized/i.test(String(serr)) ? FEHLER_AUTOMATION : FEHLER.termin });
      resolve({ ok: true });
    });
  });
}

const cache = new Map();
// fragen: macOS darf nach der Erlaubnis fragen (nur wenn die Person den Kalender selbst öffnet, nie im Hintergrund)
async function appleLesen(von, bis, fragen) {
  const k = von + '|' + bis, c = cache.get(k);
  if (c && Date.now() - c.t < 5 * 60000) return c.r;
  const r = await daten('kalenderLesen', { von, bis, fragen: !!fragen }, fragen ? 5 * 60000 : 60000); // mit Frage: Zeit zum Antworten lassen
  if (!r.ok) return r;
  const res = { ok: true, events: r.events, kalender: r.kalender };
  cache.set(k, { t: Date.now(), r: res }); if (cache.size > 30) cache.delete(cache.keys().next().value);
  return res;
}
function appleZeiten(x) {
  if (x.ganz) { const e = new Date(x.bisDatum + 'T00:00'); e.setDate(e.getDate() + 1); return { s: new Date(x.datum + 'T00:00').toISOString(), e: e.toISOString(), a: true }; }
  return { s: new Date(x.datum + 'T' + x.von).toISOString(), e: new Date(x.bisDatum + 'T' + x.bis).toISOString(), a: false };
}
async function appleSchreiben(was, x) {
  if (was === 'zeigen') return zeigen({ c: String(x.c || ''), id: String(x.id || ''), s: typeof x.s === 'string' ? x.s : '' });
  const t = was === 'loeschen' ? null : bereinigen({ ...x, wdh: '', erin: null });
  if (was !== 'loeschen' && !t) return { ok: false, error: 'Titel oder Datum fehlt.' };
  const wo = { c: String(x.c || ''), id: String(x.id || '') };
  const r = t ? await daten('kalenderSpeichern', { ...wo, t: t.t, ort: t.ort, notiz: t.notiz, ...appleZeiten(t) }, 5 * 60000) : await daten('kalenderLoeschen', wo, 5 * 60000);
  cache.clear(); return r;
}

module.exports = { Termine, bereinigen, zeiten, appleLesen, appleSchreiben, cacheLeeren: () => cache.clear() };
