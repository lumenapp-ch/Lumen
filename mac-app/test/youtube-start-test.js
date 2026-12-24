// YouTube-Videos starten sofort (22.12.): Lumen darf ein Video nie selbst anhalten, nur weil es noch nicht geprüft ist.
// Der Schutz bleibt: Das Bild ist unscharf, bis Lumen es geprüft hat; Auffälliges wird verwischt oder gesperrt.
// Eine nachgebaute YouTube-Seite (eigener Player mit MediaSource, wie YouTube) läuft in der echten App, ohne Internet.
// Unter Linux: xvfb-run -a node test/youtube-start-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..');
const VIDEO = fs.readFileSync(path.join(__dirname, 'daten', 'video.webm')).toString('base64');

// Player wie bei YouTube: startet von selbst, Daten kommen über MediaSource; angehalten lädt er nichts nach.
const SEITE = `<!doctype html><title>YouTube</title><style>video{width:640px;height:360px}</style>
<ytd-watch-metadata><h1></h1><ytd-channel-name><a>Kanal</a></ytd-channel-name><div id="description-inline-expander"></div></ytd-watch-metadata>
<div id="movie_player" class="html5-video-player"><video></video></div><script>
const v = document.querySelector('video'), P = new URLSearchParams(location.search);
window.pausen = 0; v.addEventListener('pause', () => { if (!v.ended) window.pausen++; });
window.starten = (id, titel, warten) => {
  document.title = titel + ' - YouTube'; document.querySelector('h1').textContent = titel;
  window.pausen = 0; window.t0 = performance.now(); window.lief = 0;
  const ms = new MediaSource(); v.src = URL.createObjectURL(ms);
  ms.addEventListener('sourceopen', async () => {
    const sb = ms.addSourceBuffer('video/webm; codecs="vp8"');
    const d = await (await fetch('/daten.webm')).arrayBuffer();
    for (let rest = warten; rest > 0; rest -= 100) { await new Promise(r => setTimeout(r, 100)); while (v.paused) await new Promise(r => setTimeout(r, 100)); }
    sb.appendBuffer(d); sb.onupdateend = () => { if (ms.readyState === 'open') ms.endOfStream(); };
  });
  v.play().catch(() => {});
};
v.addEventListener('timeupdate', () => { if (!window.lief && v.currentTime > 0.2) window.lief = performance.now() - window.t0; });
if (P.get('kat')) { // YouTubes eigene Angaben zum Video, wie sie der echte Player liefert
  const id = P.get('v') || location.pathname.split('/').pop();
  const da = performance.now() + (+P.get('spaet') || 0); // Angaben kommen erst nach dieser Zeit
  document.getElementById('movie_player').getPlayerResponse = () => performance.now() < da ? null : ({ videoDetails: { videoId: id, title: P.get('t'), author: P.get('k') || 'Kanal', shortDescription: '' }, microformat: { playerMicroformatRenderer: { category: P.get('kat') } } });
}
starten(P.get('v'), P.get('t') || 'Predigt zum Advent', +P.get('w') || 0);
</script>`;

