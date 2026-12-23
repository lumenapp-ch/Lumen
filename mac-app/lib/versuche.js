// Notfall-Pause von selbst (Wunsch der Person 23.12.): Wer in kurzer Zeit mehrmals nach Eindeutigem sucht, bekommt zuerst
// eine Vorwarnung und dann dieselbe 12-Minuten-Pause wie mit dem Notfall-Knopf.
// Eindeutig zählt 1 (porno, bekannte Seiten), eine Suche in diese Richtung 0,5 (nackt, Filme ab 18). Ab 2 Vorwarnung, ab 3 Pause,
// gezählt innert 15 Minuten. Eigene kurze Listen, nicht der ganze Suchfilter: Was sonst gesperrt ist, zählt nicht von selbst.
// Gespeichert werden nur Uhrzeit und Punkte, nie der Suchbegriff oder die Adresse. Läuft auch am iPhone (JavaScriptCore).
'use strict';
/* global S */
const sf = typeof S !== 'undefined' && S && S.normal ? S : require('./suchfilter');
const FENSTER = 15 * 60000, DOPPELT = 60000, WARNUNG = 2, PAUSE = 3;
const wort = q => new RegExp('(?:^|[^\\p{L}\\p{N}])(?:' + q + ')(?=$|[^\\p{L}\\p{N}])', 'iu');

const EINDEUTIG = wort('\\p{L}*porno?(?:s|grafie|graf\\p{L}*|graph\\p{L}*|film\\p{L}*|video\\p{L}*|hub|seiten?|star\\p{L}*|tube|bilder|clips?)?|xxx|xnxx|xvideos|xhamster|youporn|redtube|spankbang|chaturbate|stripchat|nhentai|rule ?34|hentai|' +
  'sex ?(?:videos?|films?|filme[n]?|clips?|movies?|bilder|cams?|tapes?|seiten|chats?)|(?:vid[ée]os?|films?) (?:de |di )?(?:sexe|sesso|hot|hard|osés?)|blow ?jobs?|gang ?bang|creampie|cumshot|' +
  'ficken|nackt(?:videos?|bilder|fotos?|filme)|(?:videos?|bilder|fotos?|pics?|photos?) (?:von )?nackte[nr]? (?:frauen|mädchen|girls)|nude ?(?:pics?|photos?|videos?|girls|women)|naked (?:girls|women)|nudes|' +
  'femmes? nues?|filles? nues?|donne nude|ragazze nude|donna nuda');
const RICHTUNG = wort('nackt(?:e|en|er|es|heit)?|naked|nudes?|nudity|nue?s?|nud[oaie]|topless|oben ohne|sexy|erotik\\p{L}*|erotisch\\p{L}*|erotic\\p{L}*|[ée]roti(?:que|co|ca|ci|che|smo|sme)s?|' +
  'hei(?:ss|ß)e (?:filme|videos|clips|girls|frauen|bilder|szenen)|hot (?:girls?|women|videos?|movies?|scenes?|babes?)|filles? sexy|ragazze sexy|' +
  '(?:filme?|videos?|serien?|movies?|films?|series) ?(?:ab|over|für|fuer|for|for over)? ?(?:18|18 ?\\+|\\+ ?18|achtzehn|erwachsene|adults?)|(?:18 ?\\+|\\+ ?18|fsk ?18|adults? only|adults?) (?:filme?|videos?|movies?|films?|serien?|series)|' +
  'films? (?:pour adultes|interdits?(?: aux)?(?: moins de)?(?: 18)?(?: ans)?)|(?:film|video) (?:per adulti|vietat[oi](?: ai)?(?: minori)?(?: di)?(?: 18)?(?: anni)?)|' +
  'sex ?szenen?|sexsc?enen?|sex scenes?|sc[èe]nes? (?:de sexe|sexuelles?|os[ée]es?|di sesso|hot)|striptease|strip(?:perin|perinnen|club)|sexe|sesso|sex');

