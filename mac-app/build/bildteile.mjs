// Collagen und lange Bildstreifen (26.12.): Die Bilderkennung sieht jedes Bild auf 224×224 Punkte verkleinert. In einer Collage oder
// einem langen Streifen ist ein einzelnes Foto dann winzig oder verzerrt, und Unpassendes fällt nicht auf. Diese Rechnung findet
// die einzelnen Fotos: an einfarbigen Streifen dazwischen und an geraden Kanten, die über die ganze Breite oder Höhe laufen.
// Ein gewöhnliches Foto hat beides fast nie und wird darum nicht zerlegt. Messung: build/bildmodell/README.md
const GLEICH = 14, KANTE = 20, KANTE_VOLL = 0.8, KANTE_DANEBEN = 0.45; // Farbunterschiede 0 bis 255, sonst Anteile einer Linie
const KLEINSTES = 0.16;  // ein Teil ist mindestens so lang wie dieser Anteil der kürzeren Bildseite
const LANG = 2.2;        // längere Teile werden zusätzlich in überlappende Stücke geschnitten
const HOECHSTENS = 16;
const FLAECHE = 0.06;    // kleinere Teile zählen nicht (Anteil am Quadrat über der kürzeren Bildseite): zu wenig Punkte für ein Urteil

// p: Punkte RGBA. → Teile als { x, y, b, h } in Punkten, leer, wenn das Bild ein einzelnes Foto ist
export function bildteile(p, breite, hoehe) {
  const klein = Math.max(12, KLEINSTES * Math.min(breite, hoehe));
  const teile = [];
  // Linie n quer zur Richtung: senkrecht = Spalte x, sonst Zeile y
  const ort = (r, senkrecht, n, i) => (senkrecht ? (r.y + i) * breite + r.x + n : (r.y + n) * breite + r.x + i) * 4;
  const abstand = (a, b) => Math.max(Math.abs(p[a] - p[b]), Math.abs(p[a + 1] - p[b + 1]), Math.abs(p[a + 2] - p[b + 2]));
  function einfarbig(r, s, n, quer) {
    const schritt = Math.max(1, Math.floor(quer / 96));
    let zahl = 0; const summe = [0, 0, 0];
    const werte = [];
    for (let i = 0; i < quer; i += schritt) { const o = ort(r, s, n, i); werte.push(o); }
    const mitte = k => { const v = werte.map(o => p[o + k]).sort((a, b) => a - b); return v[v.length >> 1]; };
    for (let k = 0; k < 3; k++) summe[k] = mitte(k);
    for (const o of werte) if (Math.max(Math.abs(p[o] - summe[0]), Math.abs(p[o + 1] - summe[1]), Math.abs(p[o + 2] - summe[2])) <= GLEICH) zahl++;
    return zahl >= 0.97 * werte.length;
  }
  function sprung(r, s, n, quer) { // Anteil der Punkte, die sich von Linie n - 1 zu n + 1 deutlich ändern
    const schritt = Math.max(1, Math.floor(quer / 128));
    let zahl = 0, alle = 0;
    for (let i = 0; i < quer; i += schritt) { alle++; if (abstand(ort(r, s, n - 1, i), ort(r, s, n + 1, i)) > KANTE) zahl++; }
    return zahl / alle;
  }
  // Abschnitte zwischen den Trennlinien, als [von, bis]
  function abschnitte(r, s) {
    const laenge = s ? r.b : r.h, quer = s ? r.h : r.b, leer = [], spruenge = [];
    for (let n = 0; n < laenge; n++) { leer.push(einfarbig(r, s, n, quer)); spruenge.push(n > 0 && n < laenge - 1 ? sprung(r, s, n, quer) : 0); }
    const aus = []; let von = -1;
    for (let n = 0; n <= laenge; n++) {
      const kante = n > 2 && n < laenge - 3 && spruenge[n] >= KANTE_VOLL && spruenge[n] >= spruenge[n - 1] && spruenge[n] >= spruenge[n + 1] && Math.max(spruenge[n - 3], spruenge[n + 3]) <= KANTE_DANEBEN;
      if (n === laenge || leer[n]) { if (von >= 0) aus.push([von, n]); von = -1; } else if (von < 0) von = n;
      else if (kante) { aus.push([von, n]); von = n; }
    }
    return aus;
  }
  function zerlegen(r, tiefe) {
    if (tiefe < 4) for (const s of r.h >= r.b ? [false, true] : [true, false]) {
      const alle = abschnitte(r, s), gross = alle.filter(([a, b]) => b - a >= klein);
      if (gross.length > 1) { for (const [a, b] of gross) zerlegen(s ? { x: r.x + a, y: r.y, b: b - a, h: r.h } : { x: r.x, y: r.y + a, b: r.b, h: b - a }, tiefe + 1); return; }
    }
    teile.push(r);
  }
  zerlegen({ x: 0, y: 0, b: breite, h: hoehe }, 0);
  const fertig = teile.flatMap(r => {
    const lang = Math.max(r.b, r.h), kurz = Math.min(r.b, r.h);
    if (lang < LANG * kurz) return teile.length > 1 ? [r] : [];
    const seite = Math.min(lang, kurz * 1.25), n = Math.ceil((lang - seite) / (seite * 0.7)) + 1;
    return Array.from({ length: n }, (_, i) => { const ab = Math.round(i * (lang - seite) / Math.max(1, n - 1)); return r.b > r.h ? { x: r.x + ab, y: r.y, b: Math.round(seite), h: r.h } : { x: r.x, y: r.y + ab, b: r.b, h: Math.round(seite) }; });
  });
  return fertig.filter(r => r.b * r.h >= FLAECHE * Math.min(breite, hoehe) ** 2).sort((a, b) => b.b * b.h - a.b * a.h).slice(0, HOECHSTENS); // grösste zuerst
}
