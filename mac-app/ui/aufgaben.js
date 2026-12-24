const $ = id => document.getElementById(id);
const A = (c, a) => window.lumen.aufgaben(c, a);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const WDH = { taeglich: 'täglich', woechentlich: 'jede Woche', monatlich: 'jeden Monat' };
let liste = [], tagebuch = [], offenId = null, notizSp = null, wahl = '';
const uhr = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const notiz = lumenVerzoegert(() => notizSp && notizSp(), 500);
function wann(x) {
  if (!x.datum) return '';
  const h = key(new Date()), m = new Date(); m.setDate(m.getDate() + 1);
  const [y, mo, d] = x.datum.split('-').map(Number);
  const tag = x.datum === h ? 'Heute' : x.datum === key(m) ? window.lumenMorgen : new Date(y, mo - 1, d).toLocaleDateString((window.LUMEN_LOCALE || 'de-CH'), { weekday: 'short', day: 'numeric', month: 'short' });
  const T = window.t || (s => s);
  return T(tag + (x.zeit ? ', ' + x.zeit + ' Uhr' : '')) + (x.wdh ? ' · ' + T(WDH[x.wdh]) : '');
}
// Was liegen blieb, steht ruhig da: «Von gestern», in der letzten Woche mit Wochentag, sonst mit Datum. Nichts davon ist rot (wie bei den Säulen).
const VON = ['Von Sonntag', 'Von Montag', 'Von Dienstag', 'Von Mittwoch', 'Von Donnerstag', 'Von Freitag', 'Von Samstag'];
function seit(x) {
  const T = window.t || (s => s), [y, mo, d] = x.datum.split('-').map(Number), dt = new Date(y, mo - 1, d);
  if (x.datum === key(plus(-1))) return T('Von gestern');
  if (x.datum > key(plus(-7))) return T(VON[dt.getDay()]);
  return T('Vom {0}').replace('{0}', dt.toLocaleDateString(window.LUMEN_LOCALE || 'de-CH', { day: 'numeric', month: 'long' }));
}
function zeile(x) {
  const h = key(new Date()), r = el('div', 'a' + (x.erledigt ? ' done' : '') + (offenId === x.id ? ' auf' : ''));
  const cb = el('input'); cb.type = 'checkbox'; cb.checked = x.erledigt; cb.onchange = async () => { liste = await A('erledigt', { id: x.id, an: cb.checked }); zeichne(); };
  const t = el('div', 't'); const tt = offenId === x.id ? el('input', 'tt') : el('div', '', x.t); tt.translate = false; // Eigene Worte nie übersetzen
  if (offenId === x.id) { tt.type = 'text'; tt.value = x.t; tt.maxLength = 200; tt.setAttribute('aria-label', 'Aufgabe'); tt.onclick = e => e.stopPropagation(); tt.onkeydown = e => { if (e.key === 'Enter') sv.click(); }; }
  t.append(tt);
  const spaet = !x.erledigt && x.datum && x.datum < h, w = spaet ? '' : wann(x);
  if (spaet || w || x.notiz) { const sm = el('small', '', [w, x.notiz ? '📝 ' + (window.t || (s => s))('Notiz') : ''].filter(Boolean).join(' · ')); if (spaet) { if (sm.textContent) sm.prepend(' · '); sm.prepend(el('b', 'alt', seit(x) + (x.wdh ? ' · ' + (window.t || (s => s))(WDH[x.wdh]) : ''))); }
    // Wiederholtes behält seinen Tag: Abhaken führt von selbst zum nächsten Mal
    if (spaet && !x.wdh) { const b = el('button', '', 'Auf heute verschieben'); b.type = 'button'; b.onclick = async e => { e.stopPropagation(); await notiz.sofort(); liste = await A('speichern', { ...x, datum: h, zeit: x.zeit > uhr() ? x.zeit : '' }); zeichne(); }; sm.append(b); }
    t.append(sm); }
  t.onclick = async () => { await notiz.sofort(); offenId = offenId === x.id ? null : x.id; zeichne(); };
  const ed = el('div', 'ed'), ta = el('textarea'); ta.placeholder = 'Notiz'; ta.value = x.notiz;
  // Text und Notiz speichern sich beim Tippen selbst, damit beim Wechsel zu einer anderen Aufgabe nichts verloren geht
  if (offenId === x.id) { notizSp = async () => { const n = tt.value.trim() || x.t; if (ta.value === x.notiz && n === x.t) return; x.notiz = ta.value; x.t = n; await A('speichern', x); }; ta.oninput = tt.oninput = notiz.bald; }
  const o = el('div', 'opt'); const d = el('input'); d.type = 'date'; d.value = x.datum; const z = el('input'); z.type = 'time'; z.value = x.zeit;
  const sel = el('select'); for (const [v, n] of [['', 'einmal'], ['taeglich', 'täglich'], ['woechentlich', 'jede Woche'], ['monatlich', 'jeden Monat']]) { const op = el('option', '', n); op.value = v; if (x.wdh === v) op.selected = true; sel.append(op); }
  const sv = el('button', 'sec', 'Speichern'); sv.style.cssText = 'font-size:12.5px;padding:5px 10px';
  sv.onclick = async () => { liste = await A('speichern', { ...x, t: tt.value.trim() || x.t, notiz: ta.value, datum: d.value || (z.value || sel.value ? key(new Date()) : ''), zeit: z.value, wdh: sel.value }); offenId = null; zeichne(); };
  o.append(el('span', '', 'Am'), d, el('span', '', 'um'), z, sel, sv); ed.append(ta, o); t.append(ed); ed.onclick = e => e.stopPropagation();
  const del = el('button', 'x', '×'); del.title = 'Löschen'; del.onclick = async () => { liste = await A('loeschen', x.id); zeichne(); };
  r.append(cb, t, del); return r;
}
function zeichne() {
  const h = key(new Date()), box = { heute: [], spaeter: [], offen: [], erledigt: [] };
  for (const x of liste) (x.erledigt ? box.erledigt : !x.datum ? box.offen : x.datum <= h ? box.heute : box.spaeter).push(x);
  const so = (a, b) => (a.datum + a.zeit).localeCompare(b.datum + b.zeit);
  const alleLeer = Object.values(box).every(a => !a.length);
  for (const [k, arr] of Object.entries(box)) { const c = $(k); c.innerHTML = ''; arr.sort(so); const zeigen = arr.length || k === 'heute'; c.style.display = zeigen ? '' : 'none'; if (c.previousElementSibling) c.previousElementSibling.style.display = zeigen ? '' : 'none'; if (!arr.length && k === 'heute') c.append(el('div', 'leer', alleLeer ? 'Keine Aufgaben. Schreib oben, was du dir vornimmst.' : 'Heute ist nichts fällig. Schön!')); for (const x of arr) c.append(zeile(x)); }
  $('clean').classList.toggle('hidden', !box.erledigt.length);
  const tb = $('tb'); tb.innerHTML = '';
  if (!tagebuch.length) tb.append(el('div', 'hinweis', 'Für heute stehen im Tagebuch noch keine Aufgaben.'));
  for (const x of tagebuch) { const z = el('div', x.d ? 'd' : '', (x.d ? '✓ ' : '○ ') + x.t); z.translate = false; tb.append(z); }
}
async function add() {
  const t = $('t').value.trim(); if (!t) return;
  let d = $('d').value; if (!d && ($('z').value || $('w').value)) d = key(new Date());
  liste = await A('speichern', { t, datum: d, zeit: $('z').value, wdh: $('w').value });
  $('t').value = ''; $('z').value = ''; $('w').value = ''; $('d').value = ''; wahl = ''; for (const k of ['d', 'z', 'w']) $(k).classList.add('hidden'); chipsZeigen(); zeichne(); $('t').focus();
}
// Datum mit einem Tipp: Heute, Morgen … setzen das Datumsfeld, «Anderes Datum», «Uhrzeit» und «Wiederholen» öffnen ihr Feld
const TAG = { heute: () => plus(0), morgen: () => plus(1), we: () => { const w = new Date().getDay(); return plus(w === 6 ? 1 : 6 - w); }, woche: () => plus((8 - new Date().getDay()) % 7 || 7) };
function chipsZeigen() {
  for (const b of $('schnell').children) {
    const an = b.dataset.d ? wahl === b.dataset.d : !$(b.dataset.f).classList.contains('hidden');
    b.classList.toggle('on', an); b.setAttribute('aria-pressed', an);
  }
}
$('schnell').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const { d, f } = b.dataset;
  if (d) {
    wahl = wahl === d ? '' : d;
    $('d').value = wahl && TAG[wahl] ? key(TAG[wahl]()) : '';
    $('d').classList.toggle('hidden', wahl !== 'datum');
  } else { const zu = $(f).classList.toggle('hidden'); $(f).value = zu || f === 'z' ? '' : 'woechentlich'; }
  chipsZeigen();
  const feld = d ? (wahl === 'datum' && $('d')) : (!$(f).classList.contains('hidden') && $(f));
  if (feld) { feld.focus(); try { feld.showPicker(); } catch {} } else $('t').focus();
};
$('add').onclick = add; $('t').addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
$('clean').onclick = async () => { liste = await A('aufraeumen'); zeichne(); };
$('tbOpen').onclick = () => A('tagebuch');
A('liste').then(r => {
  liste = r.liste; tagebuch = r.tagebuch; zeichne();
  // Treffer aus «Alles finden»: Aufgabe aufgeklappt zeigen
  window.lumenZiel(id => { if (!liste.some(x => x.id === id)) return; offenId = id; zeichne(); const z = document.querySelector('.a.auf'); if (z) z.scrollIntoView({ block: 'center' }); });
});
window.lumen.on('abgleich', d => { if (d && (d.geaendert || []).includes('aufgaben')) A('liste').then(r => { liste = r.liste; tagebuch = r.tagebuch; zeichne(); }); });
window.lumenNichtNeu = () => !!$('t').value.trim();
lumenNeuerTag();
{ const b = document.querySelector('#schnell [data-d=morgen]'); b.translate = false; b.textContent = window.lumenMorgen; }
if (innerWidth <= 560) $('t').placeholder = 'Neue Aufgabe'; // am iPhone wäre das Beispiel abgeschnitten
