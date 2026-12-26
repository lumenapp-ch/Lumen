// Alle Werkzeuge in Kästen nach Thema (Wahl 23.12.). Erst unter «Anpassen» erscheinen Häuschen (Startseite, bis 10) und Nadel (Seitenleiste).
// Dazu «Meine Web-Apps»: eigene Web-Apps hinzufügen und entfernen (18.12.)
const L = window.lumen, N = window.LUMEN_NAMEN, TON = window.LUMEN_TON;
const $ = id => document.getElementById(id);
const esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const HAUS = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.5 12 4l8.5 6.5"/><path d="M5.5 9.5V20h13V9.5"/></svg>';
const TAG = { schutz: '<span class="tag s">Schutzregeln</span>', freigabe: '<span class="tag f">nur mit Freigabe</span>' };
let start = [], msg = [], wa = [], leiste = [], anpassen = false, versteckt = []; // versteckt: Bereiche für Erwachsene auf dem Handy eines Kindes
const NADEL = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l-1 5 3 3H7l3-3z"/><path d="M12 12v8"/></svg>';
const nrm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const tx = x => (window.t ? window.t(x) : x);
// Anordnung der Kästen auf 12 Spalten; Microsoft 365 teilt sich die letzte Zeile mit «Praktisches»
const REIHE = [['Mein Weg', 's5'], ['Hilfe und Begleitung', 's7'], ['Glaube', ''], ['Dokumente und Wissen', ''], ['Planen und Kontakt', ''], ['Meine Web-Apps', ''], ['Microsoft 365', 's5'], ['Praktisches', 's12']];
function eintrag([k, d]) {
  const st = start.includes(k), le = leiste.includes(k), w = wa.find(x => x.id === k), n = esc(tx(N[k]));
  const info = [w ? w.host : tx(d), w && w.stufe === 'schutz' ? tx('Schutzregeln') : '', w && w.stufe === 'freigabe' ? tx('nur mit Freigabe') : ''].filter(Boolean).join(' · ');
  const t1 = tx(st ? 'Von der Startseite nehmen' : 'Auf die Startseite'), t2 = tx(le ? 'Aus der Seitenleiste nehmen' : 'In die Seitenleiste');
  return `<div class="i" data-k="${k}" title="${esc(info)}"${anpassen ? ' role="group"' : ' role="button" tabindex="0"'} aria-label="${n}"><span class="tile ${TON[k]}">${window.lumenSvg(k, 30)}</span><b>${esc(N[k])}</b>` +
    (anpassen ? `<button class="star${st ? ' on' : ''}" data-f="${k}" aria-pressed="${st}" title="${esc(t1)}" aria-label="${n}: ${esc(t1)}">${HAUS}</button>` +
      `<button class="pin${le ? ' on' : ''}" data-p="${k}" aria-pressed="${le}" title="${esc(t2)}" aria-label="${n}: ${esc(t2)}">${NADEL}</button>` +
      (w ? `${TAG[w.stufe] || ''}<button class="weg" data-weg="${k}">Entfernen</button>` : '') : '') + '</div>';
}
function zeichnen() {
  document.body.classList.toggle('anp', anpassen);
  $('anpassen').textContent = anpassen ? 'Fertig' : 'Anpassen'; $('anpassen').setAttribute('aria-pressed', String(anpassen));
  $('anpassen').hidden = !!window.lumenIOS && !wa.length; // am iPhone wählt man Favoriten unter «Mehr», hier gibt es nur Web-Apps zu entfernen
  $('anph').classList.toggle('hidden', !anpassen); $('kachelnAuf').classList.toggle('hidden', !anpassen || !!window.lumenIOS);
  $('anph').textContent = `Häuschen: auf die Startseite (${start.length} von 10). Nadel: in deine Seitenleiste. Was in der Seitenleiste steht, zeigt die Startseite nicht nochmals.`;
  const q = nrm($('suche').value.trim()), fokus = document.activeElement && (document.activeElement.dataset.f ? '[data-f="' + document.activeElement.dataset.f + '"]' : document.activeElement.dataset.p ? '[data-p="' + document.activeElement.dataset.p + '"]' : '');
  const gr = new Map(window.lumenThemen(msg).map(([g, l]) => [g, l.filter(([k]) => !versteckt.includes(k))]).filter(([, l]) => l.length));
  if (q) {
    const l = [...gr].flatMap(([, x]) => x).filter(([k, d]) => [N[k], tx(N[k]), d, tx(d)].some(x => nrm(x).includes(q)));
    $('g').innerHTML = l.length ? `<div class="ks"><section class="k s12"><div class="r">${l.map(eintrag).join('')}</div></section></div>` : '<p class="anph">Nichts gefunden.</p>';
  } else {
    if (!gr.has('Meine Web-Apps')) gr.set('Meine Web-Apps', []);
    const namen = REIHE.map(([n]) => n), alle = [...REIHE, ...[...gr.keys()].filter(n => !namen.includes(n)).map(n => [n, 's12'])];
    $('g').innerHTML = '<div class="ks">' + alle.filter(([n]) => gr.has(n)).map(([n, s]) => {
      if (n === 'Praktisches' && gr.has('Microsoft 365')) s = 's7';
      return `<section class="k ${s}"><h2 class="grp">${n}</h2><div class="r">${gr.get(n).map(eintrag).join('')}` +
        (n === 'Meine Web-Apps' ? `<div class="i" id="neu" role="button" tabindex="0" aria-label="${esc(tx('Web-App hinzufügen'))}" title="${esc(tx('Web-App hinzufügen'))}"><span class="tile plus">+</span><b>Hinzufügen</b></div>` : '') +
        (n === 'Hilfe und Begleitung' ? '<p class="hilfetext">Hier findest du Menschen, die zuhören. Und du kannst selbst jemanden begleiten.</p>' : '') + '</div></section>';
    }).join('') + '</div>';
  }
  for (const c of document.querySelectorAll('.i[data-k]')) { if (!anpassen) c.onclick = () => L.ui('seite', c.dataset.k); c.oncontextmenu = e => { e.preventDefault(); L.leiste('menu', c.dataset.k); }; }
  for (const p of document.querySelectorAll('.pin')) p.onclick = async () => {
    const k = p.dataset.p;
    leiste = await L.leiste(leiste.includes(k) ? 'weg' : 'dazu', k) || leiste; zeichnen();
  };
  if ($('neu')) $('neu').onclick = () => oeffnen();
  for (const b of document.querySelectorAll('.weg')) b.onclick = async () => {
    if (b.dataset.sicher !== '1') { b.dataset.sicher = '1'; b.textContent = 'Wirklich entfernen?'; return; }
    await L.werkzeuge('webappWeg', b.dataset.weg); location.replace('werkzeuge.html');
  };
  for (const s of document.querySelectorAll('.star')) s.onclick = async () => {
    const k = s.dataset.f, m = $('msg');
    m.textContent = '';
    if (start.includes(k)) start = start.filter(x => x !== k);
    else if (start.length >= 10) { m.textContent = 'Auf der Startseite haben höchstens 10 Symbole Platz. Nimm zuerst eines weg.'; return; }
    else start = start.concat(k);
    start = await L.werkzeuge('setzen', start) || start; zeichnen();
  };
  if (fokus && document.querySelector(fokus)) document.querySelector(fokus).focus();
}
$('kachelnAuf').onclick = () => { location.href = 'darstellung.html#startseite'; };
$('anpassen').onclick = () => { anpassen = !anpassen; $('msg').textContent = ''; zeichnen(); };

