// Der Alltag in der echten App (23.12.): tippen und gleich weitergehen, über Nacht offen lassen, neuer Kontakt, jede Seite ohne Fehler.
// Unter Linux: xvfb-run -a node test/alltag-fenster-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..');
process.env.TZ = 'Europe/Zurich';

// Verschiebbare Uhr, im Hauptprozess und auf jeder Seite
const UHR = `(() => { if (globalThis.__uhr) return; const R = Date; globalThis.__uhr = { ab: 0 };
  globalThis.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + globalThis.__uhr.ab); } static now() { return R.now() + globalThis.__uhr.ab; } }; })();`;

async function start(home, zeit) {
  const vor = path.join(home, 'vor.js'); // Verschlüsselung ohne Schlüsselbund, bevor main.js etwas lädt
  fs.writeFileSync(vor, "const { app, safeStorage } = require('electron'); app.on('ready', () => { if (process.platform === 'linux') safeStorage.setUsePlainTextEncryption(true); });");
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: ['-r', vor, DIR, '--no-sandbox', '--password-store=basic', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9'],
    env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const fehler = [];
  const horchen = p => p.on('pageerror', e => fehler.push(p.url() + ': ' + e.message));
  app.context().on('page', horchen); app.windows().forEach(horchen);
  await w(5000); app.context().setDefaultTimeout(8000);
  const L = {
    app, fehler,
    uhr: async t => {
      const c = UHR + 'globalThis.__uhr.ab = ' + (new Date(t).getTime() - Date.now()) + ';';
      await app.context().addInitScript({ content: c }); await app.evaluate((_, x) => { (0, eval)(x); }, c);
      for (const p of app.windows()) await p.evaluate(x => { (0, eval)(x); }, c).catch(() => {});
    },
    seite: async name => {
      await app.evaluate((_, n) => { global.__lumenTest.openPage(n); }, name);
      for (let i = 0; i < 80; i++) { const p = app.windows().filter(x => x.url().includes('app/' + name + '.html')).pop(); if (p) { await p.waitForLoadState(); await w(500); return p; } await w(100); }
      throw new Error('Seite öffnet nicht: ' + name);
    }
  };
  // Die Startseite ging noch mit der echten Uhr auf: mit der verschobenen neu laden, sonst fällt die Prüfung nach dem 23.12.2026 durch
  if (zeit) { await L.uhr(zeit); for (const p of app.windows()) if (p.url().includes('app/start.html')) { await p.reload(); await w(800); } }
  return L;
}

(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-alltag-')), ud = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(ud, { recursive: true });
  const schreib = (n, x) => fs.writeFileSync(path.join(ud, n), JSON.stringify(x));
  schreib('settings.json', { setupDone: true }); schreib('werkzeuge.json', { leisteGefragt: true }); schreib('darstellung.json', { name: 'Lukas', sprache: 'de', anim: false });
  let L = await start(home, '2026-12-22T21:30:00'), p;
  try {
    // 1. Tippen und sofort weitergehen: nichts geht verloren
    p = await L.seite('tagebuch');
    await p.evaluate(() => { const e = document.getElementById('plus'); e.value = 'Letzter Satz vor dem Seitenwechsel'; e.dispatchEvent(new Event('input', { bubbles: true })); });
    p = await L.seite('notizen');
    await p.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent === 'Neue Notiz').click()); await w(500);
    await p.keyboard.type('Einkauf'); await p.keyboard.press('Enter');
    await p.click('[data-f=ck]'); await p.keyboard.type('Brot');
    assert.ok(await p.evaluate(() => !!document.querySelector('#text ul.ck li[data-c="0"], [contenteditable] ul.ck li[data-c="0"]')), 'Checkliste schon in der ersten Zeile mit Kästchen');
    p = await L.seite('tagebuch');
    assert.strictEqual(await p.evaluate(() => document.getElementById('plus').value), 'Letzter Satz vor dem Seitenwechsel', 'Tagebuch: Seite gewechselt');
    await p.evaluate(() => { const e = document.getElementById('plus'); e.value = 'Vor dem Blättern'; e.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('prev').click(); });
    await w(600); await p.evaluate(() => document.getElementById('next').click());
    assert.strictEqual(await p.evaluate(async () => (await window.lumen.diary('get')).days['2026-12-22'].plus), 'Vor dem Blättern', 'Tagebuch: Tag gewechselt');
    p = await L.seite('notizen');
    assert.ok(/Brot/.test(await p.evaluate(() => document.body.innerText)), 'Notiz: Seite gewechselt');

    // 2. Kalender: Das Ende wandert mit, eine Wiederholung kann nicht vor dem Beginn enden
    p = await L.seite('kalender'); await p.click('#neu'); await p.fill('#fT', 'Zahnarzt');
    await p.fill('#fD', '2026-12-20'); await p.dispatchEvent('#fD', 'change');
    assert.strictEqual(await p.inputValue('#fD2'), '2026-12-20', 'Termin bleibt an einem Tag');
    await p.selectOption('#fW', 'woechentlich'); await p.fill('#fWB', '2026-12-01'); await p.click('#fOk'); await w(300);
    assert.ok(/endet vor dem Beginn/.test(await p.textContent('#fFehler'))); await p.click('#fAbbr');

    // 3. Neuer Kontakt von Hand, Suche ohne Akzente und mit 079 statt +41 79
    p = await L.seite('kontakte'); await p.click('#neuBtn'); await p.fill('#eVn', 'Élodie'); await p.fill('#eNn', 'Zürcher'); await p.fill('[data-feld=tel]', '+41 79 123 45 67');
    await p.click('.knoepfe button:last-child'); await w(500);
    for (const q of ['elodie', 'zurcher', '079 123']) {
      await p.fill('#such', q); await w(200);
      assert.ok(/Élodie/.test(await p.textContent('#liste')), 'Kontakt gefunden mit ' + q);
    }

    // 4. Touch ID und Code: alle Bereiche in der Liste, auch die nach «Passwörter»
    p = await L.seite('touchid'); const bereiche = await p.textContent('#liste');
    for (const b of ['Passwörter', 'Mein Profil', 'Kalender', 'Mail', 'Verlauf', 'Umzug und Sicherung']) assert.ok(bereiche.includes(b), 'Bereich fehlt: ' + b);

    // 5. Aufgaben: Notiz bleibt, auch wenn man gleich eine andere Aufgabe öffnet
    p = await L.seite('aufgaben'); for (const t of ['Erste', 'Zweite']) { await p.fill('#t', t); await p.click('#add'); await w(300); }
    await p.click('text=Erste'); await p.fill('.a.auf textarea', 'Nicht vergessen'); await p.click('text=Zweite'); await w(300); await p.click('text=Erste');
    assert.strictEqual(await p.inputValue('.a.auf textarea'), 'Nicht vergessen');

    // 6. Über Nacht offen: am Morgen zeigt die Seite den neuen Tag; wer nach Mitternacht noch schreibt, wird nicht gestört
    p = await L.seite('tagebuch'); assert.ok(/22\. Dezember/.test(await p.textContent('#date')));
    await L.uhr('2026-12-23T00:05:00'); await p.evaluate(() => { window.dispatchEvent(new Event('keydown')); window.dispatchEvent(new Event('focus')); }); await w(800);
    assert.ok(/22\. Dezember/.test(await p.textContent('#date')), 'kurz nach Mitternacht, noch am Schreiben');
    await L.uhr('2026-12-23T08:00:00'); await p.evaluate(() => { window.dispatchEvent(new Event('focus')); }).catch(() => {}); await w(1500);
    assert.ok(/Heute, .*23\. Dezember/.test(await p.textContent('#date')), 'am Morgen der neue Tag: ' + await p.textContent('#date'));
    const s = L.app.windows().find(x => x.url().includes('app/start.html')); await s.evaluate(() => { window.dispatchEvent(new Event('focus')); }).catch(() => {}); await w(1500);
    assert.ok(/23\. Dezember/.test(await s.textContent('#date')), 'Startseite');

    // 7. Tippen und sofort beenden
    p = await L.seite('tagebuch');
    await p.evaluate(() => { const e = document.getElementById('plus'); e.value = 'Und gleich beendet'; e.dispatchEvent(new Event('input', { bubbles: true })); });
    await L.app.evaluate(({ app }) => { setImmediate(() => app.quit()); }).catch(() => {}); await new Promise(r => { if (L.app.process().exitCode !== null) r(); else { L.app.process().once('exit', r); setTimeout(r, 10000); } });
    const fehler1 = L.fehler; L = await start(home, '2026-12-23T08:10:00');
    p = await L.seite('tagebuch'); assert.strictEqual(await p.evaluate(() => document.getElementById('plus').value), 'Und gleich beendet', 'nach dem Beenden');

    // 8. Jede Seite öffnet ohne Fehler im Programm
    for (const n of ['neuigkeiten', 'verstehen', 'routinen', 'begleiten', 'einstellungen', 'status', 'patron', 'gebete', 'sicherung', 'abgleich', 'profil', 'werkzeuge', 'heute', 'programm', 'statistik', 'mail', 'wetter', 'tagesablauf', 'passwoerter',
      'haushalt', 'anlaufstellen', 'beichte', 'kurs', 'timer', 'rechner', 'qr', 'uebersetzer', 'dokumente', 'dateitresor', 'nachschlagen', 'darstellung', 'sprachassistent', 'rueckmeldung', 'settings', 'bibel', 'verlauf', 'hilfe', 'datenschutz', 'lizenzen']) await L.seite(n);
    assert.deepStrictEqual([...fehler1, ...L.fehler], [], 'Fehler auf Lumen-Seiten');
    console.log('ok: tippen und weitergehen, über Nacht offen, neuer Kontakt, alle Seiten ohne Fehler');
  } finally { await L.app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
