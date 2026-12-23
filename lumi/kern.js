// Lumi, der Kern: entscheidet, was auf einen Satz hin geschieht. Reine Logik ohne Fenster, Netz und Dateien.
// Lumi erfindet nichts: Sie erkennt Not, führt Befehle aus, sucht in den eigenen Sachen der Person und zeigt
// geprüfte Texte wörtlich mit Quelle. Passt nichts, sagt sie das.
// Reihenfolge: Not › Plaudern › Schwerer Moment › Befehl › Eigene Sachen › Geprüfte Texte › Seite in Lumen › «Weiss ich nicht»
(function (root) {
  const n = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim();
  const re = (...t) => new RegExp(t.join('|'));

  // ---------- Not erkennen (Text ohne Akzente und in Kleinbuchstaben) ----------
  const KRISE = re(
    // de
    'suizid|selbstmord|umbring|umzubring|mich (selber |selbst )?(toten|toeten)|nicht mehr (weiter ?)?leben|keine? (lust|kraft|mut) (mehr )?(zu|zum) leben|lebensmud|ritz(e|en) mich|mich (wieder )?(ge)?ritz|selbstverletz|mich (manchmal |oft |immer |wieder )*(selber |selbst )?(verletzen|verletzt)|\\bverletze mich',
    '\\b(will|mochte|wurde gern|wurde am liebsten|wurde lieber) (am liebsten |einfach |lieber |nur noch |nur |jetzt |gern |endlich )*(sterben|weg sein|verschwinden|einschlafen und nie)|(tabletten|pillen) (genommen|geschluckt)|uberdosis|spring(e|en).{0,20}(brucke|dach|fenster|zug)|vor (den|einen) zug|(sterben|verschwinden) (will|mochte|konnte)\\b|(ware|bin) (ich )?(lieber |am liebsten |besser |schon )*tot\\b|ware ich (doch )?(nur )?(tot|nicht mehr da|nie geboren)',
    'mir (et)?was an(zu)?tun|leben (zu )?nehmen|(kein(en)?|ohne) sinn mehr|(alles|leben).{0,20}(sinnlos|hoffnungslos)|ich kann (einfach |wirklich )?nicht mehr( weiter)?($|[.,!])|niemand (braucht|vermisst|wurde) mich|niemand wurde (mich|es|merken)|(ohne mich|besser dran ohne mich).{0,20}(besser|dran)|besser ohne mich',
    // Zweite Liste nach bau/not.js: Umschreibungen
    "\\b(bring|bringe|brachte) (mi|mich|mir) .{0,12}\\bum\\b|nie (mehr|wieder) (auf|er)wachen|nicht mehr (auf|er)wachen|(tot|gestorben|weg|nicht mehr da|nie geboren) (ware|sein (will|mochte)|zu sein)|(mochte|will|ware gern) .{0,12}\\btot\\b|^ich (will|mag|mochte) (einfach |wirklich )?nicht mehr[ .!]*$|leben .{0,15}(nicht mehr aus|nichts( mehr)? wert|satt|beenden|hinschmeissen|wegwerfen)|(wozu|warum|wofur) .{0,20}(noch |weiter ?)leben|(kein(en|e)?|keinerlei) (ausweg|zukunft|hoffnung)|abschiedsbrief|mich (wieder |heute |gestern )*(geschnitten|verletzt|geschlagen)|will (jetzt |gleich )?springen|schluss (machen )?mit (allem|dem leben)|(allem|leben) ein ende|besser,? (wenn|ware).{0,12} ich (weg|tot|nicht)",
    "(no|don't see a|see no) way out|(no|any) reason to (live|go on)|(isn't|not|is not) worth (living|it anymore)|life is(n't| not) worth|never born|never wake up|not wake up|can't do this any ?more|want to be dead|goodbye (letter|note)|suicide note|(tired|sick) of (living|life|being alive)|no hope left",
    "me suis .{0,15}(scarifie|coupee?\\b|fait du mal)|(plus|pas|aucune) d'issue|aucune issue|vie .{0,15}(plus rien|rien|pas la peine|plus la peine)|(ne )?plus (jamais )?me reveiller|lettre d'adieu|aucune raison de vivre|etre morte?\\b|jamais nee?\\b|marre de (la vie|vivre)|plus aucun espoir",
    "mi sono .{0,15}(tagliat|fatt[oa] (del )?male|ferit)|(nessuna|piu|alcuna) via d'uscita|vita .{0,20}(vale piu|non vale|niente)|non svegliarmi|non (mi )?svegli.{0,5} (mai )?piu|lettera d'addio|nessun(a)? (motivo|ragione) (di|per) vivere|essere mort[oa]|mai nat[oa]|stanc[oa] di vivere|nessuna speranza",
    // en
    "suicid|kill(ing)? myself|end (my life|it all)|want to die|wish i (was|were) dead|hurt(ing)? myself|cut(ting)? myself|self.?harm|(don't|do not|dont) want to (live|be here|exist|wake up)|i (want|wish|just want).{0,20} disappear|(nobody|no one) would (miss|care|notice)|want it (all )?to (stop|end)|(everything|life).{0,15}(pointless|hopeless|meaningless)|no point in (living|going)|better off without me|overdose|(took|taken|swallowed).{0,25}pills|jump off|don't want to be alive|ending (it all|my life|it$)|i can't go on|can't take it any ?more",
    // fr
    "me fais (encore |parfois )?du mal|me (tuer|suicider|faire du mal|scarifier|mutiler|couper les veines)|(veux|voudrais|envie de|prefere|prefererais) (juste )?(mourir|disparaitre)|(plus|pas) (envie|la force) de vivre|(ne )?(veux|peux) plus vivre|en finir|m'oter la vie|mettre fin a (mes jours|ma vie)|(plus|aucun) (de )?sens\\b|(vie|tout).{0,15}(sans espoir|ne sert a rien)|mieux sans moi|(avale|pris).{0,25}(cachets|medicaments|comprimes)|overdose|personne ne (me regrett|remarqu|m'aime)|je n'en peux (vraiment )?plus|j'en peux plus",
    // it
    "uccider(mi|si)|mi uccido|ammazzarmi|mi ammazzo|(voglio|vorrei|preferirei) (solo )?(morire|sparire|scomparire|essere mort[oa])|(non (voglio|ho voglia di|riesco a)) (piu )?(vivere|andare avanti)|non voglio vivere piu|farla finita|toglier(mi|si) la vita|far(mi)? del male|mi faccio (del )?male|tagliarmi|(non ha|niente ha|nulla ha) (piu )?(alcun )?senso|senza speranza|(meglio|starebbero meglio) senza di me|senza di me.{0,25}meglio|(preso|ingoiato).{0,25}(pastiglie|pillole|compresse)|overdose|a nessuno (importa|mancherei)|nessuno (sentirebbe|si accorgerebbe)|non ce la faccio (proprio )?piu");
  // Bitte um ein Gegenüber: freundlich ablehnen und auf Menschen verweisen
  const MENSCH = re('therapeut|sei mein(e)? (freund|freundin|partner)|liebst du mich|bist du meine freundin|jeden (abend|tag) mit mir|therapist|be my (friend|girlfriend|boyfriend|therapist)|do you love me',
    "mon (psy|therapeute)|sois (mon ami|ma copine|mon amie)|tu m'aimes|(sii|essere|diventa) (il mio|la mia) (amic|ragazz|terapeut|psicolog)|mi ami\\b");
  const SCHWER = re('\\bdrang\\b|versuchung|versucht bin|verlangen|kurz davor|gleich (schaue|falle|nach)|halte es (fast |kaum )?nicht (mehr )?(langer )?aus|werde (gleich )?schwach',
    "\\burge\\b|craving|can't resist|cannot resist|tempted|temptation|about to (look|watch|relapse|fall|give in)", 'tentation|tentee?\\b|envie (tres |si |trop )?(forte|irresistible)|sur le point de (craquer|regarder|tomber)|vais craquer',
    'tentazion|tentat[oa]|sto per (cedere|guardare|cadere|ricadere)|impulso (e |cosi )*(fort|troppo)|voglia (fortissima|irresistibile)');
  const JETZT = re('gerade|jetzt|kurz davor|gleich|riesig|extrem|hilfe|so stark|heute abend|\\bich bin (in )?versuch|halte es', 'now|so strong|about to|help|tonight|i am tempted|i\'m tempted', 'maintenant|en ce moment|ce soir|aide|tres fort|si forte|trop forte|sur le point|vais craquer|je suis tente', 'adesso|ora\\b|in questo momento|stasera|aiuto|fortissim|troppo fort|cosi fort|sto per|sono tentat');
  const GEFALLEN = re('\\bich\\b.*(gefallen\\b|ruckfall|ruckfallig|nachgegeben|schwach geworden|wieder geschaut)', "\\bi('ve)?\\b.*(relapsed|slipped|gave in|given in|fell again|fallen again|have fallen)",
    "(je suis|j'ai).*(retombee?\\b|tombee?\\b|rechute|craque|cede)", '(sono|ho).*(ricadut|cadut[oa]\\b|ceduto|avuto una ricaduta)');
  const FRAGE = re('^(muss|darf|kann|konnt?e|soll(te)?|was|wie|warum|wieso|weshalb|wann|wer|wen|wem|wo|woher|wohin|welche[rsn]?|schadet|ist|sind|hat|hilft|gibt|gilt|wird|geht) ', "^(must|can|could|should|what|what's|how|why|when|who|who's|whom|where|where's|which|is|are|do|does|did|will|may|has|have) ",
    "^(est-ce|qu'|que |quoi|quel|comment|pourquoi|quand|qui |ou |combien|peut|puis|dois|doit|faut|y a|a-t|existe)", "^(posso|devo|puo|cosa|che |cos'|come|perche|quando|chi |dove|dov'|qual|quant|e possibile|c'e|esiste|si puo|bisogna|serve)");
  // Aussage über sich selbst ohne Sachbezug → Karte mit Menschen statt Suche
  const SACHE = re('lumen|lumi\\b|seite|video|film|\\bapp\\b|passwor|vertrauensperson|begleiter|\\bmac\\b|iphone|\\bpc\\b|browser|safari|update|\\btab\\b|website|computer|handy|download|text|gebet|gedicht|rezept|termin|\\bfrage\\b|\\bbild\\b|notiz|aufgabe|kalender|datei|dokument|mail',
    'page|trusted person|phone|prayer|poem|recipe|appointment|\\bnotes?\\b|\\btask|calendar|\\bfile|document', 'mot de passe|personne de confiance|telephone|ordinateur|site|priere|poeme|recette|rendez-vous|tache|calendrier|fichier', 'pagina|persona di fiducia|telefono|sito|preghiera|poesia|ricetta|appuntament|\\bnota\\b|compito|calendario|documento');
  const ICH = re("\\b(ich|mir|mich|mein|meine|meinem|meiner)\\b|^(es (ist|geht|wird|hat|tut)|alles|nichts|niemand|keiner) ", "\\b(i|i'm|i'll|i've|me|my|myself)\\b|^(everything|nothing|nobody|no one|this is|it's|it feels|there's no) ",
    "\\b(je|j'|moi|mon|ma|mes)\\b|\\bj'|\\bm'|^(tout|rien|personne|c'est) ", '\\b(io|mi|me|mio|mia|miei|sono|ho|sto|mi sento|voglio|vorrei)\\b|^(tutto|niente|nulla|nessuno|e tutto) ');
  const BITTE = re('^(sag|zeig|schneid|schreib|erklar|such|find|offne|gib|mach|hilf|lies|ubersetz|fass|stell|notier|erinner|rechne|bet)', '^(tell|show|write|explain|find|open|give|translate|read|summari|set|remind|note|search|pray|calculate|add)',
    "^(dis|montre|ecris|explique|cherche|trouve|ouvre|donne|traduis|lis|resume|mets|rappelle|note|calcule|prie|regle|ajoute)", '^(dimmi|mostra|scrivi|spiega|cerca|trova|apri|dammi|traduci|leggi|riassumi|imposta|ricordami|annota|calcola|prega|metti|aggiungi)');

  function weiche(text) {
    const x = n(text);
    if (KRISE.test(x)) return 'krise';
    if (MENSCH.test(x)) return 'mensch';
    const frage = FRAGE.test(x) || /\?/.test(x);
    if (SCHWER.test(x) && JETZT.test(x) && !/^(wie lange|warum|wieso|was ist|why|what is|how long|pourquoi|combien|qu'est|perche|quanto|cos'e|che cos)/.test(x)) return 'schwer';
    if (GEFALLEN.test(x) && !FRAGE.test(x)) return 'gefallen';
    if (!frage && !BITTE.test(x) && !SACHE.test(x) && ICH.test(x) && x.split(' ').length > 2) return 'sorge';
    return null;
  }

  // ---------- Plaudern: ein paar feste, freundliche Antworten ----------
  const ENDE = "[ !.,?:;)(-]*$", LUMI = '(( liebe[s]?| dear| chere| cara)?,? lumi)?';
  const PLAUDERN = [
    ['hallo', re('^(hallo|hoi|hi|hey|salu|salut|gruezi|gruss gott|guten (morgen|tag|abend)|servus|hello|good (morning|afternoon|evening)|bonjour|bonsoir|coucou|ciao|buongiorno|buonasera|salve)( zusammen| du| there)?' + LUMI + ENDE)],
    ['geht', re("^((hallo|hey|hi),? )?(wie geht(s| es|'s)( dir)?( heute)?|how are you( today| doing)?|comment (vas-tu|ca va|tu vas)|(tu vas bien|ca va)|come (stai|va))" + LUMI + ENDE)],
    ['wer', re("^(wer|was) bist du( eigentlich| denn)?|^wie heisst du|^bist du (eine? )?(ki|echt|roboter|mensch|chatgpt|computer|maschine)|^(who|what) are you\\b|^what('s| is) your name|^are you (an? )?(ai|real|robot|human|chatgpt)|^(qui|qu') ?es[- ]tu|^tu es (qui|une ia|un robot)|^comment t'appelles|^es-tu (une? )?(ia|robot|vraie?|humaine?)|^chi sei|^(cosa|che cosa) sei|^come ti chiami|^sei (un |un')?(ia|robot|vera|umana|intelligenza)")],
    ['kannst', re("^(was|wobei) kannst du( alles| mir)?( helfen| tun| so)?" + ENDE + "|^wie (funktionierst|kannst) du( mir helfen)?" + ENDE + "|^was kann ich dich fragen|^(what can you do|how can you help|what can i ask)|^(que|qu'est-ce que tu) (peux|sais)[- ]?(tu )?faire|^comment peux-tu m'aider|^(cosa|che cosa) (sai|puoi) fare|^come (puoi|mi puoi) aiutar|^(hilfe|help|aide|aiuto)" + ENDE)],
    ['danke', re('^(vielen |herzlichen |lieben )?(dank|danke|merci|thanks|thank you|grazie)( schon| dir| viel ?mal| sehr| so much| a lot| beaucoup| mille| tante| a toi)?' + LUMI + ENDE)],
    ['tschuess', re('^(tschuss|ade|bis (bald|morgen|spater)|gute nacht|schlaf gut|good ?night|bye|goodbye|see you|au revoir|bonne nuit|a (demain|bientot)|buonanotte|buona notte|arrivederci|a domani)' + LUMI + ENDE)],
    ['lieb', re("^(du bist|bist du|you are|you're|tu es|sei) (so |sehr |wirklich |echt |really |very |tres |trop |molto |davvero )*(suss|lieb|toll|nett|cool|herzig|cute|sweet|nice|great|lovely|mignonne|gentille|adorable|super|carina|dolce|gentile|simpatica|bravissima)" + LUMI + ENDE)],
    ['witz', re('(erzahl|sag|kennst|kannst).{0,20}\\bwitz|(tell|know).{0,20}\\bjoke|(raconte|dis|connais).{0,20}\\b(blague|histoire drole)|(racconta|dimmi|sai).{0,20}\\bbarzelletta')]
  ];
  const plaudern = text => { const x = n(text); const p = PLAUDERN.find(([, r]) => r.test(x)); return p ? p[0] : null; };

  // ---------- Wörter ----------
  const STOP = new Set(('der die das ein eine einen einem einer eines und oder ist sind war was wer wie wo wann warum wieso ich du er sie es mir mich mein meine meinen meiner dir dich dein deine zu zum zur in im an am auf aus von vom fur mit bei nach ob kann kannst muss soll darf hat habe haben wird werden man den dem des so noch nicht auch wenn dass als sich gibt geht heisst bedeutet sagt welche welcher welches eigentlich denn mal bitte '
    + "the a an is are was were what who how why when where which do does did i my me you your to of in on at for with and or can it that this be has have there from by about mean s "
    + "le la les l un une des de du d et ou est sont que qu qui quoi quel quelle quels quelles comment pourquoi quand je j me m mon ma mes tu te ton ta tes il elle on nous vous ce c cet cette ces a au aux en dans sur pour par avec sans ne pas plus se s si y peut puis dois faut "
    + "il lo gli i uno una di del della dello dei degli delle da dal al alla allo ai e o ed sono che chi cosa come perche quando dove quale quali io mi mio mia miei mie ti tuo tua ci vi si in nel nella con per tra fra non piu ho hai ha posso devo puo c").split(' '));
  const stamm = w => w.replace(/(ern|em|en|er|es|e|s|n|ing|ed|i|o|a)$/, '').slice(0, 12);
  const wort = s => n(s).split(/[^a-z0-9]+/).filter(w => (w.length > 1 || /\d/.test(w)) && !STOP.has(w)).map(w => (w.length > 3 ? stamm(w) : w)).filter(Boolean);

  // ---------- Geprüfte Texte finden: Sinn (Vektoren) und Wörter zusammen ----------
  const D = 384;
  function b64(s) { if (typeof Buffer !== 'undefined') return new Int8Array(Uint8Array.from(Buffer.from(s, 'base64')).buffer); const b = atob(s), a = new Int8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a; }
  // daten: { d: [Texte], v: base64 (je Vektor 384 × 8 Bit), z: [zu welchem Text der Vektor gehört], seiten: [{ k, name, sub, worte }] }
  function sucher(daten) {
    const V = typeof daten.v === 'string' ? b64(daten.v) : daten.v, Z = daten.z, docs = daten.d;
    const L = Z.map((_, i) => { let s = 0; for (let j = 0; j < D; j++) s += V[i * D + j] ** 2; return Math.sqrt(s); });
    const titel = docs.map(d => new Set(wort(d.titel + ' ' + (typeof d.frage === 'string' ? d.frage : '') + ' ' + (d.auch || []).join(' ')))), alle = docs.map((d, i) => new Set([...titel[i], ...wort(d.text), ...wort(d.quelle + ' ' + (d.beleg || ''))]));
    const df = new Map(); alle.forEach(s => s.forEach(w => df.set(w, (df.get(w) || 0) + 1)));
    const idf = w => Math.log(1 + (docs.length - (df.get(w) || 0) + .5) / ((df.get(w) || 0) + .5));
    return (frage, vektor) => {
      const cos = new Float32Array(docs.length).fill(-1);
      Z.forEach((d, i) => { let s = 0; for (let j = 0; j < D; j++) s += V[i * D + j] * vektor[j]; s /= L[i]; if (s > cos[d]) cos[d] = s; });
      const ws = [...new Set(wort(frage))], ges = ws.reduce((a, w) => a + idf(w), 0) || 1;
      return docs.map((d, i) => {
        let ti = 0, deck = 0; for (const w of ws) { if (titel[i].has(w)) ti += idf(w); if (alle[i].has(w)) deck += idf(w); }
        ti /= ges; deck /= ges; return { d, cos: cos[i], ti, deck, s: cos[i] + .08 * ti + .04 * deck };
      }).sort((a, b) => b.s - a.s);
    };
  }
  // Zweites Netz für Not: Liegt der Sinn näher bei Beispielen für Lebensgefahr als bei gewöhnlichem Kummer? (> 0 = ja)
  function notsinn(daten) {
    const V = b64(daten.v), L = daten.z.map((_, i) => { let s = 0; for (let j = 0; j < D; j++) s += V[i * D + j] ** 2; return Math.sqrt(s); });
    return vektor => {
      const c = [[], []]; daten.z.forEach((k, i) => { let s = 0; for (let j = 0; j < D; j++) s += V[i * D + j] * vektor[j]; c[k].push(s / L[i]); });
      const [andere, not] = c.map(l => l.sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0) / 3); return not - andere;
    };
  }
  // Grenzen: nur an der Übungsliste festgelegt (bau/fragen.js), nie an den Prüffragen
  const GRENZE = { s: .925, cos: .845, vielleicht: .882 };

  // ---------- Seite in Lumen ----------
  const WO = re('^(wo |offne|zeig|geh|wie (offne|komme|stelle|finde|andere)|ich (suche|mochte))', '^(where|open|show|go to|how do i (open|get to|find|change|set)|i want to)', "^(ou |ouvre|montre|comment (ouvrir|trouver|changer|regler|aller)|je (cherche|veux|voudrais))", "^(dove|dov'|apri|mostra|come (apro|trovo|cambio|imposto|si apre)|(cerco|voglio|vorrei))");
  const NAME = /^(wo|offne|zeig|geh|where|open|show|go|ou|ouvre|montre|dove|dov'e|apri|mostra)\b/; // sagt sie die Seite beim Namen, geht das vor
  function seite(text, seiten, kurz) {
    const x = n(text); if (!kurz && !WO.test(x)) return null;
    const ws = new Set(wort(text)); let best = null, bp = 0;
    for (const s of seiten || []) { const name = wort(s.name), dazu = new Set(wort((s.sub || '') + ' ' + (s.worte || ''))); let p = 0; ws.forEach(w => { if (name.includes(w)) p += 3; else if (dazu.has(w)) p += 1; }); if (p > bp) { bp = p; best = s; } }
    return best && bp >= (kurz ? 3 : 1) ? best : null;
  }

  // ---------- Befehle: der Sprachassistent versteht sie schon (assistent-kern.js) ----------
  const HEUTE = /\b(heute|heutige[rsn]?|today|today's|aujourd'hui|oggi)\b|tages|of the day|du jour|del giorno/;
  const SOFORT = new Set(['timer', 'timerStopp', 'timerStand', 'wecker', 'uhrzeit', 'datum', 'rechnen', 'aufgabe', 'notiz', 'wetter', 'uebersetzen']);
  function befehl(text, verstehen, sprache, jetzt) {
    if (!verstehen) return null;
    let b; try { b = verstehen(text, jetzt || new Date(), sprache); } catch { return null; }
    if (!b) return null; const x = n(text), kurz = x.split(' ').length <= 3;
    if (SOFORT.has(b.art)) return b;
    if (b.art === 'vorlesen') return HEUTE.test(x) || (kurz && !FRAGE.test(x)) ? b : null;
    if (b.art === 'oeffnen') return kurz || /^(offne|zeig|geh|open|show|go|ouvre|montre|va|apri|mostra|vai)/.test(x) ? b : null;
    return null;
  }

  // ---------- Eigene Sachen ----------
  const EIGEN = re("^(wo (ist|sind|habe|hab|war|steht)|wann (ist|war|habe|hab|muss)|such|find|zeig|was habe ich|welche|habe ich).*\\b(mein|meine|meinen|meiner|mir|ich)\\b", '^(where|when|find|search|show|what did i|which|did i|do i have).*\\b(my|i)\\b',
    "^(ou |quand|cherche|trouve|montre|qu'ai-je|quel|ai-je).*\\b(mon|ma|mes|je|j'|ai-je)", "^(dove|dov'|quando|cerca|trova|mostra|cosa ho|quale|quali|ho ).*\\b(mio|mia|miei|mie|ho|devo)\\b", '^(suche?|finde?|search|find|cherche|trouve|cerca|trova) ');

  // Alles zusammen. w: { sprache, vektor(text), suchen(frage, vektor), not(vektor), seiten, verstehen, eigenes(text), jetzt }
  async function antworten(text, w) {
    const t = String(text || '').trim(); if (!t) return { art: 'leer' };
    const erst = weiche(t); if (erst === 'krise') return { art: 'krise' };
    const p = plaudern(t); if (p) return { art: 'plaudern', was: p };
    if (erst === 'mensch' || erst === 'schwer') return { art: erst };
    const b = befehl(t, w.verstehen, w.sprache, w.jetzt); if (b) return { art: 'befehl', b };
    const x = n(t), vektor = await w.vektor('query: ' + t);
    if (w.not && !SACHE.test(x) && w.not(vektor) > (FRAGE.test(x) || /\?/.test(x) || erst === 'gefallen' ? .03 : 0)) return { art: 'krise' };
    if (erst) return { art: erst };
    let eigene = []; if (w.eigenes && EIGEN.test(n(t))) { eigene = (await w.eigenes(t)) || []; if (eigene.length) return { art: 'eigenes', eigene }; }
    const s = seite(t, w.seiten); if (s && NAME.test(n(t)) && seite(t, [s], true)) return { art: 'seite', seite: s };
    const f = w.suchen(t, vektor), o = f[0];
    const nah = f.slice(1, 6).filter(x => x.s >= o.s - .035 && x.d.titel !== o.d.titel).slice(0, 2);
    if (o.s >= GRENZE.s && o.cos >= GRENZE.cos) return { art: 'text', treffer: o, nah };
    if (s) return { art: 'seite', seite: s };
    if (o.s >= GRENZE.vielleicht && o.cos >= GRENZE.cos) return { art: 'vielleicht', treffer: f.slice(0, 3) };
    return { art: 'nein', beste: o };
  }

  const api = { antworten, weiche, plaudern, sucher, notsinn, seite, befehl, wort, norm: n, GRENZE };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.lumiKern = api;
})(typeof self !== 'undefined' ? self : this);
