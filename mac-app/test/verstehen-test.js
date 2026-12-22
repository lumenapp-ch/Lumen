// «Zuerst verstehen» in der echten App: Angebot nach der Einrichtung, Kapitel, Tagesschritte im Plan für schwere Momente, nur bei katholischer Ausrichtung.
// Läuft mit Electron und Playwright, unter Linux mit Bildschirm: xvfb-run -a node test/verstehen-test.js  (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const SPR = process.env.SPRACHE || 'de';
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-verstehen-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: SPR }));
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, HOME: home, LUMEN_TEST: '1' } });
  const seite = async n => { for (let i = 0; i < 40; i++) { const p = app.windows().find(x => !x.isClosed() && x.url().includes('/' + n + '.html')); if (p) { await w(700); return p; } await w(250); } throw new Error('Seite fehlt: ' + n + ' / ' + app.windows().map(x => x.url())); };
  const foto = async n => { if (process.env.BILDER) { await w(900); await new Promise(r => require('child_process').execFile('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'x11grab', '-video_size', process.env.GROESSE || '1440x900', '-i', process.env.DISPLAY, '-frames:v', '1', path.join(process.env.BILDER, n + '.png')], r)); } };
  try {
    await w(6000);
    await app.evaluate(() => { global.__lumenTest.setS({ setupDone: true }); });
    const haupt = async s => app.evaluate((_, s2) => global.__lumenTest.seite(s2), s);
    // 1. Angebot unter «Deine ersten Schritte», einmalig
    await haupt('hilfe'); let p = await seite('hilfe');
    await p.evaluate(() => document.getElementById('ueber').click()); await w(500);
    assert(await p.isVisible('#angebot'), 'Angebot nach dem Rundgang sichtbar'); await foto('start');
    await p.evaluate(() => document.getElementById('angebotJa').click()).catch(() => {}); /* die Seite wird dabei ersetzt */ p = await seite('verstehen');
    assert.strictEqual(await p.locator('.karte').count(), 8, 'acht Kapitel'); await foto('uebersicht');
    // 2. Alle Kapitel durchlesen
    await p.click('.kopfbild .haupt');
    for (let n = 1; n <= 7; n++) { assert(await p.isVisible('.merk'), 'Kapitel ' + n); if (n === 7) await foto('frei'); await p.click('[data-fertig]'); }
    // 3. Höchstens drei Schritte, gespeichert im Plan; selbst geschriebene Zeilen bleiben
    await w(500);
    for (const i of [0, 1, 9]) await p.click(`[data-schritt="${i}"]`);
    assert(await p.isDisabled('[data-schritt="4"]'), 'nicht mehr als drei'); await foto('tag');
    await p.click('#sichern'); await w(400);
    assert.strictEqual(await p.evaluate(() => document.getElementById('meldung').textContent), await p.evaluate(() => V.tag.gespeichert));
    await haupt('programm'); let k = await seite('programm');
    const plan = await k.evaluate(() => window.lumen.programm('schwer'));
    assert.strictEqual(plan.t.tagesschritte.split('\n').length, 3);
    await k.evaluate(() => window.lumen.programm('schwerSetzen', { key: 'tagesschritte', text: 'Eigener Satz' }));
    await k.evaluate(() => { const n = document.querySelector('#tabs .neu'); if (n) n.click(); }); await w(500);
    await foto('kurse');
    await k.evaluate(() => [...document.querySelectorAll('[data-verst]')].find(b => b.offsetParent).click()).catch(() => {});
    p = await seite('verstehen');
    assert.strictEqual(await p.locator('.karte .ok').count(), 8, 'Gelesenes bleibt gemerkt');
    await p.evaluate(() => geh(8)); await w(500); await p.click('[data-schritt="2"]'); await p.click('#sichern'); await w(400);
    // Die Einführung darf nur ihre Schritte lesen und schreiben, sonst nichts aus Plan und Tagebuch
    assert.strictEqual(await p.evaluate(() => window.lumen.programm('schwer')), null);
    assert.strictEqual(await p.evaluate(() => window.lumen.programm('schwerSetzen', { key: 'warum', text: 'x' })), null);
    await haupt('programm'); k = await seite('programm');
    assert((await k.evaluate(() => window.lumen.programm('schwer'))).t.tagesschritte.endsWith('\nEigener Satz'), 'eigene Zeile bleibt');
    // 4. Andere Ausrichtung und Modus ohne das Thema: keine Karte
    for (const kl of ['ar-ohne', 'ar-christlich', 'modus-glaube']) assert.strictEqual(await k.evaluate(c => { const h = document.documentElement; h.classList.add(c); const n = [...document.querySelectorAll('[data-verst]')].filter(b => b.offsetParent).length; h.classList.remove(c); return n; }, kl), 0, kl);
    await haupt('hilfe'); p = await seite('hilfe'); await w(500);
    assert(!(await p.isVisible('#angebot')), 'Angebot kommt nur einmal');
    console.log('Zuerst verstehen ok (' + SPR + ')');
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
