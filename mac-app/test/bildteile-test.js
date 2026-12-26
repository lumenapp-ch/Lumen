// Collagen und lange Bildstreifen (build/bildteile.mjs): findet die einzelnen Fotos und lässt ein gewöhnliches Bild ganz.
// Die Bilder sind gerechnet, es braucht keine Testfotos.
const path = require('path'), { pathToFileURL } = require('url');
let fehler = 0;
const pruefe = (name, ist, soll) => { if (ist !== soll) { fehler++; console.log('FEHLER', name, 'ist', ist, 'soll', soll); } };
// Ein «Foto»: weiche Farbflecken mit etwas Rauschen, je nach Zahl anders
function malen(p, b, x0, y0, w, h, n) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = ((y0 + y) * b + x0 + x) * 4, u = x / w, v = y / h;
    for (let k = 0; k < 3; k++) p[o + k] = 128 + 60 * Math.sin(n * 2.1 + k * 1.7 + u * (3 + n % 3)) + 50 * Math.cos(n * 1.3 + k + v * (2 + n % 4)) + ((x * 7 + y * 13 + n) % 11) - 5;
    p[o + 3] = 255;
  }
}
const leer = (b, h) => new Uint8ClampedArray(b * h * 4).fill(255);
(async () => {
  const { bildteile } = await import(pathToFileURL(path.join(__dirname, '../build/bildteile.mjs')).href);
  { const p = leer(300, 220); malen(p, 300, 0, 0, 300, 220, 1); pruefe('gewöhnliches Foto bleibt ganz', bildteile(p, 300, 220).length, 0); }
  { const p = leer(300, 300); pruefe('einfarbige Fläche', bildteile(p, 300, 300).length, 0); }
  { // Viererbild mit weissen Streifen
    const p = leer(256, 256); [[0, 0], [130, 0], [0, 130], [130, 130]].forEach(([x, y], i) => malen(p, 256, x, y, 126, 126, i + 2));
    const t = bildteile(p, 256, 256); pruefe('Viererbild', t.length, 4); pruefe('Viererbild, Grösse', t.every(r => Math.abs(r.b - 126) <= 2 && Math.abs(r.h - 126) <= 2), true);
  }
  { // Neunerbild
    const p = leer(256, 256); for (let i = 0; i < 9; i++) malen(p, 256, (i % 3) * 86, Math.floor(i / 3) * 86, 82, 82, i + 1);
    pruefe('Neunerbild', bildteile(p, 256, 256).length, 9);
  }
  { // Streifen aus fünf Fotos untereinander, mit schmalem Abstand
    const p = leer(200, 820); for (let i = 0; i < 5; i++) malen(p, 200, 0, i * 165, 200, 160, i + 3);
    pruefe('Streifen hochkant', bildteile(p, 200, 820).length, 5);
  }
  { // ein einziges sehr langes Bild: überlappende Stücke, die alles abdecken
    const p = leer(120, 900); malen(p, 120, 0, 0, 120, 900, 5); const t = bildteile(p, 120, 900).sort((a, b) => a.y - b.y);
    pruefe('langes Bild, mehrere Stücke', t.length >= 5 && t.length <= 16, true);
    pruefe('langes Bild, ganz abgedeckt', t[0].y === 0 && t.at(-1).y + t.at(-1).h === 900 && t.every((r, i) => !i || r.y <= t[i - 1].y + t[i - 1].h), true);
  }
  { const p = leer(256, 256); for (let i = 0; i < 64; i++) malen(p, 256, (i % 8) * 32, Math.floor(i / 8) * 32, 29, 29, i); pruefe('höchstens 16 Teile', bildteile(p, 256, 256).length <= 16, true); }
  // Das gebaute Programm enthält die Zerlegung, am Mac und am iPhone dieselbe
  const fs = require('fs'), wurzel = path.join(__dirname, '../..');
  const mac = fs.readFileSync(path.join(wurzel, 'mac-app/ui/classifier.js'), 'utf8'), ip = fs.readFileSync(path.join(wurzel, 'iphone-app/WebEigen/classifier.js'), 'utf8');
  pruefe('classifier.js Mac und iPhone gleich', mac === ip, true);
  pruefe('classifier.js gebaut', /video\|ganz/.test(mac), true);
  if (fehler) { console.log(fehler + ' Fehler'); process.exit(1); }
  console.log('Collagen und Bildstreifen: alle Prüfungen bestanden');
})();
