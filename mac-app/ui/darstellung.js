const L = window.lumen, $ = id => document.getElementById(id);
let look = {};
const BILDER = window.LUMEN_BILDER || {};
async function set(p) { look = await L.look('set', p) || look; render(); $('msg').textContent = 'Gespeichert ✓'; setTimeout(() => $('msg').textContent = '', 1500); }
function seg(id, val, key) { $(id).querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.v === val); b.onclick = () => set({ [key]: b.dataset.v, ...(key === 'abend' ? { abendWahl: true } : {}) }); }); }
function render() {
  seg('abend', look.abend, 'abend'); seg('schrift', look.schrift, 'schrift'); seg('kontrast', look.kontrast ? 'an' : 'aus', 'kontrast'); seg('uhr', look.uhr || 'digital', 'uhr'); seg('farbe', look.farbe || 'gold', 'farbe'); seg('dichte', look.dichte || 'normal', 'dichte'); seg('stil', look.stil || 'warm', 'stil'); seg('thema', look.thema || 'creme', 'thema'); seg('ausrichtung', look.ausrichtung || 'katholisch', 'ausrichtung'); seg('sprache', look.sprache || 'de', 'sprache'); seg('symbole', ['hell', 'dunkel', 'linie'].includes(look.symbole) ? look.symbole : 'auto', 'symbole'); symVor(); sprVor(look.sprache || 'de');
  $('arInfo').textContent = { katholisch: 'Mit Tagesheiligem, Mein Patron, Lesungen der Messe, Kirchenjahr mit Farben, Ave Maria und Rosenkranz.', christlich: 'Mit Bibellese, Bibelwort, Gebet am Morgen, Mittag und Abend und den christlichen Festen. Ohne Heilige.', ohne: 'Mit einem Gedanken für jeden Tag, Weisheiten aus der Bibel und Momenten der Stille. Weihnachten und Ostern bleiben im Kalender.' }[look.ausrichtung || 'katholisch']; $('farbe').closest('.card').classList.toggle('hidden', look.stil === 'ruhig');
  $('illu').checked = look.illu !== false;
  $('abendAb').value = look.abendAb || '20:00'; $('abWrap').style.opacity = look.abend === 'auto' ? 1 : .4;
  $('anim').checked = look.anim !== false; $('sekunden').checked = !!look.sekunden; $('wischen').checked = look.wischen !== false;
  if (document.activeElement !== $('name')) $('name').value = look.anzeigeName || '';
  $('bildCard').classList.toggle('hidden', !Object.keys(BILDER).length);
  bilderZeigen(); bildArtZeigen(); kachelnZeigen();
}
// Welche zwei Kacheln die Startseite zeigt (24.12.), mit Live-Vorschau. Wer nimmt, was schon in der anderen Kachel steht, tauscht die beiden.
const KACHEL = () => { const ar = look.ausrichtung || 'katholisch'; return { saeule: 'Säule des Tages', heute: { katholisch: 'Tagesheiliger', christlich: 'Bibellese', ohne: 'Gedanke' }[ar], kurs: 'Mein Kurs' }; };
const kachelJetzt = () => (look.kacheln || 'saeule-heute').split('-');
const kachelMit = (i, k) => { const w = kachelJetzt(); if (w[1 - i] === k) w[1 - i] = w[i]; w[i] = k; return w; };
function kachelVorschau(w) {
  const ar = look.ausrichtung || 'katholisch', s = window.lumenSaeulen.fuerTag(new Date(), { ausrichtung: ar }, {}), N = KACHEL();
  const bild = { saeule: s.bild, heute: { katholisch: 'kunst-bunte-kirchenfenster', christlich: 'kirche-bibel-kreuz', ohne: 'himmel-weite' }[ar], kurs: window.lumenSaeulen.kursBild({}) };
  w.forEach((k, i) => { const d = $('kv').children[i]; d.textContent = N[k]; d.style.setProperty('background-image', `linear-gradient(rgba(16,24,48,.1),rgba(16,24,48,.8)),url("bilder/${bild[k]}-klein.jpg")`, 'important'); });
}
function kachelnZeigen() {
  const w = kachelJetzt(), N = KACHEL();
  ['kGross', 'kKlein'].forEach((id, i) => {
    const box = $(id), stand = JSON.stringify(N); if (box.dataset.stand !== stand) { box.dataset.stand = stand; box.replaceChildren(...Object.entries(N).map(([k, n]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = k; b.textContent = n; return b; })); }
    for (const b of box.children) {
      const an = w[i] === b.dataset.v; b.classList.toggle('on', an); b.setAttribute('aria-pressed', String(an));
      b.onclick = () => set({ kacheln: kachelMit(i, b.dataset.v).join('-') }); b.onmouseenter = b.onfocus = () => kachelVorschau(kachelMit(i, b.dataset.v)); b.onmouseleave = b.onblur = () => kachelVorschau(kachelJetzt());
    }
  });
  kachelVorschau(w);
}
$('abendAb').onchange = () => set({ abendAb: $('abendAb').value });
$('anim').onchange = () => set({ anim: $('anim').checked });
$('sekunden').onchange = () => set({ sekunden: $('sekunden').checked });
$('wischen').onchange = () => set({ wischen: $('wischen').checked });
L.look('get').then(l => { look = l || {}; render(); });

