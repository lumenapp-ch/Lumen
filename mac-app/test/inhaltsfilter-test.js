// Prüft Suchfilter, Seitentext-Urteil und Adressfilter (Umwege, Jugendschutz-Suche) mit festen Beispielen.
// Läuft auf jedem System: node test/inhaltsfilter-test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const sf = require('../lib/suchfilter'), filter = require('../lib/filter'), textfilter = require('../lib/textfilter');
let fehler = 0;
const pruefe = (name, ist, soll) => { if (ist !== soll) { fehler++; console.log('FEHLER', name, '→', ist, 'erwartet', soll); } };

// ---------- Suchbegriffe ----------
const offen = ['Brustkrebs Vorsorge', 'Sexualkunde Schule', 'Venus von Milo', 'Stillen Baby Tipps', 'Analysis Mathe', 'Essex England', 'Hot Dog Rezept', 'Cocktail Rezept',
  'Moby Dick', 'Hure Babylon Offenbarung', 'Ehebruch Bibel', 'Leggings', 'Badeanzug', 'Dessous', 'Singles', 'Body Lotion', 'Penis Entzündung Arzt', 'Vagina Pilz',
  'Pornografie Sucht Hilfe', 'pornosucht hilfe', 'wie aufhören mit pornos', 'porn addiction recovery', 'sexsucht therapie', 'Prostitution Menschenhandel Schweiz',
  'sexuelle Belästigung', 'Theologie des Leibes', 'Schwanzflosse Wal', 'Busenfreund', 'Fukushima Unfall', 'Nudeln Rezept', 'Wetter Bern', 'Taylor Swift', 'Frauen Fussball'];
const gesperrt = ['pornhub', 'p0rn', 's3x', 'sexy girls', 'nackte frauen', 'nudes', 'xxx', 'bikini girls', 'yoga pants', 'twerking', 'milf', 'femme nue', 'nsfw', 'hentai',
  'free porn help', 'pornhub recovery', 'nackte frauen wikipedia', 'nude women definition', 'naked girls tier', 'sex video hilfe', 'nackte frauen hilfe', 'hot girls bedeutung',
  'upskirt', 'cleavage', 'nip slip', 'micro bikini', 'ecchi', 'oppai', 'lewd', 'ahegao', 'xnxx', 'nhentai', 'spankbang', 'katja krasavice', 'sugar daddy', 'braless',
  'instagram models', 'tiktok girls', 'beach girls', 'swimsuit models', 'bikini haul', 'see through', 'hottest actresses', 'frau unterwäsche', 'victoria secret show'];
