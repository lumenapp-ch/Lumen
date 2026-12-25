// Ruft jede Lumen-Seite der iPhone-App in vier Sprachen wirklich auf (Handy-Breite) und sucht, was ein Prüfer bei Apple sähe:
// halb deutsche Sätze, leere Platzhalter, fremde Plattformen, angekündigte Funktionen, abgeschnittene Seiten.
// Die Brücke zu Swift fehlt hier, darum bleiben Seiten ohne eigene Daten kurz. Aufruf: node test/iphone-seiten-test.js (braucht python3)
const assert = require('assert'), fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const { bauen } = require('./iphone-paket.js');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const SPRACHEN = ['de', 'en', 'fr', 'it'];
// Wörter, die es nur im Deutschen gibt. Zwei verschiedene davon in einem Textstück: Der Satz ist (halb) deutsch geblieben.
const DEUTSCH = /(?<![\p{L}-])(und|oder|nicht|dein|deine|deinem|deinen|deiner|für|ist|sind|wird|werden|einen|einem|einer|eine|kein|keine|auch|noch|wenn|dich|dir|du|auf|aus|vom|zum|zur|bei|nur|schon|heute|öffnen|wählen|sichern|löschen|gespeichert|Vertrauensperson|Einstellungen)(?![\p{L}-])/gu;
const FREMD = /(?<![\p{L}-])(Windows|Android|Google Play|Microsoft Store|Lumi|Hey Lumen)(?![\p{L}-])/u;
const KAPUTT = /\bundefined\b|\bNaN\b|\[object Object\]|\{\d\}/;
const BALD = /\b(In Vorbereitung|Kommt bald|Coming soon|In preparation|En préparation|In preparazione)\b/;
// Datenschutzerklärung: Sie gilt für Mac und iPhone und sagt selbst, dass es Hey Lumen nur am Mac gibt. Fremde Plattformen
// bleiben auch dort verboten, ausser beim Handy der Vertrauensperson (Mitteilungen über Google).
const darf = (seite, z) => seite === 'datenschutz.html' && (/Firebase/.test(z) || !/Windows|Android|Google Play|Microsoft Store/.test(z));

