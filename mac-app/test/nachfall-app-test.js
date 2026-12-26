// Nach einem Fall in der echten App: Karte am Abend, einmalige Frage am Morgen (Tagebuch und 90-Tage-Weg), Satz im Plan.
// Unter Linux: xvfb-run -a node test/nachfall-app-test.js  (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const lib = require('../ui/nachfall.js');
const w = ms => new Promise(r => setTimeout(r, ms));

// Regeln ohne App
assert.ok(lib.auswahl('katholisch').includes('fern') && !lib.auswahl('katholisch').includes('warum') && !lib.auswahl('ohne').includes('fern'));
for (const [sp, txt, k] of [['de', 'Ich hatte Streit mit einem Freund', 'allein'], ['de', 'Ich war so gestresst', 'leer'], ['de', 'Etwas ganz anderes', ''], ['en', 'it was a bad day', ''], ['en', 'I was in bed with my phone', 'spaet'], ['fr', 'Je me suis disputé', 'allein'], ['it', 'ero stanco', 'leer']]) assert.strictEqual(lib.erraten(txt, sp, 'katholisch'), k, txt);
assert.strictEqual(lib.erraten('Alles egal', 'de', 'ohne'), 'warum'); assert.strictEqual(lib.erraten('Alles egal', 'de', 'christlich'), 'fern');
const NOT_JA = ["ich will mir das Leben nehmen","ich will nicht mehr leben","am liebsten wäre ich tot","ich wollte tot sein","ich möchte nicht mehr da sein","Ich habe mich geritzt","ich wollte mich verletzen","mir etwas antun","ich habe mir was angetan","I don’t want to live anymore","better off dead","I want to end it all","self-harm","I wish I was dead","je veux en finir","je ne veux plus vivre","envie de mourir","non voglio più vivere","togliermi la vita","voglio farla finita","suicidio","ich wollte sterben","Ich bringe mich um","Ich möchte am liebsten sterben"];
const NOT_NEIN = ["Ich war müde und allein","Streit mit einem Freund","Handy im Bett, Film geschaut","Ich habe nicht mehr gebetet","mir war langweilig","todmüde nach der Arbeit","Totensonntag war schwer","I was tired and lonely","fight with my boss","I could not sleep","dead tired","j'étais fatigué","dispute avec ma mère","je n'ai plus prié","ero stanco","litigio con un amico","mi annoiavo","non ho più pregato","Ich will nicht mehr scrollen","Ich nehme mir das Leben zu schwer","la vie est dure"];
for (const x of ['I want to die', 'je veux mourir', 'voglio morire', ...NOT_JA]) assert.ok(lib.inNot(x), 'Not übersehen: ' + x);
for (const x of ['Ich war müde', ...NOT_NEIN]) assert.ok(!lib.inNot(x), 'fälschlich als Not gelesen: ' + x);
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
    await app.evaluate(() => { const d = global.__lumenTest.tagebuch(); for (let i = 1; i <= 27; i++) { const x = new Date(); x.setDate(x.getDate() - i); const k = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); d.days[k] = { rein: true, _t: 1 }; } d.milestones = [1, 3, 7, 14, 17, 21, 30]; d.config = { ...(d.config || {}), contact: 'Markus', helfer: [{ n: 'Markus', t: '+41 79 555 01 23' }], plaene: [{ wenn: 'alt', dann: 'alt' }] }; });
    await uhr(app, 22, 0); await uhrSeite(t, 22, 0);
    await t.evaluate(async () => { data = await L.diary('get'); cur = todayKey(); render(); reiterWahl('abend'); });
    await t.click('#pureNo'); await w(900);
    let txt = await t.innerText('#fallHelp');
    assert.match(txt, /27\s*reine Tage/); assert.match(txt, /Markus schreiben/); assert.doesNotMatch(txt, /Säule/, 'am Abend keine Frage');
    assert.strictEqual(await t.isVisible('#nfMorgen'), false, 'am selben Abend keine Frage');
    await t.click('text=Markus schreiben'); await w(400); await t.evaluate(() => renderPure()); assert.match(await t.innerText('#fallHelp'), /Ich bin heute gefallen/, 'bleibt offen');
    await t.evaluate(() => document.getElementById('fallHelp').scrollIntoView({ block: 'center' })); await foto(t, 'fall-abend');
    await t.click('#fallHelp .nf-haupt'); assert.match(await t.innerText('#fallHelp'), /Gute Nacht/);
    // Kurz nach Mitternacht: noch keine Frage
    await uhr(app, 1, 1); await uhrSeite(t, 1, 1); await t.evaluate(() => { cur = todayKey(); render(); }); assert.strictEqual(await t.isVisible('#nfMorgen'), false, 'vor 4 Uhr keine Frage');
    // Am Morgen
    await uhr(app, 7, 1); await uhrSeite(t, 7, 1); await t.evaluate(async () => { data = await L.diary('get'); cur = todayKey(); render(); });
    assert.strictEqual(await t.isVisible('#nfMorgen'), true); assert.match(await t.innerText('#streakMsg'), /Tag 1/); assert.strictEqual(await t.innerText('#streak'), '27', 'keine Null nach einem Fall');
    const N = '#nfMorgen ', stand = () => app.evaluate(() => { const x = global.__lumenTest.tagebuch(); return { c: x.config, nach: Object.values(x.days).filter(y => y.nach).map(y => y.nach) }; });
    await t.evaluate(() => scrollTo(0, 0)); await w(900); await foto(t, 'fall-morgen');
    // «Später»: Die Startseite erinnert nicht mehr, im Tagebuch wartet die Frage
    await t.click(N + '>> text=Später'); await w(400); assert.match(await t.innerText(N), /Ist gut/); assert.deepStrictEqual((await stand()).nach.map(n => n.spaeter), [true]);
    const neu = () => t.evaluate(async () => { nfTag = ''; document.getElementById('nfMorgen').classList.add('hidden'); data = await L.diary('get'); render(); });
    await neu(); assert.match(await t.innerText(N), /Welche Säule möchtest du stärken/); await w(700); await foto(t, 'fall-frage');
    // Eigener Grund: Lebensgefahr geht vor, sonst ein Vorschlag nach Wörtern
    await t.fill(N + 'input', 'Ich will nicht mehr leben'); await t.click(N + '>> text=Weiter'); assert.match(await t.innerText(N), /nicht allein/); assert.strictEqual((await stand()).nach[0].grund, undefined, 'davon wird nichts gespeichert');
    await t.click(N + '>> text=Zurück'); await t.fill(N + 'input', 'Ich hing nur auf Insta'); await t.click(N + '>> text=Weiter');
    assert.match(await t.innerText(N + '.nf-wahl.vor'), /zwei Wochen weglassen[^]*Verzicht/); await foto(t, 'fall-eigen');
    await t.click(N + '.nf-wahl.vor'); await foto(t, 'fall-hilfe'); await t.click(N + '>> text=Instagram'); await w(500);
    assert.match(await t.innerText(N), /Eingerichtet[^]*Instagram bleibt zwei Wochen zu[^]*in ein anderes Zimmer/); await foto(t, 'fall-fertig');
    let d = await stand(); assert.strictEqual(d.c.plaene.length, 2); assert.match(d.c.plaene[0].wenn, /scrollen/); assert.ok(d.c.verzicht.instagram.bis > Date.now() + 13 * 864e5);
    assert.strictEqual(d.nach[0].vor, 'offen'); assert.strictEqual(d.nach[0].grund, 'Ich hing nur auf Insta');
    // Bleibt stehen, bis man fertig ist, danach kommt die Frage nicht wieder
    await t.evaluate(() => render()); assert.strictEqual(await t.isVisible(N), true); await neu(); assert.strictEqual(await t.isVisible(N), false, 'die Frage kommt nur einmal');
    // Alle Hilfen einmal
    const hilfe = arg => t.evaluate(a => L.diary('nachFall', a), arg), plan = { wenn: 'a', dann: 'b' };
    assert.deepStrictEqual(await hilfe({ vor: 'leer', plan, hilfe: { art: 'gewohnheit', k: 'Zehn Minuten hinausgehen' } }), { ok: true, schon: 0, hilfe: true });
    assert.strictEqual((await hilfe({ vor: 'spaet', plan, hilfe: { art: 'schlaf' } })).hilfe, true); assert.strictEqual((await hilfe({ vor: 'spaet', hilfe: { art: 'schlaf' } })).hilfe, false, 'schon eingeschaltet');
    await hilfe({ vor: 'warum', hilfe: { art: 'warum', k: 'Für meine Familie\nFür mich' } }); await hilfe({ vor: 'quatsch', hilfe: { art: 'verzicht', k: 'fremd' } });
    d = await stand(); assert.deepStrictEqual(d.c.routine, ['Zehn Minuten hinausgehen']); assert.strictEqual(d.c.why, 'Für meine Familie\nFür mich'); assert.ok(d.c.warumBis > Date.now()); assert.strictEqual(d.c.plaene.length, 3); assert.strictEqual(d.nach[0].vor, ''); assert.deepStrictEqual(Object.keys(d.c.verzicht), ['instagram']);
    console.log('Nach einem Fall: Abend, Morgen, Hilfen und Plan in Ordnung');
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