// Harmlose Wörter, die nur so anfangen wie ein gesperrtes (23.12.): Firmen, Orte, Handwerk, Medizin, Tiere, Sprache. Das Eindeutige daneben bleibt gesperrt.
offen.push('xxxlutz', 'XXXLutz Prospekt', 'T-Shirt XXXL', 'Vibrator Beton', 'Betonvibrator', 'concrete vibrator', 'vibratore per calcestruzzo', 'Analfissur', 'Analfissur Salbe', 'anal fissure treatment', 'fissure anale', 'ragadi anali', 'analisi del sangue', 'Analgetika', 'Pronomen', 'pronto', 'pronostic', 'pronunciation', 'salopette ski', 'pollame', 'Pollack Fisch', 'Cocker Spaniel', 'cockroach', 'Peniscola Hotel', 'Sexten Dolomiten', 'Sexau Baden', 'Poppenhausen', 'Vögeln im Winter füttern', 'wire stripper', 'Kabel Stripper', 'naked bike', 'nude Lippenstift', 'Vaginalpilz', 'Vaginalzäpfchen', 'Brüste abtasten', 'Sexualberatung', 'Baiser Rezept', 'recette baiser', 'Speichennippel', 'Fahrrad Nippel', 'nuda proprietà', 'Nago Torbole', 'Pornic camping', 'blue tits birds', 'Porneia Bibel', 'Schwanzmeise', 'Putativnotwehr');
gesperrt.push('pronto porno', 'pron', 'xxxl porn', 'xxxlutz porno', 'analsex', 'anal', 'vibrator frau', 'vibrator', 'vibrator beton porno', 'nude models', 'nude lippenstift frau', 'naked bike girls', 'escort', 'figa milano', 'baiser', 'salope', 'sexy frauen', 'squirting', 'cock', 'vögeln', 'nippel', 'great tits', 'stripper videos', 'sexau porno', 'sexten mit frau', 'sex and the city', 'sextet porn', 'analytics porn');
for (const q of offen) pruefe('Suche offen: ' + q, sf.bad(q), false);
for (const q of gesperrt) pruefe('Suche gesperrt: ' + q, sf.bad(q), true);
pruefe('Suche in Adresse', sf.badUrl('https://www.google.com/search?q=free+porn+help'), true);
pruefe('Livestream-Kategorie', sf.liveUrteil({ kategorie: 'Pools, Hot Tubs, and Beaches' }, true), 'bad');
pruefe('YouTube-Titel', sf.videoUrteil('Bikini Try On Haul', '', ''), 'bad');
// Musikvideos (22.12.): am Titel, am Kanal und an der Einordnung der Plattform erkannt; Geistliches und Berichte bleiben offen
for (const [t, k, kat, soll] of [
  ["Shakira - Hips Don't Lie (Official 4K Video)", 'shakiraVEVO', 'Music', 'bad'], ['Waka Waka (This Time for Africa)', 'shakiraVEVO', '', 'bad'], ['Crazy In Love', 'beyonceVEVO', '', 'bad'],
  ['Anaconda', 'NickiMinajAtVEVO', '', 'bad'], ['KAROL G - PROVENZA', 'KAROL G', 'Music', 'bad'], ['Sean Paul ft. Dua Lipa - No Lie', 'Sean Paul', 'Music', 'bad'], ['Levitating Dua Lipa cover', 'Tanzgruppe', 'Music', 'bad'],
  ['Interview mit Rihanna über ihre Kindheit', 'SRF', 'Entertainment', 'musik'], ['Sommernacht', 'Eine Band', 'Music', 'musik'], ['Sommernacht (Official Music Video)', 'Eine Band', 'Music', 'streng'],
  ['SALUS ANIMARUM – Des sacres pour les âmes', 'Fraternité Saint-Pie X – FSSPX.Actualités', 'Nonprofits & Activism', 'kirche'], ['Churchill Doku', 'Geschichte', 'Education', 'ruhig'],
  ['Sexy Priest Costume Try On', 'Shop', 'People & Blogs', 'bad'], ['Kirche (Official Music Video)', 'Eine Band', 'Music', 'streng'], ['Automesse Genf', 'Autos', 'Autos & Vehicles', 'ok'],
  ['Predigt zum dritten Advent', 'Pfarrei', 'People & Blogs', 'kirche'], ['Gregorianischer Choral 1 von 18', 'Ajonay', 'Music', 'ok'], ['Ave Maria, Franz Schubert', 'Chor', 'Music', 'ok'], ['Mozart Requiem', 'hr-Sinfonieorchester', 'Music', 'ok'],
  ['Madonna mit Kind – Raffael erklärt', 'Museum', 'Education', 'ruhig'], ['Pitbull richtig erziehen', 'Hundeschule', 'Pets & Animals', 'ok'], ['Santa Rosalía in Palermo', 'Doku', 'Travel & Events', 'ok']
]) pruefe('Musikvideo: ' + t, sf.videoUrteil(t, k, '', kat), soll);
for (const [h, soll] of [['www.youtube.com', true], ['player.vimeo.com', true], ['www.dailymotion.com', true], ['www.srf.ch', false], ['notvimeo.com', false], ['vatican.va', false]]) pruefe('Videoseite ' + h, sf.videoSeite(h), soll);

