// Verbinden in der Begleiter-Web-App, vom Tipp auf die Einladung bis zum gemerkten Bildschirmzeit-Code: am iPhone über den
// Home-Bildschirm, eine einzige Antwort mit Schlüssel und Abo, Code nur mit PIN und nie lesbar im Speicher.
// Aufruf: node test/fern-begleiter-test.js [Bilderordner] [Sprache]
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const fern = require('../lib/fern'), begleiter = require('../lib/begleiter'), meldung = require('../lib/meldung');
const BILDER = process.argv[2], SPRACHE = process.argv[3] || 'de';
const WEB = path.join(__dirname, '..', '..', 'begleiter');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

(async () => {
  const server = http.createServer((q, r) => fs.readFile(path.join(WEB, q.url.split('?')[0].slice(1) || 'index.html'), (e, b) => {
    if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MIME[path.extname(q.url.split('?')[0] === '/' ? 'index.html' : q.url)] || 'application/octet-stream'); r.end(b);
  }));
  await new Promise(f => server.listen(0, '127.0.0.1', f));
  const U = `http://127.0.0.1:${server.address().port}/`;
  let br; try { br = await chromium.launch(); } catch { br = await chromium.launch({ channel: 'chrome' }); }
  // Ein echtes Abo, wie es der Mitteilungsdienst ausstellt (hier ohne Netz)
  const ua = crypto.createECDH('prime256v1'), abo = { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: ua.generateKeys().toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') } };
  const handy = async ({ agent, app = false, erlaubt = 'granted' }) => {
    const c = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'de-CH', userAgent: agent }), p = await c.newPage();
    p.on('pageerror', e => { p.fehler = e; });
    await p.addInitScript(([sprache, standalone, erg, sub]) => {
      if (!location.protocol.startsWith('http')) return; // about:blank dazwischen
      localStorage.setItem('lbSprache', sprache);
      if (standalone) Object.defineProperty(navigator, 'standalone', { get: () => true });
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
      Notification.requestPermission = async () => { window.gefragt = true; return erg; };
      const pm = { getSubscription: async () => null, subscribe: async () => ({ toJSON: () => sub }) };
      Object.defineProperty(ServiceWorkerContainer.prototype, 'ready', { get: async () => ({ pushManager: pm }) });
      ServiceWorkerContainer.prototype.register = async () => ({});
      window.open = () => null;
    }, [SPRACHE, app, erlaubt, abo]);
    p.auf = async h => { await p.goto('about:blank'); await p.goto(U + h); await p.waitForSelector('#app h1'); await p.waitForTimeout(150); };
    p.stand = async () => { await p.waitForTimeout(150); return p.evaluate(() => localStorage.getItem('lumenBegleiter')); };
    p.antwort = () => p.getAttribute('[data-kopie]', 'data-kopie').then(t => /https?:\S+/.exec(t)[0]);
    p.bild = async n => { if (BILDER) { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path: path.join(BILDER, n + '.png'), fullPage: true }); } };
    p.breite = async wo => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'zu breit: ' + wo);
    p.tipp = async (id, dann) => { await p.click(id); await p.waitForSelector(dann); await p.waitForTimeout(80); };
    return p;
  };
  const einladung = g => { const o = fern.neu('Lukas'), d = begleiter.dec(o.link.split('#v=')[1]); return { o, h: '#v=' + begleiter.enc({ ...d, ...(g ? { g } : {}) }) }; };
  const manifest = p => p.evaluate(() => document.querySelector('link[rel=manifest]').getAttribute('href'));

  // ---------- iPhone: in Safari nur zusagen ----------
  const { o, h } = einladung('i');
  let p = await handy({ agent: IPHONE });
  await p.auf(h); assert.strictEqual(await manifest(p), 'manifest.webmanifest'); await p.bild('1-einladung'); await p.breite('Einladung');
  assert.ok(await p.isHidden('#tab'), 'beim Verbinden nur ein Weg');
  await p.fill('#fIch', 'Paul');
  await p.tipp('#fJa', '#fHier'); await p.bild('2-home'); await p.breite('Home-Bildschirm');
  assert.strictEqual(await manifest(p), 'einladung.webmanifest');
  assert.ok(!('start_url' in JSON.parse(fs.readFileSync(path.join(WEB, 'einladung.webmanifest'), 'utf8'))), 'sonst öffnet der Home-Bildschirm ohne Einladung');
  assert.ok(!/"key"/.test(await p.stand() || ''), 'in Safari entsteht noch kein Schlüssel');
  const start = '#' + p.url().split('#')[1]; assert.ok(start.startsWith(h + '&ja=1'), 'Adresse trägt die Einladung');

  // ---------- iPhone: App auf dem Home-Bildschirm ----------
  p = await handy({ agent: IPHONE, app: true });
  await p.auf(start); await p.waitForSelector('#fMit'); assert.ok(!await p.evaluate(() => window.gefragt), 'erst nach dem Tipp fragen');
  await p.bild('3-rufen'); await p.breite('Mitteilungen');
  await p.tipp('#fMit', '#fAntwort'); await p.bild('4-antwort'); await p.breite('Antwort');
  const link = await p.antwort(), a = fern.pruefen(o, 'Ich begleite dich gern. ' + link);
  assert.ok(a.key && a.pw && a.vp === 'Paul', 'eine Antwort: Schlüssel und Name');
  const s = /&s=([\w-]+)$/.exec(link); assert.ok(s, 'eine Antwort: Abo dabei');
  assert.strictEqual(meldung.aboAusLink(s[1], Buffer.from(a.key, 'hex')).e, abo.endpoint);
  assert.strictEqual(meldung.aboAusLink(s[1], crypto.randomBytes(20)), null, 'Abo passt nur zu diesem Gerät');
  await p.tipp('#fFertig', '#c'); await p.bild('5-heute'); await p.breite('Heute');
  await p.auf(start); await p.waitForSelector('#c'); // startet immer mit der Einladung: fragt nicht nochmals
  assert.strictEqual(JSON.parse(await p.stand()).personen.length, 1);

  // ---------- Bildschirmzeit-Code ----------
  await p.tipp('a[href="#code"]', '#bcLos'); await p.bild('6-code'); await p.tipp('#bcLos', '#bcAnders'); await p.bild('7-code-vorschlag'); await p.breite('Code');
  const c1 = await p.innerText('.code'); assert.ok(/^\d{4}$/.test(c1));
  await p.click('details summary'); await p.fill('#bcEigen', '1234'); await p.click('#bcNimm'); await p.waitForTimeout(80); assert.strictEqual(await p.innerText('.code'), c1, '1234 ist zu leicht');
  await p.fill('#bcEigen', '8305'); await p.click('#bcNimm'); await p.waitForTimeout(80); assert.strictEqual(await p.innerText('.code'), '8305');
  await p.tipp('#bcWeiter', '#bcRueck'); await p.bild('8-apple'); await p.tipp('#bcWeiter', '#pinOk'); await p.bild('9-pin');
  assert.ok(!(await p.stand()).includes('8305'), 'ohne PIN nichts gemerkt');
  await p.fill('#pinIn', '8305'); await p.fill('#pinIn2', '8305'); await p.click('#pinOk'); assert.ok(await p.innerText('#pinErr'), 'PIN darf nicht der Code sein');
  await p.fill('#pinIn', '246810'); await p.fill('#pinIn2', '246810'); await p.tipp('#pinOk', 'a.btn.pri[href="#heute"]'); await p.waitForTimeout(300); await p.bild('10-fest');
  const roh = await p.stand(); assert.ok(!roh.includes('8305') && !roh.includes(a.pw) && JSON.parse(roh).personen[0].bc === '', 'Code nur verschlüsselt');
  await p.auf('#code'); await p.waitForSelector('#pinIn'); await p.fill('#pinIn', '246810'); await p.tipp('#pinOk', '#bcAuf');
  assert.ok(!(await p.innerText('#app')).includes('8305'), 'erst nach dem Tipp zu sehen');
  await p.click('#bcAuf'); assert.strictEqual(await p.innerText('#bcZeig'), '8305'); await p.bild('11-code-ansehen');
  await p.evaluate(() => { location.hash = 'hilfe'; }); await p.waitForSelector('#pnOk'); assert.strictEqual(await p.$('#pnWeg'), null, 'PIN bleibt, solange ein Code gemerkt ist');
  assert.ok(!p.fehler, String(p.fehler));

  // ---------- Leere App (Einladung kam nicht mit), Mitteilungen abgelehnt ----------
  p = await handy({ agent: IPHONE, app: true, erlaubt: 'denied' });
  await p.auf(''); await p.waitForSelector('#eIn'); await p.bild('12-leer'); await p.evaluate(() => { document.getElementById('eFeld').classList.remove('hidden'); });
  const zwei = einladung(); await p.fill('#lIn', 'Magst du mich begleiten? ' + U + zwei.h); await p.tipp('#lOk', '#fJa'); await p.tipp('#fJa', '#fMit'); await p.tipp('#fMit', '#fAntwort');
  const l2 = await p.antwort(); assert.ok(fern.pruefen(zwei.o, l2).key && !l2.includes('&s='), 'geht auch ohne Mitteilungen');
  // ---------- Android: ohne Umweg ----------
  p = await handy({ agent: ANDROID }); const drei = einladung(); await p.auf(drei.h); await p.tipp('#fJa', '#fMit'); await p.tipp('#fMit', '#fAntwort');
  const l3 = await p.antwort(); assert.ok(fern.pruefen(drei.o, l3).key && l3.includes('&s='));
  // ---------- Antwort beim Gerät der begleiteten Person ----------
  p = await handy({ agent: IPHONE }); await p.auf('#' + link.split('#')[1]); await p.bild('13-ja-gesagt');
  assert.strictEqual(await p.getAttribute('a.btn.pri', 'href'), 'lumenapp://verbinden#' + link.split('#')[1]);
  assert.ok((await p.innerText('h1')).includes('Paul')); assert.ok(!p.fehler, String(p.fehler));
  await br.close(); server.close();
  console.log('fern-begleiter-test: ok');
})().catch(e => { console.error(e); process.exit(1); });
