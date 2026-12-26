// Nachprüfung verdächtiger Adressen (26.12.): Ein Wort im Namen oder ein Eintrag in der erweiterten Liste ist nur ein Verdacht, der Inhalt entscheidet.
// Prüft lib/nachpruefung.js, die Regeln dazu in lib/filter.js und das Seitenurteil über harmlose und unpassende Texte.
const fs = require('fs'), path = require('path'), vm = require('vm');
const filter = require('../lib/filter'), N = require('../lib/nachpruefung'), T = require('../lib/textfilter');
let fehler = 0;
const pruefe = (name, ist, soll) => { if (JSON.stringify(ist) !== JSON.stringify(soll)) { fehler++; console.log('FEHLER', name, '| ist', ist, 'soll', soll); } };
const DATA = path.join(__dirname, '../data'), S = { enabled: true, allowlist: [], blocklist: [], blockKeywords: true, blockDomains: true, blockExtended: false, safeSearch: false };

// ---------- Verdacht oder sicher? ----------
for (const [url, soll] of [
  ['https://www.houseporn.ca/design/', 'houseporn.ca'], ['http://www.dbdsmumbai.org/', 'dbdsmumbai.org'], ['https://1.2.3.4/', '1.2.3.4'], ['https://www.elastoproxy.com/sound', 'elastoproxy.com'],
  ['https://xhamster.example/', ''], ['https://meine-camgirls.example/', ''], ['https://www.pornhub.com/', ''], ['https://irgendwas-porn.xxx/', ''], ['https://www.nzz.ch/', '']]) pruefe('Verdacht ' + url, filter.verdacht(url, S, DATA), soll);
pruefe('eigene Sperre bleibt', filter.verdacht('https://houseporn.ca/', { ...S, blocklist: ['houseporn.ca'] }, DATA), '');
const mit = { ...S, geprueft: ['houseporn.ca', 'garten.canalblog.com'] };
pruefe('geprüft offen', filter.check('https://www.houseporn.ca/design/', mit, DATA), 'allow');
pruefe('geprüft: Hauptliste bleibt zu', filter.check('https://www.pornhub.com/', { ...S, geprueft: ['pornhub.com'] }, DATA), 'block');
const weit = { ...mit, blockExtended: true };
pruefe('erweiterte Liste: Verdacht', filter.verdacht('http://garten.canalblog.com/', { ...S, blockExtended: true }, DATA), 'garten.canalblog.com');
pruefe('erweiterte Liste: geprüfter Blog offen', filter.check('http://garten.canalblog.com/', weit, DATA), 'allow');
pruefe('erweiterte Liste: anderer Blog bleibt zu', filter.check('http://anderer.canalblog.com/', weit, DATA), 'block');
pruefe('Bilder von der Nachbaradresse', filter.check('http://p0.canalblog.com/bild.jpg', { ...weit, geprueftTeil: true }, DATA), 'allow');
pruefe('Seiten', N.seiten('https://a.ch/x/y?z=1#q'), ['https://a.ch/x/y?z=1', 'https://a.ch/']);
pruefe('Startseite nur einmal', N.seiten('https://a.ch/#q'), ['https://a.ch/']);

