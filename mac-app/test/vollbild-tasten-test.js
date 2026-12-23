// Tasten im Video-Vollbild (23.12.): Leertaste, Pfeile und Esc müssen beim Video ankommen, bei YouTube, bei Playern in einem Rahmen und
// bei einem <video> allein. Am Mac verlor die Seite die Tastatur an die verdeckte Leiste, sobald Lumen sie über alles andere legte.
// Dieser Verlust wird hier nachgestellt (unter Linux tritt er nicht von selbst auf); Tasten gehen wie im Betriebssystem an die Ansicht mit Fokus.
// Unter Linux: xvfb-run -a node test/vollbild-tasten-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..');
const PLAYER = `<style>body{margin:0}#p{width:640px;height:360px;background:#123}#p:fullscreen{width:100%;height:100%}</style>
<div id="p" tabindex="-1"><button id="voll">Vollbild</button><video id="v" width="320" height="180"></video></div>
<script>window.tasten = []; addEventListener('keydown', e => { if (e.isTrusted) tasten.push(e.key); if (e.key === ' ') e.preventDefault(); });</script>`;
const SEITEN = {
  'www.youtube.com': `<!doctype html><title>Predigt zum Advent - YouTube</title>${PLAYER}`,
  'player.vimeo.com': `<!doctype html><title>Player</title>${PLAYER}`,
  'www.beispielzeitung.ch': `<!doctype html><title>Bericht</title><iframe src="https://player.vimeo.com/video/1" allow="fullscreen" allowfullscreen width="640" height="360"></iframe>`,
  'www.beispielvideo.ch': `<!doctype html><title>Wanderung</title>${PLAYER}`
};

