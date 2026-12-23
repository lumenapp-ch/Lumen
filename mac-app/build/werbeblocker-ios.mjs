// Werbeblocker fürs iPhone: übersetzt offene Filterlisten in Regeln für WebKit (WKContentRuleList) und bündelt
// DuckDuckGo-Autoconsent. Nur EasyList-Listen (CC BY-SA 3.0): Die uBlock-Listen stehen allein unter der GPL-3.0, die sich
// mit den Bedingungen des App Store nicht verträgt.
// Aufruf (mit Internet): node build/werbeblocker-ios.mjs [Ordner mit den Listen]   — Lumen selbst lädt nie Listen nach.
import * as esbuild from 'esbuild';
import path from 'node:path'; import fs from 'node:fs'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(APP, '../iphone-app/WebEigen');
const require = createRequire(APP + '/package.json');
const { SICHER_HOSTS } = require('./lib/werbe-seiten.js');
const EL = 'https://raw.githubusercontent.com/ghostery/adblocker/master/packages/adblocker/assets/easylist/';
const QUELLEN = { easylist: EL + 'easylist.txt', easyprivacy: EL + 'easyprivacy.txt', 'easylist-cookie': EL + 'easylist-cookie.txt',
  germany: 'https://raw.githubusercontent.com/easylist/easylistgermany/gh-pages/easylistgermany.txt' };
const MAX = 140000; // WebKit nimmt höchstens 150 000 Regeln je Liste

const ALLE_ARTEN = ['image', 'style-sheet', 'script', 'font', 'media', 'svg-document', 'fetch', 'websocket', 'ping', 'other', 'raw'];
const ART = { script: ['script'], image: ['image', 'svg-document'], stylesheet: ['style-sheet'], font: ['font'], media: ['media'],
  xmlhttprequest: ['fetch', 'raw'], websocket: ['websocket'], ping: ['ping'], other: ['other'], object: ['other'], subdocument: ['document'] };
const HOST = /^(?=.{1,253}$)([a-z0-9_-]+\.)+[a-z][a-z0-9-]*$|^\d{1,3}(\.\d{1,3}){3}$/;

