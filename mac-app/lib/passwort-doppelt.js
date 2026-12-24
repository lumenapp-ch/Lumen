// Doppelte Anmeldungen zusammenführen (ohne Nachfragen): beim Öffnen des Speichers, Speichern, Importieren und Abgleichen.
// Doppelt heisst: gleicher Benutzername und
//   1. dieselbe Adresse (auch mit verschiedenen Passwörtern), oder
//   2. dieselbe Hauptadresse und dasselbe Passwort (z. B. google.com und accounts.google.com).
// Dazu: ein Eintrag ohne Benutzername geht in einen mit Namen auf, wenn Hauptadresse und Passwort gleich sind.
// Verschiedene Unteradressen mit verschiedenen Passwörtern bleiben getrennt, das können zwei echte Konten sein.
// Es geht nie ein Passwort verloren: das neuste gilt, jedes andere bleibt als früheres Passwort im Eintrag (alt: [{ pw, t }]).
// Arbeitet nur mit Klartext-Einträgen im Speicher { id, host, user, pw, notiz, t, u, alt? } und ist auf jedem Gerät
// unabhängig von der Reihenfolge gleich, damit der Abgleich nicht hin und her schreibt.
// Ohne require: dieselbe Datei läuft am iPhone in JavaScriptCore (Werkzeuge/mac-seiten-uebernehmen.py).

const NOTIZ_MAX = 5000;
const adresse = h => String(h || '').toLowerCase().replace(/^www\./, '');
// Mail-Adressen gelten unabhängig von Gross- und Kleinschreibung, andere Benutzernamen genau wie geschrieben
const name = u => { u = String(u || '').trim(); return u.includes('@') ? u.toLowerCase() : u; };
const zeit = i => +i.u || +i.t || 0;
const text = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const rang = (a, b) => (name(b.user) ? 1 : 0) - (name(a.user) ? 1 : 0) || zeit(b) - zeit(a) || (+b.t || 0) - (+a.t || 0)
  || text(String(a.id), String(b.id)) || text(adresse(a.host), adresse(b.host)) || text(a.pw, b.pw);

// Frühere Passwörter ordnen: jedes einmal (mit der neusten Zeit), das geltende nicht, neuste zuerst
function frueher(liste, pw) {
  const m = new Map();
  for (const x of liste) {
    if (!x || typeof x.pw !== 'string' || !x.pw || x.pw === pw) continue;
    m.set(x.pw, Math.max(m.get(x.pw) || 0, +x.t || 0));
  }
  return [...m].map(([p, t]) => ({ pw: p, t })).sort((a, b) => b.t - a.t || text(a.pw, b.pw));
}
function mitAlt(i, liste) {
  const { alt: _weg, ...rest } = i, alt = frueher(liste, i.pw);
  return alt.length ? { ...rest, alt } : rest;
}
// Neues Passwort setzen, das bisherige wird zum früheren
function mitPasswort(i, pw, jetzt) { return mitAlt({ ...i, pw, u: jetzt }, [...(i.alt || []), { pw: i.pw, t: zeit(i) }]); }

function notizen(liste) {
  let n = '';
  for (const x of liste) {
    const s = String(x.notiz || '').trim();
    if (!s || n.includes(s)) continue;
    n = !n || s.includes(n) ? s : n + '\n' + s;
  }
  return n.slice(0, NOTIZ_MAX);
}
function mischen(gruppe) {
  const g = [...gruppe].sort(rang), v = g[0];
  // u + 1: der zusammengeführte Eintrag gilt als geändert. Sonst könnte ihn der Abgleich löschen, wenn auf einem anderen
  // Gerät gleichzeitig der eine und hier der andere der beiden Einträge verschwindet.
  return mitAlt({ ...v, notiz: notizen(g), t: Math.min(...g.map(i => +i.t || zeit(i))), u: Math.max(...g.map(zeit)) + 1 },
    g.flatMap(i => [...(i.alt || []), { pw: i.pw, t: zeit(i) }]));
}

// → { items, n: Anzahl weggefallener Einträge, zu: { alteId: neueId } }
function zusammenfuehren(items, haupt) {
  const zu = {}; let liste = [...items];
  const runde = schluessel => {
    const gruppen = new Map();
    liste.forEach((i, k) => { const s = schluessel(i); const key = s == null ? 'einzeln\n' + k : JSON.stringify(s); gruppen.set(key, [...(gruppen.get(key) || []), i]); });
    if (gruppen.size === liste.length) return;
    liste = [...gruppen.values()].map(g => {
      if (g.length < 2) return g[0];
      const v = mischen(g); for (const i of g) if (i.id !== v.id) zu[i.id] = v.id;
      return v;
    });
  };
  runde(i => [adresse(i.host), name(i.user)]);
  runde(i => [haupt(i.host), name(i.user), i.pw]);
  // Ohne Benutzername: zum neusten Eintrag mit Namen und gleichem Passwort
  const ziel = new Map();
  for (const i of liste) if (name(i.user)) { const s = JSON.stringify([haupt(i.host), i.pw]), z = ziel.get(s); if (!z || rang(i, z) < 0) ziel.set(s, i); }
  const ziele = new Set(ziel.values());
  runde(i => { const s = [haupt(i.host), i.pw]; return !name(i.user) ? (ziel.has(JSON.stringify(s)) ? s : null) : ziele.has(i) ? s : null; });
  for (const k of Object.keys(zu)) while (zu[zu[k]] && zu[k] !== zu[zu[k]]) zu[k] = zu[zu[k]];
  return { items: liste, n: items.length - liste.length, zu };
}

