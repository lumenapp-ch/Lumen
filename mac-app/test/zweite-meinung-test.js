// Bilderkennung (23.12.): Harmlose Bilder, die das alte Modell (NSFWJS) allein für anzüglich hält, müssen mit dem neuen frei sein.
// Fehlt das neue Modell, gilt wieder das alte, strengere Urteil. Bilder zum Verdecken liegen absichtlich nicht im Repo:
// Diese Seite wurde ausserhalb gemessen (build/bildmodell/README.md).
// Nimmt Hintergrundbilder von Lumen selbst. Braucht playwright (wie die Fenster-Tests).
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), assert = require('assert');
const ui = path.join(__dirname, '..', 'ui'), ios = path.join(ui, '..', '..', 'iphone-app', 'WebEigen', 'classifier.js');
const streng = s => { const e = s.porn + s.hentai; return e >= 0.3 || s.sexy >= 0.45 || e + s.sexy >= 0.6; };
(async () => {
  assert.ok(fs.readFileSync(path.join(ui, 'classifier.js')).equals(fs.readFileSync(ios)), 'Mac und iPhone haben nicht dieselbe Bilderkennung (build/build.mjs)');
  const b = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
  const seite = async ({ ohneModell = false, ohneGrafikkarte = false } = {}) => {
    const p = await b.newPage();
    if (ohneGrafikkarte) await p.addInitScript(() => { for (const k of [HTMLCanvasElement, OffscreenCanvas]) { const g = k.prototype.getContext; k.prototype.getContext = function (art, ...r) { return /webgl/.test(art) ? null : g.call(this, art, ...r); }; } });
    // Wie lumen://app/: Das Modell wird neben der Seite geladen
    await p.route('http://lumen.test/**', r => {
      const f = path.join(ui, path.basename(new URL(r.request().url()).pathname) || 'x');
      if (r.request().url().endsWith('/')) return r.fulfill({ contentType: 'text/html', body: '<p></p>' });
      return !fs.existsSync(f) || (ohneModell && f.endsWith('.bin')) ? r.fulfill({ status: 404 }) : r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : f.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream' });
    });
    await p.goto('http://lumen.test/');
    await p.evaluate(() => { window.r = {}; window.kfc = { reply: (i, x) => { window.r[i] = x; }, onClassify: f => { window.kf = f; } }; });
    await p.addScriptTag({ url: 'http://lumen.test/classifier.js' });
    let nr = 0;
    return async (name, extra = {}) => {
      const r = await p.evaluate(async ([id, a, extra]) => { window.kf({ id, bytes: Uint8Array.from(atob(a), c => c.charCodeAt(0)), type: 'image/jpeg', ...extra }); while (!window.r[id]) await new Promise(q => setTimeout(q, 20)); return window.r[id]; },
        [++nr, fs.readFileSync(path.join(ui, 'bilder', name + '-klein.jpg')).toString('base64'), extra]);
      assert.ok(r.ok, name + ': ' + r.error);
      return r.scores;
    };
  };
  const mit = await seite(), ohne = await seite({ ohneModell: true }), cpu = await seite({ ohneGrafikkarte: true });
  for (const name of ['blumen-rosa-lotusbluete', 'tiere-pinguine', 'wald-farn', 'kirche-bibel-kreuz', 'blumen-weisse-lilie']) {
    assert.equal(streng(await ohne(name)), true, name + ': Ohne das neue Modell muss das alte Urteil gelten');
    const s = await mit(name);
    assert.equal(streng(s), false, name + ' ist harmlos und muss frei sein');
    assert.equal(streng(await cpu(name)), false, name + ' muss auch ohne Grafikkarte frei sein');
    assert.ok(s.sexy < 0.1, name + ': Das neue Modell ist unsicher (' + s.sexy.toFixed(2) + ')');
  }
  assert.equal(streng(await mit('tiere-pinguine', { prio: true, type: 'image/jpeg;video' })), false, 'Videobilder bekommen dasselbe Urteil wie Standbilder');
  await b.close(); console.log('Bilderkennung: ok');
})().catch(e => { console.error(e.message); process.exit(1); });
