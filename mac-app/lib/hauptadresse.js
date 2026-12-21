// Hauptadresse einer Webseite (accounts.google.com → google.com), für den Passwortspeicher.
// Dieselbe Datei läuft am iPhone in JavaScriptCore (Werkzeuge/mac-seiten-uebernehmen.py), damit beide Geräte gleich entscheiden.
const GETEILT = new Set(['github.io', 'gitlab.io', 'blogspot.com', 'wordpress.com', 'netlify.app', 'vercel.app', 'pages.dev', 'workers.dev', 'herokuapp.com',
  'web.app', 'firebaseapp.com', 'appspot.com', 'azurewebsites.net', 'cloudfront.net', 'amazonaws.com', 'glitch.me', 'repl.co', 'onrender.com',
  'fly.dev', 'surge.sh', 'neocities.org', 'wixsite.com', 'weebly.com', 'jimdofree.com', 'tumblr.com', 'substack.com', 'ngrok.io', 'ngrok-free.app',
  // Firmen-Adressen je Kunde (nicht in der Public Suffix List): jede Firma ist eine eigene Seite
  'sharepoint.com', 'atlassian.net', 'zendesk.com', 'freshdesk.com', 'service-now.com', 'okta.com', 'onelogin.com', 'auth0.com']);
// Seit 21.12. zuerst nach der offiziellen Public Suffix List (inkl. geteilter Adressen wie sharepoint.com, atlassian.net,
// myshopify.com, translate.goog): jede Kunden-Adresse dort gilt als eigene Seite. Die Liste unten bleibt als Rückfall.
let psl = null; try { psl = require('./psl-bundle'); } catch {}
function baseDomain(host) {
  host = String(host || '').toLowerCase().replace(/^www\./, '');
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || !host.includes('.')) return host;
  { const p = host.split('.'); if (p.length > 2 && GETEILT.has(p.slice(-2).join('.'))) return p.slice(-3).join('.'); }
  if (psl) { try { const d = psl.registrierbar(host); if (d) return d; } catch {} }
  const p = host.split('.');
  const two = p.slice(-2).join('.');
  // Gemeinsame Adressen, unter denen jeder eigene Seiten anlegen kann: jede Unterseite gilt als eigene Seite
  if (p.length > 2 && GETEILT.has(two)) return p.slice(-3).join('.');
  // co.uk, com.au, admin.ch bleiben einfach: bei kurzen Endungen drei Teile nehmen
  if (p.length > 2 && p[p.length - 1].length === 2 && ['co', 'com', 'org', 'net', 'ac', 'gov', 'edu'].includes(p[p.length - 2])) return p.slice(-3).join('.');
  return two;
}
module.exports = { baseDomain };
