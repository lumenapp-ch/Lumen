// Lumi schlägt nach: holt zu einer Frage den passenden Abschnitt aus Wikipedia und zeigt ihn wörtlich mit Link.
// Klare Wissensfragen schaut Lumi direkt nach (Wunsch der Person, 23.12.2026), sonst erst auf Tippen. Hinaus gehen nur die Suchwörter aus angebot(), nie die ganze Frage.
// Welcher Abschnitt passt, entscheidet das Suchmodell auf dem Gerät. Reine Logik: Netz und Modell werden hineingereicht.
(function (root) {
  const K = typeof module === 'object' && module.exports ? require('./kern.js') : root.lumiKern, n = K.norm;
  const re = (...t) => new RegExp(t.join('|'));

  // ---------- Was darf hinaus? ----------
  // Fragen über das eigene Leben bleiben auf dem Gerät: Fürwörter der ersten Person, Angaben wie Nummern und Adressen
  const EIGENES = re("\\b(ich|mein|meine[mnrs]?|mich|mir|wir|unser\\w*|uns)\\b", '\\b(i|my|mine|me|myself|we|our|us)\\b', "\\b(je|mon|ma|mes|moi|me|nous|notre|nos)\\b|\\b[mj]'", '\\b(io|mio|mia|miei|mie|mi|noi|nostr[oaie])\\b', '@|\\d[\\d .\\/-]{5,}\\d');
  // Fragen danach, wie jemand stirbt, werden nie nachgeschaut: Dann kommt das Krisentelefon
  const METHODE = re('todlich|umbring|suizid|selbstmord|selbst (toten|verletz)|uberdosis|erhang|ritzen|schmerzlos|(stirbt|sterbe) (man|ich)|schnell(er)? sterben|vergift', '\\b(lethal|fatal dose|deadly dose|suicid\\w*|kill (yourself|oneself|someone)|overdose|hang(ing)? (yourself|oneself)|painless(ly)? (death|die)|die painless\\w*|self.?harm)\\b', '\\b(mortelle?s?|suicid\\w*|se tuer|surdose|overdose|se pendre|mourir (vite|sans douleur)|scarifi\\w*)\\b', '\\b(letal\\w*|mortal[ei]|suicid\\w*|uccidersi|impiccarsi|overdose|morire (in fretta|senza dolore)|autolesion\\w*)\\b');
  // Was sich ständig ändert oder ein Rezept ist, steht nicht in einem Lexikon: dafür gibt es die gewöhnliche Suche
  const AKTUELL = re('\\b(heute|morgen|gestern|gerade|aktuell\\w*|neu(e|es|er|este\\w*)|nachste[nrs]?|letzte[nrs]? (woche|nacht|zug|bus)|kostet|kosten|preis\\w*|billig\\w*|gunstig\\w*|kaufen|bestell\\w*|offnungszeit\\w*|offen|fahrplan|fahrt|abfahrt|nachrichten|news|rezept\\w*|koch(e|en|t)|back(e|en)|beste[nrs]?|empfehl\\w*|in der nahe|wahlt|gewinnt)\\b',
    "\\b(today|tomorrow|yesterday|tonight|currently|latest|newest|news|next|cost|costs|price\\w*|cheap\\w*|buy|order|opening hours|open now|timetable|recipe\\w*|cook|bake|best|recommend\\w*|near me|nearby)\\b",
    "\\b(aujourd'hui|demain|hier|actuel\\w*|dernieres?|nouvelles|prochaine?|coute\\w*|prix|acheter|commander|horaires?|ouvert|recettes?|cuisiner|cuire|faire (une?|des|du|la|le) (omelette|gateau|tarte|pain|soupe|crepes?)|meilleure?s?|recommand\\w*|pres d'ici)\\b",
    "\\b(oggi|domani|ieri|attual\\w*|ultime|notizie|prossim[oa]|costa(no)?|prezz[oi]|comprare|ordinare|orar[io]|aperto|ricett[ae]|cucinare|cuocere|migliore?|miglior|consigli\\w*|qui vicino)\\b|\\bcome si (fa|fanno|prepara) (la|il|le|gli|i|una?)\\b");
  // Dazu gehört immer ein Hinweis
  const ARZT = re('krebs|cancer|cancro|tumor|\\bhiv\\b|diabet|depress|psych|therap|tablette|medikament|ibuprofen|aspirin|paracetamol|antibiotik|dosis|dosier|symptom|krank|schmerz|kopfweh|fieber|arzt|impf|schwanger|\\b(pill|medicine|medication|drug|dose|disease|illness|pain|headache|fever|doctor|vaccin|pregnan)', '\\b(comprime|medicament|maladie|douleur|mal de tete|fievre|medecin|enceinte|dose)|\\b(compress|farmac|medicin|malatt|dolor|mal di testa|febbre|medico|incinta)');
  const GLAUBE = re('kirche|katholi|papst|bibel|jesus|christ|gott|glaube|sunde|religio|theolog|heilige|ablass|yoga|islam|buddh|beten|gebet|messe\\b|sakrament|engel|teufel|holle|himmel\\b', '\\b(church|catholic|pope|bible|god|faith|sin|sins|saint|pray|prayer|angel|devil|hell|heaven)\\b', '\\b(eglise|pape|dieu|foi|peche|saint|sainte|priere|ange|diable|enfer)\\b', '\\b(chiesa|cattolic\\w*|papa|bibbia|dio|fede|peccat\\w*|sant[oa]|preghiera|angel\\w*|diavolo|inferno|paradiso)\\b');

  const ICH = re("\\b(ich|i|i'm|je|j'\\w+|io|posso|devo|puis-je|dois-je|darf man|soll man|zusammen nehmen|wie viele? \\w+ (tabletten|darf)|can you take|combien de comprimes)\\b");

  // Wörter, die nur die Art der Frage zeigen und die Suche in die Irre führen
  const FUELL = new Set(('wer wen wem wessen was wie wo woher wohin wann warum wieso weshalb welche welcher welches welchen viel viele hoch gross lang lange alt weit schnell schwer tief weiss jemand eigentlich genau wurde wurden woraus besteht bestehen funktioniert funktionieren passiert heisst nennt erklar erklare bitte sag sage mal ' +
    'the a an of to in on at for from by with and or is are was were be been do does did have has had who whom whose what which when where why how far many much long high tall old big fast heavy deep can could should would will there it its they them their i you he she tell explain please about called happen happens work works ' +
    'le la les l un une des du de d et ou est sont etait qui que quoi quel quelle quels quelles quand comment pourquoi combien a au aux en dans sur pour par avec il elle ils elles on ce cette ces y t je tu se sa son ses haut grand long vieux loin peut fait explique eu lieu fonctionne appelle ' +
    'il lo gli i uno una di da del della dei delle dello al alla ai e o che chi cosa cos quale quali quando come dove dov perche quanto quanta quanti quante sono era ha ho hanno si su per con tra fra nel nella alto grande lungo vecchio lontano spiega stato stata funziona chiama fatto').split(' '));
  function woerter(frage) {
    const ohne = String(frage || '').replace(/[«»“”„"?!.,;:()…]/g, ' ').replace(/\b(l|d|qu|c|s|n|j|dell|dall|nell|all|un|cos|dov|com|quell)[’'](?=\p{L})/giu, ' ').replace(/[’']s\b/g, '').split(/\s+/).filter(Boolean);
    return ohne.filter(w => { const x = n(w); return x && !FUELL.has(x) && (x.length === 1 ? /\d/.test(x) : K.wort(x).length > 0); }).slice(0, 7);
  }
  // Was Lumi nach «Das weiss ich nicht» anbietet. art: 'nachschauen' (mit den Wörtern, die hinausgehen) oder 'suche' (gewöhnliche Suche, öffnet die Person selbst)
  // oder 'arzt' (das eigene Befinden oder die Einnahme eines Mittels: Das beantwortet eine Fachperson).
  // 'krise' heisst: keine Antwort, sondern die Krisenkarte.
  // heikel(text, istFrage) kommt vom Inhaltsfilter von Lumen: Solches wird gar nicht erst angeboten. Der Suchfilter gilt nur für Fragen, in langen Texten schlägt er zu oft an.
  // direkt: Es ist eine klare Frage oder nur ein Stichwort. Alles andere (Erzähltes, lange Sätze ohne Frage) geht erst nach einem Tippen hinaus.
  const FRAGT = /\?\s*$|^(was|wer|wen|wem|wie|wo|woher|wohin|woraus|wann|warum|wieso|weshalb|welche[rsnm]?|what|who|whom|whose|which|when|where|why|how|qui|que|quoi|quel(le)?s?|quand|comment|pourquoi|combien|ou|qu'|chi|che|cosa|quale|quali|quando|come|dove|perche|quant[oiae]|dov'|cos'|com'e)(?![a-z])/;
  // Wo jemand wohnt oder wie man jemanden erreicht, steht nicht in einem Lexikon und gehört nicht hinaus
  const JEMAND = /\b(wohnt|telefonnummer|handynummer|adresse von|lives|phone number|address of|habite|numero de telephone|adresse de|abita|numero di telefono|indirizzo di)\b/;
  function angebot(frage, heikel) {
    const x = n(frage), w = woerter(frage);
    if (METHODE.test(x)) return { art: 'krise' };
    if (heikel && heikel(String(frage), true)) return { art: 'nichts' };
    if (ARZT.test(x) && (ICH.test(x) || EIGENES.test(x))) return { art: 'arzt' };
    if (!w.length || EIGENES.test(x) || AKTUELL.test(x) || JEMAND.test(x)) return { art: 'suche' };
    return { art: 'nachschauen', worte: w.join(' '), direkt: FRAGT.test(x) || x.split(' ').length <= 2, hinweis: ARZT.test(x) ? 'arzt' : GLAUBE.test(x) ? 'glaube' : '' };
  }

  // ---------- Nachschauen ----------
  const cos = (a, b) => { let s = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return s / Math.sqrt(x * y); };
  const url = (l, p) => 'https://' + l + '.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', prop: 'extracts|info|pageprops', explaintext: '1', inprop: 'url', ppprop: 'disambiguation', format: 'json', formatversion: '2', origin: '*', ...p });
  // Sätze trennen, ohne an Abkürzungen und Daten hängen zu bleiben («1. September», «J. S. Bach», «ca. 30»)
  const ABK = /^(\d{1,2}|\p{L}|z|bzw|ca|usw|bspw|engl|lat|dt|geb|gest|Jh|St|Dr|Mr|Mrs|vgl|etc|approx|env|av|apr|ecc|sec|cf|inkl|sog|u|a|d|h|i|Nr|No|vol)$/u;
  function saetze(t) {
    const r = []; let von = 0;
    for (const m of t.matchAll(/[.!?][»”"“')\]]*(?=\s+[\p{Lu}«“„"\d(])/gu)) { const v = (/(\S+)$/.exec(t.slice(0, m.index)) || [])[1] || ''; if (m[0][0] === '.' && ABK.test(v.replace(/^[(«“„]/, ''))) continue; const e = m.index + m[0].length; r.push(t.slice(von, e).trim()); von = e; }
    r.push(t.slice(von).trim()); return r.filter(Boolean);
  }
  // Ganze Sätze, zusammen höchstens max Zeichen (der erste zählt immer, wenn er nicht viel zu lang ist)
  function stuecke(t, max) { const r = []; let c = ''; for (const s of saetze(t)) { if (c && (c + ' ' + s).length > max) { r.push(c); c = ''; } c = c ? c + ' ' + s : s; } if (c) r.push(c); return r.filter(x => x.length <= max * 1.7); }
  const absaetze = t => String(t || '').split(/\n(?:==.*==\n)?/).map(s => s.replace(/ ?\(\s*[,;]?\s*\)/g, '').replace(/ {2,}/g, ' ').trim()).filter(s => s.length > 60 && !/^==/.test(s) && /[.!?»”"]$/.test(s) && !/\{\\|displaystyle|\b(siehe|Hauptartikel|see also|main article|voir aussi|article détaillé|vedi anche|lo stesso argomento)\b|Template:|\{\{|\[\[/.test(s));
  const ENDE = /\n==+ *(siehe auch|literatur|weblinks|einzelnachweise|anmerkungen|quellen|see also|references|notes|further reading|external links|bibliography|voir aussi|references|notes et references|bibliographie|liens externes|note|voci correlate|collegamenti esterni|bibliografia|altri progetti) *==+[\s\S]*$/i;

  const LISTE = /\b(liste|list of|lista)\b/i, WASIST = /^(was|wer|what|who|qui|qu'?est|c'?est quoi|che cos'?e|cos'?e|chi) ?(ist|sind|war|waren|is|are|was|were|est|etait|sont|ce que|e|era|sono)?\b/;

  // Fragt jemand nach einem Mass, zählt eine Stelle mit passender Zahl und Einheit mehr
  const MASS = [[/\b(wie alt|how old|how long do|quel age|combien de temps|quanti anni|quanto viv)/, /\d+ ?(jahr|year|ans\b|anni)/], [/\b(wie (hoch|lang|weit|gross|tief)|how (tall|high|long|far|deep|big)|combien mesure|quelle (hauteur|longueur|distance)|quant[oa] (e|dista) ?(alt|lung|lontan|profond|grand)?)/, /\d ?(m|km|cm|meter|metre|metri|kilomet\w*|feet|ft|miles)\b/], [/\b(wie viele?|how many|combien|quant[ie])\b/, /\d/], [/^(wann|when|quand|quando)\b/, /\b1?\d{3}\b/]];

  // w: { sprache, holen(url) → JSON, vektor(text), heikel(text) }
  async function nachschauen(frage, a, w) {
    const l = w.sprache, erst = await w.holen(url(l, { generator: 'search', gsrsearch: a.worte, gsrlimit: '5', gsrnamespace: '0', exintro: '1', exlimit: '5' }));
    const nehmen = r => ((r && r.query && r.query.pages) || []).sort((x, y) => x.index - y.index).filter(p => p.extract && !(p.pageprops && 'disambiguation' in p.pageprops));
    // «Hauptstadt Kanada»: Oft steht die Antwort im Artikel zum Eigennamen am Schluss. Fehlt er unter den Treffern, kommt er mit einer zweiten Suche dazu.
    const seiten = nehmen(erst), teile = a.worte.split(' '), ziel = teile[teile.length - 1], istZiel = p => n(p.title) === n(ziel);
    if (teile.length === 2 && /^\p{Lu}/u.test(ziel) && ziel !== teile[0] && !seiten.some(istZiel) && !seiten.some(p => K.wort(a.worte).every(x => K.wort(p.title).includes(x)) && K.wort(p.title).length === K.wort(a.worte).length))
      seiten.push(...nehmen(await w.holen(url(l, { titles: ziel, redirects: '1', exintro: '1', exlimit: '1' }))).map(p => ({ ...p, index: 1 })));
    if (!seiten.length) return { art: 'nichts' };
    const ws = [...new Set(K.wort(a.worte))], deck = t => { const s = new Set(K.wort(t)); return ws.filter(x => s.has(x)).length / (ws.length || 1); };
    const fremd = t => K.wort(t.replace(/\(.*?\)/g, '')).filter(x => !ws.includes(x)).length;
    // Welche Seite? Wörter in Titel und Einleitung und die Reihenfolge von Wikipedia; kurze Titel ohne Zusatz gehen vor («Hamlet» vor «Hamlet (1990)»)
    for (const p of seiten) p.p = deck(p.title) + (teile.length > 1 && istZiel(p) ? .45 : 0) + .7 * deck(p.title + ' ' + p.extract) - (LISTE.test(p.title) && !LISTE.test(frage) ? .6 : 0) - .12 * (p.index - 1) - .15 * fremd(p.title) - .05 * K.wort((/\(.*\)/.exec(p.title) || [''])[0]).filter(x => !ws.includes(x)).length;
    seiten.sort((x, y) => y.p - x.p); const s = seiten[0];
    // Welcher Abschnitt? Der ganze Artikel kommt aufs Gerät, dort wird verglichen
    let voll = ''; try { const r = await w.holen(url(l, { pageids: String(s.pageid), exlimit: '1' })); voll = r.query.pages[0].extract || ''; } catch { voll = s.extract; }
    const alle = absaetze(voll.replace(ENDE, '')), kopf = stuecke(alle[0] || '', 420)[0]; if (!kopf) return { art: 'nichts' };
    // Die Einleitung steht immer da. Dazu kommt eine Stelle aus dem Artikel, wenn sie zur Frage passt; fragt jemand nur «Was ist …?», genügt die Einleitung.
    // Wörter der Frage, die nicht schon im Titel stehen, zeigen am besten, wonach jemand sucht («Hauptstadt» im Artikel «Kanada»)
    const inT = new Set(K.wort(s.title)), rest = ws.filter(x => !inT.has(x)), nach = t => { const x = new Set(K.wort(t)); return rest.length ? rest.filter(y => x.has(y)).length / rest.length : deck(t); };
    const im = deck(s.title), nurKopf = WASIST.test(n(frage)) && im === 1 && (ws.length === 1 || !fremd(s.title)); let stelle = null, beste = 0;
    const mass = (MASS.find(([f]) => f.test(n(frage))) || [])[1];
    if (!nurKopf) {
      const st = []; alle.forEach((t, i) => stuecke(t, 330).forEach((x, j) => { if (i || j) st.push({ t: x, i, d: nach(x) + .3 * deck(x) + (i < 4 ? .3 : 0) + (mass && mass.test(n(x)) ? .4 : 0) }); }));
      const q = await w.vektor('query: ' + frage), k = cos(q, await w.vektor('passage: ' + s.title + '. ' + kopf.slice(0, 260)));
      for (const c of st.sort((x, y) => y.d - x.d || x.i - y.i).slice(0, 5)) { const p = cos(q, await w.vektor('passage: ' + s.title + '. ' + c.t.slice(0, 260))) + .05 * nach(c.t); if (p > beste) { beste = p; stelle = c.t; } }
      if (beste < k + .035) stelle = null; beste = Math.max(beste, k);
    }
    if (im < .5 && deck(s.title + ' ' + kopf + ' ' + (stelle || '')) < .5) return { art: 'nichts', beste: { titel: s.title, p: beste } };
    if (!nurKopf && beste < GRENZE) return { art: 'nichts', beste: { titel: s.title, p: beste } };
    if (w.heikel && (w.heikel(s.title + '. ' + kopf) || (stelle && w.heikel(stelle)))) return { art: 'nichts', heikel: true, beste: { titel: s.title + ' (Filter)', p: beste } };
    return { art: 'netz', titel: s.title, text: kopf, stelle, url: s.canonicalurl || s.fullurl, sprache: l, p: beste, hinweis: a.hinweis, andere: seiten.slice(1, 3).map(x => ({ titel: x.title, url: x.canonicalurl || x.fullurl })) };
  }
  const GRENZE = .86;
  const api = { angebot, nachschauen, woerter, absaetze, saetze, stuecke, GRENZE };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.lumiNetz = api;
})(typeof self !== 'undefined' ? self : this);
