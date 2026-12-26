# Bildschirmtest auf dem iPhone

Die Test-App prüft nur, ob das Mitschauen zuverlässig läuft. Sie sperrt nichts, speichert weder Bild noch Text und verschickt nichts. Lumen bleibt unverändert. Es braucht iOS 27 und Xcode 27.

## 1. Kurz ausprobieren (5 Minuten)
1. **Bildschirmtest** öffnen, **Mitschauen starten** antippen und Mitteilungen erlauben.
2. Apples Frage bestätigen und den ganzen Bildschirm wählen.
3. In der Test-App **Probebild in Fotos sichern** antippen und das rosa Bild in der Fotos-App öffnen. Fast sofort sollte «Probebild erkannt» kommen.
4. iPhone sperren und wieder entsperren. Kommt «Mitschauen beendet»?

Bitte nie echte Bilder zum Testen suchen. Das rosa Probebild genügt.

## 2. Im Alltag (ein Tag)
1. Mitschauen starten und das iPhone ganz normal benutzen, am besten einmal 30 Minuten am Stück.
2. Kommt «Etwas erkannt», obwohl alles harmlos war, merke dir Uhrzeit und App.

## 3. Nur bei einer bestimmten App (freiwillig)
1. In Apples App **Kurzbefehle** unter **Automation** eine neue Automation **App** anlegen und die App wählen.
2. **Wird geöffnet**, **Sofort ausführen**, Aktion **Mitschauen beginnen**.
3. Eine zweite Automation mit **Wird geschlossen** und der Aktion **Mitschauen beenden**.

## 4. Ergebnis schicken
Ganz unten **Protokoll teilen** antippen, Text kopieren und in den Chat einfügen. Darin stehen nur Zeiten und Zahlen.

Mit einem Gratis-Konto bei Apple läuft die Test-App 7 Tage. Danach einfach löschen.

## Vor dem Bau
Die Bilderkennung von Lumen entsteht vor jedem Bau neu, sie liegt nicht im Repo (75 MB):
`python Pruefung/massstab-umwandeln.py <Ordner mac-app vom Zweig main>` (Python 3.10 bis 3.13 mit `coremltools==9.0` und `pillow`), danach `python Pruefung/vergleichen.py` auf dem Mac.
`App/textfilter.txt` ist eine Kopie von `mac-app/lib/textfilter.js` auf main.
