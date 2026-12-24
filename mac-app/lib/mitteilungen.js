// «Mitteilungen und Zeiten» (24.12.): was Lumen meldet, nach Themen ein- und ausschaltbar, und der Wochenplan für die Nacht.
// Reine Regeln ohne require: am iPhone läuft dieselbe Datei in JavaScriptCore (Mitteilungsplan.swift).
// Hinweise zum Schutz, Wecker und Timer gehen nie durch darf(): Sie kommen immer.
// Gespeichert je Gerät: mitteilungen.json (Themen) und fokuszeiten.json › schlaf { an, ab, bis, plan, spaeter } (Wochenplan).
const THEMEN = {
  tag: ['morgen', 'abend', 'woche'], schlaf: ['bett'], termine: ['aufgaben', 'kalender', 'fokus', 'dokumente'],
  menschen: ['geburtstage', 'ermutigung'], mail: ['mail', 'chats'], schwer: ['schwer']
};
const ARTEN = Object.keys(THEMEN).reduce((l, t) => l.concat(THEMEN[t]), []);
const VORHER = [15, 30, 45, 60];
const RUHT_NACH = 7; // Tage ohne Morgenroutine, dann hört Lumen von selbst auf zu erinnern
const NACH_AUFSTEHEN = 15;

const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const zeit = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : '';
const min = v => +v.slice(0, 2) * 60 + +v.slice(3, 5);
const p2 = n => String(n).padStart(2, '0');
const hm = m => { m = ((m % 1440) + 1440) % 1440; return p2(Math.floor(m / 60)) + ':' + p2(m % 60); };
const uhr = v => v.replace(/^0/, '');
const key = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const tagKey = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? v : '';
const plusTage = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
const um = (d, m) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, m); // Minuten seit Mitternacht, auch über den Tag hinaus
// Bis 4 Uhr früh gilt noch der Abend davor (wie im Tagebuch)
const abendVon = d => key(d.getHours() < 4 ? plusTage(d, -1) : d);

// ---------- Themen ----------
function sauber(roh) {
  const r = obj(roh), t = obj(r.themen), themen = {};
  for (const k of Object.keys(THEMEN)) themen[k] = t[k] !== false;
  return { themen, aus: ARTEN.filter(a => Array.isArray(r.aus) && r.aus.indexOf(a) >= 0), vorher: VORHER.indexOf(r.vorher) >= 0 ? r.vorher : 30,
    diskret: r.diskret === true, still: tagKey(r.still), wieder: tagKey(r.wieder) };
}
// Beim ersten Mal: was bisher an anderen Orten eingestellt war (nachrichten.json, Tagebuch), gilt weiter
function uebernehmen(nachr, config, schlaf) {
  const c = obj(config), aus = [];
  if (c.morning === '') aus.push('morgen');
  if (c.evening === '') aus.push('abend');
  if (c.weekReview === '') aus.push('woche');
  const mail = obj(nachr).mitteilungen !== false, bett = c.evening !== '' || obj(schlaf).an === true;
  return sauber({ aus, themen: { mail, schlaf: bett } });
}
const themaVon = art => Object.keys(THEMEN).find(t => THEMEN[t].indexOf(art) >= 0);
const istStill = (cfg, d) => !!cfg.still && cfg.still === abendVon(d);
const gewaehlt = (cfg, art) => { const t = themaVon(art); return !!t && cfg.themen[t] && cfg.aus.indexOf(art) < 0; };
// Darf diese Art von Mitteilung zu diesem Zeitpunkt kommen?
function darf(roh, art, wann) { const cfg = sauber(roh); return gewaehlt(cfg, art) && !istStill(cfg, wann || new Date()); }
// Was auf dem Bildschirm steht. Schwere Momente nennt Lumen dort nie beim Namen.
function text(roh, art, titel, inhalt) {
  if (art === 'schwer') return { titel: 'Kurze Pause?', text: 'Steh auf und geh ein paar Schritte.' };
  if (!sauber(roh).diskret) return { titel, text: inhalt };
  return { titel: 'Lumen', text: art === 'mail' || art === 'chats' ? 'Neue Nachricht' : art === 'bett' ? 'Bald ist Bettzeit.' : 'Eine Erinnerung für dich.' };
}

