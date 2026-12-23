// Strom und Speicher (22.12.): unbenutzte Tabs schlafen, Bildschirmprüfung nur bei geänderten Teilen, Kerzen kommen zur Ruhe.
// Unter Linux: xvfb-run -a node test/tempo-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..');
const seiten = {
  '/a': '<title>Eins</title><p>Seite eins</p>', '/b': '<title>Zwei</title><p>Seite zwei</p>',
  '/form': '<title>Formular</title><textarea id=t></textarea>', '/form2': '<title>Getippt</title><textarea></textarea>', '/laeuft': '<title>Frage</title><script>window.onbeforeunload=()=>true</script>',
  '/ecke': '<title>Ecke</title><body style="margin:0"><div id=e style="position:fixed;left:0;top:0;width:200px;height:150px;background:#fc8"></div>'
};
(async () => {
  const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end('<!doctype html>' + (seiten[q.url] || '')); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const U = p => `http://127.0.0.1:${srv.address().port}${p}`;
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-tempo-'));
  const ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ setupDone: true }));
  fs.writeFileSync(path.join(ud, 'werkzeuge.json'), JSON.stringify({ leisteGefragt: true }));
  fs.writeFileSync(path.join(ud, 'einfuehrung.json'), '{}');
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const T = (name, ...a) => app.evaluate((e, [n, a]) => global.__lumenTest[n](...a), [name, a]);
  try {
    await w(7000);
    const endlos = await app.evaluate(({ webContents }) => webContents.getAllWebContents().find(x => /start\.html/.test(x.getURL())).executeJavaScript('document.getAnimations().filter(a => a.effect.getTiming().iterations === Infinity).length'));
    assert.strictEqual(endlos, 0, 'keine endlose Animation auf der Startseite');

    const a = await T('newTab', U('/a')); await w(800);
    await T('tabJs', a, `location.href=${JSON.stringify(U('/b'))}`); await w(800);
    const f = await T('newTab', U('/form')); await w(800);
    await T('tabJs', f, 'document.getElementById("t").value = "angefangen"');
    const l = await T('newTab', U('/laeuft')); await w(800);
    const g = await T('newTab', U('/form2')); await w(800);
    await app.evaluate(({ webContents }, u) => { const wc = webContents.getAllWebContents().find(x => x.getURL() === u); wc.sendInputEvent({ type: 'keyDown', keyCode: 'a' }); }, U('/form2'));
    const e = await T('newTab', U('/ecke')); await w(1500);
    await T('tabsSchlafen'); assert.ok(!(await T('tabStand', a)).weg, 'gerade benutzt: bleibt wach');
    // Playwright hält jede Seite als «wird aufgenommen»; ohne Playwright ist das false
    await app.evaluate(({ webContents }) => { for (const x of webContents.getAllWebContents()) x.isBeingCaptured = () => false; });
    // Auf langsamen Rechnern lädt die Seite noch oder der Prozess endet später: nachfragen statt einmal warten
    let st; for (let i = 0; i < 15; i++) { await T('tabsSchlafen', 0); await w(1200); st = await T('tabStand', a); if (st.schlaeft && st.weg) break; }
    const lage = () => app.evaluate(({ webContents }) => webContents.getAllWebContents().map(x => [x.getURL().slice(0, 60), x.getOSProcessId(), x.isLoading(), x.isCurrentlyAudible(), x.isAudioMuted(), x.isCrashed()]));
    assert.ok(st.schlaeft && st.weg, 'unbenutzter Tab schläft: ' + (st.schlaeft && st.weg ? '' : JSON.stringify([st, await lage()]))); assert.strictEqual(st.url, U('/b'), 'Adresse bleibt'); assert.strictEqual(st.titel, 'Zwei', 'Titel bleibt');
    assert.ok(!(await T('tabStand', f)).weg, 'angefangene Eingabe: bleibt wach');
    assert.ok(!(await T('tabStand', g)).weg, 'getippt: bleibt wach');
    assert.ok(!(await T('tabStand', l)).weg, 'Seite will vor dem Verlassen fragen: bleibt wach');
    assert.ok(!(await T('tabStand', e)).weg, 'offener Tab bleibt wach');
    await T('activate', a); await w(1500);
    const wach = await T('tabStand', a);
    assert.ok(!wach.schlaeft && !wach.weg && wach.zurueck, 'geweckt, Zurück geht noch');
    assert.strictEqual(await T('tabJs', a, 'document.body.innerText.trim()'), 'Seite zwei', 'Seite wieder da');

    // Bildschirmprüfung: zählen, wie viele Teile wirklich geprüft werden
    await T('activate', e); await T('setS', { bildschirmPruefung: true }); await w(500);
    await app.evaluate(({ ipcMain }) => { global.__n = 0; ipcMain.on('classified', () => global.__n++); });
    const zahl = async () => { let r; for (let i = 0; i < 40 && (r = await T('bildschirmLive', e)) === 'aus'; i++) await w(500); return [r, await app.evaluate(() => { const n = global.__n; global.__n = 0; return n; })]; };
    for (let i = 0; i < 60; i++) { const [r, n] = await zahl(); if (r === 'ok' && !n) break; await w(500); }
    await app.evaluate(() => { global.__n = 0; });
    await T('tabJs', e, 'document.getElementById("e").style.background = "#0af"'); await w(600);
    let summe = 0; for (let i = 0; i < 30; i++) { const [r, n] = await zahl(); summe += n; if (r === 'ok' && !n && summe) break; await w(500); }
    assert.strictEqual(summe, 2, 'nur ganzes Bild und geändertes Viertel geprüft, waren ' + summe);

    // Treffer verwischt; nach dem Neuladen wird frisch geprüft und wieder verwischt
    const verwischt = () => T('tabJs', e, '!!document.getElementById("lumen-bp")');
    await T('bpVorgabe', { porn: 1, hentai: 0, sexy: 0 });
    await T('tabJs', e, 'document.getElementById("e").style.background = "#f0a"');
    for (let i = 0; i < 20 && !(await verwischt()); i++) await w(500);
    assert.ok(await verwischt(), 'Treffer verwischt');
    await T('tabJs', e, 'location.reload()'); await w(1500);
    for (let i = 0; i < 20 && !(await verwischt()); i++) await w(500);
    assert.ok(await verwischt(), 'nach dem Neuladen wieder verwischt');
    console.log('ok: Tabs schlafen und wachen auf, nur geänderte Teile geprüft, Kerzen ruhig');
  } finally { await app.close().catch(() => {}); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
