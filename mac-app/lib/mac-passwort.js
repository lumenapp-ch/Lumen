// Prüft das Passwort eines Mac-Benutzerkontos über OpenDirectory.
// Benutzername und Passwort gehen über die Standardeingabe an osascript, nie als Argument: Argumente sähe
// jedes Programm auf dem Mac in der Prozessliste.
'use strict';
const { spawn } = require('child_process');

const skript = (name, pw) => `ObjC.import('OpenDirectory');
(() => {
  const knoten = $.ODNode.nodeWithSessionTypeError($.ODSession.defaultSession, 0x2201, null);
  if (!knoten || knoten.isNil()) return 'fehler';
  const konto = knoten.recordWithRecordTypeNameAttributesError('dsRecTypeStandard:Users', ${JSON.stringify(name)}, null, null);
  if (!konto || konto.isNil()) return 'fehler';
  return konto.verifyPasswordError(${JSON.stringify(pw)}, null) ? 'ja' : 'nein';
})()`;

function pruefen(name, pw) {
  if (process.platform !== 'darwin' || typeof pw !== 'string' || !pw || pw.length > 256) return Promise.resolve(false);
  return new Promise(res => {
    const p = spawn('/usr/bin/osascript', ['-l', 'JavaScript', '-'], { stdio: ['pipe', 'pipe', 'ignore'], timeout: 15000 });
    let out = '';
    p.stdout.on('data', d => { out += d; });
    p.stdin.on('error', () => {});
    p.on('error', () => res(false));
    p.on('close', c => res(c === 0 && out.trim() === 'ja'));
    p.stdin.end(skript(name, pw));
  });
}
module.exports = { pruefen };
