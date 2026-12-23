// Werbeblocker am iPhone: Entscheide und Cookie-Regeln, läuft in JavaScriptCore (Werbeblocker.swift). Gebündelt nach
// iphone-app/WebEigen/werbeblocker-kern.js. Die Werbung selbst sperrt WebKit mit den Regeln aus build/werbeblocker-ios.mjs.
const { filterCompactRules, evalSnippets } = require('@duckduckgo/autoconsent');
const S = require('../lib/werbe-seiten');
let regeln = null, liste = null, allgemein = null;
const host = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.hostname.replace(/^www\./, '') : ''; } catch { return ''; } };
const passt = (h, l) => (l || []).some(a => h === a || h.endsWith('.' + a));
const heikel = u => S.anmeldeSeite(u) || S.zahlungsSeite(u) || S.istPruefung(u);

exports.host = host;
exports.passt = (u, l) => { const h = host(u); return !!h && passt(h, l); };
/** Gelten die Sperrregeln auf dieser Seite? */
exports.wirkt = (u, p) => { const h = host(u); return !!(p.an && h && !heikel(u) && !S.ytHost(u) && !passt(h, p.ausnahmen)); };
// heuristicMode 'reject': auf unbekannten Seiten nur «Ablehnen» drücken, nie ein blosses «OK» (das wäre eine Zustimmung)
/** Soll Lumen hier Cookie-Hinweise ablehnen? u: Rahmen, oben: Seite in der Adresszeile */
const cookiesAn = (u, oben, p) => { const h = host(u), o = host(oben) || h; return !!(p.an && p.cookies && h && !heikel(u) && !heikel(oben) && !passt(o, p.ausnahmen) && !passt(o, p.cookieAus) && !passt(h, p.cookieAus)); };
exports.cookiesAn = cookiesAn;
exports.laden = (r, l) => { regeln = JSON.parse(r); liste = JSON.parse(l); allgemein = new Set(liste.a); };
exports.cookies = (u, oben, istOben, p) => {
  if (!regeln || !cookiesAn(u, oben, p)) return '';
  return JSON.stringify({
    config: { enabled: true, autoAction: 'optOut', disabledCmps: [], enablePrehide: true, enableCosmeticRules: true, enableGeneratedRules: true, enableHeuristicDetection: true, enablePopupMutationObserver: true, detectRetries: 20, isMainWorld: false, prehideTimeout: 2000, heuristicMode: 'reject', logs: { lifecycle: false, rulesteps: false, detectionsteps: false, evals: false, errors: false, messages: false, waits: false } },
    rules: { autoconsent: [], compact: filterCompactRules(regeln, { url: u, mainFrame: !!istOben }) }
  });
};
/** Prüfschritt von Autoconsent, der in der Welt der Seite laufen muss: nur bekannte, fest mitgelieferte */
exports.pruefschritt = id => Object.prototype.hasOwnProperty.call(evalSnippets, id) ? '(' + evalSnippets[id].toString() + ')()' : '';
exports.ausblenden = (u, oben, namen, p) => {
  if (!liste || !cookiesAn(u, oben, p)) return '';
  const h = host(u), frei = s => !passt(h, liste.x[s]);
  const sel = namen.filter(n => typeof n === 'string' && allgemein.has(n) && frei(n));
  for (let t = h; t.includes('.'); t = t.slice(t.indexOf('.') + 1)) sel.push(...(liste.s[t] || []).filter(frei));
  return sel.map(s => s + '{display:none!important}').join('\n'); // je Selektor eine Regel: ein ungültiger verdirbt die anderen nicht
};
