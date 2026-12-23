// Zweite Meinung der Bilderkennung (23.12.): Harmlose Bilder, die das kleine Modell allein für anzüglich hält, werden frei.
// Ist auch das zweite Modell nicht sicher, bleibt das Bild verdeckt. Videobilder bekommen keine zweite Meinung.
// Nimmt Hintergrundbilder von Lumen selbst. Braucht playwright (wie die Fenster-Tests).
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), assert = require('assert');
const ui = path.join(__dirname, '..', 'ui'), ios = path.join(ui, '..', '..', 'iphone-app', 'WebEigen', 'classifier.js');
const streng = s => { const e = s.porn + s.hentai; return e >= 0.3 || s.sexy >= 0.45 || e + s.sexy >= 0.6; };
(async () => {
  assert.ok(fs.readFileSync(path.join(ui, 'classifier.js')).equals(fs.readFileSync(ios)), 'Mac und iPhone haben nicht dieselbe Bilderkennung (build/build.mjs)');
  const b = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })), p = await b.newPage();
  await p.setContent('<p></p>');
  await p.evaluate(() => { window.r = {}; window.kfc = { reply: (i, x) => { window.r[i] = x; }, onClassify: f => { window.kf = f; } }; });
  await p.addScriptTag({ path: path.join(ui, 'classifier.js') });
  let nr = 0;
  const urteil = async (name, extra = {}) => {
    const r = await p.evaluate(async ([id, a, extra]) => { window.kf({ id, bytes: Uint8Array.from(atob(a), c => c.charCodeAt(0)), type: 'image/jpeg', ...extra }); while (!window.r[id]) await new Promise(q => setTimeout(q, 20)); return window.r[id]; },
      [++nr, fs.readFileSync(path.join(ui, 'bilder', name + '-klein.jpg')).toString('base64'), extra]);
    assert.ok(r.ok, name + ': ' + r.error);
    return streng(r.scores);
  };
  for (const name of ['blumen-rosa-lotusbluete', 'tiere-pinguine', 'wald-farn', 'kirche-bibel-kreuz']) {
    assert.equal(await urteil(name, { prio: true }), true, name + ': Das erste Modell allein schlägt nicht mehr an, bitte ein anderes Bild nehmen');
    assert.equal(await urteil(name), false, name + ' ist harmlos und muss frei sein');
  }
  assert.equal(await urteil('tiere-pinguine', { type: 'image/jpeg;video' }), true, 'Videobild vom iPhone: keine zweite Meinung');
  assert.equal(await urteil('blumen-weisse-lilie'), true, 'Beide Modelle haben Zweifel: Das Bild muss verdeckt bleiben');
  await b.close(); console.log('Zweite Meinung: ok');
})().catch(e => { console.error(e.message); process.exit(1); });