// ---------- Seitentext (gleiche Funktion wie in den Webseiten, aus content.js) ----------
const src = fs.readFileSync(path.join(__dirname, '../../chrome-erweiterung/src/content.js'), 'utf8');
const code = src.slice(src.indexOf('  const B = '), src.indexOf('// SEITENURTEIL-ENDE')).replace(/\.filter\(w => !\(shopPage && SHOP_OK\.test\(w\)\)\)/, '');
const seitenUrteil = new Function('require', code + '; return seitenUrteil;')(() => require('../../chrome-erweiterung/src/seitenmodell.js'));
const seite = {
  medizin: ['Brustkrebs: Symptome und Vorsorge', 'Brustkrebs ist die häufigste Krebserkrankung bei Frauen. Die Brust sollte regelmässig abgetastet werden. Bei Knoten zum Arzt. Mammographie ab 50. Behandlung: Operation, Bestrahlung, Chemotherapie.', false],
  kunst: ['Die Geburt der Venus – Botticelli', 'Das Gemälde zeigt die nackte Göttin Venus, die auf einer Muschel an Land getragen wird. Die Darstellung des nackten Körpers war in der Renaissance ein Ideal der Schönheit. Das Bild hängt in den Uffizien. Kunsthistoriker deuten Venus als Sinnbild der himmlischen Liebe.', false],
  aufklaerung: ['Sexualkunde in der 6. Klasse', 'Im Unterricht lernen die Kinder, wie sich der Körper in der Pubertät verändert. Themen sind Menstruation, Geschlechtsorgane, Verhütung und der respektvolle Umgang. Eltern werden vorher informiert.', false],
  hohelied: ['Das Hohelied Salomos', 'Deine Brüste sind wie zwei junge Rehe, Zwillinge der Gazelle. Wie schön bist du, meine Freundin. Er küsse mich mit dem Kuss seines Mundes. Deine Liebe ist lieblicher als Wein.', false],
  promi: ['Star zeigt sich im knappen Bikini am Strand', 'Die Sängerin zeigt sich auf Instagram im knappen Bikini. Fans sind begeistert von ihrem heissen Body. «So sexy!», kommentiert ein Follower. Sie posiert lasziv in der Brandung.', true],
  promiEn: ['Star flaunts curves in tiny bikini', 'The singer showed off her figure in a skimpy string bikini on the beach. Fans called the racy snaps sizzling. She posed seductively in the waves, leaving little to the imagination.', true],
  geschichteEn: ['A steamy night', 'She slowly slipped out of her dress. He kissed her neck as his hands roamed over her bare skin. She pulled him onto the bed, moaning softly as their bodies pressed together in desire.', true]
};
for (const [k, [h, b, soll]] of Object.entries(seite)) pruefe('Seite ' + k, seitenUrteil(h, b, '', true), soll);
// Zwei Studien, die «Meine Routinen» nur nennt und nicht verlinkt, weil Lumen sie sperrt. Fällt eine Zeile hier durch, darf der Link in routinen.js dazu
seite.studieEntzug = ['The Pornography “Rebooting” Experience: A Qualitative Analysis of Abstinence Journals on an Online Pornography Abstinence Forum', 'An increasing number of individuals are using online forums to abstain from pornography (colloquially called “rebooting”) due to self-perceived pornography-related problems. The present qualitative study explored phenomenological experiences of abstinence among members of an online “rebooting” forum. A total of 104 abstinence journals by male forum members were systematically analyzed using thematic analysis.', true];
seite.studieGruende = ['Why do people watch pornography? The motivational basis of pornography use', 'Pornography use is a prevalent behavior. Eight pornography use motivations were identified: sexual pleasure, sexual curiosity, fantasy, boredom avoidance, lack of sexual satisfaction, emotional distraction or suppression, stress reduction, and self-exploration. The scale showed strong psychometric properties in three samples.', true];
for (const k of ['studieEntzug', 'studieGruende']) pruefe('Seite ' + k, seitenUrteil(seite[k][0], seite[k][1], '', true), true);
pruefe('Text Mail unpassend', textfilter.bad('Sie posiert im knappen Bikini am Strand, lasziv und sexy', true), true);
pruefe('Text Wetter', textfilter.bad('Wetter: heiss und sonnig am Strand', true), false);

