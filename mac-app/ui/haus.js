// «Dein Haus»: Wenige kurze Fragen, eine je Säule. Jede Antwort gilt sofort, «Weiter» ohne Antwort ist immer erlaubt.
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const DIENSTE = [['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['snapchat', 'Snapchat']];
const VORSCHLAG = ['Morgengebet', 'Ohne Handy aufstehen', 'Zehn Minuten hinausgehen', 'Jeden Tag fünf Seiten lesen', 'Um 22 Uhr schlafen gehen'].map(x => (window.t ? window.t(x) : x)); // gespeichert wird der Text in der Sprache der App
let d = { warum: '', hilfe: '', verzicht: {}, gewohnheiten: [] }, nr = 0; // nr = Infinity: Übersicht am Schluss
const ohne = () => window.lumenAusrichtung === 'ohne', kampf = () => !document.documentElement.classList.contains('modus-glaube');
const langBis = x => !!x.bis && x.bis - Date.now() > 30 * 36e5, tag = ms => new Date(ms).toLocaleDateString(window.LUMEN_LOCALE || 'de-CH', { day: 'numeric', month: 'long' }); // zwei Wochen weglassen (nachfall.js)
const sende = async (cmd, arg) => { d = (await window.lumen.haus(cmd, arg)) || d; };
const wahl = (txt, an, tun, eigen) => { const b = el('button', 'w', txt); b.type = 'button'; b.translate = !eigen; b.setAttribute('aria-pressed', String(an)); b.onclick = tun; return b; };
// Nach dem Antippen neu zeichnen und auf demselben Knopf bleiben
const neu = async (cmd, arg, i) => { await sende(cmd, arg); zeigen(); const l = $('inhalt').querySelectorAll('.w'); if (l[i]) l[i].focus({ preventScroll: true }); };

const FRAGEN = {
  warum: { s: 'Mein Warum', t: 'Wofür willst du frei werden?', l: 'Darauf steht dein ganzes Haus. Ein Satz genügt.', bau(box) {
    const t = el('textarea'); t.maxLength = 600; t.value = d.warum; t.setAttribute('aria-label', 'Mein Warum'); t.placeholder = 'Zum Beispiel: Ich will für meine Familie wirklich da sein.';
    t.onchange = () => sende('warum', t.value); box.append(t);
  } },
  verzicht: { s: 'Verzicht', t: 'Was lässt du eine Zeit lang weg?', l: 'Weniger Ablenkung macht dich stärker. Lumen öffnet dann diese Seiten nicht mehr.', bau(box) {
    const v = d.verzicht || {}, an = k => !!v[k] && (!v[k].bis || langBis(v[k]));
    DIENSTE.forEach(([k, n], i) => box.append(wahl(n, an(k), () => neu('verzicht', { k, an: !an(k) }, i), true)));
    const w = DIENSTE.filter(([k]) => v[k] && v[k].bis).map(([k, n]) => (window.t || String)(langBis(v[k]) ? '{0}: öffnet sich am {1} wieder.' : '{0}: öffnet sich morgen früh wieder.').replace('{0}', n).replace('{1}', tag(v[k].bis)));
    $('klein').textContent = w.length ? w.join(' ') : 'Gilt im Lumen-Browser auf all deinen Geräten mit Abgleich. Änderst du es später, öffnet sich die Seite am nächsten Morgen wieder.';
  } },
  gewohnheit: { s: 'Gewohnheiten', t: 'Was möchtest du einüben?', l: 'Fang klein an. Höchstens drei Gewohnheiten auf einmal.', bau(box) {
    const g = d.gewohnheiten, voll = g.length >= 3, alle = [...VORSCHLAG.filter((x, i) => i || !ohne() || g.includes(x)), ...g.filter(x => !VORSCHLAG.includes(x))];
    alle.forEach((x, i) => { const an = g.includes(x), b = wahl(x, an, () => neu('gewohnheiten', an ? g.filter(y => y !== x) : [...g, x], i), true); b.disabled = !an && voll; box.append(b); });
    if (!voll) {
      const f = el('form', 'eigen'), t = el('input'), k = el('button', 'k', 'Hinzufügen'); t.maxLength = 80; t.placeholder = 'Oder etwas Eigenes'; t.setAttribute('aria-label', 'Eigene Gewohnheit'); t.autocomplete = 'off';
      f.onsubmit = async e => { e.preventDefault(); const x = t.value.trim(); if (x) { await sende('gewohnheiten', [...g, x]); zeigen(); const i = $('inhalt').querySelector('input'); if (i) i.focus(); } };
      f.append(t, k); box.append(f);
    }
    $('klein').textContent = voll ? 'Drei genügen. Sitzt eine fest, kannst du sie loslassen und eine neue einüben.' : 'Sie stehen dann jeden Tag auf deiner Startseite und im Tagebuch.';
  } },
  hilfe: { s: 'Schwerer Moment', t: 'Was soll zuerst kommen, wenn es schwer wird?', l: 'Du entscheidest jetzt in Ruhe. Im schweren Moment steht genau das gross zuoberst.', bau(box) {
    const b = el('div'); box.append(b); window.lumenErsteHilfeWahl(b, d.hilfe, k => sende('hilfe', k));
  } }
};
const liste = () => [ohne() && 'warum', 'verzicht', 'gewohnheit', kampf() && 'hilfe'].filter(Boolean);

function zeigen() {
  if (nr >= liste().length) nr = Infinity;
  const l = liste(), k = l[nr], f = FRAGEN[k], box = $('inhalt'); box.textContent = ''; $('klein').textContent = '';
  $('bild').style.backgroundImage = `url("bilder/haus-${ohne() ? 'ohne-' : ''}${window.LUMEN_LANG || 'de'}.jpg")`;
  $('stand').replaceChildren(...l.map((_, i) => el('i', i <= nr ? 'an' : '')));
  $('zurueck').hidden = nr === 0; $('saeule').hidden = !f;
  if (f) { $('saeule').textContent = f.s; $('titel').textContent = f.t; $('lead').textContent = f.l; f.bau(box); $('weiter').textContent = 'Weiter'; return; }
  $('titel').textContent = 'Dein Haus steht.'; $('lead').textContent = 'Lumen baut jeden Tag mit dir daran weiter. Du kannst hier jederzeit etwas ändern.'; $('weiter').textContent = 'Fertig';
  const w = DIENSTE.filter(([x]) => (d.verzicht || {})[x] && (!d.verzicht[x].bis || langBis(d.verzicht[x]))).map(x => x[1]).join(', '), u = el('ul', 'zeilen');
  for (const x of l) {
    const wert = { warum: d.warum, verzicht: w, gewohnheit: d.gewohnheiten, hilfe: window.lumenErsteHilfeName(d.hilfe) }[x], li = el('li'), texte = [].concat(wert || []).filter(Boolean);
    li.append(el('b', '', FRAGEN[x].s)); (texte.length ? texte : ['Noch offen']).forEach(t => { const s = el('span', '', t); s.style.display = 'block'; if (x === 'warum' || x === 'verzicht' && texte.length) s.translate = false; li.append(s); });
    const b = el('button', '', 'Ändern'); b.type = 'button'; b.setAttribute('aria-describedby', 'z-' + x); li.firstChild.id = 'z-' + x; b.onclick = () => gehe(l.indexOf(x)); li.append(b); u.append(li);
  }
  box.append(u);
}
async function gehe(n) {
  const t = $('inhalt').querySelector('textarea'); if (t && t.value !== d.warum) await sende('warum', t.value);
  const e = $('inhalt').querySelector('.eigen input'); if (e && e.value.trim() && d.gewohnheiten.length < 3) await sende('gewohnheiten', [...d.gewohnheiten, e.value.trim()]);
  if (nr === Infinity && n === nr) return window.lumen.haus('fertig');
  nr = Math.max(0, n); zeigen(); scrollTo(0, 0); $('titel').focus({ preventScroll: true });
}
$('weiter').onclick = () => gehe(nr + 1);
$('zurueck').onclick = () => gehe(nr === Infinity ? liste().length - 1 : nr - 1);
(async () => {
  await sende('stand');
  // Wer schon gebaut hat, landet in der Übersicht
  if (d.hilfe || d.gewohnheiten.length || Object.keys(d.verzicht || {}).length) nr = Infinity;
  zeigen();
})();
document.addEventListener('lumen-ausrichtung', zeigen);
window.lumenModus = zeigen;
