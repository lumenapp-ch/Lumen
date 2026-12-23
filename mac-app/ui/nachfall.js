// Nach einem Fall: am Abend zwei kleine Schritte, am nächsten Morgen einmal die Frage nach dem Vorher.
// Gebraucht im Tagebuch und im 90-Tage-Weg («Neu anfangen»). Alles bleibt im Tagebuch, die Vertrauensperson erfährt nichts davon.
(function () {
  // Feste Sätze: Auslöser → Wenn-Dann-Plan. «müde» und «allein» zusammen ergeben einen eigenen Satz.
  const VORHER = [['muede', 'Müde'], ['allein', 'Allein'], ['stress', 'Gestresst'], ['langweilig', 'Gelangweilt']];
  const SATZ = {
    muede: ['ich spät noch müde bin', 'lege ich das Gerät weg und gehe schlafen'],
    allein: ['ich am Abend allein bin', 'gehe ich zu den anderen oder rufe jemanden an'],
    beides: ['ich spät noch müde und allein bin', 'lade ich das Gerät im Flur und gehe ins Bett'],
    stress: ['ich gestresst bin', 'gehe ich zehn Minuten nach draussen, bevor ich ein Gerät nehme'],
    langweilig: ['mir langweilig ist', 'stehe ich auf und tue etwas mit den Händen']
  };
  function plaeneFuer(vor) {
    const hat = k => vor.includes(k), out = [];
    if (hat('muede') && hat('allein')) out.push(SATZ.beides); else { if (hat('muede')) out.push(SATZ.muede); if (hat('allein')) out.push(SATZ.allein); }
    if (hat('stress')) out.push(SATZ.stress);
    if (hat('langweilig')) out.push(SATZ.langweilig);
    return out.map(([wenn, dann]) => ({ wenn, dann }));
  }
  // Reine Tage unter den letzten 30: nur, was im Tagebuch steht. Unter zehn wäre die Zahl kein Trost, dann null.
  function reineTage(days, letzte30) { const n = letzte30.filter(k => days[k] && days[k].rein === true).length; return n >= 10 ? n : null; }

  const t = s => window.t ? window.t(s) : s;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const knopf = (txt, cls, fn) => { const b = el('button', cls || '', txt); b.type = 'button'; b.onclick = fn; return b; };
  const haken = (txt, an, fn) => {
    const b = knopf('', 'nf-haken' + (an ? ' on' : '')); const i = el('i'); i.setAttribute('aria-hidden', 'true'); b.append(i, el('span', '', txt));
    b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', String(!!an));
    b.onclick = () => { const x = b.classList.toggle('on'); b.setAttribute('aria-checked', String(x)); fn(x); }; return b;
  };

  // Am selben Abend. o: { tage (Zahl oder null), name, helfer(cmd, arg), fertig() }
  const abend = (box, o) => {
    box.textContent = ''; box.className = 'nachfall';
    const zahl = el('div', 'nf-zahl');
    if (o.tage) zahl.append(el('b', '', o.tage), el('span', '', 'reine Tage in den letzten 30'), el('small', '', 'Sie bleiben. Ein Fall löscht sie nicht.'));
    else zahl.append(el('b', 'nf-wort', 'Ein neuer Anfang'), el('small', '', 'Du hast es ehrlich aufgeschrieben. Das ist der erste Schritt.'));
    const schreiben = el('div', 'nf-schreiben');
    const liste = el('div', 'nf-teil');
    liste.append(el('h4', '', 'Heute Abend genügt das'), haken('Gerät weglegen, Raum wechseln', false, () => {}),
      haken(o.name ? `${o.name} ein ehrliches Wort schreiben` : 'Jemandem, dem du vertraust, ein ehrliches Wort schreiben', false, an => {
        if (an && o.helfer && window.lumenHelferSchreiben) window.lumenHelferSchreiben(schreiben, o.helfer, ['Ich bin heute gefallen. Können wir morgen kurz reden?', 'Heute war es schwer. Ich will ehrlich zu dir sein.', window.lumenAusrichtung === 'ohne' ? 'Bitte frag mich morgen, wie es mir geht.' : 'Bitte bete für mich.'].map(t));
        else schreiben.textContent = '';
      }), schreiben);
    const morgen = el('div', 'nf-teil');
    morgen.append(el('h4', '', 'Morgen, mit klarem Kopf'), el('p', '', 'Lumen fragt dann, was vorher war, und macht daraus einen Satz für deinen Plan.'));
    box.append(zahl, liste, morgen, knopf('Gute Nacht', 'nf-haupt', () => { box.textContent = ''; box.append(el('p', 'nf-gut', 'Gute Nacht. Morgen gehst du weiter.')); if (o.fertig) o.fertig(); }));
  };

  // Am Morgen danach. sende({ vor, plaene }) speichert; fertig(uebernommen) danach
  const morgen = (box, sende, fertig) => {
    box.textContent = ''; box.className = 'nachfall';
    const vor = new Set(), vorschlag = el('div', 'nf-teil hidden');
    const frage = el('div', 'nf-teil'); frage.append(el('h4', '', 'Was war gestern vorher?'));
    const uebersetzt = () => plaeneFuer([...vor]).map(p => ({ wenn: t(p.wenn), dann: t(p.dann) }));
    const ja = knopf('In meinen Plan übernehmen', 'nf-haupt', () => zu(uebersetzt())); ja.disabled = true;
    const zu = async plaene => { if (await sende({ vor: [...vor], plaene })) fertig(plaene.length > 0); };
    const zeigen = () => {
      const l = uebersetzt(); vorschlag.classList.toggle('hidden', !l.length); ja.disabled = !l.length;
      vorschlag.replaceChildren(el('h4', '', 'Vorschlag für deinen Plan'), ...l.map(p => el('p', 'nf-plan', t('Wenn {0}, dann {1}.').replace('{0}', p.wenn).replace('{1}', p.dann))));
    };
    for (const [k, n] of VORHER) frage.append(haken(n, false, an => { if (an) vor.add(k); else vor.delete(k); zeigen(); }));
    const r = el('div', 'nf-reihe'); r.append(ja, knopf('Heute nicht', 'sec', () => zu([])));
    box.append(frage, vorschlag, r);
  };
  const lib = { plaeneFuer, reineTage, abend, morgen, VORHER, SATZ };
  if (typeof window !== 'undefined') window.lumenNachFall = lib;
  if (typeof module !== 'undefined') module.exports = lib;
})();
