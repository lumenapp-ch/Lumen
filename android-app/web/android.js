// Lumen für Android: Handy-Bedienung für die Seiten der Mac-App (Leiste unten, Menü «⋯», Zurück-Taste)
(function () {
  // Texte in der gewählten Sprache (Wörterbuch aus sprache.js, Android-Fassung aus lib/android/texte.json)
  const T = s => (window.LUMEN_T && window.LUMEN_T[s]) || s;
  startseite(); // dort gibt es window.lumen nicht
  const L = window.lumen; if (!L) return;
  const $ = id => document.getElementById(id);
  const seite = location.pathname.split('/').pop() || 'start.html';
  const SVG = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    start: '<path d="M3.5 10.5 12 4l8.5 6.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M12 13v5M10 15h4"/>',
    browser: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3"/>',
    tag: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    plan: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="m9 15 2 2 4-4"/>',
    mehr: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    neu: '<path d="M12 5v14M5 12h14"/>', vor: '<path d="m9 18 6-6-6-6"/>', laden: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
    stern: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>', lesen: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
    ue: '<path d="M3 5h9M7.5 3v2M5 5c.6 3.2 2.6 5.8 5.5 7.2M10 5c-.7 3.6-3 6.6-6 8"/><path d="m12 21 4.5-10 4.5 10M13.5 18h6"/>',
    schild: '<path d="M12 3 4.5 6v5.5c0 4.4 3.2 8.2 7.5 9.5 4.3-1.3 7.5-5.1 7.5-9.5V6z"/>', schluessel: '<circle cx="7.2" cy="12" r="5"/><path d="M12 12h9M18 12v3M15 12v2"/>',
    uhr: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', dl: '<path d="M12 4v11m0 0-4-4m4 4 4-4"/><path d="M5 20h14"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>', rede: '<path d="M4 5h16v11H9l-5 4z"/>',
    suche: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>', zahnrad: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'
  };

  // Zurück-Taste von Android: Lumen-Seiten schliessen wie der Pfeil oben links
  window.__lumenZurueck = () => { L.ui('closeToBrowser'); };

  // «Downloads» ist am Mac ein eigenes Fenster mit Schliessen-Knopf; auf dem Handy füllt es den Bildschirm und braucht einen Pfeil
  if (seite === 'downloads.html') {
    const b = document.createElement('button'); b.id = 'zurueckPfeil'; b.setAttribute('aria-label', T('Zurück')); b.innerHTML = SVG('<path d="m15 18-6-6 6-6"/>') + `<span>${T('Zurück')}</span>`;
    b.onclick = window.__lumenZurueck; document.body.prepend(b);
  }

  if (seite === 'browser.html') browserLeiste();
  if (seite === 'werkzeuge.html') werkzeuge();
  // Einrichten: Die Vorschau steht am Handy direkt unter der Wahl des Aussehens
  if (seite === 'wizard.html') { const v = $('vorschau'), st = document.querySelector('[data-step="aussehen"]'); if (v && st) st.append(v); }

  function browserLeiste() {
    let tabs = [], inner = null;
    const nav = document.createElement('nav'); nav.id = 'lumenNav';
    const knoepfe = [['start', 'Start', I.start], ['browser', 'Browser', I.browser], ['tag', 'Mein Tag', I.tag], ['plan', 'Mein Plan', I.plan], ['mehr', 'Mehr', I.mehr]];
    nav.innerHTML = knoepfe.map(([k, t, i]) => `<button data-k="${k}">${SVG(i)}<span>${T(t)}</span></button>`).join('');
    document.body.append(nav);
    nav.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const k = b.dataset.k;
      if (k === 'start') L.ui('home');
      if (k === 'browser') {
        if (inner) L.ui('closeToBrowser');
        const a = tabs.find(t => t.active);
        if (!a || !a.url) setTimeout(() => { $('addr').focus(); $('addr').select(); }, 150);
      }
      if (k === 'tag') L.ui('openDiary');
      if (k === 'plan') L.ui('seite', 'programm');
      if (k === 'bibel') L.ui('seite', 'bibel');
      if (k === 'mehr') L.ui('seite', 'werkzeuge');
    };
    const markieren = () => {
      const a = tabs.find(t => t.active);
      const n = inner && inner.name;
      const k = n === 'tagebuch' ? 'tag' : n === 'programm' ? 'plan' : n ? 'mehr' : (!a || !a.url) ? 'start' : 'browser';
      for (const b of nav.querySelectorAll('button')) b.classList.toggle('on', b.dataset.k === k);
    };
    // Handy eines Kindes: «Mein Plan» ist für Erwachsene, dort steht die Bibel
    let kind = false;
    L.settings('get').then(s => {
      if (!s || !s.kind) return; kind = true;
      const b = nav.querySelector('[data-k="plan"]'); b.dataset.k = 'bibel'; b.innerHTML = SVG(I.lesen) + `<span>${T('Bibel')}</span>`;
    });
    L.on('tabs', t => { tabs = t || []; markieren(); });
    L.on('inner', i => { inner = i; markieren(); });

    // Menü «⋯»: alles, was am Mac in der Leiste oben steht
    const mehr = document.createElement('button'); mehr.id = 'lumenMehr'; mehr.className = 'icon'; mehr.title = T('Mehr'); mehr.innerHTML = SVG(I.mehr);
    $('toolbar').append(mehr);
    const sheet = document.createElement('div'); sheet.id = 'lumenSheet'; sheet.className = 'hidden';
    document.body.append(sheet);
    const zu = () => sheet.classList.add('hidden');
    sheet.onclick = e => { if (e.target === sheet) zu(); };
    const tun = id => { zu(); if (id === '@lesezeichen') return L.ui('seite', 'lesezeichen'); if (id === '@spaeterLesen') return L.ui('spaeterLesen'); const el = $(id); if (el) el.click(); };
    mehr.onclick = () => {
      const a = tabs.find(t => t.active);
      const r = [['newTab', 'Neuer Tab', I.neu], ['forward', 'Vorwärts', I.vor], ['reload', 'Neu laden', I.laden], ['star', a && a.bookmarked ? 'Gemerkt' : 'Merken', I.stern],
        ...(a && a.url && !inner ? [['@spaeterLesen', a.gemerkt ? 'Nicht mehr merken' : 'Später lesen', I.uhr]] : []), ['@lesezeichen', 'Lesezeichen', I.stern],
        ['reader', 'Lesemodus', I.lesen], ['ueBtn', 'Übersetzen', I.ue], ['wbBtn', 'Werbeblocker', I.schild], ['pwBtn', 'Passwörter', I.schluessel],
        ['hist', 'Verlauf', I.uhr], ['dl', 'Downloads', I.dl], ['sucheBtn', 'Suchen', I.suche], ['profilBtn', 'Mein Profil', I.person], ['fbBtn', 'Rückmeldung', I.rede], ['settings', kind ? 'Für die Eltern' : 'Einstellungen', I.zahnrad]].filter(x => !kind || x[0] !== 'fbBtn');
      sheet.innerHTML = '<div class="box"><div class="griff"></div><div class="reihe">' + r.map(([id, t, i]) => `<button data-id="${id}">${SVG(i)}<span>${T(t)}</span></button>`).join('') + '</div>' +
        (tabs.length ? '<h3>' + T('Offene Tabs') + '</h3><div class="tabs">' + tabs.map(t => `<div class="tabz${t.active ? ' on' : ''}" data-t="${t.id}"><span></span><button data-x="${t.id}" title="${T('Schliessen')}">×</button></div>`).join('') + '</div>' : '') + '</div>';
      sheet.querySelectorAll('.tabz span').forEach((s, i) => { s.textContent = tabs[i].title || tabs[i].url || T('Startseite'); });
      sheet.querySelectorAll('.reihe button').forEach(b => { b.onclick = () => tun(b.dataset.id); });
      sheet.querySelectorAll('.tabz').forEach(d => { d.onclick = e => { if (e.target.dataset.x) { L.ui('closeTab', +e.target.dataset.x); zu(); return; } zu(); L.ui('activate', +d.dataset.t); }; });
      sheet.classList.remove('hidden');
    };

    // Platz oben und unten an Android melden, damit die Seiten dazwischen passen
    const melden = () => {
      const h = document.querySelector('header'), ov = !$('ov').classList.contains('hidden');
      window.__lumenAndroid({ k: 'insets', top: h ? h.getBoundingClientRect().height : 58, bottom: ov ? 0 : nav.getBoundingClientRect().height });
    };
    new ResizeObserver(melden).observe(document.body);
    new MutationObserver(melden).observe($('ov'), { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('load', melden); setTimeout(melden, 300);
  }

  // «Schutz auf diesem Handy»: Wächter, Löschschutz, Systemfilter, Akku, Standardbrowser. Steht in den Einstellungen,
  // im Schutz-Bereich der Vertrauensperson und beim Einrichten (wizard.js ruft lumenHandySchutz selbst auf).
  const TEILE = [
    ['waechter', 'Lumen-Wächter', 'Sperrt gesperrte Apps und andere Browser, setzt Zeitlimits durch und schützt Lumen vor dem Abschalten. Dafür sieht er, welche App offen ist. Er speichert keine Bildschirminhalte und schickt nichts weg.', 'Einschalten', 'In der Liste «Lumen-Wächter» suchen (manchmal unter «Installierte Apps») und einschalten.'],
    ['admin', 'Löschschutz', 'Lumen lässt sich nicht einfach löschen. Entfernen geht nur mit dem Antrag.', 'Einschalten', ''],
    ['filter', 'Filter für das ganze Handy', 'Gesperrte Seiten sind auch in anderen Apps gesperrt. Android nennt das eine VPN-Verbindung. Sie läuft nur auf dem Handy, nichts geht an einen Lumen-Server.', 'Einschalten', ''],
    ['akku', 'Im Hintergrund weiterlaufen', 'Damit das Handy Lumen nicht zum Stromsparen beendet.', 'Erlauben', ''],
    ['standard', 'Lumen als Standardbrowser', 'Links aus Mail und Nachrichten öffnen sich dann geschützt in Lumen.', 'Festlegen', '']
  ];
  const KIND = { // Handy eines Kindes: andere Worte
    waechter: 'Schliesst gesperrte Apps und andere Browser und verhindert, dass dein Kind Lumen abschaltet. Er speichert keine Bildschirminhalte und schickt nichts weg.',
    admin: 'Dein Kind kann Lumen nicht löschen. Aufheben geht mit deinem Eltern-Code.'
  };
  let schutzUhr = null;
  window.lumenHandySchutz = function (box, melden, voll) {
    clearInterval(schutzUhr); schutzUhr = null;
    const A = window.lumenAndroid; if (!A || !box) return;
    box.classList.add('handySchutz');
    let stand = '';
    const zeichnen = async () => {
      const st = (await A('status')) || {};
      if (melden) melden(st);
      // Google Play erlaubt den Löschschutz nur auf dem Handy eines Kindes (Loeschschutz.erlaubt in Admin.kt)
      // und einen Filter für das ganze Handy nur Organisationen (Systemfilter.kt)
      const teile = TEILE.filter(x => !(st.play && x[0] === 'admin') && (x[0] !== 'filter' || st.filterGeht)).map(x => (st.kind && KIND[x[0]] ? [x[0], x[1], KIND[x[0]], x[3], x[4]] : x));
      const jetzt = JSON.stringify([...teile.map(x => !!st[x[0]]), !!st.eingeschraenkt, !!st.privatesDns, st.bilder]);
      if (jetzt === stand) return; // nichts geändert: Knöpfe nicht unter dem Finger austauschen
      stand = jetzt;
      const link = (a, t) => `<button type="button" class="hsLink" data-a="${a}">${T(t)}</button>`;
      box.innerHTML = (voll ? `<h2>${T('Schutz auf diesem Handy')}</h2><p class="h2s">${st.kind ? T('Diese Teile haben deine Eltern für dich eingeschaltet.') : T('Diese Teile braucht Lumen auf Android. Einschalten geht jederzeit. Ist der Schutz eingerichtet, geht Ausschalten nur mit der Vertrauensperson.')}</p>` : '') +
        teile.map(([k, t, d, b, h]) => `<div class="hs${st[k] ? ' an' : ''}"><span class="hsP">${st[k] ? '✓' : '!'}</span><div class="hsT"><b>${T(t)}</b>${st[k] && !voll ? '' : `<small>${T(d)}</small>`}` +
          (h && !st[k] ? `<small class="hsWie">${T(h)}</small>` + (st.eingeschraenkt ? `<small class="hsWie">${T('Der Schalter ist grau oder gesperrt? Öffne die App-Info von Lumen, tippe oben rechts auf ⋮ und wähle «Eingeschränkte Einstellungen zulassen». Danach geht es.')} ${link('appInfo', 'App-Info öffnen')}</small>` : '') : '') +
          `</div>${st[k] ? `<em>${T('aktiv')}</em>` : `<button type="button" data-a="${k}">${T(b)}</button>`}</div>`).join('') +
        (voll && st.bilder && st.bilder.length ? `<div class="hs an" id="hsBilder"><span class="hsP">✓</span><div class="hsT"><b>${T('Bilder in anderen Apps')}</b><small>${T('Lumen prüft Bilder in diesen Apps, solange sie offen sind:')} <span></span>. ${T(st.kind ? 'Ändern können das nur deine Eltern.' : 'Ändern geht nur mit dem Passwort der Vertrauensperson.')}</small></div><em>${T('aktiv')}</em></div>` : '') +
        (st.privatesDns ? `<p class="hsWarn">${T('«Privates DNS» ist fest eingestellt. Dann geht die Namensauflösung am Filter vorbei. Bitte unter Netzwerk › Privates DNS auf «Automatisch» stellen.')} ${link('dnsEinstellungen', 'Öffnen')}</p>` : '');
      const wo = box.querySelector('#hsBilder small span'); if (wo) wo.textContent = st.bilder.join(', ');
      for (const b of box.querySelectorAll('button[data-a]')) b.onclick = async e => { e.preventDefault(); await A(b.dataset.a); setTimeout(zeichnen, 600); };
    };
    zeichnen();
    schutzUhr = setInterval(zeichnen, 2000); // nach der Rückkehr aus den Android-Einstellungen gleich aktuell
  };
  if (seite === 'einstellungen.html' || seite === 'settings.html') {
    const box = document.createElement('section');
    const ziel = seite === 'settings.html' ? document.querySelector('#s-schutz .inner') : document.querySelector('.sub');
    if (ziel) { if (seite === 'settings.html') ziel.prepend(box); else ziel.after(box); window.lumenHandySchutz(box, null, true); }
  }

  if (seite === 'settings.html' && $('apps') && $('main')) {
    const ort = document.createElement('div'), haupt = $('main'); $('apps').after(ort);
    bilderWahl(ort, {
      lesen: async () => { const s = await L.settings('get'), r = s && s.unlocked && await L.settings('apps'); return r && r.ok ? { apps: r.apps, an: !!s.appBilderAn, gewaehlt: s.appBilderApps } : null; }
    }).then(w => {
      if (!w) return;
      window.lumenPatch = () => { const x = w.wert(); return x ? { appBilderAn: x.an, appBilderApps: x.gewaehlt } : {}; };
      L.on('settings-changed', w.laden);
      let offen = !haupt.classList.contains('hidden'); // die Seite ist zu, bis das Passwort stimmt
      new MutationObserver(() => { const o = !haupt.classList.contains('hidden'); if (o && !offen) w.laden(); offen = o; }).observe(haupt, { attributes: true, attributeFilter: ['class'] });
    });
  }
  window.lumenBilderWahl = bilderWahl; // auch für die Eltern (kind.js)

  // «Bilder in anderen Apps prüfen» (nur Fassung von der Website, ab Android 11): Schalter und Wahl der Apps.
  // q.lesen() holt { apps, an, gewaehlt }; q.neu(wert) speichert sofort, ohne q.neu speichert die Seite selbst (lumenPatch).
  // Einschalten geht erst nach dem Hinweis mit Zustimmung (Zustimmung.kt), ändern nur mit dem Passwort der Vertrauensperson oder dem Eltern-Code.
  async function bilderWahl(ort, q) {
    const A = window.lumenAndroid; if (!A || !ort) return null;
    const st = await A('status'); if (!st || !st.bilderGeht) return null;
    const box = document.createElement('div'); box.className = 'bilderWahl'; box.id = 'bilderWahl';
    box.innerHTML = `<div class="bwKopf"><div><b>${T('Bilder in anderen Apps prüfen')}</b><small>${T('Solange eine der gewählten Apps offen ist, schaut Lumen etwa jede Sekunde nach anzüglichen Bildern und deckt sie zu. Vor Android 14 schliesst Lumen stattdessen die App. Alles bleibt auf dem Handy, nichts wird gespeichert.')}</small></div><label class="bwSchalter"><input type="checkbox" id="appBilderAn" aria-label="${T('Bilder in anderen Apps prüfen')}"><i></i></label></div>
      <div class="bwMehr hidden"><div class="bwBild" aria-hidden="true"><span class="bwHandy"><i></i><i></i><em>${SVG(I.schild)}</em></span><span class="bwPfeil">›</span><span class="bwHandy zu"><u></u><s></s><s></s></span></div>
      <h4>${T('In diesen Apps')}</h4><div class="bwListe"></div><p class="bwKlein">${T('Apps für Banken, Mail, Nachrichten, Passwörter und Gesundheit lässt Lumen weg, soweit es sie erkennt.')}</p></div>`;
    ort.replaceChildren(box);
    const an = box.querySelector('#appBilderAn'), mehr = box.querySelector('.bwMehr'), reihen = box.querySelector('.bwListe');
    let apps = [], gewaehlt = new Set();
    const wert = () => (apps.length ? { an: an.checked, gewaehlt: [...gewaehlt] } : null), neu = () => { if (q.neu && apps.length) q.neu(wert()); };
    const zeigen = () => {
      mehr.classList.toggle('hidden', !an.checked); reihen.textContent = '';
      const rang = a => (a.bilder === 'vorschlag' ? 0 : 1);
      for (const a of [...apps].sort((x, y) => rang(x) - rang(y))) {
        const l = document.createElement('label'), i = document.createElement('input'), n = document.createElement('span');
        i.type = 'checkbox'; i.id = 'bild:' + a.name; i.checked = gewaehlt.has(a.name); n.textContent = a.label;
        i.onchange = () => { if (i.checked) gewaehlt.add(a.name); else gewaehlt.delete(a.name); neu(); };
        if (a.icon) l.append(Object.assign(document.createElement('img'), { src: a.icon, alt: '' }));
        l.append(n, i); reihen.append(l);
      }
    };
    const laden = async () => {
      const r = await q.lesen(); if (!r) return;
      apps = r.apps.filter(a => a.bilder && a.bilder !== 'nie'); gewaehlt = new Set(r.gewaehlt || []); an.checked = r.an; zeigen();
    };
    an.addEventListener('change', async () => {
      if (an.checked && !(await A('bilderFragen'))) an.checked = false;
      if (an.checked && !gewaehlt.size) gewaehlt = new Set(apps.filter(a => a.bilder === 'vorschlag').map(a => a.name)); // Vorschlag: soziale Netzwerke und Videos
      zeigen(); neu();
    });
    await laden();
    return { laden, wert };
  }

  // Passwörter mit der App «Passwörter» von Apple austauschen geht nur am Mac
  if (seite === 'passwoerter.html') document.querySelectorAll('.nurmac:not(#pkBox)').forEach(e => e.remove());

  // Notizen: eine Spalte nach der anderen (Ordner, Liste, Notiz) mit Zurück-Knöpfen, wie am iPhone
  if (seite === 'notizen.html' && document.querySelector('.app')) {
    const app = document.querySelector('.app');
    const zeige = v => { app.classList.remove('v-side', 'v-list', 'v-ed'); app.classList.add('v-' + v); };
    const knopf = v => { const b = document.createElement('button'); b.className = 'ios-zurueck'; b.textContent = '‹'; b.setAttribute('aria-label', T('Zurück')); b.onclick = e => { e.stopPropagation(); zeige(v); }; return b; };
    const einbauen = () => {
      const such = document.querySelector('#list .search'); if (such && !such.querySelector('.ios-zurueck')) such.prepend(knopf('side'));
      const tool = $('tool'); if (tool && !tool.querySelector('.ios-zurueck')) tool.prepend(knopf('list'));
    };
    zeige('list'); einbauen(); new MutationObserver(einbauen).observe(app, { childList: true, subtree: true });
    app.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('.ios-zurueck') || t.closest('.mehr') || t.closest('input')) return;
      if (t.closest('#side .it')) setTimeout(() => zeige('list'), 0);
      else if (t.closest('#list .n') || t.closest('#list .neu') || t.closest('.nichts button')) setTimeout(() => zeige('ed'), 0);
    }, true);
  }

  // Startseite wie am iPhone (handy.css, body.heuteneu): zwei Bilder nebeneinander, «Dein Tag» zuerst kurz.
  // Notfall und Tagebuch stehen am Android-Handy schon in den Leisten oben und unten, darum hier nicht nochmals.
  function startseite() {
    const e = id => document.getElementById(id), pfad = e('pfad');
    if (!pfad || !e('heuteCard') || e('pfadMehr')) return;
    document.body.classList.add('heuteneu');
    const mehr = document.createElement('button'); mehr.type = 'button'; mehr.id = 'pfadMehr'; mehr.setAttribute('aria-controls', 'pfad'); pfad.after(mehr);
    const kurz = zu => { pfad.classList.toggle('zu', zu); mehr.textContent = zu ? T('Alles zeigen') : T('Weniger zeigen'); mehr.setAttribute('aria-expanded', String(!zu)); };
    kurz(true); mehr.onclick = () => kurz(!pfad.classList.contains('zu'));
    // Zugeklappt sind die Namen nicht zu sehen: Antippen zeigt sie zuerst, statt gleich etwas abzuhaken
    pfad.addEventListener('click', ev => { if (pfad.classList.contains('zu') && !ev.target.closest('.tf-dran')) { ev.preventDefault(); ev.stopPropagation(); kurz(false); } }, true);
  }

  // «Mehr» (Alle Werkzeuge): Einstellungen gleich oben
  function werkzeuge() {
    const los = () => {
      if ($('lumenEinst')) return;
      const g = $('g'); if (!g) return;
      const d = document.createElement('div'); d.className = 'k'; d.id = 'lumenKasten';
      const e = (id, ton, i, t) => `<div class="i" id="${id}" role="button" tabindex="0"><span class="tile ${ton}">${SVG(i)}</span><b>${T(t)}</b></div>`;
      d.innerHTML = '<div class="grp">Lumen</div><div class="r">' + e('lumenEinst', 'gold', I.zahnrad, 'Einstellungen') + e('lumenLz', 'sonne', I.stern, 'Lesezeichen') + '</div>';
      g.parentNode.insertBefore(d, g);
      for (const [id, ziel] of [['lumenEinst', 'einstellungen'], ['lumenLz', 'lesezeichen']]) { $(id).onclick = () => L.ui('seite', ziel); $(id).onkeydown = ev => { if (ev.key === 'Enter') L.ui('seite', ziel); }; }
      L.settings('get').then(s => {
        if (!s || !s.kind) return;
        const k = document.createElement('div'); k.className = 'card'; k.id = 'lumenKind'; k.setAttribute('role', 'button'); k.tabIndex = 0;
        k.innerHTML = `<span class="tile gold">${SVG(I.person)}</span><div><b>${T('Lumen und deine Eltern')}</b><small>${T('Was sie sehen und was nicht')}</small></div>`;
        k.onclick = () => L.ui('seite', 'kind'); $('lumenEinst').before(k);
      });
    };
    if (document.readyState === 'complete') los(); else window.addEventListener('load', los);
    setTimeout(los, 600);
  }
})();
