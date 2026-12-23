// Live-Vorschau in der Einrichtung (21.12., Wunsch: «beim Einrichten direkt sehen, wie das dann aussieht»).
// Rechts neben jedem Schritt eine kleine Lumen-Startseite, die jede Wahl sofort zeigt: Name im Gruss,
// Ausrichtung, Aussehen (Hell/Weiss/Dunkel, Farbe), Wofür, Seitenleiste, Strenge, Apps, Zeiten, Touch ID.
// Alle Klassen beginnen mit «tf-», damit look.js die festen Vorschau-Farben nicht umfärbt.
(function () {
  const box = document.getElementById('vorschau'); if (!box) return;
  const T = s => (window.t ? window.t(s) : s);
  const esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const sym = (k, s) => (window.LUMEN_SYM && window.LUMEN_SYM[k] ? window.lumenSvg(k, s) : '');
  const FARBEN = { gold: ['#a8781f', '#d9b46a', '#fbf0da'], salbei: ['#4f7a4a', '#94b88a', '#e8f0e3'], himmelblau: ['#3f6f9f', '#8fb0d2', '#e5eef7'], weinrot: ['#8e2f3c', '#c98a93', '#f6e6e7'], violett: ['#6b4a8c', '#b89acb', '#f1e9f5'], rosa: ['#a8577a', '#dba3bb', '#f8e9ef'] };
  const SCHLOSS = s => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>`;
  const KJ = { v: 'violett', w: 'gold', g: 'salbei', r: 'weinrot', ro: 'rosa', s: 'violett' };
  const GRUND = {
    creme: { bg: 'linear-gradient(160deg,#fffaf0,#f6ead6)', card: '#fffdf9', line: '#eadfcd', ink: '#26304f', mute: '#8a7f6c', bar: '#f1e6d3', side: '#f7eddc', top: '#f4e6cf' },
    weiss: { bg: '#ffffff', card: '#ffffff', line: '#e6e6e6', ink: '#1d1d1f', mute: '#86868b', bar: '#ececec', side: '#f6f6f6', top: '#f2f2f2' },
    dunkel: { bg: 'linear-gradient(160deg,#1f2127,#16181d)', card: '#23262d', line: '#353841', ink: '#ece7df', mute: '#9c968b', bar: '#353841', side: '#1b1d22', top: '#1b1d22' }
  };
  const BESCHRIFTUNG = {
    welcome: 'So begrüsst dich Lumen auf der Startseite.',
    geraete: 'Verbunden zeigt jedes Gerät dieselben Inhalte und denselben Schutz.',
    ausrichtung: 'Die grosse Karte und das Wort für heute richten sich nach deiner Wahl.',
    aussehen: 'Grundfarbe und Akzentfarbe für ganz Lumen.',
    modus: 'Mit «Ich kämpfe …» kommen Tageszähler und Notfall-Knopf dazu.',
    pin: 'Das Passwort schützt die Einstellungen beim Zahnrad.',
    schutz: 'So sieht eine Bildersuche mit dieser Strenge aus.',
    vp: 'So startet dein Lumen.',
    niemand: 'Auf der Startseite erinnert dich Lumen einmal pro Woche daran, wen du fragen könntest.',
    messenger: 'Gewählte Messenger erscheinen links in der Seitenleiste.',
    leiste: 'Deine Seitenleiste links, genau in dieser Reihenfolge.',
    privat: 'Ein Schloss zeigt, was erst mit Touch ID aufgeht.',
    time: 'So sieht der Browser in der Nachtruhe aus.',
    protect: 'So startet dein Lumen.',
    remote: 'So startet dein Lumen.',
    done: 'So startet dein Lumen.'
  };
  let zustand = {};

  function kirchenjahr() {
    try { return window.lumenKirchenjahr ? window.lumenKirchenjahr(new Date()) : null; } catch { return null; }
  }
  function akzent(z) {
    if (z.farbe !== 'kirchenjahr') return FARBEN[z.farbe] || FARBEN.gold;
    const kj = kirchenjahr(); return FARBEN[(kj && KJ[kj.farbCode]) || 'gold'];
  }
  function gruss(name) {
    const h = new Date().getHours();
    const g = h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend';
    return T(g) + (name ? ', ' + name : '');
  }
  const zeilen = (n, breit) => Array.from({ length: n }, (_, j) => `<i class="tf-z" style="width:${j === n - 1 ? 58 : breit[j % breit.length]}%"></i>`).join('');

  function startseite(z, a, g) {
    const kj = kirchenjahr();
    const zeit = z.ausrichtung === 'ohne' ? T('Heute') : (kj && kj.zeit ? kj.zeit : T('Heute'));
    const karte = { katholisch: ['Tagesheiliger', 'Lesung · Psalm · Evangelium'], christlich: ['Bibellese für heute', 'Ein Kapitel für heute'], ohne: ['Gedanke für heute', 'Ein Moment der Stille'] }[z.ausrichtung] || ['Tagesheiliger', ''];
    const band = z.ausrichtung === 'ohne' ? 'Gedanke für heute' : 'Wort für heute';
    const kampf = z.modus === 'kampf';
    // Wie in der echten Seitenleiste: zuerst die Werkzeuge, dann abgetrennt die Web-Apps
    const istWa = k => ['whatsapp', 'telegram', 'threema', 'zoom'].includes(k), alle = z.leiste || [];
    const leiste = [...alle.filter(k => !istWa(k)), ...alle.filter(istWa)].slice(0, 9);
    const schutz = new Set(z.privat || []);
    const TON = window.LUMEN_TON || {};
    return `
    <div class="tf-side${z.fokus === 'leiste' || z.fokus === 'privat' || z.fokus === 'messenger' ? ' tf-hl' : ''}">
      <span class="tf-sb tf-home" style="background:${a[2]};color:${a[0]}">${sym('home', 11)}</span><i class="tf-trenn"></i>
      ${leiste.map((k, n) => `${n && istWa(k) && !istWa(leiste[n - 1]) ? '<i class="tf-trenn"></i>' : ''}<span class="tf-sb tf-t-${TON[k] || 'gold'}" title="${esc((window.LUMEN_NAMEN || {})[k] || k)}">${sym(k, 11)}${schutz.has(k) ? `<b class="tf-lock">${SCHLOSS(7)}</b>` : ''}</span>`).join('')}
      ${z.leiste && z.leiste.length > 9 ? `<span class="tf-mehr">+${z.leiste.length - 9}</span>` : ''}
    </div>
    <div class="tf-main">
      <div class="tf-kopf${z.fokus === 'welcome' ? ' tf-hl' : ''}">
        <span class="tf-logo"><img src="icon-gross.png" alt=""></span>
        <div><b class="tf-gruss">${esc(gruss(z.name))}</b><small>${esc(new Date().toLocaleDateString(window.LUMEN_LANG || 'de', { weekday: 'long', day: 'numeric', month: 'long' }))}</small></div>
        <span class="tf-uhr">${new Date().toTimeString().slice(0, 5)}</span>
      </div>
      <div class="tf-such" style="border-color:${a[1]}">${esc(T('Im Web suchen'))}</div>
      <div class="tf-reihe">
        <div class="tf-karte tf-gross${z.fokus === 'ausrichtung' ? ' tf-hl' : ''}">
          <small><i style="background:${a[0]}"></i>${esc(zeit)}</small>
          <b>${esc(T(karte[0]))}</b>${zeilen(3, [96, 90])}
          <em style="color:${a[0]}">${esc(T(karte[1]))}</em>
        </div>
        <div class="tf-karte tf-tag${z.fokus === 'modus' ? ' tf-hl' : ''}">
          ${kampf ? `<div class="tf-zaehler"><span style="border-color:${a[0]};color:${a[0]}">1</span><div><small style="color:${a[0]}">${esc(T('Tag 1'))}</small><b>${esc(T('Frei seit heute'))}</b></div></div>` : `<small style="color:${a[0]}">${esc(T('Dein Tag'))}</small><b>${esc(T('Meine Gewohnheiten'))}</b>`}
          ${zeilen(2, [80])}
          ${z.ausrichtung === 'katholisch' ? '<div class="tf-perlen"><i></i><i></i><i></i></div>' : ''}
          <span class="tf-knopf" style="background:linear-gradient(135deg,${a[1]},${a[0]})">${esc(T('Tagebuch'))}</span>
          ${kampf ? `<span class="tf-notfall">${esc(T('Hilfe jetzt'))}</span>` : ''}
        </div>
      </div>
      <div class="tf-band"><small style="color:${a[0]}">${esc(T(band))}</small>${zeilen(1, [70])}</div>
    </div>`;
  }

  function browserSeite(z, a, g) {
    const streng = z.strictness !== 'normal';
    const kacheln = [['Berge', 0], ['Mode', streng ? 1 : 0], ['Strand', streng ? 1 : 0], ['Rezept', 0], ['Sport', 0], ['Plakat', 1]];
    return `<div class="tf-main tf-web">
      <div class="tf-adr">${esc(T('Suchen oder Adresse eingeben'))}</div>
      <div class="tf-bilder tf-hl">${kacheln.map(([t, w], n) => `<span class="tf-bild tf-b${n}${w ? ' tf-wisch' : ''}"><i></i>${w ? `<em>${esc(T('Verwischt'))}</em>` : ''}</span>`).join('')}</div>
      <p class="tf-text">${esc(T(streng ? 'Streng: auch leicht bekleidete Personen werden verwischt.' : 'Normal: nur eindeutige Bilder werden verwischt.'))}</p>
    </div>`;
  }

  function appsSeite(z) {
    const browser = z.blockBrowsers !== 'no', film = z.streaming !== 'allow';
    const apps = [['Lumen', 0, 'lumen'], ['Safari', browser, 'safari'], ['Chrome', browser, 'chrome'], ['Firefox', browser, 'firefox'], ['TV', film, 'tv'], ['Netflix', film, 'netflix'], ['Mail', 0, 'mail'], ['Musik', 0, 'musik']];
    return `<div class="tf-main tf-dock-seite">
      <div class="tf-dock tf-hl">${apps.map(([n, gesperrt, c]) => `<span class="tf-app tf-a-${c}${gesperrt ? ' tf-zu' : ''}">${c === 'lumen' ? '<img src="icon-gross.png" alt="">' : `<i>${esc(n.slice(0, 1))}</i>`}${gesperrt ? `<b>${SCHLOSS(10)}</b>` : ''}<small>${esc(n)}</small></span>`).join('')}</div>
      <p class="tf-text">${esc(T(browser ? 'Zum Surfen bleibt nur Lumen.' : 'Andere Browser bleiben offen, aber ohne Filter.'))} ${esc(T(film ? 'Film-Apps sind gesperrt.' : 'Film-Apps bleiben offen.'))}</p>
    </div>`;
  }

  function zeitSeite(z, a) {
    const q = z.quiet;
    const kurz = t => t.replace(/^0(?=\d)/, '').replace(':00', '');
    const bis = q ? kurz(q.split('-')[1]) : '';
    const von = q ? kurz(q.split('-')[0]) : '';
    const min = +z.minutes || 0;
    return `<div class="tf-main tf-web">
      <div class="tf-adr">${esc(T('Suchen oder Adresse eingeben'))}</div>
      <div class="tf-ruhe tf-hl">
        <span class="tf-mond" style="color:${a[0]}">${q ? '☾' : '☀'}</span>
        <b>${esc(q ? T('Nachtruhe') + ` ${von}–${bis} ` + T('Uhr') : T('Keine Nachtruhe'))}</b>
        <small>${esc(q ? T('Der Browser ist gesperrt. Tagebuch, Bibel und Gebete bleiben offen.') : T('Der Browser ist rund um die Uhr offen.'))}</small>
      </div>
      <p class="tf-text">${esc(min ? T('Surfzeit pro Tag') + ': ' + String(Math.round(min / 6) / 10).replace('.', ',') + ' ' + T(min === 60 ? 'Stunde' : 'Stunden') + '. ' + T('Danach ist der Browser bis morgen zu.') : T('Surfzeit pro Tag') + ': ' + T('Unbegrenzt') + '.')}</p>
    </div>`;
  }

  function zeichnen(z) {
    zustand = z;
    const thema = z.thema === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dunkel' : 'creme') : (GRUND[z.thema] ? z.thema : 'creme');
    const g = GRUND[thema], a = akzent(z);
    const inhalt = z.fokus === 'schutz' ? browserSeite(z, a, g) : z.fokus === 'apps' ? appsSeite(z) : z.fokus === 'time' ? zeitSeite(z, a) : startseite(z, a, g);
    const fenster = z.fokus === 'apps' ? 'Dein Mac' : (z.fokus === 'schutz' || z.fokus === 'time') ? 'Lumen · Browser' : 'Lumen';
    box.className = 'tf-vs tf-' + thema + (z.fokus === 'aussehen' ? ' tf-hlganz' : '');
    box.style.cssText = `--tf-bg:${g.bg};--tf-card:${g.card};--tf-line:${g.line};--tf-ink:${g.ink};--tf-mute:${g.mute};--tf-bar:${g.bar};--tf-side:${g.side};--tf-top:${g.top};--tf-acc:${a[0]}`;
    box.innerHTML = `<p class="tf-titel">${esc(T('So sieht dein Lumen aus'))}</p>
      <div class="tf-fenster"><div class="tf-leiste"><i data-win="aus"></i><i data-win="aus"></i><i data-win="aus"></i><span>${esc(T(fenster))}</span></div><div class="tf-inhalt">${inhalt}</div></div>
      <p class="tf-unter">${esc(T(BESCHRIFTUNG[z.fokus] || BESCHRIFTUNG.done))}</p>`;
  }
  window.lumenEinrichtVorschau = zeichnen;
})();
