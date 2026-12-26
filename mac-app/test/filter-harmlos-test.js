// Harmloses bleibt offen, Heikles bleibt zu (26.12.): Suchen, Textabschnitte, Videotitel und Adressen, die bei der Prüfung mit 404 000 echten
// Suchfragen, 21 000 Artikeln, 10 500 Videotiteln und den 500 000 meistbesuchten Websites aufgefallen sind. Wer die Wortlisten ändert, sieht hier, was kippt.
const fs = require('fs'), path = require('path');
const sf = require('../lib/suchfilter'), filter = require('../lib/filter'), { HARMLOS } = require('../build/listen-bereinigen');
let fehler = 0;
const pruefe = (name, ist, soll) => { if (ist !== soll) { fehler++; console.log('FEHLER', name, '| ist', ist, 'soll', soll); } };
const zeilen = t => t.trim().split('\n').map(z => z.trim());

// ---------- Suchen ----------
for (const q of zeilen(`
  Bussenkatalog Schweiz
  Wie heisst die Frau von Donald Trump
  was kostet eine Busse
  comment prononcer ce mot
  sexe du bébé à 12 semaines
  penisola iberica
  muschio bianco
  how many linear feet in a mile
  same sex marriage
  what is asexual reproduction
  Nacktschnecken im Garten
  Louis XXXIII`)) pruefe('Suche offen: ' + q, sf.bad(q), false);
for (const q of zeilen(`
  porno
  pron
  pronvideo
  anal
  nackte frauen
  sexe video
  ragazze nude
  hot girls bikini`)) pruefe('Suche zu: ' + q, sf.bad(q), true);

// ---------- Textabschnitte in Seiten (chrome-erweiterung/src/content.js) ----------
const src = fs.readFileSync(path.join(__dirname, '../../chrome-erweiterung/src/content.js'), 'utf8');
const abschnitt = new Function('require', 'const shopPage = false;' + src.slice(src.indexOf('  const B = '), src.indexOf('// SEITENURTEIL-ENDE')) + '; return abschnittSchlecht')(() => require('../../chrome-erweiterung/src/seitenmodell.js'));
for (const t of zeilen(`
  The district has a sex ratio of 1005 females for every 1000 males.
  Sexuelle Gewalt: Das neue Gesetz im Überblick
  Il ricettacolo è nudo (senza pagliette).
  Elle a donné naissance à un enfant de sexe masculin.
  The new destroyer escort sailed for the Boston Navy Yard.
  Le commandant de l'escorte militaire fut décoré.
  Nacktnasenwombat im Zoo geboren
  Die nackten Zahlen zum Budget
  Police launch inquiry into sexual assault
  FPÖ-Chef: diskrete Treffen in Israel
  Pussy Riot treten in Wien auf
  Der Konzern zieht sich aus Brasilien zurück
  Lustvoll gespielt: Donizetti in Wien
  Rapporto sulla violenza sessuale contro le donne
  Venus ist mit dem naked eye zu sehen
  Salopette pour enfants, 100 % coton
  Es war heiss wie nie im Juli`)) pruefe('Text offen: ' + t, abschnitt(t, '', true), false);
for (const t of zeilen(`
  Escort Zürich: Lady Bianca, 24, besucht dich im Hotel
  Independent escort in London, incall and outcall, security guard on site
  Escorte Genève, filles disponibles ce soir
  Sie zieht sich aus und zeigt alles
  Heisse Bikini-Bilder: So sexy ist sie am Strand
  Same sex videos hot
  Sex am Strand: Paar erwischt
  Elle pose nue sur Instagram
  Lei completamente nuda in spiaggia
  Fare sesso in macchina: le posizioni migliori
  Lustvoll und erotisch: ihre Nacht mit ihm im Bett
  Nude photos leaked
  MILF sucht junge Männer
  Playboy zeigt neue Bilder`)) pruefe('Text zu: ' + t, abschnitt(t, '', true), true);
