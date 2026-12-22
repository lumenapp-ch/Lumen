# Lumen – Regeln für die Arbeit an diesem Repo

## Ein Update für Mac, Windows und iPhone (feste Regel; Android pausiert seit 20.12.2026)
Jede neue Funktion kommt gleichzeitig auf **Mac, Windows und iPhone** heraus. Eine Funktion ist erst fertig, wenn sie auf allen läuft oder bewusst als «nur Mac» begründet ist (z. B. KI-Hilfe, Hey Lumen).

**Windows ist seit 22.12.2026 wieder dabei** (Wunsch der Person): kostenlos über die Website, ohne Microsoft Store und ohne bezahlte Signatur. Darum steht auf der Website, wie man über «Weitere Informationen» › «Trotzdem ausführen» weiterkommt. **Android bleibt pausiert**, bis die Person es wieder sagt: nichts dafür bauen, aber den gemeinsamen Code in `mac-app/` nicht absichtlich brechen (Plattform-Weichen beibehalten). `release.yml` und `android.yml` bauen Android nur mit der Repo-Variable `LUMEN_ANDROID = an`.

- **Eine Versionsnummer:** `mac-app/package.json`. iPhone (`MARKETING_VERSION`) und Android (`versionName`) übernehmen sie beim Bau. Vor dem Merge die nächste freie Nummer auf `main` nehmen.
- **Updates zählen über die Baunummer** (`lib/updater.js`, signiert im Manifest): ohne `lumenBuild` in `package.json` folgt sie aus der Version (2.17.1 → 21701). Wird die Versionsnummer neu begonnen (z. B. 1.0 zum öffentlichen Start), zugleich `lumenBuild` höher als die letzte Baunummer setzen (z. B. 30000). Erst zurücksetzen, wenn alle Geräte eine Version mit Baunummer-Updater haben.
- **Daten nie verlieren:** Dateien im Lumen-Ordner nur mit `lib/sicher-schreiben.js` schreiben (erst .tmp, dann umbenennen) und kaputte beim Lesen beiseitelegen, nie mit Standardwerten überschreiben (`test/datenverlust-test.js`).
- **Mac und Windows:** gleicher Code in `mac-app/`. Plattform-Weichen über `lib/plattform.js`; Windows-Teile in `lib/win/`. Mac-Wörter («Mac», «Touch ID», Finder …) ersetzt unter Windows `lib/win/texte.js` schon im Wörterbuch, in allen vier Sprachen; ganze Sätze, die dort anders lauten müssen, stehen in `lib/win/texte.json`. `ui/ui-preload.js` ersetzt nur noch die Tastenzeichen (⌘ → Ctrl). Was es nur am Mac gibt, bekommt `data-win="aus"`. `test/windows-app-test.js` sucht auf Windows nach übrig gebliebenen Mac-Wörtern.
- **Android:** `mac-app/main.js` läuft unverändert in Node (nodejs-mobile). Was main.js selbst lädt, übernimmt `android-app/werkzeuge/vorbereiten.py`. Android-eigenes in `android-app/node/main-android.js` und Kotlin.
- **iPhone:** Lumen-Seiten kommen aus `mac-app/ui` (`iphone-app/Werkzeuge/mac-seiten-uebernehmen.py` baut `iphone-app/Web/`, nicht im Repo). Neue Mac-Befehle (ipcMain) brauchen am iPhone ein Gegenstück in Swift oder JavaScriptCore; iPhone-eigene Web-Dateien liegen in `iphone-app/WebEigen/`.
- **Begleiter:** Quelle ist `begleiter/` (Web-App). Die Lumen-App zeigt denselben Code im Bereich «Ich begleite» (`mac-app/ui/begleiten.html`); nach jeder Änderung in `begleiter/` `node mac-app/build/begleiter-uebernehmen.js` laufen lassen (`test/begleiten-test.js` prüft es). Den eigenen Freigabe-Schlüssel nie im Begleiter-Bereich annehmen (keine Selbstfreigabe).
- **Gesicht/Finger:** `touchIdDa()` und `bioPruefen()` in `main.js` (Touch ID, Windows Hello, Android); am iPhone Face ID in `Privat.swift`.

