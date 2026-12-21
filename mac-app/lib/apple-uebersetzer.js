// Übersetzen am Mac mit Apples eigener Übersetzung, direkt auf dem Gerät (Translation-Framework, ab macOS 15).
// Das Hilfsprogramm «Lumen Uebersetzer Helper.app» (native/uebersetzer, beim Release auf einem Mac gebaut) liegt in
// Lumen.app/Contents/Frameworks. Es läuft nur, solange Lumen läuft, und schickt nichts an fremde Server; die Sprachpakete
// lädt macOS einmal von Apple. Windows und Android kennen es nicht (dort bleibt der bisherige Weg).
const path = require('path');
const fs = require('fs');

const NAME = 'Lumen Uebersetzer Helper';
let testPfad = null; // nur für test/apple-uebersetzer-test.js
const helferPfad = () => testPfad || path.join(process.resourcesPath || '', '..', 'Frameworks', NAME + '.app', 'Contents', 'MacOS', NAME);
const da = () => (testPfad || process.platform === 'darwin') && fs.existsSync(helferPfad());

// Sprachen, die Apples Übersetzung kann (Auswahl wie am iPhone)
const SPRACHEN = { de: 'Deutsch', en: 'Englisch', fr: 'Französisch', it: 'Italienisch', es: 'Spanisch', pt: 'Portugiesisch', nl: 'Niederländisch', pl: 'Polnisch', uk: 'Ukrainisch', tr: 'Türkisch' };

const MELDUNG = {
  zuAlt: 'Übersetzen braucht macOS 15 (Sequoia) oder neuer. Lumen übersetzt mit Apple direkt auf deinem Mac.',
  sprache: 'Diese Sprache kann die Übersetzung von Apple leider nicht.',
  abgebrochen: 'Das Sprachpaket wurde nicht geladen. Ohne es kann dein Mac diese Sprache nicht übersetzen.',
  fehlt: 'Übersetzen ist in dieser Lumen-Version nicht dabei. Es kommt mit dem nächsten Update.',
  zeit: 'Übersetzen dauerte zu lange. Bitte nochmals versuchen.',
  fehler: 'Übersetzen hat gerade nicht geklappt. Bitte nochmals versuchen.',
};

let kind = null, naechste = 1;
const offen = new Map();

function starten() {
  if (kind) return kind;
  const k = require('child_process').spawn(helferPfad(), [], { stdio: ['pipe', 'pipe', 'ignore'] });
  let rest = '';
  k.stdout.setEncoding('utf8');
  k.stdout.on('data', d => {
    rest += d; let i;
    while ((i = rest.indexOf('\n')) >= 0) {
      const zeile = rest.slice(0, i); rest = rest.slice(i + 1);
      let a; try { a = JSON.parse(zeile); } catch { continue; }
      const o = offen.get(a.id); if (!o) continue;
      offen.delete(a.id); clearTimeout(o.t); o.res(a);
    }
  });
  const weg = () => { if (kind === k) kind = null; for (const [, o] of offen) { clearTimeout(o.t); o.res({ fehler: 'fehler' }); } offen.clear(); };
  k.on('exit', weg); k.on('error', weg); k.stdin.on('error', () => {});
  kind = k;
  return k;
}

// Ein Auftrag ans Hilfsprogramm (bis 5 Minuten: beim ersten Mal lädt macOS evtl. das Sprachpaket)
function auftrag(texte, von, ziel, titel) {
  return new Promise(res => {
    if (!da()) return res({ fehler: 'fehlt' });
    const id = naechste++;
    const t = setTimeout(() => { offen.delete(id); res({ fehler: 'zeit' }); }, 5 * 60000);
    offen.set(id, { res, t });
    try { starten().stdin.write(JSON.stringify({ id, texte, von: von && von !== 'auto' ? von : null, ziel, titel: titel || '' }) + '\n'); }
    catch { offen.delete(id); clearTimeout(t); res({ fehler: 'fehler' }); }
  });
}

// Viele Texte übersetzen (Webseite): in Paketen, die erkannte Sprache des ersten Pakets gilt für die weiteren.
// Gibt { texte: [String|null], von } oder { fehler } zurück.
async function uebersetzen(texte, von, ziel, titel) {
  const out = new Array(texte.length).fill(null);
  let quelle = von && von !== 'auto' ? von : null, i = 0;
  while (i < texte.length) {
    const pack = []; let len = 0;
    while (i < texte.length && pack.length < 200 && (len + texte[i].length < 20000 || !pack.length)) { pack.push(i); len += texte[i].length; i++; }
    const r = await auftrag(pack.map(k => String(texte[k]).slice(0, 5000)), quelle, ziel, titel);
    if (r.fehler) { if (i <= pack.length) return { fehler: r.fehler }; break; } // erstes Paket fehlgeschlagen: Fehler melden, sonst Teil behalten
    pack.forEach((k, n) => { out[k] = r.texte && typeof r.texte[n] === 'string' ? r.texte[n] : null; });
    if (!quelle && r.von) quelle = r.von;
  }
  return { texte: out, von: quelle };
}

function beenden() { if (kind) { try { kind.stdin.end(); kind.kill(); } catch {} kind = null; } }

module.exports = { da, SPRACHEN, MELDUNG, uebersetzen, beenden, _testPfad: p => { beenden(); testPfad = p; } };
