// Einladung, zu der in Safari schon «Ja, gern» gesagt wurde (#v=…&ja=1, app.js fern): Manifest ohne start_url nehmen, dann öffnet
// der Home-Bildschirm genau diese Adresse. Läuft vor dem Laden des Manifests, darum eine eigene kleine Datei im Kopf der Seite.
'use strict';
if (/^#v=[\w-]+&ja=1/.test(location.hash)) document.querySelector('link[rel=manifest]').href = 'einladung.webmanifest';
