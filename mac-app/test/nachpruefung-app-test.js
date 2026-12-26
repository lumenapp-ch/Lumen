// Nachprüfung verdächtiger Adressen in der echten App (main.js nachpruefen, lib/nachpruefung.js): Ein Server hier spielt mehrere Websites.
// Harmloses geht auf, Unpassendes, Unlesbares und Weitergeleitetes bleibt zu. Unter Linux: xvfb-run -a node test/nachpruefung-app-test.js
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const HAUS = '<p>Wood is a quintessential building material in Canadian housing. The architects opened the kitchen to the garden, replaced the old windows and added a staircase made of maple. Upstairs there are two bedrooms, a bathroom and a small office with a view of the lake. The family wanted more daylight, so the roof received three skylights.</p><p>Next week we visit a cottage in Nova Scotia that was built in 1910 and renovated by its owners over five years. They kept the brick fireplace, insulated the walls and painted the facade in dark green. Our editors choose one house every month for the magazine.</p>';
const SCHLECHT = '<p>Watch free porn videos with hot babes and hardcore sex scenes in HD, updated every day.</p>'.repeat(12);
const seite = (t, x) => `<!DOCTYPE html><html><head><title>${t}</title></head><body><h1>${t}</h1>${x}</body></html>`;
(async () => {
  const abrufe = [];
  const srv = http.createServer((q, a) => {
    const host = q.headers.host.split(':')[0]; abrufe.push(host + q.url);
    if (host === 'umleitung-porn.example') { a.writeHead(302, { Location: 'http://harmlos.example/' }); return a.end(); }
    if (host === 'stumm-porn.example') return; // antwortet nie
    a.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (host === 'filmporn.example') return a.end(seite('Free videos', SCHLECHT));
    if (host === 'gemischt-porn.example') return a.end(q.url === '/' ? seite('Free videos', SCHLECHT) : seite('Canadian houses', HAUS)); // harmlose Unterseite, Startseite nicht
    if (host === 'zeitung.example') return a.end(seite('Porn star turned architect: how the kitchen of the lake house was built', HAUS));
    if (host === 'anzeigen.example') return a.end(seite('Willkommen', '<p>Geile Amateurinnen zeigen dir vor der Cam alles, was du sehen willst. Melde dich gratis an und chatte mit versauten Frauen aus deiner Nähe. Sexkontakte ohne Abo, private Nacktbilder und Videos jeden Tag neu. Unsere Girls ziehen sich live für dich aus und erfüllen dir jeden Wunsch. Tausende Männer sind schon dabei und haben jede Nacht heisse Sexdates. Registriere dich jetzt kostenlos und such dir eine Frau für heute Nacht aus, diskret und schnell.</p>'));
    a.end(seite('Canadian houses and design', HAUS));
  }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const port = srv.address().port;
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-nachpruefung-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  const env = { ...process.env, HOME: home, LUMEN_TEST: '1' }; delete env.XDG_CONFIG_HOME;
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox', '--no-proxy-server', `--host-resolver-rules=MAP *.example 127.0.0.1`], env });
  const fenster = re => app.windows().find(x => !x.isClosed() && re.test(x.url()));
  const gehe = async (url, ms = 1800) => { await fenster(/browser\.html/).evaluate(u => window.lumen.ui('navigate', u), url); await w(ms); };
  const adressen = () => app.windows().filter(x => !x.isClosed()).map(x => x.url()).join(' ');
  const u = (h, p = '/') => `http://${h}:${port}${p}`;
  try {
    await w(5000); await app.evaluate(() => { global.__lumenTest.setS({ setupDone: true, modus: 'kampf' }); });
    await gehe(u('www.houseporn.example', '/design/'));
    assert.ok(/houseporn\.example/.test(adressen()) && !/blocked\.html/.test(adressen()), 'harmlose Seite mit Wort im Namen geht auf: ' + adressen());
    assert.ok(abrufe.includes('www.houseporn.example/'), 'auch die Startseite wurde gelesen');
    const n = abrufe.filter(x => x === 'www.houseporn.example/').length;
    await gehe(u('www.houseporn.example', '/zwei')); assert.ok(/\/zwei/.test(adressen()), 'zweite Seite');
    assert.strictEqual(abrufe.filter(x => x === 'www.houseporn.example/').length, n, 'geprüft wird nur einmal');
    // Urteil über den ganzen Text (chrome-erweiterung/src/seitenmodell.js) in der gebauten Seitenprüfung
    const gesperrt = async h => { await gehe(u(h), 2500); return /blocked\.html#text/.test(adressen()) ? true : adressen().includes(h) ? false : adressen(); };
    assert.strictEqual(await gesperrt('zeitung.example'), false, 'ein Wort im Titel sperrt keinen sachlichen Bericht');
    assert.strictEqual(await gesperrt('anzeigen.example'), true, 'Sexanzeigen ohne eindeutigen Titel bleiben zu');
    // Zuletzt, weil mehrere solche Versuche die Notfall-Pause auslösen
    for (const [h, p, ms] of [['filmporn.example', '/'], ['gemischt-porn.example', '/haus'], ['umleitung-porn.example', '/'], ['stumm-porn.example', '/', 9500]]) {
      await gehe(u('www.houseporn.example', '/zwei')); await gehe(u(h, p), ms);
      assert.ok(/blocked\.html/.test(adressen()) && !adressen().includes(h), h + ' bleibt zu: ' + adressen());
    }
    await gehe(u('chaturbate.example')); assert.ok(!abrufe.some(x => x.startsWith('chaturbate')), 'sichere Sperren werden nicht abgerufen');
    console.log('Nachprüfung in der App: alles in Ordnung');
  } finally { await app.close().catch(() => {}); srv.closeAllConnections(); srv.close(); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
