// Tabs anheften und gruppieren (23.12.): nur die Ordnung, ohne Electron, damit sie sich prüfen lässt (test/tab-ordnung-test.js).
// Ein Tab trägt «fest» (angeheftet) oder «gruppe» (Kennung). Angeheftete stehen immer ganz links, Tabs einer Gruppe immer beisammen.
const FARBEN = ['gold', 'blau', 'gruen', 'rot', 'violett', 'grau'];
const MAX_NAME = 30;
const nameSauber = n => String(n == null ? '' : n).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);

// → { tabs, gruppen }: angeheftete zuerst, Gruppen zusammenhängend an der Stelle ihres ersten Tabs, leere Gruppen fallen weg
function ordnen(tabs, gruppen) {
  const da = new Map((gruppen || []).map(g => [g.id, g]));
  for (const t of tabs) {
    if (t.fest) t.gruppe = null;
    if (t.gruppe != null && !da.has(t.gruppe)) t.gruppe = null;
  }
  const raus = tabs.filter(t => t.fest), rest = tabs.filter(t => !t.fest), erledigt = new Set();
  for (const t of rest) {
    if (t.gruppe == null) { raus.push(t); continue; }
    if (erledigt.has(t.gruppe)) continue;
    erledigt.add(t.gruppe);
    raus.push(...rest.filter(x => x.gruppe === t.gruppe));
  }
  return { tabs: raus, gruppen: (gruppen || []).filter(g => erledigt.has(g.id)) };
}

// Tab an eine neue Stelle ziehen. Landet er zwischen zwei Tabs derselben Gruppe, gehört er dazu; am Rand der eigenen Gruppe
// bleibt er drin, anderswo verlässt er sie. Ein angehefteter Tab bleibt angeheftet.
function verschieben(tabs, id, nach) {
  const von = tabs.findIndex(t => t.id === id);
  if (von < 0) return tabs.slice();
  const l = tabs.slice(), [x] = l.splice(von, 1), i = Math.max(0, Math.min(l.length, nach | 0));
  l.splice(i, 0, x);
  if (!x.fest) {
    const a = l[i - 1], b = l[i + 1], ga = a && !a.fest ? a.gruppe : null, gb = b && !b.fest ? b.gruppe : null;
    if (ga != null && ga === gb) x.gruppe = ga;
    else if (x.gruppe != null && ga !== x.gruppe && gb !== x.gruppe) x.gruppe = null;
  }
  return l;
}

const farbeNeu = gruppen => FARBEN.find(f => !(gruppen || []).some(g => g.farbe === f)) || FARBEN[(gruppen || []).length % FARBEN.length];

// Tabs, die man sieht und mit ⌃Tab durchläuft: alle ausser denen in eingeklappten Gruppen
function sichtbar(tabs, gruppen) {
  const zu = new Set((gruppen || []).filter(g => g.zu).map(g => g.id));
  return tabs.filter(t => t.gruppe == null || !zu.has(t.gruppe));
}

// Was beim nächsten Start wieder da ist: alle angehefteten und gruppierten Tabs, dazu die letzten 15 übrigen (höchstens 60)
function merken(liste) {
  const lose = liste.filter(x => !x.f && !x.g).slice(-15);
  return liste.filter(x => x.f || x.g || lose.includes(x)).slice(0, 60);
}

// Gespeicherte Datei lesen und prüfen → { tabs: [{u,ti,f?,g?}], gruppen: [{id,name,farbe,zu}] }
function lesen(j, ok) {
  const gruppen = (j && Array.isArray(j.gruppen) ? j.gruppen : []).filter(g => g && typeof g.id === 'string' && g.id)
    .slice(0, 30).map(g => ({ id: g.id.slice(0, 20), name: nameSauber(g.name), farbe: FARBEN.includes(g.farbe) ? g.farbe : 'gold', zu: !!g.zu }));
  const tabs = (j && Array.isArray(j.tabs) ? j.tabs : []).filter(x => x && typeof x.u === 'string' && ok(x.u))
    .map(x => ({ u: x.u, ti: String(x.ti || '').slice(0, 80), ...(x.f ? { f: 1 } : gruppen.some(g => g.id === x.g) ? { g: x.g } : {}) }));
  return { tabs: merken(tabs), gruppen };
}

module.exports = { FARBEN, nameSauber, ordnen, verschieben, farbeNeu, sichtbar, merken, lesen };
