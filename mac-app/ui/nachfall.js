// Nach einem Fall: Am Abend richtet Lumen nur auf und fragt nichts. Am nächsten Morgen fragt es einmal, welche Säule man stärken möchte,
// und richtet die passende Hilfe gleich ein. Gebraucht im Tagebuch und im 90-Tage-Weg («Neu anfangen»).
// Alles bleibt im Tagebuch, die Vertrauensperson erfährt nichts davon.
(function () {
  'use strict';
  // Was gestern am ehesten gestimmt hat → Säule, Knopf für die Hilfe, Satz für den Plan (wenn, dann). «fern» nur mit Glauben, «warum» nur ohne.
  const FALL = {
    spaet: { satz: 'Es war spät, und das Handy lag neben mir', s: 'schutz', knopf: 'Schlafenszeit ab 22 Uhr einschalten', wenn: 'ich spät noch müde bin', dann: 'lege ich das Gerät weg und gehe schlafen' },
    offen: { satz: 'Ich bin beim Scrollen hängen geblieben', s: 'verzicht', knopf: 'Eine App zwei Wochen weglassen', wenn: 'ich ohne Ziel zu scrollen beginne', dann: 'lege ich das Handy in ein anderes Zimmer' },
    leer: { satz: 'Ich war müde, leer oder gelangweilt', s: 'gewohnheiten', knopf: 'Jeden Tag zehn Minuten hinausgehen', wenn: 'ich mich am Abend leer fühle', dann: 'gehe ich zehn Minuten hinaus' },
    allein: { satz: 'Ich war allein damit', s: 'gemeinschaft', knopf: 'Jemandem schreiben', wenn: 'ich am Abend allein bin', dann: 'rufe ich jemanden an' },
    fern: { satz: 'Ich habe nicht mehr gebetet', s: 'glaube', knopf: 'Jeden Morgen mit Gott beginnen', wenn: 'der Tag beginnt', dann: 'spreche ich zuerst einen Satz mit Gott' },
    warum: { satz: 'Ich wusste nicht mehr, wofür', s: 'warum', knopf: 'Mein Warum eine Woche lang zeigen', wenn: 'ich nicht mehr weiss, wofür', dann: 'lese ich mein Warum' }
  };
  const NAME = { schutz: 'Schutz', verzicht: 'Verzicht', gewohnheiten: 'Gewohnheiten', gemeinschaft: 'Gemeinschaft', glaube: 'Glaube', warum: 'Mein Warum' };
  const APPS = [['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['snapchat', 'Snapchat']];
  const auswahl = ausrichtung => Object.keys(FALL).filter(k => k !== (ausrichtung === 'ohne' ? 'fern' : 'warum'));
  // Eigener Grund: nur Wörter vergleichen, auf dem Gerät. Wer vom Sterben schreibt, bekommt sofort die Anlaufstellen.
  const NOT = [
    // Deutsch
    /nicht (mehr|länger) (weiter)?leben|nicht mehr (da|hier) sein|nicht mehr aufwachen|umbringen|umzubringen|umgebracht|bringe? mich( \S+)? um|suizid|selbstmord|selbst ?tötung|(mir|mich) (\S+ )?(etwas|was) an(tun|getan|zutun)|leben (zu )?(nehmen|genommen|beenden)|(will|möchte|wollte|würde)( \S+){0,3} sterben|(wäre|bin|sei)( \S+){0,3} tot\b|tot (zu )?(sein|wäre)|mich( selbst)? (zu )?(töten|verletz|geritzt|ritzen|schneiden)|selbst ?verletz/i,
    // Englisch
    /kill(ing)? myself|suicid|want(ed)? to die|wanna die|end(ing)? (my life|it all)|(hurt|harm|cut)(ing|ting)? myself|self[- ]?harm|(don'?t|not|no longer) want to (live|be alive|be here|wake up)|better off dead|wish i (was|were) dead/i,
    // Französisch
    /me tuer|mourir|en finir|me faire (du|de) mal|me suicid|plus (envie de )?vivre|m'ôter la vie|être mort|me couper|me scarifier/i,
    // Italienisch
    /uccider|ammazzar|morire|farla finita|farmi (del )?male|non (voglio|vorrei|ho voglia di)( \S+)? vivere|togli\S* la vita|essere mort|tagliarmi/i
  ];
  const WORT = {
    de: { allein: /allein|einsam|niemand|streit|gestritten|verlassen|heimweh|freund/i, offen: /insta|tiktok|snap|youtube|scroll|serie|film|werbung|social|video|bild/i, spaet: /spät|nacht|bett|handy|laptop|\bbad\b|schlafzimmer/i, leer: /müde|leer|langweil|stress|druck|arbeit|chef|schule|prüfung|ärger|wut|wütend|traurig|angst|frust|krank/i, tief: /gott|gebet|beten|messe|beicht|sinnlos|egal/i },
    en: { allein: /alone|lonely|nobody|argu|fight|homesick|friend/i, offen: /insta|tiktok|snap|youtube|scroll|series|film|movie|advert|social|video|picture/i, spaet: /late|night|\bbed|phone|laptop|bathroom/i, leer: /tired|empty|bored|stress|pressure|work|boss|school|exam|angry|anger|\bsad\b|afraid|anxi|frustrat|\bill\b|sick/i, tief: /\bgod\b|pray|\bmass\b|confess|pointless|meaningless/i },
    fr: { allein: /\bseule?\b|solitude|personne|disput|abandonn|\bami/i, offen: /insta|tiktok|snap|youtube|scroll|défil|série|film|pub\b|réseau|vidéo|image/i, spaet: /tard|nuit|\blit\b|téléphone|portable|salle de bains?|chambre/i, leer: /fatigu|vide|ennu|stress|pression|travail|chef|école|examen|colère|énerv|triste|peur|angoiss|frustr|malade/i, tief: /dieu|pri[eè]r|\bprié|messe|confess|absurde|aucun sens/i },
    it: { allein: /\bsol[oa]\b|solitudine|nessuno|litig|abbandon|\bamic/i, offen: /insta|tiktok|snap|youtube|scroll|scorr|serie|film|pubblicità|social|video|immagin/i, spaet: /tardi|notte|letto|telefono|cellulare|portatile|bagno|camera/i, leer: /stanc|vuot|noia|annoi|stress|pressione|lavoro|capo|scuola|esame|rabbia|arrabbi|triste|paura|ansia|frustr|malat/i, tief: /\bdio\b|preg|messa|confess|inutile|senza senso/i }
  };
  const inNot = txt => { const x = String(txt).replace(/[\u2018\u2019]/g, "'"); return NOT.some(r => r.test(x)); };
  function erraten(txt, sprache, ausrichtung) { const w = WORT[sprache] || WORT.de, k = Object.keys(w).find(x => w[x].test(txt)); return k === 'tief' ? (ausrichtung === 'ohne' ? 'warum' : 'fern') : k || ''; }
  // Reine Tage unter den letzten 30: nur, was im Tagebuch steht. Unter zehn wäre die Zahl kein Trost, dann null.
  function reineTage(days, letzte30) { const n = letzte30.filter(k => days[k] && days[k].rein === true).length; return n >= 10 ? n : null; }

  const t = s => window.t ? window.t(s) : s;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const knopf = (txt, cls, fn) => { const b = el('button', cls || '', txt); b.type = 'button'; b.onclick = fn; return b; };
  // Bild des Hauses neben dem Text, am Handy darüber; gibt den Platz für den Text zurück
  const mitBild = box => { const w = el('div', 'nf-mitbild'), b = el('div', 'nf-bild'), x = el('div'); b.setAttribute('aria-hidden', 'true'); b.style.backgroundImage = `url("bilder/haus-${window.lumenAusrichtung === 'ohne' ? 'ohne-' : ''}${window.LUMEN_LANG || 'de'}.jpg")`; w.append(b, x); box.append(w); return x; };
  const zeile = (gross, klein, fn, cls) => { const b = knopf('', 'nf-wahl' + (cls ? ' ' + cls : ''), fn); b.append(el('b', '', gross)); if (klein) b.append(el('span', '', klein)); return b; };
  // Eine Wortliste findet nie alles: Wo jemand selbst schreibt, steht der Weg zu den Anlaufstellen immer da
  const reden = () => zeile('Geht es dir sehr schlecht?', 'Hier findest du jemanden zum Reden.', () => window.lumen.ui('seite', 'anlaufstellen'));
  const helferCmd = (cmd, arg) => window.lumen.diary('helfer', { cmd, arg });
  const schreibKnopf = (name, saetze) => { // Nachricht vorbereiten, abschicken muss man sie selbst
    const w = el('div', 'nf-schreiben'), b = knopf(name ? t('{0} schreiben').replace('{0}', name) : 'Jemandem schreiben', 'sec', () => window.lumenHelferSchreiben(w, helferCmd, saetze.map(t)));
    if (name) b.translate = false; return [b, w];
  };

  // Am selben Abend: aufrichten, nichts fragen. o: { tage (Zahl oder null), name, fertig() }
  const abend = (box, o) => {
    box.textContent = ''; box.className = 'nachfall';
    const ohne = window.lumenAusrichtung === 'ohne';
    const x = mitBild(box);
    x.append(el('h3', '', 'Danke, dass du ehrlich bist.'), el('p', '', 'Das war schwer. Es ändert nichts daran, was du wert bist, und deine guten Tage bleiben.'));
    if (o.tage) { const z = el('p', 'nf-tage'); z.append(el('b', '', o.tage), ' ', el('span', '', 'reine Tage in den letzten 30')); x.append(z); }
    x.append(el('p', '', ohne ? 'Steh auf. Heute musst du nichts mehr klären.' : 'Steh auf. Gott ist schon da. Heute musst du nichts mehr klären.'));
    if (!ohne) x.append(el('p', 'nf-gebet', 'Herr, ich komme wieder zu dir.'));
    const [s, feld] = schreibKnopf(o.name, ['Ich bin heute gefallen. Können wir morgen kurz reden?', 'Heute war es schwer. Ich will ehrlich zu dir sein.', ohne ? 'Bitte frag mich morgen, wie es mir geht.' : 'Bitte bete für mich.']);
    const r = el('div', 'nf-reihe'); r.append(knopf('Gute Nacht', 'nf-haupt', () => { box.textContent = ''; box.append(el('p', 'nf-gut', 'Gute Nacht. Morgen gehst du weiter.')); if (o.fertig) o.fertig(); }), s); x.append(r); box.append(feld);
  };

  // Am Morgen danach. o: { warum (Text), name, spaeter (schon einmal verschoben), sende(arg), fertig() }
  // sende({ spaeter } oder { vor, grund, plan, hilfe }) speichert und antwortet { hilfe: eingerichtet?, schon: wie oft schon }
  const morgen = (box, o) => {
    const art = window.lumenAusrichtung, wahl = auswahl(art); let grund = '';
    const seite = (...l) => { const war = box.contains(document.activeElement); box.textContent = ''; box.className = 'nachfall'; box.append(...l); if (war) { const h = box.querySelector('h3'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); if (h.getBoundingClientRect().top < 90) h.scrollIntoView({ block: 'center' }); } } };
    const reihe = (...l) => { const r = el('div', 'nf-reihe'); r.append(...l); return r; };
    const schluss = (h, p) => { seite(el('h3', '', h), el('p', '', p), reihe(knopf('In den Tag gehen', 'nf-haupt', () => o.fertig()))); };
    const spaeter = async () => { await o.sende({ spaeter: true }); schluss('Ist gut.', 'Geh in deinen Tag. Die Frage wartet heute in deinem Tagebuch, und Lumen erinnert dich nicht noch einmal daran.'); };
    const beginn = () => {
      seite(); mitBild(box).append(el('h3', '', 'Dein Haus steht noch.'), el('p', '', 'Gestern war schwer. Heute ist ein neuer Tag. Magst du kurz schauen, was dir das nächste Mal hilft? Es dauert keine Minute.'),
        reihe(knopf('Ja, kurz schauen', 'nf-haupt', frage), knopf('Später', 'sec', spaeter)));
    };
    function frage() {
      grund = '';
      const f = el('form', 'nf-eigen'), i = el('input'), w = knopf('Weiter', 'sec'); w.type = 'submit'; i.maxLength = 200; i.placeholder = 'Anderer Grund'; i.autocomplete = 'off'; i.setAttribute('aria-label', 'Anderer Grund');
      f.append(i, w); f.onsubmit = e => { e.preventDefault(); grund = i.value.trim(); if (grund) eigener(); };
      seite(el('h3', '', 'Welche Säule möchtest du stärken?'), el('p', '', 'Tippe an, was gestern am ehesten gestimmt hat.'), ...wahl.map(k => zeile(FALL[k].satz, NAME[FALL[k].s], () => hilfe(k))), f, reden(),
        reihe(knopf('Ich weiss es nicht', 'sec', async () => { await o.sende({ vor: 'egal' }); schluss('Das ist in Ordnung.', 'Du musst es nicht wissen. Steh auf und mach heute den nächsten kleinen Schritt.'); }), knopf('Später', 'sec', spaeter)));
    }
    function eigener() {
      if (inNot(grund)) return seite(el('h3', '', 'Bitte bleib damit nicht allein.'), el('p', '', 'Sprich jetzt mit einem Menschen. Bei den Anlaufstellen findest du Nummern, die Tag und Nacht da sind.'), reihe(knopf('Anlaufstellen öffnen', 'nf-haupt', () => window.lumen.ui('seite', 'anlaufstellen')), knopf('Zurück', 'sec', frage)));
      const v = erraten(grund, window.LUMEN_LANG || 'de', art), zitat = el('p', 'nf-plan', '«' + grund + '»'); zitat.translate = false;
      seite(el('h3', '', 'Danke für deine Ehrlichkeit.'), zitat, el('p', '', 'Was soll dir beim nächsten Mal helfen?'),
        ...wahl.slice().sort((a, b) => (b === v) - (a === v)).map(k => zeile(FALL[k].knopf, t(NAME[FALL[k].s]) + (k === v ? ', ' + t('unser Vorschlag') : ''), () => hilfe(k), k === v ? 'vor' : '')), reden(), reihe(knopf('Zurück', 'sec', frage)));
    }
    // Die Hilfe zeigen und auf Wunsch gleich einrichten
    function hilfe(k) {
      const f = FALL[k], kopf = el('h3', '', t('Dann stärken wir: {0}').replace('{0}', t(NAME[f.s]))), zurueck = knopf('Zurück', 'sec', grund ? eigener : frage);
      const los = (arg, da) => async () => {
        const plan = { wenn: t(f.wenn), dann: t(f.dann) }, r = (await o.sende({ vor: k, grund, plan, ...(arg ? { hilfe: arg() } : {}) })) || {};
        const l = [el('h3', '', r.hilfe === false ? 'Dein Satz steht.' : 'Eingerichtet.')]; const x = da(r.hilfe !== false); if (x) l.push(el('p', '', x));
        l.push(el('h4', '', 'In deinem Plan steht jetzt'), el('p', 'nf-plan', t('Wenn {0}, dann {1}.').replace('{0}', plan.wenn).replace('{1}', plan.dann)));
        if (r.schon) l.push(el('p', '', 'Das kam schon einmal vor. Lies diesen Satz am besten jeden Abend kurz durch.'));
        if (k === 'allein') { const [b, feld] = schreibKnopf(o.name, ['Gestern war es schwer. Können wir kurz reden?', 'Magst du mich diese Woche einmal fragen, wie es mir geht?', art === 'ohne' ? 'Hast du diese Woche Zeit für einen Kaffee?' : 'Bitte bete für mich.']); l[0].textContent = 'Du bist nicht allein.'; l.push(b, feld); }
        if (k === 'fern' && (!art || art === 'katholisch')) l.push(knopf('Beichte in der Nähe finden', 'sec', () => window.lumen.ui('seite', 'beichte')));
        seite(...l, reihe(knopf('In den Tag gehen', 'nf-haupt', () => o.fertig())));
      };
      const mitSatz = 'Dazu kommt ein kurzer Satz in deinen Plan für schwere Momente.', G = { leer: 'Zehn Minuten hinausgehen', fern: 'Morgengebet' }[k];
      if (k === 'spaet') return seite(kopf, el('p', '', 'Ab 22 Uhr öffnet Lumen dann nur noch Bibel, Tagebuch und Gebet. Du kannst es jederzeit unter «Mein Tagesablauf» ändern.'), el('p', '', mitSatz),
        reihe(knopf(f.knopf, 'nf-haupt', los(() => ({ art: 'schlaf' }), neu => neu ? 'Die Schlafenszeit gilt ab heute um 22 Uhr.' : 'Deine Schlafenszeit ist schon eingeschaltet.')), zurueck));
      if (k === 'offen') return seite(kopf, el('p', '', 'Was lässt du zwei Wochen lang weg? Lumen öffnet es so lange nicht mehr.'), el('p', '', mitSatz),
        ...APPS.map(([id, n]) => { const b = zeile(n, '', los(() => ({ art: 'verzicht', k: id }), () => t('{0} bleibt zwei Wochen zu.').replace('{0}', n))); b.translate = false; return b; }), reihe(knopf('Nur den Satz in den Plan', 'sec', los(null, () => '')), zurueck));
      if (G) return seite(kopf, el('p', '', t('«{0}» steht dann jeden Tag bei deinen Gewohnheiten.').replace('{0}', t(G))), el('p', '', mitSatz),
        reihe(knopf(f.knopf, 'nf-haupt', los(() => ({ art: 'gewohnheit', k: t(G) }), neu => neu ? t('«{0}» steht jetzt bei deinen Gewohnheiten.').replace('{0}', t(G)) : 'Du übst schon genug Gewohnheiten ein. Der Satz genügt für den Anfang.')), zurueck));
      if (k === 'warum') {
        const ta = el('textarea'); ta.maxLength = 600; ta.rows = 3; ta.value = o.warum || ''; ta.placeholder = 'Zum Beispiel: Ich will für meine Familie wirklich da sein.'; ta.setAttribute('aria-label', 'Mein Warum');
        return seite(kopf, el('p', '', 'Wofür willst du frei werden? Dein Satz steht dann eine Woche lang auf deiner Startseite.'), ta, reihe(knopf(f.knopf, 'nf-haupt', () => { if (!ta.value.trim()) return ta.focus(); return los(() => ({ art: 'warum', k: ta.value.trim() }), () => 'Dein Warum steht jetzt eine Woche lang auf deiner Startseite.')(); }), zurueck));
      }
      return seite(kopf, el('p', '', 'Ein ehrlicher Satz an einen Menschen, dem du vertraust, nimmt dem Fall die Macht. Du siehst die Nachricht zuerst und schickst sie selbst ab.'), el('p', '', mitSatz), reihe(knopf('Weiter', 'nf-haupt', los(null, () => '')), zurueck));
    }
    if (o.spaeter) frage(); else beginn();
  };
  const lib = { FALL, NAME, auswahl, inNot, erraten, reineTage, abend, morgen };
  if (typeof window !== 'undefined') window.lumenNachFall = lib;
  if (typeof module !== 'undefined') module.exports = lib;
})();