// ---------- Wochenplan: Eine Nacht gehört zum Abend, an dem sie beginnt (0 = Sonntag) ----------
const VORGABE = [0, 1, 2, 3, 4, 5, 6].map(d => d === 5 || d === 6 ? { ab: '23:00', bis: '08:00' } : { ab: '22:15', bis: '06:15' });
const nachtOk = x => { const a = zeit(obj(x).ab), b = zeit(obj(x).bis); return a && b && a !== b ? { ab: a, bis: b } : null; };
function schlafSauber(roh) {
  const r = obj(roh), eine = nachtOk(r), l = Array.isArray(r.plan) ? r.plan : [];
  // Bis 2.46 galt eine Zeit für alle Tage: Wer sie eingeschaltet hatte, behält sie
  const grund = d => r.an === true && eine ? { ...eine } : { ...VORGABE[d] };
  return { an: r.an === true, plan: VORGABE.map((_, d) => nachtOk(l[d]) || grund(d)), spaeter: tagKey(r.spaeter) };
}
// Beim ersten Mal: selbst gewählte Zeiten der alten Erinnerungen am Morgen und Abend in den Wochenplan übernehmen
function schlafUebernehmen(roh, config) {
  const r = obj(roh), c = obj(config), s = schlafSauber(r);
  if (r.an === true || Array.isArray(r.plan)) return s;
  const m = zeit(c.morning), a = zeit(c.evening);
  for (const n of s.plan) {
    if (m && m !== '07:00') n.bis = hm(min(m) - NACH_AUFSTEHEN);
    if (a && a !== '21:30') n.ab = hm(min(a) + 30);
    if (n.ab === n.bis) n.bis = hm(min(n.bis) + 480);
  }
  return s;
}
// Beginn und Ende der Nacht, die am Abend von «d» beginnt. Vor 12 Uhr mittags heisst: nach Mitternacht.
function nacht(schlaf, d) {
  const s = schlafSauber(schlaf), n = s.plan[d.getDay()], a = min(n.ab), von = a < 720 ? a + 1440 : a, dauer = (min(n.bis) - a + 1440) % 1440;
  const plus = s.spaeter && s.spaeter === key(d) ? Math.min(30, dauer - 1) : 0;
  return { von: um(d, von + plus), bis: um(d, von + dauer), ab: hm(von + plus), auf: n.bis, tag: key(d) };
}
function nachtJetzt(schlaf, jetzt) {
  const t = jetzt || new Date();
  for (const i of [0, -1]) { const n = nacht(schlaf, plusTage(t, i)); if (t >= n.von && t < n.bis) return n; }
  return null;
}
const imSchlaf = (schlaf, jetzt) => obj(schlaf).an === true && !!nachtJetzt(schlaf, jetzt);
// Die Nacht, um die es gerade geht: die laufende, sonst die von heute Abend
function heutige(schlaf, jetzt) { const t = jetzt || new Date(); return nachtJetzt(schlaf, t) || nacht(schlaf, t.getHours() < 4 ? plusTage(t, -1) : t); }
// Hilfe nach einem Fall: Schlafenszeit an allen Abenden spätestens um 22 Uhr. null = war schon so.
function ab22(schlaf) {
  const s = schlafSauber(schlaf), spaet = n => { const m = min(n.ab); return m < 17 * 60 || m > 22 * 60; };
  if (s.an && !s.plan.some(spaet)) return null;
  return { ...s, an: true, plan: s.plan.map(n => spaet(n) ? { ab: '22:00', bis: n.bis === '22:00' ? '06:15' : n.bis } : n) };
}

// ---------- Morgenroutine: Kommt dazu eine Mitteilung? ----------
const jaIn = x => Object.keys(obj(x)).some(k => x[k] === true);
const schritte = r => Array.isArray(obj(r).s) && r.s.length > 0;
function morgenGemacht(tag) { const x = obj(tag), r = obj(obj(x.routinen).morgen); return jaIn(x.routine) || (Array.isArray(r.t) && r.t.length > 0); }
// 'keine' (nichts gewählt), 'gemacht' (heute schon), 'ruht' (eine Woche nicht gemacht), 'an'
function morgenStand(dd, roh, heute) {
  const d = obj(dd), c = obj(d.config), tage = obj(d.days), cfg = sauber(roh), t = heute || new Date(), eigen = obj(c.routinen).morgen;
  let zuletzt = '';
  for (let i = 0; i <= RUHT_NACH && !zuletzt; i++) { const k = key(plusTage(t, -i)); if (morgenGemacht(tage[k])) zuletzt = k; }
  if (eigen ? eigen.an === false || !schritte(eigen) : Array.isArray(c.routine) ? !c.routine.length : !zuletzt) return 'keine';
  if (zuletzt === key(t)) return 'gemacht';
  if (zuletzt) return 'an';
  // Wer neu beginnt oder «ruht» wieder weckt, bekommt zuerst eine ganze Woche
  const erster = Object.keys(tage).filter(tagKey).sort()[0] || key(t), seit = cfg.wieder > erster ? cfg.wieder : erster;
  return seit >= key(plusTage(t, -RUHT_NACH + 1)) ? 'an' : 'ruht';
}

