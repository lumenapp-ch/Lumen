// Seite «Vertrauensperson verbinden» (Mac und Windows): QR-Code offen zuoberst, dann der Link; bringt die Antwort ihr Handy mit,
// fragt Lumen zuerst und schaltet Sofort-Meldungen nur nach «Verbinden» ein. node test/fern-ui-test.js [Bilderordner] [Sprache]
const assert = require('assert'), path = require('path'), { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const fern = require('../lib/fern');
const BILDER = process.argv[2], SPRACHE = process.argv[3] || 'de';
(async () => {
  let br; try { br = await chromium.launch(); } catch { br = await chromium.launch({ channel: 'chrome' }); }
  const offen = async antwortFrage => {
    const p = await (await br.newContext({ viewport: { width: 760, height: 900 } })).newPage(); p.on('pageerror', e => { p.fehler = e; });
    await p.addInitScript(([link, frage]) => {
      window.befehle = []; let st = { ok: true, stand: 'wartet', link, vp: '', geht: true, schuetzen: false, gemeldet: '' };
      window.lumen = new Proxy({ settings: async (k, a) => {
        if (k !== 'fern') return { ok: true };
        if (a.nr) window.nr = a.nr;
        window.befehle.push(a.cmd + (a.an === undefined ? '' : ':' + a.an));
        if (a.cmd === 'pruefen') st = { ...st, stand: 'bestaetigt', vp: 'Paul', frage };
        if (a.cmd === 'meldungen') st = { ...st, frage: false, an: a.an };
        if (a.cmd === 'anwenden') st = { ...st, stand: 'keiner', gemeldet: st.an ? 'ja' : '' };
        return st;
      } }, { get: (o, k) => o[k] || (async () => null) });
    }, [fern.neu('Lukas').link, antwortFrage]);
    await p.goto(pathToFileURL(path.join(__dirname, '..', 'ui', 'fern.html')).href); await p.waitForSelector('#fern canvas'); return p;
  };
  const bild = async (p, n) => { if (BILDER) await p.screenshot({ path: path.join(BILDER, SPRACHE + '-' + n + '.png') }); };
  const einfuegen = p => p.fill('#fern input', 'https://x/#w=' + 'A'.repeat(120));
  let p = await offen(true);
  const y = await p.evaluate(() => ['canvas', '.fernnicht', '.fernreihe', 'input'].map(s => document.querySelector('#fern ' + s).getBoundingClientRect().top));
  assert.deepStrictEqual(y, [...y].sort((a, b) => a - b), 'QR-Code zuerst, dann der Link'); assert.ok(await p.isVisible('#fern canvas')); assert.strictEqual(await p.locator('#fern details').count(), 0);
  await bild(p, '1-einladen'); await einfuegen(p); await p.waitForSelector('.fernliste');
  assert.match(await p.textContent('#fern h2'), /Paul/); assert.strictEqual(await p.locator('.fernliste li').count(), 5);
  assert.deepStrictEqual(await p.evaluate(() => window.befehle), ['stand', 'pruefen'], 'vor der Zustimmung geschieht nichts'); await bild(p, '2-zustimmen');
  // Eigene Handynummer: freiwillig, gefragt, bevor etwas hinausgeht
  await p.click('.fernreihe .go'); await p.waitForSelector('#fern input[type=tel]'); assert.deepStrictEqual(await p.evaluate(() => window.befehle), ['stand', 'pruefen']); await bild(p, '2b-nummer');
  await p.click('.fernreihe .go'); assert.ok(await p.textContent('.fernmsg')); await p.fill('#fern input[type=tel]', '079 123 45 67');
  await p.click('.fernreihe .go'); await p.waitForFunction(() => window.befehle.includes('anwenden')); assert.strictEqual(await p.evaluate(() => window.nr), '079 123 45 67'); await p.waitForFunction(() => !document.querySelector('.fernreihe'));
  assert.deepStrictEqual(await p.evaluate(() => window.befehle), ['stand', 'pruefen', 'meldungen:true', 'anwenden']); assert.strictEqual(await p.locator('.fernklein').count(), 2); await bild(p, '3-verbunden'); assert.ok(!p.fehler, p.fehler);
  p = await offen(true); await einfuegen(p); await p.click('.fernzweit:has-text("Ohne")'); await p.waitForFunction(() => window.befehle.includes('anwenden')); assert.ok(await p.evaluate(() => window.befehle.includes('meldungen:false')));
  p = await offen(true); await einfuegen(p); await p.click('.fernreihe .go'); await p.click('.fernreihe .fernzweit'); await p.waitForFunction(() => window.befehle.includes('anwenden')); // «Lieber nicht»
  assert.ok(await p.evaluate(() => window.befehle.includes('meldungen:true') && window.nr === undefined));
  p = await offen(false); await einfuegen(p); await p.waitForFunction(() => window.befehle.includes('anwenden')); assert.ok(!await p.evaluate(() => window.befehle.some(b => b.startsWith('meldungen'))), 'ohne Handy keine Frage');
  await br.close(); console.log('fern-ui-test: ok');
})().catch(e => { console.error(e); process.exit(1); });
