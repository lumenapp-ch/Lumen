// Die Funde der Durchsicht vom 24.12. in der echten App: eigene Worte bleiben in jeder Sprache stehen, Kalender im Dunkeln lesbar,
// Beichte mit kurzer Liste, Aufgaben ohne Vorwurf, Startsymbole für neue und bisherige Nutzer.
// Unter Linux: xvfb-run -a node test/durchsicht-fenster-test.js
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms)), DIR = path.join(__dirname, '..');
process.env.TZ = 'Europe/Zurich';
const p2 = n => String(n).padStart(2, '0'), key = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const plus = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return key(d); };
// Wörter, die Lumen selbst kennt und darum übersetzen würde, als eigene Worte eingetragen
const EIGEN = 'Aufgaben';

async function start(dateien) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-durchsicht-')), ud = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(ud, { recursive: true });
  for (const [n, x] of Object.entries(dateien)) fs.writeFileSync(path.join(ud, n), JSON.stringify(x));
  const vor = path.join(home, 'vor.js');
  fs.writeFileSync(vor, "const { app, safeStorage } = require('electron'); app.on('ready', () => { if (process.platform === 'linux') safeStorage.setUsePlainTextEncryption(true); });");
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: ['-r', vor, DIR, '--no-sandbox', '--password-store=basic', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9'],
    env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const fehler = [], horchen = p => p.on('pageerror', e => fehler.push(p.url() + ': ' + e.message));
  app.context().on('page', horchen); app.windows().forEach(horchen); await w(5000); app.context().setDefaultTimeout(8000);
  return { app, fehler, lies: n => JSON.parse(fs.readFileSync(path.join(ud, n), 'utf8')),
    auf: async name => { await app.evaluate((_, n) => { global.__lumenTest.seite(n); }, name);
      for (let i = 0; i < 80; i++) { const p = app.windows().filter(x => !x.isClosed() && x.url().includes('app/' + name + '.html')).pop(); if (p) { await p.waitForLoadState(); await w(700); return p; } await w(100); } throw new Error('Seite öffnet nicht: ' + name); },
    zu: async () => { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); } };
}
const symbole = async L => { for (let i = 0; i < 60; i++) { const s = L.app.windows().find(x => !x.isClosed() && /lumen:\/\/app\/start/.test(x.url())); if (s) return s; await w(100); } throw new Error('Startseite fehlt'); };
// Verhältnis der Helligkeiten (WCAG) zwischen der Schrift und dem, was wirklich dahinter liegt
const KONTRAST = el => {
  const zahl = c => { const m = c.match(/[\d.]+/g).map(Number); return m.length < 4 ? [...m, 1] : m; };
  const hell = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const lagen = []; for (let e = el; e; e = e.parentElement) lagen.unshift(zahl(getComputedStyle(e).backgroundColor));
  const misch = (u, [r, g, b, a]) => [r, g, b].map((v, i) => v * a + u[i] * (1 - a)), grund = lagen.reduce(misch, [255, 255, 255]), schrift = misch(grund, zahl(getComputedStyle(el).color));
  const [a, b] = [hell(schrift), hell(grund)].sort((x, y) => y - x); return (a + .05) / (b + .05);
};

