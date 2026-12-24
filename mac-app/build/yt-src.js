// «YouTube in Ruhe»: keine Empfehlungen, kein Autoplay, keine Kommentare. (Shorts regelt lib/dienste.js, auch ohne diese Einstellung.)
// Suche, Abos und das Video selbst bleiben. Der Bild- und Videofilter läuft wie überall weiter.
const { ipcRenderer, webFrame } = require('electron');
const lt = require('./lt.js');
const CSS = `
ytd-browse[page-subtype="home"] #primary, ytd-browse[page-subtype="home"] ytd-rich-grid-renderer,
#secondary #related, ytd-watch-next-secondary-results-renderer, #related.ytd-watch-flexy,
.ytp-endscreen-content, .ytp-ce-element, .ytp-autonav-endscreen, .ytp-pause-overlay, .ytp-suggestion-set,
ytd-guide-section-renderer:has(a[href^="/feed/explore"]), ytd-guide-entry-renderer:has(a[href^="/feed/trending"]),
ytd-comments#comments, #comments, ytd-merch-shelf-renderer, ytd-ad-slot-renderer, #masthead-ad,
.ytp-autonav-toggle-button-container { display: none !important; }
ytd-watch-flexy[flexy] #secondary { min-width: 0 !important; width: 0 !important; padding: 0 !important; }
`;
// Shorts: Vorschauen nur, solange sie offen sind, der Menüpunkt führt sonst zur Freigabe (kurzSicht in lib/dienste.js)
const SHORTS = `
ytd-reel-shelf-renderer, ytd-rich-shelf-renderer[is-shorts], ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),
ytm-reel-shelf-renderer, ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2, grid-shelf-view-model:has(ytm-shorts-lockup-view-model),
yt-tab-shape[tab-title="Shorts"], ytd-video-renderer:has(a[href^="/shorts/"]) { display: none !important; }
`;
const SHORTS_EINGANG = `
ytd-guide-entry-renderer:has(a[title="Shorts"]), ytd-mini-guide-entry-renderer[aria-label="Shorts"], ytm-pivot-bar-item-renderer:has(.pivot-shorts) { display: none !important; }
`;
function homeNote() {
  if (location.pathname !== '/' || document.getElementById('lumen-yt-home')) return;
  const host = document.querySelector('ytd-browse[page-subtype="home"]') || document.querySelector('ytd-page-manager');
  if (!host) return;
  const d = document.createElement('div'); d.id = 'lumen-yt-home';
  d.style.cssText = 'max-width:560px;margin:80px auto;padding:28px 30px;border-radius:20px;background:#fffdf9;border:1px solid #eadfcd;color:#26304f;font:15px/1.55 -apple-system,Helvetica,sans-serif;text-align:center';
  const h = document.createElement('div'); h.textContent = lt('YouTube in Ruhe'); h.style.cssText = 'font:600 22px Georgia,serif;margin-bottom:8px';
  const p = document.createElement('p'); p.textContent = lt('Lumen zeigt hier keine Empfehlungen. Such oben gezielt nach einem Video oder öffne deine Abos.');
  const a = document.createElement('a'); a.href = '/feed/subscriptions'; a.textContent = lt('Meine Abos öffnen'); a.style.cssText = 'display:inline-block;margin-top:10px;padding:9px 16px;border-radius:12px;background:#a8781f;color:#fff;text-decoration:none;font-weight:600';
  d.append(h, p, a); host.prepend(d);
}
function noAutoplay() {
  const b = document.querySelector('.ytp-autonav-toggle-button[aria-checked="true"]');
  if (b) b.click();
}
// Nach einem Video startet nichts von selbst (Wunsch der Person 23.12.), auch wenn YouTube den Schalter anders benennt: Beginnt nach
// dem Ende ein anderes Video, ohne dass man etwas angetippt hat, hält Lumen es einmal an. Eigene Playlists laufen weiter, YouTube-Mixe nicht.
function nichtsVonSelbst() {
  let nutzer = 0, ende = 0, endeId = null;
  const id = () => new URLSearchParams(location.search).get('v') || location.pathname;
  const playlist = () => { const l = new URLSearchParams(location.search).get('list'); return !!l && !/^RD/.test(l); };
  for (const art of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(art, e => { if (e.isTrusted) nutzer = Date.now(); }, true);
  document.addEventListener('ended', e => { if (e.target instanceof HTMLVideoElement) { ende = Date.now(); endeId = id(); } }, true);
  return () => {
    if (!ende || nutzer >= ende || endeId === id() || playlist()) return;
    const v = [...document.querySelectorAll('video')].find(x => !x.paused);
    if (v) { v.pause(); ende = 0; } // drückt man dann auf Abspielen, läuft es
  };
}
if (/(^|\.)youtube\.com$/.test(location.hostname)) {
  ipcRenderer.invoke('kf', { type: 'getPageConfig', host: location.hostname }).then(c => {
    if (!c || !c.yt) return;
    webFrame.insertCSS(CSS + (c.shorts === 'frei' ? '' : SHORTS) + (c.shorts === 'frei' || c.shorts === 'eingang' ? '' : SHORTS_EINGANG));
    const halt = nichtsVonSelbst(); document.addEventListener('playing', halt, true);
    const tick = () => { homeNote(); noAutoplay(); halt(); const n = document.getElementById('lumen-yt-home'); if (n && location.pathname !== '/') n.remove(); };
    document.addEventListener('yt-navigate-finish', tick);
    setInterval(tick, 1500); tick();
  }).catch(() => {});
}
// Videoprüfung auf YouTube (läuft immer, auch ohne «YouTube in Ruhe», am Handy, bei YouTube Music und in eingebetteten Videos):
// Titel, Kanal, Beschreibung und YouTubes eigene Einordnung prüfen (lib/yt-angaben.js, lib/suchfilter.js). Freizügiges sperrt das
// ganze Video, bei Musik- und Tanzvideos prüft der Bildfilter strenger.
const oben = (() => { try { return window === window.top; } catch { return false; } })();
// Bekannter Anbieter, Nachrichten, Bildung, Kirche … oder '' (unbekannt: strenger, lib/suchfilter.js). Liest chrome-erweiterung/src/content.js.
const seitenArt = /^https?:$/.test(location.protocol) ? ipcRenderer.sendSync('seitenart', { host: location.hostname, pfad: location.pathname }) || '' : 'bekannt';
globalThis.__lumenSeitenArt = seitenArt;
globalThis.__lumenVideoArt = ''; // 'trailer', 'ab16' oder 'ruhig', je nach laufendem Video
globalThis.__lumenVideoZu = '';  // 'titel' oder 'alter': Das Video startet gar nicht

// ---------- Altersangabe (Filme und Serien): ab 18 gesperrt, ab 16 streng geprüft, sofern die Seite sie macht ----------
// Quellen: strukturierte Daten der Seite (schema.org contentRating, wie sie Film- und Streamingseiten für Google anlegen),
// Meta-Angaben und die sichtbare Angabe neben Titel oder Player («FSK 16», «Freigegeben ab 18 Jahren»). Listen vieler Filme zählen nicht.
const ALTER_TEXT = /(?:^|[^\p{L}\d])(FSK[ -:]{0,2}\d{1,2}|(?:freigegeben |empfohlen )?ab \d{1,2} jahren?|(?:interdit|déconseillé) aux moins de \d{1,2}|vietato ai minori di \d{1,2}|V\.?M\.? ?1[48]|rated (?:r|nc-17|1[58])|TV-MA|NC-17)(?=$|[^\p{L}\d])/giu;
const FILMTYP = /^(Movie|TVSeries|TVSeason|TVEpisode|Episode|VideoObject|CreativeWork|Clip)$/;
function strukturDaten() {
  const filme = [];
  const geh = (x, tiefe) => {
    if (!x || typeof x !== 'object' || tiefe > 4 || filme.length > 30) return;
    if (Array.isArray(x)) { for (const y of x.slice(0, 50)) geh(y, tiefe + 1); return; }
    if ([].concat(x['@type'] || []).some(a => FILMTYP.test(a))) filme.push(x);
    for (const k of ['@graph', 'mainEntity', 'video', 'partOfSeries', 'partOfSeason', 'trailer', 'subjectOf']) if (x[k]) geh(x[k], tiefe + 1);
  };
  for (const el of document.querySelectorAll('script[type="application/ld+json"]')) { if (el.textContent.length < 500000) { try { geh(JSON.parse(el.textContent), 0); } catch {} } }
  return filme;
}
const freigaben = f => [].concat(f.contentRating || []).map(c => c && typeof c === 'object' ? c.ratingValue || c.name || '' : c)
  .concat(f.isFamilyFriendly === false || /false$/i.test(String(f.isFamilyFriendly)) ? 'adults only' : [], f.audience && f.audience.suggestedMinAge ? String(f.audience.suggestedMinAge) : []);
function umfeld(el, max) { // grösster Bereich um Titel oder Player, der noch zu diesem einen Film gehört
  let bester = '';
  for (let i = 0; el && i < 5; i++, el = el.parentElement) { const t = (el.innerText || '').trim(); if (t.length > max) break; if (t) bester = t; }
  return bester;
}
let alterVonOben = 0;
function seitenAlter() {
  const filme = strukturDaten(), l = [];
  if (filme.length && filme.length <= 6) for (const f of filme) l.push(...freigaben(f));
  for (const m of document.querySelectorAll('meta[itemprop="contentRating"],meta[property="video:rating"],meta[property="og:video:rating"],meta[name="contentRating"],meta[name="fsk"]')) l.push(m.content || '');
  for (const m of [...document.querySelectorAll('[itemprop="contentRating"]:not(meta)')].slice(0, 3)) l.push(m.textContent || '');
  const nahe = [umfeld(document.querySelector('h1'), 900), umfeld([...document.querySelectorAll('video')].find(v => v.offsetWidth >= 240), 900)].join('\n');
  const gefunden = [...nahe.matchAll(ALTER_TEXT)].map(m => m[1]);
  if (gefunden.length && gefunden.length <= 3) l.push(...gefunden);
  return l.length ? ipcRenderer.sendSync('altersurteil', l) || 0 : 0;
}
// Der Player steckt oft in einem eingebetteten Rahmen: Die oberste Seite sagt ihm, ab wann ihr Film freigegeben ist.
// Eine solche Nachricht kann die Prüfung nur strenger machen, nie lockerer.
function alterWeitergeben(a) { if (a && oben) for (const r of document.querySelectorAll('iframe')) { try { r.contentWindow.postMessage({ lumenAlter: a }, '*'); } catch {} } }
if (!oben) window.addEventListener('message', e => { const a = e.data && e.data.lumenAlter; if (e.source === window.top && (a === 16 || a === 18)) alterVonOben = Math.max(alterVonOben, a); });

// ---------- Hinweis über einem angehaltenen Video ----------
const GRUND = {
  szenen: 'In diesem Video kommen heikle Szenen vor. Darum hat Lumen es angehalten.',
  bild: 'Dieses Video beginnt mit einem heiklen Bild. Darum hat Lumen es nicht gestartet.',
  titel: 'Der Titel dieses Videos ist eindeutig. Darum startet Lumen es nicht.',
  alter: 'Dieser Film ist erst ab 18 freigegeben. Darum startet Lumen ihn nicht.',
  schutz: 'Dieses Video ist kopiergeschützt. Lumen kann es nicht prüfen, darum bleibt es zu.',
  pruefung: 'Lumen kann dieses Video nicht prüfen. Darum bleibt es zu.'
};
const hinweise = new Map(); // Video → Hinweis
let hinweisUhr = 0;
globalThis.__lumenHinweis = (v, grund) => {
  let d = hinweise.get(v);
  if (!d) {
    d = document.createElement('div'); d.className = 'lumen-video-hinweis'; d.setAttribute('role', 'status');
    d.style.cssText = 'all:initial;position:fixed;z-index:2147483646;box-sizing:border-box;display:flex;align-items:center;justify-content:center;text-align:center;padding:16px;background:#fbf4e8;color:#26304f;font:600 15px/1.45 -apple-system,"Segoe UI",Helvetica,sans-serif;pointer-events:none;overflow:hidden';
    hinweise.set(v, d);
  }
  d.textContent = lt(GRUND[grund] || GRUND.szenen);
  const lage = () => {
    for (const [w, h] of hinweise) {
      const b = w.getBoundingClientRect(), weg = !w.isConnected || w.getAttribute('data-kf') !== 'bad' || !w.paused || b.width < 100;
      if (weg) { h.remove(); hinweise.delete(w); continue; }
      if (document.fullscreenElement === w) document.exitFullscreen().catch(() => {}); // Das Video allein im Vollbild deckt jeden Hinweis zu
      const ziel = document.fullscreenElement && document.fullscreenElement !== w && document.fullscreenElement.contains(w) ? document.fullscreenElement : document.documentElement;
      if (h.parentNode !== ziel) ziel.appendChild(h);
      h.style.left = b.left + 'px'; h.style.top = b.top + 'px'; h.style.width = b.width + 'px'; h.style.height = b.height + 'px';
    }
    if (!hinweise.size) { clearInterval(hinweisUhr); hinweisUhr = 0; }
  };
  lage();
  if (!hinweisUhr) hinweisUhr = setInterval(lage, 200);
};

// Video sperren: ganze Seite, oder in einem eingebetteten Rahmen nur dieser Rahmen
let rahmenZu = false;
function videoSperren() {
  document.querySelectorAll('video').forEach(v => { try { v.pause(); } catch {} });
  if (oben) { ipcRenderer.send('videosperre'); return; }
  if (rahmenZu || !document.body) return;
  rahmenZu = true;
  const d = document.createElement('div'); d.id = 'lumen-video-zu'; d.textContent = '🔒 Lumen';
  d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:#fbf4e8;color:#26304f;font:600 18px Georgia,serif';
  document.body.replaceChildren(d); // Player entfernen, damit auch der Ton endet
}
if (/(^|\.)youtube(-nocookie)?\.com$/.test(location.hostname)) {
  const musikSeite = location.hostname === 'music.youtube.com';
  const txt = sel => { const el = document.querySelector(sel); return el ? (el.textContent || '').trim() : ''; };
  const videoId = () => { const m = /^\/(?:embed|live|shorts|v)\/([\w-]{6,})/.exec(location.pathname); return m ? m[1] : /^\/watch/.test(location.pathname) ? new URLSearchParams(location.search).get('v') : null; };
  const angaben = () => { try { return JSON.parse(document.documentElement.getAttribute('data-lumen-yt') || 'null'); } catch { return null; } };
  globalThis.__lumenYtBekannt = () => { const v = videoId(), a = angaben(); return !v || !!(a && a.v === v); };
  const EINTRAEGE = 'ytd-video-renderer,ytd-rich-item-renderer,ytd-compact-video-renderer,ytd-grid-video-renderer,ytd-playlist-video-renderer,ytd-playlist-panel-video-renderer,yt-lockup-view-model,' +
    'ytm-video-with-context-renderer,ytm-compact-video-renderer,ytm-playlist-video-renderer,ytm-playlist-panel-video-renderer,ytmusic-responsive-list-item-renderer,ytmusic-two-row-item-renderer';
  // Listen (Suche, Vorschläge, Kanal, Playlist): Einträge mit freizügigem Titel oder Kanal ausblenden
  const listen = () => {
    const kanalSeite = /^\/(@|channel\/|c\/|user\/)/.test(location.pathname) ? document.title.replace(/ - YouTube$/, '') : '';
    document.querySelectorAll(EINTRAEGE).forEach(r => {
      const t = ((r.querySelector('#video-title,h3,h4,.media-item-headline,.title,a[title]') || {}).textContent || '').trim();
      if (!t) return;
      const k = kanalSeite + ' ' + ((r.querySelector('ytd-channel-name,#channel-name,yt-content-metadata-view-model,#byline,ytm-badge-and-byline-renderer,.secondary-flex-columns,.subtitle') || {}).textContent || '').replace(/\s+/g, ' ').trim();
      // YouTube verwendet Einträge für andere Videos wieder: bei neuem Inhalt neu prüfen
      const s = t + '|' + k; if (r.__lumenGeprueft === s) return;
      r.__lumenGeprueft = s;
      const zu = ipcRenderer.sendSync('videopruefung', { titel: t, kanal: k, text: '' }) === 'bad';
      if (zu) { r.style.display = 'none'; r.__lumenZu = true; } else if (r.__lumenZu) { r.style.display = ''; r.__lumenZu = false; }
    });
  };
  const pruefen = () => {
    globalThis.__lumenYtStreng = false; globalThis.__lumenMusik = musikSeite; globalThis.__lumenKirche = false;
    globalThis.__lumenVideoArt = /^\/shorts\//.test(location.pathname) ? 'ab16' : ''; // Shorts gelten wie TikTok als heikel: schon die zweite Szene hält an
    listen();
    const v = videoId();
    if (!v || rahmenZu) return;
    const a = angaben(), passt = a && a.v === v ? a : null; // nach einem Wechsel noch die Angaben zum alten Video: nicht verwenden
    // Shorts: Die Angaben unter dem Player gehören dort zu einem früher geöffneten Video
    const kurz = /^\/shorts\//.test(location.pathname), feld = sel => kurz ? '' : txt(sel);
    const titel = (passt && passt.titel) || feld('ytd-watch-metadata h1') || document.title.replace(/ - YouTube( Music)?$/, '');
    if (!titel || /^\(?\d*\)?\s*YouTube( Music)?$/.test(titel)) return;
    const kanal = (passt && passt.kanal) || feld('ytd-watch-metadata ytd-channel-name a') || feld('#owner #channel-name') || feld('ytm-slim-owner-renderer');
    const text = (passt && passt.text) || feld('ytd-watch-metadata #description-inline-expander') || feld('#description');
    const kat = (passt && passt.kat) || (musikSeite ? 'music' : '');
    const u = ipcRenderer.sendSync('videopruefung', { titel, kanal, text, kat });
    // Nur für Erwachsene (YouTubes eigene Angabe) oder eindeutiger Titel: startet gar nicht
    if (u === 'bad' || (passt && passt.ab18)) { videoSperren(); return; }
    // Ohne YouTube-Sperrmodus geladen: jedes Bild streng prüfen, ausser bei kirchlichen Videos (YouTube sperrt dort oft Harmloses)
    // Gehören die Angaben noch zum vorherigen Video, tut es auch der Titel auf der Seite: dann nicht nachsichtiger sein
    globalThis.__lumenKirche = u === 'kirche' && (!a || !!passt);
    globalThis.__lumenYtStreng = u === 'streng' || (u !== 'kirche' && ipcRenderer.sendSync('ytfrei-ist') === true);
    globalThis.__lumenMusik = u === 'musik';
    globalThis.__lumenVideoArt = u === 'trailer' ? 'trailer' : kurz || alterVonOben >= 16 ? 'ab16' : u === 'ruhig' && (!a || !!passt) ? 'ruhig' : '';
    if ((u === 'ok' || u === 'kirche' || u === 'ruhig') && oben) sperrHinweis(v, titel, kanal, text, kat);
  };
  // «Video nicht verfügbar» wegen YouTube-Sperrmodus: Ist der Titel unauffällig und es kein Musikvideo, lädt Lumen das Video von selbst
  // ohne diesen Modus und prüft es beim Abspielen Bild für Bild streng (Wunsch: Titel ok → abspielen, erst bei Auffälligem stoppen).
  const versucht = new Set();
  const sperrHinweis = (v, titel, kanal, text, kat) => {
    const err = [...document.querySelectorAll('#movie_player .ytp-error, yt-playability-error-supported-renderers')].some(el => el.offsetParent && el.getClientRects().length);
    if (!err || versucht.has(v) || ipcRenderer.sendSync('ytfrei-ist') === true) return;
    versucht.add(v);
    ipcRenderer.invoke('ytfrei', { v, titel, kanal, text, kat }).catch(() => {});
  };
  globalThis.__lumenVideoBad = () => { if (globalThis.__lumenYtStreng || globalThis.__lumenMusik) videoSperren(); };
  globalThis.__lumenVideoStopp = grund => { if (grund === 'schutz' || grund === 'pruefung') return false; videoSperren(); return true; };
  if (!/(^|\.)youtube\.com$/.test(location.hostname)) ipcRenderer.invoke('kf', { type: 'getPageConfig', host: location.hostname }).catch(() => {}); // iPhone: Einstellungen für die Brücke
  if (webFrame.executeJavaScript) webFrame.executeJavaScript(require('../lib/yt-angaben.js')).catch(() => {});
  document.addEventListener('yt-navigate-finish', () => setTimeout(pruefen, 400));
  // beim Laden gibt es das <html>-Element noch nicht immer
  const beobachten = () => new MutationObserver(pruefen).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lumen-yt'] });
  if (document.documentElement) beobachten(); else document.addEventListener('DOMContentLoaded', beobachten);
  setInterval(pruefen, 1200);
}
// Andere Anbieter (Vimeo, Dailymotion, Nachrichtenseiten, soziale Medien …): Titel des laufenden Videos prüfen wie bei YouTube.
// Auf Video-Seiten sperrt Unpassendes das Video; auf allen anderen Seiten prüft der Bildfilter nur strenger, der Titel gehört dort
// oft zu einem Artikel. Wiederholte Treffer halten das Video an.
else if (/^https?:$/.test(location.protocol) && !/(^|\.)(twitch\.tv|kick\.com)$/.test(location.hostname)) {
  let an = false, videoSeite = null, adresse = location.href, ogGilt = true, alter = 0, alterZeit = 0;
  const meta = n => { const el = document.querySelector(`meta[property="${n}"],meta[name="${n}"],meta[itemprop="${n}"]`); return el ? el.content || '' : ''; };
  const pruefen = () => {
    if (location.href !== adresse) { adresse = location.href; ogGilt = false; alter = 0; alterZeit = 0; } // ohne Neuladen gewechselt: die Meta-Angaben sind veraltet
    if (!an || rahmenZu || document.hidden) return;
    if (Date.now() - alterZeit > 4000 && document.querySelector('video,iframe')) { alterZeit = Date.now(); alter = seitenAlter(); }
    alterWeitergeben(alter);
    const ab = Math.max(alter, alterVonOben);
    // Eindeutiger Titel des Videos selbst (nicht des Artikels darum herum)
    const eigene = ogGilt ? strukturDaten().filter(f => [].concat(f['@type']).includes('VideoObject')) : [];
    const namen = [...(eigene.length === 1 ? [eigene[0].name] : []), ...[...document.querySelectorAll('video[title],video[aria-label]')].slice(0, 3).map(v => v.title || v.getAttribute('aria-label'))].filter(x => typeof x === 'string' && x);
    const eigenes = namen.map(t => ipcRenderer.sendSync('videopruefung', { titel: t, kanal: '', text: '', kat: '' }));
    globalThis.__lumenVideoZu = ab >= 18 ? 'alter' : eigenes.includes('bad') ? 'titel' : '';
    // Reels gelten wie TikTok als heikel: schon die zweite Szene hält an
    const reels = /(^|\.)(instagram|facebook)\.com$/.test(location.hostname) && /^\/(?:[^/]+\/)?reels?(\/|$)/.test(location.pathname);
    globalThis.__lumenVideoArt = ab >= 16 || reels ? 'ab16' : ['kirche', 'nachrichten', 'bildung', 'sport'].includes(seitenArt) ? 'ruhig' : '';
    const laeuft = [...document.querySelectorAll('video')].some(v => !v.paused && v.offsetWidth >= 240 && v.offsetHeight >= 130 && !v.srcObject);
    if (!laeuft) return;
    if (videoSeite === null) videoSeite = ipcRenderer.sendSync('videoseite', location.hostname) === true;
    const h1 = document.querySelector('h1');
    const titel = [document.title, ogGilt ? meta('og:title') : '', videoSeite && h1 ? h1.textContent.trim() : ''].filter((x, i, l) => x && l.indexOf(x) === i);
    const text = videoSeite && ogGilt ? meta('og:description') : '', kat = ogGilt ? meta('genre') : '', kanal = ogGilt ? meta('author') : '';
    const u = titel.map(t => ipcRenderer.sendSync('videopruefung', { titel: t, kanal, text, kat }));
    if (videoSeite && u.includes('bad')) { videoSperren(); return; }
    globalThis.__lumenYtStreng = videoSeite && u.includes('streng');
    globalThis.__lumenMusik = !globalThis.__lumenYtStreng && globalThis.__lumenVideoArt !== 'ruhig' && u.some(x => ['bad', 'streng', 'musik'].includes(x));
    if (u.includes('trailer') || eigenes.includes('trailer')) globalThis.__lumenVideoArt = 'trailer';
    // Ballett, Volkstanz, Nachrichten … laut Titel, nur bei bekannten Anbietern: Eine unbekannte Seite könnte sich so selbst freisprechen
    else if (!globalThis.__lumenVideoArt && seitenArt && u.includes('ruhig') && [...u, ...eigenes].every(x => x === 'ok' || x === 'ruhig')) globalThis.__lumenVideoArt = 'ruhig';
    globalThis.__lumenKirche = videoSeite && u.includes('kirche') && u.every(x => x === 'ok' || x === 'kirche');
  };
  globalThis.__lumenVideoBad = () => { if (videoSeite) videoSperren(); else document.querySelectorAll('video').forEach(v => { try { v.pause(); } catch {} }); };
  // Mehrere heikle Szenen: auf einer Video-Seite kommt die Sperrseite, sonst hält nur dieses Video an (mit Hinweis)
  globalThis.__lumenVideoStopp = grund => { if (!videoSeite || grund === 'schutz' || grund === 'pruefung') return false; videoSperren(); return true; };
  // Videofilter aus oder Seite freigegeben: hier nichts tun
  ipcRenderer.invoke('kf', { type: 'getPageConfig', host: location.hostname }).then(c => { an = !!(c && c.video && !c.messenger); pruefen(); }).catch(() => {});
  setInterval(pruefen, 1500);
  // vor dem Start prüfen: sobald ein Video da ist, spätestens beim Abspielen
  document.addEventListener('loadstart', () => setTimeout(pruefen, 0), true);
  document.addEventListener('play', () => pruefen(), true);
}

// Livestreams (Mac): Ein Stream, der wiederholt auffällige Bilder zeigt, wird angehalten und durch die Sperrseite ersetzt.
// Nur auf Seiten für Videos und Livestreams geht die ganze Seite zu, sonst hält content.js das eine Video an.
globalThis.__lumenLiveStop = () => {
  if (!oben) return globalThis.__lumenVideoStopp ? globalThis.__lumenVideoStopp('szenen') : false;
  if (!/(^|\.)(twitch\.tv|kick\.com)$/.test(location.hostname) && ipcRenderer.sendSync('videoseite', location.hostname) !== true) return false;
  ipcRenderer.send('livesperre');
};
// Twitch und Kick: Titel und Kategorie des Streams prüfen wie bei YouTube-Videos.
// Kategorien wie «Pools, Hot Tubs & Beaches» sperren immer, «ASMR» in der strengen Stufe.
if (/(^|\.)(twitch\.tv|kick\.com)$/.test(location.hostname) && window === window.top) {
  const txt = (sel) => { const el = document.querySelector(sel); return el ? (el.textContent || '').trim() : ''; };
  const meta = (n) => { const el = document.querySelector(`meta[property="${n}"],meta[name="${n}"]`); return el ? el.content || '' : ''; };
  let gesperrt = false;
  const pruefen = () => {
    if (gesperrt) return;
    const twitch = /twitch\.tv$/.test(location.hostname);
    const katLink = twitch ? document.querySelector('a[data-a-target="stream-game-link"]') : document.querySelector('main a[href*="/category/"], #channel-content a[href*="/category/"]');
    const kategorie = katLink ? ((katLink.textContent || '').trim() + ' ' + (katLink.getAttribute('href') || '')) : '';
    const titel = (twitch ? txt('[data-a-target="stream-title"]') : '') || meta('og:title') || document.title;
    const kanal = twitch ? txt('h1.tw-title, [data-a-target="stream-info-card-component"] h1') : '';
    const text = meta('og:description') || meta('description');
    const u = ipcRenderer.sendSync('livepruefung', { pfad: location.pathname, kategorie, titel, kanal, text });
    globalThis.__lumenYtStreng = u === 'streng'; globalThis.__lumenMusik = u === 'musik'; globalThis.__lumenVideoArt = u === 'ruhig' ? 'ruhig' : '';
    if (u === 'bad') {
      gesperrt = true;
      document.querySelectorAll('video').forEach((v) => { try { v.pause(); } catch {} });
      ipcRenderer.send('livesperre');
    }
  };
  globalThis.__lumenVideoBad = () => { gesperrt = true; document.querySelectorAll('video').forEach((v) => { try { v.pause(); } catch {} }); ipcRenderer.send('livesperre'); };
  let zuletzt = location.href;
  setInterval(() => { if (location.href !== zuletzt) { zuletzt = location.href; gesperrt = false; } pruefen(); }, 1500);
}
