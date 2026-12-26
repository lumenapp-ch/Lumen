// Einführung nach dem Einrichten (ui/einfuehrung.js): am Mac, unter Windows, am iPhone und iPad und auf Android ganz durchgehen, in vier Sprachen
// und für jede Ausrichtung. Alles muss auf den Bildschirm passen, übersetzt sein und ein Bild haben.
//   node test/einfuehrung-test.js [Bilderordner] [Sprachen] [Geräte]      Bilder: mit Ordner, je Seite eines
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert'), { chromium } = require('playwright');
const { bauen } = require('./iphone-paket.js'), winTexte = require('../lib/win/texte.js');
const UI = path.join(__dirname, '..', 'ui'), [, , BILDER, SPR, NUR] = process.argv;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const GERAETE = [ // Name, Seiten von, Breite, Höhe (Platz der Seite in Lumen, ohne Leisten)
  ['iphone', 'ios', 390, 719], ['iphone-klein', 'ios', 375, 603], ['ipad-hoch', 'ios', 748, 1090], ['ipad-quer', 'ios', 940, 750],
  ['mac', 'mac', 1220, 800], ['mac-gross', 'mac', 1700, 980], ['mac-klein', 'mac', 780, 640], ['windows', 'win', 1140, 690], ['android', 'android', 393, 700], ['android-klein', 'android', 360, 603]];
const EINF_ANDROID = path.join(UI, '..', '..', 'android-app', 'einf-android'); // vorbereiten.py setzt sie so in hilfe.html ein

// Läuft in der Seite: Was ragt hinaus, liegt übereinander oder fehlt?
function messen() {
  const R = document.getElementById('tour').shadowRoot, $ = s => R.querySelector(s), $$ = s => [...R.querySelectorAll(s)];
  const H = innerHeight, W = innerWidth, o = [], k = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
  const passt = (n, e) => { if (!e || !e.offsetWidth) return; const r = k(e); if (r[0] < -1 || r[1] < -1 || r[2] > W + 1 || r[3] > H + 1) o.push(n + ' ragt hinaus ' + r); };
  passt('Knopf', $('.go')); passt('Titel', $('h1')); passt('Text', $('.text')); passt('Liste', $('.liste'));
  for (const b of $$('.wahl button')) { passt('Wahl', b); if (b.scrollWidth > b.clientWidth + 1) o.push('Wahl abgeschnitten: ' + b.textContent); }
  const g = $('.fenster,.geraet'), tx = k($('.text')), f = k($('footer'));
  if (tx[3] > f[1] + 1) o.push('Text liegt auf dem Knopf');
  if (g) {
    passt('Gerät', g); const r = k(g);
    if (r[0] < tx[2] && r[2] > tx[0] && r[1] < tx[3] - 1) o.push('Text liegt auf dem Gerät: ' + tx[3] + ' > ' + r[1]);
    if (r[2] - r[0] < 130) o.push('Gerät zu klein');
  }
  for (const b of $$('[data-o].an img')) if (b.complete && !b.naturalWidth) o.push('Bild fehlt ' + b.getAttribute('src'));
  return o;
}
const texte = () => {
  const R = document.getElementById('tour').shadowRoot, o = [], w = document.createTreeWalker(R.querySelector('.e'), 4);
  while (w.nextNode()) { const s = w.currentNode.nodeValue.trim(); if (s.length > 3) o.push(s); }
  for (const e of R.querySelectorAll('[aria-label],[alt]')) o.push(e.getAttribute('aria-label') || e.alt);
  return [...new Set(o)].filter(Boolean);
};
const imSchatten = (p, sel, was) => p.evaluate(([s, w]) => { const e = document.getElementById('tour').shadowRoot.querySelector(s); return w === 'klick' ? (e.click(), true) : !!e; }, [sel, was]);

