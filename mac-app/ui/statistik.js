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
  if (routine.length) tile(W, proz(rFull, rDays), 'ganze Morgenroutine');
  tile(W, ave, 'Tage mit allen drei Ave'); tile(W, dank, 'Tage Dankbarkeit'); tile(W, bew, 'Mal Bewegung');
  tile(Z, zeit(surfDays ? Math.round(surf / surfDays / 60) : 0), 'im Schnitt'); tile(Z, proz(abl, surf), 'davon Ablenkung'); tile(Z, fok, 'Fokus-Unterbrechungen');
  const st = $('strip'); st.innerHTML = ''; st.classList.toggle('kurz', span <= 30);
  for (const [k, x] of days) { const i = document.createElement('i'); if (x.rein === true) i.className = 'r'; else if (x.rein === false) i.className = 'f'; if (k === key(now)) i.classList.add('h'); i.title = k; st.append(i); }
  schwer(days);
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
lumenNeuerTag();
