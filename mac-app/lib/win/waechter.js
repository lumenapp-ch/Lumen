// Lumen-Wächter für Windows: läuft als SYSTEM (Aufgabe «Lumen\Waechter», gestartet über waechter.cmd mit ELECTRON_RUN_AS_NODE=1).
// Gegenstück zu lib/daemon.js am Mac: App-Sperren, Zeitlimits, Sperrzeiten, systemweite Sperrliste (hosts),
// Freigabe-Codes, Löschschutz mit Reserve-Kopie, Antrag zum Entfernen und signierte Updates.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile, execFileSync, spawn } = require('child_process');
const P = require('../plattform');
const prozesse = require('./prozesse');
const netz = require('./netzschutz');
const daemon = require('../daemon'); // gemeinsame Teile: Sperrzeiten, hosts-Block, Safe-Search-Adressen

const DIR = P.SYSTEM_DIR;
const SETTINGS = path.join(DIR, 'settings.json');
const USAGE = path.join(DIR, 'usage.json');
const LOG = path.join(DIR, 'waechter.log');
const TICK = 5;
const SYS32 = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32');

const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const today = () => new Date().toLocaleDateString('sv-SE');
function log(...a) {
  const line = new Date().toISOString() + ' ' + a.join(' ') + '\r\n';
  try { if (fs.statSync(LOG).size > 1024 * 1024) fs.renameSync(LOG, LOG + '.1'); } catch {}
  try { fs.appendFileSync(LOG, line); } catch {}
}

// ---------- systemweite Sperre über die hosts-Datei ----------
let lastHosts = '', hostsFehlerAm = 0;
function syncHosts(s) {
  // Windows: Nur Safe-Search und die eigene Sperrliste. Die grosse Liste (über 45 000 Adressen) würde den DNS-Dienst
  // von Windows minutenlang lahmlegen (auf GitHub geprüft: über eine Minute pro Abfrage). Sie gilt weiterhin im Lumen-Browser,
  // und alle anderen Browser sind ohnehin gesperrt.
  const want = s && s.enabled !== false && s.systemWide !== false ? daemon.buildBlock({ ...s, blockDomains: false }).replace(/\n/g, '\r\n') : '';
  let cur = ''; try { cur = fs.readFileSync(P.HOSTS, 'utf8'); } catch {}
  const base = daemon.stripBlock(cur.replace(/\r\n/g, '\n')).replace(/\n/g, '\r\n');
  const next = want ? base + want : base;
  if (cur === next) { lastHosts = next; return; }
  if (next === lastHosts && cur === next) return;
  try { fs.writeFileSync(P.HOSTS + '.lumen-tmp', next); fs.renameSync(P.HOSTS + '.lumen-tmp', P.HOSTS); }
  catch { fs.writeFileSync(P.HOSTS, next); } // falls ein Virenscanner die Datei hält
  execFile(path.join(SYS32, 'ipconfig.exe'), ['/flushdns'], { windowsHide: true }, () => {});
  lastHosts = next;
  log('hosts aktualisiert', want ? 'aktiv' : 'aus');
}

// ---------- Programme erkennen ----------
const detailCache = new Map(); // pid → Details (Pfad, Produkt …)
let detailLaeuft = false;
let verkn = new Map(); // Zielpfad (klein) → Namen der Verknüpfungen im Startmenü
let verknAm = 0;
async function verknAktualisieren() {
  if (Date.now() - verknAm < 10 * 60000) return; verknAm = Date.now();
  const m = new Map();
  for (const { n, t } of await prozesse.startmenue()) {
    if (!n || !t) continue;
    const k = String(t).toLowerCase();
    if (!m.has(k)) m.set(k, new Set());
    m.get(k).add(String(n).toLowerCase());
  }
  verkn = m;
}
function detailsNachladen(liste) {
  if (detailLaeuft) return;
  const neu = liste.filter(p => (p.sitzung !== 0 || fs.existsSync(path.join(DIR, 'test-sitzung0'))) && !detailCache.has(p.pid) && !prozesse.NIE.has(String(p.exe).toLowerCase())).map(p => p.pid).slice(0, 300);
  if (!neu.length) return;
  detailLaeuft = true;
  prozesse.details(neu).then(ds => {
    for (const pid of neu) detailCache.set(pid, null);
    for (const d of ds) if (d && d.id) detailCache.set(d.id, d);
  }).finally(() => { detailLaeuft = false; });
}

