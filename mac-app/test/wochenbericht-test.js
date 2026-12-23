// Wochenbericht von selbst: Zustimmung, richtiger Tag, versiegelt aufs Handy, nachholen, ausschalten. Teil 1 Wächter, Teil 2 echte App.
// Unter Linux: xvfb-run -a node test/wochenbericht-test.js  (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const begleiter = require('../lib/begleiter');
(async () => {
  // 1. Begleiter: Service Worker legt den Bericht ab, die Texte stimmen
  const lies = p => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
  const h = {}, kv = new Map(), gezeigt = [];
  const S = new Function(lies('begleiter/speicher.js') + '; return LumenSpeicher;')();
  const LumenSpeicher = { ...S, lesen: async (k, s) => kv.has(k) ? kv.get(k) : s, schreiben: async (k, v) => { kv.set(k, v); } };
  const self = { addEventListener: (a, f) => { h[a] = f; }, registration: { showNotification: async (t, o) => gezeigt.push([t, o]) }, clients: { matchAll: async () => [] } };
  new Function('self', 'importScripts', 'LumenSpeicher', 'location', 'caches', lies('begleiter/sw.js'))(self, () => {}, LumenSpeicher, {}, {});
  kv.set('personen', { P1: { id: 'x', name: 'Lukas' } });
  const push = async m => { let v; h.push({ data: { json: () => m }, waitUntil: p => { v = p; } }); await v; };
  const inhalt = begleiter.enc({ v: 1, von: '2026-12-14', bis: '2026-12-20', md: 'k', r: 6 }), siegel = begleiter.siegel(Buffer.alloc(20, 7), inhalt);
  await push({ v: 1, t: 'bericht', k: '2026-12-20', z: Date.now(), p: 'P1', x: { p: inhalt, s: siegel } });
  assert.deepStrictEqual(kv.get('berichteEingang'), [{ p: 'P1', x: { p: inhalt, s: siegel } }]);
  assert.strictEqual(gezeigt[0][0], 'Wochenbericht von Lukas'); assert.strictEqual(gezeigt[0][1].data.ziel, './#berichte');
  assert.ok(!('x' in kv.get('meldungen')[0]), 'die Zahlen stehen nicht auch noch in der Liste der Meldungen');
  await push({ v: 1, t: 'bericht', k: 'aus', z: Date.now(), p: 'P1' });
  assert.strictEqual(gezeigt[1][0], 'Lukas: Wochenbericht ausgeschaltet'); assert.strictEqual(kv.get('berichteEingang').length, 1);
  await push({ v: 1, t: 'bericht', k: '2026-12-27', z: Date.now(), p: 'P1', x: { p: '<b>böse</b>', s: 'x' } }); assert.strictEqual(kv.get('berichteEingang').length, 1, 'Unbrauchbares wird nicht abgelegt');

  // 2. Die App
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-wb-')), dir = path.join(home, '.config', 'Lumen');
  const tag = (n, v = new Date()) => { const d = new Date(v); d.setHours(12); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); };
  const days = {}; for (let i = 1; i <= 40; i++) days[tag(-i)] = { rein: i !== 3 };
  days[tag(-2)].notfall = [{ zeit: '22:10', widerstanden: true }, { zeit: '22:40', widerstanden: true }];
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: 'de', anzeigeName: 'Lukas' }));
  fs.writeFileSync(path.join(dir, 'tagebuch.json'), JSON.stringify({ days, config: { meilensteine: Object.fromEntries([1, 3, 7, 14, 21, 30, 40].map(n => [n, true])) } }));
  const env = { ...process.env, HOME: home, LUMEN_TEST: '1' }; delete env.XDG_CONFIG_HOME;
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env });
  const seite = re => app.windows().find(x => !x.isClosed() && re.test(x.url()));
  const post = () => app.evaluate(() => global.__post);
  try {
    await w(5000);
    await app.evaluate(() => {
      const T = global.__lumenTest; T.setS({ setupDone: true, modus: 'kampf', reportDay: 1 }); global.__post = []; global.__antwort = 'ok';
      T.berichtWeg.bereit = () => true; T.berichtWeg.senden = async j => { global.__post.push(j); return { ergebnis: global.__antwort }; };
    });
    const selbst = d => app.evaluate((_, x) => global.__lumenTest.berichtSelbst(x), d);
    const stand = o => app.evaluate((_, x) => { const b = global.__lumenTest.bericht(); if (x) Object.assign(b, x); return JSON.parse(JSON.stringify({ selbst: b.selbst, lastReport: b.lastReport })); }, o);
    // Ohne Zustimmung geht nichts hinaus
    assert.strictEqual(await selbst('2026-12-28T09:30:00'), false); assert.strictEqual((await post()).length, 0);
    await app.evaluate(() => global.__lumenTest.seite('wochenbericht')); await w(1500);
    const p = seite(/wochenbericht\.html/); assert.ok(p, 'Seite geht auf');
    const text = await p.textContent('main'); assert.ok(/Du entscheidest/.test(text) && /5 von 7|6 von 7/.test(text) && /2-mal/.test(text), text);
    const bild = async n => { if (process.env.BILDER) { await p.setViewportSize({ width: 900, height: 1150 }).catch(() => {}); await p.screenshot({ path: path.join(process.env.BILDER, n) }); } };
    await bild('6-frage.png');
    // Was die Seite zeigt, ist alles, was hinausgeht: Jedes Feld ist entweder sichtbar oder Technik
    const felder = await p.evaluate(async () => Object.keys((await window.lumen.wochenbericht('info')).daten));
    assert.deepStrictEqual(felder.sort(), ['v', 'n', 'von', 'bis', 'md', 'tg', 'r', 'f', 'o', 'st', 'nf', 'nw', 'fo', 'be', 'p', 'i', 'min', 'fr', 'ae', 'gl', 'wa', 'vg', 've', 'g', 'an', 'ao', 'gs', 'w'].sort(), 'neues Feld im Bericht: auch auf der Seite «Dein Wochenbericht» zeigen');
    await p.click('text=Ja, jede Woche von selbst senden'); await w(400);
    assert.ok(/Geht am Montag um 9 Uhr/.test(await p.textContent('#sub'))); await bild('6-ein.png');
    assert.strictEqual((await post()).length, 0, 'Zustimmen allein sendet nichts');
    // Montag vor 9 Uhr noch nicht, danach genau einmal, Woche bis und mit Sonntag
    await stand({ selbstSeit: 0, lastReport: '2026-12-21' });
    assert.strictEqual(await selbst('2026-12-28T08:59:00'), false); assert.strictEqual(await selbst('2026-12-28T09:01:00'), true); assert.strictEqual(await selbst('2026-12-28T10:00:00'), false);
    let j = await post(); assert.strictEqual(j.length, 1); assert.strictEqual(j[0].cmd, 'meldung-bericht');
    const d = begleiter.dec(j[0].p); assert.strictEqual(d.von + d.bis, '2026-12-212026-12-27');
    // Computer war aus: am Mittwoch nachholen, gleiche Woche. Klappt es nicht, bleibt er fällig
    await app.evaluate(() => { global.__antwort = 'keinWaechter'; }); assert.strictEqual(await selbst('2027-01-06T14:00:00'), false); assert.strictEqual((await stand()).lastReport, '2026-12-28');
    assert.strictEqual(await selbst('2027-01-06T14:01:00'), false); assert.strictEqual((await post()).length, 2, 'erst nach 10 Minuten nochmals');
    // Vor der Zustimmung fällige Berichte gehen nicht nachträglich hinaus
    await stand({ selbstSeit: new Date('2027-01-05T12:00:00').getTime() }); assert.strictEqual(await selbst('2027-01-06T15:00:00'), false); assert.strictEqual((await post()).length, 2);
    // Ausschalten: erst Bescheid, klappt das nicht, bleibt er an
    await p.click('text=Ausschalten'); await w(400); assert.strictEqual((await stand()).selbst, 'ja'); assert.ok(/Wächter antwortet/.test(await p.textContent('#msg')));
    await app.evaluate(() => { global.__antwort = 'ok'; }); await p.click('text=Jetzt schon senden'); await w(400); assert.ok(/Unterwegs/.test(await p.textContent('#msg')));
    await p.click('text=Ausschalten'); await w(400); assert.strictEqual((await stand()).selbst, 'nein'); j = await post(); assert.strictEqual(j[j.length - 1].cmd, 'meldung-bericht-aus');
    assert.strictEqual(await selbst('2027-01-11T09:30:00'), false);
    console.log('Wochenbericht von selbst: alles in Ordnung');
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
