// Startseite: Film, Uhr in der Nacht, Suche zum Ausprobieren, Notfall-Knopf, 90 Tage. Ohne dieses Skript bleibt alles lesbar.
// Alle Texte stehen in der Seite selbst (data-… und #texte), damit jede Sprache ihre eigenen hat.
(() => {
  const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
  const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches, handy = matchMedia('(max-width:700px)').matches;
  const X = JSON.parse($('#texte').textContent);
  const mehr = $$('.alles details');
  mehr.forEach(d => { d.open = false; });
  // Am Computer stehen die vier Listen nebeneinander und gehen darum zusammen auf und zu
  if (!handy) mehr.forEach(d => { d.querySelector('summary').addEventListener('click', () => { const auf = !d.open; mehr.forEach(x => { if (x !== d) x.open = auf; }); }); });

  const v = $('.film video'), f = $('.film button');
  f.onclick = () => { f.hidden = true; v.controls = true; v.play(); v.focus(); };

  // Uhr: läuft mit dem Scrollen von 22:47 durch die Nacht bis 06:30
  const nt = $('.nt'), uhr = $('.uhr'), zeilen = $$('.zl p');
  const punkte = [[0, 1367], [.2, 1367], [.42, 1418], [.66, 1512], [.86, 1830], [1, 1830]];
  const mal = () => {
    const r = nt.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = ruhig ? 1 : Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    let i = 0; while (i < punkte.length - 2 && p > punkte[i + 1][0]) i++;
    const [a, x] = punkte[i], [b, y] = punkte[i + 1], m = Math.round(x + (y - x) * Math.min(1, (p - a) / (b - a))) % 1440;
    uhr.textContent = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    const z = p < .26 ? 0 : p < .5 ? 1 : p < .76 ? 2 : 3;
    zeilen.forEach((e, k) => e.classList.toggle('an', k === z));
    nt.style.setProperty('--d', Math.min(1, Math.max(0, (p - .68) / .14)).toFixed(3));
  };
  let wartet = false;
  addEventListener('scroll', () => { if (!wartet) { wartet = true; requestAnimationFrame(() => { wartet = false; mal(); }); } }, { passive: true });
  addEventListener('resize', mal); mal();

  // Suche zum Ausprobieren
  const feld = $('.feld'), bilder = $$('.gitter figure'), halt = $('.halt'), sagt = $('.sagt'), knoepfe = $$('.wahl [data-p]');
  let lauf = 0;
  const leer = () => { bilder.forEach(b => { b.className = ''; }); halt.hidden = true; sosZu(); };
  const suche = async k => {
    const n = ++lauf, warte = ms => new Promise(r => setTimeout(r, ruhig ? 0 : ms)), knopf = knoepfe.find(b => b.dataset.p === k), t = knopf.textContent;
    knoepfe.forEach(b => b.setAttribute('aria-pressed', b.dataset.p === k));
    leer(); sagt.textContent = sagt.dataset.prueft;
    for (let i = 1; i <= t.length; i++) { feld.textContent = t.slice(0, i); await warte(32); if (n !== lauf) return; }
    await warte(350); if (n !== lauf) return;
    if (k === 'heikel') halt.hidden = false;
    else for (const [i, b] of bilder.entries()) { b.className = k === 'news' && i === 4 ? 'zu' : 'ok'; await warte(170); if (n !== lauf) return; }
    sagt.textContent = knopf.dataset.sagt;
  };
  knoepfe.forEach(b => { b.onclick = () => suche(b.dataset.p); });
  $('[data-zurueck]').onclick = () => suche('berge');

  // «Notfall-Hilfe starten»: Im selben Fenster erscheint die Notfall-Seite, wie sie in Lumen aussieht
  const sos = $('.sos'), rest = $('.uhr12 b'), hilfen = $$('.shilfe p'), hwahl = $$('.swahl button');
  const mmss = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  let sosUhr = 0;
  function sosZu() { clearInterval(sosUhr); sos.hidden = true; $('.buehne2').classList.remove('not'); }
  $('[data-sos]').onclick = e => {
    const bis = Date.now() + 720e3, zeit = () => { rest.textContent = mmss(Math.max(0, Math.round((bis - Date.now()) / 1000))); };
    lauf++; leer(); sos.hidden = false; $('.buehne2').classList.add('not'); hwahl[0].click();
    sagt.textContent = e.currentTarget.dataset.sos; zeit(); sosUhr = setInterval(zeit, 1000);
    $('h3', sos).focus({ preventScroll: true });
    if (handy) $('.fenster').scrollIntoView({ block: 'start', behavior: ruhig ? 'auto' : 'smooth' });
  };
  hwahl.forEach((b, i) => { b.onclick = () => { hwahl.forEach(x => x.setAttribute('aria-pressed', x === b)); hilfen.forEach((p, k) => { p.hidden = k !== i; }); }; });

  // Zwölf Minuten im Zeitraffer: Ein Licht läuft über die Welle, und bei jedem Halt hilft ein Teil des Hauses
  const wl = $('.wl'), echt = $('.echt'), kt = $('b', echt), blatt = $('div', echt), seiten = $$('img', echt), SEITE = [0, 1, 0, 2, 3, 4], saetze = $$('.zs>div'), punkt = $$('.bahn button'), licht = $('.licht');
  const drang = m => { const x = (m + .6) / 2.6; return 100 - x * Math.exp(1 - x) * 92; }; // gleiche Kurve wie der Pfad im SVG
  const halt12 = punkt.map(b => +b.dataset.min), WEG = 1500, BLEIBT = 6500;
  let wo = 0, minute = 0, bild12 = 0;
  const setze = m => {
    minute = m; licht.style.left = m / .12 + '%'; licht.style.top = drang(m) + '%';
    wl.style.setProperty('--m', m / 12); kt.textContent = m < 12 ? mmss(Math.round((12 - m) * 60)) : '✓';
  };
  const gehe = (i, weiter) => {
    cancelAnimationFrame(bild12); wo = i;
    seiten.forEach((e, k) => e.classList.toggle('da', k === SEITE[i])); blatt.classList.toggle('tief', i > 0); // wie in Lumen: Die Seite rutscht zur gewählten Hilfe
    saetze.forEach((e, k) => e.classList.toggle('da', k === i));
    punkt.forEach((b, k) => { b.classList.toggle('war', k <= i); b.setAttribute('aria-pressed', k === i); });
    if (ruhig) return setze(halt12[i]);
    const von = minute, t0 = performance.now();
    const lauf12 = t => {
      const p = Math.min(1, Math.max(0, (t - t0) / WEG)), da = t - t0 - WEG;
      if (p < 1 || da < 50) setze(von + (halt12[i] - von) * p * p * (3 - 2 * p));
      if (weiter && da > BLEIBT) { if (i < 5) gehe(i + 1, true); return; }
      if (weiter || p < 1) bild12 = requestAnimationFrame(lauf12);
      else setze(halt12[i]);
    };
    bild12 = requestAnimationFrame(lauf12);
  };
  wl.classList.add('lauf');
  punkt.forEach((b, i) => { b.onclick = () => { $('.bahn').classList.add('kennt'); gehe(i, false); }; });
  gehe(0, false);
  if (!ruhig) new IntersectionObserver((e, o) => { if (e.at(-1).isIntersecting) { o.disconnect(); gehe(0, true); } }, { threshold: .4 }).observe(echt);

  // 90 Tage: drei Tage als Kostprobe, der Regler rastet dort ein
  const D = X.tage, regler = $('#tagr'), st = $$('.balken i'), halte = $$('.halte button'), tag = n => X.tag.replace('#', n);
  const nah = n => D.reduce((a, b) => Math.abs(b[0] - n) < Math.abs(a[0] - n) ? b : a);
  st.forEach((e, i) => { if (D.some(d => d[0] === i + 1)) e.dataset.halt = ''; });
  const zeig = () => {
    const w = +regler.value, [n, a, b, c] = nah(w);
    st.forEach((e, i) => { e.className = i + 1 === n ? 'h2e' : i + 1 <= w ? 'd' : ''; });
    halte.forEach(h => h.setAttribute('aria-pressed', +h.dataset.tag === n));
    if ($('#tnr').textContent !== tag(n)) { $('#tnr').textContent = tag(n); $('#tti').textContent = a; $('#ttx').textContent = b; $('#tau').textContent = c; }
    regler.setAttribute('aria-valuetext', tag(n) + ': ' + a);
  };
  const geh = n => { regler.value = nah(n)[0]; zeig(); };
  regler.oninput = zeig; regler.onchange = () => geh(+regler.value); zeig();
  regler.onkeydown = e => {
    const r = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!r) return;
    e.preventDefault(); const i = D.indexOf(nah(+regler.value)) + r; if (D[i]) geh(D[i][0]);
  };
  st.forEach((e, i) => { e.onclick = () => geh(i + 1); });
  halte.forEach(h => { h.onclick = () => geh(+h.dataset.tag); });

  $$('.mehrk').forEach(b => { b.onclick = () => { (b.previousElementSibling.matches('.bald') ? b.previousElementSibling : b.closest('.gt')).classList.add('ganz'); }; });

  // Abschnitte kommen beim Scrollen sanft herein
  if (!ruhig && 'IntersectionObserver' in window) {
    const o = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      o.unobserve(e.target);
      e.target.classList.add('auf1');
    }), { rootMargin: '0px 0px -12% 0px' });
    $$('.satz h2,h2.g,.vz .gr,.wl .gr,.ds .gr,.reihe img,.buehne,.fenster,.gem .f,.fam ol,.k3').forEach(e => { if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('auf0'); o.observe(e); } });
  }

  // Das Haus: Beim Scrollen fährt die Kamera von Teil zu Teil, und jeder Absatz erhellt sein Stück.
  // Ohne Bewegung (Systemeinstellung) steht der ganze Text über dem fertigen Haus.
  const haus = $('.hi');
  if (haus && !ruhig && CSS.supports('height', '1svh')) {
    const texte = $$('.hi .tx>div'), teile = $$('.hi .bi i'), kamera = $('.hi .ka'), fenster = $('.hi .bi');
    // je Schritt: Vergrösserung und der Punkt im Bild, auf den die Kamera schaut
    const FAHRT = [[1.06, .5, .6], [1.75, .5, .82], [1.36, .4, .66], [1.36, .47, .66], [1.36, .53, .66], [1.36, .6, .66], [1, .5, .5]];
    const n = FAHRT.length, grenze = (x, von, bis) => Math.max(von, Math.min(bis, x));
    let schritt = -1, ort = null, bildlauf = 0;
    haus.classList.add('an');
    const zeichne = () => {
      const r = haus.getBoundingClientRect(), ziel = grenze(-r.top / (r.height - innerHeight), 0, 1) * n;
      ort = ort === null || Math.abs(ziel - ort) > 1.5 ? ziel : ort + (ziel - ort) * .11;
      const jetzt = Math.min(n - 1, Math.floor(ziel));
      if (jetzt !== schritt) {
        schritt = jetzt;
        texte.forEach((e, i) => { e.classList.toggle('da', i === jetzt); e.classList.toggle('vor', i < jetzt); });
        // Bild 0 ist das dunkle Haus, 1 das ganze helle, ab 2 die Teile vom Fundament bis zum Dach
        teile.forEach((e, i) => e.classList.toggle('an1', i > 1 ? i <= jetzt + 1 : i === 1 && jetzt === n - 1));
      }
      const u = grenze(ort - .5, 0, n - 1.001), a = Math.floor(u), f = (u - a) ** 2 * (3 - 2 * (u - a));
      const [gross, px, py] = FAHRT[a].map((v, i) => v + (FAHRT[a + 1][i] - v) * f);
      const b = kamera.offsetWidth, h = kamera.offsetHeight;
      const x = b / 2 - px * b * gross, y = grenze(h - fenster.offsetHeight / 2 - py * h * gross, h - h * gross, 0);
      kamera.style.transform = `translate(${x}px,${y}px) scale(${gross})`;
      haus.style.setProperty('--g', Math.max(0, Math.min(.55, (ort - .6) * .13) - Math.max(0, ort - 5.6) * .42).toFixed(3));
      haus.style.setProperty('--d', (grenze((ort - 5.7) / .8, 0, 1) * .36).toFixed(3));
      bildlauf = Math.abs(ziel - ort) > .002 ? requestAnimationFrame(zeichne) : 0;
    };
    const los = () => { if (!bildlauf) bildlauf = requestAnimationFrame(zeichne); };
    addEventListener('scroll', los, { passive: true }); addEventListener('resize', los); los();
  }

  // Laptop: eine App antippen, und sie erscheint auf dem Bildschirm
  const lap = $('.lap'), schirm = $('.deckel img'), quelle = $('.deckel source'), apps = $$('.apps button');
  const bild = (k, h) => (h ? quelle.srcset : schirm.getAttribute('src')).replace(/[a-z]+(-handy)?((?:-\w\w)?\.webp)$/, k + '$1$2');
  const lade = k => { const i = new Image(); i.src = bild(k, matchMedia('(max-width:700px)').matches); return i; };
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); apps.forEach(b => lade(b.dataset.app)); } }, { rootMargin: '600px' }).observe(lap);
  let appLauf = 0;
  apps.forEach(b => { b.onclick = async () => {
    const n = ++appLauf, k = b.dataset.app;
    apps.forEach(x => x.setAttribute('aria-pressed', x === b));
    $('.lapt').textContent = b.dataset.text;
    if (b.dataset.klein) $('.lapt').append(Object.assign(document.createElement('small'), { textContent: b.dataset.klein }));
    schirm.classList.add('weg');
    await Promise.all([lade(k).decode().catch(() => {}), new Promise(r => setTimeout(r, ruhig ? 0 : 160))]);
    if (n !== appLauf) return;
    quelle.srcset = bild(k, true); schirm.src = bild(k); schirm.alt = schirm.dataset.alt.replace('#', b.textContent);
    schirm.classList.remove('weg');
  }; });

  // Link an den eigenen Computer: am Handy über «Teilen», sonst öffnet sich die Mail aus dem Link
  $$('[data-senden]').forEach(a => { a.onclick = e => {
    if (!navigator.share) return;
    e.preventDefault(); navigator.share({ title: 'Lumen', url: document.querySelector('link[rel=canonical]').href }).catch(() => {});
  }; });

  // Laden: der Knopf für den eigenen Computer steht im Vordergrund
  const pc = /windows/i.test(navigator.userAgent) ? 'windows' : /macintosh/i.test(navigator.userAgent) && !navigator.maxTouchPoints ? 'mac' : '';
  if (pc) $$('[data-fuer]').forEach(a => a.classList.toggle('zwo', a.dataset.fuer !== pc));

  // Weitersagen: Link kopieren
  const k = $('#kopieren'), ks = $('span', k), kt0 = ks.textContent; let kz;
  k.onclick = async () => {
    try { await navigator.clipboard.writeText(k.dataset.link); ks.textContent = k.dataset.ok; } catch { ks.textContent = k.dataset.nicht; }
    clearTimeout(kz); kz = setTimeout(() => { ks.textContent = kt0; }, 2500);
  };
})();
