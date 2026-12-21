// Bibel: Übersicht (Weiterlesen, Evangelium des Tages, Buchgruppen) und ruhige Leseansicht.
// Gleiche Seite für Mac, Windows, Android und iPhone. Alles lokal; Merkliste und Schrift bleiben im Gerät (localStorage).
let IDX = [], cur = { b: 0, c: 1, v: 0, v2: 0 }, cache = {}, ar = 'katholisch';
const $ = id => document.getElementById(id);
const tr = s => (window.t ? window.t(s) : s);
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '');
const flach = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const DE = (window.LUMEN_LANG || 'de') === 'de';

// Gruppen nach Buchnummer (Reihenfolge der Vulgata, 73 Bücher)
const GRUPPEN = [
  { t: 'at', name: 'Fünf Bücher Mose', farbe: '#c9a25a', b: [1, 5] },
  { t: 'at', name: 'Geschichte', farbe: '#b98a6a', b: [6, 19], extra: [45, 46] },
  { t: 'at', name: 'Psalmen und Weisheit', farbe: '#9aa871', b: [20, 26] },
  { t: 'at', name: 'Propheten', farbe: '#8a9cb5', b: [27, 44] },
  { t: 'nt', name: 'Evangelien', farbe: '#a8781f', b: [47, 50] },
  { t: 'nt', name: 'Apostelgeschichte', farbe: '#b47c62', b: [51, 51], text: 'Die junge Kirche' },
  { t: 'nt', name: 'Briefe', farbe: '#7f9a96', b: [52, 72] },
  { t: 'nt', name: 'Offenbarung', farbe: '#8f7fa6', b: [73, 73], text: 'Die Apokalypse' },
];
const gruppenBuecher = g => { const a = []; for (let i = g.b[0]; i <= g.b[1]; i++) a.push(i); return a.concat(g.extra || []); };

function kurz(name) {
  if (!DE) return name;
  return name.replace(/^Das (\d\. )?Buch (der |des )?/, '$1').replace(/^Die (Psalmen|Klagelieder)/, '$1').replace(/^Das Hohelied/, 'Hoheslied')
    .replace(/evangelium$/, '').replace(/(.)brief$/, '$1').replace(/^Offenbarung des Johannes$/, 'Offenbarung').replace(/^Klagelieder des Jeremia$/, 'Klagelieder');
}
// Titel über dem Kapitel: «Evangelium nach Johannes», sonst der Buchname
function langName(info) {
  if (DE && /evangelium$/.test(info[1])) return 'Evangelium nach ' + info[1].replace(/evangelium$/, '');
  return info[1];
}
const kapTitel = (info, c) => tr(`${info[0] === 21 ? 'Psalm' : 'Kapitel'} ${c}`);

// «Lk 1,26-38» → «Lukas 1,26–38»
function schoeneStelle(cit, b) {
  const info = IDX[b - 1];
  if (!DE) return (window.lumenStelle ? lumenStelle(cit) : cit).replace(/(\d)-(\d)/g, '$1–$2');
  return String(cit).replace(/^\s*\d?\s*\S+?\s+(?=\d)/, info ? kurz(info[1]) + ' ' : '$&').replace(/(\d)-(\d)/g, '$1–$2');
}

async function book(i) {
  if (!cache[i]) cache[i] = await (await fetch(`bibel/${i}.json`)).json();
  return cache[i];
}
function findBook(abbr) {
  const n = norm(abbr);
  if (!n) return null;
  return IDX.find(b => norm(b[2]) === n) || IDX.find(b => b[5] && norm(b[5]) === n) || IDX.find(b => norm(kurz(b[1])) === n)
    || IDX.find(b => norm(kurz(b[1])).startsWith(n)) || IDX.find(b => norm(b[1]).includes(n)) || null;
}
function parseRef(s) {
  const m = /^\s*(\d?\s*[^\d\s,:]+\.?)\s*(\d+)?(?:\s*[,:]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?\s*$/.exec(s || '');
  if (!m) return null;
  const b = findBook(m[1].replace('.', ''));
  return b ? { b: b[0], c: +(m[2] || 1), v: +(m[3] || 0), v2: +(m[4] || 0) } : null;
}

// ---------- Speicher im Gerät ----------
const SP = { zuletzt: 'lumen-bibel-zuletzt', merk: 'lumen-bibel-gemerkt', schrift: 'lumen-bibel-schrift' };
const lies = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } };
const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// ---------- Ansichten ----------
function zeige(welche) {
  $('home').hidden = welche !== 'home';
  $('lesen').hidden = welche !== 'lesen';
}

