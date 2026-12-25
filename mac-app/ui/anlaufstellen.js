// Anlaufstellen: Verzeichnis echter Hilfsangebote (Daten in anlaufstellen-daten.js, fest eingebaut).
// Anrufen über tel: (iPhone oder FaceTime), Webseiten im Lumen-Browser. Lumen sendet dabei nichts.
'use strict';
const $ = id => document.getElementById(id);
const D = window.LUMEN_ANLAUF;
// iPhone eines Kindes (Kinder.swift): nur Krise, junge Menschen, Familie und Gewalt, keine Themen für Erwachsene
if (document.documentElement.classList.contains('kind')) {
  const g = ['krise', 'jung', 'familie', 'gewalt'];
  D.gruppen = [...D.gruppen.filter(x => x.id === 'jung'), ...D.gruppen.filter(x => g.includes(x.id) && x.id !== 'jung')];
  D.stellen = D.stellen.filter(x => g.includes(x.gruppe));
}
const T = s => (window.t ? window.t(s) : s);
const L = window.LUMEN_LANG || 'de';
const A = (cmd, arg) => window.lumen && window.lumen.anlauf ? window.lumen.anlauf(cmd, arg) : null;
const ICON = {
  tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  mail: '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>',
  web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z"/>',
  chat: '<path d="M5 5h14v10H9l-4 4z"/>'
};
// Ermutigung je Thema: ein Satz über dem Abschnitt
const MUT = {
  krise: 'Du störst niemanden. Genau dafür sind sie da, Tag und Nacht.',
  seelsorge: 'Bei Gott ist kein Fall hoffnungslos. Ein Gespräch kann der Anfang sein.',
  porno: 'Freiheit ist möglich. Viele sind diesen Weg schon gegangen, und keiner musste ihn allein gehen.',
  sucht: 'Abhängigkeit ist keine Schwäche des Charakters. Man kann aussteigen, Schritt für Schritt.',
  gruppen: 'In einer Gruppe merkst du schnell: Du bist nicht der Einzige.',
  psyche: 'Hilfe für die Seele zu suchen, ist so normal wie zum Arzt zu gehen.',
  jung: 'Egal, worum es geht: Du darfst fragen.',
  familie: 'Gemeinsam findet sich oft ein Weg, den man allein nicht sieht.',
  gewalt: 'Was dir passiert ist, ist nicht deine Schuld.'
};
// Bilder der Favoriten: aus Lumens eigener Sammlung. Logos und Fotos der Stellen bräuchten deren Erlaubnis
// (auch nach App-Store-Regel 5.2.1). Die Bruderschaften haben in jedem Land dasselbe Bild.
const BILD = {
  'de-fands': 'berge-felsgipfel', 'de-freeindeed': 'berge-nebelmeer', 'porno-escape': 'wald-sonnenstrahlen', 'porno-frei': 'wald-landstrasse-unter-baeumen',
  'porno-reinfrei': 'wasser-bergbach', 'seel-livenet': 'wasser-steg-weite', 'de-wk': 'berge-gipfelkreuz-im-abendlicht', 'at-safersurfing': 'meer-brandung',
  'fr-libre': 'wald-waldweg', 'fr-coeur': 'blumen-mohn-unter-blauem-himmel', 'on-ir': 'berge-alpengluehen', 'on-cir': 'meer-horizont', 'on-ex90': 'berge-gruener-grat',
  'on-fi': 'tiere-steinadler-im-flug', 'on-strive': 'wald-tannenweg', 'on-ct': 'winter-bank-am-verschneiten-see', 'on-sa': 'wasser-segelboot-im-morgennebel', 'on-ftnd': 'meer-leuchtturm-mit-moewe'
};
const bildFuer = x => BILD[x.id] || (/fsspx$/.test(x.id) ? 'kirche-opferkerzen' : /fssp$/.test(x.id) ? 'kirche-senanque' : 'morgen');
const BILDER = ['wald-fruehlingsweg', 'himmel-sonnenaufgang', 'himmel-baum-am-weg-bei-sonnenaufgang', 'berge-schneeberge-bei-sonnenaufgang', 'himmel-weizenfeld-im-abendlicht'];
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const TAGS = { gratis: 'gratis', anonym: 'anonym', '24h': 'rund um die Uhr', christlich: 'christlich', online: 'online', englisch: 'auf Englisch' };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const fuerSprache = o => !o ? null : typeof o === 'string' ? o : (o[L] || o.de || o.en || o.fr || o.it || null);
const datum = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(window.LUMEN_LOCALE || 'de-CH', { day: 'numeric', month: 'long', year: 'numeric' }); };

