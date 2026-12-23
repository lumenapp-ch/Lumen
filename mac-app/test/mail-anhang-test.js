// Mail: Anhänge zeigen, prüfen, sperren und sichern; Allen antworten, Kopie, Weiterleiten, «Anhang vergessen?».
// Unter Linux: xvfb-run -a node test/mail-anhang-test.js  (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const anh = require('../lib/mail-anhang'), mail = require('../lib/mail-bundle');
const w = ms => new Promise(r => setTimeout(r, ms));

// Regeln ohne App
for (const n of ['rechnung.exe', 'Rechnung.pdf.js', 'foto.jpg.lnk', 'x.DMG', 'a.command', 'b.hta', 'c.exe. ', 'rechnung\u202Efdp.exe']) assert.strictEqual(anh.art(n), 'programm', n);
for (const [n, a] of [['Offerte.pdf', 'seite'], ['Velo.JPG', 'bild'], ['notiz.txt', 'seite'], ['Liste.xlsx', 'datei'], ['ohne-endung', 'datei']]) assert.strictEqual(anh.art(n), a, n);
assert.strictEqual(anh.art('foto', 'image/png'), 'bild');
assert.strictEqual(anh.name('../../etc/passwd'), '_.._etc_passwd'); assert.ok(!/[\u202e\/]/.test(anh.name('a\u202e/b')));
assert.ok(anh.name('x'.repeat(300) + '.pdf').length <= 120 && anh.name('x'.repeat(300) + '.pdf').endsWith('.pdf'));

