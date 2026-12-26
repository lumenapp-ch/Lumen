// Textprüfung für Mails, PDFs und Dokumente: ERZEUGT aus chrome-erweiterung/src/content.js (build/textfilter-erzeugen.js), nicht von Hand ändern
'use strict';
const shopPage = false;
const B = '(?:^|[^\\p{L}])';
const E = '(?=$|[^\\p{L}])';
const rx = words => new RegExp(B + '(' + words.join('|') + ')' + E, 'giu');
const EXPLICIT = rx(['porn\\p{L}*', 'porno\\p{L}*', 'pornogra\\p{L}*', 'xxx', 'hentai', 'nsfw', 'sex(?:video|film|cam|chat|kontakt|date|treff|shop|spielzeug|toy|tape)\\p{L}*',
  'camgirl\\p{L}*', 'onlyfans', 'fansly', 'blowjob\\p{L}*', 'handjob\\p{L}*', 'gangbang\\p{L}*', 'masturb\\p{L}*', 'selbstbefriedig\\p{L}*', 'onanie\\p{L}*',
  'orgasm\\p{L}*', 'orgasmus', 'dildo\\p{L}*', 'vibrator\\p{L}*', 'sextoy\\p{L}*', 'erotikfilm\\p{L}*', 'nacktbild\\p{L}*', 'nacktfoto\\p{L}*', 'nacktvideo\\p{L}*',
  'nudes', 'sexting', 'cumshot\\p{L}*', 'creampie', 'fick(?!er(?:t|s)|ett|ensch|l|el)\\p{L}*', 'gefickt\\p{L}*', 'bumsen', 'pussy', 'titten', 'threesome', 'gruppensex', 'analsex', 'oralsex', 'sexstellung\\p{L}*',
  'stellungen im bett', 'kamasutra', 'swinger\\p{L}*', 'bdsm', 'fetisch\\p{L}*', 'fetish\\p{L}*', 'callgirl\\p{L}*', 'escort[- ]?(?:agentur\\p{L}*|damen?|girls?|lad(?:y|ys|ies))', 'bordell\\p{L}*', 'strip-?club\\p{L}*',
  'sexarbeit\\p{L}*', 'prostituierte\\p{L}*', 'seitensprung\\p{L}*', 'sexdate\\p{L}*', 'one-night-stand\\p{L}*', 'hookup\\p{L}*', 'bais(?:e|é|ée|ent|eur|euse)s?', 'salope\\p{L}*',
  'scopa(?:re|ta)', 'sesso orale', 'pompino', 'fellation\\p{L}*', 'partouze\\p{L}*', 'échangis\\p{L}*', 'branlette\\p{L}*', 'spogliarell\\p{L}*', 'film porno\\p{L}*', 'milf', 'nackt(?:e|en|er)? frauen', 'nackt(?:e|en|er)? männer', 'oben-?ohne', 'topless', 'striptease', 'lapdance',
  'heisse singles', 'heiße singles', 'hot singles', 'sexy singles', 'casual dating', 'erotische abenteuer', 'diskrete abenteuer', 'unverbindliche treffen', 'affäre finden',
  'busenblitzer', 'nippelblitzer', 'nip slip', 'nip-slip', 'upskirt', 'wardrobe malfunction',
  'thirst trap\\p{L}*', 'oben ohne',
  'liebesspiel\\p{L}*', 'foreplay', 'tabulos\\p{L}*', '(?:zieht|zog) sich (?:nackt |ganz |komplett )?aus(?=\\s*(?:$|[.!?,:;]|und |für |vor ))',
  'undress(?:es|ing)? (?:her|him|any|girls?|women|woman|people|photos?)', 'entkleidet (?:sie|ihn|frauen|mädchen)', 'perizoma', 'scollatissim\\p{L}*',
  // weitere Sprachen (21.12.): Spanisch, Portugiesisch, Niederländisch, Polnisch, Russisch, Türkisch
  'follar\\p{L}*', 'mamada\\p{L}*', 'putas', 'mujer(?:es)? desnudas?', 'chicas desnudas', 'sexo (?:oral|anal|gratis|en vivo|ao vivo)', 'buceta\\p{L}*', 'boquete\\p{L}*', 'putaria', 'mulher(?:es)? nuas?', 'naakte (?:vrouwen|meiden|mannen)', 'neuken', 'pijpbeurt\\p{L}*',
  'ruchanie', 'cipk\\p{L}*', 'nagie (?:kobiety|dziewczyny)', 'порн\\p{L}*', 'минет\\p{L}*', 'шлюх\\p{L}*', 'трах(?!е[ияйюе])\\p{L}*', 'голые (?:девушки|женщины)', 'sikiş\\p{L}*', 'çıplak (?:kadın|kız)\\p{L}*',
  'nudify', 'deepnude', 'undress ai', 'clothoff', 'sexszene\\p{L}*', 'nacktszene\\p{L}*', 'sex scenes?', 'nude scenes?']);
