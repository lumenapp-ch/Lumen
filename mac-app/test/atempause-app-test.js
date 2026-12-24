// Atempause in der echten App: erst beim dritten Öffnen, danach mit einem Tipp weiter; Einstellungen mit Vorschau.
// Unter Linux: xvfb-run -a node test/atempause-app-test.js  (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-atem-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  const env = { ...process.env, HOME: home, LUMEN_TEST: '1' }; delete env.XDG_CONFIG_HOME;
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env });
  const seite = re => app.windows().find(x => !x.isClosed() && re.test(x.url()));
  const ui = (cmd, arg) => seite(/browser\.html/).evaluate(([c, a]) => window.lumen.ui(c, a), [cmd, arg]);
  const n = () => app.evaluate(() => global.__lumenTest.atem());
  const foto = async (p, name) => { if (process.env.BILDER) await p.screenshot({ path: path.join(process.env.BILDER, name + '.png') }); };
  try {
    await w(5000); await app.evaluate(() => { global.__lumenTest.setS({ setupDone: true, modus: 'kampf' }); });
    // Warten, bis der Tab wirklich dort (oder bei der Atempause) ist: Lädt eine Seite langsam, steht er noch auf der vorherigen,
    // und die nächste Adresse gälte als Wechsel innerhalb derselben Seite, zählte also nicht
    const auf = async u => {
      const host = new URL(u).hostname.replace(/^www\./, ''); await ui('navigate', u); await w(900);
      for (let i = 0; i < 60; i++) {
        const da = await app.evaluate(({ webContents }, h) => webContents.getAllWebContents().some(c => { const x = c.getURL(); try { return x.includes('#atem') || ('.' + new URL(x).hostname).endsWith('.' + h); } catch { return false; } }), host);
        if (da) return; await w(250);
      }
    };
    await auf('https://www.youtube.com/'); assert.strictEqual((await n())['youtube.com'].n, 1);
    await auf('https://de.wikipedia.org/'); await auf('https://www.youtube.com/watch?v=abc'); assert.strictEqual((await n())['youtube.com'].n, 1, 'Rückkehr innert 10 Minuten zählt nicht');
    for (let i = 0; i < 2; i++) { await auf('https://de.wikipedia.org/'); await app.evaluate(() => global.__lumenTest.atemAlt()); await auf('https://www.youtube.com/watch?v=abc'); }
    assert.strictEqual((await n())['youtube.com'].n, 3);
    const p = seite(/blocked\.html#atem/); assert.ok(p, 'Atempause beim dritten Mal'); await w(300);
    assert.strictEqual(await p.textContent('#atemText'), 'Du öffnest YouTube heute zum 3. Mal.'); assert.ok(await p.isDisabled('#atemWeiter')); await foto(p, '4-atempause');
    await w(10500); assert.ok(await p.isEnabled('#atemWeiter'));
    let ziel = ''; await app.evaluate(({ webContents }) => { global.__ziele = []; for (const c of webContents.getAllWebContents()) c.on('did-start-navigation', (e, u) => global.__ziele.push(typeof u === 'string' ? u : e.url)); });
    await p.click('#atemWeiter'); await w(1000); ziel = await app.evaluate(() => global.__ziele.join(' ')); assert.ok(ziel.includes('youtube.com/watch?v=abc') && !/#atem/.test(ziel), 'danach öffnet sich die Seite: ' + ziel);
    await auf('https://www.youtube.com/watch?v=predigt+rosenkranz'); assert.ok(!seite(/#atem/), 'gleich danach keine zweite Atempause');
    // Pause nach langem Surfen: ein Knopf, keine Fragen
    await app.evaluate(() => { global.__lumenTest.setKind('long'); global.__lumenTest.openOverlay('focus', { kind: 'long', minutes: 60 }); }); await w(500);
    const b = seite(/browser\.html/); assert.strictEqual(await b.textContent('#fTitle'), 'Noch etwas Bestimmtes oder genug für heute?'); await foto(b, '4-lange-pause');
    await b.click('#fCont'); await w(300); assert.strictEqual((await app.evaluate(() => global.__lumenTest.notfall())).overlay, null);
    await app.evaluate(() => global.__lumenTest.seite('settings')); await w(1500);
    const e = seite(/settings\.html/); if (e) { await e.evaluate(() => { document.getElementById('main').classList.remove('hidden'); document.getElementById('lock').classList.add('hidden'); document.getElementById('lockOuter').classList.add('hidden'); atemVorschau(); document.getElementById('atemVor').scrollIntoView({ block: 'center' }); }); await w(300); await foto(e, '4-einstellung'); }
    console.log('Atempause in der App: alles in Ordnung');
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