$('name').onchange = () => set({ name: $('name').value });
$('name').onkeydown = e => { if (e.key === 'Enter') $('name').blur(); };

$('illu').onchange = () => set({ illu: $('illu').checked });
// Bildbibliothek nach Themen (1.58): Themen-Leiste oben, darunter die Bilder des gewählten Themas
const THEMEN = window.LUMEN_BILDTHEMEN || [];
let thema = null;
function bilderZeigen() {
  const ids = (look.bilder || []).filter(id => BILDER[id]);
  const proThema = {}; for (const id of ids) (proThema[BILDER[id].thema] = proThema[BILDER[id].thema] || []).push(id);
  if (!thema) thema = (BILDER[look.bild] && BILDER[look.bild].thema) || (THEMEN[0] && THEMEN[0][0]) || 'alle';
  const leiste = $('themen'); leiste.textContent = '';
  for (const [key, name] of THEMEN) {
    if (!proThema[key]) continue;
    const b = document.createElement('button'); b.className = 'thema' + (thema === key ? ' on' : '');
    b.innerHTML = `<span></span><small>${proThema[key].length}</small>`; b.firstChild.textContent = name;
    b.onclick = () => { thema = key; bilderZeigen(); }; leiste.append(b);
  }
  const g = $('gal'); g.textContent = '';
  const none = document.createElement('button'); none.className = 'pic none mini' + (!look.bild && look.kopfbild === false ? ' on' : ''); none.innerHTML = '<i class="k"></i><i></i><i></i><span></span>'; none.lastChild.textContent = 'Kein Bild'; none.onclick = () => set({ bild: '', kopfbild: false });
  // Standard seit 22.12.: Bergfoto nur oben hinter Gruss und Suche (kleine Vorschau der Startseite)
  const berge = document.createElement('button'); berge.className = 'pic none mini berge' + (!look.bild && look.kopfbild !== false ? ' on' : ''); berge.innerHTML = '<i class="k"></i><i></i><i></i><span></span>'; berge.lastChild.textContent = 'Berge oben (Standard)'; berge.onclick = () => set({ bild: '', kopfbild: true }); g.append(berge, none);
  for (const id of proThema[thema] || []) {
    const b = BILDER[id];
    const el = document.createElement('button'); el.className = 'pic' + (look.bild === id ? ' on' : ''); el.title = b.titel;
    el.style.backgroundImage = `url("bilder/${id}-klein.jpg")`;
    const sp = document.createElement('span'); sp.textContent = b.titel; el.append(sp);
    el.onclick = () => set({ bild: id }); g.append(el);
  }
  $('bildAnzahl').textContent = ids.length ? `${ids.length} Bilder in ${Object.keys(proThema).length} Themen` : '';
  const cur = BILDER[look.bild];
  $('credit').textContent = cur ? `Gewählt: ${cur.titel}. ${cur.quelle}` : '';
}

