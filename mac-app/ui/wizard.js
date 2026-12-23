const k = window.lumen;
const steps = [...document.querySelectorAll('.step')];
const $ = id => document.getElementById(id);
let i = 0, platform = 'darwin', protectedNow = false, remoteDone = false;
// Vertrauensperson aus der Ferne: 'offen' (Link verschickt, Bestätigung fehlt) oder 'da'. Ohne Bestätigung kein Passwort, also auch noch kein Schutz gegen Entfernen.
let fernStand = '';
const BROWSERS = ['Safari', 'Google Chrome', 'Firefox', 'Microsoft Edge', 'Opera', 'Brave Browser', 'Vivaldi', 'Arc', 'Tor Browser', 'Orion', 'DuckDuckGo', 'Chromium', 'Zen Browser', 'Min'];
// Auf dem Handy heissen die Video-Apps anders; Netflix, Disney+ usw. sind gleich
const STREAMING_HANDY = ['YouTube', 'YouTube Kids', 'TikTok', 'TikTok Lite', 'Google TV', 'Apple TV', 'Amazon Prime Video', 'Twitch'];
const STREAMING = ['TV', 'Prime Video', 'Disney+', 'Netflix', 'Plex', 'Infuse', 'VLC', 'IINA', 'Movist', 'Kodi', 'QuickTime Player'];
const MSG_APPS = { whatsapp: ['WhatsApp'], telegram: ['Telegram', 'Telegram Desktop'], threema: ['Threema', 'Threema Beta'], zoom: ['zoom.us'] };

// Linien-Symbole (Strich 1.7, 24er Raster, wie im Rest von Lumen)
const ICONS = {
  kacheln: '<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><path d="M16.75 14v5.5M14 16.75h5.5"/>',
  schloss: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/>',
  auge: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  augeZu: '<path d="M3 3l18 18"/><path d="M10.6 5.6A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.9 3.7M6.4 6.5C3.9 8.2 2.5 12 2.5 12S6 18.5 12 18.5c1.7 0 3.2-.5 4.5-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  fenster: '<rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M3 9h18"/><circle cx="6.2" cy="6.8" r=".6" fill="currentColor"/><circle cx="8.4" cy="6.8" r=".6" fill="currentColor"/><path d="M9 14.5l2 2 4-4"/>',
  sprechblase: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A1.5 1.5 0 0 1 4 15.5z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/>',
  mond: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/><path d="M16.5 4v3M15 5.5h3"/>',
  schild: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="M12 8v7.5M9.3 10.6h5.4"/>',
  handy: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/><rect x="9.5" y="7" width="5" height="5" rx="1"/><path d="M12 9.5h0"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.2v5.6l4.8-2.8z"/>',
  haken: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".9" fill="currentColor" stroke="none"/>',
  links: '<path d="M15 5l-7 7 7 7"/>',
  stern: '<path d="M12 3.5l2.4 5.2 5.6.6-4.2 3.8 1.2 5.5L12 15.8l-5 2.8 1.2-5.5L4 9.3l5.6-.6z"/>',
  weg: '<path d="M12 3v18M8 7.5h8"/><path d="M5 21c2-3 4.5-4.5 7-4.5s5 1.5 7 4.5"/>'
};
const svg = (n, w = 1.7) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n === 'haken' ? 2.2 : w}" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;
document.querySelectorAll('[data-i]').forEach(el => { el.innerHTML = svg(el.dataset.i); });
document.querySelectorAll('[data-s]').forEach(el => { el.innerHTML = window.lumenSvg ? window.lumenSvg(el.dataset.s, 30) : ''; });

