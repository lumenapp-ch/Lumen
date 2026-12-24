// Neuigkeiten je Version prüfen und ausgeben. Quelle: data/neuigkeiten.json (eine für App, Update-Manifest und Download-Seite).
//   node mac-app/build/neuigkeiten.js              prüft: Eintrag für die Version in package.json, vier Sprachen, kurz, ohne Fachwörter
//   node mac-app/build/neuigkeiten.js --github     Notizen für die Release-Seite (davor release-notes.md mit den älteren Versionen)
//   node mac-app/build/neuigkeiten.js --appstore   «Neue Funktionen» fürs iPhone, in vier Sprachen
'use strict';
const fs = require('fs'), path = require('path');
const N = require('../lib/neuigkeiten.js'), { WUENSCHE } = require('../ui/zwischenfrage.js');
const MAX = 170; // Zeichen pro Punkt
const FACHWORT = /\b(API|Bugs?|Cache|Commit|Pull Request|PR ?\d+|Workflow|Manifest|Regression|Refactoring|Backend|Frontend|IPC|Electron|Hash|Build|Release|Patch)\b/i;
const BEISPIEL = '{ "version": "…", "schutz": false, "punkte": [ { "geraete": ["mac", "win"], "de": "…", "en": "…", "fr": "…", "it": "…" } ] }';

function pruefen(liste, pkg) {
  const f = [], e0 = liste.find(e => e.version === pkg.version);
  if (!e0) f.push(`Lumen ${pkg.version} hat keinen Eintrag in mac-app/data/neuigkeiten.json. Oben ergänzen: ${BEISPIEL}`);
  else if (pkg.lumenBuild && e0.build !== pkg.lumenBuild) f.push(`Lumen ${pkg.version}: "build" muss wie in package.json ${pkg.lumenBuild} sein`);
  let vor = Infinity;
  for (const e of liste) {
    const wo = 'Lumen ' + e.version;
    if (N.buildVon(e) >= vor) f.push(`${wo}: Reihenfolge, die neueste Version steht zuoberst`); vor = N.buildVon(e);
    if (typeof e.schutz !== 'boolean') f.push(`${wo}: "schutz" fehlt. true, wenn die Version eine Lücke im Schutz behebt, sonst false`);
    if (!Array.isArray(e.punkte) || !e.punkte.length) { f.push(`${wo}: keine Punkte`); continue; }
    if (e.punkte.length > 8) f.push(`${wo}: höchstens 8 Punkte, sonst liest es niemand`);
    for (const [i, p] of e.punkte.entries()) {
      for (const g of p.geraete || []) if (!N.GERAETE.includes(g)) f.push(`${wo}, Punkt ${i + 1}: unbekanntes Gerät «${g}»`);
      if (p.wunsch !== undefined && !WUENSCHE.includes(p.wunsch)) f.push(`${wo}, Punkt ${i + 1}: unbekannter Wunsch «${p.wunsch}» (möglich: ${WUENSCHE.join(', ')})`);
      for (const l of N.SPRACHEN) {
        const t = p[l];
        if (typeof t !== 'string' || !t.trim()) { f.push(`${wo}, Punkt ${i + 1}: Text fehlt auf ${l}`); continue; }
        if (l !== 'de' && t === p.de) f.push(`${wo}, Punkt ${i + 1}: ${l} ist nicht übersetzt`);
        if (t.length > MAX) f.push(`${wo}, Punkt ${i + 1}: ${l} ist mit ${t.length} Zeichen zu lang (höchstens ${MAX})`);
        const m = FACHWORT.exec(t); if (m) f.push(`${wo}, Punkt ${i + 1}: Fachwort «${m[0]}» auf ${l}`);
      }
    }
  }
  return f;
}
const NAME = { mac: 'Mac', win: 'Windows', iphone: 'iPhone', android: 'Android' };
function github(liste, alt) {
  const [kopf, ...rest] = alt.split(/\n(?=## )/);
  const neu = liste.filter(e => !alt.includes('## Neu in Lumen ' + e.version + '\n')).map(e => {
    const g = new Map(); for (const p of e.punkte) { const k = (p.geraete || N.GERAETE).map(x => NAME[x]).join(', '); g.set(k, [...(g.get(k) || []), p.de]); }
    return `## Neu in Lumen ${e.version}\n\n` + (e.schutz ? 'Diese Version behebt eine Lücke im Schutz. Bitte bald installieren.\n\n' : '') + [...g].map(([k, l]) => `**${k}**\n` + l.map(x => '- ' + x).join('\n')).join('\n\n') + '\n';
  });
  return [kopf, ...neu, ...rest].join('\n');
}
module.exports = { pruefen, github };
if (require.main === module) {
  const liste = N.alle(), pkg = require('../package.json');
  const f = pruefen(liste, pkg);
  if (f.length) { console.error(f.join('\n')); process.exit(1); }
  if (process.argv.includes('--github')) process.stdout.write(github(liste, fs.readFileSync(path.join(__dirname, 'release-notes.md'), 'utf8')));
  else if (process.argv.includes('--appstore')) { const e = liste.find(x => x.version === pkg.version); for (const l of N.SPRACHEN) console.log(`[${l}]\n` + e.punkte.filter(p => !p.geraete || p.geraete.includes('iphone')).map(p => '• ' + p[l]).join('\n') + '\n'); }
  else console.log(`Neuigkeiten: Lumen ${pkg.version} steht in allen vier Sprachen bereit.`);
}
