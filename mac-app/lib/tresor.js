// Eigener Ersatz für Electron safeStorage auf dem Mac, ohne Schlüsselbund-Abfrage nach Updates.
//
// Warum: macOS merkt sich im Schlüsselbund, welche App einen Eintrag angelegt hat. Ohne Apple-Entwicklerkonto
// (Team-ID) ist das der Code-Hash der App, und der ändert sich mit jedem Update. Darum fragte macOS nach
// jedem Update nach dem Mac-Passwort («Lumen möchte auf den Schlüssel „Lumen Safe Storage“ zugreifen»),
// auch mit fester Code-Signatur.
//
// Lösung: Lumen holt das Geheimnis des Eintrags «Lumen Safe Storage» ein letztes Mal aus dem Schlüsselbund
// und legt es in einer nur für dich lesbaren Datei im Lumen-Ordner ab. Ver- und Entschlüsselt wird danach
// genau wie bisher (gleiches Format «v10», AES-128-CBC, Schlüssel per PBKDF2 wie in Chromium), nur ohne
// Schlüsselbund. Alle bisher gespeicherten Daten bleiben lesbar, nichts muss umgeschrieben werden.
// Neue Installationen bekommen ein neues Zufallsgeheimnis und berühren den Schlüsselbund nie.
//
// Gleiche Schnittstelle wie safeStorage: isEncryptionAvailable(), encryptString(s) → Buffer, decryptString(buf) → String.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const PREFIX = Buffer.from('v10');
const SALT = Buffer.from('saltysalt');
const IV = Buffer.alloc(16, ' ');

function schluesselAus(pw) { return crypto.pbkdf2Sync(Buffer.from(pw, 'utf8'), SALT, 1003, 16, 'sha1'); }

function encryptMit(key, s) {
  const c = crypto.createCipheriv('aes-128-cbc', key, IV);
  return Buffer.concat([PREFIX, c.update(Buffer.from(String(s), 'utf8')), c.final()]);
}
// Neues Format (21.12.): «lg1» + 12 Byte zufälliger IV + AES-256-GCM + 16 Byte Prüfwert. Erkennt jede Veränderung und
// verrät nicht mehr, wenn zwei Einträge gleich anfangen (das alte Format hatte einen festen IV). Alte v10-Daten bleiben lesbar.
const PREFIX2 = Buffer.from('lg1');
function schluessel2Aus(pw) { return Buffer.from(crypto.hkdfSync('sha256', Buffer.from(pw, 'utf8'), Buffer.from('lumen-tresor'), Buffer.from('aes-256-gcm v1'), 32)); }
function encrypt2(key2, s) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key2, iv);
  const data = Buffer.concat([c.update(Buffer.from(String(s), 'utf8')), c.final()]);
  return Buffer.concat([PREFIX2, iv, data, c.getAuthTag()]);
}
function decrypt2(key2, buf) {
  if (buf.length < 3 + 12 + 16) throw new Error('zu kurz');
  const d = crypto.createDecipheriv('aes-256-gcm', key2, buf.subarray(3, 15));
  d.setAuthTag(buf.subarray(buf.length - 16));
  return Buffer.concat([d.update(buf.subarray(15, buf.length - 16)), d.final()]).toString('utf8');
}
function decryptMit(key, buf, key2) {
  buf = Buffer.from(buf);
  if (key2 && buf.length >= 3 && buf.subarray(0, 3).equals(PREFIX2)) return decrypt2(key2, buf);
  // Wie Chromium: ohne Präfix ist der Wert nicht verschlüsselt
  if (buf.length < 3 || !buf.subarray(0, 3).equals(PREFIX)) return buf.toString('utf8');
  const d = crypto.createDecipheriv('aes-128-cbc', key, IV);
  return Buffer.concat([d.update(buf.subarray(3)), d.final()]).toString('utf8');
}

// Die Schlüsseldatei gehört nicht ins Backup (Time Machine): sonst lägen Schlüssel und verschlüsselte Daten zusammen auf der
// Backup-Platte. Ein neuer Mac bekommt die Daten über «Lumen sichern» (eigenes Passwort) oder den Abgleich.
function ausBackupAufruf(datei) {
  const r = spawnSync('/usr/bin/tmutil', ['addexclusion', datei], { encoding: 'utf8', timeout: 10000 });
  return !r.error && r.status === 0;
}

// Standard-Aufruf an /usr/bin/security. Eigene Funktion, damit sich der Ablauf ohne Mac testen lässt.
function securityAufruf(args, timeout) {
  const r = spawnSync('/usr/bin/security', args, { encoding: 'utf8', timeout });
  return { code: r.error ? -1 : r.status, out: (r.stdout || '').trim() };
}