const val = g => document.querySelector(`[data-group="${g}"] .sel`).dataset.value;
// Zeiten auch selbst bestimmen (21.12.): «Eigene» zeigt Felder für Beginn/Ende bzw. Stunden
const hm = x => /^\d{1,2}:\d{2}$/.test(x || '') ? x.padStart(5, '0') : '';
function quietWert() { const v = val('quiet'); if (v !== 'eigen') return v; const a = hm($('qVon').value), b = hm($('qBis').value); return a && b && a !== b ? `${a}-${b}` : ''; }
function minutenWert() { const v = val('minutes'); if (v !== 'eigen') return +v; const h = parseFloat(String($('mStd').value).replace(',', '.')); return Number.isFinite(h) && h > 0 ? Math.min(960, Math.round(h * 60 / 15) * 15) : 0; }
const uhr = t => { const [h, m] = t.split(':').map(Number); return m ? `${h}:${String(m).padStart(2, '0')}` : String(h); };
document.querySelectorAll('[data-group]').forEach(g => g.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  g.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b));
  if (g.dataset.group === 'geraete') { $('gVerbinden').classList.toggle('hidden', b.dataset.value !== 'ja'); $('gMsg').textContent = ''; if (b.dataset.value === 'ja') setTimeout(() => $('gSatz').focus(), 50); }
  if (g.dataset.group === 'quiet') $('qEigen').classList.toggle('hidden', b.dataset.value !== 'eigen');
  if (g.dataset.group === 'minutes') { $('mEigen').classList.toggle('hidden', b.dataset.value !== 'eigen'); if (b.dataset.value === 'eigen') setTimeout(() => $('mStd').focus(), 50); }
  vorschau();
}));
$('vorname').addEventListener('input', vorschau);
for (const f of ['qVon', 'qBis', 'mStd']) $(f).addEventListener('input', vorschau);
const msgGewaehlt = () => [...document.querySelectorAll('#msgWahl .m.sel')].map(b => b.dataset.m);
document.querySelectorAll('#msgWahl .m').forEach(b => b.onclick = () => { b.classList.toggle('sel'); $('tgZeile').classList.toggle('hidden', !msgGewaehlt().includes('telegram')); vorschau(); });

// Live-Vorschau rechts (21.12.): jede Wahl sofort in einer kleinen Lumen-Startseite zeigen
function vorschau() {
  if (!window.lumenEinrichtVorschau) return;
  const name = steps[i].dataset.step;
  window.lumenEinrichtVorschau({
    fokus: name, name: $('vorname').value.trim(), ausrichtung: val('ausrichtung'), thema: val('thema'), farbe: val('farbe'), modus: val('modus'),
    strictness: val('strictness'), blockBrowsers: val('blockBrowsers'), streaming: val('streaming'), quiet: quietWert(), minutes: minutenWert(),
    leiste: leisteW ? leisteW.wahl() : leisteVorschlag(),
    privat: name === 'privat' || steps.indexOf(steps[i]) > steps.findIndex(s => s.dataset.step === 'privat') ? (pvGew || PV_STANDARD) : []
  });
}

