// Lumen-Texte unter Android: Die Texte sind für den Mac geschrieben. Hier entsteht aus dem Wörterbuch einer Sprache die
// Fassung fürs Handy («Handy» statt «Mac», «Gesicht oder Finger» statt «Touch ID» …), wie lib/win/texte.js für Windows.
// Geändert werden nur Lumens eigene Texte, nie Inhalte der Person.
// Ganze Sätze, die auf dem Handy anders lauten, stehen in texte.json (deutscher Text → { de, en, fr, it }).
'use strict';
const fs = require('fs');
const path = require('path');

// Diese Texte nennen mehrere Geräte oder beschreiben etwas auf einem Apple-Gerät oder PC: unverändert lassen
const LASSEN = /Windows|iPhone|iPad|Mac oder PC|Apple-Chip|Apple Passwörter|App «Passwörter»|Apple «Passwörter»|MacBook|nur auf dem Mac |nur auf dem Mac\.|nur am Mac\./;

const REGELN = {
  de: [
    [/\bSchlüsselbund-Speicher\b/g, 'Schlüsselspeicher'], [/\bmit dem Schlüsselbund (deines|dieses) Macs/g, 'mit dem Schlüsselspeicher $1 Handys'], [/\bim Schlüsselbund\b/g, 'im Schlüsselspeicher'], [/\bIm Schlüsselbund\b/g, 'Im Schlüsselspeicher'],
    [/\bMac-(Konto|Benutzerkonto|Passwort)/g, 'Handy-$1'],
    // Fälle mit «dem» und Genitiv zuerst, sie ändern sich nicht (dem neuen Mac → dem neuen Handy)
    [/\b(dem|am|im|vom|zum|beim|einem|deinem|meinem|diesem|anderem|auf dem|des|eines|deines|dieses) (neuen|anderen|alten|eigenen|gleichen) Mac(s?)\b/gi, '$1 $2 Handy$3'], [/\bdes Mac\b/g, 'des Handys'],
    // der Mac → das Handy: Artikel anpassen
    [/\bden Mac\b/g, 'das Handy'], [/\bDen Mac\b/g, 'Das Handy'], [/\bder Mac\b/g, 'das Handy'], [/\bDer Mac\b/g, 'Das Handy'],
    [/\b([DdMmSs])einen Mac\b/g, '$1ein Handy'], [/\b([Ee])inen Mac\b/g, '$1in Handy'], [/\b([Dd])iese[rn] Mac\b/g, '$1ieses Handy'], [/\bjede[rn] Mac\b/g, 'jedes Handy'],
    [/\b(neue|andere|alte)[rn] Mac\b/g, '$1s Handy'],
    [/\bSystemeinstellungen\b/g, 'Android-Einstellungen'], [/\bim Finder\b/g, 'in den Dateien'], [/\bIm Finder\b/g, 'In den Dateien'],
    [/\b(kein|noch kein|gerade kein) Touch ID\b/g, '$1e Gesichts- oder Fingererkennung'], [/\bMit Touch ID oder\b/g, 'Mit Gesicht, Finger oder'], [/\bmit Touch ID oder\b/g, 'mit Gesicht, Finger oder'], [/\bTouch ID\b/g, 'Gesicht oder Finger'], [/\bTrackpad\b/g, 'Bildschirm'], [/\bMacs\b/g, 'Handys'], [/\bMac\b/g, 'Handy']
  ],
  en: [
    [/\bwith your Mac’s keychain\b/g, 'with your phone’s key store'], [/\bin the keychain\b/g, 'in the key store'],
    [/\bSystem Settings\b/g, 'Android settings'], [/\b([Ii])n (?:the )?Finder\b/g, '$1n Files'],
    [/\bTouch ID\b/g, 'face or fingerprint'], [/\btrackpad\b/g, 'screen'], [/\bTrackpad\b/g, 'Screen'], [/\bMacs\b/g, 'phones'], [/\bMac\b/g, 'phone']
  ],
  fr: [
    [/\bavec le trousseau de ton Mac\b/g, 'avec le coffre de clés de ton téléphone'], [/\bdans le trousseau\b/g, 'dans le coffre de clés'],
    [/\bles Réglages Système\b/g, 'les paramètres Android'], [/\bRéglages Système\b/g, 'Paramètres Android'], [/\bdans le Finder\b/g, 'dans les fichiers'], [/\bDans le Finder\b/g, 'Dans les fichiers'],
    [/\bTouch ID\b/g, 'visage ou empreinte'], [/\btrackpad\b/g, 'écran'], [/\bTrackpad\b/g, 'Écran'], [/\bMacs\b/g, 'téléphones'], [/\bMac\b/g, 'téléphone']
  ],
  it: [
    [/\bcon il portachiavi del tuo Mac\b/g, 'con l’archivio chiavi del tuo telefono'], [/\bnel portachiavi\b/g, 'nell’archivio chiavi'],
    [/\b(nelle|le) Impostazioni di [Ss]istema\b/g, '$1 impostazioni di Android'], [/\bImpostazioni di [Ss]istema\b/g, 'Impostazioni di Android'], [/\bnel Finder\b/g, 'nei file'], [/\bNel Finder\b/g, 'Nei file'],
    [/\bTouch ID\b/g, 'volto o impronta'], [/\btrackpad\b/g, 'schermo'], [/\bTrackpad\b/g, 'Schermo'], [/\bMacs\b/g, 'telefoni'], [/\bMac\b/g, 'telefono']
  ]
};
// Auf dem Handy gibt es weder Maus noch Tastenkürzel: «(⌘K)» fällt weg, aus «klicken» wird «tippen»
const TASTEN = /\s*\((?:Mac )?[⌘⌥⌃⇧]+\s?[^\s)]{0,3}\)/g;
const TIPPEN = {
  de: [[/\bRechtsklick\b/g, 'langes Drücken'], [/(^|[.!?] )langes Drücken\b/g, '$1Langes Drücken'], [/\bklicke mit der rechten Maustaste\b/g, 'drücke lange darauf'], [/\bDoppelklick\b/g, 'Doppeltippen'],
    [/\bmit einem Klick\b/g, 'mit einem Tipp'], [/\b([Aa]n|)([Kk])lick(e|st|en|t|)\b/g, (m, an, k, e) => an + (k === 'K' ? 'T' : 't') + 'ipp' + e], [/\bangeklickt\b/g, 'angetippt'], [/\bgeklickt\b/g, 'getippt']],
  en: [[/\b([Rr])ight-click(ing)?\b/g, (m, r, i) => (r === 'R' ? 'L' : 'l') + 'ong-press' + (i || '')], [/\b([Dd])ouble-click\b/g, '$1ouble-tap'], [/\b([Cc])lick(ing|ed|s|)\b/g, (m, c, e) => (c === 'C' ? 'T' : 't') + 'ap' + (/^[ie]/.test(e) ? 'p' : '') + e]],
  fr: [[/\b(un |)clic droit\b/g, '$1appui long'], [/\bClic droit\b/g, 'Appui long'], [/\bDouble-clic\b/g, 'Double appui'], [/\b(en un|d’un) clic\b/g, '$1 geste'],
    [/\b([Cc])liqu(es|er|ez|e)\b/g, (m, c, e) => (c === 'C' ? 'A' : 'a') + 'ppu' + { es: 'ies', er: 'yer', ez: 'yez', e: 'ie' }[e]], [/\bn'appu/g, 'n’appu'], [/\bne appu/g, 'n’appu'], [/\bque appu/g, 'qu’appu']],
  it: [[/\bclic destro\b/g, 'pressione lunga'], [/\bClic destro\b/g, 'Pressione lunga'], [/\bcon un clic\b/g, 'con un tocco'], [/\bDoppio clic\b/g, 'Doppio tocco'], [/\b([Ff])ai clic\b/g, (m, f) => (f === 'F' ? 'P' : 'p') + 'remi'],
    [/\b([Cc])licc(are|hi|a)\b/g, (m, c, e) => (c === 'C' ? 'P' : 'p') + (e === 'are' ? 'remere' : 'remi')]]
};
const wort = (s, l) => { for (const [re, z] of [[TASTEN, ''], [/\bmacOS\b/g, 'Android'], ...(TIPPEN[l] || []), ...(REGELN[l] || REGELN.de)]) s = s.replace(re, z); return s; };


// Fehlt eine Berechtigung, nennt der Mac den Weg durch seine Systemeinstellungen. Auf Android ist er immer gleich.
const RECHT = [[/Ortungsdienste/, 0], [/Kamera/, 1], [/Mikrofon/, 2]];
const BERECHTIGUNG = {
  de: ['Lumen darf deinen Standort nicht sehen.', 'Lumen darf die Kamera nicht benutzen.', 'Lumen darf das Mikrofon nicht benutzen.', 'Erlaube es in den Android-Einstellungen › Apps › Lumen › Berechtigungen.'],
  en: ['Lumen can’t see your location.', 'Lumen can’t use the camera.', 'Lumen can’t use the microphone.', 'Allow it in the Android settings › Apps › Lumen › Permissions.'],
  fr: ['Lumen ne peut pas voir ta position.', 'Lumen ne peut pas utiliser la caméra.', 'Lumen ne peut pas utiliser le micro.', 'Autorise-le dans les paramètres Android › Applications › Lumen › Autorisations.'],
  it: ['Lumen non può vedere la tua posizione.', 'Lumen non può usare la fotocamera.', 'Lumen non può usare il microfono.', 'Consentilo nelle impostazioni di Android › App › Lumen › Autorizzazioni.']
};
function berechtigung(k, l) {
  if (k.length > 220 || !/Systemeinstellungen/.test(k) || !/Datenschutz/.test(k)) return null;
  const r = RECHT.find(([re]) => re.test(k)); if (!r) return null;
  const b = BERECHTIGUNG[l] || BERECHTIGUNG.de; return b[r[1]] + ' ' + b[3];
}

let saetze = null;
const laden = () => { if (!saetze) { try { saetze = JSON.parse(fs.readFileSync(path.join(__dirname, 'texte.json'), 'utf8')); } catch { saetze = {}; }
  // Fassung aus Google Play: ohne Löschschutz und eigene Updates lauten einige Sätze anders
  if (process.env.LUMEN_PLAY === '1') try { Object.assign(saetze, JSON.parse(fs.readFileSync(path.join(__dirname, 'texte-play.json'), 'utf8'))); } catch {} } return saetze; };

// T: Wörterbuch der Sprache (deutscher Text → Übersetzung; Deutsch leer), alle: sämtliche deutschen Texte
function anpassen(T, l, alle = Object.keys(T)) {
  const S = laden(), aus = { ...T };
  for (const k of alle) {
    if (typeof T[k] !== 'string' && l !== 'de') continue;
    if (S[k] && S[k][l]) { aus[k] = S[k][l]; continue; }
    if (LASSEN.test(k)) continue;
    const recht = berechtigung(k, l); if (recht) { aus[k] = recht; continue; }
    const vor = l === 'de' ? k : T[k], nach = wort(vor, l);
    if (nach !== vor) aus[k] = nach;
  }
  for (const k in S) if (S[k][l] && aus[k] === undefined) aus[k] = S[k][l];
  return aus;
}
module.exports = { anpassen, wort, LASSEN };
