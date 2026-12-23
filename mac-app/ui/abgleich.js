// Abgleich zwischen Geräten: verbinden (QR-Code oder Ersatz-Code), Bereiche ein/aus, Ersatz-Code ansehen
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
  spaeterlesen: ['Später lesen', 'Gemerkte Seiten'],
  webapps: ['Eigene Web-Apps', 'In der Seitenleiste'],
  profil: ['Mein Profil', 'Adresse, Zahlungsangaben und Profilbild'],
  darstellung: ['Darstellung', 'Hintergrund, Hell und Dunkel, Schrift, Uhr'],
  dateitresor: ['Dateitresor', 'Ausweise, Verträge und Scans (braucht Platz in iCloud)'],
  verlauf: ['Verlauf', 'Besuchte Seiten der letzten 90 Tage'],
  mail: ['Mail-Konten', 'Adressen und ihre Passwörter, damit Mail überall läuft']
};
const wann = t => { if (!t) return 'noch nie'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'gerade eben' : m < 60 ? 'vor ' + m + ' Min.' : new Date(t).toLocaleString((window.LUMEN_LOCALE || 'de-CH'), { dateStyle: 'short', timeStyle: 'short' }); };
const msg = (id, t, bad) => { $(id).textContent = t || ''; $(id).classList.toggle('bad', !!bad); };
const zeig = (id, an) => $(id).classList.toggle('hidden', !an);
let st = null, sicht = '', qr = null, qrT = null; // sicht: '' = Übersicht, 'qr' = QR-Code, 'code' = Ersatz-Code
function zeichne() {
  if (!st) return;
  if (!st.an) sicht = '';
  zeig('wie', true); zeig('ausSicht', !st.an); zeig('anSicht', st.an && !sicht); zeig('qrSicht', sicht === 'qr'); zeig('codeSicht', sicht === 'code');
  zeig('altBox', st.alt && !sicht);
  const wo = $(st.an ? 'wieAn' : 'wieAus'); if ($('wie').parentNode !== wo) wo.append($('wie'));
  if (st.an) zeichneAn(); else zeichneAus();
}
function zeichneAus() {
  const da = st.tresorDa, ios = !!st.iphone; // tresorDa: in iCloud liegt schon ein Abgleich von einem anderen Gerät
  zeig('hNeu', !ios && !da); zeig('hScan', ios); zeig('hCode', !ios && da);
  zeig('zCode', ios); zeig('zNeu', !da); zeig('zVerloren', da);
  const box = $('codeBox'), wo = $(ios ? 'iCode' : 'hCode'); if (box.parentNode !== wo) wo.append(box);
  box.classList.remove('hidden');
  if (ios) {
    $('neuTitel').textContent = 'Ohne Mac einschalten';
    $('neuText').textContent = 'Du kannst deinen Mac später dazunehmen. Lumen fragt einmal nach dem Ordner: Wähle «iCloud Drive».';
  }
  $('zNeu').classList.toggle('erste', !ios); $('zVerloren').classList.toggle('erste', !ios);
  for (const b of ['verbinden', 'neuGo', 'codeGo']) $(b).disabled = !st.icloud;
  if (!st.icloud) msg('m1', 'iCloud Drive ist auf diesem Mac nicht eingeschaltet. Schalte es unter Systemeinstellungen → Apple-Account → iCloud → iCloud Drive ein.', true);
  else if (st.fehler) msg('m1', st.fehler, true);
}
function zeichneAn() {
  const fehlerB = Object.keys(st.fehlerB || {}).length;
  $('punkt').className = 'punkt' + (st.fehler || fehlerB ? ' bad' : '');
  $('stText').textContent = st.fehler ? st.fehler : fehlerB ? 'Nicht alles liess sich abgleichen. Mehr dazu unter «Was abgeglichen wird».' : 'Abgleich ist an. Zuletzt abgeglichen: ' + wann(st.zuletzt) + '.';
  if (st.iphone) $('heikel').textContent = 'Passwörter, Mail-Konten, Haushaltsbuch, Mein Profil und den Dateitresor schaltest du mit Face ID ein.';
  const offen = st.schutzOffen || [];
  zeig('offenBox', offen.length);
  zeig('offenPinZeile', st.passwortNoetig);
  $('offenListe').replaceChildren(...offen.map(n => { const li = document.createElement('li'); li.textContent = n; return li; }));
  const alle = Object.entries(NAMEN).filter(([k]) => k in st.bereiche), an = alle.filter(([k]) => st.bereiche[k]).map(([, v]) => v[0]);
  $('bZahl').textContent = an.length > 4 ? `${an[0]}, ${an[1]}, ${an[2]} und ${an.length - 3} weitere` : `${an.length} von ${alle.length} eingeschaltet`;
  const box = $('bereiche'); box.innerHTML = '';
  for (const [k, [t, s]] of alle) {
    const l = document.createElement('label'); l.className = 'row';
    const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!st.bereiche[k];
    c.onchange = async () => {
      if (k === 'schutz' && !c.checked) { c.checked = true; zeig('eigenBox', true); zeig('eigenPinZeile', st.passwortNoetig); msg('mEigen', ''); (st.passwortNoetig ? $('eigenPin') : $('eigenGo')).focus(); return; }
      c.disabled = true; st = await A('bereich', { name: k, an: c.checked }); zeichne();
    };
    const d = document.createElement('div'); const b = document.createElement('b'); b.textContent = t; const sm = document.createElement('small'); sm.textContent = s;
    d.append(b, sm);
    if (st.fehlerB && st.fehlerB[k]) { const e = document.createElement('span'); e.className = 'err'; e.textContent = st.fehlerB[k]; d.append(e); }
    l.append(c, d); box.append(l);
  }
}
async function laden() { st = await A('status'); zeichne(); }
const NICHT = 'Das hat nicht geklappt.', WARTE = 'Einen Moment …';
// ---- Verbinden und einschalten ----
async function einschalten(knopf, meldung, mitQr) {
  msg(meldung, WARTE); knopf.disabled = true;
  const r = await A('neu', { qr: mitQr });
  knopf.disabled = false; msg(meldung, '');
  await laden();
  if (!st.an) { msg(meldung, r && r.vorhanden ? 'In deinem iCloud liegt schon ein Abgleich von einem anderen Gerät. Verbinde dich mit dem Ersatz-Code.' : (r && r.error) || NICHT, true); return; }
  if (r && r.text) return qrZeigen(r);
  if (r && r.code) return codeOeffnen(r.code);
  msg('m7', (r && r.error) || NICHT, true); // eingeschaltet, nur der QR-Code fehlt: über «Weiteres Gerät verbinden» nochmals
}
$('verbinden').onclick = () => einschalten($('verbinden'), 'm1', true);
$('neuGo').onclick = () => einschalten($('neuGo'), 'm2', false);
$('neuAnfangen').onclick = async () => { const r = await A('neuAnfangen'); st = r; zeichne(); msg('m3', r.error || '', true); if (!r.tresorDa) msg('m1', ''); };
$('codeGo').onclick = async () => {
  const satz = $('codeFeld').value; if (!satz.trim()) { $('codeFeld').focus(); return; }
  msg('m4', WARTE); $('codeGo').disabled = true;
  const r = await A('einrichten', { satz });
  $('codeGo').disabled = false; await laden();
  if (!st.an) { msg('m4', (r && r.error) || NICHT, true); return; }
  $('codeFeld').value = ''; msg('m4', ''); if (!st.fehler) msg('m7', 'Verbunden. Deine Daten sind jetzt abgeglichen.');
};
$('codeFeld').onkeydown = e => { if (e.key === 'Enter') $('codeGo').click(); };
$('scannen').onclick = async () => {
  msg('m1', WARTE); $('scannen').disabled = true;
  const r = await A('scannen');
  $('scannen').disabled = false; msg('m1', '');
  if (!r || r.abbruch) return;
  await laden();
  if (st.an && !st.fehler) msg('m7', 'Verbunden. Deine Inhalte kommen in den nächsten Minuten. Was hier schon da war, bleibt erhalten.');
  else if (!st.an) msg('m1', r.error || NICHT, true);
};
$('jetzt').onclick = async () => { msg('m7', 'Wird abgeglichen …'); const r = await A('jetzt'); await laden(); msg('m7', r && r.ok ? (r.geaendert && r.geaendert.length ? 'Fertig. Neues vom anderen Gerät übernommen.' : 'Fertig. Alles ist auf dem gleichen Stand.') : '', false); };
$('aus').onclick = async () => { st = await A('aus'); msg('m1', ''); msg('m7', ''); zeichne(); };
// ---- QR-Code fürs iPhone ----
function qrWeg() { clearInterval(qrT); qrT = null; qr = null; if (sicht === 'qr') sicht = ''; zeichne(); }
async function qrTakt() {
  if (!qr) return;
  const rest = Math.max(0, qr.bis - Date.now()), m = Math.floor(rest / 60000), s = Math.floor(rest / 1000) % 60;
  $('qrZeit').textContent = 'Noch ' + m + ':' + String(s).padStart(2, '0') + ' Minuten gültig.';
  const kid = qr.kid, r = await A('qrStand', { kid });
  if (!qr || qr.kid !== kid) return;
  if (r && r.benutzt) { qrWeg(); msg('m7', 'Verbunden. Dein anderes Gerät holt jetzt deine Inhalte.'); }
  else if (!r || r.abgelaufen || !rest) { qrWeg(); msg('m7', 'Der Code ist abgelaufen. Zeig bei Bedarf einen neuen.'); }
}
async function qrZeigen(r) {
  qr = r; sicht = 'qr'; msg('m7', ''); zeichne();
  await window.lumenQRCode.toCanvas($('qrCanvas'), r.text, { width: 200, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#26304f', light: '#ffffff' } });
  clearInterval(qrT); qrT = setInterval(qrTakt, 2000); qrTakt();
}
$('geraet').onclick = async () => {
  msg('m7', ''); $('geraet').disabled = true;
  const r = await A('qr');
  $('geraet').disabled = false;
  if (r && r.ok) qrZeigen(r); else msg('m7', (r && r.error) || NICHT, true);
};
$('qrSchliessen').onclick = async () => { qrWeg(); await A('qrEnde'); };
// ---- Ersatz-Code ansehen, sichern, erneuern ----
function codeZeichnen(code) {
  zeig('codeDa', code); zeig('codeFehlt', !code); msg('m5', ''); msg('m6', '');
  const g = String(code || '').split('-');
  $('codeText').replaceChildren(...(code ? [g.slice(0, 3).join('-') + '-', g.slice(3).join('-')].map(t => { const s = document.createElement('span'); s.textContent = t; return s; }) : []));
}
async function codeZeigen(meldung) {
  msg('m7', '');
  const r = await A('code');
  if (!r || (!r.ok && !r.fehlt)) { msg(meldung, (r && r.error) || NICHT, true); return; }
  codeOeffnen(r.code);
}
function codeOeffnen(code) {
  codeZeichnen(code); sicht = 'code'; msg('m7', ''); zeichne();
  if (st.iphone) { $('kopieren').textContent = 'Kopieren'; zeig('drucken', false); }
  else if (st.windows) $('kopieren').textContent = 'Kopieren';
}
$('codeZeigen').onclick = () => codeZeigen('m7');
$('codeNeu').onclick = async () => { msg('m6', WARTE); const r = await A('codeNeu'); if (r && r.ok) codeZeichnen(r.code); else msg('m6', (r && r.error) || NICHT, true); };
$('kopieren').onclick = async () => {
  const r = await A('codeKopieren');
  if (!r || !r.ok) { msg('m5', NICHT, true); return; }
  msg('m5', st.windows ? 'Kopiert. Füge den Code jetzt an einem sicheren Ort ein, zum Beispiel in deinem Passwort-Manager. In zwei Minuten verschwindet er aus der Zwischenablage.'
    : r.offen ? 'Kopiert. Klicke in der Passwörter-App auf «+» und füge den Code beim Passwort ein. In zwei Minuten verschwindet er aus der Zwischenablage.'
      : 'Kopiert. Öffne die App «Passwörter», wähle «+» und füge den Code beim Passwort ein. In zwei Minuten verschwindet er aus der Zwischenablage.');
};
$('drucken').onclick = () => window.print();
$('codeZu').onclick = () => { codeZeichnen(''); sicht = ''; A('codeZu'); zeichne(); };
window.addEventListener('pagehide', () => { if (qr) A('qrEnde'); if (sicht === 'code') A('codeZu'); });
$('offenGo').onclick = async () => {
  msg('mOffen', 'Einen Moment …'); $('offenGo').disabled = true;
  const r = await A('schutzLockern', { pin: $('offenPin').value });
  $('offenGo').disabled = false; $('offenPin').value = '';
  if (r && r.error) { msg('mOffen', r.error, true); return; }
  st = r; zeichne(); msg('m7', 'Übernommen. Hier gilt jetzt derselbe Schutz wie auf deinen anderen Geräten.');
};
$('eigenGo').onclick = async () => {
  msg('mEigen', 'Einen Moment …'); $('eigenGo').disabled = true;
  const r = await A('bereich', { name: 'schutz', an: false, pin: $('eigenPin').value });
  $('eigenGo').disabled = false; $('eigenPin').value = '';
  if (r && r.error) { msg('mEigen', r.error, true); return; }
  st = r; $('eigenBox').classList.add('hidden'); zeichne(); msg('m7', 'Auf diesem Gerät gilt jetzt ein eigener Schutz.');
};
$('eigenNein').onclick = () => { $('eigenPin').value = ''; $('eigenBox').classList.add('hidden'); };
$('altAus').onclick = async () => { st = await A('altAus'); zeichne(); };
window.lumen.on('abgleich', () => laden());
laden(); setInterval(laden, 30000);
