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
const iso = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
const chipsSetzen = l => { const m = $('mehr'); m.querySelectorAll('span').forEach(x => x.remove()); for (const c of l.slice().reverse()) { const sp = document.createElement('span'); sp.textContent = c; m.prepend(sp); } };
async function heuteKarte() {
  const ar = window.lumenAusrichtung || 'katholisch';
  kj = window.lumenJahr ? lumenJahr(now, ar) : (window.lumenKirchenjahr ? lumenKirchenjahr(now) : null);
  const kjEl = $('kj'); kjEl.textContent = '';
  if (kj) {
    if (kj.farbCode) { const i = document.createElement('i'); i.style.background = KJF[kj.farbCode] || '#fff'; kjEl.append(i); }
    const parts = [kj.zeit]; if (kj.fest && kj.fest !== 'Sonntag' && kj.rang && kj.rang !== 'G') parts.push(kj.fest); if (kj.fasten) parts.push(kj.fasten); if (kj.extra) parts.push(kj.extra);
    kjEl.append(parts.map(p => window.t ? window.t(p) : p).join(' · '));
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
    const L = (window.LUMEN_LESUNGEN || {})[iso], ev = L && L.r.find(r => r[0] === 'ev');
    $('hText').textContent = ev ? 'Evangelium: ' + ev[1] : 'Lies heute einen Abschnitt aus der Bibel.';
    if (ev && ev[2] && ev[3] && ev[3].length) try {
      const data = await (await fetch(`bibel/${ev[2]}.json`)).json(), [c1, v1, c2, v2] = ev[3][0], ch = new Map(data);
      let t = ''; for (const [v, x] of (ch.get(c1) || [])) if (v >= v1 && (c1 !== c2 || v <= v2) && t.length < 260) t += x.replace(/\s*\[[^\]]*\]\s*/g, ' ') + ' ';
      if (t) $('hText').textContent = ev[1] + ': «' + t.trim().replace(/[,;:]$/, '') + (t.length >= 260 ? ' …' : '') + '»';
    } catch {}
  } else {
    const H = (window.LUMEN_HEILIGE || {})[(now.getMonth() + 1) + '-' + now.getDate()];
    if (H) { $('hName').textContent = H[0]; $('hText').textContent = H[1]; }
    else if (kj) { $('hName').textContent = kj.fest || kj.zeit; $('hText').textContent = ''; }
    chipsSetzen(['Lesung', 'Psalm', 'Evangelium']); weiter.textContent = 'Heute lesen ';
  }
  requestAnimationFrame(() => { if ($('hName').getBoundingClientRect().height > 90) $('hText').style.webkitLineClamp = '5'; });
  if (window.lumenPatronFest) window.lumenPatronFest(window.lumenPatron);
}
if (window.lumenAdventskranz) { const kr = lumenAdventskranz(now, 'B'); if (kr) { $('heuteCard').insertAdjacentHTML('beforeend', kr); $('hName').style.paddingRight = '120px'; } }
heuteKarte();
$('heuteCard').onclick = e => { e.preventDefault(); L && L.heute && L.heute(); };
$('statBtn').onclick = e => { e.stopPropagation(); L && L.statistik && L.statistik(); };
$('fz').onclick = () => L && L.fokus && L.fokus();
const kursOeffnen = () => L && L.programm && L.programm();
// Symbole unter der Heute-Karte öffnen die Bereiche direkt
let startZahl = {};
async function symbole() {
  $('wegIc').className = window.LUMEN_TON.weg; $('wegIc').innerHTML = window.lumenSvg('weg', 24);
  const l = window.lumenArStart((L && L.symbole && await L.symbole()) || window.LUMEN_START_STANDARD);
  $('symbole').innerHTML = l.map(k => `<a class="ic${(window._ruht || []).includes(k) ? ' ruht' : ''}" href="#" data-seite="${k}"${k === 'programm' ? ' id="progTile"' : ''}><div class="${window.LUMEN_TON[k]}">${window.lumenSvg(k, 24)}</div>${k === 'programm' ? '<i class="dotp" id="prgDot"></i>' : ''}${startZahl[k] ? `<i class="nz">${startZahl[k] > 99 ? '99+' : startZahl[k]}</i>` : ''}${window.LUMEN_NAMEN[k]}</a>`).join('');
  if ($('prgDot')) $('prgDot').style.display = window._prgPunkt ? 'block' : 'none';
  for (const a of document.querySelectorAll('.ic[data-seite]')) a.onclick = e => { e.preventDefault(); L && L.seite && L.seite(a.dataset.seite); };
}
symbole();
// Neue Nachrichten als Zahl auf den Symbolen (Mail, WhatsApp, Telegram, Threema), alle 15 Sekunden nachgeführt
async function startNachr() { const z = (L && L.nachrichten && await L.nachrichten()) || {}; if (JSON.stringify(z) !== JSON.stringify(startZahl)) { startZahl = z; symbole(); } }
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
function refresh() { if (L) L.today().then(t => {
  if (!t) return;
  tagZeigen(t.tag);
  const nach = t.streak === 0 && t.tage30; // nach einem Fall: was in den letzten 30 Tagen war, statt einer Null
  $('streak').textContent = nach || t.streak; $('streakL').textContent = nach ? 'in 30 Tagen' : 'Tage';
  const C = 2 * Math.PI * 52; $('ring').style.strokeDasharray = C; $('ring').style.strokeDashoffset = C * (1 - Math.min(1, nach ? nach / 30 : t.streak / t.goal));
  $('phase').textContent = (PHASES.find(p => t.day >= p[0] && t.day <= p[1]) || PHASES[0])[2];
  $('goal').textContent = nach ? 'Heute ist Tag 1' : t.streak >= t.goal ? 'Ziel erreicht. Gott sei Dank!' : t.goal - t.streak === 1 ? 'Noch ein Tag bis zu deinem Ziel' : `Noch ${t.goal - t.streak} Tage bis zu deinem Ziel`;
  if (t.critical) { $('wegDot').style.display = 'block'; $('warn').style.display = 'block'; $('warn').textContent = `Kritische Phase: bisher meist um Tag ${t.median} schwer. Bleib wachsam.`; }
  const von = (a, b) => `${a} von ${b}`;
  $('tR').textContent = t.routine[1] ? von(...t.routine) : '–';
  $('tT').textContent = t.tasks[1] ? von(...t.tasks) : '–';
  $('aveL').textContent = { katholisch: 'Ave Maria', christlich: 'Gebet', ohne: 'Stille' }[window.lumenAusrichtung || 'katholisch'];
  $('tA').textContent = von(['m', 't', 'a'].filter(k => (t.ave[k] || 0) >= 3).length, 3);
  const wz = t.wochenziel;
  $('wzRow').classList.toggle('hidden', !wz || wz.neu);
  if (wz && !wz.neu) { $('wzT').textContent = $('wzT').title = wz.titel; $('tW').textContent = von(wz.ist, wz.n); }
  const reihe = (el, links, rechts) => { el.classList.remove('hidden'); el.firstChild.textContent = el.title = links; el.lastChild.textContent = rechts; };
  const fz = $('fz');
  fz.classList.toggle('hidden', !t.fokus); fz.classList.toggle('aktiv', !!(t.fokus && t.fokus.aktiv));
  if (t.fokus) { if (t.fokus.aktiv) reihe(fz, `Fokuszeit: ${t.fokus.titel} bis ${t.fokus.bis} Uhr`, ''); else reihe(fz, `Heute ${t.fokus.von}–${t.fokus.bis} Uhr: ${t.fokus.titel}`, ''); }
  // Kurse und Pläne: eine Zeile je Kurs, der Name des Tages steht beim Darüberfahren
  const pgs = (t.programme || (t.programm ? [t.programm] : [])).filter(p => !p.bald), prg = $('prg');
  document.querySelectorAll('.z.extra').forEach(x => x.remove()); prg.classList.add('hidden');
  let last = prg;
  pgs.forEach((pg, i) => {
    const el = i ? prg.cloneNode(true) : prg; if (i) { el.removeAttribute('id'); el.classList.add('extra'); last.after(el); }
    last = el; el.onclick = kursOeffnen;
    reihe(el, pg.titel, pg.fertig ? 'geschafft' : `Tag ${pg.n}` + (pg.erledigt ? ' ✓' : ''));
    el.title = pg.fertig ? 'Deine Urkunde wartet' : '«' + pg.tag + '»';
  });
  window._prgPunkt = pgs.some(pg => !pg.fertig && !pg.erledigt); if ($('prgDot')) $('prgDot').style.display = window._prgPunkt ? 'block' : 'none';
  if (window.lumenHeuteZeigen) window.lumenHeuteZeigen(t, pgs, h); // iPhone: «Jetzt dran» und die ruhige Liste (ios-bruecke.js)
  // Nur der eigene Leitsatz und was noch offen ist; die Fragen für den Tag stehen im Tagebuch
  $('frage').textContent = [t.leitsatz ? '„' + t.leitsatz + '“' : '', t.open.length ? 'Noch offen: ' + t.open.slice(0, 2).join(', ') + (t.open.length > 2 ? ' …' : '') : ''].filter(Boolean).join(' · ');
  $('diaryLabel').textContent = t.zurueck ? 'Kurz zurückschauen' : h >= 18 && !t.abend ? 'Abendreflexion schreiben' : h < 11 && t.routine[0] < t.routine[1] ? 'Morgenroutine abhaken' : !t.tasks[1] ? 'Ziele für heute eintragen' : 'Tagebuch öffnen';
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
