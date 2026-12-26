// Die sechs Verbesserungen vom 23.12. in der echten App: Aufgaben, Zeiten im Tagesablauf, Werkzeuge ohne Doppeltes, Statistik, Kalender, schmale Seiten.
// Unter Linux: xvfb-run -a node test/alltag-sechs-fenster-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..');
process.env.TZ = 'Europe/Zurich';
const p2 = n => String(n).padStart(2, '0'), key = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const plus = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return d; };

(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-sechs-')), ud = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(ud, { recursive: true });
  const schreib = (n, x) => fs.writeFileSync(path.join(ud, n), JSON.stringify(x)), lies = n => JSON.parse(fs.readFileSync(path.join(ud, n), 'utf8'));
  schreib('settings.json', { setupDone: true }); schreib('darstellung.json', { name: 'Lukas', sprache: 'de', anim: false });
  // Stand einer älteren Version: Symbole, die es nicht mehr gibt, und Zeiten von der früheren Seite «Fokuszeiten»
  schreib('werkzeuge.json', { leisteGefragt: true, leisteGewaehlt: true, start: ['tagebuch', 'nachrichten', 'kurs', 'fokuszeiten'], leiste: ['kurs', 'programm', 'nachschlagen', 'aufgaben'] });
  const zeit = { id: 'abc1234', titel: 'Lernen', tage: [(plus(1).getDay())], von: '14:00', bis: '16:00', art: 'nur', erlaubt: ['moodle.ch'], suche: true, an: true };
  schreib('fokuszeiten.json', { zeiten: [zeit], schlaf: { an: true, ab: '03:00', bis: '03:30' } });
  schreib('aufgaben.json', { liste: [{ id: 'a1', t: 'Rechnung', notiz: '', datum: key(plus(-1)), zeit: '', wdh: '', erledigt: false, erledigtAm: 0, erinnert: '' }] });
  const di = plus(-7); di.setDate(di.getDate() - (di.getDay() + 6) % 7 + 1); // ein Dienstag, vor höchstens zwei Wochen
  const mi = new Date(di); mi.setDate(mi.getDate() + 1); const di2 = new Date(di); di2.setDate(di2.getDate() - 7);
  const nf = z => ({ zeit: z, gedanken: '', ausloeser: ['Allein am Abend'], gefuehle: [], drang: 5, widerstanden: true });
  schreib('tagebuch.json', { days: { [key(di)]: { notfall: [nf('23:10')] }, [key(mi)]: { notfall: [nf('00:40')] }, [key(di2)]: { notfall: [nf('22:30'), nf('14:00')] } }, config: {} });
  const mo = new Date(); mo.setDate(1);
  schreib('termine.json', { termine: [{ id: 'reihe1', t: 'Chorprobe', datum: key(mo), bisDatum: key(mo), von: '19:30', bis: '21:00', wdh: 'woechentlich', wdhBis: '' }] });

  const vor = path.join(home, 'vor.js');
  fs.writeFileSync(vor, "const { app, safeStorage } = require('electron'); app.on('ready', () => { if (process.platform === 'linux') safeStorage.setUsePlainTextEncryption(true); });");
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: ['-r', vor, DIR, '--no-sandbox', '--password-store=basic', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9'],
    env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const fehler = [], horchen = p => p.on('pageerror', e => fehler.push(p.url() + ': ' + e.message));
  app.context().on('page', horchen); app.windows().forEach(horchen); await w(5000); app.context().setDefaultTimeout(8000);
  const auf = async (name, tun) => { await (tun ? tun() : app.evaluate((_, n) => { global.__lumenTest.openPage(n); }, name));
    for (let i = 0; i < 80; i++) { const p = app.windows().filter(x => x.url().includes('app/' + name + '.html')).pop(); if (p) { await p.waitForLoadState(); await w(600); return p; } await w(100); } throw new Error('Seite öffnet nicht: ' + name); };
  let p;
  try {
    // Aufgaben: Datum mit einem Tipp, Überfälliges, Text ändern (auch ohne «Speichern»)
    p = await auf('aufgaben');
    assert.match(await p.innerText('#heute'), /Von gestern/);
    await p.fill('#t', 'Kerzen'); await p.click('[data-d=morgen]'); await p.click('#add'); await w(200);
    assert.strictEqual(lies('aufgaben.json').liste.find(x => x.t === 'Kerzen').datum, key(plus(1)));
    await p.fill('#t', 'Altpapier'); await p.click('[data-f=w]'); await p.click('#add'); await w(200);
    const alt = lies('aufgaben.json').liste.find(x => x.t === 'Altpapier'); assert.deepStrictEqual([alt.datum, alt.wdh], [key(new Date()), 'woechentlich'], 'Wiederholen ohne Datum beginnt heute');
    await p.click('.a:has-text("Rechnung") .t'); await p.fill('.tt', 'Rechnung bezahlen'); await p.click('.a:has-text("Kerzen") .t'); await w(300);
    assert.strictEqual(lies('aufgaben.json').liste[0].t, 'Rechnung bezahlen');
    await p.click('.a:has-text("Rechnung bezahlen") .t'); await p.fill('.tt', '  '); await p.keyboard.press('Enter'); await w(200);
    assert.strictEqual(lies('aufgaben.json').liste[0].t, 'Rechnung bezahlen', 'leerer Text löscht den alten nicht');

    // Links auf die frühere Seite führen in den Tagesablauf, eingetragene Zeiten sind da und lassen sich ändern
    p = await auf('timer'); const t = p; p = await auf('tagesablauf', () => t.click('#zuFokus'));
    assert.match(p.url(), /#eigene$/); assert.match(await p.innerText('#ez'), /Lernen[\s\S]*14:00 bis 16:00 Uhr/); assert.match(await p.innerText('#ezNacht'), /3:00 bis 3:30 Uhr/, 'die Nacht steht als Verweis auf den Wochenplan');
    await p.click('#ez details:nth-child(1) summary'); await p.fill('#ez details:nth-child(1) input[type=text]', 'Schule');
    // Gespeichert wird erst kurz nach dem Tippen: auf die Datei warten statt auf eine feste Zeit (auf langsamen Rechnern zu knapp)
    for (let i = 0; i < 80 && lies('fokuszeiten.json').zeiten[0].titel !== 'Schule'; i++) await w(100);
    const fz = lies('fokuszeiten.json'); assert.deepStrictEqual([fz.zeiten.length, fz.zeiten[0].titel, fz.zeiten[0].erlaubt[0], fz.schlaf.an], [1, 'Schule', 'moodle.ch', true]);

    // Werkzeuge ohne Doppeltes; der Kurs bleibt über «Kurse» erreichbar
    p = await auf('werkzeuge'); const text = await p.innerText('body');
    for (const n of ['Nachrichten', 'Nachschlagen', 'Gemeinsam unterwegs']) assert.ok(!text.includes(n), n + ' hat kein Symbol mehr');
    const wz = p; p = await auf('kurs', () => wz.evaluate(() => { window.lumen.ui('seite', 'kurs'); }));
    const kurs = p; p = await auf('nachschlagen', () => kurs.evaluate(() => { window.lumen.ui('seite', 'nachschlagen'); }));

    // Statistik: 23:10, 00:40 (zählt zum Abend davor) und 22:30 sind drei Dienstagnächte
    p = await auf('statistik'); assert.match(await p.innerText('#rat'), /Dienstag in der Nacht/); assert.strictEqual(await p.innerText('.netz .f.s3'), '3');

    // Kalender: nur einen Tag der Reihe löschen; Getipptes nicht ohne Frage verwerfen
    p = await auf('kalender'); const chor = p.locator('#view >> text=Chorprobe'), n = await chor.count();
    await chor.nth(1).click(); await p.click('#fWeg'); await p.click('#fFrageK button >> nth=0'); await w(500);
    assert.strictEqual(await chor.count(), n - 1); assert.strictEqual(lies('termine.json').termine[0].aus.length, 1);
    await p.click('#neu'); await p.keyboard.press('Escape'); assert.ok(!await p.isVisible('#dlg'), 'leer geht ohne Frage zu');
    await p.click('#neu'); await p.fill('#fT', 'Zahnarzt'); await p.mouse.click(4, 4); assert.ok(await p.isVisible('#fFrage'));
    await p.click('#fFrageK button >> nth=1'); assert.strictEqual(await p.inputValue('#fT'), 'Zahnarzt'); await p.click('#fOk'); await w(400);
    assert.ok(lies('termine.json').termine.some(x => x.t === 'Zahnarzt'));

    // Timer mit 0 Minuten sagt, was fehlt
    p = await auf('timer'); await p.fill('#eA', '0'); await p.click('#eGo'); assert.ok(await p.isVisible('#eHinweis'));
    assert.deepStrictEqual(fehler, [], 'Fehler auf Lumen-Seiten');
    console.log('ok: Aufgaben, Zeiten, Werkzeuge, Statistik, Kalender, Timer');
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
