# Bildmodell von Lumen (`ui/bild-modell.bin`)

Ein Sehmodell mit eigener Entscheidungsstufe. Es gibt eine Zahl von 0 bis 1 aus: Wie sicher gehört ein Bild nach dem Massstab von Lumen verdeckt? Es läuft ganz auf dem Gerät, geladen wird nichts.

- **Sehmodell:** TinyCLIP ViT-40M/32, Text-19M, LAION-400M, von Microsoft (MIT, `LICENSE`), Gewichte `wkcn/TinyCLIP-ViT-40M-32-Text-19M-LAION400M`. Nur der Bildteil, auf int8 verkleinert (rund 40 MB).
- **Entscheidungsstufe:** logistische Regression auf den 512 Merkmalen, angelernt mit einzeln eingeordneten Bildern aus Open Images V7 (Angaben CC BY 4.0, Bilder CC BY 2.0), Newsbildern von nau.ch und Textbeschreibungen. Bilder mit Kindern wurden aus den zu verdeckenden Gruppen ausgeschlossen. Kein Bild liegt im Repo.
- **Rechnen:** `build/bildmodell.js` mit TensorFlow.js: mit Grafikkarte über WebGL (MacBook Air mit Apple-Chip rund 0,1 s pro Bild), ohne Grafikkarte über WebAssembly (`ui/tfjs-backend-wasm-simd.wasm`, rund 0,4 s auf einem Rechner mit 4 Kernen). Zusammenspiel mit NSFWJS in `build/classifier-src.js`.

## Messung (23.12.2026, Stufe «Streng», Kreuzprüfung)

| | verdeckt, was verdeckt gehört | verdeckt, was frei gehört |
|---|---|---|
| NSFWJS allein (bis 2.41.1) | 90,9 % von 208 | 28,1 % von 750 |
| Neues Modell | 94,7 % von 208 | 2,1 % von 750 |
| Aufreizender Tanz (Go-go, Burlesque, Pole) | 92,5 % von 80 | |
| Bauchtanz | 89 % von 74 | |
| Tiefer Ausschnitt | 86 % von 28 | |
| Ballett, Volkstanz, Paartanz, Hip-Hop, Bühne | | 3,1 % von 424 |
| Bilder von nau.ch (23.12.2026) | | 0,1 % von 928 |

Die Werte gelten für das neue Modell allein. Zusammen mit NSFWJS kommen einzelne Treffer und Fehlalarme dazu. Ist NSFWJS bei Eindeutigem zu mindestens 97 % sicher, bleibt das Bild immer verdeckt (kostet 3 der 750 harmlosen Bilder; ab 90 % wären es 10, davon 5 von 49 Küssen und Hochzeiten). Ausserhalb der Kreuzprüfung: Unterwäsche aus einem Modekatalog 99 % von 110, Kleidung 0,5 % Fehlalarme von 200.

## Videos: mehrere Bilder zusammen (23.12.2026)

Bei Videos zählt neben dem einzelnen Bild der Schnitt der letzten acht Stichproben, je zu einem Drittel das ganze Bild und zu zwei Dritteln ein näherer Ausschnitt («tendenz» in `chrome-erweiterung/src/content.js`). Das gilt nur, wo jemand in ganzer Figur zu sehen ist, wie bei Tanz. `figur.json` sagt das: 512 Gewichte, die den Vergleich mit Textbeschreibungen («full body shot of a person dancing» gegen «close-up of a face», «interview» …) nachbilden, angelernt auf Open Images, Kinetics-700 und OpenVid-1M (beide CC BY 4.0).

| Clips von höchstens 10 Sekunden | einzelnes Bild | dazu der Schnitt |
|---|---|---|
| Aufreizender oder knapp bekleideter Tanz, 64 Kurzvideos | 58 % | 72 % |
| Bauchtanz, 45 Videos | 60 % | 69 % |
| Übrige Tanz-Kurzvideos, 197 | 0,5 % | 6,6 % (meist bauchfrei) |
| Ballett, Gruppentanz, Turnen, Nachrichten, Gesang, 168 Videos | 1,8 % | 2,4 % |
| Interviews, Sendungen, Bühne, 206 Videos | | 5 zusätzlich |

Die Zahlen sind am Rechner nachgerechnet (Python, ohne die Zwischenstufen der App), die Schwellen wurden an denselben Clips gewählt, und eingeordnet hat sie nur eine Stelle ohne Zweitprüfung. Bei neuen Videos kann das Ergebnis schlechter sein.

**Grenzen:** Die Bilder wurden bei der Entwicklung mit KI-Unterstützung nur von einer Stelle eingeordnet, ohne Zweitprüfung. Eindeutige Pornografie wurde nicht mit echten Bildern gemessen, nur mit Textbeschreibungen; dafür zählt NSFWJS weiterhin mit. Tanz in ganz bedeckter Kleidung war in den Testbildern kaum vertreten. Ob eine Bewegung aufreizend ist, zeigt ein einzelnes Bild oft nicht.

## Aufbau der Datei

4 Byte Länge (uint32, little endian), Beschreibung als JSON (`breite`, `koepfe`, `feld`, `schichten`, `mittel`, `streuung`, `teile`), danach die Gewichte in der Reihenfolge von `teile`: bei `int8` zuerst eine Skala (float32) je Zeile, dann die Werte, sonst float32.
