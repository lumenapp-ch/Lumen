// Welche Lumen-Seiten die Einführung zeigt. n Name des Bildes, ar 2/3: eigene Bilder für «ohne» (und «christlich»), modus: auch ohne den Kampf (Modus «glaube»),
// ziel: anderer Ordner als art, z: erklärte Stellen (Name → CSS-Auswahl; mehrere Treffer werden zusammengefasst)
'use strict';
const ANDROID = { art: 'android', w: 393, h: 688 }; // die Seiten der Mac-App mit den Anpassungen aus android-app/web
const HANDY = { art: 'ios', w: 393, h: 688 }, MAC = { art: 'mac', w: 1180, h: 800 };
const bericht = { ...HANDY, n: 'bericht', seite: 'wochenbericht', h: 768, z: { bericht: '.card' } }; // so sieht es die Vertrauensperson auf dem Handy
module.exports = [
  { ...HANDY, n: 'browser', seite: 'browser', h: 740, z: { suche: '.s', apps: '.k', menue: '#menue', not: '#not' } },
  { ...HANDY, n: 'browser-breit', seite: 'browser#breit', h: 740, z: { suche: '.s', apps: '.k', menue: '#menue' } },
  { ...HANDY, n: 'heute', seite: 'start', ar: 3, modus: 1, z: { weg: '#sk', fest: '#heuteCard', tag: '#today', wort: '.band' } },
  { ...HANDY, n: 'tagebuch', seite: 'tagebuch', ar: 2, modus: 1, z: { weg: '.card.streak', fragen: '.card.tbstart' } },
  { ...HANDY, n: 'kurse', seite: 'programm', ar: 2, modus: 1, z: { heute: '.kheute', zeit: '.kandere', mehr: '.klappliste>:nth-child(-n+2)' } },
  { ...HANDY, n: 'mehr', seite: 'mehr', ar: 2, z: { suche: '#q', favoriten: '#favTeil,#fav', themen: '.themen', einstellungen: '.box.ende' } },
  { ...HANDY, n: 'sperre', seite: 'blocked', ar: 2 },
  bericht, { ...bericht, ziel: 'mac' }, { ...bericht, ziel: 'android' },
  { ...MAC, n: 'start', seite: 'start', ar: 3, modus: 1, z: { weg: '#sk', fest: '#heuteCard', tag: '#today', wort: '.band' } },
  { ...MAC, n: 'leiste', seite: 'seitenleiste', w: 220, z: { leiste: '#oben .lab,#oben .lab~.it', hilfe: '#unten .hilfe', alle: '#unten .it:last-child' } },
  { ...MAC, n: 'tagebuch', seite: 'tagebuch', ar: 2, modus: 1, z: { weg: '.card.streak', tag: '#reiter,main section.block' } },
  { ...MAC, n: 'sperre', seite: 'blocked', ar: 2 },
  { ...ANDROID, n: 'start', seite: 'start', ar: 3, modus: 1, z: { weg: '#sk', fest: '#heuteCard' } },
  { ...ANDROID, n: 'tagebuch', seite: 'tagebuch', ar: 2, modus: 1, z: { weg: '.card.streak', tag: '#reiter,main section.block' } },
  { ...ANDROID, n: 'sperre', seite: 'blocked', ar: 2 }
];
