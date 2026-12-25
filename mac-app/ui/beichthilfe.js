// Beichthilfe (25.12.2026): Vorbereitung nach der überlieferten Ordnung (fünf Stücke), Gewissenserforschung nach den Geboten, Ablauf im Beichtstuhl.
// Was in der Gewissenserforschung angetippt wird, bleibt nur im Arbeitsspeicher dieser Seite: nie speichern, abgleichen oder zählen.
(() => {
  const T = s => (window.t ? window.t(s) : s);
  const neu = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (tag === 'button') e.type = 'button'; if (text != null) e.textContent = text; return e; };
  const huelle = document.querySelector('.wrap.nur-glaube'), kasten = neu('div', 'bvor'), teile = [];
  const zeige = welche => teile.forEach((t, i) => { const an = i === welche; t.knopf.setAttribute('aria-expanded', String(an)); t.inhalt.hidden = !an; });
  const klapp = (titel, inhalt) => {
    const i = teile.length, knopf = neu('button', 'bgzeile', T(titel)); inhalt.classList.add('binhalt'); teile.push({ knopf, inhalt });
    knopf.onclick = () => zeige(inhalt.hidden ? i : -1); kasten.append(knopf, inhalt);
  };
  const punkte = p => { const ol = neu('ol'); for (const [h, t] of p) { const li = neu('li'); li.append(neu('b', '', T(h)), neu('span', '', T(t))); ol.append(li); } return ol; };

  klapp('So bereitest du dich vor', punkte([
    ['Gewissenserforschung', 'Bitte den Heiligen Geist um Licht. Geh die Zehn Gebote und die Gebote der Kirche durch: Was war seit deiner letzten Beichte?'],
    ['Reue', 'Bereue, dass du Gott beleidigt hast. Reue ist eine Sache des Willens, nicht des Gefühls.'],
    ['Guter Vorsatz', 'Nimm dir fest vor, die Sünde zu lassen und die nächste Gelegenheit dazu zu meiden.'],
    ['Bekenntnis', 'Bekenne dem Priester alle schweren Sünden, nach Art und Zahl. Auch lässliche Sünden zu beichten ist gut.'],
    ['Genugtuung', 'Verrichte die Busse, die der Priester dir aufgibt, möglichst bald und danke Gott.']]));

  // ---------- Gewissenserforschung: ein Gebot nach dem anderen ----------
  const GEBOTE = window.LUMEN_GEWISSEN, ENDE = GEBOTE.length, gewaehlt = new Set(), blatt = neu('div', 'bgew'); huelle.after(blatt);
  const zu = () => { gewaehlt.clear(); blatt.replaceChildren(); document.body.classList.remove('gewissen'); scrollTo(0, 0); };
  const frage = (text, k, danach) => {
    const b = neu('button', 'bfrage', T(text)), stand = () => b.setAttribute('aria-pressed', String(gewaehlt.has(k))); stand();
    b.onclick = () => { if (!gewaehlt.delete(k)) gewaehlt.add(k); danach ? danach() : stand(); }; return b;
  };
  const inhalt = i => {
    if (i < 0) return ['Gewissenserforschung', neu('p', 'bgsatz', T('Werde still und bitte den Heiligen Geist um Licht. Dann gehst du die Gebote durch, eines nach dem anderen.')),
      neu('p', 'bgsatz', T('Schreib auf einen Zettel, was du beichten möchtest. Du kannst es auch hier antippen: Lumen speichert nichts davon, und beim Schliessen ist alles weg.'))];
    const l = neu('div', 'bfragen');
    if (i < ENDE) { GEBOTE[i][2].forEach((t, j) => l.append(frage(t, i + '.' + j))); return [GEBOTE[i][0], neu('p', 'bgsatz', T(GEBOTE[i][1])), l, neu('p', 'bgzettel', T('Du musst nichts antippen. Ein Zettel genügt.'))]; }
    if (!gewaehlt.size) return ['Für deine Beichte', neu('p', 'bgsatz', T('Nimm deinen Zettel mit in den Beichtstuhl und vernichte ihn danach. Bei schweren Sünden nenne auch, wie oft es ungefähr war.'))];
    GEBOTE.forEach((g, a) => g[2].forEach((t, j) => { if (gewaehlt.has(a + '.' + j)) l.append(frage(t, a + '.' + j, () => schritt(ENDE))); }));
    return ['Für deine Beichte', neu('p', 'bgsatz', T('Bei schweren Sünden nenne auch, wie oft es ungefähr war. Bereue sie jetzt vor Gott und nimm dir vor, sie zu lassen.')), l,
      neu('p', 'bgzettel', T('Schreib es dir auf einen Zettel, dann bleibt das Handy draussen. Vernichte ihn nach der Beichte.'))];
  };
  function schritt(i) {
    const kopf = neu('div', 'skopf'), zurueck = neu('button', 'szur', '‹ ' + T(i < 0 ? 'Beichte' : 'Zurück')), balken = neu('div', 'sbal'), [titel, ...rest] = inhalt(i), h = neu('h2', '', T(titel));
    zurueck.onclick = () => (i < 0 ? zu() : schritt(i - 1));
    kopf.append(zurueck, neu('span', 'swo', i >= 0 && i < ENDE ? `${i + 1} / ${ENDE}` : '')); balken.append(...GEBOTE.map((_, j) => neu('i', j <= i ? 'an' : '')));
    const weiter = neu('button', 'sweiter', T(i < 0 ? 'Beginnen' : i < ENDE ? 'Weiter' : gewaehlt.size ? 'Schliessen und alles vergessen' : 'Schliessen'));
    weiter.onclick = () => (i < ENDE ? schritt(i + 1) : zu());
    blatt.replaceChildren(kopf, balken, h, ...rest, weiter); document.body.classList.add('gewissen'); scrollTo(0, 0);
    h.tabIndex = -1; h.focus({ preventScroll: true }); // Vorlesehilfe beginnt beim neuen Schritt
  }
  addEventListener('pagehide', zu); // auch «Zurück» zeigt danach nichts mehr davon
  const start = neu('button', 'bgzeile bgstart', T('Gewissenserforschung')); start.onclick = () => schritt(-1); kasten.append(start);

  klapp('Im Beichtstuhl', punkte([
    ['Beginn', 'Knie dich hin, mach das Kreuzzeichen und sag: «Segne mich, Vater, denn ich habe gesündigt. Meine letzte Beichte war vor …»'],
    ['Bekenntnis', 'Sag deine Sünden klar und einfach, ohne Entschuldigung. Weisst du nicht weiter, bitte den Priester um Hilfe.'],
    ['Schluss', '«Diese und alle Sünden meines Lebens tun mir von Herzen leid.»'],
    ['Rat und Busse', 'Hör zu, was der Priester dir rät und welche Busse er dir aufgibt.'],
    ['Lossprechung', 'Während er dich losspricht, bete still das Gebet der Reue.']]));
  // Psalm 50,3–5 kommt aus der Bibel der App, also in jeder Sprache aus der gewählten Ausgabe (bibel/21.json)
  const gebet = neu('div', 'bgebet'), psalm = neu('p'), L = window.LUMEN_LANG || 'de'; gebet.translate = false;
  gebet.append(psalm, neu('span', '', { de: 'Ps 50,3–5 (Allioli)', en: 'Ps 50:3–5 (Douay-Rheims)', fr: 'Ps 50, 3-5 (Crampon)', it: 'Sal 50,3-5 (Martini)' }[L]));
  fetch('bibel/21.json').then(r => r.json()).then(b => {
    const verse = b.find(k => k[0] === 50)[1].filter(v => v[0] >= 3 && v[0] <= 5).map(v => v[1]).join(' ').replace(/[()]/g, '').replace(/[;,]$/, '.');
    psalm.textContent = ({ en: ['“', '”'], fr: ['«\u00a0', '\u00a0»'] }[L] || ['«', '»']).join(verse[0].toUpperCase() + verse.slice(1));
  }).catch(() => {});
  klapp('Gebet der Reue', gebet);

  zeige(-1); document.getElementById('held').after(kasten);
  window.LUMEN_BEICHTHILFE = { kasten, zeige }; // das iPhone setzt den Kasten je nach Stand der Suche an eine andere Stelle
})();