// Kunst, Medizin, Redewendungen, Fragen zur Sache, Schutz und Hilfe zählen nie
const SACHE = wort('bedeut\\p{L}*|bedeutet|definition|definizione|d[ée]finition|meaning|signifi\\p{L}*|was (?:ist|sind|heisst|heißt)|what (?:is|does)|qu.est[ -]ce|cos.?[eè]|unterschied|gesetz\\p{L}*|recht\\p{L}*|laws?|legal|loi|legge|jugendschutz\\p{L}*|altersfreigabe\\p{L}*|' +
  'statisti\\p{L}*|studien?|study|studies|[ée]tudes?|studi|wissenschaft\\p{L}*|forschung\\p{L}*|nachrichten|news|artikel|wikipedia|duden|übersetz\\p{L}*|traduc\\p{L}*|translat\\p{L}*|auswirkung\\p{L}*|folgen|schädlich\\p{L}*|effects?|effets?|effetti|gehirn|brain|cerveau|cervello|' +
  'block\\p{L}*|sperr\\p{L}*|filter\\p{L}*|bloque\\p{L}*|blocc\\p{L}*|kindersicherung|eltern|kinder|parental\\p{L}*|parents?|genitori|aufklärung|bibel|bible|bibbia|kirche|church|[ée]glise|chiesa|sünde|sin|p[ée]ch[ée]|peccato|beichte\\p{L}*|theologie|katech\\p{L}*|' +
  'kunst\\p{L}*|k[üu]nstler\\p{L}*|gem[äa]lde|maler\\p{L}*|malen|zeichn\\p{L}*|skulptur\\p{L}*|statue[ns]?|museum|museo|mus[ée]e|galerie|arts?|artists?|painting\\p{L}*|sculpture\\p{L}*|drawing|peint\\p{L}*|tableau|dessin|pittura|scultur\\p{L}*|quadro|disegno|arte|michelangelo|botticelli|rodin|rubens|klimt|schiele|tizian|modigliani|david|venus|akt(?:malerei|zeichnen|zeichnung)|antike|renaissance');
const WENDUNG = wort('nackte[nrs]? (?:wahrheit|tatsachen?|zahlen|angst|panik|leben|überleben|gewalt|wahnsinn|beton|wand|wände|füsse|füße|fels|felsen|boden|erde|existenz|armut|kanone|pistole|auge)|(?:mit|vom) (?:blossem|bloßem|nacktem) auge|(?:der|die|das) nackte (?:affe|kanone|könig|kaiser)|' +
  'naked (?:truth|eye|bikes?|gun|juice|mole|ape|lunch|wines|cakes?|chicken|domain|short|and afraid|emperor)|nude (?:lipstick|lippenstift|farbe|color|colour|shades?|nails?|nagellack|heels?|schuhe|töne|look|make ?up|palette|eyeshadow|pumps)|(?:lippenstift|nagellack|nägel|nails|lipstick|pumps|kleid|dress|schuhe) nude|' +
  '(?:mise?s?|mettre|met|mettent) [àa] nue?|(?:[àa] )?l.(?:oeil|œil) nu|pieds? nus?|torse nu|t[êe]te nue|nue[- ]?propri[ée]t\\p{L}*|a occhio nudo|occhio nudo|mett\\p{L}* a nudo|messa a nudo|nuda propriet\\p{L}*|nudo proprietari\\p{L}*|a piedi nudi|piedi nudi|a mani nude|verità nuda|nuda verità|' +
  'nu (?:metal|jazz|disco|skin|shu|soul)|xxx (?:lutz|olympi\\p{L}*|super bowl)|triple xxx|(?:größe|grösse|size|taglia|taille) xxx|sexy (?:back|and i know it|sadie|beast)|same[- ]sex|sexe (?:du|de) (?:b[ée]b[ée]|chat|chien|chaton|chiot)|sesso del (?:bambino|gatto|cane)|sesso (?:nascituro|debole|forte)');

