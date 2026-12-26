// Beichthilfe in der echten App: vier Teile zum Aufklappen, Psalm aus der Bibel der App, Gewissenserforschung Schritt für Schritt.
// Das Wichtigste: Was angetippt wird, darf nirgends stehen bleiben (weder auf der Seite noch im Lumen-Ordner).
// Unter Linux: xvfb-run -a node test/beichthilfe-fenster-test.js   (LUMEN_BILDER=<Ordner> legt Bilder ab)
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms)), DIR = path.join(__dirname, '..'), BILDER = process.env.LUMEN_BILDER;
const SPRACHEN = { de: ['Erbarme dich meiner', '1. Gebot', 'Für deine Beichte'], en: ['Have mercy on me', '1st commandment', 'For your confession'], fr: ['Aie pitié de moi', '1er commandement', 'Pour ta confession'], it: ['Abbi misericordia di me', '1º comandamento', 'Per la tua confessione'] };

async function lauf(sprache) {
  const [psalm, gebot, schluss] = SPRACHEN[sprache], home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-beichthilfe-')), ud = path.join(home, '.config', 'Lumen'), vor = path.join(home, 'vor.js');
  fs.mkdirSync(ud, { recursive: true });
  for (const [n, x] of Object.entries({ 'settings.json': { setupDone: true }, 'darstellung.json': { name: 'Lukas', sprache, anim: false, ausrichtung: 'katholisch', thema: sprache === 'en' ? 'dunkel' : 'creme' }, 'werkzeuge.json': { leisteGefragt: true }, 'einfuehrung.json': { fertig: true } })) fs.writeFileSync(path.join(ud, n), JSON.stringify(x));
  fs.writeFileSync(vor, "const { app, safeStorage } = require('electron'); app.on('ready', () => { if (process.platform === 'linux') safeStorage.setUsePlainTextEncryption(true); });");
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: ['-r', vor, DIR, '--no-sandbox', '--password-store=basic', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9'],
    env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const fehler = [], horchen = p => p.on('pageerror', e => fehler.push(p.url() + ': ' + e.message));
  app.context().on('page', horchen); app.windows().forEach(horchen); await w(5000); app.context().setDefaultTimeout(8000);
  try {
    await app.evaluate(() => { global.__lumenTest.seite('beichte'); });
    let p; for (let i = 0; i < 80 && !p; i++) { p = app.windows().find(x => !x.isClosed() && x.url().includes('app/beichte.html')); await w(100); }
    await p.waitForSelector('.bvor'); await w(700);
    const bild = async n => { if (BILDER) await p.screenshot({ path: path.join(BILDER, `${sprache}-${n}.png`) }); };
    const breit = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.strictEqual(await p.locator('.bvor .binhalt:visible').count(), 0, 'zuerst alles zu'); await bild('zu');
    const knoepfe = p.locator('.bvor .bgzeile'); assert.strictEqual(await knoepfe.count(), 4);
    await knoepfe.nth(0).click(); assert.strictEqual(await p.locator('.bvor li:visible').count(), 5); await bild('vor');
    await knoepfe.nth(3).click(); assert.strictEqual(await p.locator('.bvor .binhalt:visible').count(), 1, 'immer nur ein Teil offen');
    const t = await p.innerText('.bgebet p'); assert.ok(t.includes(psalm) && !/[()]/.test(t), 'Psalm in der Sprache: ' + t); await bild('psalm');

    await p.click('.bgstart'); assert.ok(await p.locator('.wrap.nur-glaube').isHidden());
    await p.click('.bgew .sweiter'); assert.strictEqual(await p.innerText('.bgew h2'), gebot);
    const frage = await p.innerText('.bfrage >> nth=0'); await p.click('.bfrage >> nth=0'); assert.strictEqual(await p.getAttribute('.bfrage >> nth=0', 'aria-pressed'), 'true'); await bild('gebot');
    for (let i = 0; i < 10; i++) await p.click('.bgew .sweiter');
    assert.strictEqual(await p.innerText('.bgew h2'), schluss); assert.deepStrictEqual(await p.locator('.bfrage').allInnerTexts(), [frage], 'am Schluss steht das Angetippte'); assert.ok(await breit()); await bild('schluss');
    const spur = () => p.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href])); assert.ok(!(await spur()).includes(frage));
    await p.click('.bgew .sweiter'); assert.strictEqual(await p.locator('.bgew *').count(), 0, 'nach dem Schliessen ist es weg');
    await p.click('.bgstart'); await p.click('.bgew .sweiter'); assert.strictEqual(await p.locator('.bfrage[aria-pressed=true]').count(), 0, 'nichts bleibt angetippt');
    // Auch wer die Seite mittendrin verlässt, hinterlässt nichts
    await p.click('.bfrage >> nth=0'); await p.evaluate(() => dispatchEvent(new Event('pagehide'))); assert.strictEqual(await p.locator('.bgew *').count(), 0);
    for (const f of fs.readdirSync(ud, { recursive: true }).map(f => path.join(ud, f))) if (fs.statSync(f).isFile() && /\.(json|log|ldb)$/.test(f)) assert.ok(!fs.readFileSync(f).includes(frage), 'steht in ' + f);
    assert.deepStrictEqual(fehler, []);
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
}
(async () => { for (const s of Object.keys(SPRACHEN)) await lauf(s); console.log('Beichthilfe in vier Sprachen, nichts bleibt gespeichert'); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
