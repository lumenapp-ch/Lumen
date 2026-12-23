const $ = id => document.getElementById(id);
const MOODS = ['schwer', 'mühsam', 'okay', 'gut', 'sehr gut'];
const zeit = min => min >= 60 ? `${Math.floor(min / 60)} Std. ${min % 60} Min.` : `${min} Min.`;
const proz = (a, b) => b ? Math.round(100 * a / b) + ' %' : '–';
const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
let data = null, span = 30;
function tile(box, val, label) { const t = document.createElement('div'); t.className = 't'; const b = document.createElement('b'); b.textContent = val; const s = document.createElement('span'); s.textContent = label; t.append(b, s); box.append(t); }
// «Wann es schwer war»: Wochentag und Tageszeit der eigenen Notfall-Einträge. Nach Mitternacht zählt es zum Abend davor.
const TEILE = ['Morgen', 'Nachmittag', 'Abend', 'Nacht'];
const RAT = ['am Morgen', 'am Nachmittag', 'am Abend', 'in der Nacht'];
function schwer(days) {
  const n = {}, aus = {}; let alle = 0;
  for (const [k, x] of days) for (const e of x.notfall || []) {
    const h = parseInt(e.zeit, 10); alle++;
    for (const t of e.ausloeser || []) aus[t] = (aus[t] || 0) + 1;
    if (!(h >= 0 && h < 24)) continue;
    const teil = h < 5 ? 3 : h < 11 ? 0 : h < 17 ? 1 : h < 22 ? 2 : 3;
    const tag = (new Date(k + 'T12:00').getDay() + (h < 5 ? 5 : 6)) % 7, f = teil + ',' + tag; n[f] = (n[f] || 0) + 1;
  }
  $('sBox').classList.toggle('hidden', !alle); $('rat').classList.add('hidden');
  $('sText').textContent = alle ? 'Aus deinen eigenen Notfall-Einträgen in diesem Zeitraum. Was Lumen selbst verdeckt, zählt hier nicht.' : 'In diesem Zeitraum hast du die Notfall-Hilfe nicht gebraucht. Sonst siehst du hier, an welchen Tagen und zu welcher Zeit es schwer war.';
  if (!alle) return;
  const LOC = window.LUMEN_LOCALE || 'de-CH', wt = (i, w) => new Date(2024, 0, 1 + i, 12).toLocaleDateString(LOC, { weekday: w }); // 1.1.2024 war ein Montag
  const w = $('netz'), e = (cls, t) => { const d = document.createElement('div'); d.className = cls; d.textContent = t; w.append(d); return d; };
  w.textContent = ''; e('', ''); for (let i = 0; i < 7; i++) e('', wt(i, 'short').replace('.', ''));
  const max = Math.max(1, ...Object.values(n));
  TEILE.forEach((z, r) => { e('z', z); for (let i = 0; i < 7; i++) { const q = n[r + ',' + i] || 0; e('f' + (q ? ' s' + (q === max && q > 1 ? 3 : q > max / 2 && q > 1 ? 2 : 1) : ''), q || ''); } });
  const top = Object.entries(n).sort((a, b) => b[1] - a[1]), T = window.t || (s => s);
  // Erst ab drei Einträgen am gleichen Punkt und nur, wenn er klar vorne liegt: sonst wäre es Zufall
  const klar = top[0] && top[0][1] >= 3 && (!top[1] || top[1][1] < top[0][1]) ? top[0][0].split(',').map(Number) : null;
  w.setAttribute('aria-label', T('Notfall-Einträge nach Wochentag und Tageszeit') + (top.length ? ': ' + top.slice(0, 5).map(([f, q]) => { const [r, i] = f.split(',').map(Number); return wt(i, 'long') + ' ' + T(TEILE[r]) + ' ' + q; }).join(', ') : ''));
  if (klar) {
    const b = document.createElement('b'), s = document.createElement('span'); b.textContent = T('Am häufigsten:') + ' ' + wt(klar[1], 'long') + ' ' + T(RAT[klar[0]]) + '.';
    s.textContent = 'Ein fester Plan für diese Zeit hilft oft mehr als gute Vorsätze.'; $('rat').replaceChildren(b, ' ', s); $('rat').classList.remove('hidden');
  }
  const a = $('ausl'); a.textContent = '';
  const l = Object.entries(aus).sort((x, y) => y[1] - x[1]).slice(0, 5);
  if (!l.length) { const p = document.createElement('p'); p.className = 'small'; p.style.margin = '0'; p.textContent = 'Wenn du im Notfall antippst, was es ausgelöst hat, steht es hier.'; a.append(p); }
  for (const [t, q] of l) { const d = document.createElement('div'); d.className = 'au'; d.innerHTML = '<div><span></span><b></b></div><i><u></u></i>'; d.querySelector('span').textContent = t; d.querySelector('b').textContent = q; d.querySelector('u').style.width = 100 * q / l[0][1] + '%'; a.append(d); }
}
// Was am Morgen nach einem Fall gestimmt hat (nachfall.js), dazu die letzten eigenen Gründe
const VORHER = { spaet: 'Es war spät, und das Handy lag neben mir', offen: 'Ich bin beim Scrollen hängen geblieben', leer: 'Ich war müde, leer oder gelangweilt', allein: 'Ich war allein damit', fern: 'Ich habe nicht mehr gebetet', warum: 'Ich wusste nicht mehr, wofür' };
function vorher(days) {
  const box = $('nach'), l = days.map(([, x]) => x.nach).filter(n => n && VORHER[n.vor]), z = {}; box.textContent = '';
  if (!l.length) return;
  for (const n of l) if (!n.grund) z[n.vor] = (z[n.vor] || 0) + 1;
  const h = document.createElement('h3'); h.textContent = 'Was vorher war'; box.append(h);
  const zeile = (t, q, eigen) => { const d = document.createElement('div'), s = document.createElement('span'), b = document.createElement('b'); d.className = 'vh'; s.textContent = t; b.textContent = q; if (eigen) s.translate = false; d.append(s, b); box.append(d); };
  for (const [k, q] of Object.entries(z).sort((a, b) => b[1] - a[1])) zeile(VORHER[k], q + '×');
  for (const n of l.filter(x => x.grund).slice(-3).reverse()) zeile('«' + n.grund + '»', '', true);
}
// «Was dich trägt»: das Haus mit Licht in jeder Säule, aus den Antworten am Abend (tagebuch.js, getragen). Höchstens ein Hinweis, keine Punkte.
const SAEULEN = [['schutz', 'Schutz'], ['verzicht', 'Verzicht'], ['gewohnheiten', 'Gewohnheiten'], ['gemeinschaft', 'Gemeinschaft']];
const WENIG = {
  schutz: 'Schutz kam bisher selten vor. Überleg für diese Woche: Wann wird es eng, und was hilft dir dann?',
  verzicht: 'Verzicht kam bisher selten vor. Lass diese Woche eine Kleinigkeit weg, die dich nicht frei macht.',
  gewohnheiten: 'Gewohnheiten kamen bisher selten vor. Such dir eine kleine aus und mach sie jeden Tag zur gleichen Zeit.',
  gemeinschaft: 'Gemeinschaft kam bisher selten vor. Ruf diese Woche jemanden an, dem du vertraust.'
};
function traegt(days) {
  const T = window.t || (s => s), fund = window.lumenAusrichtung === 'ohne' ? 'Mein Warum' : 'Glaube';
  const mit = days.map(([, x]) => x.getragen).filter(g => g && Object.values(g).some(Boolean)), alle = mit.length;
  const n = [...SAEULEN.map(([k]) => mit.filter(g => g[k]).length), mit.filter(g => g.glaube || g.warum).length];
  $('trText').textContent = alle ? 'Aus deinen Antworten am Abend. Je höher das Licht in einer Säule steht, desto öfter hat sie dich getragen.' : 'Tippe am Abend im Tagebuch an, was dich getragen hat. Hier siehst du dann, welche Säule dich hält.';
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  const e = (art, attr, text) => { const x = document.createElementNS(NS, art); for (const [k, v] of Object.entries(attr)) x.setAttribute(k, v); if (text != null) x.textContent = text; svg.append(x); return x; };
  // Wort so gross wie möglich, aber nie breiter als sein Platz (Übersetzungen sind verschieden lang)
  const wort = (t, x, y, breite, gross, a) => e('text', { x, y, 'text-anchor': 'middle', 'font-size': Math.min(gross, breite / (t.length * .56)).toFixed(1), fill: '#fff', ...a }, t);
  const licht = '#f0c462', stein = '#46527a', hell = '#e9e2d6', dunkel = '#26304f';
  svg.setAttribute('viewBox', '0 0 340 366'); svg.setAttribute('role', 'img'); svg.setAttribute('class', 'tf-haus');
  svg.setAttribute('aria-label', T('Was dich trägt') + ': ' + [...SAEULEN.map(s => s[1]), fund].map((s, i) => T(s) + ' ' + n[i]).join(', '));
  e('rect', { width: 340, height: 366, rx: 16, fill: '#16264d' });
  e('path', { d: 'M170 12v24M160.500 21h19', stroke: hell, 'stroke-width': 3.5, fill: 'none' }); e('path', { d: 'M170 36L330 94H10z', fill: hell });
  wort(T('Freiheit'), 170, 83, 150, 21, { class: 'z', fill: dunkel }); e('rect', { x: 16, y: 94, width: 308, height: 12, fill: '#cfc5b4' });
  SAEULEN.forEach(([, name], i) => {
    const x = 22 + 80 * i, h = alle ? 168 * n[i] / alle : 0, y = 284 - h, innen = h > 44;
    e('rect', { x: x - 3, y: 106, width: 62, height: 10, rx: 2, fill: hell }); e('rect', { x: x + 2, y: 116, width: 52, height: 168, fill: stein });
    if (h) e('rect', { x: x + 2, y, width: 52, height: h, fill: licht });
    e('rect', { x: x - 3, y: 284, width: 62, height: 8, rx: 2, fill: hell });
    if (alle) e('text', { x: x + 28, y: innen ? y + 31 : y - 9, 'text-anchor': 'middle', 'font-size': 25, class: 'z', fill: innen ? dunkel : '#fff' }, n[i]);
    wort(T(name), x + 28, 309, 76, 14);
  });
  const an = alle ? 320 * n[4] / alle : 0;
  e('rect', { x: 10, y: 319, width: 320, height: 36, rx: 4, fill: stein }); if (an) e('rect', { x: 10, y: 319, width: an, height: 36, rx: 4, fill: licht });
  e('text', { x: 24, y: 343.5, 'font-size': 19, class: 'z', fill: an > 130 ? dunkel : '#fff' }, T(fund));
  if (alle) e('text', { x: 316, y: 345, 'text-anchor': 'end', 'font-size': 23, class: 'z', fill: an > 300 ? dunkel : '#fff' }, n[4]);
  $('trHaus').replaceChildren(svg);
  // Ein Hinweis erst nach zehn Abenden und nur zur Säule, die klar am seltensten vorkam
  const reihe = SAEULEN.map(([k], i) => [k, n[i]]).sort((a, b) => a[1] - b[1]), w = alle >= 10 && reihe[0][1] <= alle / 4 && reihe[0][1] < reihe[1][1] ? reihe[0][0] : null;
  $('trRat').classList.toggle('hidden', !w); $('trRat').textContent = w ? WENIG[w] : '';
}
function render() {
  const days = [], now = new Date();
  for (let i = span - 1; i >= 0; i--) { const d = new Date(now); d.setDate(now.getDate() - i); days.push([key(d), data.days[key(d)] || {}]); }
  const c = data.config || {}, routine = Array.isArray(c.routine) ? c.routine : [];
  let rein = 0, fall = 0, best = 0, run = 0, rFull = 0, rDays = 0, ave = 0, bew = 0, nf = 0, sieg = 0, surf = 0, surfDays = 0, abl = 0, dank = 0, fok = 0;
  const mM = [], mA = [];
  for (const [, x] of days) {
    if (x.rein === true) { rein++; run++; best = Math.max(best, run); } else if (x.rein === false) { fall++; run = 0; } 
    if (routine.length && x.routine) { rDays++; if (routine.every(r => x.routine[r])) rFull++; }
    if (['m', 't', 'a'].every(k => (x.ave || {})[k] >= 3)) ave++;
    bew += (x.bewegung || []).length; nf += (x.notfall || []).length; sieg += (x.notfall || []).filter(n => n.widerstanden).length;
    if (x.zeit) { surf += x.zeit.surf || 0; abl += x.zeit.ablenkung || 0; surfDays++; }
    if ((x.dank || []).some(Boolean)) dank++;
    fok += (x.fokus || []).length;
    if (x.moodM != null) mM.push(x.moodM); if (x.moodA != null) mA.push(x.moodA);
  }
  const R = $('tRein'), W = $('tGew'), Z = $('tZeit'); R.innerHTML = W.innerHTML = Z.innerHTML = '';
  tile(R, rein, rein === 1 ? 'reiner Tag' : 'reine Tage'); tile(R, best, 'Tage längste Serie'); tile(R, fall, fall === 1 ? 'Tag gefallen' : 'Tage gefallen');
  tile(R, nf ? `${sieg} von ${nf}` : '0', nf ? 'Mal widerstanden mit Notfall-Hilfe' : 'Mal Notfall-Hilfe');
  if (routine.length) tile(W, proz(rFull, rDays), 'alle Gewohnheiten');
  tile(W, ave, 'Tage mit allen drei Ave'); tile(W, dank, 'Tage Dankbarkeit'); tile(W, bew, 'Mal Bewegung');
  tile(Z, zeit(surfDays ? Math.round(surf / surfDays / 60) : 0), 'im Schnitt'); tile(Z, proz(abl, surf), 'davon Ablenkung'); tile(Z, fok, 'Fokus-Unterbrechungen');
  const st = $('strip'); st.innerHTML = ''; st.classList.toggle('kurz', span <= 30);
  for (const [k, x] of days) { const i = document.createElement('i'); if (x.rein === true) i.className = 'r'; else if (x.rein === false) i.className = 'f'; if (k === key(now)) i.classList.add('h'); i.title = k; st.append(i); }
  traegt(days); schwer(days); vorher(days);
  const ch = $('chart'); ch.innerHTML = '';
  const last = days.slice(-Math.min(span, 60)); const max = Math.max(60, ...last.map(([, x]) => (x.zeit && x.zeit.surf) || 0));
  for (const [k, x] of last) { const d = document.createElement('div'); const v = (x.zeit && x.zeit.surf) || 0; d.style.height = (100 * v / max) + '%'; if (x.zeit && x.zeit.ablenkung > v / 2) d.className = 'ab'; d.title = `${k}: ${Math.round(v / 60)} Min.`; ch.append(d); }
  $('chartLeg').textContent = `Letzte ${last.length} Tage, höchster Wert ${zeit(Math.round(max / 60))}`;
  const M = $('mood'); M.innerHTML = '';
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const am = avg(mM), aa = avg(mA);
  tile(M, am == null ? 'noch offen' : MOODS[Math.round(am)], 'am Morgen, im Schnitt'); tile(M, aa == null ? 'noch offen' : MOODS[Math.round(aa)], 'am Abend, im Schnitt');
}
for (const b of document.querySelectorAll('#seg button')) b.onclick = () => { span = +b.dataset.v; document.querySelectorAll('#seg button').forEach(x => x.classList.toggle('on', x === b)); render(); };
window.lumen.diary('get').then(d => { data = d || { days: {} }; render(); });
window.lumenModus = () => { if (data) render(); };
document.addEventListener('lumen-ausrichtung', () => { if (data) render(); });
lumenNeuerTag();
