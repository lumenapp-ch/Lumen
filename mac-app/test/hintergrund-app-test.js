// Hintergrundbild in der echten App: Wechsel, eigenes Foto (mit Bildfilter), Öffnen, Entfernen. Unter Linux: xvfb-run -a node test/hintergrund-app-test.js [Bilderordner]
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), BILDER = process.argv[2];
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-bild-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  const schreib = (n, x) => fs.writeFileSync(path.join(ud, n), JSON.stringify(x)), look = () => JSON.parse(fs.readFileSync(path.join(ud, 'darstellung.json'), 'utf8'));
  schreib('settings.json', { setupDone: true }); schreib('werkzeuge.json', { leisteGefragt: true }); schreib('einfuehrung.json', {});
  schreib('darstellung.json', { name: 'Lukas', sprache: 'de', anim: false, bild: 'berge-fuji', glas: true, bildKlar: true });
  const start = async () => {
    const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9'], env: { ...process.env, TZ: 'Europe/Zurich', HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
    // Adresse der Startanimation merken (sie schliesst nach drei Sekunden)
    app.splash = ''; for (let i = 0; i < 60 && !app.splash; i++) { app.splash = await app.evaluate(({ webContents }) => (webContents.getAllWebContents().map(x => x.getURL()).find(u => u.includes('splash.html')) || '')).catch(() => ''); if (!app.splash) await w(80); }
    app.js = async (teil, code) => { for (let i = 0; i < 60; i++) { const r = await app.evaluate(async ({ webContents }, [t, c]) => { const x = webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop(); return x ? { r: await x.executeJavaScript(c) } : null; }, [teil, code]).catch(() => null); if (r) return r.r; await w(150); } throw new Error('Seite fehlt: ' + teil); };
    app.bis = async (teil, code, was) => { for (let i = 0; i < 80; i++) { if (await app.js(teil, code).catch(() => false)) return; await w(200); } throw new Error('nicht eingetroffen: ' + was); };
    app.bild = async (teil, n) => { if (!BILDER) return; await w(1000); const b = await app.evaluate(async ({ webContents }, t) => { const x = webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop(); await x.capturePage(); await new Promise(r => setTimeout(r, 400)); return (await x.capturePage()).toJPEG(90).toString('base64'); }, teil); fs.writeFileSync(path.join(BILDER, n + '.jpg'), Buffer.from(b, 'base64')); };
    return app;
  };
  const S = 'app/start.html', D = 'app/darstellung.html', kopf = `getComputedStyle(document.querySelector('.tf-kopf')).backgroundImage`;
  const jpg = n => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(DIR, 'ui', 'bilder', n)).toString('base64');
  let app = await start();
  try {
    // Bestehende Wahl bleibt; das Öffnen selbst zeigt nur den Schriftzug
    assert.match(app.splash, /\?grund=creme$/);
    await app.bis(S, `${kopf}.includes('bilder/berge-fuji.jpg')`, 'gewähltes Bild oben');
    await app.js(S, `lumenStart.seite('darstellung')`); await app.bis(D, `document.querySelectorAll('#gal .pic').length > 5`, 'Darstellung');
    // Wechselt von selbst
    await app.js(D, `location.hash = 'startseite'; document.querySelector('#bildArt [data-v=wechsel]').click()`);
    await app.bis(D, `document.querySelectorAll('#bwTag button').length === 4`, 'Vorschau für den Tag');
    const soll = await app.js(S, `LUMEN_HINTERGRUND.wechsel(new Date(), {}, LUMEN_BILDER).id`);
    await app.bis(S, `${kopf}.includes(${JSON.stringify(soll + '.jpg')})`, 'wechselndes Bild oben'); await app.bild(D, '1-wechsel');
    assert.strictEqual(look().bildArt, 'wechsel'); assert.strictEqual(look().bild, 'berge-fuji', 'die frühere Wahl bleibt gemerkt');
    // Eigenes Foto: kein Foto, kein Bild (kaputt), dann ein richtiges
    await app.js(D, `document.querySelector('#bildArt [data-v=eigen]').click()`); await app.bis(S, `${kopf}.includes('berge-fuji.jpg')`, 'ohne Foto gilt das gewählte Bild');
    assert.strictEqual(await app.js(D, `lumen.look('foto', { foto: 'https://example.org/a.jpg' })`), false);
    assert.strictEqual(await app.js(D, `lumen.look('foto', { foto: 'data:image/jpeg;base64,AAAA', mass: [1, 2] })`), 'gesperrt', 'was der Bildfilter nicht lesen kann, wird nicht gespeichert');
    assert.ok(!fs.existsSync(path.join(ud, 'hintergrund-eigen.jpg')));
    await app.js(D, `(async () => { const b = await (await fetch(${JSON.stringify(jpg('berge-ceresole.jpg'))})).blob(), t = new DataTransfer(); t.items.add(new File([b], 'a.jpg', { type: 'image/jpeg' })); eigenDatei.files = t.files; eigenDatei.dispatchEvent(new Event('change')); })()`);
    await app.bis(D, `!!look.eigenesFoto && !document.getElementById('eigenWeg').classList.contains('hidden')`, 'Foto gespeichert');
    await app.bis(S, `${kopf}.includes('/__eigen/')`, 'eigenes Foto oben'); await app.bild(D, '2-eigenes-foto'); await app.bild(S, '3-startseite-eigenes-foto');
    assert.ok(await app.js(S, `new Promise(r => { const i = new Image(); i.onload = () => r(i.width); i.onerror = () => r(0); i.src = ${kopf}.match(/url\\("([^"]*__eigen[^"]*)"/)[1]; })`) > 1000, 'Foto lädt');
    assert.strictEqual(look().bildArt, 'eigen'); assert.ok(look().eigenMass[0] >= 30 && look().eigenMass[0] <= 62);
    assert.strictEqual(await app.js(S, `Promise.resolve(lumenLook.look()).then(l => 'eigenMass' in l && typeof l.eigenesFoto)`), 'string');
    await app.close(); app = await start();
    assert.match(app.splash, /\?grund=creme$/, 'Öffnen ohne Bild, auch mit eigenem Foto');
    // Entfernen löscht die Datei, danach gilt wieder das gewählte Bild
    await app.js(S, `lumenStart.seite('darstellung')`); await app.bis(D, `!!window.look || document.querySelectorAll('#gal .pic').length > 5`, 'Darstellung'); await app.js(D, `document.getElementById('eigenWeg').click()`);
    await app.bis(S, `${kopf}.includes('berge-fuji.jpg')`, 'wieder das gewählte Bild'); assert.ok(!fs.existsSync(path.join(ud, 'hintergrund-eigen.jpg'))); assert.strictEqual(look().bildArt, 'fest');
    console.log('Hintergrundbilder in der App ok');
  } finally { await app.close().catch(() => {}); }
})().catch(e => { console.error(e); process.exit(1); });