// Vorschläge nach den bisherigen Antworten (21.12., Wunsch: «Vorschläge machen, die plausibel sind»).
// Vorgewählt wird nur beim ersten Besuch eines Schritts; jede Wahl bleibt frei.
const besucht = new Set();
const fortsetzen = location.hash === '#weiter'; // Android hat Lumen beim Einschalten des Schutzes beendet: dort geht es weiter
function waehle(g, v) { const b = document.querySelector(`[data-group="${g}"] [data-value="${v}"]`); if (b) b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); }
function leisteVorschlag() {
  const ar = val('ausrichtung'), kampf = val('modus') === 'kampf', l = [...window.LUMEN_LEISTE_STANDARD];
  if (ar === 'katholisch') l.splice(1, 0, 'gebete', 'heute'); else if (ar === 'christlich') l.splice(1, 0, 'bibel');
  if (kampf) l.push('anlaufstellen');
  return [...l, ...msgGewaehlt()];
}
function vorschlagText(name) {
  const ar = val('ausrichtung'), kampf = val('modus') === 'kampf';
  if (name === 'aussehen') return [
    { vor: '[data-group="thema"]', text: 'Vorschlag: Warm. Das sanfte Creme blendet weniger als reines Weiss und ist das Aussehen, für das Lumen gemacht ist.' },
    ar === 'katholisch' ? { vor: '[data-group="farbe"]', text: 'Vorschlag: «Nach dem Kirchenjahr». Dann wechselt die Farbe mit Advent, Weihnachten, Fastenzeit und Ostern, so wie die Gewänder in der Messe.' } : null];
  if (name === 'schutz' && kampf) return 'Vorschlag für dich: alles so lassen. Oft beginnt es mit leicht bekleideten Personen, und ein zweiter Browser ohne Filter ist der häufigste Umweg.';
  if (name === 'leiste') {
    const dazu = [ar === 'katholisch' ? 'Gebete und Tagesheiliger, weil du katholisch gewählt hast' : ar === 'christlich' ? 'die Bibel, weil du christlich gewählt hast' : '', kampf ? 'Anlaufstellen, damit Hilfe immer nur einen Klick entfernt ist' : ''].filter(Boolean);
    return dazu.length ? 'Schon vorgeschlagen: ' + dazu.join(', und ') + '.' : '';
  }
  if (name === 'time' && kampf) return 'Vorschlag für dich: Nachtruhe von 23 bis 6 Uhr. Spät in der Nacht, müde und allein, ist die Versuchung für viele am grössten. Du kannst auch «Keine» wählen.';
  if (name === 'time') return 'Vorschlag: eine Nachtruhe. Wer abends den Bildschirm weglegt, schläft meist besser. Freiwillig, auch «Keine» ist in Ordnung.';
  if (name === 'protect' && kampf) return 'Gerade für dich wichtig: Ohne diesen Schutz lässt sich Lumen in einem schwachen Moment einfach beenden.';
  if (name === 'remote' && platform === 'android') return 'Wichtig auf dem Handy: Ohne diesen Code gibt es keinen Weg zurück, wenn die Vertrauensperson ihr Passwort vergisst.';
  if (name === 'remote' && kampf) return 'Gerade für dich hilfreich: So kann deine Vertrauensperson sofort helfen, auch wenn sie nicht da ist.';
  return '';
}
function vorschlagen(name) {
  const erst = !besucht.has(name); besucht.add(name);
  if (erst && name === 'time' && val('modus') === 'kampf') { waehle('quiet', '23:00-06:00'); }
  // Ein Vorschlag steht direkt über der Wahl, zu der er gehört (sonst unter dem Einleitungssatz)
  const st = steps[i], roh = vorschlagText(name);
  const liste = (Array.isArray(roh) ? roh : [roh ? { text: roh } : null]);
  st.querySelectorAll('.vorschlag').forEach(el => el.classList.add('hidden'));
  liste.forEach((v, n) => {
    if (!v) return;
    let el = st.querySelector(`.vorschlag[data-n="${n}"]`);
    if (!el) {
      el = document.createElement('div'); el.className = 'hint vorschlag'; el.dataset.n = n;
      el.innerHTML = `<span>${svg('stern')}</span><span class="vt"></span>`;
      const ziel = v.vor && st.querySelector(v.vor);
      if (ziel) ziel.before(el); else (st.querySelector('.lead') || st.lastElementChild).after(el);
    }
    el.querySelector('.vt').textContent = v.text; el.classList.remove('hidden');
  });
}

// Passwort: Stärke und Auge
function staerke(p) {
  if (!p) return 0;
  let s = p.length >= 10 ? 2 : 1;
  if (p.length >= 14) s++;
  if ((/[a-zäöü]/.test(p) && /[A-ZÄÖÜ]/.test(p)) || /[\d\W_]/.test(p)) s++;
  if (/^(.)\1+$/.test(p) || /^(1234|abcd|passwort|password|qwert)/i.test(p)) s = 1;
  return Math.min(4, p.length < 10 ? 1 : s);
}
const STXT = ['Tipp: Drei Wörter, die nur sie kennt, sind stark und leicht zu merken.', 'Noch zu kurz. Bitte mindestens 10 Zeichen.', 'Geht. Etwas länger wäre besser.', 'Gut.', 'Sehr gut.'];
$('pin1').addEventListener('input', () => { const s = staerke($('pin1').value); $('staerke').className = 'staerke s' + s; $('stxt').textContent = STXT[s]; $('pinMsg').textContent = ''; });
let offen = false;
$('auge').innerHTML = svg('auge');
$('auge').onclick = () => { offen = !offen; for (const f of ['pin1', 'pin2']) $(f).type = offen ? 'text' : 'password'; $('auge').innerHTML = svg(offen ? 'augeZu' : 'auge'); };

