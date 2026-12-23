// Gebete und Rosenkranz zum Mitbeten (ohne Vorlesen). Alles lokal.
'use strict';
const $ = id => document.getElementById(id);
const G = window.LUMEN_GEBETE, K = window.LumenGebete;
const SPR = ['de', 'fr', 'it', 'en'].includes(window.LUMEN_LANG) ? window.LUMEN_LANG : 'de';
const LOC = { de: 'de-CH', fr: 'fr-CH', it: 'it-CH', en: 'en-GB' }[SPR];
const T = s => (window.t ? window.t(s) : s);
const ar = () => window.lumenAusrichtung || 'katholisch';

// ---------- Seite «Gebete» ----------
let liste = [], gewaehlt = null;
function zeichneListe() {
  liste = K.gebeteFuer(G, SPR, ar());
  const d = G[SPR], box = $('liste'); box.textContent = '';
  for (const gr of ['grund', 'tag', 'maria']) {
    const teil = liste.filter(g => g.g === gr); if (!teil.length) continue;
    const h = document.createElement('h4'); h.textContent = d.gruppen[gr]; box.append(h);
    for (const g of teil) { const b = document.createElement('button'); b.textContent = g.t; b.dataset.id = g.id; b.onclick = () => { waehle(g.id); if (innerWidth <= 760) $('gTitel').closest('.grid > *').scrollIntoView({ behavior: 'smooth' }); }; box.append(b); }
  }
  // Rosenkranz bei «Katholisch» und «Christlich» (Wunsch 20.12.)
  if (ar() !== 'ohne') {
    const h = document.createElement('h4'); h.textContent = T('Geführt'); box.append(h);
    const b = document.createElement('button'); b.innerHTML = `<span></span><small></small>`; b.firstChild.textContent = d.rk.titel; b.lastChild.textContent = T('mit Begleitung') + ' ›'; b.onclick = () => { location.hash = 'rosenkranz'; }; box.append(b);
  }
  const kath = ar() !== 'ohne'; $('rkEin').classList.toggle('hidden', !kath);
  if (kath) { const r = d.rk.reihen[K.reiheFuerTag(new Date())]; $('rkEinT').textContent = T('Rosenkranz beten'); $('rkEinU').textContent = `${T('Heute:')} ${r.t} · ${T('etwa 25 Minuten')}`; }
  waehle(gewaehlt && liste.some(g => g.id === gewaehlt) ? gewaehlt : (liste[0] || {}).id);
}
function waehle(id) {
  gewaehlt = id; const g = liste.find(x => x.id === id); if (!g) return;
  for (const b of $('liste').querySelectorAll('button[data-id]')) b.classList.toggle('on', b.dataset.id === id);
  $('gGruppe').textContent = G[SPR].gruppen[g.g]; $('gTitel').textContent = g.t;
  const box = $('gText'); box.textContent = '';
  [g.v, g.a].filter(Boolean).forEach((t, ti) => { const p = document.createElement('span'); p.className = ti ? 'antw' : ''; for (const s of K.saetze(t)) { const sp = document.createElement('span'); sp.textContent = s; p.append(sp); } box.append(p); });
  const i = liste.indexOf(g), vor = liste[i - 1], nach = liste[i + 1];
  $('gVor').textContent = vor ? '‹ ' + vor.t : ''; $('gVor').onclick = () => vor && waehle(vor.id);
  $('gNach').textContent = nach ? nach.t + ' ›' : ''; $('gNach').onclick = () => nach && waehle(nach.id);
}
// ---------- Rosenkranz ----------
const RK = { reihe: K.reiheFuerTag(new Date()), schritte: [], i: 0 };
try { const s = JSON.parse(localStorage.getItem('lumen-rk') || 'null'); if (s && s.tag === new Date().toDateString() && s.reihe) { RK.reihe = s.reihe; RK.i = s.i || 0; } } catch {}
const rkMerken = () => { try { localStorage.setItem('lumen-rk', JSON.stringify({ tag: new Date().toDateString(), reihe: RK.reihe, i: RK.i })); } catch {} };
function rkLaden() { RK.schritte = K.rosenkranz(G, SPR, RK.reihe); if (RK.i >= RK.schritte.length) RK.i = 0; }
function rkZeichnen() {
  const d = G[SPR].rk, r = d.reihen[RK.reihe], x = RK.schritte[RK.i]; if (!x) return;
  $('rkTitel').textContent = d.titel;
  $('rkUnter').textContent = new Date().toLocaleDateString(window.LUMEN_LOCALE || LOC, { weekday: 'long' }) + ' · ' + r.t;
  const gs = Math.min(5, Math.max(1, x.g || 1)), rest = RK.schritte.slice(RK.i).reduce((a, s) => a + K.dauer(s.v + ' ' + s.a, 0.9) + 1.5, 0);
  $('rkStand').innerHTML = ''; $('rkStand').append(x.g === 0 ? T('Eröffnung') : x.g === 6 ? T('Abschluss') : `${T('Gesätz')} ${gs} / 5`, ` · ${T('noch etwa {0} Min.').replace('{0}', Math.max(1, Math.round(rest / 60)))}`);
  const m = x.g >= 1 && x.g <= 5 ? r.g[x.g - 1] : null;
  $('rkLab').textContent = m ? `${x.g}. ${T('Geheimnis')}` : x.g === 0 ? T('Eröffnung') : T('Abschluss');
  $('rkName').textContent = m ? m[0] : x.titel; $('rkStelle').textContent = m ? m[2] : '';
  // Perlen des Gesätzes: Vater unser, 10 Ave, Ehre sei
  const ring = $('rkRing'); ring.textContent = '';
  const n = x.g === 0 ? 3 : 10, perlen = RK.schritte.filter(s => s.g === x.g && s.id === 'ave');
  const vor = document.createElement('b'); vor.textContent = 'V'; const vIdx = RK.schritte.findIndex(s => s.g === x.g && s.id === 'vater'); vor.className = RK.i > vIdx && vIdx >= 0 ? 'ok' : RK.i === vIdx ? 'ist' : ''; if (x.g !== 6) ring.append(vor);
  perlen.slice(0, n).forEach(p => { const i = document.createElement('i'); const pi = RK.schritte.indexOf(p); i.className = pi < RK.i ? 'ok' : pi === RK.i ? 'ist' : ''; ring.append(i); });
  const eIdx = RK.schritte.findIndex(s => s.g === x.g && s.id === 'ehre'); const eh = document.createElement('b'); eh.textContent = 'E'; eh.className = RK.i > eIdx && eIdx >= 0 ? 'ok' : RK.i === eIdx ? 'ist' : ''; if (x.g !== 6) ring.append(eh);
  $('rkZahl').textContent = x.id === 'ave' ? `${G[SPR].gebete.ave.t} ${x.n} / ${n}` : x.titel;
  const vb = $('rkVor'); vb.textContent = '';
  const v = document.createElement('span'); v.textContent = x.v; vb.append(v);
  if (x.a) { const a = document.createElement('span'); a.className = 'du'; a.textContent = x.a; vb.append(a); }
  $('rkGes').textContent = '';
  $('rkPTitel').textContent = r.t;
  // Liste der Geheimnisse
  const li = $('rkListe'); li.textContent = '';
  r.g.forEach((mm, k) => { const b = document.createElement('button'); const nr = k + 1; b.className = x.g > nr ? 'ok' : x.g === nr ? 'on' : ''; b.innerHTML = '<span></span>'; b.firstChild.textContent = x.g > nr ? '✓' : nr; b.append(mm[0].replace(/^(Die|Das|Der|La|Le|L’|Il|I|The)\s+/, '')); b.onclick = () => { RK.i = RK.schritte.findIndex(s => s.art === 'geheimnis' && s.g === nr); rkMerken(); rkZeichnen(); }; li.append(b); });
  const rb = $('rkReihen'); rb.textContent = '';
  for (const k of ['freud', 'schmerz', 'glorreich']) { const b = document.createElement('button'); b.className = 'chip' + (k === RK.reihe ? ' on' : ''); b.textContent = d.reihen[k].k; b.onclick = () => { RK.reihe = k; RK.i = 0; rkLaden(); rkMerken(); rkZeichnen(); }; rb.append(b); }
}
function schritt(d) {
  if (d > 0 && RK.i >= RK.schritte.length - 1) { $('rkGes').textContent = T('Amen. Der Rosenkranz ist gebetet.'); RK.i = 0; rkMerken(); return; }
  RK.i = Math.max(0, Math.min(RK.schritte.length - 1, RK.i + d)); rkMerken(); rkZeichnen();
}
$('rkWeiter').onclick = () => schritt(1); $('rkZurueck').onclick = () => schritt(-1);