function create(dir, { name = 'Lumen', fallback = null, security = securityAufruf, ausBackup = ausBackupAufruf, platform = process.platform } = {}) {
  const datei = path.join(dir, '.tresor-schluessel');
  // Zweite Kopie des Geheimnisses: Ist die Hauptdatei beschädigt, bleibt der Schlüssel so erhalten
  const kopie = datei + '.kopie';
  const dienst = name + ' Safe Storage';
  let key = null, key2 = null, aufAlt = false, kaputt = false;

  let inhalt = null;
  function lesenAus(f) {
    try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (j && typeof j.pw === 'string' && j.pw) return j; } catch {}
    return null;
  }
  function schreibe(f, text) {
    const tmp = f + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, text, { mode: 0o600 });
    fs.renameSync(tmp, f);
    try { fs.chmodSync(f, 0o600); } catch {}
  }
  function speichern(pw, herkunft, mehr = {}) {
    fs.mkdirSync(dir, { recursive: true });
    inhalt = { v: 1, pw, herkunft, seit: (inhalt && inhalt.seit) || new Date().toISOString(), ...mehr };
    const text = JSON.stringify(inhalt);
    schreibe(datei, text);
    try { schreibe(kopie, text); } catch {}
  }
  // → Geheimnis aus Hauptdatei oder Kopie (und die andere wiederherstellen). kaputt = es gibt eine Datei, aber keine ist lesbar.
  function lesen() {
    const a = lesenAus(datei), b = a ? null : lesenAus(kopie);
    if (a) { inhalt = a; const k = lesenAus(kopie); if (!k || k.pw !== a.pw) { try { schreibe(kopie, fs.readFileSync(datei)); } catch {} } return a.pw; }
    if (b) { inhalt = b; try { schreibe(datei, fs.readFileSync(kopie)); } catch {} return b.pw; }
    if (fs.existsSync(datei) || fs.existsSync(kopie)) kaputt = true;
    return null;
  }
  // Einmal pro Einrichtung: Schlüsseldatei vom Backup ausnehmen (Markierung bleibt an der Datei, auch nach Umbenennen)
  function backupAusschliessen(pw) {
    if (platform !== 'darwin' || (inhalt && inhalt.ohneBackup)) return;
    try { if (ausBackup(datei) && ausBackup(kopie)) speichern(pw, (inhalt && inhalt.herkunft) || 'neu', { ohneBackup: true }); } catch {}
  }

  function laden() {
    if (key || aufAlt || kaputt) return; // kaputt: erst nach einem Neustart von Lumen erneut versuchen
    let pw = lesen();

    if (!pw && platform === 'darwin') {
      // Gibt es den alten Schlüsselbund-Eintrag? (Nur Merkmale, ohne Geheimnis: keine Abfrage.)
      const da = security(['find-generic-password', '-s', dienst], 10000).code === 0;
      if (da) {
        // Ein letztes Mal: das Geheimnis holen. macOS fragt dabei einmal nach dem Passwort.
        const r = security(['find-generic-password', '-s', dienst, '-w'], 180000);
        if (r.code === 0 && r.out) { pw = r.out; speichern(pw, 'schluesselbund'); kaputt = false; }
        else {
          // Abgelehnt oder Zeitüberschreitung: nichts überschreiben (sonst wären alte Daten verloren),
          // für diese Sitzung wie bisher über den Schlüsselbund arbeiten, beim nächsten Start erneut versuchen.
          if (fallback) { aufAlt = true; return; }
          return;
        }
      }
    }
    // Schlüsseldatei da, aber unlesbar (und kein Schlüsselbund-Eintrag): nie durch einen neuen Schlüssel ersetzen, sonst wären
    // alle verschlüsselten Daten für immer verloren. Verschlüsselung bleibt aus, bis die Datei wieder lesbar ist (sie liegt doppelt vor; Time Machine nimmt sie bewusst aus).
    if (!pw && kaputt) return;
    if (!pw) { pw = crypto.randomBytes(16).toString('base64'); speichern(pw, 'neu'); }
    key = schluesselAus(pw); key2 = schluessel2Aus(pw);
    backupAusschliessen(pw);
  }

  return {
    isEncryptionAvailable() {
      try { laden(); } catch { return false; }
      if (aufAlt) { try { return fallback.isEncryptionAvailable(); } catch { return false; } }
      return !!key;
    },
    encryptString(s) {
      laden();
      if (aufAlt) return fallback.encryptString(s);
      if (!key) throw new Error('Verschlüsselung nicht verfügbar');
      return encrypt2(key2, s);
    },
    decryptString(buf) {
      laden();
      if (aufAlt) return fallback.decryptString(buf);
      if (!key) throw new Error('Verschlüsselung nicht verfügbar');
      return decryptMit(key, buf, key2);
    },
    // Für Tests und Anzeige
    _datei: datei,
    _kopie: kopie,
    _quelle: () => (aufAlt ? 'schluesselbund' : key ? 'datei' : kaputt ? 'kaputt' : 'keine')
  };
}

module.exports = { create, encryptMit, decryptMit, schluesselAus, schluessel2Aus, encrypt2 };