/** Muster einer Netz-Regel als WebKit-Regex, null wenn nicht übersetzbar */
export function muster(p) {
  if (/[^\x21-\x7e]/.test(p) || /^\/.+\/$/.test(p) || /[{}]/.test(p)) return null;
  let vorn = '', hinten = '';
  if (p.startsWith('||')) { vorn = '^[a-z]+://([^/:]+\\.)?'; p = p.slice(2); } else if (p.startsWith('|')) { vorn = '^'; p = p.slice(1); }
  if (p.endsWith('|')) { hinten = '$'; p = p.slice(0, -1); }
  p = p.replace(/^\*+/, m => { if (vorn) vorn += '.*'; return ''; }).replace(/\*+$/, () => { hinten = ''; return ''; });
  if (/\|/.test(p)) return null;
  const mitte = p.replace(/\*+/g, '*').replace(/[.+?$()[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\^/g, '[^a-z0-9_.%-]');
  const r = vorn + mitte + hinten;
  return r || '.*';
}

/** Eine Netz-Regel (EasyList-Schreibweise) in { regeln, frei, seiten }; null wenn WebKit sie nicht ausdrücken kann */
export function netzRegel(zeile) {
  const frei = zeile.startsWith('@@'); if (frei) zeile = zeile.slice(2);
  let p = zeile, opt = [];
  const i = zeile.lastIndexOf('$');
  if (i >= 0 && /^[a-z0-9~_-]+(=[^,]*)?(,[a-z0-9~_-]+(=[^,]*)?)*$/i.test(zeile.slice(i + 1))) { p = zeile.slice(0, i); opt = zeile.slice(i + 1).split(','); }
  const trigger = {}; let ja = new Set(), nein = new Set(), rahmen = false, keinRahmen = false, seite = '';
  for (const o of opt) {
    const [k, v] = o.split('=');
    if (k === 'third-party') trigger['load-type'] = ['third-party'];
    else if (k === '~third-party') trigger['load-type'] = ['first-party'];
    else if (k === 'match-case') trigger['url-filter-is-case-sensitive'] = true;
    else if (k === 'important') continue;
    else if (k === 'domain') {
      const d = v.toLowerCase().split('|'), gut = x => HOST.test(x);
      const mit = d.filter(x => !x.startsWith('~')), ohne = d.filter(x => x.startsWith('~')).map(x => x.slice(1));
      if (mit.length) { const m = mit.filter(gut); if (!m.length || ohne.length) return null; trigger['if-domain'] = m.map(x => '*' + x); }
      else { if (!ohne.every(gut)) return null; trigger['unless-domain'] = ohne.map(x => '*' + x); }
    }
    else if (k === 'document' || k === 'elemhide' || k === 'generichide' || k === 'genericblock') { if (!frei) return null; seite = k === 'document' ? k : seite || k; }
    else if (k === 'subdocument') rahmen = true;
    else if (k === '~subdocument') keinRahmen = true;
    else if (ART[k]) ART[k].forEach(a => ja.add(a));
    else if (k[0] === '~' && ART[k.slice(1)]) ART[k.slice(1)].forEach(a => nein.add(a));
    else return null; // popup, csp, redirect, rewrite …
  }
  const f = muster(p); if (f === null) return null;
  if (seite) { // ganze Seite ausnehmen: geht in WebKit nur über den Rechnernamen
    const m = /^\|\|([a-z0-9.-]+)\^?$/.exec(p);
    return m && HOST.test(m[1]) ? { frei: true, seite, host: m[1] } : null;
  }
  trigger['url-filter'] = f;
  const action = { type: frei ? 'ignore-previous-rules' : 'block' };
  const regeln = [];
  if (ja.size || nein.size || keinRahmen) {
    const arten = (ja.size ? [...ja] : ALLE_ARTEN).filter(a => !nein.has(a));
    if (arten.length) regeln.push({ trigger: { ...trigger, 'resource-type': arten }, action });
    const rahmenAuch = rahmen || (!ja.size && !keinRahmen);
    if (rahmenAuch) regeln.push({ trigger: { ...trigger, 'resource-type': ['document'], 'load-context': ['child-frame'] }, action });
  } else if (rahmen) regeln.push({ trigger: { ...trigger, 'resource-type': ['document'], 'load-context': ['child-frame'] }, action });
  else regeln.push({ trigger, action }); // die Seite selbst nimmt SEITE_SELBST wieder heraus
  return regeln.length ? { frei, regeln } : null;
}

const SEITE_SELBST = { trigger: { 'url-filter': '.*', 'resource-type': ['document'], 'load-context': ['top-frame'] }, action: { type: 'ignore-previous-rules' } };
const hostFrei = h => ({ trigger: { 'url-filter': muster('||' + h + '^') }, action: { type: 'ignore-previous-rules' } });
const seiteFrei = hosts => ({ trigger: { 'url-filter': '.*', 'if-domain': hosts.map(h => '*' + h) }, action: { type: 'ignore-previous-rules' } });
// Nie sperren: Betrugsschutz und Bot-Prüfungen, YouTube, und Googles Paket für Werbung in Videos (fehlt es, bleiben Player von
// Zeitungen und Sendern stehen; am Mac setzt Lumen einen leeren Ersatz ein, das kann WebKit nicht)
const IMMER_FREI = [...SICHER_HOSTS.map(hostFrei), ...['youtube.com', 'youtube-nocookie.com', 'googlevideo.com', 'ytimg.com', 'youtubei.googleapis.com'].map(hostFrei),
  ...['||www.google.com/recaptcha/', '||www.gstatic.com/recaptcha/', '||imasdk.googleapis.com/js/sdkloader/', '||s0.2mdn.net/instream/', '/cdn-cgi/challenge-platform/*'].map(p => ({ trigger: { 'url-filter': muster(p) }, action: { type: 'ignore-previous-rules' } }))];

/** Selektor, den WebKit selbst versteht (keine Erweiterungen der Werbeblocker) */
const cssOk = s => !/:-abp-|:has-text|:matches-|:xpath|:upward|:remove|:style|:min-text|:nth-ancestor|:contains|\+js|[^\x20-\x7e]/.test(s) && s.length < 900;

export function uebersetzen(listen) {
  const block = [], frei = [], ohneSeite = { document: [], elemhide: [], generichide: [], genericblock: [] };
  const allgemein = new Map(), je = new Map(); // Selektor → Ausnahmen · Selektor → Rechnernamen
  let weg = 0;
  for (const z of listen.flatMap(t => t.split(/\r?\n/))) {
    const l = z.trim(); if (!l || l[0] === '!' || l[0] === '[') continue;
    const c = /^([^#]*)(#@?#)(.+)$/.exec(l);
    if (/#[?$%@]+#/.test(l) && !c) { weg++; continue; }
    if (c && !/^\|\||^@@/.test(l)) {
      const sel = c[3].trim(); if (!cssOk(sel)) { weg++; continue; }
      const d = c[1] ? c[1].toLowerCase().split(',') : [], plus = d.filter(x => x[0] !== '~' && HOST.test(x)), minus = d.filter(x => x[0] === '~').map(x => x.slice(1)).filter(x => HOST.test(x));
      if (c[2] === '#@#') { if (!d.length) allgemein.set(sel, null); else if (allgemein.get(sel) !== null) allgemein.set(sel, { ...(allgemein.get(sel) || {}), aus: [...((allgemein.get(sel) || {}).aus || []), ...plus] }); }
      else if (!d.length || (!plus.length && minus.length === d.length)) { const a = allgemein.get(sel); if (a !== null) allgemein.set(sel, { an: true, aus: [...((a || {}).aus || []), ...minus] }); }
      else if (plus.length) je.set(sel, [...(je.get(sel) || []), ...plus]);
      else weg++;
      continue;
    }
    const r = netzRegel(l);
    if (!r) { weg++; continue; }
    if (r.seite) ohneSeite[r.seite].push(r.host); else (r.frei ? frei : block).push(...r.regeln);
  }
  // Ausblenden: allgemeine Selektoren gebündelt, solche mit Ausnahmen einzeln
  const hide = (sel, t = {}) => ({ trigger: { 'url-filter': '.*', ...t }, action: { type: 'css-display-none', selector: sel } });
  const buendel = [], einzeln = []; let akt = [];
  for (const [sel, a] of allgemein) {
    if (!a || !a.an) continue;
    if (a.aus.length) einzeln.push(hide(sel, { 'unless-domain': [...new Set(a.aus)].map(x => '*' + x) }));
    else { akt.push(sel); if (akt.length === 200) { buendel.push(hide(akt.join(', '))); akt = []; } }
  }
  if (akt.length) buendel.push(hide(akt.join(', ')));
  const nachSeiten = new Map(); // gleiche Rechnernamen zusammenfassen
  for (const [sel, d] of je) {
    const aus = (allgemein.get(sel) || {}).aus || [], h = [...new Set(d)].filter(x => !aus.includes(x)).sort(); if (!h.length) continue;
    const k = h.join(); nachSeiten.set(k, [...(nachSeiten.get(k) || []), sel]);
  }
  const jeSeite = [...nachSeiten].map(([k, s]) => hide(s.join(', '), { 'if-domain': k.split(',').map(x => '*' + x) }));
  const ganz = [...ohneSeite.document], ohneCss = [...ganz, ...ohneSeite.elemhide];
  const nurCss = hosts => hosts.length ? [seiteFrei(hosts)] : [];
  // Zwei Listen: «ignore-previous-rules» hebt alles auf, was davor in derselben Liste steht. Ausblende-Regeln hängen am Laden
  // der Seite selbst, SEITE_SELBST würde sie darum mit aufheben.
  const sperren = [...block, ...frei, ...IMMER_FREI, ...nurCss(ganz), SEITE_SELBST];
  const css = [...buendel, ...einzeln, ...nurCss(ohneSeite.generichide), ...jeSeite, ...nurCss(ohneCss)];
  return { sperren, css, weg };
}

/** Cookie-Hinweise ausblenden, wenn Ablehnen nicht ging: { a: allgemein, s: { Rechnername: [Selektoren] }, x: { Selektor: [Ausnahmen] } } */
export function cookieListe(text) {
  const a = new Set(), s = {}, x = {};
  for (const z of text.split(/\r?\n/)) {
    const m = /^([^#!]*)(#@?#)(.+)$/.exec(z.trim()); if (!m || !cssOk(m[3])) continue;
    const d = m[1] ? m[1].toLowerCase().split(',') : [], plus = d.filter(h => h[0] !== '~' && HOST.test(h));
    if (m[2] === '#@#') { for (const h of plus) (x[m[3]] ||= []).push(h); continue; }
    if (!d.length) { if (/^[.#][\w-]+$/.test(m[3])) a.add(m[3]); } // allgemein nur einfache Klassen und Kennungen (schnell nachzusehen)
    for (const h of plus) (s[h] ||= []).push(m[3]);
  }
  return { a: [...a], s, x };
}

const zu = (name, text) => { const b = zlib.deflateRawSync(Buffer.from(text), { level: 9 }); fs.writeFileSync(path.join(OUT, name), b); return b.length; };
export async function bauen(ordner) {
  const t = {};
  for (const [n, u] of Object.entries(QUELLEN)) {
    if (ordner) { t[n] = fs.readFileSync(path.join(ordner, n + '.txt'), 'utf8'); continue; }
    const r = await fetch(u); if (!r.ok) throw new Error(n + ': ' + r.status); t[n] = await r.text();
  }
  const werbung = uebersetzen([t.easylist, t.germany]), tracker = uebersetzen([t.easyprivacy]);
  const teile = { 'werbung-sperren': werbung.sperren, 'werbung-ausblenden': werbung.css, 'tracker-sperren': [...tracker.sperren] };
  if (tracker.css.length) teile['werbung-ausblenden'] = [...werbung.css, ...tracker.css];
  for (const [n, r] of Object.entries(teile)) {
    if (r.length > MAX) throw new Error(n + ' hat zu viele Regeln: ' + r.length);
    const j = '[' + r.map(x => JSON.stringify(x)).join(',\n') + ']';
    console.log(n, r.length, 'Regeln', (j.length / 1e6).toFixed(1), 'MB, gepackt', (zu(n + '.deflate', j) / 1e6).toFixed(2), 'MB');
  }
  console.log('nicht übersetzbar:', werbung.weg + tracker.weg);
  const ck = cookieListe(t['easylist-cookie']); zu('cookies-ausblenden.deflate', JSON.stringify(ck));
  zu('cookies-regeln.deflate', JSON.stringify(require('@duckduckgo/autoconsent/rules/compact-rules.json')));
  const stand = { listen: Object.fromEntries(Object.keys(QUELLEN).map(n => [n, (/! Version: (\d+)/.exec(t[n]) || /! Last modified: (.+)/.exec(t[n]) || [])[1] || ''])) };
  const { createHash } = await import('node:crypto');
  stand.id = createHash('sha256').update(Object.keys(teile).map(n => fs.readFileSync(path.join(OUT, n + '.deflate')).toString('base64')).join()).digest('hex').slice(0, 10);
  fs.writeFileSync(path.join(OUT, 'werbung-stand.json'), JSON.stringify(stand, null, 1) + '\n');
  await skripte();
}
/** Autoconsent in der Seite (cookies.js) und der Kern für JavaScriptCore (werbeblocker-kern.js) */
export async function skripte() {
  const o = { bundle: true, platform: 'browser', nodePaths: [APP + '/node_modules'], minify: true, legalComments: 'eof', target: 'safari17', logLevel: 'warning' };
  await esbuild.build({ ...o, entryPoints: [APP + '/build/cookies-ios-src.js'], format: 'iife', outfile: OUT + '/cookies.js' });
  await esbuild.build({ ...o, entryPoints: [APP + '/build/werbeblocker-kern-src.js'], format: 'iife', globalName: 'WB', outfile: OUT + '/werbeblocker-kern.js' });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await bauen(process.argv[2]);
