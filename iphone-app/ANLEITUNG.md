# Lumen fürs iPhone – Version 2.7.1

Gleicher Stand wie Lumen 2.7.1 am Mac, angepasst ans iPhone.

**Neu in 2.7**
- **Beichte in neun Ländern:** Schweiz, Deutschland, Österreich, Frankreich, Italien, Grossbritannien, Irland, USA und Kanada, mit Länderwahl. Der Rosenkranz steht bei «Katholisch» und «Christlich».

**Neu in 2.6**
- **Schlichter iPhone-Look** wie Apples eigene Apps: graue Fläche, weisse Listen, die Schrift des iPhones. Den warmen Lumen-Stil wie am Mac wählst du unter Mehr › Darstellung › Aussehen am iPhone.
- **Beichte und Begleitung** (Mehr › Glaube und Weg): Kirchen und Kapellen mit Beichtgelegenheit auf einer Karte, mit Ortssuche und «In meiner Nähe». Anrufen geht direkt, «Route» öffnet Apple Karten.
- **Gebete** zum Mitbeten und der **geführte Rosenkranz** (ohne Vorlesen).

**Neu in 2.4.1**
- **Anlaufstellen** (Beratung, Seelsorge, Notfall; Anrufen direkt mit dem iPhone) und der Kurs **«Gemeinsam unterwegs»** mit deiner Vertrauensperson. Auch in der Notfall-Hilfe gibt es einen Knopf zu den Anlaufstellen.
- **Kontakte** mit Geburtstagen und Namenstagen, auf Wunsch mit den Kontakten des iPhones verknüpft.
- **Dateitresor** für Ausweise, Verträge und Belege, verschlüsselt, mit Ablauf-Erinnerung. **Scannen** mit dem Dokumenten-Scanner des iPhones, der Text wird auf dem iPhone erkannt und ist durchsuchbar.
- **Mail** wie am Mac: mehrere Adressen (iCloud, Gmail, Bluewin, GMX …), Text und Bilder durch den Lumen-Filter, Zählpixel werden nie geladen. Für iCloud brauchst du ein App-Passwort (Anleitung in Lumen).
- **Abgleich mit dem Mac:** Tagebuch und Mein Plan, Notizen, Aufgaben, Kalender, Kontakte, Lesezeichen, Web-Apps, auf Wunsch auch Haushaltsbuch, Profil, Darstellung und Dateitresor. Ende-zu-Ende verschlüsselt mit deinem Abgleich-Satz (Mehr › Abgleich mit dem Mac).
- **Beim Einrichten** wählst du, welche Bereiche Face ID schützt.
- **16 Wecktöne** für Timer und Wecker, die auch klingeln, wenn Lumen zu ist.
- **Rückmeldung geben** (Mehr › Lumen): Fehler, Ideen oder Dank, auf Wunsch ohne Namen.
- **Neue Sperrseite** wie am Mac.
- **Ganze App in vier Sprachen:** jetzt auch die Knöpfe, die Einrichtung und die Einstellungen (Darstellung › Sprache; die Knöpfe wechseln beim nächsten Öffnen der App ganz).

## Was du brauchst
- deinen Mac und dein iPhone mit Kabel
- eine Apple-ID (die normale reicht zum Ausprobieren)
- das Programm **Xcode** (gratis im Mac App Store, gross: rund 10 GB)

## Installieren (einmal, ca. 30 Minuten)
1. **Xcode** aus dem Mac App Store laden und einmal öffnen. Wenn es fragt, «iOS» zum Installieren ankreuzen.
2. Die ZIP-Datei entpacken und im Ordner **iphone-app** die Datei **Lumen.xcodeproj** doppelklicken.
3. In Xcode: Menü **Xcode › Settings › Accounts** › **+** › Apple-ID anmelden.
4. Links oben auf das blaue **Lumen** klicken. Unter **Targets** zuerst **Lumen**, dann **LumenSperrliste** und **LumenWidgets** wählen, jeweils **Signing & Capabilities** › **Team**: deinen Namen («Personal Team») wählen.
   - Erscheint ein Fehler zur «Bundle Identifier»: bei allen drei Targets `ch.lumenapp.lumen` durch z. B. `ch.lumenapp.lumen2` ersetzen (`.Sperrliste` und `.Widgets` bleiben hinten dran).
