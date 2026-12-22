// Zwei Stände des Tagebuchs zusammenführen: beim Abgleich (mergeDiary) und beim Zurückspielen einer Sicherung (wiederherstellen).
// Am iPhone gilt dasselbe in Swift: Sync.merge und Sync.wiederherstellen.
const tagesablauf = require('./tagesablauf');
function plaeneVon(x) { return x.plaene || (x.programm && x.programm.id ? { [x.programm.id]: x.programm } : {}); }
const MERGE_LISTS = ['notfall', 'fokus', 'sperren', 'lernzeit'];
function mergeDiary(a, b) {
  const out = { ...a, days: { ...a.days } };
  for (const [k, rd] of Object.entries(b.days || {})) {
    const ld = out.days[k];
    if (!ld) { out.days[k] = rd; continue; }
    const newer = (rd._t || 0) > (ld._t || 0) ? rd : ld, older = newer === rd ? ld : rd;
    const m = { ...newer };
    for (const key of MERGE_LISTS) {
      const seen = new Map();
      for (const e of [...(newer[key] || []), ...(older[key] || [])]) { const id = (e && (e.zeit + '|' + (e.art || ''))) || JSON.stringify(e); if (!seen.has(id)) seen.set(id, e); }
      if (seen.size) m[key] = [...seen.values()].sort((x, y) => String(x.zeit).localeCompare(String(y.zeit)));
    }
    if (ld.siege != null || rd.siege != null) m.siege = Math.max(+ld.siege || 0, +rd.siege || 0);
    if (ld.zeit || rd.zeit) m.zeit = { surf: Math.max((ld.zeit || {}).surf || 0, (rd.zeit || {}).surf || 0), ablenkung: Math.max((ld.zeit || {}).ablenkung || 0, (rd.zeit || {}).ablenkung || 0) };
    out.days[k] = m;
  }
  if (b.config && ((b.config._t || 0) > ((a.config || {})._t || 0))) out.config = b.config;
  out.milestones = [...new Set([...(a.milestones || []), ...(b.milestones || [])])];
  { const pa = plaeneVon(a), pb = plaeneVon(b); out.plaene = { ...pa }; for (const [i, p] of Object.entries(pb)) if (!pa[i] || (p._t || 0) > (pa[i]._t || 0)) out.plaene[i] = p; delete out.programm; }
  for (const f of ['zeitweg', 'zeitwegAufgabe']) if (a[f] || b[f]) { out[f] = { ...(a[f] || {}) }; for (const [i, m] of Object.entries(b[f] || {})) out[f][i] = { ...(out[f][i] || {}), ...m }; }
  if (a.zeitwegAus || b.zeitwegAus) out.zeitwegAus = { ...(a.zeitwegAus || {}), ...(b.zeitwegAus || {}) };
  if (a.schwerePlan || b.schwerePlan) { out.schwerePlan = { ...(a.schwerePlan || {}) }; for (const [i, v] of Object.entries(b.schwerePlan || {})) if (!out.schwerePlan[i] || ((v || {})._t || 0) > (out.schwerePlan[i]._t || 0)) out.schwerePlan[i] = v; }
  if (a.tagesablauf || b.tagesablauf) out.tagesablauf = tagesablauf.zusammen(a.tagesablauf, b.tagesablauf);
  if (a.kurs || b.kurs) out.kurs = ((b.kurs || {})._t || 0) > ((a.kurs || {})._t || 0) ? b.kurs : a.kurs;
  return out;
}

// Leer heisst: noch nichts eingetragen. «Nein» (false) ist eine Antwort, nicht leer; in Zeilen wie { t: '', d: false } zählt nur der Text.
function leer(v) {
  if (v == null || v === '') return true;
  if (Array.isArray(v)) return v.every(leer);
  if (typeof v === 'object') return Object.values(v).every(x => x === false || leer(x));
  return false;
}
// Was in a steht, bleibt; wo a nichts hat, kommt der Wert aus b
function ergaenzen(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b || {})) if (leer(out[k]) && !leer(v)) out[k] = v;
  return out;
}
// Sicherung in das Tagebuch dieses Geräts einfügen. Anders als beim Abgleich zählt nicht nur der neuere Stand: Ein frisch
// eingerichtetes Gerät hat für heute oft schon einen Eintrag (nur Bildschirmzeit) und eigene, noch leere Einstellungen.
// Die dürfen den gesicherten Tag, das Warum oder die Routine nicht verdrängen. Hier Geschriebenes bleibt immer.
function wiederherstellen(hier, sicherung, jetzt = Date.now()) {
  const a = { ...hier, days: hier.days || {} }, b = sicherung || {}, out = mergeDiary(a, b);
  for (const [k, alt] of Object.entries(b.days || {})) {
    if (!a.days[k]) continue;
    const vorher = JSON.stringify(out.days[k]), neu = ergaenzen(ergaenzen(out.days[k], a.days[k]), alt);
    if (JSON.stringify(neu) !== vorher) out.days[k] = { ...neu, _t: jetzt };
  }
  // Beim Einrichten neu begonnen, aber noch nichts erledigt: der Weg aus der Sicherung mit seinem Fortschritt gilt
  const n = x => Object.keys((x && x.done) || {}).length, frisch = (x, y) => x && y && x.start && !x.beendet && !n(x) && n(y) > 0;
  const pa = plaeneVon(a), pb = plaeneVon(b);
  for (const id of Object.keys(pb)) if (frisch(pa[id], pb[id]) && !pb[id].beendet) out.plaene[id] = { ...pb[id], _t: jetzt };
  if (frisch(a.kurs, b.kurs)) out.kurs = { ...b.kurs, _t: jetzt };
  // Hier Geändertes vor dem gesicherten Stand (der Abgleich nimmt sonst die andere Seite)
  for (const f of ['zeitweg', 'zeitwegAufgabe']) for (const [i, x] of Object.entries(a[f] || {})) out[f][i] = { ...out[f][i], ...x };
  if (out.zeitwegAus) out.zeitwegAus = { ...out.zeitwegAus, ...(a.zeitwegAus || {}) };
  if (Array.isArray(a.programmeFrueher) && Array.isArray(b.programmeFrueher)) out.programmeFrueher = [...new Map([...a.programmeFrueher, ...b.programmeFrueher].map(x => [JSON.stringify(x), x])).values()];
  const { _t: _1, ...ca } = a.config || {}, { _t: _2, ...cb } = b.config || {};
  out.config = { ...ergaenzen(ca, cb), _t: jetzt };
  for (const [k, v] of Object.entries(b)) if (!['days', 'config', 'programm', 'sosUntil', 'sosEntry'].includes(k) && out[k] === undefined) out[k] = v;
  return out;
}

module.exports = { mergeDiary, plaeneVon, wiederherstellen, ergaenzen, leer };
