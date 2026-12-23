// Räumt weg, was eine frühere Lumen-Version heruntergeladen hat und heute niemand mehr braucht.
// Bis 2.42 lud die KI-Hilfe «Lumi» ihr Modell in den Lumen-Ordner (ki-modelle, 2,5 bis 18,6 GB). Nur diese Dateien
// und ihre Einstellung (ki.json) gehen weg; liegt im Ordner sonst etwas, bleibt es liegen.
const fs = require('fs');
const path = require('path');

async function altesLoeschen(ordner) {
  const dir = path.join(ordner, 'ki-modelle');
  try {
    const d = await fs.promises.lstat(dir).catch(() => null);
    if (d && d.isDirectory()) {
      for (const f of await fs.promises.readdir(dir)) if (/\.gguf(\.teil)?$/.test(f)) await fs.promises.rm(path.join(dir, f), { force: true });
      await fs.promises.rmdir(dir).catch(() => {}); // nur wenn leer
    }
    await fs.promises.rm(path.join(ordner, 'ki.json'), { force: true });
  } catch (e) { console.error('Altes löschen', e.message); } // beim nächsten Start nochmals
}
module.exports = { altesLoeschen };
