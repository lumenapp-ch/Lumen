const $ = id => document.getElementById(id);
// Suchfeld: Die Schutzregeln der Lumen-Seiten (CSP «form-action 'none'») verbieten Formulare nach aussen, darum hier selbst öffnen.
// Adressen wie «srf.ch» öffnen direkt, gleich wie oben in der Adresszeile (toUrl in main.js); den Filter prüft main.js beim Laden.
const suchen = e => {
  e.preventDefault();
  const q = e.target.querySelector('input').value.trim();
  if (q) location.href = /^https?:\/\//i.test(q) ? q : /^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(q) ? 'https://' + q : 'https://www.google.com/search?safe=active&q=' + encodeURIComponent(q);
};
$('suche').onsubmit = suchen;
const now = new Date(), h = now.getHours();
const GRUSS0 = () => h < 11 ? 'Guten Morgen' : h < 14 ? (window.lumenAusrichtung === 'ohne' ? 'Guten Mittag' : 'Gesegneten Mittag') : h < 18 ? 'Guten Nachmittag' : 'Guten Abend';
window.lumenGruss = name => { $('greet').textContent = (window.t ? window.t(GRUSS0()) : GRUSS0()) + (name ? ', ' + name : ''); };
window.lumenGruss(window.lumenName || '');
$('date').textContent = now.toLocaleDateString((window.LUMEN_LOCALE || 'de-CH'), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const L = window.lumenStart;

// Heute-Karte je Ausrichtung: katholisch = Kirchenjahr + Heilige des Tages, christlich = Bibellese, ohne = Gedanke für heute
let kj = null;
const KJF = { w: '#fff', r: '#c0493a', g: '#5f9b4f', v: '#7b4f9e', ro: '#e7a3b8', s: '#222' };
const chipsSetzen = l => { const m = $('mehr'); m.querySelectorAll('span').forEach(x => x.remove()); for (const c of l.slice().reverse()) { const sp = document.createElement('span'); sp.textContent = c; m.prepend(sp); } };
async function heuteKarte() {
  const ar = window.lumenAusrichtung || 'katholisch';
  kj = window.lumenJahr ? lumenJahr(now, ar) : (window.lumenKirchenjahr ? lumenKirchenjahr(now) : null);
  const kjEl = $('kj'); kjEl.textContent = '';
  if (kj) {
    if (kj.farbCode) { const i = document.createElement('i'); i.style.background = KJF[kj.farbCode] || '#fff'; kjEl.append(i); }
    // Das Fest steht nur hier, wenn der Name darunter ein anderer ist. Auf schmalen Bildschirmen bleibt nur die Zeit im Kirchenjahr, der Rest steht auf der Seite «Heute»
    const t = p => window.t ? window.t(p) : p, H = ar === 'katholisch' ? lumenHeiliger(now) : null, name = H ? H[0] : kj.fest, mehr = [];
    if (kj.fest && kj.fest !== 'Sonntag' && kj.rang && kj.rang !== 'G' && kj.fest !== name) mehr.push(kj.fest); if (kj.fasten) mehr.push(kj.fasten); if (kj.extra) mehr.push(kj.extra);
    kjEl.append(t(kj.zeit)); if (mehr.length) { const z = document.createElement('span'); z.className = 'zus'; z.textContent = ' · ' + mehr.map(t).join(' · '); kjEl.append(z); }
  }
  $('hText').style.webkitLineClamp = '';
  const weiter = $('mehr').querySelector('b').firstChild;
  if (ar === 'ohne' && window.lumenGedanke) {
    const g = lumenGedanke(now);
    $('hName').textContent = g.titel; $('hText').textContent = '«' + g.zitat + '» ' + g.text;
    chipsSetzen(['Gedanke', 'Frage für heute', '1 Minute Stille']); weiter.textContent = 'Mehr dazu ';
  } else if (ar === 'christlich') {
    $('hName').textContent = kj && kj.fest && kj.fest !== 'Sonntag' ? kj.fest : 'Bibellese für heute';
    chipsSetzen(['Lesung', 'Psalm', 'Evangelium']); weiter.textContent = 'Bibel lesen ';
    const L = lumenLesungen(now, ar), ev = L && L.r.find(r => r[0] === 'ev');
    $('hText').textContent = ev ? 'Evangelium: ' + ev[1] : 'Lies heute einen Abschnitt aus der Bibel.';
    if (ev && ev[2] && ev[3] && ev[3].length) try {
      const data = await (await fetch(`bibel/${ev[2]}.json`)).json(), [c1, v1, c2, v2] = ev[3][0], ch = new Map(data);
      let t = ''; for (const [v, x] of (ch.get(c1) || [])) if (v >= v1 && (c1 !== c2 || v <= v2) && t.length < 260) t += x.replace(/\s*\[[^\]]*\]\s*/g, ' ') + ' ';
      if (t) $('hText').textContent = ev[1] + ': «' + t.trim().replace(/[,;:]$/, '') + (t.length >= 260 ? ' …' : '') + '»';
    } catch {}
  } else {
    const H = lumenHeiliger(now), LT = lumenLesungen(now, ar), ev = LT && LT.r.find(r => r[0] === 'ev');
    if (H) { $('hName').textContent = H[0]; $('hText').textContent = H[1] || (ev ? 'Evangelium: ' + ev[1] : ''); }
    else if (kj) { $('hName').textContent = kj.fest || kj.zeit; $('hText').textContent = ''; }
    chipsSetzen(lumenMesse(ar) === '1962' ? [lumenLesungsname(LT.r.find(r => r[0] === 'l1')), 'Evangelium'] : ['Lesung', 'Psalm', 'Evangelium']); weiter.textContent = 'Heute lesen ';
  }
  { const n = $('hName').textContent; $('hName').classList.toggle('lang', (window.t ? window.t(n) : n).length > 22); } // lange Festnamen etwas kleiner, damit das Bild sichtbar bleibt
  // Bild dazu: Weihnachten zur Krippe, sonst täglich ein anderes
  const w = (now.getMonth() === 11 && now.getDate() > 23) || (now.getMonth() === 0 && now.getDate() < 7);
  const l = ar === 'ohne' ? ['himmel-weite', 'himmel-wiese-unter-weitem-himmel', 'meer-ostsee-am-abend'] : ar === 'christlich' ? (w ? ['kirche-krippe'] : ['kirche-bibel-kreuz', 'kirche-kerze'])
    : w ? ['kunst-heilige-familie', 'kirche-krippe'] : ['kunst-bunte-kirchenfenster', 'kirche-opferkerzen', 'kirche-meer-von-kerzen'], b = l[Math.floor((now - now.getTimezoneOffset() * 6e4) / 864e5) % l.length];
  $('heuteCard').style.setProperty('background-image', `url("bilder/${b}.jpg"), url("bilder/${b}-klein.jpg")`, 'important');
  if (window.lumenPatronFest) window.lumenPatronFest(window.lumenPatron);
}
if (window.lumenAdventskranz) { const kr = lumenAdventskranz(now, 'B'); if (kr) $('frage').insertAdjacentHTML('afterend', kr); }
heuteKarte();
$('heuteCard').onclick = e => { e.preventDefault(); L && L.heute && L.heute(); };
$('statBtn').onclick = e => { e.stopPropagation(); L && L.statistik && L.statistik(); };
const kursOeffnen = () => L && L.programm && L.programm();
// Symbole unter der Heute-Karte öffnen die Bereiche direkt
let startZahl = {};
async function symbole() {
  $('wegIc').className = window.LUMEN_TON.weg; $('wegIc').innerHTML = window.lumenSvg('weg', 24);
  const links = (L && L.leiste && await L.leiste()) || []; // unten steht nur, was weder in der Seitenleiste noch als Karte oben da ist
  const l = window.lumenArStart((L && L.symbole && await L.symbole()) || window.LUMEN_START_STANDARD).filter(k => !(k === 'heute' && kachelWahl().includes('heute')) && !(k === 'programm' && kachelWahl().includes('kurs')) && !links.includes(k));
  $('symbole').innerHTML = l.map(k => `<a class="ic${(window._ruht || []).includes(k) ? ' ruht' : ''}" href="#" data-seite="${k}"${k === 'programm' ? ' id="progTile"' : ''}><div class="${window.LUMEN_TON[k]}">${window.lumenSvg(k, 24)}</div>${k === 'programm' ? '<i class="dotp" id="prgDot"></i>' : ''}${startZahl[k] ? `<i class="nz">${startZahl[k] > 99 ? '99+' : startZahl[k]}</i>` : ''}${window.LUMEN_NAMEN[k]}</a>`).join('');
  if ($('prgDot')) $('prgDot').style.display = window._prgPunkt ? 'block' : 'none';
  for (const a of document.querySelectorAll('.ic[data-seite]')) a.onclick = e => { e.preventDefault(); L && L.seite && L.seite(a.dataset.seite); };
}
kachelnOrdnen(); symbole();
// Neue Nachrichten als Zahl auf den Symbolen (Mail, WhatsApp, Telegram, Threema), alle 15 Sekunden nachgeführt
async function startNachr() { const z = (L && L.nachrichten && await L.nachrichten()) || {}; if (JSON.stringify(z) !== JSON.stringify(startZahl)) { startZahl = z; symbole(); } }
// Über Mitternacht offen geblieben (am iPhone üblich): neu laden, sonst stehen Datum, Gruss und Heiliger von gestern neben der Säule von heute. Wer gerade schreibt, wird nicht gestört.
const neuerTag = () => {
  const feld = document.activeElement, schreibt = feld && /^(INPUT|TEXTAREA)$/.test(feld.tagName) && feld.value;
  if (!document.hidden && !schreibt && new Date().toDateString() !== now.toDateString()) location.reload();
};
setInterval(neuerTag, 15000); document.addEventListener('visibilitychange', neuerTag);
startNachr(); setInterval(() => { if (!document.hidden) startNachr(); }, 15000); document.addEventListener('visibilitychange', () => { if (!document.hidden) startNachr(); });
$('anpassen').onclick = e => { e.preventDefault(); L && L.seite && L.seite('werkzeuge'); };