(async () => {
  const gebaut = bauen(), paket = gebaut.web, woerter = {}; assert.ok(gebaut.ok, gebaut.text);
  const lies = (art, l) => JSON.parse(fs.readFileSync(path.join(art === 'ios' ? paket : path.join(UI, '..'), 'i18n', l + '.json'), 'utf8'));
  const wort = (art, l) => woerter[art + l] ||= art === 'win' ? winTexte.anpassen(l === 'de' ? {} : lies('mac', l), l, Object.keys(lies('mac', 'en'))) : l === 'de' ? {} : lies(art, l);
  const srv = http.createServer((q, r) => {
    const [, art, l, rest] = /^\/(mac|ios|win|android)\/(\w\w)\/([^?#]*)/.exec(q.url) || [];
    if (rest === 'sprache.js') { r.setHeader('content-type', 'text/javascript;charset=utf-8'); return r.end(`window.LUMEN_LANG='${l}';window.LUMEN_LAND='CH';window.LUMEN_T=${JSON.stringify(wort(art, l))}`); }
    const f = art && (art === 'android' && rest.startsWith('einf-android/') ? path.join(EINF_ANDROID, rest.slice(13)) : path.join(art === 'ios' ? paket : UI, rest));
    if (!f || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', (MIME[path.extname(f)] || 'application/octet-stream') + ';charset=utf-8'); r.end(art === 'android' && rest === 'hilfe.html' ? fs.readFileSync(f, 'utf8').replace(/einf-mac\/|einfuehrung-mac/g, x => x.replace('mac', 'android')).replace('<head>', '<head><meta name="viewport" content="width=device-width, initial-scale=1">') : fs.readFileSync(f));
  });
  await new Promise(o => srv.listen(0, '127.0.0.1', o));
  const b = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })), fehler = new Set(), arbeit = []; // GitHub hat nur Chrome
  for (const l of SPR ? SPR.split(',') : ['de', 'en', 'fr', 'it']) for (const g of GERAETE) if (!NUR || NUR.split(',').includes(g[0])) {
    arbeit.push([l, g, 'katholisch', 'kampf']); // jede Ausrichtung und den Modus ohne Kampf einmal je Sprache und Geräteart
    if (g[0] === 'iphone' || g[0] === 'mac' || g[0] === 'android') for (const [a, m] of [['christlich', 'kampf'], ['ohne', 'kampf'], ['katholisch', 'glaube'], ['ohne', 'glaube']]) arbeit.push([l, g, a, m]);
  }
  const zahl = arbeit.length;
  const durchgang = async (l, [name, art, w, h], ausr, modus) => {
    const wo = [l, name, ausr, modus].join(' '), ios = art === 'ios', handy = ios || art === 'android', melde = x => fehler.add(wo + ': ' + x);
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: handy, isMobile: handy, reducedMotion: 'reduce', ...(name === 'windows' ? { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } : {}) });
    await c.addInitScript(([a, m, ios, l]) => {
      const look = { name: 'Lukas', sprache: l, ausrichtung: a, modus: m, anim: false, symbole: 'app', thema: ios ? 'weiss' : 'creme', iphoneStil: 'nativ' }; window.__ui = [];
      if (ios) window.webkit = { messageHandlers: { lumenui: { postMessage: async o => { if (o.kind === 'ui') window.__ui.push(o.cmd); return o.kind === 'look' ? look : null; } } } };
      else { window.lumenLook = { look: async () => look, onChange() {} }; window.lumen = { ui: c => { window.__ui.push(c); return Promise.resolve(null); } }; }
    }, [ausr, modus, ios, l]);
    const p = await c.newPage(); p.on('pageerror', e => melde('Fehler im Skript: ' + e.message));
    p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) melde('fehlt: ' + r.url().split('/').slice(5).join('/')); });
    await p.goto(`http://127.0.0.1:${srv.address().port}/${art}/${l}/hilfe.html`);
    // Jeder Text der Einführung geht durch t(): Was im Wörterbuch fehlt, fällt hier auf
    await p.evaluate(() => { const t = window.t, T = window.LUMEN_T || {}; window.__fehlt = []; window.t = s => { if (!(s in T)) window.__fehlt.push(s); return t(s); }; });
    await p.waitForFunction(() => { const r = document.getElementById('tour').shadowRoot; return r && r.querySelector('h1'); }); await p.waitForTimeout(150);
    const klick = s => imSchatten(p, s, 'klick'), zaehl = s => p.evaluate(x => document.getElementById('tour').shadowRoot.querySelectorAll(x).length, s);
    const seiten = await zaehl('.balken i') + 2; if (seiten < (art === 'android' ? 6 : 8)) melde('zu wenige Seiten: ' + seiten);
    for (let n = 0; n < seiten; n++) {
      const punkte = await zaehl('[data-p]');
      for (let i = 0; i < Math.max(1, punkte); i++) {
        if (punkte) await klick(`[data-p="${i}"]`);
        for (const x of await p.evaluate(messen)) melde(`Seite ${n}.${i} ${x}`);
        if (BILDER) { await p.waitForTimeout(80); await p.screenshot({ path: path.join(BILDER, [name, l, ausr, modus, n, i].join('_') + '.jpg'), type: 'jpeg', quality: 80 }); }
      }
      const da = await p.evaluate(texte);
      if (l !== 'de') for (const x of await p.evaluate(() => window.__fehlt.splice(0))) if (x !== 'Strg' && x !== 'Ctrl') melde('nicht übersetzt: ' + x);
      if (name === 'windows') for (const x of da) if (/⌘|\bMac\b|Touch ID/.test(x)) melde('Mac-Wort unter Windows: ' + x);
      if (art === 'android') for (const x of da) if (/⌘|\bMac\b|Touch ID|iPhone/.test(x)) melde('Mac-Wort auf Android: ' + x);
      if (n < seiten - 1) await klick('.go');
    }
    // Schluss: ein Schritt öffnet Lumen dort und bekommt sein Häkchen, der grosse Knopf schliesst, «Alle Schritte» zeigt die Liste
    await klick('[data-s=haus]'); if (!await imSchatten(p, '[data-s=haus].fertig')) melde('Häkchen fehlt');
    await klick('.go'); await klick('.mehrl');
    assert.deepStrictEqual((await p.evaluate(() => window.__ui)).filter(x => /einfuehrungOeffne|closeToBrowser/.test(x)), ['einfuehrungOeffne', 'closeToBrowser'], wo);
    if (!await p.isVisible('#schritte .sch.fertig')) melde('«Alle Schritte» zeigt die Liste nicht');
    await p.click('#nochmal'); if (!await imSchatten(p, '#alles.anfang')) melde('«Rundgang nochmals ansehen» beginnt nicht vorn');
    if (l !== 'de') for (const x of await p.evaluate(() => window.__fehlt.splice(0))) melde('nicht übersetzt: ' + x);
    await c.close();
  };
  await Promise.all([1, 2, 3, 4].map(async () => { let j; while ((j = arbeit.shift())) await durchgang(...j); }));
  await b.close(); srv.close(); gebaut.weg();
  for (const x of fehler) console.log('✗ ' + x);
  assert.strictEqual(fehler.size, 0, fehler.size + ' Fehler in der Einführung');
  console.log(`Einführung ok (${zahl} Durchgänge)`); process.exit(0);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