// ---------- Mitteilungen des Tages ----------
const abendOffen = tag => { const x = obj(tag); return !(x.gefuehle || x.minus || x.plus || x.rein != null); };
// Rückblick und Bettzeit sind eine einzige Mitteilung. d = Tag des Abends, tag = sein Eintrag im Tagebuch.
function abendMeldung(cfg, schlaf, config, d, tag) {
  const bett = gewaehlt(cfg, 'bett'), n = nacht(schlaf, d), r = obj(obj(config).routinen).abend, erledigt = obj(obj(obj(tag).routinen).abend).t;
  const routine = r && r.an !== false && schritte(r) && !(Array.isArray(erledigt) && erledigt.length);
  const rueck = gewaehlt(cfg, 'abend') && (routine || abendOffen(tag));
  if (!bett && !rueck) return null;
  const x = { id: 'abend', art: bett ? 'bett' : 'abend', wann: new Date(n.von.getTime() - cfg.vorher * 60000), seite: rueck ? 'tagebuch' : 'mitteilungen' };
  if (rueck && routine) x.seite = 'routinen';
  if (bett) {
    const u = uhr(n.ab); x.titel = 'Bald ist Bettzeit';
    x.text = !rueck ? `Um ${u} Uhr ist Bettzeit. Leg den Bildschirm langsam weg.` : routine ? `Um ${u} Uhr ist Bettzeit. Nimm dir vorher ein paar Minuten für deine Abendroutine.` : `Um ${u} Uhr ist Bettzeit. Nimm dir vorher ein paar Minuten für deinen Rückblick.`;
  }
  else { x.titel = routine ? 'Deine Abendroutine' : 'Dein Rückblick'; x.text = routine ? 'Nimm dir ein paar Minuten für deinen Abend.' : 'Wie war dein Tag? Nimm dir ein paar Minuten für dein Tagebuch.'; }
  return x;
}
// Mitteilungen, die zum Kalendertag «d» gehören. jetzt = heute, daran misst sich, was schon gemacht ist.
function desTages(cfg, schlaf, dd, d, jetzt) {
  const c = obj(obj(dd).config), out = [], tage = obj(obj(dd).days), stand = morgenStand(dd, cfg, d);
  if (gewaehlt(cfg, 'morgen') && stand === 'an') {
    out.push({ id: 'morgen', art: 'morgen', wann: new Date(nacht(schlaf, plusTage(d, -1)).bis.getTime() + NACH_AUFSTEHEN * 60000), titel: 'Guten Morgen', text: 'Zeit für deine Gewohnheiten und die Ziele für heute.', seite: obj(c.routinen).morgen ? 'routinen' : 'tagebuch' });
  }
  const a = abendMeldung(cfg, schlaf, c, d, key(d) <= key(jetzt) ? tage[key(d)] : null); if (a) out.push(a);
  const w = c.weekReview === '' ? '' : zeit(c.weekReview) || '18:00';
  if (d.getDay() === 0 && w && gewaehlt(cfg, 'woche') && !obj(tage[key(d)]).woche) out.push({ id: 'woche', art: 'woche', wann: um(d, min(w)), titel: 'Wochenrückblick', text: 'Nimm dir fünf Minuten: Was war gut, wofür bist du dankbar, was nimmst du dir vor?', seite: 'tagebuch' });
  return out;
}
const fertig = (cfg, x) => { const t = text(cfg, x.art, x.titel, x.text); return { ...x, titel: t.titel, text: t.text }; };
// Mac und Windows (läuft dauernd mit): was zwischen «seit» und «jetzt» fällig wurde
function faellig(roh, schlaf, dd, seit, jetzt) {
  const cfg = sauber(roh), out = [];
  for (const i of [-1, 0]) for (const x of desTages(cfg, schlaf, dd, plusTage(jetzt, i), jetzt)) if (x.wann > seit && x.wann <= jetzt && !istStill(cfg, x.wann)) out.push({ ...fertig(cfg, x), id: x.id + '-' + x.wann.getTime() });
  return out;
}
// iPhone (plant im Voraus, auch wenn Lumen lange nicht geöffnet wird): Wochentage als feste Wiederholung, Ausnahmen von heute einzeln.
// Zurück kommen { id, titel, text, seite } mit { w, h, m } (jede Woche, w: 0 = Sonntag) oder { datum, h, m } (einmal).
function geplant(roh, schlaf, dd, jetzt) {
  const cfg = sauber(roh), out = [], t = jetzt || new Date();
  const einmal = (x, id) => { if (x.wann > t && !istStill(cfg, x.wann)) out.push({ id, ...teil(x), datum: key(x.wann), h: x.wann.getHours(), m: x.wann.getMinutes() }); };
  const teil = x => { const f = fertig(cfg, x); return { titel: f.titel, text: f.text, seite: x.seite }; };
  const gleich = (a, b) => a && b && a.text === b.text && a.titel === b.titel && a.wann.getHours() === b.wann.getHours() && a.wann.getMinutes() === b.wann.getMinutes();
  // Der laufende Abend kann nach Mitternacht noch zu gestern gehören, darum beginnt es dort
  for (let i = -1; i < 6; i++) {
    const d = plusTage(t, i), heute = desTages(cfg, schlaf, dd, d, t);
    for (const id of ['abend', 'woche']) {
      const x = heute.find(y => y.id === id), n = desTages(cfg, schlaf, dd, plusTage(d, 7), t).find(y => y.id === id);
      const wann = x ? x.wann : n && new Date(n.wann.getFullYear(), n.wann.getMonth(), n.wann.getDate() - 7, n.wann.getHours(), n.wann.getMinutes());
      if (n && (gleich(x, n) || wann <= t) && !(wann > t && istStill(cfg, wann))) { out.push({ id: id + '-w' + d.getDay(), ...teil(n), w: n.wann.getDay(), h: n.wann.getHours(), m: n.wann.getMinutes() }); continue; }
      if (x) einmal(x, id + '-' + key(d));
      if (n) for (const k of [7, 14, 21]) { const y = desTages(cfg, schlaf, dd, plusTage(d, k), t).find(z => z.id === id); if (y) einmal(y, id + '-' + key(plusTage(d, k))); }
    }
  }
  // Morgen: nur einzelne Tage, damit es nach einer Woche ohne Morgenroutine von selbst aufhört
  for (let i = 0; i <= RUHT_NACH; i++) { const d = plusTage(t, i), x = desTages(cfg, schlaf, dd, d, t).find(y => y.id === 'morgen'); if (x) einmal(x, 'morgen-' + key(d)); }
  return out;
}
// Ab wann sich der Tag im Tagebuch abschliessen lässt: spätestens, wenn die Mitteilung am Abend kommt (frühestens 18 Uhr)
function abschlussAb(roh, schlaf, config, jetzt) {
  const m = v => { const x = /^(\d{1,2}):(\d\d)$/.exec(String(v || '')); return x ? +x[1] * 60 + +x[2] : null; };
  const eigen = m(obj(config).abschlussAb), n = nacht(schlaf, jetzt || new Date()), vor = min(n.ab) < 720 ? 1440 : min(n.ab) - sauber(roh).vorher;
  return hm(Math.min(23 * 60 + 30, Math.max(18 * 60, Math.min(eigen === null ? 21 * 60 : eigen, vor))));
}

