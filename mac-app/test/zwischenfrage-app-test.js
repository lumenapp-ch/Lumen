// Zwischenfrage in der echten App: erscheint erst, wenn sie darf, sendet erst nach «Einverstanden und senden» und merkt sich den Stand.
// Unter Linux: xvfb-run -a node test/zwischenfrage-app-test.js [Bilderordner]
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), BILDER = process.argv[2], TAG = 86400000;
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-zf-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  const schreib = (n, x) => fs.writeFileSync(path.join(ud, n), JSON.stringify(x)), lies = () => JSON.parse(fs.readFileSync(path.join(ud, 'zwischenfrage.json'), 'utf8'));
  schreib('settings.json', { setupDone: true }); schreib('werkzeuge.json', { leisteGefragt: true }); schreib('einfuehrung.json', {}); schreib('vp-frage.json', { seit: Date.now() });
  schreib('darstellung.json', { name: 'Lukas', sprache: 'de', anim: false });
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9'], env: { ...process.env, LUMEN_TEST: '1', TZ: 'Europe/Zurich', HOME: home, XDG_CONFIG_HOME: path.join(home, '.config') } });
  const js = code => app.evaluate(async ({ webContents }, c) => { const x = webContents.getAllWebContents().find(z => z.getURL().includes('app/start.html')); return x ? x.executeJavaScript(c, true) : null; }, code);
  const bis = async (code, was) => { for (let i = 0; i < 60; i++) { if (await js(code).catch(() => false)) return; await w(150); } throw new Error('nicht eingetroffen: ' + was); };
  const da = '!document.getElementById("zf").classList.contains("hidden")', klick = q => js(`document.querySelector(${JSON.stringify(q)}).click()`);
  const bild = async n => { if (!BILDER) return; await w(700); const b = await app.evaluate(async ({ webContents }) => (await webContents.getAllWebContents().find(z => z.getURL().includes('app/start.html')).capturePage()).toPNG().toString('base64')); fs.writeFileSync(path.join(BILDER, n + '.png'), Buffer.from(b, 'base64')); };
  const faellig = o => { schreib('zwischenfrage.json', { seit: Date.now() - 40 * TAG, naechste: Date.now() - 1000, runde: 0, weg: 0, nie: false, tage: [], ...o }); return js('lumenZwischenfrage().then(() => 1)'); };
  try {
    // Erster Start: noch keine Frage, nur der Beginn der zwei Wochen
    await bis('typeof lumenZwischenfrage === "function"', 'Startseite'); for (let i = 0; i < 40 && !fs.existsSync(path.join(ud, 'zwischenfrage.json')); i++) await w(150);
    assert.ok(Math.abs(lies().naechste - Date.now() - 14 * TAG) < 60000); assert.strictEqual(await js(da), false);
    // Nach einer Sperre heute bleibt sie aus
    await app.evaluate(() => { const d = new Date(), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; global.__lumenTest.tagebuch().days[k] = { sperren: [{ zeit: '08:00', art: 'x' }] }; });
    await faellig(); assert.strictEqual(await js(da), false, 'nach einer Sperre');
    await app.evaluate(() => { const t = global.__lumenTest.tagebuch(); for (const k of Object.keys(t.days)) delete t.days[k]; });
    // An Festtagen liegt zuerst der Festtagsgruss über der Seite (ui/gruss.js)
    await js('{ const g = document.querySelector(".tf-gruss .grj"); if (g) g.click(); }');
    await faellig(); assert.strictEqual(await js(da), true); assert.strictEqual(lies().tage.length, 1); await bild('1-frage');
    // Bis zum Knopf geht nichts hinaus; die Schutzregeln der Seite lassen genau das Formular zu
    await js(`window.__post = []; window.__csp = []; document.addEventListener('securitypolicyviolation', e => __csp.push(e.blockedURI)); window.__echt = window.fetch; window.__ok = false;
      window.fetch = async (u, o) => { if (!String(u).startsWith('https://')) return __echt(u, o); __post.push([u, JSON.parse(o.body)]); if (!__ok) return __echt(u, o); return new Response('{"success":true}'); }; 1`);
    assert.strictEqual(await js('document.querySelector("#zf .zfh").disabled'), true);
    await js('{ const r = document.querySelector("#zf input"); r.value = 62; r.dispatchEvent(new Event("input")); }'); await klick('#zf .zfh');
    assert.strictEqual(await js('document.querySelectorAll("#zf .zfc button").length'), 7); await bild('2-auswahl');
    // «Etwas anderes» braucht ein paar Worte
    await klick('#zf .zfc button:last-child'); assert.strictEqual(await js('document.querySelector("#zf .zfs").disabled'), true);
    await js('{ const t = document.getElementById("zfText"); t.value = "Mehr <b>Ruhe</b>"; t.dispatchEvent(new Event("input")); }'); assert.strictEqual(await js('document.querySelector("#zf .zfs").disabled'), false);
    assert.strictEqual(await js('__post.length'), 0);
    // Die Erlaubnis für die Website erscheint erst mit eigenen Worten und ist nie vorgewählt
    const tippe = x => js(`{ const t = document.getElementById("zfText"); t.value = ${JSON.stringify(x)}; t.dispatchEvent(new Event("input")); }`);
    assert.deepStrictEqual(await js('[document.querySelector("#zf .zfz").hidden, document.querySelector("#zf .zfz input").checked]'), [false, false]);
    await tippe(''); assert.strictEqual(await js('document.querySelector("#zf .zfz").hidden'), true); await tippe('Mehr <b>Ruhe</b>'); await klick('#zf .zfz input'); await bild('2b-website');
    // Kein Internet: Der Text bleibt stehen, der Stand auch
    await klick('#zf .zfs'); await bis('!document.querySelector("#zf .zfw").hidden', 'Fehlermeldung'); await bild('3-kein-internet');
    assert.strictEqual(await js('document.getElementById("zfText").value'), 'Mehr <b>Ruhe</b>'); assert.strictEqual(lies().runde, 0); assert.deepStrictEqual(await js('__csp'), [], 'Schutzregeln der Seite');
    // Gesendet: Danke, drei Monate Ruhe, kein gemerkter Wunsch
    await js('__ok = true; __post.length = 0; 1'); await klick('#zf .zfs'); await bis('/Danke/.test(document.querySelector("#zf h3").textContent)', 'Danke'); await bild('4-danke');
    const [[u, p]] = await js('__post'); assert.strictEqual(u, 'https://api.web3forms.com/submit'); assert.strictEqual(p.subject, 'Lumen: Zwischenfrage');
    assert.ok(p.message.includes('Auswahl: Etwas anderes') && p.message.includes('Mehr <b>Ruhe</b>') && /Lumen [\d.]+ · (Mac|Windows) · de\nAuf der Website zeigen: ja, ohne Namen$/.test(p.message)); assert.ok(!JSON.stringify(p).includes('Lukas'));
    assert.strictEqual(lies().runde, 1); assert.strictEqual(lies().wunsch, ''); assert.ok(lies().naechste > Date.now() + 90 * TAG);
    await bis('!(' + da + ')', 'verschwindet von selbst');
    // Zweite Frage: Kurse. × heisst später
    await faellig({ runde: 1 }); assert.strictEqual(await js('document.querySelectorAll("#zf .tf-zfp button").length'), 3); await bild('5-kurse');
    await klick('#zf .zfx'); await bis('!(' + da + ')', 'geschlossen'); assert.strictEqual(lies().weg, 1); assert.strictEqual(lies().runde, 1);
    // «Nicht mehr fragen» gilt für immer
    await faellig(); await klick('#zf .zfb .zft'); await bis('!(' + da + ')', 'geschlossen'); assert.strictEqual(lies().nie, true); await js('lumenZwischenfrage().then(() => 1)'); assert.strictEqual(await js(da), false);
    console.log('alle Tests ok');
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
