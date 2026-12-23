// Schliesst eine Webseite ihren Tab selbst (window.close, z. B. Werbe- oder Weiterleitungs-Tabs aus einer Suche, Bank- und Anmeldefenster),
// muss der Tab verschwinden. Vorher blieb er ohne Inhalt in der Liste, und bei der nächsten Seite kam die Meldung
// «A JavaScript error occurred in the main process … reading 'getURL'» (23.12.).
// Unter Linux: xvfb-run -a node test/tab-schliesst-selbst-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>Seite ' + q.url + '</title><p>Guten Tag</p>'); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const B = 'http://127.0.0.1:' + srv.address().port;
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-tabzu-'));
  fs.mkdirSync(path.join(home, '.config', 'Lumen'), { recursive: true });
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server'], env: { ...process.env, HOME: home, LUMEN_TEST: '1' } });
  const T = (f, a) => app.evaluate((_, [src, arg]) => (0, eval)('(' + src + ')')(global.__lumenTest, arg), [f.toString(), a]);
  const tabs = () => T(t => t.tabsAnsicht());
  const inSeite = (url, js) => app.evaluate(({ webContents }, [u, j]) => webContents.getAllWebContents().find(x => !x.isDestroyed() && x.getURL() === u).executeJavaScript(j, true), [url, js]);
  const fehler = () => app.evaluate(() => global.__fehler);
  try {
    await w(9000);
    await app.evaluate(() => { global.__fehler = []; process.on('uncaughtException', e => global.__fehler.push(e.stack)); process.on('unhandledRejection', e => global.__fehler.push('Promise: ' + (e && e.stack))); });
    await T(t => t.closeOverlay());
    await T((t, u) => t.newTab(u), B + '/suche'); await w(1500);
    const vorher = (await tabs()).length;

    // Tab im Vordergrund schliesst sich selbst
    await inSeite(B + '/suche', `window.f = window.open('/werbung'); 0`); await w(1500);
    assert.strictEqual((await tabs()).length, vorher + 1, 'neuer Tab offen');
    await inSeite(B + '/werbung', 'window.close(); 0').catch(() => {}); await w(1000);
    assert.deepStrictEqual(await fehler(), [], 'keine Fehlermeldung beim Schliessen');
    let l = await tabs();
    assert.strictEqual(l.length, vorher, 'Tab ist weg');
    assert.ok(l.some(x => x.url === B + '/suche' && x.sichtbar), 'die Suche ist wieder vorne');

    // Tab wird von der öffnenden Seite geschlossen, während diese weiterlädt und das Vollbild an ist
    await inSeite(B + '/suche', `window.f = window.open('/zwei'); 0`); await w(1500);
    await inSeite(B + '/zwei', 'document.documentElement.requestFullscreen().catch(() => {}); 0'); await w(700);
    await inSeite(B + '/suche', `window.f.close(); location.href = '/treffer'; 0`).catch(() => {}); await w(1500);
    l = await tabs();
    assert.strictEqual(l.length, vorher, 'zweiter Tab ist weg');
    assert.ok(l.some(x => x.url === B + '/treffer' && x.sichtbar), 'Trefferseite ist vorne');

    // Verschwindet die Ansicht eines Messengers, geht der Bereich zu und lässt sich wieder öffnen
    const alle = () => app.evaluate(({ webContents }) => webContents.getAllWebContents().map(x => x.id));
    await T(t => { t.setS({ messenger: ['whatsapp'] }); });
    const davor = await alle();
    await T(t => { t.openPage('whatsapp'); });
    assert.strictEqual((await T(t => t.inner())).name, 'whatsapp', 'WhatsApp offen');
    const neu = (await alle()).filter(i => !davor.includes(i));
    assert.strictEqual(neu.length, 1, 'eine neue Ansicht');
    await w(1000);
    await app.evaluate(({ webContents }, id) => webContents.fromId(id).close(), neu[0]); await w(1000);
    assert.ok(!(await T(t => t.inner())), 'Bereich ist zu');
    await T(t => { t.openPage('whatsapp'); }); await w(1000);
    assert.strictEqual((await T(t => t.inner())).name, 'whatsapp', 'WhatsApp wieder offen');
    await T(t => { t.openPage('heute'); }); await w(500);
    assert.deepStrictEqual(await fehler(), [], 'keine Fehlermeldung nach dem Messenger');

    // Das Fenster von Lumen schliessen und wieder öffnen darf dabei nichts auslösen
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(x => /browser\.html/.test(x.webContents.getURL())).close()); await w(1500);
    await app.evaluate(({ app }) => app.emit('activate')); await w(5000);
    assert.ok((await tabs()).length >= 1, 'nach dem Wiederöffnen sind Tabs da');
    assert.deepStrictEqual(await fehler(), [], 'keine Fehlermeldung');
    console.log('ok: Seiten dürfen ihren Tab selbst schliessen');
  } finally { console.log((await fehler().catch(() => [])).join('\n').slice(0, 1500)); await app.close().catch(() => {}); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