// Bild bleibt gleich, wechselt von selbst oder ist ein eigenes Foto (22.12.), mit Live-Vorschau daneben
const HG = window.LUMEN_HINTERGRUND, TZ = [['morgen', 'Morgen', 7], ['tag', 'Tag', 12], ['abend', 'Abend', 0], ['nacht', 'Nacht', 23]];
const AT = { fest: 'Du wählst ein Bild, und es bleibt, bis du ein anderes nimmst. Am Anfang sind es die Berge.', wechsel: 'Jeden Tag ein neues Bild, passend zu Morgen, Tag, Abend und Nacht, zur Jahreszeit und zum Kirchenjahr.', eigen: 'Ein Bild von dir. Es erscheint auch, wenn Lumen sich öffnet.' };
let bvZeit = null;
function bildArtZeigen() {
  const art = look.bildArt || 'fest', jetzt = new Date(); seg('bildArt', art, 'bildArt');
  $('bildArtText').textContent = art === 'wechsel' && look.ausrichtung === 'ohne' ? 'Jeden Tag ein neues Bild, passend zu Morgen, Tag, Abend und Nacht und zur Jahreszeit.' : AT[art];
  $('bwWechsel').classList.toggle('hidden', art !== 'wechsel'); $('bwHeute').classList.toggle('hidden', art !== 'wechsel'); $('bwEigen').classList.toggle('hidden', art !== 'eigen'); $('bwFest').classList.toggle('hidden', art !== 'fest');
  const zeit = HG.tageszeit(jetzt), bv = $('bv'), kopf = bv.querySelector('.kopf'), name = look.anzeigeName || '';
  const std = z => { const d = new Date(jetzt); if (z === 'abend') { for (let h = 15; h < 22; h++) { d.setHours(h, 0); if (HG.tageszeit(d) === 'abend') break; } } else d.setHours(TZ.find(t => t[0] === z)[2], 0); return d; };
  let bild = 'berge-nebelmeer', wann = 'Guten Tag';
  if (art === 'wechsel') {
    const an = bvZeit || zeit, box = $('bwTag'); box.textContent = '';
    for (const [k, n] of TZ) {
      const r = HG.wechsel(std(k), look, BILDER), b = document.createElement('button'); b.className = an === k ? 'on' : ''; b.style.backgroundImage = `url("bilder/${r.id}-klein.jpg")`;
      b.innerHTML = '<span><b></b><em style="font-style:normal"></em></span>'; b.querySelector('b').textContent = n; b.querySelector('em').textContent = r.name || BILDER[r.id].titel; b.onclick = () => { bvZeit = k; bildArtZeigen(); }; box.append(b);
      if (an === k) { bild = r.id; wann = { morgen: 'Guten Morgen', tag: 'Guten Tag', abend: 'Guten Abend', nacht: 'Gute Nacht' }[k]; }
    }
    // das nächste Fest mit eigenem Bild
    let nf = null; for (let i = 1; i < 120 && !nf; i++) { const d = new Date(jetzt); d.setDate(d.getDate() + i); d.setHours(12, 0); const f = HG.fest(d, look.ausrichtung || 'katholisch', 'tag'); if (f && !['Advent', 'Fastenzeit', 'Passionszeit'].includes(f.name)) nf = [d, f]; }
    $('bwNaechst').textContent = nf ? `Als Nächstes: ${nf[1].name} am ${nf[0].toLocaleDateString(window.LUMEN_LOCALE || 'de-CH', { day: 'numeric', month: 'long' })}` : '';
    const wahl = look.bildThemen && look.bildThemen.length ? look.bildThemen : HG.THEMEN, th = $('bwThemen'); th.textContent = '';
    for (const [k, n] of THEMEN) { if (['weltall', 'winter', 'kirche'].includes(k)) continue; const b = document.createElement('button'); b.className = 'thema' + (wahl.includes(k) ? ' on' : ''); b.textContent = n; b.setAttribute('aria-pressed', wahl.includes(k)); b.onclick = () => { const neu = wahl.includes(k) ? wahl.filter(x => x !== k) : [...wahl, k]; if (neu.length) set({ bildThemen: neu }); }; th.append(b); }
  }
  const b = HG.jetzt(jetzt, look, BILDER), eigen = b.eigen; // ohne Foto gilt das gewählte Bild
  if (art !== 'wechsel' && b.id) bild = b.id;
  const nichts = art !== 'wechsel' && !eigen && !b.id && look.kopfbild === false;
  kopf.style.background = nichts ? 'none' : HG.kopf(bild, true, eigen); kopf.style.color = nichts ? '#26304f' : '#fff';
  $('bvGr').textContent = wann + (name ? ', ' + name : ''); $('eigenWeg').classList.toggle('hidden', !look.eigenesFoto); $('eigenKnopf').textContent = look.eigenesFoto ? 'Anderes Foto' : 'Foto auswählen';
}
// Eigenes Foto: verkleinert, vom Bildfilter auf dem Gerät geprüft, dann gespeichert
const eigenMsg = t => { $('eigenMsg').textContent = t; };
$('eigenKnopf').onclick = () => $('eigenDatei').click();
$('eigenWeg').onclick = async () => { if (await L.look('foto', '')) { look = await L.look('get') || look; render(); eigenMsg(''); } };
$('eigenDatei').onchange = async () => {
  const f = $('eigenDatei').files[0]; $('eigenDatei').value = ''; if (!f) return;
  try {
    const bmp = await createImageBitmap(f), k = Math.min(1, 2560 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    eigenMsg('Wird geprüft …'); $('eigenKnopf').disabled = true;
    const r = await L.look('foto', { foto: c.toDataURL('image/jpeg', 0.86), mass: eigenMessen(c) });
    if (r === true) { look = await L.look('get') || look; render(); }
    eigenMsg(r === true ? '' : r === 'gesperrt' ? 'Dieses Bild lässt Lumen nicht zu.' : 'Konnte das Bild nicht speichern.');
  } catch { eigenMsg('Dieses Bild kann Lumen nicht öffnen.'); }
  $('eigenKnopf').disabled = false;
};
// Wie dunkel muss der Schleier sein, damit weisse Schrift lesbar bleibt? Gleiche Rechnung wie für MASS in hintergrund.js: hellste Stellen im Streifen
function eigenMessen(bild) {
  const y = 40, w = 120, h = Math.max(1, Math.round(w * bild.height / bild.width)), c = document.createElement('canvas'); c.width = w; c.height = h;
  const k = c.getContext('2d'); k.drawImage(bild, 0, 0, w, h);
  const hoch = Math.max(1, Math.min(h, Math.round(w * .18))), oben = Math.round((h - hoch) * y / 100), d = k.getImageData(Math.round(w * .12), oben, Math.round(w * .76), hoch).data, v = [];
  for (let i = 0; i < d.length; i += 4) v.push(.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]);
  const hell = v.sort((a, b) => a - b)[Math.floor(v.length * .95)];
  return [Math.round(100 * Math.max(.3, Math.min(.62, hell > 28 ? (hell - 112) / (hell - 28) : 0))), y];
}


