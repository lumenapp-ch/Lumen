// Die Säule von heute: ein kleiner Schritt. Die Leiste zeigt, welcher Wochentag welche Säule hat; abhaken lässt sich nur heute.
// Was man nicht macht, wird nirgends gezählt oder rot markiert.
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const HAKEN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
let stand = { ok: false }, heute = new Date(), gewaehlt = null, sucht = ''; // sucht = Säule, in der man gerade etwas anderes aussucht; gewaehlt = Abstand in Tagen zum Montag dieser Woche
const wt = () => (heute.getDay() + 6) % 7;
const datum = i => new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() - wt() + i);
const tagName = (d, weekday) => d.toLocaleDateString(window.LUMEN_LOCALE || 'de-CH', { weekday });
const sende = async neu => { const r = await window.lumen.saeule('setzen', neu); if (r) stand = r; zeigen(); };
const knopf = (txt, cls, tun) => { const b = el('button', 'k', txt); if (cls) b.classList.add(cls); b.type = 'button'; b.onclick = tun; return b; };

function zeigen() {
  const istHeute = gewaehlt === wt(), d = datum(gewaehlt);
  const o = { ausrichtung: window.lumenAusrichtung, modus: document.documentElement.classList.contains('modus-glaube') ? 'glaube' : '' }, S = window.lumenSaeulen, s = S.fuerTag(d, o, istHeute ? stand : null);
  const auswahl = istHeute && !!sucht && S.auswahl(o.ausrichtung).includes(sucht); $('wahl').hidden = !auswahl; $('tag').hidden = auswahl;
  if (auswahl) return waehlen(S, o, s);
  const jetzt = s.eigen ? { s: s.saeule, t: s.schritt } : { s: s.saeule, i: s.i };
  $('bild').style.backgroundImage = `url("bilder/${s.bild}.jpg"), url("bilder/${s.bild}-klein.jpg")`; $('bild').style.backgroundPosition = s.ort;
  $('name').textContent = s.name; $('schritt').textContent = s.schritt; $('schritt').translate = !s.eigen;
  $('wann').textContent = istHeute ? 'Heute' : tagName(d, 'long');
  $('woche').replaceChildren(...Array.from({ length: 7 }, (_, i) => {
    const b = el('button', i === wt() ? 'heute' : '', tagName(datum(i), 'short').replace('.', '')); b.type = 'button'; b.translate = false;
    b.setAttribute('aria-label', tagName(datum(i), 'long')); b.setAttribute('aria-pressed', String(i === gewaehlt));
    b.onclick = () => { gewaehlt = i; zeigen(); $('woche').children[i].focus(); }; return b;
  }));
  const t = $('tun'); t.textContent = '';
  if (!istHeute) return t.append(knopf('Zurück zu heute', '', () => { gewaehlt = wt(); zeigen(); }));
  if (stand.ok) {
    const ja = el('p', 'ja'); ja.innerHTML = HAKEN; ja.append(el('span', '', 'Gemacht. Schön.'));
    return t.append(ja, knopf('Doch noch nicht', '', () => sende({ ...jetzt, ok: false })));
  }
  t.append(knopf('Habe ich gemacht', 'v', () => sende({ ...jetzt, ok: true })), knopf('Heute passt etwas anderes', '', () => { sucht = s.saeule; zeigen(); scrollTo(0, 0); $('wahlTitel').focus(); }));
}
// «Heute passt etwas anderes»: 18 Schritte je Säule, jede Säule oder etwas Eigenes
function waehlen(S, o, jetzt) {
  const nimm = neu => { sucht = ''; sende({ ...neu, ok: false }).then(() => { scrollTo(0, 0); $('schritt').focus(); }); }, [bild, ort] = S.BILD[sucht];
  $('bild').style.backgroundImage = `url("bilder/${bild}.jpg"), url("bilder/${bild}-klein.jpg")`; $('bild').style.backgroundPosition = ort; $('name').textContent = S.NAME[sucht];
  $('saeulen').replaceChildren(...S.auswahl(o.ausrichtung).map(k => { const b = el('button', '', S.NAME[k]); b.type = 'button'; b.setAttribute('aria-pressed', String(k === sucht)); b.onclick = () => { sucht = k; zeigen(); $('saeulen').querySelector('[aria-pressed=true]').focus(); }; return b; }));
  const alle = S.schritte(sucht, o);
  $('liste').replaceChildren(...S.GRUPPE.flatMap((g, n) => [el('h3', '', g), ...alle.slice(n * 6, n * 6 + 6).map((t, i) => {
    const b = el('button', 'w', t), da = !jetzt.eigen && jetzt.saeule === sucht && jetzt.i === n * 6 + i; b.type = 'button'; b.setAttribute('aria-pressed', String(da)); b.onclick = () => nimm({ s: sucht, i: n * 6 + i }); return b;
  })]));
  $('eigen').onsubmit = e => { e.preventDefault(); const t = $('eigenT').value.trim(); if (t) { $('eigenT').value = ''; nimm({ s: sucht, t }); } };
}
$('zurueck').onclick = () => { sucht = ''; zeigen(); };
$('haus').onclick = () => window.lumen.saeule('haus');
async function laden() {
  heute = new Date(); if (gewaehlt == null) gewaehlt = wt();
  stand = (await window.lumen.saeule('stand')) || stand; zeigen();
}
laden();
// Ausrichtung oder Modus geändert, neuer Tag, anderes Gerät: neu zeichnen
window.lumenModus = zeigen;
let tag = heute.toDateString();
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (new Date().toDateString() !== tag) { tag = new Date().toDateString(); gewaehlt = null; sucht = ''; } laden(); });
