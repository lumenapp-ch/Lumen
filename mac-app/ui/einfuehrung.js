// Einführung nach dem Einrichten: ein Tag in den Bergen, ein Ort je Seite, dazu drei oder vier Einzelheiten.
// Die Texte stehen in einfuehrung-mac.js und am iPhone in einfuehrung-ios.js (window.LUMEN_EINF), die Bilder der echten Seiten
// und die gemessenen Stellen darauf macht build/einfuehrung/bilder.js in vier Sprachen. hilfe.js startet sie.
// Steht im Shadow DOM: i18n.js und ui-preload.js kommen nicht hinein, darum geht jeder Text durch t().
(function () {
'use strict';
const t = s => window.t ? window.t(s) : s;
const WIN = /Windows/.test(navigator.userAgent);
const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.classList.contains('ruhig');
const svg = (d, b = 1.9) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${b}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const Z = {
  globus: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5.500 5 5.500 13 0 18c-5.500-5-5.500-13 0-18z"/>',
  sonne: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 6.500v2.500M4.800 10.400l1.700 1.600M19.200 10.400l-1.700 1.600"/>',
  hut: '<path d="M2.500 9.500L12 5l9.500 4.500L12 14z"/><path d="M6.500 11.500v4.300c3 2.900 8 2.900 11 0v-4.300"/>',
  vier: '<rect x="4" y="4" width="6.800" height="6.800" rx="1.800"/><rect x="13.200" y="4" width="6.800" height="6.800" rx="1.800"/><rect x="4" y="13.200" width="6.800" height="6.800" rx="1.800"/><rect x="13.200" y="13.200" width="6.800" height="6.800" rx="1.800"/>',
  uhr: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  schloss: '<rect x="5" y="11" width="14" height="9.500" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  schild: '<path d="M12 3l7.500 2.800v5.700c0 4.600-3.100 7.900-7.500 9.500c-4.400-1.600-7.500-4.900-7.500-9.500V5.800z"/>',
  lupe: '<circle cx="10.800" cy="10.800" r="6.300"/><path d="M15.600 15.600L20.500 20.500"/>',
  ring: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.600"/><path d="M9.500 9.500L5.700 5.700M14.500 9.500l3.800-3.800M9.500 14.500l-3.800 3.800M14.500 14.500l3.800 3.800"/>',
  pfeil: '<path d="M9 5l7 7-7 7"/>', zurueck: '<path d="M15 5l-7 7 7 7"/>', haken: '<path d="M4.500 12.500l5 5L19.500 7"/>',
  pinsel: '<path d="M19.500 4.500c-4.500 2-8 5.500-9.500 8.500l1.800 1.800c3-1.500 6.200-5.500 7.700-10.300z"/><path d="M8.800 14c-2.500 0-3 2-4.800 4.800c3 .800 6.600.200 6.800-2.800z"/>',
  kasten: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>', wind: '<path d="M3 9.500h10.500a2.700 2.700 0 1 0-2.500-3.800M3 13.500h15a2.700 2.700 0 1 1-2.500 3.800M3 17.500h7"/>'
};
const symbol = k => `<i class="sy ${/frei/.test((window.LUMEN_TON || {})[k]) ? 'frei' : ''}">${window.lumenSvg ? window.lumenSvg(k, 48) : ''}</i>`;
const foto = n => `<img src="bilder/${n}-klein.jpg" alt="">`;

// o = { ort, schritte(), oeffne(k), alle(), lumen(), stand(n), fertig() }
window.lumenEinfuehrung = function (o) {
  const E = window.LUMEN_EINF, MAC = E.geraet === 'mac', ANDROID = E.geraet === 'android', L = window.LUMEN_LANG || 'de', K = document.documentElement.classList;
  const STELLEN = (window.LUMEN_EINF_STELLEN || {})[L] || {};
  const ausr = () => window.lumenAusrichtung || 'katholisch', kampf = () => !K.contains('modus-glaube');
  const wurzel = o.ort.attachShadow({ mode: 'open' });
  wurzel.innerHTML = '<link rel="stylesheet" href="einfuehrung.css"><div class="e" style="visibility:hidden"></div>';
  const e = wurzel.lastChild, $ = (s, w = e) => w.querySelector(s), $$ = (s, w = e) => [...w.querySelectorAll(s)];
  wurzel.firstChild.onload = () => { e.style.visibility = ''; aufbau(); };

  // ---------- Bilder: je Ausrichtung und Modus ein eigenes, wo es sich unterscheidet ----------
  const bildName = n => { const a = ausr(), g = kampf() ? [''] : ['-glaube', ''];
    for (const m of g) for (const x of a === 'christlich' ? ['-christlich', E.stille && E.stille.includes(n) ? '-ohne' : '-katholisch', ''] : ['-' + a, '']) if (STELLEN[n + x + m]) return n + x + m;
    return n; };
  const bild = (n, alt, stil) => `<img src="einf-${E.geraet}/${L}/${bildName(n)}.webp" alt="${alt ? t(alt) : ''}"${stil ? ` style="${stil}"` : ''}>`;
  // Wo eine Stelle im gezeichneten Gerät liegt: Name aus stellen.js, sonst feste Masse
  const VERSATZ = { start: [220, 84], tagebuch: [220, 84], leiste: [0, 84], browser: [0, 0] };
  function stelle(p, k) {
    if (Array.isArray(p.z)) return p.z;
    if (p.dom) { const el = $(p.dom, buehne), r = [-5, -5, 10, 10]; if (!el) return null; r[2] += el.offsetWidth; r[3] += el.offsetHeight; for (let x = el; x && !x.matches('.kam,.kamera'); x = x.offsetParent) { r[0] += x.offsetLeft; r[1] += x.offsetTop; } return r; }
    const b = (k.beg ? 'bericht' : p.aus || p.o || k.o), r = (STELLEN[bildName(b === 'browser' && breit() ? 'browser-breit' : b)] || {})[p.z]; if (!r) return null;
    const v = MAC && !k.beg ? VERSATZ[b] : b === 'browser' ? [0, 0] : [0, 52], d = b === 'leiste' ? 0 : 3;
    return [r[0] + v[0] - d + (k.beg ? 0 : schiene()), r[1] + v[1] - d, r[2] + 2 * d, r[3] + 2 * d];
  }
  // iPad: Lumen hat dort links eine Leiste statt der Knöpfe unten (Seitenleiste.swift)
  const breit = () => !MAC && !ANDROID && e.clientWidth >= 620, schiene = () => breit() ? 96 : 0;
  const quer = () => e.clientWidth >= 860 && e.clientWidth > e.clientHeight * 1.05;

  let ST = [];
  const kapitel = () => E.kapitel({ ausr: ausr(), kampf: kampf(), kind: K.contains('kind'), breit: breit() }).filter(Boolean)
    .map(k => k.pt ? { ...k, pt: k.pt.filter(p => p && (!p.z || stelle(p, k))) } : k);

  // ---------- Geräte ----------
  const zu = () => `<div class="zu"><span>${svg(Z.schild)}${t('Verdeckt')}</span></div>`;
  const galerie = n => `<div class="gal"><div class="strahl"></div>${n.map(x => x ? `<div>${foto(x)}</div>` : zu()).join('')}</div>`;
  const NOT = () => `<div class="not seite" data-o="not"><h2>${t('Jetzt nicht.')}<br>${t('Du schaffst das.')}</h2><div class="atem"><span>${t('einatmen')}</span></div><div class="zeit">12:00</div><small>${t('Der Browser bleibt so lange gesperrt.')}</small></div>
    <div class="not hilf seite" data-o="hilfe"><h2>${t('Was hilft dir jetzt?')}</h2><div class="hl">${['Jemanden anrufen', 'Aufstehen und hinausgehen', 'Meinen Plan lesen', 'Die Drang-Welle aussitzen', ausr() === 'ohne' ? 'Still werden' : 'Beten'].map(x => `<div>${t(x)}${svg(Z.pfeil)}</div>`).join('')}</div></div>`;
  const web = g => `<div class="bl b-bilder">${galerie(g)}</div>
    <div class="bl b-video"><div class="vid">${foto('wasser-bergbach')}<div class="lauft"><i></i></div><span>${svg(Z.schild)}${t('Angehalten')}</span></div><p>${t('Unterwegs am Bergbach')}</p></div>
    <div class="bl b-werbung"><div class="anz">${t('Anzeige')}</div>${foto('wald-waldweg')}<div class="keks"><b>${t('Wir verwenden Cookies')}</b><em>${t('Alle annehmen')}</em></div></div>`;
  const rahmen = (i, r) => `<div class="geraet${r ? ' ipad' : ''}"><div class="ip"><div class="schirm">${r ? '' : `<span class="${ANDROID ? 'loch' : 'insel'}"></span>`}<div class="kamera"><span class="uhr">9:41</span>${i}<div class="spot"></div></div></div></div></div>`;
  const begleiter = () => rahmen(`<div class="seite beg" data-o="beg"><p class="kl">Lumen Begleiter</p><h2>${t('Lukas bittet um deine Freigabe')}</h2><div class="bitte"><p>${t('Webseite')}</p><strong>werkzeug-shop.ch</strong><button class="ja" type="button">${t('Freigeben')}</button></div></div>
    <div class="seite" data-o="bericht">${bild('bericht', 'Wochenbericht', 'top:52px')}</div>
    <div class="seite beg" data-o="link"><p class="kl">${t('Nachricht von Lukas')}</p><div class="bitte"><strong>${t('Magst du meine Vertrauensperson sein?')}</strong><button class="ja" type="button">${t('Ja, gern')}</button></div></div>
    <div class="seite beg" data-o="weg"><p class="kl">${t('Lumen entfernen')}</p><h2>${t('So schnell geht das nicht')}</h2><div class="bitte sch"><div class="ok">${svg(Z.haken, 2.4)}${t('Antrag gestellt')}</div><div>${svg(Z.uhr)}${t('24 Stunden Bedenkzeit')}</div><div>${svg(Z.schloss)}${t('Ja der Vertrauensperson')}</div></div></div>`);
  // Home- und Sperrbildschirm mit den Widgets von Lumen (LumenWidgets/Ansichten.swift), nachgezeichnet
  const wSuche = () => `<div class="wi breitw"><div class="wsu">${svg(Z.lupe, 2.4)}${t('Im Web suchen')}</div><div class="wsy">${['notizen', 'aufgaben', ausr() === 'ohne' ? 'wetter' : 'gebete', 'karte'].map(symbol).join('')}</div></div>`;
  const wWort = () => ausr() === 'ohne' ? `<div class="wi"><b>${t('Aufgaben')}</b><p class="wa">${['Einkaufen', 'Aufräumen', 'Lesen'].map((x, i) => `<span class="${i ? '' : 'ok'}">${i ? '' : svg(Z.haken, 3)}</span>${t(x)}`).join('<br>')}</p></div>`
    : `<div class="wi"><b>${t('Wort für heute')}</b><p>${t('Alles vermag ich in dem, der mich stark macht.')}</p><small>${t('Phil 4,13')}</small></div>`;
  const wWetter = () => `<div class="wi"><b>${t('Wetter')}</b><p class="wg">7°</p><small>${t('Leicht bewölkt')}</small></div>`;
  const kacheln = n => Array.from({ length: n }, (_, i) => `<i class="ka k${i % 6}"></i>`).join('') + '<i class="ka lu"><img src="icon-gross.png" alt=""></i>';
  const heim = (o, davor, danach = '') => `<div class="heim seite" data-o="${o}">${davor}<div class="hg">${kacheln(o === 'heim' ? 7 : 11)}</div><div class="dock"><i class="ka k2"></i><i class="ka k0"></i><i class="ka k4"></i><i class="ka k5"></i></div>${danach}</div>`;
  const WIDGETS = () => !ST.some(k => k.o === 'heim') ? '' : heim('heim', `<div class="ws">${wSuche()}${wWort()}${wWetter()}</div>`)
    + heim('halten', '', '<span class="druck"></span>')
    + heim('zufuegen', `<div class="men"><span class="pi">${svg(Z.pinsel, 1.7)}</span><div class="mz ziel">${svg(Z.kasten)}${t('Widget hinzufügen')}</div></div>`)
    + heim('waehlen', '', `<div class="gale"><div class="wsu">${svg(Z.lupe, 2.4)}Lumen</div><h3>Lumen</h3>${wSuche()}<span class="pkt"><i></i><i></i><i></i><i></i></span><div class="hin ziel">${svg(Z.kasten)}${t('Widget hinzufügen')}</div></div>`)
    + `<div class="heim sperrb seite" data-o="sperrb"><p>${t('Dienstag, 17. November')}</p><strong>9:41</strong><div class="sw">${ausr() === 'ohne' ? '' : `<div>${t('Alles vermag ich in dem, der mich stark macht.')}</div>`}<span>${svg(Z.lupe, 2.2)}</span>${kampf() ? `<span>${svg(Z.wind, 2)}</span>` : ''}</div></div>`;
  // Bildschirmzeit-Code: Die Vertrauensperson legt ihn auf diesem iPhone fest (Schritte in Fern.swift, CodeSchritte)
  const CODE = () => !ST.some(k => k.o === 'codet') ? '' : `<div class="seite cod" data-o="codew"><div class="frage"><img src="icon-gross.png" alt=""><strong>${t('Lumen löschen?')}</strong><p class="halt">${svg(Z.schloss, 2)}${t('Nur mit dem Code deiner Vertrauensperson')}</p></div></div>
    <div class="seite cod" data-o="codet"><h2>${t('Bildschirmzeit-Code')}</h2><p>${t('Diesen Code tippt nur sie ein.')}</p><div class="pun"><i></i><i></i><i></i><i></i></div><div class="tas">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0].map(x => x === '' ? '<span class="leer"></span>' : `<span>${x}</span>`).join('')}</div></div>
    <div class="seite cod" data-o="codea"><h2>${t('Apple Account')}</h2><div class="acc"><div class="ja1">${svg(Z.haken, 2.6)}<span><b>${t('Der Account deiner Vertrauensperson')}</b>${t('Nur sie kann den Code zurücksetzen.')}</span></div><div class="ne1">${svg('<path d="M6 6l12 12M18 6L6 18"/>', 2.4)}<span><b>${t('Dein eigener Account')}</b>${t('Dann könntest du es selbst.')}</span></div></div></div>
    <div class="seite cod" data-o="codes"><h2>${t('Apps sperren')}</h2><div class="acc"><div class="ziel zeile">${svg(Z.schild)}<span><b>${t('Lumen fest machen (Bildschirmzeit-Code)')}</b></span>${svg(Z.pfeil, 2.2)}</div></div></div>`;
  const TABS = () => E.leiste || [['Browser', Z.globus, 'web'], ['Heute', Z.sonne, 'heute'], ...(K.contains('kind') ? [] : [['Kurse', Z.hut, 'kurse']]), ['Mehr', Z.vier, 'mehr']];
  const ADR = 'herbstwandern.ch', titel = () => `<b class="t">${t('Die schönsten Wege im Herbst')}</b>`;
  function handyAndroid() {
    return rahmen(`<div class="seite" data-o="start">${bild('start', 'Startseite', 'top:52px')}</div>
      <div class="seite web" data-o="web"><div class="adr">${svg(Z.schloss)}${ADR}</div>${titel()}${web(['berge-bergsee-im-herbst', 'wald-goldener-herbst', '', 'wasser-bergbach', 'wald-waldweg', 'berge-gruener-grat'])}</div>
      <div class="seite" data-o="sperre" style="background:#04154c">${bild('sperre', 'Sperrseite', 'top:48px')}</div>
      <div class="seite" data-o="tagebuch">${bild('tagebuch', 'Tagebuch', 'top:52px')}</div>
      ${NOT()}<nav class="tabs">${TABS().map(([b, i, z]) => `<button type="button" data-tab="${z}">${svg(i, 1.8)}${t(b)}</button>`).join('')}</nav>`);
  }
  function handy() {
    if (ANDROID) return handyAndroid();
    const n = (STELLEN.browser || {}).not, r = breit();
    return rahmen(`<div class="seite" data-o="browser">${bild(r ? 'browser-breit' : 'browser', 'Startseite des Browsers', 'top:0')}${n && !r ? (kampf() ? `<button class="notbtn" type="button" aria-label="${t('Notfall')}" style="left:${n[0]}px;top:${n[1]}px;width:${n[2]}px;height:${n[3]}px"></button>` : '') : ''}</div>
      <div class="seite web" data-o="web"><div class="adr">${svg(Z.schloss)}${ADR}</div>${titel()}${web(['berge-bergsee-im-herbst', 'wald-goldener-herbst', '', 'wasser-bergbach', 'wald-waldweg', 'berge-gruener-grat'])}</div>
      <div class="seite" data-o="sperre" style="background:#04154c">${bild('sperre', 'Sperrseite', 'top:48px')}</div>
      <div class="seite" data-o="tagebuch">${bild('tagebuch', 'Tagebuch', 'top:52px')}</div>
      <div class="seite" data-o="heute" style="background:linear-gradient(#c9c9d1 60px,#f3f2f7 60px)">${bild('heute', 'Heute', 'top:52px')}</div>
      ${K.contains('kind') ? '' : `<div class="seite" data-o="kurse">${bild('kurse', 'Kurse', 'top:52px')}</div>`}
      <div class="seite" data-o="mehr">${bild('mehr', 'Mehr', 'top:52px')}</div>
      ${NOT()}${CODE()}${WIDGETS()}<nav class="tabs">${TABS().map(([b, i, z]) => `<button type="button" data-tab="${z}">${svg(i, 1.8)}${t(b)}</button>`).join('')}${r && kampf() ? `<button type="button" class="notbtn">${svg(Z.ring, 1.8)}${t('Notfall')}</button>` : ''}</nav>`, r);
  }
  const fenster = () => `<div class="fenster${WIN ? ' win' : ''}"><div class="kam">
    <div class="leisteo">${WIN ? `<div class="wink">${svg('<path d="M5 12h14"/>', 1.5)}${svg('<rect x="5.500" y="5.500" width="13" height="13"/>', 1.5)}${svg('<path d="M6 6l12 12M18 6L6 18"/>', 1.5)}</div>` : '<div class="ampel"><i></i><i></i><i></i></div>'}<div class="reiter">${t('Start')}</div><div class="adresse">${svg(Z.schild)}<span></span></div>${kampf() ? `<button class="notbtn" type="button">${svg(Z.ring)}${t('Notfall')}</button>` : ''}<div class="prof">L</div></div>
    <div class="links">${bild('leiste', 'Seitenleiste')}</div><button class="alleb" type="button" aria-label="${t('Alle Werkzeuge')}"></button>
    <div class="inh"><div data-o="start">${bild('start', 'Startseite')}</div>
    <div class="web" data-o="web">${titel()}${web(['berge-bergsee-im-herbst', 'wald-goldener-herbst', 'wasser-bergbach', 'berge-gruener-grat', '', 'wald-waldweg'])}</div>
    <div data-o="sperre">${bild('sperre', 'Sperrseite')}</div><div data-o="tagebuch">${bild('tagebuch', 'Tagebuch')}</div>
    <div class="wz" data-o="wz"><b class="t">${t('Alle Werkzeuge')}</b><div class="wzg">${E.werkzeuge(ausr()).map(([i, n]) => `<span>${symbol(i)}${t(n)}</span>`).join('')}</div></div></div>
    <div class="schleier"></div><div class="palette"><div class="f">${svg(Z.lupe, 2.2)}<span></span><i></i></div>${E.suche.map(([i, n, a], j) => `<div class="z${j ? '' : ' w'}">${symbol(i)}${t(n)}<small>${t(a)}</small></div>`).join('')}</div>
    ${NOT()}<div class="spot"></div></div></div>`;

  // ---------- Aufbau ----------
  let n = 0, pn = -1, uhren = [], takt = 0, text, buehne, alles, form = '';
  const spaeter = (f, ms) => uhren.push(setTimeout(f, ruhig ? Math.min(ms, 50) : ms)), halt = () => { uhren.forEach(clearTimeout); uhren = []; };
  function aufbau() {
    form = [quer(), breit()].join(); ST = kapitel();
    e.className = `e ${quer() ? 'quer' : 'hoch'}${breit() ? ' breit' : ''}`; e.style.setProperty('--w', e.clientWidth + 'px');
    e.innerHTML = `<div id="licht" aria-hidden="true"><div class="zug">${['tag', 'gold', 'daemmerung', 'nacht'].map(l => `<i data-l="${l}" style="background-image:url(einf/${l}.jpg)"></i>`).join('')}</div></div>
      <div id="alles"><header><button class="zur" type="button" aria-label="${t('Zurück')}">${svg(Z.zurueck, 2.2)}</button><div class="balken" aria-hidden="true">${ST.slice(1, -1).map(() => '<i></i>').join('')}</div><button class="ueber" type="button">${t('Überspringen')}</button></header>
      <div class="text" aria-live="polite"></div><div class="buehne"></div><div class="wahl"></div><footer><button class="go" type="button"></button><button class="mehrl" type="button"></button></footer></div>`;
    alles = $('#alles'); text = $('.text'); buehne = $('.buehne'); zeige(n);
  }
  function masse() {
    e.style.setProperty('--w', e.clientWidth + 'px'); const g = $('.geraet', buehne), f = $('.fenster', buehne), b = buehne.clientWidth, h = buehne.clientHeight, q = quer();
    if (g) { const B = 409 + (g.matches('.ipad') ? 96 : 0), z = Math.max(.2, Math.min((q ? e.clientHeight - 120 : h - 22) / 836, (b - 40) / B)); g.style.width = B * z + 'px'; g.style.height = 836 * z + 'px'; g.firstChild.style.transform = `scale(${z})`; }
    if (f) { const w = Math.max(200, q ? Math.min(e.clientWidth - buehne.offsetLeft - 44, (e.clientHeight - 130) * 1400 / 884) : Math.min(b - 32, (h - 20) * 1400 / 884)); f.style.width = w + 'px'; f.style.height = w * 884 / 1400 + 'px'; }
    kamera();
  }
  function kamera() { // fährt an die Stelle heran, um die es gerade geht
    const kam = $('.kam,.kamera', buehne), sp = $('.spot', buehne), p = pn >= 0 && ST[n].pt ? ST[n].pt[pn] : {}; if (!kam) return;
    const z = (p.z || p.dom) && stelle(p, ST[n]), pc = kam.matches('.kam'), B = pc ? 1400 : kam.offsetWidth, H = pc ? 884 : 820, b = pc ? parseFloat($('.fenster', buehne).style.width) / B : 1;
    let f = 1, x = 0, y = 0;
    if (z) {
      f = Math.max(1, Math.min(pc ? quer() ? 1.7 : 2.3 : 1.32, B * .94 / z[2], H * .62 / z[3]));
      x = Math.min(0, Math.max(B - B * f, B / 2 - (z[0] + z[2] / 2) * f)); y = Math.min(0, Math.max(H - H * f, H / 2 - (z[1] + z[3] / 2) * f));
      Object.assign(sp.style, { left: z[0] + 'px', top: z[1] + 'px', width: z[2] + 'px', height: z[3] + 'px' });
    }
    sp.classList.toggle('an', !!z); kam.style.transform = `translate(${x * b}px,${y * b}px) scale(${f * b})`;
  }
  function pruefen(w) { // das Licht geht über die Bilder, dann werden sie klar
    const g = $('.gal', w); g.classList.remove('lauf'); $$('.klar', g).forEach(x => x.classList.remove('klar')); void g.offsetWidth; g.classList.add('lauf');
    $$(':scope>div:not(.strahl)', g).forEach((d, i) => spaeter(() => d.classList.add('klar'), 1000 + (i % (MAC ? 3 : 2)) * (MAC ? 380 : 620)));
  }
  function notfall() {
    let r = 720, s = 0; const w = $('[data-o=not]', buehne), z = $('.zeit', w), a = $('.atem span', w); z.textContent = '12:00'; a.textContent = t('einatmen');
    takt = setInterval(() => { r--; s++; z.textContent = Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0'); a.textContent = t(s % 10 < 4 ? 'einatmen' : 'ausatmen'); }, 1000);
  }
  function suche(sofort) {
    const p = $('.palette', buehne), wort = t('Weck'); if (!p) return;
    if (!sofort && p.classList.contains('an')) return;
    p.classList.add('an'); $('.schleier', buehne).classList.add('an'); const s = $('.f span', p);
    if (sofort) { s.textContent = wort; $$('.z', p).forEach(z => z.classList.add('an')); return; }
    const k = $('.tasten'); if (k) { k.classList.add('ab'); spaeter(() => k.classList.remove('ab'), 220); }
    s.textContent = ''; [...wort].forEach((c, i) => spaeter(() => { s.textContent += c; }, 420 + i * 130));
    $$('.z', p).forEach((z, i) => spaeter(() => z.classList.add('an'), 980 + i * 110));
  }
  const liste = () => `<div class="liste neu b">${o.schritte().map(x => `<button type="button" data-s="${x.k}" class="${x.fertig ? 'fertig' : ''}">${symbol(x.sym)}<span><b>${t(x.b)}</b><span>${t(x.s)}</span></span>${svg(x.fertig ? Z.haken : Z.pfeil, 2.2).replace('<svg', '<svg class="pf"')}</button>`).join('')}</div>`;

  function zeige(neu) {
    halt(); clearInterval(takt); n = Math.max(0, Math.min(ST.length - 1, neu)); pn = -1;
    const st = ST[n], art = st.art || '', pt = st.pt || [], q = quer();
    e.classList.toggle('dunkel', st.licht === 'nacht' || st.licht === 'daemmerung');
    $$('#licht i').forEach(i => i.classList.toggle('an', i.dataset.l === st.licht)); $('#licht').style.setProperty('--p', n / (ST.length - 1));
    alles.className = art; $('.go').classList.remove('ruf'); $('header').style.visibility = art ? 'hidden' : '';
    $$('.balken i').forEach((b, i) => b.classList.toggle('an', i < n));
    text.innerHTML = `${art === 'anfang' ? '<img class="logo neu" src="icon-gross.png" alt="Lumen">' : ''}<h1 class="neu">${t(st.h)}</h1>${st.suche ? `<button class="tasten neu b" type="button" aria-label="${t('Schnellsuche öffnen')}"><span>${WIN ? (L === 'de' ? 'Strg' : 'Ctrl') : '⌘'}</span><span>K</span></button>` : ''}${q && pt.length ? `${st.lead ? `<p class="satz neu b">${t(st.lead)}</p>` : ''}<div class="punkte neu b">${pt.map((x, i) => `<button type="button" data-p="${i}"><b>${t(x.t)}</b><span><span>${t(x.s)}</span></span></button>`).join('')}</div>` : `<p class="satz neu b">${t(st.s || st.lead || (pt[0] || {}).s || '')}</p>`}`;
    const w = $('.wahl'); w.innerHTML = q ? '' : pt.map((x, i) => `<button type="button" data-p="${i}">${t(x.k || x.t)}</button>`).join(''); w.classList.toggle('weg', q || !pt.length);
    $('.go').textContent = t(st.weiter || 'Weiter'); $('.mehrl').classList.toggle('weg', !art); $('.mehrl').textContent = t(art === 'ende' ? 'Alle Schritte und Fragen' : 'Überspringen');
    if (art) buehne.innerHTML = art === 'ende' ? liste() : '';
    else {
      if (!$(st.beg ? '.nurbeg' : MAC ? '.fenster' : '.tabs', buehne)) { buehne.innerHTML = st.beg ? begleiter() : MAC ? fenster() : handy(); const g = buehne.firstElementChild; g.classList.add('neu'); if (st.beg) g.classList.add('nurbeg'); }
      $$('.ziel:not(.zeile,.mz,.hin)', buehne).forEach(x => x.classList.remove('ziel')); $('.fenster,.schirm', buehne).classList.remove('zu'); $$('.palette,.schleier,.palette .z', buehne).forEach(x => x.classList.remove('an'));
      $$('.tabs [data-tab]', buehne).forEach(b => b.classList.toggle('ziel', b.dataset.tab === st.tab));
      if (st.o) ort(st.o);
      if (st.suche) spaeter(suche, 900);
      if (pt.length) { if (ruhig || !st.o) lauf(0); else spaeter(() => lauf(0), st.suche ? 2900 : st.lead ? 2600 : 1500); }
    }
    masse(); o.stand(n); if (art === 'ende') o.fertig();
  }
  // Die Stellen zeigen sich der Reihe nach. Wer selbst wählt, hält den Ablauf an.
  function lauf(i) { punkt(i); if (ruhig) return; if (i < ST[n].pt.length - 1) spaeter(() => lauf(i + 1), 5200); else spaeter(() => $('.go').classList.add('ruf'), 4200); }
  function waehle(i) { halt(); punkt(i); }
  function punkt(i) {
    const st = ST[n], x = st.pt[i]; pn = i; clearInterval(takt);
    $$('[data-p]').forEach(b => { const an = +b.dataset.p === i; b.classList.toggle('an', an); b.setAttribute('aria-pressed', an); b.classList.toggle('war', +b.dataset.p < i); });
    if (!quer()) { const p = $('.satz'); p.textContent = t(x.s); p.classList.remove('neu', 'b'); void p.offsetWidth; p.classList.add('neu'); }
    $$('.ziel:not(.zeile,.mz,.hin)', buehne).forEach(b => b.classList.remove('ziel'));
    if (st.suche) suche(true);
    ort(x.o || st.o); $$('.ja', buehne).forEach(b => { const w = b.closest('[data-o]').dataset.o; b.classList.remove('ok'); b.textContent = t(w === 'link' ? 'Ja, gern' : 'Freigeben'); b.classList.toggle('ziel', w === x.o); });
    if (x.o === 'not') notfall();
    if (x.w) { const w = $('[data-o=web]', buehne); w.dataset.w = ''; void w.offsetWidth; w.dataset.w = x.w; if (x.w === 'bilder') pruefen(w); }
    const s = $('.fenster,.schirm', buehne); s.classList.toggle('zu', !!x.schloss); if (x.schloss && !$('.riegel', s)) s.insertAdjacentHTML('beforeend', `<div class="riegel"><span>${svg(Z.schloss, 1.7)}</span></div>`);
    $$('.alleb', buehne).forEach(b => b.classList.toggle('ziel', !!x.ring));
    kamera();
  }
  function ort(w) {
    $$('[data-o]', buehne).forEach(s => s.classList.toggle('an', s.dataset.o === w));
    const tab = { browser: 'web', sperre: 'web', tagebuch: ANDROID ? '' : 'heute', codes: 'mehr' }[w] || w; $$('.tabs [data-tab]', buehne).forEach(b => b.classList.toggle('an', b.dataset.tab === tab));
    if ($('.reiter', buehne)) { $('.reiter', buehne).textContent = t(({ web: 'Herbstwandern', sperre: 'Gesperrt', tagebuch: 'Tagebuch' })[w] || 'Start'); $('.adresse span', buehne).textContent = w === 'web' ? ADR : t('Suchen oder Adresse eingeben'); }
  }
  const vor = () => n < ST.length - 1 ? zeige(n + 1) : o.lumen();
  // Ein Knopf im Bild führt dorthin, wo er in Lumen auch hinführt
  const zuNotfall = () => { const k = ST.findIndex(s => s.pt && s.pt.some(q => q.o === 'not')); if (k < 0) return; if (k !== n) zeige(k); waehle(ST[k].pt.findIndex(q => q.o === 'not')); };

  wurzel.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) { const l = ST[n].pt; if (l && l.length && buehne.contains(ev.target) && pn < l.length - 1) waehle(pn + 1); return; }
    if (b.dataset.s) { o.oeffne(b.dataset.s); buehne.innerHTML = liste(); return; }
    if (b.dataset.p) return waehle(+b.dataset.p);
    if (b.matches('.go')) return vor();
    if (b.matches('.zur')) return zeige(n - 1);
    if (b.matches('.ueber')) return zeige(ST.length - 1);
    if (b.matches('.mehrl')) return ST[n].art === 'ende' ? o.alle() : zeige(ST.length - 1);
    if (b.matches('.tasten')) return waehle(0);
    if (b.matches('.ja')) { halt(); b.classList.remove('ziel'); b.classList.add('ok'); b.textContent = t(b.closest('[data-o=link]') ? 'Verbunden' : 'Freigegeben'); return; }
    if (b.matches('.alleb')) { const i = (ST[n].pt || []).findIndex(q => q.o === 'wz'); if (i >= 0) waehle(i); return; }
    if (b.matches('.notbtn')) return zuNotfall();
    if (b.dataset.tab) { const i = ST.findIndex(s => s.tab === b.dataset.tab); if (i >= 0 && i !== n) zeige(i); }
  });
  const da = () => !o.ort.classList.contains('hidden');
  document.addEventListener('keydown', ev => {
    if (!da()) return;
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k' && ST[n].suche) { ev.preventDefault(); return waehle(0); }
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === 'ArrowRight') { if (n < ST.length - 1) vor(); } else if (ev.key === 'ArrowLeft') zeige(n - 1);
  });
  let x0 = null, y0 = 0; // wischen wie am iPhone üblich; ganz am linken Rand gehört es «Zurück» von iOS
  wurzel.addEventListener('touchstart', ev => { const p = ev.touches[0]; x0 = p.clientX < 28 ? null : p.clientX; y0 = p.clientY; }, { passive: true });
  wurzel.addEventListener('touchend', ev => { if (x0 === null) return; const p = ev.changedTouches[0], dx = p.clientX - x0, dy = p.clientY - y0; x0 = null; if (Math.abs(dx) > 55 && Math.abs(dx) > 1.6 * Math.abs(dy)) { if (dx > 0) zeige(n - 1); else if (n < ST.length - 1) vor(); } });
  new ResizeObserver(() => { if (!alles || !e.clientWidth) return; if (form !== [quer(), breit()].join()) aufbau(); else masse(); }).observe(e);

  return {
    neu: () => { if (alles) aufbau(); },
    start: () => { n = 0; if (alles) zeige(0); },
    liste: () => { if (alles && da() && ST[n].art === 'ende') buehne.innerHTML = liste(); },
    ruhe: () => { halt(); clearInterval(takt); }
  };
};
})();
