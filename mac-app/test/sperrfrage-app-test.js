// «War diese Sperre richtig?» auf der Sperrseite, in der echten App: kommt nur nach einer Text-Sperre, sendet erst nach «Einverstanden und
// senden», meldet die Adresse ohne Zusätze und öffnet nie etwas. Unter Linux: xvfb-run -a node test/sperrfrage-app-test.js [Bilderordner]
const assert = require('assert');
const fs = require('fs'), http = require('http'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), BILDER = process.argv[2];
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-rf-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  const schreib = (n, x) => fs.writeFileSync(path.join(ud, n), JSON.stringify(x));
  schreib('settings.json', { setupDone: true, pinHash: 'x' }); schreib('werkzeuge.json', { leisteGefragt: true }); schreib('einfuehrung.json', {}); schreib('darstellung.json', { name: 'Lukas', sprache: 'de', anim: false });
  const satz = 'Gratis Pornos und Sexvideos ansehen, die besten Pornofilme mit nackten Frauen. ';
  const server = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(`<title>Pornos gratis</title><h1>Pornofilme und Sexvideos</h1><p>${satz.repeat(20)}</p>`); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server', `--host-resolver-rules=MAP garten.test 127.0.0.1:${server.address().port},MAP * 127.0.0.1:9`], env: { ...process.env, LUMEN_TEST: '1', TZ: 'Europe/Zurich', HOME: home, XDG_CONFIG_HOME: path.join(home, '.config') } });
  const js = code => app.evaluate(async ({ webContents }, c) => { const x = webContents.getAllWebContents().find(z => z.getURL().includes('app/blocked.html')); return x ? x.executeJavaScript(c, true) : null; }, code);
  const bis = async (code, was) => { for (let i = 0; i < 80; i++) { if (await js(code).catch(() => false)) return; await w(150); } throw new Error('nicht eingetroffen: ' + was); };
  const laden = u => app.evaluate(({ webContents }, u) => { webContents.getAllWebContents().find(z => /app\/(start|blocked)\.html/.test(z.getURL())).loadURL(u).catch(() => {}); }, u);
  const da = '!document.getElementById("rf").classList.contains("hidden")', knopf = t => js(`[...document.querySelectorAll("#rf button")].find(b => b.textContent.trim() === ${JSON.stringify(t)}).click()`);
  const bild = async n => { if (!BILDER) return; await w(500); const b = await app.evaluate(async ({ webContents }) => (await webContents.getAllWebContents().find(z => z.getURL().includes('app/blocked.html')).capturePage()).toPNG().toString('base64')); fs.writeFileSync(path.join(BILDER, n + '.png'), Buffer.from(b, 'base64')); };
  const seite = 'http://garten.test/beet/tomaten/?suche=geheim#anker', marke = 'window.__alt = 1';
  const sperren = async () => { await js(marke).catch(() => {}); await laden(seite); await bis('location.hash === "#text" && !window.__alt && document.readyState === "complete"', 'Sperrseite'); await w(500); };
  try {
    for (let i = 0; i < 80 && !(await app.evaluate(({ webContents }) => webContents.getAllWebContents().some(z => z.getURL().includes('app/start.html')))); i++) await w(150);
    await w(800);
    await sperren(); await bis(da, 'Frage'); await bild('1-frage');
    await js(`window.__post = []; window.__csp = []; document.addEventListener('securitypolicyviolation', e => __csp.push(e.blockedURI)); window.__echt = window.fetch; window.__ok = false;
      window.fetch = async (u, o) => { __post.push([u, JSON.parse(o.body)]); if (!__ok) return __echt(u, o); return new Response('{"success":true}'); }; 1`);
    await knopf('Nein, ein Irrtum'); await bild('2-nein');
    assert.strictEqual(await js('document.querySelector("#rf .adr").textContent'), 'garten.test/beet/tomaten'); assert.strictEqual(await js('__post.length'), 0);
    await knopf('Einverstanden und senden'); await bis('!document.querySelector("#rf .err").hidden', 'Fehlermeldung ohne Internet'); assert.deepStrictEqual(await js('__csp'), [], 'Schutzregeln der Seite');
    await js('__ok = true; __post.length = 0; 1'); await knopf('Einverstanden und senden'); await bis('/schauen es an/.test(document.querySelector("#rf h2").textContent)', 'Danke'); await bild('3-danke');
    const [[u, p]] = await js('__post'); assert.strictEqual(u, 'https://api.web3forms.com/submit'); assert.strictEqual(p.subject, 'Lumen: Sperre falsch');
    assert.ok(p.message.includes(': garten.test/beet/tomaten\n')); assert.ok(!/geheim|anker|Lukas/.test(JSON.stringify(p)));
    await knopf('Vertrauensperson fragen'); assert.strictEqual(await js('document.getElementById("rel").open'), true);
    // Das «Nein» öffnet nichts: Dieselbe Seite bleibt gesperrt. «Ja» sendet nichts und gibt eine Woche Ruhe
    await sperren(); await bis(da, 'Frage nach der zweiten Sperre'); await js('window.fetch = () => { window.__gesendet = 1; }; 1'); await knopf('Ja, richtig'); assert.ok(!(await js('window.__gesendet')));
    const gemerkt = await js('localStorage.getItem("lumenSperrfrage")'); assert.ok(!gemerkt.includes('garten')); assert.ok(JSON.parse(gemerkt).ruhe > Date.now() + 6 * 86400000);
    await js('localStorage.setItem("lumenSperrfrage", JSON.stringify({ t: [], ruhe: Date.now() + 86400000 }))'); await sperren(); assert.strictEqual(await js(da), false, 'Ruhe nach Ja');
    // Mehrere Sperren kurz hintereinander: keine Frage
    await js('localStorage.setItem("lumenSperrfrage", JSON.stringify({ t: [Date.now() - 60000, Date.now() - 30000], ruhe: 0 }))'); await sperren(); assert.strictEqual(await js(da), false, 'nach mehreren Sperren');
    // Seite der Sperrliste: keine Frage
    await js('localStorage.removeItem("lumenSperrfrage")'); await js(marke); await laden('https://www.pornhub.com/'); await bis('location.hash === "#explizit" && !window.__alt && document.readyState === "complete"', 'Sperrliste'); await w(500); assert.strictEqual(await js(da), false, 'Sperrliste');
    console.log('alle Tests ok');
  } finally { await app.close().catch(() => {}); server.close(); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