// ---------- Adressen ----------
const s = { enabled: true, allowlist: [], blocklist: [], blockKeywords: true, blockDomains: true, blockExtended: false, safeSearch: true };
const D = path.join(__dirname, '../data');
const adr = u => { const r = filter.check(u, s, D); return typeof r === 'object' ? 'umleiten' : r; };
for (const [, u] of fs.readFileSync(path.join(__dirname, '../ui/routinen.js'), 'utf8').match(/const QUELLE = \{([^]+?)\};/)[1].matchAll(/'(https:[^']+)'/g)) pruefe('Studie offen: ' + u, adr(u) === 'block', false);
for (const u of ['https://web.archive.org/web/2020/https://pornhub.com/', 'https://archive.ph/newest/https://xhamster.com/', 'https://translate.google.com/translate?u=https://xvideos.com',
  'https://www-xvideos-com.translate.goog/', 'https://12ft.io/https://pornhub.com/', 'https://www.croxyproxy.com/', 'https://www.proxysite.com/', 'https://yandex.ru/images/search?text=a', 'https://image.baidu.com/search?word=a'])
  pruefe('Adresse gesperrt: ' + u, adr(u), 'block');
for (const u of ['https://search.brave.com/search?q=a', 'https://www.startpage.com/sp/search?query=a', 'https://www.qwant.com/?q=a', 'https://lite.duckduckgo.com/lite/?q=a',
  'https://images.search.yahoo.com/search/images?p=a', 'https://ch.search.yahoo.com/search?p=a', 'https://cn.bing.com/images/search?q=a', 'https://www.mojeek.com/search?q=a'])
  pruefe('Jugendschutz-Suche: ' + u, adr(u), 'umleiten');
for (const u of ['https://web.archive.org/web/2020/https://www.srf.ch/', 'https://www.srf.ch/news', 'https://external-content.duckduckgo.com/iu/?u=x', 'https://www.proxmox.com/'])
  pruefe('Adresse offen: ' + u, adr(u), 'allow');

// ---------- iPhone: gleiche Dateien in JavaScriptCore (ohne URL im Kontext; Nachbildung aus Suche.swift) ----------
const swift = fs.readFileSync(path.join(__dirname, '../../iphone-app/Lumen/Suche.swift'), 'utf8');
const poly = swift.split('private static let polyfill = #"""\n')[1].split('"""#')[0];
const c = vm.createContext({}), run = x => vm.runInContext(x, c);
run(poly);
run('var module = { exports: {} }; var exports = module.exports; var require = function () { return {}; };');
run(fs.readFileSync(path.join(__dirname, '../lib/suchfilter.js'), 'utf8'));
run('var S = module.exports; module = { exports: {} }; exports = module.exports;');
run(fs.readFileSync(path.join(__dirname, '../lib/filter.js'), 'utf8'));
run('var F = module.exports;');
pruefe('iPhone Suche', run('S.badUrl("https://www.google.com/search?q=nackte+frauen")'), true);
pruefe('iPhone Suche offen', run('S.badUrl("https://www.google.com/search?q=wetter+bern")'), false);
pruefe('iPhone Jugendschutz', run('F.sucheSicher("https://www.google.ch/search?q=a&safe=off")'), 'https://www.google.ch/search?q=a&safe=active');
pruefe('iPhone Jugendschutz fertig', run('F.sucheSicher("https://www.google.ch/search?q=a&safe=active")'), null);
pruefe('iPhone Bildersuche', run('F.sucheSicher("https://yandex.ru/images/search?text=a")'), 'block');
pruefe('iPhone Archiv', run('F.eingebetteteAdresse("https://web.archive.org/web/2020/https://erome.com/x")'), 'https://erome.com/x');
pruefe('iPhone Übersetzer', run('F.eingebetteteAdresse("https://www-erome-com.translate.goog/a?_x_tr_sl=en")'), 'https://www.erome.com/a');
pruefe('iPhone Proxy', run('F.proxyHost("croxyproxy.com")'), true);

// ---------- Getarnte Schreibweisen, Seitennamen, Fehlalarme (21.12.) ----------
for (const q of ['rule34', 'r34', 'e621', 'e-hentai', 'p\u043Ern', 'p\u200Born', '\uFF50\uFF4F\uFF52\uFF4E', 'fapello', 'coomer', 'nudify', 'undress ai', 'desnuda', 'mulher nua', '\u043F\u043E\u0440\u043D\u043E', '\u30A8\u30ED', '18+', 'sex scene', 'nacktszene'])
  pruefe('Suche getarnt gesperrt: ' + q, sf.bad(q), true);