(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-yt-'));
  const ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ setupDone: true }));
  fs.writeFileSync(path.join(ud, 'werkzeuge.json'), JSON.stringify({ leisteGefragt: true }));
  fs.writeFileSync(path.join(ud, 'einfuehrung.json'), '{}');
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const T = (name, ...a) => app.evaluate((e, [n, a]) => global.__lumenTest[n](...a), [name, a]);
  const fehler = [];
  const pruefe = (ok, was) => { console.log((ok ? 'ok     ' : 'FEHLER ') + was); if (!ok) fehler.push(was); };
  try {
    await w(6000);
    await app.evaluate(({ session, ipcMain }, { SEITE, VIDEO }) => {
      session.fromPartition('persist:lumen').protocol.handle('https', q => {
        const u = new URL(q.url);
        if (u.hostname === 'nachrichten.example') return new Response('<!doctype html><title>Nachrichten</title><h1>Bericht</h1><iframe width="640" height="360" allow="autoplay" src="https://www.youtube-nocookie.com/embed/abcdefghijk?' + u.searchParams.get('q') + '"></iframe>', { headers: { 'content-type': 'text/html; charset=utf-8' } });
        if (u.hostname === 'player.vimeo.com' && u.pathname !== '/daten.webm') return new Response(SEITE, { headers: { 'content-type': 'text/html; charset=utf-8' } });
        if (!['www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com'].includes(u.hostname)) return new Response('', { status: 404 });
        if (u.pathname === '/daten.webm') return new Response(Buffer.from(VIDEO, 'base64'), { headers: { 'content-type': 'video/webm' } });
        return new Response(SEITE, { headers: { 'content-type': 'text/html; charset=utf-8' } });
      });
      // Urteil der Bild-KI vorgeben (Rest läuft echt): global.__urteil(n) -> auffällig? · global.__dauer = Rechenzeit
      const echt = ipcMain._invokeHandlers.get('kf');
      global.__n = 0; global.__dauer = 300; global.__urteil = () => false;
      ipcMain.removeHandler('kf');
      ipcMain.handle('kf', async (e, m) => {
        if (!m || m.type !== 'classify') return echt(e, m);
        // Eine Bildprüfung der vorigen Seite kann noch unterwegs sein: Sie zählt nicht mit, sonst verschiebt sich das vorgegebene Urteil
        let von = null; try { von = new URL(e.senderFrame.url).searchParams.get('lauf'); } catch {}
        if (von && von !== String(global.__lauf)) return { ok: true, scores: { porn: 0, hentai: 0, sexy: 0, neutral: 1, drawing: 0 } };
        const n = global.__n++; await new Promise(r => setTimeout(r, global.__dauer));
        const b = global.__urteil(n);
        if (b === 'aus') return { ok: false, error: 'timeout' };
        return { ok: true, scores: b ? { porn: 0.9, hentai: 0, sexy: 0.1, neutral: 0, drawing: 0 } : { porn: 0, hentai: 0, sexy: 0, neutral: 1, drawing: 0 } };
      });
    }, { SEITE, VIDEO });
    await T('setS', { bildschirmPruefung: false });
    const urteil = (f, dauer = 300) => app.evaluate((e, [f, d]) => { global.__n = 0; global.__dauer = d; global.__urteil = eval(f); }, [f, dauer]);
    const stand = id => T('tabJs', id, `(() => { const v = document.querySelector('video'); return v ? { zeit: v.currentTime, steht: v.paused, pausen: window.pausen, lief: Math.round(window.lief), kf: v.getAttribute('data-kf'), filter: getComputedStyle(v).filter } : { weg: location.href }; })()`);
    let lauf = 0;
    const auf = async (q = '') => { await app.evaluate((e, l) => { global.__lauf = l; }, ++lauf); return T('newTab', 'https://www.youtube.com/watch?v=abcdefghijk&lauf=' + lauf + q); };

    await urteil('() => false');
    let id = await auf(); await w(4000); let x = await stand(id);
    // Der allererste Aufbau nach dem Programmstart dauert auf einem belegten Rechner auch mal länger: dann zählt der zweite, mit derselben Grenze
    if (x.lief >= 1500) { console.log('erster Start langsam (' + x.lief + ' ms), nochmals'); id = await auf('&n=2'); await w(4000); x = await stand(id); }
    pruefe(!x.steht && x.pausen === 0 && x.lief && x.lief < 1500, 'startet sofort und ohne Anhalten ' + JSON.stringify(x));
    pruefe(x.kf === 'ok' && x.filter === 'none', 'nach der Prüfung scharf');

    id = await auf('&w=3000'); await w(6000); x = await stand(id);
    pruefe(!x.steht && x.pausen === 0 && x.zeit > 0.2, 'langsam geladenes (langes) Video startet von selbst ' + JSON.stringify(x));

    await urteil('n => n < 1');
    id = await auf(); await w(5500); x = await stand(id);
    pruefe(!x.steht && x.zeit > 0.2 && x.kf === 'ok', 'ein einzelner Fehlalarm am Anfang hält das Video nicht für immer an ' + JSON.stringify(x));

    await urteil('() => "aus"', 100);
    id = await auf(); await w(1500); await urteil('() => false'); await w(4000); x = await stand(id);
    pruefe(!x.steht && x.zeit > 0.2 && x.kf === 'ok', 'Bild-KI erst nicht bereit: läuft trotzdem, danach scharf ' + JSON.stringify(x));

    // Nächstes Video in derselben Seite (YouTube lädt nicht neu)
    await T('tabJs', id, `history.pushState({}, '', '/watch?v=zweitesvid0'); starten('zweitesvid0', 'Rosenkranz', 1500); document.dispatchEvent(new Event('yt-navigate-finish')); 1`);
    await w(4500); x = await stand(id);
    pruefe(!x.steht && x.pausen === 0 && x.zeit > 0.2, 'nächstes Video startet ebenso ' + JSON.stringify(x));

    // Schutz: ungeprüft und auffällig nie scharf zu sehen
    await urteil('() => false', 2500);
    id = await auf(); await w(1800); x = await stand(id);
    pruefe(x.kf !== 'ok' && /blur/.test(x.filter), 'bis zur Prüfung unscharf ' + JSON.stringify(x));
    await urteil('() => true');
    id = await auf(); await w(7500); x = await stand(id);
    pruefe(x.weg || (x.kf === 'bad' && /blur/.test(x.filter)), 'auffällige Bilder bleiben verwischt ' + JSON.stringify(x));
    pruefe(x.steht && x.zeit > 0, 'von Anfang an nur Auffälliges: hält an ' + JSON.stringify(x));
    await urteil('() => false'); await T('tabJs', id, 'document.querySelector("video").play().then(() => 1, () => 0)'); await w(3500); x = await stand(id);
    pruefe(!x.steht && x.kf === 'ok', 'erneut abspielen prüft frisch und läuft ' + JSON.stringify(x));
    await urteil('() => true');
    // Ohne YouTubes Angaben wartet Lumen bis zu 2,5 s, dazu kommt die Rechenzeit: gesperrt nach rund 3,5 s, auf langsamen Rechnern später.
    // Darum zählt nicht ein fester Zeitpunkt, sondern: höchstens 8 s, und bis dahin ist das Bild nie scharf.
    id = await auf('&t=' + encodeURIComponent('Musikvideo (Official Music Video)'));
    let offen = 0;
    for (const t = Date.now(); Date.now() - t < 8000; await w(50)) { x = await stand(id); if (x.weg) break; if (x.filter === 'none') offen++; }
    pruefe(/blocked/.test(x.weg || '') && !offen, 'Musikvideo mit auffälligem Bild wird gesperrt und ist vorher nie scharf ' + JSON.stringify({ ...x, offen }));
    await urteil('() => false');
    id = await auf('&t=' + encodeURIComponent('Bikini Haul Try On')); await w(3500); x = await stand(id);
    pruefe(/blocked/.test(x.weg || ''), 'unpassender Titel wird gesperrt ' + JSON.stringify(x));

    // Kirchliche Videos: Fehlalarme der Bild-KI verdecken nichts, Anhaltendes schon (22.12.)
    const spur = async (id, ms) => { const l = []; for (let i = 0; i < ms / 300; i++) { await w(300); const y = await stand(id); l.push(y.weg ? 'weg' : y.kf); } return l; };
    const sacres = '&k=' + encodeURIComponent('Fraternité Saint-Pie X') + '&kat=Nonprofits&t=' + encodeURIComponent('Des sacres pour les âmes');
    await urteil('() => Date.now() % 3000 < 700', 60); // ein Bild auffällig (Ganzes und Mitte), das nächste wieder nicht
    id = await auf(sacres); await w(1800); let l = await spur(id, 6000);
    pruefe(l.every(k => k === 'ok'), 'kirchliches Video: einzelne Fehlalarme verdecken nichts ' + l.join());
    // Laden, Starten und Springen prüfen dasselbe Bild mehrmals kurz hintereinander: zählt als ein Treffer
    await urteil('() => (global.__erst ??= Date.now(), Date.now() - global.__erst < 600)', 60);
    id = await auf(sacres); await w(300); l = await spur(id, 6000);
    pruefe(l.every(k => !k || k === 'ok') && l.at(-1) === 'ok', 'kirchliches Video: dasselbe Bild zählt nur einmal ' + l.join());
    // Angaben kommen spät, und bis dahin prüfen Laden und Starten mehrmals kurz hintereinander
    await urteil('() => (global.__erst2 ??= Date.now(), Date.now() - global.__erst2 < 1300)', 60);
    id = await auf(sacres + '&spaet=1200'); await w(300); l = await spur(id, 6000);
    pruefe(l.every(k => !k || k === 'ok') && l.at(-1) === 'ok', 'kirchliches Video: Angaben kommen spät ' + l.join());
    // Erstes Bild unauffällig, das nächste auffällig, noch bevor die Angaben da sind: höchstens kurz wieder unscharf, nicht verdeckt
    await urteil('() => (global.__erst3 ??= Date.now(), Date.now() - global.__erst3 > 60 && Date.now() - global.__erst3 < 1300)', 60);
    id = await auf(sacres + '&spaet=1200'); l = []; const scharf = [];
    for (let i = 0; i < 60; i++) { await w(100); const y = await stand(id); l.push(y.kf); if (y.kf !== 'ok' && y.filter === 'none') scharf.push(i); }
    pruefe(l.includes('ok') && !l.includes('bad') && l.at(-1) === 'ok' && !scharf.length, 'kirchliches Video: auffälliges zweites Bild vor den Angaben ' + l.map(k => k || '-').join() + ' ' + scharf);
    await urteil('n => n > 3', 60);
    id = await auf(sacres); await w(7000); x = await stand(id);
    pruefe(x.weg || (x.kf === 'bad' && /blur/.test(x.filter)), 'kirchliches Video: anhaltend Auffälliges wird verdeckt ' + JSON.stringify(x));
    await T('setS', { bildschirmPruefung: true });
    await urteil('() => false'); id = await auf(sacres); await w(2500);
    const bp = await T('bildschirm', id, { porn: 0.9, hentai: 0, sexy: 0, neutral: 0.1, drawing: 0 });
    pruefe(bp === 'video', 'Bildschirmprüfung verwischt keine YouTube-Videoseite ' + bp);
    await T('setS', { bildschirmPruefung: false });

    // Musikvideos ohne auffälligen Titel, eingebettete Videos, andere Anbieter (22.12.)
    const E = encodeURIComponent;
    await urteil('() => false');
    id = await auf('&kat=Music&k=shakiraVEVO&t=' + E('Waka Waka')); await w(3500); x = await stand(id);
    pruefe(/blocked/.test(x.weg || ''), 'Kanal aus den YouTube-Angaben erkannt und gesperrt ' + JSON.stringify(x));
    id = await auf('&kat=Music&t=' + E('Sommernacht')); await w(4000); x = await stand(id);
    pruefe(!x.steht && x.pausen === 0 && x.kf === 'ok', 'unauffälliges Musikvideo läuft ohne Anhalten ' + JSON.stringify(x));
    await urteil('n => n === 2', 60);
    id = await auf('&kat=Music&t=' + E('Sommernacht')); await w(6000); x = await stand(id);
    pruefe(!x.weg && !x.steht, 'Musikvideo: ein einzelner Treffer sperrt nicht ' + JSON.stringify(x));
    await urteil('n => n > 2', 60);
    id = await auf('&kat=Music&t=' + E('Sommernacht')); await w(8000); x = await stand(id);
    for (let i = 0; i < 24 && !/blocked/.test(x.weg || ''); i++) { await w(500); x = await stand(id); } // auf die Sperre warten: Ein langsamer Rechner braucht länger als 8 Sekunden
    pruefe(/blocked/.test(x.weg || ''), 'Musikvideo: wiederholte Treffer sperren ' + JSON.stringify(x));
    await urteil('() => false');
    const imRahmen = () => app.evaluate(async ({ webContents }) => { for (const wc of webContents.getAllWebContents()) for (const f of wc.mainFrame ? wc.mainFrame.framesInSubtree : []) if (/embed/.test(f.url)) return f.executeJavaScript("({ zu: !!document.getElementById('lumen-video-zu'), video: !!document.querySelector('video') })"); return null; });
    id = await T('newTab', 'https://nachrichten.example/?q=' + E('kat=Music&t=' + E('Predigt zum Advent'))); await w(4000); x = await imRahmen();
    pruefe(x && !x.zu && x.video, 'eingebettetes harmloses Video bleibt ' + JSON.stringify(x));
    await T('tabJs', id, `location.href = 'https://nachrichten.example/?q=' + encodeURIComponent('kat=Music&k=shakiraVEVO&t=Waka'); 1`); await w(4000); x = await imRahmen();
    pruefe(x && x.zu && !x.video, 'eingebettetes unpassendes Video: nur der Rahmen ist zu ' + JSON.stringify(x));
    id = await T('newTab', 'https://player.vimeo.com/video/1?t=' + E('Shakira live')); await w(4500); x = await stand(id);
    pruefe(/blocked/.test(x.weg || ''), 'Vimeo: unpassender Titel wird gesperrt ' + JSON.stringify(x));
    id = await T('newTab', 'https://player.vimeo.com/video/2?t=' + E('Predigt zum Advent')); await w(4500); x = await stand(id);
    pruefe(!x.weg && !x.steht, 'Vimeo: harmloses Video läuft ' + JSON.stringify(x));
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
  assert.deepStrictEqual(fehler, []);
  console.log('YouTube startet sofort: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
