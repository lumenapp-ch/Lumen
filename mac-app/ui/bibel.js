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
  { t: 'at', name: 'Fünf Bücher Mose', bild: 'weltall-milchstrasse-mit-wolken', b: [1, 5] },
  { t: 'at', name: 'Geschichte', bild: 'kunst-hirtenlandschaft-ruinen', b: [6, 19], extra: [45, 46] },
  { t: 'at', name: 'Psalmen und Weisheit', bild: 'wasser-bergbach', b: [20, 26] },
  { t: 'at', name: 'Propheten', bild: 'himmel-sonnenstrahlen', b: [27, 44] },
  { t: 'nt', name: 'Evangelien', bild: 'fest-ostern', b: [47, 50] },
  { t: 'nt', name: 'Apostelgeschichte', bild: 'fest-pfingsten', b: [51, 51], text: 'Die junge Kirche' },
  { t: 'nt', name: 'Briefe', bild: 'wasser-segelboot-im-abendlicht', b: [52, 72] },
  { t: 'nt', name: 'Offenbarung', bild: 'himmel-wolkenlicht', b: [73, 73], text: 'Die Apokalypse' },
];
const INHALT = window.LUMEN_BIBEL_INHALT || {}; // bibel-inhalte.js, je Sprache eine eigene Datei
// Kernvers für «Evangelium heute», wenn er zur Lesung gehört
const KERN = { '47/5': 8, '47/6': 21, '49/1': 38, '49/2': 11, '49/15': 24, '50/1': 14, '50/3': 16, '50/6': 35, '50/8': 12, '50/10': 11, '50/11': 25, '50/13': 34, '50/14': 6, '50/15': 5, '50/20': 21 };
// Bild über einem Kapitel (aus bilder/); sonst zeigt nur das erste Kapitel eines Buches das Bild seiner Gruppe
const KAPITELBILD = {
  '1/1': ['himmel-sonnenaufgang', '50% 60%'], '21/1': ['wasser-bergbach', '50% 60%'], '37/1': ['moench-meer', '50% 70%'],
  '47/3': ['kunst-taufe-jesu', '50% 40%'], '49/1': ['verkuendigung', '50% 78%'], '49/2': ['kunst-heilige-familie', '50% 35%'], '49/15': ['verlorener-sohn', '30% 34%'],
  '50/1': ['kirche-kerze', '60% 55%'], '50/19': ['berge-gipfelkreuz-im-abendlicht', '50% 40%'], '50/20': ['fest-ostern', '50% 45%'], '51/2': ['fest-pfingsten', '50% 48%'], '52/1': ['wasser-segelboot-im-abendlicht', '50% 70%'], '73/1': ['himmel-wolkenlicht', '50% 50%'],
};
const gruppeVon = b => GRUPPEN.find(g => gruppenBuecher(g).includes(b));
const bildUrl = n => `url(bilder/${n}.jpg)`;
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
const SP = { zuletzt: 'lumen-bibel-zuletzt', merk: 'lumen-bibel-gemerkt', schrift: 'lumen-bibel-schrift', testament: 'lumen-bibel-testament' };
const lies = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } };
const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// ---------- Ansichten ----------
function zeige(welche) {
  $('home').hidden = welche !== 'home';
  $('gruppe').hidden = welche !== 'gruppe';
  $('lesen').hidden = welche !== 'lesen';
}

function hashFuer(b, c, v, v2) {
  const info = IDX[b - 1];
  return `#${encodeURIComponent(info[2])}/${c}${v ? '/' + v + (v2 && v2 > v ? '-' + v2 : '') : ''}`;
}

