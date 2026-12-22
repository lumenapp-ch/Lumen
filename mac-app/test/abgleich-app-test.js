// Abgleich in der echten App: ein Knopf zeigt den QR-Code, Ersatz-Code, zweiter Computer, Neu anfangen. Unter Linux: xvfb-run -a node test/abgleich-app-test.js [Bilderordner] [Sprache] [Thema]
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const ab = require('../lib/abgleich');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), BILDER = process.argv[2], SPRACHE = process.argv[3] || 'de', THEMA = process.argv[4] || 'creme';
const WOLKE = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-wolke-')), ORDNER = path.join(WOLKE, 'Lumen', 'Abgleich'), S = 'app/abgleich.html';
const tresor = () => JSON.parse(fs.readFileSync(path.join(ORDNER, 'tresor.json'), 'utf8'));
async function geraet(name, notiz) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-ab-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  const icloud = path.join(home, process.platform === 'win32' ? 'iCloudDrive' : 'Library/Mobile Documents/com~apple~CloudDocs'); fs.mkdirSync(path.dirname(icloud), { recursive: true }); fs.symlinkSync(WOLKE, icloud);
  const schreib = (n, x) => fs.writeFileSync(path.join(ud, n), JSON.stringify(x));
  schreib('settings.json', { setupDone: true }); schreib('werkzeuge.json', { leisteGefragt: true }); schreib('einfuehrung.json', {});
  schreib('darstellung.json', { name: 'Lukas', sprache: SPRACHE, thema: THEMA, anim: false }); schreib('aufgaben.json', notiz);
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1:9'], env: { ...process.env, TZ: 'Europe/Zurich', HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  // Testrechner ohne Schlüsselbund und Touch ID: Ersatz einsetzen, Rückfragen zählen und bestätigen
  await app.evaluate(({ safeStorage, dialog }) => {
    safeStorage.isEncryptionAvailable = () => true; safeStorage.encryptString = t => Buffer.from('v:' + t); safeStorage.decryptString = b => { const t = Buffer.from(b).toString(); if (!t.startsWith('v:')) throw new Error('nicht verschlüsselt'); return t.slice(2); };
    global.__fragen = []; global.__antwort = 0; dialog.showMessageBox = async (...a) => { global.__fragen.push(a[a.length - 1].message); return { response: global.__antwort }; };
  });
  const js = async (code, teil = S) => { for (let i = 0; i < 60; i++) { const r = await app.evaluate(async ({ webContents }, [t, c]) => { const x = webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop(); return x ? { r: await x.executeJavaScript(c) } : null; }, [teil, code]).catch(() => null); if (r) return r.r; await w(150); } throw new Error(name + ': Seite fehlt: ' + teil); };
  const bis = async (code, was) => { for (let i = 0; i < 60; i++) { if (await js(code).catch(() => false)) return; await w(150); } throw new Error(name + ': nicht eingetroffen: ' + was + ' / ' + await js('document.body.innerText')); };
  const bild = async n => { if (!BILDER) return; await w(700); const b = await app.evaluate(async ({ webContents }, t) => { const x = webContents.getAllWebContents().filter(z => z.getURL().includes(t)).pop(); await x.capturePage(); await new Promise(r => setTimeout(r, 400)); return (await x.capturePage()).toJPEG(92).toString('base64'); }, S); fs.writeFileSync(path.join(BILDER, n + '.jpg'), Buffer.from(b, 'base64')); };
  const klick = id => js(`document.getElementById('${id}').click()`), sicht = id => `document.getElementById('${id}').offsetParent !== null`;
  const fragen = () => app.evaluate(() => global.__fragen.splice(0).length), antwort = n => app.evaluate((e, x) => { global.__antwort = x; }, n);
  await w(4000); await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1100, 860));
  await js(`lumenStart.seite('abgleich')`, 'app/start.html'); await bis('typeof st === "object" && !!st', 'Seite');
  await fragen();
  return { app, js, bis, bild, klick, sicht, fragen, antwort, ud };
}
(async () => {
  const [a, b] = await Promise.all([geraet('A', { liste: [{ id: 'a1', t: 'Von A' }] }), geraet('B', { liste: [{ id: 'b1', t: 'Von B' }] })]);
  try {
    await a.bis(a.sicht('verbinden'), 'ein Knopf'); assert.ok(!(await a.js('document.querySelector("input[type=password]").offsetParent !== null')), 'kein Satz verlangt'); await a.bild('1-ein-knopf');
    // Nicht bestätigt: nichts eingeschaltet, nichts in iCloud
    await a.antwort(1); await a.klick('verbinden'); await a.bis('document.getElementById("m1").textContent && !document.getElementById("verbinden").disabled', 'Hinweis'); assert.ok(!fs.existsSync(path.join(ORDNER, 'tresor.json')));
    await a.antwort(0); await a.fragen();
    await a.klick('verbinden'); await a.bis(a.sicht('qrCanvas') + ' && !!qr', 'QR-Code'); assert.strictEqual(await a.fragen(), 1, 'nur einmal bestätigen'); await a.bild('2-qr-code');
    // Das iPhone scannt: gleiche Rechnung wie in Abgleich.swift
    const code = ab.kopplungLesen(await a.js('qr.text')), k = path.join(ORDNER, ab.koppelnName(code.kid)), key = ab.kopplungOeffnen(code, JSON.parse(fs.readFileSync(k, 'utf8')));
    fs.unlinkSync(k); await a.bis('!qr && ' + a.sicht('anSicht') + ' && document.getElementById("m7").textContent', 'verbunden'); await a.bild('3-verbunden');
    // Ersatz-Code: auf dem iPhone derselbe
    await a.klick('codeZeigen'); await a.bis(a.sicht('codeText'), 'Ersatz-Code'); const ec = await a.js('document.getElementById("codeText").textContent'); await a.bild('4-ersatz-code');
    assert.strictEqual(ab.codeLesen(key, tresor()), ec); await a.klick('kopieren'); await a.bis('document.getElementById("m5").textContent', 'kopiert');
    assert.strictEqual(await a.app.evaluate(({ clipboard }) => clipboard.readText()), ec);
    await a.klick('codeZu'); assert.strictEqual(await a.js('document.getElementById("codeText").textContent'), '', 'nach «Fertig» nicht mehr auf der Seite');
    assert.ok(!fs.readFileSync(path.join(a.ud, 'abgleich-geraete.json'), 'utf8').includes(ec), 'lokal nicht im Klartext');
    // Zweiter Computer: merkt selbst, dass es schon einen Abgleich gibt
    await b.js('laden()'); await b.bis(b.sicht('codeFeld'), 'Feld für den Code'); await b.bild('5-zweiter-computer');
    const ein = c => b.js(`document.getElementById('codeFeld').value = ${JSON.stringify(c)}; document.getElementById('codeGo').click()`);
    await ein('AAAA-AAAA-AAAA-AAAA-AAAA-AAAA'); await b.bis('document.getElementById("m4").classList.contains("bad")', 'falscher Code'); assert.ok(!(await b.js('st.an')));
    await ein(ec.toLowerCase().replace(/-/g, ' ')); await b.bis('st.an && ' + b.sicht('anSicht'), 'B verbunden');
    await a.klick('jetzt'); await a.bis('!/…/.test(document.getElementById("m7").textContent)', 'A abgeglichen');
    for (const g of [a, b]) { const t = fs.readFileSync(path.join(g.ud, 'aufgaben.json'), 'utf8'); assert.ok(t.includes('a1') && t.includes('b1'), 'Aufgaben auf beiden: ' + t); }
    // B ist verbunden und kann denselben Code zeigen und erneuern; der alte gilt danach nicht mehr
    await b.klick('codeZeigen'); await b.bis(b.sicht('codeText'), 'Code auf B'); assert.strictEqual(await b.js('document.getElementById("codeText").textContent'), ec); await b.klick('codeZu');
    // Früher selbst gewählter Satz: nicht zeigbar, dafür ein neuer Code; A bleibt verbunden
    fs.writeFileSync(path.join(ORDNER, 'tresor.json'), JSON.stringify(ab.tresorVerpacken(key, tresor().id, 'vier wörter nur für mich')));
    await a.klick('codeZeigen'); await a.bis(a.sicht('codeNeu'), 'neuen Code anbieten'); await a.bild('6-frueherer-satz'); await a.klick('codeNeu'); await a.bis(a.sicht('codeText'), 'neuer Code');
    const neu = await a.js('document.getElementById("codeText").textContent'); assert.notStrictEqual(neu, ec); assert.deepStrictEqual(ab.tresorOeffnen(tresor(), neu), key); assert.throws(() => ab.tresorOeffnen(tresor(), ec)); await a.klick('codeZu');
    await b.klick('jetzt'); await b.bis('!st.fehler && !/…/.test(document.getElementById("m7").textContent)', 'B gleicht weiter ab');
    await a.js('document.getElementById("zBereiche").open = true'); await a.bild('7-was-abgeglichen-wird');
    // Code verloren: B nur hier ausschalten, dann neu anfangen. Nichts wird gelöscht, B behält seine Daten
    await b.klick('aus'); await b.bis('!st.an && ' + b.sicht('zVerloren'), 'B aus'); await b.js('document.getElementById("zVerloren").open = true'); await b.bild('8-code-verloren');
    const altId = tresor().id; await b.klick('neuAnfangen'); await b.bis(b.sicht('verbinden'), 'wieder ein Knopf');
    const alt = fs.readdirSync(ORDNER).filter(n => n.startsWith('Alt ')); assert.strictEqual(alt.length, 1); assert.strictEqual(JSON.parse(fs.readFileSync(path.join(ORDNER, alt[0], 'tresor.json'), 'utf8')).id, altId);
    await b.js('document.getElementById("zNeu").open = true'); await b.klick('neuGo'); await b.bis(b.sicht('codeText'), 'einschalten ohne iPhone zeigt den Code'); assert.notStrictEqual(tresor().id, altId);
    await a.klick('jetzt'); await a.bis('!st.an || !!st.fehler', 'A merkt den Neubeginn'); assert.ok(fs.readFileSync(path.join(a.ud, 'aufgaben.json'), 'utf8').includes('b1'), 'A behält seine Daten');
    console.log('abgleich-app-test: ok');
  } finally { await Promise.all([a, b].map(g => g.app.close().catch(() => {}))); }
})().catch(e => { console.error(e); process.exit(1); });
