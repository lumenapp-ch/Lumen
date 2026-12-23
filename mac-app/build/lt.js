// Texte, die Lumen in fremde Webseiten einblendet (Passwort-Hinweis, Profil, YouTube), in der Sprache von Lumen.
// Fragt den Hauptprozess erst beim ersten Text, und nur nach den Texten dieser Liste.
const TEXTE = ['Anmelden als {0}', 'Gespeicherte Anmeldung wählen', '(ohne Benutzername)', '🔑 Starkes Passwort vorschlagen', '🔑 Vorgeschlagen. Lumen bietet das Speichern an.',
  'Passwort in Lumen aktualisieren?', 'Passwort in Lumen speichern?', '{0}{1} · verschlüsselt', 'Aktualisieren', 'Speichern', 'Nicht jetzt', 'Nie für diese Seite',
  '🔑 Passwort sichern?', '🔑 Passwort aktualisieren?', 'Sichern', 'Verschlüsselt nur auf diesem Gerät. Nächstes Mal füllt Lumen es nach Touch ID aus.', 'Verschlüsselt nur auf diesem Gerät. Nächstes Mal füllt Lumen es mit einem Tipp aus.',
  '💳 Zahlungsangaben einfüllen', '👤 Mit meinem Profil ausfüllen', 'YouTube in Ruhe', 'Lumen zeigt hier keine Empfehlungen. Such oben gezielt nach einem Video oder öffne deine Abos.',
  'Meine Abos öffnen', 'Dieser Suchbegriff ist gesperrt',
  'In diesem Video kommen heikle Szenen vor. Darum hat Lumen es angehalten.', 'Dieses Video beginnt mit einem heiklen Bild. Darum hat Lumen es nicht gestartet.',
  'Der Titel dieses Videos ist eindeutig. Darum startet Lumen es nicht.', 'Dieser Film ist erst ab 18 freigegeben. Darum startet Lumen ihn nicht.',
  'Dieses Video ist kopiergeschützt. Lumen kann es nicht prüfen, darum bleibt es zu.', 'Lumen kann dieses Video nicht prüfen. Darum bleibt es zu.'];
let T = null;
module.exports = (s, ...werte) => {
  if (T === null) { try { T = require('electron').ipcRenderer.sendSync('lumen-inhalt-t', TEXTE) || {}; } catch { T = {}; } }
  const v = T[s] ?? s;
  return werte.length ? v.replace(/\{(\d)\}/g, (_, i) => werte[+i] ?? '') : v;
};
