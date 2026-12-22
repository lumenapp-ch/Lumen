// ZIP-Archive in reinem JavaScript lesen (Android hat kein «unzip»): Namen auflisten und einzelne Einträge holen,
// damit Lumen heruntergeladene Archive, Word-Dateien und E-Books prüfen kann.
// Antworten wie unzip am Mac: liste → Text mit einem Namen pro Zeile, eintrag → Buffer; beides null, wenn etwas nicht geht.
'use strict';
const fs = require('fs');
const zlib = require('zlib');

const MAX_EINTRAG = 1 << 26; // gleich viel wie am Mac (64 MB)
const MAX_VERZEICHNIS = 1 << 26;

function lesen(fd, von, laenge) {
  const b = Buffer.alloc(laenge); let n = 0;
  while (n < laenge) { const r = fs.readSync(fd, b, n, laenge - n, von + n); if (!r) break; n += r; }
  return n === laenge ? b : null;
}
function verzeichnis(fd) {
  const groesse = fs.fstatSync(fd).size, ende = Math.min(groesse, 65557);
  if (ende < 22) return null;
  const schluss = lesen(fd, groesse - ende, ende);
  let i = ende - 22;
  while (i >= 0 && schluss.readUInt32LE(i) !== 0x06054b50) i--;
  if (i < 0) return null;
  let anzahl = schluss.readUInt16LE(i + 10), laenge = schluss.readUInt32LE(i + 12), ab = schluss.readUInt32LE(i + 16);
  if (anzahl === 0xffff || laenge === 0xffffffff || ab === 0xffffffff) { // ZIP64
    const ort = groesse - ende + i - 20, o = ort >= 0 && lesen(fd, ort, 20);
    if (!o || o.readUInt32LE(0) !== 0x07064b50) return null;
    const k = lesen(fd, Number(o.readBigUInt64LE(8)), 56);
    if (!k || k.readUInt32LE(0) !== 0x06064b50) return null;
    anzahl = Number(k.readBigUInt64LE(32)); laenge = Number(k.readBigUInt64LE(40)); ab = Number(k.readBigUInt64LE(48));
  }
  if (laenge > MAX_VERZEICHNIS || ab + laenge > groesse) return null;
  const v = lesen(fd, ab, laenge), aus = [];
  if (!v) return null;
  for (let p = 0; p + 46 <= v.length && aus.length < anzahl;) {
    if (v.readUInt32LE(p) !== 0x02014b50) return null;
    const n = v.readUInt16LE(p + 28), x = v.readUInt16LE(p + 30), k = v.readUInt16LE(p + 32);
    const e = { flags: v.readUInt16LE(p + 8), art: v.readUInt16LE(p + 10), gepackt: v.readUInt32LE(p + 20), gross: v.readUInt32LE(p + 24), ab: v.readUInt32LE(p + 42) };
    e.name = v.toString('utf8', p + 46, p + 46 + n);
    // ZIP64-Werte stehen, wenn nötig, im Zusatzfeld (in dieser Reihenfolge)
    for (let z = p + 46 + n, bis = z + x; z + 4 <= bis;) {
      const id = v.readUInt16LE(z), l = v.readUInt16LE(z + 2);
      if (id === 1) { let q = z + 4; for (const f of ['gross', 'gepackt', 'ab']) if (e[f] === 0xffffffff && q + 8 <= z + 4 + l) { e[f] = Number(v.readBigUInt64LE(q)); q += 8; } }
      z += 4 + l;
    }
    aus.push(e); p += 46 + n + x + k;
  }
  // Fehlen Einträge, ist das Archiv kaputt oder absichtlich verfälscht: nicht als geprüft durchlassen
  return aus.length === anzahl ? aus : null;
}
async function mit(file, f) {
  let fd; try { fd = fs.openSync(file, 'r'); return f(fd, verzeichnis(fd)); } catch { return null; } finally { if (fd !== undefined) { try { fs.closeSync(fd); } catch {} } }
}
const liste = file => mit(file, (fd, v) => v && v.map(e => e.name).join('\n'));
const eintrag = (file, name) => mit(file, (fd, v) => {
  const e = v && v.find(x => x.name === name);
  if (!e || e.flags & 1 || e.gross > MAX_EINTRAG || e.gepackt > MAX_EINTRAG) return null; // verschlüsselt oder zu gross
  const k = lesen(fd, e.ab, 30);
  if (!k || k.readUInt32LE(0) !== 0x04034b50) return null;
  const b = lesen(fd, e.ab + 30 + k.readUInt16LE(26) + k.readUInt16LE(28), e.gepackt);
  if (!b) return null;
  if (e.art === 0) return b;
  return e.art === 8 ? zlib.inflateRawSync(b, { maxOutputLength: MAX_EINTRAG }) : null;
});
module.exports = { liste, eintrag };
