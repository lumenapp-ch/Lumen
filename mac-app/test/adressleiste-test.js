// Adressleiste (Mac): Ergänzen, Weitertippen und Enter, auch wenn das Fenster kurz den Fokus verliert (21.12.).
// Am Mac nimmt die Vorschlagsliste beim Erscheinen den Fokus; danach darf der nächste Buchstabe das Getippte nicht ersetzen.
// Läuft mit Electron und Playwright, unter Linux mit Bildschirm: xvfb-run -a node test/adressleiste-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-adresse-'));
  const ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'verlauf.json'), JSON.stringify([{ u: 'https://www.srf.ch/', ti: 'SRF', t: Date.now() - 5000 }, { u: 'https://www.srf.ch/news', ti: 'News', t: Date.now() - 3000 }]));
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, HOME: home, LUMEN_TEST: '1' } });
  try {
    await w(8000);
    const bar = app.windows().find(x => /browser\.html/.test(x.url()));
    const wert = () => bar.$eval('#addr', e => e.value.slice(0, e.selectionStart) + '|' + e.value.slice(e.selectionStart, e.selectionEnd) + '|' + e.value.slice(e.selectionEnd));
    // Fenster verliert den Fokus und bekommt ihn zurück (wie am Mac, wenn die Vorschlagsliste erscheint)
    const fokusWegUndZurueck = () => bar.evaluate(() => { const a = document.getElementById('addr'); window.dispatchEvent(new Event('blur')); window.dispatchEvent(new Event('focus')); a.dispatchEvent(new FocusEvent('focus')); });
    const leeren = async () => { await bar.keyboard.press('Escape'); await bar.keyboard.press('Escape'); await w(200); };

    await bar.click('#addr'); await bar.keyboard.type('s'); await w(700);
    assert.strictEqual(await wert(), 's|rf.ch|', 'ergänzt «srf.ch»');
    await fokusWegUndZurueck();
    assert.strictEqual(await wert(), 's|rf.ch|', 'Fokus zurück lässt das Getippte stehen');
    await bar.keyboard.type('r'); await w(700);
    assert.strictEqual(await wert(), 'sr|f.ch|', 'Weitertippen behält den Anfang');
    await fokusWegUndZurueck(); await bar.keyboard.type('f'); await w(700);
    assert.strictEqual(await wert(), 'srf|.ch|');
    await leeren();

    // Ein Klick in die Leiste wählt weiterhin alles
    await bar.click('#tabs'); await bar.click('#addr'); await w(100);
    const v = await bar.$eval('#addr', e => [e.value.length, e.selectionStart, e.selectionEnd]);
    assert.ok(v[0] === 0 || (v[1] === 0 && v[2] === v[0]), 'Klick wählt alles: ' + v);
    await leeren();

    // Taste landet in der Vorschlagsliste: sie kommt in der Leiste an
    await bar.click('#addr'); await bar.keyboard.type('s'); await w(700);
    await app.evaluate(({ webContents }) => { const wc = webContents.getAllWebContents().find(x => /vorschlaege/.test(x.getURL())); wc.focus(); wc.sendInputEvent({ type: 'keyDown', keyCode: 'R' }); wc.sendInputEvent({ type: 'char', keyCode: 'r' }); wc.sendInputEvent({ type: 'keyUp', keyCode: 'R' }); });
    await w(700);
    assert.strictEqual(await wert(), 'sr|f.ch|', 'Taste aus der Liste');

    // Enter öffnet die Ergänzung
    // Die Adresse des Tabs wechselt erst, wenn der fremde Server antwortet oder das Laden scheitert: darauf warten statt eine feste Zeit
    await bar.keyboard.press('Enter');
    const url = () => app.evaluate(() => global.__lumenTest.tabsInfo().find(t => t.aktiv).url);
    const da = async () => decodeURIComponent(await url()).includes('https://www.srf.ch/');
    for (const bis = Date.now() + 30000; Date.now() < bis && !await da();) await w(200);
    assert.ok(await da(), 'Enter öffnet srf.ch: ' + await url());
    console.log('Adressleiste: alles in Ordnung');
  } finally { await app.close(); }
})().catch(e => { console.error(e); process.exit(1); });