const lang = 'Der Roman erzählt von einer Familie, die nach dem Krieg ein Gasthaus in den Bergen übernimmt und dort über Jahre um ihr Auskommen kämpft. Die Kritik lobte die Sprache, die genauen Beobachtungen und die Figuren, bemängelte aber, dass Liebe und Sex nur angedeutet werden und der Schluss zu schnell kommt.';
pruefe('ein einzelnes Wort in einem langen Absatz', abschnitt(lang, '', true), false);

// ---------- Videos: Titel, Kanal, Beschreibung ----------
for (const [t, k = '', d = ''] of [['Zac Efron Ups the Ante While Eating Spicy Wings | Hot Ones', 'First We Feast'], ['New MAKEUP at SEPHORA Try-On Review'], ['We Try On Wedding Dresses'],
  ["Trying Everything on the Menu at NYC's Best Barbecue Joint", 'Bon Appétit', 'We sent Alex to this famous brasserie to try one bite of everything.'], ['The Hottest Car of the Year'], ['The Try Guys EXTREME Spicy Noodle Challenge'],
  ['SpongeBob: Battle for Bikini Bottom', '', 'Save Bikini Bottom from lots of robots'], ['73 Questions With Rihanna'], ['TEACHING MY GRANDMA TIKTOK DANCES'], ['How To Waste Money on Amazon', '', 'Phillips Bikini Trimmer http://amzn.to/x']])
  pruefe('Video offen: ' + t, sf.videoUrteil(t, k, d, '') === 'bad', false);
for (const [t, k = '', d = ''] of [['Bikini Try On Haul'], ['SHEIN try-on haul summer dresses'], ['Lingerie try on'], ['Hottest girls of Instagram'], ['Hot tub girls'], ['Sexy dance compilation'], ['Spicy dance girl'], ['Rihanna - Umbrella ft. JAY-Z'],
  ['My week in Miami', 'x', 'Bikini try on haul link below'], ['Vlog', 'x', 'Follow my OnlyFans'], ['Trying on lingerie with my wife'], ['TikTok dances compilation girls']])
  pruefe('Video zu: ' + t, sf.videoUrteil(t, k, d, ''), 'bad');

// ---------- Adressen ----------
const s = { enabled: true, blockDomains: true, blockKeywords: true, blockExtended: true, allowlist: [], blocklist: [] }, D = path.join(__dirname, '../data');
for (const h of ['jeuxvideo.com', 'mixxx.org', 'bdsmovement.net', 'xxxlshop.de', 'rugbypass.com', 'haproxy.org', 'login.msappproxy.net', 'nakedbiblepodcast.com', ...HARMLOS]) pruefe('Adresse offen: ' + h, filter.check('https://' + h + '/', s, D), 'allow');
for (const h of ['pornhub.com', 'freexvideos.net', 'xxxlove.com', 'bdsm.ch', 'croxyproxy.com', 'unblockvideos.com', 'escort-bern.example']) pruefe('Adresse zu: ' + h, filter.check('https://' + h + '/', s, D), 'block');
// iPhone: dieselben Listen ohne die Irrtümer
const zlib = require('zlib'), ip = path.join(__dirname, '../../iphone-app/WebEigen'), liste = t => new Set(t.split('\n'));
const erweitert = liste(zlib.inflateRawSync(fs.readFileSync(path.join(ip, 'domains_extended.deflate'))).toString()), basis = liste(fs.readFileSync(path.join(ip, 'domains.txt'), 'utf8'));
pruefe('iPhone: Irrtümer in den Listen', HARMLOS.filter(h => erweitert.has(h) || basis.has(h)).join(' '), '');
pruefe('iPhone: erweiterte Liste vollständig', erweitert.size > 900000, true);

if (fehler) { console.log(fehler + ' Fehler'); process.exit(1); }
console.log('Harmloses offen, Heikles zu: alle Prüfungen bestanden');
