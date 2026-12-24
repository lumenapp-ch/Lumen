// Android ohne Handy prüfen: node test/android-test.js  (den Rest prüft android.yml im Emulator)
// Datum und Zahlen ohne ICU, Dateinamen von Downloads, ZIP lesen, Update-Manifest, Texte in vier Sprachen,
// Schutz einrichten und aufheben.
const { spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const A = path.join(__dirname, '..', '..', 'android-app');
let gut = 0, schlecht = 0;
const pruefe = (name, ist, soll = true) => { if (JSON.stringify(ist) === JSON.stringify(soll)) gut++; else { schlecht++; console.log('✗ ' + name + '\n    ist:  ' + JSON.stringify(ist) + '\n    soll: ' + JSON.stringify(soll)); } };
const nb = s => String(s).replace(/[\u00a0\u202f]/g, ' ');

// ---- Datum und Zahlen: gleich wie Node mit Sprachdaten ----
const D = require(path.join(A, 'node', 'datum.js'));
const FORMEN = [{ day: 'numeric', month: 'long' }, { weekday: 'long', day: 'numeric', month: 'long' }, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, { day: 'numeric', month: 'long', year: 'numeric' }, { weekday: 'long' }, { month: 'long' }, undefined];
for (const loc of ['de-CH', 'fr-CH', 'it-CH', 'en-GB']) for (const o of FORMEN) for (let m = 0; m < 12; m++) {
  const d = new Date(2026, m, 1 + m * 2, 7, 5);
  pruefe(`Datum ${loc} ${JSON.stringify(o)} Monat ${m + 1}`, D.datum(d, loc, o), nb(d.toLocaleDateString(loc, o)));
}
pruefe('Datum sv-SE', D.datum(new Date(2026, 2, 1), 'sv-SE'), '2026-03-01');
pruefe('Uhrzeit', D.zeit(new Date(2026, 2, 1, 7, 5)), '07:05');
for (const n of [0, 5, 1234.5, 1234567.891, -4321.05, 999.999]) for (const o of [undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }]) pruefe('Zahl ' + n + ' ' + !!o, D.zahl(n, o), n.toLocaleString('de-CH', o));

// ---- Downloads: Dateiname; eine App bleibt eine App ----
const { dateiname } = require(path.join(A, 'node', 'downloads.js'));
pruefe('Name aus Content-Disposition', dateiname('attachment; filename="Bericht 1.pdf"', 'https://x.ch/a', 'application/pdf'), 'Bericht 1.pdf');
pruefe('Name mit Umlaut', dateiname("attachment; filename=x.pdf; filename*=UTF-8''%C3%9Cbersicht.pdf", 'https://x.ch/a', 'application/pdf'), 'Übersicht.pdf');
pruefe('Name aus der Adresse', dateiname('', 'https://x.ch/bild%201.jpg?x=1', 'image/jpeg'), 'bild 1.jpg');
pruefe('Name ohne Endung', dateiname('', 'https://x.ch/laden', 'application/pdf'), 'laden.pdf');
pruefe('kein Pfad im Namen', dateiname('attachment; filename="../../schutz/pin.json"', 'https://x.ch/', ''), '_.._schutz_pin.json');
pruefe('App als Bild getarnt', dateiname('attachment; filename="bild.jpg"', 'https://x.ch/', 'application/vnd.android.package-archive'), 'bild.jpg.apk');
pruefe('ohne alles', dateiname('', 'data:image/png;base64,AA', 'image/png'), 'Download.png');

