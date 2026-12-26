// Seiten ohne Bild werden nicht verwischt (25.12.): Die Bilderkennung hielt ein weisses Fenster mit Text auf grauem Grund (App Store Connect)
// für aufreizend, und Lumen verwischte die ganze Seite. Mit einem Bild auf der Seite und bei Eindeutigem gilt der Treffer weiterhin.
// Das Urteil der Erkennung ist hier vorgegeben. Unter Linux: xvfb-run -a node test/seite-ohne-bild-test.js
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..');
const FOTO = fs.readFileSync(path.join(DIR, 'ui', 'bilder', 'wald-farn-klein.jpg')).toString('base64');
const zeilen = ['Name', 'E-Mail-Adresse', 'Telefonnummer', 'Gesundheit', 'Zahlungsinfos', 'Genauer Standort', 'Kontakte', 'Fotos oder Videos', 'Browserverlauf'].map(x => `<label><input type=checkbox> ${x}</label>`).join('');
const SEITE = bild => `<!doctype html><meta charset=utf-8><title>App-Datenschutz</title><style>body{margin:0;font:14px Helvetica,Arial;color:#1d1d1f}.g{position:fixed;inset:0;background:#0007}.m{position:fixed;left:20%;top:6%;width:62%;height:90%;background:#fff;border-radius:12px;padding:28px;box-sizing:border-box}label{display:block;padding:9px 0}</style>
<p>App-Informationen</p><p>App-Datenschutz</p><div class=g></div><div class=m><h2>Datenerfassung</h2><p>Gib an, welche Daten du aus dieser App erfasst. Diese Angaben werden auf der Produktseite deiner App angezeigt.</p>${zeilen}</div>${bild ? `<img src="data:image/jpeg;base64,${FOTO}" style="position:fixed;left:10%;top:10%;width:70%;${bild}">` : ''}`;

(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-ohnebild-'));
  const ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ setupDone: true, imageFilter: true }));
  fs.writeFileSync(path.join(ud, 'werkzeuge.json'), JSON.stringify({ leisteGefragt: true }));
  fs.writeFileSync(path.join(ud, 'einfuehrung.json'), '{}');
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const T = (name, ...a) => app.evaluate((e, [n, a]) => global.__lumenTest[n](...a), [name, a]);
  const fehler = [];
  const pruefe = (ok, was) => { console.log((ok ? 'ok     ' : 'FEHLER ') + was); if (!ok) fehler.push(was); };
  try {
    for (let i = 0; i < 40 && !app.windows().some(x => /seitenleiste\.html/.test(x.url())); i++) await w(250);
    await w(8000); // Startanimation
    const seiten = { '/text': SEITE(''), '/foto': SEITE(' '), '/grau': SEITE('filter:grayscale(1)') };
    await app.evaluate(({ session }, seiten) => session.fromPartition('persist:lumen').protocol.handle('https', r => new Response(seiten[new URL(r.url).pathname] || '', { headers: { 'content-type': 'text/html; charset=utf-8' } })), seiten);
    const aufreizend = { porn: 0.01, hentai: 0.02, sexy: 0.94, neutral: 0.05, drawing: 0 }, eindeutig = { porn: 0.9, hentai: 0, sexy: 0, neutral: 0.1, drawing: 0 };
    let nr = 0;
    const js = c => app.evaluate(({ webContents }, c) => webContents.getAllWebContents().find(x => x.getURL().endsWith('?' + c[1])).executeJavaScript(c[0], true), [c, nr]);
    const fall = async (ort, urteil, soll, was) => {
      const id = await T('newTab', 'https://beispiel.test' + ort + '?' + ++nr); await w(2000);
      // Lumen verdeckt Bilder, bis sie geprüft sind; hier geht es nur um die Bildschirmprüfung
      await js(`document.querySelectorAll('img').forEach(i => { const c = document.createElement('canvas'); c.width = 900; c.height = 600; c.style.cssText = i.style.cssText; const b = new Image(); b.src = 'data:image/jpeg;base64,${FOTO}'; b.decode().then(() => c.getContext('2d').drawImage(b, 0, 0, 900, 600)); i.replaceWith(c); }); 1`); await w(1000);
      const r = await T('bildschirm', id, urteil);
      pruefe(r === soll && await js(`!!document.getElementById('lumen-bp')`) === (soll === 'treffer'), was + ' (' + r + ')');
      
    };
    await fall('/text', aufreizend, 'ok', 'Seite nur mit Text und Flächen bleibt sichtbar');
    await fall('/text', eindeutig, 'treffer', 'Eindeutiges zählt immer');
    await fall('/foto', aufreizend, 'treffer', 'Seite mit einem Bild wird weiterhin verwischt');
    await fall('/grau', aufreizend, 'treffer', 'auch bei einem schwarzweissen Bild');
  } finally { await app.close().catch(() => {}); }
  if (fehler.length) { console.error(fehler.length + ' Fehler'); process.exit(1); }
  console.log('Seite ohne Bild: ok');
})().catch(e => { console.error(e); process.exit(1); });
