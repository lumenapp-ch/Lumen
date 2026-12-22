// Downloads löschen (22.12.): Papierkorb, nur aus der Liste, zurückgehaltene Datei, alle zusammen, abbrechen.
// Unter Windows mit dem echten Papierkorb, sonst mit einem Ordner als Ersatz.
// Läuft mit Electron und Playwright, unter Linux mit Bildschirm: xvfb-run -a node test/downloads-loeschen-test.js [Ordner für Bilder]
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const bis = async (fn, was, ms = 20000) => { for (const t = Date.now(); Date.now() - t < ms; await w(200)) if (await fn()) return; throw new Error('Zeit abgelaufen: ' + was); };
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-dl-')), bilder = process.argv[2];
  const WIN = process.platform === 'win32', ud = path.join(home, 'Lumen'), ordner = path.join(home, 'Downloads');
  fs.mkdirSync(ud); fs.mkdirSync(ordner);
  fs.writeFileSync(path.join(ud, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  const korb = path.join(home, 'Korb'); fs.mkdirSync(korb);
  const srv = http.createServer((q, r) => {
    const name = decodeURIComponent(q.url.slice(1));
    if (!name) { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<title>Test</title><p>Hallo</p>'); }
    r.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="${name}"`, ...(name === 'langsam.txt' ? { 'Content-Length': 5e6 } : {}) });
    if (name === 'langsam.txt') return r.write('x'.repeat(1e6)); // hört nie auf
    r.end('Einkaufsliste: Brot, Milch, Äpfel.\n');
  }).listen(0);
  const basis = 'http://127.0.0.1:' + srv.address().port;
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--user-data-dir=' + ud, '--no-sandbox'], env: { ...process.env, HOME: home, LUMEN_TEST: '1' } });
  try {
    await bis(() => app.windows().some(x => /browser\.html/.test(x.url())), 'Browserleiste'); await w(5000);
    const bar = app.windows().find(x => /browser\.html/.test(x.url()));
    await bar.click('#addr'); await bar.keyboard.type(basis + '/'); await bar.keyboard.press('Enter'); await w(1500);
    assert.strictEqual(path.resolve(await app.evaluate(({ app: a }) => a.getPath('userData'))), path.resolve(ud)); // nie die echten Daten anfassen
    await app.evaluate(({ app: a }, o) => a.setPath('downloads', o), ordner);
    await app.evaluate(({ shell }, [k, win]) => { const echt = shell.trashItem.bind(shell); shell.trashItem = async p => { if (global.__korbKaputt) throw new Error('belegt'); if (win) return echt(p); process.getBuiltinModule('fs').renameSync(p, process.getBuiltinModule('path').join(k, process.getBuiltinModule('path').basename(p))); }; }, [korb, WIN]);
    const lade = n => app.evaluate(({ webContents }, [b, u]) => webContents.getAllWebContents().find(x => x.getURL().startsWith(b)).downloadURL(u), [basis, basis + '/' + encodeURIComponent(n)]);
    let dl; const seite = async () => { await bis(() => (dl = app.windows().find(x => /downloads\.html/.test(x.url()))), 'Downloads-Fenster'); return dl; };
    const karte = n => dl.locator('.item', { hasText: n });
    const fertig = n => bis(async () => (await dl.evaluate(() => window.lumen.ui('downloads'))).some(d => d.name === n && !d.aktiv), n);
    for (const n of ['a.txt', 'b.txt', 'c.txt', 'd.txt', 'spiel.jar', 'film.torrent']) { await lade(n); await seite(); await fertig(n); }
    const da = n => fs.existsSync(path.join(ordner, n));
    assert.ok(da('a.txt') && da('b.txt'));

    // 1. In den Papierkorb
    await karte('a.txt').locator('.korb').click();
    if (bilder) { await w(400); await dl.screenshot({ path: path.join(bilder, '1-einzeln.png') }); }
    await karte('a.txt').getByText('In den Papierkorb').click(); await bis(async () => !(await karte('a.txt').count()), 'a weg');
    assert.ok(!da('a.txt') && (WIN || fs.existsSync(path.join(korb, 'a.txt'))), 'a liegt im Papierkorb');
    if (WIN) { assert.strictEqual(await karte('b.txt').getByText('Im Explorer').count(), 1, 'Windows-Wörter'); assert.strictEqual(await dl.getByText('Finder').count(), 0); }
    // 2. Nur aus der Liste
    await karte('b.txt').locator('.korb').click(); await karte('b.txt').getByText('Nur aus der Liste').click();
    await bis(async () => !(await karte('b.txt').count()), 'b weg'); assert.ok(da('b.txt'), 'Datei b bleibt');
    // 3. Papierkorb geht nicht: Eintrag und Datei bleiben, Meldung erscheint
    await app.evaluate(() => { global.__korbKaputt = true; });
    await karte('c.txt').locator('.korb').click(); await karte('c.txt').getByText('In den Papierkorb').click();
    await bis(() => karte('c.txt').locator('.st.bad').count(), 'Meldung'); assert.ok(da('c.txt')); await app.evaluate(() => { global.__korbKaputt = false; });
    // 4. Laufenden Download abbrechen und entfernen
    await lade('langsam.txt'); await bis(() => karte('langsam.txt').getByText('Abbrechen').count(), 'Abbrechen-Knopf');
    // 5. Alle: laufende und zurückgehaltene bleiben
    await dl.locator('#alle').click();
    if (bilder) { await w(400); await dl.screenshot({ path: path.join(bilder, '2-alle.png') }); }
    await dl.locator('#allePapier').click(); await bis(async () => !(await karte('c.txt').count()), 'alle weg');
    assert.ok(!da('c.txt') && !da('d.txt') && da('b.txt')); assert.strictEqual(await karte('film.torrent').count(), 0);
    assert.strictEqual(await karte('langsam.txt').count(), 1, 'laufender Download bleibt'); assert.strictEqual(await karte('spiel.jar').count(), 1, 'offene Anfrage bleibt');
    await karte('langsam.txt').getByText('Abbrechen').click(); await fertig('langsam.txt');
    await karte('langsam.txt').locator('.korb').click(); await bis(async () => !(await karte('langsam.txt').count()), 'langsam weg');
    // 6. Zurückgehaltenes Programm: endgültig gelöscht, NICHT im Papierkorb (sonst käme man ohne Freigabe daran)
    const halt = path.join(ud, 'wartende-downloads');
    assert.deepStrictEqual(fs.readdirSync(halt), ['spiel.jar']);
    await karte('spiel.jar').locator('.korb').click();
    if (bilder) { await w(400); await dl.screenshot({ path: path.join(bilder, '3-zurueckgehalten.png') }); }
    await karte('spiel.jar').locator('.weg').getByText('Löschen', { exact: true }).click(); await bis(async () => !(await karte('spiel.jar').count()), 'jar weg');
    assert.deepStrictEqual(fs.readdirSync(halt), []); assert.ok(!fs.existsSync(path.join(korb, 'spiel.jar')) && !da('spiel.jar'));
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(halt + '.json', 'utf8')), []);
    assert.ok(await dl.getByText('Noch keine Downloads.').count());
    console.log('Downloads löschen: alles in Ordnung');
  } finally { await app.close().catch(() => {}); srv.closeAllConnections(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
