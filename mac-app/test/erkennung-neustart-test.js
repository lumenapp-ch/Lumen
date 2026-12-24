// Die Bilderkennung startet nach einem Absturz von selbst neu, und solange sie ausfällt, erscheint kein Bild ungeprüft (23.12.).
// Ohne Fenster: node test/erkennung-neustart-test.js        In Lumen selbst: xvfb-run -a node test/erkennung-neustart-test.js --electron
const assert = require('assert'), path = require('path');
const DIR = path.join(__dirname, '..'), w = ms => new Promise(r => setTimeout(r, ms));

async function warteschlange() {
  const neu = (verhalten, o = {}) => {
    const gesendet = []; let weg, starts = 0;
    const e = require('../lib/erkennung')({ haengt: 60, pause: 150, ...o, starten: m => { weg = m.weg; starts++; return { bereit: w(2), beenden() {}, senden: a => { gesendet.push(a.bild); verhalten(a, { antwort: r => e.antwort(a.id, r), absturz: () => m.weg(), zu: () => m.weg(true) }); } }; } });
    return { e, gesendet, starts: () => starts };
  };
  const gut = { ok: true, scores: {} };
  // Einmaliger Absturz: gleiches Bild nochmals, alle bekommen ihr Urteil
  let n = 0, t = neu((a, m) => (a.bild === 2 && !n++ ? m.absturz() : m.antwort(gut)));
  assert.deepStrictEqual(await Promise.all([1, 2, 3].map(bild => t.e.pruefen({ bild }, 500))), [gut, gut, gut]);
  assert.deepStrictEqual(t.gesendet, [1, 2, 2, 3]); assert.strictEqual(t.starts(), 2);
  // Ein Bild, das sie jedes Mal abstürzen lässt: nur dieses fällt aus
  t = neu((a, m) => (a.bild === 'boese' ? m.absturz() : m.antwort(gut)));
  let r = await Promise.all(['a', 'boese', 'b'].map(bild => t.e.pruefen({ bild }, 500)));
  assert.deepStrictEqual(r.map(x => !!x.ausfall), [false, true, false]);
  // Sie hängt: neu starten statt für immer warten
  n = 0; t = neu((a, m) => { if (a.bild === 1 && !n++) return; m.antwort(gut); });
  assert.deepStrictEqual(await Promise.all([1, 2].map(bild => t.e.pruefen({ bild }, 40))).then(x => x.map(y => y.ok)), [false, true]);
  assert.strictEqual(t.starts(), 2);
  // Sie stürzt immer ab: alle fallen aus (verdeckt), und sie startet nicht pausenlos
  t = neu((a, m) => m.absturz());
  r = await Promise.all([1, 2, 3, 4, 5].map(bild => t.e.pruefen({ bild }, 100)));
  assert.ok(r.every(x => x.ausfall), JSON.stringify(r)); assert.ok(t.starts() <= 7, 'Starts: ' + t.starts());
  // Langsam, aber es geht voran: Wer in der Reihe steht, wartet weiter
  t = neu((a, m) => setTimeout(() => m.antwort(gut), 20), { haengt: 1000 });
  r = await Promise.all(Array.from({ length: 12 }, (_, bild) => t.e.pruefen({ bild }, 60)));
  assert.ok(r.every(x => x.ok), 'volle Seite: alle Bilder geprüft');
  // Ihr Fenster geht zu, weil Lumen beendet wird: nicht sofort ein neues öffnen, sonst liesse sich Lumen nicht beenden
  n = 0; t = neu((a, m) => (n++ ? m.antwort(gut) : m.zu()), { nachlauf: 80 });
  const zu = t.e.pruefen({ bild: 1 }, 500); await w(40); assert.strictEqual(t.starts(), 1, 'kein neues Fenster beim Beenden');
  assert.strictEqual((await zu).ok, true); assert.strictEqual(t.starts(), 2, 'läuft Lumen doch weiter, startet sie nach der Pause');
  // Laufende Videos zuerst
  t = neu((a, m) => setTimeout(() => m.antwort(gut), 5));
  await Promise.all([t.e.pruefen({ bild: 1 }), t.e.pruefen({ bild: 2 }), t.e.pruefen({ bild: 'video', prio: true })]);
  assert.strictEqual(t.gesendet[0], 'video');
}

