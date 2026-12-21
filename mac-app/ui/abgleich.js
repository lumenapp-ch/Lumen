// Abgleich zwischen Geräten (1.82): Einrichten, Bereiche ein/aus, Satz ändern
const $ = id => document.getElementById(id), A = (c, a) => window.lumen.abgleich(c, a);
const NAMEN = {
  schutz: ['Schutz', 'Filter, gesperrte und erlaubte Seiten, Fokus-Wächter und Abendruhe. Standardmässig auf allen Geräten gleich'],
  tagebuch: ['Tagebuch und Kurse', 'Tage, Routine, Pläne und Meilensteine'],
  notizen: ['Notizen', 'Mit Ordnern, Bildern und Papierkorb'],
  passwoerter: ['Passwörter', 'Gespeicherte Anmeldungen'],
  aufgaben: ['Aufgaben', 'Liste mit Erinnerungen'],
  kalender: ['Kalender', 'Deine eigenen Termine (der Apple-Kalender gleicht sich selbst ab)'],
  haushalt: ['Haushaltsbuch', 'Buchungen, Budgets, Sparziele und Daueraufträge'],
  kontakte: ['Kontakte', 'Adressbuch mit Geburtstagen'],
  lesezeichen: ['Lesezeichen', 'Im Lumen-Browser'],
  webapps: ['Eigene Web-Apps', 'In der Seitenleiste'],
  profil: ['Mein Profil', 'Adresse, Zahlungsangaben und Profilbild'],
  darstellung: ['Darstellung', 'Hintergrund, Hell und Dunkel, Schrift, Uhr'],
  dateitresor: ['Dateitresor', 'Ausweise, Verträge und Scans (braucht Platz in iCloud)'],
  verlauf: ['Verlauf', 'Besuchte Seiten der letzten 90 Tage'],
  mail: ['Mail-Konten', 'Adressen und ihre Passwörter, damit Mail überall läuft']
};
const wann = t => { if (!t) return 'noch nie'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'gerade eben' : m < 60 ? 'vor ' + m + ' Min.' : new Date(t).toLocaleString((window.LUMEN_LOCALE || 'de-CH'), { dateStyle: 'short', timeStyle: 'short' }); };
const msg = (id, t, bad) => { $(id).textContent = t || ''; $(id).classList.toggle('bad', !!bad); };
let st = null;
function zeichne() {
  if (!st) return;
  $('einrichten').classList.toggle('hidden', st.an);
  for (const id of ['aktiv', 'bereicheBox', 'satzBox']) $(id).classList.toggle('hidden', !st.an);
  $('koppelnBox').classList.toggle('hidden', !(st.an && st.kannQr));
  $('scanBox').classList.toggle('hidden', !!(st.an || !st.kannScannen));
  if (!st.an) qrWeg();
  $('altBox').classList.toggle('hidden', !st.alt);
  if (!st.an) {
    $('wdhBox').classList.toggle('hidden', st.tresorDa);
    $('eTitel').textContent = st.tresorDa ? (st.kannScannen ? 'Oder mit dem Abgleich-Satz verbinden' : 'Mit deinen anderen Geräten verbinden') : 'Abgleich einschalten';
    $('eText').textContent = st.tresorDa ? 'Auf einem anderen Gerät ist der Abgleich schon eingerichtet. Gib hier denselben Abgleich-Satz ein. Was auf diesem Mac schon da ist, wird dazugenommen.' : 'Wähle einen Abgleich-Satz, zum Beispiel vier Wörter, die nur du kennst. Auf jedem weiteren Mac gibst du denselben Satz ein.';
    $('ein').textContent = st.tresorDa ? 'Verbinden' : 'Abgleich einschalten';
    if (!st.icloud) msg('m1', 'iCloud Drive ist auf diesem Mac nicht eingeschaltet. Schalte es unter Systemeinstellungen → Apple-Account → iCloud → iCloud Drive ein.', true);
    else if (st.fehler) msg('m1', st.fehler, true);
    return;
  }
  const fehlerB = Object.keys(st.fehlerB || {}).length;
  $('punkt').className = 'punkt' + (st.fehler || fehlerB ? ' bad' : '');
  $('stText').textContent = st.fehler ? st.fehler : 'Abgleich ist an. Zuletzt abgeglichen: ' + wann(st.zuletzt) + '.';
  const offen = st.schutzOffen || [];
  $('offenBox').classList.toggle('hidden', !offen.length);
  $('offenPinZeile').classList.toggle('hidden', !st.passwortNoetig);
  $('offenListe').replaceChildren(...offen.map(n => { const li = document.createElement('li'); li.textContent = n; return li; }));
  const box = $('bereiche'); box.innerHTML = '';
  for (const [k, [t, s]] of Object.entries(NAMEN)) {
    const l = document.createElement('label'); l.className = 'row';
    const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!st.bereiche[k];
    c.onchange = async () => {
      if (k === 'schutz' && !c.checked) { c.checked = true; $('eigenBox').classList.remove('hidden'); $('eigenPinZeile').classList.toggle('hidden', !st.passwortNoetig); msg('m6', ''); (st.passwortNoetig ? $('eigenPin') : $('eigenGo')).focus(); return; }
      c.disabled = true; st = await A('bereich', { name: k, an: c.checked }); zeichne();
    };
    const d = document.createElement('div'); const b = document.createElement('b'); b.textContent = t; const sm = document.createElement('small'); sm.textContent = s;
    d.append(b, sm);
    if (st.fehlerB && st.fehlerB[k]) { const e = document.createElement('span'); e.className = 'err'; e.textContent = st.fehlerB[k]; d.append(e); }
    l.append(c, d); box.append(l);
  }
}
async function laden() { st = await A('status'); zeichne(); }
$('ein').onclick = async () => {
  msg('m1', 'Einen Moment …'); $('ein').disabled = true;
  const r = await A('einrichten', { satz: $('satz').value, wiederholung: $('satz2').value });
  $('ein').disabled = false;
  if (!r || (!r.ok && r.error)) { msg('m1', (r && r.error) || 'Das hat nicht geklappt.', true); await laden(); if (!st.an) msg('m1', (r && r.error) || '', true); return; }
  $('satz').value = ''; $('satz2').value = '';
  await laden(); msg('m2', r.neu ? 'Eingeschaltet. Gib denselben Satz auf deinen anderen Macs ein.' : 'Verbunden. Deine Daten sind jetzt abgeglichen.');
};
$('jetzt').onclick = async () => { msg('m2', 'Wird abgeglichen …'); const r = await A('jetzt'); await laden(); msg('m2', r && r.ok ? (r.geaendert && r.geaendert.length ? 'Fertig. Neues vom anderen Gerät übernommen.' : 'Fertig. Alles ist auf dem gleichen Stand.') : (r && r.error) || '', !(r && r.ok)); };
$('aus').onclick = async () => { st = await A('aus'); msg('m1', ''); zeichne(); };
$('satzGo').onclick = async () => {
  msg('m3', 'Einen Moment …');
  const r = await A('satz', { neu: $('neu1').value, wiederholung: $('neu2').value });
  if (r && r.ok) { $('neu1').value = ''; $('neu2').value = ''; msg('m3', 'Der Satz ist geändert.'); } else msg('m3', (r && r.error) || '', true);
};
// ---- Weiteres Gerät per QR-Code verbinden ----
let qr = null, qrT = null;
function qrWeg() { clearInterval(qrT); qrT = null; qr = null; $('qrAn').classList.add('hidden'); $('qrAus').classList.remove('hidden'); }
async function qrTakt() {
  if (!qr) return;
  const rest = Math.max(0, qr.bis - Date.now()), m = Math.floor(rest / 60000), s = Math.floor(rest / 1000) % 60;
  $('qrZeit').textContent = 'Noch ' + m + ':' + String(s).padStart(2, '0') + ' Minuten gültig.';
  const r = await A('qrStand', { kid: qr.kid });
  if (r && r.benutzt) { qrWeg(); msg('m4', 'Verbunden. Dein anderes Gerät holt jetzt deine Inhalte.'); }
  else if (!r || r.abgelaufen || !rest) { qrWeg(); msg('m4', 'Der Code ist abgelaufen. Zeig bei Bedarf einen neuen.'); }
}
$('qrZeigen').onclick = async () => {
  msg('m4', ''); $('qrZeigen').disabled = true;
  const r = await A('qr');
  $('qrZeigen').disabled = false;
  if (!r || !r.ok) { msg('m4', (r && r.error) || 'Das hat nicht geklappt.', true); return; }
  qr = r;
  await window.lumenQRCode.toCanvas($('qrCanvas'), r.text, { width: 200, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#26304f', light: '#ffffff' } });
  $('qrAus').classList.add('hidden'); $('qrAn').classList.remove('hidden');
  clearInterval(qrT); qrT = setInterval(qrTakt, 2000); qrTakt();
};
$('qrSchliessen').onclick = async () => { qrWeg(); msg('m4', ''); await A('qrEnde'); };
window.addEventListener('pagehide', () => { if (qr) A('qrEnde'); });
$('scannen').onclick = async () => {
  msg('m0', 'Einen Moment …'); $('scannen').disabled = true;
  const r = await A('scannen');
  $('scannen').disabled = false;
  if (!r || r.abbruch) { msg('m0', ''); return; }
  if (!r.ok) { msg('m0', r.error || 'Das hat nicht geklappt.', true); return; }
  await laden(); msg('m2', 'Verbunden. Deine Inhalte kommen in den nächsten Minuten. Was hier schon da war, bleibt erhalten.');
};
$('offenGo').onclick = async () => {
  msg('m5', 'Einen Moment …'); $('offenGo').disabled = true;
  const r = await A('schutzLockern', { pin: $('offenPin').value });
  $('offenGo').disabled = false; $('offenPin').value = '';
  if (r && r.error) { msg('m5', r.error, true); return; }
  st = r; zeichne(); msg('m2', 'Übernommen. Hier gilt jetzt derselbe Schutz wie auf deinen anderen Geräten.');
};
$('eigenGo').onclick = async () => {
  msg('m6', 'Einen Moment …'); $('eigenGo').disabled = true;
  const r = await A('bereich', { name: 'schutz', an: false, pin: $('eigenPin').value });
  $('eigenGo').disabled = false; $('eigenPin').value = '';
  if (r && r.error) { msg('m6', r.error, true); return; }
  st = r; $('eigenBox').classList.add('hidden'); zeichne(); msg('m2', 'Auf diesem Gerät gilt jetzt ein eigener Schutz.');
};
$('eigenNein').onclick = () => { $('eigenPin').value = ''; $('eigenBox').classList.add('hidden'); };
$('altAus').onclick = async () => { st = await A('altAus'); zeichne(); };
window.lumen.on('abgleich', () => laden());
laden(); setInterval(laden, 30000);
