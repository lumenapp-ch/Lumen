const { _electron } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path');
const { DIENSTE, INFO } = require('./liste');
const w = ms => new Promise(r => setTimeout(r, ms)), DIR = path.join(__dirname, '..', '..', 'mac-app');
const ZUSATZ = { zu_fbreel: 'https://www.facebook.com/reel/1', zu_fbwatch: 'https://www.facebook.com/watch/', zu_fbkurz: 'https://fb.watch/abc123/', zu_igexplore: 'https://www.instagram.com/explore/', zu_igreels: 'https://www.instagram.com/reels/', offen_fbvideos: 'https://www.facebook.com/facebook/videos/', offen_fbmarkt: 'https://www.facebook.com/marketplace/' };
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-v-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ setupDone: true }));
  fs.writeFileSync(path.join(ud, 'werkzeuge.json'), JSON.stringify({ leisteGefragt: true }));
  fs.writeFileSync(path.join(ud, 'einfuehrung.json'), '{}');
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  await w(8000);
  const T = (name, ...a) => app.evaluate((e, [n, a]) => global.__lumenTest[n](...a), [name, a]);
  for (const [k, url] of Object.entries({ ...DIENSTE, ...ZUSATZ })) {
    try {
      const id = await T('newTab', url); await w(k.includes('_') ? 8000 : 14000);
      const url2 = (await T('tabsAnsicht')).find(t => t.id === id);
      const info = await Promise.race([T('tabJs', id, INFO), w(8000).then(() => 'keine Antwort')]);
      console.log('ERGEBNIS computer ' + k + ' ' + JSON.stringify({ ansicht: url2 && url2.url.slice(0, 120), info }));
      const b = await app.evaluate(async ({ webContents }, u) => { const c = webContents.getAllWebContents().find(x => x.getURL() === u); if (!c) return ''; const i = await c.capturePage(); return i.isEmpty() ? '' : i.resize({ width: 640 }).toJPEG(45).toString('base64'); }, url2 && url2.url).catch(() => '');
      if (b) console.log('BILD computer ' + k + ' ' + b);
    } catch (e) { console.log('ERGEBNIS computer ' + k + ' FEHLER ' + String(e.message).slice(0, 200)); }
  }
  await app.close().catch(() => {});
  process.exit(0);
})();