// ---------- Fenster «Web-App hinzufügen» ----------
document.documentElement.append($('dim')); // ausserhalb von body: body hat eine Einblend-Animation, die position:fixed verschiebt
const FARBEN = ['gold', 'sonne', 'rot', 'salbei', 'blau', 'lila', 'terra', 'navy'];
let ton = 'navy', gewaehltK = '', nameSelbst = false, pruefT = null, pruefNr = 0, ok = false;
$('farben').innerHTML = FARBEN.map(f => `<i class="${f}${f === ton ? ' sel' : ''}" data-t="${f}" title="Farbe"></i>`).join('');
for (const i of document.querySelectorAll('#farben i')) i.onclick = () => { ton = i.dataset.t; for (const x of document.querySelectorAll('#farben i')) x.classList.toggle('sel', x === i); vorschau(); };
function vorschau() { const v = $('vorschau'); v.className = 'tile ' + ton; v.textContent = ($('wName').value.trim()[0] || '?').toUpperCase(); }
function note(text, art) { const n = $('wNote'); n.className = 'note ' + (art || ''); n.textContent = text; n.classList.toggle('hidden', !text); }
async function pruefen() {
  const nr = ++pruefNr, url = $('wUrl').value.trim();
  ok = false; $('wOk').disabled = true;
  if (!url) return note('');
  const r = await L.werkzeuge('webappPruefen', url);
  if (nr !== pruefNr || !r) return;
  if (r.leer) return note('Bitte eine Adresse wie notion.so eingeben.', 'err');
  if (!r.ok) return note(r.fehler, 'err');
  if (!nameSelbst) { $('wName').value = r.name || ''; vorschau(); }
  note((r.stufe === 'schutz' ? `${r.name} bekommt Schutzregeln. ` : '') + r.text, r.stufe);
  ok = true; $('wOk').disabled = false;
}
$('wUrl').oninput = () => { gewaehltK = ''; clearTimeout(pruefT); pruefT = setTimeout(pruefen, 350); };
$('wName').oninput = () => { nameSelbst = !!$('wName').value.trim(); vorschau(); };
$('wUrl').onkeydown = $('wName').onkeydown = e => { if (e.key === 'Enter' && ok) hinzu(); if (e.key === 'Escape') zu(); };
function oeffnen(url, name) {
  $('dim').classList.remove('hidden'); nameSelbst = false; gewaehltK = '';
  $('wUrl').value = url || ''; $('wName').value = name || ''; vorschau(); note(''); ok = false; $('wOk').disabled = true; $('wOk').textContent = 'Hinzufügen';
  if (url) pruefen();
  $('wUrl').focus();
}
function zu() { $('dim').classList.add('hidden'); if (location.hash) history.replaceState(null, '', 'werkzeuge.html'); }
$('wAb').onclick = zu;
$('dim').onclick = e => { if (e.target === $('dim')) zu(); };
async function hinzu() {
  if (!ok) return;
  $('wOk').disabled = true; $('wOk').textContent = 'Symbol wird geholt …';
  const r = await L.werkzeuge('webappNeu', { k: gewaehltK || undefined, url: $('wUrl').value.trim(), name: $('wName').value.trim(), ton });
  if (!r || !r.ok) { $('wOk').disabled = false; $('wOk').textContent = 'Hinzufügen'; return note((r && r.fehler) || 'Hinzufügen ging nicht.', 'err'); }
  location.replace('werkzeuge.html');
}
$('wOk').onclick = hinzu;

