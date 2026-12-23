// Kontakte und Kalender des Macs über Apples Schnittstellen (Contacts, EventKit), ohne die Kontakte- oder Kalender-App
// zu öffnen. Bis 2.41 lief das über JavaScript for Automation: Das startete die Apps jedes Mal, und während Lumen las,
// liessen sie sich nicht beenden. Das Hilfsprogramm «Lumen Daten Helper.app» (native/daten, beim Release auf einem Mac gebaut)
// liegt in Lumen.app/Contents/Frameworks, macht einen Auftrag und endet wieder. Es schickt nichts ins Internet.
// macOS fragt einmal, ob Lumen auf Kontakte bzw. Kalender zugreifen darf; aus dem Hintergrund fragt Lumen nie.
const path = require('path');
const fs = require('fs');

const NAME = 'Lumen Daten Helper';
let testPfad = null; // nur für die Tests
const helferPfad = () => testPfad || path.join(process.resourcesPath || '', '..', 'Frameworks', NAME + '.app', 'Contents', 'MacOS', NAME);

// → Antwort des Hilfsprogramms, oder { ok: false, grund }: mac, fehlt, zeit, fragen, erlaubnis, lesen, … (siehe native/daten/main.swift)
function auftrag(was, arg, timeout) {
  return new Promise(resolve => {
    if (!testPfad && process.platform !== 'darwin') return resolve({ ok: false, grund: 'mac' });
    if (!fs.existsSync(helferPfad())) return resolve({ ok: false, grund: 'fehlt' });
    const k = require('child_process').execFile(helferPfad(), [], { timeout, killSignal: 'SIGKILL', maxBuffer: 1 << 27 }, (err, out) => {
      if (err) return resolve({ ok: false, grund: err.killed ? 'zeit' : 'lesen' });
      try { const r = JSON.parse(out); resolve(r && typeof r === 'object' ? r : { ok: false, grund: 'lesen' }); } catch { resolve({ ok: false, grund: 'lesen' }); }
    });
    k.stdin.on('error', () => {});
    k.stdin.end(JSON.stringify({ ...arg, was }));
  });
}

module.exports = { auftrag, _testPfad: p => { testPfad = p; } };