// Schriften ohne Leerzeichen (Japanisch, Chinesisch, Koreanisch): ohne Wortgrenzen zählen
const EXPLICIT_CJK = /(エロ動画|エロ画像|アダルト動画|セックス|ポルノ|無修正|色情|做爱|黄片|成人视频|成人影片|裸照|야동|섹스|포르노)/gu;
const SEXUAL = rx(['vorspiel', 'moan(?:s|ed|ing)?', 'quickies?', 'wollust\\p{L}*', 'lustvoll\\p{L}*', 'diskrete treffen', 'stöhnt\\p{L}*', 'stöhnen', 'entkleid\\p{L}*', 'undress(?:es|ing)?', 'gémiss\\p{L}*', 'gemit\\p{L}*', 'déshabill\\p{L}*', 'spogliat[aoie]', 'sex', 'sexy', 'sexuell\\p{L}*', 'sexual\\p{L}*', 'sexe', 'sexuel\\p{L}*', 'sesso', 'sessual\\p{L}*', 'libertin\\p{L}*', 'luxure', 'lussuria', 'seins', 'tette', 'puttan\\p{L}*', 'amante', 'amants?', 'coquin\\p{L}*', 'chaude?s?', 'lewd', 'sexleben', 'liebesleben', 'geschlechtsverkehr', 'erotik\\p{L}*', 'erotisch\\p{L}*', 'erotic\\p{L}*', 'érotique',
  'erotico', 'nackt(?!schneck|mull|samer)\\p{L}*', 'naked', 'nude', 'nudity', 'nu(?:e|es)', 'nudo', 'nuda', 'escort(?!ed|ing)\\p{L}*', 'prostitu\\p{L}*', 'rotlicht\\p{L}*', 'stripper\\p{L}*', 'affäre\\p{L}*',
  'liebhaber\\p{L}*', 'geliebte\\p{L}*', 'dessous', 'lingerie', 'reizwäsche', 'unterwäsche', 'bikini\\p{L}*', 'freizügig(?!keit)\\p{L}*', 'verführ\\p{L}*', 'seduc\\p{L}*',
  'séduction', 'lust', 'lüstern\\p{L}*', 'leidenschaftlich\\p{L}*', 'liebesnacht\\p{L}*', 'intim\\p{L}*', 'sinnlich\\p{L}*', 'playboy', 'sexsymbol\\p{L}*', 'busen', 'brüste',
  'boobs', 'tits', 'heiss\\p{L}*', 'hot', 'horny', 'geil\\p{L}*', 'flirt\\p{L}*', 'dating', 'nacht mit', 'im bett', 'zieht blank', 'blank zieht', 'hüllen fallen', 'lässt die hüllen fallen',
  'knapp(?:e|en|er|es|sten)? bikini\\p{L}*', 'tiny bikini\\p{L}*', 'skimpy', 'string-?bikini\\p{L}*', 'micro-?bikini\\p{L}*', 'braless', 'see-through', 'durchsichtig(?:e|en|er|es)? (?:kleid|oberteil|top|bluse)', 'little to the imagination', 'wenig der fantasie', 'wenig der phantasie',
  'lasziv\\p{L}*', 'aufreizend\\p{L}*', 'begierde', 'begehren', 'erregt\\p{L}*', 'erregung', 'entblöss\\p{L}*', 'entblöß\\p{L}*', 'ausgezogen', 'prickelnd\\p{L}*', 'knackpo', 'nippel\\p{L}*', 'dekolleté\\p{L}*', 'dekollete\\p{L}*', 'tanga\\p{L}*', 'aufs bett', 'ins bett', 'nackte[nr]? haut',
  'steamy', 'sultry', 'racy', 'raunchy', 'busty', 'cleavage', 'sheer', 'aroused', 'arousal', 'desire', 'bare skin', 'curves', 'flaunt\\p{L}*', 'sizzling', 'provocative', 'revealing', 'thong\\p{L}*', 'into bed', 'onto the bed', 'on the bed',
  'sensuel\\p{L}*', 'torride\\p{L}*', 'décolleté\\p{L}*', 'aguicheu\\p{L}*', 'excité\\p{L}*', 'désir', 'sensual\\p{L}*', 'provocant\\p{L}*', 'scollatura', 'bollent\\p{L}*', 'eccitat\\p{L}*', 'desiderio',
  'sexo', 'seks\\p{L}*', 'секс\\p{L}*', 'desnud\\p{L}*', 'nuas?', 'pelad[ao]s?', 'gostos[ao]s?', 'naakt\\p{L}*', 'geile', 'nag(?:ie|a|i|o)', 'голая', 'голые', 'эроти\\p{L}*', 'çıplak\\p{L}*', 'unbekleidet\\p{L}*', 'undressed', 'unclothed', 'scantily']);
