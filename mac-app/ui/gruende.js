// «Mein Warum»: Gründe, für die man frei sein will. Drei feste Plätze, mit dem Plus kommen weitere dazu.
// Gespeichert wird ein einziger Text (config.why), ein Grund je Zeile: So lesen ihn auch Abgleich, Sicherung und ältere Fassungen.
(function () {
  'use strict';
  const PLATZ = 3, MAX = 10, LANG = 200;
  const VORSCHLAG = ['Für ein reines Herz, das im anderen wieder den ganzen Menschen sieht.', 'Für eine Liebe, die sich schenkt und nicht nur nimmt.', 'Für die Menschen, die auf mich zählen, heute oder eines Tages.', 'Für den Menschen, den Gott schon immer in mir sieht.'];
  const VORSCHLAG_OHNE = ['Für ein freies Herz, das im anderen wieder den ganzen Menschen sieht.', VORSCHLAG[1], VORSCHLAG[2], 'Für den Menschen, der ich im Innersten sein will.'];
  const liste = text => String(text || '').split('\n').map(x => x.trim()).filter(Boolean);
  const text = l => [...new Set(l.map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean))].join('\n');
  // Jeden Tag ein anderer Grund, reihum; ohne Nummer nach dem Datum
  const heute = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const desTages = (why, n = heute()) => { const l = liste(why); return l.length ? l[(((n - 1) % l.length) + l.length) % l.length] : ''; };
  const t = s => (window.t ? window.t(s) : s);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const eigen = (tag, txt) => { const e = el(tag, '', txt); e.translate = false; return e; };
  const zeigen = (box, why, max) => box.replaceChildren(...liste(why).slice(0, max || MAX).map(x => eigen('p', x)));

  // Felder zum Schreiben. aendern(text) bei jeder Änderung; o.vorschlaege zeigt vier Ideale zum Antippen
  function feld(box, why, aendern, o) {
    let l = liste(why); while (l.length < PLATZ) l.push('');
    const wahl = el('div', 'gr-wahl'), plaetze = el('div', 'gr-plaetze'), plus = el('button', 'gr-plus', '+ Weiterer Grund'); plus.type = 'button';
    const melde = () => aendern(text(l)), druck = () => { for (const b of wahl.children) b.setAttribute('aria-pressed', String(l.includes(b.textContent))); };
    const hoch = f => { f.style.height = 'auto'; f.style.height = f.scrollHeight + 'px'; };
    function malen(fokus) {
      plaetze.replaceChildren(...l.map((x, i) => {
        const z = el('div', 'gr-platz'), f = el('textarea'); f.rows = 1; f.maxLength = LANG; f.value = x;
        f.placeholder = i ? 'Und für …' : 'Ich will frei sein für …'; f.setAttribute('aria-label', t('Mein Grund Nummer {0}').replace('{0}', i + 1));
        f.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) e.preventDefault(); };
        f.oninput = () => { if (f.value.includes('\n')) f.value = f.value.replace(/\s*\n\s*/g, ' '); hoch(f); l[i] = f.value; druck(); melde(); };
        z.append(el('i', '', i + 1), f);
        if (i >= PLATZ) { const w = el('button', 'gr-weg', '✕'); w.type = 'button'; w.setAttribute('aria-label', t('Grund Nummer {0} entfernen').replace('{0}', i + 1)); w.onclick = () => { l.splice(i, 1); malen(i - 1); melde(); }; z.append(w); }
        return z;
      }));
      plus.hidden = l.length >= MAX; druck(); const f = plaetze.querySelectorAll('textarea'); f.forEach(hoch); if (fokus != null && f[fokus]) f[fokus].focus();
    }
    plus.onclick = () => { l.push(''); malen(l.length - 1); };
    if (o && o.vorschlaege) for (const v of window.lumenAusrichtung === 'ohne' ? VORSCHLAG_OHNE : VORSCHLAG) {
      const b = el('button', '', t(v)); b.type = 'button'; b.translate = false; wahl.append(b);
      b.onclick = () => {
        const x = b.textContent, i = l.indexOf(x), frei = l.findIndex(y => !y.trim());
        if (i >= PLATZ) l.splice(i, 1); else if (i >= 0) l[i] = ''; else if (frei >= 0) l[frei] = x; else if (l.length < MAX) l.push(x);
        malen(); melde();
      };
    }
    box.classList.add('gruende');
    box.replaceChildren(...(wahl.children.length ? [el('p', 'gr-lab', 'Tippe an, was dich bewegt:'), wahl, el('p', 'gr-lab', 'Meine Gründe')] : []), plaetze, plus);
    malen(); if (typeof ResizeObserver === 'function') new ResizeObserver(() => plaetze.querySelectorAll('textarea').forEach(hoch)).observe(box); // auch wenn das Feld erst später sichtbar wird
  }
  const lib = { liste, text, desTages, zeigen, feld };
  if (typeof window !== 'undefined') window.lumenGruende = lib;
  if (typeof module !== 'undefined') module.exports = lib;
})();
