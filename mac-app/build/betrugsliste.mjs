// Baut die Liste bekannter Betrugsseiten für die Warnung in Lumen (lib/betrug.js liest sie).
// Läuft täglich auf GitHub (.github/workflows/betrugsliste.yml), nie auf den Geräten: Diese laden nur die fertige Datei
// von Lumens eigener Ablage und vergleichen selbst.
// Quelle: Phishing.Database (MIT-Lizenz, © Mitchell Krog, Nissar Chababy und Mitwirkende), nur Adressen, die gerade erreichbar sind.
// Aufruf: node build/betrugsliste.mjs <Quelle.txt> <bekannte.csv> <Ziel betrug.bin> [bisherige betrug.bin]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const betrug = createRequire(import.meta.url)('../lib/betrug.js');
const [quelle, bekannte, ziel, bisher] = process.argv.slice(2);
if (!ziel) { console.error('Aufruf: betrugsliste.mjs <Quelle.txt> <bekannte.csv> <Ziel> [bisherige]'); process.exit(2); }
// Die meistbesuchten Seiten der Welt stehen manchmal aus Versehen in solchen Listen: nie davor warnen
const bekannt = new Set(readFileSync(bekannte, 'utf8').split('\n').slice(0, 10000).map(z => z.trim().split(',').pop().toLowerCase()).filter(h => h.includes('.')));
if (bekannt.size < 5000) throw new Error('Liste der bekannten Seiten ist zu kurz: ' + bekannt.size);
const roh = readFileSync(quelle, 'utf8').split('\n').map(z => z.trim().toLowerCase()).filter(z => z && !z.startsWith('#'));
const weg = roh.filter(h => bekannt.has(h.replace(/^www\./, '')));
const datei = betrug.bauen(roh.filter(h => !bekannt.has(h.replace(/^www\./, ''))));
const n = betrug.pruefen(datei)?.n ?? datei.readUInt32BE(4);
console.log(`${roh.length} Zeilen, ${n} Adressen, ${(datei.length / 1048576).toFixed(1)} MB, ausgelassen: ${weg.length} (${weg.slice(0, 40).join(', ')})`);
if (n < 20000) throw new Error('Auffällig wenige Adressen, die bisherige Liste bleibt.');
if (bisher && existsSync(bisher)) { const alt = readFileSync(bisher); if (betrug.pruefen(alt) && alt.readUInt32BE(4) > n * 3) throw new Error('Viel kürzer als bisher, die bisherige Liste bleibt.'); }
writeFileSync(ziel, datei);
