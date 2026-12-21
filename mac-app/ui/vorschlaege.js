// Liste unter der Adressleiste. Die Auswahl mit den Pfeiltasten macht die Leiste oben (browser.js), ein Klick hier öffnet.
(function () {
  'use strict';
  const L = document.getElementById('liste');
  const UHR = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
  const STERN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>';
  function zeigen(d) {
    L.textContent = '';
    (d.liste || []).forEach((x, i) => {
      const z = document.createElement('div');
      z.className = 'z' + (i === d.wahl ? ' an' : ''); z.setAttribute('role', 'option'); z.setAttribute('aria-selected', i === d.wahl ? 'true' : 'false');
      z.innerHTML = x.lz ? STERN : UHR;
      const t = document.createElement('div'); t.className = 't';
      const b = document.createElement('b'); b.textContent = x.titel || x.weg;
      const s = document.createElement('span'); s.textContent = x.weg;
      if (x.titel) t.append(b, s); else t.append(b); z.appendChild(t);
      z.addEventListener('mousedown', ev => { ev.preventDefault(); window.lumen.adresse('oeffnen', i); });
      L.appendChild(z);
    });
  }
  window.lumen.on('vorschlaege', zeigen);
})();
