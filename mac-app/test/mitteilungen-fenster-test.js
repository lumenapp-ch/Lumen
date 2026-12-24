// «Mitteilungen und Zeiten» in der echten App: Themen, Wochenplan, Verweise, Aussehen in jeder Breite.
// Unter Linux: xvfb-run -a node test/mitteilungen-fenster-test.js [Bilderordner] [Sprache] [Thema]
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), BILDER = process.argv[2], SPRACHE = process.argv[3] || 'de', THEMA = process.argv[4] || 'creme';
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-mitt-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  const schreib = (n, x) => fs.writeFileSync(path.join(ud, n), JSON.stringify(x)), lies = n => JSON.parse(fs.readFileSync(path.join(ud, n), 'utf8'));
  schreib('settings.json', { setupDone: true }); schreib('werkzeuge.json', { leisteGefragt: true }); schreib('einfuehrung.json', {});
  schreib('darstellung.json', { name: 'Lukas', sprache: SPRACHE, thema: THEMA, anim: false });
  // Stand einer älteren Version: Mitteilungen von Mail und Chats in der Glocke ausgeschaltet, eine Schlafenszeit für alle Tage
  schreib('nachrichten.json', { mitteilungen: false }); schreib('fokuszeiten.json', { zeiten: [], schlaf: BILDER ? {} : { an: true, ab: '03:00', bis: '03:30' } });
  schreib('tagebuch.json', { days: {}, config: { routine: ['Beten'], morning: '07:00', evening: '21:30' } });
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9'], env: { ...process.env, TZ: 'Europe/Zurich', HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const fehler = [], horchen = p => p.on('pageerror', e => fehler.push(p.url() + ': ' + e.message));
  app.context().on('page', horchen); app.windows().forEach(horchen); await w(5000); app.context().setDefaultTimeout(8000);
  const auf = async (name, tun) => { await (tun ? tun() : app.evaluate((_, n) => { global.__lumenTest.openPage(n); }, name));
    for (let i = 0; i < 80; i++) { const p = app.windows().filter(x => x.url().includes('app/' + name + '.html')).pop(); if (p) { await p.waitForLoadState(); await w(600); return p; } await w(100); } throw new Error('Seite öffnet nicht: ' + name); };
  try {
    let p = await auf('einstellungen'); const ein = p;
    p = await auf('mitteilungen', () => ein.click('[data-ziel=mitteilungen]'));
    const an = id => p.getAttribute('#' + id, id.startsWith('a-') || id.startsWith('v-') || id.startsWith('g-') || id.startsWith('n-') ? 'aria-pressed' : 'aria-checked');
    assert.strictEqual(await p.locator('.k').count(), 6);
    assert.deepStrictEqual([await an('t-mail'), await an('t-tag'), await an('a-morgen')], ['false', 'true', 'true'], 'frühere Einstellung der Glocke gilt weiter');
    assert.ok(!fs.existsSync(path.join(ud, 'mitteilungen.json')), 'nur ansehen schreibt nichts');
    if (BILDER) {
      const breiten = SPRACHE === 'de' ? [1240, 820, 375] : [1240, 375];
      for (const b of breiten) for (const r of ['m', 'w']) {
        await p.click('#r-' + r); await p.setViewportSize({ width: b, height: 1000 }); await w(400);
        await p.screenshot({ path: path.join(BILDER, `${SPRACHE}-${THEMA}-${b}-${r}.png`), fullPage: true });
        const quer = await p.evaluate(() => [document.documentElement.scrollWidth - innerWidth, [...document.querySelectorAll('.wrap *')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.closest('svg')).map(e => e.id || e.className || e.tagName)]);
        if (quer[0] > 0 || quer[1].length) console.log('zu breit', SPRACHE, b, r, JSON.stringify(quer));
      }
      return console.log('Bilder', SPRACHE, THEMA);
    }
    await p.click('#t-mail'); await p.click('#a-woche'); await p.click('#v-45'); await p.click('#diskret'); await p.click('#still'); await w(300);
    assert.deepStrictEqual([await an('t-mail'), await an('a-woche'), await an('v-45'), await an('diskret'), await an('still')], ['true', 'false', 'true', 'true', 'true']);
    const m = lies('mitteilungen.json'); assert.deepStrictEqual([m.themen.mail, m.aus, m.vorher, m.diskret, /^\d{4}-/.test(m.still)], [true, ['woche'], 45, true, true]);
    await p.click('#t-tag'); await w(200); assert.strictEqual(await p.locator('#a-morgen').count(), 0); await p.click('#t-tag'); await w(200); assert.strictEqual(await an('a-woche'), 'false', 'die eigene Wahl bleibt');
    // Tastatur: Der Fokus bleibt auf dem Schalter, die Pfeiltasten wechseln den Reiter
    await p.focus('#diskret'); await p.keyboard.press('Space'); await w(200); assert.strictEqual(await p.evaluate(() => document.activeElement.id), 'diskret');
    await p.focus('#r-m'); await p.keyboard.press('ArrowRight'); assert.strictEqual(await p.isVisible('#w'), true);
    // Wochenplan: Freitag und Samstag zusammen verschieben
    const vor = lies('fokuszeiten.json').schlaf; assert.ok(vor.plan.every(n => n.ab === '03:00' && n.bis === '03:30'), 'eine Zeit für alle Tage bleibt');
    await p.click('#g-2'); await p.click('#bis-p'); await w(200); await p.click('#bis-p'); await w(200); await p.click('#n-1'); await p.click('#bis-p'); await w(200);
    const s = lies('fokuszeiten.json').schlaf; assert.deepStrictEqual(s.plan.map(n => n.bis), ['03:30', '04:00', '03:30', '03:30', '03:30', '04:15', '04:15'], 'frühestens 4 Uhr, dann in Viertelstunden');
    await p.click('#spaeter'); await w(200); assert.strictEqual(await an('spaeter'), 'true'); await p.click('#ruhig'); await w(200); assert.strictEqual(lies('fokuszeiten.json').schlaf.an, false);
    // Verweise: Tagesablauf und Tagebuch führen hierher
    const ta = await auf('tagesablauf'); await ta.waitForSelector('#ezNacht button'); await auf('mitteilungen', () => ta.click('#ezNacht button'));
    const tb = await auf('tagebuch'); assert.strictEqual(await tb.locator('#cMorning, #cEvening, #endeAsk').count(), 0);
    await auf('mitteilungen', () => tb.evaluate(() => document.getElementById('cMitteilungen').click()));
    assert.deepStrictEqual(fehler, []);
    console.log('Mitteilungen in der App ok');
  } finally { await app.close().catch(() => {}); }
})().catch(e => { console.error(e); process.exit(1); });