const CONTEXT = rx(['kirche\\p{L}*', 'glaube\\p{L}*', 'theolog\\p{L}*', 'keusch\\p{L}*', 'katechismus', 'enthaltsam\\p{L}*', 'papst', 'seelsorge\\p{L}*', 'beichte', 'sünde\\p{L}*',
  'bibel\\p{L}*', 'gebet\\p{L}*', 'aufklärung\\p{L}*', 'sexualkunde', 'sexualerziehung', 'prävention\\p{L}*', 'sucht\\p{L}*', 'abhängigkeit\\p{L}*', 'therapie\\p{L}*', 'missbrauch\\p{L}*',
  'kinderschutz\\p{L}*', 'jugendschutz\\p{L}*', 'opfer\\p{L}*', 'beratung\\p{L}*', 'hilfe', 'medizin\\p{L}*', 'gesundheit\\p{L}*', 'studie\\p{L}*', 'forschung\\p{L}*', 'gericht\\p{L}*',
  'urteil\\p{L}*', 'strafe', 'verurteil\\p{L}*', 'menschenhandel\\p{L}*', 'addiction', 'recovery', 'prevention', 'chastity', 'catholic', 'katholisch\\p{L}*', 'église', 'chiesa', 'catholique', 'cattolic\\p{L}*', 'théolog\\p{L}*', 'teolog\\p{L}*', 'prière', 'preghiera', 'confession', 'confessione', 'chasteté', 'castità', 'dépendance', 'dipendenza', 'prévention', 'prevenzione', 'thérapie', 'terapia', 'abus', 'abuso', 'church', 'bible', 'bibbia', 'prayer', 'therapy', 'research', 'recherche', 'ricerca',
  'impf\\p{L}*', 'hpv', 'krebs\\p{L}*', 'vaccin\\p{L}*', 'cancer', 'tumor\\p{L}*', 'arzt', 'ärztin', 'patient\\p{L}*', 'kunst\\p{L}*', 'gemälde\\p{L}*', 'museum', 'museen', 'renaissance', 'barock\\p{L}*', 'skulptur\\p{L}*', 'statue\\p{L}*', 'maler\\p{L}*', 'fresk\\p{L}*', 'painting\\p{L}*', 'sculpture\\p{L}*', 'art history', 'musée', 'peinture\\p{L}*', 'museo', 'dipint\\p{L}*', 'scultur\\p{L}*', 'affresc\\p{L}*']);
