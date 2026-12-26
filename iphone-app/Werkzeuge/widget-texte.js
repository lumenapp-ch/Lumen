#!/usr/bin/env node
// Texte für die iPhone-Widgets: je Sprache eine kleine Datei (LumenWidgets/Texte-<sprache>.json) mit Evangelium,
// Heiligen und Tagesworten. Quelle sind dieselben Dateien wie in der App (mac-app/ui), darum steht das Ergebnis nicht im Repo.
// Aufruf: node widget-texte.js <mac-app/ui> <Zielordner>   (läuft in mac-seiten-uebernehmen.py)
'use strict';
const fs = require('fs'), path = require('path');
const [ui, ziel] = process.argv.slice(2);
const lies = f => fs.readFileSync(path.join(ui, f), 'utf8');
const laden = (dateien, ausdruck) => new Function('window', dateien.map(lies).join('\n;') + '\n;return ' + ausdruck)({});

// Andere sehen den Bildschirm mit: Tagesworte über Reinheit, Versuchung und Sünde gehören nicht aufs Widget.
const PRIVAT = ['Mt 5,8', 'Mt 26,41', 'Ps 50,12', '1 Kor 10,13', '1 Kor 6,19', '1 Kor 6,18', 'Jak 4,7', '1 Joh 1,9', 'Ps 118,37', 'Ps 118,9',
  'Gal 5,22-23', '1 Thess 5,6', '1 Thess 4,3', '2 Tim 2,22', '2 Tim 1,7', '1 Petr 5,8-9', 'Joh 8,11', 'Mt 6,22', 'Mt 6,13'];
// Beschriftungen in der Sprache des Widgets (sie kann von der des iPhones abweichen)
const WORTE = {
  de: { ev: 'Evangelium', wort: 'Wort für heute', heilig: 'Tagesheiliger', suche: 'Im Web suchen', weiter: 'Weiterlesen', leer: 'Öffne Lumen für das heutige Evangelium.' },
  en: { ev: 'Gospel', wort: 'Word for today', heilig: 'Saint of the day', suche: 'Search the web', weiter: 'Read more', leer: 'Open Lumen for today’s Gospel.' },
  fr: { ev: 'Évangile', wort: 'Parole du jour', heilig: 'Saint du jour', suche: 'Rechercher sur le web', weiter: 'Lire la suite', leer: 'Ouvre Lumen pour lire l’Évangile du jour.' },
  it: { ev: 'Vangelo', wort: 'Parola di oggi', heilig: 'Santo del giorno', suche: 'Cerca nel web', weiter: 'Continua a leggere', leer: 'Apri Lumen per leggere il Vangelo di oggi.' },
};
// Widgets mit eigenen Inhalten (EigeneWidgets.swift)
const EIGENE = {
  de: { heute: 'Heute', morgen: 'Morgen', frei: 'Heute keine Termine', ganz: 'ganztägig', mehr: 'und {0} weitere', naechster: 'Nächster Termin', termine: 'Termine', aufgaben: 'Aufgaben', alles: 'Alles erledigt', geschuetzt: 'In Lumen geschützt', oeffnen: 'Öffne Lumen einmal, dann erscheint hier etwas.', wetter: 'Wetter', wetteralt: 'Öffne das Wetter in Lumen, um es zu laden.', hochtief: 'Höchst {0}°, tiefst {1}°', webapps: 'Meine Web-Apps', keineapps: 'Lege in Lumen Web-Apps an, dann erscheinen sie hier.' },
  en: { heute: 'Today', morgen: 'Tomorrow', frei: 'Nothing on today', ganz: 'all day', mehr: 'and {0} more', naechster: 'Next up', termine: 'Events', aufgaben: 'Tasks', alles: 'All done', geschuetzt: 'Protected in Lumen', oeffnen: 'Open Lumen once and your items will appear here.', wetter: 'Weather', wetteralt: 'Open the weather in Lumen to load it.', hochtief: 'High {0}°, low {1}°', webapps: 'My web apps', keineapps: 'Add web apps in Lumen and they will appear here.' },
  fr: { heute: 'Aujourd’hui', morgen: 'Demain', frei: 'Aucun rendez-vous aujourd’hui', ganz: 'toute la journée', mehr: 'et {0} de plus', naechster: 'Prochain rendez-vous', termine: 'Rendez-vous', aufgaben: 'Tâches', alles: 'Tout est fait', geschuetzt: 'Protégé dans Lumen', oeffnen: 'Ouvre Lumen une fois, puis le contenu apparaîtra ici.', wetter: 'Météo', wetteralt: 'Ouvre la météo dans Lumen pour la charger.', hochtief: 'Max. {0}°, min. {1}°', webapps: 'Mes web apps', keineapps: 'Ajoute des web apps dans Lumen, elles apparaîtront ici.' },
  it: { heute: 'Oggi', morgen: 'Domani', frei: 'Nessun impegno oggi', ganz: 'tutto il giorno', mehr: 'e altri {0}', naechster: 'Prossimo impegno', termine: 'Impegni', aufgaben: 'Attività', alles: 'Tutto fatto', geschuetzt: 'Protetto in Lumen', oeffnen: 'Apri Lumen una volta e i contenuti appariranno qui.', wetter: 'Meteo', wetteralt: 'Apri il meteo in Lumen per caricarlo.', hochtief: 'Max {0}°, min {1}°', webapps: 'Le mie web app', keineapps: 'Aggiungi web app in Lumen e appariranno qui.' },
};

