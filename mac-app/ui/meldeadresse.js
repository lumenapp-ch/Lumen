// Welche Adresse «War diese Sperre richtig?» auf der Sperrseite zeigt und nach der Zustimmung sendet (Mac, Windows, iPhone).
// So wenig wie möglich: ohne Zugangsdaten, ohne alles nach ? # ; und =, ohne Suchwörter, Mail-Adressen und lange Kennungen.
// Für Geräte im eigenen Netz kommt '' zurück, dann fragt Lumen gar nicht. Geprüft in test/meldeadresse-test.js.
(function () {
  'use strict';
  const SUCHE = /^(search|suchen?|such-?ergebnisse?|recherche[rs]?|cerca|ricerca|find|query|results?|q|s)$/, SUCHE_MIT = /^(search|suchen?|recherche[rs]?|cerca|ricerca)(?=[-_.:+ ])/;
  const NETZ = /(^|\.)(localhost|local|lan|home|internal|intranet|corp|box|arpa|invalid)$/;
  const klar = s => { for (let i = 0; i < 3 && /%[0-9a-f]{2}/i.test(s); i++) { try { s = decodeURIComponent(s); } catch { break; } } return s; };
  function kennung(t) {
    if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(t)) return true;
    const gemischt = x => /[a-z]/.test(x) && /[A-Z]/.test(x) && /\d/.test(x);
    if (t.length >= 20 && gemischt(t) && (t.match(/[a-z]\d|\d[a-z]/gi) || []).length > 1) return true;
    return t.split(/[^\p{L}\p{N}]+/u).some(x => x.length >= 32 || /\d{12}/.test(x) || (x.length >= 16 && /\d/.test(x) && /\p{L}/u.test(x)) || (x.length >= 10 && gemischt(x)));
  }
  function meldeadresse(url) {
    let u; try { u = new URL(url); } catch { return ''; }
    const host = u.hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
    if (!/^https?:$/.test(u.protocol) || !host.includes('.') || host.includes('[') || /^[\d.]+$/.test(host) || NETZ.test(host)) return '';
    const teile = [];
    for (const roh of klar(u.pathname).split(/[?#]/)[0].split('/')) {
      const t = roh.split(/[;=]/)[0].replace(/[\p{C}\p{Z}]+/gu, ' ').trim(), klein = t.toLowerCase(), mit = SUCHE_MIT.exec(klein);
      if (t) teile.push(mit ? t.slice(0, mit[0].length) : /\S@\S/.test(t) || kennung(t) ? '…' : t);
      if (mit || SUCHE.test(klein)) break;
    }
    const a = [host, ...teile].join('/');
    return a.length > 160 ? a.slice(0, 159) + '…' : a;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = meldeadresse; else window.lumenMeldeadresse = meldeadresse;
})();