// Wort für heute als Band unten (bei «christlich» nur Bibel, bei «ohne» als Weisheit)
function wortBand() {
  const ar = window.lumenAusrichtung || 'katholisch';
  let w = lumenWord();
  // Ohne Konfession: eine zweite Lebensweisheit aus der Gedanken-Sammlung (nicht dieselbe wie auf der Karte)
  if (ar === 'ohne' && window.LUMEN_GEDANKEN) { const G = window.LUMEN_GEDANKEN, n = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 0, 1)) / 864e5) + 35, g = G[((n % G.length) + G.length) % G.length], m = /^(\d? ?[A-ZÄÖÜ][a-zäöü]*) (\d+),(\d+)/.exec(g[2]); w = { text: g[1], ref: g[2], bible: m ? '#' + encodeURIComponent(m[1]) + '/' + m[2] + '/' + m[3] : null }; }
  if (window._meinWort) w = window._meinWort; // selbst gewählter Vers (Zwei-Finger-Klick in der Bibel)
  document.querySelector('.band').setAttribute('aria-label', (window.t || String)({ katholisch: 'Wort für heute', christlich: 'Bibelwort für heute', ohne: 'Weisheit für heute' }[ar]));
  const q = $('verse'), wort = document.createElement('span'); wort.textContent = window.zitat(w.text); q.textContent = ''; q.append(wort);
  const c = document.createElement('cite');
  if (w.bible) { const a = document.createElement('a'); a.href = 'lumen://app/bibel.html' + w.bible; a.textContent = (ar === 'ohne' ? 'Bibel, ' : '') + w.ref + (ar === 'katholisch' && (window.LUMEN_LANG || 'de') === 'de' ? ' (Allioli)' : ''); c.append(a); } else c.textContent = w.ref;
  q.append(c);
}
wortBand();
if (L && L.meinWort) L.meinWort().then(w => { if (w && w.text) { window._meinWort = { text: w.text, ref: w.ref, bible: w.bible }; wortBand(); } }).catch(() => {});
// Wechsel der Ausrichtung: Karte, Band, Symbole und Tageszeile neu
document.addEventListener('lumen-ausrichtung', () => { heuteKarte(); wortBand(); symbole(); refresh(); ermutigung(); });
document.addEventListener('lumen-symstil', () => symbole()); // App- oder Linien-Symbole (21.12.)

