// Textprüfung für Mails, PDFs und Dokumente: ERZEUGT aus chrome-erweiterung/src/content.js (build/textfilter-erzeugen.js), nicht von Hand ändern
'use strict';
const shopPage = false;
const B = '(?:^|[^\\p{L}])';
const E = '(?=$|[^\\p{L}])';
const rx = words => new RegExp(B + '(' + words.join('|') + ')' + E, 'giu');
const EXPLICIT = rx(['porn\\p{L}*', 'porno\\p{L}*', 'pornogra\\p{L}*', 'xxx', 'hentai', 'nsfw', 'sex(?:video|film|cam|chat|kontakt|date|treff|shop|spielzeug|toy|tape)\\p{L}*',
  'camgirl\\p{L}*', 'onlyfans', 'fansly', 'blowjob\\p{L}*', 'handjob\\p{L}*', 'gangbang\\p{L}*', 'masturb\\p{L}*', 'selbstbefriedig\\p{L}*', 'onanie\\p{L}*',
  'orgasm\\p{L}*', 'orgasmus', 'dildo\\p{L}*', 'vibrator\\p{L}*', 'sextoy\\p{L}*', 'erotikfilm\\p{L}*', 'nacktbild\\p{L}*', 'nacktfoto\\p{L}*', 'nacktvideo\\p{L}*',
  'nudes', 'sexting', 'cumshot\\p{L}*', 'creampie', 'fick\\p{L}*', 'bumsen', 'pussy', 'titten', 'threesome', 'gruppensex', 'analsex', 'oralsex', 'sexstellung\\p{L}*',
  'stellungen im bett', 'kamasutra', 'swinger\\p{L}*', 'bdsm', 'fetisch\\p{L}*', 'fetish\\p{L}*', 'callgirl\\p{L}*', 'bordell\\p{L}*', 'strip-?club\\p{L}*',
  'sexarbeit\\p{L}*', 'prostituierte\\p{L}*', 'seitensprung\\p{L}*', 'sexdate\\p{L}*', 'one-night-stand\\p{L}*', 'hookup\\p{L}*', 'baise\\p{L}*', 'salope\\p{L}*',
  'scopa(?:re|ta)', 'sesso orale', 'pompino', 'fellation\\p{L}*', 'partouze\\p{L}*', 'échangis\\p{L}*', 'branlette\\p{L}*', 'spogliarell\\p{L}*', 'film porno\\p{L}*', 'milf', 'nackt(?:e|en|er)? frauen', 'nackt(?:e|en|er)? männer', 'oben-?ohne', 'topless', 'striptease', 'lapdance',
  'heisse singles', 'heiße singles', 'hot singles', 'sexy singles', 'casual dating', 'erotische abenteuer', 'diskrete abenteuer', 'diskrete treffen', 'unverbindliche treffen', 'affäre finden',
  'busenblitzer', 'nippelblitzer', 'nip slip', 'nip-slip', 'upskirt', 'wardrobe malfunction',
  'thirst trap\\p{L}*', 'oben ohne',
  'stöhnt\\p{L}*', 'stöhnen', 'moan\\p{L}*', 'liebesspiel\\p{L}*', 'vorspiel', 'foreplay', 'quickie', 'wollust', 'lustvoll\\p{L}*', 'tabulos\\p{L}*', 'zieht sich aus', 'zog sich aus', 'entkleid\\p{L}*', 'undress\\p{L}*',
  'gémi\\p{L}*', 'déshabill\\p{L}*', 'gemit\\p{L}*', 'spogliat\\p{L}*', 'perizoma', 'scollatissim\\p{L}*',
  // weitere Sprachen (21.12.): Spanisch, Portugiesisch, Niederländisch, Polnisch, Russisch, Türkisch
  'follar\\p{L}*', 'mamada\\p{L}*', 'putas', 'mujer(?:es)? desnudas?', 'chicas desnudas', 'sexo (?:oral|anal|gratis|en vivo|ao vivo)', 'buceta\\p{L}*', 'boquete\\p{L}*', 'putaria', 'mulher(?:es)? nuas?', 'naakte (?:vrouwen|meiden|mannen)', 'neuken', 'pijpbeurt\\p{L}*',
  'ruchanie', 'cipk\\p{L}*', 'nagie (?:kobiety|dziewczyny)', 'порн\\p{L}*', 'минет\\p{L}*', 'шлюх\\p{L}*', 'трах\\p{L}*', 'голые (?:девушки|женщины)', 'sikiş\\p{L}*', 'çıplak (?:kadın|kız)\\p{L}*',
  'nudify', 'deepnude', 'undress ai', 'clothoff', 'sexszene\\p{L}*', 'nacktszene\\p{L}*', 'sex scenes?', 'nude scenes?']);