// ---- ZIP ohne fremdes Programm lesen ----
const zip = require('../lib/android/zip');
const zipFertig = (async () => {
  const teile = [], verz = []; let pos = 0;
  for (const [name, inhalt] of [['a/Gemälde.txt', 'Hallo'], ['b.txt', 'x'.repeat(5000)]]) {
    const n = Buffer.from(name), roh = Buffer.from(inhalt), z = zlib.deflateRawSync(roh);
    const kopf = Buffer.alloc(30); kopf.writeUInt32LE(0x04034b50, 0); kopf.writeUInt16LE(20, 4); kopf.writeUInt16LE(0x800, 6); kopf.writeUInt16LE(8, 8); kopf.writeUInt32LE(z.length, 18); kopf.writeUInt32LE(roh.length, 22); kopf.writeUInt16LE(n.length, 26);
    const e = Buffer.alloc(46); e.writeUInt32LE(0x02014b50, 0); e.writeUInt16LE(20, 6); e.writeUInt16LE(0x800, 8); e.writeUInt16LE(8, 10); e.writeUInt32LE(z.length, 20); e.writeUInt32LE(roh.length, 24); e.writeUInt16LE(n.length, 28); e.writeUInt32LE(pos, 42);
    teile.push(kopf, n, z); verz.push(e, n); pos += 30 + n.length + z.length;
  }
  const v = Buffer.concat(verz), ende = Buffer.alloc(22); ende.writeUInt32LE(0x06054b50, 0); ende.writeUInt16LE(2, 8); ende.writeUInt16LE(2, 10); ende.writeUInt32LE(v.length, 12); ende.writeUInt32LE(pos, 16);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-zip-')), 'x.zip'); fs.writeFileSync(f, Buffer.concat([...teile, v, ende]));
  pruefe('ZIP-Inhalt', String(await zip.liste(f)).trim().split('\n'), ['a/Gemälde.txt', 'b.txt']);
  pruefe('ZIP-Eintrag', String(await zip.eintrag(f, 'a/Gemälde.txt')), 'Hallo');
  fs.writeFileSync(f, 'kein zip'); pruefe('kein ZIP', await zip.liste(f), null);
  fs.rmSync(path.dirname(f), { recursive: true });
})();

// ---- Update: ein Mac- oder Windows-Manifest gilt nie für Android und umgekehrt ----
const upd = require('../lib/updater');
const m = { version: '9.0.0', build: 90000, android: { sha256: 'a' }, win: { sha256: 'a' } };
pruefe('Signaturtext Android eigen', new Set([upd.signedTextAndroid(m), upd.signedTextWin(m)]).size, 2);
pruefe('Baunummer Android eigen', new Set([upd.signedText2Android(m), upd.signedText2Win(m)]).size, 2);
pruefe('falsche Signatur abgelehnt', upd.verifyManifest({ ...m, signature: 'AAAA' }, 'android'), false);
pruefe('falsche Baunummer-Signatur gilt nicht', upd.verifyBuild({ ...m, signature2: 'AAAA' }, 'android'), false);

