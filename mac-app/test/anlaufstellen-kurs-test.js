// Prüft Anlaufstellen-Daten, Kurs-Daten (Mac = Begleiter) und die Freischalt-Logik des Kurses
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const lade = (f, name) => { const w = {}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), { window: w }); return w[name]; };

const A = lade('ui/anlaufstellen-daten.js', 'LUMEN_ANLAUF');
const laender = A.laender.map(l => l.id || l), gruppen = A.gruppen.map(g => g.id || g);
const ids = new Set();
for (const x of A.stellen) {
  assert(x.id && !ids.has(x.id), 'doppelte id ' + x.id); ids.add(x.id);
  assert(laender.includes(x.land), x.id + ' Land'); assert(gruppen.includes(x.gruppe), x.id + ' Gruppe');
  assert(x.name && x.text && x.quelle, x.id + ' Name/Text/Quelle');
  assert(x.tel || x.web || x.chat || x.mail, x.id + ' ohne Kontaktweg');
  const flach = v => v && typeof v === 'object' ? Object.values(v) : [v];
  const links = [...flach(x.chat), ...flach(x.web)].filter(Boolean);
  for (const u of links) assert(/^https:\/\//.test(u), x.id + ' nur https: ' + u);
  if (x.tel) assert(/^[+\d][\d ]*$/.test(x.tel), x.id + ' Nummer ' + x.tel);
}
for (const l of ['ch', 'de', 'at', 'fr', 'it', 'gb', 'ie', 'us', 'ca']) {
  assert(A.notfall[l] && A.notfall[l].length >= 2, 'Notfall ' + l);
  assert(A.stellen.some(x => x.land === l), 'Stellen für ' + l);
}
assert(/^\d{4}-\d\d-\d\d$/.test(A.geprueft));
// Auswahl vom 25.12.2026: Stellen, die Pornografie «in Massen» in Ordnung finden, kommen nicht wieder herein
const raus = /(^|\.)(147\.ch|filsantejeunes\.com|childline\.(org\.uk|ie)|kidshelpphone\.ca|rataufdraht\.at|safezone\.ch|suchtberatung\.digital|selbsthilfeschweiz\.ch|pukzh\.ch|seelsorge\.net)$|^(www\.)?caritas\.de$/;
for (const x of A.stellen) for (const u of [x.web, x.chat, x.mail].flatMap(v => v && typeof v === 'object' ? Object.values(v) : [v]).filter(Boolean)) assert(!raus.test(new URL(u).hostname), x.id + ' gestrichene Stelle: ' + u);
for (const l of Object.keys(A.notfall)) assert(!A.notfall[l].some(n => ['147', '0800 1111', '1800 66 66 66', '1 800 668 6868'].includes(n.tel)), 'gestrichene Nummer ' + l);
// Favoriten: in jedem Land mindestens zwei
for (const l of laender) assert(A.stellen.filter(x => x.favorit && (x.land === l || (x.auch || []).includes(l) || x.ueberall)).length >= 2, 'Favoriten ' + l);
// Land aus den Geräteeinstellungen, Krisentelefon und Notruf je Land
for (const [c, l] of [['CH', 'ch'], ['LI', 'ch'], ['US', 'us'], ['GB', 'gb'], ['AU', 'online'], ['', 'online'], [undefined, 'online']]) assert.strictEqual(A.landFuer(c), l, 'Land ' + c);
for (const l of laender) if (l !== 'online') {
  const k = A.krise[l]; assert(k && k.name && k.tel && k.not, 'Krise ' + l);
  assert(A.notfall[l].some(n => n.tel === k.tel), 'Krisentelefon als Kachel ' + l);
  assert(A.stellen.some(x => x.land === l && x.tel === k.tel), 'Krisentelefon als Stelle ' + l);
  assert(A.notfall[l].some(n => n.rot && k.not.split(' oder ').includes(n.tel)), 'Notruf ' + l);
}
for (const l of Object.keys(A.notfall)) for (const n of A.notfall[l]) if (n.mehr) assert(ids.has(n.mehr), 'mehr ' + n.mehr);
for (const x of A.stellen) for (const l of x.auch || []) assert(laender.includes(l), x.id + ' auch ' + l);

const K = lade('ui/kurs-daten.js', 'LUMEN_KURS');
assert.strictEqual(K.lektionen.length, 12);
for (const [i, l] of K.lektionen.entries()) {
  assert(l.t && l.kurz && l.p.length >= 2 && l.u && l.tip, 'Lektion ' + (i + 1));
  assert(l.v && l.v.length === 2 && l.g, 'Vers/Gedanke ' + (i + 1));
  assert.strictEqual(l.f.length, 3); assert.strictEqual(l.vp.length, 3);
  if (l.z) assert(l.z.t && l.z.an && l.z.p.length && l.z.f.length === l.z.vp.length, 'Übung zu zweit ' + (i + 1));
}
assert.strictEqual(fs.readFileSync(path.join(__dirname, '../ui/kurs-daten.js'), 'utf8'),
  fs.readFileSync(path.join(__dirname, '../../begleiter/kurs-daten.js'), 'utf8'), 'Begleiter-Kopie weicht ab');

// Übersetzungen enthalten keine Trenner-Reste
for (const s of ['fr', 'it', 'en']) {
  const j = JSON.parse(fs.readFileSync(path.join(__dirname, '../i18n/' + s + '.json'), 'utf8'));
  for (const k of ['Anlaufstellen', 'Gemeinsam unterwegs', 'Heute beginnen']) assert(j[k] && !j[k].includes(' || '), s + ': ' + k);
}

const kurs = require('../lib/kurs');
const k = { start: '2026-12-01', tempo: 'woche', done: {} };
let L = kurs.lektionen(k, '2026-12-01');
assert(L[0].frei && !L[1].frei); assert.strictEqual(L[1].ab, '2026-12-08');
assert(!kurs.besprochen(k, 2, true, '2026-12-01'), 'Lektion 2 noch zu');
assert(kurs.besprochen(k, 1, true, '2026-12-01'));
assert(!kurs.lektionen(k, '2026-12-07')[1].frei, 'Wochentakt wartet');
assert(kurs.lektionen(k, '2026-12-08')[1].frei);
k.tempo = 'frei'; assert(kurs.lektionen(k, '2026-12-02')[1].frei, 'eigenes Tempo');
kurs.besprochen(k, 2, true, '2026-12-02'); kurs.besprochen(k, 1, false, '2026-12-02');
assert.deepStrictEqual(k.done, {}, 'Zurücknehmen nimmt spätere mit');
assert(!kurs.besprochen(k, 13, true, '2026-12-02'));
assert.strictEqual(kurs.lektionen({ start: '2026-03-25', done: {} }, '2026-03-25')[1].ab, '2026-04-01', 'Zeitumstellung');
// Hilfeseiten dürfen der Filter nie sperren (Lumen legt alle Anlaufstellen in die Erlaubt-Liste)
const filter = require('../lib/filter');
const hosts = [];
for (const x of A.stellen) for (const u of [x.web, x.chat, x.mail].flatMap(v => v && typeof v === 'object' ? Object.values(v) : [v]).filter(Boolean)) hosts.push(new URL(u).hostname.replace(/^www\./, ''));
const streng = { enabled: true, allowlist: hosts, blocklist: [], blockKeywords: true, blockDomains: true, blockExtended: true };
for (const h of hosts) assert.strictEqual(filter.check('https://' + h + '/', streng, path.join(__dirname, '../data')), 'allow', 'gesperrt: ' + h);
const ext = new Set(fs.readFileSync(path.join(__dirname, '../data/domains_extended.txt'), 'utf8').split('\n'));
for (const h of hosts) assert(!ext.has(h), 'Hilfeseite in Sperrliste: ' + h);
// Adressen: Hilfe-Namen offen, Porno-Seiten bleiben zu (ohne Erlaubt-Liste, ohne erweiterte Liste)
const locker = { enabled: true, allowlist: [], blocklist: [], blockKeywords: true, blockDomains: true, blockExtended: false };
const D = path.join(__dirname, '../data');
for (const h of ['porno-frei.ch', 'pornofrei.de', 'freivonporn.de', 'nofap.com', 'pornosucht-hilfe.de']) assert.strictEqual(filter.check('https://' + h + '/', locker, D), 'allow', 'Hilfe-Adresse gesperrt: ' + h);
for (const h of ['pornhub.com', 'freeporn.com', 'porno-frei-gratis.de', 'porno-frei-ansehen.pages.dev', 'non-stop-porn.com', 'beste-pornos.de', 'porn-free-videos.com']) assert.notStrictEqual(filter.check('https://' + h + '/', locker, D), 'allow', 'Porno-Adresse offen: ' + h);

// Seitentext: Urteil aus der Chrome-Erweiterung (gleich wie im Lumen-Browser)
const csrc = fs.readFileSync(path.join(__dirname, '../../chrome-erweiterung/src/content.js'), 'utf8');
const teil = csrc.slice(csrc.indexOf('// ---------- Texte: Themen-Erkennung'), csrc.indexOf('// SEITENURTEIL-ENDE'));
const seitenUrteil = new Function('require', 'let shopPage = false;\n' + teil + '\nreturn seitenUrteil;')(() => require('../../chrome-erweiterung/src/seitenmodell.js'));
const fuell = n => Array(n).fill('Heute schreibe ich über den Alltag, die Familie, die Arbeit und kleine Schritte im Leben.').join(' ');
const hilfe = [
  ['Endlich frei von Pornos – Free & Strong', 'Pornos Pornos Pornos Pornos Pornos Pornos Pornos Pornos Pornos Pornos Pornografie Porno Porno. Hilfe, Glaube und Gebet. ' + fuell(5)],
  ['Endlich frei von Pornos und Pornosucht | Free & Strong', 'Pornos versprechen viel. Viele Männer kämpfen mit Pornos. Pornosucht ist real. Porno zerstört Beziehungen. Der Kurs hilft dir, von Pornos loszukommen. Hilfe, Beratung, Glaube und Gebet begleiten dich. Studie zeigt: Porno verändert das Gehirn. ' + fuell(30)],
  ['Pornosucht überwinden: Wege aus der Abhängigkeit', 'Wer Porno schaut, merkt oft spät die Sucht. Pornografie, Porno und Rückfall: Therapie und Beratung helfen. Hilfe für Betroffene. ' + fuell(20)],
  ['NoFap: quit porn for good', 'Porn addiction recovery. Porn changes your brain. Many quit porn and find freedom. Research and therapy help. Recovery is possible. ' + fuell(20)],
  ['Libre de la pornographie – sortir de la dépendance', 'La pornographie et le porno: dépendance, thérapie et prière. Prévention et aide. ' + fuell(20)]
];
for (const [kopf, text] of hilfe) assert.strictEqual(seitenUrteil(kopf, text, '', true), false, 'Hilfeseite gesperrt: ' + kopf);
const porno = [
  ['Gratis Pornos – XXX Sexvideos', 'Porno Videos xxx. Neue Sexvideos jeden Tag. MILF, Gangbang, Blowjob, Creampie. Porno gratis ansehen. ' + fuell(5)],
  ['Pornos frei ansehen ohne Anmeldung', 'Porno, Porno, Porno. Sexfilm, Sexcam, Nacktvideo, Titten, Pussy. Jetzt geile Pornos ansehen. ' + fuell(5)],
  ['Pornosucht? Egal – hier die besten Pornos', 'Porno xxx hentai milf blowjob gangbang cumshot creampie dildo pussy titten sexvideo sexcam onlyfans. ' + fuell(5)],
  ['Porn recovery videos', 'xxx porn videos. Hot sex, MILF, blowjob, handjob, gangbang, creampie, threesome. Free porn. ' + fuell(5)]
];
for (const [kopf, text] of porno) assert.notStrictEqual(seitenUrteil(kopf, text, '', true), false, 'Porno-Seite offen: ' + kopf);
// Beichte: Daten gültig, Punkte im richtigen Land, Websites nie gesperrt
const wb = {}; require('vm').runInNewContext(fs.readFileSync(path.join(__dirname, '../ui/beichte-daten.js'), 'utf8'), { window: wb });
const B = wb.LUMEN_BEICHTE; assert(B.orte.length >= 1000, 'zu wenige Beichtorte');
const RAHMEN = { ch: [45.8, 47.9, 5.9, 10.5], de: [47.2, 55.1, 5.8, 15.1], at: [46.3, 49.1, 9.4, 17.2], fr: [41.2, 51.2, -5.3, 9.7], it: [35.4, 47.2, 6.5, 18.6],
  gb: [49.8, 60.9, -8.7, 1.9], ie: [51.3, 55.5, -10.7, -5.9], us: [18.5, 71.5, -170, -66], ca: [41.6, 70, -141.1, -52.5] };
for (const l of Object.keys(RAHMEN)) assert(B.orte.some(o => o.l === l), 'kein Ort im Land ' + l);
const bHosts = new Set();
for (const o of B.orte) {
  assert(B.arten[o.a], 'Art unbekannt: ' + o.n); assert(o.n && o.adr, 'Name/Adresse fehlt');
  const [a, b2, c, d] = RAHMEN[o.l]; assert(o.lat > a && o.lat < b2 && o.lon > c && o.lon < d, 'Punkt ausserhalb: ' + o.n);
  if (o.tel) assert(/^\+\d{8,15}$/.test(o.tel), 'Telefon: ' + o.n);
  if (o.web) { assert(/^https:\/\//.test(o.web), 'Link nicht https: ' + o.n); bHosts.add(new URL(o.web).hostname.replace(/^www\./, '')); }
}
for (const k of Object.keys(B.arten)) assert(B.orte.some(o => o.a === k), 'keine Orte für ' + k);
const strengB = { ...streng, allowlist: [...bHosts] };
for (const h of bHosts) assert.strictEqual(filter.check('https://' + h + '/', strengB, D), 'allow', 'Beichtseite gesperrt: ' + h);
// Nur katholische Orte, keine Kirchen anderer Gemeinschaften (die Quelle Wikidata mischte sie darunter, 24.12.)
for (const o of B.orte) assert(!/orthodox|anglikan|anglican|episcopal|church of (scotland|england|ireland)|polish national/i.test([o.n, o.zus, o.web].join(' ')), 'keine katholische Kirche: ' + o.n);
for (const n of ['York Minster', 'Dunblane', 'Brechin', 'Dornoch', 'Kilfenora']) assert(!B.orte.some(o => o.a === 'bistum' && o.n.includes(n)), 'keine katholische Kathedrale: ' + n);
// Jedes Bistum hat seinen Namen auf Englisch, Französisch und Italienisch
require('vm').runInNewContext(fs.readFileSync(path.join(__dirname, '../ui/beichte-namen.js'), 'utf8'), { window: wb });
const ohneNamen = [...new Set(B.orte.filter(o => o.a === 'bistum' && o.zus && !(wb.LUMEN_BEICHTE_NAMEN.bistum[o.zus] || [])[0]).map(o => o.zus))];
assert.deepStrictEqual(ohneNamen, [], 'Bistum ohne englischen Namen');
console.log('anlaufstellen-kurs: ok,', A.stellen.length, 'Stellen,', B.orte.length, 'Beichtorte');
