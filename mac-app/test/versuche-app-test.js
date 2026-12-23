// Notfall-Pause von selbst in der echten App: Vorwarnung, Pause, Neustart, Formular bleibt, Weiterleitung zählt nicht (lib/versuche.js).
// Unter Linux: xvfb-run -a node test/versuche-app-test.js  (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = http.createServer((q, a) => { if (q.url.startsWith('/weiter')) { a.writeHead(302, { Location: 'https://www.pornhub.com/' }); return a.end(); } a.setHeader('Content-Type', 'text/html'); a.end('<title>Formular</title><input id="a">'); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const basis = 'http://localhost:' + srv.address().port;
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-versuche-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  const env = { ...process.env, HOME: home, LUMEN_TEST: '1' }; delete env.XDG_CONFIG_HOME;
  const start = () => _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env });
  let app = await start();
  const seite = re => app.windows().find(x => !x.isClosed() && re.test(x.url()));
  const ui = (cmd, arg) => seite(/browser\.html/).evaluate(([c, a]) => window.lumen.ui(c, a), [cmd, arg]);
  const stand = () => app.evaluate(() => ({ ...global.__lumenTest.notfall(), v: global.__lumenTest.versuche() }));
  const foto = async (p, n) => { if (process.env.BILDER) await p.screenshot({ path: path.join(process.env.BILDER, n + '.png') }); };
  try {
    await w(5000); await app.evaluate(() => { global.__lumenTest.setS({ setupDone: true, modus: 'kampf' }); });
    await ui('navigate', basis + '/'); await w(1200);
    const form = seite(/localhost/); await form.fill('#a', 'bleibt da');
    await ui('newTab'); await w(600);
    await ui('navigate', basis + '/weiter'); await w(1000);
    assert.strictEqual((await stand()).v, 0, 'eine Weiterleitung zählt nicht');
    for (const q of ['nackte wahrheit', 'pornosucht hilfe', 'fsk 18 bedeutung', 'xxxlutz']) { await ui('navigate', q); await w(250); }
    assert.strictEqual((await stand()).v, 0, 'Harmloses und Hilfe zählen nicht');
    await ui('navigate', 'nackt'); await w(500); assert.strictEqual((await stand()).v, .5);
    await ui('navigate', 'filme ab 18'); await w(700); assert.strictEqual((await stand()).v, 1);
    await ui('navigate', 'porno'); await w(1500);
    let s = await stand(); assert.deepStrictEqual([s.v, s.overlay], [2, null]);
    const sperr = seite(/blocked\.html/); assert.ok(await sperr.isVisible('#vorw'), 'Vorwarnung auf der Sperrseite'); await foto(sperr, '2-vorwarnung');
    await ui('navigate', 'pornhub.com'); await w(1500);
    s = await stand(); assert.deepStrictEqual([s.v, s.overlay], [0, 'sos'], 'die Pause beginnt von selbst, der Zähler ist leer'); assert.ok(s.rest > 11 * 60e3);
    const f = seite(/browser\.html/); assert.strictEqual(await f.textContent('#sosTitel'), 'Lumen macht Pause'); await foto(f, '2-pause');
    const tb = fs.readFileSync(path.join(dir, 'tagebuch.json'), 'utf8'); assert.ok(!/porno|nackt|filme ab/i.test(tb), 'kein Suchwort im Tagebuch');
    assert.strictEqual(await form.inputValue('#a'), 'bleibt da', 'Formular im anderen Tab bleibt');
    // Neustart: weiter gesperrt
    await app.close(); app = await start(); await w(5000);
    s = await stand(); assert.ok(s.overlay === 'sos' && s.rest > 10 * 60e3, 'nach einem Neustart weiter gesperrt');
    await app.evaluate(() => global.__lumenTest.notfallEnde()); await w(1300);
    const g = seite(/browser\.html/); await ui('state'); await g.reload(); await w(1500); assert.ok(await g.isVisible('#sosDanach')); await foto(g, '2-danach');
    await g.click('#sosWeiter'); await w(400); assert.strictEqual((await stand()).overlay, null);
    console.log('Pause von selbst: alles in Ordnung');
  } finally { await app.close().catch(() => {}); srv.close(); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
