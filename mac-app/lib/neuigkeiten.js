// Neuigkeiten je Version, in vier Sprachen und ohne Fachwörter. Einzige Quelle: data/neuigkeiten.json (neueste zuerst).
// Daraus entstehen die Seite «Neuigkeiten» in Lumen, der Teil im Update-Manifest (was ist neu, noch VOR dem Laden)
// und die Notizen auf der Download-Seite. Ohne Eintrag für die neue Version kommt kein Release heraus (build/neuigkeiten.js).
// «schutz: true» heisst: Diese Version behebt eine Lücke im Schutz. Sie lässt sich verschieben, aber nicht auslassen.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SPRACHEN = ['de', 'en', 'fr', 'it'];
const GERAETE = ['mac', 'win', 'iphone', 'android'];
const IM_MANIFEST = 15; // so viele Versionen zurück stehen im Manifest

const DATEI = path.join(__dirname, '..', 'data', 'neuigkeiten.json');
function alle(datei = DATEI) { try { const l = JSON.parse(fs.readFileSync(datei, 'utf8')); return Array.isArray(l) ? l : []; } catch { return []; } }

const buildAusVersion = v => { const p = String(v || '').split('.').map(n => parseInt(n, 10) || 0); return (p[0] || 0) * 10000 + Math.min(p[1] || 0, 99) * 100 + Math.min(p[2] || 0, 99); };
const buildVon = e => Number.isInteger(e.build) && e.build > 0 ? e.build : buildAusVersion(e.version);

// Nur, was dieses Gerät betrifft; eine Version ohne eigene Punkte bleibt stehen (das Schutz-Zeichen zählt trotzdem)
function fuerGeraet(liste, geraet) {
  return liste.map(e => ({ version: e.version, build: buildVon(e), schutz: !!e.schutz,
    punkte: (e.punkte || []).filter(p => !p.geraete || p.geraete.includes(geraet)).map(p => Object.fromEntries(SPRACHEN.map(l => [l, p[l]]))) }));
}
// «Du hast es dir gewünscht» (ui/zwischenfrage.js): Punkte, die ein Thema aus der Zwischenfrage wirklich umsetzen, tragen "wunsch"
const wuensche = (geraet, liste = alle()) => liste.map(e => ({ build: buildVon(e), punkte: (e.punkte || []).filter(p => p.wunsch && (!p.geraete || p.geraete.includes(geraet))).map(p => ({ wunsch: p.wunsch, ...Object.fromEntries(SPRACHEN.map(l => [l, p[l]])) })) })).filter(e => e.punkte.length);
// Fürs Manifest. Signiert wird der genaue Text, darum steht er als Zeichenkette darin.
const fuerManifest = (geraet, liste = alle()) => JSON.stringify(fuerGeraet(liste, geraet).slice(0, IM_MANIFEST));
const signedText3 = (geraet, m) => ['lumen-neu-3', geraet, m.version, m.build || '', crypto.createHash('sha256').update(String(m.neu || '')).digest('hex')].join('\n');

function sauber(e) {
  return !!e && /^\d+(\.\d+){1,2}$/.test(e.version) && Number.isInteger(e.build) && Array.isArray(e.punkte);
}
// Neuigkeiten aus dem Manifest, nur mit gültiger Signatur; sonst null (das Update selbst prüft lib/updater.js)
function ausManifest(geraet, m, schluessel) {
  if (!m || typeof m.neu !== 'string' || !m.signature3) return null;
  try {
    if (!crypto.verify(null, Buffer.from(signedText3(geraet, m)), schluessel, Buffer.from(m.signature3, 'base64'))) return null;
    const l = JSON.parse(m.neu); return Array.isArray(l) ? l.filter(sauber) : null;
  } catch { return null; }
}
// Alles, was zwischen der installierten und der neuen Version dazukam
function seit(liste, installiert, bis = Infinity) { return (liste || []).filter(e => e.build > installiert && e.build <= bis); }
// Schutz-Update? Auch dann, wenn die installierte Version älter ist als alles, was im Manifest steht: Dann fehlt sicher etwas.
function istSchutz(liste, installiert, bis) {
  if (!liste || !liste.length) return false;
  if (seit(liste, installiert, bis).some(e => e.schutz)) return true;
  return liste.length >= IM_MANIFEST && installiert < Math.min(...liste.map(e => e.build));
}
// Für die Anzeige: Sätze in der gewählten Sprache
const inSprache = (liste, l) => (liste || []).map(e => ({ version: e.version, schutz: !!e.schutz, punkte: e.punkte.map(p => p[SPRACHEN.includes(l) ? l : 'de'] || p.de).filter(Boolean) }));

module.exports = { wuensche, SPRACHEN, GERAETE, IM_MANIFEST, alle, buildVon, buildAusVersion, fuerGeraet, fuerManifest, signedText3, ausManifest, seit, istSchutz, inSprache };
