// Notfall-Pause (12 Minuten): Anlaufstellen und Beichte liegen über der Notfall-Seite, danach ist sie wieder da. Suchen, neue Tabs und Webseiten bleiben zu.
// Läuft mit Electron und Playwright, unter Linux mit Bildschirm: xvfb-run -a node test/notfall-sperre-test.js  (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-notfall-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, HOME: home, LUMEN_TEST: '1' } });
  try {
    await w(6000);
    await app.evaluate(() => { global.__lumenTest.setS({ setupDone: true, modus: 'kampf' }); });
    const seite = re => app.windows().find(x => !x.isClosed() && re.test(x.url()));
    const fenster = seite(/browser\.html/);
    const ui = (cmd, arg) => fenster.evaluate(([c, a]) => window.lumen.ui(c, a), [cmd, arg]);
    const stand = () => app.evaluate(() => global.__lumenTest.notfall());
    const foto = async n => { if (process.env.BILDER) await fenster.screenshot({ path: path.join(process.env.BILDER, n + '.png') }); };
    await ui('sos'); await w(500);
    let s = await stand(); const tabs = s.tabs;
    assert.strictEqual(s.overlay, 'sos'); assert.ok(s.rest > 11 * 60e3, 'zwölf Minuten');
    await foto('1-notfall');
    await ui('sosAnlauf'); await w(1500);
    s = await stand();
    assert.deepStrictEqual([s.overlay, s.inner, s.hilfe], ['sos', 'anlaufstellen', true], 'Anlaufstellen offen, Pause läuft weiter');
    assert.strictEqual(s.tabSichtbar, false, 'keine Webseite sichtbar');
    const hilfe = seite(/anlaufstellen\.html/);
    assert.strictEqual(await hilfe.evaluate(() => window.lumen.anlauf('oeffnen', 'https://www.143.ch/')), 'notfall', 'Webseiten erst nach der Pause');
    await hilfe.evaluate(() => oeffnen('https://www.143.ch/')); await w(300);
    assert.ok(await hilfe.evaluate(() => { const h = document.getElementById('notfallHinweis'), r = h.getBoundingClientRect(); return /Notfall-Pause/.test(h.textContent) && r.top > 0 && r.bottom <= innerHeight; }), 'die Seite erklärt es');
    if (process.env.BILDER) await hilfe.screenshot({ path: path.join(process.env.BILDER, '2-anlaufstellen.png') });
    await ui('seite', 'beichte'); await w(800);
    s = await stand(); assert.deepStrictEqual([s.inner, s.hilfe], ['beichte', true]);
    await ui('seite', 'einstellungen'); await w(800);
    s = await stand(); assert.deepStrictEqual([s.overlay, s.inner], ['sos', 'beichte'], 'andere Seiten öffnen sich nicht');
    await ui('sosAnlauf'); await w(800); await ui('back'); await w(500);
    s = await stand(); assert.deepStrictEqual([s.overlay, s.inner, s.hilfe], ['sos', null, false], 'zurück zur Notfall-Seite');
    await ui('newTab'); await ui('navigate', 'wetter bern'); await ui('home'); await ui('closeOverlay'); await ui('sosWon'); await w(500);
    s = await stand();
    assert.deepStrictEqual([s.overlay, s.tabs, s.tabSichtbar], ['sos', tabs, false], 'vor Ablauf öffnet sich nichts');
    await app.evaluate(() => global.__lumenTest.notfallEnde()); await ui('sosWon'); await w(500);
    s = await stand(); assert.deepStrictEqual([s.overlay, s.tabSichtbar], [null, true], 'nach Ablauf ist der Browser wieder offen');
    console.log('Notfall-Pause: alles in Ordnung');
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
