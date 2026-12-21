// «Ich begleite» (Begleiter in der App): Kopien aktuell, Kennung gleich gerechnet, Bereich immer gesperrt.
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const ui = n => fs.readFileSync(path.join(__dirname, '..', 'ui', n), 'utf8');
// 1. Die App nutzt genau den Begleiter-Code aus begleiter/ (node build/begleiter-uebernehmen.js)
const { kopien } = require('../build/begleiter-uebernehmen.js');
for (const [n, inhalt] of Object.entries(kopien())) assert.strictEqual(ui(n), inhalt, n + ' ist veraltet: node build/begleiter-uebernehmen.js');
// 2. Base32 hin und zurück
const totp = require('../lib/totp');
for (let i = 0; i < 20; i++) { const k = crypto.randomBytes(20); assert.ok(totp.fromBase32(totp.base32(k)).equals(k)); }
assert.ok(totp.fromBase32('abcd efgh').equals(totp.fromBase32('ABCDEFGH')));
// 3. Kennung des eigenen Schlüssels: Wächter (schutz.js), Meldungen (meldung.js) und Begleiter (app.js) rechnen gleich
const { personKennung } = require('../lib/meldung');
const key = crypto.randomBytes(20);
assert.strictEqual(personKennung(key), crypto.createHmac('sha256', key).update('lumen-person').digest('base64url').slice(0, 11));
assert.ok(/kennungNennen[\s\S]*createHmac\('sha256', key\)\.update\('lumen-person'\)\.digest\('base64url'\)\.slice\(0, 11\)/.test(fs.readFileSync(path.join(__dirname, '..', 'lib', 'schutz.js'), 'utf8')), 'Wächter nennt die Kennung');
const app = ui('begleiten-app.js').replace(/\r\n/g, '\n'); // Windows: Zeilenenden aus git
assert.ok(app.includes("hmac('SHA-256', base32ToBytes(keyB32), enc.encode('lumen-person'))).slice(0, 11)"), 'Begleiter rechnet die Kennung gleich');
// 4. Keine Selbstfreigabe an allen Stellen, an denen ein Schlüssel hereinkommt
for (const stelle of ['async function einrichten() {\n  const a = angekommen', "$('kOk').onclick = async () =>", 'if (await eigenerSchluessel(key)) { eigen = true; continue; }'])
  assert.ok(app.includes(stelle), 'fehlt: ' + stelle);
assert.ok((app.match(/eigenerSchluessel\(/g) || []).length >= 4);
// 5. Der Bereich ist immer hinter Touch ID / Code (nicht abwählbar)
const L = require('../lib/privat');
assert.ok(L.FEST.includes('begleiten'));
const P = L.create(fs.mkdtempSync(path.join(os.tmpdir(), 'bg-')));
P.setzen({ k: 'begleiten', wert: false }); P.setzen({ an: false }); assert.strictEqual(P.gesperrt('begleiten'), true);
assert.strictEqual(L.seiteVon('lumen://app/begleiten.html#a=xyz'), 'begleiten');
// 6. Nicht in Umzug/Sicherung (Schlüssel anderer Menschen bleiben auf diesem Gerät)
assert.ok(!fs.readFileSync(path.join(__dirname, '..', 'lib', 'umzug.js'), 'utf8').includes('begleiten.json'));
// 7. Seite lädt Brücke vor dem Begleiter-Code
const h = ui('begleiten.html');
assert.ok(h.indexOf('begleiten-bruecke.js') < h.indexOf('begleiten-app.js'));
// 8. Vier Sprachen: gleicher Übersetzer wie Lumen, vollständige Wörterbücher, richtige Reihenfolge der Skripte
const web = n => fs.readFileSync(path.join(__dirname, '..', '..', 'begleiter', n), 'utf8').replace(/\r\n/g, '\n');
assert.strictEqual(web('i18n.js'), ui('i18n.js').replace(/\r\n/g, '\n'), 'begleiter/i18n.js ist veraltet: node build/begleiter-uebernehmen.js');
global.self = global; require('../../begleiter/sprachen.js');
const WB = global.LUMEN_BEGLEITER_T, ks = Object.keys(WB.fr);
assert.ok(ks.length > 400, 'Wörterbuch zu klein');
for (const l of ['it', 'en']) assert.deepStrictEqual(Object.keys(WB[l]).sort(), [...ks].sort(), l + ': andere Texte als fr');
const platz = s => (s.match(/\{\w\}|#/g) || []).sort().join();
for (const l of ['fr', 'it', 'en']) for (const k of ks) assert.strictEqual(platz(WB[l][k]), platz(k), `${l}: Platzhalter in «${k}»`);
// Texte, die nicht auf der Seite stehen, gehen über tr() und müssen im Wörterbuch sein
for (const m of app.matchAll(/tr\('([^']+)'/g)) assert.ok(WB.fr[m[1]] !== undefined, 'fehlt im Wörterbuch: ' + m[1]);
assert.ok(h.indexOf('sprache.js') < h.indexOf('begleiten-sprachen.js') && h.indexOf('begleiten-sprachen.js') < h.indexOf('i18n.js') && h.indexOf('i18n.js') < h.indexOf('begleiten-app.js'));
const ix = web('index.html');
assert.ok(ix.indexOf('sprachen.js') < ix.indexOf('i18n.js') && ix.indexOf('i18n.js') < ix.indexOf('app.js'));
assert.ok(/'sprachen\.js', 'i18n\.js'/.test(web('sw.js')) && web('sw.js').includes("importScripts('speicher.js', 'sprachen.js')"), 'Service Worker hat die Sprachdateien');
// Kurstexte für die Web-App: aus dem Wörterbuch von Lumen erzeugt und aktuell (node mac-app/build/begleiter-kurs-sprachen.js)
const KS = require('../build/begleiter-kurs-sprachen.js');
assert.strictEqual(fs.readFileSync(KS.ZIEL, 'utf8'), KS.inhalt(), 'begleiter/kurs-sprachen.js ist veraltet');
assert.ok(ix.indexOf('sprachen.js') < ix.indexOf('kurs-sprachen.js') && ix.indexOf('kurs-sprachen.js') < ix.indexOf('i18n.js'), 'kurs-sprachen.js nach sprachen.js, vor i18n.js');
assert.ok(web('sw.js').includes("'kurs-sprachen.js'"), 'Service Worker hat kurs-sprachen.js');
for (const l of ['fr', 'it', 'en']) { const T = JSON.parse(fs.readFileSync(path.join(__dirname, '../i18n/' + l + '.json'), 'utf8')); for (const k of KS.texte()) assert.ok(T[k], l + ': Kurstext fehlt im Wörterbuch: ' + k.slice(0, 50)); }
console.log('alle Tests ok');
