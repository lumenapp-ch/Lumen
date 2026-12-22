// Handy eines Kindes (Android): einrichten, dem Kind zeigen, was gilt, und die Regeln für die Eltern (lib/kinder.js, main.js «kind»).
// #einrichten = aus der ersten Einrichtung, #neu = aus den offenen Einstellungen, #eltern = gleich zum Eltern-Code
const K = window.lumen.kind, W = document.getElementById('w');
const $ = id => document.getElementById(id);
const esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let st = null, schutzBox = null;
const zeigen = html => { kameraAus(); if (schutzBox && window.lumenHandySchutz) window.lumenHandySchutz(null); schutzBox = null; W.innerHTML = html; window.scrollTo(0, 0); };
const melde = (t, schlecht) => { const m = $('msg'); if (!m) return; m.textContent = t || ''; m.classList.toggle('err', !!schlecht); };
const punkte = (l, nein) => `<ul class="p${nein ? ' nein' : ''}">${l.map(t => `<li><span>${t}</span></li>`).join('')}</ul>`;

// ---------- QR-Code der Eltern scannen ----------
let strom = null, schleife = 0;
function kameraAus() { cancelAnimationFrame(schleife); if (strom) { strom.getTracks().forEach(t => t.stop()); strom = null; } const v = $('video'); if (v) { v.srcObject = null; v.classList.add('hidden'); } }
async function scannen(gelesen) {
  melde('');
  try { strom = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false }); }
  catch { return melde('Lumen hat keinen Zugriff auf die Kamera. Du kannst ihn in den Android-Einstellungen unter Apps › Lumen › Berechtigungen erlauben.', true); }
  const v = $('video'), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  v.srcObject = strom; v.classList.remove('hidden'); await v.play().catch(() => {}); v.scrollIntoView({ block: 'center' });
  let t0 = 0;
  const tick = ts => {
    schleife = requestAnimationFrame(tick);
    if (ts - t0 < 200 || v.readyState < 2) return; t0 = ts;
    const f = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight)); c.width = Math.round(v.videoWidth * f); c.height = Math.round(v.videoHeight * f);
    x.drawImage(v, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height), r = window.lumenQRLesen(d.data, d.width, d.height);
    if (r && r.data) { kameraAus(); gelesen(r.data); }
  };
  schleife = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) kameraAus(); });
window.addEventListener('pagehide', kameraAus);
const SCAN = '<video id="video" class="hidden" playsinline muted></video>';
async function gescannt(text) {
  const r = await K('scan', text);
  if (!r || !r.ok) return melde((r && r.error) || 'Das hat nicht geklappt.', true);
  st = r;
  if (r.neu) return teile();
  if (r.offen) eltern(); else info();
  melde(r.weitere ? 'Die Begleitperson ist dazugekommen.' : 'Die neuen Regeln gelten jetzt.');
}
window.lumenKindCode = gescannt; // für die Prüfung im Emulator, der keine Kamera hat