let usage = readJson(USAGE) || {};
function saveUsage() { try { fs.writeFileSync(USAGE, JSON.stringify(usage)); } catch (e) { log('usage', e.message); } }
const beendet = new Map(); // pid → Zeit (nicht jede Sekunde neu versuchen)
function kill(p, why) {
  if (Date.now() - (beendet.get(p.pid) || 0) < 4000) return false;
  beendet.set(p.pid, Date.now());
  prozesse.beenden(p.pid); log('beendet', p.pid, p.exe, why); return true;
}

// Für die Einstellungen: was zuletzt als unbekannter Browser oder VPN gesperrt wurde (nur Namen)
function erkannt(n) {
  melden(n.art === 'vpn' ? 'vpn' : n.art === 'proxy' ? 'proxy' : 'browser');
  const l = (usage.erkannt || []).filter(x => x.name !== n.name);
  l.unshift({ name: n.name, art: n.art, grund: n.grund, t: Date.now() });
  usage.erkannt = l.slice(0, 8);
}

async function tick() {
  const s = readJson(SETTINGS);
  // Windows liest die hosts-Datei nach jeder Änderung neu ein und hält sie dabei kurz fest (EBUSY): dann beim nächsten Mal
  try { syncHosts(s); hostsFehlerAm = 0; } catch (e) { if (e.code !== 'EBUSY' && e.code !== 'EPERM' || Date.now() - hostsFehlerAm > 10 * 60000) { log('hosts', e.message); hostsFehlerAm = Date.now(); } }
  if (!s || s.enabled === false) return;
  if (usage.date !== today()) usage = { date: today(), apps: {}, browser: 0, erkannt: usage.erkannt || [], bitlocker: usage.bitlocker };
  verknAktualisieren().catch(() => {});

  const quiet = daemon.inQuietHours(s);
  const blocked = new Set((s.blockedApps || []).map(a => String(a).toLowerCase()));
  const limitNamen = new Map((s.appLimits || []).filter(l => l && l.app).map(l => [String(l.app).toLowerCase(), l]));
  const limits = new Map([...limitNamen].map(([k, l]) => [k, +l.minutes || 0]));
  const seen = new Set();
  const liste = await prozesse.liste();
  const lebend = new Set(liste.map(p => p.pid));
  for (const pid of detailCache.keys()) if (!lebend.has(pid)) detailCache.delete(pid);
  for (const pid of beendet.keys()) if (!lebend.has(pid)) beendet.delete(pid);
  detailsNachladen(liste);

  netz.angemeldeteBrowser().catch(() => {});
  netz.netzPruefen(s, log).then(l => { for (const x of l || []) erkannt({ name: x.name, art: x.art, grund: x.art === 'proxy' ? 'Proxy ausgeschaltet' : 'VPN getrennt' }); }).catch(() => {});
  const nctx = { bekannt: x => Object.prototype.hasOwnProperty.call(prozesse.BROWSER_EXE, x + '.exe'), limitiert: new Set(limits.keys()), systemRoot: process.env.SystemRoot || 'C:\\Windows' };
  const ctx = { blocked, limits, verkn, app: P.APP, reserve: path.join(DIR, 'reserve'), systemRoot: process.env.SystemRoot || 'C:\\Windows', sitzung0: fs.existsSync(path.join(DIR, 'test-sitzung0')) };
  for (const p of liste) {
    if (p.pid === process.pid) continue;
    const u = prozesse.urteil(p, detailCache.get(p.pid), ctx);
    if (!u) {
      // Unbekannte Browser und VPN-Programme (nur Programme im Konto der Person, nie Windows selbst)
      if ((p.sitzung !== 0 || ctx.sitzung0) && !prozesse.NIE.has(String(p.exe).toLowerCase())) {
        const n = netz.urteil(p, detailCache.get(p.pid), s, { ...nctx, browserPfade: await netz.angemeldeteBrowser().catch(() => new Set()) });
        if (n) { kill(p, (n.art === 'vpn' ? 'VPN-Programm: ' : 'unbekannter Browser: ') + n.name + ' (' + n.grund + ')'); erkannt(n); }
      }
      continue;
    }
    if (u === 'lumen') { if (!seen.has('lumen')) { usage.browser = (usage.browser || 0) + TICK; seen.add('lumen'); } continue; }
    if (u === 'kopie' || u === 'node') { if (kill(p, u === 'node' ? 'Lumen als Node-Werkzeug gestartet' : 'Lumen-Kopie ausserhalb von Programme')) melden('kopie'); continue; }
    if (u.gesperrt) { kill(p, 'gesperrt (' + u.gesperrt + ')'); continue; }
    if (u.limit) {
      const name = limitNamen.get(u.limit).app;
      if (!seen.has(u.limit)) { usage.apps[name] = (usage.apps[name] || 0) + TICK; seen.add(u.limit); }
      if (quiet || usage.apps[name] > limits.get(u.limit) * 60) kill(p, quiet ? 'Sperrzeit' : 'Zeitlimit');
    }
  }
  if (quiet && !usage.quietSince) usage.quietSince = Date.now();
  if (!quiet) usage.quietSince = 0;
  usage.quiet = quiet;
  usage.updated = Date.now();
  saveUsage();
}

