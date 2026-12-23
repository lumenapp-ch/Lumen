// Zwei Seiten nebeneinander (21.12.): Aufteilung, Fokus, Griff, Schliessen, und dass Schutz, Sperre und Zeiten für beide Seiten gelten.
// Läuft mit Electron und Playwright, unter Linux mit Bildschirm: xvfb-run -a node test/nebeneinander-test.js  (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-neben-'));
  fs.mkdirSync(path.join(home, '.config', 'Lumen'), { recursive: true });
  const text = n => `<!doctype html><meta charset="utf-8"><title>Seite ${n}</title><body style="font:17px/1.6 Georgia;margin:40px;background:#fff;color:#222"><h1>Seite ${n}</h1>${('<p>' + 'Das ist ein ruhiger Beispieltext zum Vergleichen. '.repeat(6) + '</p>').repeat(5)}<a id="l" href="/drei">Weiter</a>`;
  const srv = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(text(q.url === '/eins' ? 'eins' : q.url === '/zwei' ? 'zwei' : 'drei')); }).listen(0);
  const basis = 'http://127.0.0.1:' + srv.address().port;
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, HOME: home, LUMEN_TEST: '1' } });
  const T = (f, ...a) => app.evaluate((_, [f, a]) => { const x = global.__lumenTest[f](...a); return x === undefined ? null : JSON.parse(JSON.stringify(x)); }, [f, a]);
  const foto = async n => { if (process.env.BILDER) require('child_process').execFileSync('import', ['-window', 'root', path.join(process.env.BILDER, n + '.png')]); };
  try {
    await w(8000);
    await app.evaluate(({ BrowserWindow }) => { for (const x of BrowserWindow.getAllWindows()) if (/wizard/.test(x.webContents.getURL())) x.close(); });
    const bar = app.windows().find(x => /browser\.html/.test(x.url()));
    for (const s of ['eins', 'zwei', 'drei']) await bar.evaluate(u => window.lumen.ui('openLink', u), basis + '/' + s);
    await w(1500);
    let t = await T('tabsAnsicht'); const id = s => t.find(x => x.url.endsWith('/' + s)).id, sicht = () => t.filter(x => x.sichtbar).map(x => x.id).sort();
    const [e, z, d] = ['eins', 'zwei', 'drei'].map(id);

    // 1. Zwei Seiten zu sehen, ohne sich zu überdecken
    await T('teilen', e, z); await w(1500); t = await T('tabsAnsicht');
    assert.deepStrictEqual(sicht(), [e, z].sort(), 'genau die beiden Seiten sind sichtbar');
    let a = t.find(x => x.id === e).b, b = t.find(x => x.id === z).b;
    assert.ok(a.width > 250 && b.width > 250 && a.x + a.width < b.x, 'links und rechts, ohne Überlappung');
    assert.strictEqual(await bar.locator('.tab.paar').count(), 2, 'beide Tabs oben als Paar gezeigt');
    await foto('1-nebeneinander');

    // 2. Klick in eine Seite: Adressleiste gilt für sie
    const seite = s => app.windows().find(x => x.url() === basis + '/' + s);
    await app.evaluate(({ webContents }, u) => webContents.getAllWebContents().find(x => x.getURL() === u).focus(), basis + '/eins'); await w(500);
    assert.strictEqual((await T('teilung')).activeId, e, 'linke Seite ist aktiv');
    assert.ok((await bar.inputValue('#addr')).endsWith('/eins'), 'Adressleiste zeigt die linke Seite');

    // 3. Griff ziehen, Grenzen
    const teiler = app.windows().find(x => /teiler\.html/.test(x.url()));
    const vorher = (await T('teilung')).anteil, g = await teiler.locator('#griff').boundingBox();
    await teiler.evaluate(x => { const s = (el, n, cx, buttons) => el.dispatchEvent(new PointerEvent(n, { clientX: cx, clientY: 300, button: 0, buttons, bubbles: true })); s(document.getElementById('griff'), 'pointerdown', x, 1); for (let i = 1; i <= 5; i++) s(document.body, 'pointermove', x - i * 21.2, 1); s(document.body, 'pointerup', x - 106, 0); }, g.x + 6);
    let nachher; for (let i = 0; i < 20; i++) { await w(200); nachher = await T('teilung'); if (nachher.anteil < vorher - 0.07) break; } assert.ok(nachher.anteil < vorher - 0.07, 'Griff verschiebt die Mitte');
    await foto('2-verschoben');
    await teiler.evaluate(() => window.lumen.ui('teilungAnteil', 0)); await w(300);
    t = await T('tabsAnsicht'); assert.ok(t.find(x => x.id === e).b.width >= 250, 'eine Seite verschwindet nie ganz');
    await bar.evaluate(() => window.lumen.ui('teilungAnteil', 0.9)); await w(200);
    assert.ok((await T('teilung')).anteil < 0.1, 'nur der Griff darf die Breite ändern');

    // 4. Dritter Tab allein, Paar kommt zurück
    await bar.evaluate(i => window.lumen.ui('activate', i), d); await w(400); t = await T('tabsAnsicht');
    assert.deepStrictEqual(sicht(), [d], 'dritter Tab allein'); assert.deepStrictEqual((await T('teilung')).vorne, [d]);
    await bar.evaluate(i => window.lumen.ui('activate', i), z); await w(400); t = await T('tabsAnsicht');
    assert.deepStrictEqual(sicht(), [e, z].sort(), 'Paar ist wieder da');

    // 5. Schutz und Zeiten sehen beide Seiten, auch die nicht aktive
    assert.deepStrictEqual((await T('zeitSeiten')).map(x => x.url).sort(), [basis + '/eins', basis + '/zwei'], 'Fokus-Wächter und Browserzeit sehen beide');
    // Die erste Prüfung lädt zuerst die Bilderkennung; auf einem langsamen Rechner dauert das allein 10 bis 15 Sekunden
    let g2 = []; for (let i = 0; i < 100; i++) { g2 = await T('bildschirmGesehen'); if (g2.includes(e) && g2.includes(z)) break; await w(500); }
    assert.ok(g2.includes(e) && g2.includes(z), 'Bildschirmprüfung hat beide Seiten angeschaut');
    // 6. Notfall und Sperre verdecken beide Seiten
    await T('openOverlay', 'sos'); await w(500); t = await T('tabsAnsicht'); assert.deepStrictEqual(sicht(), [], 'Notfall verdeckt beide Seiten');
    assert.strictEqual(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().flatMap(x => x.contentView.children).filter(v => v.webContents && /teiler\.html/.test(v.webContents.getURL()) && v.getVisible()).length), 0, 'auch der Griff ist weg');
    await foto('3-notfall');
    await T('teilen', e, d); assert.strictEqual((await T('teilung')).r, z, 'während der Sperre lässt sich nichts öffnen');
    await bar.evaluate(() => window.lumen.ui('sosDone')).catch(() => {}); await app.evaluate(() => global.__lumenTest.closeOverlay()); await w(500);
    // 7. Lumen-Seite davor und zurück
    await T('openPage', 'kalender'); await w(1200); t = await T('tabsAnsicht'); assert.deepStrictEqual(sicht(), [], 'Lumen-Seite füllt das Fenster');
    await bar.evaluate(() => window.lumen.ui('innerZu')); await w(500); t = await T('tabsAnsicht'); assert.deepStrictEqual(sicht(), [e, z].sort());
    // 8. Tauschen, eine Seite schliessen
    await T('teilungTauschen'); assert.strictEqual((await T('teilung')).l, z);
    await bar.evaluate(i => window.lumen.ui('closeTab', i), z); await w(900); t = await T('tabsAnsicht');
    assert.strictEqual(await T('teilung'), null); assert.deepStrictEqual(sicht(), [e], 'die andere Seite bleibt und füllt das Fenster');
    assert.ok(t.find(x => x.id === e).b.width > a.width * 1.5);
    // 9. Kürzel: neuer Tab daneben, dann beenden
    await T('teilungUmschalten'); await w(1200); assert.strictEqual((await T('teilung')).vorne.length, 2);
    await T('teilungUmschalten'); await w(300); assert.strictEqual(await T('teilung'), null);
    console.log('Nebeneinander: alles in Ordnung');
  } finally { await app.close().catch(() => {}); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