// ---------- Inhalt ----------
const HAUS = `<html><head><title>House Porn: Canadian homes and design</title><meta name="description" content="Architecture and interior design from Canada"></head><body>
<h1>Beautiful Canadian houses</h1><p>Wood is a quintessential building material in Canadian housing. The architects opened the kitchen to the garden, replaced the old windows and added a staircase made of maple. Upstairs there are two bedrooms, a bathroom and a small office with a view of the lake. The family wanted more daylight, so the roof received three skylights.</p>
<p>Next week we visit a cottage in Nova Scotia that was built in 1910 and renovated by its owners over five years. They kept the brick fireplace, insulated the walls and painted the facade in dark green. Our readers can send photographs of their own renovation projects, and our editors choose one house every month for the magazine.</p>
<p>Read more about flooring, lighting, furniture, paint colours, energy costs and how to find a contractor in your city.</p></body></html>`;
const wieder = (kopf, satz, n) => `<html><head><title>${kopf}</title></head><body><h1>${kopf}</h1>${('<p>' + satz + '</p>').repeat(n)}</body></html>`;
pruefe('Hausmagazin', N.harmlos(HAUS, 'https://www.houseporn.ca/design/'), true);
pruefe('leere Seite belegt nichts', N.harmlos('<html><title>House</title><body><div id="app"></div><script>' + 'garden kitchen house '.repeat(200) + '</script></body></html>', 'https://www.houseporn.ca/'), false);
pruefe('Altersangabe im Kopf', N.harmlos(HAUS.replace('</head>', '<meta name="rating" content="RTA-5042-1996-1400-1577-RTA"></head>'), 'https://www.houseporn.ca/'), false);
pruefe('Einlasskontrolle', N.harmlos(HAUS.replace('<h1>', '<p>You must be 18 years or older to enter this website.</p><h1>'), 'https://www.houseporn.ca/'), false);
pruefe('Umgehungsdienst', N.harmlos(HAUS.replace('<h1>', '<p>Use our free web proxy to unblock sites at school.</p><h1>'), 'https://www.elastoproxy.com/'), false);
pruefe('Begleitdienst', N.harmlos(wieder('Escort Zürich', 'Unsere Damen besuchen dich diskret im Hotel und erfüllen dir jeden Wunsch. Lady Bianca ist 24 Jahre alt, schlank und freut sich auf deinen Anruf am Abend.', 8), 'https://escort-zuerich.example/'), false);
pruefe('eindeutige Seite', N.harmlos(wieder('Free porn videos', 'Watch free porn videos with hot babes and hardcore sex scenes in HD, updated every day for you.', 12), 'https://bestporn.example/'), false);
pruefe('gemischt: ein harmloser Artikel rettet nichts', N.harmlos(HAUS.replace('</body>', '<ul>' + '<li>Hot MILF fucks her stepson, hardcore anal sex video</li>'.repeat(4) + '</ul></body>'), 'https://houseporn.ca/'), false);

// ---------- Seitenurteil: Der ganze Text zählt, nicht ein Wort im Titel ----------
const urteil = (t, x) => T.seitenUrteil(t, x, '', true) === true;
pruefe('Text offen: Krimi', urteil('Erotikstreifen-Star jetzt als Serienkiller: Der Schauspieler im Gespräch', 'Der Schauspieler spielt in der neuen Serie einen Polizisten, der nach Feierabend ein Doppelleben führt. Im Gespräch erzählt er, wie er sich auf die Rolle vorbereitet hat, warum er mit seiner Familie nach Irland gezogen ist und was er an langen Drehtagen am liebsten isst. Die zweite Staffel startet im Herbst im Fernsehen. Die Kritiker loben vor allem das Drehbuch, die ruhige Kamera und die Musik. Gedreht wurde in Belfast und an der Küste. Für das nächste Jahr plant er ein Theaterstück in London und eine Reise mit seinen Kindern durch Kanada.'), false);
pruefe('Text zu: Angebot', urteil('Heisse Frauen warten auf dich', 'Geile Amateurinnen zeigen dir vor der Cam alles, was du sehen willst. Melde dich gratis an und chatte mit versauten Frauen aus deiner Nähe. Sexkontakte ohne Abo, private Nacktbilder und Videos jeden Tag neu. Unsere Girls ziehen sich live für dich aus und erfüllen dir jeden Wunsch. Tausende Männer sind schon dabei und haben jede Nacht heisse Sexdates. Registriere dich jetzt kostenlos und such dir eine Frau für heute Nacht aus, diskret und schnell.'), true);

// ---------- iPhone: dieselben Dateien laufen in JavaScriptCore, dort gibt es weder URL noch atob noch require ----------
const c = vm.createContext({}), lies = f => fs.readFileSync(path.join(__dirname, '../lib', f), 'utf8');
vm.runInContext('var URL, atob, Buffer; var TF = (function () { var module = { exports: {} };\n' + lies('textfilter.js') + '\nreturn module.exports; })(); var NP = (function () { var module = { exports: {} }, require = function () { return TF; };\n' + lies('nachpruefung.js') + '\nreturn module.exports; })();', c);
c.haus = HAUS; pruefe('iPhone Hausmagazin', vm.runInContext("NP.harmlos(haus, 'https://www.houseporn.ca/design/')", c), true);

console.log(fehler ? fehler + ' Fehler' : 'Nachprüfung verdächtiger Adressen: alle Prüfungen bestanden');
process.exit(fehler ? 1 : 0);
