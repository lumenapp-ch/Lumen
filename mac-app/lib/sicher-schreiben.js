// Dateien so schreiben und lesen, dass nie Daten verloren gehen.
//
// Schreiben: erst in eine Nebendatei (.tmp), dann umbenennen. Ein Absturz, ein Stromausfall oder eine volle Festplatte
// mitten im Schreiben lässt so immer die alte, ganze Datei stehen (vorher: Datei leer oder halb, beim nächsten Speichern weg).
//
// Lesen: Ist eine Datei da, aber kaputt, legt Lumen sie unter «<name>.kaputt-<Zeit>» beiseite, statt sie beim nächsten
// Speichern mit einer leeren Liste zu überschreiben. So bleibt der Inhalt für eine Rettung erhalten.
const fs = require('fs');
const path = require('path');

function schreiben(file, inhalt, mode) {
  const tmp = file + '.' + process.pid + '.tmp';
  try {
    fs.writeFileSync(tmp, inhalt, mode != null ? { mode } : undefined);
    fs.renameSync(tmp, file);
  } catch (e) { try { fs.rmSync(tmp, { force: true }); } catch {} throw e; }
  if (mode != null) { try { fs.chmodSync(file, mode); } catch {} }
}
const schreibenJson = (file, daten, mode) => schreiben(file, JSON.stringify(daten), mode);

// Höchstens so viele beiseitegelegte Fassungen je Datei behalten
const MAX_KAPUTT = 3;
function beiseite(file) {
  try {
    const ziel = file + '.kaputt-' + new Date().toISOString().replace(/[:.]/g, '-') + '-' + Math.random().toString(36).slice(2, 6);
    fs.renameSync(file, ziel);
    const dir = path.dirname(file), name = path.basename(file) + '.kaputt-';
    const alt = fs.readdirSync(dir).filter(f => f.startsWith(name)).sort();
    for (const f of alt.slice(0, Math.max(0, alt.length - MAX_KAPUTT))) fs.rmSync(path.join(dir, f), { force: true });
    console.error('Lumen: beschädigte Datei beiseitegelegt:', ziel);
    return ziel;
  } catch { return null; }
}

// → Inhalt der Datei als Objekt, oder null, wenn sie fehlt oder kaputt ist (kaputt: wird beiseitegelegt)
function lesenJson(file) {
  let roh;
  try { roh = fs.readFileSync(file, 'utf8'); } catch { return null; }
  try { return JSON.parse(roh); } catch { beiseite(file); return null; }
}

// Wie JSON.parse(fs.readFileSync(file)): wirft, wenn die Datei fehlt oder kaputt ist, legt eine kaputte aber vorher beiseite.
// Zum direkten Ersetzen in bestehendem Code («try { x = … } catch { x = Standard }»).
function lesenStreng(file) {
  const roh = fs.readFileSync(file, 'utf8');
  try { return JSON.parse(roh); } catch (e) { beiseite(file); throw e; }
}

module.exports = { schreiben, schreibenJson, lesenJson, lesenStreng, beiseite };
