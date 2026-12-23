// Tabs anheften/gruppieren/suchen, Lesezeichen-Ordner, Übernahme, Später lesen und Betrugswarnung in der echten App.
// Unter Linux mit Bildschirm: xvfb-run -a node test/tabs-lesezeichen-app-test.js [Ordner für Bilder]
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { _electron } = require('playwright');
const betrug = require('../lib/betrug');
const w = ms => new Promise(r => setTimeout(r, ms));
const bilder = process.argv[2];
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-tabs-')), daten = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(daten, { recursive: true });
  const lies = n => JSON.parse(fs.readFileSync(path.join(daten, n), 'utf8'));
  const schreib = (n, d) => fs.writeFileSync(path.join(daten, n), JSON.stringify(d));
  schreib('settings.json', { setupDone: true }); schreib('darstellung.json', { sprache: 'de' }); schreib('werkzeuge.json', { leisteGefragt: true }); schreib('einfuehrung.json', {});
  // Chrome mit einem Lesezeichen-Ordner (Ort wie am Mac; unter Linux nimmt Lumen denselben)
  const chrome = process.platform === 'win32' ? path.join(home, 'AppData', 'Local', 'Google', 'Chrome', 'User Data', 'Default') : path.join(home, 'Library', 'Application Support', 'Google', 'Chrome', 'Default');
  fs.mkdirSync(chrome, { recursive: true });
  fs.writeFileSync(path.join(chrome, 'Bookmarks'), JSON.stringify({ roots: { bookmark_bar: { type: 'folder', children: [{ type: 'url', url: 'https://www.srf.ch/meteo', name: 'Meteo' }, { type: 'url', url: 'https://www.pornhub.com/', name: 'X' }, { type: 'folder', name: 'Rezepte', children: [{ type: 'url', url: 'https://example.org/kuchen', name: 'Apfelkuchen' }] }] } } }));
  const srv = http.createServer((q, r) => {
    if (q.url === '/betrug.bin') return r.end(betrug.bauen(['127.0.0.2', 'paket.example']));
    r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(`<title>Seite ${q.url.slice(1) || 'Start'}</title><article>${'Wort '.repeat(900)}</article><a id="l" target="_blank" href="/kind">Kind</a>`);
  }).listen(0, '0.0.0.0');
  await w(100);
  const port = srv.address().port, basis = 'http://127.0.0.1:' + port;
  const env = { ...process.env, HOME: home, LUMEN_TEST: '1', LUMEN_BETRUG_URL: basis + '/betrug.bin' }; delete env.XDG_CONFIG_HOME;
  if (process.platform === 'win32') { env.USERPROFILE = home; env.LOCALAPPDATA = path.join(home, 'AppData', 'Local'); }
  const start = () => _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env });
  const seite = async (app, re) => { for (let i = 0; i < 40; i++) { const p = app.windows().find(x => re.test(x.url())); if (p) return p; await w(150); } throw new Error('Seite fehlt: ' + re); };
  // bereit: die Leiste antwortet und die Startanimation ist vorbei
  const bereit = async app => { const b = await seite(app, /browser\.html/); for (let i = 0; i < 60; i++) { const s = await b.evaluate(() => window.lumen.ui('state')).catch(() => null); if (s && s.tabs.length && !s.overlay) break; await w(150); } await w(2000); return b; };
  let app = await start();
  try {
    let bar = await bereit(app);
    const ui = (c, a) => bar.evaluate(([c, a]) => window.lumen.ui(c, a), [c, a]);
    const st = async () => (await ui('state'));
    const oeffne = async p => { await ui('openLink', basis + p); await w(700); return (await st()).tabs.find(t => t.active).id; };
    const a = await oeffne('/a'), b = await oeffne('/b'), c = await oeffne('/c'), d = await oeffne('/d');

    // Menüs werden in der Prüfung nicht gezeigt, sondern gemerkt und direkt ausgelöst
    await app.evaluate(({ Menu }) => { const bau = Menu.buildFromTemplate; Menu.buildFromTemplate = t => { const m = bau.call(Menu, t); m.popup = () => { global.__menue = m; }; return m; }; });
    const waehle = async (...pfad) => { const ok = await app.evaluate((_, pfad) => { let m = global.__menue, x = null; for (const p of pfad) { x = m && m.items.find(i => i.label.includes(p)); m = x && x.submenu; } if (!x) return false; x.click(); return true; }, pfad); assert.ok(ok, 'Menüpunkt fehlt: ' + pfad.join(' › ')); await w(300); };

    // 1. Anheften: ganz links, ohne ×
    await ui('tabMenue', c); await waehle('anheften');
    let s = await st(); assert.strictEqual(s.tabs[0].id, c); assert.ok(s.tabs[0].fest);
    assert.strictEqual(await bar.$$eval('.tab.fest .x', l => l.length), 0);

    // 2. Gruppe anlegen, Namen eintippen, zweiten Tab dazu, einklappen
    await ui('tabMenue', b); await waehle('Tab-Gruppe', 'Neue Gruppe'); await w(300);
    await bar.keyboard.type('Ferien'); await bar.keyboard.press('Enter'); await w(300);
    s = await st(); const g = s.gruppen[0]; assert.strictEqual(g.name, 'Ferien');
    await ui('tabMenue', d); await waehle('Tab-Gruppe', 'Ferien');
    s = await st(); assert.deepStrictEqual(s.tabs.filter(t => t.gruppe === g.id).map(t => t.id), [b, d]);
    if (bilder) { await w(400); await bar.screenshot({ path: path.join(bilder, 'tabs.png') }); }
    // Link aus einem Tab der Gruppe: der neue Tab gehört dazu
    await ui('activate', d); await w(300);
    await app.evaluate(({ webContents }, u) => webContents.getAllWebContents().find(x => x.getURL() === u).executeJavaScript("document.getElementById('l').click()", true), basis + '/d'); await w(900);
    s = await st(); assert.strictEqual(s.tabs.find(t => /kind/.test(t.url)).gruppe, g.id, 'Kind-Tab in der Gruppe');
    await ui('gruppeKlappen', g.id); await w(400);
    s = await st(); assert.ok(s.gruppen[0].zu); assert.ok(!s.tabs.find(t => t.active).gruppe, 'offener Tab ausserhalb der zugeklappten Gruppe');
    assert.match(await bar.$eval('.gruppe', e => e.textContent), /Ferien · 3/);
    await ui('activate', b); await w(300); assert.ok(!(await st()).gruppen[0].zu, 'Wechsel in die Gruppe klappt sie auf');

    // 3. Tab-Liste mit Suche und Geschlossenen
    await ui('closeTab', a); await w(500);
    await bar.click('#tabListe'); let l = await seite(app, /tabliste\.html/); await w(500);
    assert.match(await l.innerText('#liste'), /Vor Kurzem geschlossen[\s\S]*Seite a/);
    if (bilder) await l.screenshot({ path: path.join(bilder, 'tabliste.png'), omitBackground: true });
    await l.fill('#suche', 'ferien /d'); await w(200); assert.strictEqual(await l.$$eval('.z', x => x.length), 1);
    await l.press('#suche', 'Enter').catch(() => {}); /* die Liste schliesst sich dabei */ await w(500);
    assert.strictEqual((await st()).tabs.find(t => t.active).id, d);
    assert.ok(!app.windows().some(x => /tabliste/.test(x.url())), 'Liste ist zu');

    // 4. Später lesen mit Lesezeit
    await ui('mehrMenu'); await waehle('Später lesen'); await w(600);
    let sp = lies('spaeter-lesen.json').liste; assert.strictEqual(sp[0].url, basis + '/d'); assert.strictEqual(sp[0].min, 4); assert.strictEqual(sp[0].gelesen, 0);

    // 5. Seite: Übernahme aus Chrome, Gesperrtes bleibt weg, Ordner ändern
    await ui('mehrMenu'); await waehle('Lesezeichen und Später lesen'); let p = await seite(app, /lesezeichen\.html/); await w(500);
    assert.match(await p.innerText('#spListe'), /Seite d[\s\S]*Heute gemerkt · 4 Min\./);
    if (bilder) await p.screenshot({ path: path.join(bilder, 'spaeter.png') });
    await p.click('#wLz'); await p.click('#imp'); await p.click('#impWahl button:has-text("Chrome")'); await w(600);
    assert.match(await p.innerText('#meld'), /2 Lesezeichen übernommen\.[\s\S]*1 Seite ist in Lumen gesperrt/);
    let bm = lies('bookmarks.json'); assert.strictEqual(bm.find(x => /meteo/.test(x.url)).ordner, 'Chrome'); assert.strictEqual(bm.find(x => /kuchen/.test(x.url)).ordner, 'Rezepte'); assert.ok(!bm.some(x => /pornhub/.test(x.url)));
    if (bilder) await p.screenshot({ path: path.join(bilder, 'lesezeichen.png') });
    await p.click('.z:has-text("Wikipedia") .mini:has-text("Ändern")'); await w(200); await p.fill('.form label:nth-child(2) input', 'Schule'); await p.keyboard.press('Enter'); await w(400);
    assert.strictEqual(lies('bookmarks.json').find(x => /wikipedia/.test(x.url)).ordner, 'Schule');
    assert.deepStrictEqual(await bar.$$eval('.bm.ordner span', x => x.map(y => y.textContent)), ['Schule', 'Chrome', 'Rezepte']);
    await ui('lzOrdner', 'Rezepte'); assert.strictEqual(await app.evaluate(() => global.__menue.items[0].label), 'Apfelkuchen');

    // 6. Betrugswarnung: zurückhalten, zurück, trotzdem öffnen
    for (let i = 0; i < 40 && !fs.existsSync(path.join(daten, 'betrug.bin')); i++) await w(500);
    assert.ok(fs.existsSync(path.join(daten, 'betrug.bin')), 'Liste ist da');
    if (process.platform === 'linux') { // 127.0.0.2 gibt es ohne Einrichtung nur unter Linux
      await ui('activate', d); await w(300);
      const warnung = async () => { const f = await seite(app, /betrug\.html/); await f.waitForFunction(() => document.getElementById('host').textContent); await w(300); return f; }; // Knöpfe sind bereit
      await ui('navigate', 'http://127.0.0.2:' + port + '/konto'); let f = await warnung();
      assert.strictEqual(await f.innerText('#host'), '127.0.0.2');
      if (bilder) await f.screenshot({ path: path.join(bilder, 'betrug.png') });
// Auf langsamen Rechnern dauert es länger: warten, bis die Adresse da ist und die Seite fertig geladen hat
      const bis = async (re, was) => {
        let t; for (let i = 0; i < 60; i++) { t = (await st()).tabs.find(x => x.active); if (re.test(t.url) && !t.loading) return w(300); await w(200); }
        assert.match(t.url, re, was);
      };
      await f.click('#zurueck'); await bis(/\/d$/, 'Zurück von der Warnung');
      await ui('navigate', 'http://127.0.0.2:' + port + '/konto'); await warnung(); await ui('back'); await bis(/\/d$/, 'Zurück in der Leiste');
      await ui('navigate', 'http://127.0.0.2:' + port + '/konto'); f = await warnung(); await f.click('#oeffnen');
      await bis(/127\.0\.0\.2.*konto/, 'Trotzdem öffnen');
      await ui('back'); await bis(/\/d$/, 'Zurück überspringt die Warnung');
    }

    // 7. Neustart: Anheftung und Gruppe sind wieder da
    await w(2800); await app.close(); app = await start(); bar = await bereit(app); s = await st();
    assert.ok(s.tabs[0].fest && /\/c$/.test(s.tabs[0].url), 'angehefteter Tab wieder da'); assert.strictEqual(s.gruppen[0].name, 'Ferien'); assert.strictEqual(s.tabs.filter(t => t.gruppe === s.gruppen[0].id).length, 3);
    console.log('Tabs, Lesezeichen, Später lesen, Betrugswarnung: alles in Ordnung');
  } finally { await app.close().catch(() => {}); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
