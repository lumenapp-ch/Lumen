// Seite «Mitteilungen und Zeiten»: sechs Themen zum Ein- und Ausschalten und der Wochenplan für die Nacht.
// Mac, Windows und iPhone nutzen dieselbe Seite; die Regeln stehen in lib/mitteilungen.js.
const $ = id => document.getElementById(id), L = window.lumen;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const min = v => +v.slice(0, 2) * 60 + +v.slice(3, 5), hm = m => { m = (m + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }, uhr = v => v.replace(/^0/, '');
const TAGE = [[1, 'Mo', 'Montagabend'], [2, 'Di', 'Dienstagabend'], [3, 'Mi', 'Mittwochabend'], [4, 'Do', 'Donnerstagabend'], [5, 'Fr', 'Freitagabend'], [6, 'Sa', 'Samstagabend'], [0, 'So', 'Sonntagabend']];
const THEMEN = [
  ['tag', 'Mein Tag', 'tagesablauf', [['morgen', 'Morgenroutine'], ['abend', 'Rückblick'], ['woche', 'Wochenrückblick']]],
  ['schlaf', 'Schlaf', 'schlaf', []],
  ['termine', 'Aufgaben und Termine', 'aufgaben', [['aufgaben', 'Aufgaben'], ['kalender', 'Kalender'], ['fokus', 'Fokuszeit'], ['dokumente', 'Ablaufende Dokumente']]],
  ['menschen', 'Menschen', 'kontakte', [['geburtstage', 'Geburtstage'], ['ermutigung', 'Ermutigungen']]],
  ['mail', 'Mail und Chats', 'mail', [['mail', 'Mail'], ['chats', 'Chats']]],
  ['schwer', 'Schwere Momente', 'begleiten', []]];
const WER = [['Alle Tage', 'Jede Nacht', [0, 1, 2, 3, 4, 5, 6]], ['So bis Do', 'Sonntag bis Donnerstag', [0, 1, 2, 3, 4]], ['Fr und Sa', 'Freitag und Samstag', [5, 6]]];
const MOND = '<svg class="lapp" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="mtMond" x2="0" y2="1"><stop stop-color="#7a6be0"/><stop offset="1" stop-color="#3a2f8c"/></linearGradient></defs><rect width="64" height="64" fill="url(#mtMond)"/><path d="M50 39A21 21 0 0 1 26 13a21 21 0 1 0 24 26z" fill="#fff"/><circle cx="43" cy="20" r="3" fill="#ffc53d"/><circle cx="51" cy="28" r="2" fill="#ffc53d"/></svg>';
let S = null, reiter = location.hash === '#wochenplan' ? 'w' : 'm', wahl = null;

async function tun(cmd, arg) { const r = await L.mitteilungen(cmd, arg); if (r) { S = r; zeichnen(); } }
const gleich = (a, b) => a.length === b.length && b.every(x => a.includes(x));
function symbol(k) {
  const linie = window.lumenSymStil === 'linie', s = el('span', 'sy ' + (k !== 'schlaf' ? window.LUMEN_TON[k] || '' : linie ? 'lila' : 'app'));
  s.innerHTML = k !== 'schlaf' ? window.lumenSvg(k, 26) : linie ? '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/></svg>' : MOND;
  return s;
}
function knopf(id, cls, txt, fn, an) { const b = el('button', cls, txt); b.type = 'button'; b.id = id; if (an != null) b.setAttribute('aria-pressed', String(an)); b.onclick = fn; return b; }
function schalter(id, name, an, fn) { const b = el('button', 'sw'); b.type = 'button'; b.id = id; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(an)); b.setAttribute('aria-label', name); b.onclick = () => fn(!an); return b; }
function zeile(bild, titel, text, rechts) { const z = el('div', 'z'), t = el('div'); t.append(el('b', '', titel), el('small', '', text)); if (bild) z.append(symbol(bild)); z.append(t, rechts); return z; }