const mitSchutz = () => ['darwin', 'win32', 'android'].includes(platform);
const istFern = () => val('wo') === 'fern', istNiemand = () => val('wo') === 'niemand';
// Freiwillige Teile (23.12.): Messenger und Zeiten beim Schutz, denn nach dem Einrichten des Schutzes bräuchten sie nochmals das
// Administrator-Passwort. Aussehen, Seitenleiste und Touch ID auf der letzten Seite.
const EXTRAS = ['aussehen', 'messenger', 'leiste', 'time', 'privat'];
let mitGeraet = false, extra = '', extraVon = '';
const sichtbar = () => steps.filter(s => !EXTRAS.includes(s.dataset.step) && !(s.dataset.step === 'geraete' && !mitGeraet) && (istNiemand() ? !['pin', 'fern', 'protect', 'remote'].includes(s.dataset.step) : s.dataset.step !== 'niemand') && !(istFern() ? s.dataset.step === 'pin' || s.dataset.step === 'remote' || (s.dataset.step === 'protect' && fernStand !== 'da') : s.dataset.step === 'fern') && !(!mitSchutz() && ['protect', 'remote'].includes(s.dataset.step)));
function show(richtung = 1) {
  const st = steps[i], name = st.dataset.step;
  steps.forEach((s, n) => { s.classList.toggle('on', n === i); s.classList.toggle('gone', richtung > 0 ? n < i : false); });
  if (name === 'ausrichtung') modusTexte();
  if (name === 'schutz') schutzTexte();
  const v = sichtbar().filter(s => s.dataset.step !== 'welcome' && s.dataset.step !== 'done');
  const pos = v.indexOf(st) + 1;
  $('prog').style.visibility = name === 'welcome' || extra ? 'hidden' : 'visible';
  $('barI').style.width = name === 'done' ? '100%' : (pos / (v.length + 1) * 100) + '%';
  $('stepTxt').textContent = name === 'done' ? 'Fertig' : `Schritt ${pos} von ${v.length}`;
  $('back').style.visibility = i > 0 && (!fortsetzen || extra) && name !== 'done' && name !== 'remote' && !(name === 'protect' && protectedNow) ? 'visible' : 'hidden';
  $('next').textContent = { welcome: 'Einverstanden und beginnen', protect: 'Jetzt schützen', remote: remoteDone ? 'Gescannt, weiter' : 'QR-Code anzeigen', done: 'Lumen starten' }[name] || (extra ? 'Übernehmen' : 'Weiter');
  $('next').classList.toggle('hidden', name === 'fern');
  if (name === 'fern') window.lumenFern($('fernBox'), { einrichtung: true, fertig: async () => { fernStand = 'da'; if (steps[i].dataset.step === 'fern' && await speichern()) weiter(); } });
  $('skip').classList.toggle('hidden', !(name === 'fern' || name === 'protect' || (name === 'remote' && !remoteDone)));
  if (name === 'done') { zusammenfassung(); if (istNiemand()) $('doneText').textContent = 'Lumen filtert ab jetzt. Ändern lässt sich alles beim Zahnrad oben in der Leiste.'; k.privatWahl('get').then(r => { if (r && !r.touchId) $('xPrivat').textContent = 'Eigener Code'; }).catch(() => {}); }
  if (name === 'pin') setTimeout(() => $('pin1').focus(), 250);
  if (name === 'leiste') leisteZeigen();
  if (name === 'privat') privatZeigen();
  if (platform === 'android') handyTeile(name);
  vorschlagen(name);
  if (name === 'aussehen') $('fbKj').classList.toggle('hidden', val('ausrichtung') === 'ohne');
  vorschau();
}
// Android: Statt eines Administrator-Passworts schaltet man hier Lumen-Wächter, Löschschutz und Filter ein (android.js)
function handyTeile(name) {
  const box = $('handyTeile'); if (!box || !window.lumenHandySchutz) return;
  if (name !== 'protect') { window.lumenHandySchutz(null); $('next').disabled = false; return; }
  window.lumenHandySchutz(box, st => {
    if (steps[i].dataset.step !== 'protect') return;
    const da = !!(st.waechter && (st.admin || st.play)); $('next').disabled = !da;
    $('protMsg').style.color = '#857a6a'; $('protMsg').textContent = da ? '' : 'Lumen-Wächter und Löschschutz braucht es für den Schutz. Schalte beide ein, dann geht es weiter.';
  });
}
function modusTexte() {
  const ar = val('ausrichtung');
  $('mGlaubeT').textContent = ar === 'ohne' ? 'Sicher surfen und gut durch den Tag' : 'Sicher surfen und im Glauben wachsen';
}
function schutzTexte() {
  $('zStrict').textContent = val('strictness') === 'strict' ? 'Verdeckt auch leicht bekleidete Personen.' : 'Verdeckt nur eindeutige Bilder und Videos.';
  $('zBrowser').textContent = val('blockBrowsers') === 'yes' ? 'Safari, Chrome und andere schliessen sich wieder.' : 'Der Filter wirkt dann nur in Lumen.';
  $('zFilm').textContent = val('streaming') === 'block' ? 'Apple TV, Netflix, VLC und andere.' : 'Lumen kann dort nichts prüfen.';
}
document.addEventListener('click', e => { if (e.target.closest('[data-group]')) { modusTexte(); schutzTexte(); } });
$('schonGeraet').onclick = () => { mitGeraet = true; waehle('geraete', 'ja'); $('gVerbinden').classList.remove('hidden'); $('next').click(); };
$('kopieren').onclick = async () => { try { await navigator.clipboard.writeText(document.querySelector('.frage q').textContent); $('kopieren').textContent = 'Kopiert'; } catch {} };
document.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { extra = b.dataset.x; extraVon = steps[i].dataset.step; i = steps.findIndex(s => s.dataset.step === extra); show(1); });
function extraFertig(ok) { if (ok) document.querySelector(`[data-x="${extra}"]`).classList.add('ok'); extra = ''; i = steps.findIndex(s => s.dataset.step === extraVon); show(-1); }
function weiter() { const v = sichtbar(); i = steps.indexOf(v[v.indexOf(steps[i]) + 1]); show(1); }
function zurueck() { if (extra) return extraFertig(false); const v = sichtbar(); const j = v.indexOf(steps[i]); if (j > 0) { i = steps.indexOf(v[j - 1]); show(-1); } }

