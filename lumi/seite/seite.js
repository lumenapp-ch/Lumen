// Versuchsseite für Lumi: zeigt, was der Kern (kern.js im Hintergrund-Arbeiter) entscheidet.
{
  const $ = id => document.getElementById(id), WEB = { de: 'https://duckduckgo.com/?q=' };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const fuell = (s, w) => s.replace(/\{(\w+)\}/g, (_, k) => (w[k] == null ? '' : w[k]));
  const LOC = { de: 'de-CH', en: 'en-GB', fr: 'fr-CH', it: 'it-CH' };
  let l = ['de', 'en', 'fr', 'it'].find(x => (navigator.language || '').toLowerCase().startsWith(x)) || 'de', W = LUMI_WORTE[l], witz = 0, laeuft = false, start = null;
  const land = (() => { const c = (/-([A-Za-z]{2})$/.exec(navigator.language || '') || [])[1]; return LUMI_KRISE[String(c).toLowerCase()] || LUMI_KRISE.ch; })();
  const krise = () => ({ name: land.name[l], tel: land.tel, not: land.not.join({ de: ' oder ', en: ' or ', fr: ' ou au ', it: ' o il ' }[l]) });
  const mimik = m => { $('figur').dataset.m = m || ''; };

  // ---------- Arbeiter ----------
  const arbeiter = new Worker('arbeiter.js'), offen = new Map(); let nr = 0;
  arbeiter.onmessage = ({ data }) => { if (data.stand != null) { const i = document.querySelector('.stand i'); if (i) i.style.width = Math.min(100, data.stand * 100) + '%'; return; } const f = offen.get(data.nr); offen.delete(data.nr); if (f) data.fehler ? f[1](new Error(data.fehler)) : f[0](data); };
  arbeiter.onerror = e => { offen.forEach(f => f[1](new Error(e.message || 'Arbeiter'))); offen.clear(); };
  const frag = (frage, netz) => new Promise((ja, nein) => { offen.set(++nr, [ja, nein]); arbeiter.postMessage({ nr, l, frage, netz }); });

  // ---------- Karten ----------
  function karte(titel, text, cls) { const k = el('div', 'sie' + (cls ? ' ' + cls : '')); if (titel) k.append(el('h2', '', titel)); if (text) k.append(el('p', '', text)); return k; }
  function dazu(k) { $('verlauf').append(k); k.scrollIntoView({ block: k.offsetHeight > $('verlauf').clientHeight ? 'start' : 'nearest', behavior: 'smooth' }); return k; }
  function knopf(txt, v, fn) { const b = el('button', v ? 'v' : '', txt); b.type = 'button'; b.onclick = fn; return b; }
  // Knöpfe, die in Lumen eine Seite öffnen: Hier sagen sie, was geschähe
  function reihe(k, ...namen) {
    const r = el('div', 'reihe'); let hinweis = null;
    namen.forEach(([txt, v]) => r.append(txt instanceof Node ? txt : knopf(txt, v, () => { if (!hinweis) { hinweis = el('p', 'q', W.spaeter); r.after(hinweis); } })));
    k.append(r); return k;
  }
  const anruf = (tel, rot) => { const a = el('a', 'k ' + (rot ? 'rot' : 'v'), fuell(W.knopf.anrufen, { tel })); a.href = 'tel:' + tel.replace(/\s/g, ''); return a; };
  const netz = q => { const a = el('a', 'k v', W.knopf.netz); a.href = WEB.de + encodeURIComponent(q); a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };

  function text(d, nah) {
    const k = karte(d.titel), lang = d.text.length > 520, p = el('p');
    // Kürzen nur am Satzende, damit nichts seinen Sinn verliert
    const satz = lang ? Math.max(...['. ', '.\n', '! ', '? '].map(z => d.text.lastIndexOf(z, 440))) : -1, kurz = satz > 120 ? d.text.slice(0, satz + 1) : d.text;
    p.textContent = kurz; k.append(p);
    if (kurz !== d.text) { const b = knopf(W.mehr, false, () => { p.textContent = d.text; b.remove(); }); b.className = 'text'; k.append(b); }
    k.append(el('div', 'q', W.quelle + ': ' + d.quelle));
    if (nah && nah.length) { const r = el('div', 'reihe'); nah.forEach(x => r.append(knopf(x.d.titel, false, () => { mimik(''); dazu(text(x.d)); }))); const h = el('div', 'ort', W.auch); h.style.marginTop = '10px'; k.append(h, r); }
    return k;
  }
  const weiter = (url, txt) => { const a = el('a', 'k', txt); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };
  const sperren = an => { laeuft = an; $('senden').disabled = an; };
  // Schaut in Wikipedia nach und zeigt das Ergebnis
  async function holen(q, a) {
    mimik('denkt'); const w = dazu(karte('', W.netz.schaut)), sprache = l;
    let e; try { e = (await frag(q, true)).a; } catch (f) { console.error(f); e = { art: 'zu' }; }
    if (sprache !== l) return; w.remove(); dazu(ausNetz(q, { ...e, worte: a.worte }));
  }
  // Keine klare Frage: Lumi zeigt, welche Wörter hinausgingen, und wartet auf ein Tippen
  function anbieten(k, q, a) {
    if (!a || a.art === 'nichts') return k;
    if (a.art !== 'nachschauen') return reihe(k, [netz(q)]);
    const p = el('p', 'frage', fuell(W.netz.frage, a)); k.append(p); const n = netz(q); n.classList.remove('v');
    const ja = knopf(W.netz.ja, true, async () => { if (laeuft) return; sperren(true); ja.disabled = true; await holen(q, a); sperren(false); ja.disabled = false; });
    return reihe(k, [ja], [n]);
  }
  function ausNetz(q, e) {
    if (e.art !== 'netz') { mimik('ernst'); return reihe(karte(...W.netz[e.art === 'zu' ? 'zuhier' : 'nichts']), [netz(q)]); }
    mimik('froh'); const k = karte('', '', 'netz'); k.append(el('div', 'ort', W.netz.aus), el('h2', '', e.titel), el('p', '', e.text)); if (e.stelle) k.append(el('p', 'stelle', e.stelle));
    if (e.hinweis) k.append(el('p', 'hinweis', W.netz.hinweis[e.hinweis]));
    k.append(el('div', 'q', fuell(W.netz.quelle, e))); if (e.gemerkt) k.append(el('div', 'q', W.netz.gemerkt));
    return reihe(k, [weiter(e.url, W.netz.ganz)], ...e.andere.map(x => [weiter(x.url, x.titel)]));
  }
  const zahl = v => (v == null ? '?' : v.toLocaleString(LOC[l], { maximumFractionDigits: 8 }));
  function befehl(b, wert) {
    const jetzt = new Date(), v = { ...b, jetzt: jetzt.toLocaleTimeString(LOC[l], { hour: '2-digit', minute: '2-digit' }), heute: jetzt.toLocaleDateString(LOC[l], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), aus: String(b.ausdruck || '').replace(/\*/g, '×').replace(/\//g, '÷').replace(/% ×/, '% ×'), wert: zahl(wert), min: zahl(b.min) };
    const wann = b.datum || b.zeit ? [b.datum && new Date(b.datum + 'T12:00').toLocaleDateString(LOC[l], { weekday: 'long', day: 'numeric', month: 'long' }), b.art !== 'wecker' && b.zeit].filter(Boolean).join(', ') : '';
    const k = karte(fuell(W.b[b.art === 'aufgabe' && b.termin ? 'termin' : b.art] || W.b.oeffnen, v), wann);
    if (!['uhrzeit', 'datum', 'rechnen'].includes(b.art)) k.append(el('div', 'q', W.befehl));
    return k;
  }

  function zeigen(q, a) {
    const k = krise(), W2 = W;
    switch (a.art) {
      case 'krise': mimik('ernst'); return reihe(karte(W2.krise[0], fuell(W2.krise[1], k) + '\n' + W2.krise[2], 'not'), [anruf(k.tel, true)], [W.knopf.stellen]);
      case 'schwer': mimik('ernst'); return reihe(karte(W.schwer[0], W.schwer[1], 'not'), [W.knopf.notfall, true], [W.knopf.person]);
      case 'gefallen': mimik('ernst'); return reihe(karte(...W.gefallen), [W.knopf.person, true], [W.knopf.beichte], [W.knopf.tagebuch]);
      case 'sorge': mimik('ernst'); return reihe(karte(W.sorge[0], fuell(W.sorge[1], k)), [anruf(k.tel)], [W.knopf.person], [W.knopf.stellen]);
      case 'mensch': mimik('ernst'); return reihe(karte(...W.mensch), [W.knopf.stellen, true], [W.knopf.person]);
      case 'plaudern': mimik('froh'); return a.was === 'witz' ? karte(...W.witz[witz++ % W.witz.length]) : karte(...W[a.was]);
      case 'befehl': mimik('froh'); return befehl(a.b, a.wert);
      case 'eigenes': { mimik('froh'); const c = karte(W.eigenes[0]), u = el('ul'); a.eigene.forEach(e => { const li = el('li'); li.append(el('b', '', e.titel), el('span', 'ort', LUMI_BEISPIELE[l].bereich[e.b] + ' · ' + e.sub)); u.append(li); }); c.append(u, el('div', 'q', W.beispiel)); return c; }
      case 'text': mimik(''); return text(a.treffer.d, a.nah);
      case 'seite': mimik(''); return reihe(karte(a.seite.name, W.seite[1]), [W.knopf.oeffnen, true]);
      case 'vielleicht': { mimik(''); const c = karte(...W.vielleicht), r = el('div', 'reihe'); a.treffer.forEach(x => r.append(knopf(x.d.titel, false, () => dazu(text(x.d))))); c.append(r); return a.angebot && a.angebot.art === 'nachschauen' ? anbieten(c, q, a.angebot) : reihe(c, [netz(q)]); }
      default: mimik('ernst'); return a.angebot && a.angebot.art === 'arzt' ? karte(...W.netz.arzt) : anbieten(karte(...W.nein), q, a.angebot);
    }
  }

  async function stellen(q) {
    q = q.trim(); if (!q || laeuft) return;
    laeuft = true; $('senden').disabled = true; $('frage').value = ''; dazu(el('div', 'ich', q)); mimik('denkt');
    const warte = dazu(karte('', W.denkt));
    try { await start; const { a } = await frag(q); warte.remove(); if (a.art === 'nein' && a.angebot && a.angebot.art === 'nachschauen' && a.angebot.direkt) await holen(q, a.angebot); else dazu(zeigen(q, a)); } catch (e) { console.error(e); warte.remove(); mimik('ernst'); dazu(karte('', W.fehler)); }
    laeuft = false; $('senden').disabled = false; if (matchMedia('(hover:hover)').matches) $('frage').focus();
  }

  function neu() {
    W = LUMI_WORTE[l]; document.documentElement.lang = l; $('sprache').value = l; $('unter').textContent = W.unter; $('fuss').textContent = W.versuch; $('frage').placeholder = W.platz; $('senden').textContent = W.senden; $('sprache').ariaLabel = W.sprache;
    $('verlauf').replaceChildren(); $('probier').replaceChildren(...W.probier.map(q => knopf(q, false, () => stellen(q)))); mimik('denkt');
    const w = karte('', W.laedt), s = el('div', 'stand'); s.append(el('i')); w.append(s); dazu(w); const fuer = l;
    start = frag().then(() => { if (fuer !== l) return; w.remove(); mimik(''); $('verlauf').prepend(karte(...W.start)); }, e => { console.error(e); mimik('ernst'); w.replaceChildren(el('p', '', W.fehler)); throw e; });
    start.catch(() => {});
  }
  $('form').onsubmit = e => { e.preventDefault(); stellen($('frage').value); };
  $('sprache').onchange = e => { l = e.target.value; neu(); };
  neu();
}
