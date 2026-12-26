const { app, BrowserWindow, WebContentsView, webContents, session, protocol, ipcMain, net, Menu, shell, dialog, clipboard, desktopCapturer, safeStorage: schluesselbundSpeicher, systemPreferences, screen } = require('electron');
const i18n = require('./lib/i18n'); // Lumen in vier Sprachen: übersetzt Menüs, Dialoge und Mitteilungen
const { Notification } = i18n.einhaengen(require('electron'));
const pwLib = require('./lib/passwoerter');
const pwDoppelt = require('./lib/passwort-doppelt');
const pkLib = require('./lib/passkeys'); // eigene Passkeys (Mac, 21.12.)
// Mac: eigener Tresor statt Schlüsselbund, damit macOS nach Updates nicht mehr nach dem Passwort fragt (siehe lib/tresor.js).
// Windows: Datenverschlüsselung von Windows (fragt nie nach).
const tresorLib = require('./lib/tresor');
let tresor = null;
const sicher = require('./lib/sicher-schreiben');
const { altesLoeschen } = require('./lib/altes-loeschen');
const safeStorage = process.platform === 'darwin'
  ? ['isEncryptionAvailable', 'encryptString', 'decryptString'].reduce((o, f) => (o[f] = (...a) => (tresor || (tresor = tresorLib.create(app.getPath('userData'), { name: app.getName(), fallback: schluesselbundSpeicher })))[f](...a), o), {})
  : schluesselbundSpeicher;
const profilLib = require('./lib/profil');
const umzugLib = require('./lib/umzug');
const tagebuchZusammen = require('./lib/tagebuch-zusammen');
const privatLib = require('./lib/privat'); // Touch ID / eigener Code für private Bereiche (1.87)
const path = require('path');
const { pathToFileURL } = require('url');
const settings = require('./lib/settings');
const plattform = require('./lib/plattform'); // Mac oder Windows: Systempfade und Schutz
const tabOrdnung = require('./lib/tab-ordnung'); // Tabs anheften und gruppieren
const lzLib = require('./lib/lesezeichen'); // Lesezeichen-Ordner, Übernahme aus anderen Browsern, Später lesen
const betrug = require('./lib/betrug'); // Warnung vor Betrugsseiten, Vergleich auf dem Gerät
const werbe = require('./lib/werbeblocker'); // Werbeblocker und Cookie-Banner (lokal)
const webappIds = new Set(); // Messenger, Karte, Zoom: ohne Werbeblocker, damit sie sicher laufen
const filter = require('./lib/filter');
const { eigeneSeite } = require('./lib/eigene-seite');
const { messengerSeite } = require('./lib/messenger-seiten');
const dienste = require('./lib/dienste'); // Schutzregeln für schwierige Dienste und eigene Web-Apps (18.12.)
const botPruefung = require('./lib/bot-pruefung'); // Menschen-Prüfungen (Cloudflare, hCaptcha …) unverändert lassen (21.12.)
const anmeldung = require('./lib/anmeldung'); // Anmelden/Konto erstellen bei Google, Apple, Microsoft, Mail-Diensten (20.12.)
// Wie ein normaler Chrome: ohne «Electron/…» und «Lumen/…», Chrome-Version gekürzt wie bei Chrome selbst (140.0.0.0).
// Google lehnt Anmelden und «Konto erstellen» in erkennbar eingebetteten Browsern ab.
const normalUA = ua => String(ua || '').replace(/ (Electron|Lumen|lumen)\/\S+/g, '').replace(/ Chrome\/(\d+)\.[\d.]+/, ' Chrome/$1.0.0.0');

// Sicherheit: Fernsteuerung/Fehlersuche von aussen (Startoptionen im Terminal) würde den Filter aushebeln
if (app.isPackaged && ['remote-debugging-port', 'remote-debugging-pipe', 'remote-allow-origins', 'inspect', 'inspect-brk', 'inspect-port', 'js-flags']
  .some(sw => app.commandLine.hasSwitch(sw)) || (app.isPackaged && process.argv.some(a => /^--(inspect|remote-debugging)/.test(a)))) {
  app.exit(0);
}

const UI = path.join(__dirname, 'ui');

// ---------- Private Bereiche (Touch ID oder eigener Code, 1.87) ----------
// Jeder Kanal einer Lumen-Seite gibt nichts heraus, solange ihr privater Bereich gesperrt ist.
// So bleibt z. B. das Tagebuch zu, auch wenn die Seite auf einem Umweg geladen würde.
let privatSt = null;
const pv = () => privatSt || (privatSt = privatLib.create(app.getPath('userData'), { nurMitCode: () => process.platform !== 'darwin' && !touchIdDa() }));
// Gesicht/Finger je Gerät: Touch ID am Mac, Windows Hello am PC, Android-Entsperrung (global.__lumenBio, von der Android-App gesetzt)
const helloWin = process.platform === 'win32' ? require('./lib/win/hello') : null;
function touchIdDa() { try { if (process.platform === 'darwin') return systemPreferences.canPromptTouchID(); if (helloWin) return helloWin.daSync(); if (global.__lumenBio) return !!global.__lumenBio.da(); } catch {} return false; }
async function bioPruefen(wofuer) { try { if (process.platform === 'darwin') { await systemPreferences.promptTouchID(i18n.t(wofuer)); return true; } if (helloWin) return await helloWin.pruefen(wofuer); if (global.__lumenBio) return !!(await global.__lumenBio.pruefen(wofuer)); } catch {} return false; }
{
  const ipcHandle = ipcMain.handle.bind(ipcMain);
  ipcMain.handle = (kanal, fn) => ipcHandle(kanal, (e, ...a) => {
    if (kanal !== 'privat') { let u = ''; try { u = e.sender.getURL() || ''; } catch {} const seite = privatLib.seiteVon(u); if (seite && pv().gesperrt(seite)) return null; }
    return fn(e, ...a);
  });
}
const DATA = path.join(__dirname, 'data');
const BLOCKED = 'lumen://app/blocked.html';
const BETRUG = 'lumen://app/betrug.html';
const betrugSeite = new Map(); // webContents-ID → { url, host } der zurückgehaltenen Seite
const START = 'lumen://app/start.html';
const BAR_HEIGHT = 112;
const SIDE_W = 60; // schmale Seitenleiste links; beim Drüberfahren klappt sie über der Seite auf (200)
let sideView = null, sideOpen = false, sideTop = false, sidePanel = false; // sidePanel: Fenster «Alle Werkzeuge» über der Seite

protocol.registerSchemesAsPrivileged([
  { scheme: 'lumen', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);
const fs = require('fs');
const os = require('os');
const { Readable } = require('stream');
const dlFiles = new Map(); // Token → Datei für die Videoprüfung

let s = null;          // aktuelle Einstellungen
let ses = null;        // Sitzung für Webseiten
let win = null;        // Browserfenster
let settingsWin = null;
let classifierWin = null;
let splash = null;      // Startbild-Ansicht beim Öffnen
let splashSchonGezeigt = false;
let overlay = null;    // null | 'sos' | 'focus'
let sosHilfe = false;  // Notfall: Anlaufstellen liegen über der Notfall-Seite, der Browser bleibt gesperrt (23.12.)
const SOS_HILFE = ['anlaufstellen', 'beichte'];
const hilfeOffen = () => overlay === 'sos' && sosHilfe && !locked && !!inner && SOS_HILFE.includes(inner.name);
let locked = null;     // null | 'quiet' | 'limit'
const tabs = [];       // { id, view }
let activeId = null;
let nextTabId = 1;
const stats = { pages: 0, images: 0 };

function publicSettings() {
  const { pinHash, pinSalt, ...rest } = s;
  return { ...rest, dienste: dienste.liste(), beliebt: dienste.BELIEBT.map(x => ({ k: x.k, name: x.name, host: new URL(x.url).hostname.replace(/^www\./, ''), gruppe: x.gruppe || '', key: dienste.schluessel(x.url) })), webApps: webAppsLaden().map(w => ({ id: w.id, name: waName(w.name), host: w.host, key: dienste.schluessel(w.url) })), remoteCodes: fs.existsSync(settings.REMOTE_KEY), hasPin: !!pinHash, protected: settings.isProtected(), daemon: settings.daemonInstalled(), platform: process.platform, stats };
}
function reloadSettings() {
  const before = JSON.stringify(s);
  s = settings.load();
  if (before !== JSON.stringify(s)) broadcast('settings-changed', publicSettings());
}

// ---------- Protokoll für die eigenen Seiten ----------
function serveUi(ses) {
  ses.protocol.handle('lumen', req => {
    const u = new URL(req.url);
    if (u.pathname.startsWith('/__dl/')) return serveDl(req, u.pathname.slice(6));
    if (u.pathname.startsWith('/__vp/')) return serveVp(req, u.pathname.slice(6));
    if (u.pathname.startsWith('/__dt/')) return serveDt(u.pathname.slice(6));
    if (u.pathname.startsWith('/__eigen/')) return serveEigen();
    if (u.pathname === '/webapps.js') return new Response(webAppsSkript(), { headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' } });
    if (u.pathname === '/sprache.js') return new Response(i18n.sprachSkript(u.search === '?roh'), { headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' } });
    const file = path.normalize(path.join(UI, decodeURIComponent(u.pathname)));
    if (!file.startsWith(UI)) return new Response('Nicht gefunden', { status: 404 });
    // Diktieren: ONNX-Laufzeit braucht die richtigen Typen für .mjs und .wasm
    const typ = { '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream' }[path.extname(file)];
    if (typ) return net.fetch(pathToFileURL(file).toString()).then(r => new Response(r.body, { status: r.status, headers: { 'Content-Type': typ } }));
    if (path.extname(file) === '.html') return seiteMitCsp(i18n.lokaleDatei(file), u.pathname);
    return net.fetch(pathToFileURL(i18n.lokaleDatei(file)).toString());
  });
}
// Sicherheit (21.12.): Jede Lumen-Seite bekommt Schutzregeln (Content-Security-Policy). Lumen-Seiten haben über window.lumen
// Zugriff auf Tagebuch, Passwörter und Mail; sollte je fremder Text als Code in eine Seite geraten (z. B. aus einer Mail
// oder einer Kontakte-Datei), läuft er so nicht: nur Skripte aus Lumen selbst, keine eingebetteten Skripte oder
// onclick-Attribute, keine Verbindungen zu fremden Diensten (ausser dem Formular der Rückmeldung, der Zwischenfrage auf der Startseite und der Rückfrage auf der Sperrseite), nicht in fremde Seiten
// einbettbar. Eingebettete <script>-Blöcke der eigenen Seiten werden per Prüfsumme erlaubt.
const cspCache = new Map();
function lumenCsp(html, seite) {
  const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${crypto.createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
  const connect = seite === '/rueckmeldung.html' || seite === '/start.html' || seite === '/blocked.html' ? ' https://api.web3forms.com' : '';
  return ["default-src 'self'", `script-src 'self' 'wasm-unsafe-eval'${hashes.length ? ' ' + hashes.join(' ') : ''}`, "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:", "media-src 'self' data: blob: https:", "font-src 'self' data:", `connect-src 'self' data: blob:${connect}`,
    "worker-src 'self' blob:", "frame-src 'self' blob: data:", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'self'"].join('; ');
}
function seiteMitCsp(datei, seite) {
  let html; try { html = fs.readFileSync(datei, 'utf8'); } catch { return new Response('Nicht gefunden', { status: 404 }); }
  let csp = cspCache.get(datei); if (!csp) { csp = lumenCsp(html, seite); cspCache.set(datei, csp); }
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': csp, 'X-Frame-Options': 'SAMEORIGIN', 'Cache-Control': 'no-store' } });
}
// Webseiten dürfen nichts von lumen:// laden oder einbetten: sonst erkennen sie, dass jemand Lumen benutzt, lesen Sprache und
// eigene Web-Apps (webapps.js) aus oder legen Lumen-Seiten unsichtbar über ihre Knöpfe. Nur Lumen-Seiten selbst laden Lumen-Dateien.
function lumenFuerTab(d) {
  if (d.resourceType === 'mainFrame') return true; // Seitenwechsel prüfen will-navigate und will-redirect der Tabs
  let f = d.frame || null;
  try { if (d.resourceType === 'subFrame') f = f && f.parent; return !!f && String(f.url || '').startsWith('lumen://app/'); } catch { return false; }
}

function serveDl(req, token) {
  const file = dlFiles.get(token);
  if (!file || !fs.existsSync(file)) return new Response('', { status: 404 });
  const size = fs.statSync(file).size;
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  let start = 0, end = size - 1, status = 200;
  if (range) { start = range[1] ? +range[1] : 0; end = range[2] ? Math.min(+range[2], size - 1) : size - 1; status = 206; }
  const headers = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Length': String(end - start + 1) };
  if (status === 206) headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  return new Response(Readable.toWeb(fs.createReadStream(file, { start, end })), { status, headers });
}

// Videos fremder Server: Die Seite selbst darf deren Bild nicht auslesen (Browser-Schutz), darum prüfte Lumen früher nur das
// Vorschaubild. Jetzt lädt die Bilderkennung das Video über diese Weiterleitung (gleiche Herkunft) und prüft das Bild an der
// Stelle, die gerade läuft. Nur Adressen, die Lumen selbst eingetragen hat (Token), mit der Browser-Sitzung (Cookies).
const vpTokens = new Map(); // Token → { url, ref, bis }
const vpVonUrl = new Map(); // Adresse → Token
function vpToken(url, ref) {
  const jetzt = Date.now();
  for (const [t, e] of vpTokens) if (e.bis < jetzt) { vpTokens.delete(t); vpVonUrl.delete(e.url); }
  let t = vpVonUrl.get(url);
  if (!t || !vpTokens.has(t)) { t = require('crypto').randomUUID(); vpVonUrl.set(url, t); }
  vpTokens.set(t, { url, ref, bis: jetzt + 15 * 60000 });
  return t;
}
async function serveVp(req, token) {
  const e = vpTokens.get(token);
  if (!e || e.bis < Date.now()) return new Response('', { status: 404 });
  const headers = { Referer: e.ref || '' };
  const range = req.headers.get('range'); if (range) headers.Range = range;
  try {
    const r = await ses.fetch(e.url, { headers });
    const h = {};
    for (const k of ['content-type', 'content-length', 'content-range', 'accept-ranges']) { const v = r.headers.get(k); if (v) h[k] = v; }
    return new Response(r.body, { status: r.status, headers: h });
  } catch { return new Response('', { status: 502 }); }
}

// Lesemodus-Skript mit den Texten in der Sprache von Lumen
function readerJs() {
  let js = require('./lib/reader');
  for (const k of ['Schliessen', 'Auf dieser Seite gibt es keinen längeren Text zum Lesen.', 'ca. {0} Min. Lesezeit']) js = js.split("'" + k + "'").join(JSON.stringify(i18n.t(k)));
  return js;
}
// ---------- Webseiten übersetzen ----------
// Am Mac mit Apples Übersetzung direkt auf dem Gerät (lib/apple-uebersetzer.js, Texte werden in der Seite ersetzt).
// Windows/Android (pausiert): wie bisher über den Übersetzungsdienst von Google (translate.goog).
const appleTx = require('./lib/apple-uebersetzer');
const TX_APPLE = plattform.MAC;
const UE_SPRACHEN = TX_APPLE ? Object.entries(appleTx.SPRACHEN) : [['de', 'Deutsch'], ['en', 'Englisch'], ['fr', 'Französisch'], ['it', 'Italienisch'], ['es', 'Spanisch'], ['pt', 'Portugiesisch'], ['pl', 'Polnisch'], ['hr', 'Kroatisch'], ['sq', 'Albanisch'], ['tr', 'Türkisch']];
function ohneUebersetzung(url) {
  try {
    const u = new URL(url); if (!u.hostname.endsWith('.translate.goog')) return url;
    const h = u.hostname.slice(0, -'.translate.goog'.length).replace(/--/g, '\u0000').replace(/-/g, '.').replace(/\u0000/g, '-');
    for (const k of [...u.searchParams.keys()]) if (k.startsWith('_x_tr_')) u.searchParams.delete(k);
    return 'https://' + h + u.pathname + (u.searchParams.toString() ? '?' + u.searchParams : '') + u.hash;
  } catch { return url; }
}
function mitUebersetzung(url, ziel) {
  try {
    const u = new URL(ohneUebersetzung(url)); if (!/^https?:$/.test(u.protocol)) return null;
    const h = u.hostname.replace(/-/g, '--').replace(/\./g, '-');
    const t = new URL('https://' + h + '.translate.goog' + u.pathname + u.search + u.hash);
    t.searchParams.set('_x_tr_sl', 'auto'); t.searchParams.set('_x_tr_tl', ziel); t.searchParams.set('_x_tr_hl', i18n.sprache());
    return t.toString();
  } catch { return null; }
}
let ueAuto = null;
const ueFile = () => path.join(app.getPath('userData'), 'uebersetzen.json');
const ueLaden = () => { if (ueAuto === null) { try { ueAuto = JSON.parse(fs.readFileSync(ueFile(), 'utf8')).auto || ''; } catch { ueAuto = ''; } } return ueAuto; };
function uebersetzenMenu(t) {
  if (!t) return;
  const wc = t.view.webContents, url = wc.getURL(), an = url !== ohneUebersetzung(url);
  if (!/^https?:/.test(url)) return;
  if (TX_APPLE) {
    const items = UE_SPRACHEN.map(([c, n]) => ({ label: 'Auf ' + n + ' übersetzen', click: () => seiteUebersetzen(wc, c) }));
    if (wc.__lumenTxUrl === url) items.unshift({ label: 'Original anzeigen', click: () => { wc.__lumenOriginal = url; wc.__lumenTxUrl = ''; wc.reload(); } }, { type: 'separator' });
    items.push({ type: 'separator' }, { label: 'Fremdsprachige Seiten automatisch auf Deutsch', type: 'checkbox', checked: !!ueLaden() && ueLaden() === i18n.sprache(), click: m => { ueAuto = m.checked ? i18n.sprache() : ''; try { sicher.schreiben(ueFile(), JSON.stringify({ auto: ueAuto })); } catch {} } });
    items.push({ type: 'separator' }, { label: 'Übersetzt mit Apple, direkt auf diesem Mac', enabled: false });
    Menu.buildFromTemplate(items).popup({ window: win });
    return;
  }
  const items = UE_SPRACHEN.map(([c, n]) => ({ label: 'Auf ' + n + ' übersetzen', click: () => { const z = mitUebersetzung(url, c); if (z) wc.loadURL(z); } }));
  if (an) items.unshift({ label: 'Original anzeigen', click: () => { wc.__lumenOriginal = ohneUebersetzung(url); wc.loadURL(wc.__lumenOriginal); } }, { type: 'separator' });
  items.push({ type: 'separator' }, { label: 'Fremdsprachige Seiten automatisch auf Deutsch', type: 'checkbox', checked: !!ueLaden() && ueLaden() === i18n.sprache(), click: m => { ueAuto = m.checked ? i18n.sprache() : ''; try { sicher.schreiben(ueFile(), JSON.stringify({ auto: ueAuto })); } catch {} } });
  items.push({ type: 'separator' }, { label: 'Übersetzt wird mit dem Dienst von Google', enabled: false });
  Menu.buildFromTemplate(items).popup({ window: win });
}
// Seite meldet ihre Sprache: bei «automatisch» fremdsprachige Seiten einmal übersetzen
// Texte, die Lumen in Webseiten einblendet, in der gewählten Sprache (nur die angefragten, bekannten Texte)
ipcMain.on('lumen-inhalt-t', (e, liste) => { e.returnValue = Array.isArray(liste) ? Object.fromEntries(liste.slice(0, 60).filter(k => typeof k === 'string').map(k => [k, i18n.t(k)])) : {}; });
ipcMain.on('seitensprache', (e, lang) => {
  const ziel = ueLaden(); if (!ziel || typeof lang !== 'string') return;
  const l = lang.toLowerCase().slice(0, 2), url = e.sender.getURL();
  if (!/^[a-z]{2}$/.test(l) || l === ziel || !/^https:/.test(url) || url !== ohneUebersetzung(url)) return;
  if (!tabs.some(t => t.view.webContents === e.sender)) return;
  if (/(^|\.)(google\.|youtube\.com|apple\.com|icloud\.com|localhost)/.test(new URL(url).hostname)) return;
  if (e.sender.__lumenOriginal === url) return; // «Original anzeigen» gewählt
  if (eigeneSeite(url)) return; // eigene Website nicht übersetzen
  if (TX_APPLE) { if (e.sender.__lumenTxUrl !== url) seiteUebersetzen(e.sender, ziel, true); return; }
  const z = mitUebersetzung(url, ziel); if (z) e.sender.loadURL(z);
});

// ---------- Adressfilter ----------
function setupFilter() {
  ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'lumen://*/*'] }, (d, cb) => {
    if (d.url.startsWith('lumen:')) return cb({ cancel: !lumenFuerTab(d) });
    const einheitlich = filter.einheitlich(d.url); if (einheitlich) return cb({ redirectURL: einheitlich }); // alle Regeln vergleichen dieselbe Schreibweise
    if (d.resourceType === 'mainFrame' && d.webContents) d.webContents.__lumenPost = d.method === 'POST'; // abgeschicktes Formular: Tab nie schlafen legen (neu laden schickte es nochmals)
    const cu = ohneUebersetzung(d.url); // übersetzte Seiten werden wie das Original geprüft
    const r = filter.check(cu, effS(), DATA);
    const vs = d.resourceType === 'mainFrame' && !hilfeSeite(cu) ? versuchSeite(d, cu) : '';
    if (s.enabled && (/^(mainFrame|subFrame)$/.test(d.resourceType) || (/^(xhr|fetch|other)$/.test(d.resourceType) && /search|suggest|complete|query|such/i.test(d.url.split('?')[0]))) && suchfilter.badUrl(cu) && !hilfeSeite(cu)) {
      if (d.resourceType === 'mainFrame') suchSperre(d.webContents);
      return cb({ cancel: true });
    }
    if (vs && r !== 'block') { // offene Suche in dieselbe Richtung: Vorwarnung, oder die Pause beginnt gerade
      const wc = d.webContents; setImmediate(() => { if (!wc.isDestroyed()) wc.loadURL(vs === 'pause' ? START : BLOCKED + '#warnung'); });
      return cb({ cancel: true });
    }
    if (d.resourceType === 'mainFrame' && inSchlaf() && !eveningAllowed(cu)) {
      const wc = d.webContents;
      if (wc) { lastBlocked.set(wc.id, d.url); setImmediate(() => { if (!wc.isDestroyed()) wc.loadURL(BLOCKED + '#schlaf'); }); }
      return cb({ cancel: true });
    }
    if (d.resourceType === 'mainFrame' && s.enabled && inEvening() && !eveningAllowed(cu)) {
      const wc = d.webContents;
      if (wc) setImmediate(() => { if (!wc.isDestroyed()) wc.loadURL(BLOCKED + '#abend'); });
      return cb({ cancel: true });
    }
    if (d.resourceType === 'mainFrame' && s.kind && kinder.rueckmeldeSeite(cu)) {
      if (Notification.isSupported()) new Notification({ title: 'Lumen', body: i18n.t('Rückmeldungen an Lumen schreiben deine Eltern auf ihrem eigenen Gerät.') }).show();
      return cb({ cancel: true });
    }
    if (d.resourceType === 'mainFrame' && s.kind && kinder.istNoch(s.kind, cu) && !hilfeSeite(cu) && !eigeneSeite(cu)) { // Handy eines Kindes: neue Seite, erst die Eltern fragen
      const wc = d.webContents;
      if (wc) { lastBlocked.set(wc.id, d.url); setImmediate(() => { if (!wc.isDestroyed()) wc.loadURL(BLOCKED + '#noch'); }); }
      return cb({ cancel: true });
    }
    if (d.resourceType === 'mainFrame' && s.enabled && /^https?:/.test(cu)) { // Schutzregeln: Instagram, TikTok …
      const dz = dienstZiel(d.webContents, cu);
      if (dz) return cb(dz.redirect ? { redirectURL: dz.redirect } : { cancel: true });
    }
    if (d.resourceType === 'mainFrame' && r !== 'block') {
      const z = fzActive();
      if (z && !fzAllowed(z, cu)) {
        const wc = d.webContents; lastBlocked.set(wc && wc.id, d.url);
        if (wc) setImmediate(() => { if (!wc.isDestroyed()) wc.loadURL(BLOCKED + '#fokus'); });
        return cb({ cancel: true });
      }
      const falle = s.betrugWarnung !== false && betrug.treffer(cu); // nachgemachte Bank-, Post- oder Paketseite: erst warnen
      if (falle) {
        const wc = d.webContents;
        if (wc) { betrugSeite.set(wc.id, { url: d.url, host: falle }); setImmediate(() => { if (!wc.isDestroyed()) wc.loadURL(BETRUG); }); }
        return cb({ cancel: true });
      }
      const ruht = taRuhtUrl(cu); // Mein Tagesablauf: nur Ruhe, kein Schutz (öffnen geht auf der Seite ohne Passwort)
      if (ruht) {
        const wc = d.webContents; if (wc) { lastBlocked.set(wc.id, d.url); taSeite.delete(wc.id); }
        if (wc) setImmediate(() => { if (!wc.isDestroyed()) wc.loadURL(BLOCKED + '#ruht-' + ruht); });
        return cb({ cancel: true });
      }
    }
    if (r !== 'block' && !(r && r.redirect)) { const w = werbe.netz(d); if (w) return cb(w); } // Werbung und Tracker: nur zusätzlich sperren
    if (d.resourceType === 'mainFrame' && r !== 'block') {
      const atem = atemPruefen(d, cu);
      if (atem) {
        const wc = d.webContents; wc.__lumenAtem = { ...atem, url: d.url, ab: Date.now() };
        setImmediate(() => { if (!wc.isDestroyed()) wc.loadURL(BLOCKED + '#atem'); });
        return cb({ cancel: true });
      }
    }
    if (r === 'allow') return cb({});
    if (r === 'block') {
      if (d.resourceType === 'mainFrame' && d.webContents) {
        stats.pages++; countDay('pages');
        const wc = d.webContents;
        let host = ''; try { host = new URL(cu).hostname.replace(/^www\./, ''); } catch {}
        const own = (s.blocklist || []).some(b => host === b || host.endsWith('.' + b));
        if (!own) noteBlocked('explizit', host);
        lastBlocked.set(wc.id, d.url);
        setImmediate(() => { if (!wc.isDestroyed()) wc.loadURL(BLOCKED + (own ? '#eigene' : '#explizit')); });
      }
      return cb({ cancel: true });
    }
    if (r.redirect) return cb({ redirectURL: r.redirect });
    cb({});
  });
  ses.webRequest.onBeforeSendHeaders({ urls: ['https://*/*'] }, (d, cb) => {
    if (s.enabled && s.safeSearch && filter.needsYouTubeRestrict(d.url) && !ytFreiAktiv(d.webContents, d.resourceType === 'mainFrame' ? d.url : null)) {
      d.requestHeaders['YouTube-Restrict'] = 'Moderate'; // «Strict» sperrte auch viele harmlose Videos; Bild- und Videofilter laufen zusätzlich
    }
    if (!echteKennung(d)) chromeMarke(d.requestHeaders); // «Google Chrome» in den Chromium-Hinweisen, wie ein normaler Chrome (vor googleKopf, der sie auf Google-Anmeldeseiten entfernt)
    anmeldung.googleKopf(d.url, d.requestHeaders); // Google-Anmeldung: als Firefox, sonst «Browser unter Umständen nicht sicher»
    cb({ requestHeaders: d.requestHeaders });
  });
  ses.webRequest.onHeadersReceived({ urls: ['https://*/*'], types: ['mainFrame'] }, (d, cb) => { pruefseiteMerken(d); cb({}); });
  ses.setDisplayMediaRequestHandler(bildschirmTeilen); // Bildschirm teilen nur auf Videoanruf-Seiten (21.12.)
  ses.setPermissionCheckHandler((wc, perm, origin, d) => { const st = seitenRechtStand(wc, perm, origin, d); return st === null ? !(RECHT_FRAGBAR[perm] && istFragWc(wc)) : st; });
  ses.setPermissionRequestHandler((wc, perm, cb0, d, cb = perm === 'media' ? ja => { if (ja) anrufMerken(wc); cb0(ja); } : cb0) => seitenRechtFragen(wc, perm, d, cb) || cb(['fullscreen', 'clipboard-sanitized-write'].includes(perm) || (['speaker-selection', 'storage-access', 'top-level-storage-access'].includes(perm) && istTabWc(wc)) || (perm === 'openExternal' && anmeldung.appLinkDirekt(d && d.externalURL)) || (perm === 'geolocation' && !!inner && inner.name === 'karte' && inner.view.webContents === wc && MAPS_OK(String((d && d.requestingUrl) || wc.getURL()))) ||
    (perm === 'display-capture' && teilenErlaubt(wc, (d && d.requestingUrl) || wc.getURL())) || (['media', 'display-capture'].includes(perm) && !!inner && istWebApp(inner.name) && webappDef(inner.name).kamera && inner.view.webContents === wc && webappDef(inner.name).ok(String((d && d.requestingUrl) || wc.getURL()))) || (['media', 'display-capture', 'notifications'].includes(perm) && !!inner && MESSENGER.includes(inner.name) && inner.view.webContents === wc && WEBAPPS[inner.name].ok(String((d && d.requestingUrl) || wc.getURL()))))); // Standort nur für Google Maps; Kamera/Mikrofon nur für Zoom und Messenger in ihrer Lumen-Seite. Lautsprecher wählen (Videoanrufe) und eingebettete Anmeldungen (Storage Access, z. B. SharePoint in Teams) in Tabs: erlaubt (20.12.)
}

// Menschen-Prüfungen (21.12.): Auf der Prüfseite von Cloudflare und in den Prüffeldern (auch eingebettet) verändert Lumen nichts.
// Die Kopfzeilen müssen dort zu dem passen, was die Seite selbst sieht: also die echte Chromium-Kennung ohne «Google Chrome».
const pruefseiten = new Map(); // webContents-ID → Adresse der Prüfseite, die gerade lädt oder gezeigt wird
const pruefHosts = new Set(); // Seiten mit Prüfung: bis zum Beenden von Lumen die echte Kennung, sonst verfällt die bestandene Prüfung
const hostVonUrl = u => { try { return new URL(u).hostname; } catch { return ''; } };
function pruefseiteMerken(d) {
  const wc = d.webContents; if (!wc) return;
  if (!botPruefung.istPruefseite(d.statusCode, d.responseHeaders)) { pruefseiten.delete(wc.id); return; }
  const id = wc.id;
  if (!pruefseiten.has(id)) wc.once('destroyed', () => pruefseiten.delete(id));
  pruefseiten.set(id, d.url);
  const h = hostVonUrl(d.url), neu = !pruefHosts.has(h);
  pruefHosts.add(h);
  // Die erste Anfrage ging noch mit «Google Chrome» hinaus: einmal frisch laden, damit Kopfzeilen und Seite übereinstimmen
  if (neu && d.method === 'GET') wc.once('did-navigate', (e, u) => { if (!wc.isDestroyed() && hostVonUrl(u) === h) wc.reload(); });
}
function echteKennung(d) {
  if (botPruefung.pruefRahmen(d.url) || botPruefung.pruefRahmen(d.frame && d.frame.url)) return true;
  return pruefHosts.has(hostVonUrl(d.url)) || (d.resourceType !== 'mainFrame' && !!d.webContents && pruefHosts.has(hostVonUrl(d.webContents.getURL())));
}
// Preload fragt vor den Skripten der Seite: «seite» = Prüfseite selbst, «echt» = Seite mit Prüfung (echte Kennung), sonst leer
ipcMain.on('pruefseite', e => {
  let r = '';
  try {
    const u = pruefseiten.get(e.sender.id), h = hostVonUrl(e.senderFrame.url || e.sender.getURL());
    if (u && e.senderFrame === e.sender.mainFrame && h === hostVonUrl(u)) r = 'seite';
    else if (pruefHosts.has(h) || pruefHosts.has(hostVonUrl(e.sender.getURL()))) r = 'echt';
  } catch {}
  e.returnValue = r;
});

// Lumen meldete sich in den Chromium-Hinweisen (Sec-CH-UA) nur als «Chromium». Bot-Erkennungen stufen das strenger ein,
// einzelne Seiten sagen «Browser nicht unterstützt». Wie Chrome kommt «Google Chrome» dazu; dasselbe sieht die Seite in
// navigator.userAgentData (build/kennung-src.js), damit beides zusammenpasst (20.12.).
function chromeMarke(kopf) {
  for (const k of Object.keys(kopf)) {
    const lk = k.toLowerCase(), v = String(kopf[k]);
    if ((lk !== 'sec-ch-ua' && lk !== 'sec-ch-ua-full-version-list') || /Google Chrome/.test(v)) continue;
    const m = /"Chromium";v="([^"]+)"/.exec(v);
    if (m) kopf[k] = v + ', "Google Chrome";v="' + m[1] + '"';
  }
}

// ---------- Bilderkennung (lokal, im verborgenen Fenster) ----------
const cache = new Map();
// ---------- Kamera, Mikrofon, Mitteilungen, Einfügen und Standort: in normalen Tabs einmal pro Seite fragen (20.12.) ----------
// Wie in Chrome: «meet.google.com möchte deine Kamera benutzen» → Erlauben / Nicht erlauben, die Antwort gilt für diese Seite.
// Gespeichert nur hier auf dem Gerät (userData/seitenrechte.json). Zurücksetzen per Rechtsklick auf die Seite.
// Bild- und Videoprüfung laufen auf diesen Seiten unverändert weiter.
// ---------- Bildschirm teilen (21.12.) ----------
// Nur auf Videoanruf-Seiten in einem Tab sowie in Messenger und Web-Apps mit Kamera. Lumen zeigt eine eigene Auswahl
// (ganzer Bildschirm oder ein Fenster); geteilt wird nur das eigene Bild, der Filter für eingehende Seiten bleibt unverändert.
const ANRUF_HOSTS = /(^|\.)(meet\.google\.com|teams\.microsoft\.com|teams\.live\.com|teams\.cloud\.microsoft|zoom\.us|zoom\.com|webex\.com|whereby\.com|meet\.jit\.si|8x8\.vc|gotomeeting\.com|goto\.com|meet\.threema\.ch)$/i;
const anrufSeite = u => { try { const x = new URL(String(u)); return x.protocol === 'https:' && ANRUF_HOSTS.test(x.hostname); } catch { return false; } };
function teilenErlaubt(wc, u) {
  if (!wc || wc.isDestroyed() || locked || overlay) return false;
  if (inner && inner.view.webContents === wc && (MESSENGER.includes(inner.name) || (istWebApp(inner.name) && webappDef(inner.name).kamera))) return true;
  return istTabWc(wc) && anrufSeite(u || wc.getURL());
}
async function bildschirmTeilen(req, cb) {
  let wc = null; try { wc = req.frame ? webContents.fromFrame(req.frame) : null; } catch {}
  const u = (req.frame && req.frame.url) || req.securityOrigin || '';
  if (!req.videoRequested || !teilenErlaubt(wc, u)) return cb({});
  if (process.platform === 'darwin' && systemPreferences.getMediaAccessStatus('screen') === 'denied') {
    dialog.showMessageBox(win, { type: 'info', message: i18n.t('Lumen darf den Bildschirm noch nicht aufnehmen.'), detail: i18n.t('Erlaube es in den Systemeinstellungen unter Datenschutz und Sicherheit › Bildschirm- und Audioaufnahme, und lade die Seite danach neu.'), buttons: [i18n.t('Systemeinstellungen öffnen'), i18n.t('Abbrechen')], cancelId: 1 })
      .then(r => { if (r.response === 0) shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture'); });
    return cb({});
  }
  let quellen = [];
  try { quellen = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 0, height: 0 } }); } catch {}
  quellen = quellen.filter(q => !/^Lumen/.test(q.name) || q.id.startsWith('screen:')).slice(0, 30);
  if (!quellen.length) return cb({});
  const host = (() => { try { return new URL(String(u)).hostname.replace(/^www\./, ''); } catch { return ''; } })();
  const bildschirme = quellen.filter(q => q.id.startsWith('screen:')), fenster = quellen.filter(q => q.id.startsWith('window:'));
  let fertig = false;
  const antwort = q => { if (fertig) return; fertig = true; cb(q && teilenErlaubt(wc, u) ? { video: q } : {}); };
  const punkt = q => ({ label: q.id.startsWith('screen:') ? (bildschirme.length > 1 ? i18n.t('Bildschirm') + ' ' + (bildschirme.indexOf(q) + 1) : i18n.t('Ganzer Bildschirm')) : String(q.name).slice(0, 60), click: () => antwort(q) });
  const items = [{ label: (host ? host + ': ' : '') + i18n.t('Was möchtest du teilen?'), enabled: false }, { type: 'separator' }, ...bildschirme.map(punkt)];
  if (fenster.length) items.push({ type: 'separator' }, { label: i18n.t('Ein Fenster'), enabled: false }, ...fenster.map(punkt));
  items.push({ type: 'separator' }, { label: i18n.t('Abbrechen'), click: () => {} });
  Menu.buildFromTemplate(items).popup({ window: BrowserWindow.fromWebContents(wc) || win, callback: () => setTimeout(() => antwort(null), 300) }); // Menü zu ohne Wahl: nichts teilen
}
const RECHT_FRAGBAR = { media: 1, notifications: 1, 'clipboard-read': 1, geolocation: 1 };
const rechteDatei = () => path.join(app.getPath('userData'), 'seitenrechte.json');
let seitenRechte = null;
function rechteLaden() { if (!seitenRechte) { try { seitenRechte = sicher.lesenStreng(rechteDatei()) || {}; } catch { seitenRechte = {}; } } return seitenRechte; }
function rechteSpeichern() { try { sicher.schreiben(rechteDatei(), JSON.stringify(seitenRechte || {})); } catch {} }
const rechtSchluessel = (perm, d) => perm === 'media' ? ((d && d.mediaTypes) || []).includes('video') ? 'kamera' : 'mikrofon' : perm;
const rechtUrsprung = u => { try { const x = new URL(String(u)); return x.protocol === 'https:' ? x.origin : ''; } catch { return ''; } };
const istTabWc = wc => !!wc && (tabs.some(t => t.view.webContents === wc) || [...anmeldeFenster].some(f => !f.isDestroyed() && f.webContents === wc));
// Selbst hinzugefügte Web-Apps (Discord, Slack …) fragen wie ein Tab, statt Kamera und Mikrofon fest zu sperren (Wunsch 21.12.)
const eigeneWaVon = wc => { if (!wc) return ''; if (inner && inner.view.webContents === wc) return istWebApp(inner.name) ? inner.name : ''; const n = Object.keys(waPark).find(k => waPark[k].view.webContents === wc); return n && istWebApp(n) ? n : ''; };
const istFragWc = wc => istTabWc(wc) || !!eigeneWaVon(wc);
const rechtOffen = new Map();
function rechtText(k, host) {
  return { kamera: host + ' möchte deine Kamera und dein Mikrofon benutzen.', mikrofon: host + ' möchte dein Mikrofon benutzen.', notifications: host + ' möchte dir Mitteilungen schicken.',
    'clipboard-read': host + ' möchte lesen, was du kopiert hast.', geolocation: host + ' möchte deinen Standort wissen.' }[k];
}
// true = Lumen kümmert sich (fragt oder antwortet aus dem Gespeicherten), sonst gelten die festen Regeln unten
function seitenRechtFragen(wc, perm, d, cb) {
  if (!RECHT_FRAGBAR[perm] || !istFragWc(wc) || locked) return false;
  const o = rechtUrsprung((d && (d.requestingUrl || d.securityOrigin)) || wc.getURL()); if (!o) return false;
  const k = rechtSchluessel(perm, d), r = rechteLaden()[o] || {};
  if (r[k] === true) return cb(true), true;
  if (r[k] === false) return cb(false), true;
  const key = o + '|' + k;
  if (rechtOffen.has(key)) { rechtOffen.get(key).push(cb); return true; }
  rechtOffen.set(key, [cb]);
  const host = new URL(o).hostname.replace(/^www\./, '');
  dialog.showMessageBox(win && !win.isDestroyed() ? win : undefined, { type: 'question', message: rechtText(k, host),
    detail: eigeneWaVon(wc) ? 'Lumen merkt sich deine Antwort für diese Web-App. Ändern kannst du sie per Rechtsklick auf die Web-App in der Seitenleiste.' : 'Lumen merkt sich deine Antwort für diese Seite. Ändern kannst du sie im Menü der Seite (Rechtsklick oder lange drücken).',
    buttons: ['Erlauben', 'Nicht erlauben'], defaultId: 1, cancelId: 1 }).then(res => {
    const ja = res && res.response === 0;
    const l = rechteLaden(); l[o] = { ...(l[o] || {}), [k]: ja }; if (ja && k === 'kamera') l[o].mikrofon = true; rechteSpeichern();
    for (const f of rechtOffen.get(key) || []) try { f(ja); } catch {}
    rechtOffen.delete(key);
  }).catch(() => { for (const f of rechtOffen.get(key) || []) try { f(false); } catch {} rechtOffen.delete(key); });
  return true;
}
// Abfragen ohne Fenster (z. B. Notification.permission): gespeicherte Antwort der Seite
function seitenRechtStand(wc, perm, origin, d) {
  if (!RECHT_FRAGBAR[perm] || !istFragWc(wc)) return null;
  const o = rechtUrsprung(origin || (d && d.requestingUrl) || wc.getURL()); if (!o) return null;
  const r = rechteLaden()[o] || {}, k = perm === 'media' ? (d && d.mediaType === 'video' ? 'kamera' : 'mikrofon') : perm;
  return r[k] === true ? true : r[k] === false ? false : null;
}
// Für die Seite selbst (Preload): was ist schon beantwortet? Unbeantwortetes soll die Seite als «noch nicht gefragt» sehen,
// nicht als «verweigert». Sonst fragen WhatsApp Web, Gmail, Meet & Co. gar nicht erst, und Lumens Frage erscheint nie (20.12.).
ipcMain.on('seitenRechtStand', e => {
  const leer = {};
  try {
    const wc = e.sender, u = (e.senderFrame && e.senderFrame.url) || wc.getURL();
    if (!istFragWc(wc) || !rechtUrsprung(u)) { e.returnValue = leer; return; }
    const r = rechteLaden()[rechtUrsprung(u)] || {}, st = k => r[k] === true ? 'granted' : r[k] === false ? 'denied' : 'prompt';
    e.returnValue = { notifications: st('notifications'), camera: st('kamera'), microphone: st('mikrofon'), geolocation: st('geolocation'), 'clipboard-read': st('clipboard-read') };
  } catch { e.returnValue = leer; }
});
function seitenRechteVon(url) { const o = rechtUrsprung(url); const r = o && rechteLaden()[o]; return r && Object.keys(r).length ? o : ''; }
function seitenRechteZuruecksetzen(o) { const l = rechteLaden(); if (l[o]) { delete l[o]; rechteSpeichern(); } }

// Bilderkennung in einem unsichtbaren Fenster. Stürzt sie ab oder hängt sie, startet sie von selbst neu (lib/erkennung.js).
const bildMotor = require('./lib/erkennung')({
  haengt: plattform.ANDROID ? 180000 : 60000, // auf einem einfachen Handy dauert das Laden der Modelle beim ersten Bild deutlich länger
  starten: ({ weg }) => {
    const w = classifierWin = new BrowserWindow({
      show: false,
      webPreferences: { preload: path.join(__dirname, 'ui', 'classifier-preload.js'), backgroundThrottling: false, sandbox: true }
    });
    w.webContents.on('render-process-gone', (e, d) => setImmediate(() => weg(d.reason === 'clean-exit'))); // erst nach dem Ereignis abräumen
    w.on('closed', () => { if (classifierWin === w) classifierWin = null; weg(true); }); // beim Beenden von Lumen
    return { bereit: w.loadURL('lumen://app/classifier.html'), senden: a => w.webContents.send('classify', a), beenden: () => { if (!w.isDestroyed()) w.destroy(); } };
  }
});
app.on('child-process-gone', (e, d) => { if (d.type === 'GPU' && d.reason !== 'clean-exit') bildMotor.neuStarten(); });
ipcMain.on('classified', (e, { id, result }) => { if (classifierWin && e.sender === classifierWin.webContents) bildMotor.antwort(id, result); });
const classifierJob = (payload, timeout) => bildMotor.pruefen(payload, timeout);
const classifyBytes = (bytes, type, prio) => classifierJob({ bytes, type, prio: !!prio });
function verdictOf(sc) {
  if (!sc) return 'ok';
  const explicit = sc.porn + sc.hentai;
  if (s.strictness === 'strict' || riskNow(0)) return (explicit >= 0.3 || sc.sexy >= 0.45 || explicit + sc.sexy >= 0.6) ? 'bad' : 'ok';
  return (explicit >= 0.55 || sc.sexy >= 0.85) ? 'bad' : 'ok';
}

// ---------- Bildschirmprüfung: Grundschutz für alles, was die Bildprüfung in der Seite nicht sieht (21.12.) ----------
// Lumen schaut alle 2 Sekunden auf den sichtbaren Bereich des offenen Tabs (nur wenn er sich geändert hat), als Ganzes
// und in vier Teilen. So fallen auch Bilder auf, die eine Seite über Umwege zeigt (Canvas, WebGL, CSS-Tricks, künftige
// Wege). Bei einem bestätigten Treffer wird die Seite verwischt und ein Hinweis gezeigt. Alles bleibt auf dem Mac.
const BP_CSS = 'html body > *:not(#lumen-bp){filter:blur(40px) grayscale(1)!important;pointer-events:none!important}';
let bpLaeuft = false, bpSig = new WeakMap(), bpTestScores = null;
// In Messengern zählt nur Eindeutiges (lib/messenger-seiten.js), sonst würde ein Ferienfoto den ganzen Chat verdecken
const messengerOffen = (seite, rahmen) => !s.messengerPruefen && messengerSeite(seite, rahmen);
const bpUrteil = (sc, nurEindeutig) => !!sc && (nurEindeutig ? (sc.porn + sc.hentai) >= 0.6 : (sc.porn + sc.hentai) >= 0.6 || sc.sexy >= 0.8 || (sc.porn + sc.hentai + sc.sexy) >= 0.9);
// Steckt hinter dem Treffer wirklich ein Bild? (25.12.) Seiten nur aus Text und Flächen hielt die Bilderkennung manchmal für aufreizend und
// Lumen verwischte sie ganz, z. B. App Store Connect. Eindeutiges zählt immer. Bei «aufreizend» braucht es ein Bild, und ist es im
// Ausschnitt nur klein, entscheidet das Bild allein, nach der strengen Schwelle (lib/bildflaeche.js).
const { bildflaeche, OHNE_BILD, WENIG_BILD } = require('./lib/bildflaeche');
async function bpBildDabei(stueck, sc) {
  if (sc.porn + sc.hentai >= 0.6) return true;
  const { width: w, height: h } = stueck.getSize(), punkte = stueck.toBitmap(), dichte = Math.sqrt(punkte.length / 4 / (w * h)) || 1; // Retina: mehr Punkte als getSize sagt
  const { anteil, stellen } = bildflaeche(punkte, Math.round(w * dichte), Math.round(h * dichte));
  if (anteil < OHNE_BILD) return false;
  if (anteil >= WENIG_BILD) return true;
  for (const o of stellen) {
    const x = Math.floor(o.x / dichte), y = Math.floor(o.y / dichte), r = { x, y, width: Math.min(w - x, Math.ceil(o.width / dichte)), height: Math.min(h - y, Math.ceil(o.height / dichte)) };
    const e = await classifyBytes(stueck.crop(r).resize({ width: 224, height: 224, quality: 'good' }).toJPEG(80), 'image/jpeg', false);
    if (!e || !e.ok || !e.scores || e.scores.porn + e.scores.hentai >= 0.3 || e.scores.sexy >= 0.45) return true; // nicht geprüft: im Zweifel verdecken
  }
  return false;
}
// Nur Teile prüfen, die sich seit dem letzten Urteil geändert haben (22.12., Akku). Ändert sich ein Viertel, wird auch das ganze Bild
// nochmals geprüft. Gemerkt wird nur, was wirklich geprüft und unauffällig war; nach einem Fehler kommt der Teil wieder dran.
const bpFinger = b => require('crypto').createHash('sha1').update(b.resize({ width: 48 }).toBitmap()).digest('hex');
async function bpKachelnPruefen(bild, sauber = [], nurEindeutig = false) {
  const { width: w, height: h } = bild.getSize();
  if (w < 50 || h < 50) return false;
  const hw = Math.floor(w / 2), hh = Math.floor(h / 2);
  const teile = [{ x: 0, y: 0, width: w, height: h }, { x: 0, y: 0, width: hw, height: hh }, { x: hw, y: 0, width: w - hw, height: hh }, { x: 0, y: hh, width: hw, height: h - hh }, { x: hw, y: hh, width: w - hw, height: h - hh }];
  const stuecke = teile.map(r => bild.crop(r)), finger = stuecke.map(bpFinger);
  const neu = finger.map((f, i) => f !== sauber[i]);
  if (neu.some(Boolean)) neu[0] = true;
  for (let i = 0; i < stuecke.length; i++) {
    if (!neu[i]) continue;
    sauber[i] = null;
    const jpg = stuecke[i].resize({ width: 224, height: 224, quality: 'good' }).toJPEG(80);
    const e = bpTestScores ? { ok: true, scores: bpTestScores } : await classifyBytes(jpg, 'image/jpeg', false);
    if (e && e.ok && bpUrteil(e.scores, nurEindeutig) && await bpBildDabei(stuecke[i], e.scores)) return true;
    if (e && e.ok) sauber[i] = finger[i];
  }
  return false;
}
// capturePage kann hängen, wenn das Fenster gerade nicht gezeichnet wird: nie länger als 3 s warten
const bpAufnahme = wc => Promise.race([wc.capturePage(), new Promise((_, nein) => setTimeout(() => nein(new Error('Zeit')), 3000))]);
async function bildschirmPruefen(wcTest, tab) {
  if ((bpLaeuft && !wcTest) || !s.enabled || s.imageFilter === false || s.bildschirmPruefung === false) return 'aus';
  if (!wcTest && (!win || win.isDestroyed() || !win.isVisible() || win.isMinimized() || locked || overlay || inner)) return 'aus';
  const t = wcTest ? null : tab || active();
  const wc = wcTest || (t && !t.spaeter && t.view.webContents);
  if (!wc || wc.isDestroyed() || wc.isLoadingMainFrame()) return 'laedt';
  const url = wc.getURL();
  let host = ''; try { host = new URL(url).hostname; } catch {}
  if (!/^https?:/.test(url) || eigeneSeite(url) || hostAllowed(host) || wc.__lumenBp === url) return 'frei';
  // YouTube-Video: Der Videofilter prüft jedes laufende Bild selbst, samt Titel und Kanal. Die Bildschirmprüfung kennt den Titel nicht
  // und verwischte bei einem einzigen Fehlalarm die ganze Seite (22.12.).
  if (s.videoFilter !== false && ytVid(url)) return 'video';
  // Ganz verdecktes Fenster oder gesperrter Bildschirm: Niemand sieht die Seite, darum nur alle 30 Sekunden statt alle 2 (22.12., Akku)
  if (!wcTest) {
    let verdeckt = asGesperrt; try { verdeckt = verdeckt || wc.mainFrame.visibilityState === 'hidden'; } catch {}
    if (verdeckt && Date.now() - (wc.__lumenBpZeit || 0) < 30000) return 'verdeckt';
    wc.__lumenBpZeit = Date.now();
  }
  bpLaeuft = true;
  try {
    let bild = await bpAufnahme(wc);
    if (bild.isEmpty()) return 'leer';
    const sauber = wcTest ? [] : bpSig.get(wc) || [];
    bpSig.set(wc, sauber);
    if (!(await bpKachelnPruefen(bild, sauber, messengerOffen(url)))) return 'ok';
    // Bestätigen: nochmals ein frisches Bild (vermeidet Fehlalarme durch Zwischenzustände beim Laden)
    await new Promise(r => setTimeout(r, 400));
    if (wc.isDestroyed() || wc.getURL() !== url) return 'weg';
    bild = await bpAufnahme(wc);
    if (!(await bpKachelnPruefen(bild, [], messengerOffen(url)))) return 'ok'; // zur Bestätigung alle Teile
    wc.__lumenBp = url;
    await wc.insertCSS(BP_CSS).catch(() => {});
    if (vollbildWc === wc) vollbildVerlassen(wc); // im Vollbild wäre der Hinweis nicht zu sehen
    wc.executeJavaScript(`(() => { if (document.getElementById('lumen-bp')) return; const d = document.createElement('div'); d.id = 'lumen-bp';
      d.style.cssText = 'position:fixed;z-index:2147483647;left:50%;top:40%;transform:translate(-50%,-50%);max-width:420px;background:#fbf4e8;color:#26304f;font:15px/1.45 -apple-system,system-ui,sans-serif;padding:22px 24px;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.25);text-align:center';
      d.textContent = ${JSON.stringify(i18n.t('Lumen hat auf dieser Seite unpassende Bilder erkannt und sie verwischt.'))};
      const b = document.createElement('button'); b.textContent = ${JSON.stringify(i18n.t('Zurück'))};
      b.style.cssText = 'display:block;margin:14px auto 0;border:0;border-radius:10px;padding:9px 22px;background:#a8781f;color:#fff;font:inherit;cursor:pointer';
      b.onclick = () => history.length > 1 ? history.back() : location.replace('about:blank'); d.append(b); (document.body || document.documentElement).append(d); })()`).catch(() => {});
    stats.images++; countDay('images'); noteBlocked('bild', host.replace(/^www\./, ''));
    return 'treffer';
  } catch { return 'fehler'; } finally { bpLaeuft = false; }
}
setInterval(async () => { if (bpLaeuft) return; for (const t of vorneTabs()) await bildschirmPruefen(null, t).catch(() => {}); }, 2000); // nebeneinander: beide Seiten

async function classify(msg, ref) {
  if (msg.videoUrl) { // Bild eines fremden Videos an der laufenden Stelle
    const v = String(msg.videoUrl), t = Number(msg.t) || 0;
    if (!/^https?:\/\//i.test(v)) return { ok: false, error: 'adresse' };
    if (s.enabled && filter.check(v, effS(), DATA) === 'block') return { ok: true, scores: { porn: 1, hentai: 0, sexy: 0, neutral: 0, drawing: 0 } };
    return classifierJob({ frame: 'lumen://app/__vp/' + vpToken(v, ref), t: Math.max(0, t), prio: true }, 20000);
  }
  // Ein aus der Seite gelesenes Bild (dataUrl) zählt unter seinem Inhalt: Unter derselben Adresse kann später ein anderes Bild stehen
  let key = msg.dataUrl ? (/^https?:\/\//.test(String(msg.src || '')) ? 'bild:' + require('crypto').createHash('sha1').update(String(msg.dataUrl)).digest('hex') : null) : msg.src;
  if (key && cache.has(key)) return cache.get(key);
  let result;
  try {
    let bytes, type;
    if (msg.dataUrl) {
      const m = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(msg.dataUrl);
      if (!m) throw new Error('data-url');
      type = m[1];
      bytes = m[2] ? Buffer.from(m[3], 'base64') : Buffer.from(decodeURIComponent(m[3]));
    } else {
      // Möglichst dieselben Bytes prüfen, die die Seite zeigt: zuerst aus dem Zwischenspeicher dieser Sitzung (das Bild ist
      // dort, weil die Seite es gerade geladen hat), mit der Seite als Herkunft. Sonst könnte ein Server Lumen beim
      // zweiten Abruf ein anderes, harmloses Bild geben; Bilder mit Hotlink-Schutz lieferten Lumen bisher nur Fehler (21.12.).
      const kopf = {}; try { const o = new URL(String(ref || '')); if (/^https?:$/.test(o.protocol)) kopf.Referer = o.origin + '/'; } catch {} // wie der Browser: nur die Herkunft (eine volle Adresse lehnt Electron ab)
      let res = null;
      try { res = await ses.fetch(msg.src, { headers: kopf, cache: 'force-cache' }); } catch { res = null; }
      if (!res || !res.ok) res = await ses.fetch(msg.src);
      if (!res.ok) throw new Error('http ' + res.status);
      type = res.headers.get('content-type') || '';
      if (/no-store/i.test(res.headers.get('cache-control') || '')) key = null; // jedes Mal ein neues Bild möglich
      bytes = Buffer.from(await res.arrayBuffer());
    }
    result = await classifyBytes(bytes, type, msg.src === 'video-frame'); // Videobilder zuerst
  } catch (e) {
    result = { ok: false, error: String(e.message || e) };
  }
  if (key && result.ok) {
    cache.set(key, result);
    if (cache.size > 5000) cache.delete(cache.keys().next().value);
  }
  return result;
}

function hostAllowed(host) {
  host = (host || '').toLowerCase().replace(/^www\./, '');
  return effS(true).allowlist.some(d => host === d || host.endsWith('.' + d));
}
// ---- Freigabe-Code aus der Ferne (Code-App der Vertrauensperson) ----
const totp = require('./lib/totp');
const begleiter = require('./lib/begleiter');
const kinder = require('./lib/kinder');
// ---- Anfragen an die Vertrauensperson (Lumen Begleiter) ----
// Pro gesperrter Adresse eine offene Anfrage; der Antwort-Code gilt nur für diese (prüft allein der Wächter).
let anfragenFile = null, anfragen = null;
function anfragenLoad() {
  if (anfragen) return anfragen;
  anfragenFile = path.join(app.getPath('userData'), 'anfragen.json');
  try { anfragen = sicher.lesenStreng(anfragenFile) || {}; } catch { anfragen = {}; }
  const cut = Date.now() - 7 * 86400000;
  for (const [u, a] of Object.entries(anfragen)) if (!a || a.at < cut) delete anfragen[u];
  return anfragen;
}
function anfragenSave() { try { sicher.schreiben(anfragenFile, JSON.stringify(anfragen)); } catch {} }
const begleiterName = () => { try { return String(lookOut().anzeigeName || '').slice(0, 40); } catch { return ''; } };
// Freigabe-Codes prüft allein der Wächter (mit Sperre nach zu vielen Versuchen); die App kennt keine Prüfwerte.
const codesDa = () => fs.existsSync(settings.REMOTE_KEY);
// Antwort: 'ok' (Code aus der Code-App), 'stunde' oder 'immer' (Antwort-Code auf die Anfrage an), sonst 'falsch' oder 'zuviele'
async function codeFragen(c, an) {
  if (!/^\d{6}$/.test(c) || !codesDa()) return 'falsch';
  return (await settings.waechterFrage({ cmd: 'freigabeCode', code: c, a: an && an.a, z: an && an.ziel })).ergebnis;
}
// ---- Freigaben durch die Vertrauensperson ----
const lastBlocked = new Map();   // webContents-ID -> zuletzt gesperrte Adresse (nur im Speicher)
const tempAllow = new Map();     // Host -> erlaubt bis
// Anlaufstellen (Hilfe bei Sucht, Seelsorge, Notfall) sind immer erreichbar, auch wenn Wörter wie «Porno» im Namen oder Text stehen.
const HILFE_HOSTS = (() => {
  try {
    const w = {}; require('vm').runInNewContext(fs.readFileSync(path.join(__dirname, 'ui', 'anlaufstellen-daten.js'), 'utf8'), { window: w });
    const flach = v => v && typeof v === 'object' ? Object.values(v) : [v], H = new Set();
    for (const x of w.LUMEN_ANLAUF.stellen) for (const u of [...flach(x.web), ...flach(x.chat), ...flach(x.mail)]) {
      try { const h = new URL(u).hostname.toLowerCase().replace(/^www\./, ''); if (h !== 'apps.apple.com') H.add(h); } catch {}
    }
    // Beichte und geistliche Begleitung: Websites der Kirchen und Kapellen ebenso
    require('vm').runInNewContext(fs.readFileSync(path.join(__dirname, 'ui', 'beichte-daten.js'), 'utf8'), { window: w });
    for (const x of w.LUMEN_BEICHTE.orte) if (x.web) { try { H.add(new URL(x.web).hostname.toLowerCase().replace(/^www\./, '')); } catch {} }
    return [...H];
  } catch { return []; }
})();
const hilfeSeite = u => { try { const h = new URL(u).hostname.toLowerCase().replace(/^www\./, ''); return HILFE_HOSTS.some(d => h === d || h.endsWith('.' + d)); } catch { return false; } };
// inhalt: Seiten, auf denen auch Bilder und Texte ungeprüft bleiben. Dazu gehören die von Eltern geöffneten nicht.
function effS(inhalt) {
  const now = Date.now(), t = [...HILFE_HOSTS, ...(s.kind && !inhalt ? kinder.offeneHosts(s.kind) : [])];
  for (const [h, until] of tempAllow) if (until > now) t.push(h); else tempAllow.delete(h);
  return { ...s, allowlist: [...(s.allowlist || []), ...t] };
}
function pinFehler(r) {
  if (r === 'zuviele') return 'Zu viele falsche Versuche. Bitte in 15 Minuten nochmals versuchen.';
  if (r === 'keinWaechter') return 'Der Lumen-Wächter antwortet gerade nicht. Bitte den Mac neu starten und nochmals versuchen.';
  return '';
}
// ---- Schutzregeln für schwierige Dienste (lib/dienste.js), im Browser wie als Web-App ----
const dienstFrei = new Map(); // Regel-Schlüssel -> freigegeben bis
const istDienstFrei = k => (dienstFrei.get(k) || 0) > Date.now();
// Reels und Shorts: Zeit des Tages, gezählt wird nur, solange wirklich ein Video läuft (überlebt einen Neustart)
const KURZ_DATEI = () => path.join(app.getPath('userData'), 'kurzvideos.json');
let kurzTag = null;
const kurzLesen = () => { if (!kurzTag) { try { kurzTag = JSON.parse(fs.readFileSync(KURZ_DATEI(), 'utf8')); } catch {} } return kurzTag = dienste.kurzStand(kurzTag, todayStr()); };
// Einstellungen samt «Zeit ist um» und, auf dem Handy eines Kindes, den Diensten, welche die Eltern geöffnet haben
const dienstS = () => { const e = s.kind ? { ...s, dienstRegeln: kinder.dienstRegeln(s.kind, s.dienstRegeln) } : s; return { ...e, kurzUm: dienste.kurzVorbei(kurzLesen(), todayStr(), e) }; };
async function kurzTick(sek = 5) {
  if (!ses || !s.enabled) return;
  const ds = dienstS(), schon = new Set(); // zwei Seiten desselben Dienstes zugleich zählen nur einmal
  for (const wc of webContents.getAllWebContents()) {
    try {
      if (wc.isDestroyed() || wc.session !== ses) continue;
      const id = dienste.kurzZaehlt(wc.getURL(), ds); if (!id || schon.has(id)) continue;
      if (!await wc.executeJavaScript('[...document.querySelectorAll("video")].some(v => !v.paused && !v.ended)').catch(() => false)) continue;
      schon.add(id); kurzLesen().sek[id] += sek; try { sicher.schreibenJson(KURZ_DATEI(), kurzTag); } catch {}
      if (dienstS().kurzUm.includes(id)) dienstSchliessen();
    } catch {}
  }
}
setInterval(kurzTick, 5000);
const verzichtet = url => dienste.verzichtet(url, (diaryLoad().config || {}).verzicht, Date.now());
function dienstZiel(wc, url) {
  const st = dienste.stufe(url, dienstS());
  const sperre = art => { if (wc) { lastBlocked.set(wc.id, url); setImmediate(() => { if (!wc.isDestroyed()) wc.loadURL(BLOCKED + '#' + art); }); } return { cancel: true }; };
  if (st === 'zu') return sperre('dienstzu');
  if (verzichtet(url)) return sperre('dienstverzicht');
  if (dienste.teilZu(url, dienstS())) return sperre('dienstteil');
  const k = dienste.freigabeFuer(url, dienstS()); // ganzer Dienst (TikTok) oder nur Reels und Shorts
  if (k) return istDienstFrei(k) ? null : sperre('dienst');
  if (st === 'offen') return null;
  const z = dienste.startZiel(url, dienstS());
  return z ? { redirect: z } : null;
}
function dienstHaken(wc) {
  let umgeleitet = 0;
  // Instagram & Co. wechseln Seiten ohne neues Laden; auch dann gelten die Regeln
  wc.on('did-navigate-in-page', (ev, url, isMain) => {
    if (isMain === false || !s.enabled || !/^https?:/.test(url)) return;
    const r = dienstZiel(wc, url);
    if (r && r.redirect && Date.now() - umgeleitet > 15000) { umgeleitet = Date.now(); wc.loadURL(r.redirect); }
  });
  wc.on('dom-ready', () => {
    if (wc.isDestroyed() || !s.enabled) return;
    const url = wc.getURL(); if (!/^https?:/.test(url) || dienste.stufe(url, dienstS()) !== 'schutz') return;
    let d = null; try { d = dienste.finde(new URL(url).hostname); } catch {}
    const css = dienste.stil(url, dienstS(), istDienstFrei);
    if (css) wc.insertCSS(css).catch(() => {});
    if (d && d.js) wc.executeJavaScript(d.js).catch(() => {});
  });
}
// Abgelaufene Freigaben schliessen (auch wenn die Seite noch offen ist)
function dienstSchliessen() {
  if (!ses || !s.enabled) return;
  const ds = dienstS();
  for (const wc of webContents.getAllWebContents()) {
    try {
      if (wc.isDestroyed() || wc.session !== ses) continue;
      const u = wc.getURL(); if (!/^https?:/.test(u)) continue;
      const st = dienste.stufe(u, ds);
      if (st !== 'zu' && verzichtet(u)) { lastBlocked.set(wc.id, u); wc.loadURL(BLOCKED + '#dienstverzicht'); continue; }
      const k = dienste.freigabeFuer(u, ds), art = st === 'zu' ? 'dienstzu' : dienste.teilZu(u, ds) ? 'dienstteil' : k && !istDienstFrei(k) ? 'dienst' : '';
      if (art) { lastBlocked.set(wc.id, u); wc.loadURL(BLOCKED + '#' + art); }
    } catch {}
  }
}
setInterval(dienstSchliessen, 20000);
async function releaseBlocked(wc, arg) {
  if (s.kind) return kindFreigeben(wc, arg);
  const url = lastBlocked.get(wc.id);
  if (!url) return { ok: false, error: 'Keine gesperrte Seite gefunden.' };
  if (!s.pinHash) return { ok: false, error: 'Es ist noch kein Passwort der Vertrauensperson festgelegt.' };
  const given = String(arg.pin || '').trim(), nur = given.replace(/\s/g, '');
  const cr = await codeFragen(nur, anfragenLoad()[url]);
  let byCode = cr === 'ok';
  // Antwort-Code aus dem Begleiter: entscheidet selbst über 1 Stunde oder immer
  if (cr === 'stunde' || cr === 'immer') { byCode = true; arg = { ...arg, mode: cr === 'immer' ? 'always' : 'hour' }; delete anfragen[url]; anfragenSave(); }
  const pinOk = byCode ? true : await settings.checkPinAsync(s, given);
  if (pinOk !== true) { await new Promise(r => setTimeout(r, 1500)); return { ok: false, error: pinFehler(pinOk) || pinFehler(cr) || 'Passwort oder Code stimmt nicht.' }; }
  const r = await freigabeAnwenden(url, arg.mode);
  if (r.ok) { lastBlocked.delete(wc.id); setImmediate(() => { if (!wc.isDestroyed()) wc.loadURL(url); }); }
  return r;
}
// Gesperrte Adresse freigeben (Passwort, Code oder Freigabe-Link sind schon geprüft)
async function freigabeAnwenden(url, mode) {
  let host = ''; try { host = new URL(url).hostname.replace(/^www\./, '').toLowerCase(); } catch { return { ok: false }; }
  const ds = dienstS(), dk = dienste.freigabeFuer(url, ds);
  if (dk) { // TikTok, Reels, Shorts & Co.: Freigabe gilt 30 Minuten (Streaming 3 Stunden), der Filter bleibt dabei an
    dienstFrei.set(dk, Date.now() + dienste.minuten(url, ds) * 60000);
    countDay('freigaben');
    return { ok: true, minuten: dienste.minuten(url, ds) };
  }
  const kanal = tgKanal(url);
  if (kanal) { // Telegram-Kanal oder -Gruppe einzeln freigeben
    if (mode === 'always') {
      try { await settings.save({ ...s, telegramFrei: [...new Set([...(s.telegramFrei || []), kanal])] }); } catch (err) { return { ok: false, error: 'Nicht gespeichert: ' + err.message }; }
      s = settings.load();
    } else tgFreiZeit.set(kanal, Date.now() + 60 * 60000);
    countDay('freigaben');
    return { ok: true };
  }
  if (mode === 'always') {
    const next = { ...s, allowlist: [...new Set([...(s.allowlist || []), host])] };
    try { await settings.save(next); } catch (err) { return { ok: false, error: 'Nicht gespeichert: ' + err.message }; }
    s = settings.load(); broadcast('settings-changed', publicSettings());
  } else tempAllow.set(host, Date.now() + 60 * 60000);
  cache.clear(); countDay('freigaben');
  return { ok: true };
}

ipcMain.handle('kf', async (e, msg) => {
  switch (msg && msg.type) {
    case 'getPageConfig': {
      const own = (e.sender.getURL() || '').startsWith('lumen://app/');
      const vertraut = eigeneSeite(e.senderFrame && e.senderFrame.url); // eigene Lumen-Website: Film und Bilder ungeprüft
      const allowed = own || vertraut || hostAllowed(msg.host);
      const on = s.enabled && !allowed;
      return { active: on && s.imageFilter, video: on && s.videoFilter, text: on && s.textFilter && !(s.kind && kinder.textFrei(s.kind, msg.host)), strictness: s.strictness, messenger: messengerOffen(e.sender.getURL(), (e.senderFrame && e.senderFrame.url) || ''), shop: s.shopMode !== false && !riskNow(0) && !inEvening(), yt: s.enabled && s.youtubeRuhig !== false,
        shorts: dienste.stufe(e.sender.getURL(), dienstS()) === 'schutz' ? dienste.kurzSicht(e.sender.getURL(), dienstS(), istDienstFrei) : 'zu',
        streaming: dienste.streaming(e.sender.getURL()) }; // offen ist ein Streaming-Dienst nur mit Freigabe
    }
    case 'classify': {
      const r = await classify(msg, (e.senderFrame && e.senderFrame.url) || e.sender.getURL());
      // Bilderkennung ausgefallen: verdecken, in jeder Stufe und auch in Chats
      return r.ausfall ? { ok: true, scores: { porn: 1, hentai: 0, sexy: 0, neutral: 0, drawing: 0 } } : r;
    }
    case 'imageHidden': stats.images++; countDay('images'); return true;
    case 'blockPage':
      stats.pages++; countDay('pages'); noteBlocked('text', '');
      if (!e.sender.isDestroyed()) { forgetHistory(e.sender.getURL()); lastBlocked.set(e.sender.id, e.sender.getURL()); }
      if (!e.sender.isDestroyed()) e.sender.loadURL(BLOCKED + '#text');
      return true;
    case 'pageBlocked': return true;
  }
  return null;
});

// ---------- Lesezeichen ----------
let bookmarks = [];
let bookmarksFile = null;
const DEFAULT_BOOKMARKS = [
  { url: 'https://www.wikipedia.org/', title: 'Wikipedia' },
  { url: 'lumen://app/bibel.html', title: 'Bibel (Allioli)' },
  { url: 'https://www.deepl.com/', title: 'DeepL' },
  { url: 'https://www.srf.ch/news', title: 'SRF News' }
];
let lzStand = 0, lzGesendet = -1; // die Leiste bekommt die Liste nur, wenn sich etwas geändert hat (nach einer Übernahme können es Tausende sein)
function loadBookmarks() {
  bookmarksFile = path.join(app.getPath('userData'), 'bookmarks.json');
  try { bookmarks = lzLib.sauber(sicher.lesenStreng(bookmarksFile)); } catch { bookmarks = DEFAULT_BOOKMARKS.slice(); }
  lzStand++;
}
function saveBookmarks() { lzStand++; try { sicher.schreiben(bookmarksFile, JSON.stringify(bookmarks, null, 2)); } catch {} lzSeiteSenden(); }

// ---------- Downloads: erst prüfen, dann speichern ----------
const downloads = [];
let dlSeq = 0;
// «Speichern unter» (21.12.): Lumen prüft die Datei immer zuerst; erst wenn sie unbedenklich ist, fragt es nach dem Ort.
const dlFragenUrls = new Set(); // Rechtsklick «… speichern unter»: genau dieser Download fragt
const dlFragenDatei = () => path.join(app.getPath('userData'), 'downloads-fragen.json');
const dlImmerFragen = () => { try { return !!(sicher.lesenJson(dlFragenDatei()) || {}).immer; } catch { return false; } };
async function dlOrtWaehlen(name) {
  const r = await dialog.showSaveDialog(downloadsWin && !downloadsWin.isDestroyed() ? downloadsWin : win, { title: i18n.t('Speichern unter'), defaultPath: path.join(app.getPath('downloads'), name) });
  return r.canceled || !r.filePath ? null : r.filePath;
}
async function dlSichernUnter(id) { // fertiger Download: nachträglich an einen anderen Ort legen
  const d = downloads.find(x => x.id === id);
  if (!d || !d.path || !fs.existsSync(d.path)) return false;
  const ziel = await dlOrtWaehlen(path.basename(d.path));
  if (!ziel) return false;
  dlVerschieben(d.path, ziel); d.path = ziel; sendDownloads(true); return true;
}
function dlVerschieben(von, nach) {
  if (path.resolve(von) === path.resolve(nach)) return;
  try { fs.rmSync(nach, { force: true }); } catch {}
  try { fs.renameSync(von, nach); } catch { fs.copyFileSync(von, nach); fs.rmSync(von, { force: true }); }
}
let downloadsWin = null;
const IMG = /\.(jpe?g|jfif|pjpeg|png|apng|gif|webp|bmp|avif|heic|heif|tiff?)$/i;
const VID = /\.(mp4|m4v|mov|webm|mkv|avi|wmv|flv|mpe?g|3gp|ogv|ts)$/i;
const VID_DECODABLE = /\.(mp4|m4v|mov|webm|ogv)$/i;
const ARCHIVE = /\.(zip)$/i;
const OPAQUE = /\.(rar|7z|tar|gz|tgz|bz2|xz|iso|img|cbr|cb7|cbt|mobi|azw3?|djvu)$/i;
const DOC_PDF = /\.pdf$/i;
// Dokumente, die eigentlich ZIP-Archive sind: Bilder und Text darin werden geprüft (E-Books, Comics, Word, PowerPoint, OpenOffice)
const DOC_ZIP = /\.(epub|cbz|docx|docm|pptx|ppsx|xlsx|xlsm|odt|odp|ods|pages|key|numbers)$/i;
// Programme und Installer (z. B. ein anderer Browser) nur mit Freigabe der Vertrauensperson
// Programme: am Mac pkg, dmg, app; unter Windows zusätzlich exe, msi, msix, appx und Skripte
// Mac (21.12.): auch Skripte und Dateien, die beim Öffnen etwas ausführen (Terminal-Befehle, AppleScript, Kurzbefehle,
// Automator, Java, Konfigurationsprofile, Link-Dateien, die eine Adresse ohne Lumen öffnen)
const MAC_AUSFUEHRBAR = 'pkg|mpkg|dmg|app|command|sh|bash|zsh|csh|tcsh|ksh|fish|py|pl|rb|terminal|tool|scpt|scptd|applescript|workflow|action|shortcut|jar|mobileconfig|configprofile|prefpane|saver|qlgenerator|kext|osax|plugin|bundle|webloc|inetloc|fileloc|url|desktop';
// Android: Apps (apk und Pakete davon) nur mit Freigabe, sonst käme ein anderer Browser ohne Filter aufs Handy
const PROGRAMM = plattform.ANDROID ? /\.(apk|apks|apkm|xapk|aab|jar|dex|sh)$/i : plattform.WIN ? /\.(pkg|mpkg|dmg|app|exe|msi|msix|msixbundle|appx|appxbundle|bat|cmd|com|scr|ps1|vbs|jar)$/i : new RegExp('\\.(' + MAC_AUSFUEHRBAR + ')$', 'i');
const PROGRAMM_IN_ZIP = plattform.ANDROID ? /\.(apk|apks|apkm|xapk|aab|dex)$/i : plattform.WIN ? /(^|\/)[^/]+\.app(\/|$)|\.(pkg|mpkg|dmg|exe|msi|msix|msixbundle|appx|appxbundle|bat|cmd|com|scr|ps1|vbs|jar)$/i : new RegExp('(^|/)[^/]+\\.app(/|$)|\\.(' + MAC_AUSFUEHRBAR + ')$', 'i');
const PROGRAMM_GRUND = 'Programme und Installer brauchen die Freigabe deiner Vertrauensperson.';
const NEVER = /\.(torrent)$/i;
const publicDl = d => ({ id: d.id, name: d.name, state: d.state, reason: d.reason || '', received: d.received, total: d.total, done: !!d.path, freigabe: !!d.wartet && !!s.pinHash, gefragt: d.gefragt || 0, gefragtWeg: d.gefragtWeg || '', wartet: !!d.wartet, aktiv: d.aktiv || '' });
// Programme, die auf die Freigabe warten, bleiben auch nach einem Neustart von Lumen liegen (die Vertrauensperson
// antwortet vielleicht erst Stunden später). Sie liegen im Lumen-Ordner, nicht im Ordner Downloads.
const wartendDir = () => path.join(app.getPath('userData'), 'wartende-downloads');
const wartendFile = () => path.join(app.getPath('userData'), 'wartende-downloads.json');
function wartendSpeichern() {
  const l = downloads.filter(d => d.wartet).map(d => ({ name: d.name, wartet: d.wartet, reason: d.reason, a: d.a || '', ziel: d.ziel || '', gefragt: d.gefragt || 0, gefragtWeg: d.gefragtWeg || '', at: d.at || Date.now() }));
  try { sicher.schreiben(wartendFile(), JSON.stringify(l)); } catch {}
}
function wartendLaden() {
  let l = []; try { l = JSON.parse(fs.readFileSync(wartendFile(), 'utf8')); } catch {}
  if (!Array.isArray(l)) return;
  const cut = Date.now() - 14 * 86400000, dir = wartendDir();
  for (const w of l) {
    if (!w || typeof w.wartet !== 'string' || path.dirname(w.wartet) !== dir || !fs.existsSync(w.wartet)) continue;
    if (w.at < cut) { fs.rmSync(w.wartet, { force: true }); continue; } // nach zwei Wochen verfällt die Anfrage
    downloads.push({ id: ++dlSeq, name: String(w.name || path.basename(w.wartet)), state: 'Blockiert', reason: w.reason || PROGRAMM_GRUND, received: 0, total: 0, wartet: w.wartet, a: w.a || '', ziel: w.ziel || '', gefragt: w.gefragt || 0, gefragtWeg: w.gefragtWeg || '', at: w.at });
  }
}
function downloadAblegen(d) { // freigegeben: in den Ordner Downloads
  const dest = uniquePath(app.getPath('downloads'), d.name);
  try { fs.renameSync(d.wartet, dest); } catch { fs.copyFileSync(d.wartet, dest); fs.rmSync(d.wartet, { force: true }); }
  quarantaene(dest);
  d.wartet = null; d.path = dest; d.state = 'Fertig (freigegeben)'; d.reason = '';
  countDay('freigaben'); wartendSpeichern(); sendDownloads(true);
}
async function downloadFreigeben(arg) {
  const d = arg && downloads.find(x => x.id === arg.id);
  if (!s.pinHash) return { ok: false, error: 'Es ist noch kein Passwort der Vertrauensperson festgelegt.' };
  if (!d || !d.wartet || !fs.existsSync(d.wartet)) return { ok: false, error: 'Die Datei ist nicht mehr da. Bitte nochmals herunterladen.' };
  const given = String(arg.pin || '').trim(), code = given.replace(/\s/g, '');
  const cr = await codeFragen(code, d.a ? d : null); // Code aus der Code-App oder Antwort-Code für genau diese Datei
  let ok = ['ok', 'stunde', 'immer'].includes(cr);
  if (!ok) ok = await settings.checkPinAsync(s, given);
  if (ok !== true) { await new Promise(r => setTimeout(r, 1500)); return { ok: false, error: pinFehler(ok) || pinFehler(cr) || 'Passwort oder Code stimmt nicht.' }; }
  if (!d.wartet || !fs.existsSync(d.wartet)) return { ok: false, error: 'Die Datei ist nicht mehr da. Bitte nochmals herunterladen.' }; // inzwischen gelöscht
  downloadAblegen(d);
  return { ok: true };
}
// Löschen (22.12.): einzeln oder alle, samt Datei (Papierkorb) oder nur aus der Liste. Eine Datei, die auf die Freigabe
// wartet, löscht Lumen endgültig: Im Papierkorb wäre sie ohne Freigabe zugänglich. «Alle» lässt offene Anfragen und
// laufende Downloads stehen.
async function dlEntfernen(d, datei) {
  if (d.aktiv) return false;
  if (d.wartet) { try { fs.rmSync(d.wartet, { force: true }); } catch { return false; } d.wartet = null; }
  else if (datei && d.path && fs.existsSync(d.path)) { try { await shell.trashItem(d.path); } catch { return false; } }
  const i = downloads.indexOf(d); if (i >= 0) downloads.splice(i, 1);
  return true;
}
async function dlLoeschen(arg) {
  const datei = !!(arg && arg.datei);
  const l = arg && arg.alle === true ? downloads.filter(d => !d.wartet && !d.aktiv) : downloads.filter(d => arg && d.id === arg.id);
  let fehler = 0;
  for (const d of l) if (!await dlEntfernen(d, datei)) fehler++;
  wartendSpeichern(); sendDownloads(true);
  return { ok: !fehler, fehler };
}
function dlAbbrechen(id) { const d = downloads.find(x => x.id === id); if (d && d.item) { try { d.item.cancel(); } catch {} } return true; }
// Vertrauensperson um Freigabe bitten: direkt aufs Handy (Sofort-Meldung) oder als Nachricht mit Link
const pushBereit = () => { try { const st = meldungStatus(); return meldungBereit() && !!(st && st.abos && st.abos.length); } catch { return false; } };
async function anfrageSenden(daten, weg, text) {
  if (weg === 'push') {
    if (!pushBereit()) return { ok: false, keinPush: true };
    const r = await settings.waechterFrage({ cmd: 'meldung-anfrage', x: daten });
    if (r.ergebnis === 'ok' || r.ergebnis === 'gerade') return { ok: true, push: true };
    return { ok: false, keinPush: r.ergebnis === 'keinAbo', error: r.ergebnis === 'keinAbo' ? '' : MELDUNG_FEHLER[r.ergebnis] || 'Die Anfrage konnte nicht gesendet werden.' };
  }
  const link = begleiter.link('a', begleiter.enc(daten)), voll = i18n.t(text) + '\n' + link;
  if (weg === 'mail' && s.reportEmail) { shell.openExternal(`mailto:${encodeURIComponent(s.reportEmail)}?subject=${encodeURIComponent(i18n.t('Lumen: Bitte um Freigabe'))}&body=${encodeURIComponent(voll)}`); return { ok: true, mail: true }; }
  clipboard.writeText(voll);
  return { ok: true, kopiert: true };
}
async function downloadFragen(arg) {
  const d = arg && downloads.find(x => x.id === arg.id);
  if (!s.pinHash) return { ok: false, error: 'Es ist noch kein Passwort der Vertrauensperson festgelegt.' };
  if (!d || !d.wartet || !fs.existsSync(d.wartet)) return { ok: false, error: 'Die Datei ist nicht mehr da. Bitte nochmals herunterladen.' };
  if (!d.a) { // Die Freigabe gilt nur für genau diese Datei (Prüfsumme)
    const h = require('crypto').createHash('sha256');
    await new Promise((res, rej) => fs.createReadStream(d.wartet).on('data', c => h.update(c)).on('end', res).on('error', rej)).catch(() => {});
    d.a = require('crypto').randomBytes(8).toString('hex'); d.ziel = 'datei:' + h.digest('hex').slice(0, 24);
  }
  const daten = { a: d.a, z: d.ziel, u: d.name.slice(0, 120), k: 'Programm oder Installer', g: String(arg.grund || '').trim().slice(0, 200), n: begleiterName(), t: Date.now() };
  const text = `Hallo, Lumen hält einen Download zurück, den ich gerne öffnen möchte: ${d.name.slice(0, 80)}${daten.g ? '\nGrund: ' + daten.g : ''}\n\nBitte schau ihn dir im Lumen Begleiter an. Wenn du einverstanden bist, schick mir den Freigabe-Link zurück:`;
  const r = await anfrageSenden(daten, arg.weg === 'push' ? 'push' : arg.weg === 'mail' ? 'mail' : 'kopie', text);
  if (r.ok) { d.gefragt = Date.now(); d.gefragtWeg = r.push ? 'push' : r.mail ? 'mail' : 'kopie'; wartendSpeichern(); sendDownloads(true); }
  return { ...r, mailDa: !!s.reportEmail };
}
// Freigabe-Link aus dem Begleiter in Lumen geöffnet: Download oder gesperrte Seite ohne Abtippen freigeben
const freigabeErledigt = new Set();
async function freigabeLinkPruefen(url, wc) {
  if (s.kind) return; // Handy eines Kindes: Die Eltern antworten mit einem Code (kindFreigeben)
  const f = begleiter.freigabeAus(url); if (!f || freigabeErledigt.has(f.a + f.c)) return;
  freigabeErledigt.add(f.a + f.c);
  const melde = (titel, text) => { if (Notification.isSupported()) new Notification({ title: i18n.t(titel), body: i18n.t(text) }).show(); };
  const d = downloads.find(x => x.wartet && x.a === f.a);
  const siteUrl = d ? null : Object.keys(anfragenLoad()).find(u => anfragen[u].a === f.a);
  if (!d && !siteUrl) return melde('Freigabe nicht gefunden', 'Zu diesem Link gibt es keine offene Anfrage mehr. Vielleicht ist sie schon erledigt.');
  const r = await settings.waechterFrage({ cmd: 'anfrage', a: f.a, z: d ? d.ziel : anfragen[siteUrl].ziel, code: f.c });
  if (r.ergebnis !== 'stunde' && r.ergebnis !== 'immer') {
    freigabeErledigt.delete(f.a + f.c);
    return melde('Freigabe nicht möglich', r.ergebnis === 'zuviele' ? 'Zu viele falsche Versuche. Bitte später nochmals.' : r.ergebnis === 'keinWaechter' ? 'Der Lumen-Wächter antwortet gerade nicht. Bitte in einer Minute nochmals versuchen.' : 'Dieser Freigabe-Link passt nicht zu dieser Anfrage.');
  }
  if (d) {
    if (!d.wartet || !fs.existsSync(d.wartet)) return melde('Freigabe nicht möglich', 'Die Datei ist nicht mehr da. Bitte nochmals herunterladen.');
    downloadAblegen(d); openDownloads();
    if (wc && !wc.isDestroyed()) wc.loadURL(START); // der Link-Tab hat seine Arbeit getan
    return melde('Download freigegeben', `${d.name} liegt jetzt im Ordner Downloads.`);
  }
  const res = await freigabeAnwenden(siteUrl, r.ergebnis === 'immer' ? 'always' : 'hour');
  if (!res.ok) return melde('Freigabe nicht möglich', res.error || 'Nicht möglich.');
  delete anfragen[siteUrl]; anfragenSave();
  if (wc && !wc.isDestroyed()) wc.loadURL(siteUrl);
  melde('Seite freigegeben', r.ergebnis === 'immer' ? 'Deine Vertrauensperson hat die Seite für immer freigegeben.' : 'Deine Vertrauensperson hat die Seite für 1 Stunde freigegeben.');
}
let dlSendT = null, dlSendZuletzt = 0;
function sendDownloads(sofort) { // höchstens viermal pro Sekunde (der Fortschritt kommt sehr oft)
  const jetzt = Date.now();
  if (!sofort && jetzt - dlSendZuletzt < 250) { if (!dlSendT) dlSendT = setTimeout(() => { dlSendT = null; sendDownloads(true); }, 250 - (jetzt - dlSendZuletzt)); return; }
  clearTimeout(dlSendT); dlSendT = null; dlSendZuletzt = jetzt;
  const list = downloads.map(publicDl);
  for (const w of [win, downloadsWin]) if (w && !w.isDestroyed()) w.webContents.send('downloads', list);
}
function openDownloads() {
  if (downloadsWin && !downloadsWin.isDestroyed()) return downloadsWin.focus();
  downloadsWin = new BrowserWindow({ width: 520, height: 480, title: 'Downloads', parent: win || undefined,
    webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false } });
  downloadsWin.setMenuBarVisibility(false);
  downloadsWin.loadURL('lumen://app/downloads.html');
}
function uniquePath(dir, name) {
  const ext = path.extname(name), base = path.basename(name, ext);
  let p = path.join(dir, name), n = 1;
  while (fs.existsSync(p)) p = path.join(dir, `${base} (${n++})${ext}`);
  return p;
}
const shBuf = (cmd, args) => new Promise(res => require('child_process').execFile(cmd, args, { maxBuffer: 1 << 26, encoding: 'buffer' }, (e, out) => res(e ? null : out)));
// Android hat kein unzip: dort liest Lumen das Archiv selbst (lib/android/zip.js)
const zipListe = file => plattform.ANDROID ? require('./lib/android/zip').liste(file) : plattform.WIN ? sh(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-tf', file]) : sh('/usr/bin/unzip', ['-Z1', file]);
const zipEintrag = (file, e) => plattform.ANDROID ? require('./lib/android/zip').eintrag(file, e) : plattform.WIN ? shBuf(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-xOf', file, e]) : shBuf('/usr/bin/unzip', ['-p', file, e]);
const TEXT_IN_ZIP = /\.(x?html?|xml)$/i;
// E-Book, Comic, Word & Co.: bis zu 40 Bilder (über das ganze Dokument verteilt) und den Text prüfen
async function checkZipDokument(file, strict) {
  const liste = await zipListe(file);
  if (liste === null) return strict ? { ok: false, reason: 'Das Dokument konnte nicht geprüft werden.' } : { ok: true };
  const eintraege = liste.split(/\r?\n/).filter(e => e && !e.endsWith('/'));
  if (eintraege.some(e => PROGRAMM_IN_ZIP.test(e))) return { ok: false, programm: true, reason: PROGRAMM_GRUND };
  if (eintraege.some(e => VID.test(e) || ARCHIVE.test(e) || OPAQUE.test(e) || NEVER.test(e))) return { ok: false, reason: 'Das Dokument enthält Videos oder Archive, die nicht geprüft werden können.' };
  const bilder = eintraege.filter(e => IMG.test(e)), n = Math.min(40, bilder.length);
  let schlecht = 0, fehler = 0;
  for (let i = 0; i < n; i++) {
    const b = await zipEintrag(file, bilder[Math.floor(i * bilder.length / n)]);
    if (!b || b.length < 2000) continue; // Symbole und Linien
    const r = await classifyBytes(b, '');
    if (!r.ok) { fehler++; continue; }
    if (verdictOf(r.scores) === 'bad' && ++schlecht >= (strict ? 1 : 2)) return { ok: false, reason: `Unangemessene Bilder im Dokument gefunden.` };
  }
  if (strict && fehler > n / 2) return { ok: false, reason: 'Die Bilder im Dokument konnten nicht geprüft werden.' };
  let text = '';
  for (const e of eintraege.filter(e => TEXT_IN_ZIP.test(e)).slice(0, 300)) {
    const b = await zipEintrag(file, e); if (!b) continue;
    text += ' ' + b.toString('utf8').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ');
    if (text.length > 400000) break;
  }
  if (text && textfilter.bad(text, strict)) return { ok: false, reason: 'Das Dokument enthält unpassende Texte.' };
  return { ok: true };
}
const sh = (cmd, args) => new Promise(res => require('child_process').execFile(cmd, args, { maxBuffer: 1 << 24 }, (e, out) => res(e ? null : out)));

// Dateityp am Inhalt erkennen (erste Bytes), nicht nur an der Endung: ein Bild als «.bin» oder ohne Endung liess sich
// sonst ungeprüft speichern und danach umbenennen (21.12.)
function inhaltsArt(file) {
  let b; try { const fd = fs.openSync(file, 'r'); b = Buffer.alloc(16); fs.readSync(fd, b, 0, 16, 0); fs.closeSync(fd); } catch { return ''; }
  const h = b.toString('hex'), a = b.toString('latin1');
  if (h.startsWith('ffd8ff') || h.startsWith('89504e47') || a.startsWith('GIF8') || (a.startsWith('RIFF') && a.slice(8, 12) === 'WEBP') || a.startsWith('BM') || h.startsWith('49492a00') || h.startsWith('4d4d002a')) return '.jpg';
  if (a.slice(4, 8) === 'ftyp') return /^(heic|heix|mif1|msf1|avif|avis)/.test(a.slice(8, 12)) ? '.heic' : '.mp4';
  if (h.startsWith('1a45dfa3')) return '.webm';
  if (a.startsWith('%PDF')) return '.pdf';
  if (h.startsWith('504b0304')) return '.zip';
  return '';
}
async function checkDownload(file, nameEcht) {
  const strict = s.strictness === 'strict';
  if (!s.enabled) return { ok: true };
  let name = nameEcht;
  const art = inhaltsArt(file);
  const bekannt = IMG.test(name) || VID.test(name) || DOC_PDF.test(name) || ARCHIVE.test(name) || DOC_ZIP.test(name) || PROGRAMM.test(name) || OPAQUE.test(name);
  if (art && !bekannt) name = nameEcht + art; // z. B. «foto.bin» → wie ein Bild prüfen
  if (NEVER.test(name)) return { ok: false, reason: 'Torrent-Dateien sind gesperrt.' };
  if (PROGRAMM.test(name)) return { ok: false, programm: true, reason: PROGRAMM_GRUND };
  if (IMG.test(name)) {
    const r = await classifierJob({ bytes: fs.readFileSync(file), type: '' }, 5 * 60000);
    if (!r.ok) return strict || r.ausfall ? { ok: false, reason: 'Bild konnte nicht geprüft werden.' } : { ok: true };
    return verdictOf(r.scores) === 'bad' ? { ok: false, reason: 'Das Bild ist unangemessen.' } : { ok: true };
  }
  if (VID.test(name)) {
    if (!VID_DECODABLE.test(name)) return { ok: false, reason: 'Dieses Videoformat kann nicht geprüft werden.' };
    const token = require('crypto').randomUUID();
    dlFiles.set(token, file);
    try {
      const r = await classifierJob({ video: 'lumen://app/__dl/' + token, strict }, 10 * 60000);
      if (!r.ok) return { ok: false, reason: 'Das Video konnte nicht geprüft werden.' };
      return r.bad ? { ok: false, reason: `Unangemessene Szenen gefunden (${r.badFrames} von ${r.frames} Stichproben).` } : { ok: true };
    } finally { dlFiles.delete(token); }
  }
  if (DOC_PDF.test(name)) { // PDF: Seiten als Bild und den Text prüfen
    const token = require('crypto').randomUUID();
    dlFiles.set(token, file);
    try {
      let r = await classifierJob({ pdf: 'lumen://app/__dl/' + token, strict }, 10 * 60000);
      // Mit Passwort geschützt (Lohnausweis, Steuer, Kontoauszug): nach dem Passwort fragen statt sperren (20.12.)
      for (let versuch = 0; !r.ok && r.passwort && versuch < 3; versuch++) {
        const pw = await pdfPasswortFragen(name, versuch > 0);
        if (pw == null) return { ok: false, reason: 'Das PDF ist mit einem Passwort geschützt und wurde nicht geprüft.' };
        r = await classifierJob({ pdf: 'lumen://app/__dl/' + token, strict, passwort: pw }, 10 * 60000);
      }
      if (!r.ok) return strict || r.ausfall ? { ok: false, reason: 'Das PDF konnte nicht geprüft werden.' } : { ok: true };
      if (r.bad) return { ok: false, reason: `Unangemessene Seiten gefunden (${r.badFrames} von ${r.frames} geprüften Seiten).` };
      if (r.text && textfilter.bad(r.text, strict)) return { ok: false, reason: 'Das PDF enthält unpassende Texte.' };
      return { ok: true };
    } finally { dlFiles.delete(token); }
  }
  if (DOC_ZIP.test(name)) return checkZipDokument(file, strict);
  if (ARCHIVE.test(name)) {
    const list = await zipListe(file);
    if (list === null) return strict ? { ok: false, reason: 'Archiv konnte nicht geprüft werden.' } : { ok: true };
    const entries = list.split(/\r?\n/);
    if (entries.some(e => PROGRAMM_IN_ZIP.test(e))) return { ok: false, programm: true, reason: PROGRAMM_GRUND };
    if (entries.some(e => VID.test(e) || ARCHIVE.test(e) || OPAQUE.test(e) || NEVER.test(e)))
      return { ok: false, reason: 'Das Archiv enthält Videos oder weitere Archive, die nicht geprüft werden können.' };
    // Bilder im ZIP (Rechnungen mit Logo, Schulunterlagen, Fotos): jedes einzeln prüfen statt das ganze Archiv zu sperren (20.12.)
    const bilder = entries.filter(e => e && !e.endsWith('/') && IMG.test(e) && !/(^|\/)__MACOSX\//.test(e));
    if (bilder.length > 500) return { ok: false, reason: 'Das Archiv enthält zu viele Bilder, um alle zu prüfen.' };
    for (const b of bilder) {
      const buf = await zipEintrag(file, b);
      if (!buf) { if (strict) return { ok: false, reason: 'Ein Bild im Archiv konnte nicht geprüft werden.' }; continue; }
      if (buf.length < 1500) continue; // Symbole
      const r = await classifyBytes(buf, '');
      if (!r.ok) { if (strict) return { ok: false, reason: 'Ein Bild im Archiv konnte nicht geprüft werden.' }; continue; }
      if (verdictOf(r.scores) === 'bad') return { ok: false, reason: 'Das Archiv enthält unangemessene Bilder.' };
    }
    return { ok: true };
  }
  if (OPAQUE.test(name)) return strict ? { ok: false, reason: 'Der Inhalt dieser Datei kann nicht geprüft werden.' } : { ok: true };
  return { ok: true };
}

function setupDownloads() {
  const tmpDir = path.join(os.tmpdir(), 'lumen-downloads');
  fs.mkdirSync(tmpDir, { recursive: true });
  try { fs.mkdirSync(wartendDir(), { recursive: true }); } catch {}
  wartendLaden();
  ses.on('will-download', (e, item) => {
    const name = item.getFilename().replace(plattform.WIN ? /[\/:\\<>"|?*\x00-\x1f]/g : /[\/:]/g, '_');
    const tmp = uniquePath(tmpDir, name);
    item.setSavePath(tmp);
    const d = { id: ++dlSeq, name, item, aktiv: 'laden', state: 'Lädt …', received: 0, total: item.getTotalBytes(), fragen: dlFragenUrls.delete(item.getURL()) || dlImmerFragen() };
    downloads.unshift(d);
    openDownloads(); sendDownloads(true);
    item.on('updated', () => { d.received = item.getReceivedBytes(); d.total = item.getTotalBytes(); sendDownloads(); });
    const abschliessen = async state => {
      if (state !== 'completed') { d.state = 'Abgebrochen'; fs.rmSync(tmp, { force: true }); return; }
      d.state = 'Wird geprüft …'; sendDownloads(true);
      let r;
      try { r = await checkDownload(tmp, name); } catch (err) { r = { ok: false, reason: 'Prüfung fehlgeschlagen.' }; }
      if (!r.ok && r.programm) { // bleibt bis zur Freigabe liegen (auch über einen Neustart hinweg)
        const w = uniquePath(wartendDir(), name);
        try { fs.renameSync(tmp, w); } catch { try { fs.copyFileSync(tmp, w); fs.rmSync(tmp, { force: true }); } catch {} }
        d.wartet = fs.existsSync(w) ? w : tmp; d.at = Date.now(); d.state = 'Blockiert'; d.reason = r.reason; wartendSpeichern(); return;
      }
      if (!r.ok) { fs.rmSync(tmp, { force: true }); d.state = 'Blockiert'; d.reason = r.reason; return; }
      let dest = d.fragen ? await dlOrtWaehlen(name) : null;
      if (d.fragen && !dest) { fs.rmSync(tmp, { force: true }); d.state = 'Abgebrochen'; return; }
      if (dest) dlVerschieben(tmp, dest);
      else { dest = uniquePath(app.getPath('downloads'), name); try { fs.renameSync(tmp, dest); } catch { fs.copyFileSync(tmp, dest); fs.rmSync(tmp, { force: true }); } }
      quarantaene(dest);
      d.path = dest; d.state = 'Fertig';
    };
    item.once('done', async (ev, state) => {
      d.item = null; d.aktiv = 'pruefen';
      try { await abschliessen(state); } catch { d.state = 'Abgebrochen'; } finally { d.aktiv = ''; sendDownloads(true); } // erst jetzt lässt sich der Eintrag löschen
    });
  });
}

// ---------- Tabs ----------
const teilungSeite = id => !teilung ? '' : id === teilung.l ? 'l' : id === teilung.r ? 'r' : ''; // für die Tabs oben
// Ist die Ansicht noch da? Schliesst sich eine Seite, ist view.webContents nicht mehr gesetzt (nicht nur «isDestroyed»)
const lebt = v => !!(v && v.webContents && !v.webContents.isDestroyed());
function tabState(t) {
  const wc = t.view.webContents;
  let url = wc.getURL();
  if (t.spaeter) return { id: t.id, title: t.spaeter.ti || t.spaeter.u, url: t.spaeter.u, loading: false, canBack: false, canForward: false, active: t.id === activeId, geteilt: teilungSeite(t.id), fest: !!t.fest, gruppe: t.gruppe || null, bookmarked: bookmarks.some(b => b.url === t.spaeter.u) };
  if (url.startsWith('lumen://app/start')) url = '';
  else if (istFehlerSeite(url)) url = fehlerZiel(url);
  return { id: t.id, title: wc.getTitle() || 'Neuer Tab', url, loading: wc.isLoading(),
    canBack: wc.navigationHistory.canGoBack(), canForward: wc.navigationHistory.canGoForward(), active: t.id === activeId, geteilt: teilungSeite(t.id), fest: !!t.fest, gruppe: t.gruppe || null,
    bookmarked: bookmarks.some(b => b.url === wc.getURL()), ton: wc.isCurrentlyAudible(), stumm: wc.isAudioMuted(), ...(plattform.ANDROID ? { gemerkt: spaeterHat(wc.getURL()) } : {}) };
}
// Heruntergeladene Dateien als «aus dem Internet» markieren (wie Safari und Chrome), damit macOS oder Windows beim Öffnen prüft und fragt
function quarantaene(f, url) {
  if (!f) return;
  if (plattform.WIN) { try { fs.writeFileSync(f + ':Zone.Identifier', '[ZoneTransfer]\r\nZoneId=3\r\n'); } catch {} return; } // Windows (SmartScreen) prüft und fragt beim Öffnen
  if (process.platform !== 'darwin') return;
  const wert = '0083;' + Math.floor(Date.now() / 1000).toString(16) + ';Lumen;' + require('crypto').randomUUID().toUpperCase();
  try { require('child_process').execFile('/usr/bin/xattr', ['-w', 'com.apple.quarantine', wert, f], () => {}); } catch {}
}
function sendTabs() {
  if (win && !win.isDestroyed()) { 
    win.webContents.send('gruppen', gruppen);
    win.webContents.send('tabs', tabs.filter(t => lebt(t.view)).map(tabState));
    if (lzGesendet !== lzStand) { lzGesendet = lzStand; win.webContents.send('bookmarks', bookmarks); }
    tabListeSenden();
  }
}
// ---------- Lumen-Seiten (Tagebuch, Einstellungen, Kalender …) im selben Fenster statt in neuen Fenstern ----------
let inner = null; // { name, view, shim }
const INNER_TITLES = { wochenbericht: 'Dein Wochenbericht', lesezeichen: 'Lesezeichen und Später lesen', fern: 'Vertrauensperson verbinden', neuigkeiten: 'Neuigkeiten', kind: 'Lumen und deine Eltern', lizenzen: 'Lizenzen und Quellen', gebete: 'Gebete', anlaufstellen: 'Anlaufstellen', beichte: 'Beichte und Begleitung', kurs: 'Gemeinsam unterwegs', begleiten: 'Ich begleite', zuhause: 'Zuhause schützen', einstellungen: 'Einstellungen', touchid: 'Touch ID und Code', tagebuch: 'Tagebuch', settings: 'Schutz und Filter', verlauf: 'Verlauf', kalender: 'Kalender', dateitresor: 'Dateitresor', sprachassistent: 'Sprachassistent', status: 'Status', hilfe: 'Einführung', darstellung: 'Darstellung', fokuszeiten: 'Fokuszeiten', tagesablauf: 'Mein Tagesablauf', mitteilungen: 'Mitteilungen und Zeiten', passwoerter: 'Passwörter', wetter: 'Wetter und Karte', mail: 'Mail', statistik: 'Meine Statistik', programm: 'Kurse', karte: 'Karte', timer: 'Wecker', rechner: 'Rechner', qr: 'QR-Codes', nachschlagen: 'Nachschlagen', dokumente: 'Dokumente', uebersetzer: 'Übersetzer', aufgaben: 'Aufgaben', notizen: 'Notizen', haushalt: 'Haushaltsbuch', kontakte: 'Kontakte', warum: 'Warum es sich lohnt', verstehen: 'Zuerst verstehen', saeule: 'Die Säule von heute', haus: 'Dein Haus', routinen: 'Meine Routinen', heute: 'Tagesheiliger', werkzeuge: 'Alle Werkzeuge', leiste: 'Deine Seitenleiste', patron: 'Mein Patron', profil: 'Mein Profil', sicherung: 'Umzug und Sicherung', abgleich: 'Abgleich zwischen Geräten' };
function innerPage(name, hash) {
  if (!win || win.isDestroyed()) return null;
  if (kindWeg(name)) { name = 'kind'; hash = ''; } // für Erwachsene: dort steht, was auf diesem Handy gilt
  const zu = pv().gesperrt(name); // privater Bereich: zuerst Touch ID oder eigener Code
  if (inner && inner.name === name && inner.view.webContents && !inner.view.webContents.isDestroyed()) { if (hash) { if (zu) inner.warte = hash; else inner.view.webContents.loadURL('lumen://app/' + name + '.html' + hash); } layout(); inner.view.webContents.focus(); return inner.shim; }
  closeInner(true);
  const view = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false } });
  view.setBackgroundColor('#fbf4e8');
  win.contentView.addChildView(view);
  view.webContents.loadURL(zu ? 'lumen://app/privat.html#' + name : 'lumen://app/' + name + '.html' + (hash || ''));
  view.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  const vwc = view.webContents; // nach dem Schliessen ist view.webContents nicht mehr gesetzt
  const shim = {
    webContents: vwc,
    isDestroyed: () => !vwc || vwc.isDestroyed() || !inner || inner.view !== view,
    focus: () => { if (vwc && !vwc.isDestroyed()) vwc.focus(); }, show: () => layout(), close: () => { if (inner && inner.view === view) closeInner(); },
    isMinimized: () => false, restore: () => {}, on: () => {}, setMenuBarVisibility: () => {}
  };
  inner = { name, view, shim, warte: zu ? (hash || '') : '' };
  layout(); view.webContents.focus();
  win.webContents.send('inner', { name, title: INNER_TITLES[name] || 'Lumen' });
  return shim;
}
// schliessen = wirklich zumachen (× am Tab, ⌘W). Sonst bleiben WhatsApp, Karte und eigene Web-Apps als Tab offen,
// wenn man in einen anderen Tab oder auf eine Lumen-Seite wechselt (Wunsch 20.12.: vorher war z. B. WhatsApp danach zu).
function closeInner(quiet, schliessen) {
  if (!inner) return;
  if (!quiet) sosHilfe = false; // zurück zur Notfall-Seite
  const v = inner.view, name = inner.name, shim = inner.shim; inner = null;
  try { win.contentView.removeChildView(v); } catch {}
  if (!schliessen && webappDef(name) && v.webContents && !v.webContents.isDestroyed()) waParken(name, v, shim);
  else waBeenden(name, v);
  if (!quiet) { layout(); if (win && !win.isDestroyed()) win.webContents.send('inner', null); }
  waTabsSenden();
}
// Lumen-Seiten speichern beim Tippen mit kurzer Verzögerung (ui/sichern.js). Vor dem Schliessen holen sie das nach,
// sonst gehen die letzten Worte verloren. Webseiten und Web-Apps schliessen sofort.
function sichernDann(wc, weiter) {
  if (!wc || wc.isDestroyed() || wc.isCrashed() || !(wc.getURL() || '').startsWith('lumen://app/')) { weiter(); return Promise.resolve(); }
  return Promise.race([wc.executeJavaScript('window.lumenJetztSichern ? window.lumenJetztSichern().then(() => 1) : 1').catch(() => {}), new Promise(r => setTimeout(r, 800))]).then(weiter);
}
function waBeenden(name, v) {
  const i = waOffen.indexOf(name); if (i >= 0) waOffen.splice(i, 1);
  // Messenger laufen im Hintergrund weiter, damit neue Nachrichten gezählt und gemeldet werden
  if (!(msgBg[name] && msgBg[name].view === v && nachrEinst().hintergrund !== false)) { sichernDann(v.webContents, () => { try { v.webContents.close(); } catch {} }); if (msgBg[name] && msgBg[name].view === v) delete msgBg[name]; }
  else bgUnterlegen(v);
}
// ---------- Offene Web-App-Tabs: bleiben geladen, auch wenn gerade ein anderer Tab vorne ist ----------
const waOffen = []; // Reihenfolge der Web-App-Tabs oben (Namen), inkl. der gerade sichtbaren
const waPark = {}; // name -> { view, shim, unten }: offen, aber gerade verdeckt
function waParken(name, v, shim) {
  if (!waOffen.includes(name)) waOffen.push(name);
  if (msgBg[name] && msgBg[name].view === v) msgBg[name].unten = false; // die Zeile unten in layout() übernimmt
  const p = waPark[name] = { view: v, shim, unten: false };
  // wie die Hintergrund-Messenger zuunterst ins Fenster, in voller Grösse, damit die Seite weiterläuft und sofort wieder da ist
  try { v.setVisible(false); win.contentView.addChildView(v, 0); p.unten = true; } catch {}
}
function waTabZu(name) { // × an einem Web-App-Tab, der gerade nicht vorne ist
  const p = waPark[name]; delete waPark[name];
  if (p) { try { win.contentView.removeChildView(p.view); } catch {} waBeenden(name, p.view); }
  else { const i = waOffen.indexOf(name); if (i >= 0) waOffen.splice(i, 1); }
  layout(); waTabsSenden();
}
function waTabsSenden() {
  if (!win || win.isDestroyed()) return;
  for (let i = waOffen.length - 1; i >= 0; i--) { const n = waOffen[i]; if (!webappDef(n) || !((inner && inner.name === n) || waPark[n])) waOffen.splice(i, 1); }
  win.webContents.send('waTabs', waOffen.map(n => ({ name: n, title: webappDef(n).titel })));
}
// Hintergrund-Messenger zuunterst ins Fenster legen (unter alle Tabs), statt sie ohne Fenster und ohne Grösse laden zu lassen
function bgUnterlegen(v) {
  if (!win || win.isDestroyed()) return;
  const b = Object.values(msgBg).find(x => x.view === v); if (!b) return;
  try { win.contentView.removeChildView(v); } catch {}
  try { v.setVisible(false); win.contentView.addChildView(v, 0); b.unten = true; } catch { b.unten = false; }
}
// ---------- Zwei Seiten nebeneinander (21.12.) ----------
// Ein Tab-Paar im gleichen Fenster. activeId ist immer die Seite, die man zuletzt benutzt hat (Adressleiste, Zurück, Suchen gelten für sie).
// Klickt man einen dritten Tab an, bleibt das Paar bestehen und kommt mit einem Klick auf einen der beiden Tabs zurück.
let teilung = null; // { l, r, anteil }: Tab-IDs links und rechts, Anteil der linken Seite (0–1)
let teilerView = null, teilerOben = ''; // Rahmen und Griff, liegt hinter den beiden Seiten
const TEILER_B = 12, TEILER_R = 3; // Breite des Griffs, Platz für den Rahmen
const geteilt = () => !!teilung && (activeId === teilung.l || activeId === teilung.r);
// Die Webseiten, die gerade zu sehen sind: beide Seiten oder nur der vordere Tab. Schutz und Zeiten müssen immer alle davon prüfen.
function vorneTabs() { return (geteilt() ? [teilung.l, teilung.r] : [activeId]).map(id => tabs.find(t => t.id === id)).filter(t => t && lebt(t.view)); }
function teilungMasse(w, h) {
  const x0 = SIDE_W, breite = Math.max(0, w - SIDE_W), hoehe = Math.max(0, h - BAR_HEIGHT), platz = Math.max(0, breite - TEILER_B);
  const min = Math.min(280, platz / 2), lb = Math.round(Math.max(min, Math.min(platz - min, breite * teilung.anteil - TEILER_B / 2)));
  const feld = (x, b) => ({ x: x0 + x + TEILER_R, y: BAR_HEIGHT + TEILER_R, width: Math.max(0, b - 2 * TEILER_R), height: Math.max(0, hoehe - 2 * TEILER_R) });
  const links = activeId === teilung.l;
  return { ganz: { x: x0, y: BAR_HEIGHT, width: breite, height: hoehe }, l: feld(0, lb), r: feld(lb + TEILER_B, platz - lb),
    griff: { x: lb, width: TEILER_B }, rahmen: links ? { x: 0, y: 0, width: lb, height: hoehe } : { x: lb + TEILER_B, y: 0, width: platz - lb, height: hoehe }, anteil: breite ? (lb + TEILER_B / 2) / breite : 0.5 };
}
function teilerLegen(m) { // m = Masse oder null (keine geteilte Ansicht zu sehen)
  if (!m) { if (teilerView) teilerView.setVisible(false); return; }
  if (!teilerView) {
    teilerView = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false } });
    teilerView.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    teilerView.webContents.on('will-navigate', ev => ev.preventDefault());
    teilerView.webContents.on('did-finish-load', layout);
    teilerView.webContents.loadURL('lumen://app/teiler.html');
    teilerOben = '';
  }
  // Reihenfolge nur beim Wechsel des Paars neu legen: Griff über die verdeckten Ansichten, darauf die beiden Seiten
  const paar = teilung.l + ':' + teilung.r;
  if (teilerOben !== paar) { teilerOben = paar; win.contentView.addChildView(teilerView); for (const t of vorneTabs()) win.contentView.addChildView(t.view); if (splash) win.contentView.addChildView(splash); }
  teilerView.setBounds(m.ganz); teilerView.setVisible(true);
  teilerView.webContents.send('teilung', { griff: m.griff, rahmen: m.rahmen, anteil: m.anteil });
}
// Beim Ziehen nur die beiden Seiten und den Griff verschieben, nicht das ganze Fenster neu ordnen (bleibt flüssig)
function teilungZiehen() {
  if (inner || locked || overlay || (vollbildWc && !vollbildWc.isDestroyed())) return;
  const m = teilungMasse(...win.getContentSize());
  for (const t of vorneTabs()) t.view.setBounds(t.id === teilung.l ? m.l : m.r);
  teilerLegen(m);
}
function teilen(l, r) {
  const a = tabs.find(t => t.id === l), b = tabs.find(t => t.id === r);
  if (!a || !b || a === b || locked || overlay) return;
  closeInner(); suchenZu();
  teilung = { l, r, anteil: teilung ? teilung.anteil : 0.5 }; teilerOben = '';
  tabs.splice(tabs.indexOf(b), 1); tabs.splice(tabs.indexOf(a) + 1, 0, b); if (!a.fest) { b.fest = false; b.gruppe = a.gruppe || null; } tabsOrdnen(); // die beiden Tabs stehen auch oben nebeneinander
  tabWecken(a); activate(r); b.view.webContents.focus(); tabsMerkenBald();
}
function teilungEnde() { if (!teilung) return; teilung = null; teilerOben = ''; layout(); sendTabs(); }
function teilungTauschen() { if (!teilung) return; const { l, r } = teilung, von = tabs.findIndex(t => t.id === l), nach = tabs.findIndex(t => t.id === r); teilung.l = r; teilung.r = l; teilung.anteil = 1 - teilung.anteil; if (von >= 0 && nach >= 0) [tabs[von], tabs[nach]] = [tabs[nach], tabs[von]]; layout(); sendTabs(); }
function teilungNeuerTab() { const t = active(); if (!t || locked || overlay) return; closeInner(); const n = newTab(START, true); teilen(t.id, n.id); adresseFokus(); }
function teilungUmschalten() { if (locked || overlay) return; if (geteilt() && !inner) teilungEnde(); else if (teilung) { closeInner(); activate(teilung.l); } else teilungNeuerTab(); }
const teilungPunkte = () => [
  { label: 'Seiten tauschen', click: teilungTauschen },
  { label: 'Beide gleich breit', click: () => { if (teilung) { teilung.anteil = 0.5; layout(); } } },
  { label: 'Nebeneinander beenden', click: teilungEnde }
];
// In die andere Seite geklickt: Adressleiste und Befehle gelten jetzt für sie
function teilungFokus(t) { if (activeId === t.id || !geteilt() || inner || locked || overlay || !vorneTabs().includes(t)) return; activate(t.id); }
// ---- Lange unbenutzte Tabs schlafen legen (22.12.): Der Prozess der Seite endet und gibt Speicher frei. Tab, Titel, Adresse und Verlauf
// bleiben; beim Anklicken lädt die Seite neu, durch denselben Filter. Nie bei Ton, Videos mittendrin, Eingaben, Anrufen, Mitteilungen.
const TAB_SCHLAF_NACH = 60 * 60000;
const TAB_BESCHAEFTIGT = `(() => { try {
  if (typeof window.onbeforeunload === 'function') return true;
  if ([...document.querySelectorAll('video,audio')].some(m => m.srcObject || !m.paused || (m.currentTime > 0 && !m.ended))) return true;
  return [...document.querySelectorAll('input,textarea')].some(f => f.type === 'file' ? f.files.length > 0 : f.type !== 'hidden' && f.type !== 'checkbox' && f.type !== 'radio' && f.value !== f.defaultValue);
} catch { return true; } })()`;
async function tabDarfSchlafen(t) {
  const wc = t.view.webContents;
  if (t.spaeter || t.schlaeft || t.schliesst || t.fremd || t.getippt || wc.isDestroyed() || wc.isCrashed() || wc.isLoading() || wc.isCurrentlyAudible() || wc.isAudioMuted() || wc.isBeingCaptured() || wc.__lumenPost) return false;
  const url = wc.getURL(); if (!/^https?:/.test(url) || anrufSeite(url)) return false;
  if ((rechteLaden()[rechtUrsprung(url)] || {}).notifications === true) return false;
  const pid = wc.getOSProcessId(); // teilt sich die Seite den Prozess mit einer anderen, träfe es beide
  if (!pid || webContents.getAllWebContents().some(x => x !== wc && !x.isDestroyed() && x.getOSProcessId() === pid)) return false;
  const frei = await Promise.race([Promise.all(wc.mainFrame.framesInSubtree.map(f => f.executeJavaScript(TAB_BESCHAEFTIGT))).then(l => !l.some(Boolean)), new Promise(r => setTimeout(() => r(false), 3000))]).catch(() => false);
  return frei && !wc.isDestroyed() && wc.getURL() === url && !vorneTabs().includes(t);
}
let tabSchlafLaeuft = false;
async function tabsSchlafen(nach = TAB_SCHLAF_NACH) {
  if (tabSchlafLaeuft || plattform.ANDROID) return; tabSchlafLaeuft = true; // Android teilt sich einen Prozess für alle Seiten: Schlafen spart dort nichts und lüde sie nur neu
  try {
    const jetzt = Date.now(), vorne = vorneTabs();
    for (const t of vorne) t.gesehen = jetzt;
    for (const t of tabs.slice()) {
      if (vorne.includes(t) || jetzt - t.gesehen < nach || !lebt(t.view) || !(await tabDarfSchlafen(t))) continue;
      t.schlaeft = true;
      t.view.webContents.forcefullyCrashRenderer();
    }
  } finally { tabSchlafLaeuft = false; }
}
setInterval(() => tabsSchlafen().catch(() => {}), 60000);
function tabWecken(t) {
  t.gesehen = Date.now();
  if (t.schlaeft) { t.schlaeft = false; if (lebt(t.view)) t.view.webContents.reload(); return; }
  if (!t.spaeter) return; const u = t.spaeter.u; t.spaeter = null; t.view.webContents.loadURL(u).catch(() => {}); }
// Linkziel unten links, solange die Maus auf einem Link liegt (wie Safari/Chrome, 21.12.). Nur Text, nichts wird geladen.
let linkView = null, linkText = '', linkTab = null;
function linkZiel(wc, url) {
  const t = vorneTabs().find(x => x.view.webContents === wc);
  linkTab = t || null;
  linkText = (t && !inner && /^https?:/i.test(url || '')) ? String(url).slice(0, 2000) : '';
  if (linkText && !linkView && win && !win.isDestroyed()) {
    linkView = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false } });
    linkView.setBackgroundColor('#00000000');
    linkView.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    linkView.webContents.on('will-navigate', ev => ev.preventDefault());
    linkView.webContents.on('focus', () => { const a = active(); if (a) a.view.webContents.focus(); }); // nie den Fokus nehmen
    const v = linkView;
    linkView.webContents.on('did-finish-load', () => { if (linkView === v) v.webContents.send('linkZiel', linkText); });
    linkView.webContents.loadURL('lumen://app/linkziel.html');
  } else if (linkView) linkView.webContents.send('linkZiel', linkText);
  layout();
}
// Video im Vollbild (z. B. YouTube «Vollbild»): die Seite füllt das ganze Fenster, Leiste und Seitenleiste weg (21.12.)
let vollbildWc = null;
app.on('web-contents-created', (e, wc) => {
  wc.on('enter-html-full-screen', () => { vollbildWc = wc; layout(); });
  wc.on('leave-html-full-screen', () => {
    const selbst = vollbildWc === wc; // sonst hat Lumen das Vollbild beendet, weil etwas anderes nach vorne kam: dort bleibt die Tastatur
    if (selbst) vollbildWc = null;
    layout();
    if (selbst && !locked && !overlay && (inner ? inner.view.webContents : (active() || { view: {} }).view.webContents) === wc) tastaturAn(wc);
  });
  wc.on('before-input-event', (ev, i) => vollbildTaste(wc, ev, i));
  wc.once('destroyed', () => { if (vollbildWc === wc) { vollbildWc = null; layout(); } });
});
// Die Seite im Vollbild, solange sie wirklich vorne ist. Ist inzwischen etwas anderes offen (neuer Tab, Werkzeug), endet das Vollbild.
function vollbildView() {
  if (!vollbildWc || vollbildWc.isDestroyed() || locked || overlay || splash || palette || asOffen) return null;
  const v = inner ? inner.view : (vorneTabs().find(t => t.view.webContents === vollbildWc) || {}).view;
  if (v && v.webContents === vollbildWc) return v;
  const wc = vollbildWc; vollbildWc = null;
  vollbildVerlassen(wc);
  return null;
}
function vollbildVerlassen(wc) { wc.executeJavaScript('document.fullscreenElement && document.exitFullscreen().catch(() => {}); 0', true).catch(() => {}); }
// Lumen selbst beendet das Vollbild, weil jetzt etwas in der Leiste gebraucht wird (Adresse, Suchen, Tab-Liste): Sie wäre sonst verdeckt.
function vollbildEnde() {
  if (!vollbildWc || vollbildWc.isDestroyed()) return;
  const wc = vollbildWc; vollbildWc = null;
  vollbildVerlassen(wc); layout();
}
// Tastatur zur Seite: Legt man eine Ansicht im Fenster neu nach oben, verliert sie am Mac die Tastatur an die (verdeckte) Leiste.
// Leertaste, Pfeile und Esc kamen im Vollbild darum nicht mehr beim Video an (23.12., test/vollbild-tasten-test.js).
// Nur wenn Lumen gerade vorne ist, sonst holte focus() das Fenster vor eine andere App.
function tastaturAn(wc) { if (win && !win.isDestroyed() && win.isFocused() && wc && !wc.isDestroyed()) wc.focus(); }
const vollbildTastatur = () => { if (vollbildAn && vollbildWc) tastaturAn(vollbildWc); };
// Landet eine Taste im Vollbild trotzdem bei einer verdeckten Ansicht von Lumen, geht sie ans Video weiter. Kurzbefehle bleiben im Menü.
const TASTEN = /^(?:Arrow(?:Left|Right|Up|Down)|Home|End|PageUp|PageDown|Enter|Tab)$/;
function vollbildTaste(wc, ev, i) {
  if (!vollbildAn || !vollbildWc || vollbildWc.isDestroyed() || wc === vollbildWc || i.meta || i.control || i.alt || !win || win.isDestroyed()) return;
  if (wc !== win.webContents && !win.contentView.children.some(v => v.webContents === wc)) return;
  const keyCode = i.key === ' ' ? 'space' : TASTEN.test(i.key) ? i.key.replace(/^Arrow/, '') : i.key.length === 1 ? i.key : '';
  if (!keyCode && i.key !== 'Escape') return;
  ev.preventDefault();
  if (i.key === 'Escape') { if (i.type === 'keyDown') vollbildVerlassen(vollbildWc); return; }
  tastaturAn(vollbildWc);
  vollbildWc.sendInputEvent({ type: i.type === 'keyUp' ? 'keyUp' : 'keyDown', keyCode, modifiers: [...(i.shift ? ['shift'] : []), ...(i.isAutoRepeat ? ['isAutoRepeat'] : [])] });
}
let vollbildAn = false;
function layout() {
  if (!win || win.isDestroyed()) return;
  const [w, h] = win.getContentSize();
  const voll = vollbildView();
  // Verdeckte Fensterleiste: Ihr Ziehbereich würde sonst Klicks oben im Video abfangen
  const gewechselt = vollbildAn !== !!voll;
  if (gewechselt) { vollbildAn = !!voll; win.webContents.send('vollbild', vollbildAn); }
  if (voll) {
    // Die Seite nur anfassen, wenn sich etwas geändert hat: Früher wurde sie bei jedem Aufruf (Maus über einem Link, neue Nachricht)
    // kurz auf die kleine Grösse gesetzt und wieder vergrössert, das Video sprang (22.12., test/vollbild-test.js).
    const b = voll.getBounds();
    if (b.x || b.y || b.width !== w || b.height !== h) voll.setBounds({ x: 0, y: 0, width: w, height: h });
    voll.setVisible(true);
    const nachOben = win.contentView.children.at(-1) !== voll;
    if (nachOben) win.contentView.addChildView(voll);
    for (const v of [sideView, vorView, linkView]) if (v) v.setVisible(false);
    if (gewechselt || nachOben) vollbildTastatur();
    teilerOben = ''; // Vollbild ändert die Reihenfolge: danach neu legen
    return;
  }
  if (inner) {
    const hilfe = hilfeOffen(), showI = !overlay || hilfe, links = hilfe && !plattform.ANDROID ? 0 : SIDE_W; // im Notfall ist die Seitenleiste zu (auf dem Handy gibt es keine)
    inner.view.setVisible(showI);
    if (showI) inner.view.setBounds({ x: links, y: BAR_HEIGHT, width: Math.max(0, w - links), height: Math.max(0, h - BAR_HEIGHT) });
  }
  let gedeckt = !!inner && !overlay;
  const zwei = geteilt() && !locked && !overlay && !inner ? teilungMasse(w, h) : null;
  teilerLegen(zwei);
  for (const t of tabs) {
    const show = (t.id === activeId || (zwei && (t.id === teilung.l || t.id === teilung.r))) && !locked && !overlay && !inner;
    if (show) gedeckt = true;
    if (show && zwei) t.view.setBounds(t.id === teilung.l ? zwei.l : zwei.r); // erst Grösse, dann zeigen: sonst kurz über beiden Hälften
    t.view.setVisible(show);
    if (show && !zwei) { t.view.setBounds({ x: SIDE_W, y: BAR_HEIGHT, width: Math.max(0, w - SIDE_W), height: Math.max(0, h - BAR_HEIGHT) }); }
  }
  // Messenger im Hintergrund: in voller Grösse unter der offenen Seite, damit sie fertig laden und beim Öffnen sofort da sind.
  // Sichtbar nur, solange eine Seite sie ganz verdeckt (nie bei Sperre, Übersicht oder Startanimation).
  for (const n of Object.keys(msgBg)) {
    const b = msgBg[n]; if (!b || (inner && inner.view === b.view) || !b.unten) continue;
    try { b.view.setVisible(gedeckt && !locked && !overlay && !splash); b.view.setBounds({ x: SIDE_W, y: BAR_HEIGHT, width: Math.max(0, w - SIDE_W), height: Math.max(0, h - BAR_HEIGHT) }); } catch {}
  }
  for (const n of Object.keys(waPark)) { // offene Web-App-Tabs, die gerade verdeckt sind (gleich wie oben)
    const b = waPark[n]; if (!b || (inner && inner.view === b.view) || !b.unten) continue;
    try { b.view.setVisible(gedeckt && !locked && !overlay && !splash); b.view.setBounds({ x: SIDE_W, y: BAR_HEIGHT, width: Math.max(0, w - SIDE_W), height: Math.max(0, h - BAR_HEIGHT) }); } catch {}
  }
  if (sideView) {
    sideView.setVisible(!(locked || overlay));
    if (locked || overlay) sidePanel = false;
    sideView.setBounds({ x: 0, y: BAR_HEIGHT, width: sidePanel ? w : sideOpen ? 200 : SIDE_W, height: Math.max(0, h - BAR_HEIGHT) });
    if (!splash) win.contentView.addChildView(sideView); // immer zuoberst, damit die aufgeklappte Leiste über der Seite liegt
    if (vorView && vorRect) { vorView.setVisible(!(locked || overlay)); vorView.setBounds(vorRect); win.contentView.addChildView(vorView); } // Vorschläge der Adressleiste über allem
    if (tabListe) { if (locked || overlay) tabListeZu(); else { const b = Math.min(TAB_LISTE_B, w); tabListe.setBounds({ x: w - b, y: 34, width: b, height: Math.max(0, Math.min(620, h - 40)) }); win.contentView.addChildView(tabListe); } }
    if (palette) { palette.setBounds({ x: 0, y: 0, width: w, height: h }); win.contentView.addChildView(palette); }
    if (asOffen && asView) { asView.setBounds({ x: 0, y: 0, width: w, height: h }); win.contentView.addChildView(asView); }
    if (linkView) {
      const an = !!linkText && !locked && !overlay && !splash && !palette && !asOffen && !inner && !vorView;
      linkView.setVisible(an);
      if (an) { const f = zwei && linkTab ? (linkTab.id === teilung.l ? zwei.l : zwei.r) : { x: SIDE_W, width: w - SIDE_W }, bw = Math.min(520, Math.max(0, f.width - 20)); linkView.setBounds({ x: f.x, y: Math.max(BAR_HEIGHT, h - 26 - (zwei ? TEILER_R : 0)), width: bw, height: 26 }); win.contentView.addChildView(linkView); }
    }
    try { sideView.webContents.send('side', { nachr: nachrZahlen(), messenger: sichtbarAn(), start: wzStart(), leiste: wzLeiste(), abschnitt: wzAbschnitt(), zuletzt: wzZuletzt(), panel: sidePanel, inner: inner ? inner.name : null, url: (active() && active().view.webContents.getURL()) || '', gesperrt: !!(locked || overlay) }); } catch {}
  }
}
function createSide() {
  sideView = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false } });
  sideView.setBackgroundColor('#00000000'); // durchsichtig: das Fenster «Alle Werkzeuge» liegt über der Seite
  sideView.webContents.loadURL('lumen://app/seitenleiste.html');
  sideView.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  sideView.webContents.on('did-finish-load', layout);
  win.contentView.addChildView(sideView); layout();
}
// Symbole auf der Startseite (bis 10, selbst gewählt); alles Übrige steht in der Seitenleiste (werkzeuge.json)
const WZ_ALLE = ['tagebuch', 'programm', 'routinen', 'begleiten', 'anlaufstellen', 'beichte', 'heute', 'gebete', 'patron', 'bibel', 'statistik', 'kalender', 'kontakte', 'mail', 'whatsapp', 'telegram', 'threema', 'zoom', 'aufgaben', 'notizen', 'haushalt', 'karte', 'wetter', 'dokumente', 'dateitresor', 'uebersetzer', 'timer', 'rechner', 'qr', 'tagesablauf', 'passwoerter', 'profil', 'sicherung', 'zuhause', 'darstellung'];
// Vorschlag für neue Nutzer (24.12.): unten nur, was links in der Seitenleiste fehlt. Wer Lumen schon hatte und nie gewählt hat, behält die bisherigen.
const WZ_STANDARD = ['heute', 'bibel', 'karte'], WZ_BISHER = ['tagebuch', 'heute', 'bibel', 'programm', 'kalender', 'mail', 'karte'];
let wzCache = null;
function wzStart() {
  if (!wzCache) wzCache = wzLaden().start;
  if (!Array.isArray(wzCache)) wzCache = (s.setupDone ? WZ_BISHER : WZ_STANDARD).slice();
  return wzCache.filter(k => (WZ_ALLE.includes(k) || istWebApp(k)) && (!MESSENGER.includes(k) || messengerAn().includes(k)) && (k !== 'zuhause' || s.zuhauseSchutz) && !kindWeg(k)).slice(0, 10);
}
// Nach dem Update auf die aufgeräumte Leiste: einmal fragen, was in die Seitenleiste soll (wer sie schon gewählt hat, wird nicht gefragt)
function maybeLeiste() {
  const d = wzLaden();
  if (!s.setupDone || d.leisteGewaehlt || d.leisteGefragt || locked || overlay || !win || win.isDestroyed()) return;
  d.leisteGefragt = true; wzSpeichern();
  innerPage('leiste');
}
// Seitenleiste selbst gewählt (Aufräumen 19.12.): werkzeuge.json { start, leiste, zuletzt }. Ohne Wahl gilt ein Vorschlag, und Lumen fragt einmal.
const WZ_PERSOENLICH = ['profil', 'passwoerter', 'tagesablauf', 'sicherung', 'zuhause', 'darstellung'];
const WZ_LEISTE_STANDARD = ['tagebuch', 'programm', 'aufgaben', 'notizen', 'kalender', 'mail'];
let wzDaten = null;
const wzFile = () => path.join(app.getPath('userData'), 'werkzeuge.json');
// Seit 23.12. ohne eigenes Symbol: Wer sie angeheftet hatte, findet an derselben Stelle die Seite, auf der sie jetzt stehen. Übriges fällt beim Lesen weg (wzGueltig).
const WZ_OHNE_SYMBOL = ['kurs', 'nachschlagen', 'fokuszeiten']; // öffnen sich über Suche, Links und Rechtsklick
const WZ_UMGEZOGEN = { kurs: 'programm', fokuszeiten: 'tagesablauf' };
function wzLaden() {
  if (!wzDaten) {
    try { wzDaten = sicher.lesenStreng(wzFile()) || {}; } catch { wzDaten = {}; }
    for (const f of ['start', 'leiste', 'zuletzt']) if (Array.isArray(wzDaten[f])) wzDaten[f] = [...new Set(wzDaten[f].map(k => WZ_UMGEZOGEN[k] || k))];
  }
  return wzDaten;
}
function wzSpeichern() { try { sicher.schreiben(wzFile(), JSON.stringify({ ...wzLaden(), start: wzCache || wzLaden().start })); } catch {} }
const wzGueltig = k => (WZ_ALLE.includes(k) || istWebApp(k)) && (!MESSENGER.includes(k) || messengerAn().includes(k)) && (k !== 'zuhause' || s.zuhauseSchutz) && !kindWeg(k);
function wzLeiste() {
  const d = wzLaden(), l = Array.isArray(d.leiste) ? d.leiste : [...WZ_LEISTE_STANDARD, ...messengerAn(), ...webAppsLaden().map(w => w.id)];
  return wzKappen([...new Set(l)].filter(wzGueltig));
}
// Bis 12 Werkzeuge; eigene Web-Apps zählen nicht mit (sie haben in der Seitenleiste einen eigenen Abschnitt, 21.12.)
const wzKappen = l => { let n = 0; return l.filter(k => istWebApp(k) || MESSENGER.includes(k) || ++n <= 12); }; // Messenger sind auch Web-Apps (21.12.)
// Neu hinzugefügt (Web-App, Messenger): gleich in die Seitenleiste, damit der Abschnitt dafür erscheint (Wunsch 21.12.)
function wzNeuDazu(k) {
  const d = wzLaden(); if (!Array.isArray(d.leiste) || d.leiste.includes(k)) return; // ohne eigene Wahl zeigt der Vorschlag sie schon
  d.leiste = [...d.leiste, k]; wzSpeichern();
}
// Unterteilte Seitenleiste ist der Standard für alle (Wunsch 21.12. spät); nur wer sie per Rechtsklick ausschaltet, hat alles in einem Block
const wzAbschnitt = () => wzLaden().webAppsAbschnitt !== false;
function wzZuletzt() { const l = wzLeiste(); return (wzLaden().zuletzt || []).filter(k => wzGueltig(k) && !l.includes(k) && !WZ_PERSOENLICH.includes(k)).slice(0, 3); }
function wzBenutzt(k) {
  if ((!WZ_ALLE.includes(k) && !istWebApp(k)) || WZ_PERSOENLICH.includes(k)) return; // Einstellungs-Seiten zählen nicht
  const d = wzLaden(); const z = [k, ...(d.zuletzt || []).filter(x => x !== k)].slice(0, 8);
  if (JSON.stringify(z) === JSON.stringify(d.zuletzt)) return;
  d.zuletzt = z; wzSpeichern(); layout();
}
function wzLeisteSetzen(l) {
  if (!Array.isArray(l)) return wzLeiste();
  const d = wzLaden(); d.leiste = wzKappen([...new Set(l.filter(k => typeof k === 'string' && (WZ_ALLE.includes(k) || istWebApp(k))))]); d.leisteGewaehlt = true;
  wzSpeichern(); layout(); return wzLeiste();
}
ipcMain.handle('leiste', (e, cmd, arg) => { // Seitenleiste wählen: «Alle Werkzeuge», Seitenleiste, Einrichtung, Einstellungen
  const u = e.sender.getURL() || '';
  if (!/^lumen:\/\/app\/(werkzeuge|seitenleiste|wizard|einstellungen|leiste)\.html/.test(u)) return null;
  if (cmd === 'get') return { leiste: wzLeiste(), gewaehlt: !!wzLaden().leisteGewaehlt, messenger: sichtbarAn() };
  if (cmd === 'setzen') return wzLeisteSetzen(arg);
  if (cmd === 'dazu' && typeof arg === 'string') return wzLeisteSetzen([...wzLeiste().filter(k => k !== arg), arg]);
  if (cmd === 'weg' && typeof arg === 'string') return wzLeisteSetzen(wzLeiste().filter(k => k !== arg));
  if (cmd === 'menu' && typeof arg === 'string' && (WZ_ALLE.includes(arg) || istWebApp(arg))) { // Rechtsklick auf ein Werkzeug
    const inL = wzLeiste().includes(arg), st = wzStart(), inS = st.includes(arg);
    Menu.buildFromTemplate([
      { label: 'Öffnen', click: () => { sidePanel = false; layout(); seiteOeffnen(arg); } },
      ...(istWebApp(arg) && seitenRechteVon(webappDef(arg).url) ? [{ label: 'Erlaubnisse zurücksetzen (Kamera, Mikrofon …)', click: () => { seitenRechteZuruecksetzen(seitenRechteVon(webappDef(arg).url)); const v = (inner && inner.name === arg && inner.view) || (waPark[arg] && waPark[arg].view); if (v && !v.webContents.isDestroyed()) v.webContents.reload(); } }] : []),
      { type: 'separator' },
      { label: inL ? 'Aus der Seitenleiste nehmen' : 'In die Seitenleiste', click: () => { wzLeisteSetzen(inL ? wzLeiste().filter(k => k !== arg) : [...wzLeiste(), arg]); wzSeiteNeu(); } },
      { label: inS ? 'Von der Startseite nehmen' : 'Auf die Startseite', enabled: inS || st.length < 10, click: () => { wzCache = inS ? st.filter(k => k !== arg) : [...st, arg]; wzSpeichern(); layout(); startNeuLaden(); wzSeiteNeu(); } },
      // Wunsch 21.12.: Reihenfolge per Ziehen; Web-Apps als eigener Abschnitt (Standard) oder frei verteilt
      { type: 'separator' },
      { label: 'Web-Apps als eigenen Abschnitt zeigen', type: 'checkbox', checked: wzAbschnitt(), click: m => { wzLaden().webAppsAbschnitt = m.checked; wzSpeichern(); layout(); } },
      { label: 'Zum Ordnen: Einträge in der Seitenleiste mit der Maus ziehen', enabled: false }
    ]).popup({ window: BrowserWindow.fromWebContents(e.sender) || win });
    return true;
  }
  return null;
});
function wzSeiteNeu() { try { if (inner && inner.name === 'werkzeuge' && !inner.view.webContents.isDestroyed()) inner.view.webContents.reload(); } catch {} }
function startNeuLaden() { for (const t of tabs) { try { if (t.view.webContents.getURL().startsWith('lumen://app/start')) t.view.webContents.reload(); } catch {} } }
ipcMain.handle('werkzeuge', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/werkzeuge')) return null;
  if (cmd === 'start') return wzStart();
  if (cmd === 'versteckt') return s.kind ? kinder.versteckt(s.kind) : [];
  if (cmd === 'messenger') return sichtbarAn();
  if (cmd === 'webapps') return webAppsLaden().map(w => ({ id: w.id, name: waName(w.name), host: w.host, stufe: dienste.stufe(w.url, dienstS()) }));
  if (cmd === 'webappPruefen') { const u = waAdresse(arg); return u ? { ...waPruefen(u), url: u } : { ok: false, leer: true }; }
  if (cmd === 'webappNeu') return webAppNeu(arg);
  if (cmd === 'webappWeg') return webAppWeg(String(arg || ''));
  if (cmd === 'beliebt') { const da = new Set(webAppsLaden().map(w => w.id)); return dienste.BELIEBT.map(x => ({ k: x.k, url: x.url, name: x.name, gruppe: x.gruppe || '', da: da.has('w_' + x.k), stufe: dienste.stufe(x.url, s) })).filter(x => x.stufe !== 'zu'); }
  if (cmd === 'paket') { const r = []; for (const x of dienste.BELIEBT.filter(x => x.gruppe === arg)) r.push(await webAppNeu({ k: x.k }, true)); waGeaendert(); return { ok: r.some(x => x.ok) }; }
  if (cmd === 'setzen' && Array.isArray(arg)) {
    wzCache = [...new Set(arg.filter(k => WZ_ALLE.includes(k) || istWebApp(k)))].slice(0, 10);
    wzSpeichern();
    layout(); startNeuLaden(); return wzCache;
  }
  return null;
});
ipcMain.handle('side', (e, cmd) => {
  if (!sideView || e.sender !== sideView.webContents) return null;
  if (cmd === 'auf' || cmd === 'zu') { sideOpen = cmd === 'auf'; if (!sideOpen) sidePanel = false; layout(); }
  if (cmd === 'panel' || cmd === 'panelZu') { sidePanel = cmd === 'panel' && !locked && !overlay; if (sidePanel) sideView.webContents.focus(); layout(); }
  return true;
});
function seiteOeffnen(arg) {
  const t = active();
  if (locked || (overlay && !(hilfeOffen() && SOS_HILFE.includes(arg)))) return;
  if (sidePanel) { sidePanel = false; layout(); }
  if (arg === 'leiste-waehlen') return innerPage('werkzeuge', '#leiste');
  if (arg === 'darstellung-sprache') return innerPage('darstellung', '#sprache');
  if (['tagebuch', 'bibel'].includes(arg)) wzBenutzt(arg);
  if (arg === 'tagebuch') openDiary(); else if (arg === 'verlaufSeite') openHistory(); else if (arg === 'bibel') { closeInner(); if (t) t.view.webContents.loadURL('lumen://app/bibel.html'); } else if (arg === 'settings') openSettings(); else if (SEITEN.includes(arg) || istWebApp(arg)) openPage(arg); else if (arg === 'webapp-neu') innerPage('werkzeuge', '#neu');
}
// Webseiten zoomen: ⌘+ / ⌘− / ⌘0, Trackpad und Knopf in der Leiste. Chromium merkt sich die Stufe je Webseite.
const ZOOM_STUFEN = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
function seiteZoom(r) {
  const t = active(); if (!t || inner) return; const wc = t.view.webContents;
  const f = wc.getZoomFactor(); let n = 1;
  if (r > 0) n = ZOOM_STUFEN.find(z => z > f + 0.01) || 3; else if (r < 0) n = [...ZOOM_STUFEN].reverse().find(z => z < f - 0.01) || 0.5;
  wc.setZoomFactor(n); zoomMelden(); zoomHinweis(Math.round(n * 100));
}
function zoomMelden() { const t = active(); if (win && !win.isDestroyed() && t) win.webContents.send('zoom', Math.round(t.view.webContents.getZoomFactor() * 100)); sendWerbe(); }
function zoomMenu() {
  const t = active(); if (!t) return; const p = Math.round(t.view.webContents.getZoomFactor() * 100);
  Menu.buildFromTemplate([{ label: 'Vergrössern', accelerator: 'CmdOrCtrl+Plus', click: () => seiteZoom(1) }, { label: 'Verkleinern', accelerator: 'CmdOrCtrl+-', click: () => seiteZoom(-1) }, { label: 'Originalgrösse (100 %)', accelerator: 'CmdOrCtrl+0', click: () => seiteZoom(0) }, { type: 'separator' }, { label: 'Jetzt: ' + p + ' %', enabled: false }]).popup({ window: win });
}
// Rechtsklick (Zwei-Finger-Klick) zum Kopieren und Einsetzen: überall in Lumen (Tabs, Lumen-Seiten, Adressleiste, Mail, Messenger, Karte)
const kmText = t => String(t || '').replace(/\s+/g, ' ').trim();
let kmBibel = null;
function kmBibelRef(q) { // «Joh 3,16», «1 Kor 13», «Psalm 23» → Bibelseite
  if (!kmBibel) { try { kmBibel = JSON.parse(fs.readFileSync(path.join(__dirname, 'ui', 'bibel', 'index.json'), 'utf8')); } catch { kmBibel = []; } }
  const m = /^\s*((?:[1-5]\s*\.?\s*)?[a-zäöüß]+)\.?\s*(\d{1,3})(?:\s*[,:.]\s*(\d{1,3}))?(?:\s*[-–]\s*\d{1,3})?\s*$/i.exec(q || '');
  if (!m) return null;
  const nm = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s.]/g, '');
  const n = nm(m[1]); if (n.length < 2) return null;
  const b = kmBibel.find(x => nm(x[2]) === n) || kmBibel.find(x => nm(x[1]).replace(/^das(\d)?buch(der|des)?/, '$1').startsWith(n));
  if (!b) return null;
  const c = Math.max(1, Math.min(+m[2], b[3])), v = +(m[3] || 0);
  return { ref: encodeURIComponent(b[2]) + '/' + c + (v ? '/' + v : ''), titel: b[2] + ' ' + c + (v ? ',' + v : '') };
}
const kmSprechen = new Set();
function kmVorlesen(wc, text) {
  const t = String(text || '').slice(0, 20000); if (!t) return;
  kmSprechen.add(wc.id); wc.once('did-start-navigation', () => kmSprechen.delete(wc.id));
  wc.executeJavaScript(`(()=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(${JSON.stringify(t)});u.lang=document.documentElement.lang||'de-DE';speechSynthesis.speak(u);})()`).catch(() => {});
}
function kmAufgabe(t) { const a = agLoad(), x = agClean({ t: t.slice(0, 200), datum: todayStr() }); if (x) { a.liste.push(x); agSave(); } }
function kmTagebuch(t, quelle) {
  const dd = diaryLoad(), d = dd.days[todayStr()] ||= {};
  d.notizen = ((d.notizen ? d.notizen + '\n\n' : '') + i18n.zitat(t.slice(0, 2000)) + (quelle ? ' (' + quelle + ')' : '')).slice(0, 20000);
  diarySave(); broadcastDiary();
}
const kmWortFile = () => path.join(app.getPath('userData'), 'meinwort.json');
function kmMeinWort() { try { const w = JSON.parse(fs.readFileSync(kmWortFile(), 'utf8')); return w && w.tag === todayStr() ? w : null; } catch { return null; } }
function bearbeitenPunkte(p, wc) {
  const f = p.editFlags || {}, items = [];
  for (const w of (p.dictionarySuggestions || []).slice(0, 4)) items.push({ label: w, click: () => wc.replaceMisspelling(w) });
  if (items.length) items.push({ type: 'separator' });
  items.push({ label: 'Widerrufen', role: 'undo', enabled: f.canUndo !== false }, { label: 'Wiederholen', role: 'redo', enabled: f.canRedo !== false }, { type: 'separator' },
    { label: 'Ausschneiden', role: 'cut', enabled: f.canCut !== false }, { label: 'Kopieren', role: 'copy', enabled: f.canCopy !== false }, { label: 'Einsetzen', role: 'paste', enabled: f.canPaste !== false },
    { label: 'Als reinen Text einsetzen', role: 'pasteAndMatchStyle', enabled: f.canPaste !== false }, { label: 'Alles auswählen', role: 'selectAll' });
  // Adresse und Kontakt aus «Mein Profil» (Zahlungsangaben bleiben beim Ausfüllen mit Touch ID)
  try {
    const st = pfS(), ad = st.available() ? st.adresse() : {};
    const N = [['given-name', 'Vorname'], ['family-name', 'Nachname'], ['street-address', 'Strasse'], ['address-line2', 'Adresszusatz'], ['postal-code', 'PLZ'], ['address-level2', 'Ort'], ['country', 'Land'], ['email', 'E-Mail'], ['tel', 'Telefon']];
    const sub = N.filter(([k]) => ad[k]).map(([k, l]) => ({ label: l + ': ' + String(ad[k]).slice(0, 40), click: () => wc.insertText(String(ad[k])) }));
    if (ad['given-name'] && ad['family-name']) sub.unshift({ label: 'Name: ' + ad['given-name'] + ' ' + ad['family-name'], click: () => wc.insertText(ad['given-name'] + ' ' + ad['family-name']) });
    items.push({ type: 'separator' }, sub.length ? { label: 'Aus «Mein Profil» einsetzen', submenu: sub } : { label: 'Aus «Mein Profil» einsetzen …', click: () => openPage('profil') });
  } catch {}
  if (process.platform === 'darwin') items.push({ label: 'Emoji und Symbole …', click: () => app.showEmojiPanel() });
  return items;
}
// Zwei-Finger-Klick: ein Menü für Tabs ('tab'), Lumen-Seiten ('lumen') und Mail/Messenger/Karte ('app')
async function kontextMenue(wc, p, art) {
  if (wc.isDestroyed()) return;
  const url = wc.getURL(), web = /^https?:/.test(url), items = [], sep = () => items.push({ type: 'separator' });
  const sel = String(p.selectionText || '').trim().slice(0, 4000), selK = kmText(sel);
  const darf = !locked && !overlay;
  if (p.isEditable) {
    items.push(...bearbeitenPunkte(p, wc)); sep();
  }
  if (sel && !p.isEditable) {
    items.push({ label: 'Kopieren', role: 'copy' }); sep();
    const kurz = selK.length > 28 ? selK.slice(0, 26) + '…' : selK;
    if (darf && selK.split(' ').length <= 4) items.push({ label: `«${kurz}» nachschlagen`, click: () => openPageQ('nachschlagen', selK) });
    if (darf) items.push({ label: 'Auswahl übersetzen', click: () => openPageQ('uebersetzer', selK) });
    if (darf && selK.length <= 200 && !(s.enabled && suchfilter.bad(selK))) items.push({ label: 'Mit Google suchen (gefiltert)', click: () => newTab('https://www.google.com/search?safe=active&q=' + encodeURIComponent(selK)) });
    items.push(kmSprechen.has(wc.id) ? { label: 'Vorlesen stoppen', click: () => { kmSprechen.delete(wc.id); wc.executeJavaScript('speechSynthesis.cancel()').catch(() => {}); } } : { label: 'Vorlesen', click: () => kmVorlesen(wc, sel) });
    sep();
    const br = kmBibelRef(selK);
    if (br && darf) items.push({ label: 'Bibelstelle öffnen: ' + br.titel, click: () => { closeInner(); const t = active(), u = 'lumen://app/bibel.html#' + br.ref; if (t && art === 'tab' && t.view.webContents === wc) wc.loadURL(u); else newTab(u); } });
    items.push({ label: 'Als Aufgabe merken', click: () => kmAufgabe(selK) });
    let quelle = ''; try { quelle = web ? new URL(url).hostname.replace(/^www\./, '') : ''; } catch {}
    // Bibel: Stelle aus der Adresse (#Buch/Kapitel)
    const bm = /^lumen:\/\/app\/bibel\.html#([^/]+)\/(\d+)/.exec(url);
    if (bm) quelle = decodeURIComponent(bm[1]) + ' ' + bm[2];
    items.push({ label: 'Ins Tagebuch übernehmen', click: () => kmTagebuch(selK, quelle) });
    if (bm) {
      sep();
      items.push({ label: 'Bibelvers kopieren mit Stellenangabe', click: () => clipboard.writeText(i18n.zitat(selK) + ' (' + quelle + ')') },
        { label: 'Vers als Wort für heute merken', click: () => { try { sicher.schreiben(kmWortFile(), JSON.stringify({ tag: todayStr(), text: selK.slice(0, 400), ref: quelle, bible: '#' + bm[1] + '/' + bm[2] })); } catch {} for (const w of require('electron').webContents.getAllWebContents()) if ((w.getURL() || '').startsWith('lumen://app/start')) w.reload(); } });
    }
    sep();
  }
  if (p.linkURL && /^(https?|mailto):/.test(p.linkURL)) {
    const l = p.linkURL, http = /^https?:/.test(l);
    if (http && darf) items.push({ label: 'Link in neuem Tab öffnen', click: () => { closeInner(); tabAus(wc, newTab(l)); } }, { label: 'Link im Hintergrund öffnen', click: () => tabAus(wc, newTab(l, true)) });
    { const hier = art === 'tab' && tabs.find(x => x.view.webContents === wc); if (http && darf && hier) items.push({ label: 'Link rechts daneben öffnen', click: () => { if (tabs.includes(hier)) teilen(hier.id, newTab(l, true).id); } }); }
    items.push({ label: 'Link kopieren', click: () => clipboard.writeText(l.replace(/^mailto:/, '')) });
    if (http) items.push({ label: 'Verknüpfte Datei speichern unter …', click: () => { dlFragenUrls.add(l); wc.downloadURL(l); } });
    if (http && darf) items.push({ label: 'QR-Code für diesen Link …', click: () => openPageQ('qr', l) });
    if (http) items.push({ label: 'Link als Lesezeichen sichern', enabled: !bookmarks.some(b => b.url === l), click: () => { bookmarks.push({ url: l, title: (kmText(p.linkText) || l).slice(0, 60) }); saveBookmarks(); sendTabs(); } },
      { label: 'Link später lesen', enabled: !spaeterHat(l), click: () => spaeterMerken(l, kmText(p.linkText)) },
      { label: 'Link per Mail senden', click: () => shell.openExternal('mailto:?subject=' + encodeURIComponent(kmText(p.linkText).slice(0, 80)) + '&body=' + encodeURIComponent(l)) });
    sep();
  }
  if (p.mediaType === 'image' && /^https?:/.test(p.srcURL || '') && !p.isEditable) {
    // Nur Bilder, die der Bildfilter freigegeben hat
    let ok = false; try { ok = await wc.executeJavaScript(`(()=>{const e=document.elementFromPoint(${+p.x},${+p.y});const i=e&&(e.tagName==='IMG'?e:e.closest&&e.closest('img'));return !!i&&i.getAttribute('data-kf')==='ok';})()`); } catch {}
    if (ok) {
      const src = p.srcURL;
      if (darf) items.push({ label: 'Bild in neuem Tab öffnen', click: () => { closeInner(); newTab(src); } });
      items.push({ label: 'Bild kopieren', click: () => wc.copyImageAt(p.x, p.y) }, { label: 'Bild sichern unter …', click: () => { dlFragenUrls.add(src); wc.downloadURL(src); } }, { label: 'Bildadresse kopieren', click: () => clipboard.writeText(src) });
      sep();
    }
  }
  if (!sel && !p.isEditable && !p.linkURL && p.mediaType !== 'image') {
    if (url.startsWith('lumen://app/start')) {
      if (darf) items.push({ label: 'Startseite anpassen …', click: () => innerPage('werkzeuge', '#leiste') }, { label: 'Darstellung …', click: () => openPage('darstellung') });
    } else if (art === 'tab') {
      items.push({ label: 'Zurück', enabled: wc.navigationHistory.canGoBack(), click: () => wc.navigationHistory.goBack() }, { label: 'Vorwärts', enabled: wc.navigationHistory.canGoForward(), click: () => wc.navigationHistory.goForward() }, { label: 'Neu laden', click: () => wc.reload() });
      if (web) {
        const hat = bookmarks.some(b => b.url === url); sep();
        items.push({ label: hat ? 'Lesezeichen entfernen' : 'Lesezeichen setzen', click: () => { const i = bookmarks.findIndex(b => b.url === url); if (i >= 0) bookmarks.splice(i, 1); else bookmarks.push({ url, title: (wc.getTitle() || url).slice(0, 60) }); saveBookmarks(); sendTabs(); } },
          { label: spaeterHat(url) ? 'Aus «Später lesen» entfernen' : 'Später lesen', click: () => spaeterUmschalten(wc) },
          { label: 'Link der Seite kopieren', click: () => clipboard.writeText(url) },
          ...(seitenRechteVon(url) ? [{ label: 'Erlaubnisse dieser Seite zurücksetzen (Kamera, Mitteilungen …)', click: () => { seitenRechteZuruecksetzen(seitenRechteVon(url)); wc.reload(); } }] : []),
          { label: 'QR-Code für diese Seite …', enabled: darf, click: () => openPageQ('qr', url) },
          { label: 'Im Lesemodus öffnen', enabled: darf, click: () => wc.executeJavaScript(readerJs()).catch(() => {}) });
        sep();
        items.push({ label: 'Seite auf Deutsch übersetzen', click: () => seiteUebersetzen(wc, i18n.sprache()) });
      } else sep();
      items.push(kmSprechen.has(wc.id) ? { label: 'Vorlesen stoppen', click: () => { kmSprechen.delete(wc.id); wc.executeJavaScript('speechSynthesis.cancel()').catch(() => {}); } }
        : { label: 'Seite vorlesen', click: async () => { let t = ''; try { t = await wc.executeJavaScript("((document.querySelector('article')||document.querySelector('main')||document.body).innerText||'').slice(0,20000)"); } catch {} kmVorlesen(wc, t); } },
        { label: 'Drucken …', click: () => wc.print() });
      sep();
      const z = Math.round(wc.getZoomFactor() * 100);
      items.push({ label: 'Zoom (jetzt ' + z + ' %)', submenu: [{ label: 'Vergrössern', click: () => seiteZoom(1) }, { label: 'Verkleinern', click: () => seiteZoom(-1) }, { label: 'Originalgrösse (100 %)', click: () => seiteZoom(0) }] });
    }
  }
  while (items.length && items[items.length - 1].type === 'separator') items.pop();
  while (items.length && items[0].type === 'separator') items.shift();
  for (let i = items.length - 1; i > 0; i--) if (items[i].type === 'separator' && items[i - 1].type === 'separator') items.splice(i, 1);
  if (items.length && !wc.isDestroyed()) Menu.buildFromTemplate(items).popup({ window: BrowserWindow.fromWebContents(wc) || win || undefined });
}
function bearbeitenMenue(wc) {
  const art = (wc.getURL() || '').startsWith('lumen://') ? 'lumen' : 'app';
  wc.on('context-menu', (ev, p) => kontextMenue(wc, p, (wc.getURL() || '').startsWith('lumen://') ? 'lumen' : art));
}
app.on('web-contents-created', (e, wc) => setImmediate(() => { if (!wc.isDestroyed() && wc.listenerCount('context-menu') === 0) bearbeitenMenue(wc); }));
// Google-Anmeldung: auch navigator.userAgent der Seite passend (Firefox), danach wieder die normale Kennung
app.on('web-contents-created', (e, wc) => wc.on('did-start-navigation', d => {
  try {
    if (!d || !d.isMainFrame || !ses || wc.session !== ses) return;
    const g = anmeldung.googleAnmeldung(d.url), ff = /Firefox\//.test(wc.getUserAgent());
    if (g && !ff) wc.setUserAgent(anmeldung.firefoxUA());
    else if (!g && ff) wc.setUserAgent(ses.getUserAgent());
  } catch {}
}));

// ---------- Anmeldefenster (OAuth-Popups) ----------
// «Mit Google/Apple/Microsoft anmelden» öffnet ein kleines Fenster (window.open mit Grösse) und erwartet,
// dass es mit der Seite reden und sich danach selbst schliessen kann. Als normaler Tab ging das nicht (20.12.).
// Das Fenster nutzt dieselbe Sitzung: Adressfilter, Suchfilter, Zeiten und Bildprüfung gelten genauso.
const anmeldeFenster = new Set();
function fensterAufHandler(wc, { url, disposition }) {
  if (messengerLink(url)) return { action: 'deny' };
  const popup = disposition === 'new-window' && (/^https:/.test(url) || url === 'about:blank' || url === '');
  if (popup && !locked && anmeldeFenster.size < 4) {
    return { action: 'allow', outlivesOpener: false, overrideBrowserWindowOptions: {
      width: 520, height: 680, minWidth: 360, minHeight: 420, parent: win || undefined, modal: false, show: true, autoHideMenuBar: true,
      backgroundColor: '#ffffff', title: i18n.t('Anmelden'),
      webPreferences: { preload: path.join(__dirname, 'ui', 'content-preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, nodeIntegrationInSubFrames: true, devTools: false }
    } };
  }
  // Neuer Tab mit Verbindung zur Seite (window.open ohne Grösse, Links mit target=_blank): Die Seite bekommt ihr Fenster
  // zurück und meldet nicht mehr «Pop-up blockiert»; Zahlungs-, 3-D-Secure- und Bankfenster finden zurück, leere
  // benannte Fenster für Formulare gehen (20.12.). Gleiche Sitzung und gleicher Preload: der Filter gilt genauso.
  const tabArt = ['foreground-tab', 'background-tab', 'new-window'].includes(disposition);
  if (tabArt && (/^https?:/.test(url) || url === 'about:blank' || url === '') && !locked && win && !win.isDestroyed()) {
    return { action: 'allow', outlivesOpener: true, overrideBrowserWindowOptions: { webPreferences: tabPrefs() },
      createWindow: o => tabAus(wc, newTab(url, disposition === 'background-tab', null, o && o.webContents)).view.webContents };
  }
  if (/^https?:/.test(url)) tabAus(wc, newTab(url, disposition === 'background-tab'));
  return { action: 'deny' };
}
function anmeldeFensterEinrichten(fw) {
  const fwc = fw.webContents;
  anmeldeFenster.add(fw);
  lumenLaedtImmer(fwc);
  fw.on('closed', () => anmeldeFenster.delete(fw));
  fwc.setWindowOpenHandler(d => fensterAufHandler(fwc, d));
  fwc.on('did-create-window', anmeldeFensterEinrichten);
  fwc.on('will-navigate', (ev, url) => { if (/^lumen:/i.test(url)) return ev.preventDefault(); if (!/^https?:/.test(url)) { ev.preventDefault(); appLinkOeffnen(fwc, url); } });
  // Immer zuerst die echte Adresse, dann der Titel: Den Titel wählt die Seite selbst, die Adresse nicht
  const titel = (t = fwc.getTitle()) => {
    if (fw.isDestroyed() || fwc.isDestroyed()) return;
    let wo = ''; try { const u = new URL(fwc.getURL()); wo = u.protocol === 'https:' ? u.host : u.protocol === 'http:' ? i18n.t('Nicht sicher') + ': ' + u.host : ''; } catch {}
    fw.setTitle([wo, String(t || '').replace(/\s+/g, ' ').slice(0, 80) || i18n.t('Anmelden')].filter(Boolean).join('  ·  '));
  };
  fwc.on('page-title-updated', (e, t) => { e.preventDefault(); titel(t); });
  for (const ev of ['did-navigate', 'did-navigate-in-page', 'did-finish-load']) fwc.on(ev, () => titel());
  titel();
}
// Links zu anderen Apps (discord://, zoommtg:// …): nie in einen anderen Browser oder in Systemteile. Sicherheit (21.12.):
// Früher öffnete jede Seite solche Links ungefragt und ohne Klick. Jetzt gehen nur die Rückwege nach einer Anmeldung
// (claude://, msauth.…, com.googleusercontent.apps.…) direkt; alles andere nur nach einem Klick oder Tastendruck in
// der Seite und nach der Rückfrage «Andere App öffnen?», wie in Chrome und Safari.
const letzteEingabe = new Map(); // webContents-ID → Zeit der letzten Eingabe (Klick, Taste, Tippen)
app.on('web-contents-created', (e, wc) => {
  const id = wc.id;
  wc.on('input-event', (ev, i) => { if (i && /^(mouseDown|mouseUp|keyDown|rawKeyDown|char|gestureTap|gestureTapDown)$/.test(i.type)) letzteEingabe.set(id, Date.now()); });
  wc.once('destroyed', () => { letzteEingabe.delete(id); appFrageZeit.delete(id); pkZuletztNein.delete(id); pkWartet.delete(id); });
});
const appFrageZeit = new Map();
async function appLinkOeffnen(wc, url) {
  url = String(url || '');
  if (!anmeldung.appLinkOk(url)) return false;
  if (anmeldung.appLinkDirekt(url)) { shell.openExternal(url).catch(() => {}); return true; }
  const jetzt = Date.now();
  if (!wc || wc.isDestroyed() || jetzt - (letzteEingabe.get(wc.id) || 0) > 5000) return false; // ohne Klick: nie
  if (jetzt - (appFrageZeit.get(wc.id) || 0) < 4000) return false; // keine Fragen-Flut
  appFrageZeit.set(wc.id, jetzt);
  if (/^mailto:/i.test(url)) { shell.openExternal(url).catch(() => {}); return true; } // Mail schreiben: wie bisher direkt, aber nur nach Klick
  let host = ''; try { host = new URL(wc.getURL()).hostname.replace(/^www\./, ''); } catch {}
  const schema = url.slice(0, url.indexOf(':')).slice(0, 40);
  const w = BrowserWindow.fromWebContents(wc) || win || undefined;
  const r = await dialog.showMessageBox(w, { type: 'question', buttons: [i18n.t('Öffnen'), i18n.t('Abbrechen')], defaultId: 1, cancelId: 1,
    message: i18n.t('Andere App öffnen?'), detail: (host ? host + ': ' : '') + i18n.t('Diese Seite möchte eine andere App öffnen') + ' (' + schema + ':).' });
  if (r.response !== 0) return false;
  shell.openExternal(url).catch(() => {});
  return true;
}
function anmeldeFensterZu() { for (const fw of [...anmeldeFenster]) { try { if (!fw.isDestroyed()) fw.close(); } catch {} } }


// ---------- Wie in Chrome und Safari (20.12.): Suchen auf der Seite, Fehlerseite, abgestürzte Tabs, Tabs wieder öffnen ----------
const FEHLER = 'lumen://app/fehler.html';
// Fehler, die keine eigene Seite brauchen: abgebrochen (-3), vom Lumen-Filter oder Werbeblocker gesperrt (-20, -27, die Sperrseite kommt selbst)
const FEHLER_STILL = new Set([-3, -20, -27]);
function fehlerArt(code) {
  if (code === -106) return 'offline';
  if ([-105, -137, -300, -302].includes(code)) return 'adresse';
  if (code <= -200 && code > -300) return 'zertifikat';
  if ([-7, -15, -21, -100, -101, -102, -104, -109, -118, -324].includes(code)) return 'verbindung';
  return 'andere';
}
const fehlerZiel = u => { try { const d = JSON.parse(decodeURIComponent(String(u).split('#')[1] || '')); return /^https?:\/\//i.test(d.url || '') ? d.url : ''; } catch { return ''; } };
const istFehlerSeite = u => String(u || '').startsWith(FEHLER);
function fehlerSeite(wc, d) {
  if (!wc || wc.isDestroyed()) return;
  wc.loadURL(FEHLER + '#' + encodeURIComponent(JSON.stringify(d))).catch(() => {});
}
function tabFehler(wc, code, text, url, isMain) {
  if (!isMain || FEHLER_STILL.has(code) || !/^https?:/i.test(String(url || '')) || lastBlocked.get(wc.id) === url) return;
  fehlerSeite(wc, { art: fehlerArt(code), code, text: String(text || '').slice(0, 80), url: String(url).slice(0, 4000) });
}
function tabAbsturz(wc, d) {
  if (!wc || wc.isDestroyed() || !d || d.reason === 'clean-exit') return;
  if (tabs.some(t => t.schlaeft && t.view.webContents === wc)) return; // absichtlich schlafen gelegt, kein Absturz
  const u = wc.getURL(), url = istFehlerSeite(u) ? fehlerZiel(u) : u;
  if (istFehlerSeite(u) && (wc.__abstuerze = (wc.__abstuerze || 0) + 1) > 2) return; // nie im Kreis
  setTimeout(() => fehlerSeite(wc, { art: d.reason === 'oom' ? 'speicher' : 'absturz', url: /^https?:/i.test(url) ? url : '' }), 300);
}
// Neu laden und Zurück auf der Fehlerseite: die eigentliche Seite nochmals laden bzw. an ihr vorbei zurück
function tabNeuLaden(wc) { if (!wc || wc.isDestroyed()) return; const u = wc.getURL(); if (istFehlerSeite(u) && fehlerZiel(u)) wc.loadURL(fehlerZiel(u)); else if (wc.isCrashed()) wc.loadURL(u || START); else wc.reload(); }
function tabZurueck(wc) {
  if (!wc || wc.isDestroyed()) return;
  const h = wc.navigationHistory;
  if (wc.getURL() === BETRUG && typeof h.getEntryAtIndex === 'function') return betrugZurueck(wc);
  if (istFehlerSeite(wc.getURL()) && typeof h.goBackPast === 'function') return h.goBackPast(fehlerZiel(wc.getURL())); // Android
  if (istFehlerSeite(wc.getURL()) && typeof h.getEntryAtIndex === 'function') { const i = h.getActiveIndex(), vor = i > 0 ? h.getEntryAtIndex(i - 1) : null; if (vor && fehlerZiel(wc.getURL()) === vor.url && h.canGoToOffset(-2)) return h.goToOffset(-2); }
  h.goBack();
}

// Auf der Seite suchen (⌘F): Suchfeld oben in der Leiste, Treffer zählt Chromium
function suchZiel() { if (inner && inner.view.webContents && !inner.view.webContents.isDestroyed()) return inner.view.webContents; const t = active(); return t && !t.view.webContents.isDestroyed() ? t.view.webContents : null; }
function suchenOeffnen() { if (locked || overlay || !win || win.isDestroyed()) return; vollbildEnde(); win.webContents.focus(); win.webContents.send('suchen', { auf: true }); }
function suchenZu() { for (const t of tabs) try { if (!t.view.webContents.isDestroyed()) t.view.webContents.stopFindInPage('clearSelection'); } catch {} try { if (inner) inner.view.webContents.stopFindInPage('clearSelection'); } catch {} if (win && !win.isDestroyed()) win.webContents.send('suchen', { zu: true }); }
function suchenBefehl(a) {
  const wc = suchZiel(); if (!wc || !a || typeof a !== 'object') return;
  const text = String(a.text || '').slice(0, 300);
  if (!text) { try { wc.stopFindInPage('clearSelection'); } catch {} if (win && !win.isDestroyed()) win.webContents.send('suchen', { treffer: 0, aktiv: 0 }); return; }
  if (!wc.__suchHaken) { wc.__suchHaken = true; wc.on('found-in-page', (e, r) => { if (win && !win.isDestroyed() && r && r.finalUpdate !== false) win.webContents.send('suchen', { treffer: r.matches || 0, aktiv: r.activeMatchOrdinal || 0 }); }); }
  try { wc.findInPage(text, { forward: !a.zurueck, findNext: !a.weiter }); } catch {}
}

// Zuletzt geschlossene Tabs (⇧⌘T) und die offenen Tabs über einen Neustart oder Absturz hinweg
const zuletztZu = [];
const tabsDatei = () => path.join(app.getPath('userData'), 'tabs.json');
const tabUrl = wc => { const t = tabs.find(x => x.view.webContents === wc); if (t && t.spaeter) return t.spaeter.u; const u = wc.getURL(); return istFehlerSeite(u) ? fehlerZiel(u) : u; };
const merkbar = u => /^https?:|^lumen:\/\/app\/bibel/.test(u || '');
function tabWiederOeffnen() { if (locked || overlay || !win) return; const x = zuletztZu.pop(); if (x) { closeInner(); newTab(x.u); } }
let tabsMerkenUhr = null;
function tabsMerkenBald() { clearTimeout(tabsMerkenUhr); tabsMerkenUhr = setTimeout(tabsMerken, 2500); }
function tabsMerken() {
  clearTimeout(tabsMerkenUhr); tabsMerkenUhr = null;
  if (!tabsGeladen || !win) return; // erst nach dem Wiederherstellen schreiben; ohne Fenster nicht mit leerer Liste überschreiben
  const liste = tabs.filter(t => lebt(t.view)).map(t => ({ u: tabUrl(t.view.webContents), ti: t.spaeter ? t.spaeter.ti : String(t.view.webContents.getTitle() || '').slice(0, 80), ...(t.fest ? { f: 1 } : t.gruppe ? { g: t.gruppe } : {}) })).filter(x => merkbar(x.u));
  try { sicher.schreiben(tabsDatei(), JSON.stringify({ at: Date.now(), tabs: tabOrdnung.merken(liste), gruppen })); } catch {}
}
let tabsGeladen = false;
function tabsVonFrueher() { let j = null; try { j = JSON.parse(fs.readFileSync(tabsDatei(), 'utf8')); } catch {} return tabOrdnung.lesen(j, merkbar); }

const tabPrefs = () => ({ session: ses, preload: path.join(__dirname, 'ui', 'content-preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, nodeIntegrationInSubFrames: true, devTools: false });
// fremdWc: schon von Chromium angelegter Tab einer Seite (window.open), behält die Verbindung zur öffnenden Seite
function newTab(url = START, hintergrund, spaeter, fremdWc) {
  const view = new WebContentsView(fremdWc ? { webPreferences: tabPrefs(), webContents: fremdWc } : { webPreferences: tabPrefs() });
  const t = { id: nextTabId++, view, gesehen: Date.now(), fremd: !!fremdWc, von: fremdWc ? activeId : null };
  tabs.push(t);
  win.contentView.addChildView(view);
  if (splash) win.contentView.addChildView(splash); // Startbild bleibt oben
  const wc = view.webContents;
  // Auch Seiten schliessen Tabs selbst (window.close: Werbung, Weiterleitungen, Bankfenster). Der Tab muss dann sofort aus der Liste,
  // vor allen anderen Zuhörern: Sonst brach die nächste Seite mit «Cannot read properties of undefined (getURL)» ab (23.12.).
  wc.prependOnceListener('destroyed', () => tabEntfernen(t.id));
  lumenLaedtImmer(wc);
  wc.setVisualZoomLevelLimits(1, 3).catch(() => {}); // Zoomen mit zwei Fingern auf dem Trackpad
  wc.on('focus', () => teilungFokus(t));
  wc.on('zoom-changed', (ev, dir) => { teilungFokus(t); seiteZoom(dir === 'in' ? 1 : -1); });
  wc.on('did-navigate', () => setTimeout(zoomMelden, 300));
  wc.setWindowOpenHandler(d => fensterAufHandler(wc, d)); // ⌘-Klick: neuer Tab im Hintergrund; Anmeldefenster als echtes kleines Fenster
  wc.on('did-create-window', anmeldeFensterEinrichten);
  wc.on('will-navigate', (ev, url) => { if (/^lumen:/i.test(url) && !/^lumen:/i.test(wc.getURL() || 'lumen:')) return ev.preventDefault(); if (url.startsWith('lumen://app/tagebuch')) { ev.preventDefault(); return openDiary(); } { const sv = privatLib.seiteVon(url); if (sv && pv().geschuetzt(sv)) { ev.preventDefault(); return seiteOeffnen(sv === 'verlauf' ? 'verlaufSeite' : sv); } } if (ev.isMainFrame !== false && messengerLink(url, wc)) return ev.preventDefault(); if (!/^(https?|lumen):/.test(url)) { ev.preventDefault(); if (ev.isMainFrame !== false) appLinkOeffnen(wc, url); } });
  wc.on('will-redirect', (ev, url, inPlace, mainFrame) => { if (/^lumen:/i.test(url)) return ev.preventDefault(); if ((ev.isMainFrame != null ? ev.isMainFrame : mainFrame) && /^https?:/.test(wc.getURL()) && messengerLink(url, wc)) ev.preventDefault(); }); // Umleitung einer Seite zu wa.me & Co.
  for (const evName of ['did-navigate', 'did-navigate-in-page', 'page-title-updated', 'did-start-loading', 'did-stop-loading']) wc.on(evName, sendTabs);
  wc.on('context-menu', (ev, p) => kontextMenue(wc, p, 'tab')); // Zwei-Finger-Klick
  wc.on('audio-state-changed', sendTabs); // Lautsprecher im Tab, sobald dort Ton läuft (21.12.)
  wc.on('update-target-url', (ev, url) => linkZiel(wc, url));
  wc.on('did-start-navigation', (d) => { if (linkText && d && d.isMainFrame !== false && !d.isSameDocument) linkZiel(wc, ''); });
  wc.on('did-fail-load', (ev, code, text, u, isMain) => tabFehler(wc, code, text, u, isMain)); // statt leerer Seite: Fehlerseite
  wc.on('render-process-gone', (ev, d) => tabAbsturz(wc, d)); // abgestürzter Tab: Hinweis und «Nochmals versuchen»
  wc.on('did-navigate', tabsMerkenBald);
  wc.on('did-start-loading', () => { t.schlaeft = false; }); // von anderswo neu geladen (z. B. Rechtsklick)
  wc.on('before-input-event', (ev, i) => { if (i.type === 'keyDown' && !i.meta && !i.control && (i.key.length === 1 || i.key === 'Backspace')) t.getippt = true; }); // angefangene Eingaben gehen nicht verloren
  wc.on('did-navigate', () => { t.getippt = false; delete wc.__lumenBp; bpSig.delete(wc); }); // neu geladene Seite: Verwischung ist weg, also frisch prüfen
  wc.on('did-navigate', (e, u) => recordHistory(wc, u));
  for (const ev of ['did-navigate', 'did-navigate-in-page']) wc.on(ev, (e, u) => { ermutigungPruefen(u); meldungLinkPruefen(u); freigabeLinkPruefen(u, wc).catch(() => {}); begleitenLinkPruefen(u, wc); });
  wc.on('did-navigate-in-page', (e, u, main) => { if (main && s.enabled && suchfilter.badUrl(u)) return suchSperre(wc, 'suche', suchfilter.queryOf(u)); if (main) recordHistory(wc, u); });
  wc.on('page-title-updated', (e, title) => updateHistoryTitle(wc.getURL(), title));
  if (spaeter) t.spaeter = { u: url, ti: String(spaeter.ti || '') }; // wiederhergestellter Tab: lädt erst, wenn man ihn anklickt (spart Speicher beim Start)
  else if (!fremdWc) wc.loadURL(url);
  if (hintergrund && activeId != null) { layout(); sendTabs(); } else activate(t.id);
  return t;
}
// Rechtsklick auf einen Tab (21.12.): stummschalten, neu laden, schliessen
function tabMenue(id) {
  const t = tabs.find(x => x.id === id);
  if (!t || locked || overlay || !lebt(t.view)) return;
  const wc = t.view.webContents, andere = tabs.filter(x => x !== t);
  Menu.buildFromTemplate([
    { label: wc.isAudioMuted() ? 'Ton des Tabs einschalten' : 'Tab stummschalten', click: () => { if (!wc.isDestroyed()) { wc.setAudioMuted(!wc.isAudioMuted()); sendTabs(); } } },
    { label: 'Neu laden', enabled: !t.spaeter, click: () => { if (!wc.isDestroyed()) wc.reload(); } },
    { type: 'separator' },
    ...(teilungSeite(t.id) ? teilungPunkte() : t.id === activeId ? [{ label: 'Neuen Tab rechts daneben öffnen', click: teilungNeuerTab }] : [{ label: 'Rechts daneben zeigen', click: () => teilen(activeId, t.id) }]),
    { type: 'separator' },
    { label: t.fest ? 'Tab loslösen' : 'Tab anheften', click: () => tabFest(t.id, !t.fest) },
    ...(t.fest ? [] : [{ label: 'Tab-Gruppe', submenu: [
      { label: 'Neue Gruppe …', click: () => gruppeNeu(t.id) },
      ...gruppen.filter(g => g.id !== t.gruppe).map(g => ({ label: gruppenName(g).replace(/&/g, '&&'), eigen: true, click: () => tabInGruppe(t.id, g.id) })),
      ...(t.gruppe ? [{ type: 'separator' }, { label: 'Aus der Gruppe nehmen', click: () => tabInGruppe(t.id, null) }] : [])
    ] }]),
    { type: 'separator' },
    { label: 'Tab schliessen', click: () => closeTab(t.id) },
    { label: 'Andere Tabs schliessen', enabled: andere.some(x => !x.fest), click: () => andere.filter(x => !x.fest).forEach(x => closeTab(x.id)) }
  ]).popup({ window: win });
}
// ---------- Tabs anheften und gruppieren (23.12.), Ordnung in lib/tab-ordnung.js ----------
let gruppen = []; // { id, name, farbe, zu }
const gruppenName = g => g.name || i18n.t('Gruppe ohne Namen');
function tabsOrdnen() {
  const r = tabOrdnung.ordnen(tabs, gruppen);
  tabs.splice(0, tabs.length, ...r.tabs); gruppen = r.gruppen;
}
function tabsGeaendert() { tabsOrdnen(); sendTabs(); tabsMerkenBald(); }
// Neuer Tab aus einer Seite heraus: gehört zur selben Gruppe wie sie
function tabAus(wc, neu) {
  const von = tabs.find(t => t.view.webContents === wc);
  if (von && von.gruppe && neu && neu !== von) { neu.gruppe = von.gruppe; tabsGeaendert(); }
  return neu;
}
function tabFest(id, an) { const t = tabs.find(x => x.id === id); if (!t || locked || overlay) return; t.fest = !!an; t.gruppe = null; tabsGeaendert(); }
function tabInGruppe(id, g) {
  const t = tabs.find(x => x.id === id); if (!t || locked || overlay || (g && !gruppen.some(x => x.id === g))) return;
  t.fest = false; t.gruppe = g || null; if (g && id === activeId) gruppen.find(x => x.id === g).zu = false; tabsGeaendert();
}
function gruppeNeu(id) {
  const t = tabs.find(x => x.id === id); if (!t || locked || overlay) return;
  const g = { id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: '', farbe: tabOrdnung.farbeNeu(gruppen), zu: false };
  gruppen.push(g); t.fest = false; t.gruppe = g.id; tabsGeaendert();
  if (win && !win.isDestroyed()) { win.webContents.focus(); win.webContents.send('gruppeName', g.id); } // gleich oben eintippen
}
function gruppeKlappen(id, zu) {
  const g = gruppen.find(x => x.id === id); if (!g || locked || overlay) return;
  g.zu = zu == null ? !g.zu : !!zu;
  const a = active();
  if (g.zu && a && a.gruppe === id) { // der offene Tab verschwindet mit: zum nächsten, den man noch sieht
    const i = tabs.indexOf(a), da = tabOrdnung.sichtbar(tabs, gruppen), n = da.find(t => tabs.indexOf(t) > i) || da[da.length - 1];
    if (n) activate(n.id); else newTab();
  }
  tabsGeaendert();
}
function gruppeMenue(id) {
  const g = gruppen.find(x => x.id === id); if (!g || locked || overlay) return;
  const drin = () => tabs.filter(t => t.gruppe === id), F = { gold: 'Gold', blau: 'Blau', gruen: 'Grün', rot: 'Rot', violett: 'Violett', grau: 'Grau' };
  Menu.buildFromTemplate([
    { label: g.zu ? 'Gruppe aufklappen' : 'Gruppe einklappen', click: () => gruppeKlappen(id) },
    { label: 'Neuer Tab in dieser Gruppe', click: () => { closeInner(); g.zu = false; const t = newTab(); t.gruppe = id; tabsGeaendert(); adresseFokus(); } },
    { label: 'Umbenennen …', click: () => { if (win && !win.isDestroyed()) { win.webContents.focus(); win.webContents.send('gruppeName', id); } } },
    { label: 'Farbe', submenu: tabOrdnung.FARBEN.map(f => ({ label: F[f], type: 'radio', checked: g.farbe === f, click: () => { g.farbe = f; tabsGeaendert(); } })) },
    { type: 'separator' },
    { label: 'Gruppe auflösen, Tabs behalten', click: () => { for (const t of drin()) t.gruppe = null; tabsGeaendert(); } },
    { label: 'Alle Tabs der Gruppe schliessen', click: () => drin().forEach(t => closeTab(t.id)) }
  ]).popup({ window: win });
}
// Liste der offenen Tabs mit Suche, dazu die eben geschlossenen (Knopf rechts neben den Tabs, ⇧⌘A)
let tabListe = null;
const TAB_LISTE_B = 372;
function tabListeZu() {
  if (!tabListe) return; const v = tabListe; tabListe = null;
  try { win.contentView.removeChildView(v); v.webContents.close(); } catch {}
}
function tabListeUmschalten() {
  if (tabListe) return tabListeZu();
  if (!win || win.isDestroyed() || locked || overlay || splash) return;
  vollbildEnde();
  const v = tabListe = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false } });
  v.setBackgroundColor('#00000000');
  v.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  v.webContents.on('will-navigate', ev => ev.preventDefault());
  v.webContents.on('did-finish-load', () => { if (tabListe === v) v.webContents.focus(); });
  v.webContents.on('blur', () => setTimeout(() => { if (tabListe === v && lebt(v) && !v.webContents.isFocused()) tabListeZu(); }, 150));
  v.webContents.loadURL('lumen://app/tabliste.html');
  win.contentView.addChildView(v); layout();
}
const tabListeDaten = () => ({ gruppen, tabs: tabs.filter(t => lebt(t.view)).map(tabState).map(({ id, title, url, active, fest, gruppe, ton }) => ({ id, title, url, active, fest, gruppe, ton })),
  zu: pv().gesperrt('verlauf') ? [] : zuletztZu.slice(-10).reverse() }); // der Verlauf ist privat und gerade zu: nichts Geschlossenes zeigen
function tabListeSenden() { if (lebt(tabListe)) tabListe.webContents.send('tabliste', tabListeDaten()); }
ipcMain.handle('tabliste', (e, cmd, arg) => {
  if (!lebt(tabListe) || e.sender !== tabListe.webContents) return null;
  if (cmd === 'daten') return tabListeDaten();
  if (cmd === 'zu') { tabListeZu(); const t = active(); if (t && !inner) t.view.webContents.focus(); return true; }
  if (locked || overlay) return null;
  if (cmd === 'oeffnen') { tabListeZu(); if (tabs.some(t => t.id === arg)) { closeInner(); activate(arg); active().view.webContents.focus(); } return true; }
  if (cmd === 'schliessen') { closeTab(arg); return true; }
  if (cmd === 'wieder') { const i = zuletztZu.findIndex(x => x.t === (arg && arg.t) && x.u === arg.u); if (i >= 0 && !pv().gesperrt('verlauf')) { const [x] = zuletztZu.splice(i, 1); tabListeZu(); closeInner(); newTab(x.u); } return true; }
  if (cmd === 'neu') { tabListeZu(); closeInner(); newTab(); adresseFokus(); return true; }
  return null;
});

// ---------- Später lesen (23.12.): spaeter-lesen.json, im Abgleich «spaeterlesen» ----------
let splListe = null;
const splDatei = () => path.join(app.getPath('userData'), 'spaeter-lesen.json');
function splLaden() { if (!splListe) { const j = sicher.lesenJson(splDatei()); splListe = lzLib.spaeterSauber(j && j.liste); } return splListe; }
function splSichern(l) { splListe = lzLib.spaeterSauber(l); try { sicher.schreibenJson(splDatei(), { liste: splListe }); } catch {} lzSeiteSenden(); }
const spaeterHat = url => splLaden().some(x => x.url === url && !x.gelesen);
function spaeterMerken(url, titel, min = 0) {
  if (!/^https?:/i.test(url || '')) return;
  const jetzt = Date.now(), alt = splLaden().find(x => x.url === url);
  splSichern([{ url, titel: titel || (alt && alt.titel) || url, at: jetzt, min: min || (alt && alt.min) || 0, gelesen: 0, geaendert: jetzt }, ...splListe.filter(x => x.url !== url)]);
}
async function spaeterUmschalten(wc) {
  if (!wc || wc.isDestroyed()) return;
  const url = wc.getURL(); if (!/^https?:/.test(url)) return;
  if (spaeterHat(url)) return splSichern(splListe.filter(x => x.url !== url));
  spaeterMerken(url, wc.getTitle());
  // Lesezeit aus der offenen Seite schätzen, nichts wird dafür geladen oder gespeichert
  let n = 0; try { n = await wc.executeJavaScript("((document.querySelector('article')||document.querySelector('main')||document.body).innerText||'').split(/\\s+/).length"); } catch {}
  const min = lzLib.minuten(n), x = splLaden().find(y => y.url === url);
  if (min && x) splSichern(splListe.map(y => y === x ? { ...y, min } : y));
}

// ---------- Seite «Lesezeichen und Später lesen», Ordner, Übernahme aus anderen Browsern ----------
const lzDarf = url => { try { return !(s.enabled && (filter.check(url, effS(), DATA) === 'block' || suchfilter.badUrl(url))); } catch { return true; } };
const lzBrowser = () => {
  const h = app.getPath('home'), A = process.env.LOCALAPPDATA || path.join(h, 'AppData', 'Local'), S = path.join(h, 'Library', 'Application Support');
  const orte = plattform.WIN ? { Chrome: path.join(A, 'Google', 'Chrome', 'User Data'), Edge: path.join(A, 'Microsoft', 'Edge', 'User Data'), Brave: path.join(A, 'BraveSoftware', 'Brave-Browser', 'User Data') }
    : { Chrome: path.join(S, 'Google', 'Chrome'), Edge: path.join(S, 'Microsoft Edge'), Brave: path.join(S, 'BraveSoftware', 'Brave-Browser') };
  const da = plattform.MAC ? ['Safari'] : [];
  for (const [n, o] of Object.entries(orte)) if (fs.existsSync(o)) da.push(n);
  return { da, orte };
};
function lzAusBrowser(name) {
  if (name === 'Safari') {
    const xml = require('child_process').execFileSync('/usr/bin/plutil', ['-convert', 'xml1', '-o', '-', path.join(app.getPath('home'), 'Library', 'Safari', 'Bookmarks.plist')], { maxBuffer: 80 << 20, timeout: 15000, stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8');
    return lzLib.ausSafariXml(xml);
  }
  const ort = lzBrowser().orte[name]; if (!ort) return null;
  const liste = []; // alle Profile
  for (const p of fs.readdirSync(ort).filter(x => /^(Default|Profile \d+)$/.test(x))) { try { liste.push(...lzLib.ausChrome(JSON.parse(fs.readFileSync(path.join(ort, p, 'Bookmarks'), 'utf8'))).liste); } catch {} }
  return { liste, spaeter: [] };
}
function lzUebernehmen(neu, quelle) {
  const r = lzLib.uebernehmen(bookmarks, neu.liste, quelle, lzDarf);
  if (r.dazu) { bookmarks = r.liste; saveBookmarks(); }
  const jetzt = Date.now(), sp = (neu.spaeter || []).filter(x => lzDarf(x.url) && !splLaden().some(y => y.url === x.url)).map((x, i) => ({ url: x.url, titel: x.title, at: jetzt - i, geaendert: jetzt }));
  if (sp.length) splSichern([...splListe, ...sp]);
  sendTabs();
  return { ok: true, dazu: r.dazu, doppelt: r.doppelt, gesperrt: r.gesperrt, spaeter: sp.length };
}
const lzSeiteDaten = () => ({ liste: bookmarks, ordner: lzLib.ordner(bookmarks), spaeter: splLaden(), browser: lzBrowser().da });
function lzSeiteSenden() { if (inner && inner.name === 'lesezeichen' && lebt(inner.view)) inner.view.webContents.send('lesezeichen', lzSeiteDaten()); }
function lzInOrdner(url, ordner) {
  const b = bookmarks.find(x => x.url === url); if (!b) return;
  const o = lzLib.ordnerName(ordner); if (o) b.ordner = o; else delete b.ordner;
  saveBookmarks(); sendTabs();
}
ipcMain.handle('lesezeichen', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/lesezeichen.html') || !inner || e.sender !== inner.view.webContents || locked || overlay) return null;
  const a = arg && typeof arg === 'object' ? arg : {};
  switch (cmd) {
    case 'daten': return lzSeiteDaten();
    case 'oeffnen': {
      const url = String(a.url || ''); if (!lzLib.urlOk(url)) return null;
      const x = splLaden().find(y => y.url === url);
      if (a.spaeter && x) splSichern(splListe.map(y => y === x ? { ...y, gelesen: Date.now(), geaendert: Date.now() } : y));
      closeInner(); const t = active(), leer = t && (t.view.webContents.getURL() || '').startsWith(START);
      if (leer) t.view.webContents.loadURL(url); else newTab(url);
      return true;
    }
    case 'aendern': { const b = bookmarks.find(x => x.url === a.url); if (!b) return null; const n = String(a.title || '').replace(/\s+/g, ' ').trim().slice(0, 120); if (n) b.title = n; lzInOrdner(b.url, a.ordner); return true; }
    case 'loeschen': bookmarks = bookmarks.filter(x => x.url !== a.url); saveBookmarks(); sendTabs(); return true;
    case 'ordnerName': { const neu = lzLib.ordnerName(a.neu); if (!neu || !a.alt) return null; for (const b of bookmarks) if (b.ordner === a.alt) b.ordner = neu; saveBookmarks(); sendTabs(); return true; }
    case 'ordnerAufloesen': for (const b of bookmarks) if (b.ordner === a.name) delete b.ordner; saveBookmarks(); sendTabs(); return true;
    case 'ordnerLoeschen': bookmarks = bookmarks.filter(b => !b.ordner || b.ordner !== a.name); saveBookmarks(); sendTabs(); return true;
    case 'gelesen': splSichern(splLaden().map(x => x.url === a.url ? { ...x, gelesen: a.an ? Date.now() : 0, geaendert: Date.now() } : x)); return true;
    case 'spaeterWeg': splSichern(splLaden().filter(x => x.url !== a.url)); return true;
    case 'gelesenLeeren': splSichern(splLaden().filter(x => !x.gelesen)); return true;
    case 'uebernehmen': {
      if (!lzBrowser().da.includes(a.browser)) return null;
      try { return lzUebernehmen(lzAusBrowser(a.browser), a.browser); }
      catch { return { ok: false, grund: a.browser === 'Safari' ? 'safari' : 'lesen' }; } // macOS lässt Safari-Daten nur mit «Festplattenvollzugriff» lesen
    }
    case 'datei': {
      const r = await dialog.showOpenDialog(win, { title: i18n.t('Lesezeichen aus einer Datei übernehmen'), properties: ['openFile'], filters: [{ name: i18n.t('Lesezeichen'), extensions: ['html', 'htm'] }] });
      if (r.canceled || !r.filePaths[0]) return { ok: false, grund: '' };
      try {
        if (fs.statSync(r.filePaths[0]).size > 40e6) throw new Error('gross');
        const neu = lzLib.ausHtml(fs.readFileSync(r.filePaths[0], 'utf8'));
        if (!neu.liste.length && !neu.spaeter.length) return { ok: false, grund: 'leer' };
        return lzUebernehmen(neu, i18n.t('Übernommen'));
      } catch { return { ok: false, grund: 'lesen' }; }
    }
  }
  return null;
});
// Lesezeichen-Leiste: Ordner als Menü, Rechtsklick auf ein Lesezeichen
const lzMenueTitel = b => String(b.title || b.url).slice(0, 60).replace(/&/g, '&&');
function lzOeffnen(url, neu) { if (locked || overlay || !lzLib.urlOk(url)) return; closeInner(); const t = active(); if (neu || !t) newTab(url); else t.view.webContents.loadURL(url); }
function lzOrdnerMenue(name) {
  const drin = bookmarks.filter(b => b.ordner === name); if (!drin.length || locked || overlay) return;
  Menu.buildFromTemplate([
    ...drin.slice(0, 60).map(b => ({ label: lzMenueTitel(b), eigen: true, click: (m, w, ev) => lzOeffnen(b.url, ev && (ev.metaKey || ev.ctrlKey)) })),
    ...(drin.length > 60 ? [{ label: 'Alle anzeigen …', click: () => openPage('lesezeichen') }] : []),
    { type: 'separator' },
    { label: 'Alle in Tabs öffnen', enabled: drin.length <= 20, click: () => { closeInner(); drin.forEach(b => newTab(b.url, true)); } },
    { label: 'Ordner bearbeiten …', click: () => innerPage('lesezeichen', '#ordner=' + encodeURIComponent(name)) }
  ]).popup({ window: win });
}
function lzMenue(url) {
  const b = bookmarks.find(x => x.url === url); if (!b || locked || overlay) return;
  Menu.buildFromTemplate([
    { label: 'Öffnen', click: () => lzOeffnen(url) }, { label: 'In neuem Tab öffnen', click: () => lzOeffnen(url, true) },
    { type: 'separator' },
    { label: 'In Ordner legen', submenu: [...lzLib.ordner(bookmarks).map(o => ({ label: o.replace(/&/g, '&&'), eigen: true, click: () => lzInOrdner(url, o) })), { label: 'Neuer Ordner …', click: () => innerPage('lesezeichen', '#url=' + encodeURIComponent(url)) }] },
    { label: 'Umbenennen …', click: () => innerPage('lesezeichen', '#url=' + encodeURIComponent(url)) },
    { label: 'Lesezeichen entfernen', click: () => { bookmarks = bookmarks.filter(x => x.url !== url); saveBookmarks(); sendTabs(); } }
  ]).popup({ window: win });
}

// ---------- Warnung vor Betrugsseiten (23.12.), Liste und Vergleich in lib/betrug.js ----------
const BETRUG_LISTE = process.env.LUMEN_BETRUG_URL || 'https://github.com/lumenapp-ch/Lumen/releases/download/betrugsliste/betrug.bin';
const betrugHolen = () => s.betrugWarnung !== false ? betrug.holen(u => net.fetch(u, { cache: 'no-store', credentials: 'omit' }), BETRUG_LISTE) : Promise.resolve(false);
// Die abgebrochene Seite selbst kann als leerer Eintrag im Verlauf stehen, wenn sie vor der Warnung ankam: Auch sie zählt nicht als Schritt.
function betrugEintrag(wc, i) { const d = betrugSeite.get(wc.id), u = (wc.navigationHistory.getEntryAtIndex(i) || {}).url; return u === BETRUG || !!(d && u === d.url); }
function betrugZurueck(wc) {
  const h = wc.navigationHistory;
  let i = h.getActiveIndex(); while (i >= 0 && betrugEintrag(wc, i)) i--;
  if (i >= 0) h.goToIndex(i); else wc.loadURL(START);
}
ipcMain.handle('betrug', (e, cmd) => {
  const wc = e.sender, d = betrugSeite.get(wc.id);
  if (!(wc.getURL() || '').startsWith(BETRUG)) return null;
  if (cmd === 'info') return { host: d ? d.host : '' };
  const h = wc.navigationHistory;
  if (cmd === 'zurueck') { betrugZurueck(wc); return true; }
  if (cmd === 'oeffnen' && d) { // die übrigen Regeln prüfen die Seite wie immer
    betrug.oeffnen(d.host);
    wc.once('did-navigate', () => { // die Warnung aus dem Verlauf nehmen, sonst führt «Zurück» wieder zu ihr
      for (let i = h.length() - 1; i >= 0; i--) if (i !== h.getActiveIndex() && betrugEintrag(wc, i)) h.removeEntryAtIndex(i);
    });
    wc.loadURL(d.url); return true;
  }
  return null;
});
function lesezeichenUmschalten(t) {
  if (!t || !lebt(t.view)) return;
  const url = t.view.webContents.getURL();
  if (!/^https?:/.test(url)) return;
  const i = bookmarks.findIndex(b => b.url === url);
  if (i >= 0) bookmarks.splice(i, 1); else bookmarks.push({ url, title: (t.view.webContents.getTitle() || url).slice(0, 60) });
  saveBookmarks(); sendTabs();
}
// Trackpad-Gesten (lib/wischen.js im Preload): Wischen mit zwei Fingern = zurück/vor, Zoom-Anzeige
ipcMain.on('geste', (e, d) => {
  const wc = e.sender, an = lookLoad().wischen !== false && !locked && !overlay;
  const istInner = !!(inner && inner.view.webContents === wc), t = tabs.find(x => x.view.webContents === wc), istTab = !!(t && vorneTabs().includes(t) && !inner);
  if (d && d.frage) { e.returnValue = !an ? { an: false } : istInner ? { an: true, zurueck: true, vor: false } : istTab ? { an: true, zurueck: wc.navigationHistory.canGoBack(), vor: wc.navigationHistory.canGoForward() } : { an: false }; return; }
  if (!an) return;
  if (istInner && d === 'zurueck') { innerZurueck(); if (win && !win.isDestroyed()) win.webContents.focus(); }
  else if (istTab && d === 'zurueck') wc.navigationHistory.goBack();
  else if (istTab && d === 'vor') wc.navigationHistory.goForward();
});
ipcMain.on('geste-zoom', (e, scale) => {
  const t = vorneTabs().find(x => x.view.webContents === e.sender); if (!t || !Number.isFinite(+scale)) return;
  zoomHinweis(Math.round(t.view.webContents.getZoomFactor() * Math.max(1, Math.min(5, +scale)) * 100));
});
function zoomHinweis(p) { if (win && !win.isDestroyed()) win.webContents.send('zoomHinweis', p); }
function activate(id) { if (id !== activeId) suchenZu(); activeId = id; { const t = tabs.find(x => x.id === id), g = t && t.gruppe && gruppen.find(x => x.id === t.gruppe); if (g) g.zu = false; } linkText = ''; for (const t of vorneTabs()) tabWecken(t); layout(); sendTabs(); zoomMelden(); }
// ---- Ermutigungen der Vertrauensperson (Link aus dem Lumen Begleiter) → still auf die Startseite ----
const ermFile = () => path.join(app.getPath('userData'), 'ermutigungen.json');
function ermutigungen() { try { const l = JSON.parse(fs.readFileSync(ermFile(), 'utf8')); return Array.isArray(l) ? l : []; } catch { return []; } }
function ermutigungPruefen(url) {
  const er = begleiter.ermutigungAus(url); if (!er) return;
  const l = ermutigungen(); if (l.some(x => x.t === er.t && x.d === er.d)) return;
  l.push({ ...er, at: Date.now() }); try { sicher.schreiben(ermFile(), JSON.stringify(l.slice(-50))); } catch {}
  mtZeigen('ermutigung', { title: 'Eine Ermutigung für dich', body: 'Sie steht jetzt auf deiner Startseite.' });
}
function ermutigungAktuell() { const l = ermutigungen(), x = l[l.length - 1]; return x && !x.weg && Date.now() - x.at < 14 * 86400000 ? { t: x.t, v: x.v, at: x.at, geschickt: x.geschickt || [], push: !!antwortHandys(x.v).length } : null; }
// Antwort darauf («Danke», «Bete für mich»): direkt aufs Handy, wenn die Vertrauensperson Sofort-Meldungen eingeschaltet hat,
// sonst als fertige Nachricht, die die Person selbst schickt. Bei mehreren verbundenen Handys nur an das mit dem Namen aus der Ermutigung.
function antwortHandys(von) {
  if (!pushBereit()) return [];
  const abos = meldungStatus().abos, n = String(von || '').trim().toLowerCase();
  return (abos.length === 1 ? abos : n ? abos.filter(a => String(a.g || '').toLowerCase().includes(n)) : []).map(a => a.id);
}
async function ermutigungAntwort(arg) {
  const x = ermutigungAktuell(); if (!x || !arg) return { ok: false };
  const text = String(arg.text || '').slice(0, 300), t = encodeURIComponent(text);
  if (arg.weg === 'push') {
    const an = antwortHandys(x.v); if (!an.length) return { ok: false };
    const r = await settings.waechterFrage({ cmd: 'meldung-antwort', k: String(arg.art), an });
    if (r.ergebnis !== 'ok' && r.ergebnis !== 'gerade') return { ok: false };
    const l = ermutigungen(), y = l.find(z => z.at === x.at && z.t === x.t);
    if (y) { y.geschickt = [...new Set([...(y.geschickt || []), String(arg.art)])]; try { sicher.schreiben(ermFile(), JSON.stringify(l)); } catch {} }
    return { ok: true };
  }
  if (!text) return { ok: false };
  if (arg.weg === 'whatsapp' && plattform.ANDROID) { shell.openExternal('whatsapp://send?text=' + t); return { ok: true }; } // am Handy die App, nicht WhatsApp Web
  if (arg.weg === 'whatsapp') { closeInner(); newTab('https://wa.me/?text=' + t); return { ok: true }; }
  if (arg.weg === 'sms') { shell.openExternal((plattform.ANDROID ? 'sms:?body=' : 'sms:?&body=') + t); return { ok: true }; }
  if (arg.weg === 'mail') { shell.openExternal(`mailto:${encodeURIComponent(s.reportEmail || '')}?subject=${encodeURIComponent(i18n.t('Danke für deine Worte'))}&body=${t}`); return { ok: true }; }
  clipboard.writeText(text);
  return { ok: true, kopiert: true };
}
// Tab schliessen: Fragt die Seite «Änderungen gehen verloren?» (beforeunload), erst nachfragen wie in Chrome (20.12.)
function closeTab(id, sofort) {
  const t = tabs.find(x => x.id === id);
  if (!t) return;
  if (!lebt(t.view)) return tabEntfernen(id);
  const wc = t.view.webContents;
  if (!sofort && vollbildWc === wc) { // zuerst das Vollbild beenden: Mit der Seite verschwände auch, wer das Fenster wieder verkleinert
    let weiter = () => { weiter = () => {}; closeTab(id); };
    wc.once('leave-html-full-screen', () => setImmediate(() => weiter())); setTimeout(() => weiter(), 800);
    return vollbildEnde();
  }
  if (!sofort && !t.spaeter && !locked && !wc.isCrashed() && /^https?:/.test(wc.getURL())) {
    if (t.schliesst) return;
    t.schliesst = true;
    try { t.letzteUrl = tabUrl(wc); t.letzterTitel = wc.getTitle(); } catch {}
    wc.close({ waitForBeforeUnload: true });
    return;
  }
  tabEntfernen(id);
}
function tabEntfernen(id) {
  const i = tabs.findIndex(t => t.id === id);
  if (i < 0) return;
  const partner = teilung && (id === teilung.l ? teilung.r : id === teilung.r ? teilung.l : null);
  if (partner) { teilung = null; teilerOben = ''; }
  const [t] = tabs.splice(i, 1);
  try { const u = t.letzteUrl || (t.spaeter ? t.spaeter.u : tabUrl(t.view.webContents)); if (merkbar(u)) { zuletztZu.push({ u, ti: t.letzterTitel || (t.spaeter ? t.spaeter.ti : lebt(t.view) ? t.view.webContents.getTitle() : '') || u, t: Date.now() }); if (zuletztZu.length > 25) zuletztZu.shift(); } } catch {}
  if (!win || win.isDestroyed()) return; // das ganze Fenster geht zu
  try { win.contentView.removeChildView(t.view); } catch {}
  const selbst = !lebt(t.view) && !t.schliesst; // die Seite hat sich selbst geschlossen: zurück zur Seite, die sie geöffnet hat
  try { if (!selbst) t.view.webContents.close(); } catch {}
  tabsOrdnen();
  if (!tabs.length) newTab();
  else if (activeId === id) activate(partner || (selbst && tabs.some(x => x.id === t.von) && t.von) || tabs[Math.min(i, tabs.length - 1)].id);
  else { if (partner) layout(); sendTabs(); }
  tabsMerkenBald();
}
// «Seite verlassen? Änderungen werden vielleicht nicht gespeichert.» Ohne diese Frage brach Electron das Weggehen still ab:
// Adresse, Lesezeichen und Zurück taten nichts (20.12.). Lumen selbst (Sperrseite, Startseite, Fehlerseite) setzt sich immer durch,
// sonst könnte eine Seite die Sperrseite verhindern.
function lumenLaedtImmer(wc) {
  const laden = wc.loadURL.bind(wc);
  wc.loadURL = (u, o) => { if (/^lumen:/.test(String(u))) wc.__zwang = Date.now(); return laden(u, o); };
  wc.on('will-prevent-unload', ev => verlassenFragen(wc, ev));
}
function verlassenFragen(wc, ev) {
  if ((wc.__zwang && Date.now() - wc.__zwang < 5000) || locked || overlay || !win || win.isDestroyed()) return ev.preventDefault();
  const t = tabs.find(x => x.view.webContents === wc);
  if (t && t.id !== activeId) activate(t.id);
  const fw = [...anmeldeFenster].find(f => !f.isDestroyed() && f.webContents === wc);
  const r = dialog.showMessageBoxSync(fw || win, { type: 'question', message: i18n.t('Diese Seite verlassen?'),
    detail: i18n.t('Was du hier eingegeben hast, wird vielleicht nicht gespeichert.'), buttons: [i18n.t('Verlassen'), i18n.t('Bleiben')], defaultId: 0, cancelId: 1 });
  if (r === 0) ev.preventDefault();
  else if (t) t.schliesst = false;
}
const active = () => tabs.find(t => t.id === activeId && lebt(t.view));

function toUrl(input) {
  const q = String(input || '').trim();
  if (!q) return START;
  if (/^https?:\/\//i.test(q)) return q;
  if (/^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(q)) return 'https://' + q;
  return 'https://www.google.com/search?safe=active&q=' + encodeURIComponent(q);
}

// Windows: Farbe der Fensterknöpfe an die Kopfzeile anpassen (meldet browser.html)
ipcMain.handle('titelfarbe', (e, f) => {
  if (!plattform.WIN || !win || win.isDestroyed() || e.sender !== win.webContents || !f) return;
  const ok = c => typeof c === 'string' && /^rgba?\([\d\s.,]+\)$|^#[0-9a-f]{3,8}$/i.test(c);
  const hex = c => { const m = /rgba?\((\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(c); return m ? '#' + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join('') : c; };
  if (ok(f.bg) && ok(f.fg)) try { win.setTitleBarOverlay({ color: hex(f.bg), symbolColor: hex(f.fg), height: 36 }); } catch {}
});
ipcMain.handle('ui', (e, cmd, arg) => {
  const t = active();
  switch (cmd) {
    case 'navigate': closeInner(); if (t && !locked && !overlay) { const ziel = toUrl(arg); getippt(t.view.webContents); if (s.enabled && (suchfilter.badUrl(ziel) || (!/^https?:/i.test(String(arg || '').trim()) && suchfilter.bad(arg)))) suchSperre(t.view.webContents, 'suche', suchfilter.queryOf(ziel) || arg); else t.view.webContents.loadURL(ziel); } break;
    case 'back': if (inner) { innerZurueck(); break; } if (t) tabZurueck(t.view.webContents); break;
    case 'forward': if (t) t.view.webContents.navigationHistory.goForward(); break;
    case 'reload': if (inner && webappDef(inner.name)) { const iw = inner.view.webContents; iw.__waVersuche = 0; if (iw.isCrashed() || iw.__waTimer || istFehlerSeite(iw.getURL())) waNeuLaden(iw, inner.name); else iw.reload(); break; } if (t) tabNeuLaden(t.view.webContents); break; // in einer Web-App lädt der Knopf die Web-App neu, nicht den Tab dahinter
    case 'stop': if (inner) inner.view.webContents.stop(); else if (t) t.view.webContents.stop(); break; // × statt ↻, solange eine Seite lädt
    case 'newTab': closeInner(); if (!locked && !overlay) { newTab(); adresseFokus(); } break;
    case 'suchen': if (e.sender === win.webContents) suchenBefehl(arg); break; // Suchfeld oben (⌘F)
    case 'suchenZu': if (e.sender === win.webContents) suchenZu(); break;
    case 'suchenAuf': if (e.sender === win.webContents) suchenOeffnen(); break;
    case 'tabWieder': tabWiederOeffnen(); break;
    case 'httpAnmelden': httpAnmeldenAntwort(e.sender, arg); break;
    case 'webSpracheBereit': if (wsWin && e.sender === wsWin.webContents) { wsBereit = true; for (const f of wsWarte.splice(0)) f(); } break;
    case 'webSpracheFertig': if (wsWin && e.sender === wsWin.webContents && arg) { const f = wsAuftraege.get(arg.id); if (f) { wsAuftraege.delete(arg.id); f(arg); } } break;
    case 'nachrichten': nachrMenu(); break;
    case 'openLink': if (typeof arg === 'string' && /^https?:\/\//.test(arg) && !locked && !overlay) { closeInner(); newTab(arg); } break;
    case 'closeTab': closeTab(arg); break;
    case 'tabStumm': { const t = tabs.find(x => x.id === arg); if (t && lebt(t.view)) { t.view.webContents.setAudioMuted(!t.view.webContents.isAudioMuted()); sendTabs(); } break; }
    case 'tabMenue': tabMenue(arg); break;
    case 'teilungAnteil': if (teilerView && e.sender === teilerView.webContents && geteilt() && Number.isFinite(arg)) { teilung.anteil = Math.max(0.05, Math.min(0.95, arg)); teilungZiehen(); } break;
    case 'teilungMenue': if (teilerView && e.sender === teilerView.webContents && geteilt()) Menu.buildFromTemplate(teilungPunkte()).popup({ window: win }); break;
    case 'moveTab': { if (!arg) break; const l = tabOrdnung.verschieben(tabs, arg.id, Number(arg.to)); tabs.splice(0, tabs.length, ...l); tabsOrdnen(); sendTabs(); try { tabsMerken(); } catch {} break; }
    case 'tabInGruppe': if (arg) tabInGruppe(arg.id, arg.gruppe); break;
    case 'gruppeKlappen': gruppeKlappen(arg); break;
    case 'gruppeMenue': gruppeMenue(arg); break;
    case 'gruppeName': { const g = gruppen.find(x => arg && x.id === arg.id); if (g) { g.name = tabOrdnung.nameSauber(arg.name); tabsGeaendert(); } break; }
    case 'tabListe': if (win && e.sender === win.webContents) tabListeUmschalten(); break;
    case 'lzOrdner': lzOrdnerMenue(arg); break;
    case 'lzMenue': lzMenue(arg); break;
    case 'lzInOrdner': if (arg) lzInOrdner(arg.url, arg.ordner); break;
    case 'innerZu': if (inner) { closeInner(false, true); win.webContents.focus(); } break; // × am eigenen Tab der Messenger-/Web-App-Ansicht
    case 'waTab': if (typeof arg === 'string' && waOffen.includes(arg) && webappDef(arg)) openPage(arg); break; // verdeckten Web-App-Tab wieder nach vorne holen
    case 'waZu': if (typeof arg === 'string' && waOffen.includes(arg)) { if (inner && inner.name === arg) closeInner(false, true); else waTabZu(arg); } break;
    case 'activate': closeInner(); activate(arg); break;
    case 'openSettings': openSettings(); break;
    case 'closeToBrowser': { if (inner && e.sender === inner.view.webContents) { closeInner(); win.webContents.focus(); break; } const bw = BrowserWindow.fromWebContents(e.sender); if (bw && bw !== win && !bw.isDestroyed()) bw.close(); if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } break; }
    case 'nurBegleiten': { // Einrichtung: «Ich will nur jemanden begleiten»
      if (!wizardWin || e.sender !== wizardWin.webContents || s.setupDone) break;
      try { sicher.schreiben(path.join(app.getPath('userData'), 'nur-begleiten.json'), JSON.stringify({ seit: Date.now() })); } catch {}
      wizardWin.close(); setTimeout(() => seiteOeffnen('begleiten'), 300); break;
    }
    case 'kindEinrichten': // Einrichtung: «Handy eines Kindes»
      if (plattform.ANDROID && wizardWin && e.sender === wizardWin.webContents && !s.setupDone) wizardWin.loadURL('lumen://app/kind.html#einrichten');
      break;
    case 'closeWizard': try { fs.unlinkSync(einrichtungOffen()); } catch {} if (wizardWin && !wizardWin.isDestroyed()) wizardWin.close(); setTimeout(maybeTour, 700); break; // Einführung direkt nach der Einrichtung
    case 'restart': app.relaunch(); app.exit(0); break;
    case 'updateNow': if (updateQuitAt) quitForUpdate(); break;
    case 'toggleBookmark': lesezeichenUmschalten(t); break;
    case 'removeBookmark': { const i = bookmarks.findIndex(b => b.url === arg); if (i >= 0) { bookmarks.splice(i, 1); saveBookmarks(); sendTabs(); } break; }
    case 'moveBookmark': {
      const from = bookmarks.findIndex(b => b.url === (arg && arg.url));
      const to = Math.max(0, Math.min(bookmarks.length - 1, Number(arg && arg.to)));
      if (from >= 0 && Number.isInteger(to) && from !== to) { const [b] = bookmarks.splice(from, 1); bookmarks.splice(to, 0, b); saveBookmarks(); sendTabs(); }
      break;
    }
    case 'openBookmark': if (arg && arg.startsWith('lumen://app/tagebuch')) { openDiary(); break; } closeInner(); if (t && !locked && !overlay && /^(https?:|lumen:\/\/app\/bibel)/.test(arg)) t.view.webContents.loadURL(arg); break;
    case 'openDownloads': openDownloads(); break;
    case 'openDiary': openDiary(); break;
    case 'openHistory': openHistory(); break;
    case 'openCalendar': openPage('kalender', 'Lumen – Kalender', 1040, 820); break;
    case 'reader': { const at = active(); if (at && /^https?:/.test(at.view.webContents.getURL()) && !locked && !overlay) at.view.webContents.executeJavaScript(readerJs()).catch(() => {}); break; }
    case 'openStatus': openPage('status', 'Lumen – Status', 640, 760); break;
    case 'openWarum': openPage('warum'); break;
    case 'openDatenschutz': openPage('datenschutz'); break;
    case 'openLizenzen': openPage('lizenzen'); break;
    case 'openPasswoerter': openPage('passwoerter'); break;
    case 'uebersetzen': uebersetzenMenu(t); break;
    case 'werbeblocker': werbeMenu(t); break;
    case 'schnellsuche': openPalette(); break;
    case 'assistent': asZuhoeren(true); break;
    case 'openMail': openPage('mail'); break;
    case 'openKarte': openPage('karte'); break;
    case 'home': closeInner(); if (!locked && !overlay) { if (t) t.view.webContents.loadURL(START); else newTab(); } break;
    case 'seite': seiteOeffnen(arg); break;
    case 'spaeterLesen': if (t && !inner && !locked && !overlay) spaeterUmschalten(t.view.webContents).then(sendTabs); break; // Menü «⋯» auf Android
    case 'openLook': openPage('darstellung', 'Lumen – Darstellung', 720, 820); break;
    case 'einfuehrungOeffne': einfuehrungOeffne(arg); break;
    case 'openHelp': openPage('hilfe', 'Lumen – Einführung', 760, 720); break;
    case 'sos': startSos(); break;
    case 'sosWon': if (Date.now() >= sosUntil()) { const e = sosEntry(); if (e) e.widerstanden = true; diaryLog(d => { d.siege = (d.siege || 0) + 1; }); broadcastDiary(); closeOverlay(); } break;
    case 'sosEnde': if (Date.now() >= sosUntil()) { closeOverlay(); if (arg === 'genug') { closeInner(); if (t) t.view.webContents.loadURL(START); if (win) win.minimize(); } } break; // nach der Pause von selbst
    case 'sosNote': return sosNote(arg);
    case 'move': return noteMove(arg);
    case 'helfer': return helferCmd(arg);
    case 'sosAnlauf': if (overlay === 'sos') { if (Date.now() < sosUntil()) sosHilfe = true; else closeOverlay(); } if (!locked) openPage('anlaufstellen'); break; // Notfall: mit echten Menschen reden ist ein guter Ausweg
    case 'wochenberichtDa': return berichtWeg.bereit() || !!s.reportEmail;
    case 'closeOverlay': if (overlay === 'sos' && Date.now() >= sosUntil()) closeOverlay(); break;
    case 'focusDone': {
      if (overlay !== 'focus') break;
      diaryLog(d => { (d.fokus ||= []).push({ zeit: new Date().toTimeString().slice(0, 5), art: 'long' }); });
      broadcastDiary();
      focus.browse = focus.kurz = 0;
      if (arg !== 'weiter' && t && /^https?:/.test(t.view.webContents.getURL())) t.view.webContents.loadURL(START);
      closeOverlay();
      break;
    }
    case 'downloads': return downloads.map(publicDl);
    case 'dlLoeschen': return dlLoeschen(arg);
    case 'dlAbbrechen': return dlAbbrechen(arg);
    case 'downloadFreigeben': return downloadFreigeben(arg);
    case 'downloadFragen': return downloadFragen(arg);
    case 'dlImmerFragen': if (typeof arg === 'boolean') { try { sicher.schreibenJson(dlFragenDatei(), { immer: arg }); } catch {} } return dlImmerFragen();
    case 'dlSichernUnter': return dlSichernUnter(arg);
    case 'downloadFragenInfo': return { push: pushBereit(), mail: !!s.reportEmail };
    case 'openDok': { const d = downloads.find(x => x.id === arg); if (d && d.path && /\.(pdf|txt|md)$/i.test(d.path)) { dkLoad(); dkErlaubt.add(d.path); openPageQ('dokumente', d.path); } break; }
    case 'showDownload': { const d = downloads.find(x => x.id === arg); if (d && d.path) shell.showItemInFolder(d.path); break; }
    case 'openDownload': { const d = downloads.find(x => x.id === arg); if (d && d.path) shell.openPath(d.path); break; }
    case 'zoom': seiteZoom(arg === 0 ? 0 : arg > 0 ? 1 : -1); break;
    case 'zoomMenu': zoomMenu(); break;
    case 'mehrMenu': mehrMenu(t); break; // «…» oben rechts (Aufräumen 19.12.)
    case 'profilMenu': profilMenu(); break;
    case 'profilbild': return profilBild();
    case 'timerStand': return tmStand(); // laufender Timer als kleine Anzeige oben in der Leiste, auf jedem Tab (Wunsch 19.12.)
    case 'openTimer': openPage('timer'); break;
    case 'state': return { tabs: tabs.filter(t => lebt(t.view)).map(tabState), gruppen, locked, usage: usageInfo(), bookmarks, overlay: overlay ? { mode: overlay, ...focusInfo(), kind: focusKind, until: sosUntil(), ...(() => { const e = sosEntry() || {}; return { vonSelbst: !!e.vonSelbst, gedanken: e.gedanken || '', ausloeser: e.ausloeser || [], gefuehle: e.gefuehle || [], drang: e.drang || 0 }; })() } : null };
  }
  return true;
});

// ---------- Aufräumen (19.12.): «…»-Menü und Profilbild oben rechts ----------
// Seltener gebrauchte Knöpfe der Leiste wohnen im «…»-Menü; das Profilbild öffnet «Mein Profil» und das Persönliche.
function mehrMenu(t) {
  if (locked || overlay) return;
  const url = t && !inner ? t.view.webContents.getURL() : '', web = /^https?:/.test(url);
  const z = t ? Math.round(t.view.webContents.getZoomFactor() * 100) : 100;
  const spaeter = f => () => setTimeout(f, 60); // zweites Menü erst, wenn das erste zu ist
  Menu.buildFromTemplate([
    { label: 'Auf der Seite suchen …', accelerator: 'CmdOrCtrl+F', registerAccelerator: false, enabled: !!t || !!inner, click: () => setTimeout(suchenOeffnen, 60) },
    { label: 'Geschlossenen Tab wieder öffnen', accelerator: 'CmdOrCtrl+Shift+T', registerAccelerator: false, enabled: zuletztZu.length > 0, click: tabWiederOeffnen },
    { label: 'Zwei Seiten nebeneinander', type: 'checkbox', checked: geteilt() && !inner, accelerator: 'Alt+CmdOrCtrl+S', registerAccelerator: false, enabled: !!t, click: teilungUmschalten },
    { type: 'separator' },
    { label: 'Lesemodus', accelerator: 'Shift+CmdOrCtrl+R', registerAccelerator: false, enabled: web, click: () => { if (t && !locked && !overlay) t.view.webContents.executeJavaScript(readerJs()).catch(() => {}); } },
    { label: t && bookmarks.some(b => b.url === url) ? 'Lesezeichen entfernen' : 'Lesezeichen setzen', accelerator: 'CmdOrCtrl+D', registerAccelerator: false, enabled: web, click: () => lesezeichenUmschalten(t) },
    { label: spaeterHat(url) ? 'Aus «Später lesen» entfernen' : 'Später lesen', accelerator: 'CmdOrCtrl+Shift+D', registerAccelerator: false, enabled: web, click: () => { if (t && lebt(t.view)) spaeterUmschalten(t.view.webContents); } },
    { label: 'Seite übersetzen …', enabled: web, click: spaeter(() => uebersetzenMenu(t)) },
    { label: 'Seitengrösse', enabled: web, submenu: [{ label: 'Vergrössern', click: () => seiteZoom(1) }, { label: 'Verkleinern', click: () => seiteZoom(-1) }, { label: 'Originalgrösse (100 %)', click: () => seiteZoom(0) }, { type: 'separator' }, { label: 'Jetzt: ' + z + ' %', enabled: false }] },
    { type: 'separator' },
    { label: 'Passwörter', accelerator: 'Alt+CmdOrCtrl+P', registerAccelerator: false, click: () => openPage('passwoerter') },
    { label: 'Verlauf', accelerator: 'CmdOrCtrl+Y', registerAccelerator: false, click: () => openHistory() },
    { label: 'Lesezeichen und Später lesen …', accelerator: 'Alt+CmdOrCtrl+B', registerAccelerator: false, click: () => openPage('lesezeichen') },
    { label: 'Downloads', click: () => openDownloads() },
    { label: 'Werbeblocker …', enabled: web, click: spaeter(() => werbeMenu(t)) },
    { type: 'separator' },
    { label: 'Rückmeldung geben …', click: () => openPage('rueckmeldung') }
  ]).popup({ window: win });
}
function profilBild() {
  const l = lookOut(); let foto = '';
  try { const st = pfS(); if (st.available()) foto = st.foto() || ''; } catch {}
  return { foto: typeof foto === 'string' && foto.startsWith('data:image/jpeg;base64,') ? foto : '', name: String(l.anzeigeName || '').slice(0, 40) };
}
function profilBildSenden() { try { if (win && !win.isDestroyed()) win.webContents.send('profilbild', profilBild()); } catch {} }
function profilMenu() {
  if (locked || overlay) return;
  const n = profilBild().name;
  Menu.buildFromTemplate([
    ...(n ? [{ label: n, enabled: false }, { type: 'separator' }] : []),
    { label: 'Mein Profil', click: () => openPage('profil') },
    { label: 'Passwörter', click: () => openPage('passwoerter') },
    ...(plattform.WIN ? [] : [{ label: 'Touch ID und Code', click: () => openPage('touchid') }]),
    { label: 'Meine Statistik', click: () => openPage('statistik') },
    { type: 'separator' },
    { label: 'Rückmeldung geben …', click: () => openPage('rueckmeldung') },
    { label: 'Einstellungen', click: () => seiteOeffnen('einstellungen') }
  ]).popup({ window: win });
}

// ---------- Werbeblocker: Menü am Schild-Knopf ----------
function werbeMenu(t) {
  const url = t && !inner ? t.view.webContents.getURL() : '';
  const i = werbe.info(/^https?:/.test(url) ? url : '');
  const neu = () => { if (t && /^https?:/.test(url)) t.view.webContents.reload(); sendWerbe(); };
  const items = [
    { label: i.an ? (i.heuteWerbung ? `Heute ${i.heuteWerbung} Werbungen und Tracker blockiert` : 'Werbeblocker ist an') : 'Werbeblocker ist aus', enabled: false }
  ];
  if (i.an && i.heuteCookies) items.push({ label: `${i.heuteCookies} Cookie-Hinweise abgelehnt`, enabled: false });
  items.push({ type: 'separator' });
  if (i.host && i.an) items.push({ label: 'Auf ' + i.host + ' blockieren', type: 'checkbox', checked: !i.ausnahme, click: m => { werbe.setzen('seite', m.checked, url); neu(); } });
  items.push({ label: 'Werbung und Tracker blockieren', type: 'checkbox', checked: i.an, click: m => { werbe.setzen('an', m.checked); neu(); } });
  items.push({ label: 'Cookie-Hinweise automatisch ablehnen', type: 'checkbox', checked: i.cookies, enabled: i.an, click: m => { werbe.setzen('cookies', m.checked); neu(); } });
  if (i.host && i.an && i.cookies && !i.ausnahme) items.push({ label: 'Cookie-Hinweis auf ' + i.host + ' selbst beantworten', sublabel: 'Wenn die Seite ohne Zustimmung leer bleibt', type: 'checkbox', checked: !!i.cookieSelbst, click: m => { werbe.setzen('cookieSeite', m.checked, url); neu(); } });
  if (i.ausnahmen.length) items.push({ type: 'separator' }, { label: 'Ausnahmen', submenu: i.ausnahmen.map(h => ({ label: h + ' wieder blockieren', click: () => { werbe.setzen('entfernen', h); neu(); } })) });
  items.push({ type: 'separator' }, { label: 'Läuft nur auf diesem Mac. Messenger, Karte und Zoom bleiben unberührt.', enabled: false });
  Menu.buildFromTemplate(items).popup({ window: win });
}
function sendWerbe() {
  const t = active(); const url = t && !inner ? t.view.webContents.getURL() : '';
  const i = werbe.info(/^https?:/.test(url) ? url : '');
  if (win && !win.isDestroyed()) win.webContents.send('werbeblocker', { an: i.an && !i.ausnahme, web: !!i.host });
}

// ---------- Schnellsuche (⌘K): Werkzeuge, Seiten, Lesezeichen, Bibelstellen, Einstellungen ----------
let palette = null;
function closePalette() {
  if (!palette) return;
  const v = palette; palette = null; afWeg();
  try { win.contentView.removeChildView(v); } catch {}
  try { v.webContents.close(); } catch {}
  const t = active();
  if (inner && inner.view.webContents && !inner.view.webContents.isDestroyed()) inner.view.webContents.focus(); else if (t) t.view.webContents.focus();
}

// ---------- Adressleiste: besuchte Seiten ergänzen und vorschlagen, wie Safari und Chrome (20.12.) ----------
// Beim Tippen ergänzt Lumen die passende, schon besuchte Adresse (markierter Rest, Enter öffnet sie);
// darunter bis zu 6 Vorschläge aus Verlauf und Lesezeichen. Gesperrte, gefilterte oder zugesperrte Seiten erscheinen nie.
// Alles bleibt auf dem Gerät; ist der Verlauf gelöscht, kommen nur noch Lesezeichen.
let vorView = null, vorRect = null, vorListe = [];
const ohneWww = h => String(h || '').toLowerCase().replace(/^www\./, '');
function vorschlagOk(u) {
  if (!/^https?:\/\//i.test(u)) return false;
  if (!s.enabled) return true;
  try { if (filter.check(u, effS(), DATA) === 'block') return false; } catch { return false; }
  try { if (suchfilter.badUrl(u)) return false; } catch {}
  try { if (dienste.stufe(u, dienstS()) === 'zu' || dienste.teilZu(u, dienstS()) || dienste.freigabeFuer(u, dienstS())) return false; } catch {}
  return true;
}
function adressVorschlaege(text) {
  const q = String(text || '').trim().toLowerCase();
  if (!q || q.length > 300 || /\s/.test(q) && q.length < 3) return [];
  const qs = q.replace(/^https?:\/\//, '').replace(/^www\./, '');
  const woerter = q.split(/\s+/).filter(Boolean);
  const m = new Map();
  const add = (key, url, weg, titel, t, lz, host) => {
    const e = m.get(key) || { url, weg, titel: '', n: 0, t: 0, lz: false, host };
    e.n++; if (t >= e.t) { e.t = t; e.url = url; } if (titel && !e.titel) e.titel = titel; if (lz) e.lz = true; m.set(key, e);
  };
  const eintrag = (u, ti, t, lz) => {
    let x; try { x = new URL(u); } catch { return; }
    if (!/^https?:$/.test(x.protocol)) return;
    const host = ohneWww(x.hostname) + (x.port ? ':' + x.port : '');
    const weg = host + (x.pathname === '/' ? '' : x.pathname.replace(/\/$/, '')) + x.search;
    add('s:' + weg, u, weg, ti, t, lz, false);
    add('h:' + host, x.origin + '/', host, '', t, false, true); // die Seite selbst (z. B. «youtube.com»)
  };
  const h = histLoad();
  for (let i = h.length - 1, k = 0; i >= 0 && k < 5000; i--, k++) if (h[i] && h[i].u) eintrag(h[i].u, h[i].ti || '', h[i].t || 0, false);
  for (const b of bookmarks) if (b && b.url) eintrag(b.url, b.title || '', 0, true);
  const jetzt = Date.now(), liste = [];
  for (const e of m.values()) {
    const prefix = e.weg.startsWith(qs), wortListe = (e.titel + ' ' + e.weg).toLowerCase().split(/[^\p{L}\p{N}]+/u);
    const titelPasst = !prefix && woerter.every(w => w.length >= 2 && wortListe.some(x => x.startsWith(w)));
    const teil = !prefix && !titelPasst && qs.length >= 3 && e.weg.includes(qs);
    if (!prefix && !titelPasst && !teil) continue;
    const alter = e.t ? (jetzt - e.t) / 86400000 : 60;
    e.punkte = (prefix ? 1000 : titelPasst ? 300 : 200) + (e.host ? 120 : 0) + Math.log2(1 + e.n) * 60 + Math.max(0, 60 - alter) + (e.lz ? 150 : 0) - e.weg.length * 0.5;
    liste.push(e);
  }
  liste.sort((a, b) => b.punkte - a.punkte);
  const raus = [];
  for (const e of liste) {
    if (raus.length >= 6) break;
    if (!vorschlagOk(e.url)) continue;
    if (raus.some(r => r.weg === e.weg)) continue;
    raus.push({ url: e.url, weg: e.weg, titel: String(e.titel || '').slice(0, 120), lz: e.lz, ergaenzt: null });
  }
  // Ergänzen nur mit dem besten Treffer, und nur wenn er mit dem Getippten beginnt
  // Solange noch der Name der Seite getippt wird, die Seite selbst ergänzen («s» → «srf.ch»), sonst die genaue Adresse
  for (const r of raus) r.ergaenzt = null;
  if (q === qs.slice(0, q.length)) {
    let i = qs.includes('/') ? -1 : raus.findIndex(r => !r.weg.includes('/') && r.weg.startsWith(qs));
    if (i < 0) i = raus.findIndex(r => r.weg.startsWith(qs));
    if (i >= 0) { const [r] = raus.splice(i, 1); r.ergaenzt = r.weg; raus.unshift(r); }
  }
  return raus;
}
function vorZu() {
  vorListe = []; vorRect = null;
  if (vorView) { const v = vorView; vorView = null; try { win.contentView.removeChildView(v); v.webContents.close(); } catch {} }
}
function vorZeigen(liste, rect) {
  if (!win || win.isDestroyed() || !liste.length || !rect || locked || overlay) return vorZu();
  const [w] = win.getContentSize();
  const x = Math.max(0, Math.round(+rect.x || 0)), breite = Math.max(260, Math.min(w - x - 8, Math.round(+rect.width || 500)));
  vorRect = { x, y: Math.round(+rect.y || 40), width: breite, height: 18 + liste.length * 46 };
  if (!vorView) {
    vorView = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false } });
    vorView.setBackgroundColor('#00000000');
    vorView.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    vorView.webContents.on('will-navigate', ev => ev.preventDefault());
    // Am Mac nimmt eine neu geladene Ansicht gern den Fokus: dann kam Enter nicht mehr in der Adressleiste an (21.12.).
    // Fokus sofort zurück in die Leiste, Tasten dorthin weiterreichen.
    vorView.webContents.on('focus', () => { if (win && !win.isDestroyed()) win.webContents.focus(); });
    vorView.webContents.on('before-input-event', (ev, inp) => {
      if (inp.type !== 'keyDown' || !win || win.isDestroyed()) return;
      ev.preventDefault(); win.webContents.focus(); win.webContents.send('adresseTaste', { key: inp.key, shift: !!inp.shift, meta: !!inp.meta, alt: !!inp.alt, control: !!inp.control });
    });
    const v = vorView;
    vorView.webContents.on('did-finish-load', () => { if (vorView === v) v.webContents.send('vorschlaege', { liste: vorListe, wahl: -1 }); });
    vorView.webContents.loadURL('lumen://app/vorschlaege.html');
  } else vorView.webContents.send('vorschlaege', { liste, wahl: -1 });
  layout();
}
function vorOeffnen(url) {
  vorZu();
  if (win && !win.isDestroyed()) win.webContents.send('adresseZu');
  const t = active(); closeInner();
  if (!t || locked || overlay || !/^https?:\/\//i.test(String(url || ''))) return;
  if (s.enabled && suchfilter.badUrl(url)) return suchSperre(t.view.webContents, 'suche', suchfilter.queryOf(url));
  getippt(t.view.webContents);
  t.view.webContents.loadURL(url);
}
ipcMain.handle('adresse', (e, cmd, arg) => {
  const vonLeiste = win && !win.isDestroyed() && e.sender === win.webContents, vonListe = vorView && e.sender === vorView.webContents;
  if (cmd === 'suche' && vonLeiste) { vorListe = adressVorschlaege(arg && arg.text); vorZeigen(vorListe, arg && arg.rect); return vorListe; }
  if (cmd === 'wahl' && vonLeiste) { if (vorView) vorView.webContents.send('vorschlaege', { liste: vorListe, wahl: Number(arg) }); return true; }
  if (cmd === 'zu' && vonLeiste) { vorZu(); return true; }
  if (cmd === 'oeffnen' && (vonListe || vonLeiste)) { const x = vorListe[Number(arg)]; if (x) vorOeffnen(x.url); return true; }
  return null;
});

// ---------- «Alles finden» (22.12.): eigene Sachen in der Schnellsuche (lib/alles-finden.js) ----------
// Kein Suchverzeichnis auf der Platte: Gesucht wird in den Daten, die Lumen ohnehin entschlüsselt im Speicher hat. Der dafür
// vorbereitete Text lebt nur, solange die Suche offen ist, und verschwindet beim Schliessen und beim Sperren.
// Gesperrte Bereiche (lib/privat.js) kommen gar nicht hinein. Nichts geht ins Netz, auch keine Anfrage an den Mail-Server.
const allesFinden = require('./lib/alles-finden');
const AF_KATEGORIEN = { ausweise: 'Ausweise', versicherungen: 'Versicherungen', vertraege: 'Verträge', finanzen: 'Finanzen und Steuern', gesundheit: 'Gesundheit', zeugnisse: 'Zeugnisse', wohnen: 'Wohnen', sonstiges: 'Sonstiges' };
let afKorpus = null, afApple = null, afFragt = false; // afApple: { t, termine } aus dem Apple-Kalender
function afWeg() { afKorpus = null; }
const afDa = name => fs.existsSync(path.join(app.getPath('userData'), name));
const AF_LESEN = {
  dateitresor() {
    if (!afDa(path.join('dateitresor', 'index.bin')) || dt().fehler()) return null; // noch kein Tresor: auch keinen anlegen
    const a = dt().daten(), kategorien = {};
    for (const k in AF_KATEGORIEN) kategorien[k] = i18n.t(AF_KATEGORIEN[k]);
    for (const k of a.kategorien) kategorien[k.id] = k.name;
    return { dokumente: a.dokumente, kategorien };
  },
  notizen: () => nzLoad(),
  kalender() {
    const T = termine(), bis = new Date(); bis.setFullYear(bis.getFullYear() + 1);
    return { termine: T.laden().termine, vorkommen: T.vorkommen(todayStr(), todayStr(bis)), apple: afApple ? afApple.termine : [] };
  },
  aufgaben: () => agLoad(),
  mail() { // nur die schon geladenen Listen (mail-liste.json), durch denselben Textfilter wie die Mail-Seite
    if (!mailLoad().konten.length) return null;
    const streng = s.strictness === 'strict' || riskNow(0), listen = {}, c = mailCacheLesen();
    for (const k in c) if (Array.isArray(c[k])) listen[k] = c[k].filter(m => m && !(s.enabled !== false && textfilter.bad((m.subject || '') + ' ' + (m.von || '') + ' ' + (m.vorschau || ''), streng)));
    return { listen };
  },
  tagebuch: () => diaryLoad(),
  kontakte: () => (afDa('kontakte.json') ? ktLoad() : null)
};
function afSuchen(q) {
  if (!afKorpus) {
    const roh = {};
    for (const b of allesFinden.BEREICHE) if (!pv().gesperrt(b)) { try { const r = AF_LESEN[b](); if (r) roh[b] = r; } catch (e) { console.error('Alles finden', b, e.message); } }
    afKorpus = allesFinden.korpus(roh);
  }
  const cfg = diaryLoad().config || {};
  return { gruppen: allesFinden.suchen(afKorpus, String(q || '').slice(0, 200)), zu: allesFinden.BEREICHE.filter(b => pv().gesperrt(b)), touchId: touchIdDa(), hatCode: pv().hatCode(),
    appleFehlt: !!cfg.appleCal && process.platform === 'darwin' && !pv().gesperrt('kalender') && (!afApple || Date.now() - afApple.t > 30 * 60000) };
}
// Termine aus dem Apple-Kalender (ein Jahr zurück und voraus), höchstens alle 30 Minuten; fragt nie nach der Erlaubnis
async function afAppleHolen() {
  if (!(diaryLoad().config || {}).appleCal || pv().gesperrt('kalender')) return false;
  const a = new Date(), b = new Date(); a.setFullYear(a.getFullYear() - 1); b.setFullYear(b.getFullYear() + 1);
  const r = await termineLib.appleLesen(todayStr(a), todayStr(b)), aus = termine().laden().appleAus || [];
  if (pv().gesperrt('kalender')) return false; // inzwischen gesperrt
  afApple = { t: Date.now(), termine: ((r && r.ok && r.events) || []).filter(t => !aus.includes(t.c)) };
  afWeg(); return true;
}
function afOffen() { privatGeoeffnet(); afWeg(); return { ok: true }; }

function openPalette() {
  if (!win || win.isDestroyed() || overlay || splash) return;
  if (palette) return closePalette();
  if (win.isMinimized()) win.restore(); win.show(); win.focus();
  palette = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false } });
  palette.setBackgroundColor('#00000000');
  palette.webContents.loadURL('lumen://app/schnellsuche.html');
  palette.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  palette.webContents.on('will-navigate', ev => ev.preventDefault());
  const v = palette;
  palette.webContents.on('did-finish-load', () => { if (palette === v) v.webContents.focus(); });
  palette.webContents.on('blur', () => setTimeout(() => { if (palette === v && !afFragt && win && win.isFocused() && !v.webContents.isDestroyed() && !v.webContents.isFocused()) closePalette(); }, 120));
  win.contentView.addChildView(palette);
  layout();
}
function schnellNavigieren(arg) {
  closeInner();
  if (locked || overlay) return;
  const ziel = toUrl(arg);
  const t = active();
  if (s.enabled && (suchfilter.badUrl(ziel) || (!/^https?:/i.test(String(arg || '').trim()) && suchfilter.bad(arg)))) { if (t) suchSperre(t.view.webContents, 'suche', suchfilter.queryOf(ziel) || arg); return; }
  if (t) getippt(t.view.webContents);
  if (t) t.view.webContents.loadURL(ziel); else newTab(ziel);
}
ipcMain.handle('schnellsuche', async (e, cmd, arg) => {
  if (!palette || e.sender !== palette.webContents) return null;
  if (cmd === 'daten') {
    const t = active(), url = t ? t.view.webContents.getURL() : '';
    return { messenger: sichtbarAn(), lesezeichen: bookmarks.slice(0, 300), tabs: tabs.map(x => ({ id: x.id, title: x.view.webContents.getTitle() || 'Neuer Tab', url: x.view.webContents.getURL(), aktiv: x.id === activeId })),
      gesperrt: !!locked, glaube: glaube(), web: /^https?:/.test(url) && !inner, werbe: werbe.info(/^https?:/.test(url) ? url : '') };
  }
  if (cmd === 'verlauf') {
    const q = String(arg || '').toLowerCase().trim(); if (q.length < 2 || pv().gesperrt('verlauf')) return []; // Verlauf ist privat und gerade zu
    const seen = new Set(), out = [];
    const h = histLoad();
    for (let i = h.length - 1; i >= 0 && out.length < 6; i--) {
      const x = h[i]; if (!x || !x.url || seen.has(x.url)) continue;
      if (((x.title || '') + ' ' + x.url).toLowerCase().includes(q)) { seen.add(x.url); out.push({ url: x.url, title: x.title || x.url }); }
    }
    return out;
  }
  // Eigene Sachen durchsuchen und dafür entsperren (gleiche Wege wie die Sperrseite privat.html)
  if (cmd === 'inhalte') return locked || overlay ? null : afSuchen(arg);
  if (cmd === 'apple') return afAppleHolen();
  if (cmd === 'touchid') {
    if (!touchIdDa()) return { ok: false };
    const v = palette; afFragt = true;
    let ok = false; try { ok = await bioPruefen('Deine privaten Sachen durchsuchen'); } finally { afFragt = false; }
    if (palette === v && !v.webContents.isDestroyed()) v.webContents.focus();
    return ok && palette === v ? afOffen() : { ok: false };
  }
  if (cmd === 'code') { const r = pv().codePruefen(arg); return r.ok ? afOffen() : r; }
  if (cmd === 'macpw') {
    if (pv().pausiert()) return { ok: false, pause: 5 };
    if (!(await macPasswortPruefen(arg))) { pv().fehlerZaehlen(); return { ok: false }; }
    return afOffen();
  }
  if (cmd === 'zu') { closePalette(); return true; }
  if (cmd !== 'los' || !arg || typeof arg !== 'object') return null;
  closePalette();
  const t = active();
  switch (arg.art) {
    case 'seite': {
      const k = String(arg.k || '');
      if (k === 'home') { closeInner(); if (!locked) { if (t) t.view.webContents.loadURL(START); else newTab(); } }
      else if (k === 'verlauf') openHistory();
      else if (k === 'downloads') openDownloads();
      else if (['status', 'hilfe', 'warum', 'verstehen', 'haus', 'datenschutz'].includes(k)) openPage(k);
      else if (k === 'sos') { if (!glaube()) startSos(); }
      else seiteOeffnen(k);
      break;
    }
    case 'einst': openSettings(String(arg.sec || '')); break;
    case 'url': if (typeof arg.url === 'string' && /^https?:\/\//i.test(arg.url)) schnellNavigieren(arg.url); break;
    case 'suche': if (typeof arg.q === 'string' && arg.q.trim()) schnellNavigieren(arg.q.slice(0, 500)); break;
    case 'tab': if (tabs.some(x => x.id === arg.id)) { closeInner(); activate(arg.id); } break;
    case 'bibel': closeInner(); if (!locked && typeof arg.ref === 'string' && /^[\w%.-]+(\/\d{1,3}){0,2}$/.test(arg.ref)) { const u = 'lumen://app/bibel.html#' + arg.ref; if (t) t.view.webContents.loadURL(u); else newTab(u); } break;
    case 'q': if (['nachschlagen', 'uebersetzer', 'rechner', 'qr'].includes(arg.seite)) openPageQ(arg.seite, arg.q); break;
    case 'fund': // Treffer aus den eigenen Sachen: Seite öffnen und genau dort hinspringen (die Seite selbst bleibt geschützt)
      if (locked || !allesFinden.BEREICHE.includes(arg.b) || typeof arg.id !== 'string' || arg.id.length > 400) break;
      if (arg.b === 'tagebuch') { if (kalDatum(arg.id)) { openDiary(); setTimeout(() => diaryWin && !diaryWin.isDestroyed() && diaryWin.webContents.send('do', 'goto:' + arg.id), 700); } }
      else if (taRuhtSeite(arg.b)) taZeigeRuhe(arg.b); // ruht gerade (Mein Tagesablauf)
      else innerPage(arg.b, '#zeige=' + encodeURIComponent(arg.id));
      break;
    case 'aktion':
      if (arg.k === 'neuerTab') { closeInner(); if (!locked) newTab(); }
      else if (arg.k === 'lesemodus') { if (t && /^https?:/.test(t.view.webContents.getURL()) && !locked) { closeInner(); t.view.webContents.executeJavaScript(readerJs()).catch(() => {}); } }
      else if (arg.k === 'lesezeichen') { closeInner(); win.webContents.send('do', 'toggleBookmark'); }
      else if (arg.k === 'werbeblocker') setTimeout(() => werbeMenu(active()), 50);
      break;
  }
  return true;
});

// ---------- Sprachassistent «Hey Lumen» (Wunsch 19.12.): Weckwort und feste Befehle, kein KI-Gespräch ----------
// Ein verborgenes Fenster hört zu (nur solange Lumen offen ist) und erkennt die Sprache mit Whisper auf dem Mac.
// Erst wenn «Hey Lumen» erkannt ist, geht der Satz hierher; die Karte (assistent.html) zeigt, was Lumen getan hat.
const assistentKern = require('./ui/assistent-kern.js');
const AS_STANDARD = { an: false, empf: 'mittel', vorlesen: true, ton: true, pause: false, stimme: '' };
let asFile = null, asCfg = null, asHoerer = null, asHoererBereit = false, asModellBereit = false, asJetzt = false, asTaste = false, asLeerT = null;
let asView = null, asViewBereit = false, asWarte = [], asOffen = false, asLetzt = null, asGesperrt = false, asPauseAlt = false;
const asLoad = () => { if (asCfg) return asCfg; asFile = path.join(app.getPath('userData'), 'assistent.json'); try { asCfg = { ...AS_STANDARD, ...sicher.lesenStreng(asFile) }; } catch { asCfg = { ...AS_STANDARD }; } return asCfg; };
const asSave = () => { try { sicher.schreiben(asFile, JSON.stringify(asCfg)); } catch {} };
const asModellDa = () => fs.existsSync(path.join(__dirname, 'ui', 'diktat', 'whisper-base', 'onnx', 'encoder_model_quantized.onnx'));
function asMikrofon() { if (process.platform !== 'darwin') return 'granted'; try { return systemPreferences.getMediaAccessStatus('microphone'); } catch { return 'granted'; } }
function asPause() { if (!asLoad().pause) return false; try { return !!(inSchlaf() || fzActive() || timerFokus); } catch { return false; } }
const asSoll = () => asLoad().an && !asGesperrt && !asPause() && asMikrofon() === 'granted' && asModellDa();
const asHoererSenden = m => { if (asHoerer && !asHoerer.isDestroyed() && asHoererBereit) asHoerer.webContents.send('assistent', m); };
function asStand() { const c = asLoad(); return { ...c, mikrofon: asMikrofon(), hoert: asSoll() && !!asHoerer && asModellBereit, laedt: asSoll() && !asModellBereit, pausiert: c.an && asPause(), modell: asModellDa(), mac: process.platform === 'darwin' }; }
function asStatusSenden() {
  const st = asStand();
  if (win && !win.isDestroyed()) win.webContents.send('assistent', { hoert: st.hoert, an: st.an });
  if (inner && inner.name === 'sprachassistent' && inner.view.webContents && !inner.view.webContents.isDestroyed()) inner.view.webContents.send('assistent', { stand: st });
}
function asHoererStart() {
  if (asHoerer && !asHoerer.isDestroyed()) return;
  asHoererBereit = false; asModellBereit = false;
  asHoerer = new BrowserWindow({ show: false, width: 200, height: 120, skipTaskbar: true, focusable: false,
    webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' } });
  const h = asHoerer;
  h.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  h.webContents.on('will-navigate', ev => ev.preventDefault());
  h.webContents.on('render-process-gone', () => { try { h.destroy(); } catch {} });
  h.on('closed', () => { if (asHoerer === h) { asHoerer = null; asHoererBereit = false; asModellBereit = false; } asStatusSenden(); });
  h.loadURL('lumen://app/assistent-hoerer.html');
}
function asHoererStopp() { clearTimeout(asLeerT); if (asHoerer && !asHoerer.isDestroyed()) asHoerer.close(); }
// Zuhören ein/aus nach Einstellung, Pause, Bildschirmsperre. Ohne Weckwort bleibt der Hörer nach ⌥ Leertaste noch 3 Minuten bereit.
function asAktualisieren() {
  if (asSoll()) { clearTimeout(asLeerT); asHoererStart(); asHoererSenden({ cmd: 'konfig', weck: true, empf: asLoad().empf }); }
  else if (asHoerer) {
    asHoererSenden({ cmd: 'konfig', weck: false, empf: asLoad().empf });
    if (!asTaste) { clearTimeout(asLeerT); asLeerT = setTimeout(() => { if (!asSoll() && !asTaste) asHoererStopp(); }, asGesperrt || !asLoad().an ? 0 : 180000); }
  }
  asStatusSenden();
}
// ⌥ Leertaste, Klick auf das Mikrofon oder das Licht: sofort zuhören, ohne Weckwort
async function asZuhoeren(ausTaste) {
  if (!win || win.isDestroyed()) return;
  if (!asModellDa()) return asZeigen({ zustand: 'fehler', titel: asT('Die Spracherkennung fehlt'), text: asT('Diese Lumen-Version wurde ohne Spracherkennung gebaut. Ein Update bringt sie mit.') });
  if (asMikrofon() !== 'granted') {
    let ok = false; try { ok = process.platform !== 'darwin' || await systemPreferences.askForMediaAccess('microphone'); } catch {}
    if (!ok) return asZeigen({ zustand: 'fehler', titel: asT('Kein Zugriff auf das Mikrofon'), text: asT('Erlaube ihn in den Systemeinstellungen › Datenschutz & Sicherheit › Mikrofon › Lumen.') });
  }
  asTaste = true; clearTimeout(asLeerT);
  asZeigen({ zustand: 'hoert', taste: !!ausTaste });
  asHoererStart();
  if (asHoererBereit) asHoererSenden({ cmd: 'jetzt' }); else asJetzt = true;
}
function asTasteEnde() { if (!asTaste) return; asTaste = false; asAktualisieren(); }
// ---------- Karte über dem Fenster ----------
function asViewSicher() {
  if (asView && asView.webContents && !asView.webContents.isDestroyed()) return asView;
  asViewBereit = false;
  asView = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false, autoplayPolicy: 'no-user-gesture-required' } });
  asView.setBackgroundColor('#00000000');
  asView.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  asView.webContents.on('will-navigate', ev => ev.preventDefault());
  asView.webContents.on('render-process-gone', () => { asSchliessen(); asView = null; });
  asView.webContents.loadURL('lumen://app/assistent.html');
  return asView;
}
function asAnKarte(m) { if (asView && asViewBereit && !asView.webContents.isDestroyed()) asView.webContents.send('assistent', m); else asWarte.push(m); }
function asZeigen(m) {
  if (!win || win.isDestroyed() || splash) return;
  if (palette) closePalette();
  const v = asViewSicher();
  if (!asOffen) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); asOffen = true; win.contentView.addChildView(v); layout(); v.webContents.focus(); }
  asAnKarte(m);
}
function asSchliessen() {
  asHoererSenden({ cmd: 'stumm', an: false }); asHoererSenden({ cmd: 'abbrechen' }); asTasteEnde();
  if (!asOffen) return; asOffen = false; asWarte = [];
  try { win.contentView.removeChildView(asView); } catch {}
  const t = active();
  if (inner && inner.view.webContents && !inner.view.webContents.isDestroyed()) inner.view.webContents.focus(); else if (t) t.view.webContents.focus();
}
function asKonfigKarte() { const c = asLoad(); asAnKarte({ konfig: { vorlesen: c.vorlesen, ton: c.ton, stimme: c.stimme } }); }
function asVomHoerer(m) {
  if (process.env.LUMEN_AS_DEBUG && m.art !== 'pegel') console.log('AS', JSON.stringify(m));
  switch (m.art) {
    case 'gestartet': asHoererBereit = true; asHoererSenden({ cmd: 'konfig', weck: asSoll(), empf: asLoad().empf }); if (asJetzt) { asJetzt = false; asHoererSenden({ cmd: 'jetzt' }); } break;
    case 'bereit': asModellBereit = true; asStatusSenden(); break;
    case 'geweckt': asZeigen({ zustand: 'hoert' }); break;
    case 'pegel': if (asOffen) asAnKarte({ zustand: 'pegel', p: +m.p || 0 }); break;
    case 'denkt': if (asOffen) asAnKarte({ zustand: 'denkt' }); break;
    case 'befehl': if (typeof m.text === 'string') asBefehl(m.text.slice(0, 600)); break;
    case 'nichts': if (asOffen) asAnKarte({ zustand: 'nichts' }); asTasteEnde(); break;
    case 'fehler':
      asTasteEnde();
      if (m.text === 'mikrofon') asZeigen({ zustand: 'fehler', titel: asT('Das Mikrofon liess sich nicht einschalten'), text: asT('Erlaube es in den Systemeinstellungen › Datenschutz & Sicherheit › Mikrofon › Lumen, oder schliesse eine andere App, die es gerade braucht.') });
      else if (asOffen) asAnKarte({ zustand: 'fehler', titel: asT('Die Spracherkennung konnte nicht starten'), text: asT('Versuche es nochmals.') });
      break;
  }
  return true;
}
const AS_SELBST = ['uhrzeit', 'datum', 'rechnen', 'vorlesen', 'hilfe', 'unbekannt'];
// Antworten in der Sprache von Lumen: deutscher Text mit {0}, {1} … als Schlüssel im Wörterbuch (i18n/*.json)
const asT = (s, ...a) => { let r = i18n.t(s); a.forEach((x, i) => { r = r.split('{' + i + '}').join(String(x)); }); return r; };
// Uhrzeit zum Vorlesen: auf Deutsch «9 Uhr 30» statt «09:30 Uhr», sonst so lassen
const asSprechZeit = t => i18n.sprache() === 'de' ? t.replace(/(\d\d):(\d\d) Uhr/, (m, h, mi) => +h + ' Uhr' + (+mi ? ' ' + +mi : '')) : t;
const asSeite = k => i18n.t(assistentKern.NAMEN[k] || k);
const AS_TAGE = { de: ['Heute', 'Morgen', 'Übermorgen'], fr: ['Aujourd’hui', 'Demain', 'Après-demain'], it: ['Oggi', 'Domani', 'Dopodomani'], en: ['Today', 'Tomorrow', 'The day after tomorrow'] };
async function asBefehl(text) {
  asTasteEnde();
  const b = assistentKern.verstehen(text, new Date(), i18n.sprache()), gesagt = String(text).replace(/[.。]+$/, '').trim().slice(0, 200);
  if (b.art === 'leer') { if (asOffen) asAnKarte({ zustand: 'nichts' }); return; }
  if (b.art === 'stopp') return asSchliessen();
  if (AS_SELBST.includes(b.art)) return asZeigen({ zustand: 'selbst', gesagt, befehl: b });
  let antwort;
  try { antwort = await asAusfuehren(b); } catch (err) { antwort = { art: 'warn', titel: asT('Das hat nicht geklappt'), text: String((err && err.message) || '') }; }
  if (antwort) asZeigen({ zustand: 'ergebnis', gesagt, antwort });
}
if (process.env.LUMEN_AS_DEBUG) global.lumenAsBefehl = asBefehl; // nur zum Prüfen ohne Mikrofon
const asNeuLaden = name => { if (inner && inner.name === name && inner.view.webContents && !inner.view.webContents.isDestroyed()) inner.view.webContents.reload(); };
const asUhr = ms => new Date(ms).toTimeString().slice(0, 5);
const asSperrAntwort = () => ({ art: 'info', titel: asT('Lumen ist gerade gesperrt'), text: asT('Das geht erst wieder, wenn die Sperre vorbei ist.') });
function asOeffnen(k) {
  const t = active();
  if (k === 'startseite') { closeInner(); if (!locked) { if (t) t.view.webContents.loadURL(START); else newTab(); } }
  else if (k === 'neuerTab') { closeInner(); if (!locked) newTab(); }
  else if (k === 'verlauf') openHistory();
  else if (k === 'downloads') openDownloads();
  else seiteOeffnen(k);
}
async function asAusfuehren(b) {
  const K = assistentKern;
  switch (b.art) {
    case 'oeffnen': {
      if ((locked || overlay) && !['verlauf', 'downloads'].includes(b.seite)) return asSperrAntwort();
      asOeffnen(b.seite);
      return { titel: b.seite === 'neuerTab' ? asSeite(b.seite) : asT('{0} ist offen', asSeite(b.seite)), schnellZu: true };
    }
    case 'zurueck': { const t = active(); if (inner) closeInner(); else if (t && t.view.webContents.navigationHistory.canGoBack()) t.view.webContents.navigationHistory.goBack(); return { titel: asT('Zurück'), schnellZu: true }; }
    case 'aufgabe': {
      if (b.termin && b.datum) { // Termin mit Datum: in den Lumen-Kalender (mit Erinnerung 30 Minuten vorher, wenn eine Zeit genannt ist)
        const r = termine().setzen({ t: b.t, datum: b.datum, von: b.zeit, ganz: !b.zeit, erin: b.zeit ? 30 : null });
        if (!r.ok) return { art: 'warn', titel: asT('Der Termin liess sich nicht speichern'), text: asT(r.error || '') };
        asLetzt = { art: 'termin', id: r.id }; asNeuLaden('kalender');
        const wann = K.datumText(b.datum, b.zeit, undefined, i18n.sprache());
        return { titel: asT('Termin gespeichert'), text: b.t + ' · ' + wann + (b.zeit ? '\n' + asT('Lumen erinnert dich 30 Minuten vorher.') : ''), knoepfe: [{ t: asT('Rückgängig'), a: 'rueck' }, { t: asT('Kalender'), a: 'oeffnen:kalender' }], sprich: asT('Termin gespeichert: {0}, {1}.', b.t, asSprechZeit(wann)) };
      }
      const x = agClean({ t: b.t, datum: b.datum, zeit: b.zeit }); if (!x) return null;
      agLoad().liste.push(x); agSave(); asLetzt = { art: 'aufgabe', id: x.id }; asNeuLaden('aufgaben'); asNeuLaden('kalender');
      const wann = K.datumText(x.datum, x.zeit, undefined, i18n.sprache());
      const titel = asT(b.termin ? 'Termin gespeichert' : x.zeit ? 'Erinnerung gespeichert' : 'Aufgabe gespeichert');
      return { titel, text: x.t + (wann ? ' · ' + wann : '') + (x.zeit ? '\n' + asT('Lumen erinnert dich mit einer Mitteilung.') : ''), knoepfe: [{ t: asT('Rückgängig'), a: 'rueck' }, { t: asT('Öffnen'), a: 'oeffnen:aufgaben' }], sprich: wann ? asT('Gespeichert: {0}, {1}.', x.t, asSprechZeit(wann)) : asT('Gespeichert: {0}.', x.t) };
    }
    case 'notiz': {
      const a = nzLoad(), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const worte = b.text.split(/\s+/), titel = worte.length <= 8 ? b.text : worte.slice(0, 6).join(' ') + ' …';
      const n = { id: nzId(), erstellt: Date.now(), geaendert: Date.now(), titel: titel.slice(0, 200), html: worte.length <= 8 ? '' : '<p>' + esc(b.text) + '</p>', ordner: '', pin: false };
      a.notizen.push(n); nzSave(true); asLetzt = { art: 'notiz', id: n.id }; asNeuLaden('notizen');
      return { titel: asT('Notiz gespeichert'), text: b.text, knoepfe: [{ t: asT('Rückgängig'), a: 'rueck' }, { t: asT('Öffnen'), a: 'oeffnen:notizen' }], sprich: asT('Notiert.') };
    }
    case 'timer': {
      const t = tmLoad();
      if (t.laeuft && t.laeuft.sperre && t.laeuft.phase === 'arbeit') return { art: 'info', titel: asT('Gerade läuft eine Lernzeit'), text: asT('Sie lässt sich nur auf der Wecker-Seite beenden.'), knoepfe: [{ t: asT('Wecker öffnen'), a: 'oeffnen:timer' }] };
      const l = { titel: b.titel || asT('Wecker'), arbeit: b.min, pause: 0, runden: 1, runde: 1, phase: 'arbeit', sperre: false };
      t.laeuft = l; tmPhase(l); tmSave(); tmSend(); asLetzt = { art: 'timer', start: l.start };
      const d = K.dauerText(b.min, i18n.sprache());
      return { titel: asT('Wecker läuft: {0}', d), text: (b.titel ? b.titel + ' · ' : '') + asT('fertig um {0} Uhr. Lumen meldet sich mit einem Ton.', asUhr(l.ende)), knoepfe: [{ t: asT('Abbrechen'), a: 'rueck' }, { t: asT('Wecker öffnen'), a: 'oeffnen:timer' }], sprich: asT('Wecker für {0} läuft.', d) };
    }
    case 'timerStopp': {
      const t = tmLoad(), l = t.laeuft;
      if (!l) return { art: 'info', titel: asT('Es läuft gerade kein Wecker'), schnellZu: false };
      if (l.sperre && l.phase === 'arbeit') return { art: 'info', titel: asT('Gerade läuft eine Lernzeit'), text: asT('Sie lässt sich nur auf der Wecker-Seite beenden.'), knoepfe: [{ t: asT('Wecker öffnen'), a: 'oeffnen:timer' }] };
      t.laeuft = null; timerFokus = null; clearTimeout(tmT); tmSave(); tmSend();
      return { titel: asT('Wecker beendet'), text: l.titel, sprich: asT('Wecker beendet.') };
    }
    case 'timerStand': {
      const l = tmLoad().laeuft; if (!l) return { art: 'info', titel: asT('Es läuft gerade kein Wecker') };
      const rest = Math.max(0, l.ende - Date.now()) / 60000, d = K.dauerText(rest >= 2 ? Math.round(rest) : Math.round(rest * 60) / 60, i18n.sprache());
      return { art: 'info', titel: asT('Noch {0}', d), text: l.titel + ' · ' + asT('fertig um {0} Uhr', asUhr(l.ende)), sprich: asT('Noch {0}.', d) };
    }
    case 'wecker': {
      const t = tmLoad(); if (t.wecker.length >= 20) return { art: 'info', titel: asT('Du hast schon 20 Wecker'), knoepfe: [{ t: asT('Wecker öffnen'), a: 'oeffnen:timer' }] };
      const w = { id: String(Date.now()), zeit: b.zeit, titel: '', tage: [], an: true }; t.wecker.push(w); tmSave(); tmSend(); asLetzt = { art: 'wecker', id: w.id };
      const wann = K.datumText(b.datum, b.zeit, undefined, i18n.sprache()), de = i18n.sprache() === 'de';
      return { titel: asT('Wecker gestellt: {0} Uhr', b.zeit), text: (wann ? wann.replace(/^./, c => c.toUpperCase()) + '. ' : '') + asT('Lumen muss dann offen sein.'), knoepfe: [{ t: asT('Rückgängig'), a: 'rueck' }, { t: asT('Wecker öffnen'), a: 'oeffnen:timer' }],
        sprich: de ? 'Wecker gestellt auf ' + +b.zeit.slice(0, 2) + ' Uhr' + (+b.zeit.slice(3) ? ' ' + +b.zeit.slice(3) : '') + '.' : asT('Wecker gestellt auf {0}.', b.zeit) };
    }
    case 'suche': {
      if (locked || overlay) return asSperrAntwort();
      setTimeout(() => { asSchliessen(); schnellNavigieren(b.q); }, 700);
      return { art: 'info', titel: asT('Ich suche nach «{0}»', b.q), text: asT('Gefiltert wie jede Suche in Lumen.'), schnellZu: true };
    }
    case 'q': {
      if (locked || overlay) return asSperrAntwort();
      setTimeout(() => { asSchliessen(); openPageQ(b.seite, b.q); }, 700);
      return { art: 'info', titel: asT(b.seite === 'uebersetzer' ? 'Übersetzer: «{0}»' : 'Nachschlagen: «{0}»', b.q), schnellZu: true };
    }
    case 'notfall': {
      if (glaube()) return { art: 'info', titel: asT('Atme ruhig durch'), text: asT('Du bist nicht allein. Halte kurz inne und sprich ein Gebet oder schreib auf, was dich bewegt.'), knoepfe: [{ t: asT('Tagebuch'), a: 'oeffnen:tagebuch' }, { t: asT('Heute'), a: 'oeffnen:heute' }] };
      asSchliessen(); startSos(); return null;
    }
    case 'wetter': {
      await wxRefresh().catch(() => {}); const w = wxLoad();
      if (!w.ort) return { art: 'info', titel: asT('Für das Wetter brauche ich deinen Ort'), text: asT('Lege ihn einmal auf der Seite «Wetter» fest.'), knoepfe: [{ t: asT('Wetter öffnen'), a: 'oeffnen:wetter', p: true }] };
      const d = w.daten; if (!d || !d.daily) return { art: 'info', titel: asT('Das Wetter ist gerade nicht erreichbar'), text: asT('Ohne Internet kann Lumen es nicht abfragen.') };
      const i = Math.min(b.tag || 0, d.daily.time.length - 1), code = i18n.t((WX_CODES[d.daily.weather_code[i]] || [''])[0]);
      const max = Math.round(d.daily.temperature_2m_max[i]), min = Math.round(d.daily.temperature_2m_min[i]), regen = d.daily.precipitation_probability_max ? d.daily.precipitation_probability_max[i] : null;
      const tag = i <= 2 ? (AS_TAGE[i18n.sprache()] || AS_TAGE.de)[i] : asT('Am {0}', d.daily.time[i]), jetzt = i === 0 && d.current ? Math.round(d.current.temperature_2m) : null;
      return { art: 'info', gross: (jetzt != null ? jetzt : max) + '°', titel: w.ort.name + (code ? ': ' + code : ''), text: asT('{0} {1}° bis {2}°', tag, min, max) + (regen != null ? asT(', Regenrisiko {0} %', regen) : ''), knoepfe: [{ t: asT('Wetter öffnen'), a: 'oeffnen:wetter' }],
        sprich: asT('{0} in {1}: {2}{3} bis {4} Grad', tag, w.ort.name, code ? code + ', ' : '', min, max) + (regen != null && regen >= 30 ? asT(', Regenrisiko {0} Prozent', regen) : '') + '.' };
    }
    case 'aus': {
      asLoad().an = false; asSave(); asAktualisieren();
      return { art: 'info', titel: asT('Ich höre nicht mehr zu'), text: asT('Einschalten: Werkzeuge › Sprachassistent. Mit ⌥ Leertaste hörst du mich trotzdem jederzeit einmal.'), knoepfe: [{ t: asT('Einstellungen'), a: 'oeffnen:sprachassistent' }] };
    }
  }
  return null;
}
function asKnopf(a) {
  if (a === 'rueck') {
    const l = asLetzt; asLetzt = null; if (!l) return null;
    if (l.art === 'aufgabe') { const g = agLoad(); g.liste = g.liste.filter(x => x.id !== l.id); agSave(); asNeuLaden('aufgaben'); return { art: 'info', titel: asT('Aufgabe entfernt') }; }
    if (l.art === 'termin') { termine().loeschen(l.id); asNeuLaden('kalender'); return { art: 'info', titel: asT('Termin entfernt') }; }
    if (l.art === 'notiz') { const z = nzLoad(); z.notizen = z.notizen.filter(x => x.id !== l.id); nzSave(true); asNeuLaden('notizen'); return { art: 'info', titel: asT('Notiz entfernt') }; }
    if (l.art === 'wecker') { const t = tmLoad(); t.wecker = t.wecker.filter(x => x.id !== l.id); tmSave(); tmSend(); return { art: 'info', titel: asT('Wecker entfernt') }; }
    if (l.art === 'timer') { const t = tmLoad(); if (t.laeuft && t.laeuft.start === l.start && !t.laeuft.sperre) { t.laeuft = null; clearTimeout(tmT); tmSave(); tmSend(); } return { art: 'info', titel: asT('Wecker abgebrochen') }; }
    return null;
  }
  const m = /^(oeffnen|rechner):(.{1,300})$/.exec(a); if (!m) return null;
  asSchliessen();
  if (m[1] === 'oeffnen' && /^[a-zA-Z]+$/.test(m[2])) { if (!(locked || overlay)) asOeffnen(m[2]); }
  else if (m[1] === 'rechner') openPageQ('rechner', m[2]);
  return null;
}
ipcMain.handle('assistent', async (e, cmd, arg) => {
  const wc = e.sender, url = wc.getURL() || '';
  if (asHoerer && !asHoerer.isDestroyed() && wc === asHoerer.webContents) return cmd === 'hoerer' && arg && typeof arg === 'object' ? asVomHoerer(arg) : null;
  if (asView && asView.webContents && wc === asView.webContents) {
    if (cmd === 'bereit') { asViewBereit = true; asKonfigKarte(); const w = asWarte; asWarte = []; for (const m of w) asAnKarte(m); return true; }
    if (cmd === 'zu') { asSchliessen(); return true; }
    if (cmd === 'hoeren') { asZuhoeren(false); return true; }
    if (cmd === 'spricht') { asHoererSenden({ cmd: 'stumm', an: !!arg }); return true; }
    if (cmd === 'knopf') return asKnopf(String(arg || ''));
    return null;
  }
  if (url.startsWith('lumen://app/sprachassistent')) {
    if (cmd === 'stand') return asStand();
    if (cmd === 'setzen' && arg && typeof arg === 'object') {
      const c = asLoad();
      if ('an' in arg) { c.an = !!arg.an; if (c.an && asMikrofon() !== 'granted' && process.platform === 'darwin') { try { await systemPreferences.askForMediaAccess('microphone'); } catch {} } }
      if (['tief', 'mittel', 'hoch'].includes(arg.empf)) c.empf = arg.empf;
      for (const k of ['vorlesen', 'ton', 'pause']) if (k in arg) c[k] = !!arg[k];
      if (typeof arg.stimme === 'string') c.stimme = arg.stimme.slice(0, 120);
      asSave(); asKonfigKarte(); asAktualisieren(); return asStand();
    }
    if (cmd === 'jetzt') { asZuhoeren(true); return true; }
    if (cmd === 'mikrofonFreigabe') { if (process.platform === 'darwin') shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone'); return true; }
    return null;
  }
  return null;
});

// ---------- Einstellungen ----------
const unlockedUntil = new Map();
const isUnlocked = wc => !s.pinHash || (unlockedUntil.get(wc.id) || 0) > Date.now();

let wizardWin = null;
// ---------- Anmeldefenster von Routern und Firmenseiten (HTTP-Anmeldung, 20.12.) ----------
// Die Seite verlangt Benutzername und Passwort im kleinen Fenster des Browsers. Ohne das blieb nur «401».
// Die Eingaben gehen direkt an die Seite, Lumen speichert sie nicht.
const httpAnmeldungen = new Map(); let httpAnmeldeNr = 0;
app.on('login', (ev, wc, details, info, callback) => {
  if (!wc || wc.isDestroyed() || !info || info.isProxy || locked) return; // Proxys sind im Schutz ohnehin aus
  if (!istTabWc(wc) && !(inner && inner.view.webContents === wc)) return;
  ev.preventDefault();
  const id = ++httpAnmeldeNr;
  let host = String(info.host || ''); try { host = new URL(details.url).host; } catch {}
  const parent = BrowserWindow.fromWebContents(wc) || win;
  const w = new BrowserWindow({ width: 420, height: 330, resizable: false, minimizable: false, maximizable: false, fullscreenable: false, modal: !!parent, parent: parent || undefined, show: false,
    title: i18n.t('Anmelden'), backgroundColor: '#fbf4e8', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false } });
  httpAnmeldungen.set(id, { cb: callback, w, fertig: false });
  const fertig = (u, p) => { const a = httpAnmeldungen.get(id); if (!a || a.fertig) return; a.fertig = true; httpAnmeldungen.delete(id); try { if (u != null) a.cb(String(u), String(p || '')); else a.cb(); } catch {} if (!w.isDestroyed()) w.close(); };
  httpAnmeldungen.get(id).fertig_ = fertig;
  w.on('closed', () => fertig(null));
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  w.webContents.on('will-navigate', e => e.preventDefault());
  w.loadURL('lumen://app/http-anmelden.html#' + encodeURIComponent(JSON.stringify({ id, host, realm: String(info.realm || '').slice(0, 120), http: /^http:/.test(details.url || '') })));
  w.once('ready-to-show', () => w.show());
});
// Passwort eines geschützten PDFs erfragen (gleiches kleines Fenster wie die HTTP-Anmeldung, nur mit Passwortfeld)
function pdfPasswortFragen(name, falsch) {
  return new Promise(res => {
    if (!win || win.isDestroyed()) return res(null);
    const id = ++httpAnmeldeNr, parent = (downloadsWin && !downloadsWin.isDestroyed()) ? downloadsWin : win;
    const w = new BrowserWindow({ width: 420, height: 290, resizable: false, minimizable: false, maximizable: false, fullscreenable: false, modal: true, parent, show: false,
      title: i18n.t('Geschütztes PDF'), backgroundColor: '#fbf4e8', autoHideMenuBar: true,
      webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false } });
    httpAnmeldungen.set(id, { w, fertig: false });
    const fertig = (u, p) => { const a = httpAnmeldungen.get(id); if (!a || a.fertig) return; a.fertig = true; httpAnmeldungen.delete(id); res(u != null ? String(p || '') : null); if (!w.isDestroyed()) w.close(); };
    httpAnmeldungen.get(id).fertig_ = fertig;
    w.on('closed', () => fertig(null));
    w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    w.webContents.on('will-navigate', e => e.preventDefault());
    w.loadURL('lumen://app/http-anmelden.html#' + encodeURIComponent(JSON.stringify({ id, pdf: true, name: String(name || '').slice(0, 120), falsch: !!falsch })));
    w.once('ready-to-show', () => w.show());
  });
}
function httpAnmeldenAntwort(sender, a) {
  const x = a && httpAnmeldungen.get(Number(a.id));
  if (!x || x.w.isDestroyed() || x.w.webContents !== sender) return;
  if (a.abbrechen) x.fertig_(null); else x.fertig_(String(a.name || '').slice(0, 300), String(a.passwort || '').slice(0, 300));
}

// Android: Zum Einschalten des Schutzes geht man in die Android-Einstellungen, und bei wenig Speicher beendet Android Lumen dabei.
// Dann geht die Einrichtung beim nächsten Öffnen beim Schutz weiter, statt halb fertig zu verschwinden.
const einrichtungOffen = () => path.join(app.getPath('userData'), 'einrichtung-offen.json');
const einrichtungWeiter = () => plattform.ANDROID && !!s.setupDone && !s.kind && (!!s.pinHash || !!fernLesen()) && !settings.isProtected() && !fernWartet() && fs.existsSync(einrichtungOffen());
function openWizard(weiter) {
  if (wizardWin && !wizardWin.isDestroyed()) return wizardWin.focus();
  wizardWin = new BrowserWindow({
    width: 1120, height: 720, resizable: false, title: 'Lumen einrichten', backgroundColor: '#fbf4e8', parent: win || undefined, modal: !!win,
    webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false }
  });
  wizardWin.setMenuBarVisibility(false);
  if (weiter === true) unlockedUntil.set(wizardWin.webContents.id, Date.now() + 10 * 60000); // wie beim ersten Mal: Das Passwort wurde eben erst gewählt, geschützt ist noch nichts
  wizardWin.loadURL('lumen://app/wizard.html' + (weiter === true ? '#weiter' : ''));
}
// ---- Notfall und Fokus-Wächter ----
const atemLib = require('./lib/atempause');
const DISTRACT = atemLib.alle(); // Wikipedia, Schach und Mail-Anbieter gehören seit 23.12. nicht mehr dazu
// Kirchliches zählt nie als Ablenkung
const CHURCH_SITES = ['vaticannews.va', 'vatican.va', 'catholon.com', 'kath.ch', 'katholisch.de', 'domradio.de', 'kath.net', 'catholicnewsagency.com', 'ewtn.de', 'ewtn.com',
  'die-tagespost.de', 'kirche-in-not.ch', 'kirche-in-not.de', 'petrusbruderschaft.de', 'fssp.org', 'pius.info', 'bistum-chur.ch', 'bistum-basel.ch', 'bistum-stgallen.ch',
  'kathpedia.com', 'erzabtei-beuron.de', 'stundenbuch.katholisch.de', 'bibleserver.com', 'radiovaticana.va', 'opusdei.org', 'kirchenzeitung.ch', 'livenet.ch', 'adoremus.ch'];
const CHURCH_WORDS = /\b(messe|heilige messe|hl\. messe|rosenkranz|predigt|katechese|katechismus|heilige[rn]?|gebet|beten|papst|kirche|kirchlich|evangelium|bibel|jesus|christus|maria|gottesdienst|anbetung|beichte|eucharistie|liturgie|vatikan|bischof|priester|kloster|novene|vesper|laudes|lobpreis|glaube|catholic|katholisch|rosary|sermon|homily|mass)\b/i;
const DEFAULT_ALTERNATIVES = ['Laufen oder spazieren gehen', '20 Liegestützen', 'Jemanden anrufen', 'Kalt duschen', 'Rosenkranz beten', 'Aufräumen', 'Ein Buch lesen', 'Zu den anderen gehen'];
const focus = { browse: 0, kurz: 0, away: 0 };
let focusKind = null;
function hostIn(host, list) { host = host.replace(/^www\./, ''); return list.some(d => host === d || host.endsWith('.' + d)); }
function focusInfo() {
  const dd = diaryLoad(), today = dd.days[todayStr()] || {};
  const open = (today.tasks || []).flat().filter(x => x && x.t && !x.d).map(x => x.t);
  const c = dd.config || {};
  return { tasks: open.slice(0, 9), leitsatz: today.leitsatz || '', why: c.why || '', contact: c.contact || '',
    alternativen: (c.alternativen && c.alternativen.length ? c.alternativen : DEFAULT_ALTERNATIVES), alternative: (sosEntry() || {}).alternative || '', plaene: Array.isArray(c.plaene) ? c.plaene : [], ersteHilfe: c.ersteHilfe || '' };
}
function todayStr(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const SERVER_KEYS = ['notfall', 'fokus', 'siege', 'fallZeit', 'sperren', 'zeit', 'bewegung', 'lernzeit', 'nach', 'routinen'];
// Bewegung statt Bildschirm: kurze Übung als erledigt vermerken (aus Notfall, Fokus-Pause oder Tagebuch)
function noteMove(arg) {
  if (!arg || typeof arg.t !== 'string') return false;
  diaryLog(d => { (d.bewegung ||= []).push({ t: arg.t.slice(0, 80), zeit: new Date().toTimeString().slice(0, 5), anlass: ['notfall', 'fokus', 'risiko', 'tagebuch'].includes(arg.anlass) ? arg.anlass : 'tagebuch' }); });
  broadcastDiary(); return true;
}
function diaryLog(fn) { const dd = diaryLoad(), k = todayStr(); dd.days[k] ||= {}; fn(dd.days[k]); dd.days[k]._t = Date.now(); diarySave(); }
// Notfall: sperrt den Browser 12 Minuten lang ganz (übersteht auch einen Neustart)
const SOS_MIN = 12;
const sosUntil = () => diaryLoad().sosUntil || 0;
function sosEntry() { const dd = diaryLoad(), e = dd.sosEntry; return e && dd.days[e.day] && (dd.days[e.day].notfall || [])[e.i]; }
function sosNote(arg) {
  const e = sosEntry(); if (!e || !arg) return false;
  if (typeof arg.gedanken === 'string') e.gedanken = arg.gedanken.slice(0, 4000);
  if (Array.isArray(arg.ausloeser)) e.ausloeser = arg.ausloeser.map(String).slice(0, 12);
  if (Array.isArray(arg.gefuehle)) e.gefuehle = arg.gefuehle.map(String).slice(0, 12);
  if (typeof arg.alternative === 'string') e.alternative = arg.alternative.slice(0, 200);
  if ('drangNachher' in arg) e.drangNachher = Math.max(0, Math.min(10, Math.round(+arg.drangNachher || 0)));
  if ('drang' in arg) e.drang = Math.max(0, Math.min(10, Math.round(+arg.drang || 0)));
  diarySave(); broadcastDiary(); return true;
}
// Am Morgen nach einem Fall (ui/nachfall.js): einmal fragen, welche Säule man stärken möchte, den Satz in die Wenn-Dann-Pläne übernehmen
// und die gewählte Hilfe gleich einrichten. «Später» lässt die Frage nur noch im Tagebuch stehen.
const nachfallLib = require('./ui/nachfall');
const gesternStr = () => { const d = new Date(); d.setDate(d.getDate() - 1); return todayStr(d); };
const nachFallOffen = dd => { const g = dd.days[gesternStr()] || {}; return new Date().getHours() >= 4 && g.rein === false && !g.nach; };
function nachFall(arg) {
  const dd = diaryLoad(), k = gesternStr(), g = dd.days[k];
  if (!g || g.rein !== false) return false;
  const jetzt = Date.now(), a = arg || {}, txt = (v, n) => String(v || '').trim().slice(0, n);
  if (a.spaeter === true) { if (!g.nach) { g.nach = { spaeter: true, t: jetzt }; g._t = jetzt; diarySave(); } return { ok: true }; }
  const vor = nachfallLib.FALL[a.vor] || a.vor === 'egal' ? a.vor : '', grund = txt(a.grund, 200), seit = todayStr(new Date(jetzt - 90 * 864e5));
  const schon = vor && vor !== 'egal' ? Object.entries(dd.days).filter(([t, x]) => t >= seit && t !== k && x && x.nach && x.nach.vor === vor).length : 0;
  g.nach = { vor, ...(grund ? { grund } : {}), t: jetzt }; g._t = jetzt;
  const c = dd.config || {}, neu = {}, alt = Array.isArray(c.plaene) ? c.plaene : [], p = { wenn: txt(a.plan && a.plan.wenn, 200), dann: txt(a.plan && a.plan.dann, 200) };
  if (p.wenn && p.dann) neu.plaene = [p, ...alt.filter(q => q.wenn !== p.wenn || q.dann !== p.dann)].slice(0, 20); // zuoberst: Der Notfall zeigt nur die ersten
  let hilfe; const h = a.hilfe || {};
  if (h.art === 'schlaf') hilfe = schlafAb22();
  if (h.art === 'verzicht') { neu.verzicht = dienste.verzichtTage(c.verzicht, String(h.k), 14, jetzt); hilfe = true; }
  if (h.art === 'gewohnheit') { // höchstens drei auf einmal, wie in «Dein Haus»
    const l = Array.isArray(c.routine) ? c.routine : DEFAULT_ROUTINE, n = txt(h.k, 80); hilfe = !!n && (l.includes(n) || l.length < 3);
    if (hilfe && !l.includes(n)) neu.routine = [...l, n];
  }
  if (h.art === 'warum' && txt(h.k, 600)) { neu.why = txt(h.k, 600); neu.warumBis = jetzt + 7 * 864e5; hilfe = true; }
  if (Object.keys(neu).length) dd.config = { ...c, ...neu, _t: jetzt };
  diarySave(); broadcastDiary(); return { ok: true, schon, ...(hilfe === undefined ? {} : { hilfe }) };
}
// Notfall: Vertrauensperson anrufen oder ihr schreiben (ui/helfer.js). Name und Nummer liegen im Tagebuch, Lumen sendet nie von selbst.
const helferSauber = l => (Array.isArray(l) ? l : []).map(h => ({ n: String((h && h.n) || '').replace(/\s+/g, ' ').trim().slice(0, 60), t: String((h && h.t) || '').replace(/[^\d+ ()\/.-]/g, '').trim().slice(0, 30) })).filter(h => h.n && h.t.replace(/\D/g, '').length >= 3).slice(0, 2);
const appFuer = p => { try { return !!app.getApplicationNameForProtocol(p); } catch { return false; } };
async function helferCmd(a) {
  const cmd = a && a.cmd, arg = a && a.arg, dd = diaryLoad();
  if (cmd === 'info') return { helfer: helferSauber((dd.config || {}).helfer), contact: (dd.config || {}).contact || '', land: i18n.land ? i18n.land() : '',
    wege: { anrufen: appFuer('tel://'), nachrichten: appFuer('sms://'), whatsapp: appFuer('whatsapp://'), kontakte: !pv().gesperrt('kontakte') && fs.existsSync(path.join(app.getPath('userData'), 'kontakte.json')) } };
  if (cmd === 'speichern') {
    const l = helferSauber(arg); dd.config = { ...(dd.config || {}), helfer: l, _t: Date.now() };
    if (l[0]) dd.config.contact = l[0].n;
    diarySave(); broadcastDiary(); return { helfer: l };
  }
  if (cmd === 'kontakte') {
    const q = String(arg || '').trim().toLowerCase(); if (q.length < 2 || pv().gesperrt('kontakte')) return [];
    return ktLoad().kontakte.filter(k => (k.tel || []).length && (k.vn + ' ' + k.nn).toLowerCase().includes(q)).slice(0, 5).map(k => ({ n: (k.vn + ' ' + k.nn).trim(), t: (k.tel.find(t => t.a === 'mobil') || k.tel[0]).w }));
  }
  if (cmd === 'kopieren' && typeof arg === 'string') { clipboard.writeText(arg.slice(0, 500)); return true; }
  if (cmd === 'oeffnen' && arg) {
    const nr = String(arg.nr || '').replace(/[^\d+]/g, '').slice(0, 16), text = encodeURIComponent(String(arg.text || '').slice(0, 300));
    if (nr.length < 3) return false;
    const u = arg.weg === 'anrufen' ? 'tel:' + nr : arg.weg === 'nachrichten' ? 'sms:' + nr + (plattform.ANDROID ? '?' : '&') + 'body=' + text : arg.weg === 'whatsapp' ? 'whatsapp://send?phone=' + nr.replace('+', '') + '&text=' + text : '';
    return u ? shell.openExternal(u).then(() => true, () => false) : false;
  }
  return null;
}
function broadcastDiary() { if (diaryWin && !diaryWin.isDestroyed()) diaryWin.webContents.send('diary-changed'); }
// Modus (Wahl 17.12.): 'glaube' = sicher surfen und im Glauben wachsen, ohne Reinheits-Teile; 'kampf' = alles (Standard für Bestehende)
const glaube = () => s && s.modus === 'glaube';
// ---- Notfall-Pause von selbst (23.12.): mehrere eindeutige Versuche innert 15 Minuten (Regeln in lib/versuche.js) ----
// Es zählt nur, was jemand selbst sucht oder öffnet: Adresszeile, Suchfeld, Treffer einer Suche. Weiterleitungen, aufgesprungene
// Fenster, Werbung, Links aus Mail und Chats zählen nie. Gespeichert werden nur Uhrzeit und Punkte.
const versucheLib = require('./lib/versuche');
let vZaehler = null, vWartet = null;
const versucheZ = () => vZaehler || (vZaehler = versucheLib.zaehler(diaryLoad().versuche));
const versucheAn = () => !!(s && s.enabled && s.setupDone && s.versuchePause !== false && !glaube());
const versucheSichern = () => { diaryLoad().versuche = versucheZ().liste(); diarySave(); };
function versuch(was, p) {
  if (!p || !versucheAn() || overlay === 'sos') return '';
  const st = versucheZ().versuch(was, p); if (st === null) return '';
  versucheSichern();
  if (st === 'pause' && !vWartet) vWartet = setTimeout(() => pauseVonSelbst(Date.now()), 300);
  return st;
}
function getippt(wc) { if (wc && !wc.isDestroyed()) wc.__lumenGetippt = Date.now(); }
const vAnfragen = new Set();
function versuchSeite(d, url) {
  if (vAnfragen.has(d.id)) return ''; // gleiche Nummer: Weiterleitung
  vAnfragen.add(d.id); if (vAnfragen.size > 400) vAnfragen.delete(vAnfragen.values().next().value);
  const wc = d.webContents; if (!wc || wc.isDestroyed() || !versucheAn() || !istTabWc(wc)) return '';
  const selbst = Date.now() - (wc.__lumenGetippt || 0) < 4000 || /^lumen:\/\/app\/(start|blocked)/.test(wc.getURL() || '');
  wc.__lumenGetippt = 0;
  const host = hostVonUrl(url).replace(/^www\./, ''), von = hostVonUrl(d.referrer).replace(/^www\./, ''), q = suchfilter.queryOf(url);
  if (q && (selbst || (von && von === host))) return versuch('s:' + q, versucheLib.suche(q));
  return !q && (selbst || /^(google\.[a-z.]+|bing\.com|duckduckgo\.com|ecosia\.org|startpage\.com|qwant\.com|swisscows\.com|search\.brave\.com|[a-z.]*search\.yahoo\.com)$/.test(von)) ? versuch('h:' + host, versucheLib.seite(host)) : '';
}
// Läuft gerade ein Anruf (Mikrofon oder Kamera erlaubt und Ton zu hören), wartet die Pause, bis er zu Ende ist
const anrufe = new Map(); // webContents-ID → { host, laut }
function anrufMerken(wc) { try { anrufe.set(wc.id, { host: hostVonUrl(wc.getURL()), laut: Date.now() }); } catch {} }
function imAnruf(id) {
  for (const [i, a] of anrufe) {
    const wc = webContents.fromId(i);
    if (!wc || wc.isDestroyed() || hostVonUrl(wc.getURL()) !== a.host) { anrufe.delete(i); continue; }
    if (wc.isCurrentlyAudible()) a.laut = Date.now();
    if ((id == null || id === i) && Date.now() - a.laut < 60000) return true;
  }
  return false;
}
function pauseVonSelbst(seit) {
  vWartet = null;
  if (!versucheAn() || overlay === 'sos') return;
  if (imAnruf() || Date.now() - seit < 0) { vWartet = setTimeout(() => pauseVonSelbst(seit), 5000); return; }
  startSos(true);
}
// Ton und Video der Tabs halten an, die Seiten selbst bleiben, wie sie sind
function medienHalten() {
  for (const t of tabs) {
    const wc = t.view.webContents; if (!wc || wc.isDestroyed() || !/^https?:/.test(wc.getURL()) || imAnruf(wc.id)) continue;
    for (const f of wc.mainFrame.framesInSubtree) f.executeJavaScript("document.querySelectorAll('video,audio').forEach(m => { try { m.pause(); } catch {} }); 0").catch(() => {});
  }
}
function startSos(vonSelbst = false) {
  if (glaube()) return;
  versucheZ().leeren(); versucheSichern(); medienHalten();
  const dd = diaryLoad();
  if (!(dd.sosUntil > Date.now())) {
    dd.sosUntil = Date.now() + SOS_MIN * 60000;
    const k = todayStr(); dd.days[k] ||= {};
    (dd.days[k].notfall ||= []).push({ zeit: new Date().toTimeString().slice(0, 5), gedanken: '', ausloeser: [], widerstanden: false, ...(vonSelbst === true ? { vonSelbst: true } : {}) });
    dd.sosEntry = { day: k, i: dd.days[k].notfall.length - 1 };
    diarySave();
  }
  if (overlay === 'focus') { focusKind = null; }
  overlay = null; openOverlay('sos');
}
function openOverlay(mode, extra = {}) {
  if (!win || win.isDestroyed()) return;
  if (overlay === 'focus' && mode === 'sos') return; // Fokus-Fragen zuerst beantworten
  overlay = mode; sosHilfe = false; layout();
  const e = sosEntry() || {};
  win.webContents.send('overlay', { mode, ...focusInfo(), until: sosUntil(), vonSelbst: !!e.vonSelbst, gedanken: e.gedanken || '', ausloeser: e.ausloeser || [], gefuehle: e.gefuehle || [], drang: e.drang || 0, ...extra });
  win.show(); win.focus();
}
function closeOverlay() { overlay = null; sosHilfe = false; focusKind = null; layout(); if (win && !win.isDestroyed()) win.webContents.send('overlay', { mode: null }); }
if (process.env.LUMEN_TEST) global.__lumenTest = { focus: () => focus, focusTick: () => focusTick(), videoFrage: () => videoFrage(), overlayArt: () => overlay, risiko: () => riskNow(0), bildschirm: (id, sc) => { bpTestScores = sc || null; const t = tabs.find(x => x.id === id); return bildschirmPruefen(t.view.webContents).finally(() => { bpTestScores = null; }); }, openOverlay, setKind: k => { focusKind = k; } };
if (process.env.LUMEN_TEST) setImmediate(() => Object.assign(global.__lumenTest, { kurzTick, kurzSek: () => kurzLesen().sek, updQuelle, updateInfoSenden, updateWahlLib, seite: k => { openPage(k); } }));
if (process.env.LUMEN_TEST) Object.assign(global.__lumenTest, { adresseFokus: () => adresseFokus(), teilung: () => teilung && { ...teilung, activeId, vorne: vorneTabs().map(t => t.id), masse: teilungMasse(...win.getContentSize()) }, teilen: (l, r) => teilen(l, r), teilungEnde: () => teilungEnde(), teilungTauschen: () => teilungTauschen(), teilungUmschalten: () => teilungUmschalten(), bildschirmGesehen: () => tabs.filter(t => bpSig.has(t.view.webContents)).map(t => t.id), zeitSeiten: () => zeitSeiten(), tabsAnsicht: () => tabs.map(t => ({ id: t.id, url: t.view.webContents.getURL(), sichtbar: t.view.getVisible(), b: t.view.getBounds() })), webAppNeu, webAppsLaden, webAppWeg, closeOverlay: () => closeOverlay(), openPage: n => openPage(n), seiteOeffnen: a => seiteOeffnen(a), inner: () => inner && { name: inner.name, url: inner.view.webContents.getURL() }, stufe: u => dienste.stufe(u, dienstS()), classify: m => classify(m), checkDownload: (f, n) => checkDownload(f, n), filterCheck: u => filter.check(u, effS(), DATA), classifierJob: (p, t) => classifierJob(p, t), werbe, setS: p => { s = { ...s, ...p }; }, newTab: u => newTab(u).id, tabsSchlafen: n => tabsSchlafen(n), tabStand: id => { const t = tabs.find(x => x.id === id), wc = t.view.webContents; return { schlaeft: !!t.schlaeft, weg: wc.isCrashed(), url: wc.getURL(), titel: wc.getTitle(), zurueck: wc.navigationHistory.canGoBack() }; }, activate: id => activate(id), bildschirmLive: async id => bildschirmPruefen(null, tabs.find(t => t.id === id)), bpVorgabe: sc => { bpTestScores = sc; }, tabsInfo: () => tabs.map(t => ({ id: t.id, url: t.view.webContents.getURL(), aktiv: t.id === activeId })), tabJs: (id, js) => tabs.find(t => t.id === id).view.webContents.executeJavaScript(js), ui: (c, a) => win.webContents.executeJavaScript(`window.lumen.ui(${JSON.stringify(c)}, ${JSON.stringify(a)})`), barTabs: () => win.webContents.executeJavaScript(`[...document.querySelectorAll('#tabs .tab')].map(e => e.className + ':' + e.textContent)`) });
if (process.env.LUMEN_TEST) Object.assign(global.__lumenTest, { tagebuch: () => diaryLoad(), mailErsatz: (konto, teil) => { mailLoad().konten = [{ ...konto, pass: safeStorage.encryptString('x').toString('base64') }]; mailLib = { ...require('./lib/mail-bundle.js'), ...teil }; return mailLib; }, atem: () => atemLesen().besuche, atemAlt: () => { for (const b of Object.values(atemLesen().besuche)) b.z -= 11 * 60000; }, versuche: () => versucheZ().punkte(), notfall: () => ({ overlay, inner: inner ? inner.name : null, hilfe: hilfeOffen() && inner.view.getVisible(), rest: sosUntil() - Date.now(), tabs: tabs.length, tabSichtbar: tabs.some(t => t.view.getVisible()) }), notfallEnde: () => { diaryLoad().sosUntil = Date.now() - 1; } });
// Offene Webseiten für Fokus-Wächter und Browserzeit; eine ablenkende Seite zählt auch dann, wenn man daneben etwas anderes offen hat
function zeitSeiten() {
  return vorneTabs().map(t => { const wc = t.view.webContents, url = wc.isDestroyed() ? '' : wc.getURL(); let host = ''; try { host = new URL(url).hostname; } catch {} return { url, host, title: url ? wc.getTitle() || '' : '' }; }).filter(x => /^https?:/.test(x.url));
}
const ablenkend = x => !hostIn(x.host, CHURCH_SITES) && !CHURCH_WORDS.test(x.title) && hostIn(x.host, DISTRACT.concat(s.focusSites || []));
async function focusTick() {
  if (!s.enabled || !s.focusGuard || locked || overlay || !win || win.isDestroyed()) return;
  const seiten = zeitSeiten(); // nebeneinander: beide Seiten zählen
  const focused = win.isFocused() && !win.isMinimized() && seiten.length > 0;
  if (!focused) { focus.away += 15; if (focus.away >= 10 * 60) focus.browse = focus.kurz = 0; return; }
  focus.away = 0;
  focus.browse += 15;
  for (const x of seiten) atemDa(x.host);
  if (seiten.some(x => atemLib.kurzSeite(x.url)) || await videoStand() === 'kurz') focus.kurz += 15;
  await videoFrage();
}
// Zwischen den Videos statt mittendrin (Wunsch der Person 23.12.): nach etwa einer Stunde eine kurze Frage, bei Kurzvideos
// am laufenden Band schon nach einer Viertelstunde. Ein ausgesuchtes Video läuft vorher immer ganz durch.
async function videoFrage() {
  const bereit = () => s.enabled && s.focusGuard && s.focusLongMinutes > 0 && !locked && !overlay && win && !win.isDestroyed() && win.isFocused() && !win.isMinimized() && zeitSeiten().length > 0;
  const kurz = focus.kurz >= atemLib.KURZ_MIN * 60, lang = focus.browse >= s.focusLongMinutes * 60;
  if (!(kurz || lang) || !bereit() || await videoStand() === 'lang' || !bereit()) return;
  focusKind = kurz && !lang ? 'kurz' : 'long';
  openOverlay('focus', { kind: focusKind, minutes: Math.round((focusKind === 'kurz' ? focus.kurz : focus.browse) / 60) });
  for (const t of vorneTabs()) t.view.webContents.executeJavaScript("document.querySelectorAll('video,audio').forEach(m => m.pause())").catch(() => {});
}
// Was läuft vorne? 'lang' = ausgesuchtes Video, auch kurz angehalten; 'kurz' = Kurzvideo; '' = nichts
async function videoStand() {
  const rahmen = vorneTabs().flatMap(t => { try { return t.view.webContents.mainFrame.framesInSubtree; } catch { return []; } });
  const l = await Promise.race([Promise.all(rahmen.map(f => f.executeJavaScript(atemLib.VIDEO_STAND).catch(() => ''))), new Promise(r => setTimeout(() => r([]), 2000))]);
  return l.includes('lang') ? 'lang' : l.includes('kurz') ? 'kurz' : '';
}

// ---- Atempause ab dem dritten Öffnen (lib/atempause.js) ----
const ATEM_DATEI = () => path.join(app.getPath('userData'), 'atempause.json');
let atemStand = null;
const atemLesen = () => { if (!atemStand) { try { atemStand = JSON.parse(fs.readFileSync(ATEM_DATEI(), 'utf8')); } catch {} } return atemStand = atemLib.bereit(atemStand, todayStr()); };
const atemSichern = () => { try { sicher.schreibenJson(ATEM_DATEI(), atemStand); } catch {} };
const atemSeite = host => atemLib.seite(host, s.atemSeiten, s.focusSites);
function atemDa(host) { const a = atemSeite(host); if (a) { atemLib.da(atemLesen(), a.k, Date.now()); atemSichern(); } }
// Gibt { name, n } zurück, wenn vor dieser Seite eine Atempause kommt
function atemPruefen(d, url) {
  const wc = d.webContents; if (!s.enabled || !s.focusGuard || !s.setupDone || !wc || wc.isDestroyed() || !tabs.some(t => t.view.webContents === wc)) return null;
  const host = hostVonUrl(url), a = atemSeite(host); if (!a) return null;
  let klar = url; try { klar = decodeURIComponent(url); } catch {}
  if (hostIn(host, CHURCH_SITES) || CHURCH_WORDS.test(klar)) return null;
  const jetzt = wc.getURL() || '', dort = atemSeite(hostVonUrl(jetzt));
  if (dort && dort.k === a.k) { atemDa(host); return null; } // Wechsel innerhalb der Seite, neu laden
  // Neuer Tab ohne Herkunft: Link aus Mail, Chat oder einer anderen App
  const selbst = !!jetzt || !!d.referrer || Date.now() - (wc.__lumenGetippt || 0) < 4000;
  const n = atemLib.oeffnen(atemLesen(), a.k, Date.now(), s.atemAb, selbst); atemSichern();
  return n ? { name: a.name, n, url } : null;
}

// ---- Suche mit unpassenden Begriffen: sofort sperren (ohne Suchbegriff zu speichern) ----
function suchSperre(wc, art = 'suche', q = '') {
  if (!wc || wc.isDestroyed()) return;
  if (art === 'suche' && q) versuch('s:' + q, versucheLib.suche(q));
  stats.pages++; countDay('pages'); noteBlocked(art, '');
  setImmediate(() => { if (!wc.isDestroyed()) wc.loadURL(BLOCKED + '#' + art); });
}
ipcMain.on('suchsperre', e => { if (!s.enabled) return; const q = e.sender.__lumenSuche; e.sender.__lumenSuche = ''; suchSperre(e.sender, 'suche', q); });
// YouTube-Sperrmodus (Restricted Mode) sperrt auch harmlose Videos (z. B. «Traditio» der FSSPX: «Video nicht verfügbar»).
// Ein einzelnes Video darf dann ohne diesen Modus laden, aber nur wenn Lumens eigene Titelprüfung es durchlässt;
// das Video wird danach streng Bild für Bild geprüft (ein auffälliges Bild sperrt es). Gilt nur für diesen Tab und dieses Video.
const ytFrei = new Map(); // webContents.id -> { v, bis }
const ytVid = u => { try { const x = new URL(u); return /(^|\.)youtube\.com$/.test(x.hostname) && x.pathname === '/watch' ? x.searchParams.get('v') : null; } catch { return null; } };
function ytFreiAktiv(wc, ziel) {
  if (!wc || wc.isDestroyed()) return false;
  const f = ytFrei.get(wc.id);
  if (!f) return false;
  if (Date.now() > f.bis) { ytFrei.delete(wc.id); return false; }
  return ytVid(ziel || wc.getURL()) === f.v;
}
ipcMain.on('ytfrei-ist', e => { e.returnValue = ytFreiAktiv(e.sender); });
ipcMain.handle('ytfrei', (e, a) => {
  const wc = e.sender, v = ytVid(wc.getURL());
  if (!s.enabled || !v || !a || typeof a !== 'object' || a.v !== v) return false;
  // Musikvideos, die YouTube selbst einschränkt, bleiben zu (22.12.): Das sind meist genau die freizügigen
  if (a.ab18 === true || !['ok', 'kirche', 'ruhig'].includes(suchfilter.videoUrteil(a.titel, a.kanal, a.text, a.kat))) return false;
  const neu = !ytFrei.has(wc.id);
  ytFrei.set(wc.id, { v, bis: Date.now() + 3 * 3600e3 });
  if (neu) {
    wc.once('destroyed', () => ytFrei.delete(wc.id));
    // Wechsel zu einem anderen Video (auch innerhalb von YouTube): Freigabe endet, Seite lädt wieder mit Sperrmodus
    const weg = (e, url) => { const f = ytFrei.get(wc.id); if (f && ytVid(url) !== f.v) { ytFrei.delete(wc.id); wc.off('did-navigate-in-page', weg); wc.off('did-navigate', weg); if (ytVid(url)) setImmediate(() => { if (!wc.isDestroyed()) wc.reload(); }); } };
    wc.on('did-navigate-in-page', weg); wc.on('did-navigate', weg);
  }
  setImmediate(() => { if (!wc.isDestroyed()) wc.reload(); });
  return true;
});
ipcMain.on('videosperre', e => { if (s.enabled && (!e.senderFrame || e.senderFrame === e.sender.mainFrame) && suchfilter.videoSeite(pwLib.hostOf(e.sender.getURL() || '') || '')) suchSperre(e.sender, 'video'); });
// Livestreams (Twitch, Kick, YouTube live …): Kategorie und Titel prüfen (lib/suchfilter.js); anhalten, wenn der Bildfilter wiederholt anschlägt
ipcMain.on('livepruefung', (e, a) => { e.returnValue = s.enabled ? suchfilter.liveUrteil(a, s.strictness === 'strict') : 'ok'; });
ipcMain.on('livesperre', e => { if (s.enabled && /^https:/.test(e.sender.getURL() || '') && tabs.some(t => t.view.webContents === e.sender)) suchSperre(e.sender, 'live'); });
// Seiten-Suchfelder fragen hier nach (der Begriff wird nur geprüft, nicht gespeichert)
ipcMain.on('videopruefung', (e, a) => { e.returnValue = s.enabled && a && typeof a === 'object' ? suchfilter.videoUrteil(a.titel, a.kanal, a.text, a.kat) : 'ok'; });
ipcMain.on('videoseite', (e, host) => { e.returnValue = suchfilter.videoSeite(host); });
ipcMain.on('seitenart', (e, a) => { e.returnValue = suchfilter.seitenArt(a); }); // bekannter Anbieter, Nachrichten, Bildung, Sport
ipcMain.on('altersurteil', (e, liste) => { e.returnValue = s.enabled && Array.isArray(liste) ? suchfilter.altersUrteil(liste) : 0; });
ipcMain.on('suchpruefung', (e, q) => { e.returnValue = !!(s.enabled && typeof q === 'string' && suchfilter.bad(q)); if (e.returnValue) e.sender.__lumenSuche = q.slice(0, 300); });

// ---- Gesperrte Seiten im Tagebuch vermerken (ohne Adresse, nur Zeit und Art) ----
const lastNote = new Map();
function noteBlocked(art, host) {
  if (s.kind) return; // Handy eines Kindes: kein Vermerk im Tagebuch
  const key = art + ':' + host;
  if (Date.now() - (lastNote.get(key) || 0) < 3 * 60000) return; // dieselbe Seite nicht mehrfach
  lastNote.set(key, Date.now());
  diaryLog(d => { (d.sperren ||= []).push({ zeit: new Date().toTimeString().slice(0, 5), art }); });
  broadcastDiary();
}
const ANFRAGE_ARTEN = { explizit: 'Anstössige Inhalte erkannt', text: 'Text der Seite ist anstössig', kanal: 'Neuer Telegram-Kanal oder neue Gruppe', eigene: 'Steht auf der eigenen Sperrliste', dienst: 'Braucht eine Freigabe (z. B. TikTok)' };
async function anfrageErstellen(wc, arg) {
  const url = lastBlocked.get(wc.id);
  if (!url || !s.pinHash) return { ok: false, error: 'Keine gesperrte Seite gefunden.' };
  let host = ''; try { host = new URL(url).hostname.replace(/^www\./, '').toLowerCase(); } catch { return { ok: false }; }
  const kanal = tgKanal(url), ziel = kanal ? 'kanal:' + kanal : host;
  const A = anfragenLoad();
  const a = (A[url] && A[url].a) || crypto.randomBytes(8).toString('hex');
  A[url] = { a, ziel, at: Date.now() }; anfragenSave();
  let zeig = host; try { const u = new URL(url); zeig = (host + u.pathname).replace(/\/$/, ''); } catch {}
  const daten = { a, z: ziel, u: kanal ? 'Telegram ' + kanal : zeig.slice(0, 90), k: ANFRAGE_ARTEN[String(arg.art || '')] || '', g: String(arg.grund || '').trim().slice(0, 200), n: begleiterName(), t: Date.now() };
  const text = `Hallo, Lumen hat ${kanal ? 'einen Telegram-Kanal' : 'eine Seite'} gesperrt, die ich gerne öffnen möchte.${daten.g ? '\nGrund: ' + daten.g : ''}\n\nBitte schau sie dir im Lumen Begleiter an. Wenn du einverstanden bist, schick mir den Freigabe-Link zurück:`;
  const weg = arg.weg === 'push' ? 'push' : arg.weg === 'mail' ? 'mail' : 'kopie';
  return anfrageSenden(daten, weg, text);
}
ipcMain.handle('blockedPage', (e, cmd) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/blocked')) return null;
  if (cmd === 'sos') { startSos(); return true; }
  if (cmd === 'diary') { openDiary(); return true; }
  if (cmd && typeof cmd === 'object' && cmd.atem) { // Atempause: { atem: 'info' | 'weiter' }
    const a = e.sender.__lumenAtem; if (!a) return null;
    if (cmd.atem === 'info') return { name: a.name, n: a.n, sekunden: atemLib.SEKUNDEN };
    if (Date.now() - a.ab < (atemLib.SEKUNDEN - 1) * 1000) return false;
    atemDa(hostVonUrl(a.url)); e.sender.__lumenAtem = null; e.sender.loadURL(a.url); return true;
  }
  if (cmd && typeof cmd === 'object' && cmd.ruhe) return taRuheSeite(e.sender, cmd.ruhe);
  if (cmd && typeof cmd === 'object' && cmd.release) return releaseBlocked(e.sender, cmd.release);
  if (cmd && typeof cmd === 'object' && cmd.anfrage) return s.kind ? kindFragen(e.sender, cmd.anfrage) : anfrageErstellen(e.sender, cmd.anfrage);
  const c = diaryLoad().config || {};
  let host = ''; try { host = new URL(lastBlocked.get(e.sender.id)).hostname.replace(/^www\./, ''); } catch {}
  const z = fzActive();
  const bu = lastBlocked.get(e.sender.id) || '', ds = dienstS();
  let zurueck = ''; try { zurueck = new URL(bu).origin + '/'; } catch {}
  return { kind: !!s.kind, melden: !s.kind && /^https?:/.test(bu) ? { url: bu, key: RUECKMELDUNG_SCHLUESSEL, technik: geraetText() } : null,
    dienst: bu ? dienste.name(bu) : '', kurz: bu ? (dienste.kurzVon(bu) || {}).kurzName || '' : '', dienstText: bu ? dienste.regelText(bu, ds) : '', kurzUm: !!bu && ds.kurzUm.includes((dienste.kurzVon(bu) || {}).id), zurueck, minuten: bu ? dienste.minuten(bu, ds) : dienste.FREIGABE_MIN, streaming: !!bu && dienste.streaming(bu),
    warnung: versucheAn() && versucheZ().stufe() === 'warnung',
    why: c.why || '', plaene: c.plaene || [], contact: c.contact || '', host, canRelease: !!s.pinHash, push: pushBereit(), mail: !!s.reportEmail, fokus: z ? { titel: z.titel, bis: z.bis, art: z.art } : null };
});

// ---- Verlauf (lokal, 90 Tage) ----
let histFile = null, hist = null, histT = null, historyWin = null;
function histLoad() {
  if (hist) return hist;
  histFile = path.join(app.getPath('userData'), 'verlauf.json');
  try { hist = sicher.lesenStreng(histFile); } catch { hist = []; }
  const cut = Date.now() - 90 * 86400000; hist = hist.filter(h => h.t > cut).slice(-8000);
  return hist;
}
function histSave() { clearTimeout(histT); histT = setTimeout(() => { try { sicher.schreiben(histFile, JSON.stringify(hist)); } catch {} }, 1500); }
function recordHistory(wc, url) {
  if (!/^https?:/.test(url)) return;
  const h = histLoad(), last = h[h.length - 1];
  if (last && last.u === url && Date.now() - last.t < 60000) return;
  h.push({ u: url, ti: wc.getTitle() || '', t: Date.now() });
  if (h.length > 8000) h.splice(0, h.length - 8000);
  histSave(); sendHistory();
}
function updateHistoryTitle(url, title) {
  const h = histLoad();
  for (let i = h.length - 1; i >= Math.max(0, h.length - 20); i--) if (h[i].u === url) { h[i].ti = title; histSave(); return; }
}
function forgetHistory(url) {
  const h = histLoad();
  for (let i = h.length - 1; i >= Math.max(0, h.length - 30); i--) if (h[i].u === url) h.splice(i, 1);
  histSave(); sendHistory();
}
function sendHistory() { if (historyWin && !historyWin.isDestroyed()) historyWin.webContents.send('history-changed'); }
function openHistory() { historyWin = innerPage('verlauf'); }
ipcMain.handle('history', (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/')) return null;
  if (cmd === 'list') return histLoad().slice().reverse();
  if (cmd === 'open' && /^https?:/.test(arg)) { if (!locked && !overlay) { win && win.show(); newTab(arg); } return true; }
  // Löschen frei (Wunsch der Person); der Wochenbericht nennt nur, wie oft gelöscht wurde
  if (cmd === 'canDelete') return true;
  if (cmd === 'delete' || cmd === 'clear') {
    if (cmd === 'clear') { if (histLoad().length) countDay('verlaufGeloescht'); histLoad().length = 0; zuletztZu.length = 0; } else { const i = histLoad().findIndex(h => h.t === arg); if (i >= 0) { hist.splice(i, 1); countDay('verlaufEintraege'); } }
    histSave(); return { ok: true };
  }
  return null;
});

// ---- Tagesübersicht für die Startseite ----
const DEFAULT_ROUTINE = [];
// Wochenziel: am Sonntag gesetzt, gilt Montag bis Sonntag danach
const ZIELE = { ave: 'Alle drei Ave Maria', bewegung: 'Bewegung', routine: 'Alle Gewohnheiten', dank: 'Dankbarkeit notiert', tagebuch: 'Abend im Tagebuch', browser: 'Browserzeit unter 1 Std.' };
function wochenziel(dd) {
  const now = new Date(); const sun = new Date(now); sun.setDate(now.getDate() - (now.getDay() || 7)); // letzter Sonntag (heute zählt erst ab Montag)
  if (now.getDay() === 0) { const t = dd.days[todayStr(now)] || {}; const z0 = t.woche && t.woche.ziel; if (z0 && ZIELE[z0.art]) return { art: z0.art, titel: ZIELE[z0.art], n: z0.n, ist: 0, neu: true }; }
  const ws = dd.days[todayStr(sun)] || {}; const z = ws.woche && ws.woche.ziel;
  if (!z || !ZIELE[z.art]) return null;
  const c = dd.config || {}, routine = Array.isArray(c.routine) ? c.routine : DEFAULT_ROUTINE;
  let ist = 0;
  for (let i = 1; i <= 7; i++) {
    const d = new Date(sun); d.setDate(sun.getDate() + i); if (d > now) break;
    const x = dd.days[todayStr(d)] || {};
    if (z.art === 'ave' && ['m', 't', 'a'].every(k => (x.ave || {})[k] >= 3)) ist++;
    if (z.art === 'bewegung') ist += (x.bewegung || []).length;
    if (z.art === 'routine' && routine.length && routine.every(r => (x.routine || {})[r])) ist++;
    if (z.art === 'dank' && (x.dank || []).some(Boolean)) ist++;
    if (z.art === 'tagebuch' && (x.gefuehle || x.minus || x.plus || x.rein != null)) ist++;
    if (z.art === 'browser' && x.zeit && x.zeit.surf < 3600 && todayStr(d) !== todayStr(now)) ist++;
  }
  return { art: z.art, titel: ZIELE[z.art], n: z.n, ist };
}
// Programme (z. B. 90 Tage Reinheit): jeder Tag öffnet sich nur an seinem Kalendertag
let progCache = null;
// Ausrichtung (17.12.): «christlich» ersetzt katholische Tage (Maria, Beichte, Messe, Heilige) durch biblische, «ohne» zusätzlich Gebet durch Stille
let wegeAr = null;
const arJetzt = () => (lookLoad().ausrichtung || 'katholisch');
// Ein Tag der Fassung legt sich über den Grundtag; Varianten nach Lebensstand (ls) und Geschlecht (gs) werden je Schlüssel ersetzt
function tagMischen(t, o) {
  if (!o) return t;
  const x = { ...t, ...o };
  for (const f of ['ls', 'gs']) if (t[f] || o[f]) x[f] = { ...(t[f] || {}), ...(o[f] || {}) };
  return x;
}
function arUeberlagern(name, def, ar = arJetzt()) {
  if (!def || ar === 'katholisch') return def;
  if (!wegeAr) { try { wegeAr = JSON.parse(fs.readFileSync(i18n.lokaleDatei(path.join(__dirname, 'ui', 'wege-ausrichtung.json')), 'utf8')); } catch { wegeAr = {}; } }
  const o = wegeAr[name] || {}, c = o.christlich || {}, x = { ...def, ...c, tage: def.tage.map((t, i) => tagMischen(t, (c.tage || {})[i + 1])) };
  delete x.fest;
  if (ar === 'ohne') { const oh = o.ohne || {}; Object.assign(x, { ...oh, tage: x.tage }); x.tage = x.tage.map((t, i) => ({ ...tagMischen(t, (oh.tage || {})[i + 1]), g: i18n.t('Nimm dir eine Minute Stille. Atme ruhig, lies das Wort von heute noch einmal und denk an deine Frage.'), stille: true })); }
  return x;
}
function progDefs() {
  if (!progCache) { try { progCache = { katholisch: JSON.parse(fs.readFileSync(i18n.lokaleDatei(path.join(__dirname, 'ui', 'programme.json')), 'utf8')) }; } catch { progCache = { katholisch: {} }; } }
  const ar = arJetzt();
  if (!progCache[ar]) progCache[ar] = Object.fromEntries(Object.entries(progCache.katholisch).map(([id, d]) => [id, arUeberlagern(id, d, ar)]));
  return progCache[ar];
}
function dayDiff(a, b) { const p = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((p(b) - p(a)) / 864e5); }
// Mehrere Pläne gleichzeitig: dd.plaene[id] (alter Einzelplan dd.programm wird übernommen; beendete bleiben als Grabstein für den Abgleich)
const { plaeneVon } = tagebuchZusammen;
function plaene(dd) { if (!dd.plaene) { dd.plaene = plaeneVon(dd); delete dd.programm; } return dd.plaene; }
function progState(dd, id) {
  const pr = plaene(dd)[id], def = pr && !pr.beendet && progDefs()[id];
  if (!def || !/^\d{4}-\d\d-\d\d$/.test(pr.start || '')) return null;
  const len = def.tage.length, n = dayDiff(pr.start, todayStr()) + 1;
  return { pr, def, len, n };
}
function progInfo(dd, id) {
  const st = progState(dd, id); if (!st) return null;
  const { pr, def, len, n } = st;
  if (n < 1) return { id, titel: def.titel, bald: true };
  if (n > len) return pr.gesehen ? null : { id, titel: def.titel, fertig: true };
  return { id, titel: def.titel, tag: def.tage[n - 1].t, erledigt: !!(pr.done || {})[n], n, len };
}
function zeitwegLaeuft(dd, k) { return !!k && !(dd.zeitwegAus || {})[k.id]; }
function alleProgInfos(dd) {
  const out = Object.keys(plaene(dd)).filter(id => !(glaube() && (progDefs()[id] || {}).kampf)).map(id => progInfo(dd, id)).filter(Boolean);
  const k = kirchenweg();
  if (zeitwegLaeuft(dd, k)) out.push({ id: k.id, saison: true, titel: k.titel, tag: k.tag.t, erledigt: !!((dd.zeitweg || {})[k.id] || {})[k.n], n: k.n, len: k.len });
  return out;
}
// Wege durchs Kirchenjahr: starten von selbst in ihrer Zeit (Advent; Fastenzeit folgt)
let kwCache = null;
function kirchenweg(d = new Date()) {
  if (!kwCache) { try { kwCache = { katholisch: JSON.parse(fs.readFileSync(i18n.lokaleDatei(path.join(__dirname, 'ui', 'kirchenweg.json')), 'utf8')) }; } catch { kwCache = { katholisch: {} }; } }
  const ar0 = arJetzt(); if (!kwCache[ar0]) kwCache[ar0] = { advent: arUeberlagern('advent', kwCache.katholisch.advent, ar0), fasten: arUeberlagern('fasten', kwCache.katholisch.fasten, ar0) };
  const KW = kwCache[ar0];
  const y = d.getFullYear(), t = new Date(y, d.getMonth(), d.getDate()), w24 = new Date(y, 11, 24).getDay();
  const adv1 = new Date(y, 11, 24 - (w24 || 7) - 21);
  const A = KW.advent;
  if (A && t >= adv1 && t <= new Date(y, 11, 24)) {
    const i = d.getMonth() === 11 && d.getDate() >= 17 ? 20 + d.getDate() - 17 : Math.min(19, Math.round((t - adv1) / 864e5));
    const n = Math.round((t - adv1) / 864e5) + 1, len = Math.round((new Date(y, 11, 24) - adv1) / 864e5) + 1;
    const fest = A.fest && A.fest[(d.getMonth() + 1) + '-' + d.getDate()]; // Nikolaus, 8. und 12. Dezember (nur katholisch)
    return { id: 'advent-' + y, titel: A.titel, untertitel: A.untertitel, n, len, tag: fest || A.tage[i] };
  }
  const F = KW.fasten;
  if (F) { // Aschermittwoch bis Karsamstag (46 Tage)
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, dd = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - dd - g + 15) % 30, i2 = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i2 - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const ostern = new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1), asche = new Date(ostern.getFullYear(), ostern.getMonth(), ostern.getDate() - 46);
    const o = Math.round((t - asche) / 864e5);
    if (o >= 0 && o < 46) {
      const md = (d.getMonth() + 1) + '-' + d.getDate(), fest = F.fest && F.fest[md] && o < 39 ? F.fest[md] : null; // Josef, Verkündigung (nicht in der Karwoche)
      return { id: 'fasten-' + y, titel: F.titel, untertitel: F.untertitel, n: o + 1, len: 46, tag: fest || F.tage[o] };
    }
  }
  return null;
}
// ---------- Anlaufstellen (2.1): Verzeichnis echter Hilfsangebote, fest eingebaut ----------
ipcMain.handle('anlauf', (e, cmd, arg) => {
  if (!/^lumen:\/\/app\/(anlaufstellen|kurs|beichte)\.html/.test(e.sender.getURL() || '')) return null;
  // Anrufen über tel: (iPhone über Continuity oder FaceTime). Notrufnummern gehen auch, wenn Lumen gesperrt ist.
  if (cmd === 'anrufen' && typeof arg === 'string') { const n = arg.replace(/[^\d+]/g, '').slice(0, 20); if (n.length >= 2) shell.openExternal('tel:' + n); return true; }
  if (['oeffnen', 'route'].includes(cmd) && hilfeOffen()) return 'notfall'; // die Seite erklärt, warum sich gerade nichts öffnet
  if (cmd === 'oeffnen' && typeof arg === 'string' && /^https:\/\/[^\s]{1,500}$/.test(arg) && !locked && !overlay) { closeInner(); newTab(arg); return true; }
  // Beichte: Route im Karten-Werkzeug; eingegebenen Ort über die Ortssuche (wie Karte und Wetter) in Koordinaten umwandeln
  if (cmd === 'route' && typeof arg === 'string' && arg.trim()) { openPageQ('karte', arg.replace(/\s+/g, ' ').trim().slice(0, 160)); return true; }
  if (cmd === 'ort' && typeof arg === 'string' && arg.trim()) return (async () => {
    try {
      const r = await wxJson('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ch,de,at,li,fr,it,gb,ie,us,ca&accept-language=de&q=' + encodeURIComponent(arg.trim().slice(0, 80)));
      if (!r || !r[0]) return null; const n = String(r[0].display_name || arg).split(',').slice(0, 2).join(',').trim();
      return { lat: +r[0].lat, lon: +r[0].lon, name: n };
    } catch { return { offline: true }; }
  })();
  return false;
});
// ---------- Kurs «Gemeinsam unterwegs» (2.1): zwölf Lektionen, eine pro Woche; Stand in dd.kurs (verschlüsselt, Abgleich) ----------
const kursLib = require('./lib/kurs');
function kursStand(dd) {
  const k = dd.kurs && dd.kurs.start ? dd.kurs : null;
  const heute = todayStr();
  if (!k) return { aktiv: false, heute, vp: !!s.reportEmail, ar: arJetzt() };
  // Lebensstand nur, wenn er bei «90 Tage Freiheit» mit Erlaubnis angegeben wurde
  const pf = ((plaene(dd) || {}).reinheit || {}).profil, ls = pf && pf.ls && pf.ls !== 'keine' ? pf.ls : null;
  return { aktiv: true, heute, start: k.start, tempo: k.tempo || 'woche', lektionen: kursLib.lektionen(k, heute), fertig: Object.keys(k.done || {}).length >= kursLib.N, vp: !!s.reportEmail, ar: arJetzt(), ls };
}
// ---------- Vertrauensperson aus der Ferne verbinden (lib/fern.js) ----------
// Offener Link in fern.json (verschlüsselt, nur auf diesem Gerät): { i, d, p, link } und nach der Antwort { key, pw, vp, pwDa },
// dazu abo, wenn sie ihr Handy für Sofort-Meldungen mitschickt; aboJa erst, wenn der Benutzer zugestimmt hat.
// Die Datei verschwindet, sobald das Passwort gilt und der Freigabe-Schlüssel beim Wächter liegt.
const fern = require('./lib/fern');
const fernFile = () => path.join(app.getPath('userData'), 'fern.json');
function fernLesen() { const r = tagebuchDatei.lesen(fernFile(), safeStorage); return r.daten && r.daten.i ? r.daten : null; }
const fernWartet = () => { const f = fernLesen(); return !!f && !f.key; }; // Link verschickt, Bestätigung fehlt noch: kein Passwort, also auch noch kein Schutz
function fernSchreiben(d) { if (d) tagebuchDatei.schreiben(fernFile(), d, safeStorage, tagebuchDatei.lesen(fernFile(), safeStorage).verschluesselt); else try { fs.unlinkSync(fernFile()); } catch {} }
let fernGemeldet = '';   // 'ja': erste Sofort-Meldung unterwegs, 'nein': liess sich nicht einschalten
function fernStand() {
  const f = fernLesen();
  return { ok: true, stand: !f ? 'keiner' : f.key ? 'bestaetigt' : 'wartet', link: f && !f.key ? f.link : '', vp: (f && f.vp) || '', frage: !!(f && f.key && f.abo && !f.aboJa), gemeldet: fernGemeldet, nurHilfe: plattform.PLAY, schuetzen: !settings.isProtected(), geht: plattform.SCHUTZ };
}
// Nach der Antwort: Passwort setzen, im geschützten Modus auch den Freigabe-Schlüssel ablegen
async function fernAnwenden() {
  let f = fernLesen(); if (!f || !f.key || s.kind) return;
  if (!f.pwDa) { await settings.save(settings.withPin({ ...s }, f.pw)); s = settings.load(); f = { ...f, pwDa: true }; fernSchreiben(f); broadcast('settings-changed', publicSettings()); }
  if (!settings.isProtected() || !settings.daemonInstalled()) return;
  await settings.saveRemoteKey(f.key); bgKennungMerken(Buffer.from(f.key, 'hex')); fernSchreiben(null);
  if (!f.abo || !f.aboJa) return;
  for (let n = 0; n < 20 && !meldungBereit(); n++) await new Promise(r => setTimeout(r, 500));   // der Wächter ist vielleicht eben erst eingerichtet
  fernGemeldet = (await meldungKoppeln(f.abo)).ok ? 'ja' : 'nein';
}
function fernSeite(hash, frei) {
  const w = innerPage('fern', hash);
  if (w && frei) unlockedUntil.set(w.webContents.id, Date.now() + 10 * 60000);
  return w;
}
// Antwort prüfen und merken: '' oder der Fehler aus lib/fern.js
function fernBestaetigen(f, text) {
  if (f.key) return '';
  const a = fern.pruefen(f, text); if (a.fehler) return a.fehler;
  fernSchreiben({ i: f.i, key: a.key, pw: a.pw, vp: a.vp, ...(a.abo && plattform.SCHUTZ ? { abo: a.abo } : {}) }); return '';
}
async function fernBefehl(wc, arg) {
  const cmd = arg && arg.cmd, f = fernLesen();
  if (s.kind) return { ok: false, error: 'Gesperrt' }; // Handy eines Kindes: Der Schutz kommt nur von den Eltern, ein Link darf Passwort und Schlüssel nie ersetzen
  if (cmd === 'stand') return { ...fernStand(), offen: isUnlocked(wc) };
  if (cmd === 'oeffnen') { if (!isUnlocked(wc)) return { ok: false, error: 'Gesperrt' }; fernSeite('', true); return { ok: true }; }
  if (cmd === 'mail' && f && f.link) { shell.openExternal(`mailto:?subject=${encodeURIComponent(i18n.t('Begleitest du mich mit Lumen?'))}&body=${encodeURIComponent(i18n.t('Willst du meine Vertrauensperson in Lumen sein? Öffne diesen Link auf deinem Handy:') + '\n\n' + f.link)}`); return { ok: true }; }
  // Fertig verbinden macht den Schutz nur strenger: geht auch, wenn die Einstellungen schon zu sind
  if (cmd === 'anwenden' && f && f.key) { try { await fernAnwenden(); } catch (err) { return { ok: false, error: /abgebrochen/.test(err.message) ? 'Abgebrochen.' : 'Nicht gespeichert: ' + err.message }; } return fernStand(); }
  // Zustimmung zu den Sofort-Meldungen, bevor etwas hinausgeht
  if (cmd === 'meldungen' && f && f.key) { const { abo, aboJa, ...rest } = f; fernSchreiben(arg.an === true && abo ? { ...rest, abo, aboJa: true } : rest); return fernStand(); }
  if (!isUnlocked(wc)) return { ok: false, error: 'Gesperrt' };
  if (cmd === 'neu') { if (!f) { fernGemeldet = ''; fernSchreiben(fern.neu(begleiterName())); } return fernStand(); }
  if (cmd === 'weg') { fernSchreiben(null); return fernStand(); }
  if (cmd === 'pruefen') {
    if (!f) return { ok: false, error: 'Bitte schick zuerst einen Link.' };
    const fehler = fernBestaetigen(f, arg.text);
    if (fehler) return { ok: false, error: fehler === 'andere' ? 'Diese Antwort gehört zu einer anderen Einladung.' : 'Das ist keine Antwort aus Lumen.' };
    return fernStand();
  }
  return { ok: false };
}
// ---------- Ich begleite (Begleiter in der App, ab 2.10): Menschen begleiten, die selbst Lumen nutzen ----------
// Getrennt vom eigenen Schutz: eigene verschlüsselte Datei (begleiten.json, nicht in Abgleich und Umzug), immer hinter
// Touch ID / Windows Hello / eigenem Code (lib/privat.js, FEST). Keine Selbstfreigabe: Der eigene Freigabe-Schlüssel
// ist nur als Kennung bekannt (HMAC 'lumen-person', vom Wächter oder beim Einrichten gemerkt) und wird abgelehnt.
const bgFile = () => path.join(app.getPath('userData'), 'begleiten.json');
const bgKennungFile = () => path.join(app.getPath('userData'), 'eigene-kennung.json');
let bgFehler = false;
const begleiterKennung = key => require('./lib/meldung').personKennung(key);
function bgKennungMerken(key) { try { sicher.schreiben(bgKennungFile(), JSON.stringify({ k: require('./lib/meldung').personKennung(key) }), 0o600); } catch {} }
async function bgKennungen() {
  const l = new Set();
  try { const j = JSON.parse(fs.readFileSync(bgKennungFile(), 'utf8')); if (j && /^[A-Za-z0-9_-]{11}$/.test(j.k)) l.add(j.k); } catch {}
  if (plattform.SCHUTZ && fs.existsSync(settings.REMOTE_KEY)) { // Der Wächter kennt den Schlüssel; er nennt nur die Kennung
    try { const a = await settings.waechterFrage({ cmd: 'kennung' }, 12); if (a.ergebnis === 'ok' && /^[A-Za-z0-9_-]{11}$/.test(a.k)) l.add(a.k); } catch {}
  }
  const f = fernLesen(); if (f) l.add(f.i); // eigener Link «aus der Ferne»: nicht selbst annehmen
  return [...l];
}
function bgEigeneAnfrage(id) {
  if (!/^[0-9a-f]{16}$/.test(String(id))) return false;
  if (downloads.some(d => d.a === id)) return true;
  try { const A = anfragenLoad(); return Object.values(A).some(x => x && x.a === id); } catch { return false; }
}
// Link aus dem Begleiter im Lumen-Browser geöffnet (#k= Einrichtung, #a= Anfrage, #b= Bericht, #x= Antrag) → «Ich begleite»
function begleitenLinkPruefen(url, wc) {
  const u = String(url || '');
  if (!u.startsWith(begleiter.BASE)) return;
  const i = u.indexOf('#'); if (i < 0) return;
  const frag = u.slice(i), m = /^#(?:.*&)?([kabxvw])=/.exec(frag); if (!m) return;
  // Antwort der Vertrauensperson: gehört zum eigenen Schutz, nicht zu «Ich begleite»
  if (m[1] === 'w') {
    const f = fernLesen(); if (!f || s.kind) return;
    // Einrichtung noch offen: dort geht es gleich weiter (fern-ui.js fragt nach), eine zweite Seite läge verdeckt dahinter
    if (wizardWin && !wizardWin.isDestroyed() && !s.setupDone) { fernBestaetigen(f, frag); wizardWin.focus(); } else fernSeite(frag);
  }
  else if (!['k', 'v'].includes(m[1]) && !fs.existsSync(bgFile())) return; // wer den Bereich nicht nutzt, bekommt wie bisher die Web-App
  else innerPage('begleiten', frag);
  if (wc && !wc.isDestroyed()) setTimeout(() => { try { if (wc.canGoBack()) wc.goBack(); else wc.loadURL(START); } catch {} }, 50);
}
ipcMain.handle('begleiten', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/begleiten.html')) return null;
  if (pv().gesperrt('begleiten')) return null;
  switch (cmd) {
    case 'laden': {
      const r = tagebuchDatei.lesen(bgFile(), safeStorage);
      bgFehler = !!r.fehler; // nie über eine Datei schreiben, die sich nicht öffnen liess
      return r.daten ? JSON.stringify(r.daten) : null;
    }
    case 'speichern': {
      if (bgFehler || typeof arg !== 'string' || arg.length > 2e6) return false;
      let d; try { d = JSON.parse(arg); } catch { return false; }
      if (!d || typeof d !== 'object' || !Array.isArray(d.personen)) return false;
      // Keine Selbstfreigabe, auch nicht an der Oberfläche vorbei: der eigene Schlüssel wird nie gespeichert
      const eigen = await bgKennungen(), mk = require('./lib/meldung').personKennung;
      if (eigen.length) d.personen = d.personen.filter(x => !(x && typeof x.key === 'string' && x.key && eigen.includes(mk(totp.fromBase32(x.key)))));
      try { tagebuchDatei.schreiben(bgFile(), d, safeStorage, fs.existsSync(bgFile())); return true; } catch { return false; }
    }
    case 'gesichert': return pv().geschuetzt('begleiten');
    case 'kennungen': return bgKennungen();
    case 'eigeneAnfrage': return bgEigeneAnfrage(arg);
    case 'nurBegleiten': return !s.setupDone && fs.existsSync(path.join(app.getPath('userData'), 'nur-begleiten.json'));
    case 'schutzEinrichten': if (s.setupDone) return false; try { fs.unlinkSync(path.join(app.getPath('userData'), 'nur-begleiten.json')); } catch {} openWizard(); return true;
    case 'extern': {
      const u = String(arg || '');
      if (plattform.ANDROID && /^https:\/\/wa\.me\/\?text=/.test(u) && app.getApplicationNameForProtocol('whatsapp://')) { shell.openExternal('whatsapp://send' + new URL(u).search); return true; } // am Handy die App
      if (/^https:\/\/wa\.me\//.test(u)) { closeInner(); newTab(u); return true; } // WhatsApp im Lumen-Browser (nie an einem fremden Browser vorbei)
      if (/^https:\/\/lumenapp-ch\.github\.io\//.test(u)) { closeInner(); newTab(u); return true; }
      if (/^https:\/\/(help\.netflix\.com\/|help\.disneyplus\.com\/|www\.primevideo\.com\/help\?|support\.(apple|google|spotify)\.com\/)/.test(u)) { closeInner(); newTab(u); return true; } // Anleitungen «Filme und Serien», «Musik und Geräte»
      if (/^(mailto|sms):/.test(u)) { shell.openExternal(u); return true; }
      return false;
    }
  }
  return null;
});
ipcMain.handle('kurs', (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/kurs.html')) return null;
  const dd = diaryLoad();
  const fertig = () => { if (dd.kurs) dd.kurs._t = Date.now(); diarySave(); return kursStand(dd); };
  if (cmd === 'stand') return kursStand(dd);
  if (cmd === 'beginnen') { dd.kurs = { start: todayStr(), done: {}, tempo: arg === 'frei' ? 'frei' : 'woche' }; return fertig(); }
  if (!dd.kurs || !dd.kurs.start) return kursStand(dd);
  if (cmd === 'besprochen' && arg) return kursLib.besprochen(dd.kurs, arg.n, !!arg.wert, todayStr()) ? fertig() : kursStand(dd);
  if (cmd === 'tempo') { dd.kurs.tempo = arg === 'frei' ? 'frei' : 'woche'; return fertig(); }
  if (cmd === 'beenden') { dd.kurs = { _t: Date.now() }; diarySave(); return kursStand(dd); }
  // Fragen an die Vertrauensperson: vorbereitete Mail im eigenen Mail-Programm, Lumen sendet nichts selbst
  if (cmd === 'schicken' && arg && typeof arg.betreff === 'string' && typeof arg.text === 'string') {
    shell.openExternal(`mailto:${s.reportEmail ? encodeURIComponent(s.reportEmail) : ''}?subject=${encodeURIComponent(arg.betreff.slice(0, 120))}&body=${encodeURIComponent(arg.text.slice(0, 4000))}`);
    return true;
  }
  return kursStand(dd);
});
// Säule des Tages (saeule.html): s = Säule, i = Platz in saeulen.js oder t = eigener Schritt, ok = gemacht. Steht nur im Tagebuch.
ipcMain.handle('saeule', (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/saeule.html')) return null;
  if (cmd === 'haus') { openPage('haus'); return true; }
  const dd = diaryLoad(), k = todayStr();
  if (cmd === 'setzen' && arg && typeof arg === 'object') {
    const neu = { ok: arg.ok === true };
    if (['schutz', 'verzicht', 'gewohnheiten', 'gemeinschaft', 'glaube', 'warum'].includes(arg.s)) {
      neu.s = arg.s;
      if (typeof arg.t === 'string' && arg.t.trim()) neu.t = arg.t.trim().slice(0, 120);
      else if (Number.isInteger(arg.i) && arg.i >= 0 && arg.i < 18) neu.i = arg.i;
    }
    Object.assign(dd.days[k] ||= {}, { saeule: neu, _t: Date.now() });
    diarySave(); broadcastDiary();
  }
  return (dd.days[k] || {}).saeule || { ok: false };
});
// «Dein Haus» (haus.html): vier kurze Fragen, eine je Säule. Alle Antworten stehen in der Konfiguration des Tagebuchs.
ipcMain.handle('haus', (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/haus.html')) return null;
  const dd = diaryLoad(), c = dd.config || {}, neu = {};
  if (cmd === 'fertig') { innerZurueck(); return true; }
  if (cmd === 'warum' && typeof arg === 'string') neu.why = arg.trim().slice(0, 600);
  if (cmd === 'hilfe' && ['ruf', 'raus', 'plan', 'welle', 'gebet'].includes(arg)) neu.ersteHilfe = arg;
  if (cmd === 'verzicht' && arg && typeof arg === 'object') neu.verzicht = dienste.verzichtSetzen(c.verzicht, String(arg.k), arg.an === true, Date.now());
  if (cmd === 'gewohnheiten' && Array.isArray(arg)) neu.routine = [...new Set(arg.map(t => String(t).trim().slice(0, 80)).filter(Boolean))].slice(0, 40);
  if (Object.keys(neu).length) { dd.config = { ...c, ...neu, _t: Date.now() }; diarySave(); broadcastDiary(); }
  const x = dd.config || {};
  return { warum: x.why || '', hilfe: x.ersteHilfe || '', verzicht: dienste.verzichtSetzen(x.verzicht, '', false, Date.now()), gewohnheiten: Array.isArray(x.routine) ? x.routine : [] };
});
// «Meine Routinen» (routinen.html): Regeln in lib/routinen.js. Gewählt in der Konfiguration des Tagebuchs, abgehakt am Tag.
const routinenLib = require('./lib/routinen');
ipcMain.handle('routinen', (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/routinen.html')) return null;
  const dd = diaryLoad(), k = todayStr(), x = routinenLib.befehl((dd.config || {}).routinen, (dd.days[k] || {}).routinen, cmd, arg && typeof arg === 'object' ? arg : {});
  if (x.config) dd.config = { ...(dd.config || {}), routinen: x.config, _t: Date.now() };
  if (x.tag) Object.assign(dd.days[k] ||= {}, { routinen: x.tag, _t: Date.now() });
  if (x.config || x.tag) { diarySave(); broadcastDiary(); }
  return { r: x.r, t: x.t, schwer: s.riskLearning && !glaube() ? routinenLib.schwer(riskProfile().slots) : '', mitteilungen: SEITEN.includes('mitteilungen') };
});
ipcMain.handle('programm', (e, cmd, arg) => {
  // «Zuerst verstehen»: liest und schreibt nur die gewählten Tagesschritte im Plan für schwere Momente
  if ((e.sender.getURL() || '').startsWith('lumen://app/verstehen.html')) {
    const d = diaryLoad();
    if (cmd === 'tagesschritte') return ((d.schwerePlan || {}).tagesschritte || {}).t || '';
    if (cmd !== 'tagesschritteSetzen' || !arg || typeof arg.text !== 'string') return null;
    (d.schwerePlan ||= {}).tagesschritte = { t: arg.text.slice(0, 4000), _t: Date.now() };
    diarySave(); broadcastDiary(); return true;
  }
  if (!(e.sender.getURL() || '').startsWith('lumen://app/programm')) return null;
  const dd = diaryLoad(), defs = progDefs(), P = plaene(dd), k = kirchenweg();
  const id = arg && typeof arg === 'object' ? String(arg.id || '') : String(arg || '');
  const istSaison = !!k && id === k.id;
  const fertig = () => { diarySave(); broadcastDiary(); return true; };
  const save = pr => { pr._t = Date.now(); return fertig(); };
  const frueher = (pr, ab) => (dd.programmeFrueher ||= []).push({ id: pr.id, start: pr.start, done: Object.keys(pr.done || {}).length, ...(ab ? { abgebrochen: todayStr() } : {}) });
  if (cmd === 'tagebuch') { openDiary(); return true; }
  if (cmd === 'liste') {
    const L = Object.entries(defs).filter(([, d]) => !(glaube() && d.kampf)).sort((x, y) => (x[1].rang || 9) - (y[1].rang || 9)).map(([i, d]) => ({ id: i, titel: d.titel, untertitel: d.untertitel, text: d.text, tage: d.tage.length, laeuft: !!progState(dd, i), abschnitte: d.abschnitte || [], wochen: d.wochen || [] }));
    if (k) L.unshift({ id: k.id, saison: true, titel: k.titel, untertitel: k.untertitel, text: arJetzt() === 'ohne' ? 'Ein Weg durch diese Zeit des Jahres: jeden Tag ein Wort aus der Bibel, ein Impuls, eine kleine Aufgabe und ein Moment der Stille. Er läuft neben deinen anderen Plänen.' : 'Ein Weg durch diese Zeit des Kirchenjahres: jeden Tag ein Bibelwort, ein Impuls, eine kleine Aufgabe und ein Gebet. Er läuft neben deinen anderen Plänen.', tage: k.len, laeuft: zeitwegLaeuft(dd, k) });
    return L;
  }
  if (cmd === 'plaene') {
    const out = Object.keys(P).map(i => progInfo(dd, i) || (progState(dd, i) ? { id: i, titel: defs[i].titel, fertig: true } : null)).filter(Boolean);
    if (zeitwegLaeuft(dd, k)) out.push({ id: k.id, saison: true, titel: k.titel, n: k.n, len: k.len, erledigt: !!((dd.zeitweg || {})[k.id] || {})[k.n] });
    return out;
  }
  if (cmd === 'beginnen') {
    if (istSaison) { if (dd.zeitwegAus) delete dd.zeitwegAus[k.id]; return fertig(); }
    if (!defs[id]) return false;
    const t = new Date(); if (arg.morgen) t.setDate(t.getDate() + 1);
    if (progState(dd, id)) frueher(P[id]);
    const tag = Math.max(1, Math.min(defs[id].tage.length, parseInt(arg.tag, 10) || 1));
    if (tag > 1) t.setDate(t.getDate() - (tag - 1));
    P[id] = { id, start: todayStr(t), done: {}, ...(tag > 1 ? { ab: tag } : {}) }; return save(P[id]);
  }
  if (cmd === 'beenden') {
    if (istSaison) { (dd.zeitwegAus ||= {})[k.id] = true; return fertig(); }
    const st = progState(dd, id); if (!st) return false;
    if (st.n <= st.len) frueher(st.pr, true); else if (!st.pr.gesehen) frueher(st.pr);
    P[id] = { id, beendet: true }; return save(P[id]);
  }
  if (cmd === 'stand') {
    if (istSaison) {
      if (!zeitwegLaeuft(dd, k)) return { aktiv: false };
      const z = (dd.zeitweg || {})[k.id] || {}, t0 = new Date(); t0.setDate(t0.getDate() - (k.n - 1));
      const tage = Array.from({ length: k.len }, (_, i) => { const d = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + i, 12); const kk = i < k.n ? kirchenweg(d) : null; return { n: i + 1, titel: kk && kk.tag ? kk.tag.t : null, done: !!z[i + 1], vorbei: i + 1 < k.n }; });
      return { aktiv: true, saison: true, id: k.id, titel: k.titel, untertitel: k.untertitel, start: todayStr(t0), len: k.len, n: k.n, abschnitt: '', heute: k.tag, aufgabe: !!((dd.zeitwegAufgabe || {})[k.id] || {})[k.n], tage, fertig: false, erledigt: Object.keys(z).length };
    }
    const st = progState(dd, id);
    if (!st) return { aktiv: false, frueher: dd.programmeFrueher || [] };
    const { pr, def, len, n } = st, heute = n >= 1 && n <= len ? n : null;
    if (n > len && !pr.gesehen) { pr.gesehen = true; save(pr); }
    const tage = def.tage.map((x, i) => ({ n: i + 1, titel: i + 1 <= Math.min(n, len) ? x.t : null, done: !!(pr.done || {})[i + 1], vorbei: i + 1 < n, ausgelassen: i + 1 < (pr.ab || 1) }));
    let abschnitt = ''; for (const [ab, name] of def.abschnitte || []) if ((heute || len) >= ab) abschnitt = name;
    let woche = ''; for (const [ab, name] of def.wochen || []) if ((heute || len) >= ab) woche = name;
    // «Neu anfangen»: am Tag nach einem Tagebuch-Eintrag «gefallen» (Kurse für den Kampf), bis man es schliesst
    const gestern = todayStr(new Date(Date.now() - 864e5)), gefallen = !!def.kampf && heute > 1 && (dd.days[gestern] || {}).rein === false && !(dd.days[gestern] || {}).nach && !(pr.neu || {})[todayStr()];
    return { aktiv: true, id, titel: def.titel, untertitel: def.untertitel, start: pr.start, len, n, abschnitt, woche, heute: heute ? def.tage[heute - 1] : null, aufgabe: !!((pr.aufgabe || {})[heute]), tage, fertig: n > len || (n === len && !!(pr.done || {})[len]), erledigt: Object.keys(pr.done || {}).length, profil: pr.profil || null, fragen: id === 'reinheit', plan: !!def.kampf, gefallen, ar: arJetzt(),
      ...(def.bewegung ? { bewegung: def.bewegung, bew: { stufe: (pr.bew || {}).stufe || null, tage: (pr.bew || {}).tage || {} } } : {}) };
  }
  // «Mein Plan für schwere Momente»: Warum und Wenn-Dann-Pläne sind dieselben wie im Tagebuch (und im Notfall), der Rest liegt verschlüsselt in dd.schwerePlan
  if (cmd === 'schwer') { const c = dd.config || {}; return { warum: c.why || '', ersteHilfe: c.ersteHilfe || '', wennDann: c.plaene || [], t: Object.fromEntries(Object.entries(dd.schwerePlan || {}).map(([k2, v]) => [k2, (v && v.t) || ''])) }; }
  if (cmd === 'nachFall') return nachFall(arg);
  if (cmd === 'schwerSetzen' && arg && /^[a-z]{2,20}$/.test(String(arg.key || ''))) {
    const t = String(arg.text || '').slice(0, 4000);
    if (arg.key === 'warum') dd.config = { ...(dd.config || {}), why: t.trim(), _t: Date.now() };
    else if (arg.key === 'erstehilfe') dd.config = { ...(dd.config || {}), ersteHilfe: t.slice(0, 20), _t: Date.now() };
    else (dd.schwerePlan ||= {})[arg.key] = { t, _t: Date.now() };
    return fertig();
  }
  if (cmd === 'wennDann' && arg && Array.isArray(arg.liste)) {
    const L = arg.liste.slice(0, 20).map(p => ({ wenn: String((p && p.wenn) || '').trim().slice(0, 200), dann: String((p && p.dann) || '').trim().slice(0, 200) })).filter(p => p.wenn && p.dann);
    dd.config = { ...(dd.config || {}), plaene: L, _t: Date.now() }; return fertig();
  }
  // Bis 4 Uhr zählt noch der Tag, den die Seite zeigt: Wer kurz nach Mitternacht abhakt, meint den Vortag (wie im Tagebuch)
  const gezeigterTag = n => (arg && +arg.n === n - 1 && n > 1 && new Date().getHours() < 4 ? n - 1 : n);
  if (istSaison) {
    if (!zeitwegLaeuft(dd, k)) return false;
    const kn = gezeigterTag(k.n);
    if (cmd === 'erledigt') { ((dd.zeitweg ||= {})[k.id] ||= {})[kn] = Date.now(); return fertig(); }
    if (cmd === 'aufgabe') { ((dd.zeitwegAufgabe ||= {})[k.id] ||= {})[kn] = !!arg.wert; return fertig(); }
    return false;
  }
  const st = progState(dd, id); if (!st) return false;
  const { pr, len } = st, n = gezeigterTag(st.n);
  if (cmd === 'tagSetzen') { // man steigt nicht immer bei Tag 1 ein
    const tag = Math.max(1, Math.min(len, parseInt(arg.tag, 10) || 1));
    const t = new Date(); t.setDate(t.getDate() - (tag - 1));
    pr.start = todayStr(t); pr.ab = Math.min(pr.ab || tag, tag);
    for (const x of Object.keys(pr.done || {})) if (+x > tag) delete pr.done[x];
    return save(pr);
  }
  // Lebensstand und Geschlecht passen einzelne Tage an; bleibt nur auf dem Gerät (verschlüsselt, Abgleich mit eigenen Geräten)
  const LS = ['single', 'beziehung', 'verheiratet', 'getrennt', 'geweiht', 'keine'], GS = ['mann', 'frau', 'keine'];
  if (cmd === 'profil') { pr.profil = { ls: LS.includes(arg.ls) ? arg.ls : 'keine', gs: GS.includes(arg.gs) ? arg.gs : 'keine' }; return save(pr); }
  if (cmd === 'neuGesehen') { if (nachFallOffen(dd)) nachFall(); pr.neu = { [todayStr()]: true }; return save(pr); }
  if (n < 1 || n > len) return false;
  if (cmd === 'erledigt') { (pr.done ||= {})[n] = Date.now(); return save(pr); }
  if (cmd === 'aufgabe') { (pr.aufgabe ||= {})[n] = !!arg.wert; return save(pr); }
  // Bewegung im 90-Tage-Weg: Stufe (sanft/mittel/sportlich) und abgehakte Tage, wie Übung und Tag verschlüsselt im Tagebuch
  if (cmd === 'bewStufe' && ['sanft', 'mittel', 'sportlich'].includes(arg.stufe)) { pr.bew = { ...(pr.bew || {}), stufe: arg.stufe }; return save(pr); }
  if (cmd === 'bewegung') { const t = { ...((pr.bew || {}).tage || {}) }; if (arg.wert) t[n] = true; else delete t[n]; pr.bew = { ...(pr.bew || {}), tage: t }; return save(pr); }
  return false;
});
const SEITEN = ['wochenbericht', 'lesezeichen', 'neuigkeiten', 'verstehen', 'saeule', 'kind', 'haus', 'routinen', 'begleiten', 'einstellungen', 'touchid', 'status', 'whatsapp', 'telegram', 'threema', 'zoom', 'patron', 'gebete', 'sicherung', 'abgleich', 'profil', 'werkzeuge', 'heute', 'programm', 'kalender', 'statistik', 'karte', 'mail', 'wetter', 'tagesablauf', 'mitteilungen', 'fokuszeiten', 'passwoerter', 'aufgaben', 'notizen', 'haushalt', 'kontakte', 'anlaufstellen', 'beichte', 'kurs', 'timer', 'rechner', 'qr', 'uebersetzer', 'dokumente', 'dateitresor', 'nachschlagen', 'darstellung', 'zuhause', 'sprachassistent', 'rueckmeldung'];
const WERKZEUGE = ['karte', 'mail', 'wetter', 'fokuszeiten', 'passwoerter', 'aufgaben', 'notizen', 'haushalt', 'kontakte', 'uebersetzer', 'dokumente', 'dateitresor', 'nachschlagen', 'timer', 'rechner', 'qr', 'sprachassistent'];
// Noch keine Vertrauensperson (Einrichtung: «Ich habe noch niemanden»): einmal pro Woche auf der Startseite daran erinnern.
// Kein Zwang: «Später» schweigt wieder eine Woche. Ein offener Link zählt schon als Antwort.
const VP_WOCHE = 7 * 86400000, vpFrageFile = () => path.join(app.getPath('userData'), 'vp-frage.json');
function vpFrage(tun) {
  if (!s.setupDone || s.kind || s.pinHash || settings.isProtected() || fernLesen()) return false;
  let seit = 0; try { seit = +JSON.parse(fs.readFileSync(vpFrageFile(), 'utf8')).seit || 0; } catch {}
  if (tun === 'spaeter' || tun === 'oeffnen' || !seit || seit > Date.now()) { seit = Date.now(); try { sicher.schreiben(vpFrageFile(), JSON.stringify({ seit })); } catch {} }
  if (tun === 'oeffnen') { fernSeite('', true); return true; }
  return Date.now() - seit >= VP_WOCHE;
}
// Zwischenfrage «Wie gut hilft dir Lumen?» (Regeln und Karte: ui/zwischenfrage.js). Hier nur der Stand auf diesem Gerät und ob es passt:
// nicht, wenn heute oder gestern ein Notfall, eine Sperre oder ein Fall war. Aus dem Tagebuch geht nur dieses Ja oder Nein an die Seite.
const zfDatei = () => path.join(app.getPath('userData'), 'zwischenfrage.json');
function zfRuhig() {
  const dd = diaryLoad(); if (diaryFehler || dd.sosUntil > Date.now()) return false;
  return [0, 1].every(n => { const d = new Date(); d.setDate(d.getDate() - n); const x = dd.days[todayStr(d)] || {}; return !(x.notfall || []).length && !(x.sperren || []).length && x.rein !== false; });
}
function zfSauber(a) {
  if (!a || typeof a !== 'object') return null;
  const z = x => (Number.isFinite(+x) ? Math.max(0, Math.round(+x)) : 0);
  return { seit: z(a.seit), naechste: z(a.naechste), runde: z(a.runde), weg: z(a.weg), nie: a.nie === true, tage: (Array.isArray(a.tage) ? a.tage : []).map(String).filter(t => /^\d{4}-\d\d-\d\d$/.test(t)).slice(-3),
    wunsch: /^[a-z-]{1,24}$/.test(a.wunsch) ? a.wunsch : '', wunschBuild: z(a.wunschBuild) };
}
const geraetText = () => `Lumen ${app.getVersion()} · ${plattform.ANDROID ? 'Android' : plattform.WIN ? 'Windows' : 'Mac'} · ${i18n.sprache()}`;
function zwischenfrage(arg) {
  if (!s.setupDone || locked || !arg || s.kind) return null; // Handy eines Kindes: keine Rückfragen von Lumen
  if (arg.cmd === 'setzen') { const n = zfSauber(arg.stand); if (!n) return false; try { sicher.schreibenJson(zfDatei(), n); return true; } catch { return false; } }
  if (arg.cmd !== 'holen') return null;
  return { stand: zfSauber(sicher.lesenJson(zfDatei())), ruhig: zfRuhig(), build: updateInfo().jetzt, wuensche: neuigkeitenLib.wuensche(updQuelle.geraet), key: RUECKMELDUNG_SCHLUESSEL, technik: geraetText() };
}
ipcMain.handle('startInfo', (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/start')) return null;
  if (cmd === 'openDiary') { openDiary(); return true; }
  if (cmd === 'sos') { startSos(); return true; }
  if (cmd === 'ermutigung') return ermutigungAktuell();
  if (cmd === 'ermutigungAntwort') return ermutigungAntwort(arg);
  if (cmd === 'meinWort') return kmMeinWort();
  if (cmd === 'nachrichten') return nachrZahlen();
  if (cmd === 'ermutigungWeg') { const l = ermutigungen(); if (l.length) { l[l.length - 1].weg = true; try { sicher.schreiben(ermFile(), JSON.stringify(l)); } catch {} } return true; }
  if (cmd === 'vpFrage') return vpFrage(arg);
  if (cmd === 'zwischenfrage') return zwischenfrage(arg);
  if (cmd === 'calendar') { openPage('kalender', 'Lumen – Kalender', 1040, 820); return true; }
  if (cmd === 'look') { openPage('darstellung', 'Lumen – Darstellung', 720, 820); return true; }
  if (cmd === 'heute') { openPage('heute'); return true; }
  if (cmd === 'fokus') { openPage('fokuszeiten'); return true; }
  if (cmd === 'mail') { openPage('mail'); return true; }
  if (cmd === 'statistik') { openPage('statistik'); return true; }
  if (cmd === 'programm') { openPage('programm'); return true; }
  if (cmd === 'karte') { openPage('karte'); return true; }
  if (cmd === 'werkzeug' && WERKZEUGE.includes(arg)) { openPage(arg); return true; }
  if (cmd === 'seite' && arg === 'werkzeuge') { seiteOeffnen('leiste-waehlen'); return true; } // «Startseite anpassen» (start.js): gleich mit Häuschen und Nadeln
  if (cmd === 'seite' && (WZ_ALLE.includes(arg) || WZ_OHNE_SYMBOL.includes(arg) || arg === 'werkzeuge' || arg === 'abgleich' || istWebApp(arg))) { seiteOeffnen(arg); return true; }
  if (cmd === 'seite' && (arg === 'saeule' || arg === 'haus')) { openPage(arg); return true; }
  if (cmd === 'gewohnheit') { // eine Gewohnheit von heute auf der Startseite abhaken oder zurücknehmen
    const dd = diaryLoad(), k = todayStr(), g = ((dd.config || {}).routine || []).find(r => r === arg); if (!g) return false;
    const x = dd.days[k] ||= {}; x.routine = { ...(x.routine || {}), [g]: !(x.routine || {})[g] }; x._t = Date.now(); diarySave(); broadcastDiary(); return true;
  }
  if (cmd === 'symbole') return wzStart();
  if (cmd === 'leiste') return wzLeiste(); // unten auf der Startseite steht nur, was hier fehlt
  if (cmd === 'tag') return taTun(arg && arg.cmd, arg && arg.arg);
  const dd = diaryLoad(), c = dd.config || {}, x = dd.days[todayStr()] || {};
  const routine = (Array.isArray(c.routine) ? c.routine : DEFAULT_ROUTINE);
  const rDone = routine.filter(r => (x.routine || {})[r]).length + (x.routineExtra || []).filter(i => i.t && i.d).length;
  const rTotal = routine.length + (x.routineExtra || []).filter(i => i.t).length;
  const tasks = (x.tasks || []).flat().filter(t => t && t.t).concat(agHeute().map(a => ({ t: a.t + (a.zeit ? ' (' + a.zeit + ')' : ''), d: a.erledigt || !!(a.wdh && a.erledigtAm && todayStr(new Date(a.erledigtAm)) === todayStr()) })));
  const p = streakPattern();
  const l30 = Array.from({ length: 30 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return todayStr(d); });
  return { streak: p.streak, tage30: nachfallLib.reineTage(dd.days, l30), day: p.day, critical: p.critical, median: p.median, goal: +c.goal || 30,
    routine: [rDone, rTotal], gewohnheiten: rTotal === routine.length ? routine.map(r => [r, !!(x.routine || {})[r]]) : [], ave: x.ave || {}, tasks: [tasks.filter(t => t.d).length, tasks.length],
    open: tasks.filter(t => !t.d).map(t => t.t).slice(0, 5), leitsatz: x.leitsatz || '', warum: +c.warumBis > Date.now() ? c.why || '' : '', rein: x.rein ?? null, saeule: x.saeule || null, zurueck: !glaube() && nachFallOffen(dd), abend: !!(x.gefuehle || x.minus || x.plus), fokus: fzToday(), wochenziel: wochenziel(dd), programme: alleProgInfos(dd), programm: alleProgInfos(dd)[0] || null, tag: taLib.ansicht(taRoh(), taKontext()) };
});

// ---- Tagebuch (bleibt nur auf diesem Mac, im Benutzerordner) ----
let diaryWin = null, diaryFile = null, diary = null, diaryVerschl = false, diaryFehler = false;
const tagebuchDatei = require('./lib/tagebuch-datei');
function diaryWrite() { // nie über ein Tagebuch schreiben, das sich nicht öffnen liess
  if (!diary || diaryFehler || !diaryFile) return;
  try { diaryVerschl = tagebuchDatei.schreiben(diaryFile, diary, safeStorage, diaryVerschl) || diaryVerschl; } catch (e) { console.error('Tagebuch', e.message); }
}
function diaryLoad() {
  if (diary) return diary;
  diaryFile = path.join(app.getPath('userData'), 'tagebuch.json');
  // Verschlüsselt (lib/tagebuch-datei.js; am Mac über lib/tresor.js); unter Windows ist safeStorage vor «ready» nicht erreichbar
  const r = tagebuchDatei.lesen(diaryFile, app.isReady() ? safeStorage : null);
  if (r.fehler && r.verschluesselt && !app.isReady()) return { days: {}, config: { v19: true } }; // vorläufig, nicht merken
  diaryVerschl = r.verschluesselt;
  if (r.fehler) {
    diaryFehler = true; diary = { days: {}, config: { v19: true } };
    setTimeout(() => dialog.showMessageBox({ type: 'warning', message: 'Tagebuch gerade nicht lesbar', detail: 'Dein Tagebuch ist verschlüsselt und liess sich gerade nicht öffnen. Lumen hat nichts daran verändert. Bitte Lumen neu starten und, falls der Mac nach dem Schlüsselbund fragt, «Immer erlauben» wählen.' }).catch(() => {}), 1500);
    return diary;
  }
  diary = r.daten && typeof r.daten === 'object' ? r.daten : {};
  if (!diary.days) diary.days = {};
  if (!diaryVerschl && Object.keys(diary.days).length && tagebuchDatei.verfuegbar(safeStorage) && app.isReady()) setTimeout(diarySave, 0); // bisher unverschlüsselt: jetzt verschlüsseln
  // Wer Lumen schon vor 1.9 nutzte, behält die bisherigen Vorgaben als eigene Einträge
  const c0 = diary.config ||= {};
  if (!c0.v19 && !Object.keys(diary.days).length) c0.v19 = true; // neues, leeres Tagebuch
  if (!c0.v19) {
    const c = c0;
    if (!Array.isArray(c.routine) || !c.routine.length) c.routine = ['Zähne putzen, Wasser trinken, Bett machen', 'Sport: 30 Liegestützen', 'Morgengebet', 'Bibelstudium 15 Minuten', 'Motivation'];
    if (!Array.isArray(c.areas) || c.areas.length !== 3) c.areas = ['Ich', 'Erwachsener', 'Katholik'];
    c.v19 = true; diarySave();
  }
  return diary;
}
function diarySave() { if (typeof riskCache !== 'undefined') riskCache.t = 0; if (typeof syncSoon === 'function') syncSoon(); if (typeof abBald === 'function') abBald(); diaryWrite(); }
ipcMain.handle('diary', (e, cmd, arg) => {
  const d = diaryLoad();
  if (cmd === 'get') { flushUsage(); return { ...d, abschlussHeute: mtLib.abschlussAb(mtCfg(), mtSchlaf(), d.config) }; }
  if (cmd === 'saveDay' && arg && /^\d{4}-\d\d-\d\d$/.test(arg.date)) {
    // Nur heute (und kurz nach Mitternacht der Vortag) darf geändert werden; «rein» erst ab der Abschlusszeit
    const now = new Date(), y = new Date(now); y.setDate(y.getDate() - 1);
    const editable = arg.date === todayStr(now) || (arg.date === todayStr(y) && now.getHours() < 4);
    if (!editable) return false;
    const prevRein = (d.days[arg.date] || {}).rein;
    if (arg.day && arg.day.rein !== prevRein && arg.date === todayStr(now)) {
      const per = /^\d{1,2}:\d{2}$/.test(arg.day.ende || '') ? arg.day.ende : null;
      const ab = String(per || mtLib.abschlussAb(mtCfg(), mtSchlaf(), d.config)).split(':').map(Number);
      const abMin = Math.min(23 * 60 + 30, Math.max(per ? 17 * 60 : 18 * 60, (ab[0] || 21) * 60 + (ab[1] || 0)));
      if (now.getHours() * 60 + now.getMinutes() < abMin) arg.day = { ...arg.day, rein: prevRein ?? null };
    }
    // Notfall- und Fokus-Einträge schreibt nur Lumen selbst, sie bleiben erhalten
    const prev = d.days[arg.date] || {}, keep = {};
    for (const k of SERVER_KEYS) if (prev[k] != null) keep[k] = prev[k];
    const next = { ...(arg.day || {}), ...keep, _t: Date.now() };
    for (const k of SERVER_KEYS) if (!(k in keep)) delete next[k];
    if (Object.keys(next).length) d.days[arg.date] = next; else delete d.days[arg.date];
    diarySave(); return true;
  }
  if (cmd === 'noteMoment' && arg && d.days[arg.date] && (d.days[arg.date].notfall || [])[arg.i]) {
    d.days[arg.date].notfall[arg.i].gedanken = String(arg.gedanken || '').slice(0, 4000); diarySave(); return true;
  }
  // Bisherige reine Tage vor Lumen nachtragen (einmalig, nur solange kein Fall eingetragen ist)
  if (cmd === 'setPrior' && arg && /^\d{4}-\d\d-\d\d$/.test(arg.from)) {
    if ((d.config || {}).vorher || Object.values(d.days).some(x => x && x.rein === false)) return { ok: false, error: 'Das geht nur einmal am Anfang.' };
    const from = new Date(arg.from + 'T12:00:00'), y = new Date(); y.setHours(12, 0, 0, 0); y.setDate(y.getDate() - 1);
    const n = Math.round((y - from) / 864e5) + 1;
    if (!(n >= 1 && n <= 3650)) return { ok: false, error: 'Bitte ein Datum in der Vergangenheit wählen.' };
    const now = Date.now();
    for (let i = 0; i < n; i++) { const k = todayStr(new Date(y.getTime() - i * 864e5)); const x = d.days[k] || {}; if (x.rein == null) d.days[k] = { ...x, rein: true, vorher: true, _t: now }; }
    d.config = { ...(d.config || {}), vorher: { from: arg.from, n, am: todayStr() }, _t: now };
    diarySave(); broadcastDiary(); return { ok: true, n };
  }
  if (cmd === 'skipPrior') { d.config = { ...(d.config || {}), vorher: { n: 0, am: todayStr() }, _t: Date.now() }; diarySave(); return { ok: true }; }
  if (cmd === 'helfer') return helferCmd(arg);
  if (cmd === 'nachFall') return nachFall(arg);
  if (cmd === 'saveConfig' && arg) { const { helfer, contact, routinen } = d.config || {}; d.config = { ...arg, ...(helfer ? { helfer, contact } : {}), routinen, _t: Date.now() }; // die Nummern ändert nur helferCmd, die Routinen nur routinen.html
    diarySave(); return true; }
  if (cmd === 'sos') { startSos(); broadcastDiary(); const e = sosEntry() || {}; return { until: sosUntil(), gedanken: e.gedanken || '', ausloeser: e.ausloeser || [], gefuehle: e.gefuehle || [], drang: e.drang || 0, alternative: e.alternative || '' }; }
  if (cmd === 'sosNote') return sosNote(arg);
  if (cmd === 'move') return noteMove(arg);
  if (cmd === 'unmove' && Number.isInteger(arg)) { diaryLog(x => { if (x.bewegung) x.bewegung.splice(arg, 1); }); broadcastDiary(); return true; }
  if (cmd === 'risk') { const p = riskProfile(); return { events: p.events, slots: describeSlots(p), learning: !!s.riskLearning }; }
  if (cmd === 'pattern') return streakPattern();
  if (cmd === 'milestone' && Number.isInteger(arg)) { d.milestones ||= []; if (!d.milestones.includes(arg)) d.milestones.push(arg); diarySave(); return true; }
  if (cmd === 'fall') { const k = todayStr(); d.days[k] ||= {}; d.days[k].fallZeit = arg ? new Date().toTimeString().slice(0, 5) : undefined; diarySave(); return true; }
  if (cmd === 'backup') return diaryBackup(e.sender, arg);
  if (cmd === 'syncSetupAgain') { syncNow(); const st = syncState(); return st.error ? { ok: false, error: st.error } : { ok: true }; }
  if (cmd === 'syncOff') { syncState({ on: false }); return { ok: true }; }
  if (cmd === 'syncStatus') { const st = syncState(); return { on: !!st.on, last: st.last || 0, error: st.error || '', icloud: fs.existsSync(ICLOUD) }; }
  if (cmd === 'restore') return diaryRestore(e.sender, arg);
  if (cmd === 'openBible') { if (Date.now() < sosUntil()) return false; if (!locked) { win && win.show(); newTab('lumen://app/bibel.html' + (arg || '')); } return true; }
  return null;
});

// Was noch auf das verzögerte Speichern wartet, jetzt in die Dateien schreiben
function umzugSpeichern() {
  flushUsage(); diarySave();
  if (nz) nzSave(true);
  if (hb && !hbFehler) hbSave(true);
  if (kt && !ktFehler) ktSave(true);
  if (hist && histFile) { clearTimeout(histT); try { sicher.schreiben(histFile, JSON.stringify(hist)); } catch {} }
}
// ---- Umzug und Sicherung: alles in einer verschlüsselten Datei (Seite «Sicherung») ----
const sicherungStandDatei = () => path.join(app.getPath('userData'), 'sicherung-stand.json');
ipcMain.handle('umzug', async (e, cmd, pw) => {
  // Hinweis in Dateitresor, Passwörtern und Haushaltsbuch: wann zuletzt gesichert, läuft der Abgleich dafür?
  if (cmd === 'stand') {
    const b = (/^lumen:\/\/app\/(dateitresor|passwoerter|haushalt)\.html/.exec(e.sender.getURL() || '') || [])[1]; if (!b) return null;
    let letzte = 0; try { letzte = +sicher.lesenStreng(sicherungStandDatei()).letzte || 0; } catch {}
    return { letzte, abgleich: !!(abLaden().an && abLaden().bereiche[b]) };
  }
  if (!(e.sender.getURL() || '').startsWith('lumen://app/sicherung')) return null;
  const w = BrowserWindow.fromWebContents(e.sender) || win, dir = app.getPath('userData');
  if (typeof pw !== 'string' || !pw) return { ok: false, error: 'Bitte das Passwort eingeben.' }; // ältere Sicherungen dürfen kürzere Passwörter haben
  if (cmd === 'sichern') {
    if (pw.length < 10) return { ok: false, error: 'Das Passwort braucht mindestens 10 Zeichen.' };
    if (!(await pfBestaetigen(e.sender, 'alle Lumen-Daten mit Passwörtern und Profil sichern', 'Alles in eine Datei sichern?', 'Sichern'))) return { ok: false, error: 'Nicht bestätigt.' };
    const r = await dialog.showSaveDialog(w, { title: 'Lumen sichern', defaultPath: path.join(app.getPath('documents'), 'Lumen-Umzug-' + todayStr() + '.lumenumzug'), filters: [{ name: 'Lumen-Umzug', extensions: ['lumenumzug'] }] });
    if (r.canceled || !r.filePath) return { ok: false };
    try {
      umzugSpeichern();
      const fehlt = [], out = umzugLib.packen(dir, safeStorage, pw, { fehlt });
      sicher.schreiben(r.filePath, JSON.stringify(out), 0o600);
      umzugLib.oeffnen(JSON.parse(fs.readFileSync(r.filePath, 'utf8')), pw); // gleich nachlesen: lässt sie sich wirklich öffnen?
      if (!fehlt.length) { try { sicher.schreiben(sicherungStandDatei(), JSON.stringify({ letzte: Date.now() })); } catch {} }
      return { ok: true, file: path.basename(r.filePath), anzahl: out.anzahl, fehlt: fehlt.length };
    } catch (err) { return { ok: false, error: 'Konnte nicht speichern: ' + err.message }; }
  }
  if (cmd === 'laden') {
    if (!safeStorage.isEncryptionAvailable()) return { ok: false, error: 'Die Verschlüsselung des Macs ist gerade nicht verfügbar.' };
    const r = await dialog.showOpenDialog(w, { title: 'Lumen-Umzug laden', properties: ['openFile'], filters: [{ name: 'Lumen-Umzug', extensions: ['lumenumzug'] }] });
    if (r.canceled || !r.filePaths[0]) return { ok: false };
    let inhalt; try { inhalt = umzugLib.oeffnen(JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8')), pw); } catch { return { ok: false, error: 'Die Datei liess sich nicht öffnen. Stimmt das Passwort?' }; }
    const q = await dialog.showMessageBox(w, { type: 'question', buttons: ['Übernehmen und neu starten', 'Abbrechen'], defaultId: 0, cancelId: 1, message: 'Daten übernehmen?', detail: 'Was auf diesem Mac schon steht, bleibt. Alles aus der Sicherung kommt dazu. Nur Einstellungen wie Darstellung und Seitenleiste werden ersetzt. Lumen startet danach neu.' });
    if (q.response !== 0) return { ok: false };
    const fehler = [];
    try {
      umzugSpeichern();
      umzugLib.einspielen(dir, safeStorage, inhalt, { fehler, webApps: waVonAussen });
      dtObj = null; termineObj = null; dtKalenderAlle(); // frisch aus den Dateien, nicht aus dem alten Stand im Speicher
    } catch (err) { fehler.push(err.message); }
    if (fehler.length) dialog.showMessageBoxSync({ type: 'warning', message: 'Nicht alles liess sich übernehmen', detail: 'Lumen hat alles andere übernommen und startet jetzt neu. Behalte die Sicherung und versuche es danach nochmals.\n\n' + fehler.join('\n').slice(0, 600) });
    // Sofort neu starten, ohne zu warten: Sonst könnte Lumen den alten Stand aus dem Speicher über das Übernommene schreiben
    app.relaunch(); app.exit(0);
    return { ok: true };
  }
  return null;
});
// ---- Tagebuch-Sicherung: AES-256-GCM, Schlüssel aus eigenem Passwort (lib/schluessel.js) ----
const crypto = require('crypto');
const schluesselLib = require('./lib/schluessel');
async function diaryBackup(sender, pw) {
  if (typeof pw !== 'string' || pw.length < 10) return { ok: false, error: 'Das Passwort braucht mindestens 10 Zeichen.' };
  flushUsage();
  const w = BrowserWindow.fromWebContents(sender) || win;
  const r = await dialog.showSaveDialog(w, { title: 'Tagebuch sichern', defaultPath: path.join(app.getPath('documents'), 'Lumen-Tagebuch-' + todayStr() + '.lumensicherung'), filters: [{ name: 'Lumen-Sicherung', extensions: ['lumensicherung'] }] });
  if (r.canceled || !r.filePath) return { ok: false };
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), key = schluesselLib.ableiten(pw, salt, schluesselLib.KDF);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(JSON.stringify(diaryLoad())), c.final()]);
  const out = { lumen: 'tagebuch', v: 2, kdf: { ...schluesselLib.KDF }, salt: salt.toString('base64'), iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') };
  try { fs.writeFileSync(r.filePath, JSON.stringify(out)); } catch (err) { return { ok: false, error: 'Konnte nicht speichern: ' + err.message }; }
  const dd = diaryLoad(); dd.config = { ...(dd.config || {}), lastBackup: todayStr() }; diarySave();
  return { ok: true, file: path.basename(r.filePath) };
}
async function diaryRestore(sender, pw) {
  if (typeof pw !== 'string' || !pw) return { ok: false, error: 'Bitte das Passwort der Sicherung eingeben.' };
  const w = BrowserWindow.fromWebContents(sender) || win;
  const r = await dialog.showOpenDialog(w, { title: 'Sicherung laden', properties: ['openFile'], filters: [{ name: 'Lumen-Sicherung', extensions: ['lumensicherung'] }] });
  if (r.canceled || !r.filePaths[0]) return { ok: false };
  let restored;
  try {
    const f = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8'));
    if (f.lumen !== 'tagebuch') throw new Error();
    const key = schluesselLib.ableiten(pw, Buffer.from(f.salt, 'base64'), f.kdf);
    const dc = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(f.iv, 'base64'));
    dc.setAuthTag(Buffer.from(f.tag, 'base64'));
    restored = JSON.parse(Buffer.concat([dc.update(Buffer.from(f.data, 'base64')), dc.final()]).toString('utf8'));
    if (!restored || typeof restored.days !== 'object') throw new Error();
  } catch { return { ok: false, error: 'Die Sicherung liess sich nicht öffnen. Stimmt das Passwort?' }; }
  const cur = diaryLoad();
  if (diaryFehler) return { ok: false, error: 'Dein Tagebuch auf diesem Mac liess sich gerade nicht öffnen. Bitte Lumen neu starten und nochmals versuchen.' };
  // Zusammenführen: hier Geschriebenes bleibt, alles Fehlende (Tage, Kurse, Pläne, Einstellungen) kommt aus der Sicherung
  const added = Object.keys(restored.days || {}).filter(k => !cur.days[k]).length;
  Object.assign(cur, tagebuchZusammen.wiederherstellen(cur, restored)); delete cur.programm;
  diarySave(); broadcastDiary();
  return { ok: true, added };
}

// ---- Bildschirmzeit: Zeit im Browser und auf Ablenkungsseiten pro Tag (ohne Adressen) ----
const usage = { surf: 0, abl: 0, day: null };
function usageTick() {
  if (!win || win.isDestroyed() || !win.isFocused() || win.isMinimized() || locked || overlay) return;
  const seiten = zeitSeiten(); if (!seiten.length) return;
  if (usage.day && usage.day !== todayStr()) flushUsage();
  usage.day = todayStr(); usage.surf += 30;
  if (seiten.some(ablenkend)) usage.abl += 30;
}
function flushUsage() {
  if (!usage.day || (!usage.surf && !usage.abl)) return;
  const dd = diaryLoad(); dd.days[usage.day] ||= {};
  const z = dd.days[usage.day].zeit ||= { surf: 0, ablenkung: 0 };
  z.surf += usage.surf; z.ablenkung += usage.abl; usage.surf = 0; usage.abl = 0;
  diarySave();
}

// ---- Tagebuch-Abgleich Mac <-> iPhone über iCloud Drive (verschlüsselt) ----
// Älterer Weg, durch «Abgleich zwischen Geräten» ersetzt: läuft mit dem gespeicherten Schlüssel weiter, neu einrichten geht nicht mehr
// Windows: iCloud für Windows legt iCloud Drive unter %USERPROFILE%\iCloudDrive ab
const ICLOUD = plattform.WIN ? path.join(os.homedir(), 'iCloudDrive') : path.join(os.homedir(), 'Library', 'Mobile Documents', 'com~apple~CloudDocs');
const SYNC_FILE = path.join(ICLOUD, 'Lumen', 'Tagebuch.lumensicherung');
let syncT = null, syncing = false;
function syncState(patch) {
  const f = path.join(app.getPath('userData'), 'abgleich.json');
  let st = {}; try { st = JSON.parse(fs.readFileSync(f, 'utf8')); } catch {}
  if (patch) { st = { ...st, ...patch }; try { sicher.schreiben(f, JSON.stringify(st), 0o600); } catch {} }
  return st;
}
function encryptDiary(obj, salt, key) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj)), c.final()]);
  return JSON.stringify({ lumen: 'tagebuch', v: 1, salt: salt.toString('base64'), iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') });
}
function decryptDiary(f, key) {
  const dc = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(f.iv, 'base64'));
  dc.setAuthTag(Buffer.from(f.tag, 'base64'));
  return JSON.parse(Buffer.concat([dc.update(Buffer.from(f.data, 'base64')), dc.final()]).toString('utf8'));
}
const { mergeDiary } = tagebuchZusammen; // Regeln in lib/tagebuch-zusammen.js (auch für Sicherung und Umzug)
function syncSoon() { const st = syncState(); if (!st.on || syncing) return; clearTimeout(syncT); syncT = setTimeout(syncNow, 15000); }
function syncNow() {
  const st = syncState(); if (!st.on || syncing) return;
  diaryLoad(); if (diaryFehler) return; // Tagebuch liess sich nicht öffnen: nichts abgleichen
  syncing = true;
  try {
    const key = Buffer.from(st.key, 'base64'), salt = Buffer.from(st.salt, 'base64');
    let merged = diaryLoad();
    if (fs.existsSync(SYNC_FILE)) {
      const f = JSON.parse(fs.readFileSync(SYNC_FILE, 'utf8'));
      if (f.salt !== st.salt) throw new Error('Die Datei in iCloud wurde mit einem anderen Passwort erstellt. Bitte den Abgleich neu einschalten.');
      merged = mergeDiary(diaryLoad(), decryptDiary(f, key));
      diary.days = merged.days; diary.config = merged.config; diary.milestones = merged.milestones; if (merged.plaene) { diary.plaene = merged.plaene; delete diary.programm; } for (const f of ['zeitweg', 'zeitwegAufgabe', 'zeitwegAus', 'kurs', 'schwerePlan', 'tagesablauf']) if (merged[f]) diary[f] = merged[f];
      diaryWrite();
    }
    fs.mkdirSync(path.dirname(SYNC_FILE), { recursive: true });
    const { sosUntil: _a, sosEntry: _b, ...shareable } = diary;
    fs.writeFileSync(SYNC_FILE + '.tmp', encryptDiary(shareable, salt, key)); fs.renameSync(SYNC_FILE + '.tmp', SYNC_FILE);
    syncState({ last: Date.now(), error: '' });
    if (diaryWin && !diaryWin.isDestroyed()) broadcastDiary();
  } catch (err) { syncState({ error: err.message.includes('authenticate') ? 'Entschlüsseln fehlgeschlagen. Stimmt das Passwort?' : err.message }); }
  finally { syncing = false; }
}

// ---- Abgleich zwischen Geräten (1.82): Tagebuch, Notizen, Passwörter, Aufgaben, Lesezeichen, Web-Apps, Profil, Darstellung ----
// Verschlüsselt in iCloud Drive/Lumen/Abgleich (lib/abgleich.js). Seit 2.22 auch Verlauf, Mail-Konten und der Schutz: strenger gilt
// sofort, lockerer erst mit dem Passwort der Vertrauensperson (lib/schutz-abgleich.js). Passwort und Freigabe-Codes nie.
const abLib = require('./lib/abgleich');
const AB_ORDNER = path.join(ICLOUD, 'Lumen', 'Abgleich');
const AB_TRESOR = path.join(AB_ORDNER, 'tresor.json');
const AB_STANDARD = { tagebuch: true, notizen: true, passwoerter: true, aufgaben: true, kalender: true, haushalt: false, kontakte: true, lesezeichen: true, spaeterlesen: true, webapps: true, profil: false, darstellung: false, dateitresor: false, schutz: true, verlauf: true, mail: true };
const AB_HEIKEL = ['passwoerter', 'profil', 'haushalt', 'dateitresor', 'mail'];
const AB_HEIKEL_TEXT = { mail: 'deine Mail-Konten mit deinen anderen Geräten abgleichen', passwoerter: 'deine Passwörter mit deinen anderen Geräten abgleichen', profil: 'Mein Profil mit deinen anderen Geräten abgleichen', haushalt: 'dein Haushaltsbuch mit deinen anderen Geräten abgleichen', dateitresor: 'den Dateitresor mit deinen anderen Geräten abgleichen' };
let abSt = null, abKey = null, abLaeuft = false, abT = null;
const abFile = () => path.join(app.getPath('userData'), 'abgleich-geraete.json');
function abLaden() {
  if (abSt) return abSt;
  try { abSt = sicher.lesenStreng(abFile()); } catch { abSt = {}; }
  abSt.bereiche = { ...AB_STANDARD, ...(abSt.bereiche || {}) }; abSt.basis ||= {}; abSt.stand ||= {}; abSt.fehlerB ||= {};
  return abSt;
}
function abSpeichern() { try { fs.writeFileSync(abFile() + '.tmp', JSON.stringify(abSt), { mode: 0o600 }); fs.renameSync(abFile() + '.tmp', abFile()); } catch {} }
function abSchluessel() {
  if (abKey) return abKey;
  const st = abLaden(); if (!st.schluessel) return null;
  try { abKey = Buffer.from(safeStorage.decryptString(Buffer.from(st.schluessel, 'base64')), 'base64'); } catch { abKey = null; }
  return abKey && abKey.length === 32 ? abKey : null;
}
const abDec = b => { try { return safeStorage.decryptString(Buffer.from(b, 'base64')); } catch { return null; } };
const abEnc = t => safeStorage.encryptString(String(t)).toString('base64');
const abJson = n => { try { return JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), n), 'utf8')); } catch { return null; } };
const abSchreibeJson = (n, j) => { const f = path.join(app.getPath('userData'), n); fs.writeFileSync(f + '.tmp', JSON.stringify(j), { mode: 0o600 }); fs.renameSync(f + '.tmp', f); };
const abUrlOk = u => typeof u === 'string' && /^https?:\/\/[^\s]{1,2000}$/i.test(u);
// Bilder aus Notizen und Profil kommen von einem anderen Gerät: auch hier durch den Bildfilter
async function abBildOk(url) {
  const m = /^data:(image\/(png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(url || '');
  if (!m || url.length > 6e6) return false;
  if (s.enabled === false || s.imageFilter === false) return true;
  try { const r = await classifyBytes(Buffer.from(m[3], 'base64'), m[1]); return !!r.ok && verdictOf(r.scores) !== 'bad'; } catch { return false; }
}
function diaryUebernehmen(m) {
  diaryLoad();
  diary.days = m.days || {}; diary.config = m.config || diary.config; diary.milestones = m.milestones || [];
  if (m.plaene) { diary.plaene = m.plaene; delete diary.programm; }
  for (const f of ['zeitweg', 'zeitwegAufgabe', 'zeitwegAus', 'kurs', 'schwerePlan', 'tagesablauf']) if (m[f]) diary[f] = m[f];
  diarySave(); if (diaryWin && !diaryWin.isDestroyed()) broadcastDiary();
}
// Schutz (2.22): standardmässig überall gleich. Strenger gilt sofort, lockerer wartet auf das Passwort der Vertrauensperson.
// Im geschützten Modus schreibt nur der Wächter (root) die Einstellungen und prüft selbst, dass es strenger ist (lib/schutz.js).
const schutzAb = require('./lib/schutz-abgleich');
async function schutzAnwenden(werte, mitPasswort, pin) {
  const patch = schutzAb.fuerGeraet(werte, 'mac');
  if (!Object.keys(patch).length) return;
  const alt = s;
  if (settings.isProtected()) {
    const r = await settings.waechterFrage({ cmd: mitPasswort ? 'schutzLockern' : 'schutzStrenger', p: werte, pin: mitPasswort ? String(pin || '').slice(0, 200) : undefined }, 60);
    if (r.ergebnis !== 'ok') throw new Error(r.ergebnis === 'falsch' ? 'Das Passwort stimmt nicht.' : r.ergebnis === 'zuviele' ? 'Zu viele Versuche. Bitte in 15 Minuten nochmals.' : 'Der Lumen-Wächter hat den Schutz nicht übernommen. Bitte Lumen auf den neuesten Stand bringen.');
  } else await settings.save({ ...s, ...patch });
  s = settings.load(); noteSettingsChange(alt, s); cache.clear();
  broadcast('settings-changed', publicSettings());
  checkTime(); try { layout(); } catch {}
}
async function schutzPasswortStimmt(pin) {
  if (!s.pinHash) return true;
  const r = await settings.checkPinAsync(s, pin);
  if (r !== true) await new Promise(x => setTimeout(x, 1500));
  return r === true ? true : r === 'zuviele' ? 'Zu viele Versuche. Bitte in 15 Minuten nochmals.' : r === 'keinWaechter' ? 'Der Lumen-Wächter antwortet gerade nicht.' : 'Das Passwort stimmt nicht.';
}
const AB = {
  schutz: {
    lesen() {
      const g = schutzAb.auszug(s, 'mac'), st = abLaden(), offen = st.schutzOffen || {};
      // Wartendes Lockern zählt als abgeglichener Stand, solange hier nichts anderes eingestellt wurde
      for (const k of Object.keys(offen)) { if (schutzAb.gleich(g[k], offen[k].alt)) g[k] = offen[k].neu; else delete offen[k]; }
      return { v: 1, s: { ...(st.schutzFremd || {}), ...g } };
    },
    zusammen: (key, l, f, b) => schutzAb.zusammen(v => abLib.pruefwert(key, v), l.s, f.s, b),
    async schreiben(m) {
      const st = abLaden(), neu = m.s || {}, mac = new Set(schutzAb.BEKANNT.mac);
      st.schutzFremd = Object.fromEntries(Object.entries(neu).filter(([k]) => !mac.has(k) && schutzAb.FELDER[k]));
      const { sofort, offen } = schutzAb.teilen(Object.fromEntries(Object.entries(neu).filter(([k]) => mac.has(k))), schutzAb.auszug(s, 'mac'));
      // Klappt das Übernehmen nicht, bricht der Bereich ab: sonst ginge der lockerere Stand von hier zurück in die Cloud
      await schutzAnwenden(sofort, false);
      st.schutzOffen = offen;
    }
  },
  // Verlauf (2.22): Einträge über Zeit und Adresse erkannt; Löschen geht auf alle Geräte durch
  verlauf: {
    lesen() { return { liste: abLib.verlaufSauber(histLoad()) }; },
    zusammen: (key, l, f, b = {}, fernZuerst) => abLib.zusammenVerlauf(key, l, f, b, fernZuerst),
    schreiben(m) {
      histLoad(); hist = abLib.verlaufSauber(m.liste);
      try { sicher.schreiben(histFile, JSON.stringify(hist)); } catch {}
      sendHistory();
    }
  },
  // Mail-Konten (2.22): Passwörter nur in der verschlüsselten Abgleich-Datei, hier wieder mit safeStorage
  mail: {
    lesen() {
      const konten = [];
      for (const k of mailLoad().konten) {
        let pass = null; try { pass = safeStorage.decryptString(Buffer.from(k.pass, 'base64')); } catch {}
        if (pass == null) throw new Error('Die Mail-Konten liessen sich auf diesem Mac nicht entschlüsseln.');
        const s = abLib.mailKontoSauber({ ...k, pass }); if (s) konten.push(s);
      }
      return { konten };
    },
    zusammen: (key, l, f, b = {}, fernZuerst) => abLib.zusammenMail(key, l, f, b, fernZuerst),
    schreiben(m) {
      const alt = mailLoad().konten.map(k => k.id);
      mailAcc.konten = (m.konten || []).map(abLib.mailKontoSauber).filter(Boolean).map(k => ({ ...k, pass: safeStorage.encryptString(k.pass).toString('base64') }));
      mailSpeichern();
      for (const id of new Set([...alt, ...mailAcc.konten.map(k => k.id)])) { try { mailM().schliessen(id); } catch {} }
      setTimeout(() => { try { mailPruefen(); } catch {} }, 1000);
    }
  },
  tagebuch: {
    lesen() {
      const d = diaryLoad();
      // Verschlüsseltes Tagebuch (lib/tagebuch-datei.js), das sich nicht öffnen liess: nichts abgleichen
      if (typeof diaryFehler !== 'undefined' && diaryFehler) throw new Error('Das Tagebuch liess sich auf diesem Mac nicht öffnen.');
      const { sosUntil: _a, sosEntry: _b, ...rest } = d; return JSON.parse(JSON.stringify(rest));
    },
    zusammen(key, l, f) { return { obj: mergeDiary(l, f), basis: {} }; },
    schreiben: m => diaryUebernehmen(m)
  },
  notizen: {
    lesen() { if (nz) nzSave(true); const a = nzLoad(); return { ordner: a.ordner, notizen: a.notizen }; },
    zusammen(key, l, f, b = {}, fernZuerst) {
      const o = abLib.dreiWege(key, l.ordner, f.ordner, b.o, x => x && x.id, { fernZuerst });
      const n = abLib.dreiWege(key, l.notizen, f.notizen, b.n, x => x && x.id, { fernZuerst,
        zeit: x => x.geaendert || x.erstellt || 0,
        // Gleiche Kopie auf jedem Gerät (ID aus dem Inhalt), damit sie nicht doppelt entsteht
        kopie: x => x.geloescht ? null : { ...x, id: x.id + '-k' + abLib.pruefwert(key, x).replace(/[^a-z0-9]/gi, '').slice(0, 6).toLowerCase(), titel: ((x.titel || 'Notiz') + ' (Fassung von anderem Gerät)').slice(0, 200), pin: false }
      });
      return { obj: { ordner: o.liste, notizen: n.liste }, basis: { o: o.basis, n: n.basis } };
    },
    async pruefen(m, l) {
      const alt = new Map((l.notizen || []).map(x => [x.id, abLib.stabil(x)]));
      const ordnerIds = new Set((m.ordner || []).map(o => o.id));
      m.ordner = (m.ordner || []).filter(o => o && typeof o.id === 'string' && typeof o.name === 'string').slice(0, 60).map(o => ({ id: o.id.slice(0, 40), name: o.name.slice(0, 40), farbe: NZ_FARBEN.includes(o.farbe) ? o.farbe : NZ_FARBEN[0] }));
      const out = [];
      for (const n of m.notizen || []) {
        if (!n || typeof n.id !== 'string') continue;
        if (alt.get(n.id) === abLib.stabil(n)) { out.push(n); continue; } // unverändert von hier
        let html = String(n.html || '');
        for (const mm of [...html.matchAll(/src="(data:image[^"]+)"/g)]) {
          const u = mm[1]; if (nzBilder.has(nzBildHash(u))) continue;
          if (await abBildOk(u)) nzBilder.add(nzBildHash(u)); // sonst entfernt nzHtml das Bild
        }
        out.push({ id: n.id.slice(0, 60), erstellt: +n.erstellt || Date.now(), geaendert: +n.geaendert || 0, titel: String(n.titel || '').replace(/[\r\n]+/g, ' ').slice(0, 200), html: nzHtml(html), ordner: ordnerIds.has(n.ordner) ? n.ordner : '', pin: !!n.pin, geloescht: +n.geloescht || 0 });
      }
      m.notizen = out;
    },
    schreiben(m) { const a = nzLoad(); a.ordner = m.ordner; a.notizen = m.notizen; nzSave(true); }
  },
  passwoerter: {
    lesen() {
      const d = abJson('passwoerter.json') || {}; const items = [];
      for (const i of d.items || []) { const pw = abDec(i.pw); const alt = (i.alt || []).map(a => ({ pw: abDec(a.pw), t: a.t }));
        if (pw == null || alt.some(a => a.pw == null)) throw new Error('Passwörter liessen sich nicht entschlüsseln.');
        const { alt: _weg, ...rest } = i; items.push({ ...rest, pw, ...(alt.length ? { alt } : {}) }); }
      return { items, never: d.never || [] };
    },
    zusammen(key, l, f, b = {}, fernZuerst) {
      // Doppelte werden dabei zusammengeführt, kein Passwort geht verloren (lib/passwort-doppelt.js)
      return pwDoppelt.zusammen((lo, fe, ba, id, opt) => abLib.dreiWege(key, lo, fe, ba, id, opt), l, f, b, fernZuerst, pwLib.baseDomain);
    },
    schreiben(m) {
      const d = abJson('passwoerter.json') || {}, ids = new Set();
      const eigeneId = i => { let x = String(i.id || nzId()); if (ids.has(x)) x = nzId(); ids.add(x); return x; };
      const items = m.items.filter(i => i && typeof i.pw === 'string' && typeof i.host === 'string').map(i => ({ id: eigeneId(i), host: i.host.slice(0, 200), user: String(i.user || '').slice(0, 200), pw: abEnc(i.pw), notiz: String(i.notiz || '').slice(0, pwDoppelt.NOTIZ_MAX), t: +i.t || Date.now(), u: +i.u || +i.t || Date.now(),
        ...(Array.isArray(i.alt) && i.alt.length ? { alt: i.alt.filter(a => a && typeof a.pw === 'string' && a.pw).map(a => ({ pw: abEnc(a.pw), t: +a.t || 0 })) } : {}) }));
      abSchreibeJson('passwoerter.json', { ...d, items, never: m.never.filter(x => typeof x === 'string').slice(0, 500) }); pwStore = null;
    }
  },
  aufgaben: {
    lesen() { return { liste: agLoad().liste }; },
    zusammen(key, l, f, b, fernZuerst) { const r = abLib.dreiWege(key, l.liste, f.liste, b, x => x && x.id, { fernZuerst }); return { obj: { liste: r.liste }, basis: r.basis }; },
    schreiben(m) { const a = agLoad(); a.liste = m.liste.map(agClean).filter(Boolean); agSave(); }
  },
  kalender: { // eigene Termine des Lumen-Kalenders (nicht der Apple-Kalender, der hat seinen eigenen Abgleich)
    lesen() { return { termine: JSON.parse(JSON.stringify(termine().laden().termine)) }; },
    zusammen: abLib.zusammenTermine,
    // Termine vom anderen Gerät durchlaufen dieselbe Prüfung wie beim Speichern hier
    schreiben(m) { const T = termine(), d = T.laden(); d.termine = (m.termine || []).map(x => termineLib.bereinigen(x, true)).filter(Boolean).slice(0, 5000); T.speichern(); }
  },
  haushalt: {
    lesen() {
      const a = hbLoad();
      if (hbFehler) throw new Error('Das Haushaltsbuch liess sich auf diesem Mac nicht öffnen.');
      return JSON.parse(JSON.stringify(a));
    },
    zusammen: abLib.zusammenHaushalt,
    schreiben(m) { if (hbFehler) return; hb = hbLib.bereinigen(m); hbSave(true); }
  },
  // Kontakte: die Verknüpfung mit Apple-Kontakten gilt je Mac und reist nicht mit (der andere Mac verknüpft gleiche Kontakte selbst)
  kontakte: {
    lesen() {
      if (ktFehler) throw new Error('Die Kontakte liessen sich auf diesem Mac nicht öffnen.');
      if (kt) ktSave(true); const a = ktLoad(); if (ktFehler) throw new Error('Die Kontakte liessen sich auf diesem Mac nicht öffnen.');
      return { kontakte: a.kontakte.map(({ apple, appleT, syncT, ...k }) => k), gruppen: a.gruppen };
    },
    zusammen(key, l, f, b = {}, fernZuerst) {
      const k = abLib.dreiWege(key, l.kontakte, f.kontakte, b.k, x => x && x.id, { fernZuerst, zeit: x => x.geaendert || x.erstellt || 0 });
      const g = abLib.dreiWege(key, l.gruppen, f.gruppen, b.g, x => typeof x === 'string' ? x : null, { fernZuerst });
      return { obj: { kontakte: k.liste, gruppen: g.liste }, basis: { k: k.basis, g: g.basis } };
    },
    async pruefen(m) {
      m.gruppen = (Array.isArray(m.gruppen) ? m.gruppen : []).filter(x => typeof x === 'string').map(x => x.slice(0, 40)).slice(0, 20);
      m.kontakte = (Array.isArray(m.kontakte) ? m.kontakte : []).slice(0, 5000).map(x => ktLib.kontaktSauber({ ...x, apple: undefined }, m.gruppen)).filter(Boolean);
    },
    schreiben(m) {
      const a = ktLoad(); if (ktFehler) return;
      const alt = new Map(a.kontakte.map(k => [k.id, k])), weg = new Set(m.kontakte.map(k => k.id));
      // Auf einem anderen Gerät gelöscht und hier mit Apple verknüpft (in beide Richtungen): auch in Apple-Kontakten löschen
      if (a.apple.an && a.apple.modus === 'beide') for (const k of a.kontakte) if (k.apple && !weg.has(k.id)) a.apple.weg.push(k.apple);
      a.kontakte = m.kontakte.map(k => { const o = alt.get(k.id); return o && o.apple ? { ...k, apple: o.apple, appleT: o.appleT, syncT: o.syncT } : k; });
      a.gruppen = m.gruppen.length ? m.gruppen : a.gruppen;
      ktSave(true); ktSenden();
      if (a.apple.an && a.apple.modus === 'beide') setTimeout(() => ktAppleAbgleich().catch(() => {}), 3000);
    }
  },
  lesezeichen: {
    lesen() { if (!bookmarks) loadBookmarks(); return lzLib.abLesen(bookmarks); },
    zusammen(key, l, f, b, fernZuerst) { return lzLib.abZusammen((x, y, z) => abLib.dreiWege(key, x, y, z, e => e && e.url, { fernZuerst }), l, f, b); },
    schreiben(m) { bookmarks = lzLib.sauber(lzLib.abAlle(m).filter(x => x && abUrlOk(x.url))); saveBookmarks(); sendTabs(); }
  },
  spaeterlesen: {
    lesen() { return { liste: splLaden() }; },
    zusammen(key, l, f, b, fernZuerst) { const r = abLib.dreiWege(key, l.liste, f.liste, b, x => x && x.url, { fernZuerst, zeit: x => x.geaendert || 0 }); return { obj: { liste: r.liste }, basis: r.basis }; },
    schreiben(m) { splSichern(m.liste.filter(x => x && abUrlOk(x.url))); }
  },
  webapps: {
    lesen() { return { liste: webAppsLaden() }; },
    zusammen(key, l, f, b, fernZuerst) { const r = abLib.dreiWege(key, l.liste, f.liste, b, x => x && x.id, { fernZuerst }); return { obj: { liste: r.liste }, basis: r.basis }; },
    schreiben(m, l) {
      const liste = waVonAussen(m.liste, l.liste);
      webAppsSpeichern(liste); waGeaendert();
    }
  },
  profil: {
    lesen() {
      const d = abJson('profil.json') || {}, o = {};
      for (const k of ['a', 'z', 'f']) if (d[k]) { const t = abDec(d[k]); if (t == null) throw new Error('Das Profil liess sich nicht entschlüsseln.'); o[k] = JSON.parse(t); }
      return o;
    },
    zusammen(key, l, f, b, fernZuerst) { return abLib.dreiWegeObjekt(key, l, f, b, fernZuerst); },
    async pruefen(m, l) { if (m.f && abLib.stabil(m.f) !== abLib.stabil(l.f) && !(await abBildOk(m.f.url))) m.f = l.f; },
    schreiben(m) {
      const d = abJson('profil.json') || {}, out = { ...d };
      for (const k of ['a', 'z', 'f']) { if (m[k] && typeof m[k] === 'object') out[k] = abEnc(JSON.stringify(m[k])); else delete out[k]; }
      out.u = Date.now(); abSchreibeJson('profil.json', out); pfStore = null;
    }
  },
  // Dateitresor (1.96): Liste wie die anderen Bereiche; die Dateien selbst liegen einzeln verschlüsselt in Abgleich/dateitresor/
  dateitresor: {
    lesen() {
      const a = dt().daten(), docs = a.dokumente.filter(d => !d.nurHier);
      for (const d of docs) { dtFernAblegen(d.fid, 'd'); if (d.vid) dtFernAblegen(d.vid, 'v'); }
      return { kategorien: a.kategorien, dokumente: docs };
    },
    zusammen(key, l, f, b = {}, fernZuerst) {
      const k = abLib.dreiWege(key, l.kategorien, f.kategorien, b.k, x => x && x.id, { fernZuerst });
      const d = abLib.dreiWege(key, l.dokumente, f.dokumente, b.d, x => x && x.id, { fernZuerst, zeit: x => x.geaendert || 0 });
      return { obj: { kategorien: k.liste, dokumente: d.liste }, basis: { k: k.basis, d: d.basis } };
    },
    async pruefen(m) { // Dateien vom anderen Gerät holen; Vorschaubilder durch den Bildfilter (Seiten prüft die Seite beim Zeigen)
      for (const d of m.dokumente || []) {
        if (!d || typeof d.fid !== 'string') continue;
        if (!dt().hatDatei(d.fid)) { const b = dtFernHolen(d.fid, 'd'); if (b) dt().rohSchreiben(d.fid, b, 'd'); }
        if (d.vid && !dt().hatVorschau(d.vid)) { const b = dtFernHolen(d.vid, 'v'); if (b && await dtBildOk(b, 'jpg')) dt().rohSchreiben(d.vid, b, 'v'); }
      }
    },
    schreiben(m) {
      const hier = dt().daten().dokumente.filter(d => d.nurHier);
      dt().uebernehmen({ kategorien: m.kategorien, dokumente: [...m.dokumente.filter(d => !hier.some(h => h.id === d.id)), ...hier] });
      dtKalenderAlle(); dtFernAufraeumen(m);
    }
  },
  darstellung: {
    lesen() { const { eigenMass, ...l } = lookLoad(); return l; }, // eigenes Foto bleibt auf dem Gerät; wo es fehlt, gilt das gewählte Bild
    zusammen(key, l, f, b, fernZuerst) { return abLib.dreiWegeObjekt(key, l, f, b, fernZuerst); },
    schreiben(m) { lookCache = lookPruefen({ ...lookLoad() }, m); try { abSchreibeJson('darstellung.json', lookCache); } catch {} lookBroadcast(); }
  }
};
const AB_SEITEN = { dateitresor: 'dateitresor', notizen: 'notizen', passwoerter: 'passwoerter', aufgaben: 'aufgaben', kalender: 'kalender', haushalt: 'haushalt', kontakte: 'kontakte', profil: 'profil', tagebuch: 'programm' };
function abMelden(geaendert) {
  for (const w of require('electron').webContents.getAllWebContents()) {
    if (w.isDestroyed()) continue; const u = w.getURL() || '';
    if (u.startsWith('lumen://app/')) w.send('abgleich', { geaendert });
  }
}
let abLadeVersuch = {};
function abHerunterladen(bereich, datei = path.join(AB_ORDNER, bereich + abLib.ENDUNG)) { // ausgelagerte iCloud-Datei holen (macOS lädt sie dann im Hintergrund)
  if (process.platform !== 'darwin' || Date.now() - (abLadeVersuch[bereich] || 0) < 60000) return;
  abLadeVersuch[bereich] = Date.now();
  try { require('child_process').execFile('/usr/bin/brctl', ['download', datei], { timeout: 20000 }, () => {}); } catch {}
}
// Einzelne Dateien des Dateitresors im Abgleich-Ordner: mit dem Abgleich-Schlüssel verschlüsselt, Name = zufällige Datei-ID
const DT_FERN = path.join(AB_ORDNER, 'dateitresor');
const dtFernDatei = (fid, art) => path.join(DT_FERN, (art === 'v' ? 'v-' : 'd-') + fid + '.bin');
const dtFernAad = (fid, art) => 'lumen-dateitresor:' + abLaden().tresor + ':' + art + ':' + fid;
function dtFernAblegen(fid, art) {
  const f = dtFernDatei(fid, art); if (fs.existsSync(f) || fs.existsSync(path.join(DT_FERN, '.' + path.basename(f) + '.icloud'))) return;
  const key = abSchluessel(); if (!key) return;
  try { abLib.schreibenSicher(f, dtLib.zu(key, dt().rohLesen(fid, art), dtFernAad(fid, art))); } catch (err) { console.error('Dateitresor-Abgleich', err.message); }
}
function dtFernHolen(fid, art) {
  const f = dtFernDatei(fid, art), key = abSchluessel(); if (!key) return null;
  if (!fs.existsSync(f)) { if (fs.existsSync(path.join(DT_FERN, '.' + path.basename(f) + '.icloud'))) abHerunterladen('dt-' + fid, f); return null; }
  try { return dtLib.auf(key, fs.readFileSync(f), dtFernAad(fid, art)); } catch { return null; }
}
function dtFernAufraeumen(m) { // Dateien, die keine Liste mehr braucht, nach einem Tag entfernen (Zeit für andere Geräte, die gerade hochladen)
  try {
    const benutzt = new Set((m.dokumente || []).flatMap(d => ['d-' + d.fid + '.bin', 'v-' + d.vid + '.bin']));
    for (const n of fs.readdirSync(DT_FERN)) if (/^[dv]-[a-f0-9]{24}\.bin$/.test(n) && !benutzt.has(n)) { const f = path.join(DT_FERN, n); if (Date.now() - fs.statSync(f).mtimeMs > 864e5) fs.unlinkSync(f); }
  } catch {}
}
const abBereich = (name, key, st, erzwingen) => abLib.bereichAbgleichen({ ordner: AB_ORDNER, name, A: AB[name], key, st, erzwingen, herunterladen: abHerunterladen });
async function abJetzt(erzwingen) {
  const st = abLaden(); if (!st.an || abLaeuft) return { ok: false };
  const key = abSchluessel();
  if (!key) { st.fehler = 'Der Schlüssel für den Abgleich fehlt auf diesem Mac. Bitte schalte den Abgleich hier aus und verbinde neu.'; abSpeichern(); return { ok: false, error: st.fehler }; }
  if (!fs.existsSync(ICLOUD)) { st.fehler = 'iCloud Drive ist auf diesem Mac nicht erreichbar.'; abSpeichern(); return { ok: false, error: st.fehler }; }
  abLaeuft = true; const geaendert = [];
  try {
    let meta = null; try { meta = JSON.parse(fs.readFileSync(AB_TRESOR, 'utf8')); } catch {}
    if (meta && meta.id !== st.tresor) throw Object.assign(new Error(), { code: 'TRESOR' });
    if (!meta && fs.existsSync(path.join(AB_ORDNER, '.tresor.json.icloud'))) { abHerunterladen('tresor', AB_TRESOR); return { ok: false }; }
    if (!meta && st.zuletzt) { // auf einem anderen Gerät ausgeschaltet und gelöscht: hier nichts wieder hochladen
      abKey = null; abSt = { bereiche: st.bereiche, fehler: 'Der Abgleich wurde auf einem anderen Gerät beendet und in iCloud gelöscht. Deine Daten auf diesem Mac sind noch da.' }; abSpeichern(); return { ok: false, error: abSt.fehler };
    }
    if (!meta) abLib.schreibenSicher(AB_TRESOR, JSON.stringify(st.verpackt));
    else { const neu = abLib.tresorErneuern(key, meta); if (neu) { abLib.schreibenSicher(AB_TRESOR, JSON.stringify(neu)); st.verpackt = neu; } }
    abLib.kopplungenAufraeumen(AB_ORDNER);
    st.fehlerB = {};
    for (const name of abLib.BEREICHE) {
      if (!st.bereiche[name]) continue;
      try { if (await abBereich(name, key, st, erzwingen)) geaendert.push(name); }
      catch (err) {
        if (err.code === 'TRESOR') throw err;
        st.fehlerB[name] = /authenticate|Unsupported state/i.test(err.message) ? 'Datei in iCloud liess sich nicht öffnen.' : err.message.slice(0, 160);
      }
    }
    st.fehler = ''; st.zuletzt = Date.now();
  } catch (err) {
    st.fehler = err.code === 'TRESOR' ? 'In iCloud wurde der Abgleich neu eingerichtet. Bitte hier ausschalten und neu verbinden.' : (err.message || 'Abgleich fehlgeschlagen.');
  } finally { abLaeuft = false; abSpeichern(); }
  if (geaendert.length) abMelden(geaendert);
  return { ok: !st.fehler, geaendert, error: st.fehler };
}
function abBald() { if (!abLaden().an) return; clearTimeout(abT); abT = setTimeout(() => abJetzt(false).catch(() => {}), 20000); }
function abStatus() {
  const st = abLaden(), alt = syncState();
  return { an: !!st.an, icloud: fs.existsSync(ICLOUD), bereiche: st.bereiche, zuletzt: st.zuletzt || 0, fehler: st.fehler || '', fehlerB: st.fehlerB || {}, laeuft: abLaeuft, tresorDa: abTresorDa(), windows: plattform.WIN, alt: !!alt.on, verschluesselung: safeStorage.isEncryptionAvailable(), kannQr: true,
    schutzOffen: st.bereiche.schutz ? Object.keys(st.schutzOffen || {}).map(k => schutzAb.NAMEN[k] || k) : [], passwortNoetig: !!s.pinHash };
}
async function abBestaetigen(wc, wofuer) {
  if (touchIdDa()) return bioPruefen(wofuer);
  const w = BrowserWindow.fromWebContents(wc) || win;
  const r = await dialog.showMessageBox(w, { type: 'question', buttons: ['Bestätigen', 'Abbrechen'], defaultId: 0, cancelId: 1, message: 'Bitte bestätigen', detail: 'Lumen möchte ' + wofuer + '.' });
  return r.response === 0;
}
ipcMain.handle('abgleich', async (e, cmd, arg) => {
  const vonUrl = e.sender.getURL() || '';
  // Einrichtungs-Assistent: nur verbinden, Stand lesen und «eigener Schutz» (2.24)
  const ausWizard = vonUrl.startsWith('lumen://app/wizard') && ['status', 'einrichten', 'bereich'].includes(cmd);
  if (!vonUrl.startsWith('lumen://app/abgleich') && !ausWizard) return null;
  const st = abLaden();
  if (cmd === 'status') return abStatus();
  if (cmd === 'einrichten') {
    const satz = String((arg && arg.satz) || '');
    if (!safeStorage.isEncryptionAvailable()) return { ok: false, error: 'Die Verschlüsselung des Macs ist gerade nicht verfügbar.' };
    if (!fs.existsSync(ICLOUD)) return { ok: false, error: 'iCloud Drive ist auf diesem Mac nicht eingeschaltet (Systemeinstellungen → Apple-Account → iCloud → iCloud Drive).' };
    let meta = null; try { meta = JSON.parse(fs.readFileSync(AB_TRESOR, 'utf8')); } catch {}
    if (!meta && fs.existsSync(path.join(AB_ORDNER, '.tresor.json.icloud'))) { try { require('child_process').execFileSync('/usr/bin/brctl', ['download', AB_TRESOR], { timeout: 15000 }); } catch {} try { meta = JSON.parse(fs.readFileSync(AB_TRESOR, 'utf8')); } catch { return { ok: false, error: 'iCloud lädt den Abgleich gerade noch. Bitte in einer Minute nochmals versuchen.' }; } }
    if (!meta) return { ok: false, error: 'In deinem iCloud liegt noch kein Abgleich. Schalte ihn zuerst auf dem anderen Gerät ein und versuch es in einer Minute nochmals.' };
    let key;
    try { key = abLib.tresorOeffnen(meta, satz); } catch { return { ok: false, error: 'Der Code passt nicht. Bitte nochmals genau vergleichen.' }; }
    abEinschalten(key, meta);
    const r = await abJetzt(true);
    return { ok: r.ok, error: r.error, geaendert: r.geaendert };
  }
  // Einschalten ohne eigenen Satz: Lumen erzeugt Schlüssel und Ersatz-Code selbst; mit { qr: true } kommt gleich der QR-Code mit
  if (cmd === 'neu') {
    if (st.an) return { ok: false, error: 'Der Abgleich ist schon an.' };
    if (!safeStorage.isEncryptionAvailable()) return { ok: false, error: 'Die Verschlüsselung des Macs ist gerade nicht verfügbar.' };
    if (!fs.existsSync(ICLOUD)) return { ok: false, error: 'iCloud Drive ist auf diesem Mac nicht eingeschaltet (Systemeinstellungen → Apple-Account → iCloud → iCloud Drive).' };
    if (abTresorDa()) return { ok: false, vorhanden: true };
    if (!(await abBestaetigen(e.sender, 'den Abgleich mit deinen anderen Geräten einschalten'))) return { ok: false, error: 'Nicht bestätigt.' };
    if (abTresorDa()) return { ok: false, vorhanden: true }; // während der Bestätigung von einem anderen Gerät angelegt
    const t = abLib.tresorNeuMitCode();
    try { abLib.schreibenSicher(AB_TRESOR, JSON.stringify(t.meta)); } catch (err) { return { ok: false, error: 'Konnte nicht in iCloud schreiben: ' + err.message }; }
    abEinschalten(t.key, t.meta);
    const r = arg && arg.qr ? abQrNeu(t.key, t.meta.id) : { ok: true, code: abCode = t.code };
    abJetzt(true).catch(() => {});
    return r;
  }
  if (cmd === 'neuAnfangen') { // Ersatz-Code verloren und kein Gerät mehr verbunden: bisherige Dateien beiseitelegen
    if (st.an || !abTresorDa()) return abStatus();
    const w = BrowserWindow.fromWebContents(e.sender) || win;
    const q = await dialog.showMessageBox(w, { type: 'question', buttons: ['Neu anfangen', 'Abbrechen'], defaultId: 1, cancelId: 1, message: 'Abgleich neu anfangen?', detail: 'Auf deinen Geräten bleibt alles erhalten. Der bisherige Abgleich in iCloud wird beiseitegelegt, nicht gelöscht. Geräte, die noch damit verbunden sind, musst du danach neu verbinden.' });
    if (q.response !== 0) return abStatus();
    try { abLib.beiseitelegen(AB_ORDNER); } catch (err) { return { ...abStatus(), error: 'Konnte nicht in iCloud schreiben: ' + err.message }; }
    st.fehler = ''; abSpeichern();
    return abStatus();
  }
  if (cmd === 'jetzt') return abJetzt(true);
  if (cmd === 'bereich' && arg && abLib.BEREICHE.includes(arg.name)) {
    const an = !!arg.an;
    if (an && AB_HEIKEL.includes(arg.name) && !(await abBestaetigen(e.sender, AB_HEIKEL_TEXT[arg.name]))) return abStatus();
    if (arg.name === 'schutz') { // «Eigener Schutz auf diesem Gerät» nur mit dem Passwort der Vertrauensperson
      if (!an && st.bereiche.schutz) { const ok = await schutzPasswortStimmt(arg.pin); if (ok !== true) return { ...abStatus(), error: ok }; }
      delete st.basis.schutz; st.schutzOffen = {}; st.schutzFremd = {}; // beim Wiederverbinden gilt der strengere Stand beider Seiten
    }
    st.bereiche[arg.name] = an; if (an) { delete st.stand[arg.name]; } abSpeichern();
    if (an) abJetzt(false).catch(() => {});
    return abStatus();
  }
  if (cmd === 'schutzLockern') { // Lockern vom anderen Gerät übernehmen (Passwort der Vertrauensperson)
    const offen = st.schutzOffen || {}, werte = Object.fromEntries(Object.entries(offen).map(([k, v]) => [k, v.neu]));
    if (!Object.keys(werte).length) return abStatus();
    try {
      if (!settings.isProtected()) { const ok = await schutzPasswortStimmt(arg && arg.pin); if (ok !== true) return { ...abStatus(), error: ok }; }
      await schutzAnwenden(werte, true, arg && arg.pin); // im geschützten Modus prüft der Wächter das Passwort selbst
    } catch (err) { await new Promise(x => setTimeout(x, 1000)); return { ...abStatus(), error: err.message }; }
    st.schutzOffen = {}; abSpeichern();
    return abStatus();
  }
  if (cmd === 'code' || cmd === 'codeNeu') { // Ersatz-Code zeigen oder einen neuen erstellen
    const key = abSchluessel();
    if (!st.an || !key) return { ok: false, error: 'Der Abgleich ist nicht eingeschaltet.' };
    if (!(await abBestaetigen(e.sender, cmd === 'code' ? 'den Ersatz-Code für den Abgleich zeigen' : 'einen neuen Ersatz-Code für den Abgleich erstellen'))) return { ok: false, error: 'Nicht bestätigt.' };
    let meta = null; try { meta = JSON.parse(fs.readFileSync(AB_TRESOR, 'utf8')); } catch {}
    if (!meta) { if (abTresorDa()) abHerunterladen('tresor', AB_TRESOR); return { ok: false, error: 'iCloud lädt den Abgleich gerade noch. Bitte in einer Minute nochmals versuchen.' }; }
    if (meta.id !== st.tresor) return { ok: false, error: 'In iCloud wurde der Abgleich neu eingerichtet. Bitte hier ausschalten und neu verbinden.' };
    if (cmd === 'code') { abCode = abLib.codeLesen(key, meta); return abCode ? { ok: true, code: abCode } : { ok: false, fehlt: true }; }
    const code = abLib.codeNeu(), neu = abLib.tresorMitCode(key, st.tresor, code);
    try { abLib.schreibenSicher(AB_TRESOR, JSON.stringify(neu)); } catch (err) { return { ok: false, error: 'Konnte nicht in iCloud schreiben: ' + err.message }; }
    st.verpackt = neu; abSpeichern(); abCode = code;
    return { ok: true, code };
  }
  if (cmd === 'codeKopieren') { // nur den eben gezeigten Code; nach zwei Minuten wieder aus der Zwischenablage
    const code = abCode; if (!code) return { ok: false };
    clipboard.writeText(code); clearTimeout(abClipT);
    abClipT = setTimeout(abClipLeeren, 120000); abClipCode = code;
    if (process.platform !== 'darwin') return { ok: true, offen: false };
    const offen = await new Promise(x => require('child_process').execFile('/usr/bin/open', ['-b', 'com.apple.Passwords'], { timeout: 10000 }, err => x(!err))); // gibt es ab macOS 15
    return { ok: true, offen };
  }
  if (cmd === 'codeZu') { abCode = null; return { ok: true }; }
  if (cmd === 'aus') {
    const w = BrowserWindow.fromWebContents(e.sender) || win;
    const q = await dialog.showMessageBox(w, { type: 'question', buttons: ['Nur auf diesem Mac ausschalten', 'Ausschalten und Daten in iCloud löschen', 'Abbrechen'], defaultId: 0, cancelId: 2, message: 'Abgleich ausschalten?', detail: 'Deine Daten auf diesem Mac bleiben in jedem Fall erhalten. Wenn du die Daten in iCloud löschst, hört der Abgleich auch auf deinen anderen Geräten auf.' });
    if (q.response === 2) return abStatus();
    if (q.response === 1) { try { for (const n of fs.readdirSync(AB_ORDNER)) if (n.endsWith(abLib.ENDUNG) || n === 'tresor.json' || n.startsWith('koppeln-') || n.endsWith('.icloud')) fs.unlinkSync(path.join(AB_ORDNER, n)); } catch {} }
    abKey = null; abSt = { bereiche: st.bereiche }; abSpeichern(); abSt = null;
    return abStatus();
  }
  if (cmd === 'altAus') { syncState({ on: false }); return abStatus(); }
  // Weiteres Gerät per QR-Code verbinden (2.22): Einmal-Code, 10 Minuten gültig
  if (cmd === 'qr') {
    const key = abSchluessel();
    if (!st.an || !key) return { ok: false, error: 'Der Abgleich ist nicht eingeschaltet.' };
    if (!(await abBestaetigen(e.sender, 'einen Code zeigen, mit dem sich ein weiteres Gerät verbindet'))) return { ok: false, error: 'Nicht bestätigt.' };
    return abQrNeu(key, st.tresor);
  }
  if (cmd === 'qrStand') {
    if (!abKoppeln || !arg || arg.kid !== abKoppeln.kid) return { benutzt: false, abgelaufen: true };
    if (Date.now() > abKoppeln.bis) { abKoppelnEnde(); return { benutzt: false, abgelaufen: true }; }
    const f = path.join(AB_ORDNER, abKoppeln.name), weg = !fs.existsSync(f) && !fs.existsSync(path.join(AB_ORDNER, '.' + abKoppeln.name + '.icloud'));
    if (weg) { abKoppeln = null; abBald(); }
    return { benutzt: weg, abgelaufen: false };
  }
  if (cmd === 'qrEnde') { abKoppelnEnde(); return { ok: true }; }
  return null;
});
let abCode = null, abClipT = null, abClipCode = null; // der gerade gezeigte und der zuletzt kopierte Ersatz-Code
function abClipLeeren() { if (abClipCode && clipboard.readText() === abClipCode) clipboard.clear(); abClipCode = null; }
app.on('will-quit', abClipLeeren); // auch wenn Lumen vor Ablauf der zwei Minuten beendet wird
const abTresorDa = () => fs.existsSync(AB_TRESOR) || fs.existsSync(path.join(AB_ORDNER, '.tresor.json.icloud'));
function abEinschalten(key, meta) {
  const st = abLaden(); abKey = key; delete st.zuletzt;
  Object.assign(st, { an: true, tresor: meta.id, verpackt: meta, schluessel: abEnc(key.toString('base64')), basis: {}, stand: {}, fehler: '' });
  abSpeichern();
}
function abQrNeu(key, tresorId) {
  abKoppelnEnde();
  const k = abLib.kopplungNeu(key, tresorId);
  try { abLib.schreibenSicher(path.join(AB_ORDNER, k.name), JSON.stringify(k.datei)); } catch (err) { return { ok: false, error: 'Konnte nicht in iCloud schreiben: ' + err.message }; }
  abKoppeln = { kid: k.kid, name: k.name, bis: k.bis };
  return { ok: true, text: k.text, bis: k.bis, kid: k.kid };
}
// Die Kopplungsdatei dieses Macs wieder entfernen (geschlossen, abgelaufen oder neuer Code)
let abKoppeln = null;
function abKoppelnEnde() {
  if (abKoppeln) { try { fs.unlinkSync(path.join(AB_ORDNER, abKoppeln.name)); } catch {} abKoppeln = null; }
}

// ---- Statusseite ----
let latestCache = { t: 0, v: null, m: null };
async function latestManifest() {
  if (plattform.PLAY) return null; // Updates bringt der Play Store
  if (Date.now() - latestCache.t < 10 * 60000) return latestCache.m;
  try {
    const m = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')).lumenUpdate.manifest;
    const r = await net.fetch(plattform.ANDROID ? m.replace(/latest\.json$/, 'latest-android.json') : plattform.WIN ? m.replace(/latest\.json$/, 'latest-win.json') : m, { cache: 'no-store' }); const j = r.ok ? await r.json() : null;
    latestCache = { t: Date.now(), v: j ? j.version : null, m: j };
  } catch { latestCache = { t: Date.now(), v: null, m: null }; }
  return latestCache.m;
}
async function latestVersion() { await latestManifest(); return latestCache.v; }
// Neuer als diese Version? Über die signierte Baunummer (auch nach einem Neustart der Versionsnummer), sonst über die Version
function updateNeu(m) {
  if (!m) return false;
  try { return require('./lib/updater').istNeuer(m, START_PKG || { version: app.getVersion() }, plattform.ANDROID ? 'android' : plattform.WIN); }
  catch { return String(m.version).localeCompare(String(START_VERSION || app.getVersion()), undefined, { numeric: true }) > 0; }
}
// «Nach Updates suchen»: frisch nachsehen und den Wächter bitten, ein neues Update sofort zu holen (statt erst zur vollen Stunde)
let updateSuche = null;
async function updateSuchen() {
  latestCache = { t: 0, v: null, m: null };
  const m = await latestManifest(), latest = m ? m.version : null;
  const neu = updateNeu(m);
  let waechter = false;
  if (neu) { try { if (settings.daemonInstalled() && fs.existsSync(path.join(REMOVAL_DIR, 'antrag'))) { removalJob({ cmd: 'update' }); waechter = true; } } catch {} }
  updateSuche = { at: Date.now(), latest, neu, waechter, art: updateInfo().modus, offline: !latest };
  return updateSuche;
}
ipcMain.handle('updateSuchen', async e => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/status')) return null;
  return updateSuchen();
});
// ---- Neuigkeiten: vor jedem Update zeigen, was neu ist, und die Person wählen lassen ----
// Der Wächter fragt wie bisher stündlich nach Updates und legt das Ergebnis im Systemordner ab (lib/update-wahl.js).
// Lumen liest es nur und schickt die Wahl zurück. Android ersetzt dieses Objekt (android-app/node/main-android.js).
const neuigkeitenLib = require('./lib/neuigkeiten'), updateWahlLib = require('./lib/update-wahl');
const updQuelle = {
  geraet: plattform.WIN ? 'win' : 'mac',
  bereit: () => plattform.SCHUTZ && settings.daemonInstalled() && fs.existsSync(path.join(settings.SYSTEM_DIR, 'antrag')),
  info: () => updateWahlLib.infoLesen(settings.SYSTEM_DIR),
  wahl: job => removalJob({ cmd: 'update-wahl', ...job })
};
function updateInfo() {
  let r = null; try { if (updQuelle.bereit()) r = updQuelle.info(); } catch {}
  const jetzt = neuigkeitenLib.buildVon({ version: START_VERSION || app.getVersion(), build: START_PKG && START_PKG.lumenBuild });
  if (r) return { modus: r.modus, waechter: true, jetzt, da: r.da && r.da.build > jetzt ? r.da : null };
  // Ohne eingerichteten Schutz gibt es keinen Wächter: nur zeigen, was «Nach Updates suchen» gefunden hat
  const m = latestCache.m; let da = null;
  if (m && updateNeu(m)) { const build = m.build || neuigkeitenLib.buildAusVersion(m.version), l = neuigkeitenLib.ausManifest(updQuelle.geraet, m, require('./lib/updater').PUBKEY); da = { version: m.version, build, schutz: neuigkeitenLib.istSchutz(l, jetzt, build), neu: neuigkeitenLib.seit(l, jetzt, build) }; }
  return { modus: '', waechter: false, jetzt, da };
}
// Nach einem Update einmal zeigen, was neu ist (nicht bei einer frischen Installation)
const neuGesehenDatei = () => path.join(app.getPath('userData'), 'neuigkeiten-gesehen.json');
let ebenAktualisiert = false;
function neuigkeitenStart() {
  const v = updateInfo().jetzt, g = sicher.lesenJson(neuGesehenDatei());
  ebenAktualisiert = !!s.setupDone && (!g || !(g.build >= v)) && neuigkeitenListe().some(e => e.build === v && e.punkte.length);
  if (!g || g.build !== v) try { sicher.schreibenJson(neuGesehenDatei(), { build: v }); } catch {}
}
const neuigkeitenListe = () => neuigkeitenLib.fuerGeraet(neuigkeitenLib.alle(), updQuelle.geraet);
let updateInfoZuletzt = '', schutzGemeldet = 0;
function updateInfoSenden(immer) {
  if (!win || win.isDestroyed()) return;
  const { modus, waechter, da } = updateInfo();
  let u = null;
  if (waechter && da && modus === 'fragen' && !da.weg && !(da.spaeterBis > Date.now())) u = { art: 'da', version: da.version, schutz: !!da.schutz };
  else if (ebenAktualisiert) u = { art: 'neu', version: START_VERSION || app.getVersion() };
  const t = JSON.stringify(u); if (t !== updateInfoZuletzt || immer) { updateInfoZuletzt = t; win.webContents.send('update-info', u); }
  if (u && u.schutz && schutzGemeldet !== da.build) { // ein Schutz-Update meldet sich einmal auch als Mitteilung
    schutzGemeldet = da.build;
    if (Notification.isSupported()) { const n = new Notification({ title: 'Schutz-Update für Lumen', body: 'Es behebt eine Lücke im Schutz. Sieh dir an, was neu ist.' }); n.on('click', () => { if (win && !win.isDestroyed()) { win.show(); if (!locked && !overlay) openPage('neuigkeiten'); } }); n.show(); }
  }
}
ipcMain.handle('neuigkeiten', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/neuigkeiten')) return null;
  const i = updateInfo();
  if (cmd === 'holen') {
    if (ebenAktualisiert && !i.da) { ebenAktualisiert = false; updateInfoSenden(); }
    const L = i18n.sprache();
    return { version: START_VERSION || app.getVersion(), geraet: updQuelle.geraet, modus: i.modus, waechter: i.waechter, da: i.da && { ...i.da, neu: neuigkeitenLib.inSprache(i.da.neu, L) },
      bisher: neuigkeitenLib.inSprache(neuigkeitenListe().filter(x => x.build <= i.jetzt && x.punkte.length).slice(0, 6), L) };
  }
  if (cmd === 'website') { closeInner(); newTab(begleiter.BASE + ({ fr: 'fr/', it: 'it/', en: 'en/' }[i18n.sprache()] || '')); return true; }
  if (!i.waechter) return false;
  if (cmd === 'modus' && ['fragen', 'automatisch'].includes(arg)) updQuelle.wahl({ modus: arg });
  else if (['jetzt', 'spaeter', 'weg'].includes(cmd) && i.da && arg === i.da.build) updQuelle.wahl({ wahl: cmd, build: arg });
  else return false;
  setTimeout(updateInfoSenden, 2500);
  return true;
});
ipcMain.handle('status', async e => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/')) return null;
  const mac = process.platform === 'darwin';
  let hosts = false; try { hosts = fs.readFileSync(plattform.HOSTS, 'utf8').includes('>>> Lumen'); } catch {}
  let listDate = null; try { listDate = fs.statSync(path.join(DATA, 'domains.txt')).mtimeMs; } catch {}
  const st = syncState();
  const u = settings.readUsage();
  return {
    version: START_VERSION || app.getVersion(), latest: await latestVersion(), updateDa: updateNeu(latestCache.m), updateArt: (i => !i.waechter ? 'hand' : i.modus)(updateInfo()), updateSuche: updateSuche && Date.now() - updateSuche.at < 30 * 60000 ? updateSuche : null, mac, win: plattform.WIN, android: plattform.ANDROID,
    enabled: !!s.enabled, imageFilter: !!s.imageFilter, textFilter: !!s.textFilter, videoFilter: !!s.videoFilter, safeSearch: !!s.safeSearch,
    blockDomains: !!s.blockDomains, blockExtended: !!s.blockExtended, listDate, hasPin: !!s.pinHash,
    protected: settings.isProtected(), daemon: settings.daemonInstalled(), alive: watcherAlive(), lastBeat: u.updated || 0, hosts,
    defaultBrowser: mac ? app.isDefaultProtocolClient('https') : plattform.WIN ? await istStandardWin() : null,
    zuhause: s.zuhauseSchutz ? { letzte: zuhauseLaden().letzte || null } : null,
    sync: { on: !!st.on, last: st.last || 0, error: st.error || '' }, lastBackup: (diaryLoad().config || {}).lastBackup || ''
  };
});
// ---------- Schutz fürs ganze Zuhause (Familienfilter im Router, gewählt 19.12.) ----------
// Lumen prüft nur, ob das Heimnetz Adressen über einen Familienfilter auflöst, und zeigt die Anleitung.
// Ein- und ausschalten in den Einstellungen (Filter), mit dem Passwort der Vertrauensperson.
const zuhause = require('./lib/zuhause');
const zuhauseFile = () => path.join(app.getPath('userData'), 'zuhause.json');
function zuhauseLaden() { try { return JSON.parse(fs.readFileSync(zuhauseFile(), 'utf8')) || {}; } catch { return {}; } }
function zuhauseSpeichern(z) { try { sicher.schreiben(zuhauseFile(), JSON.stringify(z)); } catch {} }
function sichtbarAn() { return s.zuhauseSchutz ? [...messengerAn(), 'zuhause'] : messengerAn(); }
let zuhauseLaeuft = null;
async function zuhausePruefen(vonHand) {
  if (zuhauseLaeuft) return zuhauseLaeuft;
  zuhauseLaeuft = (async () => {
    const p = await zuhause.pruefen({ fetchFn: u => net.fetch(u, { redirect: 'follow' }) });
    const u = zuhause.urteil(p), z = zuhauseLaden();
    const kurz = { urteil: u, zeit: p.zeit, gateway: p.gateway, routerTyp: p.routerTyp, safe: !!(p.router && p.router.safe), yt: !!(p.router && p.router.yt), luecken: p.luecken.length };
    // Das Heimnetz merkt sich Lumen am Router, sobald der Filter dort einmal wirkt
    if (u === 'ok' || u === 'teil') z.heim = p.gateway;
    const daheim = p.gateway && z.heim === p.gateway;
    if (!vonHand && daheim && z.letzte && z.letzte.urteil === 'ok' && (u === 'nein' || u === 'teil')) {
      countDay('zuhauseAus');
      if (Notification.isSupported()) { const n = new Notification({ title: 'Filter im WLAN wirkt nicht mehr', body: 'Lumen hat geprüft: Fernseher und andere Geräte im Heimnetz sind gerade nicht geschützt.' }); n.on('click', () => { if (!locked && !overlay) openPage('zuhause'); }); n.show(); }
    }
    if (daheim || vonHand) z.letzte = kurz;
    zuhauseSpeichern(z);
    return { ...p, urteil: u, daheim, heim: z.heim || '' };
  })();
  try { return await zuhauseLaeuft; } finally { zuhauseLaeuft = null; }
}
// Ein Handy ist oft in fremden WLANs, deren Router dieselbe Adresse hat wie der zu Hause: Dort prüft Lumen nur auf Knopfdruck
setInterval(() => { if (s && s.zuhauseSchutz && !plattform.ANDROID) zuhausePruefen(false).catch(() => {}); }, 3 * 3600000);
setTimeout(() => { if (s && s.zuhauseSchutz && !plattform.ANDROID) zuhausePruefen(false).catch(() => {}); }, 90000);

// ---- Administrator-Konto (21.12., Windows ab 2.36): Mit Admin-Rechten lässt sich jeder Schutz aufheben. ----
// Ist der Schutz eingerichtet und das tägliche Konto noch Administrator, erinnert Lumen alle 3 Tage daran
// und bietet den Assistenten an (Einstellungen › Schutz und Passwort).
const adminAbgeben = require('./lib/admin-abgeben');
const adminHinweisDatei = () => path.join(app.getPath('userData'), 'admin-hinweis.json');
async function adminHinweis() {
  if (!plattform.SCHUTZ || plattform.ANDROID || !settings.isProtected() || !(await adminAbgeben.istAdmin())) return;
  let z = {}; try { z = JSON.parse(fs.readFileSync(adminHinweisDatei(), 'utf8')) || {}; } catch {}
  if (Date.now() - (+z.zuletzt || 0) < 3 * 86400000) return;
  try { sicher.schreiben(adminHinweisDatei(), JSON.stringify({ zuletzt: Date.now() })); } catch {}
  if (!Notification.isSupported()) return;
  const n = new Notification({ title: i18n.t('Dein Mac-Konto ist Administrator'), body: i18n.t(plattform.WIN ? 'Damit lässt sich der Schutz von Lumen aufheben. In den Einstellungen steht, wie ihr es umstellt.' : 'Damit lässt sich der Schutz von Lumen aufheben. Lumen stellt es mit wenigen Klicks um.') });
  n.on('click', () => { if (!locked && !overlay) openSettings('s-schutz'); });
  n.show();
}
setTimeout(() => adminHinweis().catch(() => {}), 120000);
setInterval(() => adminHinweis().catch(() => {}), 6 * 3600000);
ipcMain.handle('zuhause', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/zuhause')) return null;
  if (!s.zuhauseSchutz) return { aus: true };
  const z = zuhauseLaden();
  if (cmd === 'info') return { dienste: zuhause.DIENSTE, dienst: z.dienst || 'cleanbrowsing', router: z.router || '', letzte: z.letzte || null, plattform: process.platform };
  if (cmd === 'pruefen') return zuhausePruefen(true);
  if (cmd === 'wahl' && arg && typeof arg === 'object') {
    if (arg.dienst in zuhause.DIENSTE) z.dienst = arg.dienst;
    if (typeof arg.router === 'string' && /^[a-z]{0,12}$/.test(arg.router)) z.router = arg.router;
    zuhauseSpeichern(z); return true;
  }
  if (cmd === 'kopieren' && typeof arg === 'string' && arg.length < 200) { clipboard.writeText(arg); return true; }
  if (cmd === 'router') {
    const gw = (await zuhausePruefen(true).catch(() => ({}))).gateway || '';
    const ziel = z.router === 'fritzbox' ? 'http://fritz.box/' : zuhause.privatIp(gw) ? 'http://' + gw + '/' : '';
    if (!ziel || locked || overlay) return false;
    closeInner(); newTab(ziel); return true;
  }
  if (cmd === 'webseite' && typeof arg === 'string' && zuhause.DIENSTE[arg]) { closeInner(); if (!locked && !overlay) newTab(zuhause.DIENSTE[arg].seite); return true; }
  return null;
});
const pageWins = {};
// Karte: Person wollte Google Maps direkt in der Karten-Seite statt der eigenen Karte (17.12.).
// Messenger (WhatsApp, Telegram, Threema Web) ebenso, damit der Bildfilter auch in Chats wirkt (17.12.).
// Eigene Ansicht wie eine Lumen-Seite, aber als Webseite: gefilterte Sitzung, Inhaltsprüfung, keine Lumen-Rechte.
const MAPS_OK = u => /^https:\/\/(www\.google\.[a-z.]+\/maps|maps\.google\.[a-z.]+\/|consent\.google\.[a-z.]+\/|accounts\.google\.com\/)/i.test(u);
const WEBAPPS = {
  karte: { url: 'https://www.google.com/maps?hl=de', ok: MAPS_OK, titel: 'Karte' },
  whatsapp: { url: 'https://web.whatsapp.com/', ok: u => /^https:\/\/([a-z0-9-]+\.)*whatsapp\.(com|net)\//i.test(u), titel: 'WhatsApp' },
  telegram: { url: 'https://web.telegram.org/k/', ok: u => /^https:\/\/([a-z0-9-]+\.)*(telegram\.org|t\.me)\//i.test(u), titel: 'Telegram' },
  zoom: { url: 'https://app.zoom.us/wc/home', ok: u => /^https:\/\/([a-z0-9-]+\.)*zoom\.(us|com)\//i.test(u), titel: 'Zoom' },
  threema: { url: 'https://web.threema.com/', ok: u => /^https:\/\/([a-z0-9-]+\.)*threema\.(ch|com)\//i.test(u), titel: 'Threema' }
};
const MESSENGER = ['whatsapp', 'telegram', 'threema', 'zoom'];
// ---------- Messenger-Links auf Webseiten (Wunsch 18.12.) ----------
// Ein Link wie wa.me/41…, t.me/kanal oder zoom.us/j/… ersetzt nicht mehr die offene Webseite im selben Tab.
// Lumen wechselt in die Messenger-Ansicht (sie erscheint als eigener Tab oben), die Webseite bleibt offen.
// Ist der Messenger in Lumen nicht eingeschaltet, öffnet der Link in einem neuen Tab.
function messengerZiel(roh) {
  let x; try { x = new URL(String(roh || '')); } catch { return null; }
  const h = x.hostname.toLowerCase(), p = x.pathname, q = x.searchParams;
  const waSend = (phone, text) => { const z = new URLSearchParams(); if (phone) z.set('phone', phone); if (text) z.set('text', text); const qs = z.toString(); return 'https://web.whatsapp.com/' + (qs ? 'send?' + qs : ''); };
  if (x.protocol === 'whatsapp:') return { name: 'whatsapp', ziel: waSend((q.get('phone') || '').replace(/\D/g, ''), q.get('text')) };
  if (x.protocol === 'tg:') { const d = q.get('domain'); return { name: 'telegram', ziel: d && /^[A-Za-z0-9_]{3,}$/.test(d) ? 'https://web.telegram.org/k/#@' + d : WEBAPPS.telegram.url }; }
  if (!/^https?:$/.test(x.protocol)) return null;
  if (h === 'wa.me' || h === 'www.wa.me') { const tel = (/^\/(\d{5,})/.exec(p) || [])[1]; return { name: 'whatsapp', ziel: waSend(tel, q.get('text')) }; }
  if (/^(api\.|www\.)?whatsapp\.com$/.test(h) && /^\/send\/?$/.test(p)) return { name: 'whatsapp', ziel: waSend((q.get('phone') || '').replace(/\D/g, ''), q.get('text')) };
  if (h === 'chat.whatsapp.com') { const c = (/^\/(?:invite\/)?([A-Za-z0-9]{10,})/.exec(p) || [])[1]; return { name: 'whatsapp', ziel: c ? 'https://web.whatsapp.com/accept?code=' + c : WEBAPPS.whatsapp.url }; }
  if (h === 'web.whatsapp.com') return { name: 'whatsapp', ziel: x.toString().replace(/^http:/, 'https:') };
  if (/^(www\.)?(t\.me|telegram\.me|telegram\.dog)$/.test(h)) {
    const inv = (/^\/(?:\+|joinchat\/)([A-Za-z0-9_-]{8,})/.exec(p) || [])[1], u = (/^\/(?:s\/)?([A-Za-z0-9_]{3,})\/?$/.exec(p) || [])[1];
    return { name: 'telegram', ziel: inv ? 'https://web.telegram.org/k/#?tgaddr=' + encodeURIComponent('tg://join?invite=' + inv) : u ? 'https://web.telegram.org/k/#@' + u : WEBAPPS.telegram.url };
  }
  if (h === 'web.telegram.org') return { name: 'telegram', ziel: x.toString().replace(/^http:/, 'https:') };
  if (h === 'threema.id' || h === 'web.threema.ch' || h === 'web.threema.com') return { name: 'threema', ziel: WEBAPPS.threema.url };
  if (/(^|\.)zoom\.(us|com)$/.test(h)) { const id = (/^\/(?:j|my|wc\/join)\/(\d{9,11})/.exec(p) || [])[1]; if (id) return { name: 'zoom', ziel: 'https://app.zoom.us/wc/join/' + id + (q.get('pwd') ? '?pwd=' + encodeURIComponent(q.get('pwd')) : '') }; }
  return null;
}
// true = Lumen hat den Link übernommen (Messenger-Ansicht oder neuer Tab); die Webseite im Tab bleibt, wie sie ist.
function messengerLink(url, wc) {
  const m = messengerZiel(url); if (!m) return false;
  if (wc && !/^https?:/.test(wc.getURL() || '')) return false; // auf der Startseite oder einer leeren Seite: wie bisher
  if (locked || overlay) return true;
  if (messengerAn().includes(m.name)) {
    openPage(m.name);
    if (inner && inner.name === m.name && m.ziel !== WEBAPPS[m.name].url && WEBAPPS[m.name].ok(m.ziel)) { try { inner.view.webContents.loadURL(m.ziel); } catch {} }
    return true;
  }
  if (/^https?:/.test(url)) newTab(url); // Messenger in Lumen nicht eingeschaltet: neuer Tab, die Seite bleibt offen
  return true;
}
// ---------- Eigene Web-Apps (Wunsch 18.12.): jede Seite mit Web-Version als eigene Ansicht, wie WhatsApp ----------
// Liste nur auf diesem Mac (webapps.json). Es gilt der normale Filter plus die Schutzregeln aus lib/dienste.js.
const WA_TOENE = ['gold', 'sonne', 'rot', 'salbei', 'blau', 'lila', 'terra', 'navy'];
const WA_ICON = /^data:image\/(png|x-icon|vnd\.microsoft\.icon|svg\+xml|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
let waCache = null;
const waFile = () => path.join(app.getPath('userData'), 'webapps.json');
function webAppsLaden() {
  if (!waCache) { try { waCache = sicher.lesenStreng(waFile()); } catch {} if (!Array.isArray(waCache)) waCache = []; }
  return waCache.filter(w => w && /^w_[a-z0-9_]{1,60}$/.test(w.id) && /^https:\/\/[^\s]+$/.test(w.url) && typeof w.host === 'string');
}
function webAppsSpeichern(l) { waCache = l; try { sicher.schreiben(waFile(), JSON.stringify(l)); } catch {} }
const istWebApp = k => typeof k === 'string' && k.startsWith('w_') && webAppsLaden().some(w => w.id === k);
const waName = x => String(x || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
function eigeneWebApp(name) {
  const w = webAppsLaden().find(x => x.id === name); if (!w) return null;
  const b = dienste.basis(w.host), d = dienste.finde(w.host);
  const ok = u => { let h = ''; try { const x = new URL(u); if (x.protocol !== 'https:') return false; h = x.hostname.toLowerCase(); } catch { return false; } return dienste.passt(h, b) || !!(d && d.hosts.some(z => dienste.passt(h, z))); };
  return { url: w.url, titel: w.name, eigen: true, kamera: !!w.kamera, ok };
}
const webappDef = name => WEBAPPS[name] || eigeneWebApp(name);
function waAdresse(roh) {
  let u = String(roh || '').trim(); if (!u || u.length > 500) return null;
  if (!/^[a-z]+:\/\//i.test(u)) u = 'https://' + u;
  try {
    const x = new URL(u.replace(/^http:/i, 'https:'));
    if (x.protocol !== 'https:' || !/\.[a-z]{2,}$/i.test(x.hostname) || x.username || x.password || x.port) return null;
    x.hash = ''; return x.toString();
  } catch { return null; }
}
// Gibt es die Adresse? Nur «gibt es nicht» zählt; ohne Netz oder bei anderen Fehlern lieber hinzufügen
async function waGibtEs(host) {
  try { await ses.resolveHost(host); return true; } catch (e) { return !/NAME_NOT_RESOLVED|NAME_RESOLUTION_FAILED/.test(String(e && e.message)); }
}
// Ähnlichster bekannter Dienst bei einem Tippfehler (höchstens 2 Buchstaben anders)
function waAehnlich(b) {
  const a = String(b || '').split('.')[0], ab = (x, y) => { const d = Array.from({ length: y.length + 1 }, (_, j) => j); for (let i = 1; i <= x.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= y.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (x[i - 1] === y[j - 1] ? 0 : 1)); p = t; } } return d[y.length]; };
  let best = null, bd = 3;
  for (const x of dienste.BELIEBT) { const k = dienste.basis(new URL(x.url).hostname).split('.')[0], d = ab(a, k); if (a.length >= 4 && d < bd) { bd = d; best = x; } }
  return best;
}
function waPruefen(url) {
  if (s.enabled && (filter.check(url, s, DATA) === 'block' || suchfilter.badUrl(url))) return { ok: false, fehler: 'Diese Seite ist in Lumen gesperrt und lässt sich nicht hinzufügen.' };
  const st = dienste.stufe(url, dienstS());
  if (st === 'zu') return { ok: false, fehler: dienste.regelText(url, dienstS()) };
  return { ok: true, name: dienste.name(url), stufe: st, text: dienste.regelText(url, dienstS()) };
}
// Web-Apps von einem anderen Gerät oder aus einer Sicherung: neue durchlaufen dieselbe Prüfung wie beim Hinzufügen hier
function waVonAussen(liste, vorhanden) {
  const hier = new Set(vorhanden.map(w => w.id));
  return (Array.isArray(liste) ? liste : []).filter(w => w && /^w_[a-z0-9_]{1,60}$/.test(w.id) && typeof w.url === 'string' && /^https:\/\/[^\s]+$/.test(w.url) && typeof w.host === 'string' && (hier.has(w.id) || (waPruefen(w.url).ok && !Object.values(WEBAPPS).some(W => W.ok(w.url)))))
    .slice(0, 30).map(w => ({ ...w, name: waName(w.name), icon: WA_ICON.test(w.icon || '') ? w.icon : '', ton: WA_TOENE.includes(w.ton) ? w.ton : 'navy' }));
}
// Das echte Symbol der Seite holen (Apple-Touch-Symbol oder Favicon), direkt von der Seite selbst
async function waSymbol(url, extra) {
  const ua = normalUA(ses.getUserAgent());
  const kand = [], vorne = (extra || []).map(u => ({ u, voll: true }));
  let origin = ''; try { origin = new URL(url).origin; } catch { return null; }
  try {
    const r = await ses.fetch(url, { headers: { 'User-Agent': ua, Accept: 'text/html' }, signal: AbortSignal.timeout(8000) });
    const html = (await r.text()).slice(0, 400000), base = r.url || url;
    // Cookie-Zustimmungsseite (z. B. consent.youtube.com, consent.google.com): deren Symbol wäre falsch (21.12.)
    if (/^consent\./i.test(new URL(base).hostname)) throw new Error('consent');
    for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
      const tag = m[0], rel = (/\brel=["']?([^"'>]+)/i.exec(tag) || [])[1] || '', href = (/\bhref=["']?([^"'\s>]+)/i.exec(tag) || [])[1];
      if (!href || !/icon/i.test(rel) || /mask-icon/i.test(rel)) continue;
      let abs; try { abs = new URL(href.replace(/&amp;/g, '&'), base).toString(); } catch { continue; }
      if (!/^https:/.test(abs)) continue;
      const sz = +((/\bsizes=["']?(\d+)/i.exec(tag) || [])[1] || 0), apple = /apple-touch/i.test(rel);
      kand.push({ u: abs, p: (apple ? 1000 : 0) + (sz || (/\.svg(\?|$)/i.test(abs) ? 500 : 16)), voll: apple || sz >= 96 });
    }
    kand.sort((a, b) => b.p - a.p);
    try { origin = new URL(base).origin; } catch {}
  } catch {}
  kand.push({ u: origin + '/apple-touch-icon.png', voll: true }, { u: origin + '/favicon.ico', voll: false });
  for (const k of [...vorne, ...kand.slice(0, 6)]) {
    try {
      const r = await ses.fetch(k.u, { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(8000) });
      const typ = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!r.ok) continue;
      const buf = Buffer.from(await r.arrayBuffer()); if (!buf.length || buf.length > 300000) continue;
      const icon = `data:${typ};base64,${buf.toString('base64')}`;
      if (WA_ICON.test(icon)) return { icon, voll: k.voll };
    } catch {}
  }
  return null;
}
// arg: { k } aus der Liste der gängigen Web-Apps, oder { url, name, ton } für eine eigene
async function webAppNeu(arg, still) {
  arg = arg || {};
  let bel = arg.k ? dienste.BELIEBT.find(x => x.k === arg.k) : null;
  const url = bel ? bel.url : waAdresse(arg.url); if (!url) return { ok: false, fehler: 'Bitte eine Adresse wie notion.so eingeben.' };
  const pr = waPruefen(url); if (!pr.ok) return pr;
  if (Object.values(WEBAPPS).some(W => W.ok(url))) return { ok: false, fehler: 'Das gibt es in Lumen schon, unter Messenger oder Karte.' };
  const host = new URL(url).hostname.toLowerCase(), b = dienste.basis(host), l = webAppsLaden();
  if (!bel) { const g = dienste.BELIEBT.filter(x => dienste.basis(new URL(x.url).hostname) === b); if (g.length === 1 && new URL(url).pathname.length <= 1) bel = g[0]; } // instagram.com getippt = Instagram aus der Liste
  if (l.length >= 30) return { ok: false, fehler: 'Du hast schon 30 Web-Apps. Entferne zuerst eine.' };
  if (!bel && !(await waGibtEs(host))) { // vertippte Adresse (z. B. «youtoube.com») lud sonst endlos (21.12.)
    const v = waAehnlich(b);
    return { ok: false, fehler: v ? `Die Adresse ${host} gibt es nicht. Meintest du ${v.name}? Dann ${new URL(v.url).hostname.replace(/^www\./, '')} eingeben.` : `Die Adresse ${host} gibt es nicht. Bitte die Schreibweise prüfen.` };
  }
  let id = bel ? 'w_' + bel.k : 'w_' + b.replace(/[^a-z0-9]/g, '_').slice(0, 50);
  if (l.some(w => w.id === id || (!bel && w.url === url))) return { ok: false, fehler: 'Diese Web-App ist schon da.' };
  const sym = await waSymbol(bel ? bel.url : url, bel && bel.icons);
  const w = { id, url: bel ? bel.url : url, host: bel ? new URL(bel.url).hostname : host, name: (!bel || !arg.name ? '' : waName(arg.name)) || (bel ? bel.name : waName(arg.name) || pr.name),
    ton: WA_TOENE.includes(arg.ton) ? arg.ton : 'navy', icon: sym ? sym.icon : '', voll: !!(sym && sym.voll), symFest: !!(sym && bel && bel.icons), symVersuch: Date.now(), gruppe: bel && bel.gruppe || '', kamera: !!(bel && bel.kamera), at: Date.now() };
  webAppsSpeichern([...webAppsLaden(), w]);
  wzNeuDazu(w.id);
  if (!still) waGeaendert();
  return { ok: true, id: w.id, icon: !!w.icon };
}
function webAppWeg(id) {
  if (!istWebApp(id)) return false;
  if (inner && inner.name === id) closeInner(false, true);
  if (waPark[id]) waTabZu(id);
  webAppsSpeichern(webAppsLaden().filter(w => w.id !== id));
  // Startseite und Seitenleiste nachführen, ohne den Rest von werkzeuge.json zu verlieren (vorher blieb nur «start» übrig)
  const d = wzLaden(); if (Array.isArray(wzCache)) wzCache = wzCache.filter(k => k !== id); else if (Array.isArray(d.start)) d.start = d.start.filter(k => k !== id); if (Array.isArray(d.leiste)) d.leiste = d.leiste.filter(k => k !== id); if (Array.isArray(d.zuletzt)) d.zuletzt = d.zuletzt.filter(k => k !== id);
  wzSpeichern();
  waGeaendert(); return true;
}
function waGeaendert() { try { if (sideView && !sideView.webContents.isDestroyed()) sideView.webContents.reload(); } catch {} startNeuLaden(); layout(); }
// Für die Lumen-Seiten (Seitenleiste, Startseite, Alle Werkzeuge, ⌘K): lumen://app/webapps.js
function webAppsSkript() {
  const l = webAppsLaden().map(w => ({ id: w.id, name: waName(w.name), host: w.host, ton: WA_TOENE.includes(w.ton) ? w.ton : 'navy', icon: WA_ICON.test(w.icon || '') ? w.icon : '', voll: !!w.voll, gruppe: w.gruppe === 'Microsoft 365' ? w.gruppe : '' }));
  const m = {}; for (const [k, v] of Object.entries(msymLaden())) if (MESSENGER.includes(k) && v && WA_ICON.test(v.icon || '')) m[k] = { icon: v.icon, voll: !!v.voll };
  return 'window.lumenWebApps && window.lumenWebApps(' + JSON.stringify(l).replace(/</g, '\\u003c') + ', ' + JSON.stringify(m).replace(/</g, '\\u003c') + ');';
}
// Echtes Logo auch für WhatsApp, Telegram, Threema und Zoom (Wunsch 21.12.: «sind auch Web-Apps»). Wie bei eigenen
// Web-Apps holt Lumen das Symbol von der Seite des Dienstes selbst, nur für eingeschaltete Dienste, und merkt es sich
// 30 Tage (messenger-symbole.json). Kein fremdes Logo im App-Paket; ohne Symbol bleibt das Lumen-Linien-Symbol.
let msymCache = null, msymLaeuft = false;
const msymFile = () => path.join(app.getPath('userData'), 'messenger-symbole.json');
function msymLaden() {
  if (!msymCache) { try { msymCache = sicher.lesenStreng(msymFile()); } catch {} if (!msymCache || typeof msymCache !== 'object' || Array.isArray(msymCache)) msymCache = {}; }
  return msymCache;
}
// Eigene Web-Apps: fehlendes Symbol täglich neu versuchen; bekannte Dienste mit fester Symboladresse (z. B. YouTube)
// einmal nachholen, auch wenn sie schon vor diesem Update hinzugefügt wurden (21.12.)
let waSymLaeuft = false;
async function webAppSymboleNachholen() {
  if (waSymLaeuft) return; waSymLaeuft = true;
  try {
    let neu = false;
    for (const w0 of webAppsLaden()) {
      const bel = dienste.BELIEBT.find(x => x.icons && dienste.basis(new URL(x.url).hostname) === dienste.basis(w0.host));
      const fehlt = !WA_ICON.test(w0.icon || '') && Date.now() - (w0.symVersuch || 0) > 864e5;
      if (!fehlt && !(bel && !w0.symFest)) continue;
      const sym = await waSymbol(bel ? bel.url : w0.url, bel && bel.icons);
      const w = webAppsLaden().find(x => x.id === w0.id); if (!w) continue;
      w.symVersuch = Date.now(); if (sym) { w.icon = sym.icon; w.voll = !!sym.voll; if (bel) w.symFest = true; }
      neu = true;
    }
    if (neu) { webAppsSpeichern(waCache); waGeaendert(); }
  } finally { waSymLaeuft = false; }
}
async function messengerSymboleHolen() {
  if (msymLaeuft) return; msymLaeuft = true;
  try {
    const d = { ...msymLaden() }; let neu = false;
    for (const k of messengerAn()) {
      const alt = d[k];
      if (alt && WA_ICON.test(alt.icon || '') && Date.now() - (alt.at || 0) < 30 * 864e5) continue;
      if (alt && !alt.icon && Date.now() - (alt.at || 0) < 864e5) continue; // nichts gefunden: höchstens einmal am Tag neu versuchen
      const sym = await waSymbol(WEBAPPS[k].url);
      if (sym) d[k] = { icon: sym.icon, voll: !!sym.voll, at: Date.now() }; else if (!alt || !alt.icon) d[k] = { icon: '', at: Date.now() }; else continue;
      neu = true;
    }
    if (neu) { msymCache = d; try { sicher.schreiben(msymFile(), JSON.stringify(d)); } catch {} waGeaendert(); }
  } finally { msymLaeuft = false; }
}
const messengerAn = () => (Array.isArray(s.messenger) ? s.messenger : []).filter(m => MESSENGER.includes(m));
// Telegram: Gruppen und Kanäle haben negative Kennungen in der Adresse (#-100…). Mit «nur Kontakte» sind sie gesperrt.
const tgFreiZeit = new Map(); // Kanal-Kennung -> erlaubt bis (Freigabe für 1 Stunde)
const tgKanal = url => { const m = /^https:\/\/web\.telegram\.org\/[^#]*#(-\d+|@[A-Za-z0-9_]{3,})/.exec(String(url)); return m ? m[1].toLowerCase() : null; }; // -100… = Gruppe/Kanal, @name = öffentlich über Suche oder Link
function telegramPruefen(vwc, url) {
  const k = tgKanal(url);
  if (s.telegramNurKontakte === false || !s.enabled || !k) return;
  if ((s.telegramFrei || []).includes(k) || (tgFreiZeit.get(k) || 0) > Date.now()) return;
  // Kanäle und Gruppen, in denen man schon ist, bleiben offen (Wunsch 17.12.). Nur neue, bei denen Telegram
  // «Beitreten» anbietet, brauchen die Freigabe der Vertrauensperson (Passwort oder Code), wie bei gesperrten Seiten.
  const sperren = () => { if (vwc.isDestroyed() || tgKanal(vwc.getURL()) !== k) return; lastBlocked.set(vwc.id, vwc.getURL()); countDay('pages'); noteBlocked('kanal', ''); vwc.loadURL(BLOCKED + '#kanal'); };
  const pruefen = () => vwc.isDestroyed() || tgKanal(vwc.getURL()) !== k ? Promise.resolve(false) : vwc.executeJavaScript(TG_BEITRETEN).catch(() => false);
  setTimeout(async () => { if (await pruefen()) return sperren(); setTimeout(async () => { if (await pruefen()) sperren(); }, 2500); }, 1500);
}
// Zeigt Telegram Web (K oder A) einen Beitreten-/Abonnieren-Knopf, ist man noch nicht Mitglied
const TG_BEITRETEN = `(() => { const re = /^(join|join group|join channel|subscribe|beitreten|gruppe beitreten|kanal beitreten|abonnieren|rejoindre|s'abonner|unisciti|iscriviti)$/i;
  return [...document.querySelectorAll('button, .btn-primary, [role=button]')].some(b => b.offsetParent && re.test((b.innerText || '').trim())); })()`;
function kartePage(name = 'karte') {
  const W = webappDef(name); if (!W) return null;
  if (!win || win.isDestroyed() || locked || overlay) return null;
  if (inner && inner.name === name && inner.view.webContents && !inner.view.webContents.isDestroyed()) { layout(); inner.view.webContents.focus(); return inner.shim; }
  closeInner(true);
  if (!waOffen.includes(name)) waOffen.push(name);
  const pk = waPark[name]; delete waPark[name];
  if (pk && pk.view.webContents && !pk.view.webContents.isDestroyed()) { // offener Tab, der nur verdeckt war: so wieder zeigen, wie er war
    if (msgBg[name] && msgBg[name].view === pk.view) msgBg[name].unten = false;
    try { win.contentView.removeChildView(pk.view); } catch {}
    pk.view.setVisible(true); win.contentView.addChildView(pk.view); inner = { name, view: pk.view, shim: pk.shim };
    layout(); pk.view.webContents.focus(); waInnerMelden(); nachrGesehen(name);
    waWiederbeleben(pk.view.webContents, name);
    return pk.shim;
  }
  const bg = msgBg[name];
  if (bg && lebt(bg.view)) { // läuft schon im Hintergrund
    bg.unten = false; bg.view.setVisible(true); win.contentView.addChildView(bg.view); inner = { name, view: bg.view, shim: bg.shim };
    layout(); bg.view.webContents.focus(); waInnerMelden(); nachrGesehen(name);
    waWiederbeleben(bg.view.webContents, name); // lief im Hintergrund ins Leere (z. B. noch kein Netz beim Mac-Start): jetzt sofort neu laden
    return bg.shim;
  }
  const { view, shim } = webappView(name);
  win.contentView.addChildView(view);
  inner = { name, view, shim };
  layout(); view.webContents.focus();
  waInnerMelden(); nachrGesehen(name);
  return shim;
}
// Oben im Tab: Name der Web-App, mit Sanduhr solange sie lädt (vorher war nur eine leere Fläche zu sehen)
function waInnerMelden() {
  if (!inner || !win || win.isDestroyed()) return;
  const W = webappDef(inner.name); if (!W) return;
  const wc = inner.view.webContents;
  win.webContents.send('inner', { name: inner.name, title: W.titel, tab: true, laedt: !!(wc && !wc.isDestroyed() && (wc.isLoading() || wc.__waTimer)) });
  waTabsSenden();
}
// Web-App lädt nicht (kein Netz, Absturz der Seite): selbst nochmals versuchen, statt leer stehen zu bleiben (Fehler 19.12.)
function waNeuLaden(vwc, name) {
  if (!vwc || vwc.isDestroyed()) return;
  const W = webappDef(name); if (!W) return;
  clearTimeout(vwc.__waTimer); vwc.__waTimer = null;
  const u = vwc.getURL();
  vwc.loadURL(/^https:/.test(u) && W.ok(u) ? u : W.url).catch(() => {});
}
function waWiederbeleben(vwc, name) {
  if (!vwc || vwc.isDestroyed()) return;
  if (vwc.__waTimer || vwc.isCrashed() || !/^https:/.test(vwc.getURL() || '')) { vwc.__waVersuche = 0; waNeuLaden(vwc, name); }
}
function webappView(name) {
  const W = webappDef(name);
  const view = new WebContentsView({ webPreferences: { session: ses, preload: path.join(__dirname, 'ui', 'content-preload.js'), sandbox: true, contextIsolation: true, devTools: false, backgroundThrottling: !NACHR_QUELLEN.includes(name) } });
  view.setBackgroundColor('#fbf4e8');
  const vwc = view.webContents;
  if (!W.eigen) { webappIds.add(vwc.id); const wid = vwc.id; vwc.once('destroyed', () => webappIds.delete(wid)); } // eigene Web-Apps behalten den Werbeblocker
  vwc.setUserAgent(normalUA(vwc.getUserAgent())); // Web-Messenger verlangen einen normalen Browser
  vwc.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) { if (W.ok(url)) vwc.loadURL(url); else { closeInner(); newTab(url); } } return { action: 'deny' }; });
  vwc.on('will-navigate', (ev, url) => { if (W.ok(url)) return; ev.preventDefault(); if (/^https?:/.test(url)) { closeInner(); newTab(url); } });
  if (name === 'telegram') { vwc.on('did-navigate-in-page', (ev, url) => telegramPruefen(vwc, url)); vwc.on('did-navigate', (ev, url) => telegramPruefen(vwc, url)); }
  if (NACHR_QUELLEN.includes(name)) nachrHaken(name, vwc);
  const istInnen = () => !!(inner && inner.view === view);
  vwc.on('did-start-loading', () => { if (istInnen()) waInnerMelden(); });
  vwc.on('did-stop-loading', () => { if (istInnen()) waInnerMelden(); });
  vwc.on('did-finish-load', () => { if (vwc.__waTimer) return; vwc.__waVersuche = 0; if (istInnen()) waInnerMelden(); }); // nach einem Fehler meldet auch die Fehlerseite «fertig»
  vwc.on('did-fail-load', (ev, code, text, url, isMain) => {
    // Nur Netzfehler (kein Netz, Zeitüberschreitung, Verbindung weg) nochmals versuchen; eine Sperre von Lumen (-20) bleibt eine Sperre
    if (!isMain) return;
    if (!((code <= -100 && code > -200) || [-7, -21, -324].includes(code))) { // anderer Fehler (z. B. zu viele Weiterleitungen): sagen, was los ist, statt leer zu bleiben (21.12.)
      if (!FEHLER_STILL.has(code) && /^https:/i.test(String(url || '')) && lastBlocked.get(vwc.id) !== url) fehlerSeite(vwc, { art: fehlerArt(code), code, text: String(text || '').slice(0, 80), url: String(url).slice(0, 4000) });
      return;
    }
    const n = vwc.__waVersuche = (vwc.__waVersuche || 0) + 1;
    clearTimeout(vwc.__waTimer);
    if ([-105, -137].includes(code) && n >= 2 && /^https:/i.test(String(url || ''))) { // Adresse gibt es nicht (z. B. vertippt): sagen statt endlos laden (21.12.)
      vwc.__waTimer = null; fehlerSeite(vwc, { art: fehlerArt(code), code, text: String(text || '').slice(0, 80), url: String(url).slice(0, 4000) }); return;
    }
    vwc.__waTimer = setTimeout(() => waNeuLaden(vwc, name), Math.min(30000, 1500 * 2 ** Math.min(n - 1, 5))); // 1.5 s, 3 s, 6 s … höchstens alle 30 s
  });
  vwc.on('render-process-gone', (ev, d) => {
    if (d && d.reason === 'clean-exit') return;
    clearTimeout(vwc.__waTimer); vwc.__waTimer = setTimeout(() => waNeuLaden(vwc, name), 1000);
  });
  vwc.once('destroyed', () => { clearTimeout(vwc.__waTimer); if (msgBg[name] && msgBg[name].view === view) delete msgBg[name]; if (inner && inner.view === view) closeInner(false, true); if (waPark[name] && waPark[name].view === view) { delete waPark[name]; waTabsSenden(); } });
  vwc.loadURL(W.url).catch(() => {}); // Fehler fängt did-fail-load ab
  const shim = {
    webContents: vwc,
    isDestroyed: () => !vwc || vwc.isDestroyed() || !inner || inner.view !== view,
    focus: () => { if (vwc && !vwc.isDestroyed()) vwc.focus(); }, show: () => layout(), close: () => { if (inner && inner.view === view) closeInner(false, true); else if (waPark[name] && waPark[name].view === view) waTabZu(name); },
    isMinimized: () => false, restore: () => {}, on: () => {}, setMenuBarVisibility: () => {}
  };
  if (NACHR_QUELLEN.includes(name)) msgBg[name] = { view, shim };
  return { view, shim };
}
// ---------- Neue Nachrichten (Wunsch 17.12.): Zahl oben rechts und am Dock-Symbol, Mitteilungen am Mac ----------
// Mail wird alle 2 Minuten geprüft. WhatsApp, Telegram und Threema bleiben unsichtbar im Hintergrund offen;
// ihre Mitteilungen gehen erst an Lumen (lib/nachrichten-hook.js), Lumen prüft den Text und zeigt sie dann selbst.
const NACHR_QUELLEN = ['whatsapp', 'telegram', 'threema'];
const NACHR_NAMEN = { mail: 'Mail', whatsapp: 'WhatsApp', telegram: 'Telegram', threema: 'Threema' };
const msgBg = {}; // name -> { view, shim }
const nachrTitel = {}, nachrMeld = { whatsapp: 0, telegram: 0, threema: 0 };
let nachrMail = 0, nachrEinstCache = null;
function nachrEinst() {
  if (nachrEinstCache) return nachrEinstCache;
  try { nachrEinstCache = sicher.lesenStreng(path.join(app.getPath('userData'), 'nachrichten.json')); } catch { nachrEinstCache = {}; }
  return nachrEinstCache;
}
function nachrEinstSetzen(k, v) {
  nachrEinstCache = { ...nachrEinst(), [k]: v };
  try { sicher.schreiben(path.join(app.getPath('userData'), 'nachrichten.json'), JSON.stringify(nachrEinstCache)); } catch {}
}
function nachrZahlen() {
  const z = { mail: mailKonten().length ? nachrMail : 0 };
  for (const n of NACHR_QUELLEN) z[n] = messengerAn().includes(n) ? (nachrTitel[n] != null ? nachrTitel[n] : nachrMeld[n]) : 0;
  return z;
}
function nachrSenden() {
  const z = nachrZahlen(), total = Object.values(z).reduce((a, b) => a + b, 0);
  try { if (win && !win.isDestroyed()) win.webContents.send('nachrichten', { total, z }); } catch {}
  try { if (sideView && !sideView.webContents.isDestroyed()) sideView.webContents.send('nachrichten', { total, z }); } catch {}
  try { app.setBadgeCount(nachrEinst().dock === false ? 0 : total); } catch {}
}
const nachrSichtbar = name => !!(inner && inner.name === name && win && !win.isDestroyed() && win.isFocused() && !win.isMinimized());
function nachrGesehen(name) { if (name in nachrMeld) { nachrMeld[name] = 0; nachrSenden(); } }
// Mitteilung am Mac. Unangemessener Text wird nie gezeigt; auf Wunsch ohne Inhalt (für fremde Blicke auf den Bildschirm).
function nachrMitteilung(quelle, titel, text) {
  const e = nachrEinst();
  if (locked || taLib.ruhtSeite(taRoh(), quelle)) return;
  const strict = s.strictness === 'strict' || riskNow(0);
  const sauber = s.enabled === false || !textfilter.bad(titel + ' ' + text, strict);
  const mitInhalt = e.inhalt !== false && sauber;
  mtZeigen(quelle === 'mail' ? 'mail' : 'chats', { title: mitInhalt && titel ? `${NACHR_NAMEN[quelle]}: ${titel}`.slice(0, 120) : NACHR_NAMEN[quelle], body: mitInhalt ? String(text || '').slice(0, 240) : (quelle === 'mail' ? 'Neue Mail' : 'Neue Nachricht'), silent: false },
    () => { if (!win || win.isDestroyed()) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); openPage(quelle); });
}
function nachrHaken(name, vwc) {
  const hook = require('./lib/nachrichten-hook.js');
  vwc.on('dom-ready', () => { vwc.executeJavaScript(hook).catch(() => {}); });
  vwc.on('page-title-updated', (ev, t) => {
    const m = /\((\d{1,4})\)/.exec(String(t || ''));
    if (m) nachrTitel[name] = +m[1]; else if (nachrTitel[name] != null) nachrTitel[name] = 0;
    nachrSenden();
  });
  vwc.on('console-message', (ev, ...alt) => {
    const msg = String((ev && ev.message) || alt[1] || '');
    if (!msg.startsWith('\u0001LUMEN-N')) return;
    let d; try { d = JSON.parse(msg.slice(8)); } catch { return; }
    if (nachrSichtbar(name)) return;
    nachrMeld[name]++; nachrSenden();
    nachrMitteilung(name, String(d.t || ''), String(d.b || ''));
  });
  vwc.once('destroyed', () => { delete nachrTitel[name]; nachrMeld[name] = 0; nachrSenden(); }); // msgBg räumt webappView auf
}
// Messenger im Hintergrund starten oder beenden (nach dem Start und wenn sich die Auswahl ändert)
function nachrHintergrund() {
  if (!win || win.isDestroyed()) return;
  for (const n of Object.keys(waPark)) if (MESSENGER.includes(n) && !messengerAn().includes(n)) waTabZu(n); // ausgeschalteter Messenger: offenen Tab schliessen
  for (const n of NACHR_QUELLEN) {
    const soll = s.setupDone && messengerAn().includes(n) && nachrEinst().hintergrund !== false;
    const bg = msgBg[n];
    if (soll && !bg) { const v = webappView(n).view; bgUnterlegen(v); }
    else if (!soll && bg && !(inner && inner.name === n) && !waPark[n]) { delete msgBg[n]; try { win.contentView.removeChildView(bg.view); } catch {} try { bg.view.webContents.close(); } catch {} }
  }
  layout(); nachrSenden();
}
// Mail: ungelesene im Posteingang zählen (ohne Werbung und ohne Unangemessenes); neue melden
const mailBekannt = new Set(); let mailErsteRunde = true, mailLaeuft = false;
const mailProKonto = {}; // id -> ungelesen (für die Zahlen links in Mail)
async function mailPruefen() {
  const konten = mailKonten();
  if (!konten.length) { nachrMail = 0; return nachrSenden(); }
  if (mailLaeuft) return; mailLaeuft = true;
  const strict = s.strictness === 'strict' || riskNow(0);
  const neuAlle = [];
  try {
    let summe = 0;
    for (const k of konten) {
      try {
        const r = await mailM().ungelesen(k);
        const ok = r.list.filter(m => !m.werbung && !(s.enabled !== false && textfilter.bad((m.subject || '') + ' ' + (m.from.name || ''), strict)));
        mailProKonto[k.id] = ok.length; summe += ok.length;
        for (const m of ok) if (!mailBekannt.has(k.id + ':' + m.uid)) neuAlle.push(m);
        for (const m of r.list) mailBekannt.add(k.id + ':' + m.uid);
      } catch {}
    }
    nachrMail = summe;
    if (!mailErsteRunde && neuAlle.length && !nachrSichtbar('mail')) {
      if (neuAlle.length <= 3) for (const m of neuAlle) nachrMitteilung('mail', m.from.name || m.from.address || '', m.subject || '(ohne Betreff)');
      else nachrMitteilung('mail', '', `${neuAlle.length} neue Mails`);
    }
    mailErsteRunde = false;
  } finally { mailLaeuft = false; }
  nachrSenden();
}
setInterval(() => { if (app.isReady()) mailPruefen(); }, 2 * 60000);
function nachrMenu() {
  const z = nachrZahlen(), e = nachrEinst();
  const zeile = (n, x) => `${NACHR_NAMEN[n]}   ${x ? x + ' neu' : 'nichts Neues'}`;
  const items = [{ label: 'Neue Nachrichten', enabled: false }];
  items.push(mailKonten().length ? { label: zeile('mail', z.mail), click: () => openPage('mail') } : { label: 'Mail einrichten …', click: () => openPage('mail') });
  const logo = n => { try { const v = msymLaden()[n]; if (!v || !WA_ICON.test(v.icon || '')) return undefined; const im = require('electron').nativeImage.createFromDataURL(v.icon); return im.isEmpty() ? undefined : im.resize({ width: 16, height: 16, quality: 'best' }); } catch { return undefined; } };
  for (const n of NACHR_QUELLEN) if (messengerAn().includes(n)) items.push({ label: zeile(n, z[n]), icon: logo(n), click: () => openPage(n) });
  if (!messengerAn().some(n => NACHR_QUELLEN.includes(n))) items.push({ label: 'Messenger: unter Einstellungen auswählen', enabled: false });
  items.push({ type: 'separator' },
    { label: 'Mitteilungen am Mac zeigen', type: 'checkbox', checked: mtCfg().themen.mail, click: m => mtTun('thema', { k: 'mail', an: m.checked }) },
    { label: 'Absender und Text in Mitteilungen zeigen', type: 'checkbox', checked: e.inhalt !== false && !mtCfg().diskret, enabled: mtCfg().themen.mail && !mtCfg().diskret, click: m => nachrEinstSetzen('inhalt', m.checked) },
    ...(plattform.WIN ? [] : [{ label: 'Zahl am Dock-Symbol', type: 'checkbox', checked: e.dock !== false, click: m => { nachrEinstSetzen('dock', m.checked); nachrSenden(); } }]),
    { label: 'Messenger im Hintergrund offen halten', type: 'checkbox', checked: e.hintergrund !== false, click: m => { nachrEinstSetzen('hintergrund', m.checked); nachrHintergrund(); } },
    { label: 'Mitteilungen und Zeiten …', click: () => openPage('mitteilungen') },
    { type: 'separator' }, { label: 'Unangemessene Nachrichten zeigt Lumen nie an.', enabled: false });
  Menu.buildFromTemplate(items).popup({ window: win });
}
// Hilfeseite der Lumen-Website in der Sprache der App
const hilfeImInternet = () => begleiter.BASE + ({ fr: 'fr/', it: 'it/', en: 'en/' }[i18n.sprache()] || '') + 'hilfe.html';
function openPage(name) { if (name === 'fokuszeiten') return innerPage('tagesablauf', '#eigene'); wzBenutzt(name); if (MESSENGER.includes(name) && !messengerAn().includes(name)) return; if (name === 'zuhause' && !s.zuhauseSchutz) return openSettings('s-filter'); if (taRuhtSeite(name)) return taZeigeRuhe(name); pageWins[name] = webappDef(name) ? kartePage(name) : innerPage(name); }
// Einführung: «Ausprobieren» öffnet eine Funktion; Zurück (Pfeil oder Wischen) führt dann wieder zu den ersten Schritten
let einfuehrungZurueck = false;
function einfuehrungOeffne(k) {
  if (locked || overlay) return;
  if (k === 'suche') return openPalette();
  einfuehrungZurueck = true;
  if (k === 'hintergrund') innerPage('darstellung', '#bildCard');
  else if (k === 'begleiter') openSettings('s-bericht');
  else if (k === 'status') openPage('status');
  else if (k === 'verstehen' || k === 'haus') openPage(k);
  else if (['patron', 'tagebuch', 'mail', 'werkzeuge', 'webapp-neu'].includes(k)) seiteOeffnen(k);
  else einfuehrungZurueck = false;
}
function innerZurueck() {
  const name = inner && inner.name;
  closeInner();
  if (einfuehrungZurueck && name && name !== 'hilfe') { einfuehrungZurueck = false; innerPage('hilfe', '#schritte'); }
  else einfuehrungZurueck = false;
}
function maybeTour() {
  if (!s.setupDone) return;
  const f = path.join(app.getPath('userData'), 'einfuehrung.json');
  if (fs.existsSync(f)) { setTimeout(maybeLeiste, 4000); return; }
  try { sicher.schreiben(f, JSON.stringify({ shown: Date.now() })); } catch {}
  openPage('hilfe', 'Lumen – Einführung', 760, 720);
}

// ---- Kalender: eigene Termine (termine.json), Kirchenjahr (im Fenster berechnet), Tagebuch-Markierungen, Aufgaben und Apple-Kalender ----
const termineLib = require('./lib/termine');
let termineObj = null;
const termine = () => termineObj || (termineObj = new termineLib.Termine(app.getPath('userData')));
function termineTick() {
  for (const t of termine().faellig()) {
    const zeit = t.ganz ? 'Ganztägig' : t.start.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
    const vor = t.erin === 1440 ? (AS_TAGE[i18n.sprache()] || AS_TAGE.de)[1] : t.erin ? 'In ' + (t.erin === 60 ? '1 Stunde' : t.erin + ' Minuten') : 'Jetzt';
    mtZeigen('kalender', { title: t.t, body: i18n.t(vor) + ' · ' + i18n.t(zeit) + (t.ort ? ' · ' + t.ort : '') }, () => { if (!locked && !overlay) openPage('kalender', 'Lumen – Kalender', 1040, 820); });
  }
}
const kalDatum = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s);
ipcMain.handle('calendar', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/kalender')) return null;
  const d = diaryLoad(), T = termine();
  if (cmd === 'start') { const x = T.laden(); return { ansicht: x.ansicht }; }
  if (cmd === 'range' && arg && kalDatum(arg.von) && kalDatum(arg.bis) && arg.bis > arg.von) {
    const days = {}, aufgaben = {};
    for (const [k, x] of Object.entries(d.days)) if (k >= arg.von && k < arg.bis) {
      const filled = !!(x.leitsatz || x.minus || x.plus || x.gefuehle || x.notizen || x.impuls || (x.dank || []).some(Boolean) || Object.values(x.routine || {}).some(Boolean) || x.woche);
      days[k] = { eintrag: filled, notfall: (x.notfall || []).length, rein: x.rein === true ? 1 : x.rein === false ? 0 : null, woche: !!x.woche };
    }
    for (const x of agLoad().liste) if (x.datum && x.datum >= arg.von && x.datum < arg.bis) (aufgaben[x.datum] ||= []).push({ t: x.t, zeit: x.zeit, erledigt: x.erledigt });
    const x = T.laden();
    return { days, aufgaben, termine: T.vorkommen(arg.von, arg.bis, typeof arg.such === 'string' ? arg.such.slice(0, 100) : ''), apple: !!(d.config || {}).appleCal, ebenen: x.ebenen, appleAus: x.appleAus, ...ktKalender(arg.von, arg.bis) };
  }
  if (cmd === 'speichern' && arg) { const r = T.setzen(arg); abBald(); return r; }
  if (cmd === 'loeschen' && arg) { const r = kalDatum(arg.nur) ? T.einmalWeg(String(arg.id || ''), arg.nur) : T.loeschen(String(arg.id || '')); abBald(); return r; }
  if (cmd === 'ebenen' && arg && typeof arg === 'object') { const v = {}; for (const k of ['termine', 'apple', 'kirchenjahr', 'tagebuch', 'aufgaben', 'geburtstage']) v[k] = arg[k] !== false; T.einstellung('ebenen', v); return true; }
  if (cmd === 'appleAus' && Array.isArray(arg)) { T.einstellung('appleAus', arg.filter(s => typeof s === 'string').map(s => s.slice(0, 200)).slice(0, 50)); return true; }
  if (cmd === 'ansicht' && ['tag', 'woche', 'monat', 'liste'].includes(arg)) { T.einstellung('ansicht', arg); return true; }
  if (cmd === 'apple') return (d.config || {}).appleCal && arg && kalDatum(arg.von) && kalDatum(arg.bis) ? termineLib.appleLesen(arg.von, arg.bis, true) : { ok: false, off: true };
  if (cmd === 'appleSpeichern' && arg && (d.config || {}).appleCal) return termineLib.appleSchreiben('speichern', arg);
  if (cmd === 'appleLoeschen' && arg && (d.config || {}).appleCal) return termineLib.appleSchreiben('loeschen', arg);
  if (cmd === 'appleZeigen' && arg && (d.config || {}).appleCal) return termineLib.appleSchreiben('zeigen', arg);
  if (cmd === 'appleOn') { d.config = { ...(d.config || {}), appleCal: !!arg, _t: Date.now() }; diarySave(); termineLib.cacheLeeren(); return true; }
  if (cmd === 'kontakt' && typeof arg === 'string') { pageQ.kontakte = arg.slice(0, 40); openPage('kontakte'); return true; }
  if (cmd === 'openDay' && kalDatum(arg)) { openDiary(); setTimeout(() => diaryWin && !diaryWin.isDestroyed() && diaryWin.webContents.send('do', 'goto:' + arg), 700); return true; }
  return null;
});

// ---------- Feste Fokuszeiten (z. B. jeden Mittwoch 14–16 Uhr Lernen) ----------
// Eigene Datei, damit das Tagebuch sie nicht überschreibt. Sperrt in der Zeit alles ausser den gewählten Seiten.
let fzFile = null, fz = null;
const fzEnd = {}; // id -> Tag, an dem die Fokuszeit vorzeitig beendet wurde
function fzLoad() {
  if (fz) return fz;
  fzFile = path.join(app.getPath('userData'), 'fokuszeiten.json');
  try { fz = sicher.lesenStreng(fzFile); } catch { fz = { zeiten: [] }; }
  if (!Array.isArray(fz.zeiten)) fz.zeiten = [];
  return fz;
}
function fzClean(z) {
  const hm = v => /^\d\d:\d\d$/.test(v) ? v : null;
  const von = hm(z.von), bis = hm(z.bis);
  if (!von || !bis || von === bis) return null;
  const tage = [...new Set((z.tage || []).map(Number).filter(n => n >= 0 && n <= 6))];
  if (!tage.length) return null;
  return { id: String(z.id || Math.random().toString(36).slice(2, 9)).slice(0, 12), titel: String(z.titel || 'Fokus').slice(0, 40), tage, von, bis,
    art: z.art === 'ablenkung' ? 'ablenkung' : 'nur', suche: z.suche !== false, an: z.an !== false,
    erlaubt: [...new Set((z.erlaubt || []).map(normDomain).filter(Boolean))].slice(0, 60) };
}
const hmMin = v => +v.slice(0, 2) * 60 + +v.slice(3, 5);
function fzActive(now = new Date()) {
  if (!s.enabled) return null;
  if (timerFokus && fzEnd[timerFokus.id] !== now.toDateString() && tmLoad().laeuft) return timerFokus;
  const m = now.getHours() * 60 + now.getMinutes(), wd = now.getDay(), yd = (wd + 6) % 7, today = now.toDateString();
  for (const z of fzLoad().zeiten) {
    if (!z.an || fzEnd[z.id] === today) continue;
    const a = hmMin(z.von), b = hmMin(z.bis);
    const inside = a < b ? z.tage.includes(wd) && m >= a && m < b : (z.tage.includes(wd) && m >= a) || (z.tage.includes(yd) && m < b);
    if (inside) return z;
  }
  return null;
}
// Schlafenszeit: ab der gewählten Zeit nur noch Bibel, Tagebuch, Gebet und kirchliche Seiten
let schlafPlus = { tag: '', bis: 0 };
// Die Zeiten stehen je Wochentag im Wochenplan (lib/mitteilungen.js); hier kommen die der laufenden oder nächsten Nacht zurück
function schlafCfg() { const z = mtSchlaf(), n = mtLib.heutige(z); return { an: z.an, ab: n.ab, bis: n.auf }; }
function inSchlaf(now = new Date()) { return !!s.enabled && Date.now() >= schlafPlus.bis && mtLib.imSchlaf(mtSchlaf(), now); }
// Hilfe nach einem Fall: Schlafenszeit ab 22 Uhr. Eine frühere bleibt, dann gibt es nichts zu ändern (false).
function schlafAb22() { const neu = mtLib.ab22(mtSchlaf()); if (neu) mtSchlafSetzen(neu); return !!neu; }

// ---- «Mitteilungen und Zeiten» (Regeln in lib/mitteilungen.js): Themen in mitteilungen.json, Wochenplan in fokuszeiten.json › schlaf ----
const mtLib = require('./lib/mitteilungen');
let mtCache = null, mtSeit = new Date();
const mtDatei = () => path.join(app.getPath('userData'), 'mitteilungen.json');
function mtCfg() {
  if (mtCache) return mtCache;
  let roh = null; try { roh = sicher.lesenStreng(mtDatei()); } catch {}
  if (roh) return (mtCache = mtLib.sauber(roh));
  // Noch nichts gewählt: Was bisher an anderen Orten eingestellt war (Glocke, Tagebuch), gilt weiter. Gespeichert wird erst eine eigene Wahl.
  const cfg = mtLib.uebernehmen(nachrEinst(), diaryLoad().config, fzLoad().schlaf);
  if (app.isReady() && !diaryFehler) mtCache = cfg; // sonst später nochmals, sobald das Tagebuch lesbar ist
  return cfg;
}
const mtSchlaf = () => mtLib.schlafUebernehmen(fzLoad().schlaf, diaryLoad().config);
function mtSchlafSetzen(z) { // ab und bis (Sonntag) bleiben für ältere Versionen stehen
  fzLoad().schlaf = { an: z.an, ab: z.plan[0].ab, bis: z.plan[0].bis, plan: z.plan, spaeter: z.spaeter };
  try { sicher.schreiben(fzFile, JSON.stringify(fzLoad(), null, 1)); } catch {}
}
function mtTun(cmd, arg) {
  const r = mtLib.befehl(mtCfg(), mtSchlaf(), diaryLoad(), cmd, arg); if (!r) return false;
  mtCache = r.cfg; try { sicher.schreiben(mtDatei(), JSON.stringify(mtCache)); } catch {} mtSchlafSetzen(r.schlaf); return true;
}
// Jede Mitteilung, die man abschalten kann, geht hier durch. Hinweise zum Schutz, Wecker und Timer nicht: Sie kommen immer.
function mtZeigen(art, o, klick) {
  if (!Notification.isSupported() || !mtLib.darf(mtCfg(), art)) return;
  const t = mtLib.text(mtCfg(), art, o.title, o.body), n = new Notification({ ...o, title: t.titel, body: t.text });
  if (klick) n.on('click', klick); n.show();
}
function mtTick() {
  const jetzt = new Date(), seit = new Date(Math.max(mtSeit.getTime(), jetzt.getTime() - 10 * 60000)); mtSeit = jetzt; // nach dem Ruhezustand nichts Altes nachholen
  for (const x of mtLib.faellig(mtCfg(), mtSchlaf(), diaryLoad(), seit, jetzt)) {
    if (!Notification.isSupported()) break;
    const n = new Notification({ title: x.titel, body: x.text }); n.on('click', () => { if (x.seite === 'tagebuch' || !SEITEN.includes(x.seite)) openDiary(); else if (!locked && !overlay) openPage(x.seite); }); n.show();
  }
}
ipcMain.handle('mitteilungen', (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/mitteilungen.html')) return null;
  if (cmd !== 'stand' && !mtTun(cmd, arg)) return null;
  return { ...mtLib.ansicht(mtCfg(), mtSchlaf(), diaryLoad()), geraet: plattform.WIN ? 'win' : 'mac' };
});
const SEARCH_HOSTS = ['google.com', 'google.ch', 'google.de', 'duckduckgo.com', 'bing.com', 'gstatic.com', 'wikipedia.org', 'wikimedia.org', 'deepl.com', 'leo.org', 'duden.de'];
function fzToday() { // aktive oder nächste Fokuszeit heute
  const now = new Date(), m = now.getHours() * 60 + now.getMinutes(), a = fzActive(now);
  if (a) return { titel: a.titel, von: a.von, bis: a.bis, aktiv: true };
  const n = fzLoad().zeiten.filter(z => z.an && z.tage.includes(now.getDay()) && hmMin(z.von) > m).sort((x, y) => hmMin(x.von) - hmMin(y.von))[0];
  return n ? { titel: n.titel, von: n.von, bis: n.bis, aktiv: false } : null;
}
function fzAllowed(z, url) {
  let host = ''; try { host = new URL(url).hostname; } catch { return true; }
  if (hostIn(host, CHURCH_SITES) || hostIn(host, z.erlaubt)) return true;
  if (z.art === 'ablenkung') return !hostIn(host, DISTRACT.concat(s.focusSites || []));
  return z.suche && hostIn(host, SEARCH_HOSTS);
}
ipcMain.handle('fokus', (e, cmd, arg) => {
  const u = e.sender.getURL() || '';
  if (!/^lumen:\/\/app\/(tagesablauf|blocked|start|browser)/.test(u)) return null;
  const d = fzLoad();
  if (cmd === 'list') return { zeiten: d.zeiten, aktiv: fzActive(), schlaf: schlafCfg(), imSchlaf: inSchlaf() };
  if (cmd === 'save' && /tagesablauf/.test(u)) {
    const zs = Array.isArray(arg) ? arg : (arg && Array.isArray(arg.zeiten) ? arg.zeiten : []);
    d.zeiten = zs.map(fzClean).filter(Boolean).slice(0, 30);
    try { sicher.schreiben(fzFile, JSON.stringify(d, null, 1)); } catch {}
    return { ok: true, zeiten: d.zeiten };
  }
  if (cmd === 'beenden' && /blocked/.test(u)) { // vorzeitig beenden: wird im Tagebuch vermerkt
    const z = fzActive(); if (!z) return { url: lastBlocked.get(e.sender.id) || '' };
    fzEnd[z.id] = new Date().toDateString();
    diaryLog(dd => { (dd.fokus ||= []).push({ zeit: new Date().toTimeString().slice(0, 5), art: 'fokuszeit-beendet', ziel: z.titel, hilft: false, naechster: '' }); });
    fzTick();
    return { url: lastBlocked.get(e.sender.id) || '' };
  }
  if (cmd === 'open') { openPage('fokuszeiten'); return true; }
  if (cmd === 'schlafPlus' && /blocked/.test(u)) { // einmal pro Nacht 30 Minuten verlängern, wird vermerkt
    const tag = new Date(Date.now() - 6 * 3600e3).toDateString();
    if (schlafPlus.tag === tag) return { ok: false, error: 'Heute wurde schon verlängert. Gute Nacht!' };
    schlafPlus = { tag, bis: Date.now() + 30 * 60000 };
    diaryLog(dd => { (dd.fokus ||= []).push({ zeit: new Date().toTimeString().slice(0, 5), art: 'schlaf-verlaengert', ziel: 'Schlafenszeit', hilft: false, naechster: '' }); });
    return { ok: true, url: lastBlocked.get(e.sender.id) || '' };
  }
  return null;
});
let fzLast = null;
function fzTick() {
  const z = fzActive(), id = z ? z.id + new Date().toDateString() : null;
  if (id === fzLast) return;
  fzLast = id;
  if (z) mtZeigen('fokus', { title: 'Fokuszeit: ' + z.titel, body: `Bis ${z.bis} Uhr ist Lumen auf ${z.titel} ausgerichtet. ` + (z.art === 'nur' ? 'Nur deine gewählten Seiten sind offen.' : 'Ablenkungen sind gesperrt.') });
  if (win && !win.isDestroyed()) win.webContents.send('fokuszeit', z ? { titel: z.titel, bis: z.bis } : null);
}

// ---------- «Mein Tagesablauf»: ein Schalter für Morgen, Arbeit, Abend und Ruhetag (Regeln in lib/tagesablauf.js) ----------
// Gespeichert im Tagebuch (verschlüsselt, gleicht sich mit ab). Hier ruht nur, was stört; der Schutz bleibt davon unberührt.
const taLib = require('./lib/tagesablauf');
const taSeite = new Map(); // Tab -> Lumen-Seite (z. B. Mail), die dort gerade ruht
const taRoh = () => diaryLoad().tagesablauf;
const taListen = () => ({ ablenkung: DISTRACT.concat(s.focusSites || []), immer: CHURCH_SITES.concat(HILFE_HOSTS) });
const taRuhtUrl = url => taLib.ruhtUrl(taRoh(), url, taListen());
function taRuhtSeite(name) {
  const w = !webappDef(name) || WEBAPPS[name] ? null : webappDef(name); // eigene Web-App: zählt über ihre Adresse
  return w ? taRuhtUrl(w.url) : taLib.ruhtSeite(taRoh(), name);
}
function taSpeichern(roh) { diaryLoad().tagesablauf = roh; diarySave(); taMelden(); }
function taMelden() { for (const t of tabs) { const wc = t.view.webContents; if (!wc.isDestroyed() && (wc.getURL() || '').startsWith('lumen://app/start')) wc.executeJavaScript('typeof refresh === "function" && refresh()').catch(() => {}); } }
function taKontext() {
  const dd = diaryLoad(), x = dd.days[todayStr()] || {}, aus = arJetzt();
  const tb = (x.tasks || []).flat().filter(t => t && t.t), ag = agHeute();
  const agOffen = ag.filter(a => !(a.erledigt || (a.wdh && a.erledigtAm && todayStr(new Date(a.erledigtAm)) === todayStr())));
  const pg = alleProgInfos(dd).find(p => !p.bald && !p.fertig);
  return { ar: aus, aufgaben: [...tb.filter(t => !t.d).map(t => ({ t: t.t, q: 'tagebuch' })), ...agOffen.map(a => ({ t: a.t, q: 'aufgaben' }))], aufgabenTotal: tb.length + ag.length,
    abend: !!(x.gefuehle || x.minus || x.plus), kurs: pg ? { titel: pg.titel, n: pg.n, erledigt: !!pg.erledigt } : null, termin: aus === 'ohne' ? null : taTermin() };
}
// Beginn der heiligen Messe oder des Gottesdienstes aus dem eigenen Kalender (nur für die Karte am Ruhetag)
function taTermin() {
  const m = new Date(); m.setDate(m.getDate() + 1);
  try { return taLib.gottesdienst(termine().vorkommen(todayStr(), todayStr(m)), todayStr()); } catch { return null; }
}
function taTun(cmd, arg) {
  const r = taLib.befehl(taRoh(), cmd, arg, taKontext()); if (!r) return null;
  if (r.roh) taSpeichern(r.roh);
  if (r.oeffne && !locked && !overlay) { if (r.oeffne.hash) innerPage(r.oeffne.seite, r.oeffne.hash); else seiteOeffnen(r.oeffne.seite); }
  return true;
}
// Eine Lumen-Seite (Mail, Messenger) ruht: die Ruheseite kommt in den offenen Tab, sonst in einen neuen
function taZeigeRuhe(name) {
  if (locked || overlay) return null;
  const art = taRuhtSeite(name), t = active(), leer = t && /^lumen:\/\/app\/(start|blocked)/.test(t.view.webContents.getURL() || '');
  closeInner();
  const z = leer ? t : (newTab(BLOCKED + '#ruht-' + art), active());
  if (!z) return null;
  lastBlocked.delete(z.view.webContents.id); taSeite.set(z.view.webContents.id, name);
  if (leer) z.view.webContents.loadURL(BLOCKED + '?n=' + Date.now() + '#ruht-' + art);
  return null;
}
function taRuheSeite(wc, arg) {
  const art = String(arg.art || ''), name = taSeite.get(wc.id) || '';
  if (arg.cmd === 'info') return { ...(taLib.ruheSeite(taRoh(), art) || {}), name: name && name !== 'mail' ? (webappDef(name) || {}).titel || '' : '' };
  if (arg.cmd !== 'kurz' && arg.cmd !== 'offen') return null;
  const r = taLib.befehl(taRoh(), arg.cmd, art); if (r && r.roh) taSpeichern(r.roh); // schon vorbei: einfach öffnen
  if (name) { taSeite.delete(wc.id); setTimeout(() => openPage(name), 50); return { url: 'lumen://app/start.html' }; }
  return { url: lastBlocked.get(wc.id) || 'lumen://app/start.html' };
}
ipcMain.handle('tagesablauf', (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/tagesablauf.html')) return null;
  const roh = taRoh();
  if (cmd === 'setzen' && arg && typeof arg === 'object') {
    const basis = roh && roh.cfg ? roh : { cfg: taLib.vorschlag(fzLoad()) };
    const r = taLib.befehl(basis, 'setzen', arg); if (r) taSpeichern(r.roh);
  } else if (cmd === 'zu') taTun('zu');
  else if (cmd !== 'stand') return null;
  const st = taRoh(), cfg = st && st.cfg ? taLib.sauber(st.cfg) : taLib.vorschlag(fzLoad()), ctx = taKontext(), sc = schlafCfg();
  return { cfg, jetzt: taLib.ansicht(st, ctx), karten: Object.fromEntries(taLib.TEILE.map(t => [t, { ...taLib.karte(t, cfg, ctx), ruhe: taLib.ruheText(cfg[t].ruht) }])), schlaf: sc.an ? sc.ab : '', name: lookOut().anzeigeName || '' };
});

// ---------- Private Bereiche entsperren (Touch ID, eigener Code oder Passwort des Mac-Kontos) ----------
// Nur für die eigenen Daten der Person. Schutz und Filter, Schutz aufheben und Sperren brauchen weiter
// das Passwort oder einen Freigabe-Code der Vertrauensperson; daran ändert nichts hier etwas.
let pvTimer = null;
function privatGeoeffnet() {
  pv().oeffnen();
  if (inner && inner.view.webContents && !inner.view.webContents.isDestroyed() && privatLib.seiteVon(inner.view.webContents.getURL()) === 'privat')
    inner.view.webContents.loadURL('lumen://app/' + inner.name + '.html' + (inner.warte || ''));
  clearInterval(pvTimer);
  pvTimer = setInterval(() => { // nach 5 Minuten ohne Benutzung wieder zu
    let idle = 0; try { idle = require('electron').powerMonitor.getSystemIdleTime(); } catch {}
    if (idle >= pv().leerlaufGrenze) privatSperren();
  }, 20000);
}
function privatSperren() {
  clearInterval(pvTimer); pvTimer = null;
  pwFuellenBis.clear(); pwUnlockedUntil = 0; // Bildschirm gesperrt oder Ruhezustand: Passwörter wieder nur nach Touch ID
  if (!pv().istOffen()) return;
  pv().schliessen();
  afApple = null; if (palette) closePalette(); // eine offene Suche könnte private Treffer zeigen
  // eine offene private Seite sofort zudecken
  if (inner && inner.view.webContents && !inner.view.webContents.isDestroyed() && pv().geschuetzt(inner.name)) { inner.warte = ''; inner.view.webContents.loadURL('lumen://app/privat.html#' + inner.name + '~'); } // ~ = nicht von selbst nach Touch ID fragen
  for (const t of tabs) { try { const sv = privatLib.seiteVon(t.view.webContents.getURL()); if (sv && pv().geschuetzt(sv)) t.view.webContents.loadURL(START); } catch {} }
}
function macPasswortPruefen(pw) { // Passwort des eigenen Mac-Benutzerkontos (für «Code vergessen?» und Macs ohne Touch ID)
  return require('./lib/mac-passwort').pruefen(os.userInfo().username, pw);
}
ipcMain.handle('privat', async (e, cmd, arg) => {
  const seite = privatLib.seiteVon(e.sender.getURL() || '');
  if (seite !== 'privat' && seite !== 'touchid') return null;
  const P = pv();
  if (seite === 'privat') {
    const name = inner && inner.view.webContents === e.sender ? inner.name : '';
    if (!name) return null;
    if (cmd === 'info') return { name, titel: P.titel(name), touchId: touchIdDa(), hatCode: P.hatCode(), pause: P.pausiert(), auto: !(e.sender.getURL() || '').endsWith('~') };
    if (cmd === 'touchid') {
      if (!touchIdDa()) return { ok: false };
      if (!(await bioPruefen(P.titel(name) + ' öffnen'))) return { ok: false };
      privatGeoeffnet(); return { ok: true };
    }
    if (cmd === 'code') { const r = P.codePruefen(arg); if (r.ok) privatGeoeffnet(); return r; }
    if (cmd === 'macpw') {
      if (P.pausiert()) return { ok: false, pause: 5 };
      if (!(await macPasswortPruefen(arg))) { P.fehlerZaehlen(); return { ok: false }; }
      privatGeoeffnet(); return { ok: true };
    }
    if (cmd === 'zurueck') { closeInner(); return true; }
    return null;
  }
  // Seite «Touch ID und Code»: ist selbst geschützt, solange die Sperre an ist (das prüft der Kanal-Wächter oben)
  if (cmd === 'einst') { if (helloWin) await helloWin.verfuegbar(true); return { ...P.einst(), touchId: touchIdDa(), offen: P.istOffen() }; }
  if (cmd === 'setzen') { const war = P.einst().an, r = P.setzen(arg); if (!r.an) privatSperren(); else if (!war) privatGeoeffnet(); return { ...r, touchId: touchIdDa(), offen: P.istOffen() }; }
  if (cmd === 'code') return P.codeSetzen(arg);
  if (cmd === 'codeLoeschen') { P.codeLoeschen(); return true; }
  if (cmd === 'jetztSperren') { privatSperren(); return true; }
  return null;
});

// Einrichtung: selbst wählen, was Touch ID / der Code schützt (19.12.). Nur solange die Einrichtung läuft.
// «Rückmeldung geben» (19.12.): nur eine vorbereitete Mail an Lumen, über das eigene Mail-Programm. Lumen sendet nichts selbst.
const KONTAKT = 'kontakt.lumen@icloud.com';
// Öffentlicher Zugangsschlüssel des Formular-Dienstes Web3Forms (leitet an KONTAKT weiter; nicht geheim). Leer = nur per Mail.
const RUECKMELDUNG_SCHLUESSEL = 'c7b02241-4b90-4a6a-b662-910b9a53db4c';
const technikText = () => `Lumen ${app.getVersion()} · ${process.platform === 'darwin' ? 'macOS ' + process.getSystemVersion() : process.platform === 'win32' ? 'Windows ' + os.release() : process.platform} · ${process.arch} · ${i18n.sprache ? i18n.sprache() : ''}`.replace(/ · $/, '');
ipcMain.handle('rueckmeldung', async (e, cmd, arg) => {
  if (!/^lumen:\/\/app\/rueckmeldung\.html/.test(e.sender.getURL() || '')) return null;
  if (cmd === 'info') return { technik: technikText() };
  if (cmd === 'anonym' && arg && typeof arg === 'object') { // nur den Text zusammenstellen; senden tut die Seite selbst
    if (!RUECKMELDUNG_SCHLUESSEL) return { key: '' };
    const art = { fehler: 'Fehler', idee: 'Idee', lob: 'Danke' }[arg.art] || 'Rückmeldung';
    return { key: RUECKMELDUNG_SCHLUESSEL, betreff: 'Lumen: ' + art, text: String(arg.text || '').slice(0, 6000) + (arg.technik ? '\n\n---\n' + technikText() : '') };
  }
  if (cmd === 'senden' && arg && typeof arg === 'object') {
    const art = { fehler: 'Fehler', idee: 'Idee', lob: 'Danke' }[arg.art] || 'Rückmeldung';
    const text = String(arg.text || '').slice(0, 6000);
    const body = text + (arg.technik ? '\n\n---\n' + technikText() : '');
    try { await shell.openExternal(`mailto:${KONTAKT}?subject=${encodeURIComponent('Lumen: ' + art)}&body=${encodeURIComponent(body)}`); return true; } catch { return false; }
  }
  return null;
});
ipcMain.handle('privatWahl', (e, cmd, arg) => {
  if (!/^lumen:\/\/app\/wizard\.html/.test(e.sender.getURL() || '') || (s.setupDone && !(wizardWin && !wizardWin.isDestroyed() && e.sender === wizardWin.webContents))) return null; // die Einrichtung speichert vor ihrer letzten Seite
  if (cmd === 'get') return { bereiche: privatLib.BEREICHE.map(([k, t]) => ({ k, t, fest: privatLib.FEST.includes(k) })), touchId: touchIdDa() };
  if (cmd === 'setzen' && Array.isArray(arg)) return pv().wahl(arg.filter(x => typeof x === 'string')).bereiche.filter(b => b.an).map(b => b.k);
  return null;
});
// ---------- Eigener Passwortspeicher (verschlüsselt auf dem Gerät) ----------
let pwStore = null;
const pwS = () => pwStore || (pwStore = pwLib.create(app.getPath('userData'), safeStorage));
const pwPending = new Map(); // webContents-ID -> { token, host, user, pw, state, t }
const pwName = new Map(); // webContents-ID -> { host, user, t }: Benutzername aus dem ersten Schritt einer zweistufigen Anmeldung
let pwUnlockedUntil = 0, pwClipT = null;
const pwFuellenBis = new Map(); // Seite → Touch ID gilt bis
async function pwUnlock() {
  if (Date.now() < pwUnlockedUntil) return true;
  if (pv().istOffen() && pv().geschuetzt('passwoerter')) return true; // die Seite wurde eben mit Touch ID oder Code geöffnet
  if (touchIdDa() && !(await bioPruefen('deine gespeicherten Passwörter anzeigen'))) return false;
  pwUnlockedUntil = Date.now() + 5 * 60000; return true;
}
// Sicherheit: massgebend ist der Rahmen, aus dem die Anfrage kommt (nicht nur die Hauptseite).
// So bekommt z. B. eine fremde Werbung, die in eine Seite eingebettet ist, keine Passwörter dieser Seite.
async function pwFragen(wc, host) {
  const r = await dialog.showMessageBox(BrowserWindow.fromWebContents(wc) || win, { type: 'question', buttons: [i18n.t('Einfüllen'), i18n.t('Abbrechen')], defaultId: 1, cancelId: 1, message: i18n.t('Passwort einfüllen?'), detail: host });
  return r.response === 0;
}
function rahmenUrl(e) { try { return (e.senderFrame && e.senderFrame.url) || ''; } catch { return ''; } }
ipcMain.handle('pw', (e, cmd, arg) => { // aus Webseiten-Tabs (nur eigene Adresse, nur https)
  const top = e.sender.getURL() || '', frame = rahmenUrl(e);
  const host = pwLib.hostOf(top);
  if (!host || !/^https:/.test(top) || !/^https:/.test(frame) || !tabs.some(t => t.view.webContents === e.sender)) return null;
  if (pwLib.baseDomain(pwLib.hostOf(frame)) !== pwLib.baseDomain(host)) return null;
  const st = pwS();
  // Android: Lumen und die Webseite laufen dort im selben Bereich. Darum sieht die Seite Namen nur angedeutet, und jedes Einfüllen
  // muss die Person ausserhalb der Seite bestätigen (Finger, Gesicht oder Rückfrage), sonst könnte ein Skript der Seite es auslösen.
  if (cmd === 'for') return !st.available() ? [] : plattform.ANDROID ? st.forHost(host).map(a => ({ id: a.id, user: pwLib.angedeutet(a.user) })) : st.forHost(host);
  if (cmd === 'fill' && arg && typeof arg.id === 'string') return (async () => { // erst nach Touch ID (bzw. Windows Hello), wenn vorhanden
    if (st.getForHost(arg.id, host) == null) return null;
    if (plattform.ANDROID) {
      if (touchIdDa() ? !(await bioPruefen('dein Passwort für ' + host + ' einfüllen')) : !(await pwFragen(e.sender, host))) return null;
      return { user: (st.forHost(host).find(a => a.id === arg.id) || {}).user || '', pw: st.getForHost(arg.id, host) };
    }
    const seite = pwLib.baseDomain(host); // Touch ID gilt 5 Minuten nur für diese eine Seite (21.12.), nicht für alle
    if (Date.now() >= (pwFuellenBis.get(seite) || 0) && touchIdDa()) { if (!(await bioPruefen('dein Passwort für ' + host + ' einfüllen'))) return null; pwFuellenBis.set(seite, Date.now() + 5 * 60000); }
    return st.getForHost(arg.id, host);
  })();
  if (cmd === 'bio') return touchIdDa();
  if (cmd === 'merke' && arg && typeof arg.user === 'string') { // zweistufige Anmeldung: Benutzername aus dem ersten Schritt merken
    const user = arg.user.trim().slice(0, 200); if (user) pwName.set(e.sender.id, { host: pwLib.baseDomain(host), user, t: Date.now() }); return true;
  }
  if (cmd === 'gen') return pwLib.generate();
  if (cmd === 'offer' && arg && typeof arg.pw === 'string' && arg.pw) {
    if (!st.available()) return null;
    let user = String(arg.user || '').slice(0, 200);
    const gm = pwName.get(e.sender.id);
    if (!user && gm && gm.host === pwLib.baseDomain(host) && Date.now() - gm.t < 10 * 60000) user = gm.user;
    const state = st.state(host, user, arg.pw);
    if (state === 'same' || state === 'never') return { state };
    const token = crypto.randomBytes(8).toString('hex');
    pwPending.set(e.sender.id, { token, host, user, pw: arg.pw, state, t: Date.now() });
    return { state, token, host, user, bio: touchIdDa() };
  }
  if (cmd === 'pending') {
    const p = pwPending.get(e.sender.id);
    if (!p || Date.now() - p.t > 3 * 60000) return null;
    return { state: p.state, token: p.token, host: p.host, user: p.user, bio: touchIdDa() };
  }
  if (cmd === 'decide' && arg) {
    const p = pwPending.get(e.sender.id);
    if (!p || p.token !== arg.token) return false;
    pwPending.delete(e.sender.id);
    if (arg.action === 'save') return !!st.put({ host: p.host, user: p.user, pw: p.pw });
    if (arg.action === 'never') return st.never(p.host);
    return true;
  }
  return null;
});
// ---------- Passkeys in Lumen (nur Mac, 21.12.) ----------
// Webseiten fragen über navigator.credentials (build/passkeys-src.js). Hier wird entschieden: nur Hauptseite, nur https, nur für die
// eigene Adresse, nur nach einem Klick und nie ohne Zustimmung (Touch ID oder Rückfrage). Apples Passkeys kommen später dazu:
// dafür braucht es eine Freigabe von Apple. Am iPhone lässt Apple das im eigenen Browser ebenfalls nur mit Freigabe zu.
let pkStore = null, pkLauf = null; // pkLauf: die eine Anfrage, die gerade offen ist
const pkS = () => pkStore || (pkStore = pkLib.create(app.getPath('userData'), safeStorage));
const pkAn = () => (process.platform === 'darwin' || !!process.env.LUMEN_TEST) && pkS().available();
const pkWartet = new Map(); // webContents-ID → Nummer der neusten wartenden Anfrage
const pkZuletztNein = new Map(); // webContents-ID → Zeit der letzten Absage: danach erst nach neuem Klick wieder fragen
const pkTab = e => { try { return istTabWc(e.sender) && e.senderFrame === e.sender.mainFrame; } catch { return false; } };
ipcMain.on('passkeyDa', e => { let r = null; try { if (pkTab(e) && pkAn()) r = { an: true, bio: touchIdDa() }; } catch {} e.returnValue = r; });
ipcMain.handle('passkey', async (e, art, o) => {
  if (!pkTab(e) || !pkAn() || !o || typeof o !== 'object') return { chromium: true };
  const wc = e.sender, id = wc.id;
  if (art === 'abbruch') { pkWartet.set(id, (pkWartet.get(id) || 0) + 1); if (pkLauf && pkLauf.id === id) pkLauf.weg = true; return null; }
  let u; try { u = new URL(rahmenUrl(e)); } catch { return { chromium: true }; }
  if (u.protocol !== 'https:' || !['neu', 'holen'].includes(art)) return { chromium: true };
  const host = u.hostname, origin = u.origin, rpId = String(o.rpId || host).toLowerCase(), nein = { fehler: 'NotAllowedError' };
  if (!pkLib.rpErlaubt(host, rpId, require('./lib/psl-bundle').registrierbar)) return { fehler: 'SecurityError', text: 'The relying party ID is not a registrable domain suffix of, nor equal to the current domain.' };
  if (typeof o.challenge !== 'string' || o.challenge.length > 5000) return nein;
  // Die Seite hat ihre letzte Anfrage selbst abgebrochen und fragt neu (viele Seiten tun das beim zweiten Klick): Das alte Fenster
  // von Touch ID kann Lumen nicht schliessen, also warten, bis es weg ist, statt die neue Anfrage still abzulehnen (26.12.)
  if (pkLauf && pkLauf.id === id && pkLauf.weg) {
    const meine = (pkWartet.get(id) || 0) + 1; pkWartet.set(id, meine);
    for (let i = 0; i < 300 && pkLauf && pkLauf.id === id && pkLauf.weg; i++) await new Promise(r => setTimeout(r, 200));
    let da = false; try { da = pkWartet.get(id) === meine && !wc.isDestroyed() && new URL(wc.getURL()).origin === origin; } catch {}
    if (!da) return nein; // inzwischen neuer gefragt, abgebrochen oder weitergegangen
  }
  const klick = letzteEingabe.get(id) || 0;
  if (locked || overlay || pkLauf || Date.now() - klick > 60000 || klick <= (pkZuletztNein.get(id) || 0)) return nein;
  const lauf = pkLauf = { id, weg: false };
  const neueSeite = () => { lauf.weg = true; }; wc.once('did-navigate', neueSeite); // andere Seite oder neu geladen: Anfrage gilt nicht mehr
  const w = BrowserWindow.fromWebContents(wc) || win;
  const ids = l => (Array.isArray(l) ? l : []).slice(0, 100).filter(x => x && typeof x.id === 'string');
  const kurz = (t, n) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n || 60);
  const gilt = () => { try { return !lauf.weg && !wc.isDestroyed() && !locked && new URL(wc.getURL()).origin === origin; } catch { return false; } };
  const absage = () => { pkZuletztNein.set(id, Date.now()); return nein; };
  // Zustimmung: Touch ID, sonst eine Rückfrage (dann ohne «geprüft»; verlangt die Seite das zwingend, geht es nicht)
  const zustimmen = async (grund, frage, knopf) => {
    if (touchIdDa()) return (await bioPruefen(i18n.t(grund))) ? 'uv' : '';
    if (o.uv === 'required') { await dialog.showMessageBox(w, { type: 'info', message: 'Dafür braucht es Touch ID', detail: host + ' verlangt eine Prüfung mit dem Finger. Öffne den Deckel des Mac oder schliesse eine Tastatur mit Touch ID an.', buttons: ['OK'] }); return ''; }
    const r = await dialog.showMessageBox(w, { type: 'question', message: frage, buttons: [knopf, 'Abbrechen'], defaultId: 0, cancelId: 1 });
    return r.response === 0 ? 'up' : '';
  };
  try {
    const st = pkS();
    if (art === 'neu') {
      if (typeof o.userId !== 'string' || !o.userId || o.userId.length > 100) return nein;
      const name = kurz(o.name || o.anzeige) || host;
      const ok = await zustimmen('einen Passkey für ' + rpId + ' in Lumen sichern', 'Passkey für ' + rpId + ' (' + name + ') in Lumen sichern?', 'Sichern');
      if (!ok) return absage(); if (!gilt()) return nein;
      if (st.fuer(rpId, ids(o.ohne).map(x => x.id)).length && ids(o.ohne).length) return { fehler: 'InvalidStateError', text: 'The authenticator already holds a credential for this account.' };
      return { ok: true, credProps: !!o.credProps, ...st.anlegen({ rpId, origin, challenge: o.challenge, userId: o.userId, name: o.name, anzeige: o.anzeige, uv: ok === 'uv' }) };
    }
    const nur = ids(o.nur), da = st.fuer(rpId, nur.map(x => x.id));
    if (!da.length) { // ehrlich sagen, woran es liegt, statt still zu hängen
      const r = await dialog.showMessageBox(w, { type: 'info', message: 'In Lumen ist noch kein Passkey für ' + rpId, detail: 'Passkeys aus Apple «Passwörter» oder vom iPhone darf Lumen noch nicht benutzen, dafür fehlt die Freigabe von Apple.\n\nMelde dich hier mit Passwort oder Code an. In den Kontoeinstellungen der Seite kannst du danach einen Passkey anlegen, den Lumen sichert.',
        buttons: ['OK', 'Sicherheitsschlüssel (USB) benutzen'], defaultId: 0, cancelId: 0 });
      if (r.response === 1 && gilt()) return { chromium: true };
      return absage();
    }
    let wahl = da[0];
    if (da.length > 1) {
      const l = da.sort((a, b) => b.zuletzt - a.zuletzt || b.t - a.t).slice(0, 6);
      const r = await dialog.showMessageBox(w, { type: 'question', message: 'Mit welchem Passkey bei ' + rpId + ' anmelden?', buttons: [...l.map(x => kurz(x.name || x.anzeige, 40) || rpId), 'Abbrechen'], defaultId: 0, cancelId: l.length });
      if (r.response >= l.length) return absage();
      wahl = l[r.response];
    }
    const ok = await zustimmen('dich mit dem Passkey bei ' + rpId + ' anmelden', 'Mit dem Passkey bei ' + rpId + ' anmelden? (' + (kurz(wahl.name || wahl.anzeige) || rpId) + ')', 'Anmelden');
    if (!ok) return absage(); if (!gilt()) return nein;
    const r = st.unterschreiben(wahl.id, { rpId, origin, challenge: o.challenge, uv: ok === 'uv' });
    return r ? { ok: true, ...r } : nein;
  } catch { return nein; } finally { if (pkLauf === lauf) pkLauf = null; try { wc.removeListener('did-navigate', neueSeite); } catch {} }
});
// Mein Profil: Adresse direkt, Zahlungsangaben nur nach Bestätigung (Touch ID oder Rückfrage)
let pfStore = null;
const pfS = () => pfStore || (pfStore = profilLib.create(app.getPath('userData'), safeStorage));
async function pfBestaetigen(wc, wofuer, frage = 'Zahlungsangaben einfüllen?', knopf = 'Einfüllen') {
  if (touchIdDa()) return bioPruefen(wofuer);
  const w = BrowserWindow.fromWebContents(wc) || win;
  const r = await dialog.showMessageBox(w, { type: 'question', buttons: [knopf, 'Abbrechen'], defaultId: 0, cancelId: 1, message: frage, detail: wofuer });
  return r.response === 0;
}
let pfOffenBis = 0;
ipcMain.handle('pf', async (e, cmd, arg) => { // aus Webseiten-Tabs, nur https (Hauptseite und Rahmen)
  const url = e.sender.getURL() || '', frame = rahmenUrl(e);
  if (!/^https:/.test(url) || !/^https:/.test(frame) || !tabs.some(t => t.view.webContents === e.sender)) return null;
  const st = pfS(); if (!st.available()) return null;
  if (cmd === 'hat') return st.hat();
  if (cmd === 'adresse') { // direkt nur, wenn der Knopf gut sichtbar war und das Formular zur Seite selbst gehört
    const host = pwLib.hostOf(url), fh = pwLib.hostOf(frame), fremd = !!fh && pwLib.baseDomain(fh) !== pwLib.baseDomain(host);
    if (!(arg && arg.sichtbar === true) || fremd || plattform.ANDROID) { // Android: siehe «pw»
      const w = BrowserWindow.fromWebContents(e.sender) || win;
      const r = await dialog.showMessageBox(w, { type: 'question', buttons: [i18n.t('Einfüllen'), i18n.t('Abbrechen')], defaultId: 1, cancelId: 1,
        message: i18n.t('Deine Angaben einfüllen?'), detail: i18n.t('Name, Adresse, E-Mail und Telefon gehen an diese Seite:') + ' ' + (fremd ? host + ' (' + fh + ')' : host) });
      if (r.response !== 0) return null;
    }
    return st.adresse();
  }
  if (cmd === 'zahlung') {
    const host = pwLib.hostOf(url), fh = pwLib.hostOf(frame);
    const wo = fh && pwLib.baseDomain(fh) !== pwLib.baseDomain(host) ? host + ' (Zahlungsfeld von ' + fh + ')' : host;
    if (!(await pfBestaetigen(e.sender, 'deine Zahlungsangaben auf ' + wo + ' einfüllen'))) return null;
    return st.zahlung();
  }
  return null;
});
ipcMain.handle('profil', async (e, cmd, arg) => { // nur die Seite «Mein Profil»
  if (!(e.sender.getURL() || '').startsWith('lumen://app/profil')) return null;
  const st = pfS();
  if (cmd === 'get') return { ok: st.available(), adresse: st.adresse(), zahlung: st.maskiert(), hat: st.hat(), foto: st.foto() };
  if (cmd === 'foto') { // eigenes Profilbild: bleibt auf dem Mac und geht immer durch den Bildfilter
    if (arg === '') { const ok = st.setFoto(''); profilBildSenden(); return ok; }
    const m = typeof arg === 'string' && /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(arg);
    if (!m || arg.length > 1.5e6) return false;
    try { const r = await classifyBytes(Buffer.from(m[1], 'base64'), 'image/jpeg'); if (!r.ok || verdictOf(r.scores) === 'bad') return 'gesperrt'; }
    catch { return 'gesperrt'; }
    const ok = st.setFoto(arg); profilBildSenden(); return ok;
  }
  if (cmd === 'adresse' && arg) { return st.setAdresse(arg); }
  if (cmd === 'zahlungZeigen') {
    if (Date.now() > pfOffenBis && !(pv().istOffen() && pv().geschuetzt('profil'))) { if (!(await pfBestaetigen(e.sender, 'deine Zahlungsangaben anzeigen', 'Zahlungsangaben anzeigen?', 'Anzeigen'))) return null; pfOffenBis = Date.now() + 5 * 60000; }
    return st.zahlung();
  }
  if (cmd === 'zahlung' && arg) { if (Date.now() > pfOffenBis && !(pv().istOffen() && pv().geschuetzt('profil'))) return false; return st.setZahlung(arg); }
  if (cmd === 'loeschen') return st.loeschen(arg === 'zahlung' || arg === 'adresse' ? arg : 'alles');
  return null;
});
ipcMain.handle('passwoerter', async (e, cmd, arg) => { // nur die Seite «Passwörter»
  if (!(e.sender.getURL() || '').startsWith('lumen://app/passwoerter')) return null;
  const st = pwS();
  if (cmd === 'list') { const m = new Set(st.mehrfach()); return { ok: st.available(), geschuetzt: pv().geschuetzt('passwoerter'), vereint: st.vereint(), items: st.list().map(i => ({ ...i, mehrfach: m.has(i.id) })) }; }
  if (cmd === 'passkeys') return process.platform === 'darwin' || process.env.LUMEN_TEST ? pkS().list() : null;
  if (cmd === 'passkeyWeg' && typeof arg === 'string') return pkS().entfernen(arg);
  if (cmd === 'sperren') { privatSperren(); return true; }
  if (cmd === 'kopieren' && typeof arg === 'string' && arg.length < 300) { clipboard.writeText(arg); return true; }
  if (cmd === 'oeffnen' && typeof arg === 'string') { const h = pwLib.hostOf('https://' + arg.replace(/^https?:\/\//, '')); if (h && !locked) { closeInner(); newTab('https://' + h); } return true; }
  if (cmd === 'gen') return pwLib.generate();
  if (cmd === 'reveal' || cmd === 'copy') {
    if (!(await pwUnlock())) return { ok: false };
    const fr = /^(.+):(\d+)$/.exec(String(arg)); // «id:nr» = früheres Passwort
    const pw = fr ? st.getFrueher(fr[1], +fr[2]) : st.get(String(arg)); if (pw == null) return { ok: false };
    if (cmd === 'reveal') return { ok: true, pw };
    clipboard.writeText(pw); clearTimeout(pwClipT);
    pwClipT = setTimeout(() => { if (clipboard.readText() === pw) clipboard.clear(); }, 60000);
    return { ok: true };
  }
  if (cmd === 'save' && arg) return st.put(arg);
  if (cmd === 'edit' && arg && arg.id) { if (arg.pw && !(await pwUnlock())) return null; return st.edit(String(arg.id), arg); }
  if (cmd === 'remove' && arg) return st.remove(String(arg));
  if (cmd === 'import' && typeof arg === 'string' && arg.length < 5e6) return st.importCsv(arg);
  if (cmd === 'export') { // Datei für die App «Passwörter» von Apple (Apple lässt fremde Apps nicht direkt in den Schlüsselbund schreiben)
    const w = BrowserWindow.fromWebContents(e.sender) || win;
    const ok = await dialog.showMessageBox(w, { type: 'warning', buttons: ['Weiter', 'Abbrechen'], defaultId: 0, cancelId: 1, message: 'Passwörter für Apple «Passwörter» sichern?',
      detail: 'Lumen schreibt alle gespeicherten Passwörter unverschlüsselt in eine Datei. Importiere sie danach in der App «Passwörter» (Ablage → Passwörter importieren …) und lösche die Datei gleich wieder.' });
    if (ok.response !== 0 || !(await pwUnlock())) return { ok: false };
    const r = await dialog.showSaveDialog(w, { defaultPath: path.join(app.getPath('desktop'), 'Lumen-Passwoerter.csv'), filters: [{ name: 'CSV', extensions: ['csv'] }] });
    if (r.canceled || !r.filePath) return { ok: false };
    const { csv, n } = st.exportCsv();
    try { fs.writeFileSync(r.filePath, csv, { mode: 0o600 }); } catch { return { ok: false, fehler: true }; }
    return { ok: true, n };
  }
  return null;
});

// ---------- Wetter und Karte (Open-Meteo, OpenStreetMap: ohne Konto, Standort bleibt auf dem Mac) ----------
let wx = null, wxFile = null;
const WX_CODES = { 0: ['Klar', '☀️'], 1: ['Meist klar', '🌤️'], 2: ['Teils bewölkt', '⛅'], 3: ['Bedeckt', '☁️'], 45: ['Nebel', '🌫️'], 48: ['Reifnebel', '🌫️'],
  51: ['Leichter Niesel', '🌦️'], 53: ['Niesel', '🌦️'], 55: ['Starker Niesel', '🌧️'], 56: ['Gefrierender Niesel', '🌧️'], 57: ['Gefrierender Niesel', '🌧️'],
  61: ['Leichter Regen', '🌦️'], 63: ['Regen', '🌧️'], 65: ['Starker Regen', '🌧️'], 66: ['Gefrierender Regen', '🌧️'], 67: ['Gefrierender Regen', '🌧️'],
  71: ['Leichter Schneefall', '🌨️'], 73: ['Schneefall', '🌨️'], 75: ['Starker Schneefall', '❄️'], 77: ['Schneegriesel', '🌨️'],
  80: ['Regenschauer', '🌦️'], 81: ['Regenschauer', '🌧️'], 82: ['Heftige Schauer', '⛈️'], 85: ['Schneeschauer', '🌨️'], 86: ['Schneeschauer', '❄️'],
  95: ['Gewitter', '⛈️'], 96: ['Gewitter mit Hagel', '⛈️'], 99: ['Gewitter mit Hagel', '⛈️'] };
function wxLoad() {
  if (wx) return wx;
  wxFile = path.join(app.getPath('userData'), 'wetter.json');
  try { wx = sicher.lesenStreng(wxFile); } catch { wx = {}; }
  return wx;
}
const wxSave = () => { try { sicher.schreiben(wxFile, JSON.stringify(wx)); } catch {} };
async function wxJson(url) {
  const r = await net.fetch(url, { headers: { 'User-Agent': 'Lumen/' + app.getVersion() + ' (Mac-App)' } });
  if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
}
async function wxRefresh(force) {
  const w = wxLoad();
  if (!w.ort) return w;
  if (!force && w.daten && Date.now() - w.t < 30 * 60000) return w;
  try {
    const lat = (+w.ort.lat).toFixed(2), lon = (+w.ort.lon).toFixed(2); // Datenschutz: nur auf etwa 1 km genau an den Wetterdienst
    const d = await wxJson(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=7`);
    w.daten = d; w.t = Date.now(); wxSave();
  } catch (e) { w.fehler = String(e.message || e); }
  return w;
}
function wxShort() {
  const w = wxLoad(), c = w.daten && w.daten.current;
  if (!w.ort) return { ort: null };
  if (!c) return { ort: w.ort.name };
  const k = WX_CODES[c.weather_code] || ['', '🌡️'];
  return { ort: w.ort.name, temp: Math.round(c.temperature_2m), text: k[0], icon: c.is_day === 0 && c.weather_code <= 1 ? '🌙' : k[1] };
}
ipcMain.handle('wetter', async (e, cmd, arg) => {
  const u = e.sender.getURL() || '';
  if (!/^lumen:\/\/app\/(wetter|start)/.test(u)) return null;
  const w = wxLoad();
  if (cmd === 'kurz') { wxRefresh().then(() => {}); return wxShort(); }
  if (cmd === 'open') { openPage('wetter'); return true; }
  if (!u.startsWith('lumen://app/wetter')) return null;
  if (cmd === 'get') { await wxRefresh(); return { ort: w.ort || null, daten: w.daten || null, t: w.t || 0, codes: WX_CODES }; }
  if (cmd === 'suche' && typeof arg === 'string' && arg.trim()) {
    try { const r = await wxJson('https://geocoding-api.open-meteo.com/v1/search?count=6&language=de&name=' + encodeURIComponent(arg.trim().slice(0, 80)));
      return (r.results || []).map(x => ({ name: x.name, region: [x.admin1, x.country].filter(Boolean).join(', '), lat: x.latitude, lon: x.longitude })); } catch { return []; }
  }
  if (cmd === 'setOrt' && arg && isFinite(arg.lat) && isFinite(arg.lon)) {
    let name = String(arg.name || '').slice(0, 80);
    if (!name) { // Ortsname aus der Position (OpenStreetMap)
      try { const r = await wxJson(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&accept-language=de&lat=${(+arg.lat).toFixed(2)}&lon=${(+arg.lon).toFixed(2)}`);
        const a = r.address || {}; name = a.city || a.town || a.village || a.municipality || a.county || 'Mein Standort'; } catch { name = 'Mein Standort'; }
    }
    w.ort = { name, lat: Math.round(+arg.lat * 1000) / 1000, lon: Math.round(+arg.lon * 1000) / 1000, auto: !!arg.auto };
    w.daten = null; w.t = 0; await wxRefresh(true); wxSave();
    return { ort: w.ort, daten: w.daten, t: w.t, codes: WX_CODES };
  }
  return null;
});

// ---------- Karte (OpenStreetMap: Suche Nominatim, Routen FOSSGIS-OSRM, ÖV transport.opendata.ch; ohne Konto) ----------
let kaFile = null, ka = null;
const kaLoad = () => { if (ka) return ka; kaFile = path.join(app.getPath('userData'), 'karte.json'); try { ka = sicher.lesenStreng(kaFile); } catch { ka = {}; } return ka; };
const kaSave = () => { try { sicher.schreiben(kaFile, JSON.stringify(ka)); } catch {} };
const KA_MODE = { fuss: 'routed-foot', velo: 'routed-bike', auto: 'routed-car' };
const KA_BAD = /\b(sex|erotik|erotic|bordell|brothel|laufhaus|nachtclub|night ?club|strip|swinger|escort|cabaret|kontaktbar|sauna ?club|fkk|adult|love ?hotel|porn)/i;
const KA_BAD_TYP = ['brothel', 'stripclub', 'swingerclub', 'erotic', 'love_hotel', 'nightclub'];
const kaBad = x => KA_BAD.test((x.display_name || '') + ' ' + (x.name || '')) || KA_BAD_TYP.includes(x.type) || textfilter.bad(x.display_name || '', true);
const kaOk = x => x && isFinite(x.lat) && isFinite(x.lon) && Math.abs(x.lat) <= 90 && Math.abs(x.lon) <= 180;
function kaName(r) {
  const a = r.address || {};
  const name = r.name || a.road || a.pedestrian || r.display_name.split(',')[0];
  const strasse = [a.road || a.pedestrian, a.house_number].filter(Boolean).join(' ');
  const ort = [a.postcode, a.city || a.town || a.village || a.municipality].filter(Boolean).join(' ');
  return { name, adresse: [strasse !== name ? strasse : '', ort, a.country].filter(Boolean).join(', '), art: r.type || r.category || '' };
}
ipcMain.handle('karte', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/karte')) return null;
  const k = kaLoad();
  if (cmd === 'start') { const w = wxLoad(), q = pageQ.karte || ''; pageQ.karte = ''; return { ansicht: k.ansicht || null, ort: w.ort || null, zuletzt: k.zuletzt || [], ebene: k.ebene || 'karte', q }; }
  if (cmd === 'merken' && arg) { if (arg.ansicht && kaOk(arg.ansicht)) k.ansicht = { lat: +arg.ansicht.lat, lon: +arg.ansicht.lon, z: Math.min(19, Math.max(2, +arg.ansicht.z || 12)) }; if (arg.ebene === 'luft' || arg.ebene === 'karte') k.ebene = arg.ebene; kaSave(); return true; }
  if (cmd === 'zuletzt' && arg && kaOk(arg)) { k.zuletzt = [{ name: String(arg.name || '').slice(0, 100), adresse: String(arg.adresse || '').slice(0, 160), lat: +arg.lat, lon: +arg.lon }, ...(k.zuletzt || []).filter(x => x.name !== arg.name)].slice(0, 8); kaSave(); return true; }
  if (cmd === 'vergessen') { k.zuletzt = []; kaSave(); return true; }
  if (cmd === 'suche' && arg && typeof arg.q === 'string' && arg.q.trim()) {
    let u = 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=8&accept-language=de&q=' + encodeURIComponent(arg.q.trim().slice(0, 120));
    if (kaOk(arg.nahe || {})) { const { lat, lon } = arg.nahe; u += `&viewbox=${lon - 0.6},${lat + 0.4},${lon + 0.6},${lat - 0.4}`; }
    try { const r = await wxJson(u); return r.filter(x => !kaBad(x)).map(x => ({ ...kaName(x), lat: +x.lat, lon: +x.lon, bbox: x.boundingbox })); } catch { return { fehler: true }; }
  }
  if (cmd === 'wo' && kaOk(arg || {})) {
    try { const r = await wxJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=de&lat=${(+arg.lat).toFixed(5)}&lon=${(+arg.lon).toFixed(5)}`);
      if (kaBad(r)) return { name: 'Gewählter Ort', adresse: '', lat: +arg.lat, lon: +arg.lon };
      return { ...kaName(r), lat: +arg.lat, lon: +arg.lon }; } catch { return { name: 'Gewählter Ort', adresse: '', lat: +arg.lat, lon: +arg.lon }; }
  }
  if (cmd === 'route' && arg && KA_MODE[arg.art] && kaOk(arg.von || {}) && kaOk(arg.nach || {})) {
    const { von, nach } = arg;
    try { const r = await wxJson(`https://routing.openstreetmap.de/${KA_MODE[arg.art]}/route/v1/driving/${(+von.lon).toFixed(6)},${(+von.lat).toFixed(6)};${(+nach.lon).toFixed(6)},${(+nach.lat).toFixed(6)}?overview=full&geometries=geojson&steps=true&alternatives=false`);
      const rt = r.routes && r.routes[0]; if (!rt) return { fehler: 'Keine Route gefunden.' };
      const schritte = rt.legs[0].steps.map(st => ({ typ: st.maneuver.type, richtung: st.maneuver.modifier || '', name: st.name || '', ref: st.ref || '', m: Math.round(st.distance), s: Math.round(st.duration), exit: st.maneuver.exit || 0, ort: [st.maneuver.location[1], st.maneuver.location[0]] }));
      return { m: Math.round(rt.distance), s: Math.round(rt.duration), linie: rt.geometry.coordinates.map(([x, y]) => [y, x]), schritte };
    } catch { return { fehler: 'Die Route konnte nicht berechnet werden. Bist du mit dem Internet verbunden?' }; }
  }
  if (cmd === 'oev' && arg && kaOk(arg.von || {}) && kaOk(arg.nach || {})) {
    const station = async p => { const r = await wxJson(`https://transport.opendata.ch/v1/locations?type=station&x=${(+p.lat).toFixed(5)}&y=${(+p.lon).toFixed(5)}`); const st = (r.stations || []).find(x => x.id); return st ? { id: st.id, name: st.name } : null; };
    try {
      const [a, b] = await Promise.all([station(arg.von), station(arg.nach)]);
      if (!a || !b) return { fehler: 'Für diese Orte gibt es keine Haltestelle. Der ÖV-Fahrplan gilt für die Schweiz.' };
      let u = `https://transport.opendata.ch/v1/connections?limit=5&from=${encodeURIComponent(a.id)}&to=${encodeURIComponent(b.id)}`;
      if (/^\d{4}-\d\d-\d\d$/.test(arg.datum || '')) u += '&date=' + arg.datum;
      if (/^\d\d:\d\d$/.test(arg.zeit || '')) u += '&time=' + arg.zeit + (arg.ankunft ? '&isArrivalTime=1' : '');
      const r = await wxJson(u);
      const tt = s => s ? s.slice(11, 16) : '';
      return { von: a.name, nach: b.name, verbindungen: (r.connections || []).map(c => ({ ab: tt(c.from.departure), an: tt(c.to.arrival), dauer: c.duration, umst: c.transfers, gleis: c.from.platform || '',
        teile: (c.sections || []).map(x => x.journey ? { linie: [x.journey.category, x.journey.number].filter(Boolean).join(' ').trim() || x.journey.name, richtung: x.journey.to, von: x.departure.station.name, ab: tt(x.departure.departure), gleis: x.departure.platform || '', nach: x.arrival.station.name, an: tt(x.arrival.arrival) } : { fuss: true, min: x.walk && x.walk.duration ? Math.round(x.walk.duration / 60) : null, nach: x.arrival.station.name }) })) };
    } catch { return { fehler: 'Der Fahrplan ist gerade nicht erreichbar.' }; }
  }
  return null;
});
// ---------- Wecker (läuft im Hintergrund weiter; Lernzeit kann Ablenkungen sperren) ----------
let tmFile = null, tm = null, timerFokus = null, tmT = null;
const tmLoad = () => { if (tm) return tm; tmFile = path.join(app.getPath('userData'), 'timer.json'); try { tm = sicher.lesenStreng(tmFile); } catch { tm = {}; } tm.wecker ||= []; return tm; };
const tmSave = () => { try { sicher.schreiben(tmFile, JSON.stringify(tm)); } catch {} };
const tmSend = () => { try { if (win && !win.isDestroyed()) win.webContents.send('timer', tmStand()); } catch {} for (const w of Object.values(pageWins)) { try { if (w && w.webContents && !w.webContents.isDestroyed()) w.webContents.send('timer', tmStand()); } catch {} } };
function tmStand() { const t = tmLoad(); return { laeuft: t.laeuft || null, wecker: t.wecker, timerTon: t.timerTon || 'dreiklang', jetzt: Date.now() }; }
// Hörbarer Ton, wenn die Zeit um ist (Wunsch 19.12.): spielt die Leiste oben, egal welcher Tab offen ist; dazu die Mac-Mitteilung
// ton: gewählter Klang (ui/klaenge.js); ohne Wahl der des Timers bzw. der sanfte Dreiklang
function tmKlang(art, ton) {
  const d = { art, ton: ton || tmLoad().timerTon || 'dreiklang' };
  try {
    if (win && !win.isDestroyed()) return win.webContents.send('timerKlang', d);
    // Fenster zu (roter Punkt), Lumen läuft im Hintergrund: für Wecker und Ende das Fenster wieder öffnen, damit es klingelt, bis man ausschaltet
    if ((art === 'ende' || art === 'wecker') && app.isReady()) {
      createWindow();
      win.webContents.once('did-finish-load', () => setTimeout(() => { try { if (win && !win.isDestroyed()) win.webContents.send('timerKlang', d); } catch {} }, 1500));
    }
  } catch {}
}
// Nächster eingeschalteter Wecker innerhalb von 24 Stunden (für die Frage beim Beenden)
function naechsterWecker() {
  const t = tmLoad(), jetzt = new Date();
  let best = null;
  for (const w of t.wecker || []) {
    if (!w.an || !/^\d\d:\d\d$/.test(w.zeit || '')) continue;
    for (const plus of [0, 1]) {
      const d = new Date(jetzt); d.setDate(d.getDate() + plus); d.setHours(+w.zeit.slice(0, 2), +w.zeit.slice(3), 0, 0);
      if (d <= jetzt || d - jetzt > 24 * 3600000) continue;
      if (w.tage && w.tage.length && !w.tage.includes(d.getDay())) continue;
      if (!best || d < best.d) best = { d, w };
    }
  }
  return best;
}
function tmNote(title, body) { if (Notification.isSupported()) { const n = new Notification({ title, body, sound: 'Glass' }); n.on('click', () => { tmKlang('stopp'); openPage('timer'); }); n.show(); } }
function tmPhase(l) {
  const min = l.phase === 'pause' ? l.pause : l.arbeit;
  l.start = Date.now(); l.ende = l.start + min * 60000;
  timerFokus = l.sperre && l.phase === 'arbeit' ? { id: 'timer-' + l.start, titel: l.titel, art: 'ablenkung', erlaubt: [], suche: true, von: new Date(l.start).toTimeString().slice(0, 5), bis: new Date(l.ende).toTimeString().slice(0, 5), an: true, tage: [] } : null;
  clearTimeout(tmT); tmT = setTimeout(tmCheck, Math.max(500, l.ende - Date.now() + 200));
}
function tmCheck() {
  const t = tmLoad(), l = t.laeuft;
  if (!l || Date.now() < l.ende) { if (l) { clearTimeout(tmT); tmT = setTimeout(tmCheck, l.ende - Date.now() + 200); } return; }
  timerFokus = null;
  if (l.pause && l.phase === 'arbeit' && l.runde < l.runden) { l.phase = 'pause'; tmKlang('kurz'); tmNote('Pause', `${l.titel}: ${l.pause} Minuten Pause. Steh auf, trink etwas, schau aus dem Fenster.`); tmPhase(l); }
  else if (l.pause && l.phase === 'pause') { l.phase = 'arbeit'; l.runde++; tmKlang('kurz'); tmNote(l.titel, `Runde ${l.runde} von ${l.runden} beginnt.`); tmPhase(l); }
  else { tmKlang('ende'); tmNote(l.titel + ': Zeit ist um', l.runden > 1 ? `Alle ${l.runden} Runden geschafft. Gut gemacht!` : 'Gut gemacht!'); t.laeuft = null; if (l.sperre) diaryLog(x => { (x.lernzeit ||= []).push({ zeit: new Date().toTimeString().slice(0, 5), min: l.arbeit * l.runden, titel: l.titel }); }); }
  tmSave(); tmSend();
}
let weckerZuletzt = '';
function weckerTick() {
  const t = tmLoad(), now = new Date(), hm = now.toTimeString().slice(0, 5), key = now.toDateString() + hm;
  if (weckerZuletzt === key) return;
  for (const w of t.wecker) if (w.an && w.zeit === hm && (!w.tage.length || w.tage.includes(now.getDay()))) { weckerZuletzt = key; tmKlang('wecker', w.ton); tmNote('⏰ ' + (w.titel || asT('Dein Wecker')), `Es ist ${hm} Uhr.`); if (!w.tage.length) { w.an = false; tmSave(); tmSend(); } }
}
ipcMain.handle('timer', (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/timer')) return null;
  const t = tmLoad();
  if (cmd === 'stand') return tmStand();
  if (cmd === 'start' && arg && +arg.arbeit > 0) {
    const l = { titel: String(arg.titel || asT('Wecker')).slice(0, 60), arbeit: Math.min(600, +arg.arbeit), pause: Math.min(120, Math.max(0, +arg.pause || 0)), runden: Math.min(12, Math.max(1, +arg.runden || 1)), runde: 1, phase: 'arbeit', sperre: !!arg.sperre };
    t.laeuft = l; tmPhase(l); tmSave(); tmSend(); return tmStand();
  }
  if (cmd === 'stopp') { // eine Lernzeit mit Sperre lässt sich erst nach einer Bedenkzeit beenden (wie bei Fokuszeiten): die Seite wartet 30 s
    const l = t.laeuft; t.laeuft = null; timerFokus = null; clearTimeout(tmT);
    if (l && l.sperre && l.phase === 'arbeit') diaryLog(x => { (x.lernzeit ||= []).push({ zeit: new Date().toTimeString().slice(0, 5), min: Math.round((Date.now() - l.start) / 60000), titel: l.titel, frueher: true }); });
    tmSave(); tmSend(); return tmStand();
  }
  if (cmd === 'plus' && t.laeuft) { t.laeuft.ende += 5 * 60000; tmPhase2(); tmSave(); tmSend(); return tmStand(); }
  if (cmd === 'wecker' && Array.isArray(arg)) {
    t.wecker = arg.slice(0, 20).map(w => ({ id: String(w.id || Date.now() + Math.random()), zeit: /^\d\d:\d\d$/.test(w.zeit) ? w.zeit : '07:00', titel: String(w.titel || '').slice(0, 60), tage: (Array.isArray(w.tage) ? w.tage : []).filter(d => Number.isInteger(d) && d >= 0 && d <= 6), an: !!w.an, ton: /^[a-z]{2,20}$/.test(w.ton || '') ? w.ton : 'dreiklang' }));
    tmSave(); return tmStand();
  }
  if (cmd === 'timerTon' && /^[a-z]{2,20}$/.test(arg || '')) { t.timerTon = arg; tmSave(); return tmStand(); }
  return null;
});
function tmPhase2() { const l = tmLoad().laeuft; if (!l) return; if (timerFokus) timerFokus.bis = new Date(l.ende).toTimeString().slice(0, 5); clearTimeout(tmT); tmT = setTimeout(tmCheck, l.ende - Date.now() + 200); }

// ---------- Aufgaben und Erinnerungen ----------
let agFile = null, ag = null;
const aufgabenLib = require('./lib/aufgaben');
const agLoad = () => { if (ag) return ag; agFile = path.join(app.getPath('userData'), 'aufgaben.json'); try { ag = sicher.lesenStreng(agFile); } catch { ag = {}; } ag.liste ||= []; return ag; };
const agSave = () => { try { sicher.schreiben(agFile, JSON.stringify(ag)); } catch {} };
function agClean(x) {
  if (!x || typeof x.t !== 'string' || !x.t.trim()) return null;
  return { id: String(x.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), t: x.t.trim().slice(0, 200), notiz: String(x.notiz || '').slice(0, 1000),
    datum: /^\d{4}-\d\d-\d\d$/.test(x.datum || '') ? x.datum : '', zeit: /^\d\d:\d\d$/.test(x.zeit || '') ? x.zeit : '',
    wdh: ['taeglich', 'woechentlich', 'monatlich'].includes(x.wdh) ? x.wdh : '', erledigt: !!x.erledigt, erledigtAm: x.erledigtAm || 0, erinnert: x.erinnert || '', ...(x.monatstag ? { monatstag: +x.monatstag || 0 } : {}) };
}
const agNext = (x, heute = todayStr()) => aufgabenLib.naechstes(x, heute);
function agHeute() { const h = todayStr(); return agLoad().liste.filter(x => x.datum && x.datum <= h && (!x.erledigt || (x.erledigtAm && todayStr(new Date(x.erledigtAm)) === h))); }
function agTick() {
  const a = agLoad(), now = new Date(), h = todayStr(now), hm = now.toTimeString().slice(0, 5); let ch = false;
  for (const x of a.liste) if (!x.erledigt && x.datum && x.zeit && (x.datum < h || (x.datum === h && x.zeit <= hm)) && x.erinnert !== x.datum + x.zeit) {
    x.erinnert = x.datum + x.zeit; ch = true;
    mtZeigen('aufgaben', { title: 'Erinnerung', body: x.t, sound: 'Glass' }, () => openPage('aufgaben'));
  }
  if (ch) agSave();
}
ipcMain.handle('aufgaben', (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/aufgaben')) return null;
  const a = agLoad();
  if (cmd === 'liste') { const x = diaryLoad().days[todayStr()] || {}; return { liste: a.liste, tagebuch: (x.tasks || []).flat().filter(t => t && t.t).map(t => ({ t: t.t, d: !!t.d })) }; }
  if (cmd === 'speichern') { const x = agClean(arg); if (!x) return false; const i = a.liste.findIndex(y => y.id === x.id); const mt = aufgabenLib.monatstag(x, a.liste[i]); if (mt) x.monatstag = mt; else delete x.monatstag; if (i >= 0) { if (a.liste[i].datum + a.liste[i].zeit !== x.datum + x.zeit) x.erinnert = ''; a.liste[i] = x; } else a.liste.push(x); agSave(); return a.liste; }
  if (cmd === 'erledigt' && arg) { const x = a.liste.find(y => y.id === arg.id); if (!x) return false;
    if (arg.an && x.wdh && x.datum) { x.datum = agNext(x); x.erinnert = ''; x.erledigtAm = Date.now(); } else { x.erledigt = !!arg.an; x.erledigtAm = arg.an ? Date.now() : 0; }
    agSave(); return a.liste; }
  if (cmd === 'loeschen') { a.liste = a.liste.filter(y => y.id !== arg); agSave(); return a.liste; }
  if (cmd === 'aufraeumen') { a.liste = a.liste.filter(y => !y.erledigt); agSave(); return a.liste; }
  if (cmd === 'tagebuch') { openDiary(); return true; }
  return null;
});
// ---------- Notizen (1.79): Ordner, Anheften, Checklisten, Bilder; alles lokal in notizen.json ----------
let nzFile = null, nz = null, nzT = null;
const NZ_FARBEN = ['#c9973a', '#6f8fb8', '#8aa67a', '#b8796f', '#9a86b8', '#6fa3a0', '#c27a9a', '#8a8a8a'];
const nzId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const nzLoad = () => {
  if (nz) return nz; nzFile = path.join(app.getPath('userData'), 'notizen.json');
  try { nz = sicher.lesenStreng(nzFile); } catch { nz = {}; }
  if (!Array.isArray(nz.ordner)) nz.ordner = [{ id: 'persoenlich', name: 'Persönlich', farbe: NZ_FARBEN[0] }, { id: 'ideen', name: 'Ideen', farbe: NZ_FARBEN[3] }];
  if (!Array.isArray(nz.notizen)) nz.notizen = [];
  const grenze = Date.now() - 30 * 864e5; nz.notizen = nz.notizen.filter(n => !n.geloescht || n.geloescht > grenze); // Papierkorb leert sich nach 30 Tagen
  return nz;
};
const nzSave = (sofort) => { clearTimeout(nzT); const w = () => { try { sicher.schreiben(nzFile, JSON.stringify(nz), 0o600); } catch {} }; if (sofort) w(); else nzT = setTimeout(w, 400); };
// Nur harmlose Formatierung bleibt erhalten (kein Skript, keine fremden Bilder)
function nzHtml(h) {
  h = String(h || '').slice(0, 8e6);
  h = h.replace(/<(script|style|iframe|object|embed|link|meta|svg|math|form|input|button|textarea|select|video|audio|source)\b[\s\S]*?(<\/\1\s*>|$)/gi, '');
  h = h.replace(/<\/?(?!\/?(?:p|div|br|b|strong|i|em|u|s|mark|h2|h3|ul|ol|li|blockquote|a|img|span)\b)[a-z][^>]*>/gi, '');
  return h.replace(/<([a-z0-9]+)\b([^>]*)>/gi, (m, tag, attrs) => {
    tag = tag.toLowerCase(); let out = '';
    const at = n => { const r = new RegExp('\\s' + n + '\\s*=\\s*("([^"]*)"|\'([^\']*)\')', 'i').exec(attrs); return r ? (r[2] ?? r[3]) : null; };
    if (tag === 'a') { const u = at('href'); if (u && /^(https?:|mailto:)/i.test(u.trim())) out = ` href="${u.trim().replace(/"/g, '%22')}"`; }
    if (tag === 'img') { const u = at('src'); if (!u || !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(u) || !nzBilder.has(nzBildHash(u))) return ''; out = ` src="${u}"`; }
    if (tag === 'ul' && /\bck\b/.test(at('class') || '')) out = ' class="ck"';
    if (tag === 'li') { const c = at('data-c'); if (c === '1' || c === '0') out = ` data-c="${c}"`; }
    return `<${tag}${out}>`;
  });
}
// Bilder kommen nur in eine Notiz, wenn der Bildfilter sie geprüft hat (Fingerabdruck merken)
const nzBilder = new Set();
const nzBildHash = u => require('crypto').createHash('sha256').update(u).digest('hex');
function nzText(h) { return String(h || '').replace(/<(br|\/p|\/div|\/li|\/h2|\/h3|\/blockquote)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim(); }
function nzListe() { const a = nzLoad(); for (const n of a.notizen) for (const m of (n.html || '').matchAll(/src="(data:image[^"]+)"/g)) nzBilder.add(nzBildHash(m[1])); return { ordner: a.ordner, notizen: a.notizen, farben: NZ_FARBEN }; }
function nzExportHtml(n) {
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${(n.titel || 'Notiz').replace(/</g, '&lt;')}</title><style>body{font:15px/1.6 -apple-system,Helvetica,sans-serif;color:#26304f;max-width:720px;margin:40px auto;padding:0 24px}h1{font:600 30px Georgia,serif;margin:0 0 18px}h2{font:600 22px Georgia,serif}h3{font:600 18px Georgia,serif}blockquote{border-left:3px solid #a8781f;margin:12px 0;padding:4px 14px;background:#fff3d6;font-style:italic}mark{background:#f6dd8f}img{max-width:100%;border-radius:8px}ul.ck{list-style:none;padding-left:4px}ul.ck li:before{content:'☐  '}ul.ck li[data-c="1"]:before{content:'☑  '}ul.ck li[data-c="1"]{text-decoration:line-through;color:#857a6a}</style></head><body><h1>${(n.titel || 'Ohne Titel').replace(/</g, '&lt;')}</h1>${nzHtml(n.html)}</body></html>`;
}
ipcMain.handle('notizen', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/notizen')) return null;
  const a = nzLoad();
  if (cmd === 'liste') return nzListe();
  if (cmd === 'speichern' && arg) {
    let n = a.notizen.find(x => x.id === arg.id);
    if (!n) { n = { id: nzId(), erstellt: Date.now() }; a.notizen.push(n); }
    if ('titel' in arg) n.titel = String(arg.titel || '').replace(/[\r\n]+/g, ' ').slice(0, 200);
    if ('html' in arg) n.html = nzHtml(arg.html);
    if ('ordner' in arg) n.ordner = a.ordner.some(o => o.id === arg.ordner) ? arg.ordner : '';
    if ('pin' in arg) n.pin = !!arg.pin;
    if ('geloescht' in arg) n.geloescht = arg.geloescht ? Date.now() : 0;
    if ('titel' in arg || 'html' in arg) n.geaendert = Date.now(); else n.geaendert ||= Date.now();
    nzSave(); return n;
  }
  if (cmd === 'endgueltig') { a.notizen = a.notizen.filter(x => x.id !== arg); nzSave(true); return true; }
  if (cmd === 'papierkorbLeeren') { a.notizen = a.notizen.filter(x => !x.geloescht); nzSave(true); return true; }
  if (cmd === 'ordner' && arg) {
    const name = String(arg.name || '').trim().slice(0, 40);
    let o = a.ordner.find(x => x.id === arg.id);
    if (arg.weg && o) { a.ordner = a.ordner.filter(x => x !== o); for (const n of a.notizen) if (n.ordner === o.id) n.ordner = ''; }
    else if (o) { if (name) o.name = name; if (NZ_FARBEN.includes(arg.farbe)) o.farbe = arg.farbe; }
    else if (name && a.ordner.length < 40) { o = { id: nzId(), name, farbe: NZ_FARBEN.includes(arg.farbe) ? arg.farbe : NZ_FARBEN[a.ordner.length % NZ_FARBEN.length] }; a.ordner.push(o); }
    nzSave(); return nzListe();
  }
  if (cmd === 'bild' && typeof arg === 'string') {
    const m = /^data:(image\/(png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(arg);
    if (!m || arg.length > 6e6) return { ok: false, error: 'Dieses Bild ist zu gross.' };
    if (s.enabled !== false && s.imageFilter !== false) {
      try { const r = await classifyBytes(Buffer.from(m[3], 'base64'), m[1]); if (!r.ok || verdictOf(r.scores) === 'bad') return { ok: false, error: 'Lumen hat dieses Bild nicht eingefügt.' }; }
      catch { return { ok: false, error: 'Das Bild liess sich nicht prüfen.' }; }
    }
    nzBilder.add(nzBildHash(arg)); return { ok: true };
  }
  if (cmd === 'link' && typeof arg === 'string' && /^https?:\/\//i.test(arg)) { if (!locked && Date.now() >= sosUntil()) { closeInner(); newTab(arg); } return true; }
  if (cmd === 'export' && arg) {
    const n = a.notizen.find(x => x.id === arg.id); if (!n) return false;
    const w = BrowserWindow.fromWebContents(e.sender) || win, pdf = arg.art === 'pdf';
    const name = (n.titel || 'Notiz').replace(/[\/\\:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'Notiz';
    const r = await dialog.showSaveDialog(w, { title: pdf ? 'Als PDF sichern' : 'Als Text sichern', defaultPath: path.join(app.getPath('documents'), name + (pdf ? '.pdf' : '.txt')), filters: [pdf ? { name: 'PDF', extensions: ['pdf'] } : { name: 'Text', extensions: ['txt'] }] });
    if (r.canceled || !r.filePath) return false;
    try {
      if (!pdf) { fs.writeFileSync(r.filePath, (n.titel ? n.titel + '\n\n' : '') + nzText(n.html.replace(/<li data-c="1">/g, '<li>☑ ').replace(/<li data-c="0">/g, '<li>☐ ').replace(/<li>/g, '<li>• '))); return true; }
      const pw = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true } });
      await pw.loadURL('data:text/html;charset=utf-8;base64,' + Buffer.from(nzExportHtml(n)).toString('base64'));
      fs.writeFileSync(r.filePath, await pw.webContents.printToPDF({ pageSize: 'A4', margins: { marginType: 'default' } })); pw.destroy(); return true;
    } catch { return false; }
  }
  return null;
});
// ---------- Haushaltsbuch (1.91): Einnahmen, Ausgaben, Budgets, Sparziele; verschlüsselt in haushalt.json ----------
const hbLib = require('./lib/haushalt');
let hbFile = null, hb = null, hbVerschl = false, hbFehler = false, hbT = null, hbImport = null;
const hbLoad = () => {
  if (hb) return hb; hbFile = path.join(app.getPath('userData'), 'haushalt.json');
  const r = tagebuchDatei.lesen(hbFile, safeStorage);
  hbVerschl = r.verschluesselt; hbFehler = r.fehler; // Datei verschlüsselt, aber nicht lesbar: nie überschreiben
  hb = hbLib.bereinigen(r.daten);
  if (r.daten && !r.verschluesselt && tagebuchDatei.verfuegbar(safeStorage)) hbSave(true);
  return hb;
};
const hbSave = (sofort) => {
  clearTimeout(hbT); if (hbFehler) return;
  const w = () => { try { hbVerschl = tagebuchDatei.schreiben(hbFile, hb, safeStorage, hbVerschl) || hbVerschl; } catch (err) { console.error('Haushaltsbuch', err.message); } if (typeof abBald === 'function') abBald(); };
  if (sofort) w(); else hbT = setTimeout(w, 300);
};
const hbKatIds = () => new Set(hb.kategorien.map(k => k.id));
function hbAnsicht(ym) {
  const a = hbLoad(); if (!/^\d{4}-\d{2}$/.test(ym || '')) ym = hbLib.tagKey(new Date()).slice(0, 7);
  const fmt = c => (c / 100).toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return { daten: a, ym, heute: hbLib.tagKey(new Date()), monat: hbLib.monat(a, ym), jahr: hbLib.jahr(a, ym.slice(0, 4)), hinweise: hbLib.hinweise(a, ym, undefined, fmt, typeof i18n === 'undefined' ? undefined : i18n.locale()),
    ziele: hbLib.zielStand(a), feste: hbLib.festeKosten(a), fehler: hbFehler, farben: hbLib.FARBEN, symbole: hbLib.SYMBOLE };
}
ipcMain.handle('haushalt', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/haushalt')) return null;
  const a = hbLoad();
  if (hbFehler && cmd !== 'ansicht') return { fehler: 'Das Haushaltsbuch liess sich nicht entschlüsseln. Lumen ändert nichts daran.' };
  const ym = arg && arg.ym;
  if (cmd === 'ansicht') { if (!hbFehler && hbLib.faelligeBuchen(a)) hbSave(); return hbAnsicht(ym); }
  if (cmd === 'rechnen') return hbLib.rechnen(arg);
  if (cmd === 'vorschlag') return hbLib.vorschlag(a, arg && arg.text, arg && arg.art);
  if (cmd === 'buchen' && arg && arg.b) {
    const alt = arg.b.id ? a.buchungen.find(x => x.id === arg.b.id) : null;
    const x = hbLib.buchungSauber({ ...(alt || {}), ...arg.b, id: alt ? alt.id : hbLib.id() }, hbKatIds(), new Set(a.ziele.map(z => z.id)));
    if (!x) return { fehler: 'Bitte einen Betrag und ein gültiges Datum angeben.' };
    if (alt) Object.keys(alt).forEach(k => delete alt[k]), Object.assign(alt, x); else a.buchungen.push(x);
    if (x.text && x.kat !== hbLib.SPAREN && !arg.nichtLernen) hbLib.lernen(a, x.text, x.kat);
    if (arg.wiederholen && hbLib.RHYTHMEN.includes(arg.wiederholen) && !x.wdh) {
      const w = hbLib.wiederkehrendSauber({ text: x.text, betrag: x.betrag, art: x.art, kat: x.kat, rhythmus: arg.wiederholen, start: x.datum, letzte: x.datum, zahlart: x.zahlart }, hbKatIds());
      if (w) { a.wiederkehrend.push(w); x.wdh = w.id; }
    }
    hbSave(); return hbAnsicht(ym);
  }
  if (cmd === 'loeschen') { a.buchungen = a.buchungen.filter(x => x.id !== arg.id); hbSave(); return hbAnsicht(ym); }
  if (cmd === 'kategorie' && arg && arg.k) {
    const k = arg.k, alt = a.kategorien.find(x => x.id === k.id);
    if (k.weg && alt) {
      if (['uebriges', 'uebriges_ein', hbLib.SPAREN].includes(alt.id)) return { fehler: 'Diese Kategorie braucht Lumen.' };
      const ziel = alt.art === 'ein' ? 'uebriges_ein' : 'uebriges';
      for (const b of a.buchungen) if (b.kat === alt.id) b.kat = ziel;
      for (const w of a.wiederkehrend) if (w.kat === alt.id) w.kat = ziel;
      a.kategorien = a.kategorien.filter(x => x !== alt);
    } else {
      const neu = { ...(alt || { id: hbLib.id(), art: k.art === 'ein' ? 'ein' : 'aus' }), ...(k.name != null ? { name: k.name } : {}), ...(k.sym ? { sym: k.sym } : {}), ...(k.farbe ? { farbe: k.farbe } : {}), ...(k.budget != null ? { budget: k.budget } : {}) };
      const sauber = hbLib.bereinigen({ ...a, kategorien: [...a.kategorien.filter(x => x !== alt), neu] }).kategorien.find(x => x.id === neu.id);
      if (alt) Object.assign(alt, sauber); else if (sauber && a.kategorien.length < 80) a.kategorien.push(sauber);
    }
    hbSave(); return hbAnsicht(ym);
  }
  if (cmd === 'wiederkehrend' && arg && arg.w) {
    const alt = a.wiederkehrend.find(x => x.id === arg.w.id);
    if (arg.w.weg) { a.wiederkehrend = a.wiederkehrend.filter(x => x !== alt); for (const b of a.buchungen) if (b.wdh === arg.w.id) delete b.wdh; }
    else {
      const heute = hbLib.tagKey(new Date());
      const w = hbLib.wiederkehrendSauber({ ...(alt || {}), ...arg.w, id: alt ? alt.id : hbLib.id(), letzte: alt ? alt.letzte : '' }, hbKatIds());
      if (!w) return { fehler: 'Bitte Betrag und Startdatum angeben.' };
      if (!alt && w.start <= heute && arg.w.nurKuenftig) w.letzte = heute; // bereits Bezahltes nicht doppelt
      if (alt && alt.pause && !w.pause) hbLib.fortsetzen(w, heute); // die Monate der Pause nicht nachbuchen
      if (alt) Object.assign(alt, w); else a.wiederkehrend.push(w);
      hbLib.faelligeBuchen(a);
    }
    hbSave(); return hbAnsicht(ym);
  }
  if (cmd === 'ziel' && arg && arg.z) {
    const alt = a.ziele.find(x => x.id === arg.z.id);
    if (arg.z.weg) { a.ziele = a.ziele.filter(x => x !== alt); for (const b of a.buchungen) if (b.ziel === arg.z.id) delete b.ziel; }
    else { const z = hbLib.bereinigen({ ...a, ziele: [{ ...(alt || {}), ...arg.z, id: alt ? alt.id : hbLib.id() }] }).ziele[0]; if (alt) Object.assign(alt, z); else if (a.ziele.length < 30) a.ziele.push(z); }
    hbSave(); return hbAnsicht(ym);
  }
  if (cmd === 'einzahlen' && arg) {
    const z = a.ziele.find(x => x.id === arg.ziel), betrag = Math.round(+arg.betrag);
    if (!z || !(betrag > 0)) return { fehler: 'Bitte einen Betrag angeben.' };
    a.buchungen.push({ id: hbLib.id(), datum: hbLib.tagKey(new Date()), betrag, art: arg.entnehmen ? 'ein' : 'aus', text: (arg.entnehmen ? 'Entnommen: ' : 'Gespart: ') + z.name, kat: hbLib.SPAREN, ziel: z.id });
    const st = hbLib.zielStand(a).find(x => x.id === z.id); if (z.ziel && st.stand >= z.ziel && !z.erreicht) z.erreicht = Date.now(); else if (st.stand < z.ziel) z.erreicht = 0;
    hbSave(); return hbAnsicht(ym);
  }
  if (cmd === 'einstellung' && arg) {
    if (hbLib.WAEHRUNGEN.includes(arg.waehrung)) a.waehrung = arg.waehrung;
    if ('verbergen' in arg) a.verbergen = !!arg.verbergen;
    if ('gesamtBudget' in arg) a.gesamtBudget = Math.max(0, Math.min(1e11, Math.round(+arg.gesamtBudget) || 0));
    hbSave(); return hbAnsicht(ym);
  }
  if (cmd === 'importWaehlen') {
    const w = BrowserWindow.fromWebContents(e.sender) || win;
    const r = await dialog.showOpenDialog(w, { title: 'Kontoauszug als CSV wählen', properties: ['openFile'], filters: [{ name: 'Tabelle (CSV)', extensions: ['csv', 'txt'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    let text; try { const buf = fs.readFileSync(r.filePaths[0]); if (buf.length > 5e6) return { fehler: 'Die Datei ist zu gross.' }; text = buf.toString('utf8'); if (text.includes('\uFFFD')) text = buf.toString('latin1'); } catch { return { fehler: 'Die Datei liess sich nicht lesen.' }; }
    const zeilen = hbLib.csvZerlegen(text), map = hbLib.csvErkennen(zeilen);
    hbImport = { zeilen, name: path.basename(r.filePaths[0]) };
    return { name: hbImport.name, kopf: map.kopf >= 0 ? zeilen[map.kopf] : (zeilen[0] || []).map((_, i) => 'Spalte ' + (i + 1)), beispiel: zeilen.slice(map.kopf + 1, map.kopf + 4), map, vorschau: hbLib.csvVorschau(a, zeilen, map) };
  }
  if (cmd === 'importSpalten' && hbImport && arg && arg.map) {
    const m = arg.map, n = k => Number.isInteger(m[k]) ? m[k] : -1;
    return { vorschau: hbLib.csvVorschau(a, hbImport.zeilen, { kopf: n('kopf'), datum: n('datum'), text: n('text'), betrag: n('betrag'), soll: n('soll'), haben: n('haben') }) };
  }
  if (cmd === 'importUebernehmen' && Array.isArray(arg && arg.liste)) {
    const ids = hbKatIds(); let n = 0;
    for (const r of arg.liste.slice(0, 5000)) { const x = hbLib.buchungSauber({ ...r, id: hbLib.id(), imp: r.imp }, ids); if (x) { a.buchungen.push(x); n++; if (x.text) hbLib.lernen(a, x.text, x.kat); } }
    hbImport = null; hbSave(true); return { ...hbAnsicht(ym), importiert: n };
  }
  if (cmd === 'export' && arg) {
    const w = BrowserWindow.fromWebContents(e.sender) || win;
    const von = /^\d{4}(-\d{2})?$/.test(arg.von || '') ? arg.von : '0000', bis = /^\d{4}(-\d{2})?$/.test(arg.bis || '') ? arg.bis + '-99' : '9999';
    const r = await dialog.showSaveDialog(w, { title: 'Haushaltsbuch als Tabelle sichern', defaultPath: path.join(app.getPath('documents'), 'Haushaltsbuch ' + (arg.name || von).replace(/[\/\\:*?"<>|]+/g, ' ') + '.csv'), filters: [{ name: 'Tabelle (CSV)', extensions: ['csv'] }] });
    if (r.canceled || !r.filePath) return false;
    try { fs.writeFileSync(r.filePath, hbLib.csvExport(a, von, bis), { mode: 0o600 }); return true; } catch { return false; }
  }
  return null;
});
let pageQ = {};
// ---------- Kontakte (1.96): eigenes Adressbuch mit Geburtstagen, verschlüsselt in kontakte.json ----------
// Verknüpfung mit den Apple-Kontakten (lib/kontakte-apple.js), Android/Google über vCard-Dateien. Nichts geht an fremde Dienste.
const ktLib = require('./lib/kontakte'), ktApple = require('./lib/kontakte-apple');
let ktFile = null, kt = null, ktVerschl = false, ktFehler = false, ktT = null, ktLaeuft = null;
const ktLoad = () => {
  if (kt) return kt; ktFile = path.join(app.getPath('userData'), 'kontakte.json');
  const r = tagebuchDatei.lesen(ktFile, safeStorage);
  ktVerschl = r.verschluesselt; ktFehler = r.fehler; // verschlüsselt, aber nicht lesbar: nie überschreiben
  kt = ktLib.bereinigen(r.daten);
  if (r.daten && !r.verschluesselt && tagebuchDatei.verfuegbar(safeStorage)) ktSave(true);
  return kt;
};
const ktSave = (sofort) => {
  clearTimeout(ktT); if (ktFehler) return;
  const w = () => { try { ktVerschl = tagebuchDatei.schreiben(ktFile, kt, safeStorage, ktVerschl) || ktVerschl; } catch (err) { console.error('Kontakte', err.message); } if (typeof abBald === 'function') abBald(); };
  if (sofort) w(); else ktT = setTimeout(w, 300);
};
function ktAnsicht() {
  const a = ktLoad(), { erinnert: _e, ...rest } = a, { stand: _s, ...apple } = a.apple; rest.apple = apple;
  const q = pageQ.kontakte || ''; pageQ.kontakte = '';
  return { daten: rest, bald: ktLib.bald(a, new Date(), 8, 60), fehler: ktFehler, mac: process.platform === 'darwin', laeuft: !!ktLaeuft, oeffne: q, ar: arJetzt() };
}
const ktSenden = () => { for (const w of require('electron').webContents.getAllWebContents()) { if (!w.isDestroyed() && /^lumen:\/\/app\/(kontakte|kalender)/.test(w.getURL() || '')) w.send('kontakte-neu'); } };
// Mit den Apple-Kontakten abgleichen: lesen, zusammenführen, Änderungen aus Lumen zurückschreiben (die Kontakte-App bleibt zu).
// fragen: nur nach einem Klick darf macOS nach der Erlaubnis fragen
function ktAppleAbgleich(fragen) {
  if (ktLaeuft) return ktLaeuft;
  const a = ktLoad(); if (!a.apple.an || ktFehler) return Promise.resolve({ ok: false });
  a.apple.versucht = Date.now();
  const scheitert = r => { a.apple.fehler = r.error; a.apple.fehlversuche = (a.apple.fehlversuche || 0) + 1; ktSave(true); return r; };
  ktLaeuft = (async () => {
    const r = await ktApple.lesen(fragen);
    if (!a.apple.an) return { ok: false }; // inzwischen gelöst
    if (!r.ok) return scheitert(r);
    const stand = ktApple.zeiten(a, r.kontakte), { raus, stat } = ktLib.appleZusammen(a, r.kontakte);
    a.apple.stand = stand; a.apple.fehler = '';
    if (a.apple.modus === 'beide' && stat.nachApple) {
      const geschickt = new Map(raus.neu.concat(raus.aendern).map(k => [k.id, k.geaendert])), w = await ktApple.schreiben(raus);
      if (!w.ok) { a.apple.weg = [...new Set([...a.apple.weg, ...raus.loeschen])]; return scheitert(w); }
      const jetzt = Date.now();
      // Nur was wirklich gespeichert ist, gilt als abgeglichen; der Rest (auch was inzwischen geändert wurde) kommt beim nächsten Mal nochmals dran
      if (a.apple.an) for (const k of raus.neu.concat(raus.aendern)) if (w.ids[k.id]) { k.apple = w.ids[k.id]; k.syncT = k.geaendert === geschickt.get(k.id) ? Math.max(jetzt, k.geaendert) : geschickt.get(k.id); k.appleT = (w.stand[k.apple] || [])[1] || k.appleT || 0; }
      Object.assign(a.apple.stand, w.stand);
      if (w.fehler) a.apple.fehler = w.fehler + ' Änderungen liessen sich nicht in Apple-Kontakte schreiben.';
    }
    if (stat.fehlen) a.apple.fehler = ktLib.appleFehlen(stat.fehlen);
    a.apple.zuletzt = Date.now(); a.apple.fehlversuche = 0; ktSave(true);
    return { ok: true, stat };
  })().finally(() => { ktLaeuft = null; ktSenden(); });
  return ktLaeuft;
}
// Von selbst höchstens alle 30 Minuten; nach Fehlern immer seltener (1, 2, 4 … bis 16 Stunden), nie gleich nochmals
const ktFaellig = (a, minuten) => a.apple.an && !ktLaeuft && Date.now() - Math.max(a.apple.zuletzt, a.apple.versucht || 0) > minuten * 60000 * 2 ** Math.min(5, a.apple.fehlversuche || 0);
function ktTick() {
  if (!kt && !fs.existsSync(path.join(app.getPath('userData'), 'kontakte.json'))) return;
  const a = ktLoad(); if (ktFehler) return;
  if (ktFaellig(a, 30)) ktAppleAbgleich().catch(() => {});
  const f = ktLib.faellig(a); if (!f.length) return; ktSave();
  const beten = a.erin.beten && arJetzt() !== 'ohne';
  for (const x of f.slice(0, 5)) {
    const title = x.art === 't' ? 'Heute hat ' + x.name + ' Geburtstag' : x.tage === 1 ? 'Morgen hat ' + x.name + ' Geburtstag' : 'In ' + x.tage + ' Tagen hat ' + x.name + ' Geburtstag';
    const wird = x.alter ? x.vn + ' wird ' + x.alter + '. ' : '';
    const body = x.art === 't' ? (beten ? (wird ? wird + 'Denk heute im Gebet an ' + x.vn + ' und schreib ein paar Zeilen.' : 'Denk heute im Gebet an ' + x.vn + ' und schreib ein paar Zeilen.') : (wird ? wird + 'Schreib ein paar Zeilen.' : 'Schreib ' + x.vn + ' ein paar Zeilen.')) : wird + 'Vielleicht eine Karte oder ein kleines Geschenk?';
    mtZeigen('geburtstage', { title, body }, () => { if (!locked && !overlay) { pageQ.kontakte = x.id; openPage('kontakte'); } });
  }
}
ipcMain.handle('kontakte', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/kontakte')) return null;
  const a = ktLoad();
  if (ktFehler && cmd !== 'ansicht') return { fehler: 'Die Kontakte liessen sich nicht entschlüsseln. Lumen ändert nichts daran.' };
  if (cmd === 'ansicht') { if (ktFaellig(a, 5)) ktAppleAbgleich().catch(() => {}); return ktAnsicht(); }
  if (cmd === 'speichern' && arg && arg.k) {
    const alt = arg.k.id ? a.kontakte.find(x => x.id === arg.k.id) : null;
    const x = ktLib.kontaktSauber({ ...(alt || {}), ...arg.k, id: alt ? alt.id : undefined, apple: alt && alt.apple, appleT: alt && alt.appleT, syncT: alt && alt.syncT, erstellt: alt ? alt.erstellt : Date.now(), geaendert: Date.now() }, a.gruppen);
    if (!x) return { fehler: 'Bitte mindestens einen Namen oder eine Firma eingeben.' };
    // Alte Apple-Bezeichnungen behalten, wenn die Nummer gleich blieb
    if (alt) for (const f of ['tel', 'mail', 'adr']) for (const y of x[f]) { const z = alt[f].find(o => o.al && (f === 'adr' ? o.strasse === y.strasse : o.w === y.w) && o.a === y.a); if (z) y.al = z.al; else delete y.al; }
    if (alt) Object.keys(alt).forEach(k => delete alt[k]), Object.assign(alt, x); else { if (a.kontakte.length >= 5000) return { fehler: 'Lumen speichert höchstens 5000 Kontakte.' }; a.kontakte.push(x); }
    ktSave(); if (a.apple.an && a.apple.modus === 'beide') setTimeout(() => ktAppleAbgleich().catch(() => {}), 1500);
    return { ...ktAnsicht(), id: x.id };
  }
  if (cmd === 'loeschen' && arg) {
    const k = a.kontakte.find(x => x.id === arg.id); if (!k) return ktAnsicht();
    if (k.apple && a.apple.an && a.apple.modus === 'beide') a.apple.weg.push(k.apple);
    a.kontakte = a.kontakte.filter(x => x !== k); ktSave(true);
    if (k.apple && a.apple.an && a.apple.modus === 'beide') setTimeout(() => ktAppleAbgleich().catch(() => {}), 500);
    return ktAnsicht();
  }
  if (cmd === 'gruppen' && Array.isArray(arg)) {
    const neu = [...new Set(arg.map(g => String(g || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 40)).filter(Boolean))].slice(0, 20);
    for (const k of a.kontakte) if (k.gruppe && !neu.includes(k.gruppe)) k.gruppe = '';
    a.gruppen = neu; ktSave(); return ktAnsicht();
  }
  if (cmd === 'einstellung' && arg) {
    if (arg.erin) { const e2 = arg.erin; if (typeof e2.an === 'boolean') a.erin.an = e2.an; if (ktLib.ERIN_TAGE.includes(e2.tage)) a.erin.tage = e2.tage; if (/^([01]\d|2[0-3]):[0-5]\d$/.test(e2.zeit || '')) a.erin.zeit = e2.zeit; if (typeof e2.amTag === 'boolean') a.erin.amTag = e2.amTag; if (typeof e2.beten === 'boolean') a.erin.beten = e2.beten; }
    if (typeof arg.namenstage === 'boolean') a.namenstage = arg.namenstage;
    ktSave(); ktSenden(); return ktAnsicht();
  }
  if (cmd === 'apple' && arg) {
    if (process.platform !== 'darwin') return { fehler: 'Die Apple-Kontakte gehen nur auf dem Mac.' };
    if (arg.modus === 'holen' || arg.modus === 'beide') a.apple.modus = arg.modus;
    if (typeof arg.an === 'boolean') {
      a.apple.an = arg.an; a.apple.fehler = ''; a.apple.fehlversuche = 0;
      // Verknüpfung lösen: die Kontakte bleiben in Lumen, aber ohne Bezug zu Apple
      if (!arg.an) { for (const k of a.kontakte) { delete k.apple; delete k.appleT; delete k.syncT; } a.apple.zuletzt = 0; a.apple.weg = []; delete a.apple.stand; }
    }
    ktSave(true);
    if (a.apple.an) { const r = await ktAppleAbgleich(true); return { ...ktAnsicht(), ergebnis: r }; }
    return ktAnsicht();
  }
  if (cmd === 'appleJetzt') { const r = await ktAppleAbgleich(true); return { ...ktAnsicht(), ergebnis: r }; }
  if (cmd === 'import') {
    const w = BrowserWindow.fromWebContents(e.sender) || win;
    let datei = null, text = typeof (arg && arg.text) === 'string' && arg.text.length <= 30e6 ? arg.text : null;
    if (!text) { const r = await dialog.showOpenDialog(w, { title: 'Kontakte-Datei (.vcf) wählen', properties: ['openFile'], filters: [{ name: 'Kontakte (vCard)', extensions: ['vcf', 'vcard'] }] }); if (r.canceled || !r.filePaths[0]) return null; datei = r.filePaths[0]; }
    if (!text) try { const buf = fs.readFileSync(datei); if (buf.length > 30e6) return { fehler: 'Die Datei ist zu gross.' }; text = buf.toString('utf8'); if (text.includes('\uFFFD')) text = buf.toString('latin1'); } catch { return { fehler: 'Die Datei liess sich nicht lesen.' }; }
    const liste = ktLib.vcardLesen(text); if (!liste.length) return { fehler: 'In der Datei sind keine Kontakte.' };
    const st = ktLib.hinzufuegen(a, liste); ktSave(true);
    if (a.apple.an && a.apple.modus === 'beide' && st.neu + st.ergaenzt) setTimeout(() => ktAppleAbgleich().catch(() => {}), 1000);
    return { ...ktAnsicht(), importiert: st };
  }
  if (cmd === 'export') {
    const w = BrowserWindow.fromWebContents(e.sender) || win, ids = Array.isArray(arg && arg.ids) ? new Set(arg.ids) : null;
    const liste = a.kontakte.filter(k => !ids || ids.has(k.id)); if (!liste.length) return false;
    const r = await dialog.showSaveDialog(w, { title: 'Kontakte als Datei sichern', defaultPath: path.join(app.getPath('documents'), (liste.length === 1 ? ktLib.name(liste[0]) : 'Kontakte aus Lumen').replace(/[\/\\:*?"<>|]+/g, ' ') + '.vcf'), filters: [{ name: 'Kontakte (vCard)', extensions: ['vcf'] }] });
    if (r.canceled || !r.filePath) return false;
    try { fs.writeFileSync(r.filePath, ktLib.vcardSchreiben(liste), { mode: 0o600 }); return true; } catch { return false; }
  }
  if (cmd === 'mail' && arg && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(arg.adresse || '')) { openPageQ('mail', arg.adresse); return true; }
  if (cmd === 'anrufen' && arg && typeof arg.nummer === 'string') { const n = arg.nummer.replace(/[^\d+]/g, '').slice(0, 30); if (n.length >= 3) shell.openExternal('tel:' + n); return true; }
  if (cmd === 'karte' && arg && typeof arg.adresse === 'string' && arg.adresse.trim()) { openPageQ('karte', arg.adresse.replace(/\s+/g, ' ').trim().slice(0, 160)); return true; }
  if (cmd === 'kalender') { openPage('kalender'); return true; }
  return null;
});
// Für Mail (Adressvorschläge) und Kalender: nur lesen, nur was nötig ist
const ktDa = () => !ktFehler && (kt || fs.existsSync(path.join(app.getPath('userData'), 'kontakte.json')));
function ktKalender(von, bis) { if (!ktDa()) return { geburtstage: [], namenstage: [] }; const a = ktLoad(); if (ktFehler) return { geburtstage: [], namenstage: [] }; return { geburtstage: ktLib.vorkommen(a, von, bis), namenstage: ktLib.namenstagListe(a) }; }
const ktAdressen = () => { if (!ktDa()) return []; const out = []; for (const k of ktLoad().kontakte) for (const m of k.mail) out.push({ n: ktLib.name(k), m: m.w }); return out.slice(0, 10000); };
// ---------- Nachschlagen und Übersetzen ----------
function openPageQ(name, q) { if (locked || overlay) return; pageQ[name] = String(q || '').slice(0, 4000); openPage(name); }
const TX_SPRACHEN = TX_APPLE ? appleTx.SPRACHEN : { de: 'Deutsch', en: 'Englisch', fr: 'Französisch', it: 'Italienisch', es: 'Spanisch', pt: 'Portugiesisch', nl: 'Niederländisch', pl: 'Polnisch', la: 'Latein', hr: 'Kroatisch', uk: 'Ukrainisch' };
const txTitel = () => i18n.t('Lumen übersetzt mit Apple, direkt auf deinem Mac …');
const txMeldung = f => i18n.t(appleTx.MELDUNG[f] || appleTx.MELDUNG.fehler);
async function txStueck(text, ziel, quelle = 'auto') {
  const u = `https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=${quelle}&tl=${ziel}&q=` + encodeURIComponent(text);
  const r = await net.fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  return { text: (j[0] || []).map(x => x[0] || '').join(''), von: j[2] || quelle };
}
async function txListe(texte, ziel) { // viele kurze Texte (Webseite) in Paketen übersetzen, Zeilen bleiben zugeordnet
  const out = new Array(texte.length); let i = 0;
  while (i < texte.length) {
    const pack = []; let len = 0;
    while (i < texte.length && len + texte[i].length < 3500 && pack.length < 80) { pack.push(i); len += texte[i].length + 1; i++; }
    if (!pack.length) { pack.push(i); i++; }
    const r = await txStueck(pack.map(k => texte[k].replace(/\n/g, ' ').slice(0, 3500)).join('\n'), ziel);
    const zeilen = r.text.split('\n');
    pack.forEach((k, n) => { out[k] = zeilen.length === pack.length ? zeilen[n] : null; });
  }
  return out;
}
async function seiteUebersetzen(wc, ziel, still) {
  const SAMMLE = `(() => { const out = [], nodes = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => { const p = n.parentElement; if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|CODE|PRE)$/.test(p.tagName) || p.isContentEditable) return 2; return n.nodeValue.trim().length > 1 ? 1 : 2; } });
    let n; while ((n = w.nextNode()) && nodes.length < 2500) { nodes.push(n); out.push(n.nodeValue.trim()); } window.__lumenTx = nodes; return out; })()`;
  try {
    const texte = await wc.executeJavaScript(SAMMLE);
    if (!texte.length) return;
    const url = wc.getURL();
    let tr;
    if (TX_APPLE) {
      wc.__lumenTxUrl = url; // nicht zweimal (automatisch) übersetzen
      const r = await appleTx.uebersetzen(texte, 'auto', ziel, txTitel());
      if (r.fehler) { if (still) { wc.__lumenTxUrl = url; return; } throw Object.assign(new Error(r.fehler), { meldung: txMeldung(r.fehler) }); }
      if (r.von && r.von.slice(0, 2) === ziel) return; // schon in der Zielsprache
      tr = r.texte.map(t => t && textfilter.bad(t, true) ? '' : t);
      if (wc.isDestroyed() || wc.getURL() !== url) return;
    } else tr = await txListe(texte, ziel);
    const hinweis = i18n.t(TX_APPLE ? 'Mit Apple auf diesem Mac übersetzt · Neu laden zeigt das Original' : 'Von Lumen übersetzt · Neu laden zeigt das Original');
    await wc.executeJavaScript(`(() => { const t = ${JSON.stringify(tr)}; (window.__lumenTx || []).forEach((n, i) => { if (t[i]) n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), t[i]); });
      const b = document.createElement('div'); b.textContent = ${JSON.stringify(hinweis)}; b.style.cssText = 'position:fixed;bottom:14px;right:14px;z-index:2147483647;background:#26304f;color:#fff;font:600 12px -apple-system,sans-serif;padding:8px 12px;border-radius:12px;opacity:.92'; document.body.append(b); setTimeout(() => b.remove(), 6000); })()`);
  } catch (e) { if (TX_APPLE && wc.__lumenTxUrl) wc.__lumenTxUrl = ''; if (Notification.isSupported()) new Notification({ title: i18n.t('Übersetzen nicht möglich'), body: (e && e.meldung) || i18n.t('Der Übersetzungsdienst ist gerade nicht erreichbar.') }).show(); }
}
ipcMain.handle('uebersetzer', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/uebersetzer')) return null;
  if (cmd === 'start') { const q = pageQ.uebersetzer || ''; pageQ.uebersetzer = ''; return { q, sprachen: TX_SPRACHEN, apple: TX_APPLE }; }
  if (cmd === 'text' && arg && typeof arg.text === 'string' && TX_SPRACHEN[arg.ziel] && TX_APPLE) {
    const zeilen = arg.text.slice(0, 5000).split('\n'), voll = zeilen.map((z, i) => z.trim() ? i : -1).filter(i => i >= 0);
    if (!voll.length) return { text: arg.text, von: '' };
    const r = await appleTx.uebersetzen(voll.map(i => zeilen[i]), TX_SPRACHEN[arg.von] ? arg.von : 'auto', arg.ziel, txTitel());
    if (r.fehler) return { fehler: txMeldung(r.fehler) };
    voll.forEach((i, n) => { if (r.texte[n]) zeilen[i] = r.texte[n]; });
    const text = zeilen.join('\n');
    return { text: textfilter.bad(text, true) ? i18n.t('(Der übersetzte Text wurde vom Filter ausgeblendet.)') : text, von: (r.von || '').slice(0, 2) };
  }
  if (cmd === 'text' && arg && typeof arg.text === 'string' && TX_SPRACHEN[arg.ziel]) {
    try { const r = await txStueck(arg.text.slice(0, 5000), arg.ziel, TX_SPRACHEN[arg.von] ? arg.von : 'auto'); return { text: textfilter.bad(r.text, true) ? '(Der übersetzte Text wurde vom Filter ausgeblendet.)' : r.text, von: r.von }; }
    catch { return { fehler: 'Der Übersetzungsdienst ist gerade nicht erreichbar.' }; }
  }
  if (cmd === 'seite' && TX_SPRACHEN[arg]) { const t = active(); if (!t || !/^https?:/.test(t.view.webContents.getURL())) return { fehler: 'Öffne zuerst die Webseite, die du übersetzen willst, in einem Tab.' }; closeInner(); seiteUebersetzen(t.view.webContents, arg); return { ok: true }; }
  return null;
});
// ---------- Rechner (1.9x): Wechselkurse der Europäischen Zentralbank, einmal täglich, ohne persönliche Daten ----------
let kursCache = null;
const kursDatei = () => path.join(app.getPath('userData'), 'kurse.json');
async function kurseHolen(neu) {
  if (!kursCache) { try { kursCache = sicher.lesenStreng(kursDatei()); } catch {} }
  const frisch = kursCache && Date.now() - (kursCache.geholt || 0) < 6 * 3600e3;
  if (kursCache && frisch && !neu) return kursCache;
  try {
    const r = await net.fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', { cache: 'no-store' });
    if (!r.ok) throw new Error('http ' + r.status);
    const xml = await r.text(), datum = (/time=['"](\d{4}-\d{2}-\d{2})['"]/.exec(xml) || [])[1], kurse = {};
    for (const m of xml.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g)) kurse[m[1]] = parseFloat(m[2]);
    if (!datum || !kurse.CHF || !kurse.USD) throw new Error('Format');
    kursCache = { datum, kurse, geholt: Date.now() };
    try { sicher.schreiben(kursDatei(), JSON.stringify(kursCache)); } catch {}
    return kursCache;
  } catch {
    if (kursCache) return { ...kursCache, alt: true };
    return { fehler: 'Die Wechselkurse konnten nicht geholt werden. Prüfe die Internetverbindung. Rechnen, Prozent und Einheiten gehen auch ohne Internet.' };
  }
}
ipcMain.handle('rechner', async (e, cmd) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/rechner')) return null;
  if (cmd === 'start') { const q = pageQ.rechner || ''; pageQ.rechner = ''; return { q }; }
  if (cmd === 'kurse' || cmd === 'kurseNeu') return kurseHolen(cmd === 'kurseNeu');
  return null;
});
// ---------- QR-Codes (1.9x): lesen und erstellen, alles lokal ----------
ipcMain.handle('qr', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/qr')) return null;
  if (cmd === 'start') { const q = pageQ.qr || ''; pageQ.qr = ''; return { q }; }
  if (cmd === 'pruefen') {
    const text = String((arg && arg.text) || '').slice(0, 4000), url = String((arg && arg.url) || '');
    let gesperrt = textfilter.bad(text, true);
    if (!gesperrt && s.enabled && /^https?:\/\//.test(url)) { try { gesperrt = filter.check(url, effS(), DATA) === 'block' || suchfilter.badUrl(url); } catch {} }
    return { gesperrt: !!gesperrt };
  }
  if (cmd === 'kamera') { if (process.platform !== 'darwin') return true; try { return await systemPreferences.askForMediaAccess('camera'); } catch { return true; } }
  if (cmd === 'seite') {
    const t = active(); if (!t || !/^https?:/.test(t.view.webContents.getURL())) return { fehler: 'Öffne zuerst die Webseite mit dem QR-Code in einem Tab und komm dann hierher zurück.' };
    try { const img = await t.view.webContents.capturePage(); return { bild: img.toDataURL(), titel: t.view.webContents.getTitle() }; } catch { return { fehler: 'Die Webseite konnte nicht gelesen werden.' }; }
  }
  if (cmd === 'sichern' && arg && /^data:image\/png;base64,/.test(arg.bild)) {
    const name = String(arg.name || 'QR-Code.png').replace(/[\\/:*?"<>|]/g, '').slice(0, 80) || 'QR-Code.png';
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('downloads'), name), filters: [{ name: 'Bild', extensions: ['png'] }] });
    if (r.canceled || !r.filePath) return false;
    fs.writeFileSync(r.filePath, Buffer.from(arg.bild.split(',')[1], 'base64')); return true;
  }
  if (cmd === 'bildKopieren' && /^data:image\/png;base64,/.test(arg || '')) { clipboard.writeImage(require('electron').nativeImage.createFromDataURL(arg)); return true; }
  if (cmd === 'vcf' && typeof arg === 'string' && /^BEGIN:VCARD/i.test(arg) && arg.length < 20000) {
    const f = uniquePath(app.getPath('downloads'), 'Kontakt aus QR-Code.vcf'); fs.writeFileSync(f, arg); shell.openPath(f); return true;
  }
  return null;
});
// ---------- Diktieren (1.9x): Spracherkennung läuft in der Seite selbst (eingebautes Whisper-Modell), Ton verlässt den Mac nie ----------
ipcMain.handle('diktat', async (e, cmd) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/')) return null;
  if (cmd === 'mikrofon') { if (process.platform !== 'darwin') return true; try { return await systemPreferences.askForMediaAccess('microphone'); } catch { return true; } }
  return null;
});
// ---------- Spracheingabe auf Webseiten (20.12.): Mikrofon-Knopf bei Google, Übersetzern … ----------
// Electron hat keine eigene Spracherkennung. Lumen erkennt die Sprache mit dem eingebauten Whisper in einem verborgenen Fenster
// (ui/websprache.html). Den Ton nimmt die Seite selbst auf, nachdem man ihr das Mikrofon erlaubt hat (build/websprache-src.js).
let wsWin = null, wsBereit = false, wsNr = 0, wsZuT = null;
const wsWarte = [], wsAuftraege = new Map();
function wsFenster() {
  if (wsWin && !wsWin.isDestroyed()) return;
  wsBereit = false;
  wsWin = new BrowserWindow({ show: false, width: 200, height: 120, skipTaskbar: true, focusable: false,
    webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false, backgroundThrottling: false } });
  const w = wsWin;
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  w.webContents.on('will-navigate', ev => ev.preventDefault());
  w.webContents.on('render-process-gone', () => { try { w.destroy(); } catch {} });
  w.on('closed', () => { if (wsWin === w) { wsWin = null; wsBereit = false; } for (const [id, f] of wsAuftraege) { wsAuftraege.delete(id); f({ fehler: 'zu' }); } });
  w.loadURL('lumen://app/websprache.html');
}
const WS_SPRACHE = { de: 'german', fr: 'french', it: 'italian', en: 'english', es: 'spanish', pt: 'portuguese', nl: 'dutch', pl: 'polish', tr: 'turkish', ru: 'russian', uk: 'ukrainian', hr: 'croatian', sr: 'serbian', sq: 'albanian' };
ipcMain.handle('webSprache', async (e, pcm, lang) => {
  if (!istTabWc(e.sender) || locked || overlay) return { fehler: 'not-allowed' };
  if (!asModellDa()) return { fehler: 'service-not-allowed' };
  if (!(pcm instanceof Float32Array) || pcm.length < 1600 || pcm.length > 16000 * 30) return { fehler: 'no-speech' };
  wsFenster();
  clearTimeout(wsZuT); wsZuT = setTimeout(() => { if (!wsAuftraege.size && wsWin && !wsWin.isDestroyed()) wsWin.close(); }, 5 * 60000); // Speicher wieder frei
  if (!wsBereit) await new Promise(r => wsWarte.push(r));
  const id = ++wsNr, sprache = WS_SPRACHE[String(lang || '').slice(0, 2).toLowerCase()] || WS_SPRACHE[i18n.sprache()] || 'german';
  const r = await new Promise(res => { wsAuftraege.set(id, res); wsWin.webContents.send('websprache', { id, pcm, sprache }); setTimeout(() => { if (wsAuftraege.has(id)) { wsAuftraege.delete(id); res({ fehler: 'zeit' }); } }, 90000); });
  if (r.fehler) return { fehler: 'network' };
  const text = String(r.text || '').slice(0, 500);
  if (s.enabled && text && suchfilter.bad(text)) return { fehler: 'no-match' }; // unpassende Begriffe gar nicht erst in die Seite
  return { text };
});
ipcMain.handle('nachschlagen', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/nachschlagen')) return null;
  if (cmd === 'start') { const q = pageQ.nachschlagen || ''; pageQ.nachschlagen = ''; return { q }; }
  if (cmd === 'lexikon' && typeof arg === 'string' && arg.trim()) { shell.openExternal('dict://' + encodeURIComponent(arg.trim().slice(0, 80))); return true; }
  if (cmd === 'suche' && typeof arg === 'string' && arg.trim()) {
    const w = arg.trim().slice(0, 80);
    if (textfilter.bad(w, true)) return { gesperrt: true };
    const res = { wort: w, eintraege: [] };
    const hol = async (lang) => {
      try { const r = await wxJson(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(w.replace(/ /g, '_'))}?redirect=true`);
        if (r && r.extract && r.type !== 'disambiguation' && !textfilter.bad(r.extract, true)) res.eintraege.push({ quelle: 'Wikipedia (' + lang + ')', titel: r.title, text: r.extract, beschreibung: r.description || '', url: r.content_urls && r.content_urls.desktop && r.content_urls.desktop.page });
        else if (r && r.type === 'disambiguation') res.mehrdeutig = true;
      } catch {}
    };
    await hol(i18n.sprache()); if (!res.eintraege.length && i18n.sprache() !== 'en') await hol('en');
    if (i18n.sprache() === 'de') try { const r = await wxJson(`https://de.wiktionary.org/w/api.php?action=query&format=json&prop=extracts&explaintext=1&exsectionformat=plain&redirects=1&titles=${encodeURIComponent(w)}`);
      const pg = Object.values((r.query || {}).pages || {})[0];
      if (pg && pg.extract) { const m = /Bedeutungen:\s*\n([\s\S]*?)\n\s*(Abkürzungen|Herkunft|Synonyme|Sinnverwandte|Gegenwörter|Beispiele):/.exec(pg.extract); const bed = (m ? m[1] : '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 6).join('\n');
        if (bed && !textfilter.bad(bed, true)) res.eintraege.unshift({ quelle: 'Wiktionary', titel: pg.title, text: bed, url: 'https://de.wiktionary.org/wiki/' + encodeURIComponent(pg.title) }); }
    } catch {}
    return res;
  }
  return null;
});
// ---------- Dokumente (PDF und Text) lesen, markieren, Notizen ----------
let dkFile = null, dk = null; const dkErlaubt = new Set();
const dkLoad = () => { if (dk) return dk; dkFile = path.join(app.getPath('userData'), 'dokumente.json'); try { dk = sicher.lesenStreng(dkFile); } catch { dk = {}; } dk.zuletzt ||= []; dk.notizen ||= {}; dk.entwurf ||= {}; for (const z of dk.zuletzt) dkErlaubt.add(z.pfad); return dk; };
const dkSave = () => { try { sicher.schreiben(dkFile, JSON.stringify(dk)); } catch {} };
const DK_EXT = /\.(pdf|txt|md)$/i;
function dkKey(p) { try { const st = fs.statSync(p); return path.basename(p) + '|' + st.size; } catch { return path.basename(p); } }
function dkDownloads() {
  const dir = app.getPath('downloads'); let out = [];
  try { for (const n of fs.readdirSync(dir)) if (DK_EXT.test(n)) { const p = path.join(dir, n); try { const st = fs.statSync(p); if (st.isFile()) out.push({ pfad: p, name: n, zeit: st.mtimeMs, groesse: st.size }); } catch {} } } catch {}
  out = out.sort((a, b) => b.zeit - a.zeit).slice(0, 40); for (const x of out) dkErlaubt.add(x.pfad); return out;
}
let dkSchriften = null;
ipcMain.handle('dokumente', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/dokumente')) return null;
  const d = dkLoad();
  if (cmd === 'liste') { const q = pageQ.dokumente; pageQ.dokumente = ''; return { zuletzt: d.zuletzt.filter(z => fs.existsSync(z.pfad)), downloads: dkDownloads(), oeffne: q || null }; }
  if (cmd === 'waehlen') { const r = await dialog.showOpenDialog(win, { title: 'Dokument öffnen', properties: ['openFile'], filters: [{ name: 'Dokumente', extensions: ['pdf', 'txt', 'md'] }] }); if (r.canceled || !r.filePaths[0]) return null; dkErlaubt.add(r.filePaths[0]); return r.filePaths[0]; }
  if (cmd === 'lesen' && typeof arg === 'string' && dkErlaubt.has(arg) && DK_EXT.test(arg)) {
    try { const st = fs.statSync(arg); if (st.size > 200 * 1024 * 1024) return { fehler: 'Die Datei ist zu gross.' };
      const buf = fs.readFileSync(arg), k = dkKey(arg);
      d.zuletzt = [{ pfad: arg, name: path.basename(arg), zeit: Date.now(), seite: (d.zuletzt.find(z => z.pfad === arg) || {}).seite || 1 }, ...d.zuletzt.filter(z => z.pfad !== arg)].slice(0, 30); dkSave();
      return { name: path.basename(arg), art: /\.pdf$/i.test(arg) ? 'pdf' : 'text', daten: /\.pdf$/i.test(arg) ? new Uint8Array(buf) : buf.toString('utf8'), key: k, notizen: d.notizen[k] || [], entwurf: d.entwurf[k] || null, seite: d.zuletzt[0].seite };
    } catch { return { fehler: 'Die Datei konnte nicht gelesen werden.' }; }
  }
  if (cmd === 'notizen' && arg && typeof arg.key === 'string' && Array.isArray(arg.liste)) { d.notizen[arg.key] = arg.liste.slice(0, 2000).map(n => ({ id: String(n.id), seite: +n.seite || 1, rects: (n.rects || []).slice(0, 60).map(r => r.map(Number)), text: String(n.text || '').slice(0, 2000), notiz: String(n.notiz || '').slice(0, 4000), farbe: ['gelb', 'gruen', 'blau', 'rosa'].includes(n.farbe) ? n.farbe : 'gelb', zeit: +n.zeit || Date.now() })); dkSave(); return true; }
  if (cmd === 'seite' && arg && typeof arg.pfad === 'string') { const z = d.zuletzt.find(x => x.pfad === arg.pfad); if (z) { z.seite = +arg.seite || 1; dkSave(); } return true; }
  if (cmd === 'pruefen' && typeof arg === 'string') return textfilter.bad(arg.slice(0, 20000), true);
  if (cmd === 'kamera') { if (process.platform !== 'darwin') return true; try { return await systemPreferences.askForMediaAccess('camera'); } catch { return true; } } // Scannen (1.96)
  if (cmd === 'finder' && typeof arg === 'string' && dkErlaubt.has(arg)) { shell.showItemInFolder(arg); return true; }
  // ---------- Text bearbeiten (ab 1.98): Schriften des Macs als Ersatz für fehlende Zeichen ----------
  // Nur Dateinamen aus den Schriftordnern des Macs; gelesen wird nur, was dort liegt. Nichts verlässt den Mac.
  if (cmd === 'schriften') {
    if (!dkSchriften) {
      const ordner = process.platform === 'win32' ? [path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts'), path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Windows', 'Fonts')] : ['/System/Library/Fonts', '/System/Library/Fonts/Supplemental', '/Library/Fonts', path.join(app.getPath('home'), 'Library', 'Fonts')];
      dkSchriften = [];
      for (const o of ordner) { try { for (const f of fs.readdirSync(o)) if (/\.(ttf|otf|ttc)$/i.test(f)) dkSchriften.push(path.join(o, f)); } catch {} }
    }
    return dkSchriften.map(f => ({ pfad: f, name: path.basename(f) }));
  }
  if (cmd === 'schriftLesen' && typeof arg === 'string' && dkSchriften && dkSchriften.includes(arg)) {
    try { const st = fs.statSync(arg); if (st.size > 60 * 1024 * 1024) return null; return new Uint8Array(fs.readFileSync(arg)); } catch { return null; }
  }
  // ---------- PDF-Bearbeiter (ab 1.89): Speichern, Dateien holen, Umwandeln, Unterschrift ----------
  const dkWin = BrowserWindow.fromWebContents(e.sender) || win;
  const dkName = n => String(n || 'Dokument').replace(/[\/\\:*?"<>|\x00-\x1f]+/g, ' ').trim().slice(0, 120) || 'Dokument';
  const dkBytes = x => (x instanceof Uint8Array ? Buffer.from(x) : (Array.isArray(x) ? Buffer.from(x) : null));
  const dkBildOk = async (buf, type) => {
    if (!s || s.enabled === false || s.imageFilter === false) return true;
    try { const r = await classifyBytes(buf, type); return !!(r.ok && verdictOf(r.scores) !== 'bad'); } catch { return false; }
  };
  if (cmd === 'speichern' && arg) {
    const buf = dkBytes(arg.daten); if (!buf || buf.length > 400 * 1024 * 1024) return { fehler: 'Die Datei ist zu gross.' };
    const endung = ['pdf', 'docx', 'txt', 'png', 'jpg'].includes(arg.endung) ? arg.endung : 'pdf';
    let ziel = null;
    if (!arg.alsKopie && typeof arg.pfad === 'string' && dkErlaubt.has(arg.pfad) && arg.pfad.toLowerCase().endsWith('.' + endung)) ziel = arg.pfad;
    else {
      const basis = typeof arg.pfad === 'string' && dkErlaubt.has(arg.pfad) ? path.dirname(arg.pfad) : app.getPath('documents');
      const r = await dialog.showSaveDialog(dkWin, { title: arg.titel || 'Sichern', defaultPath: path.join(basis, dkName(arg.name) + '.' + endung), filters: [{ name: endung.toUpperCase(), extensions: [endung] }] });
      if (r.canceled || !r.filePath) return null; ziel = r.filePath;
    }
    try {
      // Vor dem Überschreiben eine Sicherung des alten Stands behalten (die letzten 20)
      if (fs.existsSync(ziel)) { const dir = path.join(app.getPath('userData'), 'dokumente-sicherung'); fs.mkdirSync(dir, { recursive: true }); fs.copyFileSync(ziel, path.join(dir, Date.now() + '-' + path.basename(ziel)));
        const alt = fs.readdirSync(dir).sort(); for (const f of alt.slice(0, Math.max(0, alt.length - 20))) try { fs.unlinkSync(path.join(dir, f)); } catch {} }
      const tmp = ziel + '.lumen-tmp'; fs.writeFileSync(tmp, buf); fs.renameSync(tmp, ziel);
      if (endung === 'pdf') { dkErlaubt.add(ziel); if (typeof arg.altKey === 'string') delete d.entwurf[arg.altKey]; dkSave(); }
      return { pfad: ziel, name: path.basename(ziel), key: dkKey(ziel) };
    } catch { return { fehler: 'Die Datei konnte nicht gesichert werden.' }; }
  }
  if (cmd === 'ordnerSpeichern' && arg && Array.isArray(arg.dateien)) {
    const r = await dialog.showOpenDialog(dkWin, { title: 'Ordner für die Bilder wählen', buttonLabel: 'Hier sichern', defaultPath: app.getPath('documents'), properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null;
    try { const dir = path.join(r.filePaths[0], dkName(arg.name)); fs.mkdirSync(dir, { recursive: true });
      for (const f of arg.dateien.slice(0, 2000)) { const b = dkBytes(f.daten); if (b) fs.writeFileSync(path.join(dir, dkName(f.name)), b); }
      shell.showItemInFolder(dir); return { pfad: dir };
    } catch { return { fehler: 'Die Bilder konnten nicht gesichert werden.' }; }
  }
  if (cmd === 'holen' && arg) {
    // Mehrere Dateien wählen: PDFs, Bilder, Word/Text. Bilder gehen durch den Bildfilter, Text durch den Textfilter.
    const arten = Array.isArray(arg.arten) ? arg.arten : ['pdf'];
    const ext = [...(arten.includes('pdf') ? ['pdf'] : []), ...(arten.includes('bild') ? ['png', 'jpg', 'jpeg'] : []), ...(arten.includes('word') ? ['docx', 'doc', 'rtf', 'odt', 'txt', 'md', 'html'] : [])];
    const r = await dialog.showOpenDialog(dkWin, { title: arg.titel || 'Dateien wählen', properties: ['openFile', ...(arg.mehrere === false ? [] : ['multiSelections'])], filters: [{ name: 'Dateien', extensions: ext }] });
    if (r.canceled) return null;
    const out = [];
    for (const p of r.filePaths.slice(0, 60)) {
      const e2 = path.extname(p).slice(1).toLowerCase(); if (!ext.includes(e2)) continue;
      try { const st = fs.statSync(p); if (st.size > 200 * 1024 * 1024) { out.push({ name: path.basename(p), fehler: 'zu gross' }); continue; }
        if (e2 === 'pdf') { const b = fs.readFileSync(p); out.push({ name: path.basename(p), art: 'pdf', daten: new Uint8Array(b) }); dkErlaubt.add(p); continue; }
        if (['png', 'jpg', 'jpeg'].includes(e2)) { const b = fs.readFileSync(p); const ok = await dkBildOk(b, e2 === 'png' ? 'image/png' : 'image/jpeg'); out.push(ok ? { name: path.basename(p), art: e2 === 'png' ? 'png' : 'jpg', daten: new Uint8Array(b) } : { name: path.basename(p), fehler: 'Lumen hat dieses Bild nicht übernommen.' }); continue; }
        const z = await dkZuPdf(p); out.push(z.fehler ? { name: path.basename(p), fehler: z.fehler } : { name: path.basename(p), art: 'pdf', daten: new Uint8Array(z.pdf) });
      } catch { out.push({ name: path.basename(p), fehler: 'nicht lesbar' }); }
    }
    return out;
  }
  if (cmd === 'bildPruefen' && typeof arg === 'string') {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(arg); if (!m || arg.length > 4e6) return false;
    return !(await dkBildOk(Buffer.from(m[1], 'base64'), 'image/jpeg'));
  }
  if (cmd === 'entwurf' && arg && typeof arg.key === 'string') {
    // Ungesicherte Änderungen (Markierungen, Text, Unterschrift …) bleiben in Lumen, bis sie in die PDF geschrieben werden
    let j = ''; try { j = JSON.stringify(arg.objekte || []); } catch {}
    if (j.length > 12e6) return { fehler: 'Zu viele Änderungen für einen Entwurf.' };
    if (j === '[]') delete d.entwurf[arg.key]; else d.entwurf[arg.key] = JSON.parse(j);
    if (arg.altWeg) delete d.notizen[arg.key];
    dkSave(); return true;
  }
  if (cmd === 'unterschriften') {
    if (Array.isArray(arg)) d.unterschriften = arg.filter(u => typeof u === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(u) && u.length < 2e6).slice(0, 4);
    dkSave(); return d.unterschriften || [];
  }
  if (cmd === 'bildLaden') {
    // Foto einer Unterschrift oder ein Bild für die Seite
    const r = await dialog.showOpenDialog(dkWin, { title: 'Bild wählen', properties: ['openFile'], filters: [{ name: 'Bilder', extensions: ['png', 'jpg', 'jpeg'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    try { const p = r.filePaths[0], b = fs.readFileSync(p); if (b.length > 25 * 1024 * 1024) return { fehler: 'Das Bild ist zu gross.' };
      const type = /\.png$/i.test(p) ? 'image/png' : 'image/jpeg';
      if (!(await dkBildOk(b, type))) return { fehler: 'Lumen hat dieses Bild nicht übernommen.' };
      return { url: `data:${type};base64,` + b.toString('base64') };
    } catch { return { fehler: 'Das Bild konnte nicht gelesen werden.' }; }
  }
  return null;
});
// ---------- Dateitresor (1.96): wichtige Dokumente verschlüsselt, mit Ablaufdaten und durchsuchbarem Text ----------
// Daten: userData/dateitresor (lib/dateitresor.js), Schlüssel über den Lumen-Tresor. Privater Bereich (Touch ID / Code).
// Die Seite spricht nur über lumen.dateitresor(cmd, arg); Dateien kommen über kurzlebige Adressen lumen://app/__dt/<token>,
// damit dieselbe Seite auch am iPhone läuft (dort bedient die App dieselben Befehle).
const dtLib = require('./lib/dateitresor');
let dtObj = null; const dtTokens = new Map(); // token → { buf, typ, bis }
const dt = () => dtObj || (dtObj = dtLib.create(app.getPath('userData'), { safeStorage }));
const DT_MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg' };
function serveDt(token) {
  const t = dtTokens.get(token); dtTokens.delete(token);
  if (!t || t.bis < Date.now() || pv().gesperrt('dateitresor')) return new Response('', { status: 404 });
  return new Response(t.buf, { headers: { 'Content-Type': DT_MIME[t.typ] || 'application/octet-stream', 'Cache-Control': 'no-store' } });
}
function dtToken(buf, typ) {
  for (const [k, v] of dtTokens) if (v.bis < Date.now()) dtTokens.delete(k);
  const token = require('crypto').randomBytes(16).toString('hex'); dtTokens.set(token, { buf, typ, bis: Date.now() + 120000 });
  return 'lumen://app/__dt/' + token;
}
// Daten von der Seite: Uint8Array (Mac) oder data-URL (iPhone)
function dtBytes(x, max = dtLib.MAX_DATEI) {
  let b = null;
  if (x instanceof Uint8Array) b = Buffer.from(x);
  else if (typeof x === 'string') { const m = /^data:[a-z\/+.-]+;base64,([A-Za-z0-9+/=]+)$/.exec(x); if (m) b = Buffer.from(m[1], 'base64'); }
  return b && b.length && b.length <= max ? b : null;
}
const dtTypVon = buf => buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46 ? 'pdf' : buf[0] === 0x89 && buf[1] === 0x50 ? 'png' : buf[0] === 0xff && buf[1] === 0xd8 ? 'jpg' : '';
async function dtBildOk(buf, typ) {
  if (!s || s.enabled === false || s.imageFilter === false) return true;
  try { const r = await classifyBytes(buf, DT_MIME[typ] || 'image/jpeg'); return !!(r.ok && verdictOf(r.scores) !== 'bad'); } catch { return false; }
}
// Ablaufdatum auch im Lumen-Kalender (eigener ganztägiger Termin, nur auf diesem Gerät)
function dtKalender(d, weg) {
  try {
    const l = dt().lokal(), alt = l.termine[d.id];
    if (!weg && d.kalender && d.ablauf) {
      const r = termine().setzen({ id: alt, t: i18n.t(d.titel + ' läuft ab'), datum: d.ablauf, ganz: true, erin: null, farbe: 'wein', notiz: 'Dateitresor' });
      if (r.ok && r.id !== alt) { l.termine[d.id] = r.id; dt().lokalSpeichern(); }
    } else if (alt) { termine().loeschen(alt); delete l.termine[d.id]; dt().lokalSpeichern(); }
  } catch {}
}
function dtKalenderAlle() { try { const a = dt().daten(); const ids = new Set(a.dokumente.map(d => d.id)); for (const d of a.dokumente) dtKalender(d); for (const id of Object.keys(a.lokal.termine)) if (!ids.has(id)) dtKalender({ id }, true); } catch {} }
// Erinnerungen an ablaufende Dokumente (stündlich geprüft)
let dtTickZuletzt = 0;
function dtTick() {
  if (Date.now() - dtTickZuletzt < 3600000) return; dtTickZuletzt = Date.now();
  if (!fs.existsSync(path.join(app.getPath('userData'), 'dateitresor', 'index.bin')) || dt().fehler()) return;
  for (const m of dt().meldungen()) {
    const body = m.tage === 0 ? 'Läuft heute ab.' : m.tage === 1 ? 'Läuft morgen ab.' : 'Läuft in ' + m.tage + ' Tagen ab.';
    mtZeigen('dokumente', { title: m.titel, body }, () => { if (!locked && !overlay) openPageQ('dateitresor', m.id); });
  }
}
ipcMain.handle('dateitresor', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/dateitresor')) return null;
  const T = dt(), f = T.fehler();
  const w = BrowserWindow.fromWebContents(e.sender) || win;
  if (cmd === 'faehig') return { scanner: 'web', ocr: 'web', export: true, kalender: true, plattform: process.platform === 'darwin' ? 'mac' : plattform.ANDROID ? 'android' : 'win' };
  if (cmd === 'kamera') { if (process.platform !== 'darwin') return true; try { return await systemPreferences.askForMediaAccess('camera'); } catch { return true; } }
  if (f) return { fehler: f };
  const geaendert = () => { if (abLaden().an && abLaden().bereiche.dateitresor) abBald(); };
  if (cmd === 'ansicht') { const q = pageQ.dateitresor; pageQ.dateitresor = ''; return { ...T.ansicht(), oeffne: q || null, abgleich: !!(abLaden().an && abLaden().bereiche.dateitresor) }; }
  if (cmd === 'suchen' && arg) return T.suchen(String(arg.q || '').slice(0, 200), arg.katNamen && typeof arg.katNamen === 'object' ? arg.katNamen : {});
  if (cmd === 'vorschauen' && Array.isArray(arg)) {
    const out = {};
    for (const id of arg.slice(0, 200)) { if (typeof id !== 'string') continue; const b = T.vorschau(id); if (b) out[id] = 'data:image/jpeg;base64,' + b.toString('base64'); }
    return out;
  }
  if (cmd === 'datei' && typeof arg === 'string') {
    const doc = T.daten().dokumente.find(x => x.id === arg); if (!doc) return null;
    if (!T.hatDatei(doc.fid)) { // kam per Abgleich, Datei noch nicht hier: aus dem Abgleich-Ordner holen
      const b = abLaden().an ? dtFernHolen(doc.fid, 'd') : null;
      if (!b) return { fehler: 'Diese Datei wird noch von deinem anderen Gerät geladen. Bitte später nochmals versuchen.' };
      T.rohSchreiben(doc.fid, b, 'd');
    }
    try { const r = T.datei(arg); if (!r) return null; return { url: dtToken(r.buf, r.doc.typ), typ: r.doc.typ, name: r.doc.name || r.doc.titel, text: r.doc.text }; }
    catch { return { fehler: 'Diese Datei liess sich nicht öffnen.' }; }
  }
  if (cmd === 'waehlen') {
    const r = await dialog.showOpenDialog(w, { title: 'Dateien für den Dateitresor wählen', properties: ['openFile', 'multiSelections'], filters: [{ name: 'PDF und Bilder', extensions: ['pdf', 'png', 'jpg', 'jpeg'] }] });
    if (r.canceled) return [];
    const out = [];
    for (const p of r.filePaths.slice(0, 40)) out.push(await dtDateiLesen(p));
    return out;
  }
  if (cmd === 'hereinlegen' && Array.isArray(arg)) { // Dateien, die auf die Seite gezogen wurden (Pfade über webUtils im Preload)
    const out = [];
    for (const p of arg.slice(0, 40)) if (typeof p === 'string' && path.isAbsolute(p)) out.push(await dtDateiLesen(p));
    return out;
  }
  if (cmd === 'bildPruefen' && typeof arg === 'string') { // true = Bild ist nicht in Ordnung
    const b = dtBytes(arg, 8e6); if (!b) return true;
    return !(await dtBildOk(b, dtTypVon(b) || 'jpg'));
  }
  if (cmd === 'hinzufuegen' && arg) {
    const buf = dtBytes(arg.daten); if (!buf) return { fehler: 'Die Datei ist leer oder zu gross.' };
    const typ = dtTypVon(buf); if (!typ) return { fehler: 'Der Tresor nimmt PDFs und Bilder (PNG, JPEG).' };
    if (typ !== 'pdf' && !arg.geprueft && !(await dtBildOk(buf, typ))) return { fehler: 'Lumen hat dieses Bild nicht übernommen.' };
    const vorschau = dtBytes(arg.vorschau, 2e6);
    if (vorschau && !(await dtBildOk(vorschau, 'jpg'))) return { fehler: 'Lumen hat diese Datei nicht übernommen.' };
    try {
      const d = T.hinzufuegen({ ...arg, typ, daten: buf, vorschau });
      dtKalender(d); geaendert(); return { ok: true, id: d.id, ansicht: T.ansicht() };
    } catch (err) { return { fehler: err.message }; }
  }
  if (cmd === 'aendern' && arg && typeof arg.id === 'string') {
    const d = T.aendern(arg.id, arg.felder || {}); if (!d) return { fehler: 'Das Dokument gibt es nicht mehr.' };
    dtKalender(d); geaendert(); return { ok: true, ansicht: T.ansicht() };
  }
  if (cmd === 'inhalt' && arg && typeof arg.id === 'string') {
    const buf = dtBytes(arg.daten), typ = buf && dtTypVon(buf); if (!typ) return { fehler: 'Die Datei ist leer oder zu gross.' };
    if (typ !== 'pdf' && !(await dtBildOk(buf, typ))) return { fehler: 'Lumen hat dieses Bild nicht übernommen.' };
    try { const d = T.inhaltErsetzen(arg.id, buf, dtBytes(arg.vorschau, 2e6), typ); if (!d) return { fehler: 'Das Dokument gibt es nicht mehr.' }; if (arg.felder) T.aendern(arg.id, arg.felder); geaendert(); return { ok: true, ansicht: T.ansicht() }; }
    catch (err) { return { fehler: err.message }; }
  }
  if (cmd === 'loeschen' && typeof arg === 'string') {
    const d = T.daten().dokumente.find(x => x.id === arg); if (!d) return { ok: true, ansicht: T.ansicht() };
    const r = await dialog.showMessageBox(w, { type: 'warning', buttons: ['Löschen', 'Abbrechen'], defaultId: 1, cancelId: 1, message: '«' + d.titel + '» aus dem Dateitresor löschen?', detail: 'Die verschlüsselte Datei wird von diesem Mac entfernt' + (abLaden().an && abLaden().bereiche.dateitresor && !d.nurHier ? ' und beim nächsten Abgleich auch von deinen anderen Geräten.' : '.') });
    if (r.response !== 0) return { ok: false };
    dtKalender(d, true); T.loeschen(arg); geaendert(); return { ok: true, ansicht: T.ansicht() };
  }
  if (cmd === 'kategorie' && arg) { const ok = T.kategorie(arg); if (ok) geaendert(); return { ok, ansicht: T.ansicht() }; }
  if (cmd === 'erledigt' && typeof arg === 'string') { T.erledigt(arg); return { ok: true, ansicht: T.ansicht() }; }
  if (cmd === 'exportieren' && typeof arg === 'string') {
    let r0; try { r0 = T.datei(arg); } catch { return { fehler: 'Diese Datei liess sich nicht öffnen.' }; } if (!r0) return null;
    const name = (r0.doc.titel || 'Dokument').replace(/[\/\\:*?"<>|\x00-\x1f]+/g, ' ').trim().slice(0, 120) + '.' + r0.doc.typ;
    const r = await dialog.showSaveDialog(w, { title: 'Unverschlüsselte Kopie sichern', defaultPath: path.join(app.getPath('documents'), name), filters: [{ name: r0.doc.typ.toUpperCase(), extensions: [r0.doc.typ] }] });
    if (r.canceled || !r.filePath) return null;
    try { fs.writeFileSync(r.filePath, r0.buf, { mode: 0o600 }); return { ok: true, pfad: r.filePath }; } catch { return { fehler: 'Die Datei konnte nicht gesichert werden.' }; }
  }
  if (cmd === 'inDokumente' && arg) { // Scan als normales PDF in einem Ordner nach Wahl sichern und in «Dokumente» öffnen
    const buf = dtBytes(arg.daten); if (!buf || dtTypVon(buf) !== 'pdf') return { fehler: 'Die Datei ist leer oder zu gross.' };
    const name = String(arg.name || 'Scan').replace(/[\/\\:*?"<>|\x00-\x1f]+/g, ' ').trim().slice(0, 120) || 'Scan';
    const r = await dialog.showSaveDialog(w, { title: 'Scan als PDF sichern', defaultPath: path.join(app.getPath('documents'), name + '.pdf'), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (r.canceled || !r.filePath) return null;
    try { fs.writeFileSync(r.filePath, buf); dkLoad(); dkErlaubt.add(r.filePath); if (arg.oeffnen) setTimeout(() => openPageQ('dokumente', r.filePath), 50); return { ok: true, pfad: r.filePath }; }
    catch { return { fehler: 'Die Datei konnte nicht gesichert werden.' }; }
  }
  return null;
});
async function dtDateiLesen(p) {
  const name = path.basename(p);
  try {
    const st = fs.statSync(p); if (!st.isFile()) return { name, fehler: 'Keine Datei.' };
    if (st.size > dtLib.MAX_DATEI) return { name, fehler: 'Die Datei ist zu gross.' };
    const buf = fs.readFileSync(p), typ = dtTypVon(buf);
    if (!typ) return { name, fehler: 'Der Tresor nimmt PDFs und Bilder (PNG, JPEG).' };
    if (typ !== 'pdf' && !(await dtBildOk(buf, typ))) return { name, fehler: 'Lumen hat dieses Bild nicht übernommen.' };
    return { name, typ, daten: new Uint8Array(buf), geprueft: typ !== 'pdf' };
  } catch { return { name, fehler: 'Die Datei liess sich nicht lesen.' }; }
}
// Word, RTF, ODT, Text, Markdown, HTML -> PDF, ganz auf dem Mac (macOS-Werkzeug textutil + Electron-Druck, ohne Internet)
async function dkZuPdf(p) {
  const ext = path.extname(p).slice(1).toLowerCase(); let html = '';
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  if (ext === 'txt' || ext === 'md') { const t = fs.readFileSync(p, 'utf8'); html = `<pre style="white-space:pre-wrap;font:12pt/1.5 -apple-system,Helvetica,sans-serif">${esc(t)}</pre>`; }
  else if (process.platform !== 'darwin') return { fehler: 'Word-Dateien lassen sich nur auf dem Mac umwandeln.' };
  else { const out = await new Promise(res => require('child_process').execFile('/usr/bin/textutil', ['-convert', 'html', '-stdout', '-noload', '-nostore', p], { timeout: 60000, maxBuffer: 1 << 27 }, (er, o) => res(er ? null : o)));
    if (!out) return { fehler: 'Diese Datei konnte nicht umgewandelt werden.' }; html = String(out); }
  // Nichts von aussen nachladen: Skripte, eingebettete Objekte und fremde Adressen entfernen
  html = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<(iframe|object|embed|link|meta)[^>]*>/gi, '').replace(/\s(src|href)\s*=\s*("|')(?!data:image\/(png|jpeg);base64,)[^"']*\2/gi, '');
  const text = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ');
  if (textfilter.bad(text.slice(0, 200000), true)) return { fehler: 'Diese Datei enthält Inhalte, die Lumen nicht umwandelt.' };
  const pw = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true, partition: 'lumen-pdfdruck' } });
  pw.webContents.session.webRequest.onBeforeRequest((det, cb) => cb({ cancel: !/^(data|about):/.test(det.url) }));
  try { await pw.loadURL('data:text/html;charset=utf-8;base64,' + Buffer.from(/<html/i.test(html) ? html : `<!doctype html><meta charset="utf-8"><body>${html}</body>`).toString('base64'));
    const pdf = await pw.webContents.printToPDF({ pageSize: 'A4', margins: { marginType: 'default' }, printBackground: true }); return { pdf };
  } catch { return { fehler: 'Diese Datei konnte nicht umgewandelt werden.' }; } finally { pw.destroy(); }
}
// ---------- Mail in Lumen (IMAP/SMTP, Passwort verschlüsselt, Bilder geprüft, Werbung getrennt) ----------
let mailLib = null; const mailM = () => mailLib || (mailLib = require('./lib/mail-bundle.js'));
const textfilter = require('./lib/textfilter');
const suchfilter = require('./lib/suchfilter');
const MAIL_PRESETS = {
  'icloud.com': ['imap.mail.me.com', 993, 'smtp.mail.me.com', 587], 'me.com': ['imap.mail.me.com', 993, 'smtp.mail.me.com', 587], 'mac.com': ['imap.mail.me.com', 993, 'smtp.mail.me.com', 587],
  'gmail.com': ['imap.gmail.com', 993, 'smtp.gmail.com', 465], 'googlemail.com': ['imap.gmail.com', 993, 'smtp.gmail.com', 465],
  'outlook.com': ['outlook.office365.com', 993, 'smtp.office365.com', 587], 'hotmail.com': ['outlook.office365.com', 993, 'smtp.office365.com', 587], 'live.com': ['outlook.office365.com', 993, 'smtp.office365.com', 587],
  'gmx.ch': ['imap.gmx.net', 993, 'mail.gmx.net', 587], 'gmx.net': ['imap.gmx.net', 993, 'mail.gmx.net', 587], 'gmx.de': ['imap.gmx.net', 993, 'mail.gmx.net', 587],
  'bluewin.ch': ['imaps.bluewin.ch', 993, 'smtpauths.bluewin.ch', 465], 'yahoo.com': ['imap.mail.yahoo.com', 993, 'smtp.mail.yahoo.com', 465] };
// Mehrere Konten (Wunsch 18.12.): mail.json = { konten: [{ id, name, user, imapUser, imapHost, imapPort, smtpHost, smtpPort, farbe, pass (verschlüsselt) }] }
let mailFile = null, mailAcc = null;
const MAIL_FARBEN = ['#3f6690', '#4f7a4a', '#b0602e', '#6c4f8e', '#a9503f', '#a8781f', '#2f7f86', '#c0567e'];
const MAIL_SYMBOLE = ['buchstaben', 'brief', 'haus', 'arbeit', 'familie', 'kirche', 'verein', 'stern'];
function mailLoad() {
  if (mailAcc !== null) return mailAcc;
  mailFile = path.join(app.getPath('userData'), 'mail.json');
  let d = {}; try { d = sicher.lesenStreng(mailFile); } catch {}
  if (!Array.isArray(d.konten)) d = { konten: d.user && d.pass ? [{ ...d, id: 'k1', farbe: MAIL_FARBEN[0] }] : [] }; // altes Einzelkonto übernehmen
  mailAcc = d; return mailAcc;
}
function mailSpeichern() { sicher.schreiben(mailFile, JSON.stringify(mailAcc), 0o600); }
function mailKonten() {
  return mailLoad().konten.map(a => { let pass = null; try { pass = safeStorage.decryptString(Buffer.from(a.pass, 'base64')); } catch {} return pass ? { ...a, pass } : null; }).filter(Boolean);
}
const mailKonto = id => mailKonten().find(k => k.id === id) || null;
const mailKurz = k => (k.titel || '').trim() || (({ 'icloud.com': 'iCloud', 'me.com': 'iCloud', 'mac.com': 'iCloud', 'gmail.com': 'Gmail', 'googlemail.com': 'Gmail', 'bluewin.ch': 'Bluewin', 'gmx.ch': 'GMX', 'gmx.net': 'GMX', 'gmx.de': 'GMX', 'yahoo.com': 'Yahoo' })[(k.user.split('@')[1] || '').toLowerCase()] || k.user);
// Verständliche Fehler, je nach Anbieter mit dem passenden Hinweis (iCloud braucht ein App-Passwort)
function mailErr(e, user) {
  const m = String((e && (e.responseText || e.response || e.message)) || e);
  const d = (String(user || '').split('@')[1] || '').toLowerCase();
  if (/\b552\b|message size|size limit|too large|exceeds/i.test(m)) return 'Die Mail ist deinem Anbieter zu gross. Sende weniger oder kleinere Anhänge.';
  const auth = (e && e.authenticationFailed) || /AUTHENTICATIONFAILED|authentication failed|invalid credentials|login failed|\b535\b|\b534\b|Invalid login|Username and Password not accepted/i.test(m);
  if (auth) {
    if (/^(icloud|me|mac)\.com$/.test(d)) return 'Apple hat die Anmeldung abgelehnt. Gib das App-Passwort ein (sieht so aus: abcd-efgh-ijkl-mnop), nicht dein normales Apple-Passwort. Erstelle sonst ein neues.';
    if (/^(gmail|googlemail)\.com$/.test(d)) return 'Google hat die Anmeldung abgelehnt. Gib das App-Passwort von Google ein (16 Buchstaben), nicht dein normales Passwort.';
    if (/^gmx\./.test(d)) return 'GMX hat die Anmeldung abgelehnt. Prüfe das Passwort und ob bei GMX «POP3/IMAP-Abruf» erlaubt ist.';
    return 'Anmeldung abgelehnt. Prüfe E-Mail-Adresse und Passwort.' + (user ? ` (${user})` : '');
  }
  if (/ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ETIMEDOUT|ECONNRESET|timeout|Greeting never received/i.test(m)) return 'Der Mail-Server ist nicht erreichbar. Bist du online?' + (e && e.stufe === 'smtp' ? ' (Ausgang)' : '');
  if (e && e.stufe === 'smtp') return 'Empfangen geht, aber Senden nicht: ' + m.slice(0, 140);
  return 'Fehler: ' + m.slice(0, 160);
}
// Zuletzt geladene Listen merken, damit Mail beim Öffnen sofort etwas zeigt (nur auf diesem Mac)
let mailCache = null; const mailCacheFile = () => path.join(app.getPath('userData'), 'mail-liste.json');
function mailCacheLesen() { if (!mailCache) { try { mailCache = sicher.lesenStreng(mailCacheFile()); } catch { mailCache = {}; } } return mailCache; }
let mailCacheT = null;
function mailCacheSchreiben(key, list) { mailCacheLesen()[key] = list.slice(0, 80); clearTimeout(mailCacheT); mailCacheT = setTimeout(() => { try { sicher.schreiben(mailCacheFile(), JSON.stringify(mailCache), 0o600); } catch {} }, 1500); }
const MAIL_TRACKER = /\/(open|opened|track|tracking|pixel|beacon|wf\/open|e\/o|o\.gif|t\.gif|spacer\.gif)(\b|\/|\?|\.)|[?&](open_id|trk|tracking_id)=|(^https?:\/\/)([^/]*\.)?(list-manage\.com\/track|mailtrack\.io|mailstat\.us|mandrillapp\.com\/track|sendgrid\.net\/wf\/open|hubspotemail\.net|t\.sidekickopen|emltrk\.com|pixel\.)/i;
// ---- Anhänge: erst prüfen (dieselben Regeln wie bei Downloads), dann zeigen oder sichern ----
const mailAnh = require('./lib/mail-anhang');
const mailUrteile = new Map(), mailGesichert = new Map(), mailAus = new Map(); // Urteil je Bild, schon gesicherte Dateien, Dateien zum Senden
let mailAusNr = 0;
const MAIL_PROGRAMM = 'Programme öffnet Lumen nicht aus Mails.';
async function mailAnhang(k, arg) { // { key, name, art, content } oder null
  const i = +arg.i, ordner = String(arg.ordner || 'INBOX'), uid = +arg.uid;
  if (!uid || !Number.isInteger(i) || i < 0) return null;
  const x = await mailM().anhang(k, ordner, uid, i); if (!x) return null;
  return { key: [k.id, ordner, uid, i].join('|'), name: mailAnh.name(x.name), art: mailAnh.art(x.name, x.type), type: x.type, content: x.content };
}
function mailUrteil(x) {
  if (x.art === 'programm') return Promise.resolve({ ok: false, reason: MAIL_PROGRAMM });
  if (mailUrteile.has(x.key)) return mailUrteile.get(x.key);
  const p = (async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-mail-')), f = path.join(dir, x.name);
    try { fs.writeFileSync(f, x.content, { mode: 0o600 }); const r = await checkDownload(f, x.name); return r.programm ? { ok: false, reason: MAIL_PROGRAMM } : r; }
    catch { return { ok: false, reason: 'Prüfung fehlgeschlagen.' }; }
    finally { fs.rmSync(dir, { recursive: true, force: true }); }
  })();
  if (x.art === 'bild') { mailUrteile.set(x.key, p); if (mailUrteile.size > 300) mailUrteile.delete(mailUrteile.keys().next().value); p.then(r => { if (!r.ok) { stats.images++; countDay('images'); } }); }
  return p;
}
async function mailSichern(x) {
  const da = mailGesichert.get(x.key); if (da && fs.existsSync(da)) return { ok: true, pfad: da, name: path.basename(da) };
  const r = await mailUrteil(x); if (!r.ok) return { ok: false, error: r.reason };
  let ziel = null;
  if (dlImmerFragen()) { ziel = await dlOrtWaehlen(x.name); if (!ziel) return { ok: false, abgebrochen: true }; }
  else ziel = uniquePath(app.getPath('downloads'), x.name);
  try { fs.writeFileSync(ziel, x.content); } catch { return { ok: false, error: 'Die Datei konnte nicht gesichert werden.' }; }
  quarantaene(ziel); mailGesichert.set(x.key, ziel);
  downloads.unshift({ id: ++dlSeq, name: path.basename(ziel), path: ziel, state: 'Fertig', received: x.content.length, total: x.content.length }); sendDownloads(true);
  return { ok: true, pfad: ziel, name: path.basename(ziel) };
}
const mailAusListe = l => l.map(id => ({ id, name: mailAus.get(id).name, size: mailAus.get(id).content.length }));
function mailAusDazu(name, content, type) { const id = 'a' + (++mailAusNr); mailAus.set(id, { name: mailAnh.name(name), content, type: type || '' }); return id; }
// Was hinausgeht: Empfänger, Kopie, Blindkopie und Dateien, für Senden und Entwurf gleich
function mailInhalt(k, arg) {
  const adr = t => String(t || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 4000);
  const anhaenge = (Array.isArray(arg.anhaenge) ? arg.anhaenge : []).map(id => mailAus.get(id)).filter(Boolean);
  return { zuGross: anhaenge.reduce((n, x) => n + x.content.length, 0) > mailAnh.MAX,
    fehlt: Array.isArray(arg.anhaenge) && anhaenge.length < arg.anhaenge.length,
    m: { von: [k.user, ...(k.aliase || [])].find(x => x.toLowerCase() === String(arg.von || '').toLowerCase()) || k.user, to: adr(arg.to), cc: adr(arg.cc), bcc: adr(arg.bcc),
      subject: String(arg.subject || '').slice(0, 300), text: String(arg.text || '').slice(0, 200000), anhaenge } };
}
const MAIL_ZU_GROSS = 'Zusammen dürfen die Anhänge höchstens 20 MB gross sein.', MAIL_FEHLT = 'Ein Anhang ist nicht mehr da. Bitte hänge ihn nochmals an.';
async function mailCleanHtml(msg) { // Bilder prüfen: nur unbedenkliche Bilder werden eingebettet, alles andere bleibt weg
  let html = msg.html || '', shown = 0, hidden = 0;
  const strict = s.strictness === 'strict' || riskNow(0);
  html = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<(iframe|object|embed|form|link|meta|base)[^>]*>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  const cid = new Map(msg.attachments.filter(a => a.cid && a.data).map(a => [a.cid, a]));
  const srcs = [...new Set([...html.matchAll(/<img[^>]+src\s*=\s*["']([^"']+)["']/gi)].map(m => m[1]))].slice(0, 40);
  // Datenschutz: Zählpixel (unsichtbare Mini-Bilder, die dem Absender das Öffnen melden) werden gar nicht erst geladen
  const pixel = new Set();
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0], src = (tag.match(/src\s*=\s*["']([^"']+)["']/i) || [])[1]; if (!src || !/^https?:/i.test(src)) continue;
    const dim = k => { const x = tag.match(new RegExp('\\b' + k + '\\s*=\\s*["\']?\\s*(\\d+)', 'i')) || tag.match(new RegExp('[\\s;"\']' + k + '\\s*:\\s*(\\d+)\\s*px', 'i')); return x ? +x[1] : null; };
    const w = dim('width'), h = dim('height');
    if ((w !== null && w <= 3) || (h !== null && h <= 3) || /display\s*:\s*none|visibility\s*:\s*hidden/i.test(tag) || MAIL_TRACKER.test(src)) pixel.add(src);
  }
  const repl = new Map();
  for (const src of srcs) {
    let bytes = null, type = '';
    if (pixel.has(src)) { repl.set(src, ''); continue; }
    try {
      if (/^cid:/i.test(src)) { const a = cid.get(src.slice(4).replace(/^<|>$/g, '')); if (a) { bytes = Buffer.from(a.data, 'base64'); type = a.type; } }
      else if (/^https?:/i.test(src) && s.enabled !== false) {
        const r = await net.fetch(src, { headers: { 'User-Agent': 'Mozilla/5.0' }, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (r.ok) { type = r.headers.get('content-type') || ''; bytes = Buffer.from(await r.arrayBuffer()); }
      }
    } catch {}
    if (!bytes || bytes.length > 5e6) { repl.set(src, ''); continue; }
    let ok = bytes.length < 2500; // Zähl-Pixel und winzige Symbole
    if (!ok) { try { const r = await classifyBytes(bytes, type); ok = r.ok && verdictOf(r.scores) !== 'bad'; if (!ok && !r.ok) ok = !strict && !r.ausfall; } catch { ok = false; } }
    if (ok) { shown++; repl.set(src, `data:${/^image\//.test(type) ? type.split(';')[0] : 'image/png'};base64,${bytes.toString('base64')}`); }
    else { hidden++; repl.set(src, ''); }
  }
  const PH = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="40"><rect width="160" height="40" rx="8" fill="#f6ead2"/><text x="80" y="25" font-family="sans-serif" font-size="12" fill="#8a7a5f" text-anchor="middle">Bild ausgeblendet</text></svg>').toString('base64');
  html = html.replace(/(<img[^>]+src\s*=\s*["'])([^"']+)(["'])/gi, (m, a, src, b) => a + (repl.get(src) || PH) + b);
  html = html.replace(/url\(\s*["']?https?:[^)]*\)/gi, 'none');
  return { html, shown, hidden };
}
ipcMain.handle('mail', async (e, cmd, arg) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/mail')) return null;
  mailLoad(); arg = arg || {};
  const strict = s.strictness === 'strict' || riskNow(0);
  const sauber = m => !(s.enabled !== false && textfilter.bad((m.subject || '') + ' ' + (m.from.name || '') + ' ' + (m.vorschau || ''), strict));
  try {
    if (cmd === 'adressen') return ktAdressen();
    if (cmd === 'vorlage') { const q = pageQ.mail || ''; pageQ.mail = ''; return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q) ? q : ''; }
    if (cmd === 'konten') return mailLoad().konten.map(k => ({ id: k.id, user: k.user, aliase: k.aliase || [], name: k.name || '', titel: mailKurz(k), farbe: k.farbe, sym: MAIL_SYMBOLE.includes(k.sym) ? k.sym : 'buchstaben', ok: !!mailKonto(k.id), ungelesen: mailProKonto[k.id] || 0 }));
    if (cmd === 'preset') { const d = String(arg.user || arg || '').split('@')[1] || ''; const p = MAIL_PRESETS[d.toLowerCase()]; return p ? { imapHost: p[0], imapPort: p[1], smtpHost: p[2], smtpPort: p[3] } : null; }
    if (cmd === 'setKonto' && arg.user && arg.pass) {
      if (!safeStorage.isEncryptionAvailable()) return { ok: false, error: 'Verschlüsselung nicht verfügbar.' };
      const k = { name: String(arg.name || '').slice(0, 80), user: String(arg.user).trim(), imapHost: String(arg.imapHost || '').trim(), imapPort: +arg.imapPort || 993, smtpHost: String(arg.smtpHost || '').trim(), smtpPort: +arg.smtpPort || 587 };
      if (!k.user.includes('@')) return { ok: false, error: 'Bitte die ganze E-Mail-Adresse eingeben.' };
      const alt = mailAcc.konten.find(x => x.user.toLowerCase() === k.user.toLowerCase());
      const pass = String(arg.pass).trim();
      let t; try { t = await mailM().test({ ...k, pass }); } catch (err) { return { ok: false, error: mailErr(err, k.user) }; }
      const id = alt ? alt.id : 'k' + Date.now().toString(36);
      const neu = { ...(alt || {}), ...k, id, farbe: (alt && alt.farbe) || MAIL_FARBEN.find(f => !mailAcc.konten.some(x => x.farbe === f)) || MAIL_FARBEN[mailAcc.konten.length % MAIL_FARBEN.length], imapUser: t && t.imapUser && t.imapUser !== k.user ? t.imapUser : undefined, pass: safeStorage.encryptString(pass).toString('base64') };
      mailAcc.konten = alt ? mailAcc.konten.map(x => x.id === id ? neu : x) : [...mailAcc.konten, neu];
      mailSpeichern(); mailM().schliessen(id); setTimeout(mailPruefen, 500);
      return { ok: true, id };
    }
    // Weitere Adressen desselben Kontos (z. B. iCloud-Aliase): gleiche Anmeldung, kein Passwort nötig (Wunsch 18.12.)
    if (cmd === 'alias' && arg.id) {
      const a = String(arg.adresse || '').trim().toLowerCase();
      if (!arg.weg && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a)) return { ok: false, error: 'Bitte eine ganze E-Mail-Adresse eingeben.' };
      mailAcc.konten = mailAcc.konten.map(x => { if (x.id !== arg.id) return x; const l = (x.aliase || []).filter(y => y !== a); return { ...x, aliase: arg.weg ? l : (a === x.user.toLowerCase() ? l : [...l, a]) }; });
      mailSpeichern(); return { ok: true };
    }
    // Farbe und Symbol je Konto, damit man die Konten klar unterscheidet (Wunsch 19.12.)
    if (cmd === 'aussehen' && arg.id) { mailAcc.konten = mailAcc.konten.map(x => x.id === arg.id ? { ...x, ...(MAIL_FARBEN.includes(arg.farbe) ? { farbe: arg.farbe } : {}), ...(MAIL_SYMBOLE.includes(arg.sym) ? { sym: arg.sym } : {}) } : x); mailSpeichern(); return true; }
    // Eigene Ordner je Konto (für «Weitere Ordner»): { kontoId: [{ path, name }] }
    if (cmd === 'ordner') { const out = {}; await Promise.all(mailKonten().map(async k => { try { out[k.id] = await mailM().eigeneOrdner(k); } catch { out[k.id] = []; } })); return out; }
    if (cmd === 'umbenennen' && arg.id) { mailAcc.konten = mailAcc.konten.map(x => x.id === arg.id ? { ...x, titel: String(arg.titel || '').slice(0, 40) } : x); mailSpeichern(); return true; }
    if (cmd === 'abmelden' && arg.id) {
      mailAcc.konten = mailAcc.konten.filter(x => x.id !== arg.id); mailSpeichern(); mailM().schliessen(arg.id);
      const c = mailCacheLesen(); for (const key of Object.keys(c)) if (key.startsWith(arg.id + '|')) delete c[key]; mailCacheSchreiben('_', []);
      delete mailProKonto[arg.id]; setTimeout(mailPruefen, 300); return true;
    }
    if (cmd === 'liste') {
      // konto: id oder 'alle'; fach: 'INBOX' | 'drafts' | 'sent' | 'trash' | 'o:<Ordnerpfad>'. cache: true = sofort die gemerkte Liste
      const konten = arg.konto === 'alle' || !arg.konto ? mailKonten() : [mailKonto(arg.konto)].filter(Boolean);
      if (!konten.length) return { ok: false, error: 'Kein Mail-Konto eingerichtet.' };
      const fach = ['sent', 'trash', 'drafts'].includes(arg.fach) || (typeof arg.fach === 'string' && arg.fach.startsWith('o:') && arg.konto !== 'alle' && arg.fach.length < 300) ? arg.fach : 'INBOX';
      const key = (arg.konto || 'alle') + '|' + fach;
      if (arg.cache) return { ok: true, list: (mailCacheLesen()[key] || []), cache: true };
      let gefiltert = 0; const fehler = []; let out = [];
      await Promise.all(konten.map(async k => {
        try {
          const ordner = await mailM().ordnerFuer(k, fach); if (!ordner) return;
          const l = await mailM().list(k, ordner, 60);
          for (const m of l) { if (!sauber(m)) { gefiltert++; continue; }
            out.push({ konto: k.id, ordner, uid: m.uid, subject: m.subject, von: m.from.name || m.from.address || '', adresse: m.from.address || '', an: m.to, date: m.date, seen: m.seen, werbung: m.werbung || m.spam, vorschau: m.vorschau || '' }); }
        } catch (err) { fehler.push(mailErr(err, k.user)); }
      }));
      out.sort((x, y) => new Date(y.date) - new Date(x.date));
      if (!fehler.length || out.length) mailCacheSchreiben(key, out);
      return { ok: true, list: out, gefiltert, fehler };
    }
    const k = mailKonto(arg.konto) || mailKonten()[0];
    if (!k) return { ok: false, error: 'Kein Mail-Konto eingerichtet.' };
    if (cmd === 'lesen' && arg.uid) {
      // Erst beim Öffnen prüft Lumen Text und Bilder genau (Wunsch 18.12.: die Liste soll schnell da sein)
      const m = await mailM().get(k, arg.ordner || 'INBOX', arg.uid); if (!m) return { ok: false, error: 'Nicht gefunden.' };
      setTimeout(mailPruefen, 1500); // Zähler nachführen
      if (s.enabled !== false && textfilter.bad(m.subject + ' ' + (m.text || '').slice(0, 20000), strict)) { stats.pages++; countDay('pages'); noteBlocked('text', ''); return { ok: true, gesperrt: true, subject: '' }; }
      const c = m.html ? await mailCleanHtml(m) : { html: '', shown: 0, hidden: 0 };
      if (c.hidden) { stats.images += c.hidden; countDay('images'); }
      const links = []; const seen = new Set();
      for (const x of (m.html || '').matchAll(/<a\b[^>]*href\s*=\s*["'](https?:[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
        const t = x[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 80); if (seen.has(x[1]) || links.length >= 25) continue; seen.add(x[1]);
        let h = ''; try { h = new URL(x[1]).hostname.replace(/^www\./, ''); } catch { continue; } links.push({ url: x[1], text: t || h, host: h });
      }
      for (const x of (m.html ? [] : (m.text || '').matchAll(/https?:\/\/[^\s<>"']+/g))) { if (links.length < 25 && !seen.has(x[0])) { seen.add(x[0]); let h = ''; try { h = new URL(x[0]).hostname; } catch { continue; } links.push({ url: x[0], text: h, host: h }); } }
      return { ok: true, links, subject: m.subject, from: m.from, fromAddr: m.fromAddr, to: m.to, toAddr: m.toAddr || '', date: m.date, html: c.html, text: m.text || '', hidden: c.hidden, shown: c.shown, messageId: m.messageId, references: m.references, anListe: m.anListe, ccListe: m.ccListe, bccListe: m.bccListe, antwortAn: m.antwortAn,
        anhaenge: m.anhaenge.map(x => ({ i: x.i, name: mailAnh.name(x.name), size: x.size, art: mailAnh.art(x.name, x.type) })), konto: k.id, kontoUser: k.user };
    }
    if (cmd === 'loeschen' && arg.uid) { await mailM().loeschen(k, arg.ordner || 'INBOX', arg.uid); setTimeout(mailPruefen, 1500); return { ok: true }; }
    // Anhang der geöffneten Mail: prüfen (nur Bilder, bevor sie erscheinen), zeigen, in «Dokumente» öffnen, sichern
    if (cmd === 'anhangPruefen' || cmd === 'anhangZeigen' || cmd === 'anhangOeffnen' || cmd === 'anhangSichern') {
      const x = await mailAnhang(k, arg); if (!x) return { ok: false, error: 'Der Anhang ist nicht mehr da. Öffne die Mail nochmals.' };
      if (cmd === 'anhangSichern') { const r = await mailSichern(x); return { ok: r.ok, name: r.name, error: r.error, abgebrochen: r.abgebrochen }; }
      if (cmd === 'anhangOeffnen') {
        if (x.art !== 'seite') return { ok: false, error: MAIL_PROGRAMM };
        const r = await mailSichern(x); if (!r.ok) return { ok: false, error: r.error, abgebrochen: r.abgebrochen };
        dkLoad(); dkErlaubt.add(r.pfad); setTimeout(() => openPageQ('dokumente', r.pfad), 50); return { ok: true, name: r.name };
      }
      if (x.art !== 'bild') return { ok: x.art !== 'programm' };
      const r = await mailUrteil(x); if (!r.ok) return { ok: false, error: r.reason };
      if (cmd === 'anhangPruefen') return { ok: true };
      const t = /^image\/(png|jpeg|gif|webp|bmp|avif)$/i.test(x.type) ? x.type.toLowerCase() : 'image/' + ({ png: 'png', gif: 'gif', webp: 'webp', bmp: 'bmp', avif: 'avif' }[path.extname(x.name).slice(1).toLowerCase()] || 'jpeg');
      return { ok: true, url: `data:${t};base64,${x.content.toString('base64')}` };
    }
    // Dateien zum Senden: Die Seite kennt nur Nummer, Name und Grösse, der Inhalt bleibt hier
    if (cmd === 'dateiWaehlen') {
      const r = await dialog.showOpenDialog(win, { title: i18n.t('Datei anhängen'), properties: ['openFile', 'multiSelections'] });
      if (r.canceled) return { ok: true, liste: [] };
      const summe = r.filePaths.reduce((n, p) => { try { return n + fs.statSync(p).size; } catch { return n; } }, +arg.schon || 0);
      if (summe > mailAnh.MAX) return { ok: false, error: MAIL_ZU_GROSS };
      const ids = []; for (const p of r.filePaths) { try { ids.push(mailAusDazu(path.basename(p), fs.readFileSync(p))); } catch { return { ok: false, error: 'Die Datei konnte nicht gelesen werden.' }; } }
      return { ok: true, liste: mailAusListe(ids) };
    }
    if (cmd === 'anhaengeVon' && arg.uid) { // beim Weiterleiten und beim Weiterschreiben eines Entwurfs; Gesperrtes bleibt weg
      const ids = []; let weg = 0;
      for (const i of (Array.isArray(arg.nur) ? arg.nur : []).slice(0, 50)) { const x = await mailAnhang(k, { ...arg, i }); if (!x) continue; if (!arg.entwurf && (x.art === 'programm' || (x.art === 'bild' && !(await mailUrteil(x)).ok))) { weg++; continue; } ids.push(mailAusDazu(x.name, x.content, x.type)); }
      return { ok: true, liste: mailAusListe(ids), weg };
    }
    if (cmd === 'anhangWeg') { if (arg.alle) mailAus.clear(); else mailAus.delete(arg.id); return true; }
    if (cmd === 'senden' && (arg.to || arg.cc || arg.bcc)) {
      const x = mailInhalt(k, arg); if (x.zuGross) return { ok: false, error: MAIL_ZU_GROSS }; if (x.fehlt) return { ok: false, error: MAIL_FEHLT };
      await mailM().send(k, { ...x.m, inReplyTo: arg.inReplyTo, references: arg.references });
      if (arg.entwurf && arg.entwurf.uid) mailM().entwurfWeg(k, String(arg.entwurf.ordner || ''), +arg.entwurf.uid).catch(() => {});
      return { ok: true };
    }
    if (cmd === 'entwurf') {
      const x = mailInhalt(k, arg); if (x.zuGross) return { ok: false, error: MAIL_ZU_GROSS }; if (x.fehlt) return { ok: false, error: MAIL_FEHLT };
      try { await mailM().entwurfSichern(k, { ...x.m, alt: arg.alt && arg.alt.uid ? { ordner: String(arg.alt.ordner || ''), uid: +arg.alt.uid } : null }); }
      catch (err) { if (err && err.keinOrdner) return { ok: false, error: err.message }; throw err; }
      return { ok: true };
    }
  } catch (err) { return { ok: false, error: mailErr(err, arg && mailKonto(arg.konto) ? mailKonto(arg.konto).user : '') }; }
  return null;
});

function openDiary() { diaryWin = innerPage('tagebuch'); }
function openSettings(abschnitt) { if (s.kind) { settingsWin = innerPage('kind', '#eltern'); return; } settingsWin = innerPage('settings', typeof abschnitt === 'string' && /^s-[a-z]+$/.test(abschnitt) ? '#' + abschnitt : ''); }

const LIST_KEYS = ['allowlist', 'blocklist', 'focusSites'];
const BOOL_KEYS = ['betrugWarnung', 'messengerPruefen', 'bildschirmPruefung', 'zuhauseSchutz', 'vpnSperren', 'fremdeBrowserSperren', 'youtubeRuhig', 'shopMode', 'riskLearning', 'enabled', 'blockDomains', 'blockExtended', 'blockKeywords', 'safeSearch', 'imageFilter', 'videoFilter', 'textFilter', 'systemWide', 'focusGuard', 'versuchePause'];
function normDomain(d) {
  d = String(d || '').trim().toLowerCase();
  try { if (d.includes('://')) d = new URL(d).hostname; } catch { return ''; }
  d = d.replace(/^\*\./, '').replace(/^www\./, '').replace(/\/.*$/, '');
  return /^[a-z0-9.-]+\.[a-z0-9-]+$/.test(d) ? d : '';
}

// ---------- Handy eines Kindes (Android, lib/kinder.js; am iPhone Kinder.swift) ----------
const kindWeg = name => !!s && !!s.kind && kinder.versteckt(s.kind).includes(name);
let kindNeu = null;    // gescannter Code der Eltern, bis der Schutz eingerichtet ist (nur im Speicher)
let kindDarfBis = 0;   // aus den offenen Einstellungen: dieses Handy darf zum Handy eines Kindes werden
let kindTeilen = async text => { clipboard.writeText(text); return true; };  // Android ersetzt es durch «Teilen»
let kindBereit = async () => {};
let kindMelden = () => {};                                                   // Android: Löschschutz freischalten und aufheben
const kindSchluessel = () => { try { return fs.readFileSync(settings.REMOTE_KEY, 'utf8').trim().split(/\s+/).filter(Boolean); } catch { return []; } };
const kindId = hex => begleiterKennung(Buffer.from(hex, 'hex'));
async function kindSichern(p) {
  try { await settings.save({ ...s, ...kinder.einstellungen(p), kind: p }); } catch (err) { return { ok: false, error: 'Nicht gespeichert: ' + err.message }; }
  s = settings.load(); cache.clear();
  broadcast('settings-changed', publicSettings()); checkTime(); try { layout(); } catch {} lookBroadcast();
  return { ok: true };
}
function kindSehen(wc) { // für die Seite: Regeln und Eltern, nie ein Schlüssel
  const p = kindNeu ? kinder.profilAus(kindNeu) : s.kind;
  return { ok: true, aktiv: !!s.kind, neu: !!kindNeu, offen: !!s.kind && isUnlocked(wc), profil: p && { ...p, frei: undefined, offen: kinder.immerOffen(p) } };
}
async function kindScan(wc, text) {
  const c = kinder.lesen(text);
  if (c.fehler) return { ok: false, error: c.fehler === 'abgelaufen' ? 'Dieser Code ist abgelaufen. Tippe auf dem Handy der Eltern auf «Neuen Code zeigen».' : 'Das ist kein Code der Eltern aus Lumen.' };
  if (!s.kind) {
    if (s.setupDone && kindDarfBis < Date.now()) return { ok: false, error: 'Öffne zuerst die Einstellungen mit dem Passwort.' };
    kindNeu = c; kindMelden('einrichten');
    return kindSehen(wc);
  }
  if (s.kind.eltern.some(x => x.id === c.id)) { const r = await kindSichern(kinder.erneuern(s.kind, c)); return r.ok ? { ...kindSehen(wc), geaendert: true } : r; }
  if (!isUnlocked(wc)) return { ok: false, error: 'Dieser Code gehört zu einer neuen Begleitperson. Öffne zuerst die Einstellungen mit dem Eltern-Code.' };
  if (s.kind.eltern.length >= kinder.MAX_ELTERN) return { ok: false, error: 'Das hat nicht geklappt.' };
  try { await settings.saveRemoteKey([...kindSchluessel(), c.key].join('\n')); } catch { return { ok: false, error: 'Das hat nicht geklappt.' }; }
  const r = await kindSichern({ ...s.kind, eltern: [...s.kind.eltern, kinder.elternteil(c, Date.now())] });
  return r.ok ? { ...kindSehen(wc), weitere: true } : r;
}
// Schutz einrichten. Das Passwort ist zufällig und niemandem bekannt: Die Einstellungen öffnet nur noch ein Code der Eltern.
async function kindFertig(wc) {
  if (!kindNeu) return { ok: false, error: 'Scanne zuerst den Code der Eltern.' };
  const c = kindNeu, vorher = s, p = kinder.profilAus(c);
  const next = settings.withPin({ ...s, ...kinder.einstellungen(p), kind: p, quietFrom: '', quietTo: '', browserMinutes: 0, setupDone: true }, crypto.randomBytes(20).toString('hex'));
  try {
    await kindBereit(); // wirft, wenn Lumen-Wächter oder Löschschutz fehlen
    if (settings.isProtected()) await settings.unprotect(); // bisheriger Schutz eines Erwachsenen samt Vertrauensperson
    // Der Schlüssel zuerst: Sonst gäbe es nach einem Absturz einen Schutz, den niemand öffnen kann
    fs.mkdirSync(settings.SYSTEM_DIR, { recursive: true }); await settings.saveRemoteKey(c.key);
    s = next; await settings.protect(next, '');
  } catch (err) { if (!settings.isProtected()) try { await settings.removeRemoteKey(); } catch {} s = vorher; return { ok: false, error: err.message }; }
  s = settings.load(); fernSchreiben(null); kindNeu = null; kindDarfBis = 0; unlockedUntil.clear(); cache.clear();
  anfragen = {}; anfragenFile = path.join(app.getPath('userData'), 'anfragen.json'); anfragenSave();
  broadcast('settings-changed', publicSettings()); lookBroadcast();
  return kindSehen(wc);
}
async function kindBeenden() { // Tagebuch und Notizen bleiben, danach beginnt Lumen wieder bei der Einrichtung
  try { await settings.unprotect(); await settings.save({ ...settings.DEFAULTS }); } catch (err) { return { ok: false, error: 'Nicht möglich: ' + err.message }; }
  s = settings.load(); unlockedUntil.clear(); cache.clear(); anfragen = {}; anfragenSave(); kindMelden('ende');
  broadcast('settings-changed', publicSettings()); lookBroadcast();
  setTimeout(() => { closeInner(); startNeuLaden(); openWizard(); }, 300);
  return { ok: true };
}
ipcMain.handle('kind', async (e, cmd, arg) => {
  const wc = e.sender;
  if (!plattform.ANDROID || !(wc.getURL() || '').startsWith('lumen://app/kind')) return null;
  switch (cmd) {
    case 'info': return kindSehen(wc);
    case 'scan': return kindScan(wc, arg);
    case 'fertig': return kindFertig(wc);
    case 'abbrechen': kindNeu = null; if (wizardWin && wc === wizardWin.webContents) wizardWin.loadURL('lumen://app/wizard.html'); else closeInner(); return { ok: true };
    case 'starten': if (wizardWin && !wizardWin.isDestroyed() && wc === wizardWin.webContents) wizardWin.close(); else closeInner(); startNeuLaden(); return { ok: true };
    case 'code': {
      const r = await codeFragen(String(arg || '').replace(/\s/g, ''));
      if (r !== 'ok') { await new Promise(x => setTimeout(x, 1500)); return { ok: false, error: pinFehler(r) || 'Der Code stimmt nicht. Schau noch einmal genau hin.' }; }
      unlockedUntil.set(wc.id, Date.now() + 10 * 60000);
      return kindSehen(wc);
    }
  }
  if (!s.kind || !isUnlocked(wc)) return { ok: false, error: 'Gesperrt' };
  switch (cmd) {
    case 'sperren': unlockedUntil.delete(wc.id); return kindSehen(wc);
    case 'aendern': { const r = await kindSichern(kinder.aendern(s.kind, arg || {})); return r.ok ? kindSehen(wc) : r; }
    case 'apps': return { ok: true, apps: (await listMacApps()).map(a => ({ name: a.name, label: a.label, icon: a.icon, bilder: a.bilder, gewaehlt: (s.kind.apps || []).includes(a.name), fest: a.blocked && !(s.kind.apps || []).includes(a.name) })) };
    case 'elternWeg': {
      if (s.kind.eltern.length < 2) return { ok: false, error: 'Das hat nicht geklappt.' };
      try { await settings.saveRemoteKey(kindSchluessel().filter(k => kindId(k) !== arg).join('\n')); } catch { return { ok: false, error: 'Das hat nicht geklappt.' }; }
      const r = await kindSichern({ ...s.kind, eltern: s.kind.eltern.filter(x => x.id !== arg) }); return r.ok ? kindSehen(wc) : r;
    }
    case 'beenden': return kindBeenden();
  }
  return null;
});
// «Eltern fragen»: Das Kind schickt den Link selbst (Nachrichten, WhatsApp …). Es geht nur mit, was in kinder.anfrage steht.
async function kindFragen(wc, arg) {
  const url = lastBlocked.get(wc.id); let host = ''; try { host = new URL(url).hostname; } catch {}
  if (!host) return { ok: false, error: 'Keine gesperrte Seite gefunden.' };
  const art = String(arg.art || ''), A = anfragenLoad(), ziel = kinder.ziel(host);
  const q = A[url] && A[url].ziel === ziel && A[url].art === art ? A[url] : { a: crypto.randomBytes(8).toString('hex'), ziel, art, at: Date.now() };
  A[url] = q; anfragenSave();
  const o = kinder.anfrage(s.kind, q, url, art, arg.grund);
  const text = [i18n.t(`Darf ich ${ziel} öffnen?`), o.g, i18n.t('Zum Antworten auf den Link tippen:'), begleiter.BASE + 'begleiter/#a=' + begleiter.enc(o)].filter(Boolean).join('\n');
  return { ok: !!(await kindTeilen(text)) };
}
// Code der Eltern: Antwort auf eine Anfrage (1 Stunde oder immer) oder ihr laufender Code (diese Seite, 1 Stunde)
async function kindFreigeben(wc, arg) {
  const code = String(arg.pin || '').replace(/\s/g, ''), jetzt = lastBlocked.get(wc.id), A = anfragenLoad();
  if (!/^\d{6}$/.test(code)) return { ok: false, error: 'Der Code hat 6 Ziffern.' };
  const l = Object.entries(A).sort((x, y) => (y[0] === jetzt) - (x[0] === jetzt) || y[1].at - x[1].at).slice(0, 30);
  const r = await settings.waechterFrage({ cmd: 'freigabeCode', code, l: l.map(([, q]) => ({ a: q.a, z: q.ziel })) });
  if (!['ok', 'stunde', 'immer'].includes(r.ergebnis)) { await new Promise(x => setTimeout(x, 1500)); return { ok: false, error: pinFehler(r.ergebnis) || 'Der Code stimmt nicht. Schau noch einmal genau hin.' }; }
  const treffer = r.ergebnis !== 'ok' && l.find(([, q]) => q.a === r.a), url = treffer ? treffer[0] : jetzt;
  if (!url) return { ok: false, error: 'Keine gesperrte Seite gefunden.' };
  const ziel = treffer ? treffer[1].ziel : kinder.ziel(new URL(url).hostname);
  const text = treffer ? treffer[1].art === 'text' : /#text$/.test(wc.getURL());
  if (treffer) { delete A[url]; anfragenSave(); } // jede Antwort gilt nur einmal
  const g = await kindSichern(kinder.oeffnen(s.kind, ziel, r.ergebnis === 'immer', text)); if (!g.ok) return g;
  lastBlocked.delete(wc.id); setImmediate(() => { if (!wc.isDestroyed()) wc.loadURL(url); });
  return { ok: true };
}

ipcMain.handle('settings', async (e, cmd, arg) => {
  const wc = e.sender;
  switch (cmd) {
    case 'kindStart': // aus den offenen Einstellungen: dieses Handy zum Handy eines Kindes machen
      if (!plattform.ANDROID || s.kind || !isUnlocked(wc)) return { ok: false, error: 'Gesperrt' };
      kindDarfBis = Date.now() + 15 * 60000; innerPage('kind', '#neu'); return { ok: true };
    case 'get': return { ...publicSettings(), unlocked: isUnlocked(wc), usage: usageInfo(), erkannt: (settings.readUsage().erkannt || []).slice(0, 8), festplatte: festplatteVerschluesselt() };
    case 'adminStatus': { // nur lesen: ist das eigene Konto Admin, welche anderen Admin-Konten gibt es
      if (plattform.WIN) return { win: true, admin: await adminAbgeben.istAdmin(), andere: [] };
      if (process.platform !== 'darwin') return { admin: false, andere: [] };
      const admin = await adminAbgeben.istAdmin();
      return { admin, andere: admin && isUnlocked(wc) ? await adminAbgeben.andereAdmins() : [] };
    }
    case 'adminAbgeben': {
      if (!isUnlocked(wc)) return { ok: false, error: 'Zuerst mit dem Passwort der Vertrauensperson entsperren.' };
      const r = await adminAbgeben.abgeben(settings.runAsAdmin, { neu: !!(arg && arg.neu), konto: arg && arg.konto, passwort: arg && arg.passwort, eigenesPasswort: arg && arg.eigenesPasswort });
      return r;
    }
    case 'openBenutzer': // harmlos: öffnet nur die Systemeinstellungen «Benutzer:innen & Gruppen» bzw. in Windows die Konten
      if (process.platform === 'darwin') shell.openExternal('x-apple.systempreferences:com.apple.preferences.users');
      else if (plattform.WIN) shell.openExternal('ms-settings:otherusers');
      return { ok: true };
    case 'openFileVault': // harmlos: öffnet nur die Systemeinstellungen (auch im Einrichtungs-Assistenten)
      if (process.platform === 'darwin') shell.openExternal('x-apple.systempreferences:com.apple.preference.security?FileVault');
      else if (plattform.WIN) shell.openExternal('ms-settings:deviceencryption');
      return { ok: true };
    case 'unlock': {
      const r = await settings.checkPinAsync(s, arg);
      const ok = r === true;
      if (ok) unlockedUntil.set(wc.id, Date.now() + 10 * 60000);
      else await new Promise(r => setTimeout(r, 1500));
      return pinFehler(r) ? { ok, error: pinFehler(r) } : { ok };
    }
    case 'pinVergessen': { // Passwort vergessen: neuer Wert mit Freigabe-Code aus dem Begleiter (prüft allein der Wächter)
      const code = String(arg && arg.code || '').replace(/\s/g, ''), pin = String(arg && arg.pin || '');
      if (pin.length < 4) return { ok: false, error: 'Das Passwort braucht mindestens 4 Zeichen.' };
      if (!/^\d{6}$/.test(code)) return { ok: false, error: 'Bitte den 6-stelligen Code aus dem Begleiter eingeben.' };
      if (!plattform.SCHUTZ || !settings.isProtected() || !settings.daemonInstalled()) return { ok: false, error: 'Freigabe-Codes gibt es erst im geschützten Modus. Bitte das Administrator-Passwort des Macs nehmen.' };
      const r = await settings.waechterFrage({ cmd: 'pinNeu', code, pin });
      if (r.ergebnis === 'ok') { s = settings.load(); unlockedUntil.set(wc.id, Date.now() + 10 * 60000); return { ok: true }; }
      await new Promise(x => setTimeout(x, 1500));
      if (r.ergebnis === 'keinSchluessel') return { ok: false, error: 'Es sind noch keine Freigabe-Codes eingerichtet. Bitte das Administrator-Passwort des Macs nehmen.' };
      return { ok: false, error: pinFehler(r.ergebnis) || 'Der Code stimmt nicht. Bitte einen frischen Code aus dem Begleiter nehmen.' };
    }
    case 'pinVergessenAdmin': { // Passwort vergessen: neuer Wert mit dem Administrator-Passwort des Macs (macOS fragt selbst)
      const pin = String(arg && arg.pin || '');
      if (pin.length < 4) return { ok: false, error: 'Das Passwort braucht mindestens 4 Zeichen.' };
      // Android kennt kein Administrator-Passwort: dort setzt nur die Vertrauensperson mit ihrem Code ein neues Passwort
      if (plattform.ANDROID) return { ok: false, error: 'Auf dem Handy bitte den Code aus dem Begleiter nehmen.' };
      // Windows fragt in einem Administrator-Konto nur «Ja/Nein», nicht nach dem Passwort. Darum geht dieser Weg nur im
      // Standardkonto, wo die Vertrauensperson ihr Administrator-Passwort wirklich eingeben muss.
      if (plattform.WIN && (!settings.isProtected() || await adminAbgeben.istAdmin())) return { ok: false, error: 'Unter Windows bitte den Code aus dem Begleiter nehmen.' };
      // Sind Freigabe-Codes eingerichtet, setzt nur die Vertrauensperson ein neues Passwort (mit ihrem Code).
      // Sonst könnte jeder mit dem Administrator-Passwort den Schutz übernehmen.
      if (settings.isProtected() && fs.existsSync(settings.REMOTE_KEY)) return { ok: false, error: 'Ein neues Passwort gibt es nur mit einem Code aus dem Begleiter der Vertrauensperson.' };
      try {
        if (!settings.isProtected()) await settings.adminBestaetigen('Lumen: Für ein neues Passwort der Vertrauensperson ist das Administrator-Passwort dieses Macs nötig.');
        await settings.save(settings.withPin(settings.isProtected() ? { ...s } : s, pin));
      } catch (err) { return { ok: false, error: /abgebrochen/.test(err.message) ? 'Abgebrochen.' : 'Nicht gespeichert: ' + err.message }; }
      s = settings.load(); unlockedUntil.set(wc.id, Date.now() + 10 * 60000);
      return { ok: true };
    }
    case 'lock': unlockedUntil.delete(wc.id); return { ok: true };
    case 'report': { if (!isUnlocked(wc)) return { ok: false }; const r = weekReport(); const p = riskProfile(); return { ok: true, report: r, text: i18n.t(reportText(r)), risk: describeSlots(p) }; }
    case 'apps': {
      if (!isUnlocked(wc)) return { ok: false };
      return { ok: true, apps: plattform.WIN ? await listWinApps() : await listMacApps() };
    }
    case 'remoteSetup': {
      if (!isUnlocked(wc)) return { ok: false, error: 'Gesperrt' };
      if (!plattform.SCHUTZ || !settings.isProtected() || !settings.daemonInstalled()) return { ok: false, error: 'Dafür muss zuerst der geschützte Modus eingerichtet sein.' };
      const key = crypto.randomBytes(20);
      try { await settings.saveRemoteKey(key.toString('hex')); } catch (err) { return { ok: false, error: 'Nicht eingerichtet: ' + err.message }; }
      const b32 = totp.base32(key); bgKennungMerken(key);
      return { ok: true, begleiter: `${begleiter.BASE}#k=${b32}&n=${encodeURIComponent(begleiterName())}`, uri: `otpauth://totp/Lumen:Freigabe?secret=${b32}&issuer=Lumen&algorithm=SHA1&digits=6&period=30`, key: b32.match(/.{1,4}/g).join(' ') };
    }
    case 'begleiterLink': { // bestehenden Schlüssel nochmals als Begleiter-QR zeigen (Code-App bleibt gültig)
      if (!isUnlocked(wc)) return { ok: false, error: 'Gesperrt' };
      if (!fs.existsSync(settings.REMOTE_KEY)) return { ok: false, error: 'Zuerst die Freigabe-Codes einrichten.' };
      try { const key = await settings.readRemoteKey(); const b32 = totp.base32(key); bgKennungMerken(key); return { ok: true, begleiter: `${begleiter.BASE}#k=${b32}&n=${encodeURIComponent(begleiterName())}`, key: b32.match(/.{1,4}/g).join(' ') }; }
      catch (err) { return { ok: false, error: /abgebrochen/.test(err.message) ? 'Abgebrochen.' : 'Nicht möglich: ' + err.message }; }
    }
    case 'remoteRemove': {
      if (!isUnlocked(wc)) return { ok: false, error: 'Gesperrt' };
      try { await settings.removeRemoteKey(); } catch (err) { return { ok: false, error: err.message }; }
      return { ok: true };
    }
    case 'removalGet': return removalInfo();
    case 'removalStart': case 'removalCancel': case 'removalSend': case 'removalCode': {
      const info = removalInfo();
      if (!info.protected || !info.inbox) return { ok: false, error: 'Der Schutz vor dem Entfernen ist auf diesem Mac nicht eingerichtet.' };
      if (!info.watcher) return { ok: false, error: 'Der Lumen-Wächter antwortet gerade nicht. Bitte in einer Minute nochmals versuchen.' };
      try {
        if (cmd === 'removalStart') { removalJob({ cmd: 'start' }); await removalWait(st => st && st.status); }
        if (cmd === 'removalCancel') { removalJob({ cmd: 'abbrechen' }); await removalWait(st => !st); }
        if (cmd === 'removalSend') {
          const st = info.state; if (!st || st.status !== 'wartet' && st.status !== 'gesendet') return { ok: false, error: 'Kein Antrag offen.' };
          if (st.status === 'wartet' && Date.now() < st.readyAt) return { ok: false, error: 'Die Bedenkzeit ist noch nicht vorbei.' };
          if (st.status === 'wartet') { removalJob({ cmd: 'senden' }); await removalWait(x => x && x.status === 'gesendet'); }
          const text = await removalText(info.codes);
          if (arg === 'copy') clipboard.writeText(text);
          else if (info.email) shell.openExternal(`mailto:${encodeURIComponent(info.email)}?subject=${encodeURIComponent(i18n.t('Lumen: Antrag zum Entfernen'))}&body=${encodeURIComponent(text)}`);
          else clipboard.writeText(text);
        }
        if (cmd === 'removalCode') {
          const before = (info.state && info.state.antwort && info.state.antwort.at) || 0;
          removalJob({ cmd: 'code', code: String(arg || '').replace(/\D/g, '').slice(0, 6) });
          const st = await removalWait(x => !x || x.status === 'bestaetigt' || (x.antwort && x.antwort.at > before));
          if (st && st.status === 'gesendet' && !(st.antwort && st.antwort.at > before)) return { ok: false, error: 'Der Lumen-Wächter antwortet gerade nicht. Bitte in einer Minute nochmals versuchen.' }; // nicht die Antwort auf den letzten Code nochmals zeigen
          if (st && st.antwort && st.antwort.ergebnis === 'falsch') return { ok: false, error: 'Dieser Code stimmt nicht oder ist abgelaufen. Lass dir den neuesten nennen. Klappt es wieder nicht: Stimmt die Uhrzeit an diesem Mac, und ist im Begleiter dein Name gewählt?' };
          if (st && st.antwort && st.antwort.ergebnis === 'zuviele') return { ok: false, error: 'Zu viele falsche Codes. Bitte in einer Stunde nochmals.' };
        }
      } catch (err) { return { ok: false, error: 'Nicht möglich: ' + err.message }; }
      return { ok: true, ...removalInfo() };
    }
    case 'openScreenTime': if (!isUnlocked(wc)) return { ok: false }; shell.openExternal('x-apple.systempreferences:com.apple.Screen-Time-Settings.extension'); return { ok: true };
    case 'sendReport': if (!isUnlocked(wc)) return { ok: false }; return { ok: await sendReport(true) };
    case 'webapps': { // Vertrauensperson: gängige Web-Apps hinzufügen oder entfernen (Wunsch 18.12.)
      if (!isUnlocked(wc) || !arg) return { ok: false };
      const fehler = [];
      for (const k of (Array.isArray(arg.an) ? arg.an : []).slice(0, 30)) { const r = await webAppNeu({ k: String(k) }, true); if (!r.ok && !/schon da/.test(r.fehler || '')) fehler.push(r.fehler); }
      for (const id of (Array.isArray(arg.weg) ? arg.weg : [])) webAppWeg(String(id));
      waGeaendert(); broadcast('settings-changed', publicSettings());
      return { ok: !fehler.length, fehler: fehler[0] || '' };
    }
    case 'save': {
      if (!isUnlocked(wc)) return { ok: false, error: 'Gesperrt' };
      const next = { ...s };
      const p = arg.patch || {};
      for (const k of BOOL_KEYS) if (k in p) next[k] = !!p[k];
      if (p.strictness === 'strict' || p.strictness === 'normal') next.strictness = p.strictness;
      for (const k of LIST_KEYS) if (Array.isArray(p[k])) next[k] = [...new Set(p[k].map(normDomain).filter(Boolean))];
      if (Array.isArray(p.blockedApps)) next.blockedApps = [...new Set(p.blockedApps.map(a => String(a).trim().replace(/\.app$/i, '')).filter(Boolean))];
      if (Array.isArray(p.appAusnahmen)) next.appAusnahmen = [...new Set(p.appAusnahmen.map(a => String(a).trim().replace(/\.(app|exe)$/i, '').slice(0, 80)).filter(Boolean))].slice(0, 50);
      if (plattform.ANDROID && 'appBilderAn' in p) { next.appBilderAn = !!p.appBilderAn; if (Array.isArray(p.appBilderApps)) next.appBilderApps = [...new Set(p.appBilderApps.filter(a => typeof a === 'string' && /^[\w.]{3,150}$/.test(a)))].slice(0, 200); }
      if (Array.isArray(p.appLimits)) next.appLimits = p.appLimits.filter(l => l && l.app).map(l => ({ app: String(l.app).trim().replace(/\.app$/i, ''), minutes: Math.max(0, Math.round(+l.minutes || 0)) }));
      if ('atemAb' in p) next.atemAb = [2, 3, 5].includes(+p.atemAb) ? +p.atemAb : 3;
      if (Array.isArray(p.atemSeiten)) next.atemSeiten = Object.keys(atemLib.GRUPPEN).filter(g => p.atemSeiten.includes(g));
      for (const k of ['focusMinutes', 'focusLongMinutes']) if (k in p) next[k] = Math.max(0, Math.min(600, Math.round(+p[k] || 0)));
      if ('browserMinutes' in p) next.browserMinutes = Math.max(0, Math.round(+p.browserMinutes || 0));
      for (const k of ['quietFrom', 'quietTo', 'eveningFrom', 'eveningTo']) if (k in p) next[k] = /^\d{1,2}:\d{2}$/.test(p[k]) ? p[k] : '';
      if ('reportEmail' in p) next.reportEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(p.reportEmail).trim()) ? String(p.reportEmail).trim() : '';
      if ('reportDay' in p) next.reportDay = Math.max(0, Math.min(6, Math.round(+p.reportDay || 0)));
      if (Array.isArray(p.messenger)) { next.messenger = [...new Set(p.messenger.filter(m => MESSENGER.includes(m)))]; for (const m of next.messenger) if (!messengerAn().includes(m)) wzNeuDazu(m); setTimeout(() => messengerSymboleHolen().catch(() => {}), 3000); }
      if ('telegramNurKontakte' in p) next.telegramNurKontakte = !!p.telegramNurKontakte;
      for (const [id, [k]] of Object.entries(dienste.KURZ_JE)) if (k in p) next[k] = dienste.kurzMinuten(p, id);
      if (p.dienstRegeln && typeof p.dienstRegeln === 'object') next.dienstRegeln = dienste.regelnSaeubern(p.dienstRegeln);
      if (p.modus === 'glaube' || p.modus === 'kampf') next.modus = p.modus;
      if (p.setupDone) { if (!s.setupDone && !Array.isArray(wzLaden().start)) { wzCache = WZ_STANDARD.slice(); wzSpeichern(); } next.setupDone = true; }
      let final = next;
      const fv = arg.fern === true ? fernLesen() : null; // Einrichtung: Passwort aus der Verbindung aus der Ferne
      if (fv && fv.key) final = settings.withPin(next, fv.pw);
      else if (typeof arg.newPin === 'string') {
        if (arg.newPin && arg.newPin.length < 4) return { ok: false, error: 'Das Passwort braucht mindestens 4 Zeichen.' };
        final = settings.withPin(next, arg.newPin);
      }
      try { await settings.save(final); } catch (err) { return { ok: false, error: 'Nicht gespeichert: ' + err.message }; }
      if (plattform.ANDROID && p.setupDone && wizardWin && !wizardWin.isDestroyed() && wc === wizardWin.webContents) try { sicher.schreiben(einrichtungOffen(), JSON.stringify({ seit: Date.now() })); } catch {}
      noteSettingsChange(s, final);
      s = settings.load();
      if (typeof arg.newPin === 'string' && arg.newPin) fernSchreiben(null); // neues Passwort vor Ort: ein offener Link gilt nicht mehr
      if (fv && fv.key) { fernSchreiben({ ...fv, pwDa: true }); unlockedUntil.set(wc.id, Date.now() + 10 * 60000); }
      if (typeof arg.newPin === 'string' && arg.newPin) unlockedUntil.set(wc.id, Date.now() + 10 * 60000);
      cache.clear();
      broadcast('settings-changed', publicSettings());
      checkTime(); try { layout(); } catch {}
      if (abLaden().bereiche.schutz) abBald(); // Schutz-Abgleich: Änderung bald an die anderen Geräte
      lookBroadcast(); try { nachrHintergrund(); } catch {}
      return { ok: true };
    }
    case 'fern': return fernBefehl(wc, arg);
    case 'protect': {
      const fv = fernLesen();
      if (!isUnlocked(wc) && !(fv && fv.key && !settings.isProtected())) return { ok: false, error: 'Gesperrt' };
      if (!plattform.SCHUTZ) return { ok: false, error: 'Nur auf dem Mac und unter Windows möglich.' };
      if (!s.pinHash) return { ok: false, error: 'Bitte zuerst ein Passwort festlegen.' };
      const appPath = plattform.appAusExe(process.execPath);
      if (!plattform.amRichtigenOrt(appPath)) return { ok: false, error: plattform.WIN ? 'Bitte Lumen zuerst mit dem Installationsprogramm (Lumen-Windows-Setup.exe) installieren.' : 'Bitte Lumen zuerst in den Ordner «Programme» verschieben.' };
      try { await settings.protect(s, appPath); } catch (err) { return { ok: false, error: 'Nicht eingerichtet: ' + err.message }; }
      s = settings.load();
      if (fv && fv.key) try { await fernAnwenden(); } catch {} // sonst bleibt «Fertig verbinden» offen
      return { ok: true, fern: !!(fv && fv.key), fernOffen: !!fernLesen() };
    }
    case 'unprotect': {
      if (!isUnlocked(wc)) return { ok: false, error: 'Gesperrt' };
      try { await settings.unprotect(); } catch (err) { return { ok: false, error: err.message }; }
      s = settings.load();
      return { ok: true };
    }
  }
});

// ---------- Darstellung (persönlich, ohne Passwort): Abendmodus, Schrift, Animationen, Startbild, Sprache ----------
const LOOK_DEFAULT = { ausrichtung: 'katholisch', thema: 'creme', stil: 'warm', farbe: 'gold', dichte: 'normal', illu: true, uhr: 'digital', abend: 'aus', abendAb: '20:00', schrift: 'normal', kontrast: false, anim: true, bild: '', bildArt: 'fest', sprache: 'de', wischen: true };
const LOOK_BILDER = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'ui', 'bilder', 'liste.json'), 'utf8')); } catch { return []; } })();
// Regeln für «Wechselt von selbst» (ui/hintergrund.js): gleiche Datei wie auf der Startseite, damit das Öffnen dasselbe Bild zeigt
const HINTERGRUND = require('./ui/hintergrund.js');
const lookThemen = () => { const m = {}; const t = fs.readFileSync(path.join(__dirname, 'ui', 'bilder.js'), 'utf8'); require('vm').runInNewContext(t, { window: m }); return m; };
let lookCache = null;
// Vorname für den Gruss: selbst eingetragen, sonst aus dem Mac-Benutzerkonto (vollständiger Name)
let nameAuto = null;
function macVorname() {
  if (nameAuto !== null) return nameAuto;
  nameAuto = '';
  try { if (process.platform === 'darwin') nameAuto = String(require('child_process').execFileSync('/usr/bin/id', ['-F'], { timeout: 2000 })).trim().split(/\s+/)[0] || ''; } catch {}
  // Windows: Kontoname, wenn er wie ein Vorname aussieht (z. B. «Anna», nicht «anna.m» oder «PC-Nutzer»)
  if (plattform.WIN) { const u = (() => { try { return os.userInfo().username; } catch { return ''; } })(); nameAuto = /^[A-ZÄÖÜ][a-zäöüéèàç]{1,20}$/.test(u) ? u : ''; }
  if (/^(root|admin|administrator|user|benutzer)$/i.test(nameAuto)) nameAuto = '';
  return nameAuto.slice(0, 30);
}
function lookOut() { const l = lookLoad(); return { ...l, ...eigenOut(), modus: (s && s.modus) || 'kampf', anzeigeName: l.name != null ? l.name : (pfS().available() && pfS().vorname()) || macVorname(), bilder: LOOK_BILDER }; }
// Eigenes Foto als Hintergrund (22.12.): bleibt als eigene Datei auf diesem Gerät. Nicht im Abgleich und nicht in der Umzugsdatei.
const eigenDatei = () => path.join(app.getPath('userData'), 'hintergrund-eigen.jpg');
function eigenOut() { // Adresse mit Änderungszeit, damit ein neues Foto sofort erscheint; mass = [Schleier, Bildmitte] in Prozent
  try { return { eigenesFoto: '/__eigen/' + Math.round(fs.statSync(eigenDatei()).mtimeMs) + '.jpg', eigenesMass: lookLoad().eigenMass || [55, 40] }; } catch { return { eigenesFoto: '', eigenesMass: null }; }
}
function serveEigen() {
  try { return new Response(fs.readFileSync(eigenDatei()), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' } }); } catch { return new Response('', { status: 404 }); }
}
// Speichert das Foto erst nach dem Bildfilter, auch wenn er gerade aus ist (wie beim Profilbild) → true, false oder 'gesperrt'
async function eigenSetzen(arg) {
  if (arg === '') {
    try { fs.rmSync(eigenDatei(), { force: true }); } catch { return false; }
    lookSpeichern({ ...lookLoad(), bildArt: 'fest', eigenMass: undefined }); return true;
  }
  const m = arg && typeof arg.foto === 'string' && arg.foto.length < 6e6 && /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(arg.foto);
  if (!m) return false;
  const bytes = Buffer.from(m[1], 'base64');
  try { const r = await classifyBytes(bytes, 'image/jpeg'); if (!r.ok || verdictOf(r.scores) === 'bad') return 'gesperrt'; } catch { return 'gesperrt'; }
  const zahl = (v, von, bis, sonst) => Number.isFinite(v) ? Math.round(Math.max(von, Math.min(bis, v))) : sonst, mass = Array.isArray(arg.mass) ? arg.mass : [];
  try { sicher.schreiben(eigenDatei(), bytes, 0o600); } catch { return false; }
  lookSpeichern({ ...lookLoad(), bildArt: 'eigen', eigenMass: [zahl(mass[0], 30, 62, 55), zahl(mass[1], 0, 100, 40)] });
  return true;
}
function lookSpeichern(l) { lookCache = l; try { sicher.schreiben(path.join(app.getPath('userData'), 'darstellung.json'), JSON.stringify(l)); } catch {} return lookBroadcast(); }
function lookBroadcast() { const out = lookOut(); for (const w of require('electron').webContents.getAllWebContents()) if (!w.isDestroyed() && w.getURL().startsWith('lumen://app/')) w.send('look-changed', out); return out; }
function lookLoad() {
  if (!lookCache) {
    let gespeichert = {};
    try { gespeichert = sicher.lesenStreng(path.join(app.getPath('userData'), 'darstellung.json')); } catch {}
    lookCache = { ...LOOK_DEFAULT, ...gespeichert };
    // Abendmodus seit 21.12. standardmässig aus: «auto» gilt nur, wenn es selbst gewählt wurde (früher war es die Voreinstellung)
    if (lookCache.abend === 'auto' && lookCache.abendWahl !== true) lookCache.abend = 'aus';
    // Sprache: beim ersten Start die des Systems (bestehende Installationen bleiben Deutsch)
    if (!gespeichert.sprache) lookCache.sprache = Object.keys(gespeichert).length ? 'de' : i18n.systemSprache(app);
  }
  return lookCache;
}
// Übernimmt nur gültige Werte aus arg (Darstellungsseite, Assistent, Abgleich zwischen Geräten)
function lookPruefen(l, arg) {
  // «auto» ohne abendWahl ist die alte Voreinstellung (z. B. Abgleich mit einem Gerät auf älterem Stand)
  if (['auto', 'immer', 'aus'].includes(arg.abend)) l.abend = arg.abend === 'auto' && arg.abendWahl !== true ? 'aus' : arg.abend;
  if (l.abend === 'auto') l.abendWahl = true;
  if (/^\d{1,2}:\d{2}$/.test(arg.abendAb || '')) l.abendAb = arg.abendAb;
  if (['normal', 'gross', 'sehrgross', 'riesig', 'maximal'].includes(arg.schrift)) l.schrift = arg.schrift;
  if ('kontrast' in arg) l.kontrast = arg.kontrast === true || arg.kontrast === 'an';
  if (['digital', 'analog', 'aus'].includes(arg.uhr)) l.uhr = arg.uhr;
  if (/^(saeule-(heute|kurs)|heute-(saeule|kurs)|kurs-(saeule|heute))$/.test(arg.kacheln || '')) l.kacheln = arg.kacheln; // die zwei Kacheln auf der Startseite, zuerst die grosse
  if (typeof arg.name === 'string') l.name = arg.name.replace(/[<>\n\r]/g, '').trim().slice(0, 30);
  if ('anim' in arg) l.anim = !!arg.anim;
  if (['auto', 'hell', 'dunkel', 'linie', 'app'].includes(arg.symbole)) l.symbole = arg.symbole;
  if ('wischen' in arg) l.wischen = !!arg.wischen;
  if (arg.bild === '' || LOOK_BILDER.includes(arg.bild)) l.bild = arg.bild;
  if (['de', 'fr', 'it', 'en'].includes(arg.sprache)) l.sprache = arg.sprache;
  if (['gold', 'salbei', 'himmelblau', 'weinrot', 'kirchenjahr'].includes(arg.farbe)) l.farbe = arg.farbe;
  if (['normal', 'kompakt', 'luftig'].includes(arg.dichte)) l.dichte = arg.dichte;
  if ('illu' in arg) l.illu = !!arg.illu;
  if (['fest', 'wechsel', 'eigen'].includes(arg.bildArt)) l.bildArt = arg.bildArt; // bleibt gleich, wechselt von selbst, eigenes Foto
  if (Array.isArray(arg.bildThemen)) { const t = [...new Set(arg.bildThemen)].filter(x => typeof x === 'string' && /^[a-z]{2,20}$/.test(x)).slice(0, 20); if (t.length) l.bildThemen = t; }
  if ('kopfbild' in arg) l.kopfbild = !!arg.kopfbild; // Berge oben auf der Startseite, wenn kein eigenes Bild gewählt ist
  if ('sekunden' in arg) l.sekunden = !!arg.sekunden;
  if (['warm', 'ruhig'].includes(arg.stil)) l.stil = arg.stil;
  if (['creme', 'weiss', 'dunkel', 'system'].includes(arg.thema)) l.thema = arg.thema;
  if (['katholisch', 'christlich', 'ohne'].includes(arg.ausrichtung)) l.ausrichtung = arg.ausrichtung;
  if (arg.jahresheiliger && /^\d{4}$/.test(String(arg.jahresheiliger.jahr)) && /^[a-z0-9]{2,20}$/.test(arg.jahresheiliger.id || '')) l.jahresheiliger = { jahr: +arg.jahresheiliger.jahr, id: arg.jahresheiliger.id };
  if (arg.novene && /^[a-z0-9]{2,20}$/.test(arg.novene.id || '') && /^\d{4}$/.test(String(arg.novene.jahr)) && Array.isArray(arg.novene.tage)) l.novene = { id: arg.novene.id, jahr: +arg.novene.jahr, tage: arg.novene.tage.filter(n => Number.isInteger(n) && n >= 1 && n <= 9).slice(0, 9) };
  if (arg.patron === '' || /^[a-z0-9]{2,20}$/.test(arg.patron || '')) l.patron = arg.patron;
  return l;
}
ipcMain.handle('look', (e, cmd, arg) => {
  const url = e.sender.getURL() || '';
  if (!url.startsWith('lumen://app/')) return null;
  if (cmd === 'get') return lookOut();
  if (cmd === 'foto') return url.startsWith('lumen://app/darstellung') ? eigenSetzen(arg) : null;
  if (cmd === 'set' && arg && url.startsWith('lumen://app/wizard')) arg = { ...(typeof arg.name === 'string' ? { name: arg.name } : {}), ...(arg.ausrichtung ? { ausrichtung: arg.ausrichtung } : {}), ...(arg.sprache ? { sprache: arg.sprache } : {}), ...(arg.thema ? { thema: arg.thema } : {}), ...(arg.farbe ? { farbe: arg.farbe } : {}) };
  if (cmd === 'set' && arg && url.startsWith('lumen://app/patron')) arg = { patron: arg.patron, ...(arg.jahresheiliger ? { jahresheiliger: arg.jahresheiliger } : {}), ...(arg.novene ? { novene: arg.novene } : {}) };
  if (cmd === 'set' && arg && (url.startsWith('lumen://app/darstellung') || url.startsWith('lumen://app/wizard') || url.startsWith('lumen://app/patron'))) {
    const l = lookPruefen({ ...lookLoad() }, arg);
    const neueSprache = l.sprache !== i18n.sprache();
    lookCache = l;
    try { sicher.schreiben(path.join(app.getPath('userData'), 'darstellung.json'), JSON.stringify(l)); } catch {}
    if (neueSprache) { spracheWechseln(l.sprache); return lookOut(); }
    return lookBroadcast();
  }
  return null;
});

// Sprache wechseln: Wörterbuch laden, Menü neu bauen, alle Lumen-Seiten neu laden
function spracheWechseln(l) {
  i18n.setzen(l);
  progCache = null; wegeAr = null; kwCache = null;
  try { buildMenu(); } catch {}
  for (const w of require('electron').webContents.getAllWebContents()) {
    if (w.isDestroyed()) continue;
    const u = w.getURL();
    if (u.startsWith('lumen://app/') && !u.startsWith('lumen://app/classifier')) w.reloadIgnoringCache();
    else if (/^https?:/.test(u)) w.send('lumen-sprache', l);
  }
}

function broadcast(ch, data) {
  for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send(ch, data);
}

// ---------- Zeitlimit und Sperrzeit ----------
function usageInfo() {
  const u = settings.readUsage();
  const used = u.date === new Date().toLocaleDateString('sv-SE') ? Math.round((u.browser || 0) / 60) : 0;
  return { used, limit: s.browserMinutes || 0 };
}
function hm(x) { const r = /^(\d{1,2}):(\d{2})$/.exec(x || ''); return r ? (+r[1]) * 60 + (+r[2]) : null; }
function inWindow(from, to, d = new Date()) {
  const f = hm(from), t = hm(to);
  if (f === null || t === null || f === t) return false;
  const c = d.getHours() * 60 + d.getMinutes();
  return f < t ? c >= f && c < t : c >= f || c < t;
}
// Abend-Abschaltung: abends nur noch Tagebuch, Bibel und kirchliche Seiten
const inEvening = () => !!s.eveningFrom && inWindow(s.eveningFrom, s.eveningTo || '06:00');
function eveningAllowed(url) {
  let host = ''; try { host = new URL(url).hostname; } catch { return true; }
  if (hostIn(host, CHURCH_SITES) || hostIn(host, s.allowlist || [])) return true;
  return false;
}

// ---------- Wochenbericht (nur Zahlen, das Tagebuch bleibt privat) ----------
let berichtFile = null, bericht = null;
function berichtLoad() {
  if (bericht) return bericht;
  berichtFile = path.join(app.getPath('userData'), 'bericht.json');
  try { bericht = sicher.lesenStreng(berichtFile); } catch { bericht = {}; }
  bericht.days ||= {}; return bericht;
}
let berichtT = null;
function berichtSave() { clearTimeout(berichtT); berichtT = setTimeout(() => { try { sicher.schreiben(berichtFile, JSON.stringify(bericht)); } catch {} }, 2000); }
function countDay(key, n = 1) {
  const b = berichtLoad(), k = todayStr(); b.days[k] ||= {}; b.days[k][key] = (b.days[k][key] || 0) + n; berichtSave();
  if (key === 'pages') meldungAuftrag({ cmd: 'sperre' }); // der Wächter zählt und meldet erst mehrere Sperren in kurzer Zeit
}
// Für den Wochenbericht: wurde der Schutz gelockert? (nur Zahlen, keine Inhalte)
function noteSettingsChange(a, b) {
  const looser = ['messengerPruefen', 'zuhauseSchutz', 'vpnSperren', 'fremdeBrowserSperren', 'bildschirmPruefung', 'enabled', 'imageFilter', 'textFilter', 'videoFilter', 'safeSearch', 'blockDomains', 'focusGuard', 'riskLearning', 'youtubeRuhig', 'versuchePause'].some(k => a[k] && !b[k]) || (a.shopMode === false && b.shopMode !== false) ||
    (b.allowlist || []).length > (a.allowlist || []).length || (b.appAusnahmen || []).length > (a.appAusnahmen || []).length || (b.blockedApps || []).length < (a.blockedApps || []).length ||
    (a.browserMinutes > 0 && (!b.browserMinutes || b.browserMinutes > a.browserMinutes)) || (a.strictness === 'strict' && b.strictness !== 'strict') ||
    (a.telegramNurKontakte !== false && b.telegramNurKontakte === false) || (a.appBilderAn && (!b.appBilderAn || (a.appBilderApps || []).some(x => !(b.appBilderApps || []).includes(x)))) || dienste.lockerer(a, b) || dienste.kurzLaenger(a, b) || (a.modus !== 'glaube' && b.modus === 'glaube') || (b.appLimits || []).some(l => { const o = (a.appLimits || []).find(x => x.app === l.app); return o && l.minutes > o.minutes; });
  countDay('aenderungen'); if (looser) countDay('gelockert');
}
// Ist die Festplatte verschlüsselt (FileVault bzw. BitLocker)? true, false oder null (unbekannt). Das Tagebuch ist zusätzlich
// verschlüsselt (lib/tresor.js); FileVault schützt alle übrigen Daten, falls der Mac verloren geht.
let fvCache = { t: 0, an: null };
function festplatteVerschluesselt() {
  if (Date.now() - fvCache.t < 60000) return fvCache.an;
  fvCache.t = Date.now();
  if (process.platform === 'darwin') {
    try { const out = String(require('child_process').execFileSync('/usr/bin/fdesetup', ['status'], { timeout: 3000 })); fvCache.an = /FileVault is On/i.test(out) ? true : /FileVault is Off/i.test(out) ? false : null; } catch { fvCache.an = null; }
  } else if (plattform.WIN) { const u = settings.readUsage(); fvCache.an = typeof u.bitlocker === 'boolean' ? u.bitlocker : null; } // vom Wächter (braucht Adminrechte)
  else fvCache.an = null;
  return fvCache.an;
}
// Wächter-Herzschlag: der Dienst schreibt alle 5 s usage.json; bleibt das aus, ist er nicht aktiv
function watcherAlive() { const u = settings.readUsage(); return !!u.updated && Date.now() - u.updated < 3 * 60000; }
function watcherTick() {
  if (!plattform.SCHUTZ || !settings.isProtected()) return;
  if (!settings.daemonInstalled() || !watcherAlive()) countDay('waechterAus');
}
// ---------- Antrag zum Entfernen (die Prüfung macht allein der Wächter) ----------
const REMOVAL_DIR = settings.SYSTEM_DIR;
function removalEvents() { try { return JSON.parse(fs.readFileSync(path.join(REMOVAL_DIR, 'ereignisse.json'), 'utf8')) || {}; } catch { return {}; } }
function removalState() { try { return JSON.parse(fs.readFileSync(path.join(REMOVAL_DIR, 'entfernen.json'), 'utf8')); } catch { return null; } }
function removalJob(job) {
  const dir = path.join(REMOVAL_DIR, 'antrag');
  fs.writeFileSync(path.join(dir, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.json`), JSON.stringify(job));
}
const REMOVAL_WAIT = 24 * 3600 * 1000;
// ---------- Sofort-Meldungen an die Vertrauensperson (Abo, Schlüssel und Versand liegen allein beim Wächter) ----------
const MELDUNG_STATUS = path.join(REMOVAL_DIR, 'meldung-status.json');
function meldungBereit() { return plattform.SCHUTZ && settings.isProtected() && settings.daemonInstalled() && fs.existsSync(path.join(REMOVAL_DIR, 'antrag')); }
function meldungStatus() { try { return JSON.parse(fs.readFileSync(MELDUNG_STATUS, 'utf8')) || null; } catch { return null; } }
function meldungAuftrag(job) { if (!meldungBereit()) return; try { removalJob(job); } catch {} }
function meldungBlobAus(text) {
  const t = String(text || '').trim();
  const m = /#(?:.*&)?m=([A-Za-z0-9_-]{60,4000})/.exec(t);
  if (m && (t.startsWith(begleiter.BASE) || t.startsWith('#'))) return m[1];
  return /^[A-Za-z0-9_-]{60,4000}$/.test(t) ? t : null;
}
const MELDUNG_FEHLER = { falsch: 'Dieser Link passt nicht zu diesem Mac. Bitte im Begleiter neu erstellen, der mit diesem Mac verbunden ist.', keinSchluessel: 'Zuerst die Freigabe-Codes einrichten und den Begleiter damit verbinden.', keinWaechter: 'Der Lumen-Wächter antwortet gerade nicht. Bitte in einer Minute nochmals versuchen.', zuviele: 'Zu viele falsche Versuche. Bitte später nochmals.' };
async function meldungKoppeln(blob) {
  if (!meldungBereit()) return { ok: false, error: 'Dafür muss zuerst der geschützte Modus eingerichtet sein.' };
  const a = await settings.waechterFrage({ cmd: 'meldung-abo', blob });
  return a.ergebnis === 'ok' ? { ok: true, geraet: a.g || '' } : { ok: false, error: MELDUNG_FEHLER[a.ergebnis] || 'Nicht möglich.' };
}
let meldungZuletzt = '';
function meldungLinkPruefen(url) { // Link aus dem Begleiter in Lumen geöffnet → Handy der Vertrauensperson verbinden
  if (!String(url).startsWith(begleiter.BASE)) return;
  const blob = meldungBlobAus(url); if (!blob || blob === meldungZuletzt) return; meldungZuletzt = blob;
  meldungKoppeln(blob).then(r => {
    if (!Notification.isSupported()) return;
    new Notification(r.ok ? { title: i18n.t('Sofort-Meldungen verbunden'), body: i18n.t('Das Handy der Vertrauensperson bekommt jetzt Sofort-Meldungen. Eine erste Meldung ist unterwegs.') }
      : { title: i18n.t('Sofort-Meldungen nicht verbunden'), body: i18n.t(r.error) }).show();
  });
}
function meldungInfo() {
  const st = meldungStatus();
  return { bereit: meldungBereit(), waechter: meldungBereit() && watcherAlive(), codes: fs.existsSync(settings.REMOTE_KEY), abos: (st && st.abos) || [], letzte: (st && st.letzte) || 0, schlange: (st && st.schlange) || 0, entfernt: (st && st.entfernt) || 0 };
}
ipcMain.handle('meldung', async (e, cmd, arg) => {
  const wc = e.sender;
  switch (cmd) {
    case 'get': return meldungInfo();
    case 'hilfe': { // Hilfe-Knopf: darf die Person selbst drücken
      if (!meldungBereit()) return { ok: false, error: 'Sofort-Meldungen sind auf diesem Mac nicht eingerichtet.' };
      const seit = Date.now(), a = await settings.waechterFrage({ cmd: 'hilfe' });
      if (a.ergebnis === 'ok' || a.ergebnis === 'gerade') {
        // «Weiss Bescheid» erst, wenn der Mitteilungsdienst sie angenommen hat (höchstens 8 Sekunden warten).
        // «gerade»: Die Bitte ist höchstens zwei Minuten alt (PAUSE in lib/meldung.js)
        const schon = a.ergebnis === 'gerade', ab = schon ? seit - 2 * 60000 : seit;
        for (let n = 0; n < 16; n++) {
          const st = meldungStatus() || {};
          if (st.hilfe >= ab) return { ok: true, schon };
          if (!schon && st.at >= seit && !st.schlange) return { ok: false, error: 'Das hat nicht geklappt. Ruf sie direkt an.' };
          await new Promise(r => setTimeout(r, 500));
        }
        return { ok: true, wartet: true };
      }
      return { ok: false, error: a.ergebnis === 'keinAbo' ? 'Die Vertrauensperson hat Sofort-Meldungen noch nicht eingeschaltet.' : MELDUNG_FEHLER[a.ergebnis] || 'Nicht möglich.' };
    }
    case 'test': {
      if (!isUnlocked(wc)) return { ok: false, error: 'Gesperrt' };
      const a = await settings.waechterFrage({ cmd: 'meldung-test' });
      return a.ergebnis === 'ok' || a.ergebnis === 'gerade' ? { ok: true } : { ok: false, error: a.ergebnis === 'keinAbo' ? 'Noch kein Handy verbunden.' : MELDUNG_FEHLER[a.ergebnis] || 'Nicht möglich.' };
    }
    case 'link': {
      if (!isUnlocked(wc)) return { ok: false, error: 'Gesperrt' };
      const blob = meldungBlobAus(arg); if (!blob) return { ok: false, error: 'Das ist kein Link aus dem Lumen Begleiter.' };
      return meldungKoppeln(blob);
    }
    case 'loeschen': {
      if (!isUnlocked(wc) || !arg) return { ok: false, error: 'Gesperrt' };
      const a = await settings.waechterFrage({ cmd: 'meldung-loeschen', abo: String(arg.abo || '').slice(0, 20), pin: String(arg.pin || '').slice(0, 200) });
      if (a.ergebnis !== 'ok') await new Promise(r => setTimeout(r, 1500));
      return a.ergebnis === 'ok' ? { ok: true } : { ok: false, error: a.ergebnis === 'falsch' ? 'Das Passwort stimmt nicht.' : MELDUNG_FEHLER[a.ergebnis] || 'Nicht möglich.' };
    }
  }
  return { ok: false };
});
function removalInfo() {
  const prot = plattform.SCHUTZ && settings.isProtected() && settings.daemonInstalled();
  const st = removalState();
  return { protected: prot, watcher: prot && watcherAlive(), inbox: fs.existsSync(path.join(REMOVAL_DIR, 'antrag')), codes: codesDa(), email: s.reportEmail || '', meldung: !!(prot && ((meldungStatus() || {}).abos || []).length),
    state: st && { status: st.status, seit: st.seit, readyAt: st.seit + REMOVAL_WAIT, gesendetAm: st.gesendetAm || 0, antwort: st.antwort || null }, now: Date.now() };
}
// Fertiger Text für die Vertrauensperson, Absatz für Absatz übersetzt (und unter Windows mit «PC»): So bleiben die Absätze
// erhalten, auch beim Kopieren. Der Link trägt die Kennung des Schlüssels (HMAC, nicht umkehrbar): Damit ordnet der Begleiter
// den Antrag der richtigen Person zu und merkt, wenn er mit diesem Computer gar nicht verbunden ist.
async function removalText(codes) {
  const absatz = ['Hallo', 'Vor mehr als 24 Stunden habe ich beantragt, Lumen von meinem Mac zu entfernen. Ich habe es mir überlegt und bestätige den Antrag jetzt nochmals.',
    codes ? 'Wenn du einverstanden bist, ruf mich bitte an und nenn mir den Freigabe-Code aus deinem Lumen Begleiter (oder deiner Code-App). Er gilt nur etwa eine Minute.'
          : 'Wenn du einverstanden bist, komm bitte vorbei und gib in Lumen unter Einstellungen dein Passwort ein, um den Schutz aufzuheben.',
    'Wenn du nicht einverstanden bist, schick einfach nichts. Dann bleibt Lumen, und der Antrag verfällt nach 7 Tagen.', 'Danke, dass du mich begleitest.'].map(x => i18n.t(x));
  if (codes) {
    let p = ''; try { const a = await settings.waechterFrage({ cmd: 'kennung' }, 12); if (a.ergebnis === 'ok' && /^[A-Za-z0-9_-]{11}$/.test(a.k)) p = a.k; } catch {}
    const st = removalState();
    absatz.push(i18n.t('Tippe hier, dann siehst du den Antrag im Lumen Begleiter:') + '\n' + begleiter.link('x', begleiter.enc({ n: begleiterName(), t: (st && st.gesendetAm) || Date.now(), ...(p ? { p } : {}) })));
  }
  return absatz.join('\n\n');
}
async function removalWait(test, ms = 9000) { const end = Date.now() + ms; while (Date.now() < end) { await new Promise(r => setTimeout(r, 500)); const st = removalState(); if (test(st)) return st; } return removalState(); }

function weekReport(endKey = todayStr()) {
  const b = berichtLoad(), dd = diaryLoad();
  const r = { from: '', to: endKey, rein: 0, gefallen: 0, offen: 0, notfall: 0, widerstanden: 0, fokus: 0, pages: 0, images: 0, minutes: 0, freigaben: 0, aenderungen: 0, gelockert: 0, waechterAus: 0 };
  const end = new Date(endKey + 'T12:00:00');
  for (let i = 6; i >= 0; i--) {
    const d = new Date(end); d.setDate(d.getDate() - i); const k = todayStr(d);
    if (i === 6) r.from = k;
    const x = dd.days[k] || {}, y = b.days[k] || {};
    if (x.rein === true) { r.rein++; if (x.vorher) r.vorher = (r.vorher || 0) + 1; } else if (x.rein === false) r.gefallen++; else r.offen++;
    r.notfall += (x.notfall || []).length; r.widerstanden += (x.notfall || []).filter(e => e.widerstanden).length;
    r.fokus += (x.fokus || []).length; r.pages += y.pages || 0; r.images += y.images || 0; r.minutes += y.minutes || 0;
    for (const k of ['freigaben', 'aenderungen', 'gelockert', 'waechterAus', 'zuhauseAus', 'verlaufGeloescht', 'verlaufEintraege']) r[k] = (r[k] || 0) + (y[k] || 0);
    r.bewegung = (r.bewegung || 0) + (x.bewegung || []).length; const ev = removalEvents(); r.geloescht = (r.geloescht || 0) + ((ev.geloescht || {})[k] || 0); r.antraege = (r.antraege || 0) + ((ev.antrag || {})[k] || 0);
  }
  r.antrag = removalState();
  r.streak = (() => { let n = 0; const d = new Date(); if (!(dd.days[todayStr(d)] || {}).rein) d.setDate(d.getDate() - 1); while ((dd.days[todayStr(d)] || {}).rein === true) { n++; d.setDate(d.getDate() - 1); } return n; })();
  return r;
}
function reportText(r) {
  const f = k => new Date(k + 'T12:00:00').toLocaleDateString(i18n.locale(), { day: 'numeric', month: 'long' });
  return `Lumen-Wochenbericht vom ${f(r.from)} bis ${f(r.to)}\n\n` +
    (glaube() ? '' : `Tage in Reinheit: ${r.rein} von 7${r.vorher ? ` (davon ${r.vorher} vor Lumen nachgetragen)` : ''} (aktueller Lauf: ${r.streak} Tage)\n` +
    `Gefallen: ${r.gefallen}, nicht eingetragen: ${r.offen}\n` +
    `Notfall-Knopf gedrückt: ${r.notfall}, davon widerstanden: ${r.widerstanden}\n`) +
    `Fokus-Unterbrechungen: ${r.fokus}\n` +
    `Bewegung statt Bildschirm: ${r.bewegung || 0}-mal\n` +
    `Gesperrte Seiten: ${r.pages}, verwischte Bilder: ${r.images}\n` +
    `Surfzeit im Lumen-Browser: ${Math.floor(r.minutes / 60)} Std. ${r.minutes % 60} Min.\n` +
    `Seiten freigegeben (mit deinem Passwort): ${r.freigaben || 0}\n` +
    ((r.verlaufGeloescht || r.verlaufEintraege) ? `Verlauf gelöscht: ${r.verlaufGeloescht || 0}-mal ganz${r.verlaufEintraege ? `, ${r.verlaufEintraege} einzelne Einträge` : ''}\n` : '') +
    `Einstellungen geändert: ${r.aenderungen || 0}${r.gelockert ? `, davon Schutz gelockert: ${r.gelockert}` : ''}\n` +
    (r.geloescht ? `ACHTUNG: Lumen wurde ${r.geloescht}-mal gelöscht und vom Wächter sofort wiederhergestellt.\n` : '') +
    (r.antraege ? `Antrag zum Entfernen von Lumen gestellt: ${r.antraege}-mal\n` : '') +
    (r.antrag && r.antrag.status === 'gesendet' ? `Offener Antrag zum Entfernen: wartet auf deine Antwort\n` : '') +
    (r.zuhauseAus ? (r.zuhauseAus > 1 ? `Hinweis: Der Filter im Heim-WLAN wirkte bei ${r.zuhauseAus} Prüfungen nicht.\n` : `Hinweis: Der Filter im Heim-WLAN wirkte bei 1 Prüfung nicht.\n`) : '') +
    (r.waechterAus ? `ACHTUNG: Der Lumen-Wächter war ${r.waechterAus} Min. nicht aktiv.\n` : settings.isProtected() ? `Lumen-Wächter: lief die ganze Zeit\n` : `Geschützter Modus: nicht eingerichtet\n`) + `\n` +
    `Der Bericht enthält nur Zahlen. Das Tagebuch selbst bleibt privat.`;
}
// Bericht für den Lumen Begleiter: dieselben Zahlen, kompakt im Link; der Wächter versiegelt ihn
function begleiterDaten(r) {
  const dd = diaryLoad(), end = new Date(r.to + 'T12:00:00'), tage = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(end); d.setDate(d.getDate() - i); const x = dd.days[todayStr(d)] || {}; tage.push(x.rein === true ? 'g' : x.rein === false ? 'f' : 'o'); }
  const w = [];
  if (!glaube()) for (let k = 5; k >= 1; k--) { const d = new Date(end); d.setDate(d.getDate() - 7 * k); w.push(weekReport(todayStr(d)).rein); }
  const z = n => +n || 0;
  return { v: 1, n: begleiterName(), von: r.from, bis: r.to, md: glaube() ? 'g' : 'k', tg: glaube() ? '' : tage.join(''), r: z(r.rein), f: z(r.gefallen), o: z(r.offen), st: z(r.streak),
    nf: z(r.notfall), nw: z(r.widerstanden), fo: z(r.fokus), be: z(r.bewegung), p: z(r.pages), i: z(r.images), min: z(r.minutes), fr: z(r.freigaben), ae: z(r.aenderungen), gl: z(r.gelockert),
    wa: z(r.waechterAus), vg: z(r.verlaufGeloescht), ve: z(r.verlaufEintraege), g: z(r.geloescht), an: z(r.antraege), ao: r.antrag && r.antrag.status === 'gesendet' ? 1 : 0, gs: settings.isProtected() ? 1 : 0, w };
}
async function begleiterBerichtLink(r) {
  const p = begleiter.enc(begleiterDaten(r));
  if (plattform.SCHUTZ && settings.isProtected() && settings.daemonInstalled() && codesDa() && p.length < 1700) {
    const a = await settings.waechterFrage({ cmd: 'siegel', p }, 24);
    if (a.ergebnis === 'ok' && a.p && a.s) return begleiter.link('b', a.p + '.' + a.s);
  }
  return begleiter.link('b', p);
}
async function sendReport(manual = false) {
  if (!s.reportEmail) return false;
  const b = berichtLoad(); b.lastReport = todayStr(); berichtSave();
  const r = weekReport();
  let link = ''; try { link = await begleiterBerichtLink(r); } catch {}
  const body = i18n.t(reportText(r)) + (link ? '\n\n' + i18n.t('Übersichtlich im Lumen Begleiter ansehen:') + `\n${link}` : '');
  const url = `mailto:${encodeURIComponent(s.reportEmail)}?subject=${encodeURIComponent(i18n.t('Lumen-Wochenbericht'))}&body=${encodeURIComponent(body)}`;
  shell.openExternal(url);
  if (!manual && Notification.isSupported()) new Notification({ title: 'Wochenbericht bereit', body: 'Die E-Mail an deine Vertrauensperson ist vorbereitet. Bitte abschicken.' }).show();
  return true;
}
// ---- Wochenbericht von selbst (Wunsch der Person 23.12.): Der Wächter versiegelt ihn und schickt ihn wie eine Sofort-Meldung
// verschlüsselt aufs Handy der Vertrauensperson. Nur mit Zustimmung (bericht.json: selbst = 'ja'), nur wenn ein Handy verbunden ist;
// sonst und am iPhone bleibt die E-Mail. War der Computer am Berichtstag aus, geht er beim nächsten Start hinaus.
const berichtWeg = { bereit: () => pushBereit(), senden: job => settings.waechterFrage(job) };
if (process.env.LUMEN_TEST) setImmediate(() => Object.assign(global.__lumenTest, { berichtWeg, bericht: () => berichtLoad(), berichtSelbst: d => berichtSelbst(d ? new Date(d) : new Date()) }));
const tagVor = d => { const x = new Date(d); x.setHours(12); x.setDate(x.getDate() - 1); return todayStr(x); };
function berichtFaellig(jetzt) { // letzter Berichtstag um 9 Uhr
  const d = new Date(jetzt); d.setHours(9, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() - (s.reportDay ?? 1) + 7) % 7);
  if (d > jetzt) d.setDate(d.getDate() - 7);
  return d;
}
let berichtLaeuft = false, berichtVersuch = 0;
async function berichtSenden(bis) {
  const p = begleiter.enc(begleiterDaten(weekReport(bis))); if (p.length > 1900) return 'falsch';
  return (await berichtWeg.senden({ cmd: 'meldung-bericht', p })).ergebnis;
}
async function berichtSelbst(jetzt = new Date()) {
  const b = berichtLoad(), f = berichtFaellig(jetzt), tag = todayStr(f);
  if (b.selbst !== 'ja' || f.getTime() < (b.selbstSeit || 0) || (b.lastReport || '') >= tag) return false;
  if (berichtLaeuft || Date.now() - berichtVersuch < 10 * 60000) return false; // hat es nicht geklappt: in 10 Minuten nochmals
  berichtLaeuft = true; berichtVersuch = Date.now();
  try {
    if (await berichtSenden(tagVor(f)) !== 'ok') return false;
    b.lastReport = tag; b.gesendet = Date.now(); berichtVersuch = 0; berichtSave(); return true;
  } finally { berichtLaeuft = false; }
}
ipcMain.handle('wochenbericht', async (e, cmd) => {
  if (!(e.sender.getURL() || '').startsWith('lumen://app/wochenbericht')) return null;
  const b = berichtLoad();
  if (cmd === 'ein') { b.selbst = 'ja'; b.selbstSeit = Date.now(); berichtSave(); }
  else if (cmd === 'nein') { b.selbst = 'nein'; berichtSave(); }
  else if (cmd === 'aus') {
    // Erst Bescheid geben, dann ausschalten: Die Vertrauensperson soll nicht vergeblich warten
    if (b.selbst === 'ja' && berichtWeg.bereit()) { const r = (await berichtWeg.senden({ cmd: 'meldung-bericht-aus' })).ergebnis; if (r !== 'ok' && r !== 'gerade') return { ok: false, error: r === 'keinWaechter' ? MELDUNG_FEHLER[r] : 'Nicht möglich.' }; }
    b.selbst = 'nein'; berichtSave();
  } else if (cmd === 'jetzt') {
    if (b.selbst !== 'ja') return { ok: false, error: 'Nicht möglich.' };
    const r = await berichtSenden(todayStr()); if (r !== 'ok') return { ok: false, error: r === 'gerade' ? 'Er ging gerade erst hinaus.' : r === 'keinWaechter' ? MELDUNG_FEHLER[r] : 'Nicht möglich.' };
    b.gesendet = Date.now(); berichtSave();
  }
  const naechster = berichtFaellig(new Date()); naechster.setDate(naechster.getDate() + 7);
  return { ok: true, bereit: berichtWeg.bereit(), selbst: b.selbst || '', gesendet: b.gesendet || 0, naechster: naechster.getTime(), mail: !!s.reportEmail, daten: begleiterDaten(weekReport()) };
});
function reportTick() {
  const now = new Date(), b = berichtLoad();
  // Surfzeit des Tages festhalten
  const u = usageInfo(); b.days[todayStr()] ||= {};
  if (u.used > (b.days[todayStr()].minutes || 0)) { b.days[todayStr()].minutes = u.used; berichtSave(); }
  if (berichtWeg.bereit()) {
    if (b.selbst === 'ja') { berichtSelbst(now); return; }
    if (!b.selbst && !b.gefragt && now.getDay() === (s.reportDay ?? 1) && now.getHours() >= 9) {
      b.gefragt = todayStr(); berichtSave();
      if (Notification.isSupported()) { const n = new Notification({ title: i18n.t('Wochenbericht'), body: i18n.t('Lumen kann ihn von selbst senden. Schau an, was darin steht, und entscheide.') }); n.on('click', () => openPage('wochenbericht')); n.show(); }
    }
  }
  if (!s.reportEmail || now.getDay() !== (s.reportDay ?? 1) || now.getHours() < 9) return;
  if (b.lastReport === todayStr()) return;
  sendReport();
}

// ---------- Schwierige Zeiten lernen ----------
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const riskProfile = () => require('./lib/schwierige-zeiten').profil(diaryLoad().days);
function describeSlots(p) {
  return p.slots.map(x => (x.days.length === 7 ? 'täglich' : x.days.sort().map(d => WD[d]).join(', ')) + ` ${String(x.from).padStart(2, '0')}–${String(x.to % 24).padStart(2, '0')} Uhr`);
}
let riskCache = { t: 0, p: { events: 0, slots: [] }, pat: null };
function riskNow(leadMin = 20) {
  if (!s.riskLearning || glaube()) return null;
  if (Date.now() - riskCache.t > 60000) riskCache = { t: Date.now(), p: riskProfile(), pat: streakPattern() };
  const pat = riskCache.pat;
  if (pat && pat.critical) return { slot: { from: -1, days: [] }, active: true, pattern: pat };
  const now = new Date(), soon = new Date(Date.now() + leadMin * 60000);
  for (const x of riskCache.p.slots) {
    for (const d of [now, soon]) if (x.days.includes(d.getDay()) && d.getHours() >= x.from && d.getHours() < x.to) return { slot: x, active: d === now };
  }
  return null;
}
// ---------- Eigenes Muster: nach wie vielen Tagen wurde es bisher schwer? ----------
function streakPattern() {
  const dd = diaryLoad(), keys = Object.keys(dd.days).sort();
  const lens = [];
  for (const k of keys) {
    if (dd.days[k].rein !== false) continue;
    let n = 0; const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() - 1);
    while ((dd.days[todayStr(d)] || {}).rein === true) { n++; d.setDate(d.getDate() - 1); }
    if (n >= 1) lens.push(n);
  }
  // aktueller Lauf
  let cur = 0; const d = new Date(); if ((dd.days[todayStr(d)] || {}).rein !== true) d.setDate(d.getDate() - 1);
  while ((dd.days[todayStr(d)] || {}).rein === true) { cur++; d.setDate(d.getDate() - 1); }
  const day = cur + 1; // heute ist Tag cur+1, falls heute noch offen
  const sorted = lens.slice().sort((a, b) => a - b);
  const median = sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null;
  let critical = false;
  if (sorted.length >= 2) {
    // kritisch: zwei Tage vor bis einen Tag nach der üblichen Länge, oder innerhalb der bisherigen Spanne bei engem Muster
    critical = day >= median - 2 && day <= median + 1;
  }
  return { falls: lens.length, lens: lens.slice(-8), median, min: sorted[0] ?? null, max: sorted[sorted.length - 1] ?? null, day, streak: cur, critical };
}
const riskWarned = {};
function riskTick() {
  const r = riskNow();
  if (win && !win.isDestroyed()) win.webContents.send('risk', r ? { active: r.active } : null);
  if (!r) return;
  const key = todayStr() + ':' + r.slot.from;
  if (riskWarned[key]) return;
  riskWarned[key] = true;
  mtZeigen('schwer', { title: '', body: '' }, openDiary); // Text in lib/mitteilungen.js, auf dem Bildschirm nie beim Namen genannt
}

// ---------- Apps auf diesem Mac auflisten (für Schalter in den Einstellungen) ----------
const APP_NAMES_DE = { TV: 'Apple TV', Books: 'Bücher', Music: 'Musik', Photos: 'Fotos', Messages: 'Nachrichten', Mail: 'Mail', Maps: 'Karten',
  Podcasts: 'Podcasts', News: 'News', Notes: 'Notizen', Reminders: 'Erinnerungen', Calendar: 'Kalender', Contacts: 'Kontakte', 'Photo Booth': 'Photo Booth',
  'App Store': 'App Store', 'System Settings': 'Systemeinstellungen', Preview: 'Vorschau', Calculator: 'Rechner', Clock: 'Uhr', Weather: 'Wetter',
  Stocks: 'Aktien', Freeform: 'Freeform', 'Image Playground': 'Image Playground', 'QuickTime Player': 'QuickTime Player', Chess: 'Schach', 'Home': 'Home',
  'Find My': 'Wo ist?', Shortcuts: 'Kurzbefehle', 'Voice Memos': 'Sprachmemos', Games: 'Spiele', Journal: 'Journal', Passwords: 'Passwörter', Phone: 'Telefon',
  'iPhone Mirroring': 'iPhone-Synchronisierung', Tips: 'Tipps', 'Font Book': 'Schriftsammlung', Dictionary: 'Lexikon', TextEdit: 'TextEdit', Stickies: 'Notizzettel' };
// Diese Apps braucht der Mac oder Lumen selbst, sie lassen sich nicht sperren
const APP_PROTECTED = new Set(['lumen', 'finder', 'system settings', 'systemeinstellungen', 'terminal', 'activity monitor']);
async function appIcon(appPath, name) {
  try {
    const dir = path.join(app.getPath('userData'), 'app-symbole'); fs.mkdirSync(dir, { recursive: true });
    const out = path.join(dir, name.replace(/[^\w.-]/g, '_') + '.png');
    const plist = path.join(appPath, 'Contents', 'Info.plist');
    const mt = fs.statSync(plist).mtimeMs;
    if (!(fs.existsSync(out) && fs.statSync(out).mtimeMs >= mt)) {
      let icon = ((await sh('/usr/bin/plutil', ['-extract', 'CFBundleIconFile', 'raw', '-o', '-', plist])) || '').trim();
      if (!icon) return '';
      if (!icon.endsWith('.icns')) icon += '.icns';
      const src = path.join(appPath, 'Contents', 'Resources', icon);
      if (!fs.existsSync(src)) return '';
      await sh('/usr/bin/sips', ['-s', 'format', 'png', '-Z', '64', src, '--out', out]);
      if (!fs.existsSync(out)) return '';
    }
    return 'data:image/png;base64,' + fs.readFileSync(out).toString('base64');
  } catch { return ''; }
}
async function listMacApps() {
  const dirs = (process.env.LUMEN_APP_DIRS || '/Applications:/System/Applications:/Applications/Utilities:/System/Applications/Utilities:' + path.join(app.getPath('home'), 'Applications')).split(':');
  const blocked = new Set((s.blockedApps || []).map(a => a.toLowerCase()));
  const found = new Map();
  for (const dir of dirs) {
    let names = []; try { names = fs.readdirSync(dir); } catch { continue; }
    for (const n of names) {
      if (!n.endsWith('.app')) continue;
      const name = n.slice(0, -4), key = name.toLowerCase();
      if (found.has(key)) continue;
      found.set(key, { name, label: APP_NAMES_DE[name] || name, path: path.join(dir, n), system: dir.startsWith('/System'), locked: APP_PROTECTED.has(key) });
    }
  }
  const list = [...found.values()].sort((a, b) => a.label.localeCompare(b.label, 'de'));
  // Symbole nacheinander über sips aus der .icns-Datei holen (app.getFileIcon liess Lumen auf manchen Macs abstürzen)
  for (const a of list) {
    a.icon = process.platform === 'darwin' ? await appIcon(a.path, a.name) : '';
    a.blocked = blocked.has(a.name.toLowerCase());
    delete a.path;
  }
  // auch gesperrte Apps zeigen, die (noch) nicht installiert sind
  for (const b of s.blockedApps || []) if (!found.has(b.toLowerCase())) list.push({ name: b, label: APP_NAMES_DE[b] || b, icon: '', blocked: true, missing: true });
  return list;
}
// Windows: Programme aus dem Startmenü (lib/win/apps.js)
async function listWinApps() { return require('./lib/win/apps').liste({ app, shell }, s.blockedApps || []); }

function inQuiet() {
  const m = x => { const r = /^(\d{1,2}):(\d{2})$/.exec(x || ''); return r ? (+r[1]) * 60 + (+r[2]) : null; };
  const f = m(s.quietFrom), t = m(s.quietTo);
  if (f === null || t === null || f === t) return false;
  const d = new Date(), c = d.getHours() * 60 + d.getMinutes();
  return f < t ? c >= f && c < t : c >= f || c < t;
}
// Hat der Wächter-Dienst eine neue Version installiert? Dann Neustart anbieten.
const START_PKG = (() => { try { return JSON.parse(require('fs').readFileSync(path.join(__dirname, 'package.json'), 'utf8')); } catch { return null; } })();
const START_VERSION = START_PKG ? START_PKG.version : null;
function checkUpdateReady() {
  try {
    const v = JSON.parse(require('fs').readFileSync(path.join(__dirname, 'package.json'), 'utf8')).version;
    if (v && START_VERSION && v !== START_VERSION && win && !win.isDestroyed()) win.webContents.send('update-ready', v);
  } catch {}
}
// Der Wächter kündigt ein Update an: Countdown zeigen, Tabs merken, sauber beenden
let updateQuitAt = 0;
function sessionFile() { return path.join(app.getPath('userData'), 'sitzung.json'); }
function quitForUpdate() {
  try { sicher.schreiben(sessionFile(), JSON.stringify({ at: Date.now(), merk: 1, urls: tabs.map(t => t.view.webContents.getURL()).filter(u => /^https?:|^lumen:\/\/app\/bibel/.test(u)).slice(0, 20) })); } catch {}
  app.quit();
}
function checkUpdateComing() {
  if (updateQuitAt) return;
  let p = null; try { p = JSON.parse(fs.readFileSync(path.join(settings.SYSTEM_DIR, 'update.json'), 'utf8')); } catch { return; }
  if (!p || Date.now() - p.at > 5 * 60000) return;
  updateQuitAt = Date.now() + 30000;
  if (win && !win.isDestroyed()) win.webContents.send('update-coming', { version: p.version, seconds: 30 });
  if (Notification.isSupported()) new Notification({ title: 'Lumen wird aktualisiert', body: `Version ${p.version}: Lumen schliesst sich in 30 Sekunden und öffnet sich danach wieder mit deinen Tabs.` }).show();
  setTimeout(quitForUpdate, 30000);
}
function restoreSession() {
  try {
    const f = JSON.parse(fs.readFileSync(sessionFile(), 'utf8')); fs.unlinkSync(sessionFile());
    if (f.merk && fs.existsSync(tabsDatei())) return false; // tabs.json hat dieselben Tabs samt Anheftung und Gruppen
    if (Date.now() - f.at < 15 * 60000) { pendingUrls.push(...(f.urls || [])); return true; }
  } catch {}
  return false;
}
function checkTime() {
  checkUpdateReady();
  updateInfoSenden();
  if (settings.isProtected()) reloadSettings();
  const u = usageInfo();
  let next = null;
  if (s.enabled && inQuiet()) next = 'quiet';
  else if (s.enabled && u.limit > 0 && u.used >= u.limit) next = 'limit';
  if (next !== locked) {
    locked = next;
    if (locked) anmeldeFensterZu(); // Zeitlimit/Ruhezeit: auch offene Anmeldefenster schliessen
    layout();
    if (win && !win.isDestroyed()) win.webContents.send('locked', { locked, usage: u, quietTo: s.quietTo });
  } else if (win && !win.isDestroyed()) win.webContents.send('usage', u);
}

// ---------- Bedienung nur mit Tastatur (Barrierefreiheit, 19.12.) ----------
// F6 springt wie in Safari und Chrome zwischen Leiste (Adresse), Seitenleiste und Seite.
function bereichWechseln(r) {
  if (!win || win.isDestroyed()) return;
  vollbildEnde();
  const at = active(), seite = inner ? inner.view.webContents : (at && !locked && !overlay ? at.view.webContents : null);
  const ziele = [['leiste', win.webContents], ...(sideView && !sideView.webContents.isDestroyed() ? [['seite-l', sideView.webContents]] : []), ...(seite ? (inner ? [seite] : vorneTabs().map(t => t.view.webContents)).map(x => ['seite', x]) : [])];
  const jetzt = ziele.findIndex(([, w]) => w.isFocused());
  const [art, wc] = ziele[((jetzt < 0 ? (r > 0 ? -1 : 0) : jetzt) + r + ziele.length) % ziele.length];
  wc.focus();
  if (art === 'leiste') win.webContents.send('focus-address');
  else if (art === 'seite-l') wc.executeJavaScript("(document.querySelector('button,a[href],[tabindex=\"0\"]')||document.body).focus()").catch(() => {});
}
// Neuer Tab: gleich in die Adressleiste tippen können (wie Safari/Chrome)
// Die neue Seite nimmt beim Laden den Fokus, darum nach dem Laden nochmals in die Leiste.
function adresseFokus() {
  if (!win || win.isDestroyed()) return;
  const t = active(), los = () => { if (win && !win.isDestroyed() && !locked && !overlay && active() === t && !inner) { win.webContents.focus(); win.webContents.send('focus-address'); } };
  setTimeout(los, 80);
  if (t && t.view.webContents.isLoading()) t.view.webContents.once('did-finish-load', () => setTimeout(los, 30));
}
function tabWechseln(r) { if (locked || overlay || !tabs.length) return; if (inner) closeInner(); const l = tabOrdnung.sichtbar(tabs, gruppen), i = l.findIndex(x => x.id === activeId); if (l.length) activate(l[(i + r + l.length) % l.length].id); }
function tabNummer(n) { if (locked || overlay || !tabs.length) return; if (inner) closeInner(); const l = tabOrdnung.sichtbar(tabs, gruppen), t = n === 9 ? l[l.length - 1] : l[n - 1]; if (t) activate(t.id); }

// ---------- Menü ----------
function buildMenu() {
  const t = () => active();
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Lumen', submenu: [
      { label: 'Über Lumen', role: 'about' },
      { label: 'Nach Updates suchen …', click: () => { if (!locked && !overlay) pageWins.status = innerPage('status', '#update'); } },
      { label: 'Was ist neu …', click: () => openPage('neuigkeiten') },
      { label: 'Einstellungen …', accelerator: 'CmdOrCtrl+,', click: () => seiteOeffnen('einstellungen') },
      { label: 'Schutz und Filter (Vertrauensperson) …', click: openSettings },
      { label: 'Status …', click: () => openPage('status', 'Lumen – Status', 640, 760) },
      { label: 'Darstellung …', click: () => openPage('darstellung', 'Lumen – Darstellung', 720, 820) },
      { label: 'Kurse …', click: () => openPage('programm') },
      { label: 'Mein Patron …', click: () => openPage('patron') },
      { label: 'Karte …', accelerator: 'Alt+CmdOrCtrl+L', click: () => openPage('karte') },
      { label: 'Mein Tagesablauf …', click: () => openPage('tagesablauf') },
      { label: 'Mitteilungen und Zeiten …', click: () => openPage('mitteilungen') },
      { label: 'Passwörter …', accelerator: 'Alt+CmdOrCtrl+P', click: () => openPage('passwoerter') },
      { label: 'Mein Profil …', click: () => openPage('profil') },
      { label: 'Umzug und Sicherung …', click: () => openPage('sicherung') },
      { label: 'Abgleich zwischen Geräten …', click: () => openPage('abgleich') },
      { label: 'Sprachassistent «Hey Lumen» …', click: () => openPage('sprachassistent') },
      { label: 'Mail …', accelerator: 'Alt+CmdOrCtrl+M', click: () => openPage('mail') },
      { label: 'Lumen als Standardbrowser festlegen', click: makeDefaultBrowser },
      { type: 'separator' }, { role: 'hide', label: 'Lumen ausblenden' }, { type: 'separator' },
      { role: 'quit', label: 'Lumen beenden' }] },
    { label: 'Ablage', submenu: [
      { label: 'Neuer Tab', accelerator: 'CmdOrCtrl+T', click: () => { if (locked || overlay) return; closeInner(); newTab(); adresseFokus(); } },
      { label: 'Tab schliessen', accelerator: 'CmdOrCtrl+W', click: () => { if (inner) return closeInner(false, true); t() && closeTab(t().id); } },
      { label: 'Geschlossenen Tab wieder öffnen', accelerator: 'CmdOrCtrl+Shift+T', click: tabWiederOeffnen },
      { label: 'Offene Tabs durchsuchen …', accelerator: 'CmdOrCtrl+Shift+A', click: tabListeUmschalten },
      { label: 'Adresse eingeben', accelerator: 'CmdOrCtrl+L', click: () => { if (!win || win.isDestroyed()) return; vollbildEnde(); win.webContents.focus(); win.webContents.send('focus-address'); } },
      { label: 'Schnellsuche …', accelerator: 'CmdOrCtrl+K', click: openPalette },
      { label: 'Sprachassistent: jetzt zuhören', accelerator: plattform.WIN ? 'Ctrl+Alt+Space' : 'Alt+Space', click: () => asZuhoeren(true) }] },
    { label: 'Bearbeiten', submenu: [
      { role: 'undo', label: 'Widerrufen' }, { role: 'redo', label: 'Wiederholen' }, { type: 'separator' },
      { role: 'cut', label: 'Ausschneiden' }, { role: 'copy', label: 'Kopieren' }, { role: 'paste', label: 'Einsetzen' }, { role: 'selectAll', label: 'Alles auswählen' }, { type: 'separator' },
      { label: 'Auf der Seite suchen …', accelerator: 'CmdOrCtrl+F', click: suchenOeffnen },
      { label: 'Weitersuchen', accelerator: 'CmdOrCtrl+G', click: () => win && win.webContents.send('suchen', { weiter: 1 }) },
      { label: 'Rückwärts suchen', accelerator: 'CmdOrCtrl+Shift+G', click: () => win && win.webContents.send('suchen', { weiter: -1 }) }] },
    { label: 'Darstellung', submenu: [
      { label: 'Neu laden', accelerator: 'CmdOrCtrl+R', click: () => t() && tabNeuLaden(t().view.webContents) },
      { label: 'Laden stoppen', accelerator: 'CmdOrCtrl+.', click: () => { const x = inner ? inner.view : t() && t().view; if (x) x.webContents.stop(); } },
      { label: 'Zurück', accelerator: 'CmdOrCtrl+[', click: () => t() && tabZurueck(t().view.webContents) },
      { label: 'Vorwärts', accelerator: 'CmdOrCtrl+]', click: () => t() && t().view.webContents.navigationHistory.goForward() },
      { type: 'separator' },
      { label: 'Vergrössern', accelerator: 'CmdOrCtrl+Plus', click: () => seiteZoom(1) },
      { label: 'Vergrössern', accelerator: 'CmdOrCtrl+=', visible: false, acceleratorWorksWhenHidden: true, click: () => seiteZoom(1) },
      { label: 'Vergrössern', accelerator: 'CmdOrCtrl+Shift+=', visible: false, acceleratorWorksWhenHidden: true, click: () => seiteZoom(1) },
      { label: 'Verkleinern', accelerator: 'CmdOrCtrl+-', click: () => seiteZoom(-1) },
      { label: 'Originalgrösse', accelerator: 'CmdOrCtrl+0', click: () => seiteZoom(0) },
      { type: 'separator' },
      { label: 'Nächster Bereich (Leiste, Seitenleiste, Seite)', accelerator: 'F6', click: () => bereichWechseln(1) },
      { label: 'Vorheriger Bereich', accelerator: 'Shift+F6', click: () => bereichWechseln(-1) },
      { label: 'Nächster Tab', accelerator: 'Ctrl+Tab', click: () => tabWechseln(1) },
      { label: 'Vorheriger Tab', accelerator: 'Ctrl+Shift+Tab', click: () => tabWechseln(-1) },
      // Wie Safari und Chrome: ⌘⇧] / ⌘⇧[ und ⌥⌘→ / ⌥⌘← wechseln den Tab
      { label: 'Nächster Tab', accelerator: 'CmdOrCtrl+Shift+]', visible: false, acceleratorWorksWhenHidden: true, click: () => tabWechseln(1) },
      { label: 'Vorheriger Tab', accelerator: 'CmdOrCtrl+Shift+[', visible: false, acceleratorWorksWhenHidden: true, click: () => tabWechseln(-1) },
      { label: 'Nächster Tab', accelerator: 'Alt+CmdOrCtrl+Right', visible: false, acceleratorWorksWhenHidden: true, click: () => tabWechseln(1) },
      { label: 'Vorheriger Tab', accelerator: 'Alt+CmdOrCtrl+Left', visible: false, acceleratorWorksWhenHidden: true, click: () => tabWechseln(-1) },
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => ({ label: 'Tab ' + n, accelerator: 'CmdOrCtrl+' + n, visible: false, acceleratorWorksWhenHidden: true, click: () => tabNummer(n) })),
      { type: 'separator' }, { label: 'Zwei Seiten nebeneinander ein/aus', accelerator: 'Alt+CmdOrCtrl+S', click: teilungUmschalten }, { role: 'togglefullscreen', label: 'Vollbild' }] },
    { label: 'Tagebuch', submenu: [
      { label: 'Tagebuch öffnen', accelerator: 'CmdOrCtrl+Alt+T', click: openDiary },
      { label: 'Kalender', accelerator: 'CmdOrCtrl+Alt+K', click: () => openPage('kalender', 'Lumen – Kalender', 1040, 820) },
      { label: 'Notfall-Hilfe', accelerator: 'CmdOrCtrl+Alt+H', click: () => openOverlay('sos') }] },
    { label: 'Lesezeichen', submenu: [
      { label: 'Lesezeichen setzen oder entfernen', accelerator: 'CmdOrCtrl+D', click: () => win && win.webContents.send('do', 'toggleBookmark') },
      { label: 'Später lesen', accelerator: 'CmdOrCtrl+Shift+D', click: () => { const at = active(); if (at && !inner && !locked && !overlay) spaeterUmschalten(at.view.webContents); } },
      { label: 'Lesezeichen und Später lesen …', accelerator: 'Alt+CmdOrCtrl+B', click: () => openPage('lesezeichen') },
      { label: 'Aus Safari, Chrome oder einer Datei übernehmen …', click: () => { if (!locked && !overlay) innerPage('lesezeichen', '#uebernehmen'); } },
      { type: 'separator' },
      { label: 'Verlauf', accelerator: 'CmdOrCtrl+Y', click: openHistory },
      { label: 'Lesemodus', accelerator: 'CmdOrCtrl+Shift+R', click: () => { const at = active(); if (at && /^https?:/.test(at.view.webContents.getURL()) && !locked && !overlay) at.view.webContents.executeJavaScript(readerJs()).catch(() => {}); } },
      { label: 'Downloads', accelerator: 'CmdOrCtrl+Shift+J', click: openDownloads },
      { label: 'Drucken …', accelerator: 'CmdOrCtrl+P', click: () => t() && t().view.webContents.print() }] },
    { role: 'help', label: 'Hilfe', submenu: [{ label: 'Einführung und häufige Fragen', click: () => openPage('hilfe', 'Lumen – Einführung', 760, 720) }, { label: 'Rückmeldung geben …', click: () => openPage('rueckmeldung') }, { label: 'Tastenkürzel und Bedienung ohne Maus', accelerator: 'CmdOrCtrl+/', click: () => { if (!locked && !overlay) pageWins.hilfe = innerPage('hilfe', '#tasten'); } }, { label: 'Datenschutz und Impressum', click: () => openPage('datenschutz') }, { label: 'Nutzungsbedingungen', click: () => { if (!locked && !overlay) pageWins.datenschutz = innerPage('datenschutz', '#nutzung'); } }, { label: 'Lizenzen und Quellen', click: () => openPage('lizenzen') }, { type: 'separator' }, { label: 'Hilfe im Internet', click: () => { if (!locked && !overlay) { closeInner(); newTab(hilfeImInternet()); } } }] },
    { role: 'window', label: 'Fenster', submenu: [{ role: 'minimize', label: 'Im Dock ablegen' }, { role: 'zoom', label: 'Zoomen' }] }
  ]));
}

function lookDunkel() { try { const l = lookLoad(); return l.thema === 'dunkel' || (l.thema === 'system' && require('electron').nativeTheme.shouldUseDarkColors); } catch { return false; } }
// Öffnen (Wahl 22.12.): nur der Schriftzug auf der Farbe der Seite, das Hintergrundbild steht erst auf der Startseite
function splashGrund() { return '?grund=' + (lookDunkel() ? 'dunkel' : lookLoad().thema === 'weiss' ? 'weiss' : 'creme'); }
// Windows: Farben der Fensterknöpfe passend zur Kopfzeile (hell oder dunkel)
function titelLeiste() {
  const dunkel = lookDunkel();
  return dunkel ? { color: '#1d2233', symbolColor: '#e8e2d6', height: 36 } : { color: '#f7f1e8', symbolColor: '#26304f', height: 36 };
}
// Fenster mit × geschlossen, Lumen läuft im Dock weiter: alles vergessen, was zum alten Fenster gehörte.
// Sonst zeigte das neue Fenster eine alte Lumen-Seite, alte Ansichten oder Messenger, die gar nicht mehr darin liegen (21.12.).
function fensterWeg() {
  const zu = v => { try { if (v && v.webContents && !v.webContents.isDestroyed()) v.webContents.close(); } catch {} };
  activeId = null; gruppen = []; lzGesendet = -1; if (tabListe) { const v = tabListe; tabListe = null; zu(v); } for (const t of tabs.splice(0)) zu(t.view); // erst vergessen, dann schliessen
  if (inner) { const v = inner.view; inner = null; zu(v); }
  for (const n of Object.keys(waPark)) { zu(waPark[n].view); delete waPark[n]; }
  waOffen.length = 0;
  for (const n of Object.keys(msgBg)) { zu(msgBg[n].view); delete msgBg[n]; } // nachrHintergrund() legt sie im neuen Fenster wieder an
  zu(linkView); linkView = null; linkText = ''; linkTab = null;
  zu(teilerView); teilerView = null; teilerOben = ''; teilung = null;
  zu(vorView); vorView = null; vorRect = null; vorListe = [];
  zu(palette); palette = null; afWeg();
  zu(asView); asView = null; asViewBereit = false; asOffen = false;
  zu(sideView); sideView = null; sidePanel = false;
  zu(splash); splash = null;
  vollbildWc = null; vollbildAn = false;
  win = null;
}
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 600, minHeight: 400, title: 'Lumen',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : plattform.WIN ? 'hidden' : 'default',
    // Windows: eigene Kopfzeile wie am Mac; Minimieren/Maximieren/Schliessen oben rechts in der Tab-Zeile
    ...(plattform.WIN ? { titleBarOverlay: titelLeiste(), icon: path.join(UI, 'icon-gross.png') } : {}),
    webPreferences: { preload: path.join(__dirname, 'ui', 'ui-preload.js'), sandbox: true, devTools: false, autoplayPolicy: 'no-user-gesture-required' }
  });
  try { win.setBounds(screen.getPrimaryDisplay().workArea); } catch {}
  win.maximize(); // Wunsch: gleich bildschirmfüllend öffnen (macOS-Menüleiste und Dock bleiben sichtbar)
  win.loadURL('lumen://app/browser.html');
  createSide();
  // Startbild: das App-Symbol, bis die Startseite bereit ist
  // Startanimation (17.12., Person wählte): Logo, Kreuz aus Licht, Streicher-Klang (abschaltbar unter Darstellung), am Ende durchsichtig
  // Nur beim echten Programmstart (Wunsch 17.12.): Fenster schliessen und wieder öffnen zeigt sie nicht nochmals
  const mitSplash = !splashSchonGezeigt; splashSchonGezeigt = true;
  splash = mitSplash ? new WebContentsView({ webPreferences: { sandbox: true, devTools: false, autoplayPolicy: 'no-user-gesture-required' } }) : null;
  let splashFertig = false, splashBereit = false;
  if (splash) {
  splash.setBackgroundColor('#00000000');
  win.contentView.addChildView(splash);
  splash.webContents.loadURL('lumen://app/splash.html' + splashGrund());
  splash.webContents.on('page-title-updated', (ev, t) => { if (t === 'fertig') { splashFertig = true; if (splashBereit) endSplash(); } });
  const fitSplash = () => { if (splash && win) { const [w, h] = win.getContentSize(); splash.setBounds({ x: 0, y: 0, width: w, height: h }); } };
  fitSplash(); win.on('resize', fitSplash);
  }
  const t0 = Date.now();
  const endSplash = (sofort) => {
    if (!splash) return;
    splashBereit = true;
    if (!splashFertig && sofort !== true) return; // die Animation endet selbst durchsichtig und meldet «fertig»
    const sp = splash;
    if (splash === sp) splash = null; try { win && win.contentView.removeChildView(sp); sp.webContents.close(); } catch {} layout();
  };
  setTimeout(() => endSplash(true), 7000); // spätestens nach 7 Sekunden
  win.on('resize', layout);
  for (const ev of ['enter-full-screen', 'leave-full-screen']) win.on(ev, () => { layout(); vollbildTastatur(); setTimeout(() => { layout(); vollbildTastatur(); }, 400); }); // Grösse nach dem Wechsel sicher übernehmen, Tastatur beim Video
  win.on('leave-full-screen', () => { if (vollbildWc && !vollbildWc.isDestroyed()) vollbildVerlassen(vollbildWc); }); // Fenster über Menü, F11 oder den grünen Knopf verkleinert: Das Video füllte sonst weiter das Fenster, ohne Leiste
  win.on('focus', () => setTimeout(vollbildTastatur, 0)); // aus einer anderen App zurück: Electron gibt die Tastatur sonst der Leiste
  win.on('close', () => { if (tabsGeladen && tabs.length) tabsMerken(); }); // offene Tabs fürs nächste Öffnen merken, solange sie noch da sind
  win.on('closed', fensterWeg);
  // Wieder geöffnet (Fenster mit × zu, Lumen lief im Dock weiter): keine Startanimation, also unsichtbar bleiben,
  // bis die Startseite fertig ist, statt sie halb aufgebaut zu zeigen (21.12.)
  let sichtbar = mitSplash;
  const zeigen = () => { if (sichtbar || !win || win.isDestroyed()) return; sichtbar = true; try { win.setOpacity(1); } catch {} };
  if (!mitSplash) { try { win.setOpacity(0); } catch {} setTimeout(zeigen, 1500); }
  win.webContents.once('did-finish-load', () => {
    const nachUpdate = restoreSession();
    const frueher = nachUpdate ? { tabs: [], gruppen: [] } : tabsVonFrueher(); // Tabs vom letzten Mal (auch nach einem Absturz) im Hintergrund, vorne die Startseite
    newTab(process.env.LUMEN_START_URL || START);
    gruppen = gruppen.concat(frueher.gruppen); lzGesendet = -1;
    for (const x of frueher.tabs) { const t = newTab(x.u, true, { ti: x.ti }); t.fest = !!x.f; t.gruppe = x.g || null; }
    tabsOrdnen();
    for (const u of pendingUrls.splice(0)) newTab(u);
    tabsGeladen = true; tabsMerkenBald();
    const act = tabs.find(t => t.id === activeId);
    if (act && !act.view.webContents.isDestroyed()) act.view.webContents.once('did-finish-load', () => { setTimeout(endSplash, 150); setTimeout(zeigen, 60); }); else { endSplash(); zeigen(); }
    // Sperre oder Notfall/Fokus-Fragen liefen schon vor dem Schliessen: dem neuen Fenster wieder zeigen (sonst leere Fläche)
    locked = null; // checkTime() gleich unten stellt eine laufende Sperre neu fest und schickt sie dem neuen Fenster
    if (overlay) { const o = overlay; overlay = null; openOverlay(o); }
    checkTime();
    const nurBegleiten = !s.setupDone && fs.existsSync(path.join(app.getPath('userData'), 'nur-begleiten.json'));
    if ((!s.setupDone && !nurBegleiten) || process.env.LUMEN_WIZARD) openWizard();
    else if (einrichtungWeiter()) openWizard(true);
    else if (nurBegleiten) setTimeout(() => seiteOeffnen('begleiten'), 1200);
    else if (s.setupDone && fernLesen()) setTimeout(() => { if (!inner && !locked && !overlay) fernSeite(); }, 4000); // Verbindung noch nicht fertig: daran erinnern
    setTimeout(nachrHintergrund, 8000); setTimeout(mailPruefen, 15000);
  });
}

app.whenReady().then(() => {
  i18n.setzen(lookLoad().sprache);
  try { i18n.landSetzen(app.getLocaleCountryCode()); } catch {} // für die Notrufnummern (Anlaufstellen)
  if (helloWin) helloWin.verfuegbar().catch(() => {}); // Windows Hello eingerichtet? (für die privaten Bereiche)
  { const pm = require('electron').powerMonitor; for (const ev of ['lock-screen', 'suspend', 'user-did-resign-active']) pm.on(ev, () => privatSperren()); } // Bildschirm gesperrt, Ruhezustand, Benutzer gewechselt
  settings.init(app.getPath('userData'));
  altesLoeschen(app.getPath('userData'));
  s = settings.load();
  ses = session.fromPartition('persist:lumen');
  ses.setUserAgent(normalUA(ses.getUserAgent())); // wie ein normaler Chrome: YouTube und Google liefern sonst teils abgespeckte oder kaputte Seiten
  serveUi(session.defaultSession);
  // Standort nur für die Lumen-Seite «Wetter und Karte»
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb, d) => cb(perm !== 'geolocation' || String((d && d.requestingUrl) || wc.getURL()).startsWith('lumen://app/wetter') || String((d && d.requestingUrl) || wc.getURL()).startsWith('lumen://app/karte') || String((d && d.requestingUrl) || wc.getURL()).startsWith('lumen://app/beichte')));
  // OpenStreetMap-Kacheln (Karte, Wetter, Beichte): eigene Kennung statt Browser-Kennung, kein Referer (Regel der OSM-Kachelserver)
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['https://tile.openstreetmap.org/*'] }, (d, cb) => {
    d.requestHeaders['User-Agent'] = 'Lumen/' + app.getVersion() + (plattform.ANDROID ? ' (Android-App' : process.platform === 'win32' ? ' (Windows-App' : ' (Mac-App') + '; +https://lumenapp-ch.github.io/Lumen/)';
    delete d.requestHeaders.Referer;
    cb({ requestHeaders: d.requestHeaders });
  });
  session.defaultSession.setPermissionCheckHandler((wc, perm, origin, d) => perm !== 'geolocation' || String((d && d.requestingUrl) || (wc && wc.getURL()) || '').startsWith('lumen://app/wetter') || String((d && d.requestingUrl) || (wc && wc.getURL()) || '').startsWith('lumen://app/karte') || String((d && d.requestingUrl) || (wc && wc.getURL()) || '').startsWith('lumen://app/beichte'));
  serveUi(ses);
  werbe.setup({ app, ipcMain, aus: wc => webappIds.has(wc.id) });
  setupFilter();
  betrug.init(app.getPath('userData'));
  setTimeout(() => betrugHolen().catch(() => {}), 12000); setInterval(() => betrugHolen().catch(() => {}), 3600000);
  loadBookmarks();
  setupDownloads();
  buildMenu();
  bildMotor.start();
  createWindow();
  try { neuigkeitenStart(); } catch (e) { console.error('Neuigkeiten', e.message); }
  setTimeout(() => updateInfoSenden(true), 6000);
  setInterval(checkTime, 15000);
  setInterval(checkUpdateComing, 4000);
  mtSeit = new Date(); setInterval(() => { try { mtTick(); } catch (err) { console.error('Mitteilungen', err.message); } }, 20000);
  setInterval(focusTick, 15000); setInterval(videoFrage, 2000); // die Frage kommt gleich am Ende des Videos
  setInterval(fzTick, 20000); setTimeout(fzTick, 4000);
  setInterval(() => { try { weckerTick(); agTick(); } catch {} try { termineTick(); } catch {} try { ktTick(); } catch (err) { console.error('Kontakte', err.message); } try { dtTick(); } catch {} }, 15000); setTimeout(() => { try { const l = tmLoad().laeuft; if (l) { if (l.sperre && l.phase === 'arbeit' && Date.now() < l.ende) timerFokus = { id: 'timer-' + l.start, titel: l.titel, art: 'ablenkung', erlaubt: [], suche: true, von: '', bis: new Date(l.ende).toTimeString().slice(0, 5), an: true, tage: [] }; tmCheck(); } agTick(); } catch {} }, 3000);
  setInterval(usageTick, 30000);
  setInterval(watcherTick, 60000);
  setInterval(syncNow, 5 * 60000); setTimeout(syncNow, 8000);
  setInterval(() => abJetzt(false).catch(() => {}), 60000); setTimeout(() => abJetzt(false).catch(() => {}), 10000);
  setTimeout(maybeTour, 2500);
  setTimeout(() => messengerSymboleHolen().catch(() => {}).then(() => webAppSymboleNachholen()).catch(() => {}), 25000); // echte Logos (21.12.)
  setInterval(() => { flushUsage(); }, 5 * 60000);
  app.on('before-quit', flushUsage);
  app.on('before-quit', () => abKoppelnEnde());
  app.on('will-quit', () => appleTx.beenden());
  app.on('before-quit', () => { if (tabsGeladen && tabs.length) tabsMerken(); });
  // Beenden mit ⌘Q, während ein Timer läuft oder bald ein Wecker kommt: fragen, ob Lumen lieber im Hintergrund weiterläuft (Wunsch 19.12.)
  { let darfBeenden = false; const pm = require('electron').powerMonitor;
    pm.on('shutdown', () => { darfBeenden = true; });
    // Zuerst sichern, was in der offenen Seite oder im Notfall gerade getippt wurde (nicht beim Herunterfahren: das soll Lumen nie aufhalten)
    let gesichert = false;
    app.on('before-quit', e => {
      if (gesichert || darfBeenden || updateQuitAt || !win || win.isDestroyed()) return;
      const l = [inner && inner.view.webContents, overlay && win.webContents].filter(Boolean); if (!l.length) return;
      e.preventDefault(); gesichert = true; setTimeout(() => { gesichert = false; }, 3000);
      Promise.all(l.map(wc => sichernDann(wc, () => {}))).finally(() => app.quit());
    });
    app.on('before-quit', e => {
      if (e.defaultPrevented || darfBeenden || updateQuitAt || !plattform.MAC || !win || win.isDestroyed()) return;
      const l = tmLoad().laeuft, w = naechsterWecker();
      if (!l && !w) return;
      const was = l ? `Der Wecker «${l.titel}» läuft noch bis ${new Date(l.ende).toTimeString().slice(0, 5)} Uhr.` : w.w.titel ? `Der Wecker «${w.w.titel}» ist um ${w.w.zeit} Uhr gestellt.` : `Der Wecker ist um ${w.w.zeit} Uhr gestellt.`;
      e.preventDefault();
      const r = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Im Hintergrund weiterlaufen', 'Trotzdem beenden'], defaultId: 0, cancelId: 0, message: was, detail: 'Wenn du Lumen ganz beendest, klingelt es nicht. Läuft Lumen im Hintergrund weiter, öffnet es sich zur richtigen Zeit und klingelt.' });
      if (r === 1) { darfBeenden = true; setImmediate(() => app.quit()); }
      else { try { win.close(); } catch {} }
    });
  }
  setInterval(() => { reportTick(); riskTick(); }, 30000); setTimeout(() => { reportTick(); riskTick(); }, 5000);
  setTimeout(() => { if (sosUntil() > Date.now()) openOverlay('sos'); }, 1500);
  app.on('activate', () => { if (!win) createWindow(); });
  setTimeout(askDefaultBrowser, 4000);
  // Sprachassistent: hört nicht bei gesperrtem Bildschirm oder im Ruhezustand; Pause in Schlafens- und Fokuszeiten (wenn gewählt)
  { const pm = require('electron').powerMonitor; for (const ev of ['lock-screen', 'suspend']) pm.on(ev, () => { asGesperrt = true; asAktualisieren(); }); for (const ev of ['unlock-screen', 'resume']) pm.on(ev, () => { asGesperrt = false; asAktualisieren(); }); }
  setTimeout(asAktualisieren, 6000);
  setInterval(() => { if (!asLoad().an) return; const p = asPause(); if (p !== asPauseAlt) { asPauseAlt = p; asAktualisieren(); } }, 30000);
});
// Als Standardbrowser: Links aus anderen Apps im Lumen-Browser öffnen
let pendingUrls = [];
// Windows: Links aus anderen Programmen kommen als Startargument; ein zweites Lumen gibt sie an das laufende weiter
if (plattform.WIN) {
  if (!app.requestSingleInstanceLock()) app.exit(0);
  const urlAus = argv => (argv || []).slice(1).find(a => /^https?:\/\//i.test(a));
  const u0 = urlAus(process.argv); if (u0) pendingUrls.push(u0);
  app.on('second-instance', (e, argv) => {
    const u = urlAus(argv);
    if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.focus(); if (u && tabs.length) { if (!locked && !overlay) closeInner(); newTab(u); } else if (u) pendingUrls.push(u); }
    else if (u) pendingUrls.push(u);
  });
}
function makeDefaultBrowser() {
  // Windows: Lumen ist vom Installationsprogramm als Browser angemeldet; wählen muss man es in den Windows-Einstellungen
  if (plattform.WIN) { shell.openExternal('ms-settings:defaultapps?registeredAppMachine=Lumen').catch(() => {}); return; }
  if (process.platform !== 'darwin') return;
  // macOS fragt dann selbst nach, ob Lumen der Standardbrowser sein soll
  app.setAsDefaultProtocolClient('http'); app.setAsDefaultProtocolClient('https');
}
function askDefaultBrowser() {
  if (plattform.WIN) return askDefaultBrowserWin();
  if (process.platform !== 'darwin' || !app.isPackaged || app.isDefaultProtocolClient('https')) return;
  const f = path.join(app.getPath('userData'), 'standardbrowser.json');
  let last = ''; try { last = JSON.parse(fs.readFileSync(f, 'utf8')).asked; } catch {}
  if (last === todayStr()) return; // höchstens einmal am Tag fragen
  try { sicher.schreiben(f, JSON.stringify({ asked: todayStr() })); } catch {}
  makeDefaultBrowser();
}
function istStandardWin() {
  return new Promise(res => require('child_process').execFile('reg.exe', ['query', 'HKCU\\Software\\Microsoft\\Windows\\Shell\\Associations\\UrlAssociations\\https\\UserChoice', '/v', 'ProgId'], { windowsHide: true, timeout: 5000 }, (e, out) => res(!e && /Lumen/i.test(String(out)))));
}
// Windows: Ist Lumen nicht Standardbrowser, einmal pro Woche freundlich fragen (öffnet die Windows-Einstellungen)
async function askDefaultBrowserWin() {
  if (!app.isPackaged) return;
  if (wizardWin && !wizardWin.isDestroyed()) { setTimeout(askDefaultBrowserWin, 5 * 60000); return; } // nicht mitten in der Einrichtung fragen
  if (await istStandardWin()) return;
  const f = path.join(app.getPath('userData'), 'standardbrowser.json');
  let last = 0; try { last = JSON.parse(fs.readFileSync(f, 'utf8')).am || 0; } catch {}
  if (Date.now() - last < 7 * 24 * 3600 * 1000) return;
  try { sicher.schreiben(f, JSON.stringify({ am: Date.now() })); } catch {}
  if (!win || win.isDestroyed()) return;
  const r = await dialog.showMessageBox(win, { type: 'question', buttons: ['Einstellungen öffnen', 'Später'], defaultId: 0, cancelId: 1, message: 'Lumen als Standardbrowser verwenden?', detail: 'Dann öffnen sich Links aus anderen Programmen (Mail, Word …) geschützt in Lumen. In den Windows-Einstellungen bei «Lumen» auf «Als Standard festlegen» klicken.' });
  if (r.response === 0) makeDefaultBrowser();
}
app.on('open-file', (e, file) => { e.preventDefault(); });
app.on('open-url', (e, url) => {
  e.preventDefault();
  if (win && tabs.length) { if (!locked && !overlay) closeInner(); newTab(url); win.focus(); } else pendingUrls.push(url); // eine offene Lumen-Seite verdeckte sonst den neuen Tab
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('web-contents-created', (e, wc) => {
  if (ses && wc.session === ses) dienstHaken(wc);
  // Sicherheit: Lumen-eigene Seiten (Tagebuch, Einstellungen, Mail …) haben Zugriff auf Lumen-Funktionen.
  // Sie dürfen deshalb nie zu einer fremden Webseite wechseln (Link, hineingezogene Adresse, Weiterleitung).
  // Webadressen öffnen stattdessen in einem normalen, gefilterten Tab.
  if (!(ses && wc.session === ses)) { // Webseiten-Tabs haben eigene Regeln
    const nurLumen = (ev, url) => {
      if (String(url).startsWith('lumen://app/')) return;
      ev.preventDefault();
      if (/^https?:/i.test(url) && win && !win.isDestroyed() && !locked && !overlay) { closeInner(); newTab(url); }
    };
    wc.on('will-navigate', nurLumen);
    wc.on('will-redirect', nurLumen);
    wc.setWindowOpenHandler(({ url }) => { nurLumen({ preventDefault() {} }, url); return { action: 'deny' }; });
  }
  wc.on('before-input-event', (ev, input) => {
    // Entwicklerwerkzeuge sperren
    if ((input.meta || input.control) && input.alt && /^[ijc]$/i.test(input.key)) ev.preventDefault();
    if (input.key === 'F12') ev.preventDefault();
  });
});

module.exports = { toUrl };