// ---- Texte: jeder Android-Text in vier Sprachen, keine Mac-Wörter übrig ----
const texte = require('../lib/android/texte.json');
const W = Object.fromEntries(['en', 'fr', 'it'].map(l => [l, JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'i18n', l + '.json'), 'utf8'))]));
for (const [k, v] of Object.entries(texte)) for (const l of ['en', 'fr', 'it']) pruefe(`texte.json ${l}: ${k.slice(0, 50)}`, !!v[l]);
// Fassung aus Google Play: alle Sätze in vier Sprachen, keiner verspricht dort einen Löschschutz oder nennt die Website
const play = require('../lib/android/texte-play.json');
for (const [k, v] of Object.entries(play)) {
  pruefe('texte-play.json: Text gibt es in Lumen: ' + k.slice(0, 50), k in W.en || k in texte);
  for (const l of ['de', 'en', 'fr', 'it']) pruefe(`texte-play.json ${l}: ${k.slice(0, 50)}`, !!v[l] && !/löschschutz|lösch|entfern|delet|remov|supprim|elimin|rimuov|apk/i.test(v[l]));
}
{
  const M = require('../lib/meldung'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-play-')), raus = [];
  const m = M.create({ dir, nurSelbst: true, ohneLuecken: true, senden: async () => ({ status: 0 }) });
  m.zustand.abos.push({ id: 'a' });
  for (const t of Object.keys(M.PAUSE)) if (m.melden(t)) raus.push(t);
  pruefe('Google Play: Meldungen nur, wenn die Person sie selbst auslöst', raus.sort(), ['anfrage', 'antwort', 'hilfe', 'test', 'verbunden']);
  fs.rmSync(dir, { recursive: true, force: true });
}
const js = fs.readFileSync(path.join(A, 'web', 'android.js'), 'utf8');
const genannt = new Set([...js.matchAll(/T\('([^']+)'\)/g)].map(x => x[1]));
for (const x of js.matchAll(/^\s*\['(?:waechter|admin|filter|akku|standard)', (.*)\],?$/gm)) for (const y of x[1].matchAll(/'([^']+)'/g)) genannt.add(y[1]);
for (const x of js.matchAll(/\['\w+', '([^']+)', I\.\w+\]/g)) genannt.add(x[1]);
pruefe('Texte in android.js gefunden', genannt.size > 30);
for (const k of genannt) for (const l of ['en', 'fr', 'it']) pruefe(`android.js ${l}: ${k.slice(0, 60)}`, !!((texte[k] && texte[k][l]) || W[l][k]));
const an = require('../lib/android/texte'), alle = Object.keys(W.en);
const reg = k => !an.LASSEN.test(k) && !/Apple|iCloud|FileVault|Administrator|Bildschirmzeit|Finder|Schlüsselbund|Drucken|Hey Lumen/.test(k);
for (const l of ['de', 'en', 'fr', 'it']) {
  const t = an.anpassen(l === 'de' ? {} : W[l], l, alle);
  pruefe(`Mac-Wörter (${l})`, alle.filter(reg).filter(k => /\bMacs?\b|Touch ID|macOS|\([⌘⌥⇧]/.test(t[k] || (l === 'de' ? k : ''))).slice(0, 5), []);
}

// ---- Geschützter Modus: einrichten, Passwort nur in pin.json, Antrag, aufheben (eigener Prozess als Android) ----
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-android-'));
const r = spawnSync(process.execPath, ['-e', `
  Object.defineProperty(process, 'platform', { value: 'android' });
  const fs = require('fs'), path = require('path'), S = require('./lib/settings'), { create } = require('./lib/schutz');
  (async () => {
    const aus = {}; S.init(process.env.LUMEN_USERDATA); fs.mkdirSync(process.env.LUMEN_USERDATA, { recursive: true });
    await S.save(S.withPin({ ...S.load(), setupDone: true, blockedApps: ['YouTube'] }, 'drei lange wörter'));
    aus.vorher = S.isProtected(); await S.protect(S.load()); aus.nachher = S.isProtected() && S.daemonInstalled();
    aus.pinWeg = S.load().pinHash; aus.apps = S.load().blockedApps;
    let jetzt = Date.now(), entfernt = 0;
    const w = create({ dir: S.SYSTEM_DIR, root: false, win: false, now: () => jetzt, entfernen: () => { entfernt++; return S.unprotect(); } });
    w.setupInbox(); const uhr = setInterval(() => w.inbox(), 50);
    aus.falsch = await S.checkPinAsync(S.load(), 'falsch'); aus.richtig = await S.checkPinAsync(S.load(), 'drei lange wörter');
    await S.saveRemoteKey('00112233445566778899aabbccddeeff00112233');
    const auftrag = async j => { fs.writeFileSync(path.join(w.INBOX, Date.now() + '-x.json'), JSON.stringify(j)); await new Promise(r => setTimeout(r, 200)); };
    await auftrag({ cmd: 'start' }); aus.antrag = w.state().status;
    await auftrag({ cmd: 'senden' }); aus.zuFrueh = w.state().status;
    jetzt += 24 * 3600000 + 1000; await auftrag({ cmd: 'senden' }); aus.gesendet = w.state().status;
    await auftrag({ cmd: 'code', code: '000000' }); aus.falscherCode = w.state().antwort.ergebnis + entfernt;
    const totp = require('./lib/totp'); await auftrag({ cmd: 'code', code: totp.code(Buffer.from('00112233445566778899aabbccddeeff00112233', 'hex'), totp.windowNow(jetzt)) });
    clearInterval(uhr); aus.entfernt = entfernt; aus.danach = [S.isProtected(), S.load().pinHash, S.load().blockedApps];
    console.log(JSON.stringify(aus)); process.exit(0);
  })();`], { cwd: path.join(__dirname, '..'), encoding: 'utf8', env: { ...process.env, LUMEN_ANDROID: '1', LUMEN_USERDATA: path.join(ordner, 'files', 'lumen') } });
let aus = {}; try { aus = JSON.parse(r.stdout.trim().split('\n').pop()); } catch { console.log(r.stderr); }
pruefe('Schutz', aus, { vorher: false, nachher: true, pinWeg: 'waechter', apps: ['YouTube'], falsch: false, richtig: true, antrag: 'wartet', zuFrueh: 'wartet', gesendet: 'gesendet', falscherCode: 'falsch0', entfernt: 1, danach: [false, null, ['YouTube']] });
fs.rmSync(ordner, { recursive: true, force: true });

// Die Brücke schickt zuerst das Geheimwort, auch wenn main.js schon beim Laden etwas meldet (sonst trennt Android, und Lumen schliesst sich gleich nach dem Start)
const bruecke = new Promise(fertig => {
  const srv = require('net').createServer(s => { let t = ''; s.on('data', d => { t += d; if (t.split('\n').length > 3) { srv.close(); fertig(t.trim().split('\n').map(z => JSON.parse(z).t)); } }); s.on('error', () => {}); });
  srv.listen(0, '127.0.0.1', () => require('child_process').spawn(process.execPath, ['-e', `const b=require(${JSON.stringify(path.join(__dirname, '..', '..', 'android-app', 'node', 'bridge.js'))});b.post({t:'vorher'});b.verbinden(${srv.address().port},'wort');b.post({t:'gleich'});setTimeout(()=>process.exit(0),3000)`]));
}).then(l => pruefe('Brücke: Geheimwort zuerst', l, ['hello', 'vorher', 'gleich']));

// Absender einer Meldung ist genau das Fenster, das main.js kennt («e.sender === fenster.webContents»)
{
  const r = spawnSync(process.execPath, ['-e', `const E=require(${JSON.stringify(path.join(A, 'node', 'electron-android.js'))});const w=new E.BrowserWindow({});console.log(E.__intern.ereignisObjekt(E.__intern.wcById(w.webContents.id)).sender===w.webContents);process.exit(0)`], { encoding: 'utf8', env: { ...process.env, LUMEN_ANDROID: '1', LUMEN_USERDATA: os.tmpdir() } });
  pruefe('Absender ist das Fenster', r.stdout.trim().split('\n').pop() || r.stderr, 'true');
}

// Eingebettete Rahmen behalten ihre eigene Herkunft (sonst bekäme fremde Werbung die Passwörter der Hauptseite)
{
  const r = spawnSync(process.execPath, ['-e', `const E=require(${JSON.stringify(path.join(A, 'node', 'electron-android.js'))});const w=new E.BrowserWindow({}).webContents;w._st.url=w.mainFrame.url='https://bank.example/';const o=E.__intern.ereignisObjekt;console.log(o(w,{},'').senderFrame===w.mainFrame,o(w,{},'').senderFrame.url,o(w,{},'https://werbung.example/').senderFrame.url,o(w).senderFrame===w.mainFrame);process.exit(0)`], { encoding: 'utf8', env: { ...process.env, LUMEN_ANDROID: '1', LUMEN_USERDATA: os.tmpdir() } });
  pruefe('Herkunft eingebetteter Rahmen', r.stdout.trim().split('\n').pop() || r.stderr, 'true https://bank.example/ https://werbung.example/ false');
  const { angedeutet } = require('../lib/passwoerter');
  pruefe('Benutzername angedeutet', ['lukas@example.com', 'a@b.ch', 'lukas', ''].map(angedeutet), ['lu…@example.com', 'a…@b.ch', 'lu…', '']);
}

// Die Kennzeichen auf <html> dürfen in keiner Lumen-Seite schon etwas anderes heissen («play» machte die Gebete-Seite 46 Pixel breit)
{
  const kt = fs.readFileSync(path.join(A, 'app/src/main/java/ch/lumenapp/lumen/Fenster.kt'), 'utf8'), ui = path.join(__dirname, '..', 'ui');
  const klassen = [...new Set([...kt.matchAll(/<html class=\\"([^"\\]+)/g)].flatMap(m => m[1].split(' ')))];
  const css = fs.readdirSync(ui).filter(f => /\.(html|css)$/.test(f)).map(f => [f, fs.readFileSync(path.join(ui, f), 'utf8')]);
  pruefe('Kennzeichen auf <html> gefunden', klassen, ['android', 'aus-play']);
  for (const k of klassen) pruefe('Kennzeichen «' + k + '» gehört nur Android', css.filter(([, t]) => new RegExp('(^|[\\s,}>])\\.' + k + '(?![\\w-])', 'm').test(t)).map(x => x[0]), []);
}

{ // Schutzregeln der Lumen-Seiten: Nur dieselben Seiten wie am Mac dürfen an den Formular-Dienst senden (lumenCsp in main.js und Fenster.kt)
  const lies = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
  const zeile = t => t.split('\n').find(z => z.includes("https://api.web3forms.com") && /seite/.test(z)) || '';
  const seiten = z => (z.match(/[a-z]+\.html/g) || []).sort();
  pruefe('Senden an den Formular-Dienst wie am Mac', seiten(zeile(lies('..', 'android-app/app/src/main/java/ch/lumenapp/lumen/Fenster.kt'))), seiten(zeile(lies('main.js'))));
  pruefe('Lumen meldet den Wächter nie selbst ab (Android schaltet ihn sonst ganz aus)', /setComponentEnabledSetting/.test(lies('..', 'android-app/app/src/main/java/ch/lumenapp/lumen/Pflege.kt')), false);
}

Promise.all([zipFertig, bruecke]).then(() => {
console.log(schlecht ? `${schlecht} Fehler, ${gut} gut` : `Android: alle ${gut} Prüfungen gut`);
process.exit(schlecht ? 1 : 0);
});
