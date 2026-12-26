// Einführung beim ersten Start: Rundgang (einfuehrung.js), danach «Deine ersten Schritte» zum Ausprobieren und häufige Fragen
const $ = id => document.getElementById(id);
const K = window.lumen;
const ausr = () => window.lumenAusrichtung || 'katholisch';

const I = {
  suche: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  heilig: '<ellipse cx="12" cy="4.3" rx="5" ry="1.7"/><circle cx="12" cy="11" r="3.6"/><path d="M5 21c.9-3.6 3.7-5.6 7-5.6s6.1 2 7 5.6"/>',
  buch: '<path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6z"/><path d="M6 3.5v17M9.5 8h5.5M9.5 11.5h4"/><path d="M14.5 3.5v6l1.5-1.2 1.5 1.2v-6"/>',
  haken: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  rettung: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="M6 6l3.5 3.5M18 6l-3.5 3.5M6 18l3.5-3.5M18 18l-3.5-3.5"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="m4 7.5 8 5.5 8-5.5"/>',
  werkzeug: '<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><path d="M16.75 14v5.5M14 16.75h5.5"/>',
  bild: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/>',
  handy: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  schloss: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  pfeil: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  nochmal: '<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v4.5h4.5"/>',
  haus: '<path d="M3.5 9.5L12 4l8.5 5.500zM5.500 9.500V17M10 9.500V17M14 9.500V17M18.500 9.500V17M3.500 20h17"/>'
};
const svg = (n, w) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 1.7}" stroke-linecap="round" stroke-linejoin="round">${I[n] || (window.LUMEN_SYM && window.LUMEN_SYM[n]) || ''}</svg>`;
// ---------- Erste Schritte ----------
const SCHRITTE = () => [
  { k: 'haus', i: 'haus', b: 'Dein Haus bauen', s: 'Wenige kurze Fragen: was dich trägt, wenn es schwer wird' },
  { k: 'hintergrund', i: 'bild', b: 'Ein Bild für die Startseite wählen', s: 'Aus über 300 ruhigen Bildern' },
  ausr() === 'ohne' ? null : { k: 'patron', i: 'heilig', b: 'Deinen Patron wählen', s: 'Ein Begleiter durchs Jahr' },
  { k: 'tagebuch', i: 'buch', b: 'Den ersten Tagebucheintrag machen', s: 'Routine und Ziele für heute' },
  { k: 'mail', i: 'mail', b: 'Mail einrichten', s: 'Deine Adressen in Lumen lesen' },
  { k: 'werkzeuge', i: 'werkzeug', b: 'Startseite und Seitenleiste ordnen', s: 'Deine wichtigsten Symbole' },
  { k: 'webapp-neu', i: 'werkzeug', b: 'Eine eigene Web-App hinzufügen', s: window.lumenIOS ? 'Zum Beispiel YouTube: Plus auf der Browser-Startseite, dann einschalten' : 'Zum Beispiel YouTube: Alle Werkzeuge → Web-App hinzufügen → youtube.com' },
  { k: 'suche', i: 'suche', b: 'Die Schnellsuche ausprobieren', s: 'Drück ⌘ K und tipp «Wetter»' },
  { k: 'begleiter', i: 'handy', b: 'Den Begleiter verbinden', s: 'Mit deiner Vertrauensperson' }
].filter(Boolean);

