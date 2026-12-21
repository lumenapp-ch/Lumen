// «Mit meinem Profil ausfüllen»: Lumen füllt nur direkt aus, wenn der Knopf wirklich zu sehen war; sonst fragt es zuerst.
// node test/ausfuell-knopf-test.js   (braucht playwright und einen Chromium)
const path = require('path');
const { chromium } = require('playwright');
const esbuild = require('esbuild');
const APP = path.join(__dirname, '..');
const formular = '<form style="position:absolute;left:60px;top:40px"><input name="email"><input name="vorname"></form><button id="w" style="position:absolute;left:62px;top:58px;width:240px;height:40px">Weiter</button>';
const faelle = [
  ['normale Seite', '', true, 900],
  ['sofort geklickt', '', false, 30],
  ['durchsichtig', '<style>lumen-pf{opacity:.001!important}</style>', false, 900],
  ['ganze Seite verblasst', '<style>html{opacity:.2}</style>', false, 900],
  ['etwas liegt darüber, Klick geht durch', '<div style="position:fixed;inset:0;background:#fff;z-index:2147483647;pointer-events:none" popover="manual" id="d"></div><script>setInterval(() => { if (!d.matches(":popover-open")) d.showPopover(); }, 50)</script>', false, 900],
  ['verkleinert', '<style>lumen-pf{transform:scale(.05)!important}</style>', false, 900]
];
(async () => {
  const b = await esbuild.build({ entryPoints: [APP + '/build/pf-src.js'], bundle: true, write: false, format: 'iife', platform: 'browser', plugins: [{ name: 'e', setup(x) {
    x.onResolve({ filter: /^electron$/ }, () => ({ path: 'e', namespace: 'e' }));
    x.onLoad({ filter: /.*/, namespace: 'e' }, () => ({ contents: `exports.ipcRenderer={invoke:async(k,cmd,arg)=>{if(cmd==='hat')return{adresse:true,zahlung:true};(window.__anfragen=window.__anfragen||[]).push(arg);return null},on(){},sendSync(){}}` }));
  } }] });
  let br; try { br = await chromium.launch(); } catch { br = await chromium.launch({ channel: 'chrome' }); }
  let fehler = 0;
  for (const [name, zusatz, soll, warten] of faelle) {
    const p = await br.newPage();
    await p.route('https://seite.test/**', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html>' + formular + zusatz }));
    await p.addInitScript({ content: b.outputFiles[0].text });
    await p.goto('https://seite.test/');
    await p.focus('input[name=email]');
    await p.waitForSelector('lumen-pf', { state: 'attached' });
    await p.waitForTimeout(warten);
    if (name === 'verkleinert') await p.mouse.click(4, 4); else await p.mouse.click(90, 75);
    await p.waitForTimeout(100);
    const l = await p.evaluate(() => window.__anfragen || []);
    const ok = soll ? l.length === 1 && l[0].sichtbar === true : l.every(x => x.sichtbar === false);
    if (!ok) { fehler++; console.log('FEHLER', name, JSON.stringify(l)); }
    await p.close();
  }
  await br.close();
  console.log(fehler ? fehler + ' Fehler' : 'ausfuell-knopf-test: ok');
  process.exit(fehler ? 1 : 0);
})();
