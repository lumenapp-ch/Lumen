// Langer Druck auf einen Link (iPhone, iPad): Lumen zeigt ein eigenes Menü mit «In neuer Seite öffnen» (BrowserModel.linkMenu).
// Apples Menü dafür würde die Seite ungefiltert als Vorschau laden, darum bleibt es aus (allowsLinkPreview = false).
(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  const DAUER = 500, WEG = 10;
  let uhr = 0, x = 0, y = 0, gezeigt = false;
  // Ohne das erschiene zugleich das Menü von iOS
  const stil = document.createElement('style');
  stil.textContent = 'a[href]{-webkit-touch-callout:none!important}';
  const legen = () => { if (document.documentElement) { document.documentElement.appendChild(stil); return true; } return false; };
  if (!legen()) new MutationObserver((_, b) => { if (legen()) b.disconnect(); }).observe(document, { childList: true });
  const ziel = e => {
    const a = (e.composedPath ? e.composedPath() : []).find(n => n && n.localName === 'a' && n.href);
    if (!a) return null;
    let u; try { u = new URL(String(a.href), location.href); } catch { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    // Sprungmarken auf derselben Seite sind meist Knöpfe
    if (u.hash && u.href.split('#')[0] === location.href.split('#')[0]) return null;
    return u.href;
  };
  const halt = () => { clearTimeout(uhr); uhr = 0; };
  addEventListener('touchstart', e => {
    halt(); gezeigt = false;
    if (!e.isTrusted || e.touches.length !== 1) return;
    const z = ziel(e);
    if (!z) return;
    x = e.touches[0].clientX; y = e.touches[0].clientY;
    uhr = setTimeout(() => {
      uhr = 0; gezeigt = true;
      try { const s = getSelection(); if (s) s.removeAllRanges(); } catch { }
      try { webkit.messageHandlers.lumen.postMessage({ type: 'linkHalten', url: z }).catch(() => { }); } catch { }
    }, DAUER);
  }, { capture: true, passive: true });
  addEventListener('touchmove', e => {
    const t = e.touches[0];
    if (!t || e.touches.length !== 1 || Math.hypot(t.clientX - x, t.clientY - y) > WEG) halt();
  }, { capture: true, passive: true });
  addEventListener('scroll', halt, { capture: true, passive: true });
  // Nach dem Menü darf das Loslassen den Link nicht noch öffnen
  addEventListener('touchend', e => { halt(); if (gezeigt && e.isTrusted) { gezeigt = false; if (e.cancelable) e.preventDefault(); } }, { capture: true, passive: false });
  addEventListener('touchcancel', () => { halt(); gezeigt = false; }, { capture: true, passive: true });
})();
