// «YouTube in Ruhe»: keine Empfehlungen, keine Shorts, kein Autoplay, keine Kommentare.
// Suche, Abos und das Video selbst bleiben. Der Bild- und Videofilter läuft wie überall weiter.
const { ipcRenderer, webFrame } = require('electron');
const lt = require('./lt.js');
const CSS = `
ytd-browse[page-subtype="home"] #primary, ytd-browse[page-subtype="home"] ytd-rich-grid-renderer,
#secondary #related, ytd-watch-next-secondary-results-renderer, #related.ytd-watch-flexy,
.ytp-endscreen-content, .ytp-ce-element, .ytp-autonav-endscreen, .ytp-pause-overlay, .ytp-suggestion-set,
ytd-reel-shelf-renderer, ytd-rich-shelf-renderer[is-shorts], ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),
ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2, grid-shelf-view-model:has(ytm-shorts-lockup-view-model),
ytd-guide-entry-renderer:has(a[title="Shorts"]), ytd-mini-guide-entry-renderer[aria-label="Shorts"],
yt-tab-shape[tab-title="Shorts"], ytd-video-renderer:has(a[href^="/shorts/"]),
ytd-guide-section-renderer:has(a[href^="/feed/explore"]), ytd-guide-entry-renderer:has(a[href^="/feed/trending"]),
ytd-comments#comments, #comments, ytd-merch-shelf-renderer, ytd-ad-slot-renderer, #masthead-ad,
.ytp-autonav-toggle-button-container { display: none !important; }
ytd-watch-flexy[flexy] #secondary { min-width: 0 !important; width: 0 !important; padding: 0 !important; }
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
function shorts() {
  const m = /^\/shorts\/([\w-]{6,})/.exec(location.pathname);
  if (m) location.replace('/watch?v=' + m[1]);
}
if (/(^|\.)youtube\.com$/.test(location.hostname)) {
  ipcRenderer.invoke('kf', { type: 'getPageConfig', host: location.hostname }).then(c => {
    if (!c || !c.yt) return;
    webFrame.insertCSS(CSS);
    const tick = () => { shorts(); homeNote(); noAutoplay(); const n = document.getElementById('lumen-yt-home'); if (n && location.pathname !== '/') n.remove(); };
    document.addEventListener('yt-navigate-finish', tick);
    setInterval(tick, 1500); tick();
  }).catch(() => {});
}
// Videoprüfung auf YouTube (läuft immer, auch ohne «YouTube in Ruhe», am Handy, bei YouTube Music und in eingebetteten Videos):
// Titel, Kanal, Beschreibung und YouTubes eigene Einordnung prüfen (lib/yt-angaben.js, lib/suchfilter.js). Freizügiges sperrt das
// ganze Video, bei Musik- und Tanzvideos prüft der Bildfilter strenger.
const oben = (() => { try { return window === window.top; } catch { return false; } })();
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
    listen();
    const v = videoId();
    if (!v || rahmenZu) return;
    const a = angaben(), passt = a && a.v === v ? a : null; // nach einem Wechsel noch die Angaben zum alten Video: nicht verwenden
    const titel = (passt && passt.titel) || txt('ytd-watch-metadata h1') || document.title.replace(/ - YouTube( Music)?$/, '');
    if (!titel || /^\(?\d*\)?\s*YouTube( Music)?$/.test(titel)) return;
    const kanal = (passt && passt.kanal) || txt('ytd-watch-metadata ytd-channel-name a') || txt('#owner #channel-name') || txt('ytm-slim-owner-renderer');
    const text = (passt && passt.text) || txt('ytd-watch-metadata #description-inline-expander') || txt('#description');
    const kat = (passt && passt.kat) || (musikSeite ? 'music' : '');
    const u = ipcRenderer.sendSync('videopruefung', { titel, kanal, text, kat });
    if (u === 'bad') { videoSperren(); return; }
    // Ohne YouTube-Sperrmodus geladen: jedes Bild streng prüfen, ausser bei kirchlichen Videos (YouTube sperrt dort oft Harmloses)
    // Gehören die Angaben noch zum vorherigen Video, tut es auch der Titel auf der Seite: dann nicht nachsichtiger sein
    globalThis.__lumenKirche = u === 'kirche' && (!a || !!passt);
    globalThis.__lumenYtStreng = u === 'streng' || (u !== 'kirche' && ipcRenderer.sendSync('ytfrei-ist') === true);
    globalThis.__lumenMusik = u === 'musik';
    if ((u === 'ok' || u === 'kirche') && oben) sperrHinweis(v, titel, kanal, text, kat);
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
  let an = false, videoSeite = null, adresse = location.href, ogGilt = true;
  const meta = n => { const el = document.querySelector(`meta[property="${n}"],meta[name="${n}"],meta[itemprop="${n}"]`); return el ? el.content || '' : ''; };
  const pruefen = () => {
    if (location.href !== adresse) { adresse = location.href; ogGilt = false; } // ohne Neuladen gewechselt: die Meta-Angaben sind veraltet
    if (!an || rahmenZu || document.hidden) return;
    const laeuft = [...document.querySelectorAll('video')].some(v => !v.paused && v.offsetWidth >= 240 && v.offsetHeight >= 130 && !v.srcObject);
    if (!laeuft) return;
    if (videoSeite === null) videoSeite = ipcRenderer.sendSync('videoseite', location.hostname) === true;
    const h1 = document.querySelector('h1');
    const titel = [document.title, ogGilt ? meta('og:title') : '', videoSeite && h1 ? h1.textContent.trim() : ''].filter((x, i, l) => x && l.indexOf(x) === i);
    const text = videoSeite && ogGilt ? meta('og:description') : '', kat = ogGilt ? meta('genre') : '', kanal = ogGilt ? meta('author') : '';
    const u = titel.map(t => ipcRenderer.sendSync('videopruefung', { titel: t, kanal, text, kat }));
    if (videoSeite && u.includes('bad')) { videoSperren(); return; }
    globalThis.__lumenYtStreng = videoSeite && u.includes('streng');
    globalThis.__lumenMusik = !globalThis.__lumenYtStreng && u.some(x => x !== 'ok' && x !== 'kirche');
    globalThis.__lumenKirche = videoSeite && u.includes('kirche') && u.every(x => x === 'ok' || x === 'kirche');
  };
  globalThis.__lumenVideoBad = () => { if (videoSeite) videoSperren(); else document.querySelectorAll('video').forEach(v => { try { v.pause(); } catch {} }); };
  // Videofilter aus oder Seite freigegeben: hier nichts tun
  ipcRenderer.invoke('kf', { type: 'getPageConfig', host: location.hostname }).then(c => { an = !!(c && c.video && !c.messenger); }).catch(() => {});
  setInterval(pruefen, 1500);
  document.addEventListener('play', () => setTimeout(pruefen, 50), true);
}

// Livestreams (Mac): Ein Stream, der wiederholt auffällige Bilder zeigt, wird angehalten und durch die Sperrseite ersetzt.
globalThis.__lumenLiveStop = () => { ipcRenderer.send('livesperre'); };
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
    globalThis.__lumenYtStreng = u === 'streng'; globalThis.__lumenMusik = u === 'musik';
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
