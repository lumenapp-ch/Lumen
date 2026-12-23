// Schwierige Zeiten lernen: In welchen 2-Stunden-Fenstern der letzten 60 Tage wurde es oft schwer?
// Es zählen nur echte schwere Momente: Notfall-Knopf, eingetragener Fall und die Suche mit unpassenden Begriffen.
// Verdeckte Bilder und gesperrte Texte zählen nicht (23.12.): Sie kommen auch auf harmlosen Seiten vor. Früher galt
// deshalb nach wenigen Wochen fast der ganze Tag als schwierig, und Lumen filterte dauernd streng.
// Gleiche Regel am iPhone: Risk.profile() in Insights.swift.
'use strict';
const TAGE = 60;
const ZAEHLT = ['suche'];

function profil(tage, jetzt = new Date()) {
  const events = [], gesehen = new Set(), since = new Date(jetzt); since.setDate(since.getDate() - TAGE);
  for (const [k, x] of Object.entries(tage || {})) {
    const d = new Date(k + 'T12:00:00'); if (!x || d < since) continue;
    // Pro Tag und 2-Stunden-Fenster höchstens einmal: Mehrere Versuche an einem Abend samt Pause sind EIN schwerer Moment
    const dazu = zeit => { const h = +String(zeit).slice(0, 2), key = k + ':' + Math.floor(h / 2); if (!gesehen.has(key)) { gesehen.add(key); events.push([d.getDay(), h]); } };
    for (const e of x.notfall || []) dazu(e.zeit);
    for (const e of x.sperren || []) if (ZAEHLT.includes(e.art)) dazu(e.zeit);
    if (x.rein === false && x.fallZeit) dazu(x.fallZeit);
  }
  const slots = [], byHour = {}, byWdHour = {};
  for (const [wd, h] of events) { const b = Math.floor(h / 2) * 2; byHour[b] = (byHour[b] || 0) + 1; byWdHour[wd + ':' + b] = (byWdHour[wd + ':' + b] || 0) + 1; }
  // jeden Tag: mindestens 3 Momente im selben 2-Stunden-Fenster
  for (const [b, n] of Object.entries(byHour)) if (n >= 3) slots.push({ days: [0, 1, 2, 3, 4, 5, 6], from: +b, to: +b + 2, n });
  // bestimmte Wochentage: mindestens 2 Momente
  for (const [key, n] of Object.entries(byWdHour)) {
    const [wd, b] = key.split(':').map(Number);
    if (n >= 2 && !slots.some(x => x.from === b && x.days.length === 7)) {
      const ex = slots.find(x => x.from === b && x.days.length < 7); if (ex) ex.days.push(wd); else slots.push({ days: [wd], from: b, to: b + 2, n });
    }
  }
  return { events: events.length, slots };
}
module.exports = { profil, ZAEHLT, TAGE };