// Kopf: beim ersten Kapitel Buchname, Bild und Einführung, sonst Buch und grosse Kapitelzahl
function baueKopf(info, c, ch, data) {
  const b = info[0], psalm = b === 21, start = c === 1 && !psalm, kopf = $('kopf');
  const eigen = KAPITELBILD[b + '/' + c], g = gruppeVon(b), bild = eigen || (c === 1 && g ? [g.bild, '50% 50%'] : null);
  $('kapBild').hidden = !bild;
  if (bild) { $('kapBild').style.backgroundImage = bildUrl(bild[0]); $('kapBild').style.backgroundPosition = bild[1]; }
  kopf.classList.toggle('wort', start);
  $('buchName').textContent = start ? tr(b >= 47 && b <= 50 ? 'Das Evangelium nach' : g ? g.name : '') : psalm ? tr('Psalm') : kurz(info[1]);
  $('titel').textContent = start ? kurz(info[1]) : String(c);
  $('titel').setAttribute('aria-label', start ? langName(info) : langName(info) + ', ' + kapTitel(info, c));
  const worum = c === 1 && (INHALT.worum || {})[b];
  $('worum').hidden = !worum; $('worum').textContent = worum || '';
  let fakten = '';
  if (c === 1) {
    const worte = data.reduce((n, k) => n + k[1].reduce((m, x) => m + x[1].split(' ').length, 0), 0), min = worte / 190;
    fakten = tr(`${info[3]} ${psalm ? 'Psalmen' : 'Kapitel'}`) + ' · ' + tr(min < 90 ? `etwa ${Math.max(5, Math.round(min / 5) * 5)} Minuten` : `etwa ${Math.round(min / 60)} Stunden`);
  } else if (psalm && andereZahl(c)) fakten = tr(`In vielen heutigen Bibeln: Psalm ${andereZahl(c)}`);
  $('fakten').hidden = !fakten; $('fakten').textContent = fakten;
}

// Die Vulgata zählt die Psalmen anders als die meisten heutigen Bibeln
function andereZahl(c) {
  if (c < 9 || c > 147) return '';
  if (c === 9) return '9–10';
  if (c === 113) return '114–115';
  if (c === 114 || c === 115) return '116';
  if (c === 146 || c === 147) return '147';
  return String(c + 1);
}

