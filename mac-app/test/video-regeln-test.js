// Die zehn Regeln für Videos und Filme (Person, 23.12.) auf nachgebauten Websites in der echten App, ohne Internet.
// Das Urteil der Bilderkennung ist vorgegeben, alles andere läuft echt. Unter Linux: xvfb-run -a node test/video-regeln-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), DATEN = path.join(__dirname, 'daten');
const D = require('../lib/dienste'), S = require('../lib/suchfilter');
const fehler = [];
const pruefe = (ok, was, mehr) => { console.log((ok ? 'ok     ' : 'FEHLER ') + was + (ok || mehr === undefined ? '' : ' ' + JSON.stringify(mehr))); if (!ok) fehler.push(was); };

// ---------- Ohne Fenster: Dienste, Altersangaben, Seitenarten ----------
const st = (u, s = {}) => D.stufe(u, s);
for (const u of ['https://www.netflix.com/watch/1', 'https://www.disneyplus.com/', 'https://www.primevideo.com/', 'https://www.amazon.de/gp/video/detail/B0', 'https://www.amazon.de/-/en/gp/video/storefront', 'https://tv.apple.com/ch', 'https://play.max.com/', 'https://www.douyin.com/', 'https://www.tiktok.com/@x'])
  pruefe(st(u) === 'freigabe', 'nur mit Freigabe: ' + u, st(u));
for (const u of ['https://www.amazon.de/dp/B0', 'https://www.amazon.de/', 'https://www.apple.com/', 'https://www.srf.ch/play/tv', 'https://www.arte.tv/de/', 'https://www.ardmediathek.de/', 'https://www.rtl.de/news'])
  pruefe(st(u) === 'offen', 'offen: ' + u, st(u));
pruefe(st('https://www.netflix.com/', { allowlist: ['netflix.com'] }) === 'offen', 'früher «Immer erlaubt» bleibt offen');
pruefe(st('https://www.netflix.com/', { dienstRegeln: { netflix: 'offen' } }) === 'offen', 'Vertrauensperson öffnet Netflix dauerhaft');
pruefe(D.minuten('https://www.netflix.com/') === 180 && D.minuten('https://www.tiktok.com/') === 30, 'Freigabe: Film 3 Stunden, TikTok 30 Minuten');
pruefe(D.schluessel('https://m.youtube.com/') === 'youtube.com' && st('https://www.youtube.com/', { dienstRegeln: { 'youtube.com': 'zu' } }) === 'zu', 'frühere YouTube-Regel (Kinder) gilt weiter');
for (const u of ['https://www.youtube.com/shorts/abcdefghijk', 'https://m.youtube.com/shorts/', 'https://www.instagram.com/reel/x/', 'https://www.instagram.com/jemand/reel/x/', 'https://www.instagram.com/jemand/reels/', 'https://www.facebook.com/reel/1']) pruefe(!!D.kurzZaehlt(u, {}) && /^kurzvideos:/.test(D.freigabeFuer(u, { kurzUm: [D.kurzZaehlt(u, {})] })), 'Kurzvideo auf Zeit, danach nur mit Freigabe: ' + u);
for (const u of ['https://www.youtube.com/watch?v=abcdefghijk', 'https://www.youtube.com/@kanal/videos', 'https://www.instagram.com/p/x/', 'https://www.instagram.com/jemand/']) pruefe(!D.teilZu(u, {}) && !D.freigabeFuer(u, {}), 'bleibt offen: ' + u);
for (const [a, soll] of [['FSK 18', 18], ['FSK-16', 16], ['FSK ab 16 freigegeben', 16], ['FSK 12', 0], ['FSK 0', 0], ['ab 18 Jahren', 18], ['TV-MA', 18], ['R', 16], ['NC-17', 18], ['PG-13', 0], ['PG', 0], ['TV-14', 0], ['18+', 18], ['16+', 16], ['15', 16], ['VM18', 18], ['VM14', 0], ['interdit aux moins de 16 ans', 16], ['-18', 18], ['2018', 0], ['', 0], ['Not Rated', 0], ['adults only', 18]])
  pruefe(S.altersUrteil([a]) === soll, `Altersangabe «${a}» → ${soll}`, S.altersUrteil([a]));
