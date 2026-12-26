// Macht die Bilder für die Einführung (ui/einfuehrung.js) aus den echten Lumen-Seiten, in vier Sprachen und je Ausrichtung,
// und misst, wo die erklärten Stellen liegen. Nach einem Umbau der gezeigten Seiten einmal laufen lassen:
//   python3 iphone-app/Werkzeuge/mac-seiten-uebernehmen.py && python3 android-app/werkzeuge/vorbereiten.py && node mac-app/build/einfuehrung/bilder.js
// Braucht playwright und python3 mit Pillow. Schreibt mac-app/ui/einf-mac/, iphone-app/WebEigen/einf-ios/ und android-app/einf-android/ (Bilder und stellen.js).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..', '..'), UI = path.join(ROOT, 'mac-app', 'ui'), WEB = path.join(ROOT, 'iphone-app', 'Web');
const ZIEL = { mac: path.join(UI, 'einf-mac'), ios: path.join(ROOT, 'iphone-app', 'WebEigen', 'einf-ios'), android: path.join(ROOT, 'android-app', 'einf-android') };
const ANDROID_ASSETS = path.join(ROOT, 'android-app', 'app', 'src', 'main', 'assets'); // schreibt vorbereiten.py
const SPRACHEN = ['de', 'en', 'fr', 'it'], ALLE = ['katholisch', 'christlich', 'ohne'], ZWEI = ['katholisch', 'ohne'];
// Name, Seite, Ausrichtungen, Grösse, Stellen (Name → CSS-Auswahl, mehrere werden zusammengefasst)
const SEITEN = require('./seiten.js');
const EIGENE = { // Beispiele, die sonst die Person selbst einträgt
  'Bett machen': ['Make the bed', 'Faire le lit', 'Rifare il letto'], '10 Minuten lesen': ['Read for 10 minutes', 'Lire 10 minutes', 'Leggere 10 minuti'],
  'Rechnung bezahlen (17:00)': ['Pay the bill (17:00)', 'Payer la facture (17:00)', 'Pagare la fattura (17:00)'], 'Geschenk einpacken': ['Wrap the present', 'Emballer le cadeau', 'Impacchettare il regalo']
};
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const ROH = JSON.parse(fs.readFileSync(path.join(__dirname, 'daten.json'), 'utf8'));

const woerter = (art, sprache) => sprache === 'de' ? {} : JSON.parse(fs.readFileSync(path.join(art === 'ios' ? WEB : path.join(ROOT, 'mac-app'), 'i18n', sprache + '.json'), 'utf8'));

function datenFuer(sprache, ausrichtung, modus) {
  const lies = n => { const a = path.join(UI, `${n}.${sprache}.json`); return JSON.parse(fs.readFileSync(fs.existsSync(a) ? a : path.join(UI, n + '.json'), 'utf8')); };
  const T = woerter('mac', sprache), nr = SPRACHEN.indexOf(sprache) - 1;
  const D = lies('programme'), alt = JSON.parse(fs.readFileSync(path.join(UI, 'programme.json'), 'utf8')), um = {};
  for (const [id, d] of Object.entries(alt)) { const n = D[id] || d; for (const k of ['titel', 'untertitel', 'text']) um[d[k]] = n[k]; (d.tage || []).forEach((t, i) => { um[t.t] = n.tage[i].t; }); }
  { const lese = (x, y) => { if (typeof x === 'string') { if (!um[x]) um[x] = y; } else if (x && y) for (const k in x) lese(x[k], y[k]); }; lese(JSON.parse(fs.readFileSync(path.join(UI, 'kirchenweg.json'), 'utf8')), lies('kirchenweg')); } // Titel im Advent-Weg
  const geh = x => typeof x === 'string' ? (nr >= 0 && EIGENE[x] ? EIGENE[x][nr] : um[x] || (/^[a-z][\w-]*$/.test(x) ? 0 : T[x]) || x) : Array.isArray(x) ? x.map(geh) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [nr >= 0 && EIGENE[k] ? EIGENE[k][nr] : k, geh(v)])) : x;
  const d = geh(ROH);
  d.look.modus = modus;
  // «90 Tage Freiheit» gibt es nur im Kampf, den Advent-Weg nicht «ohne Glauben»
  const weg = l => l.filter(p => p.id !== (ausrichtung === 'ohne' ? 'advent-2026' : '') && p.id !== (modus === 'glaube' ? 'reinheit' : ''));
  d.start['start|today|null'].programme = weg(d.start['start|today|null'].programme);
  for (const k of ['programm|plaene|null', 'programm|liste|null']) d.programm[k] = weg(d.programm[k]);
  if (ausrichtung === 'ohne') d.mehr['werkzeuge|start|null'] = ['kalender', 'tagebuch', 'notizen', 'aufgaben'];
  return d;
}

