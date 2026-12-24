// Automatische Updates, ausgeführt vom Wächter-Dienst (root).
// Ablauf: Manifest laden → Signatur prüfen (Ed25519) → ZIP laden → SHA-256 prüfen → App ersetzen.
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFile } = require('child_process');

const P = require('./plattform');
const APP = P.APP;
const PUBKEY = fs.readFileSync(path.join(__dirname, 'update-key.pem'), 'utf8');
const sh = (cmd, args) => new Promise((res, rej) => execFile(cmd, args, { maxBuffer: 1 << 24 }, (e, out, err) => e ? rej(new Error(err || e.message)) : res(out)));

function cmpVersion(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0); }
  return 0;
}
// Baunummer: zählt immer nur aufwärts, auch wenn die angezeigte Version (z. B. beim öffentlichen Start 1.0) kleiner wird.
// Ohne eigene Angabe (package.json «lumenBuild») folgt sie aus der Version: 2.17.1 → 21701.
function buildAusVersion(v) {
  const p = String(v || '').split('.').map(n => parseInt(n, 10) || 0);
  return (p[0] || 0) * 10000 + Math.min(p[1] || 0, 99) * 100 + Math.min(p[2] || 0, 99);
}
function buildVon(pkg) {
  if (!pkg) return 0;
  const b = Number(pkg.lumenBuild);
  return Number.isInteger(b) && b > 0 ? b : buildAusVersion(pkg.version);
}
// Zweite Signatur, die die Baunummer mit abdeckt. Die erste (signedText) bleibt unverändert, damit ältere Lumen-Versionen
// das Manifest weiterhin annehmen.
function signedText2(m) {
  return ['lumen-build-2', m.version, m.build, m.arm64 && m.arm64.sha256, m.x64 && m.x64.sha256].join('\n');
}
function signedText2Win(m) {
  return ['lumen-build-2', 'win', m.version, m.build, m.win && m.win.sha256].join('\n');
}
function signedText2Android(m) {
  return ['lumen-build-2', 'android', m.version, m.build, m.android && m.android.sha256].join('\n');
}
// win: true = Windows, 'android' = Android, sonst Mac
function verifyBuild(m, win = false) {
  if (!m || !Number.isInteger(m.build) || !m.signature2) return false;
  try { return crypto.verify(null, Buffer.from(win === 'android' ? signedText2Android(m) : win ? signedText2Win(m) : signedText2(m)), PUBKEY, Buffer.from(m.signature2, 'base64')); } catch { return false; }
}
// Ist das Manifest neuer als das Installierte? Mit Baunummer (signiert) zählt sie, sonst wie früher die Version.
function istNeuer(m, pkg, win = false) {
  if (m && m.build != null) return verifyBuild(m, win) && m.build > buildVon(pkg);
  return !!(m && pkg && pkg.version) ? cmpVersion(m.version, pkg.version) > 0 : !!m;
}
function signedText(m) {
  return [m.version, m.arm64 && m.arm64.sha256, m.x64 && m.x64.sha256].join('\n');
}
// Windows hat ein eigenes Manifest (latest-win.json); die Signatur deckt «win» mit ab, damit sich die beiden nie vertauschen lassen
function signedTextWin(m) {
  return [m.version, 'win', m.win && m.win.sha256].join('\n');
}
const signedTextAndroid = m => [m.version, 'android', m.android && m.android.sha256].join('\n');
function verifyManifest(m, win = false) {
  if (!m || !m.version || !m.signature) return false;
  try { return crypto.verify(null, Buffer.from(win === 'android' ? signedTextAndroid(m) : win ? signedTextWin(m) : signedText(m)), PUBKEY, Buffer.from(m.signature, 'base64')); } catch { return false; }
}
// Läuft die neue Fassung auf diesem macOS? Ohne lesbare Angaben gilt ja, damit Updates nie grundlos ausbleiben.
function macosReicht(noetig, da) {
  const z = v => /^\d+(\.\d+){0,2}$/.test(String(v || '').trim());
  return !z(noetig) || !z(da) || cmpVersion(String(da).trim(), String(noetig).trim()) >= 0;
}
function installedPkg() {
  try { return JSON.parse(fs.readFileSync(path.join(P.appResources(APP), 'package.json'), 'utf8')); } catch { return null; }
}
function manifestUrl() {
  try {
    const u = JSON.parse(fs.readFileSync(path.join(P.appResources(APP), 'package.json'), 'utf8')).lumenUpdate.manifest;
    return P.WIN ? u.replace(/latest\.json$/, 'latest-win.json') : u;
  } catch { return ''; }
}

