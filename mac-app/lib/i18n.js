// Lumen in vier Sprachen: Sprache wählen, Wörterbuch laden, Texte im Hauptprozess übersetzen
// (Menüs, Dialoge, Mitteilungen) und den Seiten ihr Wörterbuch (sprache.js) und Inhalte je Sprache geben.
// Die Wörterbücher i18n/fr.json, it.json, en.json ordnen jedem deutschen Text die Übersetzung zu.
// «{0}» steht für einen eingesetzten Wert, «#» für eine Zahl.
'use strict';
const fs = require('fs');
const path = require('path');

const SPRACHEN = ['de', 'fr', 'it', 'en'];
const DIR = path.join(__dirname, '..', 'i18n');
let sprache = 'de', land = '', T = {}, roh = {}, leer = true, muster = [], skript = null;
const WIN = process.platform === 'win32' || !!(process.env.LUMEN_TEST && process.env.LUMEN_TEXTE_WIN);

const ANDROID = process.platform === 'android' || !!(process.env.LUMEN_TEST && process.env.LUMEN_TEXTE_ANDROID);

const norm = s => String(s).replace(/\s+/g, ' ').trim();
const NUM = /\d+(?:[.,'’:]\d+)*/g;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function setzen(l) {
  sprache = SPRACHEN.includes(l) ? l : 'de';
  T = {};
  if (sprache !== 'de') { try { T = JSON.parse(fs.readFileSync(path.join(DIR, sprache + '.json'), 'utf8')); } catch {} }
  roh = T;
  // Windows: aus den Mac-Texten die Fassung für Windows machen (PC, Windows-Einstellungen, Windows Hello …)
  // Android ebenso (Handy, Android-Einstellungen, Gesicht oder Finger …)
  if (WIN || ANDROID) {
    try {
      const alle = sprache === 'de' ? Object.keys(JSON.parse(fs.readFileSync(path.join(DIR, 'en.json'), 'utf8'))) : Object.keys(T);
      T = (ANDROID ? require('./android/texte') : require('./win/texte')).anpassen(T, sprache, alle);
    } catch {}
  }
  muster = [];
  for (const k in T) if (/\{\d\}/.test(k)) muster.push([new RegExp('^' + esc(k).replace(/\\\{(\d)\\\}/g, '(.*?)') + '$'), T[k], k.replace(/\{\d\}/g, '').length]);
  muster.sort((a, b) => b[2] - a[2]); // genauere Muster (mehr fester Text) zuerst, sonst schnappt «{0} von {1}» ganze Sätze weg
  leer = !Object.keys(T).length;
  skript = null;
  return sprache;
}

// Land aus den Geräteeinstellungen (z. B. «CH»), nur für die Notrufnummern. Es bleibt auf dem Gerät.
function landSetzen(code) {
  land = /^[A-Z]{2}$/i.test(code || '') ? String(code).toUpperCase() : '';
  skript = null;
  return land;
}

// Sprache des Systems: Deutsch, Französisch, Italienisch oder Englisch (sonst Englisch)
function systemSprache(app) {
  let liste = [];
  try { liste = app.getPreferredSystemLanguages(); } catch {}
  if (!liste || !liste.length) { try { liste = [app.getLocale()]; } catch {} }
  for (const x of liste || []) { const k = String(x).toLowerCase().slice(0, 2); if (SPRACHEN.includes(k)) return k; }
  return 'en';
}

function such(k) {
  if (!k || !/\p{L}/u.test(k)) return undefined;
  let v = T[k];
  if (v !== undefined) return v;
  const zahlen = [];
  const kn = k.replace(NUM, m => { zahlen.push(m); return '#'; });
  if (zahlen.length && T[kn] !== undefined) { let i = 0; return T[kn].replace(/#/g, () => zahlen[i++] ?? '#'); }
  for (const [re, val] of muster) {
    const m = re.exec(k);
    if (m) return val.replace(/\{(\d)\}/g, (_, i) => { const x = m[+i + 1]; const y = such(norm(x)); return y === undefined ? x : y; });
  }
  return undefined;
}
function t(s) {
  if (leer || s == null || typeof s !== 'string') return s;
  // mehrzeilige Texte absatzweise übersetzen (Dialoge)
  if (/\n/.test(s)) { const ganz = such(norm(s)); if (ganz !== undefined) return ganz; return s.split(/(\n+)/).map(x => /^\n+$/.test(x) ? x : t(x)).join(''); }
  const v = such(norm(s));
  return v === undefined ? s : s.match(/^\s*/)[0] + v + s.match(/\s*$/)[0];
}

const seitenSkript = w => 'window.LUMEN_LANG=' + JSON.stringify(sprache) + ';window.LUMEN_LAND=' + JSON.stringify(land) + ';window.LUMEN_T=' + JSON.stringify(w) + ';';
// sprache.js für die Lumen-Seiten
// «roh»: unverändertes Wörterbuch für die Rechtstexte (sie nennen Mac und Windows schon selbst)
function sprachSkript(ohneAnpassung = false) {
  if (ohneAnpassung) return seitenSkript(roh);
  if (skript === null) skript = seitenSkript(T);
  return skript;
}

// Inhalte je Sprache: «heilige.js» → «heilige.fr.js», «bibel/12.json» → «bibel/fr/12.json», wenn vorhanden
function lokaleDatei(file) {
  if (sprache === 'de') return file;
  const dir = path.dirname(file), base = path.basename(file);
  const ext = path.extname(base);
  const a = path.join(dir, base.slice(0, base.length - ext.length) + '.' + sprache + ext);
  if (fs.existsSync(a)) return a;
  const b = path.join(dir, sprache, base);
  if (path.basename(dir) === 'bibel' && fs.existsSync(b)) return b;
  return file;
}

// Menüs, Dialoge und Mitteilungen des Hauptprozesses übersetzen
function menuText(items) {
  if (!Array.isArray(items)) return items;
  return items.map(it => {
    if (!it || typeof it !== 'object') return it;
    const n = { ...it };
    if (n.eigen) delete n.eigen; // eigene Namen der Person (Gruppe, Ordner, Seitentitel): nie übersetzen, «&» ist unter Windows sonst eine Taste
    else for (const k of ['label', 'sublabel', 'toolTip']) if (typeof n[k] === 'string') n[k] = t(n[k]);
    if (Array.isArray(n.submenu)) n.submenu = menuText(n.submenu);
    return n;
  });
}
function dialogText(o) {
  if (!o || typeof o !== 'object') return o;
  const n = { ...o };
  for (const k of ['title', 'message', 'detail', 'checkboxLabel', 'buttonLabel', 'nameFieldLabel', 'prompt']) if (typeof n[k] === 'string') n[k] = t(n[k]);
  if (Array.isArray(n.buttons)) n.buttons = n.buttons.map(t);
  if (Array.isArray(n.filters)) n.filters = n.filters.map(f => ({ ...f, name: t(f.name) }));
  return n;
}
function einhaengen(electron) {
  const { Menu, dialog, Notification } = electron;
  const bft = Menu.buildFromTemplate.bind(Menu);
  Menu.buildFromTemplate = tpl => bft(menuText(tpl));
  for (const f of ['showMessageBox', 'showMessageBoxSync', 'showOpenDialog', 'showOpenDialogSync', 'showSaveDialog', 'showSaveDialogSync']) {
    const o = dialog[f].bind(dialog);
    dialog[f] = (...a) => { if (a.length && a[0] && typeof a[0] === 'object' && !a[0].webContents && !a[0].id) a[0] = dialogText(a[0]); else if (a[1]) a[1] = dialogText(a[1]); return o(...a); };
  }
  const eb = dialog.showErrorBox.bind(dialog);
  dialog.showErrorBox = (a, b) => eb(t(a), t(b));
  class LNotification extends Notification {
    constructor(o) { super(o && typeof o === 'object' ? { ...o, title: t(o.title), body: t(o.body), subtitle: t(o.subtitle) } : o); }
  }
  return { Notification: LNotification };
}

// Anführungszeichen der gewählten Sprache
const QUOTES = { fr: ['«\u00a0', '\u00a0»'], en: ['“', '”'] };
const zitat = s => { const q = QUOTES[sprache] || ['«', '»']; return q[0] + s + q[1]; };

const LOCALES = { de: 'de-CH', fr: 'fr-CH', it: 'it-CH', en: 'en-GB' };
module.exports = { SPRACHEN, setzen, landSetzen, land: () => land, sprache: () => sprache, locale: () => LOCALES[sprache] || 'de-CH', systemSprache, t, zitat, sprachSkript, lokaleDatei, einhaengen, menuText, dialogText };
