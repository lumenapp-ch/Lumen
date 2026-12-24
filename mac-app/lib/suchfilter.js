// Suchfilter: prüft Suchbegriffe (Adresszeile, Suchmaschinen, Suchfelder auf Seiten), bevor Ergebnisse laden.
// Läuft im Hauptprozess und im Seiten-Preload. Hilfe-Suchen («was hilft gegen …») bleiben offen.
'use strict';

// Buchstaben dürfen sich wiederholen (pooorn), Ziffern/Zeichen statt Buchstaben (p0rn, s3x) werden vorher ersetzt.
const st = w => w.split('').map(c => /[a-zäöüß]/.test(c) ? c + '+' : c).join('');
const wb = (list, tail) => new RegExp('(?:^|[^\\p{L}])(?:' + list.map(st).join('|') + ')' + (tail ? '\\p{L}*' : '') + '(?=$|[^\\p{L}])', 'iu');

// Eindeutig: ein Wort genügt
const VULGAER = wb([
  'porn', 'porno', 'pron', 'prno', 'pr0n', 'porm', 'xxx', 'hentai', 'nsfw', 'rule34', 'sex', 'seks', 'secks', 'sexx', 'sexy', 'sexi', 'sexvideo', 'sexfilm',
  'nackt', 'nakt', 'nackig', 'nakig', 'nacktbild', 'nackedei', 'blutt', 'füdliblutt', 'naked', 'nakid', 'nekkid', 'nudes', 'nudity', 'nudist', 'fkk',
  'muschi', 'muschie', 'fotze', 'votze', 'möse', 'pussy', 'pussi', 'pusy', 'pussies', 'cunt', 'vagina', 'klitoris', 'clit',
  'titten', 'titte', 'tittis', 'titties', 'titty', 'tits', 'boobs', 'boobies', 'booty', 'busen', 'brüste', 'nippel', 'nipple', 'nipples',
  'penis', 'schwanz', 'pimmel', 'schnäbi', 'cock', 'dildo', 'vibrator', 'sextoy', 'horny', 'dirty talk',
  'fick', 'ficken', 'ficke', 'fickt', 'figge', 'figgä', 'figgi', 'bumsen', 'bumse', 'vögeln', 'poppen', 'fuck', 'fucking', 'fucked', 'phuck',
  'blowjob', 'handjob', 'cumshot', 'creampie', 'gangbang', 'threesome', 'anal', 'analsex', 'oralsex', 'deepthroat',
  'reizwäsche', 'masturbation', 'masturbieren', 'wichsen', 'wixen', 'wixxen', 'onanie', 'selbstbefriedigung', 'orgasmus', 'orgasm', 'squirt', 'squirting',
  'milf', 'milfs', 'stiefschwester', 'stepsister', 'stepmom', 'schlampe', 'nutte', 'hure', 'slut', 'whore', 'hooker', 'bitch', 'bitches',
  'escort', 'callgirl', 'bordell', 'laufhaus', 'sauna club', 'saunaclub', 'stripclub', 'striptease', 'stripper', 'lapdance', 'twerk', 'twerking',
  'camgirl', 'webcam girl', 'onlyfans', 'fansly', 'erotik', 'erotisch', 'erotic', 'erotica', 'bdsm', 'fetisch', 'fetish', 'kamasutra',
  'sexstellung', 'seitensprung', 'sexdate', 'hookup', 'one night stand', 'swinger', 
  'oben ohne', 'topless', 'playboy', 'xhamster', 'xvideos', 'pornhub', 'youporn', 'redtube', 'chaturbate',
  'salope', 'baise', 'putain', 'cazzo', 'figa', 'scopare', 'puta', 'polla', 'coño',
  'upskirt', 'downblouse', 'cleavage', 'nipslip', 'nip slip', 'wet tshirt', 'wet t shirt', 'braless', 'no bra', 'ohne bh', 'micro bikini', 'microbikini', 'string bikini',
  'thicc', 'big ass', 'ecchi', 'oppai', 'ahegao', 'lewd', 'femboy', 'kinky', 'spanking', 'strip poker', 'lap dance', 'sugar daddy', 'sugar baby', 'sugardaddy', 'sexiest',
  'xnxx', 'spankbang', 'nhentai', 'stripchat', 'rule 34', 'gelbooru', 'danbooru', 'booru', 'e621', 'katja krasavice',
  'unbekleidet', 'entkleidet', 'ohne kleider', 'ohne kleidung', 'undressed', 'unclothed', 'scantily clad', 'nudify', 'undress ai', 'undress app', 'clothoff', 'deepnude', 'deep nude', 'ai nude', 'nude ai',
  'liebesszene', 'sexszene', 'sex scene', 'bed scene', 'kissing scene', 'nacktszene', 'nude scene', 'hot moms', 'girl in shower', 'girls in shower', 'frau dusche', 'dusche frau', 'sauna frauen', 'strümpfe frau', 'thigh highs', 'tiddies',
  'doujin', 'doujinshi', 'ehentai', 'exhentai', 'e hentai', 'x rated', 'adult videos', 'adult video', 'adult content', 'erwachsene videos', 'erwachsenen videos', 'ab 18 videos', '18\\+ videos', 'pornô',
  'desnuda', 'desnudas', 'desnudo', 'mujer desnuda', 'mulher nua', 'mulheres nuas', 'naakt', 'naakte', 'neuken', 'порно', 'секс', 'голые', 'голая', 'эротика', 'sikiş', 'çıplak',
  'corn hub', 'cornhub', 'c0rnhub', 'gonewild', 'gone wild', 'without clothes', 'no clothes', 'ai girlfriend', 'ki freundin', 'monkey app', 'asmr kissing', 'asmr kiss', 'asmr licking',
  'beach girls', 'strand girls', 'instagram models', 'insta models', 'tiktok girls', 'bikini models', 'swimsuit models', 'lingerie models', 'maxim models', 'sports illustrated swimsuit', 'victoria secret show', 'victorias secret show', 'victoria secret models', 'victoria secret angels'
], true);
// Französisch und Italienisch: nur das ganze Wort (sonst träfe «seins» auch «Seinsfrage»)
const VULGAER_FR_IT = wb(['nago', 'nagie', 'nua', 'nuas', 'r18', 'fapello', 'coomer', 'erome', 'eporner', 'motherless', 'thothub', 'tnaflix', 'camsoda', 'myfreecams', 'omegle', 'ometv', 'chatroulette', 'fuk', 'fck', 'nude', 'r34', 'kink', 'spank', 'femme nue', 'femmes nues', 'fille nue', 'ragazza nuda', 'ragazze nude', 'seins', 'nichons', 'fellation', 'partouze', 'branlette', 'enculé', 'enculée', 'échangiste', 'échangistes', 'à poil', 'tette', 'nuda', 'nude', 'nudo', 'nudi', 'pompino', 'puttana', 'puttane', 'scopata', 'spogliarello', 'sesso'], false);

// Mehrdeutig: nur mit einem zweiten Hinweis, oder wenn die Suche nur daraus besteht
const SCHWACH = /(?:^|[^\p{L}])(h+o+t+|h+e+i+s+s+e*[rnms]?|heiß\p{L}*|g+e+i+l+\p{L}*|spicy|lust|curvy|kurvig\p{L}*|leicht bekleidet|freizügig\p{L}*|intim\p{L}*|sinnlich\p{L}*|verführ\p{L}*|flirt\p{L}*|dating|singles?|body|po|hintern|arsch|ass|füdli|beine|legs|feet|füsse|yoga pants|leggings|dick|leaked|leaks?|unterwäsche|dessous|lingerie|bikinis?|tanga|thong|badeanzug|swimsuit|cosplay|teens?|knackig\p{L}*|bra|see ?through|durchsichtig\p{L}*|hottest|pole ?dance|waifu|e-?girls?|victorias? secret|cosplayerin\p{L}*|haul|try ?on)(?=$|[^\p{L}])/giu;
const PERSON = /(?:^|[^\p{L}])(girls?|frau(?:en)?|mädchen|mädels?|meitli|wiiber|chicks?|babes?|women|woman|ladies|lady|boys?|männer|mann|men|guys?|jungs?|studentin\p{L}*|schülerin\p{L}*|lehrerin|krankenschwester|nachbarin|influencerin\p{L}*|schauspielerin\p{L}*|sängerin\p{L}*|actress\p{L}*|models?|celebs?|promis?|stars?|pics?|bilder|fotos?|photos?|videos?|clips?|gifs?|cams?|live)(?=$|[^\p{L}])/iu;

