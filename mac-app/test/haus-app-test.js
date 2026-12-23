// «Dein Haus» in der echten App: Antworten landen im Tagebuch, Gewohnheiten auf der Startseite, und was man weglässt, bleibt zu.
// Läuft mit Electron und Playwright, unter Linux mit Bildschirm: xvfb-run -a node test/haus-app-test.js  (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-haus-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, HOME: home, LUMEN_TEST: '1' } });
  try {
    await w(6000);
    await app.evaluate(() => { global.__lumenTest.setS({ setupDone: true, modus: 'kampf' }); });
    const seite = re => app.windows().find(x => !x.isClosed() && re.test(x.url()));
    const ui = (cmd, arg) => seite(/browser\.html/).evaluate(([c, a]) => window.lumen.ui(c, a), [cmd, arg]);
    const foto = async (s, n) => { if (process.env.BILDER) await s.screenshot({ path: path.join(process.env.BILDER, n + '.png') }); };
    await ui('einfuehrungOeffne', 'haus'); await w(1500);
    const h = seite(/haus\.html/); assert.ok(h, 'Seite ist offen');
    await h.click('text=Instagram'); await h.waitForSelector('.w[aria-pressed=true] >> text=Instagram'); await foto(h, 'haus-1');
    await h.click('#weiter'); await h.click('text=Zehn Minuten hinausgehen'); await h.fill('.eigen input', 'Klavier üben'); await h.click('#weiter');
    await h.click('text=Meinen Plan lesen'); await h.click('#weiter');
    const alles = await h.innerText('main'); for (const t of ['Dein Haus steht.', 'Instagram', 'Zehn Minuten hinausgehen', 'Klavier üben', 'Meinen Plan lesen']) assert.ok(alles.includes(t), t);
    await foto(h, 'haus-2'); await h.click('#weiter'); await w(1200);
    assert.ok(!seite(/haus\.html/), '«Fertig» schliesst die Seite');

    await ui('newTab').catch(() => {}); await w(1500);
    const s = seite(/lumen:\/\/app\/start/); assert.ok(s, 'Startseite');
    await s.reload(); await s.click('#pfad >> text=Klavier üben'); await s.waitForSelector('#pfad .pt.on >> text=Klavier üben'); await foto(s, 'haus-3');
    assert.strictEqual(await s.evaluate(() => window.lumenStart.today().then(t => JSON.stringify([t.routine, t.gewohnheiten]))), JSON.stringify([[1, 2], [['Zehn Minuten hinausgehen', false], ['Klavier üben', true]]]));
    await s.evaluate(() => { location.href = 'https://www.instagram.com/direct/inbox/'; }).catch(() => {}); await w(2500);
    const b = seite(/blocked\.html/); assert.ok(b && b.url().endsWith('#dienstverzicht'), 'Instagram bleibt zu');
    assert.ok((await b.innerText('body')).includes('Das lässt du gerade weg')); await foto(b, 'haus-4');
    console.log('Dein Haus in der App: alles in Ordnung');
  } finally { await app.close().catch(() => {}); }
})().catch(e => { console.error(e); process.exit(1); });
