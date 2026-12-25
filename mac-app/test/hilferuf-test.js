// Hilferuf: Die Mitteilung öffnet im Begleiter eine eigene Seite mit «Anrufen» und fertigen Nachrichten. Die Nummer kommt
// verschlüsselt mit oder wird einmal eingetragen, liegt mit PIN verschlüsselt und steht nie in der Liste der Meldungen.
// Aufruf: node test/hilferuf-test.js [Bilderordner] [Sprache]
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const totp = require('../lib/totp'), { personKennung } = require('../lib/meldung');
global.window = {}; const { international } = require('../ui/helfer.js'); delete global.window;
const BILDER = process.argv[2], SPRACHE = process.argv[3] || 'de', MIN = 60000;
const WEB = path.join(__dirname, '..', '..', 'begleiter'), UI = path.join(__dirname, '..', 'ui');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const person = (id, name) => { const key = crypto.randomBytes(20); return { p: personKennung(key), s: { id, key: totp.base32(key), name, berichte: [], anfragen: [], erm: [] } }; };

(async () => {
  const server = http.createServer((q, r) => {
    const [, wo, ...rest] = q.url.split('?')[0].split('/'), n = rest.join('/') || 'index.html';
    fs.readFile(path.join(wo === 'ui' ? UI : WEB, n), (e, b) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MIME[path.extname(n)] || 'application/octet-stream'); r.end(b); });
  });
  await new Promise(f => server.listen(0, '127.0.0.1', f));
  const U = `http://127.0.0.1:${server.address().port}`;
  let br; try { br = await chromium.launch(); } catch { br = await chromium.launch({ channel: 'chrome' }); }
  const bild = async (p, n) => { if (BILDER) { await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(BILDER, SPRACHE + '-' + n + '.png'), fullPage: true }); } };
  const lukas = person('lukas', 'Lukas'), anna = person('anna', 'Anna');

  // ---------- Dienst im Hintergrund (sw.js) ----------
  {
    const kv = new Map([['personen', { [lukas.p]: { name: 'Lukas', id: 'lukas' } }]]), hoerer = {}, gezeigt = [];
    const S = new Function('self', 'indexedDB', fs.readFileSync(path.join(WEB, 'speicher.js'), 'utf8') + '; return self.LumenSpeicher || LumenSpeicher;')({}, {});
    const self = { addEventListener: (n, f) => { hoerer[n] = f; }, clients: { matchAll: async () => [] }, registration: { showNotification: async (t, o) => { gezeigt.push([t, o]); } } };
    new Function('self', 'importScripts', 'LumenSpeicher', 'location', 'caches', fs.readFileSync(path.join(WEB, 'sw.js'), 'utf8'))(self, () => {}, { ...S, lesen: async (k, s) => kv.has(k) ? kv.get(k) : s, schreiben: async (k, v) => { kv.set(k, v); } }, {}, {});
    const push = async m => { let w; hoerer.push({ data: { json: () => m }, waitUntil: x => { w = x; } }); await w; return gezeigt.pop(); };
    const z = Date.now();
    let [t, o] = await push({ v: 1, t: 'hilfe', k: '', d: 0, z, g: 'Mac', p: lukas.p, x: { nr: '079 123 45 67<b>', l: 'CH' } });
    assert.strictEqual(t, 'Lukas bittet dich um Hilfe'); assert.match(o.body, /Tippe hier, um anzurufen/); assert.strictEqual(o.data.ziel, './#hilferuf/' + lukas.p); assert.ok(o.requireInteraction);
    [t, o] = await push({ v: 1, t: 'hilfe', k: '', d: 0, z, g: 'Mac', p: lukas.p }); assert.match(o.body, /um dich zu melden/); // ältere Lumen-Fassung ohne Nummer
    const e = kv.get('hilferufEingang'); assert.deepStrictEqual([e[0].nr, e[0].l, e[1].nr], ['079 123 45 67', 'CH', undefined]);
    assert.ok(!JSON.stringify(kv.get('meldungen')).includes('079'), 'Nummer nicht in der Liste der Meldungen');
    assert.ok(!('nr' in S.nummer({ nr: 'javascript:1' })) && !('nr' in S.nummer(null)));
  }

  // ---------- Begleiter ----------
  const handy = async (personen, mehr = {}) => {
    const c = await br.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, locale: 'de-CH' }), p = await c.newPage(); p.fehler = []; p.on('pageerror', e => p.fehler.push(e.message));
    // tel:, sms: und WhatsApp nicht wirklich öffnen, nur merken
    await p.addInitScript(() => { window.auf = []; document.addEventListener('click', e => { const a = e.target.closest('a[data-getan]'); if (a) { e.preventDefault(); window.auf.push(a.getAttribute('href')); } }, true);
      // «Speichern und anrufen» geht über location.href: Im vollen Chrome (GitHub) fragt sonst ein Dialog nach der Telefon-App und schluckt den nächsten Klick
      navigation.addEventListener('navigate', e => { if (/^tel:/.test(e.destination.url)) { e.preventDefault(); window.auf.push(e.destination.url); } }); });
    await p.goto(U + '/b/index.html'); await p.evaluate(([S, l]) => { localStorage.setItem('lbSprache', l); localStorage.setItem('lumenBegleiter', JSON.stringify(S)); }, [{ personen: personen.map(x => x.s), aktiv: personen[0].s.id, ...mehr }, SPRACHE]);
    p.auf = async h => { await p.goto('about:blank'); await p.goto(U + '/b/index.html' + h); await p.waitForSelector('#app h1'); await p.waitForTimeout(250); };
    p.ein = r => p.evaluate(r => LumenSpeicher.schreiben('hilferufEingang', [r]), r);
    p.stand = () => p.evaluate(() => JSON.parse(localStorage.getItem('lumenBegleiter')));
    return p;
  };
  const de = SPRACHE === 'de';
  let p = await handy([anna, lukas]); await p.auf('#heute');
  // Mitteilung angetippt: Die Kennung entscheidet, um wen es geht
  await p.ein({ p: lukas.p, z: Date.now(), an: Date.now(), nr: '079 123 45 67', l: 'CH' });
  await p.auf('#hilferuf/' + lukas.p); await p.waitForSelector('.ruf');
  assert.match(await p.innerText('h1'), /Lukas/); assert.strictEqual(await p.getAttribute('.ruf', 'href'), 'tel:+41791234567'); await bild(p, '1-jetzt');
  if (!de) { const t = await p.innerText('#app'); assert.ok(!/braucht dich|anrufen|Du musst|Kannst du|Ich bin|Halte durch|Nummer ändern|Später|gerade eben/.test(t), 'noch Deutsch: ' + t); }
  assert.strictEqual(await p.locator('.rufsatz').count(), 3); await p.click('.rufsatz summary'); await bild(p, '2-nachricht');
  const wa = await p.getAttribute('.rufsatz a', 'href'), sms = await p.getAttribute('.rufsatz a:nth-child(2)', 'href');
  assert.match(wa, /^https:\/\/wa\.me\/41791234567\?text=./); assert.match(sms, /^sms:\+41791234567\?&body=./);
  if (de) assert.strictEqual(new URL(wa).searchParams.get('text'), 'Ich bin für dich da. Ich rufe dich gleich an.');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nichts ragt hinaus');
  // Nicht angerufen: bleibt auf «Heute» zuoberst, auch wenn Anna gewählt ist
  await p.auf('#heute'); await p.click('[data-person="anna"]'); assert.strictEqual(await p.locator('.rufkarte').count(), 1); await bild(p, '3-heute');
  assert.ok(await p.evaluate(() => document.querySelector('.rufkarte').getBoundingClientRect().top < document.getElementById('c').getBoundingClientRect().top));
  await p.click('.rufkarte'); await p.waitForSelector('.ruf'); await p.click('.ruf'); await p.waitForSelector('#hrOk'); assert.deepStrictEqual(await p.evaluate(() => window.auf), ['tel:+41791234567']); await bild(p, '4-danach');
  await p.click('#hrNoch'); await p.waitForSelector('.ruf'); await p.click('.ruf'); await p.click('#hrOk'); await p.waitForSelector('#c'); assert.strictEqual(await p.locator('.rufkarte').count(), 0, 'erledigt');
  // Neuer Ruf ohne Nummer: die alte bleibt; später als eine Stunde andere Worte
  await p.ein({ p: lukas.p, z: Date.now() + 1, an: 0 }); await p.auf('#heute'); assert.strictEqual(await p.locator('.rufkarte').count(), 1); assert.strictEqual((await p.stand()).personen[1].nr, '079 123 45 67');
  await p.evaluate(h => { const s = JSON.parse(localStorage.getItem('lumenBegleiter')); s.personen[1].hilferuf.z -= h; localStorage.setItem('lumenBegleiter', JSON.stringify(s)); }, 180 * MIN);
  await p.auf('#hilferuf/' + lukas.p); if (de) assert.match(await p.innerText('#app'), /hat dich um Hilfe gebeten[\s\S]*Melde dich trotzdem/); await bild(p, '5-spaeter');
  await p.evaluate(h => { const s = JSON.parse(localStorage.getItem('lumenBegleiter')); s.personen[1].hilferuf.z -= h; localStorage.setItem('lumenBegleiter', JSON.stringify(s)); }, 8 * 1440 * MIN);
  await p.auf('#heute'); assert.strictEqual(await p.locator('.rufkarte').count(), 0, 'nach einer Woche weg');
  assert.deepStrictEqual(p.fehler, []);
  // Ohne Nummer: einmal eintragen
  p = await handy([lukas]); await p.auf('#heute'); await p.ein({ p: lukas.p, z: Date.now(), an: 0 }); await p.auf('#hilferuf/' + lukas.p); await p.waitForSelector('#hrNr'); await bild(p, '6-ohne-nummer');
  assert.match(await p.getAttribute('.rufsatz a', 'href'), /^https:\/\/wa\.me\/\?text=/);
  await p.click('#hrSpeichern'); assert.ok(await p.innerText('#hrF')); await p.fill('#hrNr', '+49 151 2345678'); await p.click('#hrSpeichern'); await p.waitForSelector('#hrOk');
  assert.strictEqual((await p.stand()).personen[0].nr, '+49 151 2345678'); assert.deepStrictEqual(await p.evaluate(() => window.auf), ['tel:+491512345678']); await p.click('#hrNoch'); assert.strictEqual(await p.getAttribute('.ruf', 'href'), 'tel:+491512345678');
  await p.click('#hrAendern'); await p.waitForSelector('#hrNr'); assert.deepStrictEqual(p.fehler, []);
  // Kein Hilferuf: normale Seite
  p = await handy([lukas]); await p.auf('#hilferuf'); await p.waitForSelector('#c'); assert.strictEqual(await p.locator('.ruf').count(), 0);
  // Mit PIN: zuerst entsperren, die Nummer liegt nur verschlüsselt
  p = await handy([lukas]); await p.auf('#heute');
  await p.auf('#hilfe'); await p.evaluate(() => { for (let d = document.getElementById('pn'); d; d = d.parentElement) if (d.tagName === 'DETAILS') d.open = true; });
  await p.fill('#pn', '1234'); await p.click('#pnOk'); await p.waitForFunction(() => JSON.parse(localStorage.getItem('lumenBegleiter')).pin);
  await p.ein({ p: lukas.p, z: Date.now(), an: 0, nr: '079 123 45 67', l: 'CH' });
  await p.goto('about:blank'); await p.goto(U + '/b/index.html#hilferuf/' + lukas.p); await p.waitForSelector('#app input'); await p.waitForTimeout(300);
  assert.ok(!(await p.innerText('#app')).includes('079')); assert.strictEqual((await p.evaluate(() => LumenSpeicher.lesen('hilferufEingang', []))).length, 1, 'wartet, bis entsperrt ist');
  assert.strictEqual((await p.evaluate(() => LumenSpeicher.lesen('personen', {})))[lukas.p]?.name, 'Lukas', 'Name bleibt für Mitteilungen, auch gesperrt');
  await p.fill('#app input', '1234'); await p.click('#app button'); await p.waitForSelector('.ruf'); await p.waitForTimeout(300);
  assert.ok(!JSON.stringify(await p.stand()).includes('079 123'), 'verschlüsselt'); assert.strictEqual((await p.evaluate(() => LumenSpeicher.lesen('hilferufEingang', []))).length, 0);
  await p.goto('about:blank'); await p.goto(U + '/b/index.html#hilferuf/' + lukas.p); await p.fill('#app input', '1234'); await p.click('#app button'); await p.waitForSelector('.ruf'); assert.match(await p.innerText('.ruf'), /079 123 45 67/);
  // Landesvorwahl: gleich wie in Lumen
  const teil = /const VORWAHL = [\s\S]*?\n}\n/.exec(fs.readFileSync(path.join(WEB, 'app.js'), 'utf8'))[0], dort = new Function(teil + '; return international;')();
  for (const [n, l] of [['079 123 45 67', 'CH'], ['0041 79 123 45 67', 'CH'], ['+39 333 1234567', 'IT'], ['333 1234567', 'IT'], ['06 1234567', 'IT'], ['(415) 555-0100', 'US'], ['612 345 678', 'ES'], ['0151 2345678', 'DE'], ['0151 2345678', ''], ['', 'CH']])
    assert.strictEqual(dort(n, l), international(n, l), n + ' ' + l);
  assert.deepStrictEqual(p.fehler, []);

  // ---------- Eigene Nummer in Lumen (Notfall und Tagebuch) ----------
  const c = await br.newContext({ viewport: { width: 420, height: 500 }, deviceScaleFactor: 2 }); p = await c.newPage(); await p.goto(U + '/ui/helfer.css');
  await p.setContent('<link rel="stylesheet" href="helfer.css"><div id="b"></div>'); await p.addScriptTag({ path: path.join(UI, 'helfer.js') });
  await p.evaluate(() => { window.meine = ''; return lumenMeineNummer(document.getElementById('b'), async (cmd, arg) => { if (cmd === 'meineNummer') window.meine = arg; return { helfer: [], meine: window.meine, wege: {} }; }); });
  await p.click('#b button'); await p.click('.h-knoepfe button:last-child'); assert.ok(await p.innerText('.h-err')); await p.fill('#b input', '079 123 45 67'); await bild(p, '7-eigene-nummer'); await p.press('#b input', 'Enter');
  await p.waitForSelector('.h-meinzeile b'); assert.strictEqual(await p.evaluate(() => window.meine), '079 123 45 67');
  await p.click('#b button'); await p.click('#b > button'); await p.waitForFunction(() => window.meine === '');
  await br.close(); server.close(); console.log('hilferuf-test: ok');
})().catch(e => { console.error(e); process.exit(1); });