// ---------- Kleine Vorschau neben jeder Einstellung ----------
// Zeigt die aktuelle Wahl; fährt man über einen anderen Knopf, zeigt sie diese Möglichkeit, bevor man klickt.
const MV_THEMA = { creme: ['#fbf4e8', '#fffdf9', '#26304f', '#857a6a', '#eadfcd'], weiss: ['#ffffff', '#ffffff', '#111111', '#555555', '#e3e3e3'], dunkel: ['#16181d', '#20232a', '#ece7df', '#a49c90', '#33363e'] };
const MV_RUHIG = { creme: ['#f6f1e7', '#fbf8f1', '#22252b', '#6b655c', '#d8cfbf'] };
const MV_FARBE = { gold: '#a8781f', salbei: '#4f7a4a', himmelblau: '#3f6f9f', weinrot: '#8e2f3c', kirchenjahr: '#6b4a8c' };
const MV_SEGS = { thema: 'thema', stil: 'stil', farbe: 'farbe', dichte: 'dichte', schrift: 'schrift', kontrast: 'kontrast', uhr: 'uhr', abend: 'abend' };
const mvs = [];
function mvZeichnen(mv, l) {
  let th = l.thema || 'creme'; const macDunkel = th === 'system' && matchMedia('(prefers-color-scheme: dark)').matches;
  if (th === 'system') th = macDunkel ? 'dunkel' : 'creme';
  const ruhig = l.stil === 'ruhig';
  const [bg, card, fg, mut, bd] = (ruhig && MV_RUHIG[th]) || MV_THEMA[th] || MV_THEMA.creme;
  let acc = ruhig ? '#8a2b22' : (MV_FARBE[l.farbe] || MV_FARBE.gold);
  if (th === 'dunkel' && !ruhig) acc = { '#a8781f': '#d9b46a' }[acc] || acc;
  const st = mv.style;
  st.setProperty('--mbg', bg); st.setProperty('--mcard', card); st.setProperty('--mfg', fg); st.setProperty('--mmut', mut); st.setProperty('--mbd', bd); st.setProperty('--macc', acc); st.setProperty('--mbt', ruhig ? fg : acc === MV_FARBE.gold ? '#26304f' : th === 'dunkel' && acc === '#d9b46a' ? '#3b4262' : acc);
  const bo = HG.jetzt(new Date(), l, BILDER), mitBild = !!(bo.id || bo.eigen); // das Bild oben, wie auf der Startseite
  mv.classList.toggle('berge', mitBild || l.kopfbild !== false);
  if (mitBild) st.setProperty('--mkopf', HG.kopf(bo.id, true, bo.eigen)); else st.removeProperty('--mkopf');
  st.setProperty('--mk', { normal: 1, gross: 1.12, sehrgross: 1.25, riesig: 1.5, maximal: 1.75 }[l.schrift] || 1);
  const kontrast = l.kontrast === true || l.kontrast === 'an';
  mv.classList.toggle('kontrast', kontrast);
  if (kontrast) { st.setProperty('--mmut', th === 'dunkel' ? '#ecebe8' : fg); st.setProperty('--mbd', th === 'dunkel' ? '#8a8f99' : '#6b6358'); }
  st.setProperty('--mg', { kompakt: .55, normal: 1, luftig: 1.5 }[l.dichte] || 1);
  mv.classList.toggle('dunkel', th === 'dunkel'); mv.classList.toggle('ruhig', ruhig);
  const abend = l.abend === 'immer' || (l.abend === 'auto' && mv.dataset.key === 'abend');
  mv.classList.toggle('abend', abend);
  const n = new Date(), hh = String(n.getHours()).padStart(2, '0'), mm = String(n.getMinutes()).padStart(2, '0');
  const uhr = mv.querySelector('.uh');
  if (l.uhr === 'aus') uhr.innerHTML = '';
  else if (l.uhr === 'analog') { const h = (n.getHours() % 12 + n.getMinutes() / 60) * 30, m = n.getMinutes() * 6, p = (a, r) => [8 + r * Math.sin(a * Math.PI / 180), 8 - r * Math.cos(a * Math.PI / 180)].map(x => x.toFixed(1)); const [hx, hy] = p(h, 3.6), [mx, my] = p(m, 5.6); uhr.innerHTML = `<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="${card}" stroke="${bd}"/><line x1="8" y1="8" x2="${hx}" y2="${hy}" stroke="${fg}" stroke-width="1.4" stroke-linecap="round"/><line x1="8" y1="8" x2="${mx}" y2="${my}" stroke="${fg}" stroke-width="1" stroke-linecap="round"/></svg>`; }
  else uhr.textContent = hh + ':' + mm + (l.sekunden ? ':' + String(n.getSeconds()).padStart(2, '0') : '');
  const name = look.name != null ? look.name : (look.anzeigeName || '');
  mv.querySelector('.gr').textContent = 'Guten Tag' + (name ? ', ' + name : '');
  mv.querySelector('.hw').textContent = '';
}
function mvAlle() { for (const mv of mvs) mvZeichnen(mv, mv.dataset.hover ? { ...look, [mv.dataset.key]: mv.dataset.hover } : look); }
for (const [segId, key] of Object.entries(MV_SEGS)) {
  const seg = $(segId); if (!seg) continue;
  const card = seg.closest('.card'); if (!card || card.classList.contains('mitV')) continue;
  const links = document.createElement('div'); links.className = 'links';
  while (card.firstChild) links.append(card.firstChild);
  const mv = document.createElement('div'); mv.className = 'tf-mv'; mv.dataset.key = key; mv.setAttribute('aria-hidden', 'true');
  mv.innerHTML = '<div class="t"><span class="gr"></span><span class="uh"></span></div><div class="k"><small>Heute</small><b>Hl. Lazarus</b><span>Ein Wort für deinen Tag.</span><span class="bt">Tagebuch</span></div><div class="ic"><i></i><i></i><i></i><i></i></div><span class="hw"></span>';
  card.classList.add('mitV'); card.append(links, mv); mvs.push(mv);
  seg.addEventListener('mouseover', e => { const b = e.target.closest('button[data-v]'); if (b) { mv.dataset.hover = b.dataset.v; mvZeichnen(mv, { ...look, [key]: b.dataset.v }); } });
  seg.addEventListener('mouseleave', () => { delete mv.dataset.hover; mvZeichnen(mv, look); });
  seg.addEventListener('focusin', e => { const b = e.target.closest('button[data-v]'); if (b) { mv.dataset.hover = b.dataset.v; mvZeichnen(mv, { ...look, [key]: b.dataset.v }); } });
  seg.addEventListener('focusout', () => { delete mv.dataset.hover; mvZeichnen(mv, look); });
}
{ const r0 = render; render = function () { r0(); mvAlle(); }; }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', mvAlle);
setInterval(mvAlle, 30000);
if ($('sekunden')) $('sekunden').addEventListener('change', () => setTimeout(mvAlle, 300));
mvAlle();