(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-taste-'));
  const ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ setupDone: true }));
  fs.writeFileSync(path.join(ud, 'werkzeuge.json'), JSON.stringify({ leisteGefragt: true }));
  fs.writeFileSync(path.join(ud, 'einfuehrung.json'), '{}');
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const T = (name, ...a) => app.evaluate((e, [n, a]) => global.__lumenTest[n](...a), [name, a]);
  const fehler = [];
  const pruefe = (ok, was) => { console.log((ok ? 'ok     ' : 'FEHLER ') + was); if (!ok) fehler.push(was); };
  // Skript im Rahmen einer Website ausführen (auch in eingebetteten Playern)
  const js = (host, c) => app.evaluate(({ webContents }, [host, c]) => {
    for (const x of webContents.getAllWebContents()) for (const f of x.mainFrame.framesInSubtree) if (f.url.includes('//' + host)) return f.executeJavaScript(c, true);
  }, [host, c]);
  const taste = keyCode => app.evaluate(async ({ webContents }, keyCode) => {
    for (const type of ['keyDown', 'keyUp']) {
      const wc = webContents.getAllWebContents().find(x => x.isFocused());
      if (wc) wc.sendInputEvent({ type, keyCode });
      await new Promise(r => setTimeout(r, 60));
    }
  }, keyCode);
  const menue = kurz => app.evaluate(({ Menu }, kurz) => { for (const m of Menu.getApplicationMenu().items) for (const x of m.submenu.items) if (x.accelerator === kurz) { x.click(); return true; } return false; }, kurz); // über das Kürzel: Die Namen hängen an der Sprache
  const stand = () => app.evaluate(({ BrowserWindow, webContents }) => {
    const b = BrowserWindow.getAllWindows().find(x => /browser\.html/.test(x.webContents.getURL()));
    return { voll: b.isFullScreen(), fokus: webContents.getAllWebContents().filter(x => x.isFocused()).map(x => x.getURL()).join() };
  });
  const leisteFokus = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(x => /browser\.html/.test(x.webContents.getURL())).webContents.focus());
  const inVollbild = async (host, el = 'p') => { await js(host, `document.getElementById('voll').focus(); document.getElementById('${el}').requestFullscreen().then(() => { tasten.length = 0; })`); await w(1300); };
  const imVollbild = host => js(host, '!!document.fullscreenElement');
  try {
    for (let i = 0; i < 40 && !app.windows().some(x => /seitenleiste\.html/.test(x.url())); i++) await w(250);
    await w(8000); // Startanimation
    await app.evaluate(({ session, BrowserWindow }, SEITEN) => {
      session.fromPartition('persist:lumen').protocol.handle('https', r => new Response(SEITEN[new URL(r.url).hostname] || '', { headers: { 'content-type': 'text/html; charset=utf-8' } }));
      // Mac nachstellen: Wer neu nach oben gelegt wird, verliert die Tastatur an die Leiste
      const b = BrowserWindow.getAllWindows().find(x => /browser\.html/.test(x.webContents.getURL())), alt = b.contentView.addChildView.bind(b.contentView);
      b.contentView.addChildView = (v, ...r) => { const hatte = v.webContents && v.webContents.isFocused(); alt(v, ...r); if (hatte) b.webContents.focus(); };
    }, SEITEN);
    await T('setS', { bildschirmPruefung: false });

    for (const [name, seite, host, el] of [
      ['YouTube', 'www.youtube.com/watch?v=abcdefghijk', 'www.youtube.com'],
      ['Player im Rahmen', 'www.beispielzeitung.ch/bericht', 'player.vimeo.com'],
      ['Video allein im Vollbild', 'www.beispielvideo.ch/', 'www.beispielvideo.ch', 'v']]) {
      await T('newTab', 'https://' + seite); await w(1500);
      await app.evaluate(({ webContents }, seite) => webContents.getAllWebContents().find(x => x.getURL().includes(seite)).focus(), seite);
      await inVollbild(host, el);
      // sendInputEvent erreicht nur die oberste Seite, nie einen Rahmen: Dort zählt, dass der Player die Tastatur hat
      if (host === 'player.vimeo.com') {
        const hat = async () => (await stand()).fokus.includes(seite) && await js(host, 'document.hasFocus()');
        pruefe(await hat(), name + ': hat im Vollbild die Tastatur');
        await js(host, 'document.exitFullscreen()'); await w(1000);
        pruefe(await hat(), name + ': hat sie auch danach');
        continue;
      }
      for (const t of ['Space', 'Left', 'Right', 'Up', 'F', 'M']) await taste(t);
      let g = await js(host, 'tasten.join()');
      pruefe(/^ ,ArrowLeft,ArrowRight,ArrowUp,f,m$/i.test(g), name + ': Leertaste, Pfeile, F und M kommen an ' + JSON.stringify(g));
      await js(host, 'document.exitFullscreen().then(() => { tasten.length = 0; })'); await w(1000);
      await taste('Space'); g = await js(host, 'tasten.join()');
      pruefe(g === ' ', name + ': nach dem Vollbild geht die Leertaste weiter ' + JSON.stringify(g));
    }

    // Die Tastatur liegt trotzdem bei der verdeckten Leiste
    const yt = 'www.youtube.com', id = (await T('tabsAnsicht')).find(t => t.url.includes(yt)).id;
    await T('activate', id); await w(300);
    await inVollbild(yt); await leisteFokus(); await w(100);
    await taste('Space');
    pruefe(await js(yt, 'tasten.join()') === ' ', 'Taste an der verdeckten Leiste geht ans Video, genau einmal');
    await leisteFokus(); await w(100); await taste('Right');
    pruefe(await js(yt, 'tasten.join()') === ' ,ArrowRight', 'Pfeiltaste ebenso');
    await leisteFokus(); await w(100); await taste('Escape'); await w(1000);
    pruefe(!(await imVollbild(yt)) && !(await stand()).voll, 'Esc beendet das Vollbild auch dann');

    // Adresse und Suchen liegen in der verdeckten Leiste: Vollbild endet, die Tastatur bleibt in der Leiste
    for (const l of ['CmdOrCtrl+L', 'CmdOrCtrl+F']) {
      await inVollbild(yt); pruefe(await menue(l), 'Menü «' + l + '» gefunden'); await w(1200);
      const s = await stand();
      pruefe(!(await imVollbild(yt)) && !s.voll && /browser\.html/.test(s.fokus), '«' + l + '» beendet das Vollbild und ist bereit zum Tippen ' + JSON.stringify(s));
    }

    // Fenster selbst verkleinert (Menü, F11, grüner Knopf): Leiste ist wieder da
    await inVollbild(yt);
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(x => /browser\.html/.test(x.webContents.getURL())).setFullScreen(false)); await w(1300);
    const a = (await T('tabsAnsicht')).find(t => t.id === id);
    pruefe(!(await imVollbild(yt)) && a.b.y > 0, 'Fenster verkleinert: Das Video gibt die Leiste wieder frei ' + JSON.stringify(a.b));

    // Tab im Vollbild geschlossen: Fenster bleibt nicht im Vollbild hängen
    await inVollbild(yt); await menue('CmdOrCtrl+W'); await w(1300);
    const z = await stand();
    pruefe(!z.voll && (await T('tabsAnsicht')).some(t => t.sichtbar && t.b.y > 0), 'Tab schliessen beendet das Vollbild ' + JSON.stringify(z));
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
  assert.deepStrictEqual(fehler, []);
  console.log('Tasten im Vollbild: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