5. iPhone mit dem Kabel anschliessen, auf dem iPhone **Vertrauen** tippen.
6. Auf dem iPhone: **Einstellungen › Datenschutz & Sicherheit › Entwicklermodus** einschalten, neu starten.
7. In Xcode oben in der Mitte dein iPhone auswählen und auf **▶** klicken.
8. Auf dem iPhone: **Einstellungen › Allgemein › VPN & Geräteverwaltung** › deine Apple-ID › **Vertrauen**.
9. Lumen öffnen. Der Assistent führt durch die Einrichtung; das Passwort legt deine Vertrauensperson fest.

**Wichtig:** Mit der normalen Apple-ID läuft die App nur **7 Tage**, danach Schritt 7 wiederholen (deine Einträge bleiben). Mit dem bezahlten Apple-Entwicklerkonto (rund 100 Franken pro Jahr) läuft sie ein Jahr.

## Apps und Inhalte ab 18 direkt in Lumen sperren
Unter **Einstellungen › Apps sperren und Inhalte ab 18** zeigt Lumen Apples Liste deiner Apps: ankreuzen = gesperrt, «Freigeben» = wieder erlaubt. Zusätzlich sperrt Lumen in Apple-Apps (Bücher, Apple TV, Musik, Podcasts, App Store) Inhalte ab 18: Filme und Serien nach Altersfreigabe, explizite Musik und Bücher, erotische Bücher, und Safari-Webseiten für Erwachsene. Solange das aktiv ist, lässt sich Lumen nicht löschen.
Das geht **nur mit dem bezahlten Entwicklerkonto**. Dann in Xcode bei **Lumen › Signing & Capabilities › + Capability › Family Controls** hinzufügen. Für den App Store muss man die Erlaubnis zusätzlich bei Apple beantragen (kostenlos).
Grenze: In Apps von anderen Anbietern (z. B. Netflix, Instagram) kann keine App den Inhalt prüfen; diese Apps kann man nur ganz sperren.

## Damit Lumen nicht umgangen werden kann
Apple erlaubt keiner App, sich selbst gegen Löschen zu schützen oder andere Apps zu sperren. Das geht nur mit der Bildschirmzeit des iPhones, mit einem Code, den nur die Vertrauensperson kennt:
- **Einstellungen › Bildschirmzeit** › Bildschirmzeit-Code verwenden
- **Beschränkungen › Käufe im App Store**: Apps löschen und installieren: Nicht erlauben
- **Beschränkungen › Erlaubte Apps**: Safari aus (so ist Lumen der einzige Browser)
- **Inhaltsbeschränkungen › Webinhalt**: Websites für Erwachsene beschränken
- **App-Limits**: Zeitlimits für Apps

## Für später: Tagebuch und Bibel vom Mac übernehmen
Die Seiten kommen unverändert aus der Mac-App. Wenn sich das Mac-Tagebuch ändert:
`python3 Werkzeuge/mac-seiten-uebernehmen.py <Ordner der Mac-App>/ui`

## Stand
Diese Version wurde auf GitHub für den iPhone-Simulator gebaut und dort gestartet, aber noch nicht auf einem echten iPhone ausprobiert. Zeigt Xcode einen Fehler, schick einfach ein Bildschirmfoto in den Chat.
Nicht am iPhone: Passwörter (dafür gibt es Apples Passwörter-App), Werbe- und Cookie-Blocker, Hey Lumen, die KI-Hilfe, gesprochene Gebete und Sofort-Meldungen an die Vertrauensperson.
Was Apple nicht erlaubt: Eine App kann nicht im Hintergrund mithören («Hey Lumen») und andere Apps nur mit dem bezahlten Entwicklerkonto sperren.

## Mit dem Mac abgleichen

1. Am Mac: Einstellungen › Abgleich zwischen Geräten. Einen Abgleich-Satz wählen (z. B. vier Wörter) und einschalten.
2. Am iPhone: Mehr › Abgleich mit dem Mac. **Denselben** Satz eingeben und «Verbinden» tippen.
3. Beim ersten Mal öffnet sich die Dateien-Auswahl. Dort **iCloud Drive** wählen und auf «Öffnen» tippen.

Danach gleichen beide Geräte jede Minute ab, solange Lumen offen ist. Die Dateien in iCloud sind mit deinem Satz verschlüsselt. Apple und die Vertrauensperson können sie nicht lesen. Den älteren Tagebuch-Abgleich (Tagebuch › Zahnrad › Abgleich) kannst du danach ausschalten.
