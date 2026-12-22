// Auf eine Ermutigung antworten, in der echten App: Knöpfe auf der Startseite, fertige Nachricht, direkt aufs Handy.
// Unter Linux: xvfb-run -a node test/ermutigung-antwort-test.js [Bilderordner] [Sprache]
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), BILDER = process.argv[2], SPRACHE = process.argv[3] || 'de';
const T = SPRACHE === 'de' ? {} : JSON.parse(fs.readFileSync(path.join(DIR, 'i18n', SPRACHE + '.json'), 'utf8')), t = x => T[x] || x;
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-erm-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  const schreib = (n, x) => fs.writeFileSync(path.join(ud, n), JSON.stringify(x)), lies = n => JSON.parse(fs.readFileSync(path.join(ud, n), 'utf8'));
  schreib('settings.json', { setupDone: true }); schreib('werkzeuge.json', { leisteGefragt: true }); schreib('einfuehrung.json', {});
  schreib('darstellung.json', { name: 'Lukas', sprache: SPRACHE, anim: false });
  schreib('ermutigungen.json', [{ t: 'Ich bete für dich. Ein schwerer Tag ist nicht das Ende.', v: 'Paul', d: 1, at: Date.now() }]);
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9'], env: { ...process.env, TZ: 'Europe/Zurich', HOME: home, XDG_CONFIG_HOME: path.join(home, '.config') } });
  const js = code => app.evaluate(async ({ webContents }, c) => { const x = webContents.getAllWebContents().find(z => z.getURL().includes('app/start.html')); return x ? x.executeJavaScript(c) : null; }, code);
  const bis = async (code, was) => { for (let i = 0; i < 60; i++) { if (await js(code).catch(() => false)) return; await w(150); } throw new Error('nicht eingetroffen: ' + was); };
  const bild = async n => { if (!BILDER) return; await w(1200); const b = await app.evaluate(async ({ webContents }) => { const x = webContents.getAllWebContents().find(z => z.getURL().includes('app/start.html')); await x.capturePage(); await new Promise(r => setTimeout(r, 300)); return (await x.capturePage()).toPNG().toString('base64'); }); fs.writeFileSync(path.join(BILDER, n + '-' + SPRACHE + '.png'), Buffer.from(b, 'base64')); };
  const knoepfe = () => js('[...document.querySelectorAll("#ermA button")].map(b => b.textContent + (b.disabled ? "|zu" : ""))');
  const zwischen = () => app.evaluate(({ clipboard }) => clipboard.readText());
  try {
    await bis('document.querySelectorAll("#ermA button").length === 2', 'Knöpfe'); await w(800);
    assert.deepStrictEqual(await knoepfe(), [t('Danke'), t('Bete für mich')]);
    await bild('1-knoepfe');
    // Kein verbundenes Handy: fertige Nachricht zum Schicken
    await js('document.querySelectorAll("#ermA button")[1].click()'); await bis('!document.getElementById("ermW").classList.contains("hidden")', 'Wege');
    await js('ermutigung()'); await w(200); // Nachführen klappt die Wege nicht wieder zu
    assert.strictEqual(await js('document.getElementById("ermW").classList.contains("hidden")'), false);
    await bild('2-schicken');
    await js('[...document.querySelectorAll("#ermW button")].pop().click()'); await bis('!!document.querySelector("#ermW small:last-child") && document.querySelectorAll("#ermW small").length === 1', 'Hinweis');
    assert.strictEqual(await zwischen(), t('Danke für deine Worte! Bitte bete für mich.'));
    assert.ok(!lies('ermutigungen.json')[0].geschickt, 'selbst geschickt: Lumen behauptet nichts');
    // Ohne Glauben: andere zweite Antwort
    await js('window.lumenAusrichtung = "ohne"; ermutigung()'); await w(300);
    assert.deepStrictEqual(await knoepfe(), [t('Danke'), t('Melde dich bei mir')]);
    await js('window.lumenAusrichtung = "katholisch"; ermutigung()'); await w(300);
    // Schon geschickt (Sofort-Meldung): Knopf wird zur Bestätigung
    const l = lies('ermutigungen.json'); l[0].geschickt = ['danke']; schreib('ermutigungen.json', l);
    await js('ermutigung()'); await w(300);
    assert.deepStrictEqual(await knoepfe(), [t('Danke geschickt') + '|zu', t('Bete für mich')]);
    await bild('3-geschickt');
    await js('document.getElementById("ermX").click()'); await w(200);
    assert.strictEqual(lies('ermutigungen.json')[0].weg, true);
    console.log('alle Tests ok');
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
