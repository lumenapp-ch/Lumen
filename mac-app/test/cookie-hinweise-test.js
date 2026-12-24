// Cookie-Hinweise: Lumen lehnt ab oder blendet aus, drückt aber nie von selbst «OK». Wird ein Hinweis nur ausgeblendet, bleibt
// die Seite bedienbar (Rollen, keine Abdunklung), und ein anderes Fenster der Seite behält seine Sperre.
// Läuft in der echten App (Mac, Windows) und mit den iPhone-Skripten in einer Handy-Seite.
// Unter Linux: xvfb-run -a node test/cookie-hinweise-test.js
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), vm = require('vm'), zlib = require('zlib');
const { _electron, chromium } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), WEB = path.join(DIR, '..', 'iphone-app', 'WebEigen');
const knopf = (t, wert) => `<button onclick="window.wahl='${wert}'">${t}</button>`;
const hinweis = (knoepfe, zusatz = '') => `<div id="cookie-banner" style="position:fixed;bottom:0;left:0;width:100%;height:160px;background:#eee;z-index:9"><p>Diese Seite verwendet Cookies, um Inhalte zu personalisieren. We use cookies.</p>${knoepfe}</div>${zusatz}`;
const DUNKEL = '<div class="schleier" style="position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:8"></div>';
const LANG = '<h1>Inhalt</h1><a id="link" href="#x">Link</a><div style="height:4000px">Text</div>';
const SEITEN = {
  ablehnen: LANG + hinweis(`<button onclick="window.wahl='ja'">Alle akzeptieren</button><button onclick="window.wahl='nein';document.getElementById('cookie-banner').remove()">Alle ablehnen</button>`),
  nurok: LANG + hinweis(knopf('OK', 'ja')),
  gesperrt: `<style>html,body{overflow:hidden;height:100%}</style>` + LANG + hinweis(knopf('Akzeptieren', 'ja'), DUNKEL),
  fest: `<style>body{position:fixed;width:100%}</style>` + LANG + hinweis(knopf('Alles klar', 'ja')),
  fenster: `<style>body{overflow:hidden}</style>` + LANG + `<div role="dialog" id="alter" style="position:fixed;top:0;width:300px;height:200px;background:#fff;z-index:7">Bitte anmelden<input></div>` + hinweis(knopf('OK', 'ja'), DUNKEL),
  regel: LANG + `<div id="cookiesAlert" style="position:fixed;bottom:0;width:100%;height:120px;background:#eee"><p>Cookies</p><button id="acceptCookies" onclick="window.wahl='ja'">OK</button></div>` // Regel «orion.ch»: einziger Knopf ist OK
};
const STAND = `(() => { const s = q => { const e = document.querySelector(q); return !!e && e.getClientRects().length > 0; };
  scrollTo(0, 0); scrollTo(0, 600); const rollt = (document.scrollingElement.scrollTop || document.body.scrollTop) > 100 && !/hidden|clip/.test(getComputedStyle(document.documentElement).overflowY) && !/hidden|clip/.test(getComputedStyle(document.body).overflowY);
  return { wahl: window.wahl || null, hinweis: s('#cookie-banner'), dunkel: s('.schleier'), fenster: s('#alter'), rollt }; })()`;
function pruefen(wo, e) {
  assert.deepStrictEqual(Object.entries(e).filter(([, x]) => x.wahl === 'ja').map(x => x[0]), [], wo + ': Lumen hat zugestimmt');
  assert.strictEqual(e.ablehnen.wahl, 'nein', wo + ': «Alle ablehnen» nicht gedrückt');
  for (const k of ['nurok', 'gesperrt', 'fest']) assert.deepStrictEqual(e[k], { wahl: null, hinweis: false, dunkel: false, fenster: false, rollt: true }, `${wo}, ${k}: Seite nicht bedienbar`);
  assert(e.fenster.fenster && !e.fenster.hinweis && e.fenster.dunkel && !e.fenster.rollt, wo + ': die Sperre eines anderen Fensters muss bleiben');
  console.log('✓ ' + wo);
}
async function amComputer(B) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-cookies-'));
  fs.mkdirSync(path.join(home, '.config', 'Lumen'), { recursive: true });
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server'], env: { ...process.env, HOME: home, LUMEN_TEST: '1' } });
  try {
    await w(9000);
    const e = {};
    for (const k of Object.keys(SEITEN)) {
      await app.evaluate((_, u) => { global.__lumenTest.closeOverlay(); global.__lumenTest.newTab(u); }, B + k); await w(9500);
      e[k] = await app.evaluate(({ webContents }, [u, js]) => webContents.getAllWebContents().find(x => x.getURL() === u).executeJavaScript(js, true), [B + k, STAND]);
    }
    pruefen('Mac und Windows', e);
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
}
async function amIphone(B) {
  const g = f => zlib.inflateRawSync(fs.readFileSync(path.join(WEB, f + '.deflate'))).toString(), c = vm.createContext({ URL });
  vm.runInContext(fs.readFileSync(path.join(WEB, 'werbeblocker-kern.js'), 'utf8'), c);
  const WB = vm.runInContext('WB', c), p = { an: true, cookies: true, ausnahmen: [], cookieAus: [] };
  WB.laden(g('cookies-regeln'), g('cookies-ausblenden'));
  const b = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })), e = {}; // GitHub hat nur Chrome
  try {
    await Promise.all(Object.keys(SEITEN).map(async k => {
      const s = await b.newPage({ viewport: { width: 390, height: 800 } }), u = B + k;
      await s.exposeBinding('__lumen', async (q, m) => { // wie Werbeblocker.cookies in Swift
        if (m.type === 'cookies') return WB.cookies(u, u, true, p);
        if (m.type === 'cookiesRest') return WB.ausblenden(u, u, m.namen, p);
        const js = WB.pruefschritt(m.id); return js ? !!await q.frame.evaluate(js) : false;
      });
      await s.addInitScript('window.webkit={messageHandlers:{lumen:{postMessage:m=>window.__lumen(m)}}};\n' + fs.readFileSync(path.join(WEB, 'cookies.js'), 'utf8'));
      await s.goto(u); await w(9500); e[k] = await s.evaluate(STAND);
    }));
    pruefen('iPhone', e);
  } finally { await b.close(); }
}
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end('<!doctype html><title>Seite</title><body>' + (SEITEN[q.url.slice(1)] || '')); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const B = 'http://127.0.0.1:' + srv.address().port + '/';
  try { await amIphone(B); await amComputer(B); } finally { srv.close(); }
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