const PHASES = [[1, 3, 'Der Anfang'], [4, 14, 'Die ersten zwei Wochen'], [15, 30, 'Falsche Sicherheit'], [31, 90, 'Neue Gewohnheiten festigen'], [91, 1e9, 'Freiheit leben']];
$('openDiary').onclick = () => L && L.openDiary();

function ermutigung() {
  if (!L || !L.ermutigung) return;
  L.ermutigung().then(e => {
    $('erm').classList.toggle('hidden', !e); if (!e) return;
    $('ermV').textContent = 'Von ' + (e.v || 'deiner Vertrauensperson'); $('ermT').textContent = e.t;
    ermAntworten(e);
  });
}
// Antworten mit einem Tipp: direkt aufs Handy der Vertrauensperson, wenn es verbunden ist, sonst als fertige Nachricht zum Schicken
const ERM_ANTWORT = {
  danke: ['Danke', 'Danke geschickt', 'Danke für deine Worte! Sie tun mir gut.'],
  gebet: ['Bete für mich', 'Gebetsbitte geschickt', 'Danke für deine Worte! Bitte bete für mich.'],
  reden: ['Melde dich bei mir', 'Bitte geschickt', 'Danke für deine Worte! Magst du dich bei mir melden?']
};
let ermStand = '';
function ermAntworten(e) {
  const A = $('ermA'), W = $('ermW'), T = x => (window.t ? window.t(x) : x);
  const arten = ['danke', window.lumenAusrichtung === 'ohne' ? 'reden' : 'gebet'], da = e.geschickt || [];
  const stand = JSON.stringify([e.at, arten, da, !!e.push]); if (!L.ermutigungAntwort || stand === ermStand) return; ermStand = stand;
  A.replaceChildren(); W.replaceChildren(); W.classList.add('hidden');
  const knopf = (txt, tun) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.onclick = () => tun(b); return b; };
  const hinweis = txt => { const s = document.createElement('small'); s.setAttribute('role', 'status'); s.textContent = txt; return s; };
  const wege = (art, b) => { // selbst schicken: Lumen legt nur den Text bereit
    const text = T(ERM_ANTWORT[art][2]), offen = b.getAttribute('aria-expanded') === 'true';
    A.querySelectorAll('button').forEach(x => x.setAttribute('aria-expanded', String(x === b && !offen)));
    W.classList.toggle('hidden', offen); if (offen) return;
    const weg = w => () => L.ermutigungAntwort({ art, weg: w, text }).then(r => { if (r && r.kopiert) { W.querySelectorAll('small').forEach(x => x.remove()); W.append(hinweis('Kopiert. Füg es in eine Nachricht ein.')); } });
    const sms = /Win/.test(navigator.platform) ? [] : [knopf('SMS', weg('sms'))]; // «Nachrichten» gibt es nur auf Apple-Geräten
    W.replaceChildren(hinweis('Wie möchtest du es schicken?'), knopf('WhatsApp', weg('whatsapp')), ...sms, knopf('E-Mail', weg('mail')), knopf('Kopieren', weg('kopie')));
  };
  for (const art of arten) {
    const b = knopf(ERM_ANTWORT[art][da.includes(art) ? 1 : 0], async () => {
      if (window.lumenIOS && !e.push) { await L.ermutigungAntwort({ art, weg: 'teilen', text: T(ERM_ANTWORT[art][2]) }); return ermutigung(); }
      if (!e.push) return wege(art, b);
      b.disabled = true; b.textContent = 'Wird gesendet …';
      const r = await L.ermutigungAntwort({ art, weg: 'push', text: T(ERM_ANTWORT[art][2]) }).catch(() => null);
      if (r && r.ok) return ermutigung();
      b.disabled = false; b.textContent = ERM_ANTWORT[art][0]; wege(art, b); // Wächter antwortet nicht: von Hand schicken
    });
    if (da.includes(art)) b.disabled = true;
    A.append(b);
  }
}
$('ermX').onclick = () => { $('erm').classList.add('hidden'); L && L.ermutigungWeg && L.ermutigungWeg(); };
ermutigung(); window.addEventListener('focus', ermutigung);

