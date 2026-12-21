# Lumen – Regeln für die Arbeit an diesem Repo

## Ein Update für Mac und iPhone (feste Regel; Windows und Android pausiert seit 20.12.2026)
Jede neue Funktion kommt gleichzeitig auf **Mac und iPhone** heraus. Eine Funktion ist erst fertig, wenn sie auf beiden läuft oder bewusst als «nur Mac» begründet ist (z. B. KI-Hilfe, Hey Lumen).

**Windows und Android sind pausiert** (Wunsch der Person, 20.12.2026): keine neuen Funktionen dafür bauen, bis die Person es wieder sagt. Der gemeinsame Code in `mac-app/` darf Windows und Android aber nicht absichtlich brechen (Plattform-Weichen beibehalten). `release.yml`, `windows-test.yml` und `android.yml` laufen für diese beiden nur mit der Repo-Variable `LUMEN_WINDOWS_ANDROID = an`; bestehende Installationen bleiben auf ihrem Stand. Die Hinweise unten zu Windows und Android gelten wieder, sobald sie weitergehen.

- **Eine Versionsnummer:** `mac-app/package.json`. iPhone (`MARKETING_VERSION`) und Android (`versionName`) übernehmen sie beim Bau. Vor dem Merge die nächste freie Nummer auf `main` nehmen.
- **Updates zählen über die Baunummer** (`lib/updater.js`, signiert im Manifest): ohne `lumenBuild` in `package.json` folgt sie aus der Version (2.17.1 → 21701). Wird die Versionsnummer neu begonnen (z. B. 1.0 zum öffentlichen Start), zugleich `lumenBuild` höher als die letzte Baunummer setzen (z. B. 30000). Erst zurücksetzen, wenn alle Geräte eine Version mit Baunummer-Updater haben.
- **Daten nie verlieren:** Dateien im Lumen-Ordner nur mit `lib/sicher-schreiben.js` schreiben (erst .tmp, dann umbenennen) und kaputte beim Lesen beiseitelegen, nie mit Standardwerten überschreiben (`test/datenverlust-test.js`).
- **Mac und Windows:** gleicher Code in `mac-app/`. Plattform-Weichen über `lib/plattform.js`; Windows-Teile in `lib/win/`. Mac-Texte («Mac», «Touch ID», ⌘) ersetzt `ui/ui-preload.js` unter Windows und Android automatisch.
- **Android:** `mac-app/main.js` läuft unverändert in Node (nodejs-mobile). Was main.js selbst lädt, übernimmt `android-app/werkzeuge/vorbereiten.py`. Android-eigenes in `android-app/node/main-android.js` und Kotlin.
- **iPhone:** Lumen-Seiten kommen aus `mac-app/ui` (`iphone-app/Werkzeuge/mac-seiten-uebernehmen.py` baut `iphone-app/Web/`, nicht im Repo). Neue Mac-Befehle (ipcMain) brauchen am iPhone ein Gegenstück in Swift oder JavaScriptCore; iPhone-eigene Web-Dateien liegen in `iphone-app/WebEigen/`.
- **Begleiter:** Quelle ist `begleiter/` (Web-App). Die Lumen-App zeigt denselben Code im Bereich «Ich begleite» (`mac-app/ui/begleiten.html`); nach jeder Änderung in `begleiter/` `node mac-app/build/begleiter-uebernehmen.js` laufen lassen (`test/begleiten-test.js` prüft es). Den eigenen Freigabe-Schlüssel nie im Begleiter-Bereich annehmen (keine Selbstfreigabe).
- **Gesicht/Finger:** `touchIdDa()` und `bioPruefen()` in `main.js` (Touch ID, Windows Hello, Android); am iPhone Face ID in `Privat.swift`.

## Prüfen vor dem Merge
Auf Arbeitszweigen (`claude/**`) laufen automatisch: `iphone-build.yml` (bei `iphone-app/**`; Mac-Runner sind knapp, bei Mac-Seiten-Änderungen von Hand starten). Ein Release (`release.yml`) kommt nur heraus, wenn das iPhone fehlerfrei baut. iPhone-Bauten und TestFlight laufen standardmässig auf `macos-15-intel` (Apple-Silicon-Runner `macos-latest` blieben am 21.12. mehrmals 15 Minuten ohne Rechner und wurden abgebrochen); Apple Silicon nur von Hand über die Eingabe `runner`. `windows-test.yml` und `android.yml` (bei `mac-app/**` bzw. `android-app/**`) laufen nur, solange `LUMEN_WINDOWS_ANDROID = an` ist, oder von Hand.

## Datenschutz
Bei jeder Änderung daran, welche Daten Lumen verarbeitet oder an fremde Dienste schickt: `DATENSCHUTZ.md`, `IMPRESSUM.md` und `mac-app/ui/datenschutz.html` (`node mac-app/build/datenschutz-seite.js <pfad-zu-marked>`) im selben Update nachführen, neue Absätze auch in `mac-app/i18n/{en,fr,it}.json`. Keine Links mit GitHub-Benutzernamen, keine Wohnadresse; Kontakt: kontakt.lumen@icloud.com.
