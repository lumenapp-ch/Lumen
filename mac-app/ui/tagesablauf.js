// Seite «Mein Tagesablauf»: ein Schalter, vier Teile des Tages und die Wahl der Ansicht mit kleiner Vorschau.
// Mac und iPhone nutzen dieselbe Seite; die Regeln stehen in lib/tagesablauf.js.
const $ = id => document.getElementById(id), L = window.lumen;
if (window.lumenIOS) document.documentElement.classList.add('ios');
const TEILE = { morgen: 'Morgen', arbeit: 'Arbeit', abend: 'Abend', ruhetag: 'Ruhetag' };
const TAGE = [[1, 'Mo', 'Montag'], [2, 'Di', 'Dienstag'], [3, 'Mi', 'Mittwoch'], [4, 'Do', 'Donnerstag'], [5, 'Fr', 'Freitag'], [6, 'Sa', 'Samstag'], [0, 'So', 'Sonntag']];
const ARTEN = [['ablenkung', 'News, soziale Netzwerke, Videos'], ['shopping', 'Shopping'], ['mail', 'Mail'], ['chat', 'Chats']];
const BILD = { morgen: 'himmel-sonnenaufgang', arbeit: 'himmel-weite', abend: 'meer-ostsee-am-abend', ruhetag: 'himmel-wiese-unter-weitem-himmel' };
const I = { morgen: '<path d="M3 18.5h18M6.5 15a5.5 5.5 0 0 1 11 0M12 4v3M4.5 8l1.8 1.8M19.5 8l-1.8 1.8"/>', arbeit: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17"/>', abend: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>', ruhetag: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-13 14M5 21c1-5 4-8 8-10"/>', pf: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>' };
const svg = (k, n = 19, c = '') => `<svg class="${c}" viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const min = v => +v.slice(0, 2) * 60 + +v.slice(3, 5), uhr = v => v.replace(/^0/, '');
let S = null, zeigt = null, offen = new Set();

async function setzen(x) { S = await L.tagesablauf('setzen', x) || S; zeichnen(); }
const teilSetzen = (t, x) => setzen({ [t]: { ...S.cfg[t], ...x } });
const an = (b, wert) => b.setAttribute('aria-pressed', String(!!wert));

function tageText(l) {
  if (l.length === 7) return 'Jeden Tag';
  if (l.join() === '1,2,3,4,5') return 'Montag bis Freitag';
  const w = TAGE.filter(([n]) => l.includes(n)).map(x => window.t ? window.t(x[2]) : x[2]);
  return w.length ? w.join(', ') : 'Kein Tag gewählt';
}
function band() {
  const b = $('band'), st = $('std'), c = S.cfg, start = 5 * 60; b.textContent = ''; st.textContent = '';
  const pos = m => ((m - start + 1440) % 1440) / 14.4, marken = new Map();
  for (const t of ['morgen', 'arbeit', 'abend']) {
    if (!c[t].an) continue;
    const a = pos(min(c[t].von)); let w = pos(min(c[t].bis)) - a; if (w <= 0) w = 100 - a; // über den linken Rand hinaus: bis zum Ende zeichnen
    const x = el('button', t); x.type = 'button'; x.style.left = a + '%'; x.style.width = w + '%'; x.innerHTML = svg(t, 17); x.append(el('span', '', TEILE[t]));
    x.setAttribute('aria-label', TEILE[t]); an(x, zeigt === t); x.onclick = () => { zeigt = t; zeichnen(); }; b.append(x);
    marken.set(Math.round(a), [a, c[t].von]); if (t !== 'abend') marken.set(Math.round(a + w), [a + w, c[t].bis]);
  }
  let letzte = -99;
  for (const [p, v] of [...marken.values()].sort((x, y) => x[0] - y[0])) { if (p - letzte < 7) continue; letzte = p; const s = el('span', '', uhr(v)); s.style.left = p + '%'; if (p > 3 && p < 97) s.style.transform = 'translateX(-50%)'; st.append(s); }
}
function chips(titel, l, gewaehlt, fn) {
  const f = document.createDocumentFragment(), c = el('div', 'ch'); f.append(el('p', 'u', titel), c);
  for (const [k, name, lang] of l) { const b = el('button', '', name); b.type = 'button'; if (lang) b.setAttribute('aria-label', lang); an(b, gewaehlt(k)); b.onclick = () => fn(k); c.append(b); }
  return f;
}
function teile() {
  const box = $('teile'); box.textContent = '';
  for (const t of Object.keys(TEILE)) {
    const z = S.cfg[t], d = el('details'); d.open = offen.has(t); d.ontoggle = () => { if (d.open) { offen.add(t); if (zeigt !== t) { zeigt = t; band(); ansichten(); } } else offen.delete(t); };
    const su = el('summary'), r = el('div', 'z'), tx = el('div', 't'), f = el('span', 'fl ' + t); f.innerHTML = svg(t);
    const zeit = !z.an ? 'Aus' : t === 'ruhetag' ? TAGE.find(x => x[0] === z.tag)[2] : `${uhr(z.von)} bis ${uhr(z.bis)} Uhr`;
    tx.append(el('b', '', TEILE[t]));
    const u = el('small'); u.append(el('span', '', zeit)); if (z.an && t === 'arbeit') u.append(' · ', el('span', '', tageText(z.tage))); tx.append(u);
    if (z.an && S.karten[t].ruhe) tx.append(el('small', '', S.karten[t].ruhe));
    r.append(f, tx); r.insertAdjacentHTML('beforeend', svg('pf', 17, 'pf')); su.append(r); d.append(su);
    const i = el('div', 'in'), sw = el('div', 'r'), lab = el('label', 'sw'), cb = el('input'); cb.type = 'checkbox'; cb.checked = z.an; cb.setAttribute('aria-label', TEILE[t]); cb.onchange = () => teilSetzen(t, { an: cb.checked }); lab.append(cb, el('i')); sw.append(lab, el('span', '', 'Teil meines Tages')); i.append(sw);
    if (z.von) {
      const ze = el('div', 'r'); for (const k of ['von', 'bis']) { const e = el('input'); e.type = 'time'; e.value = z[k]; e.setAttribute('aria-label', k === 'von' ? 'Von' : 'Bis'); e.onchange = () => { if (e.value) teilSetzen(t, { [k]: e.value }); }; ze.append(el('span', '', k === 'von' ? 'Von' : 'bis'), e); } i.append(ze);
    }
    if (z.tage) i.append(chips('An diesen Tagen', TAGE, n => z.tage.includes(n), n => teilSetzen(t, { tage: z.tage.includes(n) ? z.tage.filter(x => x !== n) : [...z.tage, n] })));
    if (t === 'ruhetag') i.append(chips('Dein Ruhetag', TAGE, n => z.tag === n, n => teilSetzen(t, { tag: n })));
    i.append(chips('Das ruht in dieser Zeit', ARTEN, a => z.ruht.includes(a), a => teilSetzen(t, { ruht: z.ruht.includes(a) ? z.ruht.filter(x => x !== a) : [...z.ruht, a] })));
    d.append(i); box.append(d);
  }
}
// Vorschau aus den echten Angaben: ändert sich sofort mit jeder Einstellung
function vorschau(art, k) {
  const v = el('div', 'v'), gruss = { morgen: 'Guten Morgen', arbeit: 'Guten Morgen', abend: 'Guten Abend', ruhetag: 'Guten Morgen' }[k.teil], p = k.punkte.find(x => x.jetzt), T = x => window.t ? window.t(x) : x;
  const g = el('div', 'g', T(gruss) + (S.name ? ', ' + S.name : '')); g.translate = false; v.setAttribute('aria-hidden', 'true');
  const eigen = (e, x) => { if (x && x.eigen) e.translate = false; return e; };
  if (art === 'karte') {
    const sp = el('div', 'sp'), h = el('div', 'k h'), c = el('div', 'k'), sy = el('div', 'sy');
    h.append(el('div', 'lb', 'Heute')); h.insertAdjacentHTML('beforeend', '<i style="width:70%;height:9px"></i><i></i><i></i><i style="width:55%"></i>');
    c.append(el('div', 'lb', k.label), el('div', 'ti', k.titel)); for (const x of k.punkte) c.append(eigen(el('div', 'p' + (x.jetzt ? ' j' : ''), x.t), x)); if (k.knopf) c.append(el('div', 'b', k.knopf.t));
    sp.append(h, c); for (let i = 0; i < 6; i++) sy.append(el('i')); v.append(g, el('div', 's'), sp, sy);
  } else {
    v.classList.add('b2', 'tf-bild'); v.style.backgroundImage = `url("bilder/${BILD[k.teil]}-klein.jpg")`;
    v.append(el('div', '', k.label), g, eigen(el('div', 'x', p ? p.t : k.titel), p)); if (k.knopf) v.append(el('div', 'b', k.knopf.t)); v.append(el('div', 's'));
  }
  return v;
}
function ansichten() {
  const w = $('wahl'); w.textContent = '';
  for (const [k, t, s] of [['karte', 'Nur die Karte wechselt', 'Alles bleibt an seinem Platz. Nur die Karte «Dein Tag» zeigt, was jetzt dran ist.'], ['seite', 'Eine ruhige Seite', 'Ein Bild und eine einzige Sache. Zurück zur gewohnten Startseite geht jederzeit mit einem Tipp.']]) {
    const b = el('button', 'w'); b.type = 'button'; b.dataset.k = k; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(S.cfg.ansicht === k)); b.onclick = () => setzen({ ansicht: k });
    const kopf = el('div', 'kopf'); kopf.append(el('i'), el('span', '', t)); b.append(vorschau(k, S.karten[zeigt]), kopf, el('small', '', s)); w.append(b);
  }
}
function zeichnen() {
  const f = document.activeElement, merke = f && f.closest && (f.closest('#wahl') ? ['#wahl button', [...document.querySelectorAll('#wahl button')].indexOf(f)] : f.closest('#teile') ? ['#teile button,#teile input', [...document.querySelectorAll('#teile button,#teile input')].indexOf(f)] : f.closest('#band') ? ['#band button', [...document.querySelectorAll('#band button')].indexOf(f)] : null);
  if (!zeigt) zeigt = (S.jetzt && S.jetzt.teil) || 'morgen';
  $('an').checked = S.cfg.an; document.body.classList.toggle('aus', !S.cfg.an);
  const a = $('ausnahme'); a.textContent = '';
  if (S.jetzt && S.jetzt.ausnahme) { const d = el('div', 'li z'), t = el('div', 't'); t.append(el('b', '', 'Gerade ist etwas offen, das sonst ruht'), el('small', '', S.jetzt.kurz ? S.jetzt.ruhe : 'Morgen gilt dein Tagesablauf wieder.')); const b = el('button', 'weg', 'Wieder ruhen lassen'); b.onclick = async () => { S = await L.tagesablauf('zu') || S; zeichnen(); }; d.append(t, b); a.append(d); }
  band(); teile(); ansichten();
  $('schlaf').hidden = !S.schlaf; $('schlaf').textContent = S.schlaf ? `Deine Schlafenszeit ab ${uhr(S.schlaf)} Uhr gilt weiter.` : '';
  if (merke && merke[1] >= 0) { const x = document.querySelectorAll(merke[0])[merke[1]]; if (x) x.focus({ preventScroll: true }); }
}
$('an').onchange = () => setzen({ an: $('an').checked });
async function load() { const r = await L.tagesablauf('stand'); if (r) { S = r; zeichnen(); } }
load(); document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
document.addEventListener('lumen-ausrichtung', load);
