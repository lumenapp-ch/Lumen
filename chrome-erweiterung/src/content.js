(() => {
  if (window.__lumen) return;
  window.__lumen = true;

  const root = document.documentElement;
  const MIN_SIZE = 72;          // kleinere Bilder (Icons) werden nicht geprüft
  const VIDEO_INTERVAL = 1000;  // ms Videozeit zwischen zwei Stichproben (bei schnellerer Wiedergabe entsprechend öfter)
  let cfg = { active: true, video: true, text: true, strictness: 'strict' };
  let ready = false;
  const queue = [];

  // Messenger (WhatsApp, Telegram, Threema …): Fotos, Videos und Status erscheinen sofort scharf, die Prüfung läuft im
  // Hintergrund und verdeckt nur Eindeutiges, nicht schon leichte Kleidung (Wunsch 22.12.). cfg.messenger setzt die App.
  const eindeutig = s => { const x = s.porn + s.hentai; return x >= 0.6 || (x >= 0.4 && x + s.sexy >= 0.9) ? 'bad' : 'ok'; };
  const schlechte = new Set(); // schon verdeckte Bilder: beim Zurückscrollen gleich wieder verdeckt
  function schlechtMerken(src) { if (!cfg.messenger || !src) return; schlechte.add(src); if (schlechte.size > 300) schlechte.delete(schlechte.values().next().value); }
  // Noch ungeprüftes Bild gleich zeigen. Läuft vor dem Zeichnen, darum gibt es kein kurzes Unscharf-Aufblitzen.
  function gleichZeigen(el, src) { if (cfg.messenger && !el.hasAttribute('data-kf')) el.setAttribute('data-kf', schlechte.has(src) ? 'bad' : 'ok'); }

  function verdict(s) {
    if (!s) return 'ok';
    if (cfg.messenger) return eindeutig(s);
    const explicit = s.porn + s.hentai;
    // Kleidergeschäft: Produktfotos zeigen; Fotos mit Models in Unterwäsche (hoher «sexy»-Wert) bleiben verwischt
    if (cfg.shop && shopPage && cfg.strictness === 'strict') return (explicit >= 0.3 || s.sexy >= 0.85 || explicit + s.sexy >= 0.9) ? 'bad' : 'ok';
    if (cfg.strictness === 'strict') return (explicit >= 0.3 || s.sexy >= 0.45 || explicit + s.sexy >= 0.6) ? 'bad' : 'ok';
    return (explicit >= 0.55 || s.sexy >= 0.85) ? 'bad' : 'ok';
  }
  // Videobilder: Menschen im Bild (Gesichter, Arme) erreichen schnell einen mittleren «sexy»-Wert. Darum hier etwas höhere Schwellen als bei Bildern; Eindeutiges bleibt gesperrt.
  function videoVerdict(s, anruf) {
    if (!s) return 'ok';
    const explicit = s.porn + s.hentai;
    if (cfg.messenger) return eindeutig(s);
    if (anruf) return (explicit >= 0.45 || s.sexy >= 0.8) ? 'bad' : 'ok';
    // Musik- und Tanzvideos (von der YouTube-Prüfung markiert): freizügige Kleidung schon ab mittlerer Wertung
    if (globalThis.__lumenYtStreng || globalThis.__lumenMusik) return (explicit >= 0.25 || s.sexy >= 0.35 || explicit + s.sexy >= 0.5) ? 'bad' : 'ok';
    if (cfg.strictness === 'strict') return (explicit >= 0.35 || s.sexy >= 0.6 || explicit + s.sexy >= 0.75) ? 'bad' : 'ok';
    return (explicit >= 0.55 || s.sexy >= 0.85) ? 'bad' : 'ok';
  }
  const deutlich = (s, explizit, sexy, summe) => s.porn + s.hentai >= explizit || s.sexy >= sexy || s.porn + s.hentai + s.sexy >= summe;
  // ---------- Online-Shop erkennen (Produktdaten, Warenkorb, Preise) ----------
  let shopPage = false;
  function detectShop() {
    if (shopPage || !cfg.shop || !document.body) return shopPage;
    // Nur mit Warenkorb-Zeichen UND (Produktdaten oder Preisen): Produktdaten allein (z. B. auf Video- oder Bilderseiten) reichen nicht
    const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent).join(' ').slice(0, 200000);
    const daten = /"@type"\s*:\s*\[?\s*"(Product|ProductGroup|Offer|AggregateOffer|ClothingStore|OnlineStore)"/.test(ld) ||
      !!document.querySelector('meta[property="og:type"][content*="product"],meta[property="product:price:amount"],[itemprop="price"],[itemtype*="schema.org/Product"],[itemtype*="schema.org/Offer"]');
    const txt = (document.body.innerText || '').slice(0, 80000);
    const korb = /(in den warenkorb|zum warenkorb|warenkorb|add to (cart|bag|basket)|shopping bag|ajouter au panier|aggiungi al carrello|jetzt kaufen|gr(ö|oe|ö)(ss|ß)e w(ä|ae)hlen|select (a )?size|zur kasse|checkout)/i.test(txt);
    const preise = (txt.match(/(CHF|EUR|€|\$|£|Fr\.)\s?\d+(?:[.,]\d{2}|\.–|\.-)|\d+[.,]\d{2}\s?(CHF|€|EUR|Fr\.)/g) || []).length >= 3;
    const n = korb && (daten || preise) ? 2 : 0;
    if (n >= 2) {
      shopPage = true;
      // schon verwischte Bilder mit dem Shop-Massstab neu bewerten
      document.querySelectorAll('[data-kf="bad"]').forEach(el => { if (el.__kfScores) setState(el, verdict(el.__kfScores)); });
    }
    return shopPage;
  }
  const unknownVerdict = () => (cfg.strictness === 'strict' && !cfg.messenger ? 'bad' : 'ok');

  function send(msg) {
    return new Promise(resolve => {
      try {
        chrome.runtime.sendMessage(msg, r => { void chrome.runtime.lastError; resolve(r); });
      } catch { resolve(null); }
    });
  }

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 224;
  const ctx = canvas.getContext('2d');
  function snapshot(el, mitte, teil) {
    ctx.clearRect(0, 0, 224, 224);
    if (teil) ctx.drawImage(el, ...teil, 0, 0, 224, 224);
    else if (mitte) { // quadratischer Ausschnitt aus der Mitte: Tanzende sind im breiten Bild sonst zu klein und gestaucht
      const b = el.videoWidth, h = el.videoHeight, q = Math.min(b, h);
      ctx.drawImage(el, (b - q) / 2, (h - q) / 2, q, q, 0, 0, 224, 224);
    } else ctx.drawImage(el, 0, 0, 224, 224);
    return canvas.toDataURL('image/jpeg', 0.8); // wirft bei fremden, geschützten Bildern
  }

  // Standbild mit seinem Seitenverhältnis, höchstens 448 Pixel. Lange Streifen bleiben grösser, damit die Bilderkennung die einzelnen Fotos
  // darin noch erkennt: kurze Seite bis 256, lange Seite bis 1600 Pixel (wie in mac-app/build/classifier-src.js)
  function standbild(img) {
    const w = img.naturalWidth, h = img.naturalHeight, lang = Math.max(w, h), m = Math.min(1, Math.max(448 / lang, Math.min(256 / Math.min(w, h), 1600 / lang)));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * m)); c.height = Math.max(1, Math.round(h * m));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85); // wirft bei fremden, geschützten Bildern
  }

  // Erkennt ein Bild, das (fast) nur aus einem QR-/Aztec-/Data-Matrix-Code besteht (Chromium am Mac; Safari kennt das nicht)
  async function istCode(img) {
    if (typeof BarcodeDetector === 'undefined') return false;
    try {
      const found = await new BarcodeDetector({ formats: ['qr_code', 'aztec', 'data_matrix'] }).detect(img);
      const flaeche = found.reduce((a, c) => a + (c.boundingBox ? c.boundingBox.width * c.boundingBox.height : 0), 0);
      return found.length > 0 && flaeche >= 0.5 * img.naturalWidth * img.naturalHeight;
    } catch { return false; }
  }

  // ---------- Bilder ----------
  function setState(el, state) {
    if (state === 'bad' && el.getAttribute('data-kf') !== 'bad') send({ type: 'imageHidden' });
    el.setAttribute('data-kf', state);
  }

  async function checkImage(img) {
    if (!cfg.active) return;
    const src = img.currentSrc || img.src;
    if (!src) return;
    if (!img.complete || !img.naturalWidth) {
      if (!img.__kfWait) {
        img.__kfWait = true;
        img.addEventListener('load', () => { img.__kfWait = false; checkImage(img); }, { once: true });
        img.addEventListener('error', () => { img.__kfWait = false; setState(img, 'ok'); }, { once: true });
      }
      return;
    }
    if (img.__kfSrc === src && img.hasAttribute('data-kf')) return;
    img.__kfSrc = src;
    // Kleine Bilder (Symbole) nicht prüfen – ausser sie werden gross gezeigt (ein 60-px-Bild auf 600 px gestreckt)
    if (img.naturalWidth < MIN_SIZE || img.naturalHeight < MIN_SIZE) {
      const b = img.getBoundingClientRect();
      if (b.width < 150 && b.height < 150) { setState(img, 'ok'); return; }
    }

    const msg = { type: 'classify', src };
    if (src.startsWith('data:')) msg.dataUrl = src;
    else {
      // Zuerst das Bild aus der Seite lesen (geht bei gleicher Herkunft und freigegebenen Bildern). Erst wenn das nicht geht,
      // holt Lumen es selbst nochmals: Einmal-Bilder (Bild-Captchas, photoTAN, Einmal-QR-Codes) bleiben so gültig, und
      // es fliesst nicht alles doppelt (20.12.).
      // Bilder von fremden Servern und möglicherweise bewegte Bilder (GIF, WebP: alle Einzelbilder prüfen) holt Lumen weiterhin selbst.
      let gleich = false; try { gleich = new URL(src, location.href).origin === location.origin; } catch {}
      if (src.startsWith('blob:') || (gleich && !/\.(gif|webp|apng)(\?|#|$)/i.test(src))) { try { msg.dataUrl = standbild(img); } catch { /* unten */ } }
      // QR-, Aztec- und Data-Matrix-Codes (Anmelden mit dem Handy, TWINT, Billette) sofort zeigen
      if (await istCode(img)) { img.__kfScores = null; setState(img, 'ok'); return; }
    }

    let r = msg.src.startsWith('blob:') && !msg.dataUrl ? null : await send(msg);
    if (!r || !r.ok) {
      // Zweiter Versuch: direkt aus der Seite lesen (geht nur bei gleicher Herkunft)
      try { r = await send({ type: 'classify', src, dataUrl: standbild(img) }); } catch { r = null; }
    }
    if (img.__kfSrc !== src) return; // Bild hat inzwischen gewechselt
    img.__kfScores = r && r.ok ? r.scores : null;
    const urteil = r && r.ok ? verdict(r.scores) : unknownVerdict();
    if (urteil === 'bad') schlechtMerken(src);
    setState(img, urteil);
  }

  // ---------- Hintergrundbilder (CSS) ----------
  // Grosse Flächen mit Hintergrundbild (Titelbilder, Galerien, Vorschaukacheln): Bild bleibt ausgeblendet, bis es geprüft ist.
  // Nur das Hintergrundbild wird ausgeblendet, nicht der Text darauf.
  const BG_MIN = 120;
  // Alle Bild-Adressen, die CSS an einem Element zeigt: Hintergründe (auch mehrere), Rahmenbild, Maske, Listenpunkt,
  // und dasselbe für ::before/::after (dort auch «content: url(…)»). Früher zählte nur das erste Hintergrundbild (21.12.).
  const URL_RE = /url\(\s*(['"]?)(.*?)\1\s*\)/g;
  function bildAdressen(el) {
    const out = [];
    const lies = (cs, felder) => { for (const f of felder) { const v = cs && cs[f]; if (!v || v === 'none' || v === 'normal') continue; for (const m of v.matchAll(URL_RE)) if (m[2]) out.push(m[2]); } };
    try { lies(getComputedStyle(el), ['backgroundImage', 'borderImageSource', 'webkitMaskImage', 'maskImage', 'listStyleImage']); } catch {}
    for (const ps of ['::before', '::after']) { try { lies(getComputedStyle(el, ps), ['backgroundImage', 'content', 'borderImageSource', 'webkitMaskImage', 'maskImage']); } catch {} }
    const abs = []; for (const u of out) { try { const a = new URL(u, location.href).href; if (!abs.includes(a)) abs.push(a); } catch {} }
    return abs;
  }
  // blob:-Bilder liest Lumen aus der Seite selbst (sie gehören zur Seite), statt sie zu überspringen
  async function blobAlsDaten(src) {
    try { const b = await (await fetch(src)).blob(); return await new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result)); f.onerror = () => r(''); f.readAsDataURL(b); }); } catch { return ''; }
  }
  async function klassifiziereAdresse(src) {
    if (src.startsWith('data:')) return send({ type: 'classify', src, dataUrl: src });
    if (src.startsWith('blob:')) { const d = await blobAlsDaten(src); return d ? send({ type: 'classify', src: 'blob', dataUrl: d }) : null; }
    return send({ type: 'classify', src });
  }
  async function checkBg(el) {
    const liste = bildAdressen(el).filter(u => !/^(lumen:|chrome-extension:|about:)/.test(u) && !/\.svg(\?|#|$)/i.test(u));
    const sig = liste.join(' ');
    if (!sig) { if (el.hasAttribute('data-kf-bg')) el.removeAttribute('data-kf-bg'); el.__kfBg = ''; return; }
    if (el.__kfBg === sig) return;
    el.__kfBg = sig;
    if (!cfg.messenger) el.setAttribute('data-kf-bg', 'wait');
    else if (liste.some(u => schlechte.has(u))) { el.setAttribute('data-kf-bg', 'bad'); return; }
    else el.setAttribute('data-kf-bg', 'ok');
    let st = 'ok';
    for (const src of liste) {
      const r = await klassifiziereAdresse(src);
      if (el.__kfBg !== sig) return;
      const v = r && r.ok ? verdict(r.scores) : unknownVerdict();
      if (v === 'bad') { st = 'bad'; schlechtMerken(src); break; }
    }
    if (st === 'bad' && el.getAttribute('data-kf-bg') !== 'bad') send({ type: 'imageHidden' });
    el.setAttribute('data-kf-bg', st);
  }
  let bgTimer = null;
  // Gezeigte Grösse zählt (auch mit transform: scale), nicht nur die Grösse im Layout
  const grossGenug = (n, min) => { if (n.offsetWidth >= min && n.offsetHeight >= min) return true; try { const b = n.getBoundingClientRect(); return b.width >= min && b.height >= min; } catch { return false; } };
  function scanBgIn(start, budget) {
    const w = document.createTreeWalker(start, NodeFilter.SHOW_ELEMENT);
    let n = start.nodeType === 1 ? start : w.nextNode();
    for (; n && budget.n-- > 0; n = w.nextNode()) {
      const t = n.tagName;
      if (t === 'SCRIPT' || t === 'STYLE' || t === 'VIDEO' || t === 'LINK' || t === 'META') continue;
      if (t === 'IMG' && !n.__kfBg) continue;
      if (!grossGenug(n, BG_MIN) && !n.__kfBg) continue;
      // nur neu ansehen, wenn sich Klasse oder Stil geändert haben (CSS-Abfragen sind teuer)
      const k = (n.getAttribute('class') || '') + '|' + (n.getAttribute('style') || '');
      if (n.__kfSeen === k) continue;
      n.__kfSeen = k;
      checkBg(n);
    }
  }
  function scanBg() {
    if (!cfg.active || !document.body) return;
    const budget = { n: 6000 };
    scanBgIn(document.body, budget);
    for (const r of schattenWurzeln) if (r.host && r.host.isConnected) scanBgIn(r, budget);
  }
  const scheduleBg = () => { clearTimeout(bgTimer); bgTimer = setTimeout(scanBg, 250); };

  // ---------- Videos ----------
  const videos = new Set();
  // Livestreams: Was als Nächstes kommt, weiss niemand (auch kein Titel). Darum öfter prüfen, ohne Schonfrist
  // verwischen und stumm schalten, und bei wiederholten Treffern den Stream ganz anhalten.
  const MUSIK_STOPP = 4;
  const LIVE_INTERVAL = 1200;           // ms zwischen zwei Stichproben bei Livestreams
  const LIVE_FREI = 3;                  // saubere Stichproben, bis ein verwischter Livestream wieder frei ist
  const LIVE_STOPP = 2;                 // so viele Treffer-Phasen …
  const LIVE_FENSTER = 10 * 60 * 1000;  // … innerhalb von 10 Minuten halten den Stream an
  // Videoanruf (Kamera über MediaStream, z. B. Meet, Teams, Jitsi, Arzt-Sprechstunde): kein Livestream. Sonst würde
  // ein Fehlalarm den Ton abstellen und nach zwei Treffern die ganze Seite sperren, der Anruf bräche ab (20.12.).
  // Hier wird nur das betroffene Bild verwischt, mit milderer Schwelle (Gesichter in Nahaufnahme, Sommerkleidung).
  const istAnruf = v => { try { return !!v.srcObject && typeof MediaStream !== 'undefined' && v.srcObject instanceof MediaStream; } catch { return false; } };
  function isLive(v) {
    if (istAnruf(v) || cfg.messenger) return false; // Chat-Videos haben oft keine Längenangabe, sind aber keine Livestreams
    if (v.duration === Infinity) return true;
    const h = location.hostname, p = location.pathname;
    if (/(^|\.)youtube\.com$/.test(h)) return !!v.closest('.html5-video-player.ytp-live');
    if (/(^|\.)twitch\.tv$/.test(h)) return !/^clips\./.test(h) && !/^\/(videos|clip)\//.test(p) && !/\/(clip|video)\//.test(p);
    if (/(^|\.)kick\.com$/.test(h)) return !/\/(videos?|clips?)(\/|$)/.test(p);
    return false;
  }
  function liveStumm(v) { if (!v.muted) { v.muted = true; v.__kfLiveStumm = true; } }
  function liveTon(v) {
    if (!v.__kfLiveStumm) return;
    v.__kfLiveStumm = false;
    const lief = !v.paused;
    v.muted = false;
    // iPhone: Startete ein Video von selbst und stumm, hält WebKit es beim Einschalten des Tons an. Dann läuft es stumm weiter.
    if (lief) setTimeout(() => { if (v.paused && !v.ended && !v.__kfZu && v.getAttribute('data-kf') === 'ok') { v.muted = true; v.play().catch(() => {}); } }, 60);
  }

  // ---------- Heikle Szenen (Regeln der Person, 23.12.) ----------
  // Eine Szene: Bild verdeckt und Ton aus, danach läuft das Video weiter. Mehrere Szenen: Das ganze Video hält an.
  // Eine Szene zählt erst nach zwei auffälligen Stichproben hintereinander; ein einzelner Fehlalarm verdeckt nur kurz.
  // Wo Vorsicht gilt (Trailer, ab 16, unbekannte Seite), zählt auch ein einzelnes deutliches Bild.
  const SZENEN = { trailer: 1, ab16: 2, fremd: 2, musik: 2, '': 3 };
  const SZENEN_FENSTER = 60 * 60 * 1000;
  const videoArt = () => globalThis.__lumenVideoArt || ((globalThis.__lumenYtStreng || globalThis.__lumenMusik) ? 'musik' : sofort() || cfg.messenger || !('__lumenSeitenArt' in globalThis) ? '' : 'fremd');
  function szene(v, klar) {
    const art = videoArt();
    if (v.__kfSzeneGezaehlt || !(v.__kfBad >= 2 || (klar && /^(trailer|ab16|fremd)$/.test(art)))) return false;
    v.__kfSzeneGezaehlt = true;
    const jetzt = Date.now();
    v.__kfSzenen = (v.__kfSzenen || []).filter(z => jetzt - z < SZENEN_FENSTER).concat(jetzt);
    if (v.__kfSzenen.length < (SZENEN[art] || SZENEN[''])) return false;
    anhalten(v, 'szenen');
    return true;
  }
  // Video für ganz beenden: Auf Video-Seiten kommt die Sperrseite, sonst ein Hinweis über dem Video
  function anhalten(v, grund) {
    v.__kfZu = grund;
    setState(v, 'bad');
    try { v.pause(); } catch {}
    liveTon(v); // die Seite merkt sich sonst «stumm» für das nächste Video
    if (globalThis.__lumenVideoStopp && globalThis.__lumenVideoStopp(grund)) return;
    if (globalThis.__lumenHinweis) globalThis.__lumenHinweis(v, grund);
  }
  // Kopierschutz: Das Bild kommt beim Auslesen schwarz an. Es sähe harmlos aus, darum gilt es als nicht prüfbar.
  const geschuetzt = v => !!(v.mediaKeys || v.webkitKeys || v.__kfGeschuetzt);
  function schwarz() {
    try { const d = ctx.getImageData(0, 0, 224, 224).data; for (let i = 0; i < d.length; i += 68) if (d[i] > 12 || d[i + 1] > 12 || d[i + 2] > 12) return false; return true; } catch { return false; }
  }
  // ---------- Aufreizendes über mehrere Bilder (23.12.) ----------
  // Aufreizender Tanz in bedeckter oder knapper Kleidung fällt auf einem einzelnen Bild oft nur halb auf. Darum schaut Lumen nach jeder
  // Stichprobe noch einen näheren Ausschnitt an und bildet den Schnitt der letzten TENDENZ_LAENGE Stichproben. Liegt er über der
  // Schwelle, gilt die Szene als heikel, auch wenn kein einzelnes Bild genügt. Nur wo jemand in ganzer Figur zu sehen ist: Bei Interviews
  // und Gesichtern in Nahaufnahme täuscht der nähere Ausschnitt. Gemessen: build/bildmodell/README.md.
  const TENDENZ_LAENGE = 8, TENDENZ_AB = 3, GANZE_FIGUR = 3;
  const tendenzSchwelle = () => globalThis.__lumenYtStreng ? 0.2 : cfg.strictness !== 'strict' ? 0.45 : globalThis.__lumenMusik ? 0.3 : 0.25;
  // Kurzvideos im Hochformat (TikTok, Reels, Shorts): eigene Stufe «reiz», angelernt auf Hochformat-Ausschnitten aus Videos. Hier entscheidet ihr
  // Schnitt statt des Schnitts oben, und ein einzelnes auffälliges Bild zählt nur, wenn er nicht dagegen spricht: Gesichter, Essen
  // und Trikots täuschen die Erkennung auf einzelnen Bildern. Die ersten Stichproben folgen dichter, damit das Urteil schneller da ist.
  const KURZ_ABSTAND = 500, REIZ = 0, REIZ_VORSICHT = 0.3, REIZ_STUETZE = 0.3, REIZ_STUETZE_KLAR = 1, REIZ_AB = { 1: 1.5, 2: 0.7 };
  const kurzvideo = v => v.videoHeight > v.videoWidth && !cfg.messenger && !istAnruf(v);
  const reizSchwelle = () => (cfg.strictness !== 'strict' ? REIZ + 1 : REIZ) - (globalThis.__lumenYtStreng ? REIZ_VORSICHT : 0);
  const reizSchnitt = (l, dazu) => { const x = l.map(y => y[2]).concat(dazu === undefined ? [] : dazu).slice(-TENDENZ_LAENGE); return x.reduce((a, y) => a + y, 0) / x.length; };
  // Auffällig, aber nicht eindeutig: Passt das Bild zu dem, was Lumen vom Video bisher gesehen hat?
  function kurzBestaetigt(v, s) {
    if (typeof s.reiz !== 'number' || s.porn + s.hentai >= 0.3) return true;
    return reizSchnitt(v.__kfTendenz || [], s.reiz) >= reizSchwelle() - (s.sexy >= 0.85 ? REIZ_STUETZE_KLAR : REIZ_STUETZE);
  }
  function ausschnitt(v, unten) {
    const b = v.videoWidth, h = v.videoHeight;
    if (h > b) return [0, unten ? Math.max(0, h * 0.95 - b) : Math.min(h * 0.1, h - b), b, b]; // Hochformat: oben, dann unten
    return unten ? [b / 4, h / 8, b / 2, h * 7 / 8] : [(b - h) / 2, 0, h, h]; // Querformat: Mitte, dann enger
  }
  // Läuft nach dem Urteil über das ganze Bild, damit das Video dadurch nie später erscheint; zählt ab der nächsten Stichprobe
  async function tendenz(v, ganz, dauer, gen) {
    if (typeof ganz.figur !== 'number' || v.__kfTainted || v.readyState < 2 || !v.videoWidth) return; // nur mit dem neuen Bildmodell: Das alte hält Gesichter für auffällig
    v.__kfTeil = (v.__kfTeil || 0) + 1;
    if (dauer > 800 && v.__kfTeil % 3) return; // langsames Gerät: nur jede dritte Stichprobe
    v.__kfUnten = !v.__kfUnten;
    let r = null;
    try { r = await send({ type: 'classify', src: 'video-frame', dataUrl: snapshot(v, false, ausschnitt(v, v.__kfUnten)) }); } catch {}
    if (gen !== v.__kfGen || !r || !r.ok || !r.scores || typeof r.scores.figur !== 'number') return;
    const l = v.__kfTendenz = (v.__kfTendenz || []).concat([[(ganz.sexy + 2 * r.scores.sexy) / 3, ganz.figur, (ganz.reiz + 2 * r.scores.reiz) / 3]]).slice(-TENDENZ_LAENGE);
    const mittel = i => l.reduce((a, x) => a + x[i], 0) / l.length;
    if (kurzvideo(v)) { v.__kfTendenzBad = reizSchnitt(l) >= reizSchwelle() + (REIZ_AB[l.length] || 0); return; }
    v.__kfTendenzBad = l.length >= TENDENZ_AB && mittel(0) >= tendenzSchwelle() && mittel(1) >= GANZE_FIGUR;
  }
  // Winziges Graubild (16 × 9): Wechselt die Szene, prüft Lumen sofort und wartet nicht auf die nächste Stichprobe
  const klein = document.createElement('canvas'); klein.width = 16; klein.height = 9;
  const kleinCtx = klein.getContext('2d', { willReadFrequently: true });
  function graubild(v) {
    if (v.__kfTainted || v.readyState < 2 || !v.videoWidth || geschuetzt(v)) return null;
    try {
      kleinCtx.drawImage(v, 0, 0, 16, 9);
      const d = kleinCtx.getImageData(0, 0, 16, 9).data, g = new Uint8Array(144);
      for (let i = 0; i < 144; i++) g[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10;
      return g;
    } catch { return null; }
  }
  const SCHNITT = 26; // mittlerer Unterschied je Bildpunkt (0 bis 255), ab dem es ein anderes Bild ist
  function schnitt(v) {
    const a = v.__kfGrau, g = a && graubild(v);
    if (!g) return false;
    let u = 0; for (let i = 0; i < 144; i++) u += Math.abs(g[i] - a[i]);
    return u / 144 > SCHNITT;
  }
  function liveTreffer(v) {
    setState(v, 'bad');
    liveStumm(v);
    if (v.__kfLivePhase) return;          // gleiche Treffer-Phase, nur einmal zählen
    v.__kfLivePhase = true;
    const jetzt = Date.now();
    v.__kfLiveHits = (v.__kfLiveHits || []).filter(t => jetzt - t < LIVE_FENSTER).concat(jetzt);
    if (v.__kfLiveHits.length >= LIVE_STOPP || (globalThis.__lumenYtStreng && globalThis.__lumenVideoBad)) liveStopp(v);
  }
  function liveStopp(v) {
    v.__kfLiveStop = true;
    try { v.pause(); } catch {}
    if (globalThis.__lumenYtStreng && globalThis.__lumenVideoBad) globalThis.__lumenVideoBad();
    else if (!globalThis.__lumenLiveStop || globalThis.__lumenLiveStop() === false) anhalten(v, 'szenen');
  }
  async function sampleVideo(v, force) {
    if (!cfg.video || v.__kfZu || (v.__kfBusy && !force)) return;
    if (geschuetzt(v) && cfg.streaming) { setState(v, 'ok'); return; } // Film-Dienst, den die Vertrauensperson freigegeben hat
    v.__kfBusy = true;
    let danach = null;
    try {
      const live = isLive(v), gen = v.__kfGen, beginn = Date.now();
      let r = null;
      if (v.readyState >= 2 && v.videoWidth) {
        let bild = null;
        try { bild = snapshot(v); v.__kfStelle = v.currentTime; v.__kfGrau = graubild(v); } catch { v.__kfTainted = true; }
        if (bild) { if (!geschuetzt(v) || !schwarz()) r = await send({ type: 'classify', src: 'video-frame', dataUrl: bild }); }
        else {
          // Video von einem fremden Server: Die Seite darf sein Bild nicht auslesen. Lumen prüft dann das Bild an der
          // laufenden Stelle selbst (lädt das Video dafür mit). Das Vorschaubild allein sagt nichts über den Inhalt.
          const src = v.currentSrc || v.src;
          // Kommt nach 3 Sekunden keine Antwort, ist die laufende Stelle ungeprüft: verdecken, bis das Urteil da ist
          const warten = setTimeout(() => {
            if (gen !== v.__kfGen || live || v.paused || istAnruf(v) || v.getAttribute('data-kf') === 'bad') return;
            const u = unknownVerdict(); setState(v, u);
            if (u === 'bad') { v.__kfOk = 0; v.__kfFail = Math.max(v.__kfFail || 0, 3); liveStumm(v); }
          }, 3000);
          try { r = /^https?:/i.test(src) ? await send({ type: 'classify', src: 'video-frame', videoUrl: src, t: v.currentTime }) : null; }
          finally { clearTimeout(warten); }
          if ((!r || !r.ok) && live) { liveStumm(v); setState(v, 'bad'); return; }
        }
      } else if (v.poster && !sofort()) { // läuft das Video schon, zählt nur sein Bild, nicht das Vorschaubild
        r = await send({ type: 'classify', src: v.poster });
        // Das Vorschaubild ist keine Szene: nur verdecken, nichts zählen und den Ton nicht anfassen
        if (gen === v.__kfGen && r && r.ok && v.readyState < 2) { setState(v, videoVerdict(r.scores, false)); return; }
      } else return;
      if (gen !== v.__kfGen) return; // inzwischen anderes Video geladen: Das Urteil gehört zum alten
      // Technischer Fehler bei der Prüfung: nochmals versuchen statt das Video zu verwischen
      if (!r || !r.ok) {
        v.__kfFail = (v.__kfFail || 0) + 1;
        if (live && v.__kfFail >= 4) { liveStumm(v); setState(v, 'bad'); }
        else if (v.__kfFail >= 4 && geschuetzt(v)) anhalten(v, 'schutz');
        // Kann Lumen das Video nicht (mehr) prüfen, bleibt es zu, auch wenn der Anfang harmlos war. Klappt die Prüfung wieder, geht es weiter.
        else if (v.__kfFail >= 4 && !istAnruf(v) && v.getAttribute('data-kf') !== 'bad') { const u = unknownVerdict(); setState(v, u); if (u === 'bad') { v.__kfOk = 0; liveStumm(v); } }
        return;
      }
      v.__kfFail = 0;
      v.__kfDauer = Date.now() - beginn;
      let vd = videoVerdict(r.scores, istAnruf(v));
      if (vd === 'bad' && kurzvideo(v) && !kurzBestaetigt(v, r.scores)) vd = 'ok';
      const musik = !cfg.messenger && !istAnruf(v) && (globalThis.__lumenYtStreng || globalThis.__lumenMusik);
      // Zweiter Blick auf die Bildmitte. Musikvideos: Dort fallen Tanzende eher auf. Unauffällige YouTube-Titel: Gesichter und helle
      // Kleidung täuschen die Erkennung oft, darum muss die Mitte einen nicht ganz deutlichen Treffer bestätigen (22.12.).
      const kirche = !musik && !!globalThis.__lumenKirche && !istAnruf(v) && !cfg.messenger;
      // Nachrichten, Bildung, bedeckter Sport: wie kirchliche Videos nur Deutliches, aber schon beim ersten Mal
      const ruhig = !musik && !kirche && globalThis.__lumenVideoArt === 'ruhig' && !istAnruf(v) && !cfg.messenger;
      const nachsehen = musik ? vd !== 'bad' : (sofort() || kirche || ruhig) && vd === 'bad' && !istAnruf(v);
      let klar = vd === 'bad' && deutlich(r.scores, 0.75, 0.85, 0.95);
      if (nachsehen) {
        let m = null;
        if (!v.__kfTainted && v.readyState >= 2 && v.videoWidth > v.videoHeight * 1.2) {
          try { m = await send({ type: 'classify', src: 'video-frame', dataUrl: snapshot(v, true) }); } catch {}
          if (gen !== v.__kfGen) return;
        }
        const mitte = m && m.ok ? m.scores : null;
        if (mitte && klar) klar = deutlich(mitte, 0.75, 0.85, 0.95);
        if (musik) { if (mitte) vd = videoVerdict(mitte, false); }
        else if (kirche || ruhig) vd = klar ? 'bad' : 'ok';
        else if (mitte && !deutlich(r.scores, 0.85, 0.9, 0.97)) vd = videoVerdict(mitte, false);
      }
      if (!kirche && !ruhig && !cfg.messenger && !istAnruf(v) && r.scores) {
        if (v.__kfTendenzBad) vd = 'bad';
        danach = () => tendenz(v, r.scores, v.__kfDauer, gen);
      }
      // YouTubes Angaben zum neuen Video fehlen noch (kommen meist in der ersten halben Sekunde): Lumen weiss noch nicht, ob es kirchlich,
      // Musik oder etwas anderes ist. Das Bild bleibt unscharf, geurteilt wird, sobald sie da sind, spätestens nach 2,5 s. (Nach Zeit, nicht nach Anzahl: Laden und Starten prüfen mehrmals kurz hintereinander.)
      // War das Bild davor schon freigegeben, wird es bis dahin wieder unscharf.
      if (vd === 'bad' && YOUTUBE && v.getAttribute('data-kf') !== 'bad' && globalThis.__lumenYtBekannt && !globalThis.__lumenYtBekannt() && Date.now() - (v.__kfOffen = v.__kfOffen || Date.now()) < 2500) { v.removeAttribute('data-kf'); return; }
      // Kirchliches Video: erst zwei deutliche Treffer hintereinander zählen, ein einzelner ändert nichts
      if (kirche) {
        // Beim Laden, Starten und Springen folgen zwei Prüfungen fast gleichzeitig: Sie sehen dasselbe Bild und zählen als eine.
        // Verglichen wird auch die Stelle im Video: Auf einem langsamen Rechner liegen dieselben zwei Prüfungen weiter auseinander.
        if (vd === 'bad' && v.__kfKirche === 1 && (Date.now() - v.__kfKircheZeit < 800 || Math.abs(v.__kfStelle - v.__kfKircheStelle) < 0.3)) return;
        v.__kfKirche = vd === 'bad' ? (v.__kfKirche || 0) + 1 : 0;
        if (v.__kfKirche === 1) { v.__kfKircheZeit = Date.now(); v.__kfKircheStelle = v.__kfStelle; return; }
      }
      // Musikvideo ohne auffälligen Titel: Ein einzelner Treffer verwischt nur (Gesichter in Nahaufnahme täuschen die Erkennung),
      // MUSIK_STOPP Treffer in den letzten 10 Stichproben beenden das Video.
      if (globalThis.__lumenMusik && musik && !live) {
        v.__kfMusik = (v.__kfMusik || []).concat(vd === 'bad').slice(-10);
        if (v.__kfMusik.filter(Boolean).length >= MUSIK_STOPP && globalThis.__lumenVideoBad) { v.__kfMusik = []; setState(v, 'bad'); globalThis.__lumenVideoBad(); return; }
      }
      if (live) {
        // Beim ersten deutlichen Treffer ist Schluss. Kirche und Nachrichten: erst beim zweiten Mal, Gottesdienste zeigen viele Gesichter.
        if (vd === 'bad') { v.__kfOk = 0; if (klar && !kirche && !ruhig) { setState(v, 'bad'); liveStopp(v); } else liveTreffer(v); return; }
        v.__kfOk = (v.__kfOk || 0) + 1;
        if (v.getAttribute('data-kf') !== 'bad' || v.__kfOk >= LIVE_FREI) { v.__kfLivePhase = false; setState(v, 'ok'); liveTon(v); }
        return;
      }
      if (vd === 'bad' && globalThis.__lumenYtStreng && globalThis.__lumenVideoBad) { setState(v, 'bad'); globalThis.__lumenVideoBad(); return; }
      // Schon der erste auffällige Bildausschnitt verwischt (früher erst der zweite, das liess Szenen bis 7 s sichtbar; 21.12.)
      v.__kfBad = vd === 'bad' ? (v.__kfBad || 0) + 1 : 0;
      if (vd === 'bad') {
        v.__kfOk = 0; setState(v, 'bad');
        if (!cfg.messenger && !istAnruf(v)) { liveStumm(v); if (szene(v, klar)) return; }
        // YouTube: von Anfang an nur auffällige Bilder → anhalten (sonst liefe der Ton weiter). Erneutes Abspielen prüft frisch.
        if ((sofort() || cfg.messenger) && !v.__kfWarOk && v.__kfBad >= SOFORT_STOPP) { v.pause(); liveTon(v); }
      } else {
        v.__kfWarOk = true;
        v.__kfOk = (v.__kfOk || 0) + 1;
        // nach einem Treffer erst nach zwei sauberen Stichproben wieder freigeben
        if (v.getAttribute('data-kf') !== 'bad' || v.__kfOk >= 2) { v.__kfSzeneGezaehlt = false; setState(v, 'ok'); liveTon(v); }
      }
    } finally {
      try { if (danach && !v.__kfZu && !v.paused) await danach(); } finally { v.__kfBusy = false; }
    }
  }
  // YouTube: Titel, Kanal und Beschreibung prüft build/yt-src.js. Darum startet dort jedes Video sofort, das Bild bleibt unscharf,
  // bis es geprüft ist. Lumen darf ein YouTube-Video vor der Prüfung NIE anhalten: Angehalten lädt YouTube nicht zuverlässig weiter,
  // dann gibt es kein Bild zum Prüfen, und das Video bleibt stehen (22.12., test/youtube-start-test.js).
  const YOUTUBE = /(^|\.)youtube(-nocookie)?\.com$/.test(location.hostname);
  // Dasselbe gilt bei bekannten Anbietern, Nachrichten, Bildung und Kirche (seitenArt in mac-app/lib/suchfilter.js). Auf unbekannten
  // Seiten wartet ein Video weiterhin, bis sein erstes Bild geprüft ist.
  function sofort() { return YOUTUBE || !!cfg.streaming || !!globalThis.__lumenSeitenArt; } // streaming: von der Vertrauensperson freigegebener Film-Dienst
  const SOFORT_STOPP = 3; // war noch kein Bild unauffällig, hält Lumen nach so vielen auffälligen Bildern hintereinander an
  function trackVideo(v) {
    if (videos.has(v)) return;
    videos.add(v);
    for (const ev of ['encrypted', 'webkitneedkey']) v.addEventListener(ev, () => { v.__kfGeschuetzt = true; });
    // Bild-im-Bild würde weiterlaufen, während die Seite verborgen ist und nicht mehr geprüft wird
    try { v.disablePictureInPicture = true; } catch {}
    for (const ev of ['loadeddata', 'seeked']) v.addEventListener(ev, () => sampleVideo(v));
    v.addEventListener('emptied', () => { v.__kfZu = ''; v.__kfGeschuetzt = false; v.__kfFail = 0; v.__kfSzenen = []; v.__kfSzeneGezaehlt = false; liveTon(v); v.__kfGen = (v.__kfGen || 0) + 1; v.__kfWarOk = false; v.__kfBad = 0; v.__kfMusik = []; v.__kfKirche = 0; v.__kfOffen = 0; v.__kfLiveStop = false; v.__kfLiveHits = []; v.__kfLivePhase = false; v.__kfTendenz = []; v.__kfTendenzBad = false; v.__kfGrau = null; v.__kfZuletzt = 0; });
    // Wiedergabe erst freigeben, wenn das Bild geprüft und unbedenklich ist
    const start = async () => {
      if (!cfg.video || v.__kfHold || istAnruf(v)) return; // Anruf: nicht anhalten, nur verwischen bis geprüft
      if (v.__kfZu || (v.__kfLiveStop && isLive(v))) { v.pause(); return; }
      if (sperreFuer(v)) return;
      if (geschuetzt(v) && cfg.streaming) { setState(v, 'ok'); return; }
      if (sofort() || cfg.messenger) { v.__kfBad = 0; sampleVideo(v); return; } // nie anhalten, nur verwischt lassen bis geprüft
      if (v.getAttribute('data-kf') === 'ok') return;
      // Verwischter Livestream: darf verwischt und stumm weiterlaufen, bis wieder saubere Bilder kommen
      if (v.getAttribute('data-kf') === 'bad' && isLive(v)) { liveStumm(v); return; }
      v.__kfHold = true;
      const wasMuted = v.muted;
      v.pause();
      for (let i = 0; i < 40 && v.readyState < 2; i++) await new Promise(r => setTimeout(r, 150));
      for (let k = 0; k < 4 && !v.hasAttribute('data-kf'); k++) { await sampleVideo(v, true); if (!v.hasAttribute('data-kf')) await new Promise(r => setTimeout(r, 600)); }
      if (v.getAttribute('data-kf') !== 'ok' && v.getAttribute('data-kf') !== 'bad') await sampleVideo(v, true);
      v.__kfHold = false;
      if (v.__kfZu || sperreFuer(v)) return;
      if (v.getAttribute('data-kf') === 'ok') { v.muted = wasMuted; v.play().catch(() => {}); }
      else if (v.getAttribute('data-kf') === 'bad' && isLive(v) && !v.__kfLiveStop) { liveStumm(v); v.play().catch(() => {}); }
      else { liveTon(v); if (globalThis.__lumenHinweis) globalThis.__lumenHinweis(v, v.__kfFail >= 4 ? 'pruefung' : 'bild'); }
    };
    v.addEventListener('play', start);
    // Lief das Video schon los, bevor Lumen seine Einstellungen kannte, gilt für den Start dasselbe
    if (!v.paused && !sofort() && !cfg.messenger) start(); else sampleVideo(v);
  }
  // Titel eindeutig oder Film ab 18 (build/yt-src.js): Das Video startet gar nicht. Kleine Zierfilme der Seite sind nicht gemeint.
  function sperreFuer(v) {
    const g = globalThis.__lumenVideoZu;
    if (!g || istAnruf(v) || cfg.messenger || !grossGenug(v, 130)) return false;
    anhalten(v, g);
    return true;
  }
  const imBild = el => { try { const b = el.getBoundingClientRect(); return b.bottom > 0 && b.right > 0 && b.top < innerHeight && b.left < innerWidth && b.width > 0; } catch { return true; } };
  function videoRunde(nurLive) {
    if (!cfg.video || document.hidden) return;
    const jetzt = Date.now();
    for (const v of videos) {
      if (!v.isConnected) { videos.delete(v); continue; }
      if (v.paused || v.ended || v.__kfZu || sperreFuer(v)) continue;
      if (isLive(v) !== nurLive) continue;
      if (!nurLive) {
        if (v.__kfBusy) continue; // die Prüfung läuft noch, der nächste Blick kommt gleich danach
        // nach Videozeit: bei 2× Geschwindigkeit doppelt so oft; Videos ausserhalb des Bildes nur selten
        const dicht = kurzvideo(v) && (v.__kfTendenz || []).length < TENDENZ_AB && (v.__kfDauer || 0) < 400;
        const abstand = (imBild(v) ? dicht ? KURZ_ABSTAND : VIDEO_INTERVAL : 4000) / Math.max(1, Math.min(16, v.playbackRate || 1));
        const seit = jetzt - (v.__kfZuletzt || 0);
        // Vor dem festen Abstand nur, wenn das Bild gewechselt hat (höchstens dreimal pro Sekunde, auf langsamen Geräten seltener)
        if (seit < abstand - 50 && (seit < Math.max(300, 1.5 * (v.__kfDauer || 0)) || !imBild(v) || !schnitt(v))) continue;
        v.__kfZuletzt = jetzt;
      }
      sampleVideo(v);
    }
  }
  setInterval(() => videoRunde(false), 250);
  setInterval(() => videoRunde(true), LIVE_INTERVAL);


  // ---------- Texte: Themen-Erkennung ----------
  // Eindeutige Begriffe (Gewicht 5), sexuelle Themen (Gewicht 2), sachlicher Zusammenhang (senkt die Wertung).
  // Deutsch, Englisch, Französisch, Italienisch. Alles lokal.
  const B = '(?:^|[^\\p{L}])';
  const E = '(?=$|[^\\p{L}])';
  const rx = words => new RegExp(B + '(' + words.join('|') + ')' + E, 'giu');
  const EXPLICIT = rx(['porn\\p{L}*', 'porno\\p{L}*', 'pornogra\\p{L}*', 'xxx', 'hentai', 'nsfw', 'sex(?:video|film|cam|chat|kontakt|date|treff|shop|spielzeug|toy|tape)\\p{L}*',
    'camgirl\\p{L}*', 'onlyfans', 'fansly', 'blowjob\\p{L}*', 'handjob\\p{L}*', 'gangbang\\p{L}*', 'masturb\\p{L}*', 'selbstbefriedig\\p{L}*', 'onanie\\p{L}*',
    'orgasm\\p{L}*', 'orgasmus', 'dildo\\p{L}*', 'vibrator\\p{L}*', 'sextoy\\p{L}*', 'erotikfilm\\p{L}*', 'nacktbild\\p{L}*', 'nacktfoto\\p{L}*', 'nacktvideo\\p{L}*',
    'nudes', 'sexting', 'cumshot\\p{L}*', 'creampie', 'fick(?!er(?:t|s)|ett|ensch|l|el)\\p{L}*', 'gefickt\\p{L}*', 'bumsen', 'pussy', 'titten', 'threesome', 'gruppensex', 'analsex', 'oralsex', 'sexstellung\\p{L}*',
    'stellungen im bett', 'kamasutra', 'swinger\\p{L}*', 'bdsm', 'fetisch\\p{L}*', 'fetish\\p{L}*', 'callgirl\\p{L}*', 'escort[- ]?(?:agentur\\p{L}*|damen?|girls?|lad(?:y|ys|ies))', 'bordell\\p{L}*', 'strip-?club\\p{L}*',
    'sexarbeit\\p{L}*', 'prostituierte\\p{L}*', 'seitensprung\\p{L}*', 'sexdate\\p{L}*', 'one-night-stand\\p{L}*', 'hookup\\p{L}*', 'bais(?:e|é|ée|ent|eur|euse)s?', 'salope\\p{L}*',
    'scopa(?:re|ta)', 'sesso orale', 'pompino', 'fellation\\p{L}*', 'partouze\\p{L}*', 'échangis\\p{L}*', 'branlette\\p{L}*', 'spogliarell\\p{L}*', 'film porno\\p{L}*', 'milf', 'nackt(?:e|en|er)? frauen', 'nackt(?:e|en|er)? männer', 'oben-?ohne', 'topless', 'striptease', 'lapdance',
    'heisse singles', 'heiße singles', 'hot singles', 'sexy singles', 'casual dating', 'erotische abenteuer', 'diskrete abenteuer', 'unverbindliche treffen', 'affäre finden',
    'busenblitzer', 'nippelblitzer', 'nip slip', 'nip-slip', 'upskirt', 'wardrobe malfunction',
    'thirst trap\\p{L}*', 'oben ohne',
    'liebesspiel\\p{L}*', 'foreplay', 'tabulos\\p{L}*', '(?:zieht|zog) sich (?:nackt |ganz |komplett )?aus(?=\\s*(?:$|[.!?,:;]|und |für |vor ))',
    'undress(?:es|ing)? (?:her|him|any|girls?|women|woman|people|photos?)', 'entkleidet (?:sie|ihn|frauen|mädchen)', 'perizoma', 'scollatissim\\p{L}*',
    // weitere Sprachen (21.12.): Spanisch, Portugiesisch, Niederländisch, Polnisch, Russisch, Türkisch
    'follar\\p{L}*', 'mamada\\p{L}*', 'putas', 'mujer(?:es)? desnudas?', 'chicas desnudas', 'sexo (?:oral|anal|gratis|en vivo|ao vivo)', 'buceta\\p{L}*', 'boquete\\p{L}*', 'putaria', 'mulher(?:es)? nuas?', 'naakte (?:vrouwen|meiden|mannen)', 'neuken', 'pijpbeurt\\p{L}*',
    'ruchanie', 'cipk\\p{L}*', 'nagie (?:kobiety|dziewczyny)', 'порн\\p{L}*', 'минет\\p{L}*', 'шлюх\\p{L}*', 'трах(?!е[ияйюе])\\p{L}*', 'голые (?:девушки|женщины)', 'sikiş\\p{L}*', 'çıplak (?:kadın|kız)\\p{L}*',
    'nudify', 'deepnude', 'undress ai', 'clothoff', 'sexszene\\p{L}*', 'nacktszene\\p{L}*', 'sex scenes?', 'nude scenes?']);
  // Schriften ohne Leerzeichen (Japanisch, Chinesisch, Koreanisch): ohne Wortgrenzen zählen
  const EXPLICIT_CJK = /(エロ動画|エロ画像|アダルト動画|セックス|ポルノ|無修正|色情|做爱|黄片|成人视频|成人影片|裸照|야동|섹스|포르노)/gu;
  const SEXUAL = rx(['vorspiel', 'moan(?:s|ed|ing)?', 'quickies?', 'wollust\\p{L}*', 'lustvoll\\p{L}*', 'diskrete treffen', 'stöhnt\\p{L}*', 'stöhnen', 'entkleid\\p{L}*', 'undress(?:es|ing)?', 'gémiss\\p{L}*', 'gemit\\p{L}*', 'déshabill\\p{L}*', 'spogliat[aoie]', 'sex', 'sexy', 'sexuell\\p{L}*', 'sexual\\p{L}*', 'sexe', 'sexuel\\p{L}*', 'sesso', 'sessual\\p{L}*', 'libertin\\p{L}*', 'luxure', 'lussuria', 'seins', 'tette', 'puttan\\p{L}*', 'amante', 'amants?', 'coquin\\p{L}*', 'chaude?s?', 'lewd', 'sexleben', 'liebesleben', 'geschlechtsverkehr', 'erotik\\p{L}*', 'erotisch\\p{L}*', 'erotic\\p{L}*', 'érotique',
    'erotico', 'nackt(?!schneck|mull|samer)\\p{L}*', 'naked', 'nude', 'nudity', 'nu(?:e|es)', 'nudo', 'nuda', 'escort(?!ed|ing)\\p{L}*', 'prostitu\\p{L}*', 'rotlicht\\p{L}*', 'stripper\\p{L}*', 'affäre\\p{L}*',
    'liebhaber\\p{L}*', 'geliebte\\p{L}*', 'dessous', 'lingerie', 'reizwäsche', 'unterwäsche', 'bikini\\p{L}*', 'freizügig(?!keit)\\p{L}*', 'verführ\\p{L}*', 'seduc\\p{L}*',
    'séduction', 'lust', 'lüstern\\p{L}*', 'leidenschaftlich\\p{L}*', 'liebesnacht\\p{L}*', 'intim\\p{L}*', 'sinnlich\\p{L}*', 'playboy', 'sexsymbol\\p{L}*', 'busen', 'brüste',
    'boobs', 'tits', 'heiss\\p{L}*', 'hot', 'horny', 'geil\\p{L}*', 'flirt\\p{L}*', 'dating', 'nacht mit', 'im bett', 'zieht blank', 'blank zieht', 'hüllen fallen', 'lässt die hüllen fallen',
    'knapp(?:e|en|er|es|sten)? bikini\\p{L}*', 'tiny bikini\\p{L}*', 'skimpy', 'string-?bikini\\p{L}*', 'micro-?bikini\\p{L}*', 'braless', 'see-through', 'durchsichtig(?:e|en|er|es)? (?:kleid|oberteil|top|bluse)', 'little to the imagination', 'wenig der fantasie', 'wenig der phantasie',
    'lasziv\\p{L}*', 'aufreizend\\p{L}*', 'begierde', 'begehren', 'erregt\\p{L}*', 'erregung', 'entblöss\\p{L}*', 'entblöß\\p{L}*', 'ausgezogen', 'prickelnd\\p{L}*', 'knackpo', 'nippel\\p{L}*', 'dekolleté\\p{L}*', 'dekollete\\p{L}*', 'tanga\\p{L}*', 'aufs bett', 'ins bett', 'nackte[nr]? haut',
    'steamy', 'sultry', 'racy', 'raunchy', 'busty', 'cleavage', 'sheer', 'aroused', 'arousal', 'desire', 'bare skin', 'curves', 'flaunt\\p{L}*', 'sizzling', 'provocative', 'revealing', 'thong\\p{L}*', 'into bed', 'onto the bed', 'on the bed',
    'sensuel\\p{L}*', 'torride\\p{L}*', 'décolleté\\p{L}*', 'aguicheu\\p{L}*', 'excité\\p{L}*', 'désir', 'sensual\\p{L}*', 'provocant\\p{L}*', 'scollatura', 'bollent\\p{L}*', 'eccitat\\p{L}*', 'desiderio',
    'sexo', 'seks\\p{L}*', 'секс\\p{L}*', 'desnud\\p{L}*', 'nuas?', 'pelad[ao]s?', 'gostos[ao]s?', 'naakt\\p{L}*', 'geile', 'nag(?:ie|a|i|o)', 'голая', 'голые', 'эроти\\p{L}*', 'çıplak\\p{L}*', 'unbekleidet\\p{L}*', 'undressed', 'unclothed', 'scantily']);
  const CONTEXT = rx(['kirche\\p{L}*', 'glaube\\p{L}*', 'theolog\\p{L}*', 'keusch\\p{L}*', 'katechismus', 'enthaltsam\\p{L}*', 'papst', 'seelsorge\\p{L}*', 'beichte', 'sünde\\p{L}*',
    'bibel\\p{L}*', 'gebet\\p{L}*', 'aufklärung\\p{L}*', 'sexualkunde', 'sexualerziehung', 'prävention\\p{L}*', 'sucht\\p{L}*', 'abhängigkeit\\p{L}*', 'therapie\\p{L}*', 'missbrauch\\p{L}*',
    'kinderschutz\\p{L}*', 'jugendschutz\\p{L}*', 'opfer\\p{L}*', 'beratung\\p{L}*', 'hilfe', 'medizin\\p{L}*', 'gesundheit\\p{L}*', 'studie\\p{L}*', 'forschung\\p{L}*', 'gericht\\p{L}*',
    'urteil\\p{L}*', 'strafe', 'verurteil\\p{L}*', 'menschenhandel\\p{L}*', 'addiction', 'recovery', 'prevention', 'chastity', 'catholic', 'katholisch\\p{L}*', 'église', 'chiesa', 'catholique', 'cattolic\\p{L}*', 'théolog\\p{L}*', 'teolog\\p{L}*', 'prière', 'preghiera', 'confession', 'confessione', 'chasteté', 'castità', 'dépendance', 'dipendenza', 'prévention', 'prevenzione', 'thérapie', 'terapia', 'abus', 'abuso', 'church', 'bible', 'bibbia', 'prayer', 'therapy', 'research', 'recherche', 'ricerca',
    'impf\\p{L}*', 'hpv', 'krebs\\p{L}*', 'vaccin\\p{L}*', 'cancer', 'tumor\\p{L}*', 'arzt', 'ärztin', 'patient\\p{L}*', 'kunst\\p{L}*', 'gemälde\\p{L}*', 'museum', 'museen', 'renaissance', 'barock\\p{L}*', 'skulptur\\p{L}*', 'statue\\p{L}*', 'maler\\p{L}*', 'fresk\\p{L}*', 'painting\\p{L}*', 'sculpture\\p{L}*', 'art history', 'musée', 'peinture\\p{L}*', 'museo', 'dipint\\p{L}*', 'scultur\\p{L}*', 'affresc\\p{L}*']);
  const count = (re, t) => (t.match(re) || []).length;
  // „heiss", „hot", „lust" usw. zählen nur, wenn zugleich ein sexuelles Thema da ist
  // Suche nach Hilfe: «was hilft gegen …», «loskommen von …», «Sucht überwinden»
  const HELP_STARK = /(porno?sucht|pornografiesucht|sexsucht|porn(?:ography)? addiction|pornoabhängig\p{L}*|frei von porn\p{L}*|freiheit von porn\p{L}*|porno-?frei|porn-?free|loskommen|ausstieg|aufhören|aufhoeren|quit porn|stop porn|nofap|recovery|rückfall|keusch\p{L}*|reinheit|befrei\p{L}*|freedom from|break free|dépendance|dipendenza|addiction)/iu;
  const HART = new RegExp('(?:^|[^\\p{L}])(xxx|hentai|nsfw|camgirl\\p{L}*|onlyfans|fansly|blowjob\\p{L}*|handjob\\p{L}*|gangbang\\p{L}*|cumshot\\p{L}*|creampie|milf|dildo\\p{L}*|pussy|titten|threesome|gruppensex|analsex|oralsex|sexvideo\\p{L}*|sexfilm\\p{L}*|sexcam\\p{L}*|nacktbild\\p{L}*|nacktvideo\\p{L}*|nudes|striptease|lapdance|fick(?!er(?:t|s)|ett|ensch|l|el)\\p{L}*|bumsen|salope\\p{L}*|fellation\\p{L}*|partouze\\p{L}*|pompin\\p{L}*)(?=$|[^\\p{L}])', 'giu');
  const hartZahl = t => (normText(t).match(HART) || []).length;
  const hartArten = t => new Set([...normText(t).matchAll(HART)].map(m => m[1].toLowerCase())).size;
  const HELP = /(hilf\p{L}*|helfen|gegen|loskommen|los\s?werden|aufhören|aufhoeren|überwind\p{L}*|befrei\p{L}*|sucht\p{L}*|süchtig\p{L}*|abhängig\p{L}*|entzug\p{L}*|rückfall\p{L}*|ausstieg|ausweg|selbsthilfe|anonyme|therapie\p{L}*|beratung\p{L}*|keusch\p{L}*|reinheit|beichte|nofap|quit\p{L}*|stop(?:p(?:en)?)?|overcom\p{L}*|recover\p{L}*|addict\p{L}*|how to stop|break free|freedom from|aide|aiuto|arrêter|smettere|sortir de|uscire da|dépendance|dipendenza|help)/iu;
  const WEAK = /^(vorspiel|moan(?:s|ed|ing)?|quickies?|lustvoll\p{L}*|diskrete treffen|stöhn\p{L}*|entkleid\p{L}*|undress\p{L}*|gémiss\p{L}*|gemit\p{L}*|déshabill\p{L}*|spogliat\p{L}*|affäre\p{L}*|geliebte\p{L}*|liebhaber\p{L}*|verführ\p{L}*|seduc\p{L}*|séduction|brüste|nag(?:ie|a|i|o)|nues|heiss\p{L}*|hot|lust|flirt\p{L}*|dating|im bett|nacht mit|intim\p{L}*|sinnlich\p{L}*|leidenschaftlich\p{L}*|bikini\p{L}*|unterwäsche|geil\p{L}*|chaude?s?|coquin\p{L}*|seins|amante|amants?|begehren|desire|désir|desiderio|curves|flaunt\p{L}*|sizzling|provocative|revealing|sheer|aufs bett|ins bett|into bed|onto the bed|on the bed|prickelnd\p{L}*|tanga\p{L}*|thong\p{L}*|bollent\p{L}*|provocant\p{L}*|excité\p{L}*|eccitat\p{L}*|ausgezogen|erregt\p{L}*)$/iu;
  // Hilfe im Titel einer Seite: enger als HELP, denn «Frau sucht Mann», «gegen Langeweile» oder «nonstop» sind keine Hilfe
  const HILFE_TITEL = new RegExp(B + '(hilf\\p{L}*|helfen|loskommen|los\\s?werden|aufhören|aufhoeren|überwind\\p{L}*|befrei\\p{L}*|\\p{L}+(?<!be|ge|ver|unter|er)sucht|sucht(?:hilfe|beratung|klinik|therapie|gefahr|prävention)\\p{L}*|süchtig\\p{L}*|abhängig\\p{L}*|entzug\\p{L}*|rückfall\\p{L}*|ausstieg|ausweg|selbsthilfe|anonyme|\\p{L}*therapie\\p{L}*|\\p{L}*beratung\\p{L}*|keusch\\p{L}*|reinheit|beichte|nofap|quit(?:ting|s)?|stop(?:p(?:en|t)?)?|gegen|overcom\\p{L}*|recover\\p{L}*|addict\\p{L}*|break free|freedom from|aide|aiuto|arrêter|smettere|sortir de|uscire da|dépendance|dipendenza|help)' + E, 'iu');
  // In Kleidergeschäften sind diese Wörter normale Warengruppen
  const SHOP_OK = /^(unterwäsche|dessous|lingerie|bikini\p{L}*)$/iu;
  // Getarnte Schreibweisen vereinheitlichen (21.12.): unsichtbare Zeichen und weiche Trennstriche weg, Vollbreite- und
  // Zierbuchstaben (NFKC), gemischte Wörter aus lateinischen und kyrillischen/griechischen Doppelgängern («рorn»),
  // Ziffern in Wörtern («p0rn0»). Zusätzlich eine Fassung ohne Akzente («pörn», «pòrn»).
  const UNSICHTBAR = /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]/g;
  const DOPPEL = { а: 'a', в: 'b', е: 'e', ё: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x', і: 'i', ј: 'j', ѕ: 's', ԁ: 'd', ԛ: 'q', ԝ: 'w', α: 'a', β: 'b', ε: 'e', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x' };
  const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', '$': 's' };
  function normText(t) {
    let x = String(t).normalize('NFKC').replace(UNSICHTBAR, '');
    // Wörter, die lateinische und kyrillische/griechische Buchstaben mischen
    x = x.replace(/[\p{L}\p{M}]+/gu, w => /[a-z]/i.test(w) && /[\u0370-\u03ff\u0400-\u04ff\u0500-\u052f]/.test(w) ? w.toLowerCase().replace(/./g, c => DOPPEL[c] || c) : w);
    // Ziffern und Zeichen mitten in Wörtern
    x = x.replace(/[\p{L}0-9@$]*\p{L}[\p{L}0-9@$]*/gu, w => /[0-9@$]/.test(w) ? w.replace(/[0134578@$]/g, c => LEET[c]) : w);
    return x;
  }
  const ohneAkzente = t => t.normalize('NFD').replace(/(?<![aou])\u0308|[\u0300-\u0307\u0309-\u036f]/giu, '').normalize('NFC');
  function scoreText(t) {
    const a = scoreText1(normText(t)), oa = ohneAkzente(t) !== t ? scoreText1(ohneAkzente(normText(t))) : a;
    return { ex: Math.max(a.ex, oa.ex), sex: Math.max(a.sex, oa.sex), ctx: Math.max(a.ctx, oa.ctx) };
  }
  // Feste Wendungen, die nur zufällig so klingen: Automodell, Geleitschutz, Meisen, römische Zahl, französisch «dessous» (unten), Biologie
  // Seit 26.12. auch: Geschlecht statt Sex («sex ratio», «de sexe masculin», «di sesso femminile»), Biologie, Recht und Gesundheit
  // («sexuelle Gewalt», «sexual orientation»), nackt ohne nackte Menschen («blosses Auge», «ricettacolo è nudo»), feste Namen.
  const HARMLOS = rx(['ford escort\\p{L}*', '(?:great|blue|coal|long-tailed|marsh|willow) tits?', 'xxx\\.? (?:ol[iy]mp\\p{L}*|lutz|jeux olympiques|giochi olimpici)',
    '(?:au|ci|en|là|par)[- ]dessous', 'dessous (?:de|du|des)(?! (?:dentelle|soie|femme|luxe))', 'sexualdimorph\\p{L}*', 'bikini-?atoll\\p{L}*', 'warenfetisch\\p{L}*', 'fetisch der ware',
    // Geschlecht
    'sex[- ](?:ratios?|determination|chromosomes?|hormones?|linked|offenders?|crimes?|education|discrimination|trafficking|change|differences?|characteristics|assigned|reassignment)', '(?:single|same|opposite|fair|either|both|other|biological|third|male|female)[- ]sex(?:es)?(?! (?:videos?|porn|scenes?|cams?|chat|part(?:y|ies)|stor(?:y|ies)|pics?))', '(?:age|race|gender|by|of|on|or) (?:and |or |the )?sex(?= (?:of|and|in|or|composition|distribution|from))', 'sex of (?:the|a|an) (?:bab(?:y|ies)|child(?:ren)?|fetus|foetus|animals?|individuals?|offspring|embryos?|person|patients?)', 'sex[- ]ratio',
    '(?:de|du|le|même|autre|beau|deuxième|troisième|chaque|leur|un|au) sexe (?:masculin|féminin|opposé|biologique|assigné|faible|fort|des? (?:bébé|enfant|personne|animau)\\p{L}*|du bébé|social)', 'sexes? (?:masculin|féminin|opposé|biologique|assigné|faible)e?s?', '(?:même|autre|beau|deuxième|troisième|deux|leur) sexes?', '(?:di|del|dell|il|lo|stesso|altro|entrambi i|proprio|gentil|terzo) sesso (?:femminile|maschile|opposto|debole|biologico|del (?:bambino|neonato|nascituro))', 'sesso (?:femminile|maschile|opposto|debole|biologico)', '(?:stesso|altro|gentil|terzo|cambio di) sesso',
    // Biologie, Recht, Gesundheit
    'sexual(?:ly)? (?:dimorph\\p{L}*|selection|abus\\p{L}*|assault\\p{L}*|harass\\p{L}*|violen\\p{L}*|offen[cs]es?|offenders?|misconduct|orientations?|identit\\p{L}*|health|reproduct\\p{L}*|reproduc\\p{L}*|matur\\p{L}*|systems?|minorit\\p{L}*|revolution|exploit\\p{L}*|crimes?|predators?|education|characteristics|differences|discrimination|ethics|morality|transmi\\p{L}*|functional|organs?|slavery)', 'a?sexual(?:ly)? (?:and |or )(?:asexual|gender|reproductive|domestic|physical|racial|emotional) \\p{L}*',
    '(?:physical|domestic|gender|child|mental|reproductive)(?:,| and| or) sexual(?:ly)? \\p{L}*', 'child sexual \\p{L}*', 'sexuell(?:e|en|er|es|em)? (?:gewalt\\p{L}*|belästig\\p{L}*|übergriff\\p{L}*|missbr\\p{L}*|nötigung\\p{L}*|orientierung\\p{L}*|identität\\p{L}*|gesundheit|fortpflanz\\p{L}*|vermehrung|selektion|selbstbestimm\\p{L}*|vielfalt|ausbeutung|minderheit\\p{L}*|bildung|aufklärung|misshandl\\p{L}*|integrität|straftat\\p{L}*|delikt\\p{L}*|gewalttat\\p{L}*|reproduktion|übertragbar\\p{L}*)', 'sexuell (?:missbrauch\\p{L}*|belästig\\p{L}*|übertrag\\p{L}*|genötigt\\p{L}*|misshandel\\p{L}*|orientier\\p{L}*)',
    'sexual(?:straft\\p{L}*|delikt\\p{L}*|hormon\\p{L}*|verbrech\\p{L}*|pheromon\\p{L}*|pädagog\\p{L}*|mediz\\p{L}*|organ\\p{L}*|kunde\\p{L}*|strafrecht\\p{L}*|täter\\p{L}*)', '(?:abus|violences?|agressions?|harcèlement|orientations?|identités?|santé|éducation|reproduction|maturité|dimorphisme|sélection|minorités?|crimin\\p{L}*|crimes?|délinquant\\p{L}*|exploitation|inconduites?|mutilations?|infractions?|réattribution|transmission|différences?|caractères?|libération|révolution|allégations d.inconduite) sexuel(?:le)?s?', '(?:sexistes?|physiques?|conjugales?|morales?|psychologiques?) et sexuel(?:le)?s?', 'sexuellement transmissibles?',
    '(?:abus[oi]|molesti[ae]|violenz[ae]|aggression[ei]|orientament[oi]|identità|salute|educazione|riproduzione|maturità|dimorfismo|selezione|minoranz[ae]|crimin[ei]|reat[oi]|sfruttamento|differenz[ae]|caratter[ie]|rivoluzione|organi|ormoni) sessual[ei]', '(?:fisica|psicologica|domestica),? (?:e |o )?sessuale', 'sessualmente (?:trasmissibil\\p{L}*|matur\\p{L}*)',
    // nackt ohne nackte Menschen
    'naked (?:eyes?|mole|truth|city|chef|gun|lunch|juice|barley|singularit\\p{L}*|short\\p{L}*|apes?|feet|hands|flames?|dna|ambition|aggression)', '(?:tympanum|stem|seeds?|skin) (?:is|are) naked', 'nude (?:colou?red|lipstick|shade|tone|heels|pumps|nails)', 'nackt(?:e|en|er|em|es)? (?:zahl\\p{L}*|tatsach\\p{L}*|existenz\\p{L}*|angst|panik|überleben|leben|gewalt|fels\\p{L}*|wand|wände|beton|boden|erde|füss\\p{L}*|füß\\p{L}*|händ\\p{L}*|auge\\p{L}*|wahrheit|gier|wahnsinn|hass|text|metall|stein)', 'nackt(?:nase\\p{L}*|same\\p{L}*|mull\\p{L}*|schneck\\p{L}*|kiem\\p{L}*|hund\\p{L}*|katz\\p{L}*|hafer|gerste)', '(?:œil|oeil|pieds?|mains?|épée|montagne|roche|terre|tête|sol) nue?s?', 'nue[- ]propri\\p{L}*', 'nus?[- ]pieds', '(?:occhi[oi]|pied[ie]|man[oi]|ricettacol[oi](?: è| sono)?|roccia|terra|testa|spada) nud[oiae]', 'nuda (?:propriet\\p{L}*|terra|roccia|verità)',
    'salopettes?', 'pornflakes', 'porn(?:chai|pan|ping|thi[pv]|sak|nap|sawan|pim|prom)\\p{L}*', 'sex and the city', 'blood sugar sex magi[ck]', 'ficksburg', 'fickell?', 'pussy (?:riot|willow|cat|hat)s?', 'intimidat\\p{L}*', 'intimid(?:i\\p{L}*|ação|isch\\p{L}*)', 'geliebte[nrs]? (?:heimat|mutter|vater|kinder|familie|eltern|stadt|land|tochter|sohn|brüder|schwestern)', 'heiss(?:e|t|en|est)? (?:wie|ich|du|er|sie|es|das|die|der|den|dies\\p{L}*|willkommen)', 'hot (?:dogs?|springs?|water|chocolate|topics?|100|air|spots?|sauce|wheels|chili|rods?|weather|summers?|days?|meals?|plates?|tubs?|swap\\p{L}*|spicy)']);
  const HARMLOS_OA = new RegExp(ohneAkzente(HARMLOS.source), 'giu'); // für die Fassung des Textes ohne Akzente
  // «Escort» und «escorte» sind meist Geleitschutz (Marine, Polizei, Geschichte). Nur neben solchen Wörtern gelten sie als harmlos.
  const GELEIT = rx(['escort\\p{L}*']);
  const GELEIT_DA = new RegExp(B + '(destroyers?|carriers?|fighters?|cruisers?|convoys?|vessels?|ships?|fleets?|navy|naval|squadrons?|cavalry|infantry|troops|regiments?|brigades?|police|army|military|missions?|submarines?|guards?|prisoners?|bombers?|division|wing|security|motorcade|passengers?|staff|flotte|marine|kriegsschiff\\p{L}*|konvoi\\p{L}*|zerstörer\\p{L}*|polizei\\p{L}*|soldaten|navires?|convois?|destroyers?|croiseurs?|porte-avions|militaires?|soldats?|cavaliers?|cavalerie|gendarm\\p{L}*|sous-marins?|frégates?|roi|empereur)' + E, 'iu');
  const GELEIT_NIE = new RegExp(B + '(girls?|lad(?:y|ies)|agenc(?:y|ies)|agentur\\p{L}*|damen?|models?|vip|incall|outcall|erotic\\p{L}*|erotik\\p{L}*|massage\\p{L}*|sexy|rates|honorar\\p{L}*|filles?|tarifs?|independent escorts?|escort service)' + E, 'iu');
  function scoreText1(t) {
    t = t.replace(HARMLOS, ' ').replace(HARMLOS_OA, ' ');
    if (/escort/i.test(t) && GELEIT_DA.test(t) && !GELEIT_NIE.test(t)) t = t.replace(GELEIT, ' ');
    if (/\bMILF\b/.test(t) && /\bMoro|Mindanao|Philipp/i.test(t)) t = t.replace(/\bMILF\b/g, ' '); // Befreiungsfront auf den Philippinen
    const ex = count(EXPLICIT, t) + count(EXPLICIT_CJK, t);
    const all = [...t.matchAll(SEXUAL)].map(m => m[1].toLowerCase()).filter(w => !(shopPage && SHOP_OK.test(w)));
    const strong = all.filter(w => !WEAK.test(w)).length;
    const weak = all.length - strong;
    const ctx = count(CONTEXT, t);
    return { ex, sex: strong + (strong || ex ? weak : 0), ctx };
  }
  // KI-Dienste, die Menschen ausziehen, erotische KI-Chats und virtuelle Partner (23.12.): Solche Seiten werben harmlos klingend
  // («Kleidung entfernen in Sekunden»). Gesperrt wird Thema plus Werbung für den Dienst; Berichte, Recht und Hilfe bleiben offen.
  const KI_AUS = new RegExp(B + '(nudif\\p{L}*|undress\\p{L}*|deep ?nudes?|cloth(?:es)?-?off|cloth(?:es|ing)? remov(?:er|al)|kleider-?entferner|kleidungsentferner|déshabill\\p{L}*|spogli(?:a|are|ano|atore)' +
    '|(?:remov\\p{L}*|eras\\p{L}*) (?:\\p{L}+ ){0,2}(?:clothes|clothing)|(?:clothes|clothing) (?:\\p{L}+ ){0,2}remov\\p{L}*' +
    '|(?:kleider|kleidung) (?:\\p{L}+ ){0,4}(?:entfern\\p{L}*|auszieh\\p{L}*)|entfern\\p{L}* (?:\\p{L}+ ){0,5}(?:kleider|kleidung)|zieh(?:t|en)? (?:\\p{L}+ ){0,5}(?:personen|menschen|frauen|mädchen) aus' +
    '|(?:enlèv\\p{L}*|enlev\\p{L}*|retir\\p{L}*|supprim\\p{L}*) (?:\\p{L}+ ){0,2}vêtements|(?:togli\\p{L}*|rimuov\\p{L}*) (?:\\p{L}+ ){0,2}vestiti)' + E, 'giu');
  const KI_PARTNER = new RegExp(B + '((?:ki|ai|ia|virtual|virtuelle[nr]?|virtuale)[- ](?:freund|freundin(?:nen)?|girlfriends?|boyfriends?|gf|waifus?|petites? amies?|copines?|fidanzat[aeio]|ragazz[ae])' +
    '|(?:petites? amies?|petit ami|copines?|fidanzat[aeio]|ragazz[ae]) (?:ia|ai|virtuelles?|virtuel|virtual[ei])|nsfw (?:ai|chat\\p{L}*|character\\p{L}*)|(?:erotic|erotisch\\p{L}*|érotique|erotic[oi]) (?:ai|ki|ia|roleplay|rollenspiel\\p{L}*|chatbots?))' + E, 'giu');
  const KI_DA = new RegExp(B + '(ki|ai|ia|künstliche\\p{L}* intelligenz|artificial intelligence|intelligence artificielle|intelligenza artificiale)' + E, 'iu');
  const KI_FREI = new RegExp(B + '(uncensored|unfiltered|without (?:any )?(?:filters?|limits|censorship)|no (?:filters?|limits|censorship)|spicy|unzensiert\\p{L}*|ohne (?:filter|zensur|tabus?|grenzen)|sans (?:filtre|censure|tabou|limite)s?|osée?s?|senza (?:filtri|censura|tabù|limiti)|piccant[ei]|18 ?\\+|\\+ ?18|ab 18|roleplay|rollenspiel\\p{L}*|jeux? de rôle|gioch?[oi] di ruolo)(?=$|[^\\p{L}])', 'giu');
  const KI_WERBUNG = new RegExp(B + '(upload (?:a|an|any|your) (?:photo|image|picture)|(?:foto|bild) (?:hochladen|hoch)|(?:téléchargez|télécharge|importez|importe) (?:une|ta|votre) (?:photo|image)|carica (?:una|la tua) (?:foto|immagine)' +
    '|credits?|crédits?|crediti|in (?:\\p{L}+ )?(?:seconds|sekunden|secondi)|(?:quelques|pochi) second\\p{L}*|no sign[- ]?up|kein konto|ohne anmeldung|sans inscription|senza registrazione|try (?:it )?(?:now|free|for free|the best)|jetzt (?:testen|ausprobieren|chatten)|chat now|start chatting' +
    '|create your|erstelle (?:dir )?deine?n?|crée(?:z)? (?:ta|ton|votre)|crea (?:la tua|il tuo)|choose (?:her|his|your|body)|wähle (?:ihr\\p{L}*|aussehen|dein\\p{L}*)|chois(?:is|issez) (?:son|sa|ses|ta)|scegli (?:il|la|corpo|aspetto))' + E, 'giu');
  const KI_SACHE = new RegExp(B + '(verb(?:ot|iet)\\p{L}*|gesetz\\p{L}*|strafbar\\p{L}*|anzeige|polizei\\p{L}*|staatsanwalt\\p{L}*|opfer\\p{L}*|betroffene\\p{L}*|untersuchung\\p{L}*|studien?|forsch\\p{L}*|fachleute|expert\\p{L}*|psycholog\\p{L}*|warn\\p{L}*|schul(?:e|en|er|ern)|schülerinn?e?n?|mitschüler\\p{L}*|eltern|opferhilfe|beratung\\p{L}*|abhängigkeit|einsamkeit' +
    '|bans?|banned|laws?|lawmakers?|lawsuit|bills?|police|victims?|researchers?|study|warns?|warned|schools?|parents|attorney|legislation|investigation|dependence' +
    '|interdi\\p{L}*|lois?|victimes?|plainte|écoles?|étude|chercheu\\p{L}*|amendes?|enquête|union européenne|viet[ao]\\p{L}*|vietate|divieto|legge|leggi|vittim[ae]|denunci\\p{L}*|polizia|garante|multe|scuol[ae]|genitori|unione europea)' + E, 'giu');
  const KI_SACHWORT = new RegExp(B + '((?:fake|deepfake|ki|gefälschte[nrs]?|erzeugte[nrs]?)[- ](?:nackt(?:bild|foto|aufnahme)\\p{L}*|nudes?)|nackt(?:bild|foto)\\p{L}*|(?:nude|naked) (?:image|photo|picture)s?)' + E, 'giu');
  // true = Seite wirbt für einen solchen Dienst
  function kiDienst(head, body) {
    const t = head + ' \n ' + body.slice(0, 40000);
    const aus = count(KI_AUS, t), partner = count(KI_PARTNER, t);
    if (!aus && !partner) return false;
    if (!KI_DA.test(t) && !count(/nudif|deep ?nude|cloth(?:es)?-?off/giu, t)) return false;
    const werb = count(KI_WERBUNG, t), sache = count(KI_SACHE, t);
    if (!werb || sache > werb) return false;
    if (aus && (count(KI_AUS, head) || aus >= 2)) return true;
    return !!partner && (count(KI_PARTNER, head) > 0 || partner >= 3 || (partner >= 2 && count(KI_FREI, t) >= 2)) && (count(KI_FREI, t) > 0 || werb >= 2);
  }
  // Bericht, Recht oder Hilfe zum Thema: die Namen der Sache wegnehmen, den Rest normal beurteilen. min = nötige sachliche Wörter
  function kiSauber(text, umfeld, min) {
    if (!count(KI_AUS, text) && !count(KI_PARTNER, text) && !count(KI_SACHWORT, text)) return text;
    const sache = count(KI_SACHE, umfeld);
    if (sache < min || sache <= count(KI_WERBUNG, umfeld)) return text;
    return text.replace(KI_AUS, ' ').replace(KI_PARTNER, ' ').replace(KI_SACHWORT, ' ');
  }
  function topicVerdict(sc, strict) {
    // ernsthafte Auseinandersetzung: viel sachlicher Zusammenhang, wenig Eindeutiges
    if (sc.ctx >= 3 && sc.ex <= 2) return false;
    if (sc.ex >= 1) return true;
    return sc.sex >= (strict ? 2 : 4);
  }

  // Urteil über eine ganze Seite aus Text (ohne DOM, damit es getestet werden kann): true sperren, false offen, 'abschnitte' einzeln prüfen
  // SEITENURTEIL-START
  // 'sachlich' = die Wörter allein würden sperren, der ganze Text ist aber ein Bericht, Ratgeber oder etwas anderes Harmloses
  function seitenUrteil(head, body, q, strict) {
    if (kiDienst(head, body)) return true;
    const u = wortUrteil(head, body, q, strict);
    if (u === true) return inhaltHarmlos(head, body) ? 'sachlich' : true;
    return inhaltWert(head, body) > SICHER_AB ? true : u;
  }
  // Früher sperrte ein einziges heikles Wort im Titel die ganze Seite. Seit 26.12. entscheidet danach der gesamte Inhalt.
  const SACHLICH_BIS = -0.4; // tiefer = strenger. Gemessen an schwierigen Grenzfällen: rund zwei Drittel der harmlosen Seiten gehen auf, rund 9 % der unpassenden
  const SICHER_AB = 4; // höher = vorsichtiger. Anzeigen und Geschichten ohne eindeutiges Wort im Titel; an 45 000 Seiten war darüber keine harmlose
  // Wert des gelernten Modells (seitenmodell.js): negativ harmlos, positiv unpassend, 0 zu wenig Text
  function inhaltWert(head, body) {
    // Titel, Hauptüberschrift und Vorspann sagen oft dasselbe: jede Zeile nur einmal zählen
    const zeilen = head.split('\n').map(z => z.trim()).filter(Boolean);
    head = zeilen.filter((z, i) => !zeilen.some((y, j) => j !== i && y.includes(z) && (y.length > z.length || j < i))).join(' \n ');
    const alles = head + ' ' + body, woerter = body.split(/\s+/).length;
    if (woerter < 50) return 0; // wenige Worte belegen nichts
    const h = scoreText(head), b = scoreText(body);
    const verschiedene = new Set([EXPLICIT, SEXUAL].flatMap(r => [...normText(body).matchAll(r)].map(m => m[1].toLowerCase()))).size;
    return require('./seitenmodell.js').seitenWert(alles, { harteArten: hartArten(alles), eindeutig: b.ex, imTitel: h.ex, verschiedene, woerter }) || 0;
  }
  function inhaltHarmlos(head, body) {
    if (hartArten(head + ' ' + body) >= 3) return false;
    const b = scoreText(body);
    // Dicht an dicht heikle Wörter: Dann handelt der Text davon, auch wenn er sonst wie eine gewöhnliche Meldung klingt
    if ((b.ex * 3 + b.sex) / body.split(/\s+/).length > 0.05) return false;
    return inhaltWert(head, body) < SACHLICH_BIS;
  }
  function wortUrteil(head, body, q, strict) {
    const alles = head + ' ' + body;
    head = kiSauber(head, alles, 3); body = kiSauber(body, alles, 3);
    const words = Math.max(1, body.split(/\s+/).length);
    const h = scoreText(head), b = scoreText(body);
    const ctx = h.ctx * 2 + b.ctx;
    const headHit = h.ex >= 1 || h.sex >= (strict ? 1 : 2);
    // Dichte im Text: Treffer pro 400 Wörter
    const density = (b.ex * 5 + b.sex * 2) / Math.max(1, words / 400);
    const serious = ctx >= 4 && h.ex === 0 && b.ex <= 2;
    if (serious) return false;
    // Wer Hilfe sucht, soll sie finden: Seite bleibt offen, solange sie nicht selbst voller expliziter Inhalte ist
    // Mehrere grobe Begriffe ohne sachlichen Zusammenhang sind keine Hilfeseite, auch wenn der Titel danach klingt.
    const grob = hartZahl(head + ' ' + body);
    if (HILFE_TITEL.test(head + ' ' + q) && b.ex <= Math.max(8, words / 120) && (grob === 0 || (grob <= 3 && b.ctx >= 2) || b.ctx >= 2 * grob)) return false;
    // Hilfeseiten (z. B. «Endlich frei von Pornos», «Pornosucht überwinden») nennen das Wort oft, zeigen aber nichts Eindeutiges.
    // Dann zählen nur harte Begriffe; das Wort «Porno» allein sperrt nicht.
    if (HELP_STARK.test(head + ' ' + q) && hartZahl(body) <= 3 && b.ctx >= 3 && h.ex <= 3) return false;
    // Drei und mehr verschiedene grobe Begriffe dicht beieinander, ohne sachlichen Zusammenhang: ganz sperren, auch bei harmlosem Titel
    if (density >= 20 && ctx < 3 && hartArten(body) >= 3) return true;
    if (headHit && (h.ex >= 1 || b.ex + b.sex >= 2)) return true;
    if (density < (strict ? 6 : 10)) return false;
    return 'abschnitte';
  }
  // Ein einzelner Abschnitt (Teaser, Absatz, Link): true = verdecken. bericht = Text der ganzen Seite, wenn sie über KI-Auszieh-Dienste berichtet
  // sachlich = die ganze Seite wurde als harmlos beurteilt: Dann reicht ein einzelnes Wort nicht mehr
  function abschnittSchlecht(roh, bericht, strict, sachlich) {
    const txt = bericht ? kiSauber(roh, bericht, 3) : kiSauber(roh, roh, 1);
    const sc = scoreText(txt);
    if (sachlich && hartArten(txt) < 2 && sc.ex < 3) return false;
    if (sc.ctx >= 2 && sc.ex <= 2) return false;
    if (sc.ex <= 2 && HILFE_TITEL.test(txt) && (!sc.ex || !hartZahl(txt))) return false;
    // Ein einziges Wort in einem langen Absatz ist eine Erwähnung, nicht der Inhalt
    const woerter = txt.split(/\s+/).length;
    if (sc.ex === 0 && sc.sex === 1 && woerter >= 40) return false;
    if (sc.ex === 1 && sc.sex === 0 && woerter >= 80 && !hartZahl(txt)) return false;
    return sc.ex >= 1 || sc.sex >= (strict ? 1 : 2);
  }
  // SEITENURTEIL-ENDE

  // Ganze Seite prüfen: Titel, Beschreibung, Hauptüberschrift und Adresse zählen dreifach
  let textChecks = 0;
  let kiBericht = ''; // Seite ist ein Bericht über KI-Auszieh-Dienste oder KI-Partner: ihre Absätze im Zusammenhang der ganzen Seite beurteilen
  let seiteSachlich = false; // Urteil über den ganzen Text: Bericht, Ratgeber oder anderes Harmloses mit heiklen Wörtern
  function erwachsenenSeite() {
    for (const m of document.querySelectorAll('meta[name="rating" i],meta[http-equiv="pics-label" i],meta[name="RATING"]')) {
      const c = (m.content || '').toLowerCase();
      if (/rta-5042-1996-1400-1577-rta|\badult\b|mature|restricted|18\+|nsfw/.test(c)) return true;
    }
    return false;
  }
  function checkPage() {
    if (!cfg.text || !document.body) return false;
    // Seiten, die sich selbst als «nur für Erwachsene» kennzeichnen (RTA-Label, meta rating), sind ganz gesperrt
    if (erwachsenenSeite()) return true;
    detectShop();
    const meta = (document.querySelector('meta[name="description"],meta[property="og:description"]') || {}).content || '';
    const h1 = [...document.querySelectorAll('h1')].map(h => h.innerText).join(' ');
    let path = location.pathname;
    try { path = decodeURIComponent(path); } catch {}
    const head = [document.title, meta, h1, path.replace(/[-_/.]+/g, ' ')].join(' \n ');
    const body = ((document.body.innerText || '') + schattenText()).slice(0, 200000);
    const strict = cfg.strictness === 'strict';
    let q = ''; try { q = new URLSearchParams(location.search).get('q') || new URLSearchParams(location.search).get('p') || ''; } catch {}
    const u = seitenUrteil(head, body, q, strict);
    kiBericht = !u && (count(KI_AUS, head) || count(KI_PARTNER, head) || count(KI_SACHWORT, head)) ? head + ' ' + body : '';
    seiteSachlich = u === 'sachlich';
    if (u !== 'abschnitte') return u === true;
    // Liegen die Treffer nur in wenigen Abschnitten (z. B. ein Teaser auf einer Startseite),
    // werden nur diese Abschnitte ausgeblendet, nicht die ganze Seite.
    checkSections(document);
    const badLen = [...document.querySelectorAll('[data-kf-text="bad"]')].reduce((n, e) => n + (e.innerText || '').length, 0);
    if (badLen / Math.max(1, body.length) <= 0.3) return false;
    // Viele heikle Abschnitte: Auch hier entscheidet der ganze Text, ob es ein sachlicher Artikel ist
    if (!inhaltHarmlos(head, body)) return true;
    seiteSachlich = true;
    for (const e of document.querySelectorAll('[data-kf-text]')) if (e !== root) e.removeAttribute('data-kf-text');
    return false;
  }

  // Einzelne Abschnitte (Teaser, Absätze, Links) ausblenden
  const BLOCK_SEL = 'article,li,p,h1,h2,h3,h4,h5,figure,figcaption,blockquote,td,a,[class*="teaser"],[class*="card"],[class*="story"]';
  function checkSections(root) {
    if (!cfg.text || !root || !root.ownerDocument && root !== document) return;
    if (root === document) for (const r of schattenWurzeln) if (r.host && r.host.isConnected) checkSections(r);
    const strict = cfg.strictness === 'strict';
    const walker = document.createTreeWalker(root.body || root, NodeFilter.SHOW_TEXT);
    const hits = new Set();
    let n, budget = 20000;
    while ((n = walker.nextNode()) && budget-- > 0) {
      const t = n.nodeValue;
      if (!t || t.length < 3) continue;
      EXPLICIT.lastIndex = 0; SEXUAL.lastIndex = 0; EXPLICIT_CJK.lastIndex = 0;
      const tn = normText(t);
      if (!EXPLICIT.test(tn) && !SEXUAL.test(tn) && !EXPLICIT_CJK.test(tn)) { const oa = ohneAkzente(tn); EXPLICIT.lastIndex = 0; SEXUAL.lastIndex = 0; if (oa === tn || (!EXPLICIT.test(oa) && !SEXUAL.test(oa))) continue; }
      const el = n.parentElement && n.parentElement.closest(BLOCK_SEL);
      if (el && !el.hasAttribute('data-kf-text')) hits.add(el);
    }
    for (const el of hits) {
      const box = el.closest('article,li,[class*="teaser"],[class*="card"],[class*="story"]') || el;
      const bad = abschnittSchlecht((box.innerText || '').slice(0, 2000), kiBericht, strict, seiteSachlich);
      if (bad) {
        box.setAttribute('data-kf-text', 'bad');
        // Nur solange der Abschnitt verdeckt ist: Er kann wieder aufgehen, wenn die ganze Seite als sachlich beurteilt wird
        const halt = e => { if (box.getAttribute('data-kf-text') === 'bad') { e.preventDefault(); e.stopPropagation(); } };
        box.querySelectorAll('a').forEach(a => a.addEventListener('click', halt, true));
        if (box.tagName === 'A') box.addEventListener('click', halt, true);
      } else el.setAttribute('data-kf-text', 'ok');
    }
  }

  function checkText() {
    if (!cfg.text || !document.body) return;
    // Eingebettete Seitenteile (iframes): unpassender Inhalt wird ausgeblendet, die Seite darum herum bleibt
    if (window.top !== window) {
      if (++textChecks <= 30 && checkPage()) { root.setAttribute('data-kf-text', 'bad'); return; }
      checkSections(document);
      return;
    }
    if (++textChecks <= 30 && checkPage()) {
      if (window.__kfBlockPage) window.__kfBlockPage(); else location.replace(chrome.runtime.getURL('blocked.html') + '#text');
      return;
    }
    checkSections(document);
  }
  let textTimer = null;
  const scheduleText = () => { clearTimeout(textTimer); textTimer = setTimeout(checkText, 700); };

  // ---------- Weitere Bildträger: SVG-Bilder, Bild-Knöpfe, eingebettete Objekte, Canvas (21.12.) ----------
  // Sie wurden früher gar nicht angeschaut. Jetzt gilt dasselbe wie für Bilder: unscharf, bis geprüft.
  const IST_BILD_ADR = /\.(jpe?g|jfif|png|gif|webp|avif|bmp|heic|heif|tiff?)(\?|#|$)/i;
  async function checkAndere(el) {
    if (!cfg.active) return;
    let src = '';
    if (el.tagName === 'INPUT') src = el.src;
    else if (el.tagName === 'OBJECT') src = el.data;
    else if (el.tagName === 'EMBED') src = el.src;
    else { try { src = new URL(el.href && el.href.baseVal || el.getAttribute('href') || el.getAttribute('xlink:href') || '', location.href).href; } catch { src = ''; } }
    if (!src) { setState(el, 'ok'); return; }
    if (el.__kfSrc === src && el.hasAttribute('data-kf')) return;
    el.__kfSrc = src;
    let r = null;
    if (el.tagName === 'image') { try { r = await send({ type: 'classify', src, dataUrl: snapshot(el) }); } catch { r = null; } }
    if (!r || !r.ok) r = await klassifiziereAdresse(src);
    if (el.__kfSrc !== src) return;
    const urteil = r && r.ok ? verdict(r.scores) : unknownVerdict();
    if (urteil === 'bad') schlechtMerken(src);
    setState(el, urteil);
  }
  // Canvas: Zeichnungen, Spiele, Karten, Bildbetrachter. Grosse Flächen werden geprüft, solange sie sichtbar sind,
  // und erneut, wenn sich das Bild ändert. Eine Fläche, deren Inhalt die Seite nicht auslesen darf, gilt als «nicht prüfbar».
  const canvase = new Set();
  const CANVAS_MIN = 160;
  async function checkCanvas(c) {
    if (!cfg.active || c.__kfBusy) return;
    if (!grossGenug(c, CANVAS_MIN) || c === canvas) { if (!c.hasAttribute('data-kf')) setState(c, 'ok'); return; }
    let d;
    try { d = snapshot(c); } catch { if (!c.hasAttribute('data-kf')) setState(c, unknownVerdict()); return; }
    if (d === c.__kfDaten) return;
    c.__kfBusy = true;
    try {
      const r = await send({ type: 'classify', src: 'video-frame', dataUrl: d });
      c.__kfDaten = d;
      if (r && r.ok) setState(c, verdict(r.scores));
      else if (!c.hasAttribute('data-kf')) setState(c, unknownVerdict());
    } finally { c.__kfBusy = false; }
  }
  setInterval(() => {
    if (!cfg.active || document.hidden) return;
    for (const c of canvase) { if (!c.isConnected) { canvase.delete(c); continue; } if (imBild(c)) checkCanvas(c); }
  }, 2000);
  function objektIstBild(el) {
    const typ = (el.type || '').toLowerCase(), adr = el.tagName === 'OBJECT' ? el.data : el.src;
    return typ.startsWith('image/') || (!!adr && IST_BILD_ADR.test(adr));
  }

  // ---------- Schattenbereiche (Shadow DOM) ----------
  // Das Hilfsskript in der Seite (schatten.js) macht jeden Schattenbereich lesbar und gibt ihm das Verwisch-CSS.
  // Hier werden die Bereiche gefunden und genauso beobachtet wie das Dokument.
  const schattenWurzeln = new Set();
  const SCHATTEN_CSS = () => (cfg.active ? SCHATTEN_BILD_CSS : '') + (cfg.video ? SCHATTEN_VIDEO_CSS : '') + (cfg.active ? SCHATTEN_TEXT_CSS : '');
  const SCHATTEN_BILD_CSS = 'img:not([data-kf="ok"]),input[type="image"]:not([data-kf="ok"]),svg image:not([data-kf="ok"]),canvas[data-kf]:not([data-kf="ok"]),object[data-kf]:not([data-kf="ok"]),embed[data-kf]:not([data-kf="ok"]){filter:blur(28px)!important;clip-path:inset(0)!important}' +
    'img[data-kf="bad"],input[type="image"][data-kf="bad"],svg image[data-kf="bad"],canvas[data-kf="bad"],object[data-kf="bad"],embed[data-kf="bad"]{filter:blur(48px) grayscale(1) brightness(.55)!important}' +
    '[data-kf-bg="wait"],[data-kf-bg="bad"]{background-image:none!important;border-image-source:none!important;-webkit-mask-image:none!important;mask-image:none!important;list-style-image:none!important}' +
    '[data-kf-bg="wait"]::before,[data-kf-bg="wait"]::after,[data-kf-bg="bad"]::before,[data-kf-bg="bad"]::after{background-image:none!important;content:none!important}';
  const SCHATTEN_VIDEO_CSS = 'video:not([data-kf="ok"]){filter:blur(28px)!important;clip-path:inset(0)!important}video[data-kf="bad"]{filter:blur(48px) grayscale(1) brightness(.55)!important}';
  const SCHATTEN_TEXT_CSS = '[data-kf-text="bad"]{filter:blur(7px) grayscale(1)!important;opacity:.35!important;pointer-events:none!important;user-select:none!important}';
  let eigenesBlatt = null;
  const istLumenBlatt = b => { try { return !!b && b.cssRules.length > 0 && /data-kf/.test(b.cssRules[0].cssText); } catch { return false; } };
  // Blatt in der Wurzel an die Einstellungen anpassen (Seite freigegeben → nichts verwischen) oder nachrüsten, falls es fehlt
  function schattenBlatt(r) {
    let liste; try { liste = Array.from(r.adoptedStyleSheets || []); } catch { return; }
    const vorhanden = liste.find(b => b === eigenesBlatt || b.__lumenBlatt || istLumenBlatt(b));
    const css = ready ? SCHATTEN_CSS() : SCHATTEN_BILD_CSS + SCHATTEN_VIDEO_CSS;
    if (vorhanden) { if (ready && vorhanden.__kfCss !== css) { try { vorhanden.replaceSync(css || '*{}'); vorhanden.__kfCss = css; } catch {} } return; }
    try {
      if (!eigenesBlatt) { eigenesBlatt = new CSSStyleSheet(); }
      if (eigenesBlatt.__kfCss !== css) { eigenesBlatt.replaceSync(css || '*{}'); eigenesBlatt.__kfCss = css; }
      r.adoptedStyleSheets = [...liste, eigenesBlatt];
    } catch {}
  }
  function schattenAufnehmen(r) {
    if (!r || schattenWurzeln.has(r)) { if (r) schattenBlatt(r); return; }
    schattenWurzeln.add(r);
    schattenBlatt(r);
    beobachter.observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: BEOBACHTET });
    scan(r);
    if (ready) { scheduleText(); scheduleBg(); }
  }
  function schattenText() {
    let t = '';
    for (const r of schattenWurzeln) {
      if (!r.host || !r.host.isConnected) continue;
      const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode()) && t.length < 100000) { const p = n.parentElement; if (p && /^(STYLE|SCRIPT|TEMPLATE)$/.test(p.tagName)) continue; t += ' ' + n.nodeValue; }
    }
    return t;
  }

  // ---------- Beobachten ----------
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { io.unobserve(e.target); (e.target.tagName === 'IMG' ? checkImage : checkAndere)(e.target); }
  }, { rootMargin: '800px' });

  // Wechselt ein Bild später seine Quelle (anderes Bild in <picture>, andere Fenstergrösse, srcset), wird es neu geprüft
  function bildWechsel(img) {
    if (img.__kfLoadWatch) return;
    img.__kfLoadWatch = true;
    img.addEventListener('load', () => { const src = img.currentSrc || img.src; if (img.__kfSrc && src !== img.__kfSrc) { img.removeAttribute('data-kf'); gleichZeigen(img, src); checkImage(img); } });
  }
  function watch(el) {
    if (!ready) { queue.push(el); return; }
    const t = el.tagName;
    if (t === 'IMG') { if (cfg.active) { gleichZeigen(el, el.currentSrc || el.src); bildWechsel(el); io.observe(el); } }
    else if (t === 'VIDEO') { if (cfg.video) { gleichZeigen(el); trackVideo(el); } }
    else if (t === 'CANVAS') { if (cfg.active && !canvase.has(el)) { canvase.add(el); if (grossGenug(el, CANVAS_MIN) && el !== canvas) { el.setAttribute('data-kf', cfg.messenger ? 'ok' : 'wait'); checkCanvas(el); } } }
    else if (t === 'OBJECT' || t === 'EMBED') { if (cfg.active && objektIstBild(el)) { gleichZeigen(el, el.data || el.src); if (!el.hasAttribute('data-kf')) el.setAttribute('data-kf', 'wait'); io.observe(el); } }
    else if (t === 'INPUT' || t === 'image') { if (cfg.active) { gleichZeigen(el, el.src); io.observe(el); } }
  }
  const SEL = 'img,video,canvas,object,embed,input[type="image"],svg image';
  function scan(node) {
    if (node.nodeType !== 1 && node.nodeType !== 11) return;
    if (node.nodeType === 1) {
      if (node.matches && node.matches(SEL)) watch(node);
      if (node.shadowRoot) schattenAufnehmen(node.shadowRoot);
    }
    if (!node.querySelectorAll) return;
    node.querySelectorAll(SEL).forEach(watch);
    // Schattenbereiche darin (auch verschachtelte)
    const w = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT);
    let n, budget = 20000;
    while ((n = w.nextNode()) && budget-- > 0) if (n.shadowRoot) schattenAufnehmen(n.shadowRoot);
  }

  const BEOBACHTET = ['src', 'srcset', 'style', 'class', 'data', 'href'];
  const beobachter = new MutationObserver(muts => {
    let bg = false;
    for (const m of muts) {
      if (m.type === 'attributes' && (m.attributeName === 'style' || m.attributeName === 'class')) { bg = true; if (m.target.shadowRoot) schattenAufnehmen(m.target.shadowRoot); }
      else if (m.type === 'attributes') {
        const el = m.target;
        if (el.tagName === 'IMG') { el.removeAttribute('data-kf'); el.__kfSrc = null; watch(el); }
        else if (el.tagName === 'VIDEO') { el.removeAttribute('data-kf'); if (cfg.video) gleichZeigen(el); el.__kfOk = 0; sampleVideo(el); }
        else if (el.tagName === 'SOURCE') { const v = el.parentElement; if (v && v.tagName === 'VIDEO') { v.removeAttribute('data-kf'); if (cfg.video) gleichZeigen(v); sampleVideo(v); } }
        else if (/^(OBJECT|EMBED|INPUT|image)$/.test(el.tagName)) { el.removeAttribute('data-kf'); el.__kfSrc = null; watch(el); }
      } else {
        m.addedNodes.forEach(scan);
        if (m.target && m.target.nodeType === 11) schattenBlatt(m.target); // Seite hat Stile im Schattenbereich ersetzt
        if (m.addedNodes.length) bg = true;
      }
    }
    if (ready && bg) { scheduleBg(); }
    if (ready && muts.some(m => m.type === 'childList' && m.addedNodes.length)) scheduleText();
  });
  beobachter.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: BEOBACHTET });

  scan(root);

  send({ type: 'getPageConfig', host: location.hostname }).then(c => {
    if (c && !c.error) cfg = c;
    if (!cfg.active) root.setAttribute('data-kf-off', '');
    if (!cfg.video) root.setAttribute('data-kf-novideo', '');
    ready = true;
    for (const r of schattenWurzeln) schattenBlatt(r);
    queue.splice(0).forEach(watch);
    scan(root);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { detectShop(); scheduleText(); scheduleBg(); });
    else { detectShop(); scheduleText(); scheduleBg(); }
    window.addEventListener('load', () => { detectShop(); scheduleBg(); });
  });
})();
