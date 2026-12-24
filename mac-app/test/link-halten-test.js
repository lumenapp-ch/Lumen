// iPhone: Langer Druck auf einen Link meldet ihn an Lumen (Menü «In neuer Seite öffnen»), kurzes Tippen und Rollen nicht.
// Danach öffnet das Loslassen den Link nicht zusätzlich. Läuft mit echten Berührungen in einer Handy-Seite von Chromium.
const assert = require('assert'), fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const SKRIPT = fs.readFileSync(path.join(__dirname, '..', '..', 'iphone-app', 'WebEigen', 'link-halten.js'), 'utf8');
const SEITE = `<!doctype html><meta name="viewport" content="width=device-width"><style>a,p{display:block;height:60px;margin:0}</style>
<a id="link" href="/ziel?a=1"><b>Link</b></a><a id="marke" href="#unten">Marke</a><a id="skript" href="javascript:void 0">Skript</a><a id="mail" href="mailto:a@b.ch">Mail</a><p id="text">Text</p>
<div id="schatten"></div><div style="height:3000px"></div><script>document.getElementById('schatten').attachShadow({mode:'open'}).innerHTML='<a id="innen" style="display:block;height:60px" href="/innen">Innen</a>'</script>`;
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(q.url === '/' ? SEITE : 'Ziel'); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const B = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })); // GitHub hat nur Chrome
  try {
    const s = await b.newPage({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }), gemeldet = [];
    await s.exposeFunction('__lumen', m => { gemeldet.push(m); });
    await s.addInitScript('window.webkit={messageHandlers:{lumen:{postMessage:m=>window.__lumen(m)}}};\n' + SKRIPT);
    await s.goto(B);
    const c = await s.context().newCDPSession(s);
    const punkt = (x, y) => [{ x, y }], t = (type, touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints });
    const mitte = async q => { const r = await s.locator(q).boundingBox(); return [r.x + 20, r.y + r.height / 2]; };
    const halten = async (q, ms) => { const [x, y] = await mitte(q); await t('touchStart', punkt(x, y)); await w(ms); await t('touchEnd', []); await w(150); };

    await halten('#link', 800);
    assert.deepStrictEqual(gemeldet, [{ type: 'linkHalten', url: B + 'ziel?a=1' }], 'langer Druck');
    assert.strictEqual(s.url(), B, 'Loslassen darf den Link nicht öffnen');
    await halten('#innen', 800);
    assert.strictEqual((gemeldet[1] || {}).url, B + 'innen', 'Link im Schattenbereich');
    gemeldet.length = 0;
    for (const q of ['#marke', '#skript', '#mail', '#text']) await halten(q, 800);
    assert.deepStrictEqual(gemeldet, [], 'nur Links zu Webseiten');
    const [x, y] = await mitte('#link');
    await t('touchStart', punkt(x, y)); await w(100); await t('touchMove', punkt(x, y - 40)); await w(700); await t('touchEnd', []);
    assert.deepStrictEqual(gemeldet, [], 'Rollen ist kein langer Druck');
    await s.evaluate(() => { // von der Seite selbst ausgelöst: kein Menü
      const a = document.getElementById('link'), p = new Touch({ identifier: 1, target: a, clientX: 5, clientY: 5 });
      a.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, composed: true, touches: [p] }));
    });
    await w(800);
    assert.deepStrictEqual(gemeldet, [], 'nur echte Berührungen zählen');
    await s.evaluate(() => scrollTo(0, 0)); await w(100);
    const [a, d] = await mitte('#link'); await s.touchscreen.tap(a, d); await s.waitForURL('**/ziel?a=1', { timeout: 5000 });
    assert.deepStrictEqual(gemeldet, [], 'kurzes Tippen öffnet den Link wie gewohnt');
    console.log('✓ Langer Druck auf einen Link');
  } finally { await b.close(); srv.close(); }
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
