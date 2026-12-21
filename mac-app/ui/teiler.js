// Zwei Seiten nebeneinander: Griff in der Mitte zum Verschieben (main.js legt die beiden Webseiten darüber)
(() => {
  const g = document.getElementById('griff'), r = document.getElementById('rahmen');
  let st = null, start = null, bewegt = false, wartet = null, laeuft = false;
  window.lumen.on('teilung', d => {
    st = d; if (!d) return;
    g.style.left = d.griff.x + 'px'; g.style.width = d.griff.width + 'px';
    r.style.left = d.rahmen.x + 'px'; r.style.top = d.rahmen.y + 'px'; r.style.width = d.rahmen.width + 'px'; r.style.height = d.rahmen.height + 'px';
    g.setAttribute('aria-valuemin', '0'); g.setAttribute('aria-valuemax', '100'); g.setAttribute('aria-valuenow', String(Math.round(d.anteil * 100)));
  });
  const setzen = async a => { // immer nur eine Meldung unterwegs, danach gleich die neueste
    wartet = a; if (laeuft) return; laeuft = true;
    try { while (wartet != null) { const x = wartet; wartet = null; await window.lumen.ui('teilungAnteil', x); } } catch {} finally { laeuft = false; }
  };
  const ende = () => { start = null; g.classList.remove('zieht'); };
  g.addEventListener('pointerdown', e => { if (e.button !== 0 || !st) return; start = { x: e.clientX, mitte: st.griff.x + st.griff.width / 2 }; bewegt = false; g.classList.add('zieht'); });
  // Am ganzen Fenster hören: der Griff allein verliert die Maus, sobald er sich unter ihr verschiebt
  addEventListener('pointermove', e => {
    if (!start) return;
    if (!e.buttons) return ende(); // Taste ausserhalb losgelassen
    const dx = e.clientX - start.x; if (!bewegt && Math.abs(dx) < 4) return;
    bewegt = true; setzen((start.mitte + dx) / innerWidth);
  });
  addEventListener('pointerup', () => { const klick = start && !bewegt; ende(); if (klick) window.lumen.ui('teilungMenue'); });
  addEventListener('pointercancel', ende);
  g.addEventListener('contextmenu', e => { e.preventDefault(); window.lumen.ui('teilungMenue'); });
  g.addEventListener('keydown', e => {
    if (!st) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setzen(st.anteil + (e.key === 'ArrowLeft' ? -0.05 : 0.05)); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); window.lumen.ui('teilungMenue'); }
  });
})();