// Psalmvers in Sinnzeilen: nach starken Satzzeichen, bei langen Teilen auch nach dem Komma
function sinnzeilen(s) {
  const aus = []; let z = '';
  for (const teil of s.trim().split(/(?<=[;:.!?,][”“"»)]?)\s+/)) {
    z += (z ? ' ' : '') + teil;
    if (z.length >= (/,$/.test(z) ? 34 : 18)) { aus.push(z); z = ''; }
  }
  if (z) { if (aus.length && z.length < 14) aus[aus.length - 1] += ' ' + z; else aus.push(z); }
  return aus;
}
// «Ein Psalm Davids.», «Zum Ende, …», «Stufengesang.» steht als Aufschrift über dem Psalm
const AUFSCHRIFT = {
  de: /^((?:Zum Ende, (?:vertilge|verdirb) nicht! [^.]*|(?:Zum Ende|(?:Ein )?(?:Lobp|P)salm|Ein Lobgesang|Lobgesang|Loblied|Ein Lied|Stufengesang|Eine Unterweisung|Unterweisung|Ein Gebet|Gebet|Von David|Von den Söhnen|Aufschrift|Am ersten Tage der Woche)[^.!?]*)(?:[.]|,$))\s*/,
  en: /^((?:(?:Un)?to the end|(?:A|The) (?:psalm|prayer|canticle|gradual canticle)|The (?:inscription|praise of)|For (?:David|the same David|the sons)|To David himself|(?:Of )?understanding|On the first day|Of the sons|Praise, for David|Alleluia, of)\b[^.!?]*(?:[.]|,$))\s*/i,
  fr: /^((?:[AD]u maître|Chant d|Psaume|Dithyrambe|Hymne|Prière d|De David|De Salomon|D’Asaph|Des fils|Cantiques?\b|Sur l|À l’|À chanter|Avec instr|Pour faire souvenir|Lorsqu|— Pieuse|« ?Ne détruis|Ne détruis|Idithun)[^.!?…]*(?:[.!…]+(?: »\.?)?|$))\s*/,
  it: /^((?:In finem|Psalmus|Per la fine|Per (?:quelli|colei|Idithun|la gente)|Salmo|Cantico|Lauda|Orazione|Istruzione|(?:Dello|Allo) stesso|Di Salomone|Consagrazione|Sopra|Sul Maeleth|A['i]? (?:Idithun|figliuoli)|Ai figli|De' figliuoli|Non mandare in perdizione|Iscrizione)[^.!?]*(?:[.:]|,$))\s*/,
}[window.LUMEN_LANG || 'de'];
// Wörter, mit denen die Erzählung neu ansetzt
const NEUANSATZ = {
  de: /^(Und es (geschah|begab)|Es (geschah|war|begab)|Als |Da |Nach |Nachdem|Darnach|Hierauf|Am |Wahrlich)/,
  en: /^(And it came to pass|Now |Then |When |And when |After |At that time|Amen|In those days)/,
  fr: /^(Or |Alors |Quand |Lorsque |Après |En ce temps|Le lendemain|En vérité|Puis |Ensuite )/,
  it: /^(E avvenne|Or |Allora |Quando |Dopo |In quel tempo|In verità|Indi |Poi )/,
}[window.LUMEN_LANG || 'de'];

function baueText(b, c, verse, v, v2) {
  const t = $('txt'), psalm = b === 21, titel = ((INHALT.titel || {})[b] || {})[c] || {}, bis = v2 && v2 > v ? v2 : v;
  t.innerHTML = ''; t.lang = window.LUMEN_LANG || 'de';
  t.classList.toggle('vers', psalm);
  let p = document.createElement('p'), seit = 0, erst = null;
  const zu = () => { if (p.childNodes.length) t.append(p); p = document.createElement('p'); seit = 0; };
  verse.forEach(([n, roh], i) => {
    let text = roh;
    if (titel[n]) { zu(); const h = document.createElement('h2'); h.textContent = titel[n]; t.append(h); }
    if (psalm && i === 0) {
      let auf = '';
      for (let m, k = 0; k < 6 && (m = AUFSCHRIFT.exec(text)); k++) { auf += m[0]; text = text.slice(m[0].length); }
      if (auf) { const a = document.createElement('p'); a.className = 'aufschrift'; a.textContent = auf.trim().replace(/[,:]$/, ''); t.append(a); if (!text) return; }
    }
    const sup = document.createElement('sup'); sup.textContent = n;
    const sp = document.createElement('span'); sp.dataset.v = n;
    if (psalm) for (const z of sinnzeilen(text)) { const e = document.createElement('span'); e.className = 'z'; e.textContent = z + ' '; sp.append(e); }
    else sp.textContent = text + ' ';
    if (v && n >= v && n <= bis) { sp.className = 'hl'; if (!erst) { erst = sp; sp.id = 'hl'; } }
    if (!psalm && i === 0) p.className = 'anfang';
    p.append(sup, sp); seit++;
    // Absätze enden an einem Satzende, am liebsten dort, wo die Erzählung neu ansetzt
    const naechster = (verse[i + 1] || [0, ''])[1], neu = NEUANSATZ.test(naechster);
    if (psalm || (/[.!?][»“”")]?\s*$/.test(text) && (seit >= 5 || (seit >= 3 && neu))) || seit >= 8) zu();
  });
  zu();
  return erst;
}

// Am Ende des Kapitels: was als Nächstes kommt
function baueBlaettern(info, c) {
  const b = info[0], nach = c < info[3] ? [info, c + 1] : IDX[b] ? [IDX[b], 1] : null, vor = c > 1 ? [info, c - 1] : IDX[b - 2] ? [IDX[b - 2], IDX[b - 2][3]] : null;
  const name = ([i, k]) => i[0] === 21 ? kapTitel(i, k) : `${kurz(i[1])} ${k}`;
  $('next').disabled = !nach; $('prev').disabled = !vor;
  if (nach) {
    $('nextTitel').textContent = name(nach);
    const was = (((INHALT.titel || {})[nach[0][0]] || {})[nach[1]] || {})[1] || (nach[1] === 1 && (INHALT.satz || {})[nach[0][0]]) || '';
    $('nextWas').textContent = was; $('nextWas').hidden = !was;
  }
  if (vor) $('prevTitel').textContent = name(vor);
  $('titelNotiz').hidden = !(((INHALT.titel || {})[b] || {})[c] || (c === 1 && (INHALT.worum || {})[b]));
}

async function show(b, c, v = 0, v2 = 0, wie = 'replace') {
  const info = IDX[b - 1]; if (!info) return;
  c = Math.max(1, Math.min(c, info[3]));
  cur = { b, c, v, v2 };
  zeige('lesen');
  const data = await book(b);
  const ch = data.find(x => x[0] === c) || data[c - 1];
  if (!ch) return;
  baueKopf(info, c, ch, data);
  $('wahlBuchT').textContent = kurz(info[1]);
  $('wahlKapT').textContent = kapTitel(info, c);
  $('kurzwahlT').textContent = b === 21 ? kapTitel(info, c) : `${kurz(info[1])} ${c}`;
  document.title = `${info[2]} ${c} – ${tr('Bibel')} (${window.LUMEN_BIBEL || 'Allioli'})`;

  const erst = baueText(b, c, ch[1], v, v2);
  baueBlaettern(info, c);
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
  const z = lies(SP.zuletzt, null), info = z && IDX[z.b - 1], j = IDX[49];
  $('weiter').hidden = !info; $('anfang').hidden = !!info;
  if (info) {
    $('weiterTitel').textContent = info[0] === 21 ? kapTitel(info, z.c) : `${kurz(info[1])} ${z.c}`;
    $('weiterKlein').textContent = tr('Hier hast du zuletzt gelesen');
    $('weiter').onclick = () => show(z.b, z.c, 0, 0, 'push');
  } else {
    $('anfangTitel').textContent = `${kurz(j[1])} 1`;
    $('anfang').onclick = () => show(50, 1, 0, 0, 'push');
  }
  // Gemerkte Kapitel
  const g = $('gemerkt'); g.innerHTML = '';
  for (const m of lies(SP.merk, []).slice(0, 6)) {
    const i = IDX[m.b - 1]; if (!i) continue;
    const a = document.createElement('button'); a.className = 'pille'; a.type = 'button';
    a.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
    a.append(i[0] === 21 ? kapTitel(i, m.c) : `${kurz(i[1])} ${m.c}`);
    a.onclick = () => show(m.b, m.c, 0, 0, 'push');
    g.append(a);
  }
  g.hidden = !g.childNodes.length;

  // Evangelium (bzw. Bibellese) des Tages
  const L = (window.LUMEN_LESUNGEN || {})[iso(new Date())];
  const ev = L && L.r.find(r => r[0] === 'ev' && r[2] && r[3] && r[3].length);
  if (ev && ar !== 'ohne') {
    const [, cit, b, ranges] = ev, [c1, v1, c2, v2] = ranges[0];
    let label = tr('Evangelium heute');
    const mt = new Date().getMonth(), tg = new Date().getDate();
    $('evBild').style.backgroundImage = bildUrl((mt === 11 && tg >= 24) || (mt === 0 && tg <= 6) ? 'weltall-sternenhimmel' : 'himmel-sonnenaufgang');
    try { const kj = window.lumenJahr && lumenJahr(new Date(), ar); if (kj && kj.fest && kj.fest !== 'Sonntag') label = tr('Evangelium') + ' · ' + tr(kj.fest); else if (kj && kj.sonntag && kj.zeit) label = tr('Evangelium') + ' · ' + tr('Sonntag') + ', ' + tr(kj.zeit); } catch {}
    $('evLabel').textContent = label;
    $('evStelle').textContent = schoeneStelle(cit, b);
    try {
      const d = await book(b), ch = d.find(x => x[0] === c1);
      const vers = ch ? ch[1].filter(([n]) => n >= v1 && (c1 !== c2 || n <= v2)) : [];
      // ein Satz mit wörtlicher Rede, sonst der erste Vers
      const kern = KERN[b + '/' + c1];
      const gut = vers.find(([n]) => n === kern) || vers.find(([, s]) => /[:«„"]/.test(s) && s.length < 220) || vers[0];
      if (gut) { let x = gut[1].trim().replace(/[,;:]$/, ''); if (x.length > 200) x = x.slice(0, 190).replace(/\s\S*$/, '') + ' …'; $('evText').textContent = window.zitat(x); }
    } catch {}
    $('evangelium').hidden = false;
    $('evangelium').onclick = () => show(b, c1, v1, c1 === c2 ? v2 : 0, 'push');
  } else $('evangelium').hidden = true;

  // Buchgruppen
  for (const box of document.querySelectorAll('.gruppen')) {
    box.innerHTML = '';
    for (const gr of GRUPPEN.filter(x => x.t === box.dataset.t)) {
      const ids = gruppenBuecher(gr).filter(i => IDX[i - 1]);
      const kn = document.createElement('button'); kn.type = 'button'; kn.className = 'bildkarte gruppe';
      kn.innerHTML = '<span class="bild"></span><b></b><span class="was"></span>';
      kn.querySelector('.bild').style.backgroundImage = bildUrl(gr.bild);
      kn.querySelector('b').textContent = tr(gr.name);
      kn.querySelector('.was').textContent = gr.text ? tr(gr.text) : tr(`${ids.length} Bücher`);
      kn.onclick = () => ids.length === 1 ? show(ids[0], 1, 0, 0, 'push') : zeigeGruppe(GRUPPEN.indexOf(gr), 'push');
      box.append(kn);
    }
  }
  testament(lies(SP.testament, info ? info[4] : 'nt'));
}
function testament(t) {
  $('home').dataset.t = t;
  document.querySelectorAll('#testament button').forEach(b => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-pressed', b.dataset.t === t); });
}

// Alle Bücher einer Gruppe, je mit einem Satz, worum es geht
function zeigeGruppe(nr, wie) {
  const gr = GRUPPEN[nr]; if (!gr) return zurHome(wie);
  zeige('gruppe');
  $('gruppeBild').style.backgroundImage = bildUrl(gr.bild);
  $('gruppeName').textContent = tr(gr.name);
  const box = $('gruppeListe'); box.innerHTML = '';
  for (const i of gruppenBuecher(gr)) {
    const info = IDX[i - 1]; if (!info) continue;
    const a = document.createElement('button'); a.type = 'button'; a.className = 'zeile';
    a.innerHTML = '<span><b></b><small></small></span><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>';
    a.querySelector('b').textContent = kurz(info[1]);
    a.querySelector('small').textContent = (INHALT.satz || {})[i] || tr(`${info[3]} ${i === 21 ? 'Psalmen' : 'Kapitel'}`);
    a.onclick = () => show(i, 1, 0, 0, 'push');
    box.append(a);
  }
  if (wie === 'push') history.pushState({ gruppe: nr }, '', '#gruppe-' + nr);
  document.title = `${tr(gr.name)} – ${tr('Bibel')}`;
  $('gruppe').scrollTop = 0;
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
  else { const on = $('fenster').querySelector('.chips button.on'); if (on) on.focus({ preventScroll: true }); $('fenster').scrollTop = 0; }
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
function schrift() { return Object.assign({ gr: 19, art: 'serif', zahlen: true }, lies(SP.schrift, {})); }
function wendeSchriftAn(s, nurProbe) {
  const p = $('probe'); p.style.fontSize = s.gr + 'px'; p.classList.toggle('sans', s.art === 'sans'); p.classList.toggle('ohnezahl', !s.zahlen);
  document.querySelectorAll('.wahl2 button').forEach(b => b.classList.toggle('on', b.dataset.art === s.art));
  if (nurProbe) return;
  $('txt').style.setProperty('--gr', s.gr + 'px');
  $('txt').classList.toggle('sans', s.art === 'sans');
  $('txt').classList.toggle('ohnezahl', !s.zahlen);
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
  $('zahlen').checked = s.zahlen; $('zahlen').onchange = () => { const n = schrift(); n.zahlen = $('zahlen').checked; schreib(SP.schrift, n); wendeSchriftAn(n); };
  $('aa').onclick = e => { e.stopPropagation(); const zu = !$('schrift').hidden; schliesse(); if (!zu) { $('schrift').hidden = false; $('gr').focus(); } };

  $('gruppeZu').onclick = () => zurHome('push');
  document.querySelectorAll('#testament button').forEach(b => b.onclick = () => { schreib(SP.testament, b.dataset.t); testament(b.dataset.t); });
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
    const gr = /^#gruppe-(\d)$/.exec(location.hash);
    if (gr) return zeigeGruppe(+gr[1], 'none');
    const h = decodeURIComponent(location.hash.slice(1)).split('/');
    const b = h[0] && findBook(h[0]);
    if (b) { const [v, v2] = String(h[2] || '0').split('-').map(Number); show(b[0], +(h[1] || 1), v || 0, v2 || 0, wie); }
    else zurHome(wie);
  }
  window.addEventListener('popstate', () => { schliesse(); ausHash('none'); });
  ausHash('replace');
})();