// Wie eine Suche zählt: 1 eindeutig, 0.5 Richtung, 0 gar nicht
function suche(q) {
  const roh = String(q || '').toLowerCase().normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (!roh) return 0;
  const t = [roh, sf.normal(roh)].join(' | ');
  if (SACHE.test(t) || WENDUNG.test(t) || sf.hilfe(roh)) return 0;
  if (EINDEUTIG.test(t)) return 1;
  return RICHTUNG.test(t) ? .5 : 0;
}
// Bekannte Seiten mit eindeutigem Inhalt. Hilfeseiten, die das Wort im Namen tragen, zählen nie.
const SEITEN = /(?:^|\.)(?:pornhub|xvideos|xnxx|xhamster|youporn|redtube|spankbang|tube8|eporner|beeg|brazzers|chaturbate|stripchat|livejasmin|bongacams|cam4|camsoda|myfreecams|onlyfans|fansly|nhentai|hentaihaven|hanime|rule34|e621|motherless|thothub|fapello|erome|hqporner|txxx|tnaflix|drtuber|ixxx|youjizz|sexvid|porntrex|pornone|porn300|porndoe|pornpics|fuq|4tube|xhamsterlive|xxx)\d{0,3}\.[a-z.]{2,12}$/i;
const PORNO_NAME = /porno?|\.xxx$|\.porn$/i;
const HILFE_NAME = /sucht|hilfe|help|frei|free|addict|recover|quit|stop|without|ohne|anti|gegen|against|rehab|dipenden|arret|arrêt|libre|liber|sans|senza|awareness|research|studies|less/i;
function seite(host) {
  const h = String(host || '').toLowerCase().replace(/^www\./, '');
  if (HILFE_NAME.test(h)) return 0;
  return SEITEN.test(h) || PORNO_NAME.test(h) ? 1 : 0;
}

// Zähler. «liste» = [{ t, p }] aus dem Tagebuch (nur Zeit und Punkte). Was gesucht wurde, bleibt nur kurz im Arbeitsspeicher,
// damit dieselbe Suche nicht doppelt zählt.
function zaehler(liste) {
  let l = (Array.isArray(liste) ? liste : []).filter(x => x && x.t > 0 && x.p > 0).map(x => ({ t: +x.t, p: x.p >= 1 ? 1 : .5 }));
  const zuletzt = new Map();
  const frisch = jetzt => { l = l.filter(x => jetzt - x.t < FENSTER && x.t <= jetzt + 5000); for (const [k, t] of zuletzt) if (jetzt - t > FENSTER) zuletzt.delete(k); };
  const punkte = (jetzt = Date.now()) => { frisch(jetzt); return l.reduce((s, x) => s + x.p, 0); };
  const stufe = jetzt => { const p = punkte(jetzt); return p >= PAUSE ? 'pause' : p >= WARNUNG ? 'warnung' : ''; };
  return {
    // Gibt '' (nichts), 'warnung' oder 'pause' zurück; null, wenn dieser Versuch nicht zählt
    versuch(was, p, jetzt = Date.now()) {
      if (!p) return null;
      frisch(jetzt);
      const k = String(was || '').toLowerCase().replace(/\s+/g, ' ').trim(), alt = zuletzt.get(k);
      if (alt != null && jetzt - alt < (p < 1 ? FENSTER : DOPPELT)) return null;
      zuletzt.set(k, jetzt); l.push({ t: jetzt, p });
      return stufe(jetzt);
    },
    punkte, stufe, liste: (jetzt = Date.now()) => { frisch(jetzt); return l.map(x => ({ ...x })); },
    leeren() { l = []; zuletzt.clear(); }
  };
}
module.exports = { suche, seite, zaehler, FENSTER, WARNUNG, PAUSE };
