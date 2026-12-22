// Vertrauensperson aus der Ferne in der echten App: Einrichtung mit Link, Bestätigung, Passwort gilt. Unter Linux: xvfb-run -a node test/fern-app-test.js [Bilderordner] [Sprache]
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { _electron } = require('playwright');
const fern = require('../lib/fern'), begleiter = require('../lib/begleiter');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), BILDER = process.argv[2], SPRACHE = process.argv[3] || 'de';
// Was der Begleiter antwortet (gleich gerechnet, siehe fern-test.js)
function antwort(link) {
  const v = begleiter.dec(link.split('#v=')[1]), pub = Buffer.from(v.p, 'base64url'), paar = crypto.createECDH('prime256v1'), eigen = paar.generateKeys(), a = fern.ableiten(paar.computeSecret(pub), pub, eigen), i = fern.kennung(pub);
  return { pw: a.pw, link: begleiter.BASE + 'begleiter/#w=' + begleiter.enc({ v: 1, i, p: eigen.toString('base64url'), c: fern.probe(a.key, i), n: 'Paul' }) };
}
async function lauf(spaeter) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-fern-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'darstellung.json'), JSON.stringify({ name: 'Lukas', sprache: SPRACHE, thema: 'creme', anim: false }));
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9'], env: { ...process.env, TZ: 'Europe/Zurich', HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const js = async (teil, code, mal = 40) => { for (let i = 0; i < mal; i++) { const r = await app.evaluate(async ({ webContents }, [t, c]) => { const x = webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop(); return x ? { r: await x.executeJavaScript(c) } : null; }, [teil, code]); if (r) return r.r; await w(150); } throw new Error('Seite fehlt: ' + teil); };
  const bis = async (teil, code, was) => { for (let i = 0; i < 3; i++) for (let n = 0; n < 15; n++) { if (await js(teil, code, 1).catch(() => false)) return; await w(150); } throw new Error('nicht eingetroffen: ' + was); };
  const bild = async (teil, n) => { if (!BILDER) return; await w(900); const b = await app.evaluate(async ({ webContents }, t) => { const x = webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop(); await x.capturePage(); await new Promise(r => setTimeout(r, 400)); return (await x.capturePage()).toJPEG(92).toString('base64'); }, teil); fs.writeFileSync(path.join(BILDER, n + '.jpg'), Buffer.from(b, 'base64')); };
  const z = 'app/wizard.html', schritt = n => `document.querySelector('.step[data-step="${n}"]').classList.contains('on')`;
  try {
    await bis(z, 'document.readyState === "complete" && !!window.lumenFern', 'Einrichtung');
    const vor = async ziel => { for (let i = 0; i < 25; i++) { if (await js(z, schritt(ziel))) return; await js(z, `(document.getElementById('next').classList.contains('hidden') ? document.getElementById('skip') : document.getElementById('next')).click()`); await w(350); } throw new Error('Schritt fehlt: ' + ziel + ' / ' + await js(z, 'document.querySelector(".step.on").dataset.step')); };
    await vor('wo'); await bild(z, '1-frage');
    await js(z, `document.querySelector('.step[data-step="wo"] [data-value="fern"]').click()`); await w(300);
    await vor('fern'); await bis(z, '!!document.querySelector("#fernBox input")', 'Link'); await bild(z, '2-link');
    if (spaeter) { // «Später»: Lumen filtert schon, aber ohne Passwort; die Bestätigung kommt danach als Link
      await vor('done'); await js(z, `setTimeout(() => document.getElementById('next').click(), 50)`); await w(2500); // schliesst das Fenster
      const lies = () => JSON.parse(fs.readFileSync(path.join(ud, 'settings.json'), 'utf8'));
      assert.ok(lies().setupDone && !lies().pinHash, 'ohne Bestätigung kein Passwort (sonst ausgesperrt)');
      assert.ok(fs.existsSync(path.join(ud, 'fern.json')), 'Link bleibt offen');
      const offen = JSON.parse(fs.readFileSync(path.join(ud, 'fern.json'), 'utf8')), a = antwort(offen.link); // Testrechner ohne Schlüsselbund: lesbar
      // Ohne Internet: die Begleiter-Seite antwortet leer
      await app.evaluate(({ webContents }) => { for (const x of new Set(webContents.getAllWebContents().map(c => c.session))) try { x.protocol.handle('https', () => new Response('<p>Begleiter</p>', { headers: { 'content-type': 'text/html' } })); } catch {} });
      await app.evaluate((e, u) => { const t = global.__lumenTest.newTab(u); global.__lumenTest.activate(t && t.id || t); }, a.link);
      await bis('app/fern.html', '!!document.querySelector("#fern h2")', 'Seite Vertrauensperson verbinden'); await bild('app/fern.html', '4-spaeter');
      for (let i = 0; i < 30 && !lies().pinHash; i++) await w(150);
      assert.ok(lies().pinHash, 'Bestätigung als Link: Passwort gilt');
      return console.log('fern-app-test (später): ok');
    }
    // Der Link steht nur im Hauptprozess und im QR-Code; hier über denselben Befehl wie die Seite
    const link = (await js(z, `window.lumen.settings('fern', { cmd: 'stand' })`)).link, a = antwort(link);
    const ein = t => js(z, `(() => { const e = document.querySelector('#fernBox input'); e.value = ${JSON.stringify(t)}; e.dispatchEvent(new Event('input')); })()`);
    await ein(antwort(fern.neu('Lukas').link).link); await bis(z, '!!document.querySelector("#fernBox .fernmsg").textContent', 'fremde Bestätigung abgelehnt');
    assert.ok(await js(z, schritt('fern')));
    await ein(a.link); await bis(z, '!' + schritt('fern'), 'weiter nach der Bestätigung');
    await vor('done'); await bild(z, '3-fertig');
    await js(z, `setTimeout(() => document.getElementById('next').click(), 50)`); await w(2500); // schliesst das Fenster
    const set = JSON.parse(fs.readFileSync(path.join(ud, 'settings.json'), 'utf8'));
    assert.ok(set.setupDone && set.pinHash, 'Passwort gesetzt'); assert.ok(!JSON.stringify(set).includes(a.pw), 'nur als Prüfwert');
    console.log('fern-app-test: ok');
  } finally { await app.close().catch(() => {}); }
}
Promise.all([lauf(false), lauf(true)]).catch(e => { console.error(e); process.exit(1); });
