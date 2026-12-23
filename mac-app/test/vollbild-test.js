// Video im Vollbild (22.12.): Das Bild füllt das ganze Fenster und bleibt ruhig stehen, auch wenn Lumen im Hintergrund etwas neu anordnet
// (Maus über einem Link, neue Nachricht, Seitenleiste). Vorher sprang die Seite dabei jedes Mal kurz auf die kleine Grösse und zurück.
// Eine nachgebaute YouTube-Seite läuft in der echten App, ohne Internet. Unter Linux: xvfb-run -a node test/vollbild-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..');
const SEITE = `<!doctype html><title>Predigt zum Advent - YouTube</title><style>body{margin:0}#movie_player{width:640px;height:360px;background:#123}#movie_player:fullscreen{width:100%;height:100%}</style>
<div id="movie_player" class="html5-video-player"><a id="titel" href="https://www.youtube.com/watch?v=abcdefghijk">Titel</a><button class="ytp-fullscreen-button">Vollbild</button></div>
<script>window.groessen = []; addEventListener('resize', () => groessen.push(innerWidth + 'x' + innerHeight));</script>`;

(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-voll-'));
  const ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ setupDone: true }));
  fs.writeFileSync(path.join(ud, 'werkzeuge.json'), JSON.stringify({ leisteGefragt: true }));
  fs.writeFileSync(path.join(ud, 'einfuehrung.json'), '{}');
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const T = (name, ...a) => app.evaluate((e, [n, a]) => global.__lumenTest[n](...a), [name, a]);
  const fehler = [];
  const pruefe = (ok, was) => { console.log((ok ? 'ok     ' : 'FEHLER ') + was); if (!ok) fehler.push(was); };
  try {
    for (let i = 0; i < 40 && !app.windows().some(x => /seitenleiste\.html/.test(x.url())); i++) await w(250);
    await w(8000); // Startanimation
    await app.evaluate(({ session }, SEITE) => session.fromPartition('persist:lumen').protocol.handle('https', () => new Response(SEITE, { headers: { 'content-type': 'text/html; charset=utf-8' } })), SEITE);
    await T('setS', { bildschirmPruefung: false });
    const id = await T('newTab', 'https://www.youtube.com/watch?v=abcdefghijk'); await w(1500);
    const ansicht = async i => (await T('tabsAnsicht')).find(t => t.id === i);
    const js = c => app.evaluate(({ webContents }, [c]) => webContents.getAllWebContents().find(x => /youtube\.com/.test(x.getURL())).executeJavaScript(c, true), [c]);
    const fenster = () => app.evaluate(({ BrowserWindow }) => { const x = BrowserWindow.getAllWindows().find(b => /browser\.html/.test(b.webContents.getURL())), [b, h] = x.getContentSize(); return { b, h, voll: x.isFullScreen() }; });
    const vorher = (await ansicht(id)).b;
    await js(`document.getElementById('movie_player').requestFullscreen().then(() => 1)`); await w(1200);
    let a = await ansicht(id), f = await fenster();
    pruefe(a.b.x === 0 && a.b.y === 0 && a.b.width === f.b && a.b.height === f.h, 'füllt das ganze Fenster ' + JSON.stringify([a.b, f]));

    // Neu anordnen, während das Video im Vollbild läuft
    await js('groessen.length = 0; 1');
    await app.evaluate(async ({ webContents }) => {
      const wc = webContents.getAllWebContents().find(x => /youtube\.com/.test(x.getURL()));
      for (let i = 0; i < 10; i++) { wc.emit('update-target-url', {}, i % 2 ? '' : 'https://www.youtube.com/watch?v=x' + i); await new Promise(r => setTimeout(r, 120)); }
    });
    await w(500);
    const gr = await js('groessen');
    pruefe(gr.length === 0, 'bleibt ruhig, wenn Lumen neu anordnet ' + JSON.stringify(gr));
    pruefe(await js('!!document.fullscreenElement'), 'bleibt im Vollbild');

    const leiste = app.windows().find(x => /browser\.html/.test(x.url())), zieh = () => leiste.evaluate(() => getComputedStyle(document.querySelector('header')).getPropertyValue('-webkit-app-region') || getComputedStyle(document.querySelector('header')).getPropertyValue('app-region'));
    pruefe(await zieh() === 'no-drag', 'verdeckte Leiste fängt keine Klicks oben im Video ab');

    await js('document.exitFullscreen().then(() => 1)'); await w(1200);
    pruefe(await zieh() === 'drag', 'danach lässt sich das Fenster wieder ziehen');
    a = await ansicht(id); f = await fenster();
    pruefe(a.b.x === vorher.x && a.b.y === vorher.y && a.b.width === f.b - vorher.x && a.b.height === f.h - vorher.y && !f.voll, 'danach wieder wie vorher ' + JSON.stringify([a.b, vorher, f]));

    // Anderer Tab: Vollbild endet, der neue Tab hat die Leiste
    await js(`document.getElementById('movie_player').requestFullscreen().then(() => 1)`); await w(1200);
    const neu = await T('newTab', 'lumen://app/start.html'); await w(1500);
    const n = await ansicht(neu); f = await fenster();
    pruefe(n.sichtbar && n.b.y > 0 && !f.voll && !(await js('!!document.fullscreenElement')), 'neuer Tab beendet das Vollbild ' + JSON.stringify([n, f]));

    // Bildschirmprüfung schlägt an: Vollbild endet, damit der Hinweis zu sehen ist. Nicht auf /watch: YouTube-Videoseiten lässt sie aus,
    // dort prüft der Videofilter jedes Bild selbst (test/youtube-start-test.js)
    await js(`history.pushState({}, '', '/@kanal'); 1`);
    await T('setS', { bildschirmPruefung: true, imageFilter: true, enabled: true }); await T('activate', id); await w(500);
    await js(`document.getElementById('movie_player').requestFullscreen().then(() => 1)`); await w(1200);
    await T('bildschirm', id, { porn: 1, hentai: 0, sexy: 0, neutral: 0, drawing: 0 }); await w(800);
    pruefe(await js(`!document.fullscreenElement && !!document.getElementById('lumen-bp')`), 'Hinweis der Bildschirmprüfung ist sichtbar');
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
  assert.deepStrictEqual(fehler, []);
  console.log('Vollbild: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