// ---------- Ansicht, Tasten, Ausrichtung ----------
function ansicht() {
  const keine = ar() === 'ohne', rk = location.hash === '#rosenkranz' && ar() !== 'ohne';
  $('keine').classList.toggle('hidden', !keine);
  $('seiteGebete').classList.toggle('hidden', keine || rk); $('seiteRk').classList.toggle('hidden', keine || !rk);
  if (keine) return;
  if (/^#(morgen|abend)$/.test(location.hash)) gewaehlt = location.hash.slice(1); // von der Karte «Mein Tagesablauf»
  if (rk) { rkLaden(); rkZeichnen(); } else zeichneListe();
  scrollTo(0, 0);
}
addEventListener('hashchange', ansicht);
document.addEventListener('lumen-ausrichtung', ansicht);
addEventListener('keydown', e => {
  if ($('seiteRk').classList.contains('hidden') || /INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement && document.activeElement.tagName)) return;
  if (e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); schritt(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); schritt(-1); }
});
$('rkEin').onclick = () => { location.hash = 'rosenkranz'; };
ansicht();

// Knopf «Ausrichtung ändern» (ohne onclick-Attribut, wegen der Schutzregeln der Seite)
document.querySelectorAll('[data-seite]').forEach(b => b.addEventListener('click', () => window.lumen && window.lumen.ui && window.lumen.ui('seite', b.dataset.seite)));
