// Lumen-Texte unter Windows: Die Texte sind für den Mac geschrieben. Hier entsteht aus dem Wörterbuch einer Sprache die
// Fassung für Windows (PC statt Mac, Windows-Einstellungen statt Systemeinstellungen, Windows Hello statt Touch ID …).
// Geändert werden nur Lumens eigene Texte, nie Inhalte der Person (Notizen, Titel von Webseiten).
// Ganze Sätze, die unter Windows anders lauten, stehen in texte.json (deutscher Text → { de, en, fr, it }).
// Tastenzeichen (⌘ ⌥ ⇧) ersetzt ui/ui-preload.js.
'use strict';
const fs = require('fs');
const path = require('path');

// Diese Texte nennen beide Systeme oder beschreiben etwas auf einem Apple-Gerät: unverändert lassen
const LASSEN = /Windows|iPhone|iPad|Mac oder PC|Apple-Chip|Apple Passwörter|App «Passwörter»|Apple «Passwörter»|MacBook|nur auf dem Mac |nur auf dem Mac\.|nur am Mac\./;

const REGELN = {
  de: [
    [/\bmit dem Schlüsselbund deines Macs/g, 'mit der Datenverschlüsselung von Windows'], [/\bIm Schlüsselbund verschlüsselt/g, 'Verschlüsselt gespeichert'], [/\bverschlüsselt im Schlüsselbund\b/g, 'verschlüsselt'],
    [/\bMac-(Konto|Benutzerkonto|Passwort)/g, 'Windows-$1'],
    [/\bSystemeinstellungen\b/g, 'Windows-Einstellungen'], [/\bDatenschutz (→|›) Ortungsdienste\b/g, 'Datenschutz und Sicherheit $1 Standort'],
    [/\bDatenschutz & Sicherheit › Mikrofon › Lumen\b/g, 'Datenschutz und Sicherheit › Mikrofon'],
    [/\bim Finder\b/g, 'im Explorer'], [/\bIm Finder\b/g, 'Im Explorer'], [/\bDock-Symbol\b/g, 'Taskleisten-Symbol'], [/\bIm Dock\b/g, 'In der Taskleiste'], [/\bDock\b/g, 'Taskleiste'],
    [/\bTrackpad\b/g, 'Touchpad'], [/\bTouch ID\b/g, 'Windows Hello'], [/\bdeinem Finger\b/g, 'Windows Hello'],
    [/Deinen Fingerabdruck sieht Lumen nie, er bleibt im Mac\b/g, 'Gesicht, Finger und PIN sieht Lumen nie, sie bleiben bei Windows']
  ],
  en: [
    [/\bwith your Mac’s keychain\b/g, 'with Windows data encryption'], [/\b([Ee])ncrypted in the keychain\b/g, '$1ncrypted'],
    [/\bMac (user account|account|password)\b/g, 'Windows $1'],
    [/\bSystem Settings\b/g, 'Windows Settings'], [/\bPrivacy (→|›) Location Services\b/g, 'Privacy & security $1 Location'],
    [/\bPrivacy & Security › Microphone › Lumen\b/g, 'Privacy & security › Microphone'],
    [/\b([Ii])n (?:the )?Finder\b/g, '$1n File Explorer'], [/\bDock\b/g, 'taskbar'],
    [/\btrackpad\b/g, 'touchpad'], [/\bTrackpad\b/g, 'Touchpad'], [/\bTouch ID\b/g, 'Windows Hello'], [/\b(with|at) your finger\b/g, '$1 Windows Hello'],
    [/Lumen never sees your fingerprint; it stays in the Mac\b/g, 'Lumen never sees your face, finger or PIN; they stay with Windows']
  ],
  fr: [
    [/\bavec le trousseau de ton Mac\b/g, 'avec le chiffrement de Windows'], [/\b([Cc])hiffré dans le trousseau\b/g, '$1hiffré'],
    [/\bcompte utilisateur Mac\b/g, 'compte utilisateur Windows'], [/\bcompte Mac\b/g, 'compte Windows'], [/\bmot de passe Mac\b/g, 'mot de passe Windows'],
    [/\bles Réglages Système\b/g, 'les paramètres Windows'], [/\bRéglages Système\b/g, 'Paramètres Windows'], [/\bConfidentialité (→|›) Service de localisation\b/g, 'Confidentialité et sécurité $1 Localisation'],
    [/\bConfidentialité et sécurité › Microphone › Lumen\b/g, 'Confidentialité et sécurité › Microphone'],
    [/\bdans le Finder\b/g, 'dans l’Explorateur'], [/\bDans le Finder\b/g, 'Dans l’Explorateur'], [/\bdans le Dock\b/g, 'dans la barre des tâches'], [/\bdu Dock\b/g, 'de la barre des tâches'], [/\bDock\b/g, 'barre des tâches'],
    [/\btrackpad\b/g, 'pavé tactile'], [/\bTrackpad\b/g, 'Pavé tactile'], [/\bTouch ID\b/g, 'Windows Hello'], [/\bton doigt\b/g, 'Windows Hello'],
    [/Lumen ne voit jamais ton empreinte, elle reste dans le Mac\b/g, 'Lumen ne voit jamais ton visage, ton doigt ni ton code PIN, ils restent dans Windows'],
    [/\bdossier Applications\b/g, 'dossier Programmes'], [/\bque macOS\b/g, 'que Windows'], [/\bde macOS\b/g, 'de Windows']
  ],
  it: [
    [/\bcon il portachiavi del tuo Mac\b/g, 'con la cifratura di Windows'], [/\b([Cc])ifrato nel portachiavi\b/g, '$1ifrato'],
    [/\baccount utente Mac\b/g, 'account utente Windows'], [/\baccount Mac\b/g, 'account Windows'], [/\bpassword Mac\b/g, 'password Windows'],
    [/\b(nelle|le) Impostazioni di [Ss]istema\b/g, '$1 impostazioni di Windows'], [/\bImpostazioni di [Ss]istema\b/g, 'Impostazioni di Windows'], [/\bPrivacy (→|›) Localizzazione\b/g, 'Privacy e sicurezza $1 Posizione'],
    [/\bPrivacy e sicurezza › Microfono › Lumen\b/g, 'Privacy e sicurezza › Microfono'],
    [/\bnel Finder\b/g, 'in Esplora file'], [/\bNel Finder\b/g, 'In Esplora file'], [/\bnel Dock\b/g, 'nella barra delle applicazioni'], [/\bdel Dock\b/g, 'della barra delle applicazioni'], [/\bDock\b/g, 'barra delle applicazioni'],
    [/\btrackpad\b/g, 'touchpad'], [/\bTrackpad\b/g, 'Touchpad'], [/\bTouch ID\b/g, 'Windows Hello'], [/\bcon il tuo dito\b/g, 'con Windows Hello'], [/\bil tuo dito\b/g, 'Windows Hello'],
    [/Lumen non vede mai la tua impronta, resta nel Mac\b/g, 'Lumen non vede mai il tuo viso, il tuo dito o il tuo PIN, restano in Windows'],
    [/\bcartella Applicazioni\b/g, 'cartella Programmi']
  ]
};
const ALLE = [[/\bmacOS\b/g, 'Windows'], [/\bMacs\b/g, 'PCs'], [/\bMac\b/g, 'PC']];
// Mehrzahl: auf Deutsch und Englisch «PCs», auf Französisch und Italienisch ohne s
const wort = (s, l) => { for (const [re, z] of [...(REGELN[l] || REGELN.de), ...ALLE]) s = s.replace(re, z); return l === 'fr' || l === 'it' ? s.replace(/\bPCs\b/g, 'PC') : s; };

let saetze = null;
const laden = () => { if (!saetze) { try { saetze = JSON.parse(fs.readFileSync(path.join(__dirname, 'texte.json'), 'utf8')); } catch { saetze = {}; } } return saetze; };

// T: Wörterbuch der Sprache (deutscher Text → Übersetzung; Deutsch leer), alle: sämtliche deutschen Texte
function anpassen(T, l, alle = Object.keys(T)) {
  const S = laden(), aus = { ...T };
  for (const k of alle) {
    if (typeof T[k] !== 'string' && l !== 'de') continue;
    if (S[k] && S[k][l]) { aus[k] = S[k][l]; continue; }
    if (LASSEN.test(k)) continue;
    const vor = l === 'de' ? k : T[k], nach = wort(vor, l);
    if (nach !== vor) aus[k] = nach;
  }
  // Text steht in dieser Sprache nicht im Wörterbuch, weil er gleich lautet wie auf Deutsch
  for (const k in S) if (S[k][l] && aus[k] === undefined) aus[k] = S[k][l];
  return aus;
}
module.exports = { anpassen, wort, LASSEN };
