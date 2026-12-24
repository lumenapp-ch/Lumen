// Sicherheitsprüfung (21.12.): App-Links, Domains für Passwörter, Lumen-Kopien als Node, Downloads,
// und mit --electron in der echten App: Webseiten erreichen lumen:// nicht, öffnen keine App ohne Klick,
// alle Lumen-Seiten laufen mit Schutzregeln (CSP) ohne Verstoss.
// node test/sicherheit-test.js            (überall)
// xvfb-run node test/sicherheit-test.js --electron   (braucht playwright und node_modules/electron)
const fs = require('fs'), os = require('os'), path = require('path');
let fehler = 0;
const norm = x => JSON.stringify(x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x);
const pruefe = (name, ist, soll) => { if (norm(ist) !== norm(soll)) { fehler++; console.log('FEHLER', name, '→', JSON.stringify(ist), 'erwartet', JSON.stringify(soll)); } };

// ---------- App-Links ----------
const anm = require('../lib/anmeldung');
pruefe('Systemeinstellungen gesperrt', anm.appLinkOk('x-apple.systempreferences:com.apple.preference.security'), false);
pruefe('Hilfe-App gesperrt', anm.appLinkOk('x-apple-helpbasic:foo'), false);
pruefe('Terminal-Handbuch gesperrt', anm.appLinkOk('x-man-page://ls'), false);
pruefe('Discord erlaubt (mit Rückfrage)', [anm.appLinkOk('discord://-/channels/@me'), anm.appLinkDirekt('discord://-/channels/@me')], [true, false]);
pruefe('Anmelde-Rückweg direkt', anm.appLinkDirekt('msauth.com.microsoft.teams://auth?code=1'), true);
pruefe('Claude-Rückweg direkt', anm.appLinkDirekt('claude://oauth/callback?code=1'), true);

// ---------- Domains für Passwörter (Public Suffix List) ----------
const pw = require('../lib/passwoerter');
for (const [host, soll] of [['accounts.google.com', 'google.com'], ['www.bbc.co.uk', 'bbc.co.uk'], ['firma.sharepoint.com', 'firma.sharepoint.com'],
  ['x.github.io', 'x.github.io'], ['shop.myshopify.com', 'shop.myshopify.com'], ['login.example.ch', 'example.ch'], ['a.b.blogspot.com', 'b.blogspot.com']])
  pruefe('Domain ' + host, pw.baseDomain(host), soll);
pruefe('fremde Firmen getrennt', pw.baseDomain('a.sharepoint.com') === pw.baseDomain('b.sharepoint.com'), false);

// ---------- Wächter: Lumen als Node gestartet ----------
const daemon = require('../lib/daemon');
const ps = [
  '  101   501 /Applications/Lumen.app/Contents/MacOS/Lumen --type=renderer',
  '  202   501 /Applications/Lumen.app/Contents/MacOS/Lumen /tmp/x.js ELECTRON_RUN_AS_NODE=1 PATH=/usr/bin',
  '  203   501 /Users/a/Desktop/Kopie.app/Contents/MacOS/Lumen x.js ELECTRON_RUN_AS_NODE=true HOME=/Users/a',
  '  204     0 /Applications/Lumen.app/Contents/MacOS/Lumen /Applications/Lumen.app/Contents/Resources/app/lib/daemon.js ELECTRON_RUN_AS_NODE=1',
  '  205   501 /Applications/Lumen.app/Contents/MacOS/Lumen ELECTRON_RUN_AS_NODE=0'].join('\n');
pruefe('Node-Lumen als Benutzer wird erkannt', daemon.nodeLumenAusPs(ps, 999).map(p => p.pid).sort(), [202, 203]);

// ---------- Tresor-Format ----------
const tresor = require('../lib/tresor');
pruefe('Tresor hat neues Format', typeof tresor.encrypt2 === 'function' && typeof tresor.schluessel2Aus === 'function', true);

