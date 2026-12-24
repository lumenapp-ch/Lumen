// Cookie-Hinweis nur ausblenden, ohne zuzustimmen, und die Seite dabei bedienbar halten: Viele Hinweise sperren das Rollen
// und legen eine dunkle Fläche über die Seite. Gemeinsam für Mac, Windows (cookies-src.js) und iPhone (cookies-ios-src.js).
const sichtbar = el => el.getClientRects().length > 0;
const schwebt = el => ['fixed', 'sticky', 'absolute'].includes(getComputedStyle(el).position);

// Leere, fast bildschirmgrosse Fläche über der Seite: die Abdunklung des Hinweises
function abdunklung(el) {
  if (getComputedStyle(el).position !== 'fixed' || (el.innerText || '').trim() || el.querySelector('img,video,canvas,svg,iframe,input,button,a')) return false;
  const r = el.getBoundingClientRect(), f = getComputedStyle(el);
  return r.width >= innerWidth * .9 && r.height >= innerHeight * .9 && f.backgroundImage === 'none' && f.pointerEvents !== 'none';
}
// Steht noch ein anderes Fenster der Seite offen (Anmeldung, Altersfrage)? Dann gehört die Sperre dazu und bleibt.
const anderesFenster = () => [...document.querySelectorAll('dialog[open],[role=dialog],[role=alertdialog],[aria-modal=true]')].some(sichtbar);

function freigeben() {
  if (anderesFenster()) return;
  const W = document.documentElement, B = document.body;
  if (!B) return;
  for (const el of B.querySelectorAll('div,section,aside,span')) if (sichtbar(el) && abdunklung(el)) el.style.setProperty('display', 'none', 'important');
  for (const el of document.querySelectorAll('[inert]')) el.removeAttribute('inert');
  if (getComputedStyle(B).position === 'fixed') B.style.setProperty('position', 'static', 'important');
  const w = getComputedStyle(W), b = getComputedStyle(B), zu = f => /hidden|clip/.test(f.overflowY);
  if ((zu(w) || zu(b)) && Math.max(W.scrollHeight, B.scrollHeight) > innerHeight + 1) {
    // Es rollt wieder das ganze Fenster, nicht der Seitenkörper für sich; seitlich bleibt, was seitlich gesperrt war
    if (zu(b)) { if (/hidden|clip/.test(b.overflowX)) W.style.setProperty('overflow-x', 'hidden', 'important'); B.style.setProperty('overflow', 'visible', 'important'); }
    W.style.setProperty('overflow-y', 'auto', 'important');
  }
  for (const el of [W, B]) if (getComputedStyle(el).touchAction === 'none') el.style.setProperty('touch-action', 'auto', 'important');
}

/** holen(namen): blendet bekannte Hinweise aus, Antwort true, wenn es dafür Regeln gab */
module.exports = async holen => {
  if (!document.documentElement) return;
  const ids = new Set(), classes = new Set(), kasten = [];
  for (const el of document.querySelectorAll('[id],[class]')) {
    if (el.id) ids.add(el.id);
    for (const c of el.classList) classes.add(c);
    if (sichtbar(el) && schwebt(el)) kasten.push(el);
    if (ids.size + classes.size > 8000) break;
  }
  if (!await holen({ ids: [...ids], classes: [...classes] })) return;
  await new Promise(f => requestAnimationFrame(() => setTimeout(f, 50)));
  const weg = kasten.filter(el => el.isConnected && !sichtbar(el));
  if (!weg.length) return;
  // Ein ausgeblendetes modales Fenster hält die Seite sonst weiter fest
  for (const el of weg) { const d = el.closest('dialog[open]'); if (d && !sichtbar(d)) try { d.close(); } catch {} }
  freigeben();
  for (const t of [500, 1500, 4000]) setTimeout(freigeben, t); // manche Seiten sperren verzögert nochmals
};
