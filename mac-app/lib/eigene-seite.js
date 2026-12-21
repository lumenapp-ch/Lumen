// Die eigene Lumen-Website (mit Begleiter unter /begleiter/) gilt im Lumen-Browser als vertrauenswürdig:
// keine Bild-, Video- und Textprüfung, kein Unschärfe-Schleier, der Film läuft ungestört.
// Nur genau diese Adresse: https://lumenapp-ch.github.io/Lumen/… – nicht github.io allgemein, nicht andere Seiten der Organisation.
// Links von dort auf fremde Seiten werden wie immer geprüft (die Regel gilt pro Seite, nicht pro Herkunft).
const HOST = 'lumenapp-ch.github.io';
const PFAD = /^\/lumen(\/|$)/i; // GitHub Pages: Projektpfad ohne Rücksicht auf Gross-/Kleinschreibung

function eigeneSeite(url) {
  let u;
  try { u = new URL(String(url || '')); } catch { return false; }
  return u.protocol === 'https:' && u.hostname.toLowerCase() === HOST && !u.port && !u.username && !u.password && PFAD.test(u.pathname);
}

module.exports = { eigeneSeite, HOST };