async function checkAndInstall(log, hooks = {}) {
  if (P.WIN) return require('./win/update').checkAndInstall(log, hooks, { manifestUrl, installedPkg, verifyManifest, verifyBuild, istNeuer, buildVon });
  const url = manifestUrl();
  if (!url) return 'kein Update-Ort eingestellt';
  const pkg = installedPkg(), cur = pkg && pkg.version;
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) return 'Manifest nicht erreichbar: ' + res.status;
  const m = await res.json();
  if (!verifyManifest(m)) { log('Update abgelehnt: Signatur ungültig'); return 'Signatur ungültig'; }
  if (m.build != null && !verifyBuild(m)) { log('Update abgelehnt: Signatur der Baunummer ungültig'); return 'Signatur ungültig'; }
  if (pkg && !istNeuer(m, pkg)) { if (hooks.nichts) hooks.nichts(); return 'aktuell (' + cur + ')'; }
  const entry = m[process.arch];
  if (!entry || !/^https:\/\//.test(entry.url)) return 'keine Datei für ' + process.arch;

  // Steht die nötige macOS-Version im Manifest, spart das den Download. Massgebend ist die Prüfung im Paket weiter unten.
  const macos = await sh('/usr/bin/sw_vers', ['-productVersion']).catch(() => '');
  const zuAlt = noetig => { const t = `Update ${m.version} braucht macOS ${String(noetig).trim()}, installiert ist ${String(macos).trim()}`; log(t); return t; };
  if (!macosReicht(m.macos, macos)) { if (hooks.nichts) hooks.nichts(); return zuAlt(m.macos); }
  // Zeigen, was neu ist, und auf die Wahl der Person warten (lib/update-wahl.js); vorher wird nichts geladen
  if (pkg && hooks.entscheid && !hooks.entscheid(m, buildVon(pkg))) return 'wartet ' + m.version;

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-update-'));
  try {
    const zr = await fetch(entry.url, { redirect: 'follow' });
    if (!zr.ok) throw new Error('Download ' + zr.status);
    const buf = Buffer.from(await zr.arrayBuffer());
    const hash = crypto.createHash('sha256').update(buf).digest('hex');
    if (hash !== entry.sha256) throw new Error('Prüfsumme stimmt nicht');
    const zip = path.join(dir, 'lumen.zip');
    fs.writeFileSync(zip, buf);
    await sh('/usr/bin/ditto', ['-x', '-k', zip, path.join(dir, 'neu')]);
    const fresh = path.join(dir, 'neu', 'Lumen.app');
    const neuPkg = JSON.parse(fs.readFileSync(path.join(fresh, 'Contents/Resources/app/package.json'), 'utf8'));
    if (neuPkg.version !== m.version) throw new Error('Version im Paket passt nicht');
    if (m.build != null && buildVon(neuPkg) !== m.build) throw new Error('Baunummer im Paket passt nicht');
    const noetig = await sh('/usr/bin/defaults', ['read', path.join(fresh, 'Contents/Info'), 'LSMinimumSystemVersion']).catch(() => '');
    if (!macosReicht(noetig, macos)) { if (hooks.nichts) hooks.nichts(); return zuAlt(noetig); }
    // Lumen zuerst sauber schliessen lassen (Hinweis mit Countdown in der App), erst dann ersetzen
    if (hooks.beforeReplace) await hooks.beforeReplace(m.version);
    const backup = path.join(dir, 'alt.app');
    await sh('/bin/mv', [APP, backup]);
    try {
      await sh('/usr/bin/ditto', [fresh, APP]);
      await sh('/usr/sbin/chown', ['-R', 'root:wheel', APP]);
      await sh('/bin/chmod', ['-R', 'go-w', APP]);
    } catch (e) {
      await sh('/bin/rm', ['-rf', APP]).catch(() => {});
      await sh('/bin/mv', [backup, APP]);
      throw e;
    }
    log('Update installiert:', cur, '→', m.version);
    if (hooks.afterReplace) await hooks.afterReplace(true).catch(() => {});
    return 'installiert ' + m.version;
  } catch (e) {
    if (hooks.afterReplace) await hooks.afterReplace(false).catch(() => {});
    throw e;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = { PUBKEY, checkAndInstall, verifyManifest, verifyBuild, istNeuer, buildVon, buildAusVersion, signedText, signedText2, signedText2Win, signedTextWin, signedText2Android, signedTextAndroid, cmpVersion, macosReicht };
