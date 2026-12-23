// Nach einem Fall in der echten App: Karte am Abend, einmalige Frage am Morgen (Tagebuch und 90-Tage-Weg), Satz im Plan.
// Unter Linux: xvfb-run -a node test/nachfall-app-test.js  (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const lib = require('../ui/nachfall.js');
const w = ms => new Promise(r => setTimeout(r, ms));

// Regeln ohne App
assert.deepStrictEqual(lib.plaeneFuer([]), []);
assert.strictEqual(lib.plaeneFuer(['muede', 'allein']).length, 1, 'müde und allein ergeben einen Satz');
assert.strictEqual(lib.plaeneFuer(['muede', 'stress', 'langweilig']).length, 3);
const L = Array.from({ length: 30 }, (_, i) => 't' + i), tage = n => Object.fromEntries(L.map((k, i) => [k, { rein: i < n ? true : i === n ? false : null }]));
assert.strictEqual(lib.reineTage(tage(9), L), null, 'unter zehn keine Zahl');
assert.strictEqual(lib.reineTage(tage(27), L), 27);

(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-fall-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  const env = { ...process.env, HOME: home, LUMEN_TEST: '1' }; delete env.XDG_CONFIG_HOME;
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env });
  app.context().setDefaultTimeout(6000);
  const foto = async (p, name) => { if (process.env.BILDER) await p.screenshot({ path: path.join(process.env.BILDER, name + '.png') }); };
  const seite = async re => { for (let i = 0; i < 60; i++) { const p = app.windows().find(x => !x.isClosed() && re.test(x.url())); if (p) return p; await w(200); } throw new Error('Seite fehlt: ' + re); };
  // Uhrzeit der App und der Seiten auf Abend oder Morgen stellen, der Tag bleibt derselbe
  const uhr = (ziel, stunde, plus) => ziel.evaluate((x, [h, p]) => { const g = typeof globalThis !== 'undefined' ? globalThis : window, D = g.__D || (g.__D = g.Date), z = new D(); z.setDate(z.getDate() + p); z.setHours(h, 5, 0, 0); const o = z.getTime() - D.now(); g.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + o); } static now() { return D.now() + o; } }; }, [stunde, plus]);
  const uhrSeite = (p, stunde, plus) => p.evaluate(([h, pl]) => { const D = window.__D || (window.__D = window.Date), z = new D(); z.setDate(z.getDate() + pl); z.setHours(h, 5, 0, 0); const o = z.getTime() - D.now(); window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + o); } static now() { return D.now() + o; } }; }, [stunde, plus]);
  try {
    const b = await seite(/browser\.html/); await w(1500);
    await b.evaluate(() => window.lumen.ui('openDiary')); let t = await seite(/tagebuch\.html/); await w(1000);
    // 27 reine Tage vorher
    await app.evaluate(() => { const d = global.__lumenTest.tagebuch(); for (let i = 1; i <= 27; i++) { const x = new Date(); x.setDate(x.getDate() - i); const k = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); d.days[k] = { rein: true, _t: 1 }; } d.milestones = [1, 3, 7, 14, 17, 21, 30]; d.config = { ...(d.config || {}), contact: 'Markus', plaene: [{ wenn: 'alt', dann: 'alt' }] }; });
    await uhr(app, 22, 0); await uhrSeite(t, 22, 0);
    await t.evaluate(async () => { data = await L.diary('get'); cur = todayKey(); render(); reiterWahl('abend'); });
    await t.click('#pureNo'); await w(900);
    let txt = await t.innerText('#fallHelp');
    assert.match(txt, /27\s*reine Tage/); assert.match(txt, /Markus ein ehrliches Wort schreiben/);
    assert.strictEqual(await t.isVisible('#nfMorgen'), false, 'am selben Abend keine Frage');
    await t.click('#fallHelp .nf-haken >> nth=0'); await t.evaluate(() => renderPure());
    assert.strictEqual(await t.getAttribute('#fallHelp .nf-haken', 'aria-checked'), 'true', 'Häkchen bleiben');
    await t.evaluate(() => document.getElementById('fallHelp').scrollIntoView({ block: 'center' })); await foto(t, 'fall-abend');
    await t.click('#fallHelp .nf-haupt'); assert.match(await t.innerText('#fallHelp'), /Gute Nacht/);
    // Kurz nach Mitternacht: noch keine Frage
    await uhr(app, 1, 1); await uhrSeite(t, 1, 1); await t.evaluate(() => { cur = todayKey(); render(); }); assert.strictEqual(await t.isVisible('#nfMorgen'), false, 'vor 4 Uhr keine Frage');
    // Am Morgen
    await uhr(app, 7, 1); await uhrSeite(t, 7, 1); await t.evaluate(async () => { data = await L.diary('get'); cur = todayKey(); render(); });
    assert.strictEqual(await t.isVisible('#nfMorgen'), true); assert.match(await t.innerText('#streakMsg'), /Tag 1/); assert.strictEqual(await t.innerText('#streak'), '27', 'keine Null nach einem Fall');
    await t.click('#nfMorgen .nf-haken >> nth=0'); await t.click('#nfMorgen .nf-haken >> nth=1');
    assert.match(await t.innerText('#nfMorgen'), /müde und allein/); await t.evaluate(() => scrollTo(0, 0)); await w(900); await foto(t, 'fall-morgen');
    await t.click('#nfMorgen .nf-haupt'); await w(400);
    const d = await app.evaluate(() => { const x = global.__lumenTest.tagebuch(); return { plaene: x.config.plaene, nach: Object.values(x.days).filter(y => y.nach).map(y => y.nach.vor) }; });
    assert.strictEqual(d.plaene.length, 2); assert.match(d.plaene[0].wenn, /müde und allein/); assert.deepStrictEqual(d.nach, [['muede', 'allein']]);
    // Nur einmal, auch nach neuem Laden und ohne Verlust beim Speichern des Tages
    await t.evaluate(async () => { data = await L.diary('get'); render(); }); await t.evaluate(() => { document.getElementById('nfMorgen').classList.add('hidden'); renderNachFall(); });
    assert.strictEqual(await t.isVisible('#nfMorgen'), false, 'die Frage kommt nur einmal');
    console.log('Nach einem Fall: Abend, Morgen und Plan in Ordnung');
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