(async () => {
  const paket = bauen(), W = paket.web, funde = [];
  assert(paket.ok, paket.text.slice(-1500));
  const server = http.createServer((q, r) => {
    const [, l, ...rest] = decodeURIComponent(q.url.split('?')[0]).split('/'), p = rest.join('/');
    if (p === 'sprache.js') { // wie LumenSchemeHandler in Pages.swift
      r.setHeader('content-type', 'text/javascript; charset=utf-8');
      return r.end(`window.LUMEN_LANG='${l}';window.LUMEN_LAND='CH';window.LUMEN_T=${l === 'de' ? '{}' : fs.readFileSync(path.join(W, 'i18n', l + '.json'), 'utf8')};`);
    }
    let f = path.join(W, p);
    if (l !== 'de') { // wie I18n.lokaleDatei: name.<sprache>.ext, in bibel/ der Ordner bibel/<sprache>/
      const g = f.replace(/(\.[a-z0-9]+)$/, `.${l}$1`), b = path.join(path.dirname(f), l, path.basename(f));
      if (fs.existsSync(g)) f = g; else if (path.basename(path.dirname(f)) === 'bibel' && fs.existsSync(b)) f = b;
    }
    if (!f.startsWith(W) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', (MIME[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8'); r.end(fs.readFileSync(f));
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const basis = 'http://127.0.0.1:' + server.address().port + '/';
  let browser; // auf GitHub ist kein Chromium von Playwright da, aber Google Chrome
  try { browser = await chromium.launch(); } catch { browser = await chromium.launch({ channel: 'chrome' }); }
  try {
    const seiten = fs.readdirSync(W).filter(f => /^[^.]+\.html$/.test(f) && !/^classifier/.test(f));
    const arbeit = SPRACHEN.flatMap(l => seiten.map(s => [l, s]));
    assert(seiten.length > 30, 'nur ' + seiten.length + ' Seiten gefunden');
    const n = arbeit.length;
    const c = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await c.route(u => !u.href.startsWith(basis), r => r.abort()); // nichts aus dem Internet
    await c.addInitScript(() => { window.webkit = { messageHandlers: { lumenui: { postMessage: () => Promise.resolve(null) } } }; });
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let t; (t = arbeit.shift());) {
        const [l, s] = t, g = await c.newPage(), wo = `${l}/${s}: `;
        // Fehlt am iPhone ein Skript, das eine Mac-Seite neu braucht, bleibt die Seite stumm stehen
        g.on('pageerror', e => { if (/is not defined/.test(e.message)) funde.push(wo + e.message.split('\n')[0]); });
        try {
          await g.goto(basis + l + '/' + s, { waitUntil: 'domcontentloaded', timeout: 20000 });
          await g.waitForTimeout(500);
          const { texte, breite } = await g.evaluate(() => {
            document.querySelectorAll('details').forEach(d => { d.open = true; });
            document.querySelectorAll('#ov,#ov .ovcard').forEach(d => d.classList.remove('hidden')); // Notfall und Fokus (ueberlagerung.html)
            // Ein Textstück ist ein Absatz samt <b>, <small> usw.: So fallen auch halb übersetzte Sätze auf
            const texte = document.body.innerText.split('\n').map(x => x.trim()).filter(Boolean);
            document.querySelectorAll('[aria-label],[placeholder]').forEach(e => { if (e.getClientRects().length) for (const a of ['aria-label', 'placeholder']) if (e.getAttribute(a)) texte.push(e.getAttribute(a)); });
            return { texte, breite: document.documentElement.scrollWidth };
          });
          if (breite > 376) funde.push(wo + 'breiter als der Bildschirm (' + breite + ')');
          for (const z of texte) {
            if (KAPUTT.test(z) || BALD.test(z) || (FREMD.test(z) && !darf(s, z))) funde.push(wo + z.slice(0, 160));
            else if (l !== 'de' && new Set(z.match(DEUTSCH) || []).size >= 2) funde.push(wo + 'deutsch: ' + z.slice(0, 160));
          }
        } catch (e) { funde.push(wo + e.message.split('\n')[0]); }
        await g.close();
      }
    }));
    // «Heute»: Die Reiter überdecken sich nie, auch nicht an Tagen mit drei Messen oder vielen Lesungen (25.12.); «#ev» zeigt das Evangelium
    await Promise.all(SPRACHEN.flatMap(l => ['2026-12-25', '2026-02-28', '2026-04-04', '2026-12-27'].map(async d => {
      const h = await c.newPage(); await h.goto(basis + l + '/heute.html?d=' + d + '#ev', { waitUntil: 'domcontentloaded' });
      await h.waitForSelector('.rt', { timeout: 20000 }); await h.waitForSelector('.les.ev', { state: 'attached', timeout: 20000 }); await h.waitForTimeout(300); // die Lesungen kommen nach den Reitern
      const { eng, ev } = await h.evaluate(() => ({ eng: [...document.querySelectorAll('.rt>button')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent), ev: !!document.querySelector('.les.ev').getClientRects().length }));
      if (eng.length) funde.push(`${l}/heute.html ${d}: Reiter überdecken sich: ` + eng.join(', ')); if (!ev) funde.push(`${l}/heute.html ${d}: #ev zeigt das Evangelium nicht`);
      await h.close();
    })));
    // Fenster liegen auch mit Animationen über dem Bildschirm, nicht irgendwo auf der langen Seite (Monatsrückblick, 23.12.)
    const t = await c.newPage();
    await t.goto(basis + 'de/tagebuch.html', { waitUntil: 'domcontentloaded' });
    await t.evaluate(() => { document.documentElement.classList.add('anim'); document.getElementById('monthModal').classList.remove('hidden'); });
    await t.waitForTimeout(700);
    const hoehe = await t.evaluate(() => [document.getElementById('monthModal').offsetHeight, innerHeight]);
    if (hoehe[0] !== hoehe[1]) funde.push('tagebuch.html: Monatsrückblick ist ' + hoehe[0] + ' statt ' + hoehe[1] + ' hoch');
    // Langer Inhalt rollt in seinem Bereich und schiebt ihn nicht unter den Bildschirmrand (lange Notiz, Woche im Kalender, 23.12.)
    for (const [seite, bereich, zeigen, breiten] of [['notizen', '#ed .scroll', 'v-ed', [390, 1133]], ['kalender', '.view', '', [1133]]]) for (const width of breiten) {
      await t.setViewportSize({ width, height: 700 });
      await t.goto(basis + 'de/' + seite + '.html', { waitUntil: 'domcontentloaded' });
      await t.waitForTimeout(400);
      const [unten, rollt] = await t.evaluate(([bereich, zeigen]) => {
        if (zeigen) document.querySelector('.app').className = 'app tf-d ' + zeigen;
        const b = document.querySelector(bereich), lang = document.createElement('div'); lang.style.cssText = 'height:3000px;flex:none'; b.replaceChildren(lang);
        return [b.getBoundingClientRect().bottom, b.scrollHeight > b.clientHeight && b.clientHeight > 100];
      }, [bereich, zeigen]);
      if (!rollt || unten > 701) funde.push(seite + '.html (' + width + '): langer Inhalt lässt sich nicht rollen');
    }
    // Der schwere Moment ist immer dunkel: In jedem Thema gelten dieselben Schrift- und Flächenfarben (dunkle Schrift auf dunkler Karte, 23.12.)
    const notfall = async thema => {
      const g = await c.newPage();
      await g.addInitScript(thema => {
        const antwort = m => m.kind === 'look' ? { thema } : m.cmd === 'helfer' ? { helfer: [], wege: {}, contact: '' }
          : m.cmd === 'state' ? { bookmarks: [], overlay: { mode: 'sos', until: Date.now() + 6e5, plaene: [], alternativen: [], ausloeser: [], gefuehle: [] } } : null;
        window.webkit = { messageHandlers: { lumenui: { postMessage: m => Promise.resolve(antwort(m)) } } };
      }, thema);
      await g.goto(basis + 'de/ueberlagerung.html', { waitUntil: 'domcontentloaded' });
      await g.waitForSelector('.helfer .h-titel'); await g.waitForTimeout(500);
      const farben = await g.evaluate(() => [...document.querySelectorAll('#ovSos .hz-text *')].filter(e => e.getClientRects().length).map(e => { const f = getComputedStyle(e); return `${e.className || e.tagName}: ${f.color} ${f.backgroundColor}`; }));
      const aktiv = await g.evaluate(() => document.documentElement.className);
      await g.close(); return { farben, aktiv };
    };
    const [soll, ...themen] = await Promise.all(['creme', 'weiss', 'dunkel'].map(notfall));
    themen.forEach((x, i) => {
      const name = ['weiss', 'dunkel'][i];
      if (!x.aktiv.includes('th-' + name)) funde.push('Notfall: Thema ' + name + ' nicht aktiv');
      x.farben.forEach((f, j) => { if (f !== soll.farben[j]) funde.push(`Notfall (${name}): ${f} statt ${soll.farben[j]}`); });
    });
    assert.deepStrictEqual(funde.sort(), []);
    console.log(`iPhone-Seiten: ok (${n} Aufrufe)`);
  } finally { await browser.close(); server.close(); paket.weg(); }
})().catch(e => { console.error(e.message); process.exit(1); });
