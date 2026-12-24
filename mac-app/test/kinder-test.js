// iPhone eines Kindes (Kinder.swift, begleiter/app.js): beide Seiten rechnen gleich, QR-Code lesbar gebaut, Texte in vier Sprachen
const assert = require('assert'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..'), lies = f => fs.readFileSync(path.join(R, f), 'utf8').replace(/\r\n/g, '\n');
const app = lies('begleiter/app.js'), sw = lies('iphone-app/Lumen/Kinder.swift'), rc = lies('iphone-app/Lumen/RemoteCode.swift');
// 1. Antwort-Code: gleicher Text im HMAC auf beiden Seiten
assert.ok(app.includes('`lumen-anfrage|${a}|${z}|${dauer}`') && sw.includes('"lumen-anfrage|\\(a)|\\(z)|\\(dauer)"'), 'Antwort-Code rechnet gleich');
assert.ok(rc.includes('Data("lumen-person".utf8)') && app.includes("enc.encode('lumen-person')"), 'Kennung rechnet gleich');
// 2. QR-Code: alles, was das Kinder-iPhone liest, schreibt der Begleiter auch
const sende = app.slice(app.indexOf('function kindqr()'), app.indexOf('function kindcode()'));
for (const f of ['v: 1', 'k: P.key', 'n: P.name', 't: Math.floor(kindGezeigt / 1000)', 'a: P.kind.a', 'nur:', 'sm:', 'yt:', 'ab:', 'bis:', 's: r.s']) assert.ok(sende.includes(f), 'fehlt im QR-Code: ' + f);
for (const f of ['v', 'k', 't', 'r', 'a', 'n', 'e']) assert.ok(sw.includes(`o["${f}"]`), 'iPhone liest nicht: ' + f);
global.self = global; require(path.join(R, 'begleiter/qr.js'));
const svg = global.lumenQrSvg('https://lumenapp-ch.github.io/Lumen/begleiter/#i=' + 'a'.repeat(1200));
assert.ok(/^<svg class="qr"/.test(svg) && svg.length > 5000);
// 3. Der Einrichtungs-Code enthält den Schlüssel: der Begleiter speichert ihn nie, wenn er ihn als Link bekommt
assert.ok(/q\.get\('i'\)\) \{[^\n]*\n\s*ziel = 'kindcode';\n/.test(app));
// 4. Gesperrte Dienste: die Namen der Schutzregeln stimmen
const D = require('../lib/dienste');
for (const m of sw.matchAll(/\("([a-z]+)", \[("[^\]]+)\]\)/g)) for (const h of m[2].match(/[a-z.]+\.[a-z]+/g)) assert.strictEqual(D.schluessel(`https://${h}/`), m[1], h);
assert.strictEqual(D.stufe('https://m.youtube.com/', { dienstRegeln: { 'youtube.com': 'zu' } }), 'zu');
// 5. Sperrseite für Kinder: jeder Satz in fr/it/en
const bl = lies('mac-app/ui/blocked.js'), teil = bl.slice(bl.indexOf('function kindSeite'), bl.indexOf('B.info().then', bl.indexOf('function kindSeite')));
const saetze = [...teil.matchAll(/'([A-ZÄÖÜ][^'\n]{12,})'/g)].map(m => m[1]);
assert.ok(saetze.length > 10);
for (const l of ['fr', 'it', 'en']) { const T = JSON.parse(lies(`mac-app/i18n/${l}.json`)); for (const s of saetze) assert.ok(T[s], `${l}: fehlt: ${s}`); }
// 6. Texte in SwiftUI stehen im Wörterbuch des iPhones
const nat = new Set(lies('iphone-app/Werkzeuge/native-texte.txt').split('\n').map(z => z.split('|')[0]));
for (const m of sw.matchAll(/(?:Text|Button|Toggle|header: \{ Text|localized:|text:|titel:) ?\(?"((?:[^"\\\n]|\\\([^)\n]*\))+)"/g)) { const k = m[1]; if (!k.includes('\\(')) assert.ok(nat.has(k), 'fehlt in native-texte.txt: ' + k); }
// 7. «Ich begleite»: Vertrauensperson und Kind getrennt. Ein neuer Schlüssel ersetzt nie den eines Kindes, und beim Umzug bleibt ein Kind ein Kind.
assert.ok(app.includes("const inB = b => S.personen.filter(x => !!x.kind === (b === 'kind'));"));
assert.ok(/function einrichtenLeer\(start\) \{[^\n]*\n\s*if \(P\.key\) P = personNeu\(\);/.test(app), 'Einrichten beginnt immer mit einer neuen Person');
const einr = app.slice(app.indexOf('async function einrichten()'));
assert.ok(einr.indexOf("bereich('person')") > 0 && einr.indexOf("bereich('person')") < einr.indexOf('P.key = a.key'), 'Schlüssel einer Person landet nie bei einem Kind');
assert.ok(app.includes("'&kd=' + encJson(x.kind)") && (app.match(/kindAus\(q\.get\('kd'\)\)/g) || []).length === 2);
for (const h of ['begleiter/index.html', 'mac-app/ui/begleiten.html']) assert.ok(lies(h).includes('data-r="regeln"'), h);
// 8. Handy eines Kindes (Android, lib/kinder.js): QR-Code des Begleiters, Regeln, Freigaben
const K = require('../lib/kinder'), B = require('../lib/begleiter'), totp = require('../lib/totp'), crypto = require('crypto');
const j = Date.UTC(2026, 11, 22, 12), hex = crypto.randomBytes(20).toString('hex');
const qr = (mehr = {}, r = {}) => B.BASE + 'begleiter/#i=' + B.enc({ v: 1, k: totp.base32(Buffer.from(hex, 'hex')), n: 'Lukas <b>', e: 'Mama', t: j / 1000, a: 12, r: { nur: 1, sm: 1, yt: 1, ab: '20:30', bis: '06:30', s: ['https://www.example.ch/x', 'wikipedia.org', 'kein host'], ...r }, ...mehr });
const c = K.lesen(qr(), j);
assert.deepStrictEqual({ ...c, id: 0 }, { key: hex, id: 0, eltern: 'Mama', name: 'Lukas b', alter: 12, nur: true, sm: true, yt: true, ab: '20:30', bis: '06:30', seiten: ['example.ch', 'wikipedia.org'] });
assert.strictEqual(K.lesen(qr(), j + 601000).fehler, 'abgelaufen');
for (const x of ['', 'https://böse.example/#i=' + qr().split('#i=')[1], qr({ v: 2 }), qr({ k: 'AAAA' }), qr({ r: null }), B.BASE + 'begleiter/#i=xx']) assert.strictEqual(K.lesen(x, j).fehler, 'falsch', x);
let p = K.profilAus(c, j);
assert.ok(!JSON.stringify(p).includes(hex), 'Der Schlüssel der Eltern steht nie in den Einstellungen');
// jede Einstellung heisst wirklich so, der Schutz ist bei Kindern immer streng
const DEF = require('../lib/settings').DEFAULTS, e = K.einstellungen(p);
for (const k of Object.keys(e)) assert.ok(k in DEF, 'unbekannte Einstellung: ' + k);
assert.ok(e.enabled && e.imageFilter && e.videoFilter && e.textFilter && e.strictness === 'strict' && !e.allowlist.length);
assert.strictEqual(D.stufe('https://www.instagram.com/x', e), 'zu'); assert.strictEqual(D.stufe('https://youtu.be/x', e), 'zu');
assert.ok(e.blockedApps.includes('com.google.android.youtube') && e.blockedApps.includes('com.snapchat.android'));
assert.deepStrictEqual(K.einstellungen(K.aendern(p, { sm: false, yt: false })).blockedApps, []);
// Bilder in anderen Apps prüfen (Android): von Anfang an aus, nur die Eltern wählen die Apps, neue Regeln vom Elternhandy lassen die Wahl stehen
{ const b = K.aendern(p, { bilderAn: true, bilder: ['com.instagram.android', 'böse app', 'com.instagram.android'] });
  assert.ok(e.appBilderAn === false && !e.appBilderApps.length); assert.deepStrictEqual(K.einstellungen(K.erneuern(b, c)).appBilderApps, ['com.instagram.android']); assert.ok(K.einstellungen(b).appBilderAn); }
// neue Seiten fragt das Kind an, erlaubte nicht; eine Freigabe gilt eine Stunde oder immer
assert.ok(K.istNoch(p, 'https://neu.ch/', j) && !K.istNoch(p, 'https://de.m.wikipedia.org/wiki/X', j) && !K.istNoch(p, 'lumen://app/start.html', j));
assert.ok(K.istNoch(p, 'https://example.ch.boese.com/', j) && K.istNoch(p, 'https://meinexample.ch/', j), 'nur die Seite selbst');
assert.ok(K.rueckmeldeSeite(B.BASE + 'fr/rueckmeldung.html') && !K.rueckmeldeSeite(B.BASE + 'begleiter/') && !K.rueckmeldeSeite('https://neu.ch/rueckmeldung.html'));
const st = K.oeffnen(p, 'neu.ch', false, false, j);
assert.ok(!K.istNoch(st, 'https://neu.ch/', j) && K.istNoch(st, 'https://neu.ch/', j + 3601000));
const im = K.oeffnen(p, 'neu.ch', true, true, j); assert.ok(!K.istNoch(im, 'https://www.neu.ch/', j + 9e9) && K.textFrei(im, 'neu.ch', j) && !K.textFrei(st, 'neu.ch', j));
assert.ok(K.istNoch(K.aendern(im, { seiten: ['example.ch'] }), 'https://neu.ch/', j), 'Eltern nehmen eine Seite wieder weg');
const ig = K.oeffnen(p, K.ziel('m.instagram.com'), false, false, j);
assert.strictEqual(D.stufe('https://www.instagram.com/', { ...e, dienstRegeln: K.dienstRegeln(ig, e.dienstRegeln, j) }), 'schutz', 'geöffnet, aber mit Schutz');
assert.strictEqual(D.stufe('https://www.instagram.com/', { ...e, dienstRegeln: K.dienstRegeln(ig, e.dienstRegeln, j + 3601000) }), 'zu');
// Reels und Shorts bleiben bei Kindern zu, auch wenn die Eltern den Dienst geöffnet haben (am iPhone Dienste.kurzImmerZu)
for (const u of ['https://www.instagram.com/reels/', 'https://m.youtube.com/shorts/abc']) {
  const k = { ...e, dienstRegeln: K.dienstRegeln(ig, { ...e.dienstRegeln, 'youtube.com': 'schutz', kurzvideos: 'offen' }, j) };
  assert.strictEqual(D.teilZu(u, k), true, u); assert.strictEqual(D.kurzSicht(u, k, []), 'zu', u); assert.strictEqual(D.freigabeFuer(u, k), null, u);
}
// Anfrage: keine Suchwörter, kein Schlüssel
const an = K.anfrage(p, { a: 'ab'.repeat(8), ziel: 'neu.ch', at: j }, 'https://nutzer:geheim@neu.ch/seite?q=suchwort#x', 'noch', 'Für die Schule');
assert.ok(!/suchwort|geheim/.test(JSON.stringify(an)) && !JSON.stringify(an).includes(hex) && an.u === 'https://neu.ch/seite' && an.kd === 1);
for (const w of ['mail', 'verstehen', 'fern', 'begleiten', 'programm', 'nachrichten', 'beichte']) assert.ok(K.versteckt(p).includes(w), w);
assert.ok(!K.versteckt(p).some(w => ['bibel', 'tagebuch', 'anlaufstellen'].includes(w)));
// Seite fürs Kind: Sätze mit Namen und Uhrzeit stehen als Muster in den Wörterbüchern
for (const l of ['fr', 'it', 'en']) { const T = JSON.parse(lies(`mac-app/i18n/${l}.json`)); for (const s of ['Hallo {0}', 'Schutz für {0}', 'Von {0} bis {1} ist Abendruhe.', 'Darf ich {0} öffnen?', 'Der Code hat 6 Ziffern.']) assert.ok(T[s], `${l}: fehlt: ${s}`); }
console.log('kinder-test: ok');
