// Datum und Zahlen ohne ICU: nodejs-mobile kennt keine Sprachdaten. Hier stehen die Formen, die Lumen in main.js und lib/
// braucht (Wochentag, Tag, Monat, Jahr; Beträge), auf Deutsch, Französisch, Italienisch und Englisch.
// Gleich wie Node mit ICU; mac-app/test/android-test.js vergleicht beides.
'use strict';
const MONATE = {
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
};
const TAGE = {
  de: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
  fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  it: ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
};
const zz = n => String(n).padStart(2, '0');
const sprache = loc => { const l = String(Array.isArray(loc) ? loc[0] : loc || 'de').slice(0, 2).toLowerCase(); return MONATE[l] ? l : 'de'; };

function datum(d, loc, o) {
  if (isNaN(d)) return 'Invalid Date';
  if (String(loc || '').startsWith('sv')) return `${d.getFullYear()}-${zz(d.getMonth() + 1)}-${zz(d.getDate())}`;
  const l = sprache(loc); o = o || {};
  if (!o.weekday && !o.month && !o.day && !o.year) {
    if (l === 'de') return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
    const t = l === 'fr' ? '.' : '/';
    return [zz(d.getDate()), zz(d.getMonth() + 1), d.getFullYear()].join(t);
  }
  const teile = [];
  if (o.day) teile.push(d.getDate() + (l === 'de' && o.month ? '.' : ''));
  if (o.month) teile.push(MONATE[l][d.getMonth()]);
  if (o.year) teile.push(d.getFullYear());
  const rest = teile.join(' ');
  if (!o.weekday) return rest;
  const tag = TAGE[l][d.getDay()];
  return rest ? tag + (l === 'de' || o.year ? ', ' : ' ') + rest : tag;
}
const zeit = d => `${zz(d.getHours())}:${zz(d.getMinutes())}`;
function zahl(n, o) {
  const min = (o && o.minimumFractionDigits) || 0, max = o && o.maximumFractionDigits != null ? o.maximumFractionDigits : Math.max(min, 3);
  let [g, k = ''] = Math.abs(n).toFixed(max).split('.');
  while (k.length > min && k.endsWith('0')) k = k.slice(0, -1);
  return (n < 0 ? '-' : '') + g.replace(/\B(?=(\d{3})+$)/g, "'") + (k ? '.' + k : '');
}
function einrichten() {
  Date.prototype.toLocaleDateString = function (loc, o) { return datum(this, loc, o); };
  Date.prototype.toLocaleTimeString = function () { return zeit(this); };
  Date.prototype.toLocaleString = function (loc, o) { return datum(this, loc, o) + ', ' + zeit(this); };
  Number.prototype.toLocaleString = function (loc, o) { return zahl(this.valueOf(), o); };
}
module.exports = { datum, zeit, zahl, einrichten };
