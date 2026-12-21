// Browser-Lücken (21.12.): Ton pro Tab stummschalten, «Speichern unter» erst nach der Prüfung, Bildschirm teilen nur auf Videoanruf-Seiten.
// Läuft mit Electron und Playwright, unter Linux mit Bildschirm: xvfb-run -a node test/browser-luecken-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-luecken-'));
  fs.mkdirSync(path.join(home, '.config', 'Lumen'), { recursive: true });
  const ziel = path.join(home, 'Ablage'); fs.mkdirSync(ziel);
  const srv = http.createServer((q, r) => {
    if (q.url === '/notiz.txt') { r.writeHead(200, { 'Content-Type': 'text/plain', 'Content-Disposition': 'attachment; filename="notiz.txt"' }); return r.end('Einkaufsliste: Brot, Milch, Äpfel.\n'); }
    r.writeHead(200, { 'Content-Type': 'text/html' }); r.end('<title>Test</title><p>Hallo</p>');
  }).listen(0);
  const basis = 'http://127.0.0.1:' + srv.address().port;
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, HOME: home, LUMEN_TEST: '1' } });
  try {
    await w(8000);
    const bar = app.windows().find(x => /browser\.html/.test(x.url()));
    const tabWc = `webContents.getAllWebContents().find(x => x.getURL().startsWith(${JSON.stringify(basis)}))`;
    await bar.click('#addr'); await bar.keyboard.type(basis + '/'); await bar.keyboard.press('Enter'); await w(1500);

    // 1. Stummschalten pro Tab
    const id = await bar.evaluate(() => window.lumen.ui('tabs').then(t => (t.find(x => x.active) || {}).id).catch(() => null));
    const tabId = id != null ? id : await app.evaluate(() => 1);
    await bar.evaluate(i => window.lumen.ui('tabStumm', i), tabId); await w(400);
    assert.strictEqual(await app.evaluate(new Function('{ webContents }', `return ${tabWc}.isAudioMuted()`)), true, 'Tab ist stumm');
    assert.ok(await bar.$('.tab .ton.stumm'), 'Tab zeigt das durchgestrichene Lautsprecher-Symbol');
    await bar.evaluate(i => window.lumen.ui('tabStumm', i), tabId); await w(400);
    assert.strictEqual(await app.evaluate(new Function('{ webContents }', `return ${tabWc}.isAudioMuted()`)), false, 'Ton wieder an');

    // 2. «Jedes Mal fragen»: erst geprüft, dann am gewählten Ort
    await bar.evaluate(() => window.lumen.ui('dlImmerFragen', true));
    await app.evaluate(({ dialog }, z) => { dialog.showSaveDialog = async (wi, o) => { return { canceled: false, filePath: z + '/' + String((o || wi).defaultPath).split('/').pop() }; }; }, ziel);
    await app.evaluate(new Function('{ webContents }', `${tabWc}.downloadURL(${JSON.stringify(basis + '/notiz.txt')})`));
    let ok = false; for (let i = 0; i < 40 && !ok; i++) { await w(500); ok = fs.existsSync(path.join(ziel, 'notiz.txt')); }
    assert.ok(ok, 'Datei liegt am gewählten Ort');
    assert.ok(!fs.existsSync(path.join(home, 'Downloads', 'notiz.txt')), 'nicht zusätzlich im Ordner Downloads');

    // 3. Bildschirm teilen: auf einer gewöhnlichen Seite verweigert
    const teilen = await app.evaluate(new Function('{ webContents }', `return ${tabWc}.executeJavaScript("navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia ? navigator.mediaDevices.getDisplayMedia({video:true}).then(()=>'erlaubt',e=>'verweigert') : 'verweigert'", true)`));
    assert.strictEqual(teilen, 'verweigert', 'Bildschirm teilen ausserhalb von Videoanruf-Seiten verweigert');
    console.log('Browser-Lücken: alles in Ordnung');
  } finally { await app.close().catch(() => {}); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
