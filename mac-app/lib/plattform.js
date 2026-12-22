// Pfade und Eigenheiten je Betriebssystem (macOS, Windows und Android).
// Der Mac bleibt der Massstab; unter Windows gelten die Gegenstücke:
//   /Library/Application Support/Lumen  →  C:\ProgramData\Lumen (nur Administratoren und SYSTEM dürfen schreiben)
//   /Applications/Lumen.app             →  C:\Program Files\Lumen
//   LaunchDaemon ch.lumen.waechter      →  Aufgabe «Lumen\Waechter» der Aufgabenplanung (läuft als SYSTEM)
// Unter Android trennt das System die Daten jeder App: der Ordner «schutz» neben den Lumen-Daten ist für die Person und
// andere Apps nicht erreichbar (ausser mit Root). Den Wächter bilden die Bedienungshilfe und der Geräteadministrator (android-app/).
const path = require('path');

const WIN = process.platform === 'win32';
const MAC = process.platform === 'darwin';
const ANDROID = process.platform === 'android';
const env = process.env;
// Fassung aus Google Play: Updates bringt der Play Store, und Lumen lässt sich dort wie jede App löschen (Regeln von Google)
const PLAY = ANDROID && env.LUMEN_PLAY === '1';

const SYSTEM_DIR = ANDROID ? path.join(env.LUMEN_USERDATA || '/nicht-eingerichtet', '..', 'schutz') : WIN ? path.join(env.ProgramData || 'C:\\ProgramData', 'Lumen') : '/Library/Application Support/Lumen';
const APP = WIN ? path.join(env.ProgramW6432 || env.ProgramFiles || 'C:\\Program Files', 'Lumen') : '/Applications/Lumen.app';
const HOSTS = WIN ? path.join(env.SystemRoot || 'C:\\Windows', 'System32', 'drivers', 'etc', 'hosts') : '/etc/hosts';
const RESERVE = WIN ? path.join(SYSTEM_DIR, 'reserve', 'Lumen') : path.join(SYSTEM_DIR, 'reserve', 'Lumen.app');
// Markierung, dass der Wächter-Dienst eingerichtet ist (am Mac die LaunchDaemon-Datei)
const DIENST = ANDROID ? path.join(SYSTEM_DIR, 'waechter.json') : WIN ? path.join(SYSTEM_DIR, 'waechter.cmd') : '/Library/LaunchDaemons/ch.lumen.waechter.plist';
const AUFGABE = 'Lumen\\Waechter';     // Windows: Aufgabe, die den Wächter als SYSTEM startet
const AUFGABE_OEFFNEN = 'Lumen\\Oeffnen'; // Windows: öffnet Lumen nach einem Update im Konto der angemeldeten Person

// Ordner mit dem Programmcode (package.json, main.js) innerhalb der App
const appResources = p => WIN ? path.join(p, 'resources', 'app') : path.join(p, 'Contents', 'Resources', 'app');
const appExe = p => WIN ? path.join(p, 'Lumen.exe') : path.join(p, 'Contents', 'MacOS', 'Lumen');
// Ordner der laufenden App aus dem Pfad der ausführbaren Datei
const appAusExe = exe => WIN ? path.dirname(exe) : path.resolve(exe, '..', '..', '..');
// Liegt die laufende App am geschützten Ort?
const amRichtigenOrt = appPath => ANDROID ? true : WIN ? path.resolve(appPath).toLowerCase() === APP.toLowerCase() : appPath.startsWith('/Applications/');
// Kann der Schutz (Wächter, geschützte Einstellungen) auf diesem System eingerichtet werden?
const SCHUTZ = MAC || WIN || ANDROID;
const GERAET = ANDROID ? 'Handy' : WIN ? 'PC' : 'Mac';

module.exports = { WIN, MAC, ANDROID, PLAY, SYSTEM_DIR, APP, HOSTS, RESERVE, DIENST, AUFGABE, AUFGABE_OEFFNEN, appResources, appExe, appAusExe, amRichtigenOrt, SCHUTZ, GERAET };
