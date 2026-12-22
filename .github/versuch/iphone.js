const { webkit, devices } = require('playwright');
const { DIENSTE, INFO } = require('./liste');
(async () => {
  const b = await webkit.launch();
  for (const [k, url] of Object.entries(DIENSTE)) {
    // Kennung wie im Lumen-Browser am iPhone (BrowserModel.swift): Safari-Kennung, mobile Ansicht
    const c = await b.newContext({ ...devices['iPhone 15 Pro'], locale: 'de-CH' }), p = await c.newPage();
    try {
      await p.goto(url, { timeout: 30000, waitUntil: 'domcontentloaded' }).catch(e => console.log('  laden ' + k + ': ' + String(e.message).split('\n')[0].slice(0, 160)));
      await p.waitForTimeout(9000);
      console.log('ERGEBNIS iphone ' + k + ' ' + JSON.stringify(await p.evaluate(INFO)));
      console.log('BILD iphone ' + k + ' ' + (await p.screenshot({ type: 'jpeg', quality: 40, scale: 'css', timeout: 15000 })).toString('base64'));
    } catch (e) { console.log('ERGEBNIS iphone ' + k + ' FEHLER ' + String(e.message).slice(0, 200)); }
    await c.close();
  }
  await b.close();
})();