// ---------- Freigabe-Codes (geprüft in lib/schutz.js) ----------
function codesAufraeumen() { for (const n of ['codes.json', 'codes.json.tmp']) try { fs.unlinkSync(path.join(DIR, n)); } catch {} }

// ---------- Neustart des Wächters (nach Update oder neuer Reserve) ----------
// Die Aufgabe würde ihn spätestens nach 5 Minuten wieder starten; so geht es in wenigen Sekunden.
function neuStarten() {
  try {
    spawn(path.join(SYS32, 'cmd.exe'), ['/d', '/c', `timeout /t 4 /nobreak >nul & schtasks /Run /TN "${P.AUFGABE}"`], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  } catch (e) { log('Neustart', e.message); }
  setTimeout(() => process.exit(0), 800);
}

// ---------- Update ohne Absturz ----------
const PENDING = path.join(DIR, 'update.json');
let reopen = false;
const lumenProcs = async () => (await prozesse.liste()).filter(p => String(p.exe).toLowerCase() === 'lumen.exe' && p.sitzung !== 0 && p.pid !== process.pid);
// ---------- Sofort-Meldungen an die Vertrauensperson (direkt an den Mitteilungsdienst des Handys, ohne eigenen Server) ----------
// Abos und Schlüssel liegen in einem eigenen Ordner, den nur SYSTEM und Administratoren lesen dürfen.
const GEHEIM = path.join(DIR, 'geheim');
function geheimOrdner() {
  try {
    fs.mkdirSync(GEHEIM, { recursive: true });
    execFileSync(path.join(SYS32, 'icacls.exe'), [GEHEIM, '/inheritance:r', '/grant:r', '*S-1-5-18:(OI)(CI)F', '*S-1-5-32-544:(OI)(CI)F', '/Q'], { windowsHide: true, timeout: 15000 });
    return true;
  } catch (e) { log('Geheim-Ordner', e.message); return false; }
}
// Mit «Schnellstart» fährt Windows nicht ganz herunter: os.uptime() zählt dann über das Ausschalten hinweg weiter und
// ein ausgeschalteter PC sähe aus wie ein beendeter Wächter. Massgebend ist das letzte Einschalten (Kernel-Boot, 27).
let eingeschaltet = 0;
const einschaltenLesen = () => require('./admin').ps("$e = Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-Kernel-Boot'; Id = 27 } -MaxEvents 1 -ErrorAction Stop; [string][DateTimeOffset]::new($e.TimeCreated).ToUnixTimeMilliseconds()", 30000)
  .then(o => { const t = +String(o).trim(); if (t > 0 && t <= Date.now()) eingeschaltet = t; }).catch(() => {});
const uptime = () => eingeschaltet ? Math.min(os.uptime(), (Date.now() - eingeschaltet) / 1000) : os.uptime();
let meldung = null; // wird beim Start des Wächters gesetzt
function melden(art) { try { if (meldung) meldung.melden('umgehung', art); } catch (e) { log('meldung', e.message); } }
let updateJetzt = () => {}; // wird unten gesetzt, sobald runUpdate steht
if (require.main === module && geheimOrdner()) meldung = require('../meldung').create({ log, dir: DIR, geheimDir: GEHEIM, uptime });
// Vor dem Update zeigen, was neu ist, und die Wahl der Person beachten
const updateWahl = require('../update-wahl').create({ dir: DIR, geraet: 'win', schluessel: require('../updater').PUBKEY, log });
const wahlAuftrag = job => { const r = updateWahl.auftrag(job); if (r) updateJetzt(true); };
const schutz = require('../schutz').create({ log, win: true, meldung, onUpdate: () => updateJetzt(), onUpdateWahl: wahlAuftrag });
const updateHooks = {
  entscheid: updateWahl.entscheid, nichts: updateWahl.nichts,
  async beforeReplace(version) {
    schutz.pause(true);
    const running = await lumenProcs();
    reopen = running.length > 0;
    if (reopen) {
      try { fs.writeFileSync(PENDING, JSON.stringify({ version, at: Date.now() })); } catch {}
      for (let i = 0; i < 38; i++) { await new Promise(r => setTimeout(r, 2000)); if (!(await lumenProcs()).length) break; }
    }
    // Alles beenden, was noch aus «Programme» läuft (der Wächter selbst läuft aus der Reserve)
    for (const p of await lumenProcs()) await prozesse.beenden(p.pid);
    await new Promise(r => setTimeout(r, 3000));
  },
  async afterReplace() {
    schutz.pause(false);
    try { fs.unlinkSync(PENDING); } catch {}
    if (!reopen) return;
    reopen = false;
    execFile(path.join(SYS32, 'schtasks.exe'), ['/Run', '/TN', P.AUFGABE_OEFFNEN], { windowsHide: true }, () => {});
  }
};

if (require.main === module) {
  try { fs.unlinkSync(PENDING); } catch {}
  log('Lumen-Wächter (Windows) gestartet');
  daemon.resolveSafe().then(() => { lastHosts = ''; });
  setInterval(() => daemon.resolveSafe(), 6 * 3600 * 1000);
  setInterval(() => tick().catch(e => log('Fehler', e.message)), TICK * 1000);
  codesAufraeumen();
  // BitLocker-Status für die Einstellungen (nur Adminrechte können ihn lesen)
  const bitlocker = () => require('./admin').ps("try { [string](Get-BitLockerVolume -MountPoint $env:SystemDrive -ErrorAction Stop).ProtectionStatus } catch { 'unbekannt' }", 60000)
    .then(o => { const t = String(o).trim(); usage.bitlocker = t === 'On' ? true : t === 'Off' ? false : null; }).catch(() => {});
  setTimeout(bitlocker, 20000); setInterval(bitlocker, 6 * 3600 * 1000);
  schutz.setupInbox();
  const ownVersion = (() => { try { return require('../../package.json').version; } catch { return ''; } })();
  (async () => {
    try {
      const r = await schutz.ensureReserve();
      if (r === 'spaeter') neuStarten(); // neue Reserve liegt bereit, waechter.cmd übernimmt sie beim Start
      else {
        const rv = schutz.versionOf(schutz.RESERVE);
        if (__dirname.toLowerCase().startsWith(schutz.RESERVE.toLowerCase()) && rv && ownVersion && rv !== ownVersion) { log('Neustart mit', rv); neuStarten(); }
      }
    } catch (e) { log('Reserve', e.message); }
  })();
  setInterval(() => schutz.guard().catch(e => log('Löschschutz', e.message)), 4000);
  setInterval(() => schutz.inbox().catch(e => log('Antrag', e.message)), 1000);
  // Sofort-Meldungen: Lebenszeichen, Lücken erkennen, Warteschlange nachschicken
  const meldungTick = () => { try { if (meldung) meldung.tick(readJson(SETTINGS)); } catch (e) { log('meldung', e.message); } };
  einschaltenLesen().finally(() => { setTimeout(meldungTick, 15000); setInterval(meldungTick, 60000); });
  const updater = require('../updater');
  let updateLaeuft = false, updateZuletzt = 0;
  let nochmals = false; // Wahl getroffen, während gerade gesucht wurde
  const runUpdate = async () => {
    if (updateLaeuft) { nochmals = true; return; }
    nochmals = false;
    updateLaeuft = true; updateZuletzt = Date.now();
    try {
      const r = await updater.checkAndInstall(log, updateHooks);
      if (String(r).startsWith('installiert')) {
        const rr = await schutz.ensureReserve().catch(e => { log('Reserve', e.message); return false; });
        log('Neustart nach Update', rr || '');
        neuStarten();
      } else updateWahl.fehler(); // nur, wenn gerade geladen werden sollte
    } catch (e) { log('Update-Fehler', e.message); updateWahl.fehler(); }
    finally { updateLaeuft = false; if (nochmals) setTimeout(runUpdate, 1000); }
  };
  // Auf Wunsch aus der App (Statusseite), höchstens jede Minute
  updateJetzt = gleich => { if (gleich === true || Date.now() - updateZuletzt > 60 * 1000) { log('Update-Suche auf Wunsch'); runUpdate(); } };
  setTimeout(runUpdate, 60 * 1000);
  setInterval(runUpdate, 3600 * 1000);
  tick().catch(e => log('Fehler', e.message));
}

module.exports = { syncHosts, tick };
