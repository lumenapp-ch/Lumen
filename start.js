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

  // Seitlich verschiebbare Reihen am Handy: auch mit der Tastatur erreichbar
  $$('.k3,#familie ol').forEach(e => { if (e.scrollWidth > e.clientWidth + 1) e.tabIndex = 0; });

  const v = $('.film video'), f = $('.film button');
  f.onclick = () => { f.hidden = true; v.controls = true; v.play(); v.focus(); };

  // In deinen Farben: Eine Welle vom angetippten Kreis aus deckt die neue Farbwelt auf. Ihre Bilder lädt die Seite erst dafür.
  // Kommt der Abschnitt ins Bild, wandern von selbst ein paar Farben vorbei, bis jemand tippt.
  const qf = $('.qf');
  if (qf) {
    const kreise = $$('.qfp button', qf), name = $('.qfn span', qf), ring = document.createElement('div'); ring.className = 'qfr'; qf.append(ring);
    let ebene = $('.qfe', qf), andere = ebene.cloneNode(true), wahl12 = 0, laufend = [], schluss = () => {}, farbzeit = 0;
    andere.classList.remove('da'); andere.setAttribute('aria-hidden', 'true'); ebene.after(andere);
    const faerbe = (e, k) => ['--r0', '--r1', '--r2', '--a', '--k'].forEach(v => e.style.setProperty(v, k.style.getPropertyValue(v)));
    const zeigFarbe = async k => {
      const n = ++wahl12, w = k.dataset.w;
      kreise.forEach(b => b.setAttribute('aria-pressed', b === k));
      schluss(); laufend.forEach(a => a.cancel()); laufend = [];
      if (ebene.dataset.w === w || !ebene.dataset.w && w === 'website') { faerbe(qf, k); name.textContent = k.getAttribute('aria-label'); return; }
      const neu = andere, alt = ebene;
      $$('source,img', neu).forEach(b => { const a = b.srcset ? 'srcset' : 'src'; b.setAttribute(a, b.getAttribute(a).replace(/(mac|iphone)-[a-z]+/, '$1-' + w)); });
      $$('img', neu).forEach(b => { b.loading = 'eager'; }); // sonst wartet der Browser bei verdeckten Bildern
      faerbe(neu, k);
      await Promise.all($$('img', neu).map(b => b.decode().catch(() => {}))); if (n !== wahl12) return;
      neu.dataset.w = w; faerbe(qf, k); name.textContent = k.getAttribute('aria-label');
      const fertig = () => { schluss = () => {}; alt.classList.remove('da'); neu.classList.remove('neu'); alt.setAttribute('aria-hidden', 'true'); neu.removeAttribute('aria-hidden'); };
      ebene = neu; andere = alt; neu.classList.add('da', 'neu');
      if (ruhig || !neu.animate) return fertig();
      const f = qf.getBoundingClientRect(), r = k.getBoundingClientRect(), x = r.left + r.width / 2 - f.left, y = r.top + r.height / 2 - f.top, weit = Math.hypot(Math.max(x, f.width - x), y) + 20;
      const art = { duration: 1050, easing: 'cubic-bezier(.3,.25,.35,1)' };
      const welle = neu.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${weit}px at ${x}px ${y}px)`] }, art);
      ring.style.left = x + 'px'; ring.style.top = y + 'px';
      const rand = ring.animate([{ transform: 'scale(0)', opacity: .9 }, { opacity: .9, offset: .5 }, { transform: `scale(${weit / 100})`, opacity: 0 }], art);
      const puls = $$('.qfb', qf).map(b => b.animate({ transform: ['none', 'scale(1.018)', 'none'] }, { duration: 900, easing: 'ease-in-out' }));
      laufend = [welle, rand, ...puls]; schluss = fertig; welle.onfinish = () => { if (n === wahl12) fertig(); };
    };
    const halt = () => { clearTimeout(farbzeit); farbzeit = -1; };
    kreise.forEach(k => { k.onclick = () => { halt(); zeigFarbe(k); }; });
    ['pointerdown', 'keydown'].forEach(a => qf.addEventListener(a, halt));
    if (!ruhig && 'IntersectionObserver' in window) {
      const folge = ['wald', 'kirsch', 'nordlicht', 'kamin', 'website']; let i = 0;
      const weiter = () => { const w = folge[i++]; if (!w) return; zeigFarbe(kreise.find(k => k.dataset.w === w)); farbzeit = setTimeout(weiter, 2800); };
      // Beobachtet wird die Farbreihe: Die Ebenen selbst gelten während der Welle als verdeckt.
      new IntersectionObserver(e => { if (farbzeit === -1) return; clearTimeout(farbzeit); if (e.at(-1).isIntersecting) farbzeit = setTimeout(weiter, 1100); }, { threshold: .5 }).observe($('.qfw', qf));
    }
  }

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

  // Das Haus: Wer einen Teil antippt, lässt das Licht darin aufsteigen und liest den Absatz dazu.
  // Leuchten alle fünf, kommt als Letztes das Dach, die Freiheit, und es wird Morgen.
  // Ohne Bewegung (Systemeinstellung) steht der ganze Text über dem fertigen Haus.
  const haus = $('.hi');
  if (haus && !ruhig) {
    const texte = $$('.hi .tx>div'), teile = $$('.hi .bi i'), kamera = $('.hi .ka'), fenster = $('.hi .bi');
    // je Teil: Vergrösserung und der Punkt im Bild, auf den die Kamera schaut
    const BLICK = [[1, .5, .5], [1.14, .5, .8], [1.09, .485, .7], [1.09, .495, .7], [1.09, .505, .7], [1.09, .515, .7], [1, .5, .5]];
    const letzter = texte.length - 1, hell = new Set();
    let jetzt = 0;
    haus.classList.add('an');
    const wahl = document.createElement('div'); wahl.className = 'hw';
    const tipp = document.createElement('p'); tipp.textContent = haus.dataset.tipp; wahl.append(tipp);
    const knoepfe = texte.slice(1).map((e, i) => {
      const k = document.createElement('button'); k.type = 'button'; k.textContent = $('h3', e).textContent;
      k.hidden = i + 1 === letzter; k.onclick = () => zeige(i + 1); wahl.append(k); return k;
    });
    $('.tx', haus).after(wahl); $('.tx', haus).setAttribute('aria-live', 'polite');
    // Funken über der Kerze
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('s');
      s.style.cssText = `--a:${(i * 7) % 11 - 5}px;--b:${(i * 37) % 120 - 60}px;--t:${6 + (i * 5) % 7}s;--w:${-i * 1.3}s`;
      kamera.append(s);
    }
    const blicke = () => {
      let [gross, px, py] = BLICK[jetzt];
      if (innerWidth <= 1100) gross = 1; // am Handy bleibt das ganze Haus im Bild
      const b = kamera.offsetWidth, h = kamera.offsetHeight;
      const x = b / 2 - px * b * gross, y = Math.max(h - h * gross, Math.min(0, h - fenster.offsetHeight / 2 - py * h * gross));
      kamera.style.transform = `translate(${x}px,${y}px) scale(${gross})`;
    };
    const zeige = i => {
      jetzt = i; if (i) { hell.add(i); haus.classList.add('benutzt'); }
      const fertig = hell.has(letzter);
      texte.forEach((e, n) => e.classList.toggle('da', n === i));
      knoepfe.forEach((k, n) => { k.setAttribute('aria-pressed', n + 1 === i); k.classList.toggle('hell', hell.has(n + 1)); });
      // Bild 0 und 1 sind die ganze Nacht, ab 2 kommen die Teile vom Fundament bis zum Dach
      teile.forEach((e, n) => e.classList.toggle('an1', hell.has(n - 1)));
      const dach = knoepfe[letzter - 1];
      dach.hidden = hell.size < letzter - 1; dach.classList.toggle('neu', !dach.hidden && !fertig);
      haus.style.setProperty('--l', fertig ? 1 : .42 + hell.size * .04);
      haus.style.setProperty('--g', fertig ? .2 : Math.min(.5, hell.size * .1));
      haus.style.setProperty('--d', fertig ? .2 : 0);
      blicke();
    };
    // Das Haus selbst ist auch zum Antippen. Das Dach führt zum nächsten dunklen Teil, solange einer fehlt.
    teile.forEach((e, n) => { if (n > 1) e.onclick = () => {
      const i = n - 1;
      zeige(i < letzter || hell.size >= letzter - 1 ? i : [1, 2, 3, 4, 5].find(x => !hell.has(x)));
    }; });
    addEventListener('resize', blicke); zeige(0);
  }

  // Link an den eigenen Computer: am Handy über «Teilen», sonst öffnet sich die Mail aus dem Link
  $$('[data-senden]').forEach(a => { a.onclick = e => {
    if (!navigator.share) return;
    e.preventDefault(); navigator.share({ title: 'Lumen', url: document.querySelector('link[rel=canonical]').href }).catch(() => {});
  }; });

  // Laden: der Knopf für den eigenen Computer steht im Vordergrund
  const pc = /windows/i.test(navigator.userAgent) ? 'windows' : /macintosh/i.test(navigator.userAgent) && !navigator.maxTouchPoints ? 'mac' : '';
  if (pc) $$('[data-fuer]').forEach(a => a.classList.toggle('zwo', a.dataset.fuer !== pc));

  // Windows: Gleich nach dem Klick zeigen, wie es an der blauen Warnung vorbeigeht. Der Download läuft daneben weiter.
  const wh = $('#winhilfe');
  if (wh && wh.showModal) $$('[data-fuer=windows]').forEach(a => a.addEventListener('click', () => { if (!wh.open) wh.showModal(); }));
  if (wh) wh.onclick = e => { if (e.target === wh) wh.close(); };

  // Weitersagen: Link kopieren
  const k = $('#kopieren'), ks = $('span', k), kt0 = ks.textContent; let kz;
  k.onclick = async () => {
    try { await navigator.clipboard.writeText(k.dataset.link); ks.textContent = k.dataset.ok; } catch { ks.textContent = k.dataset.nicht; }
    clearTimeout(kz); kz = setTimeout(() => { ks.textContent = kt0; }, 2500);
  };
})();

/* Die Doppelseite füllt sich einmal von Hand aus, wenn sie in Sicht kommt. Ohne JavaScript steht sie fertig da. */
{
  const buch = document.getElementById('tgb-buch');
  if (buch && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const seiten = [...buch.children], zeilen = s => [...s.querySelectorAll('.z')].filter(z => z.querySelector('i'));
    const schreiben = async s => {
      for (const z of zeilen(s)) {
        const d = 180 + z.querySelector('i').textContent.length * 24;
        z.style.setProperty('--d', d + 'ms'); z.classList.add('da');
        await new Promise(r => setTimeout(r, d + 110));
      }
    };
    let kette = document.fonts ? document.fonts.load('500 27px Hand').catch(() => {}) : Promise.resolve();
    buch.classList.add('leer');
    // Am Handy stehen die Seiten untereinander: Jede wartet, bis sie selbst in Sicht ist, der Abend immer auf den Morgen.
    const sicht = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      sicht.unobserve(e.target);
      kette = kette.then(() => schreiben(e.target));
    }), { threshold: .3 });
    seiten.forEach(s => sicht.observe(s));
  }
}
