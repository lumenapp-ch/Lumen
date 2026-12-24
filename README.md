# Lumen

Lumen ist ein lokaler Inhaltsfilter für Mac, Windows, iPhone, iPad und Android: ein eigener Browser mit Filter, Tagebuch, Bibel (Allioli 1914, gemeinfrei), Notfall-Hilfe, Fokus-Wächter sowie App-Sperren und Zeitlimits über einen Wächterdienst. Filter und Tagebuch laufen auf dem Gerät: Lumen hat keinen eigenen Server, kein Konto und keine Statistik. Welche Werkzeuge fremde Dienste anfragen (z. B. Wetter, Karte, Übersetzen), steht in der [Datenschutzerklärung](DATENSCHUTZ.md). Herausgeber: siehe [Impressum](IMPRESSUM.md).

- `mac-app/` – die App (Electron) für Mac und Windows; Windows-Teile in `mac-app/lib/win/` und `mac-app/build/windows/`
- `iphone-app/` – die iPhone-App (SwiftUI + WKWebView). Die Lumen-Seiten kommen aus `mac-app/ui`: `python3 iphone-app/Werkzeuge/mac-seiten-uebernehmen.py` baut `iphone-app/Web/` (dazu die iPhone-eigenen Dateien aus `WebEigen/`) und setzt die Versionsnummer
- `android-app/` – die Android-App (Kotlin + nodejs-mobile); `mac-app/main.js` läuft dort unverändert, `android-app/werkzeuge/vorbereiten.py` übernimmt den Mac-Stand beim Bau
- `chrome-erweiterung/` – die ältere Chrome-Erweiterung

## Updates

Eine Versionsnummer für alle Geräte: `mac-app/package.json`. Ändert sie sich auf `main`, baut `release.yml` iPhone und Windows zur Prüfung, dann den Mac, und veröffentlicht alles im selben Release. iPhone-Updates kommen über TestFlight, sobald die Apple-Secrets gesetzt sind; Android ist pausiert (Repo-Variable `LUMEN_ANDROID`).

Der Wächterdienst lädt `latest.json` (Windows: `latest-win.json`) aus dem neuesten Release, prüft die Ed25519-Signatur und die SHA-256-Prüfsummen und installiert erst dann. Der private Signaturschlüssel liegt nie in diesem Repository.

## Bauen

```
cd mac-app
npm install
node build/build.mjs
node build/pack.mjs
```

Windows (auf einem Windows-PC, mit [NSIS](https://nsis.sourceforge.io)):

```
cd mac-app
npm install
node build/build.mjs
node build/pack-win.mjs
makensis /DQUELLE=out\Lumen-win32-x64 /DVERSION=<version> /DAUSGABE=Lumen-Windows-Setup.exe build\windows\lumen.nsi
```

## Lizenz

© 2026 Lumen App, alle Rechte vorbehalten. Der Code ist öffentlich lesbar, darf aber ohne schriftliche Erlaubnis nicht kopiert, verändert, weitergegeben oder für andere Produkte verwendet werden. Die App selbst ist kostenlos und darf privat genutzt werden. Versionen bis 2.41.1 bleiben unter der MIT-Lizenz. Teile anderer Urheber behalten ihre eigenen Lizenzen. Einzelheiten: [LICENSE](LICENSE).