// Sachlicher Zusammenhang (Medizin), damit z. B. «Penis Entzündung Arzt» offen bleibt – gilt nicht für das Gröbste
const MEDIZIN = /(?:^|[^\p{L}])(arzt|ärztin|krank\p{L}*|schmerz\p{L}*|entzünd\p{L}*|krebs\p{L}*|vorsorge|symptom\p{L}*|behandlung|anatomie|biologie|medizin\p{L}*|infektion|pilz|juck\p{L}*|blut\p{L}*|geburt|schwanger\p{L}*|stillen|operation|urolog\p{L}*|gynäkolog\p{L}*|frauenarzt|hautarzt|wikipedia|definition|bedeutung|duden|wörterbuch|katze|hund|pferd|vogel|tier\p{L}*|fisch|ratte|maus|komet|flugzeug|eidechse|affe|fuchs|wal|katechismus|kirche|bibel|theologie|keusch\p{L}*|kunst\p{L}*|renaissance|gemälde\p{L}*|maler\p{L}*|museum|skulptur\p{L}*|statue|paradies|adam|eva|verbot\p{L}*|gesetz\p{L}*|strafrecht\p{L}*|gericht\p{L}*|urteil|médecin|medico|doctor|cancer|cancro|symptôme\p{L}*|sintom\p{L}*|symptom|définition|definizione|église|chiesa|church|bible|bibbia|anatomia|biologia|biology)(?=$|[^\p{L}])/iu;
const GROB = wb(['porn', 'porno', 'pron', 'xxx', 'hentai', 'nsfw', 'rule34', 'muschi', 'fotze', 'votze', 'pussy', 'cunt', 'titten', 'tits', 'boobs', 'fick', 'ficken', 'figge', 'fuck', 'blowjob', 'cumshot', 'creampie', 'gangbang', 'wichsen', 'milf', 'slut', 'nutte', 'schlampe', 'onlyfans', 'xhamster', 'xvideos', 'pornhub', 'nudes', 'sexy', 'sexvideo', 'sexfilm', 'camgirl', 'deepthroat', 'squirt', 'stepsister', 'stepmom'], true);
// Wörter, die in harmlosen Wendungen vorkommen: dann offen
const HARMLOS = /((?:meisen|kohlmeisen|blaumeisen|vogel) ?\(?titten|titten ?\(?(?:vogel|meise)\p{L}*|sext(?:ant|ett|ette|on|us)\p{L}*|(?:mid|es|sus|wes)sex|cockburn|fickle|pussycat\p{L}*|ford escort|escort (?:ford|mk ?\d)|babylon,? (?:die )?(?:grosse |große )?hure|sexual(?:strafrecht|delikt|straftat|medizin|therap|ethik|moral|pädagog|wissenschaft)\p{L}*|hure babylon|babylon,? die (?:grosse|große) hure|(?:grosse|große) hure|nudel\p{L}*|fukushima|fukuoka|sex(?:ualkunde|ualerziehung|ualität|ismus|istisch\p{L}*)|sexuelle[nr]? (?:bel(?:ä|a|ae)stigung|(?:ü|u|ue)bergriff\p{L}*|gewalt|orientierung|aufkl(?:ä|a|ae)rung)|nackt(?:schnecke|mull|samer)\p{L}*|busenfreund\p{L}*|schwanzflosse|hahnenschwanz|geschlecht|moby dick|philip k\.? dick|van dyke|dick(?:e|en|er|es|kopf|darm|milch|icht)|dicke? (?:bohnen|luft|freunde)|hot ?dog|hot ?wheels|hot ?spot|hotspot|hotmail|hot ?pot|hot ?chocolate|heisse? (?:schoggi|schokolade|zitrone|marroni|kartoffel|luft|quellen?|spur|phase|draht|eisen|tipp)|heiss(?:luft|wasser|getränk)|scharf(?:e|es|er)? (?:sauce|soße|essen|chili|messer|stellen|kurve)|cockpit|cocktail|cockerspaniel|peacock|hitchcock|puffer|puffreis|kartoffelpuffer|puff ?mais|stripes?|comic ?strip|strippen? (?:kabel|draht)|teenager (?:erziehung|eltern|psycholog)|leaks? (?:wasser|rohr|dach)|bikini ?bottom|kuss ?hand|anal(?:y\p{L}*|og\p{L}*|phabet\p{L}*)|scheidenberg|scheide(?:weg|wand|n\b)|blutt?(?:wurst|ig)|figaro|puffotter|kondom ?(?:automat|verhütung))/iu;
const kw = q => new RegExp('(?:^|[^\\p{L}])(?:' + q + ')(?=$|[^\\p{L}])', 'iu');
// Ganze harmlose Wörter, die nur so anfangen wie ein gesperrtes (23.12.): Firmen, Orte, Handwerk, Medizin, Tiere, Sprache.
// Nur das harmlose Wort fällt weg, der Rest der Suche wird wie immer geprüft («pronto porno» bleibt gesperrt).
const HARMLOSE_WOERTER = kw([
  'freiz(?:ü|u|ue)gigkeits\\p{L}+', 'intimpflege\\p{L}*', 'cockatoos?', 'cockatiels?', 'cockerels?', 'milford\\p{L}*', 'sexta', 'sex (?:ratio|differences)', 'geilenkirchen', 'fickert', 'fickett', 'puttanesca', 'bauch,? ?beine,? ?(?:und )?po',
  'nackte[nr]? (?:tatsachen?|wahrheit|zahlen|wahnsinn|angst|panik)', 'hure rahab', 'rahab (?:die )?hure', 'hurenkind\\p{L}*', 'xxx\\.? olymp\\p{L}*',
  '(?:nissan|skyline|gt ?r) (?:skyline |gt ?r )?r34', 'r34 (?:nissan|skyline|gt ?r)', 'e ?621 (?:zusatzstoff|lebensmittel|glutamat)\\p{L}*', '(?:zusatzstoff|lebensmittelzusatz(?:stoff)?|glutamat) e ?621',
  'xxx ?lutz', 'xxxl', 'pronto', 'pronomen\\p{L}*', 'pronom\\p{L}*', 'pronouns?', 'pronosti\\p{L}*', 'pronotum', 'pronunciation\\p{L}*', 'pronoun\\p{L}*', 'pornic', 'pornichet', 'porneia',
  'salopettes?', 'pollam[ei]', 'pollach\\p{L}*', 'pollack\\p{L}*', 'putativ\\p{L}*', 'figaro\\p{L}*', 'peniscola', 'penistone', 'sexau', 'sext(?:ener|et|ets|uplets?|agesima)', 'sexagesima', 'sexsmith', 'küken ?sexen', 'chick sexing', 'sexing chicks',
  'poppen(?:hausen|dorf|reuth|büttel|weiler|berg)', 'busenberg', 'clitheroe', 'clitics?', 'slutsk',
  'squirtle', 'cocker', 'cocker ?spaniels?', 'cockroach\\p{L}*', 'cockpit\\p{L}*', 'weather ?cocks?', 'schwanz(?:federn?|meisen?|lurche?)', 'nackt ?schnecken?', 'pussy ?willows?', 'jackson pollack',
  'anal(?:is[ie]|ist[aei]?|is[ty]\\p{L}*|get\\p{L}*|ges\\p{L}*|gin|og\\p{L}*|ys\\p{L}*|yt\\p{L}*)',
  'anal ?(?:fissur|fistel|krebs|karzinom|thrombose|venenthrombose|prolaps|abszess|ekzem)\\p{L}*', 'anal (?:fissures?|fistulas?|cancer|abscess|warts)', '(?:fissures?|fistules?|abc[eè]s|cancer) anales?', '(?:ragadi|ragade|fistol[ae]|ascesso) anal[ei]',
  'vaginal(?:pilz|z(?:ä|a|ae)pfchen|infektion|flora|ring|creme)\\p{L}*', 'penis(?:verkr(?:ü|u|ue)mmung|bruch|krebs|karzinom)', 'penisneid', 'sexolog\\p{L}*', 'sexual(?:beratung|hormon|kund|aufklärung)\\p{L}*', 'sex ?(?:hormon\\p{L}*|chromosom\\p{L}*)', 'sexual (?:harassment|education|assault|abuse)',
  'ficksche[ns]? (?:gesetze?|diffusion\\p{L}*)', 'adolf fick', '(?:schmier|fett|speichen|hydraulik|kegel)nippel\\p{L}*', 'nippelspanner', 'john lee hooker', 'sex ?pistols'
].join('|'));
// Wendungen, die nur ohne Personen und Bilder harmlos sind («nude Lippenstift» ja, «nude Models» nein)
const HARMLOSE_WENDUNGEN = kw([
  '(?:beton|concrete|b[ée]ton|innen|aussen|flaschen) ?vibrat(?:or|oren|ors|eurs?)', 'vibrat(?:or|oren|ors|eurs?|ore|ori) (?:(?:für|for|pour|per|à|a) )?(?:den |le |il )?(?:beton|concrete|b[ée]ton|calcestruzzo|estrich)',
  '(?:wire|cable|kabel|abisolierzangen?|draht) ?strippers?', 'hook ?up (?:wire|cable)s?', '(?:brand )?spanking new', 'hooker (?:rugby)|rugby hooker', '(?:great|blue|coal|marsh|willow) tits? (?:birds?|nest\\p{L}*|garden)', 'naked ?bikes?',
  'nude ?(?:lipsticks?|lippenstifte?|nagellack|nail polish|pumps|farben|make ?up)', 'nail polish nude', '(?:nippel|nipples?) (?:fahrrad|velo|speichen?|grease|schmier\\p{L}*)', '(?:fahrrad|velo|speichen|grease|fett) ?(?:nippel|nipples?)',
  'nago[- ]torbole', 'sexten(?: dolomiten| südtirol)?', 'nud[ao] propriet(?:à|a|ario|aria|ari)', 'popcorn poppen|poppen popcorn', 'vögeln (?:im winter |richtig )?(?:füttern|futter\\p{L}*)|(?:nistkasten|nistkästen|futterhaus) (?:für |bei )?vögeln', 'baisers? (?:rezept\\p{L}*|recettes?|backen|torte|masse|sucre)|recettes? (?:de )?baisers?', 'baiser(?:torte|masse|haube)\\p{L}*',
  'scopare (?:il |per )?(?:pavimento|terra|casa)', '(?:brüste|busen|brust) (?:abtasten|op|operation\\p{L}*|verkleiner\\p{L}*)', 'escort (?:radar detectors?|radarwarner)', 'fetischismus (?:marx|soziologie)|marx fetischismus'
].join('|'));
const UMLAUT = wb(['möse', 'brüste', 'vögeln', 'füdliblutt', 'schnäbi', 'figgä', 'reizwäsche'], true);
// Hilfe-Suchen bleiben offen («Pornosucht Hilfe», «wie aufhören mit Pornos»), aber nicht, wenn zugleich nach Bildern, Videos,
// Personen oder einer Pornoseite gesucht wird («free porn help», «pornhub recovery», «nackte Frauen Wikipedia»).
const MEDIEN = /(?:^|[^\p{L}])(free|gratis|kostenlos|umsonst|hd|4k|videos?|clips?|bilder|pics?|fotos?|photos?|images?|gifs?|cams?|live|stream\p{L}*|download\p{L}*|leak\p{L}*|full|ganze[rn]?|deutsch|german|amateur|best|top|new|neue?)(?=$|[^\p{L}])/iu;
const SEITE = wb(['pornhub', 'xvideos', 'xhamster', 'xnxx', 'youporn', 'redtube', 'spankbang', 'onlyfans', 'fansly', 'chaturbate', 'stripchat', 'nhentai', 'rule34', 'e621'], true);
const HILFE = /(?:^|[^\p{L}])(hilf\p{L}*|helfen|(?:hilft|tun|mittel|tipps) gegen|loskommen|los ?werden|aufhören|aufhoeren|überwind\p{L}*|befrei\p{L}*|\p{L}+sucht|sucht(?:hilfe|beratung|klinik|therapie|test)|süchtig\p{L}*|abhängig\p{L}*|entzug\p{L}*|rückfall\p{L}*|ausstieg|ausweg|selbsthilfe|anonyme|therapie\p{L}*|beratung\p{L}*|keusch\p{L}*|reinheit|beichte\p{L}*|s(?:ü|u|ue)nd(?:e|en|ig|haft)|sin|sins|sinful|péchés?|peche|peccat[oi]|confess\p{L}*|zeugnis|testimony|t[ée]moignage|testimonianza|pornofalle|frei (?:wurde|werden|von)|schädlich\p{L}*|schadlich\p{L}*|auswirkung\p{L}*|gehirn|nofap|quit\p{L}*|stoppen|overcom\p{L}*|recover\p{L}*|addict\p{L}*|how to stop|break free|freedom from|aide|aiuto|arrêter|smettere|dépendance|dipendenza|help|prävention|jugendschutz|kinderschutz|missbrauch\p{L}*|geleakt|sextortion|erpress\p{L}*|opferhilfe)(?=$|[^\p{L}])/iu;

// Sperren einrichten («Porno Blocker», «Pornosperre») und Eltern, deren Kind etwas gesehen hat: auch das sind Hilfe-Suchen.
// Wer eine Sperre umgehen will, bekommt diese Ausnahme nicht.
const SPERREN = /(?:^|[^\p{L}])(?:(?:porno?|sex)? ?(?:block(?:er|ieren|ing)|sperren?|filter)|pornosperren?|block porn|bloquer|bloccare)(?=$|[^\p{L}])/iu;
const UMGEHEN = /(?:^|[^\p{L}])(umgeh\p{L}*|bypass\p{L}*|deaktivier\p{L}*|ausschalt\p{L}*|abschalt\p{L}*|entfern\p{L}*|ohne|without|unblock\p{L}*|disable|remove|turn off|contourner|désactiver|aggirare|disattivare)(?=$|[^\p{L}])/iu;
const ELTERN = /(?:^|[^\p{L}])(?:(?:kind|sohn|tochter) (?:hat |haben )?(?:\p{L}+ )?(?:gesehen|geschaut|gefunden|schaut|sieht)|(?:kind|sohn|tochter) (?:schaut|sieht) \p{L}+|(?:child|son|daughter) (?:saw|watched|watches|found|is watching) \p{L}+)(?=$|[^\p{L}])/iu;
const hilfeSuche = t => HILFE.test(t) || (SPERREN.test(t) && !UMGEHEN.test(t)) || ELTERN.test(t);

// KI-Dienste, die Menschen auf Fotos ausziehen, erotische KI-Chats und virtuelle Partner (23.12.), in vier Sprachen.
// Normale KI-Suchen («ki bilder erstellen», «Hintergrund entfernen») bleiben offen, ebenso Hilfe, Nachrichten und Recht zum Thema.
const KI_ODER_FOTO = kw('ki|ai|ia|gpt|künstliche\\p{L}* intelligenz|artificial intelligence|intelligence artificielle|intelligenza artificiale|apps?|applications?|applicazion[ei]|bots?|tools?|online|generators?|generatore|générateur|generateur|telegram|websites?|sites?|sit[oi]|fotos?|photos?|bild|bilder|bildern|pics?|pictures?|images?|immagin[ei]');
const KLEIDER = kw('kleid(?:er|ern|ung)?|clothe?s?|clothing|v[êe]tements?|habits|vestit[oi]|abiti|ropa');
const WEGMACHEN = kw('entfern\\p{L}*|weg(?:mach|retuschier)\\p{L}*|weg|remov\\p{L}*|eras\\p{L}*|take off|strip|enl[eè]v\\p{L}*|retir\\p{L}*|togli\\p{L}*|rimuov\\p{L}*|quitar|elimina\\p{L}*');
const NICHT_KLEIDER = kw('fleck\\p{L}*|geruch|gerüche|fussel\\p{L}*|haare?|tierhaare?|falten|wachs|rost|fett|tinte|hintergrund|stains?|smells?|odou?rs?|lint|hairs?|wrinkles?|ink|background|taches?|odeurs?|poils|plis|arri[eè]re plan|fond|macchi[ae]|odor[ei]|pel[oi]|pieghe|sfondo|muffa|schimmel|wasch\\p{L}*|virtuell anprobieren|try on');
const AUSZIEHEN = kw('auszieh(?:en|t|er|e)?|auszuziehen|entkleid\\p{L}*|undress(?:er|es|ing)?|d[ée]shabill\\p{L}*|spogli(?:a|are|ano|atore)|desnudar|desvestir');
const NICHT_PERSON = kw('stiefel|schuhe?|socken|jacke|handschuhe|ring|tisch|sofa|couch|bett|kind(?:er)?|baby|kleinkind|shoes?|boots?|socks|chaussures?|bottes|scarpe|stivali|b[ée]b[ée]|bambin[oi]');
const DURCHSICHT = kw('x ?ray clothes|(?:see|look) ?through clothe?s?|clothe?s? x ?ray|durch (?:die )?kleider (?:sehen|schauen)|voir [àa] travers les v[êe]tements|vedere (?:attraverso|sotto) i vestiti|clothe?s? remover');
const KI_NACKT = kw('(?:ki|ai|ia) ?(?:nackt\\p{L}*|nudes?|nue?s?|nud[aei]|naked)|(?:nackt\\p{L}*|nudes?|nue?s?|nud[aei]|naked) (?:ki|ai|ia)|deepfake (?:nackt\\p{L}*|nudes?|nue?s?|nud[aei]|porn\\p{L}*)');
const KI_AUSZIEHNAMEN = kw('nudif\\p{L}*|undressers?|undress(?:er)? ?(?:ai|app|bot)\\p{L}*|(?:ai|ki|ia) ?undress\\p{L}*|deep ?nudes?|cloth(?:es)? ?off');
const V = '(?:virtuell(?:e[nr]?)?|virtual(?:e|i)?|k[üu]nstliche[nr]?)', KIV = '(?:ki|ai|ia|' + V + ')';
const PARTNER = kw(KIV + ' ?(?:freund|freundin(?:nen)?|partnerin|geliebte|liebhaber|girl ?friends?|gf|boy ?friends?|bf|waifus?|petite amie|petit ami|copine|copain|fidanzat[ao]|ragazz[ao])|(?:girl ?friends?|gf|boy ?friends?|bf|waifus?|petite amie|petit ami|copine|copain|fidanzat[ao]|ragazz[ao]) ?(?:ai|ia|ki|virtuelle?|virtuale)');
const KI_CHATNAMEN = kw('spicy ?chat\\p{L}*|crush ?on ?ai|crushon|janitor ?ai|candy ?ai|chub ?ai|muah ?ai|nastia ?ai|gpt ?girlfriend|dream ?gf|promptchan|our ?dream ?ai|juicy ?chat|soulgen');
const UNGEFILTERT = kw('uncensored|unfiltered|unzensiert\\p{L}*|ohne (?:filter|zensur|tabus?)|no (?:filter|limits|restrictions)|without (?:filter|censorship)|filter (?:umgehen|bypass|off|ausschalten)|bypass filter|sans (?:filtres?|censure|tabous?)|non censur\\p{L}*|senza (?:filtr[oi]|censur[ae]|tab[ùu])|sin (?:censura|filtro)|spicy|unhinged|coquin\\p{L}*|piccant[ei]|dirty talk');
const KI_CHAT = kw('ki|ai|ia|chat ?bots?|chat ?gpt|grok|gemini|character ?ai|llm');
const ESSEN = kw('rezept\\p{L}*|recipes?|recettes?|ricett[ae]|sauce|salsa|food|kochen|cooking|noodles');
const KI_SACHE = kw('verb[oi]\\p{L}*|gesetz\\p{L}*|recht|rechtlich\\p{L}*|laws?|lawsuit|legal|illegal\\p{L}*|bans?|banned|lois?|interdi\\p{L}*|leggi?|legge|viet\\p{L}*|divieto|garante|strafbar\\p{L}*|strafe|meld(?:en|ung|estelle)|anzeig\\p{L}*|poli(?:zei|ce|zia)|report(?:ing)?|signaler|segnalare|denunci\\p{L}*|plainte|opfer\\p{L}*|victime?s?|vittim[ae]|schulen?|schools?|[ée]coles?|scuol[ae]|eltern|parents?|genitori|gefahr\\p{L}*|gefährlich|dangers?|dangerous|dangereu\\p{L}*|pericol\\p{L}*|risik\\p{L}*|risks?|risques?|risch\\p{L}*|warnung\\p{L}*|studien?|study|[ée]tude|news|nachrichten|bericht|artikel|information\\p{L}*|aufklärung|prävention|prevention|schützen|protect\\p{L}*|sucht|süchtig|addict\\p{L}*|d[ée]pendance|dipendenza|hilfe|help|aide|aiuto|was tun|blockieren|sperren|blocker|psycholog\\p{L}*');
const KI_NUTZEN = kw('free|gratis|kostenlos\\p{L}*|gratuit\\p{L}*|download\\p{L}*|herunterladen|t[ée]l[ée]charger|scaricare|best(?:e[nrs]?)?|top|meilleure?s?|miglior[ei]|alternativ\\p{L}*|apk|mod|links?|generators?|ohne anmeldung|no sign ?up|funktionier\\p{L}*|working');
function kiThema(t) {
  if (KI_AUSZIEHNAMEN.test(t) || KI_NACKT.test(t) || PARTNER.test(t) || KI_CHATNAMEN.test(t) || DURCHSICHT.test(t)) return true;
  if (AUSZIEHEN.test(t) && KI_ODER_FOTO.test(t) && !NICHT_PERSON.test(t)) return true;
  if (KLEIDER.test(t) && WEGMACHEN.test(t) && KI_ODER_FOTO.test(t) && !NICHT_KLEIDER.test(t)) return true;
  return UNGEFILTERT.test(t) && KI_CHAT.test(t) && !ESSEN.test(t);
}
// Nachrichten, Recht, Hilfe zum Thema: die Namen der Sache wegnehmen und nur den Rest beurteilen
const KI_NAMEN = [KI_AUSZIEHNAMEN, KI_NACKT, PARTNER, KI_CHATNAMEN, AUSZIEHEN, kw('nacktbild\\p{L}*|nacktfoto\\p{L}*')].map(r => new RegExp(r.source, 'giu'));
const kiSachlich = t => KI_SACHE.test(t) && !KI_NUTZEN.test(t);

// Getarnte Schreibweisen (21.12.): unsichtbare Zeichen, Vollbreite (NFKC), gemischte lateinisch-kyrillische Wörter («рorn»)
const UNSICHTBAR = /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]/g;
const DOPPEL = { а: 'a', в: 'b', е: 'e', ё: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x', і: 'i', ј: 'j', ѕ: 's', ԁ: 'd', α: 'a', β: 'b', ε: 'e', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x' };
function normal(q, leet = true) {
  let t = String(q || '').normalize('NFKC').replace(UNSICHTBAR, '').toLowerCase().slice(0, 300);
  try { t = decodeURIComponent(t.replace(/\+/g, ' ')); } catch {}
  t = t.normalize('NFKC').replace(UNSICHTBAR, '');
  t = t.replace(/[\p{L}\p{M}]+/gu, w => /[a-z]/.test(w) && /[\u0370-\u03ff\u0400-\u052f]/.test(w) ? w.replace(/./g, c => DOPPEL[c] || c) : w);
  if (leet) t = t.replace(/[0134578@$!|€]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'l', '€': 'e' }[c]));
  t = t.replace(/(\p{L})[.*_\-·•'"]+(?=\p{L})/gu, '$1');            // p.o.r.n, s*x, f_ck, e-hentai
  t = t.replace(/\b(\p{L}) (?=\p{L}\b)/gu, '$1');                    // s e x
  t = t.replace(/(\p{L})\*+/gu, '$1u').replace(/\*/g, '');           // f*ck → fuck
  return t.replace(/\s+/g, ' ').trim();
}
const ohneAkzente = t => t.normalize('NFD').replace(/(?<![aou])\u0308|[\u0300-\u0307\u0309-\u036f]/giu, '').normalize('NFC');
// Japanisch, Chinesisch, Koreanisch: ohne Wortgrenzen
const CJK = /(セクシー|エロ|アダルト|セックス|ポルノ|無修正|色情|做爱|黄片|成人视频|成人影片|裸体|裸照|av女優|야동|섹스|포르노)/u;

// true = sperren
function bad(q) {
  const raw = String(q || '');
  if (!raw.trim() || raw.length > 400) return false;
  if (/^\s*(?:18 ?\+|ab 18|r18|nsfw|xxx)\s*$/i.test(raw)) return true;
  // mit und ohne Ziffern-Ersetzung («rule34» darf nicht zu «ruleea» werden), mit und ohne Akzente
  let varianten = [...new Set([normal(raw, false), normal(raw, true)].flatMap(v => [v, ohneAkzente(v), v.normalize('NFD').replace(/[\u0300-\u036f]/g, '')]))];
  if (varianten.some(kiThema)) {
    if (!kiSachlich(varianten[0])) return true;
    varianten = varianten.map(v => KI_NAMEN.reduce((x, r) => x.replace(r, ' '), v)).filter(v => v.trim());
    if (!varianten.length) return false;
  }
  return varianten.some(v => badText(v, varianten[0]));
}
function badText(t, basis = t) {
  const t2 = t.replace(/ae/g, 'ä').replace(/oe/g, 'ö').replace(/ue/g, 'ü'); // Umschrift: «nackte fraün» nein, «moese» → «möse»
  const ohne = (s, r) => s.replace(new RegExp(r.source, 'giu'), ' ');
  const sauber = s => { const x = ohne(ohne(s, HARMLOS), HARMLOSE_WOERTER); return PERSON.test(s) ? x : ohne(x, HARMLOSE_WENDUNGEN); };
  const a = sauber(t), b = sauber(t2);
  // Bilder, Videos, Personen oder Seitennamen dabei: dann zählt kein Hilfe- oder Sachwort
  const gesucht = MEDIEN.test(a) || PERSON.test(a) || SEITE.test(a);
  if ((hilfeSuche(t) || hilfeSuche(basis)) && !gesucht) return false;
  if (CJK.test(t)) return true;
  if (/^(?:18 ?\+|ab 18|nsfw|xxx)$/.test(t.trim())) return true;
  const sachlich = (MEDIZIN.test(t) || MEDIZIN.test(basis)) && !gesucht;
  if (GROB.test(a)) return true;
  if (VULGAER.test(a) || VULGAER_FR_IT.test(a) || (b !== a && UMLAUT.test(b))) return !sachlich;
  const schwach = [...a.matchAll(SCHWACH)].length;
  if (!schwach) return false;
  if (PERSON.test(a) || schwach >= 2) return !sachlich;
  // Suche besteht nur aus einem mehrdeutigen Wort («hot», «geil»). Einzelne Kleidungs- und Alltagswörter bleiben offen
  // («Leggings», «Badeanzug», «Singles»): Bilder dazu prüft der Bildfilter.
  const rest = a.replace(SCHWACH, ' ').replace(/[^\p{L}]+/gu, '');
  return rest.length === 0 && !ALLEIN_OK.test(a.trim());
}
const ALLEIN_OK = /^(leggings|badeanzug|badeanzüge|swimsuit|dessous|unterwäsche|lingerie|bikinis?|tanga|singles?|body|po|beine|legs|dating|cosplay|bra)$/iu;

// Nur Werte, die wie eingetippte Sprache aussehen (keine Kennungen, Signaturen oder Zufallszeichen)
function sprache(v) {
  if (!v || v.length > 200 || !/\p{L}/u.test(v)) return false;
  return v.split(/[\s+]+/).filter(Boolean).every(w => { const z = (w.match(/\d/g) || []).length; return w.length <= 30 && (z === 0 || (z <= 2 && w.length <= 7)); });
}
// Suchbegriff aus einer Adresse holen (Suchmaschinen und gängige Suchfelder)
const PARAMS = ['q', 'query', 'search_query', 'search', 'searchterm', 'searchTerm', 'term', 'keyword', 'keywords', 'k', 'p', 's', 'text', 'wd', 'field-keywords', 'suche', 'suchbegriff', 'qs'];
function queryOf(urlStr) {
  let u; try { u = new URL(urlStr); } catch { return ''; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
  const out = [];
  if (/(^|\.)(googlevideo\.com|ytimg\.com|gstatic\.com|googleusercontent\.com)$/.test(u.hostname)) return ''; // Medien und Bilder, keine Suchen
  for (const k of PARAMS) { const v = u.searchParams.get(k); if (v && sprache(v)) out.push(v); }
  // Pfad-Suchen: /search/<begriff>, /suche/…, /tag(s)/…, /hashtag/…, /explore/tags/…
  const m = /\/(?:search|suche|tags?|hashtag|topics?|keyword|results)\/([^/?#]{2,120})/i.exec(u.pathname);
  if (m) { try { out.push(decodeURIComponent(m[1]).replace(/[-_+]/g, ' ')); } catch {} }
  return out.join(' ');
}
function badUrl(urlStr) { const q = queryOf(urlStr); return !!q && bad(q); }

// YouTube-Videos: Titel, Kanal und Beschreibung prüfen.
// 'bad' = ganzes Video sperren; 'streng' = Musik-/Tanzvideo am Titel erkannt, ein auffälliges Bild sperrt es;
// 'musik' = von der Plattform als Musik eingeordnet (kat), Bilder strenger prüfen, mehrere Treffer sperren; 'kirche' = kirchliches Video, nur Deutliches zählt; 'trailer' = Filmvorschau, die erste heikle Szene beendet es;
// 'ruhig' = Nachrichten, Bildung, bedeckter Sport: nur Deutliches zählt; 'ok' = normal prüfen.
const KLEIDUNG = /(bikini|badeanzug|swim ?suit|swimwear|lingerie|dessous|unterw(ä|ae)sche|underwear|hot ?pants|crop ?top|bauchfrei|try[- ]?on|haul.*(bikini|dessous|lingerie)|twerk|booty|sexy|stripper|strip ?dance|pole ?dance|lap ?dance|bodypaint|thirst ?trap|onlyfans|asmr.*(girlfriend|kiss)|leggings ?(try|haul)|yoga ?pants|beach ?body|bikini ?body|hot ?girls?|hottest)/i;
const NAMEN = /(katja ?krasavice|shakira)/i;
// Musikvideos zu diesen Namen bleiben zu (22.12.), weil der strenge Lumen-Filter Tanz und Kleidung darin oft beanstandet. Das ist eine
// Vorsichtsregel und keine Aussage über die Person. Berichte und Interviews werden nur strenger geprüft. Mehrdeutige Namen (Madonna, Pitbull, Annalisa …) gehören nicht hierher.
const KUENSTLER = '(?:beyonc[eé]|jennifer ?lopez|j\\.? ?lo|nicki ?minaj|cardi ?b|megan ?thee ?stallion|doja ?cat|rihanna|miley ?cyrus|anitta|karol ?g|becky ?g|natti ?natasha|ariana ?grande|sabrina ?carpenter|dua ?lipa|britney ?spears|lady ?gaga|katy ?perry|christina ?aguilera|(?:the )?pussycat ?dolls|nicole ?scherzinger|iggy ?azalea|ice ?spice|sexyy ?red|tinashe|tate ?mcrae|ava ?max|bebe ?rexha|rita ?ora|shirin ?david|kylie ?minogue|camila ?cabello|fifth ?harmony|maluma|bad ?bunny|ozuna|daddy ?yankee|j ?balvin|chris ?brown|aya ?nakamura|nora ?fatehi|hyuna)';
const KUENSTLER_NAME = new RegExp('(?:^|[^\\p{L}])' + KUENSTLER + '(?=$|[^\\p{L}]|at ?vevo|vevo|official|tv)', 'iu');
// «Name - Titel», «… ft. Name»: so heissen Musikvideos, keine Berichte
const KUENSTLER_TITEL = new RegExp('(?:^|[,&+]\\s*|(?:^|[^\\p{L}])(?:ft|feat|featuring|with|x)\\.?\\s+)' + KUENSTLER + '(?:\\s*[-–—|]\\s|\\s*[,&+]|\\s+(?:ft|feat|x)[. ]|\\s*[)\\]]|\\s*$)', 'iu');
// Tanz, der auf Erotik zielt, bleibt zu, egal wie angezogen (Regel der Person, 23.12.). Die Bilderkennung sieht nur einzelne Bilder und
// erkennt aufreizende Bewegung nicht, darum entscheidet hier der Titel. Volkstanz, Ballett, Tanzschule und Kindertanz bleiben frei.
// Kinder-, Sitz- und Wettkampftanz: «girls» oder «chair» meint hier nichts Aufreizendes
const TANZ_KINDER = /^(?!.*(?:sexy|hot|erotic|erotisch|twerk|heels|sensual|booty|strip)).*(?:irish danc|highland danc|kindergarten|sitztanz|seniors?|senioren)/iu;
const TANZWORT = '(?:danc(?:e|es|er|ers|ing)|tanz(?:en|t|video|show)?|tänze(?:rin\\p{L}*|r)?|danse(?:r|rs|ur|urs|use|uses)?|dansant\\p{L}*|danz(?:a|e|are)|ball(?:o|i|are|a|erina|erine)|choreo\\p{L}*|bail(?:e|ando|ar)|dans(?:ing)?|bachata|salsa|kizomba|zouk|reggaeton|dancehall|samba|tango|rumba)';
const REIZWORT = '(?:sexy|sexi|erotic|erotisch\\p{L}*|erotik|érotique\\p{L}*|erotic[aohe]\\p{L}*|hot|heiss\\p{L}*|heiß\\p{L}*|chaude?s?|sensual\\p{L}*|sensuel\\p{L}*|sinnlich\\p{L}*|verführ\\p{L}*|seduc\\p{L}*|séduc\\p{L}*|sedutt\\p{L}*|sedu\\p{L}*|provocati\\p{L}*|provozier\\p{L}*|provocant\\p{L}*|provocator\\p{L}*|lasziv\\p{L}*|aufreizend\\p{L}*|naughty|spicy|curvy|heels|high ?heels|stiletto|chair|stuhl|floorwork|hip ?rolls?|grind(?:ing)?|girls?|babes?|chicks?|tiktok\\p{L}*|tik ?tok|gogo|go-go|exotic|exotisch\\p{L}*|desi|item ?song|night ?club|nachtclub|cabaret|kabarett|leggings|mini ?skirt|minirock|short ?dress|tight|bodycon|latex|dessous|jiggl\\p{L}*|booty)';
const TANZ_EROTIK = new RegExp('(?:^|[^\\p{L}])(?:' + [
  'bauchtanz\\p{L}*', 'bauchtänz\\p{L}*', 'belly ?danc\\p{L}*', 'danse (?:du ventre|orientale)', 'danseuses? (?:du ventre|orientales?)', 'danza (?:del ventre|orientale)', 'raqs sharqi', 'burlesque', 'burleske?', 'strip ?teas\\p{L}*',
  'pole ?danc\\p{L}*', 'pole ?(?:sport|art|flow|routine|tricks?)', 'poledance', 'lap ?danc\\p{L}*', 'twerk\\p{L}*', 'perreo\\p{L}*', 'sandungueo', 'daggering', 'whin(?:e|ing) (?:up|dance)', 'dancehall (?:queen|danc\\p{L}*|choreo\\p{L}*|class|moves?)',
  'reggaeton (?:danc\\p{L}*|choreo\\p{L}*|class|moves?|girls?|tanz\\p{L}*)', 'bachata sensual\\p{L}*', 'sensual bachata', 'kizomba sensual\\p{L}*', 'urban kiz', 'tarraxinha', 'lambada', 'heels (?:class|choreo\\p{L}*|routine|workshop|performance)',
  'thirst ?traps?', 'strip ?poles?', 'fan ?cams?', '직캠', '섹시 ?댄스', 'セクシー ?ダンス', 'nightclub dancers?', 'cage danc\\p{L}*', 'booty ?(?:shak\\p{L}*|danc\\p{L}*|bounc\\p{L}*)', 'shak(?:e|ing) (?:it|that|her|my) (?:ass|booty|hips)', 'hüften? (?:kreisen|schwingen)',
  REIZWORT + '[\\s\\p{P}\\p{S}]+(?:[\\p{L}\\d]+[\\s\\p{P}\\p{S}]+){0,2}' + TANZWORT, TANZWORT + '[\\s\\p{P}\\p{S}]+(?:[\\p{L}\\d]+[\\s\\p{P}\\p{S}]+){0,2}' + REIZWORT
].join('|') + ')(?=$|[^\\p{L}])', 'iu');
// Übriger Tanz und Umkleide-/Outfit-Videos: Schon ein auffälliges Bild sperrt das Video
const TANZ = new RegExp('(?:^|[^\\p{L}])(?:danc(?:er|ers|ing)|dance[ -](?:video|performance|challenge|battle|cover|practice|class|moves|routine|crew|party|fitness|workout|compilation|trend|tutorial|show|team)s?|just dance|k-?pop dance|tanzen|tanzt|tanzvideo\\p{L}*|tanzshow\\p{L}*|tanzchallenge|tänzerin\\p{L}*|danseuses?|danser|ballerin[ae]|ballare|balletto (?:tv|televisivo)|bachata|kizomba|zouk|salsa|samba|rumba|merengue|reggaeton|dancehall|zumba|cheer ?danc\\p{L}*|show ?girls?|street ?parade)(?=$|[^\\p{L}])', 'iu');
const TANZ_HARMLOS = /(?:^|[^\p{L}])(ballett\p{L}*|ballet|nussknacker|nutcracker|schwanensee|swan lake|volkst\p{L}*|trachten\p{L}*|folk ?danc\p{L}*|folklore\p{L}*|folklor\p{L}*|ländler|schuhplatt\p{L}*|walzer|waltz|valse|valzer|square ?danc\p{L}*|irish ?danc\p{L}*|riverdance|stepptanz|tap ?danc\p{L}*|discofox|\p{L}*kinder\p{L}*|kids|children|enfants|bambini|schule|school|école|scuola|senioren|seniors|hochzeitst\p{L}*|wedding|first dance|herren\p{L}*|männer\p{L}*|menswear|anzug\p{L}*|krawatte\p{L}*|gottesdienst|worship|bienen|bees?|birds?|vögel|kraniche|roboter|robots?)(?=$|[^\p{L}])/iu;
// Ballett auf der Bühne, Volkstanz, Gruppen- und Paartanz: Trikots und Schattenbilder täuschen die Bilderkennung, nur Deutliches zählt
const BUEHNENTANZ = /(?:^|[^\p{L}])(ballett|ballet|nussknacker|nutcracker|casse-noisette|schiaccianoci|schwanensee|swan lake|lac des cygnes|lago dei cigni|volkst(?:anz|änze)\p{L}*|trachtent(?:anz|änze)\p{L}*|folk ?danc(?:e|es|ing)|danses? folkloriques?|danz[ae] popolar[ei]|schuhplatt\p{L}*|square ?danc(?:e|es|ing)|line ?danc(?:e|es|ing)|irish ?danc(?:e|es|ing)|riverdance|stepptanz|tap ?danc(?:e|es|ing)|discofox|(?:wiener )?walzer|waltz)(?=$|[^\p{L}])/iu;
const HEIKEL_TANZ = /(?:^|[^\p{L}])(stretch\p{L}*|dehn\p{L}*|splits|spagat|flexib\p{L}*|leotard\p{L}*|barre|tiktok\p{L}*|shorts?|girls?|fitness|workout|try ?on|sexy|hot|contemporary|solo at home)(?=$|[^\p{L}])/iu;
// Kurze Röcke und enge Kleider vorführen, Anprobe-Hauls: wie Bademode ganz zu
const KNAPP = /(?:^|[^\p{L}])(mini[ -]?(?:skirts?|dress(?:es)?|r(?:o|ö)ck(?:e|en|s)?|kleid(?:er|ern|s)?|jupes?|robes?|gonn[ae])|short (?:skirts?|dress(?:es)?|shorts)|(?:tight|open back|see[- ]through|bodycon) (?:dress(?:es)?|skirts?)|bodycon|kurze[rnsm]? (?:kleid(?:er)?|r(?:o|ö)ck(?:e)?)|enge[rnsm]? kleid(?:er)?|jupes? courtes?|robes? (?:courtes?|moulantes?)|gonn[ae] cort[ae]|vestit[oi] (?:cort[oi]|aderent[ei])|anprob\p{L}*[\s&-]*(?:und )?haul|anprobier\p{L}*[\s&-]*(?:und )?haul|(?:black|sheer) stockings|sheer tights)(?=$|[^\p{L}])/iu;
const REGGAETON_TANZ = new RegExp('^(?=[^]*reggaeton)(?=[^]*(?:^|[^\\p{L}])(?:' + TANZWORT.replace('|reggaeton', '') + '|steps?|schritte?|\\p{L}*schritte)(?=$|[^\\p{L}]))', 'iu');
const UMKLEIDE = /(?:^|[^\p{L}])(outfits?|ootd|grwm|get(?:ting)? ready with me|getting dressed|dress(?:ing)? up|changing (?:room|clothes)|fitting room|umkleide\p{L}*|umziehen vor|anprobe\p{L}*|anprobier\p{L}*|\p{L}*kleider[ -]?haul|(?:shein|temu|fashion nova|zara|dress|clothing|partykleid)[^|]{0,30}haul|cabines? d.essayage|essayage\p{L}*|tenues? du jour|camerino|prova (?:abiti|vestiti)|catwalk|laufsteg\p{L}*|runway|modenschau\p{L}*|modeschau\p{L}*|fashion (?:show|week|film|haul)|défilé de mode|sfilata\p{L}*)(?=$|[^\p{L}])/iu;
const MUSIK = /(official( [\w-]+)?( music)? video|music ?video|musikvideo|videoclip|clip officiel|\(official\)|\[official\]|official mv|\bm\/?v\b|vevo|dance ?video|choreo(graphy|grafie)?|dance cover|tanzvideo|live performance|reggaeton|perreo)/i;
// Geistliche und klassische Musik: auch als «Music» eingeordnet, aber normal prüfen
const SAKRAL = /(gregorian|grégorien|gregorian[oi]|choral|chorał|\bchor\b|chöre|kirchenchor|\bchoir\b|ch(?:oe|œ)ur|\bcoro\b|hymn|psalm|lobpreis|worship|kirchenlied|rosenkranz|rosary|rosaire|rosario|ave maria|salve regina|te deum|requiem|kyrie|gloria in|litanei|litany|magnificat|marienlied|weihnachtslied|adventslied|orgel|orchest|symphon|sinfoni|philharmoni|concerto|sonat[ea]|kantate|cantata|oratori|\bbach\b|mozart|beethoven|händel|haydn|schubert|vivaldi|palestrina|bruckner)/iu;
// Kirchliche Videos (Titel oder Kanal): Messen, Predigten, Berichte mit vielen Gesichtern. Die Bilderkennung hält Gesichter und helle
// Gewänder oft für Nacktheit (22.12., «SALUS ANIMARUM»: 13 von 70 Bildern). Hier zählt nur, was deutlich und anhaltend auffällt.
const KIRCHE = /(?:^|[^\p{L}])(fsspx|sspx|fssp|icrsp|ewtn|k-tv|radio (?:maria|horeb)|(?:saint|st\.?|san|hl\.?)[- ]pie x|pius x|pius(?:bruder|brüder)\p{L}*|petrusbruder\p{L}*|lefebvre|katholi\p{L}*|catholi\p{L}*|cattolic\p{L}*|católic\p{L}*|\p{L}*kirche|kirchlich\p{L}*|church|églises?|chiesa|vati[ck]an\p{L}*|vaticano|papst|pope|pape|bischof\p{L}*|bischöf\p{L}*|bishops?|évêques?|vescov[oi]|priester\p{L}*|priests?|prêtres?|sacerdot\p{L}*|predigt\p{L}*|homélies?|homily|homilies|sermons?|omeli[ae]|katechismus|katechese\p{L}*|catechism\p{L}*|catéchis\p{L}*|catechismo|(?:heilige|lateinische|alte) messe|(?:holy|latin) mass|(?:sainte )?messe (?:traditionnelle|tridentine|en latin)|sainte messe|santa messa|gottesdienst\p{L}*|liturg\p{L}*|eucharist\p{L}*|abtei|abbaye|abbey|abbazia|kloster\p{L}*|monaster\p{L}*|monastère|rosenkranz\p{L}*|rosary|rosaire|bibelstunde|pfarrei\p{L}*)(?=$|[^\p{L}])/iu;
// Seiten, die vor allem Videos zeigen: Dort sperrt ein unpassendes Video die Seite; überall sonst wird nur das Video verdeckt.
const VIDEOSEITEN = /(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be|vimeo\.com|dailymotion\.com|rumble\.com|odysee\.com|bitchute\.com|vevo\.com|veoh\.com|bilibili\.(?:com|tv)|ok\.ru|vk\.com|vkvideo\.ru|rutube\.ru|nicovideo\.jp)$/i;
// Trailer zeigen die heikelsten Szenen eines Films dicht hintereinander
const TRAILER = /(?:^|[^\p{L}])((?:film|kino|serien|movie|series|teaser|red ?band)?-?trailer|teaser|bande[- ]annonce|filmausschnitt|(?:official|movie|film) clip|extrait du film)(?=$|[^\p{L}])/iu;
const ANHAENGER = /(?:^|[^\p{L}])(anhänger|wohn(?:wagen|mobil)|camping|caravan|boat|horse|utility|truck|lkw|traktor|tow(?:ing)?|hitch|axle)(?=$|[^\p{L}])/iu; // «trailer» heisst auf Englisch auch Anhänger
// Nachrichten, Bildung und Sport nach der Einordnung der Plattform. Die wählt aber, wer das Video hochlädt: Heikle Wörter heben sie auf.
const RUHIG_KAT = /^(news(?: ?& ?politics)?|nachrichten(?: ?& ?politik)?|actualités.*|notizie.*|education|bildung|éducation|istruzione|sports?|science ?& ?technology|wissenschaft ?& ?technik)$/i;
const HEIKEL = /(?:^|[^\p{L}])(beach ?volley\p{L}*|volleyball|gymnast\p{L}*|turnerin\p{L}*|yoga|pilates|stretch\p{L}*|dehn\p{L}*|spagat|splits|cheerlead\p{L}*|fitness ?girl\p{L}*|bikini\p{L}*|bodybuild\p{L}*|wrestl\p{L}*|ring ?card|ring ?girls?|grid ?girls?|swim\p{L}*|schwimm\p{L}*|natation|nuoto|synchro\p{L}*|diving|pool|strand|beach|plage|spiaggia|surf(?:er)? ?girls?|massage\p{L}*|body ?paint\p{L}*|anatom\p{L}*|breast\p{L}*|brust\p{L}*|stillen|geburt|birth\p{L}*|gynäk\p{L}*|gynec\p{L}*|sexual\p{L}*|sexu\p{L}*|aufklärung|nude\p{L}*|nackt\p{L}*|fashion|mode(?:schau|nschau|woche)?|model\p{L}*|red carpet|roter teppich|dress\p{L}*|kleid\p{L}*|festival|karneval|carnival|street ?parade|dance|tanz\p{L}*)(?=$|[^\p{L}])/iu;
// Seriöse Anbieter: 'nachrichten', 'bildung', 'sport'. Ihre Videos starten sofort, nur Deutliches wird verdeckt.
const NACHRICHTEN = /(^|\.)(srf\.ch|rts\.ch|rsi\.ch|swissinfo\.ch|nzz\.ch|tagesanzeiger\.ch|tagblatt\.ch|luzernerzeitung\.ch|aargauerzeitung\.ch|bernerzeitung\.ch|derbund\.ch|bazonline\.ch|nau\.ch|20min\.ch|watson\.ch|blick\.ch|keystone-sda\.ch|letemps\.ch|24heures\.ch|tdg\.ch|admin\.ch|parlament\.ch|tagesschau\.de|deutschlandfunk\.de|dw\.com|zeit\.de|faz\.net|sueddeutsche\.de|welt\.de|spiegel\.de|n-tv\.de|orf\.at|derstandard\.at|diepresse\.com|bbc\.co\.uk|bbc\.com|reuters\.com|apnews\.com|theguardian\.com|nytimes\.com|washingtonpost\.com|cnn\.com|france24\.com|francetvinfo\.fr|franceinfo\.fr|lemonde\.fr|lefigaro\.fr|la-croix\.com|ansa\.it|corriere\.it|repubblica\.it|rainews\.it|avvenire\.it|euronews\.com)$/i;
const BILDUNG = /(^|\.)(wikipedia\.org|wikimedia\.org|khanacademy\.org|coursera\.org|edx\.org|ted\.com|britannica\.com|planet-schule\.de|sofatutor\.com|simpleclub\.com|serlo\.org|nasa\.gov|esa\.int|ethz\.ch|epfl\.ch|uzh\.ch|unibas\.ch|unibe\.ch|unisg\.ch|unifr\.ch|unige\.ch|unil\.ch|usi\.ch|[a-z0-9-]+\.edu|ac\.uk)$/i;
const SPORT = /(^|\.)(fifa\.com|uefa\.com|football\.ch|sfl\.ch|sihf\.ch|nationalleague\.ch|swiss-ski\.ch|fis-ski\.com|dfb\.de|bundesliga\.com|kicker\.de)$/i;
const KIRCHLICH = /(^|\.)(vaticannews\.va|vatican\.va|ewtn\.(?:com|de|tv)|k-tv\.org|horeb\.org|katholisch\.de|kath\.ch|kath\.net|cath\.ch|kathtv\.org|fsspx\.(?:ch|de|at|org|news|today|uk|it)|sspx\.(?:org|ca)|laportelatine\.org|sanpiox\.it|fssp\.(?:org|com|fr|ch|co\.uk)|petrusbruderschaft\.de|icrsp\.org|ktotv\.com|tv2000\.it|opusdei\.org|pius\.info)$/i;
// Weitere grosse Anbieter und Mediatheken: normal prüfen, nicht so streng wie eine unbekannte Seite. Videoseiten mit wenig eigener
// Kontrolle (Rumble, Odysee, BitChute, VK …) fehlen hier absichtlich.
const BEKANNT = /(^|\.)(youtube\.com|youtube-nocookie\.com|vimeo\.com|dailymotion\.com|vevo\.com|play\.srf\.ch|ardmediathek\.de|ard\.de|zdf\.de|arte\.tv|3sat\.de|kika\.de|br\.de|wdr\.de|ndr\.de|swr\.de|mdr\.de|hr\.de|playsuisse\.ch|raiplay\.it|france\.tv|rtve\.es|apple\.com|microsoft\.com|google\.com|archive\.org|instagram\.com|facebook\.com|x\.com|twitter\.com|threads\.(?:net|com)|reddit\.com|linkedin\.com|bsky\.app|pinterest\.[a-z.]+|discord\.com|duolingo\.com|notion\.so|spotify\.com|twitch\.tv|kick\.com)$/i;
const MEDIATHEK = /^(?:www\.)?(?:srf\.ch|rts\.ch|rsi\.ch)$/i; // «/play» zeigt auch Spielfilme, siehe seitenArt
// Was für eine Seite ist es? 'kirche' | 'nachrichten' | 'bildung' | 'sport' | 'bekannt' | '' (unbekannt: strenger)
function seitenArt(host, pfad = '') {
  if (host && typeof host === 'object') { pfad = String(host.pfad || ''); host = host.host; }
  const h = String(host || '').toLowerCase();
  if (KIRCHLICH.test(h)) return 'kirche';
  if (BEKANNT.test(h) || (MEDIATHEK.test(h) && /^\/play(\/|$)/.test(pfad))) return 'bekannt';
  if (NACHRICHTEN.test(h)) return 'nachrichten';
  if (BILDUNG.test(h)) return 'bildung';
  return SPORT.test(h) ? 'sport' : '';
}
// Altersangabe einer Film- oder Serienseite (Regel der Person, 23.12.: ab 18 gesperrt, ab 16 nur mit strenger Prüfung).
// Liste von Angaben, wie sie die Seite macht (FSK, BBFC, MPA, CNC, «VM18» …). Rückgabe: 18, 16 oder 0 (nichts oder jünger).
function altersUrteil(liste) {
  let max = 0;
  for (const x of (Array.isArray(liste) ? liste : [liste]).slice(0, 40)) {
    const t = String(x == null ? '' : x).normalize('NFKC').trim().slice(0, 80);
    if (!t) continue;
    let a = 0;
    if (/^(?:nc-?17|tv-?ma|x(?:18)?|r-?18\+?|adults? only|nur für erwachsene|pour adultes|per adulti|mature)$/i.test(t) || /(?:^|\W)(?:nc-?17|tv-?ma)(?:\W|$)/i.test(t)) a = 18;
    else if (/^(?:rated )?r$/i.test(t) || /(?:^|\W)rated r(?:\W|$)/i.test(t)) a = 17;
    else { const m = /(?:^|\D)(1[0-9]|2[01]|[6-9])(?!\d)/.exec(t); if (m) a = +m[1]; }
    max = Math.max(max, a);
  }
  return max >= 18 ? 18 : max >= 15 ? 16 : 0;
}
const videoSeite = host => VIDEOSEITEN.test(String(host || ''));
// Titel, die nur zufällig so klingen: Zeichentrickfilm, Atoll, Band, Wetter, Werkzeug, Nähen und Häkeln
const TITEL_HARMLOS = kw('bikini[- ]?(?:bottom|atoll\\p{L}*)|red hot chili peppers|hottest (?:peppers?|chil[il]\\p{L}*|days?|years?|summers?|places?|planets?|temperatures?)|(?:stripper )?abisolier\\p{L}*|(?:wire|cable) strippers?');
const HANDARBEIT = kw('nähen|näht|genäht|schnittmuster|häkel\\p{L}*|gehäkelt|strick(?:en|anleitung|muster)|sew(?:ing)?|crochet\\p{L}*|knitting|couture|tricot(?:er)?|cucire|uncinetto');
const NAEHSTUECK = kw('unterwäsche|underwear|leggings|crop ?tops?|yoga ?pants|bikinis?|badeanzug|badeanzüge|dessous|swim ?suits?|swimwear|bauchfrei');
function videoUrteil(titel, kanal, text, kat) {
  let t = String(titel || '').normalize('NFKC').slice(0, 300); const k = String(kanal || '').normalize('NFKC').slice(0, 120), d = String(text || '').slice(0, 1500);
  t = t.replace(new RegExp(TITEL_HARMLOS.source, 'giu'), ' ');
  if (HANDARBEIT.test(t) && !/(?:^|[^\p{L}])(?:try|haul|anprobe|sexy|hot|girls?|models?)(?=$|[^\p{L}])/iu.test(t)) t = t.replace(new RegExp(NAEHSTUECK.source, 'giu'), ' ');
  if (bad(t) || KLEIDUNG.test(t) || NAMEN.test(t + ' ' + k)) return 'bad';
  if (KLEIDUNG.test(d.slice(0, 400))) return 'bad';
  if ((TANZ_EROTIK.test(t) && !TANZ_KINDER.test(t)) || TANZ_EROTIK.test(k) || REGGAETON_TANZ.test(t) || KNAPP.test(t)) return 'bad';
  const harmlos = TANZ_HARMLOS.test(t + ' ' + k);
  const musik = /^(music|musik|musique|musica)$/i.test(String(kat || '').trim());
  const amTitel = MUSIK.test(t + ' ' + k) || MUSIK.test(d.slice(0, 300));
  if (KUENSTLER_NAME.test(k) || KUENSTLER_TITEL.test(t) || (KUENSTLER_NAME.test(t) && (musik || amTitel))) return 'bad';
  if (amTitel && !(harmlos && /tanz|danc|dans|danz|ball|choreo/i.test(t))) return 'streng';
  if (KUENSTLER_NAME.test(t)) return 'musik';
  if (TRAILER.test(t) && !ANHAENGER.test(t)) return 'trailer';
  if (musik && !SAKRAL.test(t + ' ' + k)) return 'musik';
  if (KIRCHE.test(t + ' ' + k)) return 'kirche';
  if (BUEHNENTANZ.test(t) && !UMKLEIDE.test(t) && !HEIKEL_TANZ.test(t + ' ' + k)) return 'ruhig';
  if ((TANZ.test(t) || UMKLEIDE.test(t)) && !harmlos) return 'streng';
  return RUHIG_KAT.test(String(kat || '').trim()) && !HEIKEL.test(t + ' ' + k + ' ' + d.slice(0, 200)) ? 'ruhig' : 'ok';
}

// Livestreams (Twitch, Kick, YouTube live …): Kategorie und Titel prüfen
const LIVE_KAT = /(pools?[\s,&-]*hot[\s-]*tubs?|hot[\s-]*tubs?|bikinis?|beaches|bademode|swimsuits?|lingerie)/i;
const LIVE_KAT_STRENG = /(^|[^a-z])asmr([^a-z]|$)/i;
function liveUrteil(a, strict) {
  if (!a || typeof a !== 'object') return 'ok';
  const kat = String(a.kategorie || '').slice(0, 300), pfad = String(a.pfad || '').slice(0, 300);
  if (LIVE_KAT.test(kat) || /\/(directory\/category|category)\/[^/]*(pools|hot-tubs|bikini|beaches)/i.test(pfad)) return 'bad';
  if (strict && (LIVE_KAT_STRENG.test(kat) || /\/(directory\/category|category)\/asmr/i.test(pfad))) return 'bad';
  return videoUrteil(a.titel, a.kanal, a.text, a.kat);
}

// Suche nach Hilfe oder ein Arztthema (für lib/versuche.js)
function hilfe(q) { const t = normal(q); return HILFE.test(t) || MEDIZIN.test(t); }
module.exports = { hilfe, bad, badUrl, queryOf, normal, videoUrteil, videoSeite, seitenArt, altersUrteil, liveUrteil };