## Vier Sprachen (feste Regel)
Jeder neue oder geänderte Text kommt im selben Update auf Deutsch, Englisch, Französisch und Italienisch, ohne dass die Person danach fragt. Deutsch (Schweiz: ss, « ») und Englisch (britisch, “ ”) zuerst und einwandfrei; Französisch und Italienisch in Du-Form.

- **Prüfen:** `node mac-app/build/sprachen/pruefen.js` (braucht `acorn` und `jsdom` über `NODE_PATH`). `sprachen-pruefen.yml` läuft auf Arbeitszweigen und Pull Requests, und ein Release kommt nur heraus, wenn nichts fehlt. Der deutsche Text ist der Schlüssel: Wer ihn ändert, ändert ihn auch in den drei Wörterbüchern.
- **Wohin:** Mac-Seiten und `main.js` → `mac-app/i18n/{en,fr,it}.json`; nur-iPhone-Seiten → `iphone-app/Werkzeuge/iphone-texte.txt`; Swift → `iphone-app/Werkzeuge/native-texte.txt`, dann `python3 iphone-app/Werkzeuge/native-texte.py` (nie direkt in `Localizable.xcstrings`); Begleiter → `begleiter/sprachen.js`; Website → `website/src/{en,fr,it}/`.
- **Swift:** `Text("…")` übersetzt SwiftUI selbst. Meldungen, Fehler und zusammengesetzte Texte brauchen `I18n.t("…")` oder `I18n.satz(…)`.
- **Grosse Inhalte und Website** (eigene Datei pro Sprache): nach dem Nachführen aller Sprachen `pruefen.js --bestaetigen`, das hält den Stand in `stand.json` fest. Nie bestätigen, ohne übersetzt zu haben.
- **Ausnahmen** (`mac-app/build/sprachen/ausnahmen.json`) nur für Eigennamen, interne Wörter und Texte, die in der Sprache wirklich gleich heissen.
- **Bibel, Gebete, Heiligentexte** nie frei übersetzen, sondern aus den gewählten Ausgaben nehmen: Allioli (de), Douay-Rheims (en), Crampon (fr), Martini (it).

## Prüfen vor dem Merge
Auf Arbeitszweigen (`claude/**`) laufen automatisch: `iphone-build.yml` (bei `iphone-app/**`; Mac-Runner sind knapp, bei Mac-Seiten-Änderungen von Hand starten). Ein Release (`release.yml`) kommt nur heraus, wenn iPhone und Windows fehlerfrei bauen. Ausnahme nur mit ausdrücklichem Ja der Person, wenn GitHub keinen Mac-Rechner frei hat: `release.yml` von Hand mit `ohne_iphone=ja` und `uebersetzer_lauf` (letzter erfolgreicher iPhone-Lauf), die iPhone-Prüfung danach nachholen. iPhone-Bauten und TestFlight laufen standardmässig auf `macos-15-intel` (Apple-Silicon-Runner `macos-latest` blieben am 21.12. mehrmals 15 Minuten ohne Rechner und wurden abgebrochen); Apple Silicon nur von Hand über die Eingabe `runner`. `windows-test.yml` (bei `mac-app/**`) installiert Lumen auf einem Windows-Rechner und prüft Schutz, Wächter, Update und Entfernen; `android.yml` läuft nur, solange `LUMEN_ANDROID = an` ist, oder von Hand.

## Datenschutz
Bei jeder Änderung daran, welche Daten Lumen verarbeitet oder an fremde Dienste schickt: `DATENSCHUTZ.md`, `IMPRESSUM.md` und `mac-app/ui/datenschutz.html` (`node mac-app/build/datenschutz-seite.js <pfad-zu-marked>`) im selben Update nachführen, neue Absätze auch in `mac-app/i18n/{en,fr,it}.json`. Keine Links mit GitHub-Benutzernamen, keine Wohnadresse; Kontakt: kontakt.lumen@icloud.com.
