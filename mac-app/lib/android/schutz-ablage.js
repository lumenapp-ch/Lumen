// Android: Schutz einrichten, Einstellungen speichern, Schutz aufheben.
// Gegenstück zu den Administrator-Teilen am Mac (lib/settings.js) und unter Windows (lib/win/schutz-admin.js).
// Ein Administrator-Passwort gibt es am Handy nicht. An seiner Stelle steht das Passwort der Vertrauensperson:
// main.js ruft diese Funktionen nur auf, wenn die Seite damit entsperrt ist. Der Ordner liegt in den App-Daten,
// die Android vor der Person und vor anderen Apps verschliesst.
'use strict';
const fs = require('fs');
const path = require('path');
const sicher = require('../sicher-schreiben');
const { SYSTEM_DIR: DIR, DIENST } = require('../plattform');

const datei = n => path.join(DIR, n);

function speichern(t) {
  if (t.pin) sicher.schreiben(datei('pin.json'), JSON.stringify(t.pin));
  else if (t.loeschen) fs.rmSync(datei('pin.json'), { force: true });
  sicher.schreiben(datei('settings.json'), JSON.stringify(t.oeffentlich, null, 2));
}
function einrichten(t) {
  for (const o of [DIR, datei('antrag'), datei('antwort')]) fs.mkdirSync(o, { recursive: true });
  speichern(t);
  sicher.schreiben(DIENST, JSON.stringify({ seit: Date.now() }));
}
function aufheben() { fs.rmSync(DIR, { recursive: true, force: true }); }

function schluesselLesen(f) { return fs.readFileSync(f, 'utf8'); }
function schluesselSpeichern(hex, f) { sicher.schreiben(f, hex); }
function schluesselEntfernen(...dateien) { for (const f of dateien) fs.rmSync(f, { force: true }); }

module.exports = { speichern, einrichten, aufheben, schluesselLesen, schluesselSpeichern, schluesselEntfernen };
