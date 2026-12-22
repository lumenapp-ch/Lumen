// Rückmeldeformular der Website: sendet erst beim Klick auf «Senden», über den Formular-Dienst Web3Forms
// (gleicher öffentlicher Schlüssel wie in der App, mac-app/main.js RUECKMELDUNG_SCHLUESSEL). Keine Cookies, nichts vorher.
(function () {
  var f = document.getElementById('rm'); if (!f) return;
  var T = f.dataset, ok = document.getElementById('rmOk'), knopf = f.querySelector('button[type=submit]');
  var ART = { fehler: 'Fehler', idee: 'Idee', lob: 'Danke' };
  f.querySelectorAll('input[name=art]').forEach(function (r) {
    r.addEventListener('change', function () { f.text.placeholder = T['ph' + r.value[0].toUpperCase() + r.value.slice(1)] || ''; });
  });
  function meld(t, gut) { ok.textContent = t; ok.className = 'rmok' + (gut ? '' : ' err'); }
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = f.text.value.trim(), mail = f.email.value.trim(), art = (f.querySelector('input[name=art]:checked') || {}).value || 'fehler';
    if (text.length < 3) { meld(T.kurz, false); f.text.focus(); return; }
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { meld(T.mailFalsch, false); f.email.focus(); return; }
    if (!f.ja.checked) { meld(T.ja, false); f.ja.focus(); return; }
    if (f.botcheck.checked) return;
    var geraet = f.geraet.value;
    var nachricht = text.slice(0, 6000) + '\n\n---\nWebsite (' + document.documentElement.lang + ')' + (geraet ? ' · ' + geraet : '');
    var daten = { access_key: 'c7b02241-4b90-4a6a-b662-910b9a53db4c', subject: 'Lumen: ' + ART[art] + ' (Website)', from_name: 'Lumen Website', message: nachricht, botcheck: '' };
    if (mail) daten.email = mail;
    knopf.disabled = true; meld(T.sendet, true);
    fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(daten) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && j.success !== false; }); })
      .catch(function () { return false; })
      .then(function (gut) {
        knopf.disabled = false;
        if (gut) { f.reset(); f.hidden = true; var d = document.getElementById('rmDanke'); d.hidden = false; d.focus(); }
        else meld(T.fehler, false);
      });
  });
  document.getElementById('rmNochmal').addEventListener('click', function () { document.getElementById('rmDanke').hidden = true; f.hidden = false; meld('', true); f.text.focus(); });
})();
