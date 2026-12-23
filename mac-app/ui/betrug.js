// Warnung vor Betrugsseiten: Adresse zeigen, zurück oder trotzdem öffnen (main.js, lib/betrug.js)
const B = window.lumenBetrug.cmd;
B('info').then(i => { document.getElementById('host').textContent = (i && i.host) || ''; });
document.getElementById('zurueck').onclick = () => B('zurueck');
document.getElementById('oeffnen').onclick = () => B('oeffnen');
document.getElementById('zurueck').focus();