const BILD = fs.readFileSync(path.join(__dirname, '..', 'ui', 'bilder', 'wald-fruehlingsweg-klein.jpg'));
(async () => {
  // Entwurf hin und zurück: Kopie, Blindkopie und Datei bleiben
  const konto = { id: 't', user: 'lukas@example.ch', name: 'Lukas' };
  const roh = await mail.rohNachricht(konto, { to: 'a@example.ch', cc: 'b@example.ch', bcc: 'geheim@example.ch', subject: 'Entwurf', text: 'Hallo', anhaenge: [{ name: 'Zürich.pdf', content: Buffer.from('%PDF-1.4') }] });
  const zurueck = await mail.ausQuelle(konto, 'E', 1, roh);
  assert.deepStrictEqual([zurueck.ccListe[0].a, zurueck.bccListe[0].a, zurueck.anhaenge[0].name], ['b@example.ch', 'geheim@example.ch', 'Zürich.pdf']);

  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-mail-app-')), dir = path.join(home, '.config', 'Lumen'), dl = path.join(home, 'Downloads');
  fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(dl); fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  const env = { ...process.env, HOME: home, LUMEN_TEST: '1', LUMEN_ROH: '' }; delete env.XDG_CONFIG_HOME;
  // Eine Mail an zwei Leute mit Kopie und vier Anhängen, dazu ein eingebettetes Bild
  const quelle = await mail.rohNachricht({ user: 'velo@example.ch', name: 'Velo Berger' }, { to: 'Lukas <lukas@example.ch>, "Meier, Paul" <paul@example.ch>', cc: 'Anna Keller <anna@example.ch>', subject: 'Offerte für das Velo', text: 'Guten Tag\n\nIm Anhang die Offerte.',
    anhaenge: [{ name: 'Offerte.pdf', type: 'application/pdf', content: Buffer.from('%PDF-1.4\n%%EOF') }, { name: 'Velo.jpg', type: 'image/jpeg', content: BILD }, { name: 'rechnung.exe', content: Buffer.from('MZ') }, { name: 'Preise.csv', type: 'text/csv', content: Buffer.from('a;b') }] });
  fs.writeFileSync(path.join(home, 'mail.eml'), quelle); fs.writeFileSync(path.join(home, 'dazu.txt'), 'Unterschrift');
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env });
  app.context().setDefaultTimeout(15000);
  const seite = async re => { for (let i = 0; i < 60; i++) { const p = app.windows().find(x => !x.isClosed() && re.test(x.url())); if (p) return p; await w(200); } throw new Error('Seite fehlt: ' + re); };
  const foto = async (p, name) => { if (process.env.BILDER) await p.screenshot({ path: path.join(process.env.BILDER, name + '.png') }); };
  try {
    const b = await seite(/browser\.html/); await w(1500);
    await app.evaluate(({ dialog, safeStorage, app: a }, home) => {
      safeStorage.encryptString = t => Buffer.from(t); safeStorage.decryptString = t => String(t); // unter Linux gibt es keinen Schlüsselbund
      a.setPath('downloads', home + '/Downloads');
      const roh = process.getBuiltinModule('fs').readFileSync(home + '/mail.eml');
      global.__gesendet = [];
      const T = global.__lumenTest, k = { id: 'k1', user: 'lukas@example.ch', name: 'Lukas', titel: 'Privat', farbe: '#3f6690' };
      const echt = T.mailErsatz(k, {}); const holen = (kk, o, uid) => echt.ausQuelle(kk, o, uid, roh);
      T.mailErsatz(k, { ordnerFuer: async () => 'INBOX', eigeneOrdner: async () => [], ungelesen: async () => ({ total: 0, list: [] }), list: async () => [{ uid: 7, subject: 'Offerte für das Velo', from: { name: 'Velo Berger', address: 'velo@example.ch' }, to: 'lukas@example.ch', date: new Date(), seen: true, vorschau: 'Guten Tag' }], get: holen,
        send: async (kk, m) => { global.__gesendet.push({ to: m.to, cc: m.cc, bcc: m.bcc, text: m.text, namen: m.anhaenge.map(x => x.name) }); } });
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [home + '/dazu.txt'] });
    }, home);
    await b.evaluate(() => window.lumen.ui('openMail')); const m = await seite(/mail\.html/);
    await m.click('.m[data-i="0"]'); await m.waitForSelector('.anh');
    // Programm ist gesperrt, das Bild erst nach der Prüfung zu öffnen
    await m.waitForFunction(() => /geprüft/.test(document.querySelector('.anh .z:nth-child(2)').innerText) && document.querySelector('.anh .z:nth-child(2) button'), null, { timeout: 40000 });
    const zeilen = await m.$$eval('.anh .z', l => l.map(x => x.innerText.replace(/\s+/g, ' ')));
    assert.match(zeilen[0], /Offerte\.pdf .*Öffnen Speichern/); assert.match(zeilen[2], /rechnung\.exe Programme öffnet Lumen nicht aus Mails\. Gesperrt/); assert.match(zeilen[3], /Preise\.csv .*Speichern/); assert.ok(!/Öffnen/.test(zeilen[3]));
    await foto(m, 'mail-anhaenge');
    for (const c of ['anhangSichern', 'anhangOeffnen']) assert.strictEqual((await m.evaluate(c => window.lumen.mail(c, { konto: 'k1', ordner: 'INBOX', uid: 7, i: 2 }), c)).ok, false, 'Programm auch auf direktem Weg gesperrt');
    await m.click('.anh .z:nth-child(2) button >> text=Öffnen'); await m.waitForSelector('.bildgross img'); assert.ok(await m.$eval('.bildgross img', i => i.decode().then(() => i.naturalWidth > 50))); await m.keyboard.press('Escape');
    await m.click('.anh .z:nth-child(4) button'); await m.waitForFunction(() => /Liegt in deinen Downloads/.test(document.querySelector('.anh .z:nth-child(4)').innerText)); assert.deepStrictEqual(fs.readdirSync(dl), ['Preise.csv']);
    // Allen antworten: Absender und die übrigen, ohne die eigene Adresse
    await m.click('#rAlle'); assert.strictEqual(await m.inputValue('#cTo'), 'velo@example.ch'); assert.strictEqual(await m.inputValue('#cCc'), '"Meier, Paul" <paul@example.ch>, "Anna Keller" <anna@example.ch>');
    await m.evaluate(() => { document.getElementById('cText').value = 'Danke, das passt.' + document.getElementById('cText').value; }); assert.strictEqual(await m.evaluate(() => anhangVergessen()), false, 'das Zitat zählt nicht');
    for (const [t, soll] of [['Die Unterschrift findest du im Anhang.', true], ['See the attached file', true], ['Voir pièce jointe', true], ['In allegato trovi', true], ['Er hat einen Anhänger am Auto', false], ['Ich bin ihr sehr zugetan', false]]) assert.strictEqual(await m.evaluate(t => { document.getElementById('cText').value = t; return anhangVergessen(); }, t), soll, t);
    await m.fill('#cText', 'Danke, das passt. Die Unterschrift findest du im Anhang.'); await m.click('#cSend'); assert.strictEqual(await m.isVisible('#cVerg'), true); await foto(m, 'mail-vergessen');
    assert.strictEqual(await app.evaluate(() => global.__gesendet.length), 0); await m.click('#cVergA'); await m.waitForSelector('#cAnh .z'); await m.click('#cSend'); await m.waitForSelector('#compose', { state: 'hidden' });
    // Weiterleiten nimmt die Anhänge mit, das Programm nicht
    await m.click('#rWei'); await m.waitForFunction(() => document.querySelectorAll('#cAnh .z').length === 3); assert.match(await m.innerText('#cErr'), /Gesperrte Anhänge/); await m.click('#cSend'); assert.match(await m.innerText('#cErr'), /Adresse/);
    await m.fill('#cTo', 'anna@example.ch'); await m.click('#cSend'); await m.waitForSelector('#compose', { state: 'hidden' });
    const g = await app.evaluate(() => global.__gesendet);
    assert.deepStrictEqual(g[0].namen, ['dazu.txt']); assert.match(g[0].cc, /paul@example\.ch/); assert.deepStrictEqual(g[1].namen, ['Offerte.pdf', 'Velo.jpg', 'Preise.csv']);
    console.log('mail-anhang-test: ok');
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
