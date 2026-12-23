// Prüft die Texte für den App Store vor dem Einreichen: Längen, Stichwörter in Bytes, verbotene Wörter, Adressen.
// Die Texte liegen nicht im Repo. Aufruf: node mac-app/build/store-texte.js <Ordner mit texte-de.md, texte-en.md …> [--netz]
const fs = require('fs'), path = require('path');
const ordner = process.argv[2], netz = process.argv.includes('--netz'), fehler = [];
if (!ordner) { console.error('Aufruf: node mac-app/build/store-texte.js <Ordner> [--netz]'); process.exit(1); }
const lies = f => fs.readFileSync(path.join(ordner, f), 'utf8');
const TEILE = [['Name', 30], ['Untertitel', 30], ['Werbetext', 170], ['Stichwörter', 100], ['Beschreibung', 4000]]; // Reihenfolge der Abschnitte in jeder Datei
// 2.3.10: fremde Plattformen. 2.3.7: Preise und Rangworte in Name, Untertitel und Stichwörtern. Lizenz: Der Code ist lesbar, aber nicht quelloffen
const FREMD = /\b(Android|Windows|Google Play|Microsoft Store|Play Store)\b/i;
const PREIS = /(kostenlos|gratis|\bfree\b|gratuit|\bbeste?\b|\bbest\b|nr\. ?1|#1)/i;
const OFFEN = /(offener quellcode|open[- ]source|code source ouvert|codice sorgente aperto)/i;
const adressen = new Set();
for (const l of ['de', 'en', 'fr', 'it']) {
  const text = lies(`texte-${l}.md`), teile = text.split(/^## .*$/m).slice(1).map(x => x.trim());
  for (const m of text.matchAll(/https:\/\/[^\s)»”"]+/g)) adressen.add(m[0].replace(/[.,;]$/, ''));
  TEILE.forEach(([name, max], i) => { // bei den kurzen Feldern zählt der erste Absatz, darunter dürfen Notizen stehen
    const t = i < 4 ? (teile[i] || '').split(/\n\s*\n/)[0] : teile[i] || '', n = name === 'Stichwörter' ? Buffer.byteLength(t) : [...t].length;
    if (!t) fehler.push(`${l}: ${name} fehlt`);
    if (n > max) fehler.push(`${l}: ${name} hat ${n} statt höchstens ${max} ${name === 'Stichwörter' ? 'Bytes' : 'Zeichen'}`);
    if (FREMD.test(t)) fehler.push(`${l}: ${name} nennt «${FREMD.exec(t)[0]}»`);
    if (OFFEN.test(t)) fehler.push(`${l}: ${name} sagt «${OFFEN.exec(t)[0]}», das stimmt nicht mehr`);
    if (i < 4 && i !== 2 && PREIS.test(t)) fehler.push(`${l}: ${name} enthält «${PREIS.exec(t)[0]}»`);
  });
}
const notiz = [...lies('review-notes-en.txt')].length;
if (notiz > 4000) fehler.push(`Prüfer-Hinweise: ${notiz} statt höchstens 4000 Zeichen`);
(async () => {
  if (netz) await Promise.all([...adressen].map(async a => {
    try { const r = await fetch(a, { signal: AbortSignal.timeout(20000) }); if (!r.ok) fehler.push(`${a} antwortet mit ${r.status}`); } catch (e) { fehler.push(`${a}: ${e.message}`); }
  }));
  if (fehler.length) { console.error(fehler.join('\n')); process.exit(1); }
  console.log(`Store-Texte: ok (${adressen.size} Adressen${netz ? ' erreichbar' : ', nicht aufgerufen'})`);
})();