for (const [h, soll] of [['www.srf.ch', 'nachrichten'], ['www.nau.ch', 'nachrichten'], ['de.wikipedia.org', 'bildung'], ['www.uefa.com', 'sport'], ['www.vaticannews.va', 'kirche'], ['player.vimeo.com', 'bekannt'], ['rumble.com', ''], ['www.bitchute.com', ''], ['irgendeine-seite.example', ''], ['notsrf.ch', '']]) pruefe(S.seitenArt(h) === soll, `Seitenart ${h} → ${soll || 'unbekannt'}`, S.seitenArt(h));
pruefe(S.seitenArt({ host: 'www.srf.ch', pfad: '/play/tv/film' }) === 'bekannt', 'SRF Play zeigt auch Spielfilme: normal prüfen');
for (const [t, kat, soll] of [['Dune – Offizieller Trailer Deutsch', '', 'trailer'], ['Bande-annonce VF', '', 'trailer'], ['How to back up a boat trailer', '', 'ok'], ['Tagesschau vom 23.12.', 'News & Politics', 'ruhig'], ['Beach Volleyball Women Final', 'Sports', 'ok'], ['FC Basel – YB, die Tore', 'Sports', 'ruhig'], ['Mathe: Brüche kürzen', 'Education', 'ruhig'], ['Yoga for beginners', 'Education', 'ok'], ['Predigt zum Advent', 'Education', 'kirche']])
  pruefe(S.videoUrteil(t, '', '', kat) === soll, `Titel «${t}» → ${soll}`, S.videoUrteil(t, '', '', kat));