(async () => {
  const termine = ['#a8781f', '#26304f', '#8e2f3c', '#4f7a4a', '#3f6f9f', '#6b4a8c'].map((farbe, i) => ({ id: 't' + i, t: EIGEN, datum: plus(-i), bisDatum: plus(-i), von: '10:00', bis: '11:00', farbe, ort: 'Bibel', wdh: '', wdhBis: '' }));
  const auf = (id, t, n, o) => ({ id, t, notiz: '', datum: plus(n), zeit: '', wdh: '', erledigt: false, erledigtAm: 0, erinnert: '', ...o });
  // Wer Lumen schon hat und die Symbole nie gewählt hat; Englisch und dunkel
  let L = await start({
    'settings.json': { setupDone: true }, 'darstellung.json': { name: 'Lukas', sprache: 'en', anim: false, thema: 'dunkel' }, 'werkzeuge.json': { leisteGefragt: true }, 'einfuehrung.json': { fertig: true },
    'termine.json': { termine }, 'aufgaben.json': { liste: [auf('a1', EIGEN, -1), auf('a2', 'Altpapier', -3, { wdh: 'woechentlich' })] },
    'tagebuch.json': { days: {}, config: { v19: true, routineV2: true, routine: [EIGEN] } },
    'notizen.json': { ordner: [{ id: 'persoenlich', name: 'Persönlich', farbe: '#a8781f' }, { id: 'o1', name: 'Termine', farbe: '#4f7a4a' }], notizen: [{ id: 'n1', titel: EIGEN, html: '<p>Bibel</p>', ordner: 'o1', geaendert: Date.now() }] },
    'kontakte.json': { kontakte: [{ id: 'k1', vn: 'Bibel', nn: '', firma: '', rel: EIGEN, gruppe: '', tel: [], mail: [], adr: [], geb: '', nt: '', notiz: 'Termine', fav: false }] },
    'haushalt.json': { buchungen: [{ id: 'b1', datum: plus(0), betrag: 1200, art: 'aus', text: EIGEN, kat: 'uebriges' }], ziele: [{ id: 'z1', name: 'Termine', ziel: 50000 }] }
  });
  try {
    const s = await symbole(L), browser = L.app.windows().find(x => /browser\.html/.test(x.url()));
    assert.ok(await s.evaluate(() => window.lumenStart.symbole().then(l => l.length >= 6)), 'wer nie gewählt hat, behält seine Wahl');

    let p = await L.auf('kalender'); assert.ok(await p.evaluate(() => document.documentElement.classList.contains('th-dunkel')), 'dunkel');
    const chips = await p.$$('#view .ev:not(.auf)'); assert.ok(chips.length >= 1, 'Termine im Kalender');
    for (const c of chips) { const k = await c.evaluate(KONTRAST); assert.ok(k >= 4.5, 'Termin im Dunkeln zu schwach: ' + k.toFixed(2)); }
    const kal = await p.innerText('body'); assert.ok(kal.includes(EIGEN) && kal.includes('Calendar'), 'Termin bleibt, Lumen spricht Englisch');
    assert.match(await browser.inputValue('#addr'), /Calendar/, 'Seitenname in der Adressleiste');

    p = await L.auf('aufgaben'); assert.strictEqual(await p.innerText('.a >> nth=0 >> .t > :first-child'), 'Altpapier');
    const liste = await p.innerText('body'); assert.ok(liste.includes(EIGEN) && liste.includes('From yesterday') && !/overdue/i.test(liste), 'ohne Vorwurf');
    assert.strictEqual(await p.locator('text=Move to today').count(), 1, 'Wiederholtes behält seinen Tag');
    await p.click('text=Move to today'); await w(400); assert.strictEqual(L.lies('aufgaben.json').liste.find(x => x.id === 'a1').datum, plus(0));
    assert.strictEqual(await p.locator('text=Move to today').count(), 0);

    p = await L.auf('notizen'); const n = await p.innerText('body');
    assert.strictEqual(await p.innerText('.n .t'), EIGEN); assert.strictEqual(await p.innerText('.n .p'), 'Bibel');
    assert.ok(n.includes('Termine') && n.includes('Personal') && !n.includes('Persönlich'), 'eigener Ordner bleibt, der von Lumen heisst Personal');
    p = await L.auf('kontakte'); await p.click('.p'); await w(300);
    assert.strictEqual(await p.innerText('.det h2 span'), 'Bibel'); assert.strictEqual(await p.innerText('.det .rel'), EIGEN); assert.ok((await p.innerText('.det')).includes('Termine'));
    p = await L.auf('haushalt'); assert.ok((await p.innerText('#ziele')).includes('Termine')); assert.ok((await p.innerText('.e .t')).startsWith(EIGEN));
    p = await L.auf('tagebuch'); assert.strictEqual(await p.textContent('#routine .check .t'), EIGEN);

    p = await L.auf('beichte'); assert.ok((await p.innerText('.wo')).includes('Where are you?')); assert.strictEqual(await p.locator('.k').count(), 20);
    assert.ok(!/Bistum|Erzbistum/.test(await p.innerText('#liste')), 'Bistümer auf Englisch');
    await p.click('.mehr'); assert.strictEqual(await p.locator('.k').count(), 40);
    assert.deepStrictEqual(L.fehler, [], 'Fehler auf Lumen-Seiten');
  } finally { await L.zu(); }

  // Neu: Mit dem Abschluss der Einrichtung stehen unten nur die drei Symbole, die links in der Leiste fehlen
  L = await start({ 'darstellung.json': { sprache: 'de', anim: false } });
  try {
    const z = L.app.windows().find(x => /wizard\.html/.test(x.url())); assert.ok(z, 'Einrichtung offen');
    await z.evaluate(() => window.lumen.settings('save', { patch: { setupDone: true } })).catch(() => {}); await w(1500);
    assert.deepStrictEqual(L.lies('werkzeuge.json').start, ['heute', 'bibel', 'karte']);
    console.log('ok: eigene Worte, Kalender im Dunkeln, Aufgaben, Beichte, Startsymbole');
  } finally { await L.zu(); }
})().catch(e => { console.error(e); process.exit(1); });