// Sprache: kleine Vorschau, wie Lumen in der Sprache aussieht (bei Mausüber die andere Sprache)
const SPR_VOR = { de: ['Guten Morgen', 'Heute', 'Tagebuch', 'Einstellungen'], fr: ['Bonjour', 'Aujourd’hui', 'Journal', 'Réglages'], it: ['Buongiorno', 'Oggi', 'Diario', 'Impostazioni'], en: ['Good morning', 'Today', 'Journal', 'Settings'] };
function sprVor(l) { const v = SPR_VOR[l] || SPR_VOR.de, el = $('sprVor'); if (!el) return; el.innerHTML = '<b></b><span></span><span></span><span></span>'; el.querySelectorAll('b,span').forEach((x, i) => { x.textContent = v[i]; }); }
if ($('sprache')) { $('sprache').addEventListener('mouseover', e => { const b = e.target.closest('button[data-v]'); if (b) sprVor(b.dataset.v); }); $('sprache').addEventListener('mouseleave', () => { const on = $('sprache').querySelector('button.on'); sprVor(on ? on.dataset.v : 'de'); }); }

// Live-Vorschau der Symbole (21.12.): zeigt die gewählte Art an fünf Werkzeugen
function symVor() {
  const el = $('symVor'); if (!el || !window.lumenSvg) return;
  el.innerHTML = ['tagebuch', 'kalender', 'mail', 'notizen', 'wetter'].map(k => `<span class="${window.LUMEN_TON[k]}" style="width:42px;height:42px;border-radius:11px;display:grid;place-items:center">${window.lumenSvg(k, 22)}</span>`).join('');
}
document.addEventListener('lumen-symstil', symVor);