const count = (re, t) => (t.match(re) || []).length;
// „heiss", „hot", „lust" usw. zählen nur, wenn zugleich ein sexuelles Thema da ist
// Suche nach Hilfe: «was hilft gegen …», «loskommen von …», «Sucht überwinden»
const HELP_STARK = /(porno?sucht|pornografiesucht|sexsucht|porn(?:ography)? addiction|pornoabhängig\p{L}*|frei von porn\p{L}*|freiheit von porn\p{L}*|porno-?frei|porn-?free|loskommen|ausstieg|aufhören|aufhoeren|quit porn|stop porn|nofap|recovery|rückfall|keusch\p{L}*|reinheit|befrei\p{L}*|freedom from|break free|dépendance|dipendenza|addiction)/iu;
const HART = new RegExp('(?:^|[^\\p{L}])(xxx|hentai|nsfw|camgirl\\p{L}*|onlyfans|fansly|blowjob\\p{L}*|handjob\\p{L}*|gangbang\\p{L}*|cumshot\\p{L}*|creampie|milf|dildo\\p{L}*|pussy|titten|threesome|gruppensex|analsex|oralsex|sexvideo\\p{L}*|sexfilm\\p{L}*|sexcam\\p{L}*|nacktbild\\p{L}*|nacktvideo\\p{L}*|nudes|striptease|lapdance|fick(?!er(?:t|s)|ett|ensch|l|el)\\p{L}*|bumsen|salope\\p{L}*|fellation\\p{L}*|partouze\\p{L}*|pompin\\p{L}*)(?=$|[^\\p{L}])', 'giu');
const hartZahl = t => (normText(t).match(HART) || []).length;
const hartArten = t => new Set([...normText(t).matchAll(HART)].map(m => m[1].toLowerCase())).size;
const HELP = /(hilf\p{L}*|helfen|gegen|loskommen|los\s?werden|aufhören|aufhoeren|überwind\p{L}*|befrei\p{L}*|sucht\p{L}*|süchtig\p{L}*|abhängig\p{L}*|entzug\p{L}*|rückfall\p{L}*|ausstieg|ausweg|selbsthilfe|anonyme|therapie\p{L}*|beratung\p{L}*|keusch\p{L}*|reinheit|beichte|nofap|quit\p{L}*|stop(?:p(?:en)?)?|overcom\p{L}*|recover\p{L}*|addict\p{L}*|how to stop|break free|freedom from|aide|aiuto|arrêter|smettere|sortir de|uscire da|dépendance|dipendenza|help)/iu;
const WEAK = /^(vorspiel|moan(?:s|ed|ing)?|quickies?|lustvoll\p{L}*|diskrete treffen|stöhn\p{L}*|entkleid\p{L}*|undress\p{L}*|gémiss\p{L}*|gemit\p{L}*|déshabill\p{L}*|spogliat\p{L}*|affäre\p{L}*|geliebte\p{L}*|liebhaber\p{L}*|verführ\p{L}*|seduc\p{L}*|séduction|brüste|nag(?:ie|a|i|o)|nues|heiss\p{L}*|hot|lust|flirt\p{L}*|dating|im bett|nacht mit|intim\p{L}*|sinnlich\p{L}*|leidenschaftlich\p{L}*|bikini\p{L}*|unterwäsche|geil\p{L}*|chaude?s?|coquin\p{L}*|seins|amante|amants?|begehren|desire|désir|desiderio|curves|flaunt\p{L}*|sizzling|provocative|revealing|sheer|aufs bett|ins bett|into bed|onto the bed|on the bed|prickelnd\p{L}*|tanga\p{L}*|thong\p{L}*|bollent\p{L}*|provocant\p{L}*|excité\p{L}*|eccitat\p{L}*|ausgezogen|erregt\p{L}*)$/iu;
// Hilfe im Titel einer Seite: enger als HELP, denn «Frau sucht Mann», «gegen Langeweile» oder «nonstop» sind keine Hilfe
const HILFE_TITEL = new RegExp(B + '(hilf\\p{L}*|helfen|loskommen|los\\s?werden|aufhören|aufhoeren|überwind\\p{L}*|befrei\\p{L}*|\\p{L}+(?<!be|ge|ver|unter|er)sucht|sucht(?:hilfe|beratung|klinik|therapie|gefahr|prävention)\\p{L}*|süchtig\\p{L}*|abhängig\\p{L}*|entzug\\p{L}*|rückfall\\p{L}*|ausstieg|ausweg|selbsthilfe|anonyme|\\p{L}*therapie\\p{L}*|\\p{L}*beratung\\p{L}*|keusch\\p{L}*|reinheit|beichte|nofap|quit(?:ting|s)?|stop(?:p(?:en|t)?)?|gegen|overcom\\p{L}*|recover\\p{L}*|addict\\p{L}*|break free|freedom from|aide|aiuto|arrêter|smettere|sortir de|uscire da|dépendance|dipendenza|help)' + E, 'iu');
// In Kleidergeschäften sind diese Wörter normale Warengruppen
const SHOP_OK = /^(unterwäsche|dessous|lingerie|bikini\p{L}*)$/iu;
// Getarnte Schreibweisen vereinheitlichen (21.12.): unsichtbare Zeichen und weiche Trennstriche weg, Vollbreite- und
// Zierbuchstaben (NFKC), gemischte Wörter aus lateinischen und kyrillischen/griechischen Doppelgängern («рorn»),
// Ziffern in Wörtern («p0rn0»). Zusätzlich eine Fassung ohne Akzente («pörn», «pòrn»).
const UNSICHTBAR = /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]/g;
const DOPPEL = { а: 'a', в: 'b', е: 'e', ё: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x', і: 'i', ј: 'j', ѕ: 's', ԁ: 'd', ԛ: 'q', ԝ: 'w', α: 'a', β: 'b', ε: 'e', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x' };
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', '$': 's' };
function normText(t) {
  let x = String(t).normalize('NFKC').replace(UNSICHTBAR, '');
  // Wörter, die lateinische und kyrillische/griechische Buchstaben mischen
  x = x.replace(/[\p{L}\p{M}]+/gu, w => /[a-z]/i.test(w) && /[\u0370-\u03ff\u0400-\u04ff\u0500-\u052f]/.test(w) ? w.toLowerCase().replace(/./g, c => DOPPEL[c] || c) : w);
  // Ziffern und Zeichen mitten in Wörtern
  x = x.replace(/[\p{L}0-9@$]*\p{L}[\p{L}0-9@$]*/gu, w => /[0-9@$]/.test(w) ? w.replace(/[0134578@$]/g, c => LEET[c]) : w);
  return x;
}
const ohneAkzente = t => t.normalize('NFD').replace(/(?<![aou])\u0308|[\u0300-\u0307\u0309-\u036f]/giu, '').normalize('NFC');
function scoreText(t) {
  const a = scoreText1(normText(t)), oa = ohneAkzente(t) !== t ? scoreText1(ohneAkzente(normText(t))) : a;
  return { ex: Math.max(a.ex, oa.ex), sex: Math.max(a.sex, oa.sex), ctx: Math.max(a.ctx, oa.ctx) };
}
// Feste Wendungen, die nur zufällig so klingen: Automodell, Geleitschutz, Meisen, römische Zahl, französisch «dessous» (unten), Biologie
// Seit 26.12. auch: Geschlecht statt Sex («sex ratio», «de sexe masculin», «di sesso femminile»), Biologie, Recht und Gesundheit
// («sexuelle Gewalt», «sexual orientation»), nackt ohne nackte Menschen («blosses Auge», «ricettacolo è nudo»), feste Namen.
const HARMLOS = rx(['ford escort\\p{L}*', '(?:great|blue|coal|long-tailed|marsh|willow) tits?', 'xxx\\.? (?:ol[iy]mp\\p{L}*|lutz|jeux olympiques|giochi olimpici)',
  '(?:au|ci|en|là|par)[- ]dessous', 'dessous (?:de|du|des)(?! (?:dentelle|soie|femme|luxe))', 'sexualdimorph\\p{L}*', 'bikini-?atoll\\p{L}*', 'warenfetisch\\p{L}*', 'fetisch der ware',
  // Geschlecht
  'sex[- ](?:ratios?|determination|chromosomes?|hormones?|linked|offenders?|crimes?|education|discrimination|trafficking|change|differences?|characteristics|assigned|reassignment)', '(?:single|same|opposite|fair|either|both|other|biological|third|male|female)[- ]sex(?:es)?(?! (?:videos?|porn|scenes?|cams?|chat|part(?:y|ies)|stor(?:y|ies)|pics?))', '(?:age|race|gender|by|of|on|or) (?:and |or |the )?sex(?= (?:of|and|in|or|composition|distribution|from))', 'sex of (?:the|a|an) (?:bab(?:y|ies)|child(?:ren)?|fetus|foetus|animals?|individuals?|offspring|embryos?|person|patients?)', 'sex[- ]ratio',
  '(?:de|du|le|même|autre|beau|deuxième|troisième|chaque|leur|un|au) sexe (?:masculin|féminin|opposé|biologique|assigné|faible|fort|des? (?:bébé|enfant|personne|animau)\\p{L}*|du bébé|social)', 'sexes? (?:masculin|féminin|opposé|biologique|assigné|faible)e?s?', '(?:même|autre|beau|deuxième|troisième|deux|leur) sexes?', '(?:di|del|dell|il|lo|stesso|altro|entrambi i|proprio|gentil|terzo) sesso (?:femminile|maschile|opposto|debole|biologico|del (?:bambino|neonato|nascituro))', 'sesso (?:femminile|maschile|opposto|debole|biologico)', '(?:stesso|altro|gentil|terzo|cambio di) sesso',
  // Biologie, Recht, Gesundheit
  'sexual(?:ly)? (?:dimorph\\p{L}*|selection|abus\\p{L}*|assault\\p{L}*|harass\\p{L}*|violen\\p{L}*|offen[cs]es?|offenders?|misconduct|orientations?|identit\\p{L}*|health|reproduct\\p{L}*|reproduc\\p{L}*|matur\\p{L}*|systems?|minorit\\p{L}*|revolution|exploit\\p{L}*|crimes?|predators?|education|characteristics|differences|discrimination|ethics|morality|transmi\\p{L}*|functional|organs?|slavery)', 'a?sexual(?:ly)? (?:and |or )(?:asexual|gender|reproductive|domestic|physical|racial|emotional) \\p{L}*',
  '(?:physical|domestic|gender|child|mental|reproductive)(?:,| and| or) sexual(?:ly)? \\p{L}*', 'child sexual \\p{L}*', 'sexuell(?:e|en|er|es|em)? (?:gewalt\\p{L}*|belästig\\p{L}*|übergriff\\p{L}*|missbr\\p{L}*|nötigung\\p{L}*|orientierung\\p{L}*|identität\\p{L}*|gesundheit|fortpflanz\\p{L}*|vermehrung|selektion|selbstbestimm\\p{L}*|vielfalt|ausbeutung|minderheit\\p{L}*|bildung|aufklärung|misshandl\\p{L}*|integrität|straftat\\p{L}*|delikt\\p{L}*|gewalttat\\p{L}*|reproduktion|übertragbar\\p{L}*)', 'sexuell (?:missbrauch\\p{L}*|belästig\\p{L}*|übertrag\\p{L}*|genötigt\\p{L}*|misshandel\\p{L}*|orientier\\p{L}*)',
  'sexual(?:straft\\p{L}*|delikt\\p{L}*|hormon\\p{L}*|verbrech\\p{L}*|pheromon\\p{L}*|pädagog\\p{L}*|mediz\\p{L}*|organ\\p{L}*|kunde\\p{L}*|strafrecht\\p{L}*|täter\\p{L}*)', '(?:abus|violences?|agressions?|harcèlement|orientations?|identités?|santé|éducation|reproduction|maturité|dimorphisme|sélection|minorités?|crimin\\p{L}*|crimes?|délinquant\\p{L}*|exploitation|inconduites?|mutilations?|infractions?|réattribution|transmission|différences?|caractères?|libération|révolution|allégations d.inconduite) sexuel(?:le)?s?', '(?:sexistes?|physiques?|conjugales?|morales?|psychologiques?) et sexuel(?:le)?s?', 'sexuellement transmissibles?',
  '(?:abus[oi]|molesti[ae]|violenz[ae]|aggression[ei]|orientament[oi]|identità|salute|educazione|riproduzione|maturità|dimorfismo|selezione|minoranz[ae]|crimin[ei]|reat[oi]|sfruttamento|differenz[ae]|caratter[ie]|rivoluzione|organi|ormoni) sessual[ei]', '(?:fisica|psicologica|domestica),? (?:e |o )?sessuale', 'sessualmente (?:trasmissibil\\p{L}*|matur\\p{L}*)',
  // nackt ohne nackte Menschen
  'naked (?:eyes?|mole|truth|city|chef|gun|lunch|juice|barley|singularit\\p{L}*|short\\p{L}*|apes?|feet|hands|flames?|dna|ambition|aggression)', '(?:tympanum|stem|seeds?|skin) (?:is|are) naked', 'nude (?:colou?red|lipstick|shade|tone|heels|pumps|nails)', 'nackt(?:e|en|er|em|es)? (?:zahl\\p{L}*|tatsach\\p{L}*|existenz\\p{L}*|angst|panik|überleben|leben|gewalt|fels\\p{L}*|wand|wände|beton|boden|erde|füss\\p{L}*|füß\\p{L}*|händ\\p{L}*|auge\\p{L}*|wahrheit|gier|wahnsinn|hass|text|metall|stein)', 'nackt(?:nase\\p{L}*|same\\p{L}*|mull\\p{L}*|schneck\\p{L}*|kiem\\p{L}*|hund\\p{L}*|katz\\p{L}*|hafer|gerste)', '(?:œil|oeil|pieds?|mains?|épée|montagne|roche|terre|tête|sol) nue?s?', 'nue[- ]propri\\p{L}*', 'nus?[- ]pieds', '(?:occhi[oi]|pied[ie]|man[oi]|ricettacol[oi](?: è| sono)?|roccia|terra|testa|spada) nud[oiae]', 'nuda (?:propriet\\p{L}*|terra|roccia|verità)',
  'salopettes?', 'pornflakes', 'ficksburg', 'fickell?', 'pussy (?:riot|willow|cat|hat)s?', 'intimidat\\p{L}*', 'intimid(?:i\\p{L}*|ação|isch\\p{L}*)', 'geliebte[nrs]? (?:heimat|mutter|vater|kinder|familie|eltern|stadt|land|tochter|sohn|brüder|schwestern)', 'heiss(?:e|t|en|est)? (?:wie|ich|du|er|sie|es|das|die|der|den|dies\\p{L}*|willkommen)', 'hot (?:dogs?|springs?|water|chocolate|topics?|100|air|spots?|sauce|wheels|chili|rods?|weather|summers?|days?|meals?|plates?|tubs?|swap\\p{L}*|spicy)']);
