// Zeichnet die Werkzeug-Symbole der iPhone-Widgets aus mac-app/ui/symbole.js neu.
// Nach jeder Änderung an den Symbolen laufen lassen: node iphone-app/Werkzeuge/widget-symbole.js   (braucht Playwright)
// Die Zahl auf dem Kalender fehlt absichtlich, sie setzt das Widget selbst (Ansichten.swift). WhatsApp und YouTube sind eigene Bilder.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const WURZEL = path.join(__dirname, '..', '..'), ZIEL = path.join(__dirname, '..', 'LumenWidgets', 'Assets.xcassets');
const NAMEN = ['aufgaben', 'bibel', 'gebete', 'heute', 'kalender', 'karte', 'mail', 'notizen', 'timer', 'wetter'];

(async () => {
  const b = await chromium.launch();
  const s = await b.newPage({ viewport: { width: 56, height: 56 }, deviceScaleFactor: 3 });
  await s.setContent('<style>body{margin:0}#b{width:56px;height:56px;border-radius:13.5px;overflow:hidden}svg{display:block;width:56px;height:56px}</style><div id="b"></div>');
  await s.addScriptTag({ content: fs.readFileSync(path.join(WURZEL, 'mac-app/ui/symbole.js'), 'utf8') });
  for (const n of NAMEN) {
    // hell und dunkel: Das Widget nimmt die dunkle Fassung von selbst, wenn das iPhone dunkel eingestellt ist
    for (const dunkel of [false, true]) {
      await s.evaluate(([n, dunkel]) => { const e = document.getElementById('b'); e.innerHTML = dunkel ? window.lumenDunkel(n) : window.LUMEN_APPSYM[n]; if (n === 'kalender') e.querySelectorAll('text').forEach(t => t.remove()); }, [n, dunkel]);
      await s.screenshot({ path: path.join(ZIEL, `symbol-${n}.imageset`, `${n}${dunkel ? '-dunkel' : ''}@3x.png`), omitBackground: true });
    }
    fs.writeFileSync(path.join(ZIEL, `symbol-${n}.imageset`, 'Contents.json'), JSON.stringify({ images: [
      { idiom: 'universal', scale: '3x', filename: `${n}@3x.png` },
      { idiom: 'universal', scale: '3x', filename: `${n}-dunkel@3x.png`, appearances: [{ appearance: 'luminosity', value: 'dark' }] },
    ], info: { author: 'xcode', version: 1 } }, null, 2) + '\n');
  }
  await b.close();
  console.log(`${NAMEN.length} Widget-Symbole gezeichnet`);
})();