window.lumenSymNeu = () => zeichnen();
$('suche').oninput = () => zeichnen();
Promise.all([L.werkzeuge('start'), L.werkzeuge('messenger'), L.werkzeuge('webapps'), L.werkzeuge('beliebt'), L.leiste('get'), L.werkzeuge('versteckt')]).then(([f, m, w, b, ls, vs]) => {
  versteckt = Array.isArray(vs) ? vs : [];
  anpassen = location.hash === '#leiste'; // «Seitenleiste wählen …» öffnet gleich das Anpassen
  start = f || []; msg = m || []; wa = w || []; leiste = (ls && ls.leiste) || []; zeichnen();
  const bl = (b || []).filter(x => !x.da && !x.gruppe);
  const ms = (b || []).filter(x => x.gruppe === 'Microsoft 365' && !x.da);
  $('chips').innerHTML = bl.map((x, i) => `<button class="chip" data-i="${i}">${esc(x.name)}${TAG[x.stufe] || ''}</button>`).join('') +
    (ms.length ? `<button class="chip" id="msAlle">Microsoft 365 <span class="tag s" style="background:#e0eaf3;color:#3f6690">${ms.length} Apps</span></button>` : '') || '<span class="klein">Alle schon hinzugefügt.</span>';
  for (const c of document.querySelectorAll('.chip[data-i]')) c.onclick = () => { const x = bl[+c.dataset.i]; gewaehltK = x.k; nameSelbst = false; $('wUrl').value = x.url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, ''); $('wName').value = x.name; vorschau(); pruefen(); };
  if ($('msAlle')) $('msAlle').onclick = async () => {
    $('msAlle').disabled = true; $('msAlle').textContent = 'Microsoft 365 wird hinzugefügt …';
    const r = await L.werkzeuge('paket', 'Microsoft 365');
    if (r && r.ok) location.replace('werkzeuge.html'); else { $('msAlle').textContent = 'Ging nicht'; }
  };
  if (location.hash === '#neu') oeffnen();
  window.addEventListener('hashchange', () => { if (location.hash === '#neu') oeffnen(); if (location.hash === '#leiste') { anpassen = true; zeichnen(); } });
});
