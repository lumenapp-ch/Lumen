// Fehlerseite im Tab: zeigt, warum eine Seite nicht lädt, und bietet «Nochmals versuchen» an.
// main.js lädt sie mit #{"art","code","url"}; die Adresse oben bleibt die der Seite.
(function () {
  'use strict';
  const T = window.t || (s => s);
  let d = {};
  try { d = JSON.parse(decodeURIComponent(location.hash.slice(1))) || {}; } catch {}
  const url = /^https?:\/\//i.test(String(d.url || '')) ? String(d.url) : '';
  let art = String(d.art || 'andere');
  if (!navigator.onLine && art !== 'zertifikat' && art !== 'absturz') art = 'offline';
  let host = ''; try { host = new URL(url).hostname; } catch {}
  const $ = id => document.getElementById(id);
  const TEXTE = {
    offline: ['Keine Verbindung zum Internet', 'Dieser Computer ist gerade nicht mit dem Internet verbunden. Sobald die Verbindung wieder da ist, lädt Lumen die Seite von selbst.',
      ['WLAN oder Netzwerkkabel prüfen', 'Router kurz aus- und wieder einschalten', 'Im Hotel oder Zug: zuerst die WLAN-Anmeldeseite öffnen']],
    adresse: ['Diese Adresse gibt es nicht', 'Lumen findet keine Webseite unter dieser Adresse. Vielleicht ist sie falsch geschrieben, oder die Seite gibt es nicht mehr.',
      ['Adresse oben auf Tippfehler prüfen', 'Den Namen der Seite stattdessen suchen']],
    verbindung: ['Die Seite antwortet nicht', 'Die Seite ist gerade nicht erreichbar. Oft ist sie nur kurz überlastet oder wird gewartet.',
      ['In ein paar Minuten nochmals versuchen', 'Prüfen, ob andere Seiten laden']],
    zertifikat: ['Die Verbindung ist nicht sicher', 'Lumen öffnet diese Seite nicht, weil ihre Sicherheitsbescheinigung nicht stimmt. Das kann ein Fehler der Seite sein oder ein Netz, das mitlesen will.',
      ['Im Hotel, Zug oder Café: zuerst die WLAN-Anmeldeseite öffnen', 'Datum und Uhrzeit des Computers prüfen', 'Keine Passwörter oder Kartendaten auf dieser Seite eingeben']],
    absturz: ['Diese Seite ist abgestürzt', 'Etwas auf der Seite hat nicht mehr funktioniert. Deine anderen Tabs sind nicht betroffen.',
      ['Seite neu laden', 'Wenn es immer wieder passiert: weniger Tabs offen lassen']],
    speicher: ['Zu wenig Arbeitsspeicher für diese Seite', 'Die Seite brauchte mehr Speicher, als frei war. Deine anderen Tabs sind nicht betroffen.',
      ['Ein paar Tabs schliessen', 'Seite neu laden']],
    andere: ['Diese Seite konnte nicht geladen werden', 'Beim Laden ist ein Fehler passiert.', ['Nochmals versuchen', 'Später wiederkommen']]
  };
  const [titel, text, tipps] = TEXTE[art] || TEXTE.andere;
  document.title = T(titel);
  $('titel').textContent = T(titel);
  $('text').textContent = T(text);
  for (const x of tipps) { const li = document.createElement('li'); li.textContent = T(x); $('tipps').appendChild(li); }
  $('adr').textContent = host || url;
  if (d.code) $('code').textContent = T('Fehlercode') + ' ' + d.code + (d.text ? ' · ' + String(d.text).slice(0, 60) : '');
  if (art === 'offline' || art === 'zertifikat') $('wlan').classList.remove('hidden');
  if (art === 'zertifikat') $('nochmal').classList.add('sec');
  const laden = () => { if (url) location.replace(url); };
  $('nochmal').addEventListener('click', laden);
  // Hotel-/Zug-WLAN: diese Seite ist absichtlich ohne https, damit das Netz seine Anmeldung zeigen kann
  $('wlan').addEventListener('click', () => location.assign('http://captive.apple.com/'));
  if (art === 'offline') window.addEventListener('online', () => setTimeout(laden, 800));
  if (!url) $('nochmal').classList.add('hidden');
  $('nochmal').focus();
})();