// ---------- Einrichten ----------
function start() {
  zeigen(`<h1>Handy eines Kindes</h1>
    <p class="lead">Das richten die Eltern ein. Nimm zuerst dein eigenes Gerät und danach dieses Handy.</p>
    <div class="card"><ol class="s">
      <li><span>Öffne auf deinem Gerät Lumen, dann «Ich begleite», und tippe auf «Kind hinzufügen». Du hast Lumen dort nicht? Dann öffne im Browser den Lumen Begleiter:</span></li>
      <li class="adr"><b translate="no">lumenapp-ch.github.io/Lumen/begleiter</b></li>
      <li><span>Wähle Alter und Regeln. Dann erscheint ein QR-Code.</span></li>
      <li><span>Scanne ihn mit diesem Handy.</span></li></ol></div>
    ${SCAN}<button class="los" id="scan">QR-Code der Eltern scannen</button><div class="msg" id="msg" role="alert"></div>
    <p class="klein">Lumen braucht dafür die Kamera. Es geht nichts ins Internet.</p>
    <p class="klein">Der Kinderschutz ist nur für Eltern und ihre minderjährigen Kinder gedacht. Bist du erwachsen, geh zurück und richte Lumen für dich ein.</p>
    <button class="link" id="zur">Zurück</button>`);
  $('scan').onclick = () => scannen(gescannt); $('zur').onclick = () => K('abbrechen');
}
function teile() {
  zeigen(`<h1>Noch für die Eltern</h1>
    <p class="lead">Schalte diese Teile ein. Danach kann dein Kind Lumen nur noch mit deinem Code ausschalten oder löschen.</p>
    <div id="teile"></div><div class="msg" id="msg" role="alert"></div>
    <button class="los" id="weiter" disabled>Kinderschutz einschalten</button><button class="link" id="zur">Zurück</button>`);
  schutzBox = $('teile');
  if (window.lumenHandySchutz) window.lumenHandySchutz(schutzBox, s => { if ($('weiter')) $('weiter').disabled = !(s.waechter && s.admin); });
  $('zur').onclick = () => K('abbrechen');
  $('weiter').onclick = async () => {
    $('weiter').disabled = true; melde('Einen Moment …');
    const r = await K('fertig');
    if (!r || !r.ok) { $('weiter').disabled = false; return melde((r && r.error) || 'Das hat nicht geklappt.', true); }
    st = r; info(true);
  };
}

// ---------- Für das Kind: was Lumen tut und was die Eltern sehen. Immer erreichbar unter «Mehr». ----------
function info(neu) {
  const p = st.profil, regeln = [p.nur ? 'Neue Seiten öffnen sich, wenn deine Eltern Ja sagen.' : 'Du kannst alle Seiten öffnen, Lumen prüft Bilder, Videos und Texte.'];
  if (p.sm) regeln.push('Soziale Medien sind zu.');
  if (p.yt) regeln.push('YouTube ist zu.');
  if (p.bilderAn && (p.bilder || []).length) regeln.push('In Apps, die deine Eltern gewählt haben, achtet Lumen auf unpassende Bilder. Niemand sieht, was dort zu sehen war.');
  if (p.ab) regeln.push(`Von ${p.ab} bis ${p.bis} ist Abendruhe.`);
  zeigen(`${neu ? '<p class="klein"><b>Lest das am besten zusammen.</b></p>' : ''}<h1>${p.name ? `Hallo ${esc(p.name)}` : 'Hallo'}</h1>
    <p class="lead">Deine Eltern haben Lumen für dich eingerichtet, damit du im Internet gut unterwegs bist.</p>
    <div class="msg" id="msg" role="status"></div>
    <div class="card"><h2>Das sehen deine Eltern auf ihrem Handy</h2>${punkte(['Welche Seite du anfragst', 'Was du dazu schreibst'])}</div>
    <div class="card"><h2>Das sehen sie dort nicht</h2>${punkte(['Dein Tagebuch und deine Notizen', 'Deine Nachrichten', 'Was du suchst und welche Seiten du besuchst', 'Wo du bist'], true)}</div>
    <div class="card"><h2>Das gilt auf diesem Handy</h2>${punkte([...regeln, 'Andere Browser und gesperrte Apps schliesst Lumen wieder.', 'Ausschalten oder löschen können Lumen nur deine Eltern.'])}</div>
    <p>Hat dich etwas erschreckt oder geht es dir nicht gut? Erzähl es jemandem, dem du vertraust. Unter Mehr › Anlaufstellen findest du Menschen, die dir zuhören.</p>
    ${neu ? '<button class="los" id="los">Lumen starten</button>' : '<button class="link" id="auf">Für die Eltern</button>'}`);
  if (neu) $('los').onclick = () => K('starten'); else $('auf').onclick = tor;
}

