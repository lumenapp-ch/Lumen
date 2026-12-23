# Die neue Lumi (Versuch, nicht in der App)

Lumi erfindet nichts. `kern.js` entscheidet: Not erkennen › plaudern › Befehl (`mac-app/ui/assistent-kern.js`) › eigene Sachen › geprüfte Texte wörtlich mit Quelle › Seite in Lumen › «Das weiss ich nicht».

- `modell.js` rechnet das Suchmodell (multilingual-e5-small, MIT, auf 50 000 Wortstücke gekürzt, 8 Bit, 42 MB) in reinem JavaScript.
- `netz.js` schlägt in Wikipedia nach, was Lumi nicht weiss: klare Fragen direkt, anderes nach einem Tippen. `angebot()` entscheidet das auf dem Gerät: Persönliches, Heikles (Inhaltsfilter), eigene Gesundheit, Preise und Aktuelles gehen nicht hinaus. Hinaus gehen nur die Suchwörter (stehen in der Antwort), dann die Nummer des gewählten Artikels. Die passende Stelle sucht das Modell auf dem Gerät, gezeigt wird sie wörtlich mit Link und Lizenz.
- `bau/netz.js uebung|probe` misst das mit echten Antworten. `--merken` legt gute Antworten in `seite/gemerkt.json` für die Versuchsseite ab, die selbst nicht ins Internet darf. `LUMI_ONNX=<Ordner>` rechnet schneller. Wikipedia lässt von Cloud-Rechnern nur wenige Anfragen je Minute zu (429 mit Retry-After).
- `glaube.json`: Grundlagen des Glaubens in vier Sprachen, eigene Worte mit Stellenangabe. `umfragen.json`: andere Arten, dasselbe zu fragen.
- `bau/modell.py` baut `modell/`, `bau/texte.js de en fr it not` baut `texte/` (Texte und Vektoren), `bau/seite.js <Ordner>` legt die Versuchsseite zusammen.
- Prüfen: `node bau/not.js` (Wortliste für Not) und `node bau/pruefen.js uebung|probe|probe2|not [sprachen]`. Grenzen nur an `uebung` einstellen. Nach Änderungen an Hilfe, Heiligen usw. `texte/` neu bauen.
- Vor dem Einbau in die App offen: `lib/alles-finden.js` statt der Beispiele anschliessen, Knöpfe mit echten Seiten verbinden, Schalter «In Wikipedia nachschauen» in den Einstellungen, Lizenzliste und Datenschutz nachführen (Wikipedia: Suchwörter und IP-Adresse gehen an die Wikimedia Foundation, USA), Abfragen über den Hauptprozess mit einer Kennung nach den Regeln von Wikimedia (Name, Version, Kontakt), am iPhone `test/iphone-adressen.json` prüfen (bisher nur de.wikipedia.org).
