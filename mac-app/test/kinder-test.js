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
console.log('kinder-test: ok');
