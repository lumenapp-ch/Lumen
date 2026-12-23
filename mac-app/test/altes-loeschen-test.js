// Nach dem Wegfall der KI-Hilfe räumt Lumen deren grosse Modelldateien weg, und nur diese.
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const { altesLoeschen } = require('../lib/altes-loeschen');

(async () => {
  const neu = () => fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-altes-')), da = (...p) => fs.existsSync(path.join(...p));
  const a = neu(), m = path.join(a, 'ki-modelle');
  fs.mkdirSync(m); fs.writeFileSync(path.join(m, 'Qwen3-8B-Q4_K_M.gguf'), 'x'); fs.writeFileSync(path.join(m, 'Qwen3-4B.gguf.teil'), 'x');
  fs.writeFileSync(path.join(a, 'ki.json'), '{}'); fs.writeFileSync(path.join(a, 'notizen.json'), '[]');
  await altesLoeschen(a);
  assert(!da(m) && !da(a, 'ki.json'), 'Modelle und Einstellung sind weg');
  assert(da(a, 'notizen.json'), 'eigene Daten bleiben');
  await altesLoeschen(a); // nichts mehr da: kein Fehler

  const b = neu(), n = path.join(b, 'ki-modelle');
  fs.mkdirSync(n); fs.writeFileSync(path.join(n, 'a.gguf'), 'x'); fs.writeFileSync(path.join(n, 'fremd.txt'), 'x');
  await altesLoeschen(b);
  assert(!da(n, 'a.gguf') && da(n, 'fremd.txt'), 'Fremdes im Ordner bleibt liegen');

  if (process.platform !== 'win32') { // ein Verweis auf einen anderen Ordner wird nicht verfolgt
    const c = neu(), ziel = neu(); fs.writeFileSync(path.join(ziel, 'mein.gguf'), 'x'); fs.symlinkSync(ziel, path.join(c, 'ki-modelle'));
    await altesLoeschen(c); assert(da(ziel, 'mein.gguf'), 'Dateien hinter einem Verweis bleiben');
  }
  console.log('Altes löschen: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
