// Startseite in der echten App (Wahl der Person, 24.12.): In «Dein Tag» ist nur ein Punkt gross, höchstens sechs stehen da, unten kommt
// nichts doppelt, was links in der Leiste steht, und der Tag im 90-Tage-Weg ist nicht offen zu lesen.
// Unter Linux: xvfb-run -a node test/startseite-test.js   (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-start-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true });
  const W = (n, x) => fs.writeFileSync(path.join(dir, n), JSON.stringify(x));
  W('settings.json', { setupDone: true }); W('darstellung.json', { sprache: 'de', name: 'Lukas', anim: false }); W('einfuehrung.json', { gesehen: true, fertig: true });
  W('werkzeuge.json', { start: ['heute', 'bibel', 'mail', 'karte'], leiste: ['tagebuch', 'mail'], leisteGewaehlt: true, leisteGefragt: true });
  W('tagebuch.json', { days: {}, config: { v19: true, routineV2: true, routine: ['Bett machen', 'Lesen'] } });
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  try {
    let s; for (let i = 0; i < 150 && !s; i++) { s = app.windows().find(x => !x.isClosed() && /lumen:\/\/app\/start/.test(x.url())); await w(100); }
    assert.ok(s, 'Startseite'); await s.waitForSelector('.pt'); await s.waitForSelector('.ic[data-seite]');
    // An Festtagen liegt zuerst der Festtagsgruss über der Seite (ui/gruss.js, geprüft in gruss-app-test.js)
    if (await s.$('.tf-gruss')) await s.click('.tf-gruss .grj');
    assert.deepStrictEqual(await s.$$eval('.ic[data-seite]', l => l.map(e => e.dataset.seite)), ['bibel', 'karte'], 'unten nur, was links und oben fehlt');
    // Verschiedene Tage und Stunden: dieselbe Seite mit ausgedachten Angaben zeichnen
    const zeige = (stunde, t, kurse) => s.evaluate(([stunde, t, kurse]) => {
      const alt = Date.prototype.getHours; Date.prototype.getHours = () => stunde;
      try { pfadZeigen({ routine: [0, 2], gewohnheiten: [['Bett machen', false], ['Lesen', false]], ave: {}, tasks: [1, 3], open: [], fokus: null, wochenziel: null, abend: false, zurueck: false, ...t }, kurse || []); } finally { Date.prototype.getHours = alt; }
      return { punkte: [...document.querySelectorAll('.pt b')].map(e => e.textContent), dran: [...document.querySelectorAll('.pt.tf-dran')].map(e => e.querySelector('b').textContent + '|' + (e.querySelector('small') || {}).textContent), klein: document.querySelectorAll('.pt:not(.tf-dran) small').length };
    }, [stunde, t, kurse]);
    const alle = { m: 3, t: 3, a: 3 }, fertig = { gewohnheiten: [['Bett machen', true], ['Lesen', true]], routine: [2, 2] };
    assert.deepStrictEqual(await zeige(7), { punkte: ['Bett machen', 'Lesen', 'Ave Maria', 'Aufgaben', 'Am Abend'], dran: ['Bett machen|Antippen'], klein: 0 });
    assert.deepStrictEqual((await zeige(7, { gewohnheiten: [['Bett machen', true], ['Lesen', false]], routine: [1, 2] })).dran, ['Lesen|Antippen']);
    assert.deepStrictEqual((await zeige(13)).dran, ['Aufgaben|1 von 3']);
    assert.deepStrictEqual((await zeige(13, { tasks: [3, 3] })).dran, ['Ave Maria|0 von 3']);
    assert.deepStrictEqual((await zeige(13, { tasks: [3, 3], ave: alle, ...fertig })).dran, [], 'alles gemacht: nichts drängt');
    assert.deepStrictEqual((await zeige(20)).dran, ['Am Abend|Kurz zurückschauen']);
    assert.deepStrictEqual((await zeige(21, { abend: true })).dran, [], 'nach dem Rückblick ist Ruhe');
    assert.deepStrictEqual((await zeige(9, { zurueck: true })).dran, ['Kurz zurückschauen|undefined'], 'nach einem Fall zuerst der Rückblick, auch am Morgen');
    const kurs = (n, x) => ({ id: 'k' + n, titel: 'Kurs ' + n, tag: 'x', n, len: 9, erledigt: false, ...x });
    const viel = { gewohnheiten: [['A', false], ['B', false], ['C', true]], routine: [1, 3], fokus: { titel: 'Lernen', aktiv: false, von: '14:00', bis: '16:00' }, wochenziel: { titel: 'Sport', ist: 1, n: 3 } };
    assert.deepStrictEqual((await zeige(7, viel, [kurs(1), kurs(2), kurs(3)])).punkte, ['Gewohnheiten', 'Ave Maria', 'Aufgaben', 'Lernen', 'Kurse', 'Am Abend']);
    assert.ok((await zeige(14, { ...viel, fokus: { ...viel.fokus, aktiv: true } }, [kurs(1), kurs(2)])).dran[0].startsWith('Lernen|'), 'laufende Fokuszeit');
    // 90-Tage-Weg: weder Zahl noch Titel des Tages
    await s.evaluate(() => saeuleZeigen({}, { id: 'reinheit', titel: '90 Tage Freiheit', tag: 'Nach einem Fall', n: 17, len: 90, erledigt: false }));
    const karte = await s.innerText('#sk'); assert.ok(karte.includes('Dein Schritt für heute ist bereit.') && !/17|90|Fall/.test(karte), karte);
    // Übliches Laptop-Fenster: nichts wird verkleinert
    await zeige(13); await s.evaluate(() => window.lumenPassend());
    const [zoom, hoehe] = await s.evaluate(() => [document.querySelector('.page').style.zoom, innerHeight]);
    if (hoehe >= 750) assert.strictEqual(zoom, '', 'verkleinert auf ' + zoom);
    if (process.env.BILDER) await s.screenshot({ path: path.join(process.env.BILDER, 'startseite.png') });
    // Tagesheiliger: Das Fest steht nie zweimal in der Kachel, und auch der längste Name läuft nicht über (ganzes Jahr)
    const heilige = await s.evaluate(async () => {
      const k = document.getElementById('heuteCard'), kj = document.getElementById('kj'), n = document.getElementById('hName'), alt = now.getTime(), l = [];
      for (let i = 0; i < 365; i++) {
        now.setTime(new Date(2026, 11, 1 + i, 10).getTime()); await heuteKarte();
        if (kj.textContent.includes(n.textContent) && n.textContent !== lumenJahr(now, 'katholisch').zeit || kj.getBoundingClientRect().top < k.getBoundingClientRect().top || k.scrollHeight > k.clientHeight + 1) l.push(kj.textContent + ' | ' + n.textContent);
      }
      now.setTime(alt); await heuteKarte(); return l;
    });
    assert.deepStrictEqual(heilige, [], 'Tagesheiliger doppelt oder zu lang');
    // Die zwei grossen Kacheln wählen (Darstellung): zuerst die grosse, dann die kleine; was oben steht, steht sonst nirgends
    const kacheln = () => s.$$eval('#links > *', l => l.filter(e => e.getClientRects().length).map(e => e.id));
    assert.deepStrictEqual(await kacheln(), ['sk', 'heuteCard'], 'Voreinstellung');
    const nurVonDort = await s.evaluate(() => window.lumenLook.look('set', { kacheln: 'kurs-heute' }).catch(() => null));
    assert.ok(!nurVonDort || !nurVonDort.kacheln, 'Gewählt wird nur unter «Darstellung»');
    await s.evaluate(() => { window.lumenKacheln = 'heute-kurs'; window.lumenKachelnNeu(); });
    assert.deepStrictEqual(await kacheln(), ['heuteCard', 'kk']); await s.waitForSelector('#kk b');
    await s.evaluate(() => kursZeigen(null)); assert.ok((await s.innerText('#kk')).includes('Kurse ansehen'), 'ohne Kurs'); // im Advent läuft von selbst einer
    await s.evaluate(() => { window.lumenKacheln = 'saeule-kurs'; window.lumenKachelnNeu(); }); await s.waitForSelector('.ic[data-seite=heute]'); // der Tagesheilige rückt nach unten
    await s.evaluate(() => kursZeigen({ id: 'reinheit', titel: '90 Tage Freiheit', tag: 'Nach einem Fall', n: 17, len: 90, erledigt: false }));
    const kk = await s.innerText('#kk'); assert.ok(kk.includes('90 Tage Freiheit') && kk.includes('Dein Schritt für heute ist bereit.') && !/17|Fall/.test(kk), kk);
    await s.evaluate(() => { window.lumenKacheln = 'kurs-kurs'; window.lumenKachelnNeu(); }); assert.deepStrictEqual(await kacheln(), ['sk', 'heuteCard'], 'Unsinn: Voreinstellung');
    // Darstellung: wählen, tauschen, bleibt gespeichert
    const fenster = async re => { for (let i = 0; i < 100; i++) { const x = app.windows().filter(x => !x.isClosed() && re.test(x.url())).pop(); if (x) return x; await w(100); } throw new Error('fehlt: ' + re); };
    await s.click('#anpassen'); const d = await fenster(/app\/werkzeuge/);
    await d.click('#kachelnAuf'); await d.waitForSelector('#kachelCard', { state: 'visible' });
    await d.click('#kKlein >> text=Mein Kurs'); await d.waitForSelector('#kKlein .on >> text=Mein Kurs');
    await d.click('#kGross >> text=Mein Kurs'); await d.waitForSelector('#kGross .on >> text=Mein Kurs'); assert.strictEqual(await d.innerText('#kKlein .on'), 'Säule des Tages', 'getauscht');
    if (process.env.BILDER) { await d.mouse.move(5, 5); await d.screenshot({ path: path.join(process.env.BILDER, 'kacheln-wahl.png') }); }
    assert.strictEqual(JSON.parse(fs.readFileSync(path.join(dir, 'darstellung.json'))).kacheln, 'kurs-saeule');
    s = await fenster(/app\/start/); await s.reload(); await s.waitForFunction(() => document.querySelector('#links').firstElementChild.id === 'kk');
    // Eine Gewohnheit gleich hier abhaken
    await s.reload(); await s.click('.pt >> text=Lesen'); await s.waitForSelector('.pt.on >> text=Lesen');
    console.log('ok: Startseite', hoehe);
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
