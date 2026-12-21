// Übernimmt den Lumen Begleiter (Web-App im Ordner begleiter/) in die Lumen-App: Bereich «Ich begleite» (ui/begleiten.html).
// Aufruf: node build/begleiter-uebernehmen.js   (test/begleiten-test.js prüft, dass die Kopien aktuell sind)
// Eine Quelle für beide: Änderungen immer in begleiter/ machen und danach dieses Skript laufen lassen.
const fs = require('fs');
const path = require('path');
const QUELLE = path.join(__dirname, '..', '..', 'begleiter');
const UI = path.join(__dirname, '..', 'ui');

function kopien() {
  const app = fs.readFileSync(path.join(QUELLE, 'app.js'), 'utf8');
  // Schriften liegen in der App unter ui/fonts/
  const css = fs.readFileSync(path.join(QUELLE, 'style.css'), 'utf8').replace(/url\((fraunces|nunito)-latin-wght-normal\.woff2\)/g, 'url(fonts/$1-latin-wght-normal.woff2)');
  // Wörterbuch fr/it/en des Begleiters (in der App ergänzt es das Wörterbuch von Lumen)
  const sprachen = fs.readFileSync(path.join(QUELLE, 'sprachen.js'), 'utf8');
  // QR-Code für das iPhone eines Kindes
  const qr = fs.readFileSync(path.join(QUELLE, 'qr.js'), 'utf8');
  return { 'begleiten-app.js': app, 'begleiten-qr.js': qr, 'begleiten.css': css, 'begleiten-sprachen.js': sprachen };
}
// Umgekehrt: Der Übersetzer selbst (ui/i18n.js) kommt aus Lumen in die Web-App
const i18nFuerWeb = () => fs.readFileSync(path.join(UI, 'i18n.js'), 'utf8');
module.exports = { kopien, i18nFuerWeb };
if (require.main === module) {
  for (const [n, inhalt] of Object.entries(kopien())) fs.writeFileSync(path.join(UI, n), inhalt);
  fs.writeFileSync(path.join(QUELLE, 'i18n.js'), i18nFuerWeb());
  console.log('Begleiter übernommen: ui/begleiten-app.js, ui/begleiten.css, ui/begleiten-sprachen.js; ui/i18n.js → begleiter/i18n.js');
}
