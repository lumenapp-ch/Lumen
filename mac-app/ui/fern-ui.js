// Vertrauensperson aus der Ferne verbinden: gleiche Oberfläche in der Einrichtung (wizard.html) und auf fern.html.
// Bewusst kurz (Wunsch 22.12.): ein Satz, ein Knopf. window.lumenFern(box, { einrichtung, fertig }) zeichnet den jetzigen Stand.
window.lumenFern = (box, o = {}) => {
  const frage = (cmd, mehr) => window.lumen.settings('fern', { cmd, ...mehr }).catch(() => ({ ok: false }));
  const el = (tag, klasse, text) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text) e.textContent = text; return e; };
  const knopf = (text, klasse, fn) => { const b = el('button', klasse, text); b.type = 'button'; b.onclick = async () => { b.disabled = true; try { await fn(b); } finally { b.disabled = false; } }; return b; };
  const msg = el('p', 'fernmsg'); msg.setAttribute('role', 'status');
  const sage = t => { msg.textContent = t || ''; };
  const leer = (titel, satz) => { box.textContent = ''; sage(''); if (titel) box.append(el(o.einrichtung ? 'h1' : 'h2', '', titel)); if (satz) box.append(el('p', 'lead', satz)); };

  // In der Einrichtung: Wird die Bestätigung als Link in Lumen geöffnet, geht es hier von selbst weiter
  let uhr = 0;
  const warten = () => { clearInterval(uhr); if (o.einrichtung) uhr = setInterval(async () => { if (!box.offsetParent) return clearInterval(uhr); const r = await frage('stand'); if (r && r.stand === 'bestaetigt' && uhr) { clearInterval(uhr); uhr = 0; o.fertig(r); } }, 2000); };
  async function pruefen(text) {
    const r = await frage('pruefen', { text });
    if (!r || !r.ok) return sage((r && r.error) || 'Das hat nicht geklappt.');
    if (o.einrichtung) { clearInterval(uhr); uhr = 0; return o.fertig(r); }
    const a = await frage('anwenden');
    if (!a || !a.ok) { zeigen(r); return sage((a && a.error) || 'Das hat nicht geklappt.'); }
    if (a.stand === 'keiner') fertig(); else zeigen(a);
  }
  function zeigen(r) {
    if (r.stand === 'wartet') {
      leer('Schick deiner Vertrauensperson diesen Link', 'Sie öffnet ihn und schickt dir eine Bestätigung zurück.');
      const reihe = el('div', 'fernreihe');
      reihe.append(knopf('Link kopieren', 'go', async b => { await navigator.clipboard.writeText(r.link); b.textContent = 'Kopiert'; setTimeout(() => { b.textContent = 'Link kopieren'; }, 2000); }),
        knopf('Per E-Mail', 'fernzweit', () => frage('mail')));
      const qr = el('details', 'fernmehr'); qr.append(el('summary', '', 'Als QR-Code zeigen'));
      const c = el('canvas'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'QR-Code'); qr.append(c); window.lumenQR(c, r.link);
      const lab = el('label', 'fernlabel', 'Bestätigung bekommen? Hier einfügen'), ein = el('input', 'feld'); ein.type = 'text'; ein.placeholder = 'https://…'; ein.spellcheck = false; ein.autocomplete = 'off'; lab.append(ein);
      const los = () => { if (/#(?:[^\s#]*&)?w=[A-Za-z0-9_-]{80,}/.test(ein.value)) pruefen(ein.value); };
      ein.addEventListener('input', () => { sage(''); los(); });
      ein.addEventListener('keydown', e => { if (e.key === 'Enter') { e.stopPropagation(); pruefen(ein.value); } });
      box.append(reihe, qr, lab, msg); warten();
    } else if (r.stand === 'bestaetigt') {
      if (o.einrichtung) return o.fertig(r);
      leer('Verbunden', r.geht ? 'Jetzt noch den Schutz einschalten.' : 'Deine Vertrauensperson begleitet dich ab jetzt.');
      // Android: Der Schutz besteht aus Teilen, die man einzeln einschaltet (android.js)
      const teile = r.geht && r.schuetzen && window.lumenHandySchutz ? el('div') : null; let bereit = !teile;
      const los = knopf('Schutz einschalten', 'go', async () => {
        if (!bereit) return sage('Lumen-Wächter und Löschschutz braucht es für den Schutz. Schalte beide ein, dann geht es weiter.');
        if (!window.lumenHandySchutz) sage('Dein Mac fragt gleich nach seinem Passwort.');
        const x = r.schuetzen ? await window.lumen.settings('protect') : await frage('anwenden');
        if (!x || !x.ok) return sage((x && x.error) || 'Das hat nicht geklappt.');
        const n = await frage('stand');
        if (n.stand === 'keiner') return fertig();
        zeigen(n); sage('Fast fertig. Bitte klicke noch einmal.');
      });
      if (teile) { box.append(teile); window.lumenHandySchutz(teile, st => { bereit = !!(st.waechter && (st.admin || st.play)); if (bereit) sage(''); }); }
      if (r.geht) box.append(los);
      box.append(msg);
    } else {
      leer('Deine Vertrauensperson ist nicht hier?', 'Schick ihr einfach einen Link.');
      box.append(knopf('Link erstellen', 'go', async () => { const n = await frage('neu'); if (n && n.ok) zeigen(n); else sage((n && n.error) || 'Das hat nicht geklappt.'); }), msg);
    }
  }
  function fertig() {
    if (window.lumenHandySchutz) window.lumenHandySchutz(null);
    leer('Alles bereit', 'Deine Vertrauensperson begleitet dich ab jetzt.');
    if (!window.lumenHandySchutz) box.append(el('p', 'fernklein', 'Beim nächsten Treffen setzt sie auch das Administrator-Passwort neu. Dann ist Lumen noch besser geschützt.'));
  }
  return frage('stand').then(async r => {
    if (o.einrichtung && r && r.stand === 'keiner') r = await frage('neu');
    if (!r || !r.ok) { leer('Vertrauensperson verbinden', 'Das hat nicht geklappt.'); return; }
    zeigen(r);
    if (o.antwort && r.stand === 'wartet') pruefen(o.antwort);
  });
};