// Eintrag für Seite und Benutzername: zuerst genau diese Adresse, sonst der neuste derselben Hauptadresse
function finden(items, host, user, haupt) {
  const h = adresse(host), b = haupt(host), k = name(user);
  const l = items.filter(i => haupt(i.host) === b && name(i.user) === k);
  return l.find(i => adresse(i.host) === h) || l.sort((x, y) => zeit(y) - zeit(x))[0] || null;
}
// Zum Ausfüllen: gibt es für einen Benutzernamen einen Eintrag genau dieser Adresse, dann nur den
function passend(items, host, haupt) {
  const h = adresse(host), b = haupt(host);
  const l = items.filter(i => haupt(i.host) === b), genau = new Set(l.filter(i => adresse(i.host) === h).map(i => name(i.user)));
  return l.filter(i => adresse(i.host) === h || !genau.has(name(i.user)));
}
// Zeilen aus einer Datei übernehmen. Ein Passwort, das hier schon als früheres steht, macht eine alte Datei nicht wieder gültig.
function importieren(items, zeilen, haupt, neueId, jetzt) {
  const dazu = [];
  for (const z of zeilen) {
    const da = items.find(i => adresse(i.host) === adresse(z.host) && name(i.user) === name(z.user));
    const bekannt = da && (da.pw === z.pw || (da.alt || []).some(a => a.pw === z.pw));
    const t = jetzt + dazu.length;
    // bekannt: nur noch für die Notiz und die früheren Passwörter, darum älter als der vorhandene Eintrag
    dazu.push({ id: neueId(), host: z.host, user: z.user, pw: z.pw, notiz: z.notiz || '', t, u: bekannt ? 1 : t });
  }
  return zusammenfuehren([...items, ...dazu], haupt);
}

// Abgleich zwischen Geräten: Drei-Wege-Vergleich je Adresse und Benutzername, danach Doppelte zusammenführen.
// dreiWege(lokal, fern, basis, idVon, opt) kommt vom Gerät (lib/abgleich.js bzw. abgleich-werk.js).
function zusammen(dreiWege, l, f, b, fernZuerst, haupt) {
  b = b || {};
  const id = i => i && typeof i.host === 'string' && typeof i.pw === 'string' ? adresse(i.host) + '\n' + String(i.user || '') : null;
  // Zwei Einträge mit derselben Kennung würde der Vergleich als einen ansehen und den zweiten verlieren: vorher vereinen
  const eindeutig = liste => {
    const m = new Map(); for (const i of liste || []) { const k = id(i); if (k != null) m.set(k, [...(m.get(k) || []), i]); }
    return [...m.values()].map(g => g.length > 1 ? mischen(g) : g[0]);
  };
  const L = eindeutig(l.items), F = eindeutig(f.items);
  const it = dreiWege(L, F, b.i, id, { zeit, fernZuerst });
  // Unterschiedliche Stände desselben Eintrags: das nicht gewählte Passwort und alle früheren bleiben erhalten
  // (auch wenn ein Gerät mit älterem Lumen die früheren Passwörter nicht kennt und weglässt)
  const nachId = liste => new Map(liste.map(i => [id(i), i])), ml = nachId(L), mf = nachId(F);
  const items = it.liste.map(i => {
    const x = ml.get(id(i)), y = mf.get(id(i)); if (!x || !y) return i;
    // Haben zwei Geräte gleichzeitig geändert und die Cloud behielt nur eine Fassung, sieht das hier aus wie eine Änderung
    // dort allein. Kennt die gewählte Fassung das andere, neuere Passwort nicht, ist sie keine Nachfolgerin: das neuere gilt.
    const o = i === x ? y : x;
    if (o.pw !== i.pw && zeit(o) > zeit(i) && !(i.alt || []).some(a => a.pw === o.pw)) i = o;
    return mitAlt(i, [x, y].flatMap(e => [...(e.alt || []), { pw: e.pw, t: zeit(e) }]));
  });
  const nv = dreiWege(l.never, f.never, b.n, x => typeof x === 'string' ? x : null, { fernZuerst });
  return { obj: { items: zusammenfuehren(items, haupt).items, never: nv.liste }, basis: { i: it.basis, n: nv.basis } };
}

module.exports = { zusammenfuehren, zusammen, finden, passend, importieren, mitPasswort, frueher, name, NOTIZ_MAX };