(async () => {
  const nur = process.argv[2], tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'einf-'));
  const srv = http.createServer((q, r) => {
    const [, art, sprache, rest] = /^\/(mac|ios|android)\/(\w\w)\/([^?#]*)/.exec(decodeURIComponent(q.url)) || [];
    if (!art) { r.statusCode = 404; return r.end(); }
    if (rest === 'sprache.js') { r.setHeader('content-type', 'text/javascript;charset=utf-8'); return r.end(`window.LUMEN_LANG='${sprache}';window.LUMEN_LAND='CH';window.LUMEN_T=${JSON.stringify(woerter(art, sprache))};`); }
    const wo = art === 'ios' ? WEB : art === 'android' ? path.join(ANDROID_ASSETS, rest.startsWith('android/') ? '' : 'ui') : UI; let f = rest === 'browser.html' && art === 'ios' ? path.join(__dirname, rest) : path.join(wo, rest);
    const e = path.extname(f), l = f.slice(0, -e.length) + '.' + sprache + e; if (sprache !== 'de' && fs.existsSync(l)) f = l;
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', (MIME[e] || 'application/octet-stream') + ';charset=utf-8');
    let t = fs.readFileSync(f); if (e === '.html') t = String(t).replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/i, '');
    if (e === '.html' && art === 'android') t = t.replace(/<html(?![^>]*class=)/i, '<html class="android"').replace(/<head>/i, x => x + '<meta name="viewport" content="width=device-width, initial-scale=1">').replace(/<\/head>/i, x => '<link rel="stylesheet" href="android/handy.css"><link rel="stylesheet" href="android/android.css">' + x); // wie Fenster.kt
    r.end(t);
  });
  await new Promise(o => srv.listen(0, '127.0.0.1', o));
  const b = await chromium.launch(), arbeit = [], stellen = { mac: {}, ios: {}, android: {} };
  for (const s of SPRACHEN) for (const p of SEITEN) if (!nur || nur.split(',').some(x => x === s || x === p.n)) for (const a of p.ar === 3 ? ALLE : p.ar === 2 ? ZWEI : ['katholisch']) for (const m of p.modus ? ['kampf', 'glaube'] : ['kampf']) arbeit.push([s, p, a, m]);
  const muster = fs.readFileSync(path.join(__dirname, 'muster.js'), 'utf8');
  await Promise.all([1, 2, 3, 4].map(async () => {
    let j; while ((j = arbeit.shift())) {
      const [sprache, p, a, m] = j, ios = p.art === 'ios', handy = p.art !== 'mac', n = p.n + (p.ar > 1 ? '-' + a : '') + (m === 'glaube' ? '-glaube' : '');
      const c = await b.newContext({ viewport: { width: p.w, height: p.h }, deviceScaleFactor: 2, isMobile: handy, hasTouch: handy, reducedMotion: 'reduce' });
      const ein = JSON.stringify({ sprache, ausrichtung: a, ios, seite: p.seite.split('#')[0], daten: datenFuer(sprache, a, m) });
      if (!p.seite.startsWith('browser')) await c.addInitScript(`window.__E=${ein};${muster}`);
      const g = await c.newPage(); g.on('pageerror', e => console.log(sprache, n, e.message));
      await g.goto(`http://127.0.0.1:${srv.address().port}/${p.art}/${sprache}/${p.seite.replace(/(#|$)/, '.html$1')}`); await g.evaluate(() => document.fonts.ready); await g.waitForTimeout(900);
      if (p.vor) { await g.evaluate(p.vor); await g.waitForTimeout(400); }
      const o = {};
      for (const [k, sel] of Object.entries(p.z || {})) {
        const r = await g.evaluate(q => { const l = [...document.querySelectorAll(q)].map(e => e.getBoundingClientRect()).filter(x => x.width && x.height); if (!l.length) return null; const x = Math.min(...l.map(i => i.left)), y = Math.min(...l.map(i => i.top)); return [x, y, Math.max(...l.map(i => i.right)) - x, Math.min(innerHeight - 10, Math.max(...l.map(i => i.bottom))) - y].map(Math.round); }, sel);
        if (r) o[k] = r; else console.log('Stelle fehlt', sprache, n, k);
      }
      const png = path.join(tmp, `${p.ziel || p.art}-${sprache}-${n}.png`); await g.screenshot({ path: png });
      for (const z of p.ziel ? [p.ziel] : [p.art]) (stellen[z][sprache] = stellen[z][sprache] || {})[n] = o; await c.close();
    }
  }));
  await b.close(); srv.close();
  for (const art of ['mac', 'ios', 'android']) {
    const f = path.join(ZIEL[art], 'stellen.js'); fs.mkdirSync(ZIEL[art], { recursive: true });
    const alt = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8').replace(/^[^{]*/, '').replace(/;\s*$/, '')) : {};
    const neu = {}; for (const s of SPRACHEN) { const x = { ...alt[s], ...stellen[art][s] }; neu[s] = Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])); }
    fs.writeFileSync(f, `// Von build/einfuehrung/bilder.js gemessen, nicht von Hand ändern\nwindow.LUMEN_EINF_STELLEN = ${JSON.stringify(neu).replace(/"(de|en|fr|it)":/g, '\n"$1":')};\n`);
  }
  execFileSync('python3', ['-c', `import sys,os
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
t,*w=sys.argv[1:];w=dict(zip(('mac','ios','android'),w))
def f(n):
    a,s,k=n[:-4].split('-',2);z=os.path.join(w[a],s);os.makedirs(z,exist_ok=True)
    Image.open(os.path.join(t,n)).convert('RGB').save(os.path.join(z,k+'.webp'),quality=74,method=5)
with ThreadPoolExecutor(4) as x: list(x.map(f,sorted(os.listdir(t))))`, tmp, ZIEL.mac, ZIEL.ios, ZIEL.android], { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true });
})();