// ---------- Für die Eltern ----------
function tor() {
  zeigen(`<h1>Für die Eltern</h1><p class="lead">Bitte deine Eltern, den Code aus ihrem Lumen einzugeben.</p>
    <div class="card"><h2>Eltern-Code</h2><form class="code" id="f"><input type="text" id="c" inputmode="numeric" maxlength="7" placeholder="6 Ziffern" autocomplete="off" aria-label="Eltern-Code"><button>Öffnen</button></form><div class="msg" id="msg" role="alert"></div></div>
    <div class="card"><h2>Neue Regeln</h2><p>Haben die Eltern auf ihrem Gerät Regeln geändert? Dann scannt hier ihren neuen QR-Code.</p>${SCAN}<button class="sec" id="scan">QR-Code der Eltern scannen</button></div>
    <button class="link" id="zur">Zurück</button>`);
  $('scan').onclick = () => scannen(gescannt); $('zur').onclick = () => info();
  $('f').onsubmit = async e => {
    e.preventDefault(); melde('Prüfe …');
    const r = await K('code', $('c').value); if (!$('c')) return; $('c').value = '';
    if (!r || !r.ok) return melde((r && r.error) || 'Das hat nicht geklappt.', true);
    st = r; eltern();
  };
}
async function tun(cmd, arg, text) {
  const r = await K(cmd, arg);
  if (!r || !r.ok) { if (r && r.error === 'Gesperrt') { st.offen = false; tor(); } melde((r && r.error) || 'Das hat nicht geklappt.', true); return false; }
  if (r.profil) st = r;
  if (text) melde(text);
  return true;
}
function eltern() {
  const p = st.profil, sw = (k, t, u) => `<label class="sw"><span class="t"><b>${t}</b><small>${u}</small></span><input type="checkbox" class="tog" data-k="${k}"${p[k] ? ' checked' : ''}></label>`;
  zeigen(`<h1>${p.name ? `Schutz für ${esc(p.name)}` : 'Schutz für dein Kind'}</h1><p class="lead">Bilder, Videos und Texte prüft Lumen bei Kindern immer streng.</p><div class="msg oben" id="msg" role="status"></div>
    <div class="card">${sw('nur', 'Nur erlaubte Seiten', 'Jede neue Seite fragt dein Kind bei dir an')}${sw('sm', 'Soziale Medien sperren', 'Instagram, TikTok, Snapchat, Facebook, X, Threads und Reddit, auch als App')}${sw('yt', 'YouTube sperren', 'Im Browser und als App')}
      <label class="sw"><span class="t"><b>Abendruhe</b><small>Dann bleibt der Browser zu, Tagebuch und Bibel gehen weiter</small></span><input type="checkbox" class="tog" id="ab"${p.ab ? ' checked' : ''}></label>
      <div class="zeit${p.ab ? '' : ' hidden'}" id="zeit"><label>Ab<input type="time" id="von" value="${esc(p.ab || '21:00')}"></label><label>Bis<input type="time" id="bis" value="${esc(p.bis)}"></label></div></div>
    <div class="card"><h2>Apps sperren</h2><p>Andere Browser und VPN-Apps sind immer gesperrt.</p><div class="apps" id="apps"><button class="sec" id="appsAuf">Apps auswählen</button></div><div id="bilderOrt"></div></div>
    <div class="card"><h2>Erlaubte Seiten (eine Adresse pro Zeile)</h2><textarea id="seiten" autocapitalize="none" autocorrect="off" spellcheck="false" translate="no">${esc(p.offen.join('\n'))}</textarea>
      <p class="klein" style="margin-top:8px">Auch auf erlaubten Seiten prüft Lumen Bilder und Videos weiter.</p><button class="sec" id="seitenOk">Erlaubte Seiten speichern</button></div>
    <div class="card"><h2>Wer begleitet</h2>${p.eltern.map(e => `<div class="sw" style="cursor:default"><span class="t"><b${e.name ? ' translate="no"' : ''}>${e.name ? esc(e.name) : 'Eltern'}</b></span>${p.eltern.length > 1 ? `<button class="sec" data-weg="${esc(e.id)}">Entfernen</button>` : ''}</div>`).join('')}
      <p class="klein" style="margin-top:8px">Weitere Begleitperson: Legt das Kind zuerst auf ihrem Gerät an und scannt dann ihren QR-Code. Jede hat ihren eigenen Code.</p>${SCAN}<button class="sec" id="scan">QR-Code der Eltern scannen</button></div>
    <div class="card"><h2>Kinderschutz beenden</h2><p>Danach lässt sich Lumen wieder löschen und beginnt bei der Einrichtung. Tagebuch und Notizen bleiben.</p><button class="sec" id="ende">Kinderschutz beenden</button></div>
    <button class="los" id="zu">Fertig</button>`);
  W.querySelectorAll('[data-k]').forEach(x => x.onchange = () => tun('aendern', { [x.dataset.k]: x.checked }, 'Gespeichert.'));
  const zeit = () => {
    const an = $('ab').checked, von = $('von').value || '21:00', bis = $('bis').value || '06:00'; $('zeit').classList.toggle('hidden', !an);
    if (an && von === bis) return melde('Anfang und Ende der Abendruhe sind gleich.', true);
    tun('aendern', { ab: an ? von : '', bis }, 'Gespeichert.');
  };
  $('ab').onchange = $('von').onchange = $('bis').onchange = zeit;
  $('seitenOk').onclick = async () => { if (await tun('aendern', { seiten: $('seiten').value.split(/[\s,;]+/) }, 'Gespeichert.')) $('seiten').value = st.profil.offen.join('\n'); };
  $('appsAuf').onclick = async () => {
    $('appsAuf').disabled = true;
    const r = await K('apps'); if (!r || !r.ok) return tun('apps');
    $('apps').innerHTML = r.apps.map(a => `<label class="sw">${/^data:image\/png;base64,[\w+/=]+$/.test(a.icon) ? `<img src="${a.icon}" alt="">` : ''}<span class="t" translate="no">${esc(a.label)}</span><input type="checkbox" class="tog" data-app="${esc(a.name)}"${a.gewaehlt || a.fest ? ' checked' : ''}${a.fest ? ' disabled' : ''}></label>`).join('');
    $('apps').onchange = () => tun('aendern', { apps: [...$('apps').querySelectorAll('[data-app]:checked:not(:disabled)')].map(x => x.dataset.app) }, 'Gespeichert.');
  };
  if (window.lumenBilderWahl) window.lumenBilderWahl($('bilderOrt'), { // nur Android, Fassung von der Website (android.js)
    lesen: async () => { const r = await K('apps'); return r && r.ok ? { apps: r.apps, an: !!st.profil.bilderAn, gewaehlt: st.profil.bilder } : null; },
    neu: w => tun('aendern', { bilderAn: w.an, bilder: w.gewaehlt }, 'Gespeichert.')
  });
  W.querySelectorAll('[data-weg]').forEach(b => b.onclick = async () => {
    if (b.dataset.sicher !== '1') { b.dataset.sicher = '1'; b.textContent = 'Wirklich entfernen?'; return; }
    if (await tun('elternWeg', b.dataset.weg)) { eltern(); melde('Ihre Codes gelten auf diesem Handy nicht mehr.'); }
  });
  $('scan').onclick = () => scannen(gescannt);
  $('ende').onclick = async () => {
    if ($('ende').dataset.sicher !== '1') { $('ende').dataset.sicher = '1'; $('ende').textContent = 'Wirklich beenden?'; return; }
    $('ende').disabled = true; if (!(await tun('beenden'))) $('ende').disabled = false;
  };
  $('zu').onclick = async () => { const r = await K('sperren'); if (r && r.ok) st = r; info(); };
}

K('info').then(r => {
  if (!r) return; st = r;
  if (!r.aktiv) return r.neu ? teile() : start();
  if (r.offen) eltern(); else if (location.hash === '#eltern') tor(); else info();
});
