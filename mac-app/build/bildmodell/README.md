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

## Collagen und lange Bildstreifen (26.12.2026)

Beide Modelle sehen jedes Bild auf 224×224 Punkte verkleinert. In einer Collage ist ein einzelnes Foto dann winzig, in einem langen Streifen verzerrt. Ist das ganze Bild unauffällig, sucht `build/bildteile.mjs` darum die einzelnen Fotos darin (einfarbige Streifen dazwischen, gerade Kanten über die ganze Länge), und das neue Modell beurteilt jedes für sich. Ein Teil verdeckt das Bild nur, wenn das neue Modell sehr sicher ist (ab 0,95) oder beide zustimmen (ab 0,8 und NSFWJS ab 0,2). NSFWJS allein hätte in den Teilen harmloser Bilder achtmal so viele Fehlalarme ausgelöst.

| 930 nachgebaute Collagen (Streifen hochkant und quer, Vierer, Neuner, gemischt, Text mit Bildern) | vorher | nachher |
|---|---|---|
| mit einem heiklen Foto, verdeckt | 94 von 480 | 425 von 480 |
| nur harmlose Fotos, verdeckt | 3 von 450 | 10 von 450 |

Rund 7 von 100 gewöhnlichen Fotos werden ebenfalls zerlegt (Fensterrahmen, Plakate); dadurch kommen 2 bis 4 Fehlalarme auf 2000 harmlose Fotos dazu. Die heiklen Fotos in den Collagen gehörten zu den Lernbildern des Modells: An neuen Fotos ist die Trefferquote eher tiefer.

**Schwacher Verdacht:** Hält das neue Modell ein Bild für harmlos (unter 0,2) und hat NSFWJS nur einen schwachen Verdacht (unter 0,6), ist es seit dem 26.12. frei. Fehlalarme bei 2135 harmlosen Fotos vorher 38, nachher 26; von 370 heiklen blieben 368 verdeckt, wie vorher.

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

## Kurzvideos im Hochformat: eigene Stufe «reiz» (24.12.2026)

TikTok, Reels und Shorts sehen anders aus als die Bilder, mit denen die Entscheidungsstufe oben angelernt ist. Für Videos im Hochformat zählt darum eine dritte Zahl, `reiz.json`: wieder 512 Gewichte und ein Wert dazu auf denselben Merkmalen, also ohne zusätzliches Modell und ohne messbar mehr Rechenzeit. Entscheidend ist ihr Schnitt über die letzten acht Stichproben (ein Drittel ganzes Bild, zwei Drittel näherer Ausschnitt) ab 0, bei «Normal» ab 1, bei auffälligem YouTube-Titel ab −0,3. Ein einzelnes auffälliges Bild zählt nur, wenn der Schnitt nicht dagegen spricht. Eindeutiges (NSFWJS) zählt immer. Die ersten drei Stichproben folgen alle 0,5 Sekunden, wenn das Gerät schnell genug ist. Regel: `kurzvideo`, `reizSchnitt`, `kurzBestaetigt` in `chrome-erweiterung/src/content.js`.

**Angelernt** nur mit Material, das das erlaubt: Kinetics-700 und OpenVid-1M (beide CC BY 4.0), auf 9:16 zugeschnitten, dazu Open Images (Angaben CC BY 4.0) und einzeln eingeordnete Tanz- und Bühnenclips aus OpenVid-1M als harmlose Gegenbeispiele. Zur fertigen Stufe kommen kleine Anteile von `kopf` (0,15) und `figur` (0,05). **Nur zum Messen und für die Schwelle**, nie für die Gewichte: 3300 echte Kurzvideos aus zwei Sammlungen zu Forschungszwecken. Kein Video und kein Bild davon liegt im Repo.

Gemessen an der Hälfte, die weder zum Üben noch für die Schwelle diente, Stufe «Streng», höchstens 10 Sekunden je Video:

| Kurzvideos | bis 2.45.0 | neu |
|---|---|---|
| Aufreizend, TikTok, 24 | 75 % | 92 % |
| Aufreizender Tanz, 33 | 64 % | 76 % |
| Grenzwertig, 95 | 56 % | 70 % |
| Harmlos, zufällig gewählt, 697 | 7,0 % | 4,4 % |
| Harmlos, Mode und Kleidung, 141 | 21 % | 14 % |
| Harmlos, mit Tanz im Titel, 168 | 11 % | 17 % |
| Harmlos, Strassen- und Übungstanz, 107 | 0,9 % | 11 % |

Die letzten zwei Zeilen sind der Preis: Mehr harmloser Tanz wird verdeckt als vorher.

**Vorbehalte:** Die Testhälfte wurde mehrmals angesehen (eine erste Fassung, dann mehrere Schwellen der endgültigen), die Schwelle wurde an der anderen Hälfte gewählt. Eingeordnet hat nur eine Stelle, die aufreizenden Gruppen sind klein (24 und 33), und harmlose Videos, bei denen gar nichts auffiel, wurden nicht einzeln angesehen. Gerechnet wurde am Rechner mit einem Bild pro Sekunde, nicht in der App. Videos im Querformat laufen unverändert nach der Regel oben. Bewegung, Ton und Text im Bild sieht die Stufe nicht.

## Bildschirmprüfung: Seiten ohne Bild (25.12.2026)

Seiten nur aus Text und Flächen kamen beim Anlernen nicht vor. Ein weisses Fenster auf abgedunkelter Seite (App Store Connect, nachgebaut) bekam bei `sexy` meist unter 0,1, je nach Fenstergrösse aber bis 0,94, und die Bildschirmprüfung verwischte die ganze Seite. Darum sucht `lib/bildflaeche.js` (iPhone: `Bildflaeche.swift`) bei einem Treffer zuerst nach Bildern im Ausschnitt: unter 0,5 % Bildfläche zählt nur Eindeutiges, unter 12 % entscheiden die Bilder allein nach der Stufe «Streng», darüber gilt das Urteil wie bisher.

Gemessen mit nachgebauten Seiten: Eine reine Textseite, die vorher verwischt wurde, bleibt frei (eine zweite lag je nach Verkleinerung knapp über oder unter der Schwelle). Von 120 Seiten mit je einem Bild aus der Gruppe «verdecken» (10 bis 45 % der Breite, auch schwarzweiss, aufgehellt, abgedunkelt) erkannte die Prüfung vorher 99 und nachher dieselben 99. Die Schwellen wurden an denselben Bildern gewählt.

## Aufbau der Datei

4 Byte Länge (uint32, little endian), Beschreibung als JSON (`breite`, `koepfe`, `feld`, `schichten`, `mittel`, `streuung`, `teile`), danach die Gewichte in der Reihenfolge von `teile`: bei `int8` zuerst eine Skala (float32) je Zeile, dann die Werte, sonst float32.