// Noch keine Vertrauensperson: einmal pro Woche eine ruhige Frage (main.js, vpFrage)
function vpFrage(tun) { if (L && L.vpFrage) Promise.resolve(L.vpFrage(tun)).then(da => $('vpf').classList.toggle('hidden', da !== true || !!tun)).catch(() => {}); }
$('vpfJa').onclick = () => vpFrage('oeffnen');
$('vpfNein').onclick = () => vpFrage('spaeter');
vpFrage(); window.addEventListener('focus', () => vpFrage());

// ---- «Mein Tagesablauf»: die Karte «Dein Tag» zeigt, was gerade dran ist; auf Wunsch wird daraus eine ganze ruhige Seite ----
const TAG_BILD = { morgen: 'himmel-sonnenaufgang', arbeit: 'himmel-weite', abend: 'meer-ostsee-am-abend', ruhetag: 'himmel-wiese-unter-weitem-himmel' };
const neu = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const taTun = (cmd, arg) => L && L.tag && Promise.resolve(L.tag(cmd, arg)).then(refresh);
let taAlt = '';
function taKnopf(txt, cls, fn) { const b = neu('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; }
const taRuheKnopf = tag => tag.ausnahme ? taKnopf('Wieder ruhen lassen', 'talink', () => taTun('zu')) : taKnopf('Kurz öffnen', 'talink', () => taTun('kurz'));
function tagZeigen(tag) {
  const an = !!(tag && tag.karte), s = JSON.stringify(tag || null) + (window.lumenName || '');
  if (s === taAlt) return; taAlt = s;
  const ganz = an && tag.ansicht === 'seite', box = $('ta'), g = $('ganz');
  $('today').classList.toggle('ta', an); box.classList.toggle('hidden', !an); g.classList.toggle('hidden', !ganz);
  document.querySelector('.page').inert = ganz;
  for (const a of document.querySelectorAll('.ic[data-seite]')) a.classList.toggle('ruht', !!(an && tag.ruhtSeiten.includes(a.dataset.seite)));
  window._ruht = an ? tag.ruhtSeiten : []; // auch für neu gezeichnete Symbole
  box.textContent = ''; const q2 = g.querySelector('input'), getippt = q2 ? q2.value : '';
  if (!an) { g.textContent = ''; return; }
  const k = tag.karte;
  if (k.teil !== 'ruhetag' && k.balken.length > 1) { const b = neu('div', 'tabalken'); for (const x of k.balken) b.append(neu('i', x === k.teil ? 'on' : '')); box.append(b); }
  const lab = neu('div', 'label', k.label); lab.append(neu('span', '', k.bis)); box.append(lab, neu('h3', '', k.titel));
  for (const p of k.punkte) {
    const z = neu('div', 'tap' + (p.ok ? ' ok' : p.jetzt ? ' jetzt' : '')), kr = taKnopf('', 'kr', () => taTun('haken', p.k)); kr.disabled = !p.hak;
    kr.innerHTML = '<i><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>';
    kr.setAttribute('aria-pressed', String(!!p.ok)); kr.setAttribute('aria-label', p.t);
    const tx = taKnopf('', 'tx', () => taTun('punkt', p.k)), b = neu('b', '', p.t); tx.disabled = !p.ziel; if (p.eigen) b.translate = false; tx.append(b, neu('small', '', p.s)); z.append(kr, tx); box.append(z);
  }
  if (k.knopf) box.append(taKnopf(k.knopf.t, 'big', () => taTun('punkt', k.knopf.k)));
  if (tag.ruhe || tag.ausnahme) { const r = neu('div', 'taruhe'); r.append(neu('span', '', tag.ruhe || 'Für jetzt geöffnet'), taRuheKnopf(tag)); box.append(r); }
  if (tag.ganz && !ganz) box.append(taKnopf('Ruhige Seite zeigen', 'talink', () => taTun('gewohnt', false)));
  if (!ganz) { g.textContent = ''; return; }
  const fokus = g.contains(document.activeElement) || document.activeElement === $('q') || document.activeElement === document.body;
  g.textContent = ''; g.style.backgroundImage = `url("bilder/${TAG_BILD[k.teil]}.jpg"), url("bilder/${TAG_BILD[k.teil]}-klein.jpg")`;
  const p = k.punkte.find(x => x.jetzt), name = window.lumenName || '', sos = taKnopf('Hilfe im Moment der Versuchung', 'sos nur-kampf', () => L && L.sos());
  const gl = neu('div', 'gl'); gl.append(neu('span', '', k.label), ' · ', neu('span', '', k.bis));
  g.append(sos, gl, neu('h1', '', $('greet').textContent));
  const h2 = neu('h2', '', p ? p.t : k.titel); if (p && p.eigen) h2.translate = false;
  g.append(h2, neu('p', '', p ? p.s : ''));
  if (k.knopf) g.append(taKnopf(k.knopf.t, 'big', () => taTun('punkt', k.knopf.k)));
  const z = neu('div', 'gz'); if (p && p.hak) z.append(taKnopf('Als erledigt abhaken', '', () => taTun('haken', p.k)));
  if (tag.ruht.length || tag.ausnahme) { const b = taRuheKnopf(tag); b.className = ''; if (tag.ruhe) b.title = tag.ruhe; z.append(b); }
  z.append(taKnopf('Gewohnte Startseite zeigen', '', () => taTun('gewohnt', true))); g.append(z);
  const f = neu('form'), q = neu('input'); q.placeholder = 'Im Web suchen'; q.setAttribute('aria-label', 'Im Web suchen'); q.value = getippt || $('q').value; f.onsubmit = suchen; f.append(q); g.append(f);
  if (fokus && !window.lumenIOS) q.focus();
}
// Die zwei grossen Kacheln (Wunsch 24.12.): Säule des Tages und Tagesheiliger, oder statt einer davon der eigene Kurs. Wahl unter «Darstellung», zuerst die grosse.
// Auf Kindergeräten bleibt es bei der Voreinstellung.
function kachelWahl() {
  const w = String(window.lumenKacheln || '').split('-');
  return !document.documentElement.classList.contains('kind') && w.length === 2 && w[0] !== w[1] && w.every(k => ['saeule', 'heute', 'kurs'].includes(k)) ? w : ['saeule', 'heute'];
}
function kachelnOrdnen() {
  const w = kachelWahl(), da = { saeule: $('sk'), heute: $('heuteCard'), kurs: $('kk') };
  for (const [k, e] of Object.entries(da)) { e.classList.toggle('kaus', !w.includes(k)); e.classList.toggle('kgross', k === w[0]); e.classList.toggle('kklein', k === w[1]); }
  if ($('links').children[0] !== da[w[0]] || $('links').children[1] !== da[w[1]]) $('links').prepend(da[w[0]], da[w[1]]); // auch für Tastatur und VoiceOver in dieser Reihenfolge
}
window.lumenKachelnNeu = () => { kachelnOrdnen(); symbole(); refresh(); };
function kachelFuellen(k, oben, name, text, { eigen, ok, knopf, bild, ort, tun }) {
  k.style.setProperty('background-image', `url("bilder/${bild}.jpg"), url("bilder/${bild}-klein.jpg")`, 'important'); k.style.setProperty('background-position', ort || 'center', 'important');
  const ja = neu('span', 'ja'); ja.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'; ja.append(neu('span', '', 'Gemacht'));
  const t = neu('span', 't', text); if (eigen) t.translate = false;
  k.onclick = tun; k.replaceChildren(neu('span', '', oben), neu('b', '', name), t, ok ? ja : neu('span', 'auf', knopf || 'Öffnen'));
}
// Mein Kurs: wie bei der Säule ohne Zahl und Titel des Tages, die sieht man erst nach dem Öffnen
let kkAlt = '';
function kursZeigen(p) {
  const stand = JSON.stringify(p ? [p.id, p.titel, p.fertig, p.erledigt] : 0); if (stand === kkAlt) return; kkAlt = stand;
  if (!p) return kachelFuellen($('kk'), 'Mein Kurs', 'Finde deinen Weg', 'Jeden Tag ein kleiner Schritt.', { knopf: 'Kurse ansehen', bild: window.lumenSaeulen.kursBild({}), tun: kursOeffnen });
  kachelFuellen($('kk'), 'Mein Kurs', p.titel, p.fertig ? 'Deine Urkunde wartet' : p.erledigt ? '' : 'Dein Schritt für heute ist bereit.', { ok: !p.fertig && p.erledigt, bild: window.lumenSaeulen.kursBild(p), tun: kursOeffnen });
}
// Säule des Tages: ein kleiner Schritt mit Bild, Antippen öffnet saeule.html. Auf Kindergeräten bleibt die Karte weg.
let skAlt = '';
// Wer «90 Tage Freiheit» geht, sieht hier stattdessen (ausser «Mein Kurs» steht als eigene Kachel da) den Tag dieses Weges mit der Säule der Woche, damit nichts doppelt steht.
function saeuleZeigen(x, weg) {
  const an = !!window.lumenSaeulen && !document.documentElement.classList.contains('kind'), k = $('sk');
  k.classList.toggle('hidden', !an); if (!an) return;
  const w = weg && window.lumenSaeulen.weg(weg.n, window.lumenAusrichtung);
  const ein = w ? { ok: weg.erledigt } : x || {}, s = w ? { ...w, schritt: weg.erledigt ? '' : 'Dein Schritt für heute ist bereit.' } : window.lumenSaeulen.fuerTag(new Date(), { ausrichtung: window.lumenAusrichtung, modus: document.documentElement.classList.contains('modus-glaube') ? 'glaube' : '' }, ein);
  const stand = JSON.stringify([s, !!ein.ok]); if (stand === skAlt) return; skAlt = stand;
  kachelFuellen(k, w ? 'Dein Weg' : 'Heute', s.name, s.schritt, { eigen: s.eigen, ok: ein.ok, bild: s.bild, ort: s.ort, tun: w ? kursOeffnen : () => L && L.seite && L.seite('saeule') });
}
// Dein Tag als Weg vom Morgen zum Abend. Gemachtes leuchtet, das, was jetzt dran ist, hat einen Ring.
const PT = {
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', gewohnheit: '<path d="M12 20V11M12 13c0-4-2.500-6-7-6 0 4.500 2.500 6 7 6zM12 11c0-3.500 2.500-6 7-6 0 4.500-2.500 6-7 6z"/>', morgen: '<path d="M3 18h18M6.500 18a5.500 5.500 0 0 1 11 0M12 5v3M4.800 9.800l1.700 1.700M19.200 9.800l-1.700 1.700"/>', stille: '<path d="M12 3c2.500 3 4 5 4 7.200a4 4 0 0 1-8 0C8 8 9.500 6 12 3zM8 21v-5h8v5"/>',
  aufgaben: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', fokus: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', kurs: '<path d="M3 19L9.500 8l4 6 2.500-3.500L21 19z"/>', ziel: '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>', abend: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>'
};
let pfAlt = '';
function pfadZeigen(t, kurse) {
  const von = (a, b) => `${a} von ${b}`, [r, rAlle] = t.routine, [a, aAlle] = t.tasks, buch = () => L.openDiary(), kind = document.documentElement.classList.contains('kind');
  const gebet = ['m', 't', 'a'].filter(k => (t.ave[k] || 0) >= 3).length, f = t.fokus, wz = t.wochenziel, stunde = new Date().getHours();
  // Bis drei Gewohnheiten stehen einzeln da und lassen sich gleich abhaken, mehr nur zusammen (Tagebuch)
  const gw = !kind && L.gewohnheit && t.gewohnheiten && t.gewohnheiten.length <= 3 ? t.gewohnheiten : [];
  let l = [
    ...(gw.length ? gw.map(([n, ok]) => ['gewohnheit', n, ok ? 'Gemacht' : 'Antippen', ok, () => L.gewohnheit(n).then(refresh), true])
      : [rAlle && ['morgen', 'Gewohnheiten', r < rAlle ? von(r, rAlle) : 'Gemacht', r >= rAlle, buch]]),
    ['stille', { katholisch: 'Ave Maria', christlich: 'Gebet', ohne: 'Stille' }[window.lumenAusrichtung || 'katholisch'], gebet < 3 ? von(gebet, 3) : 'Gemacht', gebet === 3, buch],
    ['aufgaben', aAlle ? 'Aufgaben' : 'Ziele für heute', !aAlle ? 'Eintragen' : a < aAlle ? von(a, aAlle) : 'Gemacht', aAlle > 0 && a >= aAlle, buch],
    f && ['fokus', f.titel, f.aktiv ? `bis ${f.bis} Uhr` : `${f.von}–${f.bis} Uhr`, false, () => L.fokus && L.fokus(), true],
    ...(kind ? [] : kurse.slice(0, 3).map(k => ['kurs', k.titel, k.fertig ? 'geschafft' : `Tag ${k.n}`, !!(k.fertig || k.erledigt), kursOeffnen, false, k.fertig ? 'Deine Urkunde wartet' : '«' + k.tag + '»'])),
    wz && !wz.neu && ['ziel', wz.titel, von(wz.ist, wz.n), wz.ist >= wz.n, buch, true],
    ['abend', 'Am Abend', t.abend ? 'Gemacht' : 'Kurz zurückschauen', !!t.abend, buch]
  ].filter(Boolean);
  // Höchstens sechs Punkte, damit der Weg auf einen Blick zu lesen ist: zuerst Gewohnheiten zusammenfassen, dann Kurse, dann Wochenziel und Fokuszeit weglassen
  const zuviel = () => l.length > 6, nach = (art, neu) => { const i = l.findIndex(x => x[0] === art); l = l.filter(x => x[0] !== art); if (neu) l.splice(i, 0, neu); };
  if (zuviel() && gw.length > 1) nach('gewohnheit', ['morgen', 'Gewohnheiten', r < rAlle ? von(r, rAlle) : 'Gemacht', r >= rAlle, buch]);
  if (zuviel() && kurse.length > 1) nach('kurs', ['kurs', 'Kurse', '', kurse.every(k => k.fertig || k.erledigt), kursOeffnen]);
  if (zuviel()) nach('ziel'); if (zuviel() && !(f && f.aktiv)) nach('fokus');
  // Was jetzt dran ist: am Morgen die Gewohnheiten, tagsüber Fokuszeit, Aufgaben oder Gebet, ab 18 Uhr der Rückblick. Nur dieser Punkt sagt mehr als seinen Namen.
  const offen = (...arten) => { for (const a of arten) { const x = l.find(y => y[0] === a && !y[3]); if (x) return x; } };
  const jetzt = t.zurueck || stunde >= 18 ? offen('abend') : f && f.aktiv ? offen('fokus') : stunde < 11 ? offen('gewohnheit', 'morgen', 'stille', 'aufgaben') : offen('aufgaben', 'stille', 'gewohnheit', 'morgen', 'kurs');
  if (jetzt && jetzt[0] === 'abend') { jetzt[1] = t.zurueck ? 'Kurz zurückschauen' : 'Am Abend'; if (t.zurueck) jetzt[2] = ''; }
  const stand = JSON.stringify([l, l.indexOf(jetzt)]); if (stand === pfAlt) return; pfAlt = stand;
  $('pfad').replaceChildren(...l.map(p => {
    const [art, titel, unter, ok, tun, eigen, tip] = p, dran = p === jetzt;
    const b = neu('button', 'pt'), i = neu('i', 'tf-pt'), x = neu('span', 'ptx'), n = neu('b', '', titel); b.type = 'button'; b.classList.toggle('on', ok); b.onclick = tun; if (tip || unter) b.title = tip || unter; if (eigen) n.translate = false;
    i.innerHTML = `<svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="${ok ? 3 : 1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PT[ok ? 'ok' : art]}</svg>`;
    x.append(n); if (ok) x.append(neu('span', 'vo', 'Gemacht'));
    if (!dran) { b.append(i, x); return b; }
    b.classList.add('tf-dran'); b.setAttribute('aria-current', 'step'); if (unter) x.append(neu('small', '', unter));
    const pf = neu('span', 'pf'); pf.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art === 'gewohnheit' ? PT.ok : '<path d="M9 5l7 7-7 7"/>'}</svg>`;
    b.append(i, x, pf); return b;
  }));
}
function refresh() { if (L) L.today().then(t => {
  if (!t) return;
  tagZeigen(t.tag);
  const nach = t.streak === 0 && t.tage30; // nach einem Fall: was in den letzten 30 Tagen war, statt einer Null
  $('streak').textContent = nach || t.streak; $('streakL').textContent = nach ? 'in 30 Tagen' : 'Tage';
  const C = 2 * Math.PI * 52; $('ring').style.strokeDasharray = C; $('ring').style.strokeDashoffset = C * (1 - Math.min(1, nach ? nach / 30 : t.streak / t.goal));
  $('phase').textContent = (PHASES.find(p => t.day >= p[0] && t.day <= p[1]) || PHASES[0])[2];
  $('goal').textContent = nach ? 'Heute ist Tag 1' : t.streak >= t.goal ? 'Ziel erreicht. Gott sei Dank!' : t.goal - t.streak === 1 ? 'Noch ein Tag bis zu deinem Ziel' : `Noch ${t.goal - t.streak} Tage bis zu deinem Ziel`;
  if (t.critical) { $('wegDot').style.display = 'block'; $('warn').style.display = 'block'; $('warn').textContent = `Kritische Phase: bisher meist um Tag ${t.median} schwer. Bleib wachsam.`; }
  const pgs = (t.programme || (t.programm ? [t.programm] : [])).filter(p => !p.bald);
  const w90 = !document.documentElement.classList.contains('kind') && pgs.find(p => p.id === 'reinheit' && !p.fertig);
  const wahl = kachelWahl(), kurs = wahl.includes('kurs') && (w90 || pgs.find(p => !p.fertig) || pgs[0]), oben = wahl.includes('kurs') ? kurs : w90; // der Kurs steht schon als Kachel da, nicht nochmals in «Dein Tag»
  if (wahl.includes('kurs')) kursZeigen(kurs);
  saeuleZeigen(t.saeule, wahl.includes('kurs') ? null : w90); pfadZeigen(t, pgs.filter(p => p !== oben));
  window._prgPunkt = pgs.some(pg => !pg.fertig && !pg.erledigt); if ($('prgDot')) $('prgDot').style.display = window._prgPunkt ? 'block' : 'none';
  // Nur der eigene Leitsatz und was noch offen ist; die Fragen für den Tag stehen im Tagebuch
  const fr = $('frage'), eigenes = txt => { const x = neu('span', '', txt); x.translate = false; return x; }; fr.textContent = '';
  if (t.warum) fr.append(neu('span', '', 'Dein Warum:'), ' ', eigenes('„' + t.warum + '“')); // eine Woche lang nach einem Fall (nachfall.js)
  else if (t.leitsatz) fr.append(eigenes('„' + t.leitsatz + '“'));
  if (!fr.firstChild) fr.append(neu('span', '', t.abend ? 'Schön. Du hast auf den Tag geschaut.' : $('pfad').querySelector('.on') ? 'Schön, du bist unterwegs.' : 'Fang mit etwas Kleinem an.'));
}); }
refresh(); setInterval(() => { if (!document.hidden) refresh(); }, 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); }); window.lumenModus = () => refresh(); window.addEventListener('focus', refresh);

// «Mein Weg» nur auf Tippen zeigen, nach 20 Sekunden oder beim Verlassen wieder verbergen
let hideT = null;
const hideWeg = () => $('weg').classList.remove('show');
$('wegBtn').onclick = e => {
  e.stopPropagation();
  if (!$('weg').classList.toggle('show')) return;
  clearTimeout(hideT); hideT = setTimeout(hideWeg, 20000);
};
document.addEventListener('click', e => { if (!$('weg').contains(e.target)) hideWeg(); });
window.addEventListener('blur', hideWeg);
document.addEventListener('visibilitychange', () => { if (document.hidden) hideWeg(); });

// Wetter klein oben, Tippen öffnet «Wetter und Karte»
$('wx').onclick = () => L && L.wetterOpen && L.wetterOpen();
function wetter() { if (L && L.wetter) L.wetter().then(w => {
  if (!w || !w.ort) { $('wxT').textContent = ''; $('wxOrt').textContent = 'Wetter'; return; }
  $('wxOrt').textContent = w.ort; $('wxT').textContent = w.temp != null ? w.temp + '°' : '';
  $('wx').title = (w.text ? w.text + ' in ' : '') + w.ort;
}); }
wetter(); setInterval(() => { if (!document.hidden) wetter(); }, 60000); window.addEventListener('focus', wetter);


// Uhr oben (digital, analog oder keine; Wahl unter Darstellung)
window.lumenUhr = () => {
  const el = $('uhr'); if (!el) return;
  const art = window.lumenUhrArt || 'digital', n = new Date();
  if (art === 'aus') { el.innerHTML = ''; return; }
  if (art === 'digital') { const z = n.toLocaleTimeString((window.LUMEN_LOCALE || 'de-CH'), { hour: '2-digit', minute: '2-digit', ...(window.lumenUhrSek ? { second: '2-digit' } : {}) }); if (el.textContent !== z) el.innerHTML = '<span class="dig">' + [...z].map(c => /\d/.test(c) ? '<i>' + c + '</i>' : '<b>' + c + '</b>').join('') + '</span>'; return; } // jede Ziffer in fester Breite, damit nichts daneben mitwandert
  const h = (n.getHours() % 12 + n.getMinutes() / 60) * 30, m = (n.getMinutes() + n.getSeconds() / 60) * 6;
  let striche = '';
  for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180, r1 = i % 3 ? 20 : 18; striche += `<line x1="${25 + Math.sin(a) * r1}" y1="${25 - Math.cos(a) * r1}" x2="${25 + Math.sin(a) * 22}" y2="${25 - Math.cos(a) * 22}" stroke="#c9b07a" stroke-width="${i % 3 ? 1 : 1.8}" stroke-linecap="round"/>`; }
  el.innerHTML = `<svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="24" fill="#fffdf9" stroke="#eadfcd"/>${striche}<line x1="25" y1="25" x2="${25 + Math.sin(h * Math.PI / 180) * 12}" y2="${25 - Math.cos(h * Math.PI / 180) * 12}" stroke="#26304f" stroke-width="2.6" stroke-linecap="round"/><line x1="25" y1="25" x2="${25 + Math.sin(m * Math.PI / 180) * 18}" y2="${25 - Math.cos(m * Math.PI / 180) * 18}" stroke="#26304f" stroke-width="1.7" stroke-linecap="round"/>${window.lumenUhrSek ? `<line x1="25" y1="25" x2="${25 + Math.sin(n.getSeconds() * 6 * Math.PI / 180) * 19}" y2="${25 - Math.cos(n.getSeconds() * 6 * Math.PI / 180) * 19}" stroke="#a8781f" stroke-width="1" stroke-linecap="round"/>` : ''}<circle cx="25" cy="25" r="2" fill="#a8781f"/></svg>`;
};
window.lumenUhr(); setInterval(() => { if (!document.hidden) window.lumenUhr(); }, 1000); // unsichtbar: nichts rechnen (Akku)

// Festtag des eigenen Patrons: ein kleiner Hinweis auf der Heute-Karte
window.lumenPatronFest = id => {
  const p = (window.LUMEN_PATRONE || []).find(x => x.id === id), alt = document.getElementById('patronFest');
  if (alt) alt.remove();
  if (!p || (window.lumenAusrichtung && window.lumenAusrichtung !== 'katholisch')) return;
  // Fest des Patrons oder Novene (9 Tage vorher): kleiner Hinweis auf der Heute-Karte, Tippen öffnet «Mein Patron»
  const [m, t] = p.fest.split('-').map(Number), h0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let f = new Date(h0.getFullYear(), m - 1, t); if (f < h0) f = new Date(h0.getFullYear() + 1, m - 1, t);
  const n = Math.round((f - h0) / 864e5); if (n > 9) return;
  const nv = window.lumenNovene, fertig = n >= 1 && nv && nv.id === p.id && nv.jahr === f.getFullYear() && (nv.tage || []).includes(10 - n);
  const sp = document.createElement('span'); sp.id = 'patronFest'; sp.style.cssText = 'margin-left:6px;color:var(--acc);font-weight:700;cursor:pointer';
  sp.textContent = n === 0 ? '· Fest deines Patrons' : `· Novene zu ${p.name.replace(/^(Hl\.|Hll\.|St|Ste|Sts|S\.|Ss\.|Bx|Bse|B\.|Bl\.) (Erzengel )?/, '')}, Tag ${10 - n}${fertig ? ' ✓' : ''}`;
  sp.onclick = e => { e.stopPropagation(); L && L.seite && L.seite('patron'); };
  $('kj').append(sp);
};
if (window.lumenPatron) window.lumenPatronFest(window.lumenPatron);
window.lumenNichtNeu = () => !!($('q') && $('q').value.trim());
lumenNeuerTag();
