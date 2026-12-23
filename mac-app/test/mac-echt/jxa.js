// Übersetzt das Skript «Termin in der Kalender-App zeigen» aus lib/termine.js mit osacompile (Syntax).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'lib', 'termine.js'), 'utf8');
let fehler = 0;
for (const name of ['JXA_ZEIGEN']) {
  const m = src.match(new RegExp('const ' + name + ' = `([\\s\\S]*?)`;'));
  if (!m) { console.log(name + ': nicht gefunden'); fehler++; continue; }
  const f = '/tmp/' + name + '.js'; fs.writeFileSync(f, m[1]);
  try { execFileSync('/usr/bin/osacompile', ['-l', 'JavaScript', '-o', '/tmp/' + name + '.scpt', f], { stdio: 'pipe' }); console.log(name + ': übersetzt, bestanden'); }
  catch (e) { console.log(name + ': FEHLER ' + e.stderr); fehler++; }
}
process.exit(fehler ? 1 : 0); // Lesen und Schreiben prüft mac-daten-test.yml (test/apple-daten-test.js --echt)