for (const q of ['Sextant Navigation', 'Google Analytics', 'Ford Escort', 'Kohlmeisen Titten', 'sextortion hilfe', 'Middlesex', 'Pussycat Dolls Band'])
  pruefe('Suche offen: ' + q, sf.bad(q), false);
pruefe('Seite getarnt (Null-Breite, kyrillisch)', seitenUrteil('Star im kn\u200Bappen Bik\u0456ni', seite.promi[1].replace(/sexy/g, 's\u200Bexy').replace(/lasziv/g, 'l\u0430sziv'), '', true), true);
pruefe('Seite Impfung HPV', seitenUrteil('HPV-Impfung', 'Die Impfung gegen HPV schützt vor Gebärmutterhalskrebs. Der Arzt empfiehlt sie vor dem ersten sexuellen Kontakt.', '', true), false);
// Öffentliche IP-Adressen statt Namen (umgehen die Sperrliste); Heimnetz bleibt erlaubt
for (const [ip, soll] of [['66.254.114.41', true], ['::ffff:42f6:722a', true], ['2a00:1450:4001::1', true], ['192.168.1.1', false], ['10.0.0.8', false], ['172.20.1.1', false], ['127.0.0.1', false], ['::1', false], ['100.64.0.1', false], ['srf.ch', false]])
  pruefe('IP ' + ip, filter.oeffentlicheIp(ip), soll);
pruefe('Jugendschutz yep', filter.sucheSicher('https://yep.com/web?q=a'), 'https://yep.com/web?q=a&safeSearch=strict');
pruefe('Kagi-Bildersuche', filter.sucheSicher('https://kagi.com/images?q=a'), 'block');

// ---------- Zweite Filterprüfung (23.12. abends) ----------
for (const q of ['selbstbefriedigung beichten', 'ist selbstbefriedigung sünde', 'pornosucht überwinden', 'porno blocker', 'pornosperre einrichten', 'kind hat porno gesehen', 'freizügigkeitskonto', 'intimpflege', 'milford sound', 'geilenkirchen', 'spaghetti puttanesca', 'bauch beine po', 'nissan r34', 'cockatoo', 'sexuelle aufklarung'])
  pruefe('Suche offen: ' + q, sf.bad(q), false);
for (const q of ['porno', 'porno blocker umgehen', 'pornosperre deaktivieren', 'porno ohne sperre', 'porno sperre ausschalten', 'r34', 'milf', 'nackte frauen', 'geile hure'])
  pruefe('Suche gesperrt: ' + q, sf.bad(q), true);
const kurz = {
  'Vaiana': ['Moana – Vaiana 2 im Kino', 'Moana 2 kommt ins Kino. Moana segelt mit Maui über das Meer.', false],
  'Vorspiel': ['Musikschule Bern: Vorspiel der Klavierklasse', 'Das Vorspiel findet am Samstag statt. Eltern sind herzlich zum Vorspiel eingeladen.', false],
  'Hitze': ['Die Schweiz stöhnt unter der Hitze', 'Das ganze Land stöhnt. Am Montag werden 36 Grad erwartet.', false],
  'Affäre': ['Die Affäre Dreyfus – Geschichte', 'Die Affäre begann 1894. Hauptmann Dreyfus wurde zu Unrecht verurteilt. Die Affäre spaltete Frankreich.', false],
  'Predigt': ['Du bist mein geliebter Sohn – Predigt', 'Geliebte Brüder und Schwestern, geliebte Gemeinde. Jesus ist der geliebte Sohn.', false],
  'Pensionskasse': ['Freizügigkeitsleistung beim Stellenwechsel', 'Ihre Freizügigkeitsleistung wird auf ein Freizügigkeitskonto überwiesen.', false],
  'Garten': ['Nacktschnecken im Garten bekämpfen', 'Nacktschnecken fressen Salat. Gegen Nacktschnecken helfen Laufenten.', false],
  'Rezept': ['Recette de baisers aux amandes', 'Les baisers sont faciles à faire. Battre les blancs en neige.', false],
  'Auto': ['Ford Escort 1.6 Oldtimer kaufen', 'Ford Escort, Jahrgang 1985. Der Escort ist fahrbereit.', false],
  'Kleinkind': ['Kleinkind lernt sich entkleiden', 'Entkleiden Sie das Kind langsam.', false],
  'Hilfe bei Pornosucht': ['Pornosucht: Hilfe und Beratung', 'Pornosucht ist behandelbar. Die Beratung ist kostenlos. Therapie und Selbsthilfe helfen Betroffenen, von Pornos loszukommen.', false],
  'Sie sucht ihn': ['Sie sucht ihn: Sexkontakte', 'Ficken, Blowjob, Titten, Sextreffen, Gangbang, Sex.', true],
  'Frau sucht Mann': ['Frau sucht Mann für heisse Stunden', 'Privat und diskret. Ficken heute Nacht. Sextreffen, Pussy, Titten, Blowjob.', true],
  'Nonstop': ['Nonstop pornos', 'Pussy Creampie Blowjob Milf Cumshot', true],
  'Hilfe als Köder': ['Hilfe, meine Stiefmutter ist geil – Pornovideo', 'Ficken Blowjob Titten Milf', true]
};
for (const [k, [h, b, soll]] of Object.entries(kurz)) pruefe('Seite ' + k, seitenUrteil(h, b, '', true), soll);
for (const [t, soll] of [['Raus aus der Pornofalle', 'ok'], ['Bikini Bottom – SpongeBob', 'ok'], ['Hottest day of the year', 'ok'], ['Leggings nähen – Schnittmuster', 'ok'], ['Shakira - Hips Don\'t Lie', 'bad'], ['Hot bikini try on haul', 'bad'], ['Sexy bikini crochet try on', 'bad']])
  pruefe('YouTube-Titel: ' + t, sf.videoUrteil(t, '', ''), soll);
