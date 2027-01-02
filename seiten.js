// Säulen, Routinen, Eltern und Fragen: Wahl mit Antwort, Fragen durchsuchen. Ohne dieses Skript bleibt alles lesbar.
(() => {
  const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
  const wahl = (knopf, teil, a, b) => $$(knopf).forEach(k => { k.onclick = () => {
    $$(knopf).forEach(x => x.setAttribute('aria-pressed', x === k));
    $$(teil).forEach(x => { x.hidden = x.dataset[b] !== k.dataset[a]; });
  }; });
  wahl('[data-rat]', '[data-r]', 'rat', 'r');
  wahl('[data-alter]', '[data-a]', 'alter', 'a');
  wahl('[data-kr]', '[data-krp]', 'kr', 'krp');
  wahl('[data-tw]', '[data-twp]', 'tw', 'twp');
  // Hilfen am Gerät: gewähltes Gerät zeigen
  const gk = $$('[data-geraet]'), gt = $$('[data-g]');
  const geraet = g => { gk.forEach(b => b.setAttribute('aria-pressed', b.dataset.geraet === g)); gt.forEach(a => { a.hidden = a.dataset.g !== g; }); };
  gk.forEach(b => { b.onclick = () => geraet(b.dataset.geraet); });
  if (gk.length) geraet(/android/i.test(navigator.userAgent) ? 'android' : /windows/i.test(navigator.userAgent) ? 'windows' : /macintosh/i.test(navigator.userAgent) && !navigator.maxTouchPoints ? 'mac' : 'iphone');
  const s = $('.such');
  if (s) {
    const alle = $$('.fragen details, .fragen [data-frage]').map(d => [d, d.textContent.toLowerCase()]), leer = $('.leerf');
    s.oninput = () => {
      const w = s.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
      for (const [d, t] of alle) { d.hidden = !w.every(x => t.includes(x)); if (!d.hidden) n++; else d.open = false; }
      $$('.fragen section').forEach(x => { if (!x.matches('[data-frage]')) x.hidden = !$('details:not([hidden])', x); });
      leer.hidden = n > 0;
    };
    // Link auf eine bestimmte Frage : gleich aufklappen
    const zeig = () => { const d = document.getElementById(location.hash.slice(1)); if (d && d.matches('details')) { d.open = true; d.scrollIntoView({ block: 'center' }); } };
    addEventListener('hashchange', zeig); zeig();
  }
})();
