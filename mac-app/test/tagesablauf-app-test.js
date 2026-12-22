// «Mein Tagesablauf» in der echten App: Schalter, Karte, Ruheseite mit Ausnahme, ganze Seite. Unter Linux: xvfb-run -a node test/tagesablauf-app-test.js [Bilderordner]
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), BILDER = process.argv[2], SPRACHE = process.argv[3] || 'de', THEMA = process.argv[4] || 'creme';
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-tag-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  const schreib = (n, x) => fs.writeFileSync(path.join(ud, n), JSON.stringify(x));
  schreib('settings.json', { setupDone: true }); schreib('werkzeuge.json', { leisteGefragt: true }); schreib('einfuehrung.json', {});
  schreib('darstellung.json', { name: 'Lukas', sprache: SPRACHE, thema: THEMA, anim: false });
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9'], env: { ...process.env, TZ: 'Europe/Zurich', HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  // Uhr des Hauptprozesses verschieben (die Regeln rechnen dort)
  const uhr = t => app.evaluate((e, ziel) => { const R = global.__RD || (global.__RD = Date), ab = new R(ziel).getTime() - R.now(); global.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + ab); } static now() { return R.now() + ab; } }; }, t);
  const js = async (teil, code) => { for (let i = 0; i < 40; i++) { const r = await app.evaluate(async ({ webContents }, [t, c]) => { const x = webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop(); return x ? { r: await x.executeJavaScript(c) } : null; }, [teil, code]); if (r) return r.r; await w(150); } throw new Error('Seite fehlt: ' + teil); };
  const bis = async (teil, code, was) => { for (let i = 0; i < 40; i++) { if (await js(teil, code).catch(() => false)) return; await w(150); } throw new Error('nicht eingetroffen: ' + was); };
  const bild = async (teil, n) => { if (!BILDER) return; await w(1500); const b = await app.evaluate(async ({ webContents }, t) => { const x = webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop(); await x.capturePage(); await new Promise(r => setTimeout(r, 400)); return (await x.capturePage()).toJPEG(90).toString('base64'); }, teil); fs.writeFileSync(path.join(BILDER, n + '.jpg'), Buffer.from(b, 'base64')); };
  const start = 'app/start.html', seite = 'app/tagesablauf.html', zu = 'app/blocked.html';
  const seitenstart = n => js(start, `lumenStart.seite(${JSON.stringify(n)})`);
  try {
    await w(5000); await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1280, 860)); await uhr('2026-12-22T07:10:00');
    await js(start, 'refresh()'); await w(300);
    assert.strictEqual(await js(start, 'document.getElementById("today").classList.contains("ta")'), false, 'am Anfang ist alles aus');
    await seitenstart('tagesablauf'); await bis(seite, 'document.querySelectorAll("#wahl .w").length === 2', 'Seite');
    assert.strictEqual(await js(seite, 'document.getElementById("an").checked'), false);
    await js(seite, 'document.getElementById("an").click()'); await bis(seite, '!document.body.classList.contains("aus")', 'an');
    await bild(seite, '1-schalter');
    await js(seite, 'document.querySelector("#teile details:nth-child(4) summary").click(); document.querySelector("#wahl").scrollIntoView()'); await bild(seite, '2-ruhetag-und-ansicht');
    await bis(start, 'document.getElementById("today").classList.contains("ta")', 'Karte'); await bild(start, '3-morgen');
    // Knopf öffnet das Morgengebet und hakt es ab
    await js(start, 'document.querySelector("#ta .big").click()'); await bis('app/gebete.html', `!!document.querySelector('#liste button.on[data-id="morgen"]')`, 'Morgengebet');
    await bis(start, 'document.querySelectorAll("#ta .tap.ok").length === 1', 'abgehakt');
    // Arbeit: News ruhen, Hilfe nie; 15 Minuten öffnen geht ohne Passwort
    await uhr('2026-12-22T10:00:00');
    const tab = u => app.evaluate((e, x) => { const t = global.__lumenTest.newTab(x); global.__lumenTest.activate(t && t.id || t); }, u);
    await tab('https://www.srf.ch/news'); await bis(zu, 'document.body.classList.contains("ruht")', 'Ruheseite'); await bild(zu, '4-ruht');
    assert.strictEqual(await js(zu, 'document.getElementById("sos").classList.contains("hidden") && document.getElementById("rel").classList.contains("hidden")'), true, 'keine Schutz-Teile auf der Ruheseite');
    await js(zu, 'document.querySelector("#home + button").click()'); await w(1500);
    const urls = () => app.evaluate(({ webContents }) => webContents.getAllWebContents().map(x => x.getURL()));
    assert.ok(!(await urls()).some(u => u.includes('blocked')), 'offen: ' + await urls());
    await js(start, 'refresh()'); await bis(start, '!!document.querySelector(".taruhe")', 'Ruhezeile'); await bild(start, '5-arbeit-kurz-offen');
    await js(start, 'document.querySelector(".taruhe button").click()'); await w(400);
    await tab('https://www.143.ch/'); await w(700); assert.ok(!(await urls()).some(u => u.includes('blocked')), 'Anlaufstellen ruhen nie');
    // Abend: Mail ruht, heute offen lassen öffnet sie
    await uhr('2026-12-22T21:10:00'); await js(start, 'refresh()'); await w(400); await bild(start, '6-abend');
    await seitenstart('mail'); await bis(zu, 'document.body.classList.contains("ruht")', 'Mail ruht'); await bild(zu, '6-mail-ruht');
    await js(zu, 'document.querySelector("#home + button + button").click()'); await w(1200);
    assert.ok((await urls()).some(u => u.includes('app/mail.html')), 'Mail geöffnet');
    // Ruhetag und ganze Seite
    await uhr('2026-12-27T09:30:00'); await seitenstart('tagesablauf'); await bis(seite, 'document.querySelectorAll("#wahl .w").length === 2', 'Seite');
    await js(start, 'refresh()'); await bis(start, 'document.querySelector("#ta").textContent.includes("Heute darf es ruhig sein") || document.documentElement.lang !== "de"', 'Sonntag'); await bild(start, '7-sonntag');
    await js(seite, `document.querySelector('.w[data-k="seite"]').click()`); await bis(start, '!document.getElementById("ganz").classList.contains("hidden")', 'ganze Seite'); await bild(start, '8-ganze-seite-sonntag');
    await js(start, '[...document.querySelectorAll("#ganz .gz button")].pop().click()'); await bis(start, 'document.getElementById("ganz").classList.contains("hidden") && document.getElementById("today").classList.contains("ta")', 'gewohnte Seite');
    await uhr('2026-12-28T21:30:00'); await js(start, 'refresh()'); await bis(start, '!document.getElementById("ganz").classList.contains("hidden")', 'nächster Teil wieder ganz'); await bild(start, '9-ganze-seite-abend');
    // Aus: alles wie vorher
    await js(seite, 'document.getElementById("an").click()'); await bis(start, 'document.getElementById("ganz").classList.contains("hidden") && !document.getElementById("today").classList.contains("ta")', 'aus');
    console.log('Tagesablauf in der App ok');
  } finally { await app.close().catch(() => {}); }
})().catch(e => { console.error(e); process.exit(1); });
