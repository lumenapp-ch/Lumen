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
    await app.evaluate(({ shell, app: a }) => { global.__auf = []; shell.openExternal = async u => { global.__auf.push(u); }; a.getApplicationNameForProtocol = p => /^(tel|sms|whatsapp):/.test(p) ? 'Telefon' : ''; });
    await ui('sos'); await w(500);
    let s = await stand(); const tabs = s.tabs;
    assert.strictEqual(s.overlay, 'sos'); assert.ok(s.rest > 11 * 60e3, 'zwölf Minuten');
    // Zähler zuoberst, darunter Anrufen und Schreiben (geht während der Pause)
    await foto('1a-ohne-nummer');
    await fenster.click('#sosHelfer >> text=Nummer eintragen');
    await fenster.fill('#sosHelfer input[type=text]', 'Markus'); await fenster.fill('#sosHelfer input[type=tel]', '+41 79 123 45 67');
    await fenster.click('#sosHelfer >> text=Speichern'); await w(400);
    assert.ok(await fenster.evaluate(() => { const t = document.getElementById('tmr').getBoundingClientRect(), h = document.getElementById('sosHelfer').getBoundingClientRect(); return t.top > 0 && t.bottom < h.top && h.bottom < innerHeight; }), 'Zähler steht über der Karte, beides sichtbar');
    await foto('1-notfall');
    await fenster.click('#sosHelfer .h-ruf'); await w(200);
    await fenster.click('#sosHelfer >> text=Schreiben'); await w(200); await foto('1b-schreiben');
    await fenster.click('#sosHelfer >> text=WhatsApp'); await fenster.click('#sosHelfer >> text=SMS'); await w(200);
    const auf = await app.evaluate(() => global.__auf);
    assert.strictEqual(auf[0], 'tel:+41791234567'); assert.ok(auf[1].startsWith('whatsapp://send?phone=41791234567&text=Ich%20habe'), auf[1]); assert.ok(auf[2].startsWith('sms:+41791234567&body=Ich%20habe'));
    await fenster.click('#sosHelfer >> text=Zurück');
    assert.deepStrictEqual(await ui('helfer', { cmd: 'info' }).then(i => [i.helfer, i.contact]), [[{ n: 'Markus', t: '+41 79 123 45 67' }], 'Markus']);
    s = await stand(); assert.ok(s.overlay === 'sos' && s.rest > 11 * 60e3, 'Anrufen und Schreiben beenden die Pause nicht');
    // PC ohne Telefon: Nummer gross und als QR-Code
    await app.evaluate(({ app: a }) => { a.getApplicationNameForProtocol = () => ''; });
    await fenster.evaluate(() => lumenHelfer(document.getElementById('sosHelfer'), (cmd, arg) => window.lumen.ui('helfer', { cmd, arg }), () => {})); await w(300);
    await fenster.click('#sosHelfer .h-ruf'); await fenster.waitForSelector('#sosHelfer .h-qr svg', { timeout: 5000 }); await foto('1c-ohne-telefon');
    await fenster.click('#sosHelfer >> text=Zurück');
    // Ohne eigene Wahl steht «Jemanden anrufen» offen, die anderen Hilfen darunter; ein Tipp wechselt
    const offen = () => fenster.evaluate(() => [...document.querySelectorAll('#ovSos [data-hilfe]')].filter(x => x.offsetHeight).map(x => x.dataset.hilfe).join());
    assert.strictEqual(await offen(), 'ruf');
    await fenster.click('#hzMehr >> text=Drei Minuten ruhig atmen'); assert.strictEqual(await offen(), 'welle');
    await fenster.click('#waveBtn'); assert.match(await fenster.textContent('#waveText'), /Setz dich hin/); await foto('1d-welle');
    await fenster.click('#hzMehr >> text=Kurz beten'); assert.strictEqual(await offen(), 'gebet');
    // Vorher gewählt: Diese Hilfe steht zuoberst und ist offen
    await app.evaluate(() => { const d = global.__lumenTest.tagebuch(); d.config = { ...d.config, ersteHilfe: 'plan', why: 'Ich will frei sein.\nFür dich\nFür mich\nund ein vierter', plaene: [{ wenn: 'ich müde bin', dann: 'gehe ich schlafen' }] }; });
    await ui('sos'); await w(400);
    assert.strictEqual(await offen(), 'plan'); assert.strictEqual(await fenster.textContent('#hzKopf'), 'Das hast du dir vorgenommen');
    assert.match(await fenster.textContent('[data-hilfe=plan]'), /gehe ich schlafen/); assert.strictEqual(await fenster.isVisible('#sosOhneWarum'), false);
    // Die eigenen Gründe stehen im schweren Moment ganz oben, höchstens drei
    assert.ok(await fenster.isVisible('#sosZiel')); assert.deepStrictEqual(await fenster.locator('#sosWhy p').allTextContents(), ['Ich will frei sein.', 'Für dich', 'Für mich']); await foto('1e-plan');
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