// Quellen der Tagesworte, für die das Wörterbuch keinen Eintrag hat
const NAMEN = {
  en: { 'Hl. Pater Pio': 'St Padre Pio', 'Gebet nach dem Hl. Franz von Assisi': 'Prayer after St Francis of Assisi', 'Hl. Bruder Klaus': 'St Nicholas of Flüe', 'Hl. Faustyna Kowalska': 'St Faustina Kowalska', 'Hl. Carlo Acutis': 'St Carlo Acutis' },
  fr: { 'Hl. Pater Pio': 'St Padre Pio', 'Gebet nach dem Hl. Franz von Assisi': 'Prière d’après St François d’Assise', 'Hl. Bruder Klaus': 'St Nicolas de Flüe', 'Hl. Faustyna Kowalska': 'Ste Faustine Kowalska', 'Hl. Carlo Acutis': 'St Carlo Acutis' },
  it: { 'Hl. Pater Pio': 'S. Pio da Pietrelcina', 'Gebet nach dem Hl. Franz von Assisi': 'Preghiera ispirata a S. Francesco d’Assisi', 'Hl. Bruder Klaus': 'S. Nicola di Flüe', 'Hl. Faustyna Kowalska': 'S. Faustina Kowalska', 'Hl. Carlo Acutis': 'S. Carlo Acutis' },
};

// Evangelium und Heilige folgen der Messordnung, die Lumen voreinstellt (STANDARD in messe-1962.js).
// Die Wahl auf der Seite «Heute» kennt das Widget nicht: Es liest nur diese Dateien.
const messe = heilige => laden(['kirchenjahr.js', 'lesungen.js', heilige, 'messe-1962.js'], 'window');
const M = messe('heilige.js'), kirchenjahr = M.lumenKirchenjahr;
const mittag = tag => { const [j, m, d] = tag.split('-').map(Number); return new Date(j, m - 1, d, 12); };

/** Heilige je Kalendertag ohne Jahr: der Name, der in den nächsten Jahren am häufigsten gilt. Tage ohne Heiligen fehlen (Texte.swift). */
function heiligeJeTag(W, t) {
  const zahl = {}, aus = {};
  for (const d = new Date(2026, 0, 1, 12); d.getFullYear() < 2046; d.setDate(d.getDate() + 1)) {
    const h = W.lumenHeiliger(d); if (!h) continue;
    const k = (d.getMonth() + 1) + '-' + d.getDate(), z = zahl[k] || (zahl[k] = {});
    z[h[0]] = (z[h[0]] || 0) + 1;
  }
  for (const [k, z] of Object.entries(zahl)) aus[k] = t(Object.keys(z).sort((a, b) => z[b] - z[a])[0]);
  return aus;
}

