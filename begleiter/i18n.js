// Lumen in vier Sprachen (Deutsch, Français, Italiano, English).
// Die Lumen-Seiten sind auf Deutsch geschrieben. sprache.js (von main.js geliefert) setzt LUMEN_LANG und das
// Wörterbuch LUMEN_T (deutscher Text → Übersetzung). Dieses Skript übersetzt Texte, Titel und Platzhalter,
// auch alles, was die Seiten später selbst einfügen. Zahlen in Texten werden mitgenommen («Noch 5 Minuten»).
// Grössere Inhalte (Heilige, Patrone, Bibel …) liefert main.js als eigene Dateien je Sprache (z. B. heilige.fr.js).
(function () {
  'use strict';
  const L = window.LUMEN_LANG || 'de';
  const T = window.LUMEN_T || {};
  const LOCALES = { de: 'de-CH', fr: 'fr-CH', it: 'it-CH', en: 'en-GB' };
  window.LUMEN_LOCALE = LOCALES[L] || 'de-CH';
  window.LUMEN_BIBEL = ({ de: 'Allioli', fr: 'Crampon', it: 'Martini', en: 'Douay-Rheims' })[L] || 'Allioli';
  // «Morgen» als Tag nach heute; das Wörterbuch kennt «Morgen» nur als Tageszeit (Morning, Matin, Mattino)
  window.lumenMorgen = { fr: 'Demain', it: 'Domani', en: 'Tomorrow' }[L] || 'Morgen';
  // Zitate stehen in jeder Sprache in den dort üblichen Anführungszeichen
  const Q = { fr: ['«\u00a0', '\u00a0»'], en: ['“', '”'] }[L] || ['«', '»'];
  window.zitat = s => Q[0] + s + Q[1];
  const de = document.documentElement;
  if (de) { de.lang = L; de.style.setProperty('--zitat', `"${Q[0]}" "${Q[1]}"`); } // für <q> im CSS: quotes:var(--zitat)
  // Grundfarbe schon vor dem ersten Zeichnen: Die Seiten sind cremefarben geschrieben, look.js rechnet sie um. Bis dahin steht nur der Grund da,
  // sonst blitzt bei jedem Öffnen Creme auf. Kommt look.js nicht dazu, zeigt sich die Seite nach einer halben Sekunde trotzdem.
  const wahl = window.LUMEN_THEMA, FW = window.LUMEN_FARBWELTEN, thema = wahl && FW ? FW.grund(wahl, matchMedia('(prefers-color-scheme: dark)').matches) : '';
  const grund = thema === 'weiss' ? '#fff' : thema === 'hell' || thema === 'dunkel' ? FW.farben(FW.name(wahl), thema).grund : '';
  if (de && grund && !/(assistent|assistent-hoerer|begleiten|classifier|splash|websprache)\.html$/.test(location.pathname)) {
    de.classList.add('th-' + thema, 'vor');
    const st = document.createElement('style'); st.id = 'lumenVor';
    st.textContent = `html.vor.vor{background:${grund}}html.vor.vor>body{opacity:0;animation:lumenVor 0s .5s forwards!important}@keyframes lumenVor{to{opacity:1}}`;
    (document.head || de).append(st);
  }
  const sammeln = window.LUMEN_SAMMELN; // nur für das Werkzeug, das Texte zum Übersetzen sammelt
  // Deutsch braucht kein Wörterbuch; nur unter Windows liefert main.js eines (PC statt Mac …)
  if (L === 'de' && !sammeln && !Object.keys(T).length) { window.t = s => s; return; }

  const norm = s => String(s).replace(/\s+/g, ' ').trim();
  const NUM = /\d+(?:[.,'’:]\d+)*/g;
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const muster = [];
  for (const k in T) if (/\{\d\}/.test(k)) muster.push([new RegExp('^' + esc(k).replace(/\\\{(\d)\\\}/g, '(.*?)') + '$'), T[k], k.replace(/\{\d\}/g, '').length, k]);
  const rand = new Set(muster.filter(([, , , k]) => /^\{\d\}/.test(k) && /\{\d\}$/.test(k)).map(([re]) => re));
  muster.sort((a, b) => b[2] - a[2]); // genauere Muster (mehr fester Text) zuerst, sonst schnappt «{0} von {1}» ganze Sätze weg

  function such(k) { return suche(k); }
  // genau: Muster nur, wenn sie selbst Auszeichnungen enthalten
  function suche(k, genau) {
    if (!k || !/\p{L}/u.test(k)) return undefined;
    if (sammeln) sammeln(k);
    let v = T[k];
    if (v !== undefined) return v;
    v = stelle(k); if (v !== undefined) return v;
    const zahlen = [];
    const kn = k.replace(NUM, m => { zahlen.push(m); return '#'; });
    if (zahlen.length && T[kn] !== undefined) { let i = 0; return T[kn].replace(/#/g, () => zahlen[i++] ?? '#'); }
    for (const [re, val, , key] of muster) {
      if (genau && !key.includes('<')) continue;
      const m = re.exec(k);
      // «{0} von {1}» und ähnliche Muster nur mit Zahlen, sonst wird «von» mitten in Namen übersetzt («Frau of der …»)
      if (m && rand.has(re) && !m.slice(1).some(x => /\d/.test(x))) continue;
      if (m) return val.replace(/\{(\d)\}/g, (_, i) => { const x = m[+i + 1]; const y = suche(norm(x)); return y === undefined ? x : y; });
    }
    // Ein reines Zitat («Tag des Weges»): Anführungszeichen der Sprache, auch wenn der Text schon übersetzt geliefert wird
    const z = Q[0] !== '«' && /^«([^«»]+)»$/.exec(k);
    if (z) return Q[0] + (suche(norm(z[1])) ?? norm(z[1])) + Q[1];
    return undefined;
  }
  // Bibelstellen («Joh 8,12», «1 Kor 10,13 (Allioli)») mit den Abkürzungen der Sprache schreiben
  const BIB = T.__bibel || null;
  const STELLE = /^(\d )?([A-ZÄÖÜ][a-zäöü]{0,5})\.? (\d+)((?:,\d+(?:[-–]\d+)?(?:\.\d+(?:[-–]\d+)?)*)?(?:[-–]\d+(?:,\d+)?)?)(\s*\((?:Allioli|Vulgata|Crampon|Martini|Douay-Rheims)\))?$/;
  function stelle(k) {
    if (!BIB) return undefined;
    if (k.startsWith('Bibel, ')) { const s = stelle(k.slice(7)); return s && such('Bibel') + ', ' + s; } // «Ohne Glauben»: Herkunft vor der Stelle
    const m = STELLE.exec(k); if (!m) return undefined;
    const ab = BIB[(m[1] || '') + m[2]]; if (!ab) return undefined;
    let rest = m[4] || '';
    if (L === 'en') rest = rest.replace(/^,/, ':').replace(/\./g, ',');
    return ab + ' ' + m[3] + rest;
  }
  window.lumenStelle = s => stelle(norm(s)) || s;
  // Übersetzt einen Text; behält Leerraum am Anfang und Ende.
  function t(s) {
    if (s == null) return s;
    s = String(s);
    const v = such(norm(s));
    if (v === undefined) return s;
    return s.match(/^\s*/)[0] + v + s.match(/\s*$/)[0];
  }
  window.t = t;

  const AUS = /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE|NOSCRIPT)$/;
  const INLINE = /^(B|STRONG|I|EM|A|SPAN|SMALL|BR|U|SUP|SUB|KBD|MARK|Q|ABBR|WBR|CODE)$/;
  const ATTR = ['title', 'placeholder', 'aria-label', 'alt', 'data-tip', 'data-titel', 'label'];
  const fertig = new WeakMap(); // Knoten → zuletzt gesetzter Text (nicht doppelt übersetzen)

  const frei = el => el.nodeType === 1 && !AUS.test(el.nodeName) && !el.isContentEditable && el.getAttribute('translate') !== 'no' && !(el.classList && el.classList.contains('notranslate'));
  // Element mit Text und nur einfachen Auszeichnungen (<b>, <a> …) als Ganzes übersetzen, damit Sätze zusammenbleiben
  function gemischt(el) {
    let text = false, elem = false;
    for (const c of el.childNodes) {
      if (c.nodeType === 3) { if (/\p{L}/u.test(c.nodeValue)) text = true; }
      else if (c.nodeType === 1) {
        if (!INLINE.test(c.nodeName) || c.id || c.hasAttribute('onclick') || c.hasAttribute('data-i')) return false;
        for (const d of c.querySelectorAll('*')) if (!INLINE.test(d.nodeName) || d.id || d.hasAttribute('data-i')) return false;
        elem = true;
      }
    }
    return text && elem;
  }
  const einzeln = el => [...el.childNodes].every(c => {
    if (c.nodeType === 3) return !/\p{L}/u.test(c.nodeValue) || suche(norm(c.nodeValue)) !== undefined;
    return c.nodeType !== 1 || !/\p{L}/u.test(c.textContent) || (!c.children.length ? suche(norm(c.textContent)) !== undefined : suche(norm(c.innerHTML), true) !== undefined || einzeln(c));
  });
  function textKnoten(n) {
    const p = n.parentNode;
    if (!p || (p.nodeType === 1 && !frei(p))) return;
    if (fertig.get(n) === n.nodeValue) return;
    const v = t(n.nodeValue);
    if (v !== n.nodeValue) n.nodeValue = v;
    fertig.set(n, n.nodeValue);
  }
  function attribute(el) {
    for (const a of ATTR) {
      const v = el.getAttribute(a);
      if (!v) continue;
      const k = '\u0001' + a;
      if (el[k] === v) continue;
      const n = t(v);
      if (n !== v) el.setAttribute(a, n);
      el[k] = n;
    }
    if (el.nodeName === 'INPUT' && /^(button|submit|reset)$/.test(el.type) && el.value && el.__lumenVal !== el.value) { el.value = t(el.value); el.__lumenVal = el.value; }
  }
  function lauf(node) {
    if (node.nodeType === 3) return textKnoten(node);
    if (node.nodeType !== 1 && node.nodeType !== 9 && node.nodeType !== 11) return;
    if (node.nodeType === 1) {
      // Textfelder: Inhalt nie übersetzen, aber Platzhalter und Titel schon
      if (!frei(node)) { if (node.nodeName === 'TEXTAREA' && node.getAttribute('translate') !== 'no') attribute(node); return; }
      attribute(node);
      if (gemischt(node)) {
        const k = norm(node.innerHTML);
        if (fertig.get(node) === k) return;
        // Sind alle Teile einzeln übersetzt, kein allgemeines Muster über das Ganze legen («{0} von {1}» liess Sätze halb deutsch, 23.12.)
        const v = einzeln(node) ? suche(k, true) : such(k);
        if (v !== undefined) { node.innerHTML = v; fertig.set(node, norm(node.innerHTML)); for (const c of node.childNodes) if (c.nodeType === 3) fertig.set(c, c.nodeValue); return; }
        if (sammeln) return;
      }
    }
    for (const c of node.childNodes) lauf(c);
  }
  window.lumenUebersetzen = lauf;

  // Meldungen der Seiten
  for (const f of ['alert', 'confirm', 'prompt']) {
    const o = window[f];
    if (typeof o === 'function') window[f] = function (msg, ...rest) { return o.call(window, t(msg), ...rest); };
  }

  let beob = null;
  const start = () => {
    if (beob) return;
    lauf(document.documentElement);
    beob = new MutationObserver(ms => {
      for (const m of ms) {
        if (m.type === 'characterData') textKnoten(m.target);
        else if (m.type === 'attributes') { if (m.target.nodeType === 1 && (frei(m.target) || m.target.nodeName === 'TEXTAREA')) attribute(m.target); }
        else {
          // Elternteil neu prüfen, falls jetzt ein ganzer Satz mit Auszeichnung dasteht
          if (m.target.nodeType === 1 && m.addedNodes.length && frei(m.target) && gemischt(m.target)) { lauf(m.target); continue; }
          for (const n of m.addedNodes) lauf(n);
        }
      }
    });
    beob.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR.concat('value') });
  };
  // Bis die Seite übersetzt ist, kurz verbergen, damit kein Deutsch aufblitzt
  let hülle = null;
  if (!sammeln && document.head) { hülle = document.createElement('style'); hülle.textContent = 'html{visibility:hidden!important}'; document.head.appendChild(hülle); }
  const los = () => { try { start(); } finally { if (hülle) { hülle.remove(); hülle = null; } } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los); else los();
})();