const HARMLOS_OA = new RegExp(ohneAkzente(HARMLOS.source), 'giu'); // für die Fassung des Textes ohne Akzente
// «Escort» und «escorte» sind meist Geleitschutz (Marine, Polizei, Geschichte). Nur neben solchen Wörtern gelten sie als harmlos.
const GELEIT = rx(['escort\\p{L}*']);
const GELEIT_DA = new RegExp(B + '(destroyers?|carriers?|fighters?|cruisers?|convoys?|vessels?|ships?|fleets?|navy|naval|squadrons?|cavalry|infantry|troops|regiments?|brigades?|police|army|military|missions?|submarines?|guards?|prisoners?|bombers?|division|wing|security|motorcade|passengers?|staff|flotte|marine|kriegsschiff\\p{L}*|konvoi\\p{L}*|zerstörer\\p{L}*|polizei\\p{L}*|soldaten|navires?|convois?|destroyers?|croiseurs?|porte-avions|militaires?|soldats?|cavaliers?|cavalerie|gendarm\\p{L}*|sous-marins?|frégates?|roi|empereur)' + E, 'iu');
const GELEIT_NIE = new RegExp(B + '(girls?|lad(?:y|ies)|agenc(?:y|ies)|agentur\\p{L}*|damen?|models?|vip|incall|outcall|erotic\\p{L}*|erotik\\p{L}*|massage\\p{L}*|sexy|rates|honorar\\p{L}*|filles?|tarifs?|independent escorts?|escort service)' + E, 'iu');
function scoreText1(t) {
  t = t.replace(HARMLOS, ' ').replace(HARMLOS_OA, ' ');
  if (/escort/i.test(t) && GELEIT_DA.test(t) && !GELEIT_NIE.test(t)) t = t.replace(GELEIT, ' ');
  if (/\bMILF\b/.test(t) && /\bMoro|Mindanao|Philipp/i.test(t)) t = t.replace(/\bMILF\b/g, ' '); // Befreiungsfront auf den Philippinen
  const ex = count(EXPLICIT, t) + count(EXPLICIT_CJK, t);
  const all = [...t.matchAll(SEXUAL)].map(m => m[1].toLowerCase()).filter(w => !(shopPage && SHOP_OK.test(w)));
  const strong = all.filter(w => !WEAK.test(w)).length;
  const weak = all.length - strong;
  const ctx = count(CONTEXT, t);
  return { ex, sex: strong + (strong || ex ? weak : 0), ctx };
}
// KI-Dienste, die Menschen ausziehen, erotische KI-Chats und virtuelle Partner (23.12.): Solche Seiten werben harmlos klingend
// («Kleidung entfernen in Sekunden»). Gesperrt wird Thema plus Werbung für den Dienst; Berichte, Recht und Hilfe bleiben offen.
const KI_AUS = new RegExp(B + '(nudif\\p{L}*|undress\\p{L}*|deep ?nudes?|cloth(?:es)?-?off|cloth(?:es|ing)? remov(?:er|al)|kleider-?entferner|kleidungsentferner|déshabill\\p{L}*|spogli(?:a|are|ano|atore)' +
  '|(?:remov\\p{L}*|eras\\p{L}*) (?:\\p{L}+ ){0,2}(?:clothes|clothing)|(?:clothes|clothing) (?:\\p{L}+ ){0,2}remov\\p{L}*' +
  '|(?:kleider|kleidung) (?:\\p{L}+ ){0,4}(?:entfern\\p{L}*|auszieh\\p{L}*)|entfern\\p{L}* (?:\\p{L}+ ){0,5}(?:kleider|kleidung)|zieh(?:t|en)? (?:\\p{L}+ ){0,5}(?:personen|menschen|frauen|mädchen) aus' +
  '|(?:enlèv\\p{L}*|enlev\\p{L}*|retir\\p{L}*|supprim\\p{L}*) (?:\\p{L}+ ){0,2}vêtements|(?:togli\\p{L}*|rimuov\\p{L}*) (?:\\p{L}+ ){0,2}vestiti)' + E, 'giu');