/** Kürzt an einer Stelle, an der man Luft holt: Satzende, sonst Komma, sonst Wortende. */
function kurz(text, max) {
  if (text.length <= max) return text;
  const t = text.slice(0, max);
  const satz = Math.max(...['.', '!', '?'].map(z => t.lastIndexOf(z + ' ')), /[.!?]$/.test(t) ? max - 1 : -1);
  if (satz > max * 0.45) return t.slice(0, satz + 1);
  const pause = Math.max(...[';', ',', ':'].map(z => t.lastIndexOf(z + ' ')));
  return t.slice(0, pause > max * 0.45 ? pause : t.lastIndexOf(' ')).replace(/[\s,;:]+$/, '') + ' …';
}

for (const l of Object.keys(WORTE)) {
  const ext = l === 'de' ? '' : '.' + l, ordner = l === 'de' ? 'bibel/' : `bibel/${l}/`;
  const T = l === 'de' ? {} : JSON.parse(fs.readFileSync(path.join(ui, '..', 'i18n', l + '.json'), 'utf8'));
  const t = s => T[s] || (NAMEN[l] || {})[s] || s;
  const index = JSON.parse(lies(ordner + 'index.json'));
  const abk = new Map(index.map(b => [b[5] || b[2], b[2]]));
  // «Joh 8,12» in der Schreibweise der Sprache (wie stelle() in ui/i18n.js)
  const stelle = s => {
    const m = /^((?:\d )?[A-ZÄÖÜ][a-zäöü]*) (\d.*)$/.exec(s);
    if (!m) return t(s);
    const rest = l === 'en' ? m[2].replace(/(\d+),(\d+)([^;]*)/, (_, k, v, r) => k + ':' + v + r.replace(/\./g, ',')) : m[2];
    return (abk.get(m[1]) || m[1]) + ' ' + rest.replace(/-/g, '–');
  };
  const buecher = {}, buch = n => buecher[n] || (buecher[n] = new Map(JSON.parse(lies(`${ordner}${n}.json`))));

  const evangelium = {};
  for (const tag of Object.keys(M.LUMEN_LESUNGEN)) {
    const ev = M.lumenLesungen(mittag(tag)).r.find(r => r[0] === 'ev');
    let text = ''; const da = new Set();
    for (const [c1, v1, c2, v2] of (ev && ev[3]) || []) for (let c = c1; c <= c2; c++) for (const [v, vers] of buch(ev[2]).get(c) || []) {
      if ((c === c1 && v < v1) || (c === c2 && v > v2) || da.has(c + ':' + v)) continue;
      da.add(c + ':' + v); text += vers + ' ';
    }
    text = text.replace(/\s*\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const kj = kirchenjahr(mittag(tag));
    evangelium[tag] = [stelle(ev[1]), kurz(text, 125), kurz(text, 360), t(kj.zeit), kj.farbCode, ev[1].replace(/^((?:\d )?\S+ \d+,\d+).*$/, '$1')];
  }
  const heilige = heiligeJeTag(messe(`heilige${ext}.js`), t);
  // Gleiche Reihenfolge wie lumenWord() in der App; null = heute lieber ein anderes Wort zeigen
  const worte = laden([`verses${ext}.js`], 'VERSES').map(([text, ref]) => PRIVAT.includes(ref) ? null : [text, stelle(ref), /\d,\d/.test(ref) ? ref : '']);
  const daten = { t: { ...WORTE[l], ...EIGENE[l] }, evangelium, heilige, worte };
  fs.writeFileSync(path.join(ziel, `Texte-${l}.json`), JSON.stringify(daten));
}