// ---------- Lumen-Seiten ohne eingebettete Klick-Befehle (CSP) ----------
const ui = path.join(__dirname, '../ui');
const mitOnclick = fs.readdirSync(ui).filter(f => f.endsWith('.html')).filter(f => / on[a-z]+="/i.test(fs.readFileSync(path.join(ui, f), 'utf8')));
pruefe('Lumen-Seiten ohne onclick=…', mitOnclick, []);
// Die Schutzregeln (form-action 'none') blockieren Formulare mit Zieladresse still: so ging das Suchfeld der Startseite in 2.25.2 bis 2.29.0 nicht.
pruefe('Lumen-Seiten ohne <form action=…>', fs.readdirSync(ui).filter(f => f.endsWith('.html')).filter(f => /<form[^>]* action=/i.test(fs.readFileSync(path.join(ui, f), 'utf8'))), []);
pruefe('Schutzregeln in main.js', /function lumenCsp\(/.test(fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8')), true);

if (!process.argv.includes('--electron')) { console.log(fehler ? fehler + ' Fehler' : 'Sicherheit: alle Tests ok'); process.exit(fehler ? 1 : 0); }

// ---------- In der echten App ----------
const http = require('http');
const seiten = {
  '/erkennen': `<!doctype html><body><script>
window.R = {};
const s = document.createElement('script'); s.src = 'lumen://app/sprache.js'; s.onload = () => R.skript = 'geladen'; s.onerror = () => R.skript = 'gesperrt'; document.head.append(s);
const i = new Image(); i.onload = () => R.bild = 'geladen'; i.onerror = () => R.bild = 'gesperrt'; i.src = 'lumen://app/128.png';
fetch('lumen://app/settings.html').then(() => R.fetch = 'geladen', () => R.fetch = 'gesperrt');
const f = document.createElement('iframe'); f.src = 'lumen://app/blocked.html'; document.body.append(f);
setTimeout(() => { try { R.rahmen = f.contentWindow.location.href.startsWith('lumen:') ? 'geladen' : 'gesperrt'; } catch (e) { R.rahmen = 'gesperrt'; } }, 1500);
</script>`,
  '/wegleiten': `<!doctype html><script>setTimeout(() => location.href = 'lumen://app/settings.html', 200)</script>`,
  '/app': `<!doctype html><script>setTimeout(() => location.href = 'x-apple.systempreferences:com.apple.preference.security', 200); setTimeout(() => location.href = 'discord://-/channels/@me', 700)</script>`
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { _electron } = require('playwright');
  const srv = http.createServer((q, r) => { const p = seiten[q.url]; r.writeHead(p ? 200 : 404, { 'content-type': 'text/html' }); r.end(p || ''); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const basis = 'http://127.0.0.1:' + srv.address().port;
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-sicherheit-'));
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, LUMEN_TEST: '1', HOME: home }, timeout: 60000 });
  try {
    await sleep(6000);
    await app.evaluate(({ shell }) => { global.__ext = []; shell.openExternal = async u => { global.__ext.push(u); }; });
    const t1 = await app.evaluate(({}, u) => global.__lumenTest.newTab(u), basis + '/erkennen');
    // Der Rahmen meldet sich als Letzter (1,5 s nach dem Laden): auf langsamen Rechnern darauf warten statt fest 3,5 s
    for (let i = 0; i < 60 && !(await app.evaluate(({}, id) => global.__lumenTest.tabJs(id, 'typeof R === "object" && Object.keys(R).length === 4'), t1).catch(() => false)); i++) await sleep(250);
    pruefe('Webseite erreicht lumen://', await app.evaluate(({}, id) => global.__lumenTest.tabJs(id, 'JSON.stringify(R)'), t1).then(JSON.parse), { skript: 'gesperrt', bild: 'gesperrt', fetch: 'gesperrt', rahmen: 'gesperrt' });
    const t2 = await app.evaluate(({}, u) => global.__lumenTest.newTab(u), basis + '/wegleiten');
    await sleep(2000);
    const url2 = (await app.evaluate(() => global.__lumenTest.tabsInfo())).find(t => t.id === t2).url;
    pruefe('Webseite leitet nicht zu Lumen-Seite', url2.startsWith('lumen:'), false);
    await app.evaluate(({}, u) => global.__lumenTest.newTab(u), basis + '/app');
    await sleep(2500);
    pruefe('App öffnet sich ohne Klick', await app.evaluate(() => global.__ext), []);
    // Suchfeld der Startseite: tippen und Enter, wie von Hand
    // «Internet» im Test: jede https-Adresse antwortet mit einer leeren Seite, so braucht es kein Netz
    const suchen = async text => {
      const vorher = await app.evaluate(({ webContents }) => webContents.getAllWebContents().map(x => x.id));
      await app.evaluate(() => global.__lumenTest.newTab('lumen://app/start.html'));
      await sleep(2000);
      const id = await app.evaluate(async ({ webContents }, { text, vorher }) => {
        const wc = webContents.getAllWebContents().find(x => !vorher.includes(x.id) && x.getURL() === 'lumen://app/start.html');
        if (!wc.session.protocol.isProtocolHandled('https')) wc.session.protocol.handle('https', () => new Response('<!doctype html><title>Test</title>', { headers: { 'content-type': 'text/html' } }));
        wc.focus(); await wc.executeJavaScript("document.getElementById('q').focus()");
        await wc.insertText(text);
        for (const type of ['keyDown', 'char', 'keyUp']) wc.sendInputEvent({ type, keyCode: type === 'char' ? '\r' : 'Enter' });
        return wc.id;
      }, { text, vorher });
      await sleep(1500);
      return app.evaluate(({ webContents }, id) => webContents.fromId(id).getURL(), id);
    };
    pruefe('Startseite sucht', await suchen('srf wetter'), 'https://www.google.com/search?safe=active&q=srf%20wetter');
    pruefe('Startseite öffnet Adresse', await suchen('srf.ch'), 'https://srf.ch/');
    pruefe('Startseite sperrt unpassende Suche', (await suchen('porno')).startsWith('lumen://app/blocked.html'), true);
    const html = fs.readdirSync(ui).filter(f => f.endsWith('.html'));
    const verstoesse = await app.evaluate(async ({ BrowserWindow }, { html, preload }) => {
      const out = [];
      for (const s of html) {
        const w = new BrowserWindow({ show: false, webPreferences: { preload, sandbox: true } });
        w.webContents.on('console-message', e => { const m = e.message || ''; if (/Content Security Policy|Refused to/i.test(m)) out.push(s + ': ' + m.slice(0, 160)); });
        await Promise.race([w.loadURL('lumen://app/' + s).catch(() => {}), new Promise(r => setTimeout(r, 5000))]);
        await new Promise(r => setTimeout(r, 800));
        w.destroy();
      }
      return out;
    }, { html, preload: path.join(ui, 'ui-preload.js') });
    pruefe('CSP-Verstösse auf ' + html.length + ' Lumen-Seiten', verstoesse, []);
  } finally { await app.close().catch(() => {}); srv.close(); }
  console.log(fehler ? fehler + ' Fehler' : 'Sicherheit (mit Electron): alle Tests ok');
  process.exit(fehler ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
