# Die neue Lumi (Versuch, nicht in der App)

Lumi erfindet nichts. `kern.js` entscheidet: Not erkennen › plaudern › Befehl (`mac-app/ui/assistent-kern.js`) › eigene Sachen › geprüfte Texte wörtlich mit Quelle › Seite in Lumen › «Das weiss ich nicht».

- `modell.js` rechnet das Suchmodell (multilingual-e5-small, MIT, auf 50 000 Wortstücke gekürzt, 8 Bit, 42 MB) in reinem JavaScript.
- `glaube.json`: Grundlagen des Glaubens in vier Sprachen, eigene Worte mit Stellenangabe. `umfragen.json`: andere Arten, dasselbe zu fragen.
- `bau/modell.py` baut `modell/`, `bau/texte.js de en fr it not` baut `texte/` (Texte und Vektoren), `bau/seite.js <Ordner>` legt die Versuchsseite zusammen.
- Prüfen: `node bau/not.js` (Wortliste für Not) und `node bau/pruefen.js uebung|probe|probe2|not [sprachen]`. Grenzen nur an `uebung` einstellen. Nach Änderungen an Hilfe, Heiligen usw. `texte/` neu bauen.
- Vor dem Einbau in die App offen: `lib/alles-finden.js` statt der Beispiele anschliessen, Knöpfe mit echten Seiten verbinden, Lizenzliste und Datenschutz nachführen.
