// Vertrauensperson aus der Ferne verbinden: gleiche Oberfläche in der Einrichtung (wizard.html) und auf fern.html.
// Bewusst kurz (Wunsch 22.12.): ein Satz, ein Knopf. window.lumenFern(box, { einrichtung, fertig }) zeichnet den jetzigen Stand.
window.lumenFern = (box, o = {}) => {
  const frage = (cmd, mehr) => window.lumen.settings('fern', { cmd, ...mehr }).catch(() => ({ ok: false }));
  const el = (tag, klasse, text) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text) e.textContent = text; return e; };
  const knopf = (text, klasse, fn) => { const b = el('button', klasse, text); b.type = 'button'; b.onclick = async () => { b.disabled = true; try { await fn(b); } finally { b.disabled = false; } }; return b; };
  const msg = el('p', 'fernmsg'); msg.setAttribute('role', 'status');
  const sage = t => { msg.textContent = t || ''; };
  const leer = (titel, satz) => { box.textContent = ''; sage(''); if (titel) box.append(el(o.einrichtung ? 'h1' : 'h2', '', titel)); if (satz) box.append(el('p', 'lead', satz)); };

  async function pruefen(text) {
    const r = await frage('pruefen', { text });
    if (!r || !r.ok) return sage((r && r.error) || 'Das hat nicht geklappt.');
    if (r.frage) return zeigen(r);
    return weiter(r);
  }
  async function weiter(r) {
    if (o.einrichtung) return o.fertig(r);
    const a = await frage('anwenden');
    if (!a || !a.ok) { zeigen(r); return sage((a && a.error) || 'Das hat nicht geklappt.'); }
    if (a.stand === 'keiner') fertig(a); else zeigen(a);
  }
  function zeigen(r) {
    if (r.stand === 'wartet') {
      // Wunsch 25.12.: der QR-Code zuerst und offen, darunter der Link für den, der nicht da ist
      leer('Lade deine Vertrauensperson ein', 'Ist sie bei dir? Dann scannt sie den Code mit der Kamera ihres Handys.');
      const c = el('canvas', 'fernqr'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'QR-Code'); window.lumenQR(c, r.link);
      const nicht = el('p', 'fernnicht'); nicht.append(el('b', '', 'Ist sie nicht da?'), ' ', el('span', '', 'Dann schick ihr den Link.'));
      const reihe = el('div', 'fernreihe');
      reihe.append(knopf('Link kopieren', 'go', async b => { await navigator.clipboard.writeText(r.link); b.textContent = 'Kopiert'; setTimeout(() => { b.textContent = 'Link kopieren'; }, 2000); }),
        knopf('Per E-Mail', 'fernzweit', () => frage('mail')));
      const lab = el('label', 'fernlabel', 'Antwort bekommen? Tippe sie in Lumen an oder füge sie hier ein'), ein = el('input', 'feld'); ein.type = 'text'; ein.placeholder = 'https://…'; ein.spellcheck = false; ein.autocomplete = 'off'; lab.append(ein);
      const los = () => { if (/#(?:[^\s#]*&)?w=[A-Za-z0-9_-]{80,}/.test(ein.value)) pruefen(ein.value); };
      ein.addEventListener('input', () => { sage(''); los(); });
      ein.addEventListener('keydown', e => { if (e.key === 'Enter') { e.stopPropagation(); pruefen(ein.value); } });
      box.append(c, nicht, reihe, lab, msg);
    } else if (r.stand === 'bestaetigt' && r.frage) {
      // Zuerst sagen, was hinausgeht: Ohne Tipp geht nichts hinaus
      leer(r.vp ? r.vp + ' begleitet dich' : 'Deine Vertrauensperson begleitet dich', 'Das erfährt deine Vertrauensperson ab jetzt von Lumen, verschlüsselt:');
      const l = el('ul', 'fernliste');
      for (const x of ['wenn du sie um Hilfe bittest', 'wenn kurz nacheinander mehrere Seiten gesperrt werden', 'wenn mehrmals ein falsches Passwort eingegeben wird', 'wenn jemand Lumen umgehen will', 'einmal am Tag, dass Lumen läuft']) l.append(el('li', '', x));
      const nie = el('p', 'fernklein'); nie.append(el('b', '', 'Nie eine Adresse oder ein Bild.'), ' ', el('span', '', 'Ausschalten geht später in den Einstellungen mit ihrem Passwort.'));
      const reihe = el('div', 'fernreihe'), los = an => async () => { if (an && !r.nummer) return nummer(r); const n = await frage('meldungen', { an }); if (!n || !n.ok) return sage((n && n.error) || 'Das hat nicht geklappt.'); await weiter(n); };
      reihe.append(knopf('Verbinden', 'go', los(true)), knopf('Ohne Meldungen verbinden', 'fernzweit', los(false)));
      box.append(l, nie, reihe, msg);
    } else if (r.stand === 'bestaetigt') {
      if (o.einrichtung) return o.fertig(r);
      leer('Verbunden', r.geht ? 'Jetzt noch den Schutz einschalten.' : 'Deine Vertrauensperson ist ab jetzt an deiner Seite.');
      if (r.geht) box.append(knopf('Schutz einschalten', 'go', async () => {
        sage('Dein Mac fragt gleich nach seinem Passwort.');
        const x = r.schuetzen ? await window.lumen.settings('protect') : await frage('anwenden');
        if (!x || !x.ok) return sage((x && x.error) || 'Das hat nicht geklappt.');
        const n = await frage('stand');
        if (n.stand === 'keiner') return fertig(n);
        zeigen(n); sage('Fast fertig. Bitte klicke noch einmal.');
      }));
      box.append(msg);
    } else {
      leer('Deine Vertrauensperson ist nicht hier?', 'Verbinde ihr Handy mit einem Link.');
      box.append(knopf('Vertrauensperson einladen', 'go', async () => { const n = await frage('neu'); if (n && n.ok) zeigen(n); else sage((n && n.error) || 'Das hat nicht geklappt.'); }), msg);
    }
  }
  // Freiwillig, bevor etwas hinausgeht: Mit der Nummer genügt der Vertrauensperson beim Hilferuf ein Tipp zum Anrufen
  function nummer(r) {
    leer(r.vp ? 'Wie kann ' + r.vp + ' dich erreichen?' : 'Wie kann sie dich erreichen?', 'Bittest du um Hilfe, kann dich deine Vertrauensperson mit einem Tipp anrufen.');
    const klein = el('p', 'fernklein', 'Sie geht nur mit, wenn du um Hilfe bittest, und nur deine Vertrauensperson kann sie lesen.'); klein.style.marginTop = '12px';
    const lab = el('label', 'fernlabel', 'Deine Handynummer'), ein = el('input', 'feld'); ein.type = 'tel'; ein.maxLength = 30; ein.placeholder = '079 …'; ein.autocomplete = 'tel'; lab.append(ein);
    const los = nr => async () => {
      if (nr && ein.value.replace(/\D/g, '').length < 6) return sage('Bitte gib eine Telefonnummer ein.');
      const n = await frage('meldungen', { an: true, ...(nr ? { nr: ein.value } : {}) }); if (!n || !n.ok) return sage((n && n.error) || 'Das hat nicht geklappt.'); await weiter(n);
    };
    ein.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); los(true)(); } });
    const reihe = el('div', 'fernreihe'); reihe.append(knopf('Weiter', 'go', los(true)), knopf('Lieber nicht', 'fernzweit', los(false)));
    box.append(lab, klein, reihe, msg); ein.focus();
  }
  function fertig(r) {
    leer('Ihr seid verbunden', 'Deine Vertrauensperson ist ab jetzt an deiner Seite.');
    if (r && r.gemeldet) box.append(el('p', 'fernklein', r.gemeldet === 'ja' ? 'Eine erste Mitteilung ist zu ihr unterwegs.' : 'Die Sofort-Meldungen liessen sich nicht einschalten. Sie kann sie im Begleiter unter «Hilfe» nochmals einrichten.'));
    box.append(el('p', 'fernklein', 'Beim nächsten Treffen setzt sie auch das Administrator-Passwort neu. Dann ist Lumen noch besser geschützt.'));
  }
  return frage('stand').then(async r => {
    if (o.einrichtung && r && r.stand === 'keiner') r = await frage('neu');
    if (!r || !r.ok) { leer('Vertrauensperson verbinden', 'Das hat nicht geklappt.'); return; }
    zeigen(r);
    if (o.antwort && r.stand === 'wartet') pruefen(o.antwort);
  });
};