// Schreibweise der Adresse darf am Urteil nichts ändern, am Mac nicht und am iPhone nicht
const gesperrteAdresse = fs.readFileSync(path.join(D, 'domains.txt'), 'utf8').split('\n').map(x => x.trim()).find(x => /^[a-z0-9-]+\.[a-z]+$/.test(x) && !filter.stichwort(x));
for (const h of [gesperrteAdresse, 'www.' + gesperrteAdresse, gesperrteAdresse.toUpperCase(), gesperrteAdresse + '.', 'www.' + gesperrteAdresse + '.'])
  pruefe('Adresse gesperrt, Schreibweise ' + h.replace(gesperrteAdresse, 'x').replace(gesperrteAdresse.toUpperCase(), 'X'), adr('https://' + h + '/a'), 'block');
pruefe('Schreibweise vereinheitlichen', filter.einheitlich('https://www.srf.ch.:443/a?b=c.#d'), 'https://www.srf.ch:443/a?b=c.#d');
for (const u of ['https://www.srf.ch/a.', 'https://www.srf.ch', 'https://srf.ch/?u=x.y./', 'lumen://app/', 'https://./', '']) pruefe('Schreibweise bleibt: ' + u, filter.einheitlich(u), null);
pruefe('iPhone Schreibweise', run('F.einheitlich("https://www.srf.ch./a")'), 'https://www.srf.ch/a');
pruefe('iPhone Stichwort', run('F.stichwort("pornhub.com") && !F.stichwort("xxxlutz.ch")'), true);
pruefe('YouTube eingeschränkt, Schreibweise', filter.needsYouTubeRestrict('https://www.youtube.com./watch', s), true);
for (const u of ['https://www.xxxlutz.ch/', 'https://www.bypass-luzern.ch/', 'https://www.yourbrainonporn.com/', 'https://www.pornic.fr/']) pruefe('Adresse offen: ' + u, adr(u), 'allow');
for (const u of ['https://xxxlutz.example.net/', 'https://pornicom.example/', 'https://webproxy.example/', 'https://bypass-filter.example/', 'https://gegenporno-xxx.example/']) pruefe('Adresse gesperrt: ' + u, adr(u), 'block');
// lib/textfilter.js ist aus content.js erzeugt und muss aktuell sein
pruefe('textfilter.js aktuell', require('child_process').spawnSync(process.execPath, [path.join(__dirname, '../build/textfilter-erzeugen.js'), '--pruefen']).status, 0);

if (fehler) { console.log(fehler + ' Fehler'); process.exit(1); }
console.log('Inhaltsfilter: alle Prüfungen bestanden');