function satz(k) {
  const an = a => !S.aus.includes(a);
  if (k === 'tag') {
    if (an('morgen') && S.morgen === 'ruht') return 'Die Morgenroutine ruht, weil du sie gerade nicht brauchst.';
    if (an('morgen') && S.morgen === 'gemacht') return 'Morgenroutine gemacht, heute kommt dazu nichts mehr.';
    return S.morgen === 'keine' ? 'Vor der Bettzeit und am Sonntagabend' : 'Nach dem Aufstehen und vor der Bettzeit';
  }
  if (k === 'schlaf') return S.themen.tag && an('abend') ? 'So lange vor deiner Bettzeit, zusammen mit dem Rückblick' : 'So lange vor deiner Bettzeit';
  return { termine: 'Dann, wenn du es eingetragen hast', menschen: 'Damit du niemanden vergisst', mail: 'Zuerst geprüft, dann gezeigt', schwer: 'Ein leiser Hinweis, bevor es schwierig wird. Auf dem Bildschirm steht nur «Kurze Pause?».' }[k];
}
function seiteM() {
  const box = $('m'), k = el('div', 'kach'), ios = S.geraet === 'ios'; box.textContent = '';
  for (const [id, name, bild, arten] of THEMEN) {
    if (ios && id === 'mail') continue; // am iPhone meldet Lumen keine Mails und Chats
    const an = S.themen[id], c = el('section', 'k'), ko = el('div', 'ko'), g = el('div', 'g');
    c.classList.toggle('aus', !an);
    ko.append(symbol(bild), el('h2', '', name), schalter('t-' + id, name, an, v => tun('thema', { k: id, an: v })));
    c.append(ko, el('small', '', an ? satz(id) : 'Aus. Dazu kommt nichts.'));
    if (an && id === 'schlaf') for (const m of [15, 30, 45, 60]) g.append(knopf('v-' + m, 'chip zeit', m + ' Min.', () => tun('vorher', { min: m }), S.vorher === m));
    if (an) for (const [a, t] of arten) {
      const ja = !S.aus.includes(a);
      if (ios && a === 'ermutigung' || a === 'morgen' && S.morgen === 'keine') continue;
      if (a === 'morgen' && ja && S.morgen === 'ruht') { g.append(knopf('a-morgen', 'chip ruht', 'Morgenroutine ruht', () => tun('wieder'))); g.lastChild.setAttribute('aria-label', 'Morgenroutine ruht. Antippen, damit Lumen wieder daran erinnert.'); continue; }
      g.append(knopf('a-' + a, 'chip ha', t, () => tun('art', { k: a, an: !ja }), ja));
    }
    if (g.children.length) c.append(g);
    k.append(c);
  }
  const li = el('div', 'li');
  li.append(zeile('', 'Heute alles still', 'Morgen ist alles wieder normal.', schalter('still', 'Heute alles still', S.still, v => tun('still', { an: v }))),
    zeile('', 'Diskret anzeigen', 'Ohne Namen und Inhalt, falls jemand mitsieht.', schalter('diskret', 'Diskret anzeigen', S.diskret, v => tun('diskret', { an: v }))),
    zeile('sicherung', 'Hinweise zum Schutz', 'Darauf kann sich deine Vertrauensperson verlassen.', el('span', 'fest', 'Immer an')));
  box.append(k, li, el('p', 'hin', 'Wecker und Timer klingeln immer.'));
}
function verschieben(feld, um) {
  const [von, bis] = feld === 'ab' ? [1200, 1560] : [240, 660];
  const plan = S.plan.map((n, d) => { if (!wahl.includes(d)) return n; const m = min(n[feld]), x = feld === 'ab' && m < 720 ? m + 1440 : m; return { ...n, [feld]: hm(Math.min(bis, Math.max(von, x + um))) }; });
  tun('plan', { plan });
}
function dauer(m) {
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} Stunden ${r} Minuten Schlaf` : `${h} Stunden Schlaf`;
}
function seiteW() {
  const box = $('w'); box.textContent = '';
  if (!wahl) wahl = (WER.slice(1).find(x => x[2].includes(S.abend)) || WER[0])[2].slice();
  const wer = el('div', 'g wer'); WER.forEach((x, i) => wer.append(knopf('g-' + i, '', x[0], () => { wahl = x[2].slice(); zeichnen(); }, gleich(wahl, x[2]))));
  const na = el('div', 'tf-nacht'), hi = el('div', 'himmel'), sa = el('div', 'sa'), st = el('div', 'stell');
  hi.append(el('span', '', 'Einmal einstellen, jede Woche gültig')); hi.insertAdjacentHTML('beforeend', '<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><path d="M26 21A12 12 0 0 1 13 6a12 12 0 1 0 13 15z" fill="#ffe9b8"/><circle cx="24" cy="9" r="1.6" fill="#fff"/><circle cx="30" cy="14" r="1.1" fill="#fff"/></svg>');
  const pz = m => Math.min(100, Math.max(0, (m - 1200) / 9)), T = x => window.t ? window.t(x) : x;
  for (const [d, kurz, lang] of TAGE) {
    const n = S.plan[d], a0 = min(n.ab), a = (a0 < 720 ? a0 + 1440 : a0) + (S.spaeter && S.abend === d ? 30 : 0), b = min(n.bis) + 1440;
    const t = knopf('n-' + d, 't', null, () => { wahl = [d]; zeichnen(); }, wahl.includes(d)), sp = el('span', 'sp'), i = el('i');
    t.setAttribute('aria-label', T(lang) + ': ' + uhr(hm(a)) + ' – ' + uhr(n.bis)); i.style.top = pz(a) + '%'; i.style.bottom = 100 - pz(b) + '%';
    i.append(el('span', '', uhr(hm(a))), el('span', '', uhr(n.bis))); sp.append(i); t.append(el('b', '', kurz), sp); sa.append(t);
  }
  const e = S.plan[wahl[0]], misch = f => wahl.some(d => S.plan[d][f] !== e[f]);
  for (const [f, name, frueher, spaeter] of [['ab', 'Ins Bett', 'Ins Bett: 15 Minuten früher', 'Ins Bett: 15 Minuten später'], ['bis', 'Aufstehen', 'Aufstehen: 15 Minuten früher', 'Aufstehen: 15 Minuten später']]) {
    const x = el('div'), r = el('div', 'st'), m = knopf(f + '-m', '', '−', () => verschieben(f, -15)), p = knopf(f + '-p', '', '+', () => verschieben(f, 15));
    m.setAttribute('aria-label', frueher); p.setAttribute('aria-label', spaeter); r.append(m, el('output', '', misch(f) ? 'gemischt' : uhr(e[f])), p); x.append(el('b', '', name), r); st.append(x);
  }
  const g = WER.find(x => gleich(wahl, x[2])), p = el('p');
  p.append(el('span', '', g ? g[1] : TAGE.find(x => x[0] === wahl[0])[2]), ': ', el('span', '', misch('ab') || misch('bis') ? 'Plus und Minus verschieben alle gleich.' : dauer((min(e.bis) - min(e.ab) + 1440) % 1440)));
  st.append(p); na.append(hi, sa, st);
  const li = el('div', 'li');
  li.append(zeile('', 'Nur heute 30 Minuten später', 'Morgen gilt wieder der Wochenplan.', schalter('spaeter', 'Nur heute 30 Minuten später', S.spaeter, v => tun('spaeter', { an: v }))),
    zeile('', 'Lumen wird ruhig', 'In der Bettzeit sind nur Bibel, Gebet, Tagebuch und Notfall offen. Einmal pro Nacht kannst du um 30 Minuten verlängern.', schalter('ruhig', 'Lumen wird ruhig', S.ruhig, v => tun('ruhig', { an: v }))));
  box.append(wer, na, li);
}
function zeichnen() {
  if (!S) return;
  const f = document.activeElement && document.activeElement.id;
  const sp = $('sperr'); sp.textContent = '';
  if (S.erlaubt === false) { const li = el('div', 'li sperr'); li.append(zeile('', 'Dein iPhone zeigt keine Mitteilungen von Lumen', 'Erlaube sie in den iPhone-Einstellungen, sonst kommt hier nichts an.', knopf('erlauben', '', 'Öffnen', () => L.mitteilungen('erlauben')))); sp.append(li); }
  seiteM(); seiteW();
  for (const r of ['m', 'w']) { $(r).hidden = reiter !== r; const b = $('r-' + r); b.setAttribute('aria-selected', String(reiter === r)); b.tabIndex = reiter === r ? 0 : -1; }
  if (f && $(f)) $(f).focus({ preventScroll: true });
}
for (const r of ['m', 'w']) {
  $('r-' + r).onclick = () => { reiter = r; zeichnen(); };
  $('r-' + r).onkeydown = e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; reiter = r === 'm' ? 'w' : 'm'; zeichnen(); $('r-' + reiter).focus(); };
}
addEventListener('hashchange', () => { if (location.hash === '#wochenplan') { reiter = 'w'; zeichnen(); } });
const laden = () => L.mitteilungen('stand').then(r => { if (r) { S = r; zeichnen(); } });
laden(); document.addEventListener('visibilitychange', () => { if (!document.hidden) laden(); });
