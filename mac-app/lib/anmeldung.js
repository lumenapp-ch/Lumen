// Anmelden, Konto erstellen und Freigaben (OAuth) bei Google, Apple/iCloud, Microsoft und Mail-Diensten.
// Diese Seiten zeigen nur Formulare, keine Inhalte. Der Werbeblocker und das Cookie-Ablehnen lassen sie darum
// in Ruhe (ihre Listen blenden dort sonst Teile aus oder sperren Prüfskripte, und Google lehnt dann
// «Konto erstellen» ab, 20.12.). Adressfilter, Suchfilter, Zeiten und Bildprüfung gelten weiterhin.
// Wird im Hauptprozess (main.js, werbeblocker.js) und im Seiten-Preload (gebündelt) gebraucht: nur reines JavaScript.

// Genau diese Rechnernamen (keine ganzen Domains wie google.com oder apple.com)
const HOSTS = new Set([
  // Google
  'accounts.google.com', 'accounts.youtube.com', 'myaccount.google.com', 'gds.google.com', 'signin.google.com',
  // Apple / iCloud
  'appleid.apple.com', 'account.apple.com', 'idmsa.apple.com', 'iforgot.apple.com', 'signin.apple.com', 'setup.icloud.com',
  // Microsoft (Outlook, Hotmail, Microsoft 365)
  'login.microsoftonline.com', 'login.microsoft.com', 'login.live.com', 'signup.live.com', 'account.live.com',
  'account.microsoft.com', 'mysignins.microsoft.com', 'login.windows.net', 'device.login.microsoftonline.com',
  // Weitere Mail-Dienste
  'login.yahoo.com', 'api.login.yahoo.com', 'login.aol.com',
  'auth.gmx.net', 'auth.gmx.ch', 'auth.gmx.de', 'auth.gmx.at', 'auth.gmx.com', 'auth.web.de', 'signup.gmx.net', 'signup.web.de',
  'login.swisscom.ch', 'account.proton.me', 'account.protonmail.com', 'app.fastmail.com', 'id.zoho.com', 'accounts.zoho.com', 'accounts.zoho.eu'
]);
// Google hat Anmeldeseiten unter Länder-Endungen (accounts.google.ch, accounts.google.de …)
const GOOGLE_LAND = /^accounts\.google\.[a-z]{2,3}(\.[a-z]{2})?$/;

function host(url) {
  try { const u = new URL(String(url || '')); return u.protocol === 'https:' && !u.username && !u.password ? u.hostname.toLowerCase() : ''; } catch { return ''; }
}
function anmeldeSeite(url) {
  const h = host(url);
  return !!h && (HOSTS.has(h) || GOOGLE_LAND.test(h));
}

// Google-Anmeldung: Google lehnt Chromium-Browser ohne «Google Chrome»-Kennung als «unter Umständen nicht sicher» ab
// (auch Lumen 2.10, 20.12.). Firefox lässt Google zu. Auf den Anmeldeseiten von Google meldet sich Lumen darum
// als Firefox, ohne die Chromium-Hinweise (Sec-CH-UA). Nur dort, sonst bleibt es bei der Chrome-Kennung.
const GOOGLE_ANMELDUNG = /^accounts\.google\.[a-z]{2,3}(\.[a-z]{2})?$/;
function googleAnmeldung(url) { const h = host(url); return !!h && GOOGLE_ANMELDUNG.test(h); }
// Aktuelle Firefox-Version ungefähr mitzählen (alle 4 Wochen eine neue; 146 am 9.12.2025)
function firefoxVersion(jetzt = Date.now()) { return Math.max(146, 146 + Math.floor((jetzt - Date.UTC(2025, 11, 9)) / (28 * 864e5))); }
function firefoxUA(plattform = process.platform, jetzt) {
  const v = firefoxVersion(jetzt) + '.0';
  const os = plattform === 'win32' ? 'Windows NT 10.0; Win64; x64' : plattform === 'darwin' ? 'Macintosh; Intel Mac OS X 10.15' : plattform === 'android' ? 'Android 14; Mobile' : 'X11; Linux x86_64';
  return `Mozilla/5.0 (${os}; rv:${v}) Gecko/20100101 Firefox/${v}`;
}
// Kopfzeilen einer Anfrage an die Google-Anmeldung anpassen (für onBeforeSendHeaders); gibt true zurück, wenn geändert
function googleKopf(url, kopf, plattform) {
  if (!googleAnmeldung(url) || !kopf) return false;
  for (const k of Object.keys(kopf)) if (/^(user-agent|sec-ch-ua.*)$/i.test(k)) delete kopf[k];
  kopf['User-Agent'] = firefoxUA(plattform);
  return true;
}

// Rückweg in eine App nach dem Anmelden (z. B. claude://, msauth.…://, com.googleusercontent.apps.…:/).
// Andere Browser und Systemteile bleiben zu: sonst liesse sich der Lumen-Schutz über einen Link umgehen.
const ZU = new Set(('http https lumen file ftp ftps sftp smb afp nfs cifs vnc ssh telnet rdp javascript vbscript data blob about chrome ' +
  'chrome-extension chrome-search chrome-untrusted devtools view-source filesystem jar res mk its hcp intent ' +
  'x-safari-http x-safari-https safari com-apple-safari googlechrome googlechromes chrome-http chrome-https firefox firefox-focus ' +
  'fennec focus microsoft-edge microsoft-edge-http microsoft-edge-https msedge opera opera-http opera-https operagx opera-gx brave ' +
  'vivaldi duckduckgo ddgquickhaptic arc orion tor onionbrowser yandexbrowser ucbrowser puffin dolphin kiwi samsunginternet sbrowser ' +
  'x-web-search itms-services applescript shortcuts workflow x-apple-systempreferences x-apple.systempreferences x-apple-helpbasic help x-man-page prefs app-prefs app-settings ' +
  'search-ms search itms itmss itms-apps itms-appss macappstore macappstores ' +
  // Apps, die Lumen sonst sperren oder prüfen würde (Video, Musik, soziale Medien)
  'youtube vnd.youtube instagram tiktok snssdk1233 snssdk1128 twitter fb spotify netflix nflx').split(' '));
function appLinkOk(url) {
  const m = /^([a-z][a-z0-9+.-]{1,63}):/i.exec(String(url || ''));
  if (!m || String(url).length > 4000) return false;
  const sch = m[1].toLowerCase();
  if (ZU.has(sch) || /^(x-)?(safari|chrome|firefox|edge|opera|brave|vivaldi)/.test(sch) || /^ms-/.test(sch)) return false; // ms-…: Windows-Systemteile
  return true;
}

// Rückwege nach einer Anmeldung: dürfen ohne Rückfrage öffnen (die Anmeldeseite leitet nach dem Klick auf «Erlauben»
// selbst weiter, oft erst nach ein paar Sekunden). Alles andere fragt Lumen zuerst (main.js appLinkOeffnen).
const DIREKT = /^(claude|claude-dev|msauth(\.[a-z0-9.-]+)?|com\.googleusercontent\.apps\.[a-z0-9.-]+|com\.anthropic\.[a-z0-9.-]+):/i;
function appLinkDirekt(url) { return appLinkOk(url) && DIREKT.test(String(url || '')); }

module.exports = { anmeldeSeite, appLinkOk, appLinkDirekt, googleAnmeldung, googleKopf, firefoxUA, firefoxVersion, HOSTS };