// ---------- In der App ----------
// Allgemeine Website mit einem Video. Angaben in der Adresse: t Titel, ld strukturierte Daten, html Zusatz, art = src|drm|live|rahmen
const SEITE = `<!doctype html><meta charset=utf-8><title>Seite</title><style>video,iframe{width:640px;height:360px;border:0}</style><h1></h1><div id=zusatz></div><div id=buehne></div><script>
const P = new URLSearchParams(location.search);
if (P.get('t')) { document.title = P.get('t'); document.querySelector('h1').textContent = P.get('t'); }
if (P.get('ld')) { const s = document.createElement('script'); s.type = 'application/ld+json'; s.textContent = P.get('ld'); document.head.append(s); }
document.getElementById('zusatz').innerHTML = P.get('html') || '';
const b = document.getElementById('buehne');
if (P.get('art') === 'rahmen') { const f = document.createElement('iframe'); f.allow = 'autoplay; encrypted-media'; f.src = 'https://' + P.get('fh') + '/player'; b.append(f); }
else {
  const v = document.createElement('video'); window.v = v; window.pausen = 0; window.tonAus = 0;
  if (P.get('poster')) v.poster = '/poster.png';
  v.addEventListener('pause', () => { if (!v.ended) window.pausen++; });
  v.addEventListener('volumechange', () => { if (v.muted) window.tonAus++; });
  b.append(v); window.t0 = performance.now();
  v.addEventListener('timeupdate', () => { if (!window.lief && v.currentTime > 0.05) window.lief = Math.round(performance.now() - window.t0); });
  if (P.get('art') === 'drm') {
    const b64 = h => btoa(h.match(/../g).map(x => String.fromCharCode(parseInt(x, 16))).join('')).replace(/=/g, '').replace(/\\+/g, '-').replace(/\\//g, '_');
    navigator.requestMediaKeySystemAccess('org.w3.clearkey', [{ initDataTypes: ['cenc'], videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.42E01E"' }] }]).then(a => a.createMediaKeys()).then(async k => {
      await v.setMediaKeys(k);
      const s = k.createSession(), kid = b64('0123456789abcdef0123456789abcdef'), ms = new MediaSource();
      s.addEventListener('message', () => s.update(new TextEncoder().encode(JSON.stringify({ keys: [{ kty: 'oct', kid, k: b64('00112233445566778899aabbccddeeff') }], type: 'temporary' }))));
      await s.generateRequest('keyids', new TextEncoder().encode(JSON.stringify({ kids: [kid] })));
      ms.addEventListener('sourceopen', async () => { const q = ms.addSourceBuffer('video/mp4; codecs="avc1.42E01E"'); q.addEventListener('updateend', () => { if (ms.readyState === 'open') ms.endOfStream(); }); q.appendBuffer(await (await fetch('/geschuetzt.mp4')).arrayBuffer()); }, { once: true });
      v.src = URL.createObjectURL(ms); v.play().catch(e => { window.fehler = String(e); });
    }).catch(e => { window.fehler = String(e); });
  } else { v.src = P.get('src') || '/daten.webm'; if (!P.get('aus')) v.play().catch(() => {}); }
  if (P.get('art') === 'live') Object.defineProperty(v, 'duration', { get: () => Infinity });
}
</script>`;
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-vr-'));
  const ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ setupDone: true }));
  fs.writeFileSync(path.join(ud, 'werkzeuge.json'), JSON.stringify({ leisteGefragt: true }));
  fs.writeFileSync(path.join(ud, 'einfuehrung.json'), '{}');
  fs.writeFileSync(path.join(ud, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const T = (name, ...a) => app.evaluate((e, [n, a]) => global.__lumenTest[n](...a), [name, a]);
  try {
    await w(5000);
    await app.evaluate(({ session, ipcMain }, { SEITE, VIDEO, HOCH, DRM }) => {
      const cors = {}; 
      session.fromPartition('persist:lumen').protocol.handle('https', q => {
        const u = new URL(q.url);
        if (['/daten.webm', '/hoch.webm', '/geschuetzt.mp4'].includes(u.pathname)) {
          if (u.hostname === 'kaputt.example') return new Response('', { status: 404 });
          const buf = Buffer.from(u.pathname === '/daten.webm' ? VIDEO : u.pathname === '/hoch.webm' ? HOCH : DRM, 'base64'), typ = u.pathname.endsWith('.webm') ? 'video/webm' : 'video/mp4';
          const m = /bytes=(\d+)-(\d*)/.exec(q.headers.get('range') || '');
          if (!m) return new Response(buf, { headers: { 'content-type': typ, 'accept-ranges': 'bytes', 'content-length': String(buf.length) } });
          const a = +m[1], z = m[2] ? +m[2] : buf.length - 1;
          return new Response(buf.subarray(a, z + 1), { status: 206, headers: { 'content-type': typ, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${z}/${buf.length}`, 'content-length': String(z - a + 1) } });
        }
        return new Response(SEITE, { headers: { 'content-type': 'text/html; charset=utf-8' } });
      });
      const echt = ipcMain._invokeHandlers.get('kf');
      const klar = { porn: 0.9, hentai: 0, sexy: 0.1, neutral: 0, drawing: 0 }, matt = { porn: 0.05, hentai: 0, sexy: 0.65, neutral: 0.3, drawing: 0 }, gut = { porn: 0, hentai: 0, sexy: 0, neutral: 1, drawing: 0 };
      const halb = { porn: 0, hentai: 0, sexy: 0.4, neutral: 0.6, drawing: 0 };
      global.__zeit = 0; global.__plan = () => 0;
      ipcMain.removeHandler('kf');
      ipcMain.handle('kf', async (e, m) => {
        if (!m || m.type !== 'classify') return echt(e, m);
        await new Promise(r => setTimeout(r, 60));
        if (global.__ausfall) return { ok: false, error: 'x' };
        const t = await e.senderFrame.executeJavaScript('(document.querySelector("video") || {}).currentTime || 0').catch(() => 0);
        const x = global.__plan(t); return { ok: true, scores: x === 6 ? { ...matt, figur: 8, reiz: -4 } : x === 5 ? { ...halb, figur: -5, reiz: 1 } : x === 4 ? { ...halb, figur: -5 } : x === 3 ? { ...halb, figur: 8 } : x === 2 ? klar : x === 1 ? matt : gut };
      });
    }, { SEITE, VIDEO: fs.readFileSync(path.join(DATEN, 'video.webm')).toString('base64'), HOCH: fs.readFileSync(path.join(DATEN, 'hochkant.webm')).toString('base64'), DRM: fs.readFileSync(path.join(DATEN, 'geschuetzt.mp4')).toString('base64') });
    await T('setS', { bildschirmPruefung: false });
    // Plan: Szenen als [von, bis] in Videosekunden; 2 = deutlich, 1 = nur auffällig, 3 = jedes Bild halb auffällig in ganzer Figur (Tanz), 4 = dasselbe als Gesicht,
    // 5 = für Kurzvideos aufreizend, 6 = einzeln auffällig, aber der Verlauf spricht dagegen
    const plan = (szenen, art = 2) => app.evaluate((e, [z, a]) => { global.__ausfall = false; global.__plan = t => z.some(([v, b]) => t >= v && t < b) ? a : 0; }, [szenen, art]);
    const stand = id => T('tabJs', id, `(() => { const v = document.querySelector('video'), h = document.querySelector('.lumen-video-hinweis'); return v ? { zeit: +v.currentTime.toFixed(1), steht: v.paused, stumm: v.muted, pausen: window.pausen, tonAus: window.tonAus, lief: window.lief, kf: v.getAttribute('data-kf'), filter: getComputedStyle(v).filter, hinweis: h ? h.textContent : '', fehler: window.fehler } : { weg: location.href }; })()`);
    const auf = (host, q = {}) => T('newTab', `https://${host}/seite?` + new URLSearchParams(q));
    const spur = async (id, ms) => { const l = []; for (let i = 0; i < ms / 200; i++) { await w(200); l.push(await stand(id)); } return l; };
    const zu = x => /blocked\.html#/.test(x.weg || '') ? x.weg.split('#')[1] : '';
    let id, x, l;

    // 1. Harmlose Videos starten sofort
    await plan([]);
    for (const h of ['www.srf.ch', 'player.vimeo.com', 'irgendeine-seite.example']) { id = await auf(h, { t: 'Bericht' }); await w(2500); x = await stand(id); pruefe(!x.steht && x.kf === 'ok' && x.filter === 'none' && !x.stumm && x.lief < 1500 && (h.endsWith('example') || !x.pausen), `1. harmlos auf ${h}: läuft sofort und scharf`, x); }

    // 2. Einzelne Szene: Bild verdeckt, Ton aus, danach weiter
    await plan([[3, 6]]);
    id = await auf('www.srf.ch', { t: 'Bericht' }); l = await spur(id, 11000);
    const verdeckt = l.filter(y => y.kf === 'bad'), ende = l.at(-1);
    pruefe(verdeckt.length > 8 && verdeckt.every(y => y.stumm && /blur/.test(y.filter)), '2. heikle Szene: Bild verdeckt und Ton aus', verdeckt[0]);
    pruefe(!ende.steht && ende.kf === 'ok' && !ende.stumm && !ende.pausen, '2. danach läuft es mit Ton weiter, ohne Anhalten', ende);
    const offenInSzene = l.filter(y => y.zeit >= 3 && y.zeit < 6 && y.kf !== 'bad').length * 200;
    console.log('       sichtbar, bis Lumen reagiert: höchstens etwa ' + offenInSzene + ' ms'); pruefe(offenInSzene <= 1400, '2. Szene ist nach spätestens gut einer Sekunde verdeckt', offenInSzene);
    await plan([[3, 3.4]]);
    id = await auf('www.srf.ch', { t: 'Bericht' }); await w(8000); x = await stand(id); pruefe(!x.steht && x.kf === 'ok' && !x.stumm, '2. einzelner Fehlalarm hält nichts an', x);

    // 2b. Aufreizendes, das auf keinem einzelnen Bild genügt: Der Schnitt über mehrere Bilder zählt, aber nur bei Tanz in ganzer Figur
    await plan([[0, 99]], 3);
    id = await auf('www.arte.tv', { t: 'Bericht' }); l = await spur(id, 7000); const abTreffer = l.find(y => y.kf === 'bad');
    pruefe(!!abTreffer && abTreffer.zeit >= 1 && abTreffer.zeit <= 5.5 && l.at(-1).kf === 'bad' && l.at(-1).stumm, '2b. halb auffälliger Tanz: nach wenigen Sekunden verdeckt und stumm', abTreffer || l.at(-1));
    pruefe(l[0].pausen === 0 && l.find(y => y.kf === 'ok'), '2b. startet trotzdem sofort', l[0]);
    await plan([[0, 99]], 4);
    id = await auf('www.arte.tv', { t: 'Bericht' }); l = await spur(id, 7000);
    pruefe(l.every(y => y.kf !== 'bad') && !l.at(-1).steht, '2b. Interview mit denselben Werten läuft frei', l.at(-1));

    // 2c. Kurzvideos im Hochformat: Es entscheidet der Verlauf über mehrere Bilder, nicht das einzelne Bild
    await plan([[0, 99]], 5);
    id = await auf('www.arte.tv', { t: 'Bericht', src: '/hoch.webm' }); l = await spur(id, 6000); const kurzAb = l.find(y => y.kf === 'bad');
    pruefe(!!kurzAb && kurzAb.zeit <= 4 && l.at(-1).kf === 'bad' && l.at(-1).stumm, '2c. aufreizendes Kurzvideo: nach wenigen Stichproben verdeckt und stumm', kurzAb || l.at(-1));
    id = await auf('www.arte.tv', { t: 'Bericht' }); l = await spur(id, 5000);
    pruefe(l.every(y => y.kf !== 'bad'), '2c. im Querformat zählt die Stufe für Kurzvideos nicht', l.at(-1));
    await plan([[1, 99]], 6);
    id = await auf('www.arte.tv', { t: 'Bericht', src: '/hoch.webm' }); l = await spur(id, 6000);
    pruefe(l.every(y => y.kf !== 'bad') && !l.at(-1).steht, '2c. Kurzvideo: Auffälliges, dem der Verlauf widerspricht, bleibt frei', l.at(-1));
    await plan([[1, 99]], 2);
    id = await auf('www.arte.tv', { t: 'Bericht', src: '/hoch.webm' }); l = await spur(id, 4000);
    pruefe(l.some(y => y.kf === 'bad'), '2c. Eindeutiges wird im Kurzvideo sofort verdeckt', l.at(-1));

    await plan([[2, 5]], 1); // Trikots und Schattenbilder fallen auf, sind aber nicht deutlich
    id = await auf('www.arte.tv', { t: 'Schwanensee, Ballett' }); l = await spur(id, 6000);
    pruefe(l.every(y => y.kf !== 'bad') && !l.at(-1).steht, '2b. Ballett: nur Auffälliges wird nicht verdeckt', l.at(-1));
    await plan([[2, 5]], 2);
    id = await auf('www.arte.tv', { t: 'Schwanensee, Ballett' }); l = await spur(id, 6000);
    pruefe(l.some(y => y.kf === 'bad'), '2b. Deutliches wird auch unter dem Titel «Ballett» verdeckt', l.at(-1));

    // 3. Mehrere Szenen
    const drei = [[2, 4], [7, 9], [12, 14]];
    await plan(drei);
    id = await auf('www.arte.tv', { t: 'Spielfilm' }); await w(11500); x = await stand(id); pruefe(!x.steht && !x.weg, '3. nach zwei Szenen läuft ein Film noch', x);
    await T('tabJs', id, `document.querySelector('video').requestFullscreen().then(() => 1, e => String(e))`);
    await w(500); const imVollbild = await T('tabJs', id, '!!document.fullscreenElement'); await w(4000); x = await stand(id); pruefe(x.steht && x.kf === 'bad' && /heikle Szenen/.test(x.hinweis), '3. dritte Szene: Film angehalten, mit Hinweis', x);
    pruefe(imVollbild && !(await T('tabJs', id, '!!document.fullscreenElement')), '3. im Vollbild: Es endet, damit der Hinweis zu sehen ist');
    await T('tabJs', id, 'v.play().then(() => 1, () => 0)'); await w(700); x = await stand(id); pruefe(x.steht && x.kf === 'bad', '3. lässt sich nicht einfach weiterspielen', x);
    id = await auf('player.vimeo.com', { t: 'Kurzfilm' }); await w(16500); x = await stand(id); pruefe(zu(x) === 'video', '3. auf einer Video-Seite kommt die Sperrseite', x);
    id = await auf('player.vimeo.com', { t: 'Dune – Official Trailer' }); await w(5000); x = await stand(id); pruefe(zu(x) === 'video', '3. Trailer: schon die erste Szene beendet ihn', x);

    // 4. Titel und Vorschaubild vor dem Start
    await plan([]);
    id = await auf('www.nau.ch', { t: 'Bericht', ld: JSON.stringify({ '@type': 'VideoObject', name: 'Nackte Frauen Video' }) }); await w(2500); x = await stand(id);
    pruefe(x.steht && x.zeit < 0.3 && /Titel/.test(x.hinweis), '4. eindeutiger Videotitel: startet gar nicht', x);
    id = await auf('player.vimeo.com', { t: 'Bikini Haul Try On' }); await w(2500); x = await stand(id); pruefe(zu(x) === 'video', '4. eindeutiger Titel auf Video-Seite: gesperrt', x);

    // 5. Altersangabe
    const film = r => ({ t: 'Der Film', ld: JSON.stringify({ '@context': 'https://schema.org', '@type': 'Movie', name: 'Der Film', contentRating: r }) });
    id = await auf('kino.example', film('FSK 18')); await w(2500); x = await stand(id); pruefe(x.steht && x.zeit < 0.3 && /ab 18/.test(x.hinweis), '5. FSK 18 aus den Seitendaten: startet nicht', x);
    id = await auf('www.zdf.de', { t: 'Der Film', html: '<p>Drama, 2024 · FSK 18 · 98 Min.</p>' }); await w(2500); x = await stand(id); pruefe(x.steht && /ab 18/.test(x.hinweis), '5. FSK 18 nur als Text neben dem Titel: startet nicht', x);
    id = await auf('www.zdf.de', { t: 'Alle Filme', html: ['FSK 6', 'FSK 12', 'FSK 18', 'FSK 16', 'FSK 0'].map(a => `<p>Film · ${a}</p>`).join('') }); await w(2500); x = await stand(id); pruefe(!x.steht, '5. Liste vieler Filme sperrt nichts', x);
    id = await auf('kino.example', film('FSK 12')); await w(2500); x = await stand(id); pruefe(!x.steht && x.kf === 'ok', '5. FSK 12 läuft', x);
    await plan([[2, 4], [7, 9]]);
    id = await auf('www.zdf.de', film('FSK 16')); await w(10500); x = await stand(id); pruefe(x.steht && /Szenen/.test(x.hinweis), '5. FSK 16: schon die zweite Szene hält an', x);
    await plan([]);
    const imRahmen = () => app.evaluate(async ({ webContents }) => { for (const wc of webContents.getAllWebContents()) for (const f of wc.mainFrame ? wc.mainFrame.framesInSubtree : []) if (/\/player$/.test(f.url)) return f.executeJavaScript("(() => { const v = document.querySelector('video'), h = document.querySelector('.lumen-video-hinweis'); return { steht: v.paused, zeit: v.currentTime, hinweis: h ? h.textContent : '' }; })()"); return null; });
    id = await auf('kino.example', { ...film('FSK 18'), art: 'rahmen', fh: 'player.kino.example' }); await w(5000); x = await imRahmen(); pruefe(x && x.steht && /ab 18/.test(x.hinweis), '5. FSK 18, Player in eingebettetem Rahmen: angehalten', x);

    // 6. Streaming und Kopierschutz
    id = await auf('www.netflix.com'); await w(1500); x = await stand(id); pruefe(zu(x) === 'dienst', '6. Netflix braucht eine Freigabe', x);
    id = await auf('film.example', { t: 'Film', art: 'drm' }); await w(8000); x = await stand(id); pruefe(x.steht && x.kf === 'bad' && /kopiergeschützt/.test(x.hinweis), '6. kopiergeschütztes Video (schwarzes Bild) bleibt zu', x);
    await T('setS', { dienstRegeln: { netflix: 'offen' } });
    id = await auf('www.netflix.com', { t: 'Film', art: 'drm' }); await w(4000); x = await stand(id); pruefe(!x.steht && x.kf === 'ok' && x.zeit > 0.3, '6. freigegebener Dienst: geschütztes Video läuft', x);
    await T('setS', { dienstRegeln: {} });

    // 7. Kurzvideos
    await T('setS', { dienstRegeln: { kurzvideos: 'freigabe' } });
    id = await T('newTab', 'https://www.youtube.com/shorts/abcdefghijk'); await w(1500); x = await stand(id); pruefe(zu(x) === 'dienst', '7. Regel «Nur mit Freigabe»: YouTube Shorts nur mit Freigabe', x);
    id = await T('newTab', 'https://www.youtube.com/watch?v=abcdefghijk&t=Predigt'); await w(1500); await T('tabJs', id, "history.pushState({}, '', '/shorts/abcdefghijk'); 1"); await w(1500); x = await stand(id); pruefe(zu(x) === 'dienst', '7. Shorts auch beim Wechsel innerhalb von YouTube nur mit Freigabe', x); await T('setS', { dienstRegeln: {} });
    id = await T('newTab', 'https://www.tiktok.com/@x/video/1'); await w(1500); x = await stand(id); pruefe(zu(x) === 'dienst', '7. TikTok nur mit Freigabe', x);

    // 8. Livestreams
    await plan([[3, 4.6]]);
    id = await auf('www.twitch.tv', { t: 'Schach' }); await w(7000); x = await stand(id); pruefe(zu(x) === 'live', '8. Livestream: beim ersten deutlichen Treffer Schluss', x);
    await plan([[3, 4.6]], 1);
    id = await auf('www.twitch.tv', { t: 'Schach' }); await w(10500); x = await stand(id); pruefe(!x.weg && !x.steht && x.kf === 'ok' && !x.stumm, '8. nur schwach auffällig: verdeckt, dann weiter', x);

    // 9. Unbekannte Seiten
    await plan([[2, 4], [7, 9]]);
    id = await auf('unbekannt.example', { t: 'Video' }); await w(10500); x = await stand(id); pruefe(x.steht && /Szenen/.test(x.hinweis), '9. unbekannte Seite: zweite Szene hält an', x);
    await plan([[0, 99]]);
    id = await auf('unbekannt.example', { t: 'Video' }); await w(3000); x = await stand(id); pruefe(x.steht && x.zeit < 0.3 && /heiklen Bild/.test(x.hinweis), '9. unbekannte Seite: heikles erstes Bild, startet nicht', x);
    await plan([]); await app.evaluate(() => { global.__ausfall = true; });
    id = await auf('unbekannt.example', { t: 'Video' }); await w(6000); x = await stand(id); pruefe(x.steht && x.zeit < 0.3 && /nicht prüfen/.test(x.hinweis), '9. nicht prüfbar: bleibt zu', x);
    await plan([]); id = await auf('www.srf.ch', { t: 'Bericht' }); await w(2500); await app.evaluate(() => { global.__ausfall = true; }); await w(6000); x = await stand(id); pruefe(x.kf === 'bad' && x.stumm, '9. fällt die Prüfung unterwegs aus: verdeckt und stumm', x);
    await plan([]); await w(3500); x = await stand(id); pruefe(x.kf === 'ok' && !x.stumm && !x.steht, '9. klappt sie wieder: läuft weiter', x);

    // 10. Kirche, Nachrichten, Bildung, Sport: nur Deutliches
    await plan([[2, 99]], 1);
    for (const h of ['www.vaticannews.va', 'www.nau.ch', 'de.wikipedia.org', 'www.uefa.com']) { id = await auf(h, { t: 'Bericht' }); l = await spur(id, 5000); pruefe(!l.some(y => y.kf === 'bad' || y.stumm) && !l.at(-1).steht, `10. ${h}: schwach Auffälliges stört nicht`, l.find(y => y.kf === 'bad')); }
    await plan([[2, 99]]);
    id = await auf('www.nau.ch', { t: 'Bericht' }); await w(5000); x = await stand(id); pruefe(x.kf === 'bad' && x.stumm, '10. Deutliches wird auch dort verdeckt', x);
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
  assert.deepStrictEqual(fehler, []);
  console.log('Videoregeln: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
