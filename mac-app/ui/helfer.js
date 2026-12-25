// Notfall: Vertrauensperson mit einem Tipp anrufen oder ihr schreiben (Browser, Tagebuch, iPhone).
// Lumen ruft und schreibt nie von selbst: Es öffnet das Telefon oder die Nachricht, abschicken muss man sie selbst.
// ruf(cmd, arg) geht an main.js (helferCmd) oder an Helfer.swift:
//   'info' → { helfer: [{ n, t }], contact, land, wege: { anrufen, nachrichten, whatsapp, kontakte } }
//   'meineNummer' text → { meine } · 'speichern' [{ n, t }] · 'oeffnen' { weg, nr, text } · 'kopieren' text · 'kontakte' suchtext → [{ n, t }]
(function () {
  const VORWAHL = { CH: '41', LI: '423', DE: '49', AT: '43', FR: '33', IT: '39', LU: '352', BE: '32', NL: '31', GB: '44', IE: '353', US: '1', CA: '1', ES: '34', PT: '351', PL: '48', AU: '61', NZ: '64' };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const knopf = (txt, cls, fn) => { const b = el('button', cls || '', txt); b.type = 'button'; b.onclick = fn; return b; };
  const nrSauber = t => { const s = String(t || '').trim(), z = s.replace(/\D/g, ''); return z ? (/^\+/.test(s) ? '+' : '') + z.slice(0, 15) : ''; };
  // Für WhatsApp braucht es die Nummer mit Landesvorwahl, ohne + («079 …» in der Schweiz → «4179…»)
  function international(t, land) {
    const n = nrSauber(t); if (!n) return '';
    if (n[0] === '+') return n.slice(1);
    if (n.startsWith('00')) return n.slice(2);
    const v = VORWAHL[land]; if (!v) return '';
    if (land === 'US' || land === 'CA') return n.length === 10 ? v + n : n.length === 11 && n[0] === '1' ? n : '';
    if (n[0] === '0') return v + (land === 'IT' ? n : n.slice(1)); // Italien behält die 0 bei Festnetznummern
    return land === 'IT' && n[0] === '3' ? v + n : land === 'ES' || land === 'PT' || land === 'PL' || land === 'LU' || land === 'LI' ? v + n : '';
  }
  const gueltig = t => nrSauber(t).replace('+', '').length >= 3;

  const saetze = () => [
    'Ich habe gerade einen schweren Moment. Hast du kurz Zeit?', 'Kannst du mich bitte anrufen?',
    window.lumenAusrichtung === 'ohne' ? 'Bitte schreib mir kurz.' : 'Bitte bete für mich.'
  ].map(s => window.t ? window.t(s) : s);

  // Formular: Name und Nummer, bis zu zwei Menschen. fertig(liste) nach dem Speichern
  function formular(box, info, ruf, fertig, abbrechen) {
    box.textContent = '';
    const alt = info.helfer.length ? info.helfer.map(h => ({ ...h })) : [{ n: gueltig(info.contact) && !/\p{L}/u.test(info.contact) ? '' : info.contact || '', t: gueltig(info.contact) && !/\p{L}/u.test(info.contact) ? info.contact : '' }];
    const zeilen = el('div'), meldung = el('p', 'h-err'); meldung.setAttribute('role', 'alert');
    const male = () => {
      zeilen.textContent = '';
      alt.forEach((h, i) => {
        const z = el('div', 'h-zeile'), n = el('input'), t = el('input'), treffer = el('div', 'h-treffer');
        n.type = 'text'; n.placeholder = 'Name'; n.value = h.n; n.maxLength = 60; n.setAttribute('aria-label', 'Name');
        t.type = 'tel'; t.placeholder = 'Telefonnummer'; t.value = h.t; t.maxLength = 30; t.setAttribute('aria-label', 'Telefonnummer');
        t.oninput = () => { h.t = t.value; };
        n.oninput = async () => {
          h.n = n.value; treffer.textContent = '';
          if (!info.wege.kontakte || info.wege.kontakte === 'system' || n.value.trim().length < 2) return;
          const q = n.value, l = await ruf('kontakte', q); if (n.value !== q || !Array.isArray(l)) return;
          for (const k of l.slice(0, 5)) { const b = knopf('', 'sec', () => { h.n = k.n; h.t = k.t; male(); }); const x = el('span', 'notranslate', k.n + ' · ' + k.t); b.append(x); treffer.append(b); }
        };
        z.append(n, t);
        if (alt.length > 1) { const w = knopf('×', 'h-weg', () => { alt.splice(i, 1); male(); }); w.setAttribute('aria-label', 'Entfernen'); z.append(w); }
        zeilen.append(z, treffer);
        if (info.wege.kontakte === 'system') treffer.append(knopf('Aus Kontakten wählen', 'sec', async () => { const k = await ruf('kontakte', ''); if (k && k.n !== undefined) { h.n = k.n; h.t = k.t; male(); } }));
      });
      if (alt.length < 2) zeilen.append(knopf('Zweite Person hinzufügen', 'h-link', () => { alt.push({ n: '', t: '' }); male(); }));
    };
    male();
    const reihe = el('div', 'h-knoepfe');
    if (abbrechen) reihe.append(knopf('Abbrechen', 'sec', abbrechen));
    reihe.append(knopf('Speichern', '', async () => {
      const l = alt.map(h => ({ n: h.n.trim(), t: h.t.trim() })).filter(h => h.n || h.t);
      if (l.some(h => !h.n || !gueltig(h.t))) { meldung.textContent = 'Bitte gib Name und Telefonnummer ein.'; return; }
      const r = await ruf('speichern', l); fertig((r && r.helfer) || l);
    }));
    box.append(zeilen, meldung, reihe);
  }

  function schreiben(box, h, info, ruf, zurueck, eigene) {
    box.textContent = '';
    box.append(el('b', 'h-titel', `Nachricht an ${h.n}`));
    const auswahl = eigene || saetze(); let text = auswahl[0];
    const wahl = el('div', 'h-saetze'), wege = el('div', 'h-knoepfe'), hinweis = el('p', 'h-klein', 'Du siehst die Nachricht zuerst und schickst sie selbst ab.');
    auswahl.forEach((s, i) => { const b = knopf('', 'h-satz' + (i ? '' : ' on'), () => { text = s; wahl.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); }); b.setAttribute('aria-pressed', !i); b.append(el('span', 'notranslate', s)); wahl.append(b); });
    const auf = async (weg, nr) => { const ok = await ruf('oeffnen', { weg, nr, text }); if (!ok) hinweis.textContent = 'Das hat nicht geklappt. Ruf direkt an oder kopiere die Nachricht.'; };
    const wa = international(h.t, info.land);
    if (info.wege.nachrichten) wege.append(knopf('SMS', 'sec', () => auf('nachrichten', nrSauber(h.t))));
    if (info.wege.whatsapp && wa) wege.append(knopf('WhatsApp', 'sec', () => auf('whatsapp', wa)));
    wege.append(knopf('Kopieren', 'sec', async () => { await ruf('kopieren', text); hinweis.textContent = 'Kopiert. Füge die Nachricht dort ein, wo ihr euch schreibt.'; }));
    box.append(wahl, wege, hinweis); if (zurueck) box.append(knopf('Zurück', 'h-link', zurueck));
  }

  // Der QR-Teil wird erst geladen, wenn ihn jemand braucht
  const qrLaden = () => window.lumenQrSvg ? Promise.resolve() : new Promise((ja, nein) => { const s = document.createElement('script'); s.src = 'begleiten-qr.js'; s.onload = ja; s.onerror = nein; document.head.append(s); });

  function anrufen(box, h, info, ruf, zurueck) {
    if (info.wege.anrufen) return ruf('oeffnen', { weg: 'anrufen', nr: nrSauber(h.t) });
    // PC ohne Telefon: Nummer gross und als QR-Code fürs Handy
    box.textContent = '';
    box.append(el('b', 'h-titel', `${h.n} anrufen`), el('div', 'h-nummer notranslate', h.t));
    const c = el('div', 'h-qr'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'QR-Code mit der Telefonnummer');
    box.append(c, el('p', 'h-klein', 'Halte die Kamera deines Handys darauf und tippe auf die Nummer.'), knopf('Zurück', 'h-link', zurueck));
    qrLaden().then(() => { c.innerHTML = window.lumenQrSvg('tel:' + nrSauber(h.t)); }, () => { c.nextSibling.remove(); c.remove(); });
  }

  // Karte auf der Notfall-Seite. anlauf(): Anlaufstellen öffnen
  window.lumenHelfer = async function (box, ruf, anlauf) {
    const info = await ruf('info').catch(() => null);
    box.textContent = ''; box.classList.add('helfer');
    if (!info) return;
    info.helfer = Array.isArray(info.helfer) ? info.helfer : []; info.wege = info.wege || {};
    const karte = () => {
      box.textContent = '';
      for (const h of info.helfer) {
        const z = el('div', 'h-person');
        z.append(el('b', 'h-titel', `${h.n} erreichen`), el('div', 'h-nr notranslate', h.t));
        const r = el('div', 'h-knoepfe');
        r.append(knopf('Anrufen', 'h-ruf', () => anrufen(box, h, info, ruf, karte)), knopf('Schreiben', 'sec', () => schreiben(box, h, info, ruf, karte)));
        z.append(r); box.append(z);
      }
      if (!info.helfer.length) {
        box.append(el('b', 'h-titel', info.contact && /\p{L}/u.test(info.contact) ? `${info.contact} erreichen` : 'Jemanden erreichen'), el('p', 'h-klein', 'Mit einer Nummer genügt hier ein Tipp, um anzurufen oder zu schreiben.'));
        const r = el('div', 'h-knoepfe'); r.append(knopf('Nummer eintragen', '', bearbeiten)); box.append(r);
      }
      const f = el('div', 'h-fuss'); f.append(el('span', '', 'Niemand da?'), knopf('Anlaufstelle anrufen', 'h-link', anlauf));
      if (info.helfer.length) f.append(knopf('Nummer ändern', 'h-link h-leise', bearbeiten));
      box.append(f);
    };
    const bearbeiten = () => formular(box, info, ruf, l => { info.helfer = l; karte(); }, karte);
    karte();
  };
  // Einstellungen im Tagebuch: nur das Formular
  window.lumenHelferFormular = async function (box, ruf) {
    const info = await ruf('info').catch(() => null); if (!info) return;
    box.classList.add('helfer'); info.helfer = Array.isArray(info.helfer) ? info.helfer : []; info.wege = info.wege || {};
    const zeig = () => {
      box.textContent = '';
      if (!info.helfer.length) return formular(box, info, ruf, l => { info.helfer = l; zeig(); });
      for (const h of info.helfer) box.append(el('div', 'h-stand notranslate', h.n + ' · ' + h.t));
      box.append(knopf('Ändern', 'h-link', () => formular(box, info, ruf, l => { info.helfer = l; zeig(); }, zeig)));
    };
    zeig();
  };
  // Nur schreiben, mit eigenen Sätzen (nach einem Fall); ohne Nummer zuerst das Formular
  window.lumenHelferSchreiben = async function (box, ruf, eigene) {
    const info = await ruf('info').catch(() => null); box.textContent = ''; if (!info) return;
    box.classList.add('helfer'); info.helfer = Array.isArray(info.helfer) ? info.helfer : []; info.wege = info.wege || {};
    const zu = () => { box.textContent = ''; box.classList.remove('helfer'); };
    if (info.helfer.length) return schreiben(box, info.helfer[0], info, ruf, null, eigene);
    formular(box, info, ruf, l => { if (l.length) schreiben(box, l[0], info, ruf, null, eigene); else zu(); }, zu);
  };
  // Eigene Nummer: geht mit, wenn man die Vertrauensperson um Hilfe bittet. Eine Zeile, freiwillig
  window.lumenMeineNummer = async function (box, ruf) {
    const info = await ruf('info').catch(() => null); box.textContent = ''; if (!info) return;
    box.classList.add('helfer', 'h-meine');
    const zeig = () => {
      box.textContent = '';
      const z = el('div', 'h-meinzeile');
      if (info.meine) z.append(el('span', '', 'Deine Nummer geht mit:'), el('b', 'notranslate', info.meine), knopf('Ändern', 'h-link', aendern));
      else z.append(el('span', '', 'Mit deiner Nummer kann sie dich mit einem Tipp anrufen.'), knopf('Nummer eintragen', 'h-link', aendern));
      box.append(z);
    };
    const speichern = async t => { const r = await ruf('meineNummer', t); info.meine = (r && r.meine) || ''; zeig(); };
    const aendern = () => {
      box.textContent = '';
      const t = el('input'), err = el('p', 'h-err'), z = el('div', 'h-zeile'), r = el('div', 'h-knoepfe');
      t.type = 'tel'; t.maxLength = 30; t.value = info.meine || ''; t.placeholder = '079 …'; t.autocomplete = 'tel'; t.setAttribute('aria-label', 'Deine Handynummer'); err.setAttribute('role', 'alert');
      const los = () => { if (nrSauber(t.value).replace('+', '').length < 6) { err.textContent = 'Bitte gib eine Telefonnummer ein.'; return; } return speichern(t.value); };
      t.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); los(); } };
      z.append(t); r.append(knopf('Abbrechen', 'sec', zeig), knopf('Speichern', '', los));
      box.append(el('b', 'h-titel', 'Deine Handynummer'), el('p', 'h-klein', 'Sie geht nur mit, wenn du um Hilfe bittest, und nur deine Vertrauensperson kann sie lesen.'), z, err, r);
      if (info.meine) box.append(knopf('Nummer entfernen', 'h-link', () => speichern('')));
      t.focus();
    };
    zeig();
  };
  window.lumenHelferNummer = { nrSauber, international, gueltig };
  if (typeof module !== 'undefined') module.exports = window.lumenHelferNummer;
})();
