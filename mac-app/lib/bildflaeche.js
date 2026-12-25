// Wo auf einem Bildschirmausschnitt ist überhaupt ein Bild? (25.12.)
// Die Bilderkennung ist mit Fotos angelernt. Eine Seite ganz ohne Bild, etwa ein weisses Fenster mit Text auf grauem Grund, hielt sie
// manchmal für aufreizend, und Lumen verwischte die ganze Seite. Darum sucht die Bildschirmprüfung (main.js) zuerst die Stellen, die
// nach einem Foto oder einer farbigen Zeichnung aussehen:
// - Text und Bedienelemente: In jedem kleinen Feld hat ein grosser Teil der Punkte genau dieselbe Farbe, den Hintergrund.
// - Fotos: Fast kein Punkt gleicht dem anderen. Glatte Haut kann einfarbig sein, darum zählen auch Flächen in Hauttönen.
// Dieselbe Rechnung steht für iPhone und iPad in iphone-app/Lumen/Bildflaeche.swift. Wer hier etwas ändert, ändert es auch dort.
const FELD = 16, GLEICH = 3, EINFARBIG = 0.4;
const OHNE_BILD = 0.005;  // darunter gilt ein Ausschnitt als Seite ohne Bild
const WENIG_BILD = 0.12;  // darunter entscheidet bei «aufreizend» das Bild selbst, nicht der Ausschnitt mit viel Text und Fläche
const hautton = (r, g, b) => r > 45 && r > g && g >= b && r - b > 24 && r - b < 170 && g - b < 0.85 * (r - b);
// p: Punkte mit 4 Byte (BGRA wie NativeImage.toBitmap, mit rgba = true RGBA)
// → { anteil: 0 bis 1, stellen: die grössten Bilder als { x, y, width, height }, höchstens 4 }
function bildflaeche(p, breite, hoehe, rgba = false) {
  const R = rgba ? 0 : 2, B = rgba ? 2 : 0, sp = Math.floor(breite / FELD), ze = Math.floor(hoehe / FELD), n = 64;
  if (!sp || !ze) return { anteil: 1, stellen: [] };
  const karte = new Uint8Array(sp * ze), orte = new Int32Array(n);
  let bild = 0;
  for (let fy = 0; fy < ze; fy++) for (let fx = 0; fx < sp; fx++) {
    for (let j = 0, i = 0; j < FELD; j += 2) for (let k = 0; k < FELD; k += 2) orte[i++] = ((fy * FELD + j) * breite + fx * FELD + k) * 4;
    // Häufigste Farbe: neun verteilte Punkte genügen, um alles zu finden, was 40 % des Feldes füllt
    let meiste = 0, ort = orte[0];
    for (let k = 3; k < n; k += 7) {
      const o = orte[k]; let z = 0;
      for (let i = 0; i < n; i++) { const q = orte[i]; if (Math.abs(p[q] - p[o]) <= GLEICH && Math.abs(p[q + 1] - p[o + 1]) <= GLEICH && Math.abs(p[q + 2] - p[o + 2]) <= GLEICH) z++; }
      if (z > meiste) { meiste = z; ort = o; }
    }
    if (meiste < EINFARBIG * n || hautton(p[ort + R], p[ort + 1], p[ort + B])) { karte[fy * sp + fx] = 1; bild++; }
  }
  // Zusammenhängende Felder sind ein Bild; Lücken bis zu zwei Feldern (Schrift im Bild, helle Stellen) gehören dazu
  const gruppen = [], stapel = [];
  for (let s = 0; s < karte.length; s++) {
    if (karte[s] !== 1) continue;
    let x0 = sp, x1 = 0, y0 = ze, y1 = 0, zahl = 0;
    karte[s] = 2; stapel.push(s);
    while (stapel.length) {
      const f = stapel.pop(), x = f % sp, y = (f - x) / sp;
      zahl++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (let yy = Math.max(0, y - 3); yy <= Math.min(ze - 1, y + 3); yy++) for (let xx = Math.max(0, x - 3); xx <= Math.min(sp - 1, x + 3); xx++) if (karte[yy * sp + xx] === 1) { karte[yy * sp + xx] = 2; stapel.push(yy * sp + xx); }
    }
    gruppen.push({ zahl, x: Math.max(0, x0 - 1) * FELD, y: Math.max(0, y0 - 1) * FELD, x1: Math.min(breite, (x1 + 2) * FELD), y1: Math.min(hoehe, (y1 + 2) * FELD) });
  }
  const stellen = gruppen.sort((a, b) => b.zahl - a.zahl).slice(0, 4).map(g => ({ x: g.x, y: g.y, width: g.x1 - g.x, height: g.y1 - g.y }));
  return { anteil: bild / (sp * ze), stellen };
}
module.exports = { bildflaeche, OHNE_BILD, WENIG_BILD };
