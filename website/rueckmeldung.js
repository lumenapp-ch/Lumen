// Rückmeldeformular der Website: sendet erst beim Klick auf «Senden», über den Formular-Dienst Web3Forms
// (gleicher öffentlicher Schlüssel wie in der App, mac-app/main.js RUECKMELDUNG_SCHLUESSEL). Keine Cookies, nichts vorher.
(function () {
  var f = document.getElementById('rm'); if (!f) return;
  var T = f.dataset, ok = document.getElementById('rmOk'), knopf = f.querySelector('button[type=submit]');
  var ART = { fehler: 'Fehler', idee: 'Idee', lob: 'Danke' };
  // «Danke sagen»: fragt, ob die Worte auf der Website stehen dürfen. Vorgewählt ist Nein.
  var ZEIGEN = { nein: 'nein', ohne: 'ja, ohne Namen', mit: 'ja, mit Vornamen: ' }, zeig = document.getElementById('rmZeig');
  function wahl(n) { return (f.querySelector('input[name=' + n + ']:checked') || {}).value; }
  function stand() {
    var a = wahl('art') || 'fehler';
    f.text.placeholder = T['ph' + a[0].toUpperCase() + a.slice(1)] || '';
    zeig.hidden = a !== 'lob'; f.vorname.hidden = wahl('zeigen') !== 'mit';
  }
  f.querySelectorAll('input[type=radio]').forEach(function (r) { r.addEventListener('change', stand); });
  if (location.hash === '#lob') f.querySelector('input[value=lob]').checked = true;
  stand();
  function meld(t, gut) { ok.textContent = t; ok.className = 'rmok' + (gut ? '' : ' err'); }
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = f.text.value.trim(), mail = f.email.value.trim(), art = wahl('art') || 'fehler', zeigen = wahl('zeigen') || 'nein', vorname = f.vorname.value.trim();
    if (text.length < 3) { meld(T.kurz, false); f.text.focus(); return; }
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { meld(T.mailFalsch, false); f.email.focus(); return; }
    if (art === 'lob' && zeigen === 'mit' && !vorname) { meld(T.nameFehlt, false); f.vorname.focus(); return; }
    if (!f.ja.checked) { meld(T.ja, false); f.ja.focus(); return; }
    if (f.botcheck.checked) return;
    var geraet = f.geraet.value;
    var nachricht = text.slice(0, 6000) + '\n\n---\nWebsite (' + document.documentElement.lang + ')' + (geraet ? ' · ' + geraet : '')
      + (art === 'lob' ? '\nAuf der Website zeigen: ' + ZEIGEN[zeigen] + (zeigen === 'mit' ? vorname : '') : '');
    var daten = { access_key: 'c7b02241-4b90-4a6a-b662-910b9a53db4c', subject: 'Lumen: ' + ART[art] + ' (Website)', from_name: 'Lumen Website', message: nachricht, botcheck: '' };
    if (mail) daten.email = mail;
    knopf.disabled = true; meld(T.sendet, true);
    fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(daten) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && j.success !== false; }); })
      .catch(function () { return false; })
      .then(function (gut) {
        knopf.disabled = false;
        if (gut) { f.reset(); stand(); f.hidden = true; var d = document.getElementById('rmDanke'); d.hidden = false; d.focus(); }
        else meld(T.fehler, false);
      });
  });
  document.getElementById('rmNochmal').addEventListener('click', function () { document.getElementById('rmDanke').hidden = true; f.hidden = false; meld('', true); f.text.focus(); });
})();
