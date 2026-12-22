// Was mit einem neuen Update geschieht: vorher fragen oder von selbst laden, später, überspringen.
// Läuft im Wächter (Mac, Windows) bzw. in der App (Android). Die App zeigt nur an und schickt die Wahl;
// entschieden wird hier, damit sich ein Schutz-Update nicht über die App dauerhaft weglassen lässt.
//   update-wahl.json  Wahl der Person (nur der Wächter schreibt)
//   update-da.json    was gerade bereitliegt, für die Seite «Neuigkeiten» (nur lesen)
'use strict';
const fs = require('fs');
const path = require('path');
const sicher = require('./sicher-schreiben');
const neuigkeiten = require('./neuigkeiten');

const STANDARD = 'fragen';                // 'fragen' oder 'automatisch', solange die Person nichts gewählt hat
const SCHUTZ_FRIST = 3 * 24 * 3600 * 1000; // so lange lässt sich ein Schutz-Update höchstens verschieben
const SPAETER = 24 * 3600 * 1000;          // «Später»: morgen wieder erinnern

const lesen = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) || null; } catch { return null; } };

// Reine Entscheidung: darf dieses Update jetzt installiert werden?
function entscheide({ modus, jetzt, schutz, schutzSeit, build, now }) {
  if (modus === 'automatisch' || jetzt === build) return true;
  return !!schutz && now - schutzSeit >= SCHUTZ_FRIST;
}

function create({ dir, geraet, schluessel, log = () => {}, now = () => Date.now() }) {
  const WAHL = path.join(dir, 'update-wahl.json'), DA = path.join(dir, 'update-da.json');
  // Kaputt oder von Hand verändert: wieder der Standard. Verloren geht dabei höchstens ein «Später».
  const wahl = () => { const w = lesen(WAHL); return w && typeof w === 'object' && !Array.isArray(w) ? w : {}; };
  const modusVon = w => w.modus === 'automatisch' || w.modus === 'fragen' ? w.modus : STANDARD;
  const schreib = (f, x) => { try { sicher.schreibenJson(f, x, 0o644); } catch (e) { log('Update-Wahl', e.message); } };

  function daSchreiben(d, w) {
    const { neu, ...rest } = d;
    schreib(DA, { ...rest, spaeterBis: w.spaeter && w.spaeter.build === d.build ? w.spaeter.bis : 0,
      weg: !d.schutz && w.weg === d.build, laedt: !!d.laedt, neu });
  }
  // Ein geprüftes Manifest liegt vor, neuer als das Installierte → true: laden und installieren
  function entscheid(m, installiert) {
    const t = now(), w = wahl(), build = m.build || neuigkeiten.buildAusVersion(m.version);
    const liste = neuigkeiten.ausManifest(geraet, m, schluessel);
    const schutz = neuigkeiten.istSchutz(liste, installiert, build);
    // Die Frist läuft ab dem ersten Schutz-Update und beginnt nicht neu, wenn inzwischen ein weiteres erscheint
    if (schutz && !(w.schutzSeit > 0 && w.schutzSeit <= t)) { w.schutzSeit = t; schreib(WAHL, w); }
    if (!schutz && w.schutzSeit) { delete w.schutzSeit; schreib(WAHL, w); }
    const ja = entscheide({ modus: modusVon(w), jetzt: w.jetzt, schutz, schutzSeit: w.schutzSeit, build, now: t });
    daSchreiben({ version: m.version, build, seit: t, schutz, frist: schutz ? w.schutzSeit + SCHUTZ_FRIST : 0, laedt: ja, neu: neuigkeiten.seit(liste, installiert, build) }, w);
    if (!ja) log('Update bereit, wartet auf die Wahl der Person:', m.version);
    return ja;
  }
  // Nichts Neues (oder für dieses Gerät nicht geeignet)
  function nichts() {
    try { fs.rmSync(DA, { force: true }); } catch {}
    const w = wahl(); if (w.jetzt || w.weg || w.spaeter || w.schutzSeit) schreib(WAHL, { modus: w.modus });
  }
  function fehler() { const d = lesen(DA); if (d && d.laedt) daSchreiben({ ...d, laedt: false, fehler: now() }, wahl()); }

  // Auftrag aus der App → 'jetzt': gleich laden; 'suchen': gleich nachsehen; '' nichts weiter zu tun
  function auftrag(job) {
    const w = wahl(), d = lesen(DA);
    if (job.modus === 'automatisch' || job.modus === 'fragen') {
      w.modus = job.modus; schreib(WAHL, w); log('Updates:', job.modus);
      return job.modus === 'automatisch' && d ? 'suchen' : '';
    }
    if (!d || job.build !== d.build) return ''; // Die Wahl gilt nur für das Update, das die Person gesehen hat
    if (job.wahl === 'jetzt') { w.jetzt = d.build; delete w.weg; delete w.spaeter; schreib(WAHL, w); daSchreiben({ ...d, laedt: true, fehler: 0 }, w); return 'jetzt'; }
    if (job.wahl === 'spaeter' || (job.wahl === 'weg' && d.schutz)) { w.spaeter = { build: d.build, bis: now() + SPAETER }; schreib(WAHL, w); daSchreiben(d, w); return ''; }
    if (job.wahl === 'weg') { w.weg = d.build; delete w.spaeter; schreib(WAHL, w); daSchreiben(d, w); return ''; }
    return '';
  }
  return { entscheid, nichts, fehler, auftrag, info: () => infoLesen(dir) };
}
// Für die App (nur lesen)
function infoLesen(dir) {
  const w = lesen(path.join(dir, 'update-wahl.json')) || {}, d = lesen(path.join(dir, 'update-da.json'));
  return { modus: w.modus === 'automatisch' || w.modus === 'fragen' ? w.modus : STANDARD, da: d && d.build && Array.isArray(d.neu) ? d : null };
}
module.exports = { create, entscheide, infoLesen, STANDARD, SCHUTZ_FRIST, SPAETER };
