// «Meine Routinen» in der echten App: einrichten, abhaken, ausruhen, nachlesen. Die Startseite bleibt, wie sie ist.
// Läuft mit Electron und Playwright, unter Linux mit Bildschirm: xvfb-run -a node test/routinen-app-test.js  (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-routinen-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, HOME: home, LUMEN_TEST: '1' } });
  try {
    await w(6000);
    await app.evaluate(() => { global.__lumenTest.setS({ setupDone: true, modus: 'kampf' }); });
    const seite = re => app.windows().filter(x => !x.isClosed() && re.test(x.url())).pop();
    const ui = (cmd, arg) => seite(/browser\.html/).evaluate(([c, a]) => window.lumen.ui(c, a), [cmd, arg]);
    const foto = async (s, n) => { if (process.env.BILDER) await s.screenshot({ path: path.join(process.env.BILDER, n + '.png') }); };
    const fehler = [];
    await ui('seite', 'routinen'); await w(1500);
    const r = seite(/routinen\.html/); assert.ok(r, 'Seite ist offen'); r.on('pageerror', x => fehler.push(x.message));
    assert.ok((await r.innerText('main')).includes('Womit fängst du an?')); await foto(r, 'routinen-1');
    // Abend einrichten: ein Schritt aus der Liste, dazu einer, der nur getippt und nicht hinzugefügt ist
    await r.click('#z-abend'); assert.ok(await r.isDisabled('#ok')); await r.click('.w >> nth=0'); await r.fill('#es', 'Klavier üben'); await foto(r, 'routinen-2'); await r.click('#ok');
    await r.waitForSelector('.sch >> text=Klavier üben'); await r.click('.sch >> text=Klavier üben'); await r.waitForSelector('.sch[aria-pressed=true] >> text=Klavier üben');
    await r.click('#kl-abend'); assert.strictEqual(await r.locator('.sch').count(), 1, 'heute nur das Kleinste'); await r.click('#kl-abend'); await foto(r, 'routinen-3');
    const stand = () => r.evaluate(() => window.lumen.routinen('stand'));
    let x = await stand(); assert.deepStrictEqual(x.r.abend.s.slice(1), ['Klavier üben']); assert.deepStrictEqual(x.t.abend, { t: ['Klavier üben'], k: false });
    // Eine offene Tagebuchseite mit altem Stand überschreibt die Routinen nicht
    await ui('openDiary'); await w(2000);
    const d = seite(/tagebuch\.html/); assert.ok(d, 'Tagebuch'); await d.evaluate(async () => { const g = await window.lumen.diary('get'); const c = { ...g.config }; delete c.routinen; await window.lumen.diary('saveConfig', c); });
    await d.click('#reiter [data-z=morgen]'); await d.click('#zuRoutinen'); await w(1500);
    const r2 = seite(/routinen\.html/); assert.ok(r2, 'vom Tagebuch zu den Routinen'); await r2.waitForSelector('.sch[aria-pressed=true] >> text=Klavier üben');
    await r2.click('#sw-abend'); await r2.waitForSelector('text=Ruht.'); await r2.click('#sw-abend'); await r2.waitForSelector('.sch');
    // Nachlesen: alle neun Studien, von oben nach unten
    await r2.click('#warum'); await r2.waitForSelector('.lies'); assert.strictEqual(await r2.locator('.st li').count(), 9); await foto(r2, 'routinen-4');
    await r2.click('#kr-neu'); await r2.waitForSelector('.kr.gut'); await r2.click('#los'); await r2.waitForSelector('.ro');
    // Entfernen
    await r2.click('#ae-abend'); await r2.click('#weg'); await r2.waitForSelector('text=Womit fängst du an?');
    assert.deepStrictEqual(fehler, []);
    console.log('Meine Routinen in der App: alles in Ordnung');
  } finally { await app.close().catch(() => {}); }
})().catch(e => { console.error(e); process.exit(1); });
