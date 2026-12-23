// Festtagsgruss auf der Startseite (Mac, Windows, iPhone): einmal je Fest ein ganzes Bild mit ein paar Worten, danach steht der
// Festgruss den Rest des Festes oben statt «Guten Morgen». Alles liegt in der App: kein Netz, keine Mitteilung. Gemerkt wird nur auf
// diesem Gerät, welcher Gruss zuletzt geschlossen wurde. Bibelverse stehen wörtlich in ui/bibel (Allioli, Douay-Rheims, Crampon, Martini).
(function () {
  'use strict';
  const nr = d => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  function ostern(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), p = h + l - 7 * m + 114; return new Date(y, Math.floor(p / 31) - 1, p % 31 + 1); }

  // [Gruss, Worte, Bild, Bildausschnitt, Grundfarbe, Vers, Stelle]
  const GLAUBE = {
    advent: ['Einen gesegneten Advent', 'Die erste Kerze brennt. Nimm dir heute einen Moment Stille, bevor die Tage voll werden.', 'kirche-kerze', '40% 50%', '#120604', 'Das Volk, das in Finsternis wandelte, sah ein grosses Licht.', 'Jes 9,2'],
    weihnachten: ['Gesegnete Weihnachten', 'Gott kommt als Kind zu uns, mitten in der Nacht und in einen Stall. Er kommt auch zu dir, so wie du heute bist.', 'kirche-krippe', '34% 60%', '#2a2f3d', 'Fürchtet euch nicht! denn sehet, ich verkündige euch grosse Freude.', 'Lk 2,10'],
    neujahr: ['Ein gesegnetes neues Jahr', 'Was war, darf hinter dir liegen. Fang heute mit einem kleinen Schritt an. Du gehst ihn nicht allein.', 'berge-alpengluehen', '88% 50%', '#1d2c4a', 'Der Herr segne dich und behüte dich.', 'Num 6,24'],
    ostern: ['Gesegnete Ostern', 'Das Grab ist leer. Christus ist stärker als jedes Dunkel, auch als deines.', 'himmel-sonnenaufgang', '78% 50%', '#1a2131', 'Er ist nicht hier, sondern ist auferstanden.', 'Lk 24,6'],
    pfingsten: ['Gesegnete Pfingsten', 'Der Heilige Geist gibt dir Kraft, wo deine eigene nicht reicht. Bitte ihn heute darum.', 'tiere-weisse-taube', '66% 40%', '#34505c', 'Ihr werdet die Kraft des Heiligen Geistes empfangen.', 'Apg 1,8']
  };
  const OHNE = {
    advent: ['Einen schönen Advent', GLAUBE.advent[1], 'kirche-kerze', '40% 50%', '#120604'],
    weihnachten: ['Frohe Weihnachten', 'Heute ist Zeit für die Menschen, die dir wichtig sind. Vielleicht rufst du jemanden an, der allein feiert.', 'winter-holzhaus', '40% 50%', '#1c2a3a'],
    neujahr: ['Ein gutes neues Jahr', 'Was war, darf hinter dir liegen. Fang heute mit einem kleinen Schritt an.', 'berge-alpengluehen', '88% 50%', '#1d2c4a'],
    ostern: ['Frohe Ostern', 'Draussen beginnt alles neu. Das kannst du auch, an jedem Tag.', 'blumen-kirschbluete', '46% 50%', '#173f78']
  };

  // Welches Fest ist jetzt? { id, schluessel } oder null. Weihnachten beginnt am Heiligabend um 16 Uhr.
  function fest(d, ausrichtung) {
    const y = d.getFullYear(), m = d.getMonth() + 1, t = d.getDate(), n = nr(d), rel = n - nr(ostern(y)), w = new Date(y, 11, 24), advent1 = nr(w) - w.getDay() - 21;
    const id = m === 12 && (t === 24 && d.getHours() >= 16 || t === 25 || t === 26) ? 'weihnachten' : m === 1 && t === 1 ? 'neujahr' : n === advent1 ? 'advent' : rel === 0 || rel === 1 ? 'ostern' : rel === 49 || rel === 50 ? 'pfingsten' : '';
    const g = id && (ausrichtung === 'ohne' ? OHNE : GLAUBE)[id];
    return g ? { id, schluessel: y + '-' + id, gruss: g[0], text: g[1], bild: g[2], ort: g[3], farbe: g[4], vers: g[5] || '', stelle: g[6] || '' } : null;
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { fest, GLAUBE, OHNE }; return; }

  // ---------- Startseite ----------
  const KEY = 'lumenFestgruss', T = x => (window.t ? window.t(x) : x), $ = id => document.getElementById(id);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = T(txt); return e; };
  // Lässt sich nichts merken, bleibt das grosse Bild weg: lieber kein Gruss als bei jedem neuen Tab einer
  const gezeigt = () => { try { return localStorage.getItem(KEY) || ''; } catch { return null; } };
  const merken = k => { try { localStorage.setItem(KEY, k); return localStorage.getItem(KEY) === k; } catch { return false; } };
  const jetzt = () => fest(new Date(), window.lumenAusrichtung);

  // Oben auf der Startseite: während des Festes der Festgruss
  const alltag = window.lumenGruss;
  window.lumenGruss = name => { const f = jetzt(); if (f) $('greet').textContent = T(f.gruss) + (name ? ', ' + name : ''); else alltag(name); };

  let offen = null;
  function schliessen(sofort) {
    const o = offen; if (!o) return; offen = null;
    document.removeEventListener('keydown', taste); $('ganz').inert = false; document.querySelector('.page').inert = !$('ganz').classList.contains('hidden');
    o.classList.add('weg'); setTimeout(() => o.remove(), sofort || matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 600);
    if (!window.lumenIOS && !document.querySelector('.page').inert) $('q').focus();
  }
  const taste = e => { if (e.key === 'Escape') schliessen(); };
  function zeigen(f) {
    const o = el('section', 'tf-gruss'), b = el('div', 'grb'), i = el('div', 'gri'), h = el('h1'), v = el('blockquote');
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'grT'); o.style.setProperty('--gr', f.farbe); h.id = 'grT';
    b.style.backgroundImage = `url("bilder/${f.bild}.jpg"), url("bilder/${f.bild}-klein.jpg")`; b.style.backgroundPosition = f.ort;
    h.append(T(f.gruss)); if (window.lumenName) { const n = el('span'); n.translate = false; n.textContent = ', ' + window.lumenName; h.append(n); }
    i.append(h, el('p', '', f.text));
    if (f.vers) { const vers = el('span'); vers.translate = false; vers.textContent = (window.zitat || String)(T(f.vers)); v.append(vers, el('cite', '', f.stelle)); i.append(v); }
    const k = el('div', 'grk'), ja = el('button', 'grj', 'Weiter'), sos = el('button', 'grs', 'Ich brauche jetzt Hilfe'); sos.classList.add('nur-kampf');
    ja.type = sos.type = 'button'; ja.onclick = () => schliessen(); sos.onclick = () => { schliessen(true); const L = window.lumenStart; if (L && L.sos) L.sos(); };
    k.append(ja, sos); i.append(el('div', 'grl', 'Dein Lumen'), k); o.append(b, i);
    // Ein Klick ins Bild genügt auch
    b.onclick = () => schliessen();
    document.body.append(o); offen = o; document.querySelector('.page').inert = true; $('ganz').inert = true; document.addEventListener('keydown', taste); ja.focus({ preventScroll: true });
  }
  function pruefen() {
    if (document.hidden || offen || !window.lumenAusrichtung) return;
    const f = jetzt(); if (!f) return;
    window.lumenGruss(window.lumenName || '');
    if (gezeigt() === f.schluessel || !merken(f.schluessel)) return;
    zeigen(f);
  }
  // look.js meldet die Ausrichtung zuerst und setzt den Namen gleich danach
  document.addEventListener('lumen-ausrichtung', () => setTimeout(pruefen));
  document.addEventListener('visibilitychange', pruefen);
  window.lumenFestgruss = pruefen;
})();
