// Festtagsgruss in der echten App: jedes Fest in jeder Darstellung (Creme, Weiss, Dunkel, Kontrast). Unter Linux: xvfb-run -a node test/gruss-app-test.js [Bilderordner]
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), BILDER = process.argv[2], S = 'app/start.html';
const FESTE = { advent: [2026, 10, 29, 9], weihnachten: [2026, 11, 24, 18], neujahr: [2027, 0, 1, 10], ostern: [2027, 2, 28, 9], pfingsten: [2027, 4, 16, 9] };
const { GRUESSE } = require('../ui/gruss.js');
const DARSTELLUNG = { creme: { thema: 'creme' }, weiss: { thema: 'weiss' }, dunkel: { thema: 'dunkel' }, kontrast: { thema: 'creme', kontrast: true }, 'dunkel-kontrast': { thema: 'dunkel', kontrast: true } };

async function pruefe(name, look) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-gruss-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  const schreib = (n, x) => fs.writeFileSync(path.join(ud, n), JSON.stringify(x));
  schreib('settings.json', { setupDone: true }); schreib('werkzeuge.json', { leisteGefragt: true }); schreib('einfuehrung.json', {});
  schreib('darstellung.json', { name: 'Lukas', sprache: 'de', anim: false, bild: 'berge-fuji', ...look });
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9'], env: { ...process.env, TZ: 'Europe/Zurich', HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const js = async code => { for (let i = 0; i < 80; i++) { const r = await app.evaluate(async ({ webContents }, [t, c]) => { const x = webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop(); return x ? { r: await x.executeJavaScript(c) } : null; }, [S, code]).catch(() => null); if (r) return r.r; await w(150); } throw new Error('Startseite fehlt'); };
  const bis = async (code, was) => { for (let i = 0; i < 80; i++) { if (await js(code).catch(() => false)) return; await w(150); } throw new Error(`${name}: nicht eingetroffen: ${was}`); };
  const bild = async n => { if (!BILDER) return; await w(900); const b = await app.evaluate(async ({ webContents }, t) => { const x = webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop(); await x.capturePage(); await new Promise(r => setTimeout(r, 300)); return (await x.capturePage()).toJPEG(88).toString('base64'); }, S); fs.writeFileSync(path.join(BILDER, `${name}-${n}.jpg`), Buffer.from(b, 'base64')); };
  try {
    await bis(`!!document.querySelector('.tf-kopf') && !!window.lumenAusrichtung`, 'Startseite');
    for (const [id, tag] of Object.entries(FESTE)) {
      // Festtag vorgeben: Die Uhr der Startseite läuft ab diesem Zeitpunkt, dann lädt die Seite neu
      const laden = async () => {
        await app.evaluate(async ({ webContents }, [t, z]) => {
          const x = webContents.getAllWebContents().filter(y => y.getURL().includes(t)).pop(), d = x.debugger; if (!d.isAttached()) d.attach();
          await d.sendCommand('Page.enable'); if (global.uhr) await d.sendCommand('Page.removeScriptToEvaluateOnNewDocument', { identifier: global.uhr });
          global.uhr = (await d.sendCommand('Page.addScriptToEvaluateOnNewDocument', { source: `{ const E = Date, a = new E(${z.join()}, 5).getTime(), r = E.now(); window.Date = class extends E { constructor(...p) { p.length ? super(...p) : super(a + E.now() - r); } static now() { return a + E.now() - r; } }; window.festTag = '${z.join()}'; }` })).identifier;
          x.reload();
        }, [S, tag]);
        await bis(`window.festTag === '${tag.join()}' && document.readyState === 'complete' && !!window.lumenAusrichtung`, id);
      };
      await laden(); await bis(`!!document.querySelector('.tf-gruss')`, 'Gruss ' + id); await bild(id + '-1');
      const r = await js(`(async () => { const g = document.querySelector('.tf-gruss'), f = s => getComputedStyle(g.querySelector(s)), b = f('.grb').backgroundImage.match(/url\\("([^"]+)"/)[1];
        const i = new Image(); i.src = b; await i.decode(); return { titel: g.querySelector('h1').textContent, grund: getComputedStyle(g).backgroundColor, farben: ['h1', 'p', '.grl', '.grs'].map(s => f(s).color), vers: f('blockquote').color, knopf: [f('.grj').backgroundColor, f('.grj').color], breit: i.naturalWidth, platz: g.scrollHeight <= innerHeight && g.scrollWidth <= innerWidth, fokus: document.activeElement === g.querySelector('.grj') }; })()`);
      const hex = GRUESSE[id][4].match(/\w\w/g).map(x => parseInt(x, 16)).join(', ');
      assert.deepStrictEqual(r, { titel: GRUESSE[id][0] + ', Lukas', grund: `rgb(${hex})`, farben: Array(4).fill('rgb(255, 255, 255)'), vers: 'rgb(251, 227, 174)', knopf: ['rgb(243, 207, 122)', 'rgb(38, 48, 79)'], breit: r.breit, platz: true, fokus: true }, `${name} ${id}`);
      assert.ok(r.breit >= 1400, 'Bild lädt gross: ' + id);
      await js(`document.querySelector('.tf-gruss .grj').click()`); await bis(`!document.querySelector('.tf-gruss') && !document.querySelector('.page').inert`, 'geschlossen');
      assert.strictEqual(await js(`document.getElementById('greet').textContent`), GRUESSE[id][0] + ', Lukas'); if (id === 'weihnachten' || id === 'ostern') await bild(id + '-2');
      // Pro Fest nur einmal
      await laden(); await w(500); assert.strictEqual(await js(`!!document.querySelector('.tf-gruss')`), false, 'zweites Mal ohne grosses Bild: ' + id);
    }
    console.log('Gruss ok:', name);
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
}
(async () => {
  const namen = Object.keys(DARSTELLUNG); let fehler = 0;
  await Promise.all([0, 1].map(async () => { for (let n; (n = namen.shift());) await pruefe(n, DARSTELLUNG[n]).catch(e => { fehler++; console.error(e); }); }));
  process.exit(fehler ? 1 : 0);
})();