// ---------- Seite «Mitteilungen und Zeiten» ----------
function befehl(roh, schlafRoh, dd, cmd, arg, jetzt) {
  const cfg = sauber(roh), s = schlafSauber(schlafRoh), a = obj(arg), t = jetzt || new Date();
  if (cmd === 'thema' && THEMEN[a.k]) { cfg.themen[a.k] = a.an === true; if (a.an === true && THEMEN[a.k].every(x => cfg.aus.indexOf(x) >= 0)) cfg.aus = cfg.aus.filter(x => THEMEN[a.k].indexOf(x) < 0); }
  else if (cmd === 'art' && ARTEN.indexOf(a.k) >= 0) cfg.aus = a.an === true ? cfg.aus.filter(x => x !== a.k) : cfg.aus.concat(a.k);
  else if (cmd === 'vorher' && VORHER.indexOf(a.min) >= 0) cfg.vorher = a.min;
  else if (cmd === 'diskret') cfg.diskret = a.an === true;
  else if (cmd === 'still') cfg.still = a.an === true ? abendVon(t) : '';
  else if (cmd === 'wieder') { cfg.wieder = key(t); cfg.aus = cfg.aus.filter(x => x !== 'morgen'); }
  else if (cmd === 'ruhig') s.an = a.an === true;
  else if (cmd === 'spaeter') s.spaeter = a.an === true ? heutige({ ...s, spaeter: '' }, t).tag : '';
  else if (cmd === 'plan' && Array.isArray(a.plan) && a.plan.length === 7) s.plan = s.plan.map((n, d) => nachtOk(a.plan[d]) || n);
  else return null;
  return { cfg: sauber(cfg), schlaf: s };
}
function ansicht(roh, schlafRoh, dd, jetzt) {
  const cfg = sauber(roh), s = schlafSauber(schlafRoh), t = jetzt || new Date();
  return { themen: cfg.themen, aus: cfg.aus, vorher: cfg.vorher, diskret: cfg.diskret, still: istStill(cfg, t), morgen: morgenStand(dd, cfg, t),
    ruhig: s.an, plan: s.plan, abend: new Date(heutige(s, t).tag + 'T12:00:00').getDay(), spaeter: s.spaeter === heutige(s, t).tag };
}

module.exports = { THEMEN, sauber, uebernehmen, darf, text, schlafSauber, schlafUebernehmen, nacht, heutige, imSchlaf, ab22, morgenStand, faellig, geplant, abschlussAb, befehl, ansicht };
