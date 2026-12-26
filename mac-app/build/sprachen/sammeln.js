// Sammelt alle deutschen Texte, die Lumen anzeigt, und meldet, welche in einer Sprache fehlen.
// Für Seiten und Skripte läuft dabei der echte Übersetzer der App (ui/i18n.js) in jsdom, damit die Prüfung
// genau dasselbe findet wie die App: Muster {0}, Zahlen #, Bibelstellen, Sätze mit <b>.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const acorn = require('acorn');
const { JSDOM } = require('jsdom');

const L3 = ['en', 'fr', 'it'];
const norm = s => String(s).replace(/\s+/g, ' ').trim();

// ---------- Ist es ein Text für Menschen? ----------
// Ein kurzes Muster («{0} von {1}») kann einen ganzen Satz erwischen, dann bleibt der Rest deutsch: Diese Wörter gibt es nur auf Deutsch
const HALB = /(?<![\p{L}])(und|oder|nicht|mit|für|eine|einen|einem|einer|ist|sind|dich|dein|deine|deinen|deiner|deinem|ich|wir|auf|zum|zur|beim|wird|kann|kannst|auch|noch|wenn|nach|über|schon|jeden|keine|damit)(?![\p{L}])/u;
const WORT = /(?<![\p{L}])(der|die|das|den|dem|des|und|oder|nicht|mit|für|ein|eine|einen|einem|einer|ist|sind|du|dir|dich|dein|deine|deinen|deiner|deinem|ich|wir|er|sie|es|auf|zu|zum|zur|von|vom|im|in|am|an|bei|nach|vor|aus|über|unter|wird|werden|kann|kein|keine|noch|hier|alle|alles|neu|neue|neuer|neues|nur|schon|wenn|dass|heute|morgen|jetzt|immer|bitte|öffnen|speichern|löschen|wählen|suchen|zeigen|schliessen|abbrechen|ändern|hinzufügen|entfernen|Tage?|Uhr|Seite|Woche|Minuten?|Stunden?)(?![\p{L}])/u;
function rauschen(k) {
  const t = k.replace(/\{\d\}|%@|%lld/g, '').trim();
  if (!/\p{L}{2,}/u.test(t)) return true;
  if (/!important|=>|\$\(|\/usr\/|\/bin\/|\bfunction\b|document\.|window\.|querySelector|\bconst\b|\bvar\(|https?:\/\/|launchctl|\.plist|@media|osascript|tell application/i.test(t)) return true;
  if (/^[.#@[\w-][\w\s.#>:,\-()[\]="'*~+^$]*$/.test(t) && !WORT.test(t) && !/^\p{Lu}[\p{Ll}-]+( [\p{L}-]+)*[.!?:…]?$/u.test(t)) return true;
  if (/[;{}]/.test(t) && /[\w-]+:\s*[\w#.-]+/.test(t) && !/[.!?] \p{Lu}/u.test(t)) return true;
  if (/^[\p{Ll}\d_\-./#]+$/u.test(t)) return true; // ein Wort klein geschrieben: Kennung oder Teil eines Satzes
  if (/^(?:(?:\d )?\p{Lu}\p{Ll}* \d[\d,.;\- ]*\/{0,2})+$/u.test(t)) return true; // nur Schriftstellen («Röm 13,11-14/Lk 21,25-33»), Lumen schreibt sie selbst um
  if (/^(if|try|for|return|const) ?[({]|^\/\/|^# /.test(t)) return true;
  return false;
}
// Deutsch erkennbar: Umlaut, häufiges Wort oder ein einzelnes grossgeschriebenes Wort (Beschriftung)
const deutsch = k => /[äöüÄÖÜß«»]|\bz\. B\./.test(k) || WORT.test(k) || /^\p{Lu}\p{Ll}{2,}(-\p{L}+)?[.!?:…]?$/u.test(k.trim());

// ---------- Texte aus JavaScript ----------
function jsTexte(src, name) {
  let ast;
  const o = { ecmaVersion: 'latest', allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, locations: true };
  try { ast = acorn.parse(src, { ...o, sourceType: 'script' }); } catch { try { ast = acorn.parse(src, { ...o, sourceType: 'module' }); } catch (e) { throw new Error(name + ': ' + e.message); } }
  const out = new Map(), done = new WeakSet();
  const raus = (s, n) => { if (s && /\p{L}{2,}/u.test(s) && !out.has(s)) out.set(s, n.loc.start.line); };
  // Eine Kette wird zu einer Liste von Teilen; ein Teil ist fester Text, ein Wert {n} oder eine Wahl (a ? 'x' : 'y')
  const tpl = n => { const r = []; n.quasis.forEach((q, i) => { r.push({ s: q.value.cooked ?? q.value.raw, n: q }); if (i < n.expressions.length) r.push(...flach(n.expressions[i], true)); }); return r; };
  const hatText = n => n.type === 'Literal' ? typeof n.value === 'string' : n.type === 'TemplateLiteral' || (n.type === 'BinaryExpression' && n.operator === '+' && (hatText(n.left) || hatText(n.right))) || (n.type === 'ConditionalExpression' && (hatText(n.consequent) || hatText(n.alternate)));
  const flach = (n, inTpl) => {
    if (n.type === 'BinaryExpression' && n.operator === '+' && (!inTpl || hatText(n))) return [...flach(n.left), ...flach(n.right)];
    if (n.type === 'Literal' && typeof n.value === 'string') return [{ s: n.value, n }];
    if (n.type === 'TemplateLiteral') { done.add(n); return tpl(n); }
    if (n.type === 'ConditionalExpression' && hatText(n)) return [{ wahl: [flach(n.consequent, true), flach(n.alternate, true)] }];
    if (n.type === 'LogicalExpression' && n.operator !== '&&' && hatText(n.right)) return [{ wahl: [[{ x: true }], flach(n.right, true)] }];
    return [{ x: true }];
  };
  const jeder = (teile, f) => teile.forEach(t => { if (t.wahl) t.wahl.forEach(w => jeder(w, f)); else f(t); });
  // Alle Fassungen einer Kette mit Wahl-Stellen (höchstens 32, darüber gehen alle Stellen gemeinsam)
  const fassungen = teile => {
    let r = [[]];
    for (const t of teile) {
      if (!t.wahl) { r.forEach(x => x.push(t)); continue; }
      const w = t.wahl.flatMap(fassungen);
      if (r.length * w.length > 32) { r = r.map((x, i) => [...x, ...w[i % w.length]]); w.forEach(x => r.push([...r[0].slice(0, -1), ...x])); r = r.slice(0, 32); }
      else r = r.flatMap(x => w.map(y => [...x, ...y]));
    }
    return r;
  };
  const verbinden = (alle, n) => {
    for (const teile of fassungen(alle)) {
      let i = 0, s = '';
      for (const p of teile) s += p.x ? '{' + (i++ % 10) + '}' : p.s;
      raus(s, n);
    }
  };
  const vergleich = p => p && ((p.type === 'BinaryExpression' && /^[=!]==?$|^in$/.test(p.operator)) || p.type === 'SwitchCase');
  const lauf = (node, p) => {
    pruef(node, p);
    for (const k in node) { const v = node[k]; if (k === 'loc' || !v || typeof v !== 'object') continue; for (const c of Array.isArray(v) ? v : [v]) if (c && typeof c.type === 'string') lauf(c, node); }
  };
  const pruef = (node, p) => {
    if (done.has(node)) return;
    if (node.type === 'BinaryExpression' && node.operator === '+') {
      if (p && p.type === 'BinaryExpression' && p.operator === '+') return; // nur die äusserste Kette
      const teile = flach(node);
      let text = false; jeder(teile, x => { if (x.n) { text = true; done.add(x.n); } }); if (!text) return;
      verbinden(teile, node);
    } else if (node.type === 'TemplateLiteral') {
      if (node.quasis.some(q => done.has(q)) || (p && p.type === 'TaggedTemplateExpression')) return;
      if (p && p.type === 'BinaryExpression' && p.operator === '+') return;
      const teile = tpl(node); jeder(teile, x => x.n && done.add(x.n));
      verbinden(teile, node);
    } else if (node.type === 'Literal' && typeof node.value === 'string') {
      if (!p || p.type === 'ImportDeclaration' || vergleich(p)) return;
      if (p.type === 'BinaryExpression' && p.operator === '+') return;
      if ((p.type === 'Property' && p.key === node) || (p.type === 'MemberExpression' && p.property === node)) return;
      if (p.type === 'CallExpression' && p.arguments.includes(node)) {
        const c = p.callee, f = c.type === 'Identifier' ? c.name : c.property && c.property.name;
        if (/^(require|\$|byId|q|qs|qsa|getElementById|querySelector|querySelectorAll|createElement|addEventListener|closest|matches|includes|startsWith|endsWith|indexOf|has|invoke|send|sendSync|on|once|handle|log|warn|error|getItem|setItem|removeItem|split|RegExp|setProperty|getPropertyValue|toggle|insertAdjacentHTML_)$/.test(f || '') && !(f === 'toggle' && / /.test(node.value))) return;
      }
      raus(node.value, node);
    }
  };
  lauf(ast, null);
  return out;
}

// ---------- Der Übersetzer der App, der zählt, was er nicht kennt ----------
const I18N = fs.readFileSync(path.join(__dirname, '..', '..', 'ui', 'i18n.js'), 'utf8');
class Uebersetzer {
  constructor(lang, T) {
    this.dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { runScripts: 'outside-only' });
    const w = this.dom.window; this.w = w; this.fehlt = new Set();
    w.LUMEN_LANG = lang; w.LUMEN_T = T;
    let tiefe = 0; this.halb = new Set(); // halb: Ein Muster hat den ganzen Absatz getroffen, auch einen mit <b>, und der Rest bleibt deutsch
    w.__such = (k, f) => { tiefe++; try { const v = f(k); if (tiefe === 1) { if (v === undefined) this.fehlt.add(k); else if (HALB.test(v) && HALB.test(k) && v !== k && w.LUMEN_T[k] === undefined) this.halb.add(k); } return v; } finally { tiefe--; } };
    const src = I18N.replace('function such(k) {', 'function such(k) { return window.__such(k, such0); }\n  function such0(k) {');
    if (src === I18N) throw new Error('ui/i18n.js ist anders aufgebaut: such(k) nicht gefunden');
    w.eval(src);
  }
  // Liefert alles, was in diesem Text nicht übersetzt würde. Eingesetzte Werte {0} können Text, Zahl oder leer sein:
  // es fehlt nur, was in jedem dieser Fälle fehlt. absaetze: wie lib/i18n.js Absätze einzeln übersetzen (Dialoge).
  text(s, absaetze) {
    if (absaetze && /\n/.test(s) && this.roh(s).length) return s.split(/\n+/).flatMap(x => this.text(x));
    const a = this.roh(s);
    if (!a.length || !/\{\d\}/.test(s)) return a;
    const kern = k => k.replace(/\{\d\}|\b7\b/g, '').replace(/[\s.,:·]+/g, ' ').trim();
    let rest = a;
    for (const w of ['7', '']) { const m = new Set(this.roh(s.replace(/\{\d\}/g, w)).map(kern)); rest = rest.filter(k => m.has(kern(k))); }
    return rest;
  }
  roh(s) {
    this.fehlt.clear(); this.halb.clear();
    if (/<[a-z!/]|&\w+;/i.test(s)) {
      const d = this.w.document.createElement('div'); d.innerHTML = s;
      d.querySelectorAll('script,style').forEach(x => x.remove());
      this.w.lumenUebersetzen(d);
    } else this.w.t(s);
    return this.ergebnis();
  }
  seite(html) {
    this.fehlt.clear(); this.halb.clear();
    const d = new this.w.DOMParser().parseFromString(html, 'text/html');
    d.querySelectorAll('script,style,link').forEach(x => x.remove());
    this.w.lumenUebersetzen(d.documentElement);
    return this.ergebnis();
  }
  // Ganze Sätze mit <b> usw., die nicht als Ganzes bekannt sind, übersetzt die App stückweise: nur die Stücke zählen
  ergebnis() { return [...[...this.fehlt].map(norm).filter(k => !/<[a-z]/i.test(k)), ...[...this.halb].map(norm)]; }
}

module.exports = { L3, norm, rauschen, deutsch, jsTexte, Uebersetzer, fs, path, vm };