// Online-Angebote mit «ueberall» erscheinen in jedem Land (z. B. deutsche Programme, die man auch aus der Schweiz besucht)
// «vorne»: vom Nutzer priorisiert (Free & Strong, free!ndeed), stehen in jedem Land und auch bei «Online» ganz oben
const hier = x => x.land === land || (x.auch || []).includes(land) || (!!x.ueberall && (land !== 'online' || !!x.vorne));
// Zuerst das selbst gewählte Land, sonst das aus den Geräteeinstellungen (bleibt auf dem Gerät)
let gewaehlt = false;
let land = (() => { try { const l = localStorage.getItem('lumenAnlaufLand'); if (D.laender.some(x => x.id === l)) { gewaehlt = true; return l; } } catch {} return D.landFuer(window.LUMEN_LAND); })();
let gruppe = '', such = '';

function anrufen(nr) { A('anrufen', nr); }
// Während der Notfall-Pause bleibt der Browser zu: kurz sagen, warum sich die Webseite nicht öffnet
function notfallHinweis(r) {
  if (r !== 'notfall') return;
  let h = document.getElementById('notfallHinweis');
  if (!h) { h = document.createElement('div'); h.id = 'notfallHinweis'; h.setAttribute('role', 'status'); h.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;font-family:LumenText,-apple-system,BlinkMacSystemFont,sans-serif;width:max-content;max-width:min(520px,90vw);padding:13px 18px;border-radius:14px;background:#26304f;color:#fff;font-size:15px;line-height:1.4;box-shadow:0 8px 28px rgba(40,30,10,.3)'; document.documentElement.append(h); }
  h.textContent = T('Webseiten öffnen sich erst nach der Notfall-Pause wieder. Anrufen kannst du schon jetzt.');
  clearTimeout(notfallHinweis.t); notfallHinweis.t = setTimeout(() => h.remove(), 6000);
}
async function oeffnen(url) { if (url) notfallHinweis(await A('oeffnen', url)); }

function knopf(icon, text, fn, sec) {
  const b = el('button', sec ? 'sec' : ''); b.innerHTML = ico(icon); b.append(document.createTextNode(text)); b.onclick = fn; return b;
}

function sofort() {
  const box = $('sofort'); box.innerHTML = '';
  const liste = D.notfall[land] || [{ tel: '112', titel: 'Euronotruf', s: 'In ganz Europa, Lebensgefahr', rot: true }];
  for (const n of liste) {
    const b = el('button', 'sos' + (n.rot ? ' rot' : '')); b.setAttribute('role', 'listitem');
    const tx = el('div'); tx.append(el('div', 't', T(n.titel)), el('div', 's', T(n.s)));
    b.append(el('div', 'nr' + (n.tel.length > 6 ? ' lang' : ''), n.tel), tx);
    b.setAttribute('aria-label', T(n.tel + ' anrufen') + ': ' + T(n.titel));
    b.onclick = () => anrufen(n.tel);
    box.append(b);
  }
  const h = [land === 'online' ? 'In ganz Europa gilt im Notfall die Nummer 112, in den USA und Kanada 911. Anderswo wählst du die Notrufnummer des Landes.' : land === 'ch' ? 'Im Ausland wählst du in ganz Europa 112.' : ''];
  if (!gewaehlt) h.push('Lumen hat das Land aus deinen Geräteeinstellungen übernommen. Bist du woanders? Wähle es oben.');
  $('hinweis').textContent = h.filter(Boolean).map(T).join(' ');
  $('hinweis').classList.toggle('hidden', !$('hinweis').textContent);
}

function passt(x) {
  if (!hier(x)) return false;
  if (gruppe && x.gruppe !== gruppe) return false;
  if (!such) return true;
  const g = D.gruppen.find(y => y.id === x.gruppe);
  const t = [x.name, T(x.name), x.text, T(x.text), g ? T(g.name) : '', x.tel || '', (x.tags || []).map(k => T(TAGS[k] || k)).join(' ')].join(' ').toLowerCase();
  return such.split(/\s+/).every(w => t.includes(w));
}

function chips() {
  const box = $('chips'); box.innerHTML = '';
  const da = new Set(D.stellen.filter(hier).map(x => x.gruppe));
  if (gruppe && !da.has(gruppe)) gruppe = '';
  const mk = (id, name) => {
    const b = el('button', 'thema' + (gruppe === id ? ' an' : ''), T(name)); b.setAttribute('aria-pressed', String(gruppe === id));
    b.onclick = () => { gruppe = gruppe === id ? '' : id; zeichne(); }; box.append(b);
  };
  mk('', 'Alles zeigen');
  for (const g of D.gruppen) if (da.has(g.id)) mk(g.id, g.name);
}

const merkmale = x => el('div', 'merk', [...(x.tags || []).map(k => T(TAGS[k] || k)), x.sprachen].filter(Boolean).join(' · '));
function knoepfe(x) {
  const kn = el('div', 'kn');
  if (x.tel) kn.append(knopf('tel', x.tel, () => anrufen(x.tel)));
  const chat = fuerSprache(x.chat), mail = fuerSprache(x.mail), web = fuerSprache(x.web);
  if (chat) kn.append(knopf('chat', T('Chat'), () => oeffnen(chat), !!x.tel));
  if (mail) kn.append(knopf('mail', T(x.mailText || 'Mail schreiben'), () => oeffnen(mail), !!(x.tel || chat)));
  if (web) kn.append(knopf('web', T(x.webText || 'Webseite'), () => oeffnen(web), kn.children.length > 0));
  return kn;
}
// Favorit: Karte mit Bild, ein Tipp irgendwo darauf öffnet die Webseite
function favorit(x, gross) {
  const c = el('div', 'fk' + (gross ? ' gross' : '')), b = el('div', 'bild'), tx = el('div', 'tx');
  b.style.backgroundImage = `url("bilder/${bildFuer(x)}${gross ? '' : '-klein'}.jpg")`;
  tx.append(el('h3', '', T(x.name)), el('p', '', T(x.text)), merkmale(x), knoepfe(x)); c.append(b, tx);
  c.onclick = e => { if (!e.target.closest('button') && !String(window.getSelection())) oeffnen(fuerSprache(x.web)); };
  return c;
}
// Die ersten Karten sind gross (zwei je Reihe), und zwar so viele, dass darunter volle Dreierreihen stehen
function favoriten(liste) {
  const n = liste.length, gross = [0, 4, 2][n % 3];
  const f = el('div', 'favs' + (n === 1 ? ' eins' : n === 2 ? ' zwei' : ''));
  liste.forEach((x, i) => f.append(favorit(x, i < gross))); return f;
}
function zeile(x) {
  const c = el('div', 'st'), l = el('div'), m = merkmale(x);
  l.append(el('h3', '', T(x.name)), el('p', '', T(x.text))); if (m.textContent) l.append(m);
  c.append(l, knoepfe(x)); return c;
}

function zeichne() {
  chips();
  const box = $('liste'); box.innerHTML = '';
  // Favoriten (klar gegen Pornografie) stehen in der Übersicht als eigener Abschnitt zuoberst, sonst zuerst in ihrem Thema
  const rang = x => x.vorne || (x.favorit ? 50 : 99);
  const treffer = D.stellen.filter(passt).sort((a, b) => rang(a) - rang(b));
  if (!treffer.length) { box.append(el('div', 'leer', T('Nichts gefunden. Versuch ein anderes Wort oder wähle «Alle».'))); return; }
  const oben = gruppe || such ? [] : treffer.filter(x => x.favorit).sort((a, b) => (a.gruppe === 'porno' ? 0 : 1) - (b.gruppe === 'porno' ? 0 : 1));
  if (oben.length) {
    const sec = el('section', 'grp favoriten');
    sec.append(el('h2', '', T('Unsere Favoriten')), el('p', 'satz', T('Sie sagen klar Nein zur Pornografie und helfen dir, ganz davon frei zu werden.')), favoriten(oben));
    box.append(sec);
  }
  for (const g of D.gruppen) {
    const L2 = treffer.filter(x => x.gruppe === g.id && !oben.includes(x));
    // Die Seelsorge bleibt auch ohne eigene Einträge stehen: Von hier geht es zur Beichte in der Nähe
    if (!L2.length && !(g.id === 'seelsorge' && land !== 'online' && treffer.some(x => x.gruppe === g.id))) continue;
    const sec = el('section', 'grp');
    sec.append(el('h2', '', T(g.name))); if (MUT[g.id]) sec.append(el('p', 'satz', T(MUT[g.id])));
    // Beichte: eigene Seite mit Karte und «In meiner Nähe» (Wunsch 19.12.)
    if (g.id === 'seelsorge' && land !== 'online') {
      const b = el('button', 'zubeichte nur-glaube'); b.innerHTML = '<span class="zb-i"></span><span class="zb-t"><b></b><span></span></span><span class="zb-p" aria-hidden="true">›</span>';
      b.querySelector('b').textContent = T('Beichte in deiner Nähe'); b.querySelector('.zb-t span').textContent = T('Kirchen und Kapellen in Europa und Nordamerika, auf der Karte und nach Entfernung.');
      b.onclick = () => window.lumen && window.lumen.ui && window.lumen.ui('seite', 'beichte'); sec.append(b);
      // Ohne Glaubens-Ausrichtung: statt der Beichte ein leiser Hinweis, dass Glaube vielen hilft (Wunsch 20.12.)
      const h = el('div', 'hinweisglaube nur-ohne'); h.append(el('b', '', T('Ein Gedanke')), el('span', '', T('Viele Menschen erleben, dass Glaube, Gebet und ein offenes Gespräch mit einem Priester ihnen Kraft geben, gerade in schweren Momenten. Wenn du das einmal ausprobieren möchtest, wähle unter Darstellung die Ausrichtung «Christlich» oder «Katholisch».')));
      const hb = el('button', '', T('Zur Darstellung')); hb.type = 'button'; hb.onclick = () => window.lumen && window.lumen.ui && window.lumen.ui('seite', 'darstellung'); h.append(document.createElement('br'), hb); sec.append(h);
    }
    const fav = L2.filter(x => x.favorit), rest = L2.filter(x => !x.favorit);
    if (fav.length) sec.append(favoriten(fav));
    if (rest.length) { const t = el('div', 'tafel'); for (const x of rest) t.append(zeile(x)); sec.append(t); }
    box.append(sec);
  }
}

function start() {
  const tag = Math.floor(Date.now() / 864e5);
  $('held').style.backgroundImage = `url("bilder/${BILDER[tag % BILDER.length]}.jpg")`;
  if (window.lumenStelle) $('stelle').textContent = window.lumenStelle('Mt 11,28');
  const s = $('land');
  for (const l of D.laender) s.append(new Option(T(l.name), l.id));
  s.value = land;
  s.onchange = () => { land = s.value; gewaehlt = true; try { localStorage.setItem('lumenAnlaufLand', land); } catch {} gruppe = ''; sofort(); zeichne(); };
  $('such').oninput = () => { such = $('such').value.trim().toLowerCase(); zeichne(); };
  $('fuss').textContent = T('Alle Angaben geprüft am ' + datum(D.geprueft)) + '. ' + T('Lumen gehört zu keiner dieser Stellen. Die Bilder stammen aus Lumens eigener Sammlung.') + ' ' + T('Lumen schickt nichts davon irgendwohin. Die Liste ist fest in Lumen eingebaut und wird mit jedem Update nachgeführt. Stimmt eine Angabe nicht mehr? Schreib an kontakt.lumen@icloud.com.');
  const q = new URLSearchParams(location.search).get('gruppe'); if (q && D.gruppen.some(g => g.id === q)) gruppe = q;
  sofort(); zeichne();
}
start();