const KI_PARTNER = new RegExp(B + '((?:ki|ai|ia|virtual|virtuelle[nr]?|virtuale)[- ](?:freund|freundin(?:nen)?|girlfriends?|boyfriends?|gf|waifus?|petites? amies?|copines?|fidanzat[aeio]|ragazz[ae])' +
  '|(?:petites? amies?|petit ami|copines?|fidanzat[aeio]|ragazz[ae]) (?:ia|ai|virtuelles?|virtuel|virtual[ei])|nsfw (?:ai|chat\\p{L}*|character\\p{L}*)|(?:erotic|erotisch\\p{L}*|érotique|erotic[oi]) (?:ai|ki|ia|roleplay|rollenspiel\\p{L}*|chatbots?))' + E, 'giu');
const KI_DA = new RegExp(B + '(ki|ai|ia|künstliche\\p{L}* intelligenz|artificial intelligence|intelligence artificielle|intelligenza artificiale)' + E, 'iu');
const KI_FREI = new RegExp(B + '(uncensored|unfiltered|without (?:any )?(?:filters?|limits|censorship)|no (?:filters?|limits|censorship)|spicy|unzensiert\\p{L}*|ohne (?:filter|zensur|tabus?|grenzen)|sans (?:filtre|censure|tabou|limite)s?|osée?s?|senza (?:filtri|censura|tabù|limiti)|piccant[ei]|18 ?\\+|\\+ ?18|ab 18|roleplay|rollenspiel\\p{L}*|jeux? de rôle|gioch?[oi] di ruolo)(?=$|[^\\p{L}])', 'giu');
const KI_WERBUNG = new RegExp(B + '(upload (?:a|an|any|your) (?:photo|image|picture)|(?:foto|bild) (?:hochladen|hoch)|(?:téléchargez|télécharge|importez|importe) (?:une|ta|votre) (?:photo|image)|carica (?:una|la tua) (?:foto|immagine)' +
  '|credits?|crédits?|crediti|in (?:\\p{L}+ )?(?:seconds|sekunden|secondi)|(?:quelques|pochi) second\\p{L}*|no sign[- ]?up|kein konto|ohne anmeldung|sans inscription|senza registrazione|try (?:it )?(?:now|free|for free|the best)|jetzt (?:testen|ausprobieren|chatten)|chat now|start chatting' +
  '|create your|erstelle (?:dir )?deine?n?|crée(?:z)? (?:ta|ton|votre)|crea (?:la tua|il tuo)|choose (?:her|his|your|body)|wähle (?:ihr\\p{L}*|aussehen|dein\\p{L}*)|chois(?:is|issez) (?:son|sa|ses|ta)|scegli (?:il|la|corpo|aspetto))' + E, 'giu');
