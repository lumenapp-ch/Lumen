// Im schweren Moment steht die Hilfe zuoberst, die man in Ruhe vorher gewählt hat (config.ersteHilfe); jede kommt aus einer anderen Säule.
(function () {
  const ARTEN = [
    ['ruf', 'Jemanden anrufen', 'gemeinschaft'], ['raus', 'Aufstehen und hinausgehen', 'verzicht'], ['plan', 'Meinen Plan lesen', 'schutz'],
    ['welle', 'Drei Minuten ruhig atmen', 'gewohnheiten'], ['gebet', 'Kurz beten', 'glaube']];
  const NAME = { schutz: 'Schutz', verzicht: 'Verzicht', gewohnheiten: 'Gewohnheiten', gemeinschaft: 'Gemeinschaft', glaube: 'Glaube' };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const arten = () => ARTEN.filter(([k]) => k !== 'gebet' || window.lumenAusrichtung !== 'ohne');
  const gueltig = k => arten().some(a => a[0] === k) ? k : '';

  // Notfall-Seite: gewählte Hilfe offen zeigen, die anderen darunter. anlauf(): Anlaufstellen öffnen
  let wahl = '', offen = '', zuAnlauf = null;
  function zeichnen(fokus) {
    const ohne = window.lumenAusrichtung === 'ohne', l = window.LUMEN_LANG || 'de', k = gueltig(offen) || gueltig(wahl) || 'ruf';
    document.getElementById('hzBild').style.backgroundImage = `url("bilder/haus-${ohne ? 'ohne-' : ''}${l}.jpg")`;
    const kopf = document.getElementById('hzKopf');
    kopf.textContent = k === gueltig(wahl) ? 'Das hast du dir vorgenommen' : k === 'ruf' ? 'Du musst da nicht allein durch' : ARTEN.find(a => a[0] === k)[1];
    for (const s of document.querySelectorAll('#ovSos [data-hilfe]')) s.hidden = s.dataset.hilfe !== k;
    const box = document.getElementById('hzMehr'); box.textContent = '';
    const zeile = (titel, klein, fn) => { const b = el('button', 'hz-zeile'); b.append(el('b', '', titel)); if (klein) b.append(el('small', '', klein)); b.onclick = fn; box.append(b); };
    for (const [a, titel, saeule] of arten()) if (a !== k) zeile(titel, NAME[saeule], () => { offen = a; zeichnen(true); });
    if (k !== 'ruf') zeile('Anlaufstelle anrufen', '', () => zuAnlauf && zuAnlauf());
    if (fokus) { kopf.focus({ preventScroll: true }); kopf.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  }
  window.lumenErsteHilfe = (d, anlauf) => { wahl = d.ersteHilfe || ''; offen = ''; zuAnlauf = anlauf; zeichnen(); document.getElementById('ov').scrollTop = 0; };
  document.addEventListener('lumen-ausrichtung', () => { if (zuAnlauf) zeichnen(); });

  // Auswahl in den Einstellungen und beim Einrichten
  window.lumenErsteHilfeWahl = (box, wert, setzen) => {
    box.textContent = ''; box.classList.add('hz-wahl'); box.setAttribute('role', 'group');
    for (const [k, titel, saeule] of arten()) {
      const b = el('button', 'hz-zeile'); b.type = 'button'; b.append(el('b', '', titel), el('small', '', NAME[saeule])); b.setAttribute('aria-pressed', String(k === wert));
      b.onclick = () => { for (const x of box.children) x.setAttribute('aria-pressed', String(x === b)); setzen(k); };
      box.append(b);
    }
  };
  window.lumenErsteHilfeName = k => (ARTEN.find(a => a[0] === k) || [])[1] || '';
})();