function zusammenfassung() {
  const q = quietWert(), m = minutenWert(), msg = msgGewaehlt();
  const N = { whatsapp: 'WhatsApp', telegram: 'Telegram', threema: 'Threema', zoom: 'Zoom' };
  const rows = [
    ['Filter', val('strictness') === 'strict' ? 'Streng' : 'Normal'],
    ['Andere Browser', val('blockBrowsers') === 'yes' ? 'Gesperrt' : 'Erlaubt'],
    ['Film- und Video-Apps', val('streaming') === 'block' ? 'Gesperrt' : 'Erlaubt'],
    ['Vertrauensperson', istNiemand() ? null : istFern() ? (fernStand === 'da' ? 'Verbunden' : 'Bestätigung fehlt noch') : 'Dabei']
  ];
  if (!istNiemand()) rows.push(['Schutz gegen Entfernen', protectedNow ? 'Eingerichtet' : null]);
  $('sum').innerHTML = rows.map(([a, b]) => `<li><span>${a}</span>${b ? `<b>${b}</b>` : `<b class="offen">${a === 'Vertrauensperson' ? 'Noch offen, Lumen hilft dir suchen' : 'Später in den Einstellungen'}</b>`}</li>`).join('');
}

async function saveAll() {
  const quiet = quietWert().split('-');
  // Mit dem Abgleich verbunden: eigene gesperrte Apps vom anderen Gerät behalten, nur die Wahl hier dazu
  const gewaehlt = [...(val('blockBrowsers') === 'yes' ? BROWSERS : []), ...(val('streaming') === 'block' ? [...STREAMING, ...(platform === 'android' ? STREAMING_HANDY : [])] : []), ...msgGewaehlt().flatMap(m => MSG_APPS[m])];
  const vorgaben = new Set([...BROWSERS, ...STREAMING, ...Object.values(MSG_APPS).flat()]);
  const patch = {
    strictness: val('strictness'),
    blockedApps: abgeglichen ? [...new Set([...(abgeglichen.blockedApps || []).filter(a => !vorgaben.has(a)), ...gewaehlt])] : gewaehlt,
    messenger: msgGewaehlt(), telegramNurKontakte: $('tgKontakte').checked,
    modus: val('modus'),
    quietFrom: quiet[0] || '', quietTo: quiet[1] || '',
    browserMinutes: minutenWert(),
    setupDone: true
  };
  return k.settings('save', istFern() ? { patch, newPin: '', fern: fernStand === 'da' } : { patch, newPin: istNiemand() ? '' : $('pin1').value });
}

