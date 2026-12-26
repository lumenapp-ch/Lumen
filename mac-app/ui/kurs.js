// Kurs «Gemeinsam unterwegs»: Lektionen aus kurs-daten.js, Stand über window.lumen.kurs (dd.kurs im Tagebuch, verschlüsselt).
'use strict';
const $ = id => document.getElementById(id);
const K = window.LUMEN_KURS;
const T = s => (window.t ? window.t(s) : s);
const P = (cmd, arg) => window.lumen.kurs(cmd, arg);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const datum = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(window.LUMEN_LOCALE || 'de-CH', { weekday: 'long', day: 'numeric', month: 'long' }); };
const ICON = {
  mail: '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>',
  druck: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"/>',
  puls: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  buch: '<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>',
  kreuz: '<path d="M12 3v18M7 8h10"/>',
  stern: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
  sprech: '<path d="M4 5h16v11H9l-5 4z"/>',
  herz: '<path d="M12 21s-7-4.4-7-10.2A4.3 4.3 0 0 1 12 8a4.3 4.3 0 0 1 7 2.8C19 16.6 12 21 12 21z"/>'
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const bild = (n, klein) => `url("bilder/${n}${klein ? '-klein' : ''}.jpg")`;
let stand = null, sel = null;
const ar = () => (stand && stand.ar) || window.lumenAusrichtung || 'katholisch';
const ohne = () => ar() === 'ohne';
const LS_NAMEN = { single: 'Allein lebend', beziehung: 'In einer Beziehung', verheiratet: 'Verheiratet', getrennt: 'Getrennt, geschieden oder verwitwet', geweiht: 'Geweihtes Leben' };

function karte(cls, icon, titel) {
  const k = el('section', 'karte' + (cls ? ' ' + cls : ''));
  const l = el('div', 'lab'); l.innerHTML = ico(icon); l.append(document.createTextNode(T(titel))); k.append(l);
  return k;
}
function liste(ol, arr) { for (const x of arr) ol.append(el('li', '', T(x))); return ol; }

function intro() {
  $('intro').classList.remove('hidden'); $('aktiv').classList.add('hidden'); $('fort').textContent = '';
  $('introBild').style.backgroundImage = bild('wald-fruehlingsweg');
  const box = $('introEtappen'); box.innerHTML = '';
  K.etappen.forEach((name, e) => {
    const d = el('div', 'et'), nr = K.lektionen.map((l, i) => [l, i + 1]).filter(([l]) => l.et === e);
    d.append(el('div', 'lab', T('Woche {a}–{b}').replace('{a}', nr[0][1]).replace('{b}', nr[nr.length - 1][1])), el('h4', '', T(name)));
    const ol = el('ol'); ol.start = nr[0][1]; for (const [l] of nr) ol.append(el('li', '', T(l.t)));
    d.append(ol); box.append(d);
  });
}

function seitenliste() {
  const nav = $('liste'); nav.innerHTML = '';
  faltZeile();
  let et = -1;
  stand.lektionen.forEach((s, i) => {
    const l = K.lektionen[i];
    if (l.et !== et) { et = l.et; nav.append(el('div', 'eh', T(K.etappen[et]))); }
    const b = el('button', 'le' + (s.done ? ' ok' : '') + (!s.frei ? ' zu' : '') + (sel === s.n ? ' on' : ''));
    const nr = el('b', '', s.done ? '✓' : String(s.n));
    const tx = el('div', '', T(l.t));
    if (!s.done && s.frei && sel !== s.n) tx.append(el('small', '', T('jetzt dran')));
    if (sel === s.n && !s.done) tx.append(el('small', '', T('diese Woche')));
    if (!s.frei) b.setAttribute('aria-disabled', 'true');
    b.setAttribute('aria-current', sel === s.n ? 'true' : 'false');
    b.append(nr, tx);
    b.onclick = () => { if (!s.frei) return; sel = s.n; faltAuf = false; zeichne(); scrollTo({ top: 0, behavior: 'smooth' }); };
    nav.append(b);
  });
}
// Auf schmalen Bildschirmen steht die Lektion zuerst, die Liste liegt hinter einer Zeile
let faltAuf = false;
function faltZeile() {
  const f = $('falt'), s = stand.lektionen.find(x => x.n === sel); f.textContent = '';
  const tx = el('span', '', s ? T(`Lektion ${s.n} von ${stand.lektionen.length}`) : T('Alle Lektionen'));
  tx.append(el('small', '', T(faltAuf ? 'Lektionen ausblenden' : 'alle Lektionen zeigen')));
  f.append(el('b', '', !s ? '✓' : s.done ? '✓' : String(s.n)), tx); f.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>');
  f.setAttribute('aria-expanded', String(faltAuf));
}
$('falt').onclick = () => { faltAuf = !faltAuf; faltZeile(); };

function fragenText(l, n) {
  const zeilen = [T('Lektion {n}: {t}').replace('{n}', n).replace('{t}', T(l.t)), '', T(l.kurz), '', T('Zum Einstieg:')];
  K.checkin.vp.forEach(f => zeilen.push('• ' + T(f)));
  zeilen.push('', T('Fragen für unser Gespräch:'));
  l.vp.forEach((f, i) => zeilen.push(`${i + 1}. ${T(f)}`));
  if (l.z) { zeilen.push('', T(l.z.t)); l.z.vp.forEach((f, i) => zeilen.push(`${i + 1}. ${T(f)}`)); }
  zeilen.push('', T('Im Lumen Begleiter findest du unter «Hilfe» den Leitfaden zu dieser Lektion.'));
  return zeilen.join('\n');
}

function lektion() {
  const box = $('lek'); box.innerHTML = ''; box.className = 'lek' + (ohne() ? ' ohne' : '');
  if (stand.fertig && sel == null) return abschluss(box);
  const s = stand.lektionen[sel - 1], l = K.lektionen[sel - 1];
  // Kopf mit Bild
  const kopf = el('header', 'lkopf'); kopf.style.backgroundImage = bild(l.bild);
  const kin = el('div', 'in');
  kin.append(el('div', 'lab', T('Lektion {n}').replace('{n}', sel) + ' · ' + T(K.etappen[l.et])), el('h2', '', T(l.t)), el('p', '', T(l.kurz)));
  kopf.append(kin); box.append(kopf);
  // Check-in
  const ci = karte('', 'puls', 'Zum Einstieg, jede Woche');
  const cg = el('div', 'check');
  K.checkin.f.forEach((f, i) => { const d = el('div'); d.append(el('b', '', String(i + 1)), document.createTextNode(T(f))); cg.append(d); });
  ci.append(cg); box.append(ci);
  // Wissen
  const w = karte('wissen', 'buch', 'Gut zu wissen');
  for (const p of l.p) w.append(el('p', '', T(p)));
  const LS = { ...l.ls, ...(ar() === 'katholisch' ? null : l.lsc), ...(ohne() ? l.lso : null) }, zus = stand.ls && LS[stand.ls];
  if (zus) w.append(el('div', 'zusatz', T(zus)));
  box.append(w);
  // Glaube oder Gedanke, mit Bibelwort
  const gwrap = el('div', 'glaube');
  if (ohne()) {
    const v = el('div', 'vers'); v.append(el('q', '', T(l.g))); gwrap.append(v);
  } else {
    const gk = karte('', 'kreuz', 'Im Licht des Glaubens');
    gk.append(el('p', '', T(ar() === 'christlich' && l.glc ? l.glc : l.gl)));
    const v = el('div', 'vers'); v.append(el('q', '', T(l.v[0])), el('cite', '', window.lumenStelle ? window.lumenStelle(l.v[1]) : l.v[1]));
    gwrap.append(gk, v);
  }
  box.append(gwrap);
  // Übung
  const u = karte('uebung', 'stern', 'Übung für diese Woche');
  u.append(el('h3', '', T(l.ut)), el('p', '', T(l.u)));
  box.append(u);
  if (l.z) { // zweite Übung, zu zweit im Gespräch
    const z = karte('uebung', 'sprech', 'Übung zu zweit');
    z.append(el('h3', '', T(l.z.t))); for (const p of l.z.p) z.append(el('p', 'zp', T(p)));
    z.append(liste(el('ol'), l.z.f)); box.append(z);
  }
  // Gespräch
  const g = karte('gespraech', 'sprech', 'Fürs Gespräch mit deiner Vertrauensperson');
  g.append(liste(el('ol'), l.f));
  const det = el('details'); det.append(el('summary', '', T('Zum Vertiefen')), liste(el('ol'), l.fv)); g.append(det);
  const kn = el('div', 'knz');
  const b1 = el('button'); b1.innerHTML = ico('mail'); b1.append(document.createTextNode(T('Fragen an Vertrauensperson schicken')));
  b1.title = stand.vp ? T('Öffnet eine fertige Mail an deine Vertrauensperson in deinem Mail-Programm.') : T('Öffnet eine fertige Mail in deinem Mail-Programm.');
  b1.onclick = () => P('schicken', { betreff: T('Lumen-Kurs: {t}').replace('{t}', T(l.t)), text: fragenText(l, sel) });
  const b2 = el('button', 'sec'); b2.innerHTML = ico('druck'); b2.append(document.createTextNode(T('Drucken'))); b2.onclick = () => window.print();
  kn.append(b1, b2); g.append(kn); box.append(g);
  // Besprochen
  const lab = el('label', 'done'); const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!s.done;
  const naechste = stand.lektionen[sel];
  const txt = s.done ? T('Wir haben darüber gesprochen.') : naechste ? (stand.tempo === 'frei' ? T('Wir haben darüber gesprochen. Danach öffnet sich die nächste Lektion.') : T('Wir haben darüber gesprochen. Die nächste Lektion öffnet sich am {0}.').replace('{0}', datum(naechste.ab))) : T('Wir haben darüber gesprochen.');
  lab.append(cb, document.createTextNode(txt));
  cb.onchange = async () => { stand = await P('besprochen', { n: sel, wert: cb.checked }); if (cb.checked) { const n = stand.lektionen[sel]; if (n && n.frei) sel = n.n; else if (stand.fertig) sel = null; } zeichne(); };
  box.append(lab);
  if (s.done && naechste && !naechste.frei) box.append(el('div', 'gut', T('Gut gemacht. Die nächste Lektion öffnet sich am {0}.').replace('{0}', datum(naechste.ab))));
}

function abschluss(box) {
  const d = el('div', 'abschluss');
  d.append(el('div', 'lab', T('Geschafft')), el('h2', '', T('Zwölf Wochen gemeinsam unterwegs')));
  d.append(el('p', 'zu-text', T('Ihr habt euch zwölf Mal Zeit für ein ehrliches Gespräch genommen. Das ist ein grosser Schritt. Bleibt in Verbindung, zum Beispiel mit einem Gespräch pro Monat.')));
  const b = el('button', 'sec', T('Lektionen nochmals ansehen')); b.onclick = () => { sel = 1; zeichne(); }; d.append(b);
  box.append(d);
}

function zeichne() {
  $('intro').classList.add('hidden'); $('aktiv').classList.remove('hidden');
  const n = stand.lektionen.filter(x => x.done).length;
  $('fort').textContent = T('{n} von 12 Lektionen').replace('{n}', n);
  $('balken').style.width = (100 * n / 12) + '%';
  $('tempo').textContent = stand.tempo === 'frei' ? T('Zurück zum Wochentakt') : T('Im eigenen Tempo weitergehen');
  seitenliste(); lektion();
}

async function laden() {
  stand = await P('stand');
  if (!stand || !stand.aktiv) return intro();
  if (sel == null && !stand.fertig) { const offen = stand.lektionen.filter(x => x.frei && !x.done); sel = (offen[0] || stand.lektionen.filter(x => x.frei).pop()).n; }
  zeichne();
}
$('los').onclick = async () => { stand = await P('beginnen', 'woche'); sel = 1; zeichne(); };
$('losFrei').onclick = async () => { stand = await P('beginnen', 'frei'); sel = 1; zeichne(); };
$('keineVp').onclick = () => $('keineVpText').classList.toggle('hidden');
$('tempo').onclick = async () => { stand = await P('tempo', stand.tempo === 'frei' ? 'woche' : 'frei'); zeichne(); };
$('ende').onclick = () => $('best').classList.remove('hidden');
$('bestNein').onclick = () => $('best').classList.add('hidden');
$('bestJa').onclick = async () => { await P('beenden'); sel = null; $('best').classList.add('hidden'); laden(); };
document.addEventListener('lumen-ausrichtung', () => { if (stand) { stand.ar = window.lumenAusrichtung; if (stand.aktiv) zeichne(); } });
laden();
