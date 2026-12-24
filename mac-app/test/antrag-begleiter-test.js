// Antrag zum Entfernen: Im Begleiter bleibt er oben sichtbar und gehört zur richtigen Person, am Computer steht klar,
// dass man ihn selbst schicken muss. Aufruf: node test/antrag-begleiter-test.js [Bilderordner] [Sprache]
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
process.env.LUMEN_TEST = '1'; process.env.LUMEN_TEXTE_WIN = '1'; // Einstellungen hier in der Windows-Fassung
const totp = require('../lib/totp'), begleiter = require('../lib/begleiter'), i18n = require('../lib/i18n'), { personKennung } = require('../lib/meldung');
const BILDER = process.argv[2], SPRACHE = process.argv[3] || 'de', TAG = 86400000;
const WEB = path.join(__dirname, '..', '..', 'begleiter'), UI = path.join(__dirname, '..', 'ui');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const person = (id, name) => { const key = crypto.randomBytes(20); return { roh: key, p: personKennung(key), s: { id, key: totp.base32(key), name, berichte: [], anfragen: [], erm: [] } }; };
const link = o => '#x=' + begleiter.enc(o);

(async () => {
  i18n.setzen(SPRACHE);
  const server = http.createServer((q, r) => {
    const [, wo, ...rest] = q.url.split('?')[0].split('/'), n = rest.join('/') || 'index.html';
    if (wo === 'ui' && n === 'sprache.js') { r.setHeader('content-type', MIME['.js']); return r.end(i18n.sprachSkript()); }
    fs.readFile(path.join(wo === 'ui' ? UI : WEB, n), (e, b) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MIME[path.extname(n)] || 'application/octet-stream'); r.end(b); });
  });
  await new Promise(f => server.listen(0, '127.0.0.1', f));
  const U = `http://127.0.0.1:${server.address().port}`;
  let br; try { br = await chromium.launch(); } catch { br = await chromium.launch({ channel: 'chrome' }); }
  const bild = async (p, n) => { if (BILDER) { await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(BILDER, n + '.png') }); } };
  const lukas = person('lukas', 'Lukas'), anna = person('anna', 'Anna');

  // ---------- Begleiter ----------
  const handy = async (personen, aktiv) => {
    const c = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'de-CH' }), p = await c.newPage();
    await p.goto(U + '/b/index.html'); await p.evaluate(([S, l]) => { localStorage.setItem('lbSprache', l); localStorage.setItem('lumenBegleiter', JSON.stringify(S)); }, [{ personen: personen.map(x => x.s), aktiv }, SPRACHE]);
    p.auf = async h => { await p.goto('about:blank'); await p.goto(U + '/b/index.html' + h); await p.waitForSelector('#app h1'); await p.waitForTimeout(250); };
    p.text = () => p.innerText('#app');
    p.stand = () => p.evaluate(() => JSON.parse(localStorage.getItem('lumenBegleiter')));
    return p;
  };
  let p = await handy([anna, lukas], 'anna');
  const t = Date.now() - 3600000;
  // Trotz falschem Namen und anderer gewählter Person: Die Kennung entscheidet, der Code gehört zu Lukas
  await p.auf(link({ n: 'Irgendwer', t, p: lukas.p }));
  assert.ok((await p.innerText('.hd')).includes('Lukas'), 'richtige Person');
  const code = (await p.innerText('#c')).replace(/\D/g, ''), w = totp.windowNow();
  assert.ok([w - 1, w, w + 1].some(x => totp.code(lukas.roh, x) === code), 'Code von Lukas');
  await bild(p, '2-antrag');
  // Bleibt nach dem Schliessen oben sichtbar, auch wenn Anna gewählt ist
  await p.auf('#heute'); assert.strictEqual(await p.locator('.antrag').count(), 1);
  await bild(p, '1-heute');
  await p.click('[data-person="anna"]'); assert.strictEqual(await p.locator('.antrag').count(), 1, 'auch bei Anna sichtbar');
  assert.ok(await p.evaluate(() => document.querySelector('.antrag').getBoundingClientRect().top < document.getElementById('c').getBoundingClientRect().top), 'über dem Freigabe-Code');
  await p.click('.antrag'); await p.waitForSelector('#aWeg'); assert.ok((await p.innerText('.hd')).includes('Lukas'));
  await p.click('#aWeg'); await p.waitForSelector('#mlZeile'); assert.strictEqual(await p.locator('.antrag').count(), 0, 'ausgeblendet');
  await p.auf(link({ n: 'Lukas', t, p: lukas.p })); await p.auf('#heute'); assert.strictEqual(await p.locator('.antrag').count(), 1, 'Link nochmals geöffnet: wieder da');
  // Als Sofort-Meldung gekommen: ohne Link sichtbar; derselbe ausgeblendete Antrag kommt nicht zurück
  p = await handy([anna, lukas], 'anna'); await p.auf('#heute');
  await p.evaluate(([k, z]) => LumenSpeicher.schreiben('meldungen', [{ t: 'umgehung', k: 'antragGesendet', d: 0, z, g: '', p: k, an: z }]), [lukas.p, t]);
  await p.auf('#heute'); await p.waitForSelector('.antrag'); await p.click('.antrag'); await p.click('#aWeg');
  await p.auf('#heute'); await p.waitForTimeout(300); assert.strictEqual(await p.locator('.antrag').count(), 0);
  assert.strictEqual((await p.stand()).personen.find(x => x.id === 'lukas').antrag.weg, 1);
  // Unbekannter Computer: kein Code, sondern der Grund
  await p.auf(link({ n: 'Lukas', t, p: personKennung(crypto.randomBytes(20)) }));
  assert.strictEqual(await p.locator('#c').count(), 0); assert.strictEqual(await p.locator('.warnkarte').count(), 1);
  await bild(p, '3-nicht-verbunden');
  assert.ok((await p.stand()).personen.every(x => !x.antrag || x.antrag.weg), 'nichts falsch zugeordnet');
  // Ältere Lumen-Version ohne Kennung: Name, sonst nachfragen
  await p.auf(link({ n: 'Lukas', t })); assert.ok((await p.innerText('.hd')).includes('Lukas')); assert.strictEqual(await p.locator('#c').count(), 1);
  await p.auf(link({ n: 'Wer', t })); assert.strictEqual(await p.locator('#c').count(), 0); await p.click('[data-wer="anna"]'); await p.waitForSelector('#c');
  assert.ok((await p.innerText('.hd')).includes('Anna'));
  // Verfallen, kaputt, noch nicht eingerichtet
  p = await handy([lukas], 'lukas');
  await p.auf(link({ n: 'Lukas', t: Date.now() - 8 * TAG, p: lukas.p })); assert.ok(!(await p.stand()).personen[0].antrag); assert.strictEqual(await p.locator('#c').count(), 0);
  await p.auf('#x=kaputt'); assert.strictEqual(await p.locator('#mlZeile').count(), 1);
  await p.auf('#entfernen'); await p.waitForTimeout(200); assert.ok(await p.locator('#app .card').count());
  p = await handy([], ''); await p.auf(link({ n: '<b>x</b>', t, p: lukas.p }));
  assert.strictEqual(await p.locator('a[href="#einrichten"]').count(), 1); assert.strictEqual(await p.locator('.hd b').count(), 0);

  // ---------- Einstellungen am Computer (Windows-Fassung) ----------
  const pc = async info => {
    const c = await br.newContext({ viewport: { width: 900, height: 620 }, deviceScaleFactor: 2 }), q = await c.newPage();
    await q.addInitScript(i => {
      const seit = Date.now() - 25 * 3600000; window.__rufe = [];
      const bau = st => ({ ok: true, protected: true, watcher: true, inbox: true, codes: true, email: '', meldung: false, ...i, state: { status: st, seit, readyAt: seit + 86400000, gesendetAm: Date.now() - 60000 } });
      let st = 'wartet';
      window.lumen = new Proxy({}, { get: (_, n) => n !== 'settings' ? async () => null : async (cmd, arg) => { if (cmd === 'get') return { unlocked: false, enabled: true, blockedApps: [], usage: { used: 31 }, browserMinutes: 180 }; if (!/^removal/.test(cmd)) return {}; if (cmd !== 'removalGet') window.__rufe.push([cmd, arg ?? null]); if (cmd === 'removalSend') st = 'gesendet'; return cmd === 'removalCode' ? { ok: false, error: 'Dieser Code stimmt nicht oder ist abgelaufen. Lass dir den neuesten nennen. Klappt es wieder nicht: Stimmt die Uhrzeit an diesem Mac, und ist im Begleiter dein Name gewählt?' } : bau(st); } });
    }, info);
    await q.goto(U + '/ui/settings.html'); await q.waitForSelector('#rmActions button', { timeout: 8000 }); return q;
  };
  let q = await pc({});
  const karte = () => q.innerText('#rmCard');
  await q.locator('#rmActions button').first().click(); await q.waitForTimeout(200);
  assert.deepStrictEqual(await q.evaluate(() => window.__rufe), [['removalSend', null]]);
  if (SPRACHE === 'de') { assert.ok(/verschickt nichts von allein/.test(await karte())); assert.ok(/Text kopiert/.test(await karte())); assert.ok(!/gesendet/.test(await karte())); }
  await q.locator('#rmCard').scrollIntoViewIfNeeded(); await bild(q, '4-computer');
  await q.fill('#rmActions input', '123 456'); await q.locator('#rmActions input + button').click(); await q.waitForTimeout(150);
  assert.ok(!/\bMac\b/.test(await karte()), 'unter Windows kein «Mac»'); await bild(q, '5-computer-falscher-code');
  q = await pc({ email: 'a@example.ch', meldung: true }); await q.locator('#rmActions button').first().click(); await q.waitForTimeout(200);
  assert.strictEqual(await q.locator('#rmActions button').count(), 4); await bild(q, '6-computer-mail');
  q = await pc({ codes: false }); await q.locator('#rmActions button').first().click(); await q.waitForTimeout(200);
  assert.strictEqual(await q.locator('#rmActions input').count(), 0, 'ohne Freigabe-Codes kein Code-Feld');

  // Nachricht: jeder Absatz ist übersetzt und unter Windows ohne «Mac»; der Link trägt Kennung und Zeitpunkt des Antrags
  const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8'), fn = main.slice(main.indexOf('async function removalText('), main.indexOf('async function removalWait('));
  const text = await new Function('i18n', 'settings', 'removalState', 'begleiter', 'begleiterName', fn + 'return removalText(true);')(i18n, { waechterFrage: async () => ({ ergebnis: 'ok', k: lukas.p }) }, () => ({ gesendetAm: t }), begleiter, () => 'Lukas');
  assert.ok(!/\bMac\b/.test(text), text); assert.strictEqual(text.split('\n\n').length, 6);
  assert.deepStrictEqual(begleiter.dec(text.split('#x=')[1]), { n: 'Lukas', t, p: lukas.p });
  if (BILDER) fs.writeFileSync(path.join(BILDER, 'nachricht.txt'), text);
  await br.close(); server.close(); console.log('antrag-begleiter-test: ok');
})().catch(e => { console.error(e); process.exit(1); });
