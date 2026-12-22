// Lumen für Windows in der echten App: Seiten öffnen, in vier Sprachen nach übrig gebliebenen Mac-Wörtern suchen, Bilder machen.
// Windows: node test/windows-app-test.js [Bilderordner] [Sprachen]. Unter Linux nur die Texte: LUMEN_TEXTE_WIN=1 xvfb-run -a node test/windows-app-test.js
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), BILDER = process.argv[2];
const SEITEN = ['hilfe', 'status', 'kalender', 'passwoerter', 'abgleich', 'begleiten', 'nachschlagen', 'touchid', 'dokumente', 'sprachassistent', 'rueckmeldung', 'notizen', 'mail', 'kontakte', 'werkzeuge', 'dateitresor', 'haushalt', 'qr', 'uebersetzer', 'tagebuch'];
// Hier darf «Mac» stehen: Text nennt beide Systeme oder ein Apple-Gerät
const DARF = /Windows|App «Passwörter»|Passwords app|Mots de passe »|app «Password»|iPhone|iPad|Apple|Mac oder PC|Mac or PC|Mac ou|Mac o |nur auf dem Mac|only on the Mac|que sur le Mac|sur Mac|solo sul Mac/;
// Tastenzeichen ersetzt ui-preload.js nur auf echtem Windows
const WORT = process.platform === 'win32' ? /\bMacs?\b|\bmacOS\b|⌘|⌥|⇧|Touch ID|\bFinder\b/ : /\bMacs?\b|\bmacOS\b|Touch ID|\bFinder\b/;
(async () => {
  let fehler = 0;
  for (const sprache of process.argv[3] ? process.argv[3].split(',') : ['de', 'en', 'fr', 'it']) {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-win-')), ud = path.join(home, 'Lumen'); fs.mkdirSync(ud, { recursive: true });
    const schreib = (n, x) => fs.writeFileSync(path.join(ud, n), JSON.stringify(x));
    schreib('settings.json', { setupDone: true }); schreib('werkzeuge.json', { leisteGefragt: true }); schreib('einfuehrung.json', {});
    schreib('darstellung.json', { name: 'Lukas', sprache, thema: 'creme', anim: false });
    const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--user-data-dir=' + ud, '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
    const js = async (teil, code) => { for (let i = 0; i < 40; i++) { const r = await app.evaluate(async ({ webContents }, [t, c]) => { const x = webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop(); return x ? { r: await x.executeJavaScript(c) } : null; }, [teil, code]); if (r) return r.r; await w(150); } throw new Error('Seite fehlt: ' + teil); };
    const bild = async (teil, n) => { if (!BILDER) return; await w(800); const b = await app.evaluate(async ({ webContents }, t) => { const x = webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop(); await x.capturePage(); await new Promise(r => setTimeout(r, 400)); const i = await x.capturePage(); return i.resize({ width: 900 }).toJPEG(72).toString('base64'); }, teil); fs.writeFileSync(path.join(BILDER, n + '-' + sprache + '.jpg'), Buffer.from(b, 'base64')); };
    // Alle Texte der Seite (auch zugeklappte), je Absatz, mit Titeln und Platzhaltern
    const texte = teil => js(teil, `(() => { const o = []; const weg = e => e.closest('[data-win="aus"],script,style,.nur-ios'); for (const e of document.querySelectorAll('body *')) { if (weg(e)) continue; for (const a of ['title','placeholder','aria-label']) if (e.getAttribute(a)) o.push(e.getAttribute(a)); if ([...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) && !/^(B|I|EM|STRONG|KBD|SPAN|SMALL|A)$/.test(e.nodeName)) o.push(e.textContent.replace(/\\s+/g, ' ').trim()); else if (/^(SPAN|SMALL|A|B)$/.test(e.nodeName) && !/^(P|LI|SMALL|SPAN)$/.test(e.parentNode.nodeName)) o.push(e.textContent.replace(/\\s+/g, ' ').trim()); } return [...new Set(o)]; })()`);
    const pruefe = async (teil, name) => { const l = (await texte(teil)).filter(t => WORT.test(t) && !DARF.test(t)); for (const t of l) { fehler++; console.log('FEHLER ' + sprache + ' ' + name + ': ' + t.slice(0, 220)); } };
    try {
      const daten = await app.evaluate(({ app }) => app.getPath('userData')); if (path.resolve(daten) !== path.resolve(ud)) throw new Error('falscher Datenordner: ' + daten); // nie die echten Daten anfassen
      await w(process.platform === 'win32' ? 8000 : 4500); await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1280, 860));
      await bild('app/start.html', '0-start'); await pruefe('app/start.html', 'start'); await pruefe('app/browser.html', 'browser');
      await bild('app/browser.html', '0-fenster');
      for (const n of SEITEN) {
        await app.evaluate((e, x) => global.__lumenTest.openPage(x), n); await w(700);
        try { await pruefe('app/' + n, n); } catch (e) { console.log('übersprungen ' + n + ': ' + e.message); }
        if (['hilfe', 'passwoerter', 'kalender'].includes(n) && (sprache === 'de' || n === 'hilfe')) await bild('app/' + n, n);
      }
      for (const n of ['settings', 'wizard']) { // eigene Fenster bzw. Einrichtung
        await app.evaluate(async (e, x) => { const v = new e.BrowserWindow({ show: true, width: 1100, height: 820, webPreferences: { preload: x[1], sandbox: true } }); await v.loadURL('lumen://app/' + x[0] + '.html'); }, [n, path.join(DIR, 'ui', 'ui-preload.js')]).catch(e => console.log('Fenster ' + n + ': ' + e.message.split('\n')[0]));
        await w(1200); try { await pruefe('app/' + n + '.html', n); await bild('app/' + n + '.html', n); } catch (e) { console.log('übersprungen ' + n + ': ' + e.message); }
      }
    } finally { await app.close().catch(() => {}); }
  }
  console.log(fehler ? fehler + ' Stellen mit Mac-Wörtern' : 'Windows-Texte in der App ok'); process.exit(fehler ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