const KI_SACHE = new RegExp(B + '(verb(?:ot|iet)\\p{L}*|gesetz\\p{L}*|strafbar\\p{L}*|anzeige|polizei\\p{L}*|staatsanwalt\\p{L}*|opfer\\p{L}*|betroffene\\p{L}*|untersuchung\\p{L}*|studien?|forsch\\p{L}*|fachleute|expert\\p{L}*|psycholog\\p{L}*|warn\\p{L}*|schul(?:e|en|er|ern)|schülerinn?e?n?|mitschüler\\p{L}*|eltern|opferhilfe|beratung\\p{L}*|abhängigkeit|einsamkeit' +
  '|bans?|banned|laws?|lawmakers?|lawsuit|bills?|police|victims?|researchers?|study|warns?|warned|schools?|parents|attorney|legislation|investigation|dependence' +
  '|interdi\\p{L}*|lois?|victimes?|plainte|écoles?|étude|chercheu\\p{L}*|amendes?|enquête|union européenne|viet[ao]\\p{L}*|vietate|divieto|legge|leggi|vittim[ae]|denunci\\p{L}*|polizia|garante|multe|scuol[ae]|genitori|unione europea)' + E, 'giu');
const KI_SACHWORT = new RegExp(B + '((?:fake|deepfake|ki|gefälschte[nrs]?|erzeugte[nrs]?)[- ](?:nackt(?:bild|foto|aufnahme)\\p{L}*|nudes?)|nackt(?:bild|foto)\\p{L}*|(?:nude|naked) (?:image|photo|picture)s?)' + E, 'giu');
// true = Seite wirbt für einen solchen Dienst
function kiDienst(head, body) {
  const t = head + ' \n ' + body.slice(0, 40000);
  const aus = count(KI_AUS, t), partner = count(KI_PARTNER, t);
  if (!aus && !partner) return false;
  if (!KI_DA.test(t) && !count(/nudif|deep ?nude|cloth(?:es)?-?off/giu, t)) return false;
  const werb = count(KI_WERBUNG, t), sache = count(KI_SACHE, t);
  if (!werb || sache > werb) return false;
  if (aus && (count(KI_AUS, head) || aus >= 2)) return true;
  return !!partner && (count(KI_PARTNER, head) > 0 || partner >= 3 || (partner >= 2 && count(KI_FREI, t) >= 2)) && (count(KI_FREI, t) > 0 || werb >= 2);
}
// Bericht, Recht oder Hilfe zum Thema: die Namen der Sache wegnehmen, den Rest normal beurteilen. min = nötige sachliche Wörter
function kiSauber(text, umfeld, min) {
  if (!count(KI_AUS, text) && !count(KI_PARTNER, text) && !count(KI_SACHWORT, text)) return text;
  const sache = count(KI_SACHE, umfeld);
  if (sache < min || sache <= count(KI_WERBUNG, umfeld)) return text;
  return text.replace(KI_AUS, ' ').replace(KI_PARTNER, ' ').replace(KI_SACHWORT, ' ');
}
function topicVerdict(sc, strict) {
  // ernsthafte Auseinandersetzung: viel sachlicher Zusammenhang, wenig Eindeutiges
  if (sc.ctx >= 3 && sc.ex <= 2) return false;
  if (sc.ex >= 1) return true;
  return sc.sex >= (strict ? 2 : 4);
}


function bad(text, strict) { const t = String(text || '').slice(0, 100000); return kiDienst('', t) || topicVerdict(scoreText(kiSauber(t, t, 2)), strict); }
module.exports = { bad, scoreText };
