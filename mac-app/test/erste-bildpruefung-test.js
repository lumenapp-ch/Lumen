// Das erste Bild, das schon während des Ladens wartet, muss sein eigenes Urteil bekommen. Früher übermalte es das Aufwärmen, und es galt als harmlos.
// Braucht playwright (wie die Fenster-Tests).
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), assert = require('assert');
(async () => {
  const b = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })), ui = path.join(__dirname, '..', 'ui');
  const bild = [...fs.readFileSync(path.join(ui, 'bilder', 'wald-fruehlingsweg-klein.jpg'))];
  for (const datei of [path.join(ui, 'classifier.js'), path.join(ui, '..', '..', 'iphone-app', 'WebEigen', 'classifier.js')]) {
    const p = await b.newPage();
    // Wie lumen://app/: Das Bildmodell wird neben der Seite geladen
    await p.route('http://lumen.test/**', r => { const f = path.join(ui, path.basename(new URL(r.request().url()).pathname) || 'x'); return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f) }) : r.fulfill({ contentType: 'text/html', body: '<p></p>' }); });
    await p.goto('http://lumen.test/');
    await p.evaluate(() => { window.r = {}; window.kfc = { reply: (i, x) => { window.r[i] = x; }, onClassify: f => { window.kf = f; } }; });
    await p.addScriptTag({ path: datei });
    const pruefe = id => p.evaluate(async ([id, a]) => { window.kf({ id, bytes: new Uint8Array(a), type: 'image/jpeg' }); while (!window.r[id]) await new Promise(q => setTimeout(q, 20)); return window.r[id]; }, [id, bild]);
    const erst = await pruefe(1), zweit = await pruefe(2);
    assert.ok(erst.ok && zweit.ok);
    for (const k of Object.keys(zweit.scores)) assert.ok(Math.abs(erst.scores[k] - zweit.scores[k]) < 0.01, `${datei}: ${k} ${erst.scores[k]} statt ${zweit.scores[k]}`);
    await p.close();
  }
  await b.close(); console.log('Erste Bildprüfung: ok');
})().catch(e => { console.error(e.message); process.exit(1); });