function hashFuer(b, c, v, v2) {
  const info = IDX[b - 1];
  return `#${encodeURIComponent(info[2])}/${c}${v ? '/' + v + (v2 && v2 > v ? '-' + v2 : '') : ''}`;
}

async function show(b, c, v = 0, v2 = 0, wie = 'replace') {
  const info = IDX[b - 1]; if (!info) return;
  c = Math.max(1, Math.min(c, info[3]));
  cur = { b, c, v, v2 };
  zeige('lesen');
  const data = await book(b);
  const ch = data.find(x => x[0] === c) || data[c - 1];
  if (!ch) return;
  $('buchName').textContent = langName(info);
  $('titel').textContent = kapTitel(info, c);
  $('wahlBuchT').textContent = kurz(info[1]);
  $('wahlKapT').textContent = kapTitel(info, c);
  $('kurzwahlT').textContent = b === 21 ? kapTitel(info, c) : `${kurz(info[1])} ${c}`;
  document.title = `${info[2]} ${c} – ${tr('Bibel')} (${window.LUMEN_BIBEL || 'Allioli'})`;

  const t = $('txt'); t.innerHTML = '';
  const psalm = b === 21;
  t.classList.toggle('vers', psalm);
  const bis = v2 && v2 > v ? v2 : v;
  let p = document.createElement('p'), seit = 0, erst = null;
  for (const [n, text] of ch[1]) {
    const sup = document.createElement('sup'); sup.textContent = n;
    const sp = document.createElement('span'); sp.textContent = text + ' ';
    if (v && n >= v && n <= bis) { sp.className = 'hl'; if (!erst) { erst = sp; sp.id = 'hl'; } }
    sp.dataset.v = n;
    p.append(sup, sp); seit++;
    // Psalmen: jeder Vers eine Zeile. Sonst ruhige Absätze an Satzenden (alle vier bis sieben Verse).
    if (psalm || (seit >= 4 && /[.!?»“"]\s*$/.test(text)) || seit >= 7) { t.append(p); p = document.createElement('p'); seit = 0; }
  }
  if (p.childNodes.length) t.append(p);

  $('prev').disabled = b === 1 && c === 1;
  $('next').disabled = b === IDX.length && c === info[3];
  merkKnopf();
  schreib(SP.zuletzt, { b, c, at: Date.now() });

  const h = hashFuer(b, c, v, v2);
  if (wie === 'push') history.pushState({ b, c }, '', h);
  else if (wie === 'replace') history.replaceState({ b, c }, '', h);
  const leser = $('lesen');
  if (erst) requestAnimationFrame(() => erst.scrollIntoView({ block: 'center' })); else leser.scrollTop = 0;
}

function step(d) {
  let { b, c } = cur; c += d;
  if (c < 1) { b--; if (b < 1) return; c = IDX[b - 1][3]; }
  else if (c > IDX[b - 1][3]) { b++; if (b > IDX.length) return; c = 1; }
  show(b, c);
}

// ---------- Übersicht ----------
function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

async function baueHome() {
  // Weiterlesen oder Einstieg
  const z = lies(SP.zuletzt, null);
  const info = z && IDX[z.b - 1];
  if (info) {
    $('weiter').hidden = false; $('anfang').hidden = true;
    $('weiterTitel').textContent = `${kurz(info[1])} ${z.c}`;
    $('weiterBalken').style.width = Math.max(4, Math.round(z.c / info[3] * 100)) + '%';
    $('weiterKlein').textContent = tr(`${info[0] === 21 ? 'Psalm' : 'Kapitel'} ${z.c} / ${info[3]}`);
    $('weiter').onclick = e => { if (e.target.closest('.pille')) return; show(z.b, z.c, 0, 0, 'push'); };
    try { const d = await book(z.b); const ch = d.find(x => x[0] === z.c); const v1 = ch && ch[1][0]; $('weiterText').textContent = v1 ? window.zitat(v1[1].split(/(?<=[,;:.!?])\s/).slice(0, 1).join(' ').replace(/[,;:]$/, '') + ' …') : ''; } catch {}
  } else {
    $('weiter').hidden = true; $('anfang').hidden = false;
    const j = IDX[49];
    $('anfangTitel').textContent = `${kurz(j[1])} 1`;
    try { const d = await book(50); $('anfangText').textContent = window.zitat(d[0][1][0][1]); } catch {}
    $('anfang').onclick = () => show(50, 1, 0, 0, 'push');
  }
  // Gemerkte Kapitel als kleine Pillen
  const g = $('gemerkt'); g.innerHTML = '';
  for (const m of lies(SP.merk, []).slice(0, 6)) {
    const i = IDX[m.b - 1]; if (!i) continue;
    const a = document.createElement('span'); a.className = 'pille'; a.setAttribute('role', 'button'); a.tabIndex = 0;
    a.innerHTML = '<svg viewBox="0 0 24 24" width="11" height="11" style="fill:currentColor"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
    a.append(`${kurz(i[1])} ${m.c}`);
    a.onclick = e => { e.stopPropagation(); show(m.b, m.c, 0, 0, 'push'); };
    a.onkeydown = e => { if (e.key === 'Enter') a.onclick(e); };
    g.append(a);
  }
  if (!info && g.childNodes.length) { /* Merkliste ohne Verlauf: trotzdem zeigen */ $('weiter').hidden = false; $('anfang').hidden = true; $('weiterTitel').textContent = tr('Gemerkt'); $('weiterText').textContent = ''; $('weiterBalken').parentNode.hidden = true; $('weiterKlein').textContent = ''; }

  // Evangelium (bzw. Bibellese) des Tages
  const L = (window.LUMEN_LESUNGEN || {})[iso(new Date())];
  const ev = L && L.r.find(r => r[0] === 'ev' && r[2] && r[3] && r[3].length);
  if (ev && ar !== 'ohne') {
    const [, cit, b, ranges] = ev, [c1, v1, c2, v2] = ranges[0];
    let label = tr('Evangelium heute');
    try { const kj = window.lumenJahr && lumenJahr(new Date(), ar); if (kj && kj.fest && kj.fest !== 'Sonntag') label = tr('Evangelium') + ' · ' + tr(kj.fest); else if (kj && kj.sonntag && kj.zeit) label = tr('Evangelium') + ' · ' + tr('Sonntag') + ', ' + tr(kj.zeit); } catch {}
    $('evLabel').textContent = label;
    $('evStelle').textContent = schoeneStelle(cit, b);
    try {
      const d = await book(b), ch = d.find(x => x[0] === c1);
      const vers = ch ? ch[1].filter(([n]) => n >= v1 && (c1 !== c2 || n <= v2)) : [];
      // ein Satz mit wörtlicher Rede, sonst der erste Vers
      const gut = vers.find(([, s]) => /[:«„"]/.test(s) && s.length < 220) || vers[0];
      if (gut) { let x = gut[1].trim().replace(/[,;:]$/, ''); if (x.length > 200) x = x.slice(0, 190).replace(/\s\S*$/, '') + ' …'; $('evText').textContent = window.zitat(x); }
    } catch {}
    $('evangelium').hidden = false;
    $('evangelium').onclick = () => show(b, c1, v1, c1 === c2 ? v2 : 0, 'push');
  } else $('evangelium').hidden = true;
  $('oben2').classList.toggle('eins', $('evangelium').hidden);

  // Buchgruppen
  for (const box of document.querySelectorAll('.gruppen')) {
    box.innerHTML = '';
    for (const gr of GRUPPEN.filter(x => x.t === box.dataset.t)) {
      const ids = gruppenBuecher(gr).filter(i => IDX[i - 1]);
      const kn = document.createElement('button'); kn.type = 'button'; kn.className = 'gruppe';
      kn.innerHTML = '<i></i><b></b><span class="lang"></span><span class="knapp"></span>';
      kn.querySelector('i').style.background = gr.farbe;
      kn.querySelector('b').textContent = tr(gr.name);
      const n1 = kurz(IDX[ids[0] - 1][1]), n2 = kurz(IDX[ids[ids.length - 1] - 1][1]);
      kn.querySelector('.knapp').textContent = gr.text ? tr(gr.text) : tr(`${ids.length} Bücher`);
      kn.querySelector('.lang').textContent = gr.text ? tr(gr.text) : ids.length <= 4 ? ids.map(i => kurz(IDX[i - 1][1])).join(', ') : `${n1} – ${n2} · ${tr(`${ids.length} Bücher`)}`;
      kn.setAttribute('aria-expanded', 'false');
      kn.onclick = () => {
        if (ids.length === 1) { show(ids[0], 1, 0, 0, 'push'); return; }
        const offen = kn.classList.contains('offen');
        box.querySelectorAll('.buecher').forEach(x => x.remove());
        box.querySelectorAll('.gruppe').forEach(x => { x.classList.remove('offen'); x.setAttribute('aria-expanded', 'false'); });
        if (offen) return;
        kn.classList.add('offen'); kn.setAttribute('aria-expanded', 'true');
        const liste = document.createElement('div'); liste.className = 'buecher';
        for (const i of ids) { const a = document.createElement('button'); a.type = 'button'; a.className = 'buch'; a.textContent = kurz(IDX[i - 1][1]); a.onclick = () => show(i, 1, 0, 0, 'push'); liste.append(a); }
        // Liste direkt unter der Reihe der gewählten Kachel einfügen
        const alle = [...box.querySelectorAll('.gruppe')], spalten = getComputedStyle(box).gridTemplateColumns.split(' ').length;
        const idx = alle.indexOf(kn), ende = Math.min(alle.length - 1, Math.floor(idx / spalten) * spalten + spalten - 1);
        alle[ende].after(liste);
      };
      box.append(kn);
    }
  }
}

function zurHome(wie = 'push') {
  schliesse();
  zeige('home');
  baueHome();
  if (wie === 'push') history.pushState({ home: 1 }, '', location.pathname);
  else if (wie === 'replace') history.replaceState({ home: 1 }, '', location.pathname);
  document.title = `${tr('Bibel')} (${window.LUMEN_BIBEL || 'Allioli'})`;
  $('home').scrollTop = 0;
}

// ---------- Auswahlfenster ----------
let wahlB = 0;
function oeffneWahl(fokusSuche) {
  schliesseSchrift();
  wahlB = cur.b || 0;
  $('q2').value = ''; $('ergebnis').hidden = true; $('auswahl').hidden = false;
  baueChips(); baueKapitel();
  $('dunkel').hidden = false; $('fenster').hidden = false;
  if (fokusSuche) $('q2').focus();
  else { const on = $('fenster').querySelector('.chips button.on'); if (on) on.focus(); }
}
function schliesse() { $('dunkel').hidden = true; $('fenster').hidden = true; schliesseSchrift(); }
function baueChips() {
  for (const [id, t] of [['chipsAT', 'at'], ['chipsNT', 'nt']]) {
    const box = $(id); box.innerHTML = '';
    for (const info of IDX.filter(x => x[4] === t)) {
      const k = document.createElement('button'); k.type = 'button'; k.textContent = kurz(info[1]); if (info[0] === wahlB) k.className = 'on';
      k.onclick = () => { wahlB = info[0]; baueChips(); baueKapitel(); if (info[3] === 1) { schliesse(); show(info[0], 1, 0, 0, cur.b ? 'replace' : 'push'); } else if (matchMedia('(max-width:700px)').matches) $('kapTitel').scrollIntoView({ block: 'start', behavior: 'smooth' }); };
      box.append(k);
    }
  }
}
function baueKapitel() {
  const g = $('kapGitter'); g.innerHTML = '';
  const info = IDX[wahlB - 1];
  if (!info) { $('kapTitel').textContent = tr('Buch wählen'); return; }
  $('kapTitel').textContent = `${kurz(info[1])} · ${tr(`${info[3]} ${info[0] === 21 ? 'Psalmen' : 'Kapitel'}`)}`;
  for (let k = 1; k <= info[3]; k++) {
    const a = document.createElement('button'); a.type = 'button'; a.textContent = k;
    if (info[0] === cur.b && k === cur.c) a.className = 'on';
    a.onclick = () => { schliesse(); show(info[0], k, 0, 0, $('lesen').hidden ? 'push' : 'replace'); };
    g.append(a);
  }
}

// ---------- Suche: Stelle oder Wort ----------
let sucheNr = 0;
async function suche(text, ausHome) {
  const s = String(text || '').trim();
  if (!s) return;
  const r = parseRef(s);
  if (r && (/\d/.test(s) || IDX.some(b => norm(b[2]) === norm(s) || norm(kurz(b[1])) === norm(s)))) { schliesse(); show(r.b, r.c, r.v, r.v2, ausHome || $('lesen').hidden ? 'push' : 'replace'); return; }
  if (s.length < 3) return;
  // Wortsuche über die ganze Bibel, Buch für Buch, höchstens 150 Treffer
  if ($('fenster').hidden) { oeffneWahl(false); }
  $('q2').value = s;
  $('auswahl').hidden = true;
  const box = $('ergebnis'); box.hidden = false; box.innerHTML = '';
  const info = document.createElement('div'); info.className = 'hinweis'; info.textContent = tr('Suche …'); box.append(info);
  const nr = ++sucheNr, ziel = flach(s), MAX = 150;
  let n = 0;
  for (const bk of IDX) {
    if (nr !== sucheNr) return;
    let data; try { data = await book(bk[0]); } catch { continue; }
    for (const [c, vs] of data) for (const [v, txt] of vs) {
      const f = flach(txt), pos = f.indexOf(ziel);
      if (pos < 0) continue;
      if (n++ >= MAX) break;
      const t = document.createElement('button'); t.type = 'button'; t.className = 'treffer';
      const b = document.createElement('b'); b.textContent = `${kurz(bk[1])} ${c},${v}`;
      const sp = document.createElement('span');
      // flach() behält die Länge bei deutschen Texten fast immer; Markierung nur, wenn sie passt
      if (f.length === txt.length) { sp.append(txt.slice(0, pos)); const m = document.createElement('mark'); m.textContent = txt.slice(pos, pos + s.length); sp.append(m, txt.slice(pos + s.length)); }
      else sp.textContent = txt;
      t.append(b, sp);
      t.onclick = () => { schliesse(); show(bk[0], c, v, 0, $('lesen').hidden ? 'push' : 'replace'); };
      box.append(t);
    }
    if (n >= MAX) break;
    info.textContent = tr(`${n} Treffer …`);
  }
  if (nr !== sucheNr) return;
  info.textContent = n ? (n > MAX ? tr(`Die ersten ${MAX} Treffer`) : tr(`${n} Treffer`)) : tr('Nichts gefunden. Versuche ein anderes Wort oder eine Stelle wie «Ps 22».');
}

// ---------- Merken ----------
function merkKnopf() {
  const an = lies(SP.merk, []).some(m => m.b === cur.b && m.c === cur.c);
  $('merken').classList.toggle('an', an);
  $('merken').setAttribute('aria-pressed', an ? 'true' : 'false');
  $('merken').querySelector('.merk-text').textContent = tr(an ? 'Gemerkt' : 'Merken');
}
function merkUmschalten() {
  let l = lies(SP.merk, []);
  if (l.some(m => m.b === cur.b && m.c === cur.c)) l = l.filter(m => !(m.b === cur.b && m.c === cur.c));
  else l.unshift({ b: cur.b, c: cur.c });
  schreib(SP.merk, l.slice(0, 30));
  merkKnopf();
}

// ---------- Schrift (mit Vorschau) ----------
function schrift() { return Object.assign({ gr: 19, art: 'serif' }, lies(SP.schrift, {})); }
function wendeSchriftAn(s, nurProbe) {
  const p = $('probe'); p.style.fontSize = s.gr + 'px'; p.classList.toggle('sans', s.art === 'sans');
  document.querySelectorAll('.wahl2 button').forEach(b => b.classList.toggle('on', b.dataset.art === s.art));
  if (nurProbe) return;
  $('txt').style.setProperty('--gr', s.gr + 'px');
  $('txt').classList.toggle('sans', s.art === 'sans');
}
function schliesseSchrift() { $('schrift').hidden = true; if ($('fenster').hidden) $('dunkel').hidden = true; }

// ---------- Start ----------
(async () => {
  try { const api = window.lumen && window.lumen.look ? window.lumen : window.lumenLook; const l = api && await api.look('get'); if (l && ['christlich', 'ohne'].includes(l.ausrichtung)) ar = l.ausrichtung; } catch {}
  IDX = await (await fetch('bibel/index.json')).json();

  if (matchMedia('(max-width:700px)').matches) { $('q').placeholder = tr('Stelle oder Wort suchen'); $('q2').placeholder = tr('Buch, Stelle oder Wort'); }
  $('wahlZu').onclick = schliesse;
  const s = schrift(); $('gr').value = s.gr; wendeSchriftAn(s);
  $('gr').oninput = () => { const n = schrift(); n.gr = +$('gr').value; schreib(SP.schrift, n); wendeSchriftAn(n); };
  document.querySelectorAll('.wahl2 button').forEach(b => b.onclick = () => { const n = schrift(); n.art = b.dataset.art; schreib(SP.schrift, n); wendeSchriftAn(n); });
  $('aa').onclick = e => { e.stopPropagation(); const zu = !$('schrift').hidden; schliesse(); if (!zu) { $('schrift').hidden = false; $('gr').focus(); } };

  $('zurHome').onclick = () => zurHome('push');
  $('sucheKnopf').onclick = () => oeffneWahl(true);
  $('wahlBuch').onclick = () => oeffneWahl(false);
  $('wahlKap').onclick = () => { oeffneWahl(false); const on = $('kapGitter').querySelector('.on'); if (on) on.focus(); };
  $('kurzwahl').onclick = () => oeffneWahl(false);
  $('merken').onclick = merkUmschalten;
  $('dunkel').onclick = schliesse;
  $('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
  $('q').addEventListener('keydown', e => { if (e.key === 'Enter') suche(e.target.value, true); });
  $('q2').addEventListener('keydown', e => { if (e.key === 'Enter') suche(e.target.value); });
  $('q2').addEventListener('input', e => { if (!e.target.value.trim()) { sucheNr++; $('ergebnis').hidden = true; $('auswahl').hidden = false; } });
  document.addEventListener('click', e => { if (!$('schrift').hidden && !e.target.closest('#schrift') && e.target.id !== 'aa') schliesseSchrift(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('fenster').hidden || !$('schrift').hidden) schliesse(); return; }
    if ($('lesen').hidden || !$('fenster').hidden || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) return;
    if (e.key === 'ArrowLeft' && !e.metaKey && !e.altKey) step(-1);
    else if (e.key === 'ArrowRight' && !e.metaKey && !e.altKey) step(1);
  });
  $('lesen').addEventListener('scroll', () => $('leiste').classList.toggle('schatten', $('lesen').scrollTop > 8), { passive: true });

  // Am Handy: nach links/rechts wischen blättert
  let tx = null, ty = 0;
  $('txt').addEventListener('touchstart', e => { const t = e.touches[0]; tx = t.clientX; ty = t.clientY; }, { passive: true });
  $('txt').addEventListener('touchend', e => { if (tx == null) return; const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tx = null; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) step(dx < 0 ? 1 : -1); }, { passive: true });

  function ausHash(wie) {
    const h = decodeURIComponent(location.hash.slice(1)).split('/');
    const b = h[0] && findBook(h[0]);
    if (b) { const [v, v2] = String(h[2] || '0').split('-').map(Number); show(b[0], +(h[1] || 1), v || 0, v2 || 0, wie); }
    else zurHome(wie);
  }
  window.addEventListener('popstate', () => { schliesse(); ausHash('none'); });
  ausHash('replace');
})();
