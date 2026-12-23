// Kurze Einrichtung in der echten App: höchstens 6 Schritte, mit «Ich habe noch niemanden» 4, nichts ragt über den Knopf, die Wahl wird
// gespeichert, und Lumen erinnert ohne Vertrauensperson einmal pro Woche. Unter Linux: xvfb-run -a node test/einrichtung-test.js [Bilderordner]
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), BILDER = process.argv[2];
const deutsch = [];   // Sätze, die in einer anderen Sprache (halb) deutsch stehen bleiben
async function lauf(weg, sprache) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-einr-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'darstellung.json'), JSON.stringify({ name: 'Lukas', sprache, thema: 'creme', anim: false }));
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9', ...(BILDER ? ['--force-device-scale-factor=2'] : [])], env: { ...process.env, TZ: 'Europe/Zurich', HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const js = async (teil, code, mal = 60) => { for (let i = 0; i < mal; i++) { const r = await app.evaluate(async ({ webContents }, [t, c]) => { const x = webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop(); return x ? { r: await x.executeJavaScript(c) } : null; }, [teil, code]); if (r) return r.r; await w(200); } throw new Error('Seite fehlt: ' + teil); };
  const bis = async (teil, code, was) => { for (let n = 0; n < 60; n++) { if (await js(teil, code, 1).catch(() => false)) return; await w(200); } throw new Error('nicht eingetroffen: ' + was); };
  const bild = async (teil, n) => { if (!BILDER) return; await w(700); const b = await app.evaluate(async ({ webContents }, t) => (await webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop().capturePage()).toJPEG(92).toString('base64'), teil); fs.writeFileSync(path.join(BILDER, `${sprache}-${weg}-${n}.jpg`), Buffer.from(b, 'base64')); };
  const z = 'app/wizard.html', jetzt = () => js(z, 'document.querySelector(".step.on").dataset.step');
  const lies = f => JSON.parse(fs.readFileSync(path.join(ud, f), 'utf8'));
  // Am Bildschirmrand: Inhalt endet über den Knöpfen (die Seitenleisten-Wahl rollt selbst)
  const passt = async () => { const n = await jetzt(), r = await js(z, `(() => { const s = document.querySelector('.step.on'); return [Math.max(...[...s.children].map(e => e.getBoundingClientRect().bottom)), document.getElementById('nav').getBoundingClientRect().top + 14, Math.max(...[...s.querySelectorAll('*')].map(e => e.getBoundingClientRect().right))]; })()`); assert.ok(r[0] <= r[1] && r[2] <= 640, `${sprache}: Schritt «${n}» zu gross: ${r.map(Math.round)}`);
    if (sprache !== 'de') { const t = await js(z, 'document.querySelector(".step.on").innerText'), d = t.match(/.*(?<![\p{L}])(und|von|uhr|kannst|wird|nicht|dein|deine|für|eignet|eigener|seiten|kirchenjahr|wissen|noch|offen|gesperrt)(?![\p{L}]).*/giu); if (d) deutsch.push(...d.map(x => `${sprache} «${n}»: ${x}`)); } };
  const klick = async sel => { await js(z, `document.querySelector(${JSON.stringify(sel)}).click()`); await w(250); };
  const weiter = async ziel => { await klick('#next'); await bis(z, `document.querySelector('.step.on').dataset.step === '${ziel}'`, ziel); await w(400); await passt(); };
  try {
    await bis(z, 'document.readyState === "complete" && typeof sichtbar === "function"', 'Einrichtung');
    await js(z, `document.fonts.ready.then(() => { platform = 'darwin'; show(); })`); await w(400); await passt(); await bild(z, '0');
    await weiter('ausrichtung'); await klick('[data-group="modus"] [data-value="kampf"]'); await passt(); await bild(z, '1');
    await weiter('schutz'); await bild(z, '2');
    // Freiwilliger Teil: Nachtruhe gleich beim Schutz, danach zurück auf denselben Schritt
    await klick('.step.on [data-x="time"]'); assert.strictEqual(await jetzt(), 'time'); await passt();
    await klick('#back'); assert.strictEqual(await jetzt(), 'schutz');
    await klick('.step.on [data-x="messenger"]'); await klick('#msgWahl [data-m="telegram"]'); await passt(); await weiter('schutz');
    await weiter('vp'); await klick(`[data-group="wo"] [data-value="${weg}"]`); await bild(z, '3');
    const zahl = await js(z, 'sichtbar().length - 2'); assert.strictEqual(zahl, weg === 'niemand' ? 4 : 6, 'Anzahl Schritte');
    if (weg === 'niemand') { await weiter('niemand'); await bild(z, '4'); await weiter('done'); } else {
      await weiter('pin'); await js(z, `for (const f of ['pin1', 'pin2']) document.getElementById(f).value = 'drei rote Velos';0`); await weiter('protect'); await bild(z, '5');
      await klick('#skip'); assert.strictEqual(await jetzt(), 'done'); await w(400); await passt();
    }
    await bild(z, '6');
    const set = lies('settings.json');
    assert.strictEqual(!!set.pinHash, weg === 'hier', 'Passwort nur mit Vertrauensperson');
    assert.ok(set.setupDone && set.strictness === 'strict' && set.modus === 'kampf' && set.blockedApps.includes('Safari') && set.messenger.includes('telegram'), 'Wahl gespeichert');
    assert.strictEqual(set.quietFrom, '23:00', 'Nachtruhe aus dem freiwilligen Teil');
    const wz = lies('werkzeuge.json'); assert.ok(wz.leisteGewaehlt && wz.leiste.includes('anlaufstellen'), 'Vorschlag für die Seitenleiste gilt, auch ohne den Schritt zu öffnen');
    // Freiwilliger Teil am Schluss wirkt noch, obwohl schon gespeichert ist
    await klick('.step.on [data-x="privat"]'); await bis(z, 'document.querySelectorAll("#pvWahl .pv").length > 3', 'Bereiche'); await passt(); await weiter('done');
    assert.ok(await js(z, `document.querySelector('[data-x="privat"]').classList.contains('ok')`));
    await js(z, `setTimeout(() => document.getElementById('next').click(), 50)`); await w(1500);
    // Erinnerung auf der Startseite: erst nach einer Woche, «Später» schweigt, mit Passwort nie
    const start = 'app/start.html', frage = t => js(start, `window.lumenStart.vpFrage(${t ? JSON.stringify(t) : ''})`);
    assert.strictEqual(await frage(), false, 'nicht gleich am ersten Tag');
    fs.writeFileSync(path.join(ud, 'vp-frage.json'), JSON.stringify({ seit: Date.now() - 8 * 86400000 }));
    assert.strictEqual(await frage(), weg === 'niemand');
    if (weg === 'niemand') {
      await js(start, 'vpFrage();0'); await bis(start, `!document.getElementById('vpf').classList.contains('hidden')`, 'Frage sichtbar'); if (sprache !== 'de') assert.ok(!/Vertrauensperson|Später/.test(await js(start, `document.getElementById('vpf').innerText`)), 'Erinnerung übersetzt'); await bild(start, '7');
      await js(start, `document.getElementById('vpfNein').click()`); await w(300);
      assert.ok(await js(start, `document.getElementById('vpf').classList.contains('hidden')`)); assert.strictEqual(await frage(), false, '«Später» schweigt');
      await js(start, `document.getElementById('vpfJa').click()`); await bis('app/fern.html', 'true', 'Seite zum Verbinden');
    }
    console.log(`einrichtung-test ${weg} ${sprache}: ok`);
  } finally { await app.close().catch(() => {}); }
}
(async () => { await Promise.all([lauf('niemand', 'de'), lauf('hier', 'fr')]); await Promise.all([lauf('niemand', 'it'), lauf('hier', 'en')]); assert.deepStrictEqual([...new Set(deutsch)], [], 'noch deutsch'); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