// Schriften ohne Leerzeichen (Japanisch, Chinesisch, Koreanisch): ohne Wortgrenzen zählen
const EXPLICIT_CJK = /(エロ動画|エロ画像|アダルト動画|セックス|ポルノ|無修正|色情|做爱|黄片|成人视频|成人影片|裸照|야동|섹스|포르노)/gu;
const SEXUAL = rx(['sex', 'sexy', 'sexuell\\p{L}*', 'sexual\\p{L}*', 'sexe', 'sexuel\\p{L}*', 'sesso', 'sessual\\p{L}*', 'libertin\\p{L}*', 'luxure', 'lussuria', 'seins', 'tette', 'puttan\\p{L}*', 'amante', 'amants?', 'coquin\\p{L}*', 'chaude?s?', 'lewd', 'sexleben', 'liebesleben', 'geschlechtsverkehr', 'erotik\\p{L}*', 'erotisch\\p{L}*', 'erotic\\p{L}*', 'érotique',
  'erotico', 'nackt\\p{L}*', 'naked', 'nude', 'nudity', 'nu(?:e|es)', 'nudo', 'nuda', 'escort\\p{L}*', 'prostitu\\p{L}*', 'rotlicht\\p{L}*', 'stripper\\p{L}*', 'affäre\\p{L}*',
  'liebhaber\\p{L}*', 'geliebte\\p{L}*', 'dessous', 'lingerie', 'reizwäsche', 'unterwäsche', 'bikini\\p{L}*', 'freizügig\\p{L}*', 'verführ\\p{L}*', 'seduc\\p{L}*',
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
const HART = new RegExp('(?:^|[^\\p{L}])(xxx|hentai|nsfw|camgirl\\p{L}*|onlyfans|fansly|blowjob\\p{L}*|handjob\\p{L}*|gangbang\\p{L}*|cumshot\\p{L}*|creampie|milf|dildo\\p{L}*|pussy|titten|threesome|gruppensex|analsex|oralsex|sexvideo\\p{L}*|sexfilm\\p{L}*|sexcam\\p{L}*|nacktbild\\p{L}*|nacktvideo\\p{L}*|nudes|striptease|lapdance|fick\\p{L}*|bumsen)(?=$|[^\\p{L}])', 'giu');
const hartZahl = t => (normText(t).match(HART) || []).length;
const HELP = /(hilf\p{L}*|helfen|gegen|loskommen|los\s?werden|aufhören|aufhoeren|überwind\p{L}*|befrei\p{L}*|sucht\p{L}*|süchtig\p{L}*|abhängig\p{L}*|entzug\p{L}*|rückfall\p{L}*|ausstieg|ausweg|selbsthilfe|anonyme|therapie\p{L}*|beratung\p{L}*|keusch\p{L}*|reinheit|beichte|nofap|quit\p{L}*|stop(?:p(?:en)?)?|overcom\p{L}*|recover\p{L}*|addict\p{L}*|how to stop|break free|freedom from|aide|aiuto|arrêter|smettere|sortir de|uscire da|dépendance|dipendenza|help)/iu;
const WEAK = /^(heiss\p{L}*|hot|lust|flirt\p{L}*|dating|im bett|nacht mit|intim\p{L}*|sinnlich\p{L}*|leidenschaftlich\p{L}*|bikini\p{L}*|unterwäsche|geil\p{L}*|chaude?s?|coquin\p{L}*|seins|amante|amants?|begehren|desire|désir|desiderio|curves|flaunt\p{L}*|sizzling|provocative|revealing|sheer|aufs bett|ins bett|into bed|onto the bed|on the bed|prickelnd\p{L}*|tanga\p{L}*|thong\p{L}*|bollent\p{L}*|provocant\p{L}*|excité\p{L}*|eccitat\p{L}*|ausgezogen|erregt\p{L}*)$/iu;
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
function scoreText1(t) {
  const ex = count(EXPLICIT, t) + count(EXPLICIT_CJK, t);
  const all = [...t.matchAll(SEXUAL)].map(m => m[1].toLowerCase()).filter(w => !(shopPage && SHOP_OK.test(w)));
  const strong = all.filter(w => !WEAK.test(w)).length;
  const weak = all.length - strong;
  const ctx = count(CONTEXT, t);
  return { ex, sex: strong + (strong || ex ? weak : 0), ctx };
}
function topicVerdict(sc, strict) {
  // ernsthafte Auseinandersetzung: viel sachlicher Zusammenhang, wenig Eindeutiges
  if (sc.ctx >= 3 && sc.ex <= 2) return false;
  if (sc.ex >= 1) return true;
  return sc.sex >= (strict ? 2 : 4);
}


function bad(text, strict) { return topicVerdict(scoreText(String(text || '').slice(0, 100000)), strict); }
module.exports = { bad, scoreText };
