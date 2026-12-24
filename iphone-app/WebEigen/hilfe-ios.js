// Einführung am iPhone und iPad: gleicher Aufbau wie am Computer (hilfe.js), aber jedes Kapitel zeigt einen Ort der App.
// Die goldenen Zahlen im Bild gehören zu den Zeilen darunter; antippen hebt beides hervor.
(function () {
  'use strict';
  const kind = () => document.documentElement.classList.contains('kind');
  const breit = () => innerWidth >= 700; // iPad: Leiste links statt unten (Seitenleiste.swift)
  const G = { browser: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.500c2.600 2.400 3.700 5.200 3.700 8.500s-1.100 6.100-3.700 8.500c-2.600-2.400-3.700-5.200-3.700-8.500s1.100-6.100 3.700-8.500z"/>',
    heute: '<path d="M3 17.500h18M7 17.500a5 5 0 0 1 10 0M12 6.500v2.500M4.800 10l1.700 1.600M19.200 10l-1.700 1.600"/>',
    kurse: '<path d="M2.500 9.500L12 5l9.500 4.500L12 14z"/><path d="M6.500 11.500v4.300c1.500 1.400 3.300 2.200 5.500 2.200s4-.8 5.500-2.200v-4.300M21.500 9.500v5"/>',
    mehr: '<rect x="4" y="4" width="6.800" height="6.800" rx="1.800"/><rect x="13.200" y="4" width="6.800" height="6.800" rx="1.800"/><rect x="4" y="13.200" width="6.800" height="6.800" rx="1.800"/><rect x="13.200" y="13.200" width="6.800" height="6.800" rx="1.800"/>',
    lupe: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', ring: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/><path d="M6 6l3.500 3.500M18 6l-3.500 3.500M6 18l3.500-3.500M18 18l-3.500-3.500"/>',
    haken: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', liste: '<path d="M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01"/>', mond: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>', spross: '<path d="M12 20v-8M12 12c0-3.500-2.500-5.500-6.500-5.500 0 3.500 2.500 5.500 6.500 5.500zM12 10c0-2.500 2-4.500 6-4.500 0 3-2 4.500-6 4.500z"/>' };
  const g = (n, w) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${G[n]}</svg>`;
  const app = (k, klein) => `<span class="ws-app${klein ? ' klein' : ''}">${window.lumenSvg ? window.lumenSvg(k, 34) : ''}</span>`;
  const pin = n => `<button type="button" class="ws-pin" data-ort="${n}" tabindex="-1" aria-hidden="true">${n}</button>`;
  const ort = (n, klasse, inhalt) => `<div class="${klasse} ws-ort" data-ort="${n}">${inhalt}${pin(n)}</div>`;
  const REITER = () => [['browser', 'Browser'], ['heute', 'Heute'], ...(kind() ? [] : [['kurse', 'Kurse']]), ['mehr', 'Mehr']];
  const leiste = (an, not) => `<div class="ws-leiste">${REITER().map(([k, n]) => `<button type="button" class="${k === an ? 'an' : ''}" data-reiter="${k}">${g(k)}<span>${n}</span></button>`).join('')}${breit() && kampf() ? (not ? ort(1, 'ws-notort', rettung()) : rettung()) : ''}</div>`;

  // Je Reiter ein kleiner, vereinfachter Bildschirm. z = goldene Zahlen zeigen
  const kampf = () => !document.documentElement.classList.contains('modus-glaube');
  const ohne = () => (window.lumenAusrichtung || 'katholisch') === 'ohne';
  const rettung = () => `<span class="ws-not">${g('ring', 2)}Notfall</span>`;
  const INHALT = {
    browser: z => { const o = z ? ort : (n, k, i) => `<div class="${k}">${i}</div>`;
      return `<div class="ws-oben">${o(3, 'ws-punkte', '<i></i><i></i><i></i>')}${kampf() && !breit() ? rettung() : ''}</div><img class="ws-logo" src="icon-gross.png" alt="">${o(1, 'ws-feld', g('lupe', 2) + 'Im Web suchen')}${o(2, 'ws-apps', app('kalender') + app('mail') + app('karte') + '<span class="ws-plus">+</span>')}`; },
    heute: z => { const o = z ? ort : (n, k, i) => `<div class="${k}">${i}</div>`;
      return `<div class="ws-kopfbild"><b>Guten Morgen</b></div>${o(1, 'ws-kacheln', `<span style="background-image:url(bilder/himmel-weizenfeld-im-abendlicht-klein.jpg)"><b>Gewohnheiten</b></span><span style="background-image:url(bilder/${ohne() ? 'berge-morgendaemmerung' : 'kirche-kirchenfenster'}-klein.jpg)"><b>${ohne() ? 'Heute' : (window.lumenAusrichtung || 'katholisch') === 'katholisch' ? 'Tagesheiliger' : 'Bibelwort'}</b></span>`)}${o(2, 'ws-tag', `<i class="an">${g('haken', 2.6)}</i><i>${g('spross')}</i><i>${g('liste')}</i><i>${g('mond')}</i>`)}${o(3, 'ws-paar', `<span>${app('tagebuch', 1)}Tagebuch</span><span>${ohne() ? app('kalender', 1) + 'Kalender' : app('bibel', 1) + 'Bibel'}</span>`)}`; },
    kurse: z => { const o = z ? ort : (n, k, i) => `<div class="${k}">${i}</div>`;
      return `<div class="ws-titel">Kurse</div>${o(1, 'ws-kurs', '<small>Tag 17 von 90</small><b>90 Tage Freiheit</b><u><i></i></u>')}${o(2, 'ws-saeulen', '<span style="background-image:url(bilder/stadt-mont-saint-michel-klein.jpg)"><b>Schutz</b></span><span style="background-image:url(bilder/wasser-steg-see-klein.jpg)"><b>Verzicht</b></span>')}`; },
    mehr: z => { const o = z ? ort : (n, k, i) => `<div class="${k}">${i}</div>`;
      return `<div class="ws-titel">Mehr</div>${o(1, 'ws-such', 'Alles finden')}${o(2, 'ws-fav', app(ohne() ? 'aufgaben' : 'bibel') + app('kalender') + app('notizen') + '<span class="ws-plus">+</span>')}${o(3, 'ws-zeile', `<span class="ws-app klein ws-navy">${g('mehr', 2)}</span>` + 'Alle Werkzeuge<em>›</em>')}${o(4, 'ws-zeile', app('settings', 1) + 'Einstellungen<em>›</em>')}`; }
  };
  const schirm = (k, z, not) => `<div class="ws ${breit() ? 'ws-breit' : ''}" data-an="${k}"><div class="ws-in ws-${k}">${INHALT[k](z)}</div>${leiste(k, not)}</div>`;
  const wo = k => breit() ? 'Links in der Leiste' : { browser: 'Unten, erster Knopf', heute: 'Unten, zweiter Knopf', kurse: 'Unten, dritter Knopf', mehr: 'Unten, letzter Knopf' }[k];

  window.lumenKapitelIOS = alt => {
    const letztes = alt[alt.length - 1], anfang = alt[0];
    return [
      { ...anfang, lead: 'Lumen ist dein Browser mit eingebautem Schutz und ein Begleiter für jeden Tag. In einer Minute zeigen wir dir, wo was ist.' },
      { kurz: 'Wo ist was?', h: 'Wo ist was?', art: 'reiter',
        lead: breit() ? 'Tippe die Leiste links einmal durch.' : 'Tippe die Leiste einmal durch.',
        punkte: [['browser', '<b>Browser</b> Suchen und surfen, mit Schutz.'], ['heute', '<b>Heute</b> Dein Schritt und dein Tagebuch.'],
          ...(kind() ? [] : [['kurse', '<b>Kurse</b> Geführte Wege, jeden Tag ein Stück.']]), ['mehr', '<b>Mehr</b> Alle Werkzeuge und die Einstellungen.']],
        szene: () => schirm('browser') },
      { kurz: 'Browser', nr: wo('browser'), h: 'Browser', lead: 'Du surfst wie gewohnt. Lumen verwischt anstössige Bilder und sperrt unpassende Seiten.',
        punkte: [[1, 'Hier suchst du im Internet.'], [2, 'Deine Web-Apps. Mit dem Plus fügst du weitere hinzu, zum Beispiel Telegram.'], [3, 'Hinter den drei Punkten liegen Lesezeichen, Verlauf und Downloads.']],
        szene: () => schirm('browser', true) },
      { kurz: 'Heute', nr: wo('heute'), h: 'Heute', lead: 'Hier beginnt dein Tag.',
        punkte: [[1, ohne() ? 'Dein Schritt und ein Gedanke für heute. Du kannst die Kacheln selbst wählen.' : (window.lumenAusrichtung || 'katholisch') === 'katholisch' ? 'Dein Schritt für heute und der Tagesheilige. Du kannst die Kacheln selbst wählen.' : 'Dein Schritt und ein Bibelwort für heute. Du kannst die Kacheln selbst wählen.'], [2, '«Dein Tag» zeigt, was jetzt dran ist, vom Morgen bis zum Abend.'], [3, ohne() ? 'Dein Tagebuch kannst nur du lesen.' : 'Tagebuch und Bibel. Dein Tagebuch kannst nur du lesen.']],
        szene: () => schirm('heute', true) },
      ...(kind() ? [] : [{ kurz: 'Kurse', nr: wo('kurse'), h: 'Kurse', lead: 'Geführte Wege, die dich Schritt für Schritt begleiten.',
        punkte: [[1, 'Dein laufender Kurs steht oben. Jeder Tag öffnet sich an seinem Tag.'], [2, 'Darunter wählst du, was du stärken möchtest, und findest den passenden Kurs.']],
        szene: () => schirm('kurse', true) }]),
      { kurz: 'Mehr', nr: wo('mehr'), h: 'Mehr', lead: 'Was du nicht gleich siehst, ist hier.',
        punkte: [[1, 'Hier findest du alles, zum Beispiel «Wetter».'], [2, 'Deine Favoriten: was du oft brauchst.'], [3, 'Mail, Karte, Notizen und alles andere.'], [4, 'Schutz und Vertrauensperson. Darunter liegt auch diese Einführung.']],
        szene: () => schirm('mehr', true) },
      ...(kampf() && !kind() ? [{ kurz: 'Notfall', h: 'Wenn es schwer wird', lead: 'Der Notfall-Knopf ist nie weit weg. Er sperrt den Browser für 12 Minuten und begleitet dich durch den schweren Moment.',
        punkte: [[1, breit() ? 'Im Browser steht er links in der Leiste.' : 'Im Browser steht er oben rechts, auf einer offenen Seite neben der Adresse.'], [2, 'Unter «Heute» heisst er «Hilfe im Moment der Versuchung».']],
szene: () => `<div class="ws-zwei">${breit() ? schirm('browser', false, true) : `<div class="ws"><div class="ws-in ws-browser"><div class="ws-oben"><em>Browser</em><span class="ws-punkte"><i></i><i></i><i></i></span>${ort(1, 'ws-notort', rettung())}</div><div class="ws-feld">${g('lupe', 2)}Im Web suchen</div></div></div>`}
          <div class="ws"><div class="ws-in ws-heute"><div class="ws-kopfbild"><b>Heute</b></div>${ort(2, 'ws-sos', g('ring', 2) + 'Hilfe im Moment der Versuchung')}</div></div></div>` }] : []),
      { ...letztes, probe: null, lead: 'Deine Vertrauensperson hält die Schlüssel. Dein Tagebuch sieht sie nie.',
        punkte: [['handy', 'Mit dem «Lumen Begleiter» auf ihrem Handy gibt sie Seiten frei.'], ['person', 'Der Wochenbericht zeigt ihr Zahlen, nie deine Texte.'], ['schloss', 'Verbinden kannst du sie gleich bei den ersten Schritten.']] }
    ];
  };

  // Antippen: Zahl im Bild oder Zeile darunter; bei «Wo ist was?» wechselt der kleine Bildschirm
  document.addEventListener('click', e => {
    const t = document.getElementById('tour'); if (!t || !t.contains(e.target)) return;
    const o = e.target.closest('[data-ort]'), r = e.target.closest('[data-reiter]');
    if (o) { const n = o.dataset.ort, an = !o.classList.contains('an') || o.classList.contains('ws-pin') && !o.parentNode.classList.contains('an'); t.querySelectorAll('[data-ort]').forEach(x => x.classList.toggle('an', an && x.dataset.ort === n)); }
    else if (r && t.dataset.art === 'reiter') {
      const k = r.dataset.reiter; document.getElementById('szene').innerHTML = schirm(k);
      t.querySelectorAll('.punkte [data-reiter]').forEach(x => x.classList.toggle('an', x.dataset.reiter === k));
    }
  });
  window.lumenPunktIOS = (ic, t) => typeof ic === 'number' ? `<li data-ort="${ic}"><span class="pi ws-zahl">${ic}</span><span>${t}</span></li>`
    : G[ic] && /^<b>/.test(t) ? `<li data-reiter="${ic}" class="${ic === 'browser' ? 'an' : ''}" role="button"><span class="pi">${g(ic)}</span><span>${t}</span></li>` : '';
})();
