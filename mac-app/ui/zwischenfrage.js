// Zwischenfrage auf der Startseite (Mac, Windows, iPhone): «Wie gut hilft dir Lumen?», drei Monate später eine andere Frage.
// Wann sie kommt, entscheiden die Regeln oben (ohne Seite prüfbar: test/zwischenfrage-test.js). Den Stand legt die App nur auf diesem
// Gerät ab und sagt dazu, ob es gerade passt («ruhig»: heute und gestern kein Notfall, keine Sperre, kein Fall; nie bei Kindern).
// Gesendet wird erst mit «Einverstanden und senden», ohne Namen, über den Formular-Dienst der Rückmeldung.
// Wer bei «Wie gut hilft dir Lumen?» etwas schreibt, kann erlauben, dass die Worte auf der Website stehen. Das Häkchen ist nie vorgewählt
// und erscheint bei jeder Antwort, egal wie zufrieden jemand ist. Kein Wort vom App Store und keine Sterne (Apple 5.6.1).
(function () {
  'use strict';
  const TAG = 86400000, ERSTE = 14 * TAG, SPAETER = 14 * TAG, NAECHSTE = 91 * TAG;

  // ---------- Regeln ----------
  const neuerStand = jetzt => ({ seit: jetzt, naechste: jetzt + ERSTE, runde: 0, weg: 0, nie: false, tage: [] });
  function stand(s, jetzt) {
    if (!s || !(s.seit > 0) || s.seit > jetzt + TAG) return neuerStand(jetzt);
    // Verstellte Uhr: nie weiter weg als drei Monate
    return { ...s, naechste: Math.min(+s.naechste || 0, jetzt + NAECHSTE), runde: +s.runde || 0, weg: +s.weg || 0, nie: !!s.nie, tage: Array.isArray(s.tage) ? s.tage : [] };
  }
  const faellig = (s, jetzt) => !s.nie && jetzt >= s.naechste;
  const beantwortet = (s, jetzt, wunsch, build) => ({ ...s, naechste: jetzt + NAECHSTE, runde: s.runde + 1, weg: 0, tage: [], wunsch: wunsch || '', wunschBuild: wunsch ? build : 0 });
  // × heisst «später»: beim ersten Mal zwei Wochen, wer nochmals schliesst, hat drei Monate Ruhe
  const spaeter = (s, jetzt) => ({ ...s, naechste: jetzt + (s.weg ? NAECHSTE : SPAETER), weg: s.weg + 1, tage: [] });
  const nieMehr = s => ({ ...s, nie: true, tage: [] });
  // Steht die Karte drei Tage unbeachtet da, gilt das am vierten als «später»
  const gesehen = (s, tag) => (s.tage.includes(tag) ? s : { ...s, tage: [...s.tage, tag] });
  const unbeachtet = (s, tag) => s.tage.length >= 3 && !s.tage.includes(tag);
  // «Du hast es dir gewünscht»: ein Punkt der Neuigkeiten mit demselben Thema, in einer Version, die nach der Antwort kam
  function erfuellt(s, liste, build) {
    if (!s.wunsch) return null;
    for (const e of liste || []) if (e.build > (s.wunschBuild || 0) && e.build <= build) { const p = (e.punkte || []).find(x => x.wunsch === s.wunsch); if (p) return p; }
    return null;
  }
  const wunschWeg = s => ({ ...s, wunsch: '', wunschBuild: 0, tage: [] });

  const wort = v => v < 25 ? 'Kaum' : v < 50 ? 'Ein wenig' : v < 78 ? 'Gut' : 'Sehr gut';
  // [Thema fürs Update oder '', Antwort, Nachfrage]
  const HILFT = [['sperren', 'Weniger sperren', 'Wo sperrt Lumen zu viel?'], ['strenger', 'Strenger prüfen', 'Was hat Lumen übersehen?'], ['einfach', 'Einfacher bedienen', 'Was ist umständlich?'],
    ['tempo', 'Schneller laden', 'Wo musst du warten?'], ['', 'Neue Funktionen', 'Was fehlt dir?'], ['', 'Alles gut so', 'Was schätzt du am meisten?'], ['', 'Etwas anderes', 'Was würde dir helfen?', true]];
  const KURSE = [['kurs-bildschirm', 'Frei vom Bildschirm', 'Was erhoffst du dir davon?', false, 'wasser-steg-am-see'], ['kurs-koerper', 'Stark im Körper', 'Was erhoffst du dir davon?', false, 'wald-waldweg'],
    ['kurs-einsamkeit', 'Einsamkeit und Leere', 'Was erhoffst du dir davon?', false, 'winter-bank-am-verschneiten-see'], ['', 'Etwas anderes', 'Welchen Kurs wünschst du dir?', true]];
  const FRAGEN = ['Wie gut hilft dir Lumen?', 'Welchen Kurs sollen wir zuerst schreiben?'];
  const ERFUELLT = { sperren: 'Lumen sperrt weniger Harmloses', strenger: 'Lumen prüft genauer', einfach: 'Lumen ist einfacher geworden', tempo: 'Lumen ist schneller geworden',
    'kurs-bildschirm': 'Dein gewünschter Kurs ist da', 'kurs-koerper': 'Dein gewünschter Kurs ist da', 'kurs-einsamkeit': 'Dein gewünschter Kurs ist da' };
  // Nur eigene Worte über Lumen selbst (nicht zur Frage nach dem nächsten Kurs) kommen für die Website in Frage
  const worteDa = (runde, text) => runde % 2 === 0 && String(text || '').trim().length >= 3;
  // Die Mail an Lumen ist immer deutsch, egal in welcher Sprache die Karte steht
  function nachricht(runde, v, wahl, text, technik, website) {
    const worte = String(text || '').trim().slice(0, 2000);
    return [`Frage: ${FRAGEN[runde % 2]}`, ...(runde % 2 ? [] : [`Antwort: ${wort(v)} (${Math.round(v)} von 100)`]), `Auswahl: ${wahl[1]}`, `Nachfrage: ${wahl[2]}`, '', worte || '(nichts dazu geschrieben)', '', '---', technik, ...(website && worteDa(runde, worte) ? ['Auf der Website zeigen: ja, ohne Namen'] : [])].join('\n');
  }

  const Regeln = { TAG, ERSTE, SPAETER, NAECHSTE, stand, faellig, beantwortet, spaeter, nieMehr, gesehen, unbeachtet, erfuellt, wunschWeg, wort, worteDa, nachricht, HILFT, KURSE, ERFUELLT, WUENSCHE: Object.keys(ERFUELLT) };
  if (typeof module !== 'undefined' && module.exports) { module.exports = Regeln; return; }

  // ---------- Karte ----------
  const L = window.lumenStart, ort = document.getElementById('zf');
  if (!L || !L.zwischenfrage || !ort) return;
  const T = x => (window.t ? window.t(x) : x), cl = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = T(txt); return e; };
  const knopf = (cls, txt, fn) => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; };
  const bild = src => { const i = document.createElement('img'); i.alt = ''; i.src = 'bilder/' + src + '.jpg'; return i; };
  const tag = () => new Date().toLocaleDateString('sv-SE');
  let S = null, info = null, offen = false, angefasst = false;
  const merken = s => { S = s; return L.zwischenfrage('setzen', s); };
  const zeigen = an => { offen = an; ort.classList.toggle('hidden', !an); document.body.classList.toggle('mitfrage', an); if (!an) ort.replaceChildren(); };

  function karte() {
    const k = el('div', 'zfk'), f = el('div', 'zff'), i = el('div', 'zfi'), x = knopf('zfx', null, null);
    k.setAttribute('role', 'region'); i.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
    x.setAttribute('aria-label', T('Später')); x.title = T('Später');
    x.innerHTML = '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l16 16M20 4 4 20"/></svg></i>';
    k.append(f, x, i); ort.replaceChildren(k); zeigen(true);
    const licht = v => { const b = f.querySelectorAll('img'); if (b.length < 4) return; b[1].style.opacity = cl(v, 4, 42); b[2].style.opacity = cl(v, 36, 74); b[3].style.opacity = .6 * cl(v, 72, 100); };
    const berge = v => { if (f.children.length !== 4) f.replaceChildren(...['nacht', 'daemmerung', 'gold', 'tag'].map(n => bild('frage-berge-' + n))); licht(v); };
    const gehen = () => { k.classList.add('weg'); setTimeout(() => { if (ort.firstChild === k) zeigen(false); }, 460); };
    const seite = (klasse, name, ...teile) => { k.className = 'zfk ' + klasse; f.hidden = klasse.includes('ohnebild'); k.setAttribute('aria-label', T(name)); i.replaceChildren(...teile); };
    const fokus = () => i.focus({ preventScroll: true });
    return { k, f, i, x, licht, berge, gehen, seite, fokus };
  }

  function fragen() {
    const { f, i, x, licht, berge, gehen, seite, fokus } = karte(), kurs = S.runde % 2 === 1;
    let v = 12, bewegt = false, text = '', website = false;
    const nie = () => knopf('zft', 'Nicht mehr fragen', () => { merken(nieMehr(S)); gehen(); });
    x.onclick = () => { merken(spaeter(S, Date.now())); gehen(); };

    const eins = () => {
      berge(v);
      const r = el('input'); r.type = 'range'; r.min = 0; r.max = 100; r.value = v; r.setAttribute('aria-label', T(FRAGEN[0]));
      const mitte = el('b'), enden = el('div', 'zfe'); enden.setAttribute('aria-hidden', 'true'); enden.append(el('span', '', 'Kaum'), mitte, el('span', '', 'Sehr gut'));
      const los = knopf('zfh', 'Weiter', () => { zwei(); fokus(); }); los.disabled = !bewegt;
      const z = () => { r.style.setProperty('--v', v + '%'); r.setAttribute('aria-valuetext', T(wort(v))); licht(v); mitte.textContent = bewegt && v >= 25 && v < 78 ? T(wort(v)) : ''; };
      r.oninput = () => { v = +r.value; bewegt = angefasst = true; los.disabled = false; z(); };
      z();
      const b = el('div', 'zfb'); b.append(nie(), los);
      seite('', FRAGEN[0], el('h3', '', FRAGEN[0]), el('p', '', 'Deine Antwort zeigt uns, was wir verbessern sollen.'), r, enden, b);
    };
    const zwei = () => {
      const c = el('div', 'zfc'), b = el('div', 'zfb'); c.append(...HILFT.map(w => knopf('', w[1], () => { drei(w); fokus(); })));
      b.append(knopf('zft', 'Zurück', () => { eins(); fokus(); }));
      seite('klein', FRAGEN[0], el('h3', '', 'Was würde dir am meisten helfen?'), c, b);
    };
    const kurse = () => {
      const p = el('div', 'tf-zfp'), b = el('div', 'zfb');
      p.append(...KURSE.filter(w => w[4]).map(w => { const k = knopf('', null, () => { angefasst = true; drei(w); fokus(); }); k.append(bild(w[4] + '-klein'), el('span', '', w[1])); return k; }));
      const anders = KURSE[KURSE.length - 1]; b.append(nie(), knopf('zft', anders[1], () => { angefasst = true; drei(anders); fokus(); }));
      seite('ohnebild', FRAGEN[1], el('h3', '', FRAGEN[1]), p, b);
    };
    const drei = w => {
      if (kurs) { if (w[4]) f.replaceChildren(bild(w[4] + '-klein')); else berge(82); }
      const g = el('div', 'zfg'), h = el('h3'), l = el('label', '', w[2]), ta = el('textarea'), w3 = el('p', 'zfw'); w3.setAttribute('role', 'status'); w3.hidden = true;
      g.append(el('span', 'zfl', w[1]), knopf('zft', 'Ändern', () => { text = ta.value; (kurs ? kurse : zwei)(); fokus(); }));
      ta.id = 'zfText'; l.htmlFor = 'zfText'; h.append(l); ta.maxLength = 2000; ta.value = text;
      ta.placeholder = T(w[3] ? 'Beschreib es kurz in deinen Worten' : 'Ein Satz genügt (freiwillig)');
      // Erst wenn etwas dasteht, fragt die Karte, ob es auf die Website darf
      const z = el('label', 'zfz'), zk = el('input'), zt = el('span'); zk.type = 'checkbox'; zk.checked = website; zk.onchange = () => { website = zk.checked; };
      zt.append(el('b', '', 'Lumen darf meine Worte ohne Namen auf der Website zeigen'), el('small', '', 'Freiwillig und ab 18. Wir kürzen höchstens und übersetzen für die anderen Sprachen. Eine Mail an kontakt.lumen@icloud.com genügt, und wir nehmen deine Worte wieder weg.')); z.append(zk, zt);
      const s = knopf('zfh zfs', 'Einverstanden und senden', async () => {
        s.disabled = true; s.textContent = T('Wird gesendet …'); w3.hidden = true; text = ta.value;
        const ok = await senden(nachricht(S.runde, v, w, text, info.technik, website)).catch(() => false);
        if (ok) { merken(beantwortet(S, Date.now(), w[0], info.build)); return danke(w); }
        s.textContent = T('Einverstanden und senden'); s.disabled = false; w3.textContent = T('Das Senden hat nicht geklappt. Prüf deine Internetverbindung und versuch es nochmals.'); w3.hidden = false;
      });
      // «Etwas anderes» sagt ohne Worte nichts aus: erst senden, wenn etwas dasteht
      const pruef = () => { s.disabled = !!w[3] && ta.value.trim().length < 3; z.hidden = !worteDa(S.runde, ta.value); }; ta.oninput = pruef; pruef();
      seite('klein', FRAGEN[S.runde % 2], g, h, ta, z, el('small', '', 'Geht ohne deinen Namen an Lumen, über den Formular-Dienst Web3Forms, der deine IP-Adresse sieht und mitschickt, und über Gmail. Die KI Claude von Anthropic hilft beim Sortieren. Dazu kommen Lumen-Version, Gerät und Sprache, aber nichts aus Tagebuch oder Verlauf.'), w3, s);
    };
    const danke = w => {
      const d = el('div'); d.setAttribute('role', 'status');
      d.append(el('h3', '', 'Danke für deine Rückmeldung.'), el('p', '', w[0] ? 'Wir lesen jede Antwort. Setzen wir deinen Wunsch um, siehst du es hier.' : 'Wir lesen jede Antwort.'));
      seite('', FRAGEN[S.runde % 2], d); x.onclick = gehen; fokus();
      if (f.children.length === 4) {
        const a = kurs ? 82 : v, t0 = performance.now(), lauf = n => { const p = Math.min(1, (n - t0) / 1600); licht(a + (100 - a) * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(lauf); };
        if (matchMedia('(prefers-reduced-motion:reduce)').matches) licht(100); else requestAnimationFrame(lauf);
      }
      setTimeout(gehen, 8000);
    };
    if (kurs) kurse(); else eins();
  }

  // Direkt aus dieser Seite an den Formular-Dienst, wie bei «Rückmeldung geben» (er nimmt nur Anfragen aus einer Seite an)
  async function senden(text) {
    const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: info.key, subject: 'Lumen: Zwischenfrage', from_name: 'Lumen', message: text, botcheck: '' }) });
    const j = await r.json().catch(() => ({})); return r.ok && j.success !== false;
  }

  function gewuenscht(p) {
    const { x, i, berge, gehen, seite } = karte(), zu = () => { merken(wunschWeg(S)); gehen(); };
    berge(82); x.onclick = zu; x.setAttribute('aria-label', T('Schliessen')); x.title = T('Schliessen');
    const t = el('p'); t.translate = false; t.textContent = p[(window.LUMEN_LANG || 'de').slice(0, 2)] || p.de;
    const b = el('div', 'zfb'); b.append(knopf('zfh', 'Schön, danke', zu));
    seite('', 'Du hast es dir gewünscht', el('div', 'zfl', 'Du hast es dir gewünscht'), el('h3', '', ERFUELLT[p.wunsch]), t, b);
  }

  // Nur eine Karte auf einmal: Ermutigung, Frage nach der Vertrauensperson und die ruhige Seite gehen vor
  const besetzt = () => ['erm', 'vpf', 'ganz'].some(id => { const e = document.getElementById(id); return e && !e.classList.contains('hidden'); });
  async function pruefen() {
    if (offen) { if (!angefasst && besetzt()) zeigen(false); return; }
    if (document.hidden) return;
    const r = await L.zwischenfrage('holen').catch(() => null); if (!r || offen) return;
    info = r; const jetzt = Date.now(), alt = r.stand; S = stand(alt, jetzt);
    if (!alt || alt.seit !== S.seit) return merken(S);
    if (!r.ruhig || besetzt()) return;
    const p = erfuellt(S, r.wuensche, r.build), zeigt = p || faellig(S, jetzt); if (!zeigt) return;
    if (unbeachtet(S, tag())) return merken(p ? wunschWeg(S) : spaeter(S, jetzt));
    const g = gesehen(S, tag()); if (g !== S) merken(g);
    angefasst = false; if (p) gewuenscht(p); else fragen();
  }
  window.lumenZwischenfrage = pruefen;
  setTimeout(pruefen, 1200); // zuerst zeigen, was sonst auf die Startseite gehört
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(pruefen, 600); });
})();
