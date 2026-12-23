// Offene Tabs durchsuchen und wechseln, eben geschlossene wieder öffnen (main.js «tabliste»)
(function () {
  'use strict';
  const T = window.lumen.tabliste, L = document.getElementById('liste'), S = document.getElementById('suche');
  let D = { tabs: [], gruppen: [], zu: [] }, zeilen = [], wahl = 0, gewaehlt = false;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const passt = (q, ...f) => { const w = norm(q).split(/\s+/).filter(Boolean), t = norm(f.join(' ')); return w.every(x => t.includes(x)); };
  const el = (tag, cls, text, frei) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (frei) e.translate = false; return e; };
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  function zeile(titel, cls, tun, schliessen, gruppe) {
    const z = el('div', 'z' + (cls || '')); z.id = 'z' + zeilen.length; z.setAttribute('role', 'option');
    z.append(el('span', 'p' + (gruppe ? ' gr-' + gruppe.farbe : '')), el('span', 'ti', titel, true));
    if (gruppe && gruppe.name) z.append(el('span', 'g', gruppe.name, true));
    if (schliessen) { const x = el('button', 'x', '×'); x.title = 'Tab schliessen'; x.setAttribute('aria-label', 'Tab schliessen'); x.tabIndex = -1; x.onclick = ev => { ev.stopPropagation(); schliessen(); S.focus(); }; z.append(x); }
    z.onclick = tun; const i = zeilen.length;
    z.onmousemove = () => { if (wahl !== i) { wahl = i; gewaehlt = true; zeigeWahl(false); } };
    zeilen.push({ z, tun }); L.append(z);
  }
  function zeigeWahl(rollen) {
    zeilen.forEach((x, i) => { x.z.classList.toggle('an', i === wahl); x.z.setAttribute('aria-selected', String(i === wahl)); });
    S.setAttribute('aria-activedescendant', zeilen[wahl] ? 'z' + wahl : '');
    if (rollen && zeilen[wahl]) zeilen[wahl].z.scrollIntoView({ block: 'nearest' });
  }
  function zeichnen() {
    const q = S.value; L.textContent = ''; zeilen = [];
    const g = id => D.gruppen.find(x => x.id === id);
    for (const t of D.tabs) {
      const gr = g(t.gruppe); if (!passt(q, t.title, t.url, gr && gr.name)) continue;
      zeile(t.title === 'Neuer Tab' && window.t ? window.t(t.title) : t.title || host(t.url), t.active ? ' vorne' : '', () => T('oeffnen', t.id), () => T('schliessen', t.id), gr);
    }
    if (!zeilen.length) L.append(el('p', 'leer', 'Kein offener Tab passt dazu.'));
    const zu = D.zu.filter(x => passt(q, x.ti, x.u));
    if (zu.length) { L.append(el('h2', '', 'Vor Kurzem geschlossen')); for (const x of zu) zeile(x.ti || host(x.u), '', () => T('wieder', { t: x.t, u: x.u })); }
    if (!gewaehlt) wahl = q ? 0 : Math.max(0, zeilen.findIndex(x => x.z.classList.contains('vorne')));
    wahl = Math.min(wahl, Math.max(0, zeilen.length - 1)); zeigeWahl(!gewaehlt);
  }
  S.oninput = () => { gewaehlt = false; zeichnen(); };
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') { ev.preventDefault(); T('zu'); }
    else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (zeilen.length) { wahl = (wahl + (ev.key === 'ArrowDown' ? 1 : -1) + zeilen.length) % zeilen.length; gewaehlt = true; zeigeWahl(true); } }
    else if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); if (zeilen[wahl]) zeilen[wahl].tun(); }
  });
  const neu = d => { if (d) { D = d; zeichnen(); } };
  window.lumen.on('tabliste', neu); T('daten').then(neu); S.focus();
})();