// Lumen lässt sich beenden, auch nachdem die Bilderkennung neu gestartet ist
async function beenden(app) {
  const r = await Promise.race([app.close().then(() => true), w(15000).then(() => false)]);
  if (!r) app.process().kill('SIGKILL');
  assert.ok(r, 'Lumen lässt sich nicht beenden');
}

// Gleich nach dem Start beenden, während die Bilderkennung noch lädt
async function kurz() {
  const fs = require('fs'), os = require('os'), { _electron } = require('playwright');
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-neustart-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ setupDone: true }));
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  await w(3000); await beenden(app);
}

async function inLumen() {
  await kurz();
  const fs = require('fs'), os = require('os'), http = require('http'), { _electron } = require('playwright');
  const bild = fs.readFileSync(path.join(DIR, 'ui', 'bilder', 'wald-fruehlingsweg-klein.jpg'));
  const anderes = fs.readFileSync(path.join(DIR, 'ui', 'bilder', 'wald-herbstbaum-klein.jpg')); // für den Ausfall ein neues: Dasselbe Bild kennt Lumen schon als geprüft
  const srv = http.createServer((q, r) => { if (/^\/b/.test(q.url)) { r.writeHead(200, { 'content-type': 'image/jpeg' }); return r.end(/ausfall/.test(q.url) ? anderes : bild); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(`<!doctype html><img src="/b${q.url.slice(1)}" width=300 height=200>`); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-neustart-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ setupDone: true })); fs.writeFileSync(path.join(ud, 'werkzeuge.json'), JSON.stringify({ leisteGefragt: true })); fs.writeFileSync(path.join(ud, 'einfuehrung.json'), '{}');
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const T = (name, ...a) => app.evaluate((e, [n, a]) => global.__lumenTest[n](...a), [name, a]);
  const abstuerzen = () => app.evaluate(({ webContents }) => webContents.getAllWebContents().find(x => /classifier\.html/.test(x.getURL())).forcefullyCrashRenderer());
  const urteil = async (pfad, max = 25000) => { const id = await T('newTab', `http://127.0.0.1:${srv.address().port}/${pfad}`); let u; for (const bis = Date.now() + max; Date.now() < bis && !u;) { await w(300); u = await T('tabJs', id, 'document.images[0] && document.images[0].dataset.kf || ""').catch(() => ''); } return u; };
  try {
    for (let i = 0; i < 40 && !(await app.evaluate(() => !!(global.__lumenTest && global.__lumenTest.newTab)).catch(() => false)); i++) await w(300);
    await w(4000); await T('setS', { strictness: 'normal' });
    assert.strictEqual(await urteil('vorher'), 'ok', 'geht vor dem Absturz');
    await abstuerzen();
    assert.strictEqual(await urteil('nachher'), 'ok', 'startet nach dem Absturz neu und prüft');
    // Bleibt sie aus, wird das Bild auch in «Normal» verdeckt
    await app.evaluate(({ app }) => { app.on('web-contents-created', (e, wc) => wc.on('did-finish-load', () => { if (/classifier\.html/.test(wc.getURL())) wc.forcefullyCrashRenderer(); })); });
    await abstuerzen();
    assert.strictEqual(await urteil('ausfall', 60000), 'bad', 'Ausfall: verdeckt statt ungeprüft gezeigt');
    await beenden(app);
  } finally { await app.close().catch(() => {}); srv.close(); }
}
(process.argv.includes('--electron') ? inLumen() : warteschlange()).then(() => { console.log('Bilderkennung startet neu: ok'); process.exit(0); }, e => { console.error(e); process.exit(1); });