// Touch ID / Code: selbst wählen, was geschützt ist (19.12.). Passwörter immer, nicht abwählbar.
let pvGew = null, pvTouch = true;
const PV_STANDARD = ['tagebuch', 'notizen', 'dateitresor', 'haushalt', 'kontakte', 'passwoerter', 'profil', 'mail', 'verlauf', 'sicherung'];
async function privatZeigen() {
  if (pvGew) return;
  let info = null; try { info = await k.privatWahl('get'); } catch {}
  if (!info) { $('pvWahl').textContent = ''; return; }
  pvTouch = info.touchId; if (!pvTouch) { $('pvTitel').textContent = 'Was soll dein Code schützen?'; $('pvLead').textContent = 'Diese Bereiche gehen erst mit deinem eigenen Code oder dem Passwort deines Mac-Kontos auf, damit niemand am Mac hineinschaut. Du kannst das jederzeit ändern.'; }
  pvGew = info.bereiche.filter(b => b.fest || PV_STANDARD.includes(b.k)).map(b => b.k);
  const box = $('pvWahl'); box.textContent = '';
  const zahl = () => { $('pvZahl').textContent = `${pvGew.length} gewählt · Passwörter sind immer geschützt`; };
  for (const b of info.bereiche) {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'pv' + (b.fest ? ' fest' : '');
    el.setAttribute('aria-pressed', String(pvGew.includes(b.k))); el.append(b.t);
    if (b.fest) { const sm = document.createElement('small'); sm.textContent = 'immer'; el.append(sm); el.setAttribute('aria-disabled', 'true'); }
    else el.onclick = () => { pvGew = pvGew.includes(b.k) ? pvGew.filter(x => x !== b.k) : [...pvGew, b.k]; el.setAttribute('aria-pressed', String(pvGew.includes(b.k))); zahl(); vorschau(); };
    box.append(el);
  }
  zahl(); vorschau();
}
// Seitenleiste wählen (Aufräumen 19.12.): Messenger aus dem Schritt davor kommen dazu
let leisteW = null;
function leisteZeigen() {
  const m = msgGewaehlt();
  if (!leisteW) leisteW = window.lumenLeisteWahl($('leisteWahl'), { messenger: m, gewaehlt: leisteVorschlag(), onChange: l => { $('leisteZahl').textContent = `${l.length} gewählt · jederzeit änderbar`; vorschau(); } });
  else leisteW.messenger(m);
}
// Schon ein anderes Gerät? (2.24) Verbinden mit dem Ersatz-Code; der Schutz kommt mit, ausser «eigener Schutz»
let abgeglichen = null, verbunden = false;
function ausAbgleich(s) { // Wahl in den Schritten so vorbelegen, wie der Schutz von den anderen Geräten ist
  abgeglichen = s;
  waehle('strictness', s.strictness === 'normal' ? 'normal' : 'strict');
  waehle('blockBrowsers', (s.blockedApps || []).includes('Safari') ? 'yes' : 'no');
  waehle('streaming', (s.blockedApps || []).includes('Netflix') ? 'block' : 'allow');
  if (s.modus === 'glaube' || s.modus === 'kampf') waehle('modus', s.modus);
  document.querySelectorAll('#msgWahl .m').forEach(b => b.classList.toggle('sel', (s.messenger || []).includes(b.dataset.m)));
  $('tgZeile').classList.toggle('hidden', !msgGewaehlt().includes('telegram')); $('tgKontakte').checked = s.telegramNurKontakte !== false;
  const q = s.quietFrom && s.quietTo ? s.quietFrom + '-' + s.quietTo : '';
  if (document.querySelector(`[data-group="quiet"] [data-value="${q}"]`)) waehle('quiet', q); else if (q) { waehle('quiet', 'eigen'); $('qEigen').classList.remove('hidden'); $('qVon').value = s.quietFrom; $('qBis').value = s.quietTo; }
  const m = String(s.browserMinutes || 0);
  if (document.querySelector(`[data-group="minutes"] [data-value="${m}"]`)) waehle('minutes', m); else { waehle('minutes', 'eigen'); $('mEigen').classList.remove('hidden'); $('mStd').value = String(s.browserMinutes / 60).replace('.', ','); }
  ['messenger', 'time'].forEach(n => besucht.add(n)); // keine Vorschläge über die übernommene Wahl
}
async function geraeteVerbinden() {
  const satz = $('gSatz').value;
  if (!satz) { $('gMsg').textContent = 'Bitte den Ersatz-Code eingeben.'; return false; }
  $('next').disabled = true; $('gMsg').style.color = '#857a6a'; $('gMsg').textContent = 'Verbinde und hole deine Inhalte …';
  try {
    if (val('schutzWahl') === 'eigen') await k.abgleich('bereich', { name: 'schutz', an: false });
    const r = await k.abgleich('einrichten', { satz, wiederholung: satz });
    if (!r || !r.ok) { $('gMsg').style.color = ''; $('gMsg').textContent = (r && r.error) || 'Das hat nicht geklappt.'; return false; }
    verbunden = true;
    if (val('schutzWahl') === 'gleich') ausAbgleich(await k.settings('get'));
    $('gSatz').value = ''; $('gMsg').textContent = ''; return true;
  } finally { $('next').disabled = false; }
}
// Speichern, sobald klar ist, wer das Passwort hütet. Was nicht eigens gewählt wurde, gilt so, wie Lumen es vorschlägt.
async function speichern() {
  $('next').disabled = $('skip').disabled = true;
  try {
    if (istNiemand()) { fernStand = ''; await k.settings('fern', { cmd: 'weg' }); }
    try { await k.leiste('setzen', leisteW ? leisteW.wahl() : leisteVorschlag()); await k.privatWahl('setzen', pvGew || PV_STANDARD); } catch {}
    const r = await saveAll();
    if (r && r.ok) return true;
    const wo = istFern() ? document.querySelector('#fernBox .fernmsg') : $(istNiemand() ? 'nMsg' : 'pinMsg');
    if (wo) wo.textContent = (r && r.error) || 'Konnte nicht speichern.';
    return false;
  } finally { $('next').disabled = $('skip').disabled = false; }
}
$('next').onclick = async () => {
  const name = steps[i].dataset.step;
  if (name === 'geraete' && val('geraete') === 'ja' && !verbunden && !(await geraeteVerbinden())) return;
  if (name === 'welcome' && $('vorname').value.trim()) k.look('set', { name: $('vorname').value.trim() });
  if (name === 'ausrichtung') {
    const ar = val('ausrichtung'); k.look('set', { ausrichtung: ar });
  }
  if (name === 'aussehen') {
    if (val('ausrichtung') === 'ohne' && val('farbe') === 'kirchenjahr') document.querySelector('[data-group="farbe"] [data-value="gold"]').click();
    k.look('set', { thema: val('thema'), farbe: val('farbe') });
  }
  if (name === 'pin') {
    const a = $('pin1').value, b = $('pin2').value;
    if (a.length < 10) return ($('pinMsg').textContent = 'Bitte mindestens 10 Zeichen.');
    if (a !== b) return ($('pinMsg').textContent = 'Die beiden Eingaben stimmen nicht überein.');
    $('pinMsg').textContent = '';
  }
  if ((name === 'pin' || name === 'niemand') && !(await speichern())) return;
  if (name === 'protect') {
    $('next').disabled = true; $('protMsg').style.color = '#857a6a'; $('protMsg').textContent = 'Warte auf das Administrator-Passwort …';
    const r = await k.settings('protect');
    $('next').disabled = false;
    if (!r.ok) { $('protMsg').style.color = ''; $('protMsg').textContent = r.error; return; }
    $('protMsg').textContent = ''; protectedNow = true;
  }
  if (name === 'remote' && !remoteDone) {
    $('next').disabled = true; $('remoteMsg').textContent = '';
    const r = await k.settings('remoteSetup');
    $('next').disabled = false;
    if (!r || !r.ok) { $('remoteMsg').textContent = (r && r.error) || 'Nicht möglich. Das geht auch später in den Einstellungen.'; return; }
    window.lumenQR($('qr'), r.begleiter || r.uri); $('qrKey').textContent = r.key;
    $('qrWechsel').onclick = ev => {
      ev.preventDefault();
      const app = $('qrWechsel').dataset.app !== '1'; $('qrWechsel').dataset.app = app ? '1' : '';
      window.lumenQR($('qr'), app ? r.uri : (r.begleiter || r.uri));
      $('qrLumen').classList.toggle('hidden', app); $('qrCodeApp').classList.toggle('hidden', !app);
      $('qrWechsel').textContent = app ? 'Lieber den Lumen Begleiter?' : 'Lieber eine Code-App wie Google Authenticator?';
    };
    $('qrBox').classList.remove('hidden'); remoteDone = true; return show(0);
  }
  if (name === 'leiste' && leisteW) { try { await k.leiste('setzen', leisteW.wahl()); } catch {} }
  if (name === 'privat' && pvGew) { try { await k.privatWahl('setzen', pvGew); } catch {} }
  if (name === 'done') return k.ui('closeWizard');
  if (extra) return extraFertig(true);
  weiter();
};
$('skip').onclick = async () => {
  const name = steps[i].dataset.step;
  if (name === 'fern') { fernStand = 'offen'; $('doneText').textContent = 'Lumen filtert ab jetzt. Sobald die Bestätigung deiner Vertrauensperson da ist, öffne sie in Lumen.'; if (await speichern()) weiter(); return; }
  if (name === 'protect') $('doneText').textContent = 'Lumen filtert ab jetzt. Den Schutz gegen Entfernen kannst du später beim Zahnrad oben in der Leiste einrichten.';
  i = steps.findIndex(s => s.dataset.step === 'done'); show(1);
};
$('back').onclick = zurueck;
$('nbLesen').onclick = () => { const f = $('nbFenster'); f.querySelector('iframe').src = 'datenschutz.html#nutzung'; f.showModal(); };
$('nbZu').onclick = () => $('nbFenster').close();
// Vertrauensperson ohne eigenen Schutz: direkt zu «Ich begleite» (Einrichten geht später jederzeit über die Einstellungen)
$('nurBegleiten').onclick = () => k.ui('nurBegleiten');
$('kindAuf').onclick = () => k.ui('kindEinrichten'); // Eltern richten das Handy ihres Kindes ein (kind.html)
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !$('next').disabled && !$('next').classList.contains('hidden') && document.activeElement.tagName !== 'BUTTON') $('next').click(); });
k.settings('get').then(async s => {
  platform = s.platform; $('kindAuf').classList.toggle('hidden', platform !== 'android');
  if (fortsetzen && platform === 'android') {
    const f = await k.settings('fern', { cmd: 'stand' }).catch(() => null);
    if (f && f.stand === 'bestaetigt') { waehle('wo', 'fern'); fernStand = 'da'; } // Vertrauensperson per Link verbunden: kein eigener Freigabe-Code nötig
    i = steps.findIndex(x => x.dataset.step === 'protect'); $('sum').classList.add('hidden');
  }
  if (s.festplatte === false) { $('fvHint').classList.remove('hidden'); if (s.platform === 'win32') $('fvName').textContent = 'BitLocker'; }
  show();
});
$('fvLink').onclick = e => { e.preventDefault(); k.settings('openFileVault'); };
show();

// Sprache gleich auf der Willkommensseite wählen; Lumen lädt die Seite danach in der neuen Sprache
(function () {
  const box = $('sprache'); if (!box) return;
  const markieren = l => box.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === l));
  markieren(window.LUMEN_LANG || 'de');
  box.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b || b.dataset.v === (window.LUMEN_LANG || 'de')) return; markieren(b.dataset.v); k.look('set', { sprache: b.dataset.v }); });
})();
