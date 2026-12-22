// Administrator-Recht abgeben (Assistent nur Mac, 21.12.; unter Windows nur die Erkennung): Wer das Admin-Passwort kennt, kann jeden Schutz aufheben.
// Lumen erkennt ein Admin-Konto und stellt es mit einem Assistenten auf «Standard» um. Reihenfolge, damit sich
// niemand aussperrt: erst ein Admin-Konto der Vertrauensperson sicherstellen (neu anlegen oder bestehendes prüfen),
// dann das eigene Konto aus der Gruppe «admin» nehmen. Beides in einem einzigen Admin-Schritt, mit Prüfung dazwischen.
'use strict';
const { execFile } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');

const run = (cmd, args) => new Promise(res => execFile(cmd, args, { timeout: 20000 }, (err, out, errOut) => res({ ok: !err, out: String(out || ''), err: String(errOut || '') })));
const sh = s => "'" + String(s).replace(/'/g, "'\\''") + "'";
const NAME_OK = /^[a-z_][a-z0-9_.-]{0,30}$/;

function benutzer() { try { return os.userInfo().username; } catch { return process.env.USER || ''; } }

// Windows: Gehört das angemeldete Konto zur Gruppe «Administratoren»? (S-1-5-32-544, auch wenn die Rechte gerade ruhen)
const istAdminAusWhoami = text => /\bS-1-5-32-544\b/.test(String(text));
async function istAdmin(name = benutzer()) {
  if (process.platform === 'win32') return istAdminAusWhoami((await run(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'whoami.exe'), ['/groups', '/fo', 'csv', '/nh'])).out);
  if (process.platform !== 'darwin' || !NAME_OK.test(name)) return false;
  const r = await run('/usr/sbin/dseditgroup', ['-o', 'checkmember', '-m', name, 'admin']);
  return /^yes\b/.test(r.out.trim());
}

// Andere Admin-Konten (ohne root und ohne das eigene)
async function andereAdmins() {
  if (process.platform !== 'darwin') return [];
  const r = await run('/usr/bin/dscl', ['.', '-read', '/Groups/admin', 'GroupMembership']);
  const ich = benutzer();
  const namen = r.out.replace(/^GroupMembership:\s*/, '').split(/\s+/).filter(n => n && n !== 'root' && n !== ich && NAME_OK.test(n));
  const liste = [];
  for (const n of namen) {
    const u = await run('/usr/bin/dscl', ['.', '-read', '/Users/' + n, 'RealName', 'UniqueID']);
    const id = +((u.out.match(/UniqueID:\s*(-?\d+)/) || [])[1] || 0);
    if (id < 500) continue; // Systemkonten
    const real = (u.out.match(/RealName:\s*\n?\s*(.+)/) || [])[1] || n;
    liste.push({ name: n, anzeige: real.trim() });
  }
  return liste;
}

// Stimmt das Passwort für dieses Konto? (ohne Admin-Rechte)
async function passwortStimmt(name, pw) {
  if (!NAME_OK.test(name) || !pw) return false;
  return (await run('/usr/bin/dscl', ['.', '-authonly', name, pw])).ok;
}

async function freierName(basis = 'vertrauensperson') {
  for (let i = 0; i < 20; i++) {
    const n = i ? basis + (i + 1) : basis;
    if (!(await run('/usr/bin/dscl', ['.', '-read', '/Users/' + n])).ok) return n;
  }
  return basis + crypto.randomBytes(2).toString('hex');
}

// Passwörter nie auf der Befehlszeile des Aufrufs: eigene Dateien (nur lesbar für uns), im Admin-Schritt gelesen und gelöscht
function geheimDatei(inhalt) {
  const f = path.join(os.tmpdir(), 'lumen-' + crypto.randomBytes(8).toString('hex'));
  fs.writeFileSync(f, inhalt, { mode: 0o600 });
  return f;
}

/**
 * runAsAdmin(script, prompt) aus lib/settings.js.
 * neu: { neu: true, passwort, eigenesPasswort } legt ein verstecktes Admin-Konto «Vertrauensperson» an
 * bestehend: { konto, passwort } nutzt ein vorhandenes Admin-Konto (Passwort wird vorher geprüft)
 */
async function abgeben(runAsAdmin, opt) {
  if (process.platform !== 'darwin') return { ok: false, error: 'Nur am Mac.' };
  const ich = benutzer();
  if (!NAME_OK.test(ich)) return { ok: false, error: 'Benutzername nicht erkannt.' };
  if (!(await istAdmin(ich))) return { ok: true, schon: true };
  const pw = String(opt.passwort || '');
  if (pw.length < 10) return { ok: false, error: 'Das Passwort der Vertrauensperson braucht mindestens 10 Zeichen.' };
  let konto, dateien = [];
  const schritte = [];
  try {
    if (opt.neu) {
      const eigen = String(opt.eigenesPasswort || '');
      if (!(await passwortStimmt(ich, eigen))) return { ok: false, error: 'Dein eigenes Mac-Passwort stimmt nicht.' };
      konto = await freierName();
      const fPw = geheimDatei(pw), fEigen = geheimDatei(eigen); dateien = [fPw, fEigen];
      // sysadminctl mit -adminUser: das neue Konto bekommt ein «Secure Token» (FileVault, Updates auf Apple-Chips)
      schritte.push(`/usr/sbin/sysadminctl -addUser ${sh(konto)} -fullName 'Vertrauensperson' -password "$(/bin/cat ${sh(fPw)})" -admin -adminUser ${sh(ich)} -adminPassword "$(/bin/cat ${sh(fEigen)})"`,
        `/usr/bin/dscl . -create ${sh('/Users/' + konto)} IsHidden 1`);
    } else {
      konto = String(opt.konto || '');
      if (!NAME_OK.test(konto) || konto === ich || !(await andereAdmins()).some(a => a.name === konto)) return { ok: false, error: 'Dieses Konto ist kein anderes Administrator-Konto.' };
      if (!(await passwortStimmt(konto, pw))) return { ok: false, error: 'Das Passwort für dieses Konto stimmt nicht.' };
    }
    // Erst wenn das Konto der Vertrauensperson sicher Admin ist, das eigene Konto herabstufen
    schritte.push(`/usr/sbin/dseditgroup -o checkmember -m ${sh(konto)} admin | /usr/bin/grep -q '^yes'`,
      `/usr/sbin/dseditgroup -o edit -d ${sh(ich)} -t user admin`);
    await runAsAdmin(schritte.join(' && '), 'Lumen: Dein Konto wird zum Standardkonto. Bitte ein letztes Mal dein Administrator-Passwort eingeben.');
  } catch (err) {
    return { ok: false, error: /abgebrochen/.test(err.message) ? 'Abgebrochen.' : 'Nicht geklappt: ' + String(err.message).replace(/password\S*\s+\S+/gi, '').slice(0, 200) };
  } finally { for (const f of dateien) fs.rmSync(f, { force: true }); }
  // Nachprüfen
  if (await istAdmin(ich)) return { ok: false, error: 'Dein Konto ist noch Administrator. Bitte nochmals versuchen.' };
  if (!(await istAdmin(konto))) return { ok: false, error: 'Achtung: Das Konto der Vertrauensperson ist kein Administrator.' };
  return { ok: true, konto, neu: !!opt.neu };
}

module.exports = { istAdminAusWhoami, istAdmin, andereAdmins, passwortStimmt, abgeben, benutzer };
