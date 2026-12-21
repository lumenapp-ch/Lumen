// Kleines Anmeldefenster für Router und Firmenseiten (HTTP-Anmeldung). Lumen speichert nichts davon.
(function () {
  'use strict';
  const T = window.t || (s => s);
  let d = {}; try { d = JSON.parse(decodeURIComponent(location.hash.slice(1))) || {}; } catch {}
  const $ = id => document.getElementById(id);
  $('wer').textContent = T('{0} verlangt einen Benutzernamen und ein Passwort.').replace('{0}', String(d.host || '')) + (d.realm ? ' «' + d.realm + '»' : '');
  if (d.http) $('warn').classList.remove('hidden');
  // Geschütztes PDF beim Herunterladen: nur das Passwort, damit Lumen es öffnen und prüfen kann (20.12.)
  if (d.pdf) {
    $('titel').textContent = T('Geschütztes PDF');
    $('wer').textContent = T('«{0}» ist mit einem Passwort geschützt. Gib es ein, damit Lumen das PDF prüfen und speichern kann.').replace('{0}', String(d.name || ''))
      + (d.falsch ? ' ' + T('Das Passwort stimmte nicht.') : '');
    $('name').remove(); $('namel').remove(); $('ok').textContent = T('Prüfen');
  }
  const senden = x => window.lumen && window.lumen.ui('httpAnmelden', { id: d.id, ...x });
  $('f').addEventListener('submit', ev => { ev.preventDefault(); senden({ name: $('name') ? $('name').value : '', passwort: $('pw').value }); });
  $('ab').addEventListener('click', () => senden({ abbrechen: true }));
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') senden({ abbrechen: true }); });
  ($('name') || $('pw')).focus();
})();
