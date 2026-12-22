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
        if (u.hostname !== 'www.youtube.com') return new Response('', { status: 404 });
        if (u.pathname === '/daten.webm') return new Response(Buffer.from(VIDEO, 'base64'), { headers: { 'content-type': 'video/webm' } });
        return new Response(SEITE, { headers: { 'content-type': 'text/html; charset=utf-8' } });
      });
      // Urteil der Bild-KI vorgeben (Rest läuft echt): global.__urteil(n) -> auffällig? · global.__dauer = Rechenzeit
      const echt = ipcMain._invokeHandlers.get('kf');
      global.__n = 0; global.__dauer = 300; global.__urteil = () => false;
      ipcMain.removeHandler('kf');
      ipcMain.handle('kf', async (e, m) => {
        if (!m || m.type !== 'classify') return echt(e, m);
        const n = global.__n++; await new Promise(r => setTimeout(r, global.__dauer));
        const b = global.__urteil(n);
        if (b === 'aus') return { ok: false, error: 'timeout' };
        return { ok: true, scores: b ? { porn: 0.9, hentai: 0, sexy: 0.1, neutral: 0, drawing: 0 } : { porn: 0, hentai: 0, sexy: 0, neutral: 1, drawing: 0 } };
      });
    }, { SEITE, VIDEO });
    await T('setS', { bildschirmPruefung: false });
    const urteil = (f, dauer = 300) => app.evaluate((e, [f, d]) => { global.__n = 0; global.__dauer = d; global.__urteil = eval(f); }, [f, dauer]);
    const stand = id => T('tabJs', id, `(() => { const v = document.querySelector('video'); return v ? { zeit: v.currentTime, steht: v.paused, pausen: window.pausen, lief: Math.round(window.lief), kf: v.getAttribute('data-kf'), filter: getComputedStyle(v).filter } : { weg: location.href }; })()`);
    const auf = (q = '') => T('newTab', 'https://www.youtube.com/watch?v=abcdefghijk' + q);

    await urteil('() => false');
    let id = await auf(); await w(4000); let x = await stand(id);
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
    id = await auf(); await w(5500); x = await stand(id);
    pruefe(x.weg || (x.kf === 'bad' && /blur/.test(x.filter)), 'auffällige Bilder bleiben verwischt ' + JSON.stringify(x));
    pruefe(x.steht && x.zeit > 0, 'von Anfang an nur Auffälliges: hält an ' + JSON.stringify(x));
    await urteil('() => false'); await T('tabJs', id, 'document.querySelector("video").play().then(() => 1, () => 0)'); await w(3500); x = await stand(id);
    pruefe(!x.steht && x.kf === 'ok', 'erneut abspielen prüft frisch und läuft ' + JSON.stringify(x));
    await urteil('() => true');
    id = await auf('&t=' + encodeURIComponent('Musikvideo (Official Music Video)')); await w(4000); x = await stand(id);
    pruefe(/blocked/.test(x.weg || ''), 'Musikvideo mit auffälligem Bild wird gesperrt ' + JSON.stringify(x));
    await urteil('() => false');
    id = await auf('&t=' + encodeURIComponent('Bikini Haul Try On')); await w(3500); x = await stand(id);
    pruefe(/blocked/.test(x.weg || ''), 'unpassender Titel wird gesperrt ' + JSON.stringify(x));
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
  assert.deepStrictEqual(fehler, []);
  console.log('YouTube startet sofort: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
