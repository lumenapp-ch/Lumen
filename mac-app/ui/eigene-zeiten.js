// «Mein Tagesablauf», Abschnitt «Fokuszeit» (bis 23.12. eine eigene Seite «Fokuszeiten»).
// Gespeichert wird wie bisher in fokuszeiten.json (Befehl «fokus»), darum bleibt alles Eingetragene bestehen.
(() => {
  const FOKUS_SVG = '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>';
  Object.assign(I, { schlaf: I.abend, fokus: FOKUS_SVG });
  const VORLAGEN = [
    { titel: 'Lernen', tage: [3], von: '14:00', bis: '16:00' },
    { titel: 'Schule', tage: [1, 2, 3, 4, 5], von: '08:00', bis: '12:00' },
    { titel: 'Arbeit', tage: [1, 2, 3, 4, 5], von: '09:00', bis: '17:00' },
    { titel: 'Eigene', tage: null, von: '18:00', bis: '19:00' }];
  let zeiten = [], schlaf = null, aktiv = null;
  const auf = new Set(), T = x => window.t ? window.t(x) : x;
  const speichern = lumenVerzoegert(async () => {
    const r = await L.fokus('save', { zeiten });
    $('ezGesagt').textContent = r && r.ok ? 'Gespeichert ✓' : 'Konnte nicht speichern.';
    setTimeout(() => { $('ezGesagt').textContent = ''; }, 2500);
    const s = await L.fokus('list'); if (s) { aktiv = s.aktiv; for (const f of nach) f(); }
  }, 500);
  const save = () => { for (const f of nach) f(); speichern.bald(); };
  let nach = []; // Untertitel der Zeilen, die sich beim Bearbeiten mitändern

  // Eine Zeile zum Aufklappen, gleich gebaut wie die Teile des Tages darüber
  function zeile(id, bild, titel, unter) {
    const d = el('details'), su = el('summary'), r = el('div', 'z'), f = el('span', 'fl ' + bild), tx = el('div', 't'), b = el('b'), u = el('small'), i = el('div', 'in');
    d.open = auf.has(id); d.ontoggle = () => { if (d.open) auf.add(id); else auf.delete(id); };
    f.innerHTML = svg(bild); tx.append(b, u); r.append(f, tx); r.insertAdjacentHTML('beforeend', svg('pf', 17, 'pf')); su.append(r); d.append(su, i);
    const neu = () => { titel(b); u.textContent = ''; u.append(...unter().map(x => el('span', '', x)).flatMap((x, n) => n ? [' · ', x] : [x])); };
    neu(); nach.push(neu); return { d, i };
  }
  function schalter(wert, name, fn) {
    const r = el('div', 'r'), lab = el('label', 'sw'), cb = el('input'); cb.type = 'checkbox'; cb.checked = wert; cb.setAttribute('aria-label', name); cb.onchange = () => fn(cb.checked);
    lab.append(cb, el('i')); r.append(lab, el('span', '', 'Eingeschaltet')); return r;
  }
  function vonBis(a, b, fn) {
    const r = el('div', 'r');
    for (const [k, v] of [['Von', a], ['Bis', b]]) { const e = el('input'); e.type = 'time'; e.value = v; e.setAttribute('aria-label', k); e.onchange = () => { if (e.value) fn(k, e.value); }; r.append(el('span', '', k === 'Von' ? 'Von' : 'bis'), e); }
    return r;
  }
  // Die Nacht hat ihren eigenen Wochenplan auf «Mitteilungen und Zeiten»; hier steht nur, was heute gilt
  function nachtZeile() {
    const b = el('button', 'pfeil'), r = el('div', 'z'), f = el('span', 'fl schlaf'), t = el('div', 't'); b.type = 'button'; f.innerHTML = svg('schlaf');
    t.append(el('b', '', 'Bettzeit und Mitteilungen'), el('small', '', schlaf ? `Heute Nacht ${uhr(schlaf.ab)} bis ${uhr(schlaf.bis)} Uhr` : ''));
    r.append(f, t); r.insertAdjacentHTML('beforeend', svg('pf', 17, 'pf')); b.append(r); b.onclick = () => L.ui('seite', 'mitteilungen'); $('ezNacht').replaceChildren(b);
  }
  function bauen() {
    const box = $('ez'); box.textContent = ''; nach = [];
    box.hidden = !zeiten.length;
    zeiten.forEach(z => {
      const x = zeile(z.id, 'fokus', b => { b.textContent = z.titel; b.translate = false; }, () => {
        if (!z.tage.length) return ['Kein Tag gewählt'];
        if (z.an === false) return ['Aus'];
        if (aktiv && aktiv.id === z.id) return [`Läuft jetzt, bis ${uhr(z.bis)} Uhr`];
        return [`${uhr(z.von)} bis ${uhr(z.bis)} Uhr`, tageText(z.tage), z.art === 'ablenkung' ? 'Ablenkungen gesperrt' : 'nur deine Seiten offen'];
      });
      const t = el('input'); t.type = 'text'; t.value = z.titel; t.maxLength = 40; t.setAttribute('aria-label', 'Titel'); t.oninput = () => { z.titel = t.value; save(); };
      const kopf = el('div', 'r'); kopf.append(t);
      x.i.append(schalter(z.an !== false, 'Aktiv', v => { z.an = v; save(); }), kopf, vonBis(z.von, z.bis, (k, v) => { z[k === 'Von' ? 'von' : 'bis'] = v; save(); }));
      const warn = el('p', 'hin warn', 'Wähle mindestens einen Tag, sonst wird diese Zeit nicht gespeichert.');
      const druck = (c, an_) => [...c.querySelectorAll('button')].forEach((b, n) => an(b, an_(n)));
      const tage = chips('An diesen Tagen', TAGE, n => z.tage.includes(n), n => { z.tage = z.tage.includes(n) ? z.tage.filter(y => y !== n) : [...z.tage, n].sort(); druck(tc, i => z.tage.includes(TAGE[i][0])); warn.hidden = !!z.tage.length; save(); });
      const tc = tage.querySelector('.ch'); warn.hidden = !!z.tage.length; x.i.append(tage, warn);
      const art = chips('In dieser Zeit', [['nur', 'Nur meine Seiten offen'], ['ablenkung', 'Nur Ablenkungen sperren']], k => (z.art || 'nur') === k, k => { z.art = k; druck(ac, i => ['nur', 'ablenkung'][i] === k); zeig(); save(); });
      const ac = art.querySelector('.ch');
      const sites = el('textarea'); sites.placeholder = 'Erlaubte Seiten, eine pro Zeile (z. B. moodle.ch, classroom.google.com)'; sites.setAttribute('aria-label', 'Erlaubte Seiten'); sites.value = (z.erlaubt || []).join('\n'); sites.oninput = () => { z.erlaubt = sites.value.split(/[\s,]+/).filter(Boolean); save(); };
      const such = el('label', 'r'), sc = el('input'); sc.type = 'checkbox'; sc.checked = z.suche !== false; sc.onchange = () => { z.suche = sc.checked; save(); }; such.append(sc, el('span', '', 'Suchen und Nachschlagen erlaubt (Google, Wikipedia, Wörterbücher)'));
      const hin = el('p', 'hin', 'Gesperrt werden Nachrichten, soziale Netzwerke, Videos und deine eigene Ablenkungsliste.');
      const zeig = () => { const nur = (z.art || 'nur') === 'nur'; sites.style.display = such.style.display = nur ? '' : 'none'; hin.style.display = nur ? 'none' : ''; }; zeig();
      const del = el('button', 'del', 'Zeit löschen'); del.type = 'button'; del.onclick = () => { zeiten = zeiten.filter(y => y !== z); bauen(); save(); };
      x.i.append(art, sites, such, hin, del); box.append(x.d);
    });
  }
  for (const v of VORLAGEN) {
    const b = el('button'); b.type = 'button'; b.append('+ ', el('span', '', v.titel));
    b.onclick = () => {
      const z = { ...v, tage: v.tage ? v.tage.slice() : [new Date().getDay()], id: Math.random().toString(36).slice(2, 9), titel: T(v.titel === 'Eigene' ? 'Fokus' : v.titel), art: 'nur', suche: true, an: true, erlaubt: [] };
      zeiten.push(z); auf.add(z.id); bauen(); save(); $('ez').lastElementChild.scrollIntoView({ block: 'nearest' });
    };
    $('ezNeu').append(b);
  }
  // Von «Fokuszeiten» (Einstellungen, Suche, Startseite, Timer) gleich zu diesem Abschnitt
  const hin = () => { if (location.hash === '#eigene') $('eigene').scrollIntoView({ block: 'start' }); };
  addEventListener('hashchange', hin);
  L.fokus('list').then(r => {
    if (!r) return;
    zeiten = r.zeiten || []; schlaf = r.schlaf; aktiv = r.aktiv; nachtZeile(); bauen(); hin(); setTimeout(hin, 300);
  });
})();
