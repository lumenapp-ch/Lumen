// Seite «Lesezeichen und Später lesen» (main.js «lesezeichen», Regeln in lib/lesezeichen.js)
(function () {
  'use strict';
  const K = window.lumen.lesezeichen, $ = id => document.getElementById(id), T = s => window.t ? window.t(s) : s;
  let D = null, offen = null, ordnerOffen = null; // offen: Adresse, die gerade bearbeitet wird; ordnerOffen: Ordner, der umbenannt wird
  const el = (tag, cls, text, frei) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (frei) e.translate = false; return e; };
  const knopf = (text, cls, tun) => { const b = el('button', cls, text); b.onclick = tun; return b; };
  const host = u => { if (/^lumen:/.test(u)) return 'Lumen'; try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const wann = at => {
    if (!at) return '';
    const tag = t => { const d = new Date(t); d.setHours(12, 0, 0, 0); return Math.round(d / 86400000); }, n = tag(Date.now()) - tag(at);
    if (n <= 0) return T('Heute gemerkt'); if (n === 1) return T('Gestern gemerkt');
    return T('Gemerkt am {0}').replace('{0}', new Date(at).toLocaleDateString(window.LUMEN_LOCALE || 'de-CH', { day: 'numeric', month: 'long' }));
  };
  function zeile(titel, unten, tun) {
    const z = el('div', 'z'), t = knopf(null, 't', tun); t.translate = false;
    t.append(el('b', '', titel), el('span', '', unten)); z.append(t); return z;
  }

  // ---------- Später lesen ----------
  function spaeterZeigen() {
    const box = $('spListe'); box.textContent = '';
    const neu = D.spaeter.filter(x => !x.gelesen), alt = D.spaeter.filter(x => x.gelesen);
    if (!D.spaeter.length) { box.append(el('p', 'leerh', 'Noch nichts gemerkt. Öffne eine Seite und wähle oben rechts «…» und dann «Später lesen».')); return; }
    const liste = (l, leer) => {
      const k = el('div', 'l'); if (!l.length) k.append(el('p', 'leerh', leer));
      for (const x of l) {
        const z = zeile(x.titel, [host(x.url), wann(x.at), x.min ? T('{0} Min.').replace('{0}', x.min) : ''].filter(Boolean).join(' · '), () => K('oeffnen', { url: x.url, spaeter: true }));
        z.append(knopf(x.gelesen ? 'Nochmals lesen' : 'Als gelesen abhaken', 'mini', () => K('gelesen', { url: x.url, an: !x.gelesen })), knopf('Entfernen', 'mini weg', () => K('spaeterWeg', { url: x.url })));
        k.append(z);
      }
      return k;
    };
    box.append(el('h2', '', 'Ungelesen'), liste(neu, 'Alles gelesen.'));
    if (alt.length) { const h = el('h2'); h.append(el('span', '', 'Gelesen'), el('span', 'r'), knopf('Gelesene entfernen', 'mini weg', () => K('gelesenLeeren'))); box.append(h, liste(alt)); }
  }

  // ---------- Lesezeichen ----------
  function ordnerFeld(b) { // vorhandenen Ordner wählen oder einen neuen eintippen
    const l = el('label', '', 'Ordner wählen oder neu anlegen'), i = el('input'); i.type = 'text'; i.maxLength = 40; i.value = b.ordner || ''; i.placeholder = 'Kein Ordner'; i.setAttribute('list', 'ordnerNamen'); l.append(i); return [l, i];
  }
  function form(b) {
    const f = el('form', 'form'), l = el('label', '', 'Name'), n = el('input'); n.type = 'text'; n.maxLength = 120; n.value = b.title; l.append(n);
    const [ol, o] = ordnerFeld(b), ok = el('button', '', 'Speichern'), zu = knopf('Abbrechen', 'sec', () => { offen = null; lzZeigen(); }); zu.type = 'button';
    f.onsubmit = ev => { ev.preventDefault(); offen = null; K('aendern', { url: b.url, title: n.value, ordner: o.value }); };
    f.append(l, ol, ok, zu); setTimeout(() => { o.focus(); f.scrollIntoView({ block: 'center' }); }, 0); return f;
  }
  function lzZeigen() {
    const box = $('lzListe'), q = norm($('suche').value).split(/\s+/).filter(Boolean); box.textContent = '';
    const dl = el('datalist'); dl.id = 'ordnerNamen'; for (const o of D.ordner) { const x = el('option'); x.value = o; dl.append(x); } box.append(dl);
    const da = D.liste.filter(b => q.every(w => norm([b.title, b.url, b.ordner].join(' ')).includes(w)));
    if (!D.liste.length) { box.append(el('p', 'leerh', 'Noch keine Lesezeichen. Mit dem Stern neben der Adresse legst du eines an.')); return; }
    if (!da.length) { box.append(el('p', 'leerh', 'Kein Lesezeichen passt dazu.')); return; }
    const teil = (name, l) => {
      const h = el('h2');
      if (name && ordnerOffen === name) {
        const f = el('form', 'kopf'), i = el('input'); f.style.margin = '0'; i.type = 'text'; i.maxLength = 40; i.value = name; i.setAttribute('aria-label', 'Name des Ordners');
        f.onsubmit = ev => { ev.preventDefault(); ordnerOffen = null; if (i.value.trim() && i.value.trim() !== name) K('ordnerName', { alt: name, neu: i.value }); else lzZeigen(); };
        i.onkeydown = ev => { if (ev.key === 'Escape') { ordnerOffen = null; lzZeigen(); } };
        f.append(i, el('button', '', 'Speichern')); h.append(f); setTimeout(() => { i.focus(); i.select(); h.scrollIntoView({ block: 'center' }); }, 0);
      } else {
        h.append(name ? el('span', '', name, true) : el('span', '', 'In der Leiste'), el('span', 'n', String(l.length)), el('span', 'r'));
        if (name) h.append(knopf('Umbenennen', 'mini', () => { ordnerOffen = name; lzZeigen(); }), knopf('Ordner auflösen', 'mini weg', () => K('ordnerAufloesen', { name })), loeschen(name, l.length));
      }
      const k = el('div', 'l');
      for (const b of l) {
        const z = zeile(b.title, host(b.url), () => K('oeffnen', { url: b.url }));
        z.append(knopf('Ändern', 'mini', () => { offen = offen === b.url ? null : b.url; lzZeigen(); }), knopf('Entfernen', 'mini weg', () => K('loeschen', { url: b.url })));
        k.append(z); if (offen === b.url) k.append(form(b));
      }
      box.append(h, k);
    };
    const lose = da.filter(b => !b.ordner); if (lose.length) teil('', lose);
    for (const o of D.ordner) { const l = da.filter(b => b.ordner === o); if (l.length) teil(o, l); }
  }
  function loeschen(name, n) { // zweimal tippen statt Rückfrage-Fenster
    const b = knopf('Ordner löschen', 'mini weg', () => { if (b.dataset.sicher) return K('ordnerLoeschen', { name }); b.dataset.sicher = '1'; b.style.color = '#a33b2b'; b.textContent = n === 1 ? 'Mit 1 Lesezeichen löschen?' : 'Mit allen ' + n + ' Lesezeichen löschen?'; });
    return b;
  }

  // ---------- Übernehmen ----------
  function melden(r) {
    const m = $('meld'); m.textContent = ''; if (!r) return;
    if (r.ok) {
      const s = [r.dazu === 1 ? '1 Lesezeichen übernommen.' : r.dazu + ' Lesezeichen übernommen.'];
      if (r.doppelt) s.push(r.doppelt === 1 ? '1 war schon da.' : r.doppelt + ' waren schon da.');
      if (r.gesperrt) s.push(r.gesperrt === 1 ? '1 Seite ist in Lumen gesperrt und kam nicht mit.' : r.gesperrt + ' Seiten sind in Lumen gesperrt und kamen nicht mit.');
      if (r.spaeter) s.push(r.spaeter === 1 ? '1 Seite steht neu unter «Später lesen».' : r.spaeter + ' Seiten stehen neu unter «Später lesen».');
      for (const x of s) m.append(el('div', '', x));
    } else if (r.grund === 'safari') {
      m.append(el('div', '', 'macOS lässt andere Apps nicht direkt an die Lesezeichen von Safari. So geht es trotzdem:'));
      const o = el('ol'); for (const x of ['Öffne Safari und wähle oben im Menü «Ablage» den Punkt zum Exportieren.', 'Wähle nur die Lesezeichen und sichere die Datei, zum Beispiel auf dem Schreibtisch.', 'Klick hier auf «Aus einer Datei» und wähl die Datei, die auf .html endet. Liegt sie in einem ZIP, öffne es zuerst mit einem Doppelklick.']) o.append(el('li', '', x)); m.append(o);
    } else if (r.grund === 'leer') m.append(el('div', '', 'In dieser Datei stehen keine Lesezeichen.'));
    else if (r.grund) m.append(el('div', '', 'Das hat nicht geklappt. Exportiere die Lesezeichen im anderen Browser als Datei und wähl hier «Aus einer Datei».'));
  }
  function impZeigen(auf) {
    $('impKarte').hidden = !auf; $('imp').setAttribute('aria-expanded', String(auf));
    const w = $('impWahl'); w.textContent = '';
    const tun = f => async ev => { const b = ev.currentTarget; b.disabled = true; try { melden(await f()); } finally { b.disabled = false; } };
    for (const n of D.browser) { const b = knopf(n, '', tun(() => K('uebernehmen', { browser: n }))); b.translate = false; w.append(b); }
    w.append(knopf('Aus einer Datei …', 'sec', tun(() => K('datei'))));
  }

  function bereich(b) {
    for (const [k, w, s] of [['spaeter', 'wSpaeter', 'spaeter'], ['lz', 'wLz', 'lz']]) { $(w).setAttribute('aria-selected', String(k === b)); $(w).tabIndex = k === b ? 0 : -1; $(s).hidden = k !== b; }
  }
  for (const w of ['wSpaeter', 'wLz']) $(w).onkeydown = ev => { if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { const n = w === 'wLz' ? 'wSpaeter' : 'wLz'; $(n).click(); $(n).focus(); } };
  $('wSpaeter').onclick = () => bereich('spaeter'); $('wLz').onclick = () => bereich('lz');
  $('imp').onclick = () => { melden(null); impZeigen($('impKarte').hidden); };
  $('suche').oninput = lzZeigen;
  function zeigen(d) { if (!d) return; D = d; spaeterZeigen(); lzZeigen(); }
  function sprung() {
    const h = /^#(url|ordner)=(.+)/.exec(location.hash); let v = ''; try { v = h ? decodeURIComponent(h[2]) : ''; } catch {}
    offen = h && h[1] === 'url' ? v : null; ordnerOffen = h && h[1] === 'ordner' ? v : null;
    bereich(h || location.hash === '#uebernehmen' || (!D.spaeter.length && D.liste.length) ? 'lz' : 'spaeter');
    impZeigen(location.hash === '#uebernehmen'); lzZeigen();
  }
  window.lumen.on('lesezeichen', d => { if (offen || ordnerOffen) { D = d; spaeterZeigen(); } else zeigen(d); });
  window.addEventListener('hashchange', () => D && sprung());
  K('daten').then(d => { zeigen(d); if (d) sprung(); });
})();