const SPEICHER = 'lumenEinfuehrung';
const zustand = (() => { try { return JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch { return {}; } })();
zustand.erledigt = zustand.erledigt || {};
const merken = () => { try { localStorage.setItem(SPEICHER, JSON.stringify(zustand)); } catch {} };

function oeffne(k) {
  zustand.erledigt[k] = true; merken();
  if (K && K.ui) K.ui('einfuehrungOeffne', k);
}

// ---------- Rundgang (einfuehrung.js) ----------
// Drei Schritte zum Schluss, alle übrigen stehen unter «Deine ersten Schritte»
const ERSTE = () => [
  { k: 'haus', sym: 'home', b: 'Dein Haus bauen', s: 'Was dich trägt, wenn es schwer wird' },
  { k: 'begleiter', sym: 'begleiten', b: 'Vertrauensperson verbinden', s: 'Mit einem Link auf ihr Handy' },
  { k: 'hintergrund', sym: 'darstellung', b: 'Dein Bild wählen', s: 'Über 300 ruhige Bilder' }
].map(x => ({ ...x, fertig: !!zustand.erledigt[x.k] }));
let tour = null;
function rundgang() {
  $('start').classList.add('hidden'); $('tour').classList.remove('hidden');
  if (tour) return tour.start();
  tour = window.lumenEinfuehrung({ ort: $('tour'), schritte: ERSTE, oeffne, alle: zuStart, lumen: () => K && K.ui('closeToBrowser'),
    stand: n => { zustand.kapitel = n; merken(); }, fertig: () => { zustand.tourFertig = true; merken(); } });
}

function zuStart() {
  if (tour) tour.ruhe();
  zustand.tourFertig = true; merken();
  $('tour').classList.add('hidden'); $('start').classList.remove('hidden'); window.scrollTo(0, 0);
  zeigeStart();
}
function zeigeStart() {
  const l = SCHRITTE(), fertig = l.filter(x => zustand.erledigt[x.k]).length;
  $('schritte').innerHTML = l.map(x => `<button class="sch ${zustand.erledigt[x.k] ? 'fertig' : ''}" data-k="${x.k}"><span class="si">${svg(x.i)}</span><span class="st"><b>${x.b}</b><small>${x.s}</small></span><span class="hak">${svg('haken', 2.6)}</span></button>`).join('');
  $('ringT').textContent = `${fertig}/${l.length}`;
  $('ringI').style.strokeDashoffset = String(220 - 220 * fertig / l.length);
  $('startLead').textContent = fertig === l.length ? 'Geschafft! Lumen ist eingerichtet. Diese Seite findest du jederzeit unter Hilfe oder mit ⌘ K.' : 'Ein paar Minuten, und Lumen ist ganz deins. Tippe auf einen Schritt, um ihn gleich zu machen.';
}
$('schritte').onclick = e => { const b = e.target.closest('.sch'); if (!b) return; oeffne(b.dataset.k); zeigeStart(); };
$('nochmal').innerHTML = svg('nochmal', 2) + 'Rundgang nochmals ansehen';
$('nochmal').onclick = rundgang;
$('ds').innerHTML = svg('schloss', 2) + 'Datenschutz und Bedingungen';
$('ds').onclick = () => K && K.ui('openDatenschutz');
// Hilfeseite der Lumen-Website (in der Sprache der App), öffnet als Tab im Lumen-Browser
$('hilfeWeb').innerHTML = svg('rettung', 2) + 'Hilfe im Internet';
$('hilfeWeb').onclick = () => K && K.ui('openLink', 'https://lumenapp-ch.github.io/Lumen/' + ({ fr: 'fr/', it: 'it/', en: 'en/' }[window.LUMEN_LANG] || '') + 'hilfe.html');
$('zumBrowser').innerHTML = svg('pfeil', 2) + 'Zum Browser';
$('zumBrowser').onclick = () => K && K.ui('closeToBrowser');

// Ausrichtung und Modus kommen von look.js: Texte danach neu aufbauen
const neuAufbauen = () => { if ($('start').classList.contains('hidden')) { if (tour) tour.neu(); } else zeigeStart(); };
document.addEventListener('lumen-ausrichtung', neuAufbauen);
window.lumenModus = neuAufbauen;
window.addEventListener('focus', () => { if (!$('start').classList.contains('hidden')) zeigeStart(); else if (tour) tour.liste(); });

if (location.hash === '#tasten') { // Tastenkürzel-Übersicht (Hilfe-Menü, ⌘/): ohne den Rundgang als gesehen zu merken
  $('tour').classList.add('hidden'); $('start').classList.remove('hidden'); zeigeStart();
  const t = $('tasten'); t.open = true; setTimeout(() => { t.scrollIntoView({ block: 'start' }); t.querySelector('summary').focus(); }, 50);
} else if (location.hash === '#schritte' || (zustand.tourFertig && location.hash !== '#rundgang')) zuStart(); else rundgang();
