// «Meine Routinen»: Morgen, Heimkommen und Abend, je mit einem Auslöser und ein bis drei kleinen Schritten. Dazu die Seite, warum das hilft (#warum).
// Texte in routinen-texte.js je Sprache, Regeln in lib/routinen.js (Mac, Windows und iPhone). Was jemand auslässt, wird nie gezählt oder gezeigt.
const R = window.LUMEN_ROUTINEN, W = R.w, $ = id => document.getElementById(id);
const BILD = { morgen: 'himmel-sonnenaufgang', heim: 'himmel-huette-im-abendrot', abend: 'kirche-kerze', warum: 'himmel-weizenfeld-im-abendlicht' };
// Fernandez und Bőthe stehen ohne Link da: Der Seitenfilter sperrt beide Arbeiten, weil ihr Titel von Pornografie handelt (test/inhaltsfilter-test.js)
const QUELLE = { kowalczyk: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5659962', bmc: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10835995',
  wood: 'https://dornsife.usc.edu/wendy-wood/wp-content/uploads/sites/183/2023/10/Wood.Quinn_.Kashy_.2002_Habits_in_everyday_life.pdf', neal: 'https://dornsife.usc.edu/wendy-wood/wp-content/uploads/sites/183/2023/10/Neal_Wood_and_Drolet_2013_JPSP.pdf',
  gollwitzer: 'https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f', galla: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4731333', singh: 'https://pubmed.ncbi.nlm.nih.gov/39685110/' };
const NUR_KAMPF = ['fernandez', 'bothe']; // zwei Studien zu Pornografie, nicht bei «Sicher surfen und im Glauben wachsen»
let d = { r: {}, t: {}, schwer: '', mitteilungen: false }, ansicht = location.hash === '#warum' ? 'warum' : 'liste', bau = '', e = null, kreis = 'alt';
const ohne = () => window.lumenAusrichtung === 'ohne', glaube = () => document.documentElement.classList.contains('modus-glaube');
const L = (cmd, arg) => window.lumen.routinen(cmd, arg);
const sende = async (cmd, arg) => { d = (await L(cmd, arg)) || d; };

const el = (tag, cls, txt) => { const x = document.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; };
const eigen = x => { x.translate = false; return x; }; // selbst geschriebene oder gewählte Texte nie übersetzen
const knopf = (cls, txt, tun, id) => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = tun; if (id) b.id = id; return b; };
const zeichen = p => { const x = el('u'); x.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`; return x; };
const HAKEN = 'm5 12.5 4.5 4.5L19 7.5', PFEIL = 'm9 5 7 7-7 7';
// Vorgegebene Schritte einer Tageszeit; ohne Glauben steht statt des Gebets eine stille Minute
const schritte = z => R.zeiten[z].s.map(x => ohne() && x.ohne ? { t: x.ohne[0], w: x.ohne[1] } : x);
const kleinster = x => x.s.includes(x.k) ? x.k : x.s[0];

// Nach dem Antippen neu zeichnen und auf demselben Knopf bleiben
function neu(id) { zeigen(); const x = id && $(id); if (x) x.focus({ preventScroll: true }); }
function gehe(a, z) {
  ansicht = a; bau = z || '';
  if (a === 'bau') { const x = d.r[z]; e = x ? { ...x, s: [...x.s], eigen: x.s.filter(y => !schritte(z).some(v => v.t === y)) } : { a: R.zeiten[z].a[0], s: [], k: '', eigen: [] }; }
  zeigen(); scrollTo(0, 0); $('titel').focus({ preventScroll: true });
}

function kopf(titel, bild, kette) {
  $('titel').textContent = titel; $('bild').style.backgroundImage = `url("bilder/${BILD[bild]}.jpg")`; $('bild').style.backgroundPosition = bild === 'abend' ? '62% 30%' : '';
  $('kette').hidden = !kette; $('kette').replaceChildren(...(kette || []).map(x => eigen(el('li', '', x))));
}
function gruende() {
  const u = el('ul', 'gruende');
  for (const g of R.gruende) { const [t, x] = glaube() && g.glaube || [g.t, g.x], li = el('li'); li.append(el('b', '', t), x); u.append(li); }
  return u;
}
function zeitKarte(z) {
  const Z = R.zeiten[z], b = knopf('zeit', null, () => gehe('bau', z), 'z-' + z), i = el('i'), s = el('span');
  i.style.backgroundImage = `url("bilder/${BILD[z]}-klein.jpg")`; s.append(el('b', '', Z.n), Z.w); if (d.schwer === z) s.append(el('em', '', Z.passt));
  b.append(i, s, zeichen(PFEIL).firstChild); return b;
}
// Eine gewählte Routine: der Auslöser und die Schritte zum Abhaken
function routine(z) {
  const x = d.r[z], t = d.t[z] || { t: [], k: false }, box = el('section', 'ro'), h = el('header'), sw = knopf('sw', null, async () => { await sende('an', { z, an: !x.an }); neu('sw-' + z); }, 'sw-' + z);
  sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(x.an)); sw.setAttribute('aria-label', R.zeiten[z].n);
  h.append(el('h2', '', R.zeiten[z].n), sw); box.append(h);
  if (!x.an) box.append(el('p', 'an', W.ruht));
  else {
    const l = t.k ? [kleinster(x)] : x.s, fertig = l.every(y => t.t.includes(y)), an = el('p', 'an', fertig ? R.zeiten[z].fertig : x.a); an.setAttribute('role', 'status'); box.append(eigen(an));
    l.forEach((y, i) => { const ja = t.t.includes(y), id = `t-${z}-${i}`, b = knopf('sch', null, async () => { await sende('tun', { z, x: y, an: !ja }); neu(id); }, id); b.setAttribute('aria-pressed', String(ja)); b.append(zeichen(HAKEN), eigen(el('span', '', y))); box.append(b); });
    if (x.s.length > 1 && (!fertig || t.k)) box.append(knopf('li', t.k ? W.alle : W.kleinstes, async () => { await sende('klein', { z, an: !t.k }); neu('kl-' + z); }, 'kl-' + z));
  }
  box.append(knopf('li', W.aendern, () => gehe('bau', z), 'ae-' + z)); return box;
}
function liste(box) {
  kopf(W.titel, 'morgen');
  const alle = Object.keys(R.zeiten), da = alle.filter(z => d.r[z]), offen = [...new Set([d.schwer, 'abend', 'morgen', 'heim'])].filter(z => z && !d.r[z]);
  const warum = () => knopf('li', W.warum, () => gehe('warum'), 'warum');
  if (!da.length) { box.append(el('p', 'lead', W.lead), gruende(), warum(), el('h2', '', W.womit), el('p', 'mu', W.eine), ...offen.map(zeitKarte)); return; }
  box.append(...da.map(routine));
  if (d.mitteilungen) box.append(knopf('li', W.mitteilungen, () => window.lumen.ui('seite', 'mitteilungen')));
  if (offen.length) box.append(el('h2', '', W.noch), el('p', 'mu', W.nochText), ...offen.map(zeitKarte));
  box.append(el('h2', '', W.hilft), gruende(), warum());
}

// Eigener Moment oder eigener Schritt
function eigenes(id, platz, knopfText, dazu) {
  const f = el('form', 'eigen'), t = el('input'), k = el('button', 'k', knopfText); t.id = id; t.maxLength = 60; t.placeholder = platz; t.setAttribute('aria-label', platz); t.autocomplete = 'off';
  f.onsubmit = ev => { ev.preventDefault(); const x = t.value.replace(/\s+/g, ' ').trim(); if (x) { t.value = ''; dazu(x); neu(id); } }; f.append(t, k); return f;
}
const schrittDazu = x => { if (!e.s.includes(x) && e.s.length < 3) e.s.push(x); if (!e.eigen.includes(x) && !schritte(bau).some(v => v.t === x)) e.eigen.push(x); };
function einrichten(box) {
  const Z = R.zeiten[bau], S = schritte(bau), voll = e.s.length >= 3, schon = !!d.r[bau];
  // Was noch in den Feldern steht, überlebt das Neuzeichnen
  const rest = { em: $('em') && $('em').value, es: $('es') && $('es').value };
  kopf(Z.n, bau, [e.a, ...(e.s.length ? e.s : [W.ersterSchritt])]);
  const bsp = el('div', 'bsp'), an = el('div', 'ch');
  Z.bsp.forEach(([n, l], i) => { const b = knopf('', null, () => { e.s = l.map(j => S[j].t); neu('b-' + i); }, 'b-' + i); b.append(el('b', '', n), l.map(j => S[j].t).join(', ')); bsp.append(b); });
  [...new Set([...Z.a, e.a])].forEach((x, i) => { const b = eigen(knopf('', x, () => { e.a = x; neu('a-' + i); }, 'a-' + i)); b.setAttribute('aria-pressed', String(e.a === x)); an.append(b); });
  box.append(el('p', 'lead', Z.x), el('h2', '', W.beispiele), el('p', 'mu', W.beispieleText), bsp, el('h2', '', W.beginnt), el('p', 'mu', W.beginntText), an, eigenes('em', W.eigenerMoment, W.nehmen, x => { e.a = x; }),
    el('h2', '', W.dann), el('p', 'mu', voll ? W.voll : W.dannText));
  [...S, ...e.eigen.map(t => ({ t }))].forEach((x, i) => {
    const n = e.s.indexOf(x.t), b = knopf('w', null, () => { e.s = n < 0 ? [...e.s, x.t] : e.s.filter(y => y !== x.t); neu('s-' + i); }, 's-' + i), s = eigen(el('span', '', x.t)); if (x.w) s.append(el('small', '', x.w));
    b.setAttribute('aria-pressed', String(n >= 0)); b.disabled = n < 0 && voll; b.append(el('u', '', n < 0 ? '' : String(n + 1)), s); box.append(b);
  });
  if (!voll) box.append(eigenes('es', W.eigener, W.dazu, schrittDazu));
  if (e.s.length > 1) {
    const kl = el('div', 'ch'); e.s.forEach((x, i) => { const b = eigen(knopf('', x, () => { e.k = x; neu('k-' + i); }, 'k-' + i)); b.setAttribute('aria-pressed', String(kleinster(e) === x)); kl.append(b); });
    box.append(el('h2', '', W.schwer), el('p', 'mu', W.schwerText), kl);
  }
  const kn = el('div', 'kn'), ok = knopf('k v', schon ? W.sichern : W.beginnen, async () => {
    // Getippt, aber noch nicht hinzugefügt: gilt auch
    const m = $('em').value.trim(), s = $('es') && $('es').value.trim(); if (m) e.a = m; if (s) schrittDazu(s);
    if (!e.s.length) return; await sende('setzen', { z: bau, a: e.a, s: e.s, k: kleinster(e) }); gehe('liste');
  }, 'ok');
  kn.append(knopf('k', W.zurueck, () => gehe('liste')), ok); box.append(kn);
  if (schon) { const x = knopf('li', W.weg, async () => { await sende('weg', { z: bau }); gehe('liste'); }, 'weg'); x.style.marginTop = '18px'; box.append(x); }
  queueMicrotask(() => { for (const id in rest) if (rest[id] && $(id)) $(id).value = rest[id]; pruefen(); });
  const pruefen = () => { ok.disabled = !e.s.length && !($('es') && $('es').value.trim()); }; pruefen();
  const es = box.querySelector('#es'); if (es) es.oninput = pruefen;
}

const punkte = l => { const u = el('ul'); for (const [t, x] of l) { const li = el('li'); li.append(el('b', '', t), x); u.append(li); } return u; };
function studien(gruppe) {
  const u = el('ul', 'st');
  for (const [k, f] of Object.entries(gruppe)) {
    if (glaube() && NUR_KAMPF.includes(k)) continue;
    const li = el('li'), s = el('div'); s.append(el('strong', '', f.t), f.x);
    if (QUELLE[k]) { const b = knopf('li', f.q, () => window.lumen.ui('openLink', QUELLE[k])); b.setAttribute('role', 'link'); s.append(b); } else s.append(el('small', '', f.q));
    li.append(el('b', '', f.z), s); u.append(li);
  }
  return u;
}
function kreisBild() {
  const K = R.warum.kreis, k = K[kreis], box = el('div', 'kr' + (kreis === 'neu' ? ' gut' : '')), w = el('div', 'arten'), o = el('ol');
  for (const x of ['alt', 'neu']) { const b = knopf('', K[x].n, () => { kreis = x; neu('kr-' + x); }, 'kr-' + x); b.setAttribute('aria-pressed', String(kreis === x)); w.append(b); }
  K.teile.forEach((n, i) => { const li = el('li'); li.append(el('small', '', n), k.l[i]); o.append(li); });
  box.append(w, o, el('p', '', k.x)); return box;
}
function warumSeite(box) {
  const w = R.warum, F = w.forschung, abschnitt = ([t, ...p]) => [el('h2', '', t), ...p.map(x => el('p', '', x))]; box.classList.add('lies'); kopf(W.warum, 'warum');
  const erster = abschnitt(w.muede); erster[0].style.marginTop = '0';
  box.append(...erster, ...abschnitt(w.verzicht), ...abschnitt([w.kreis.t, w.kreis.x]), kreisBild(), el('h2', '', w.dreiT));
  const drei = el('ul'); for (const Z of Object.values(R.zeiten)) { const li = el('li'); li.append(el('b', '', Z.t), el('p', '', Z.x), el('p', 'mu', ohne() ? Z.zbOhne : Z.zb)); drei.append(li); }
  box.append(drei, el('h2', '', F.t), el('p', '', glaube() ? F.glaube : F.x), el('h3', '', F.luecken), studien(R.luecken), el('h3', '', F.tragen), studien(R.tragen), el('p', 'q', glaube() ? F.grenzeGlaube : F.grenze),
    el('h2', '', w.erwarten.t), punkte(w.erwarten.l), el('p', 'q', w.dauerQuelle), el('h2', '', w.leichter.t), punkte(w.leichter.l), el('h2', '', w.anders.t), punkte(w.anders.l));
  if (!ohne()) box.append(...abschnitt(w.glaube));
  const kn = el('div', 'kn'); kn.append(knopf('k', W.zurueck, () => gehe('liste')), knopf('k v', w.los, () => gehe('liste'), 'los')); box.append(kn);
}

function zeigen() { const box = $('inhalt'), neuBox = el('div', 'text'); neuBox.id = 'inhalt'; ({ liste, bau: einrichten, warum: warumSeite })[ansicht](neuBox); box.replaceWith(neuBox); }
const frisch = async () => { await sende('stand'); if (ansicht === 'liste') zeigen(); };
frisch().then(() => { if (ansicht !== 'liste') zeigen(); });
addEventListener('hashchange', () => { if (location.hash === '#warum') gehe('warum'); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) frisch(); }); // nach Mitternacht beginnt ein neuer Tag
if (window.lumen && window.lumen.on) window.lumen.on('diary-changed', frisch);
document.addEventListener('lumen-ausrichtung', zeigen);
window.lumenModus = zeigen;
