// Doppelte Passwörter zusammenführen (lib/passwort-doppelt.js) im Speicher, beim Importieren, Abgleichen und Umziehen.  Aufruf: node test/passwort-doppelt-test.js
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const PD = require('../lib/passwort-doppelt'), { baseDomain } = require('../lib/hauptadresse'), pwLib = require('../lib/passwoerter'), ab = require('../lib/abgleich'), U = require('../lib/umzug');
const ss = p => ({ isEncryptionAvailable: () => true, encryptString: s => Buffer.from(p + crypto.randomBytes(2).toString('hex') + Buffer.from(s).toString('hex')), decryptString: b => { b = b.toString(); if (!b.startsWith(p)) throw new Error('falsch'); return Buffer.from(b.slice(p.length + 4), 'hex').toString(); } });
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-doppelt-'));
let nr = 0; const e = (host, user, pw, u = 1000, mehr = {}) => ({ id: 'i' + (++nr), host, user, pw, notiz: '', t: u, u, ...mehr });
const alle = l => new Set(l.flatMap(i => [i.pw, ...(i.alt || []).map(a => a.pw)]));
const zf = l => PD.zusammenfuehren(l, baseDomain);

// ---- Regeln ----
{ // gleiche Seite, gleicher Name, verschiedene Passwörter: neustes gilt, altes bleibt
  const r = zf([e('sbb.ch', 'lukas', 'alt', 1000, { notiz: 'A' }), e('www.sbb.ch', 'lukas', 'neu', 3000, { notiz: 'B' }), e('sbb.ch', 'lukas', 'mittel', 2000)]);
  assert.strictEqual(r.items.length, 1); assert.strictEqual(r.n, 2); assert.strictEqual(r.items[0].pw, 'neu');
  assert.deepStrictEqual(r.items[0].alt, [{ pw: 'mittel', t: 2000 }, { pw: 'alt', t: 1000 }]); assert.strictEqual(r.items[0].notiz, 'B\nA'); assert.strictEqual(r.items[0].t, 1000);
  assert.strictEqual(zf(r.items).n, 0); assert.strictEqual(zf(r.items).items[0], r.items[0], 'zweites Mal ändert nichts'); }
const n = (...l) => zf(l).items.length;
assert.strictEqual(n(e('google.com', 'a@b.ch', 'x'), e('accounts.google.com', 'A@b.ch ', 'x')), 1, 'gleiche Hauptadresse, gleiches Passwort, Mail-Schreibweise');
assert.strictEqual(n(e('mail.uni.ch', 'lukas', 'x'), e('intranet.uni.ch', 'lukas', 'y')), 2, 'Unteradressen mit verschiedenen Passwörtern bleiben');
assert.strictEqual(n(e('a.sharepoint.com', 'lukas', 'x'), e('b.sharepoint.com', 'lukas', 'x')), 2, 'Firmen-Adressen sind eigene Seiten');
assert.strictEqual(n(e('a.myshopify.com', 'lukas', 'x'), e('b.myshopify.com', 'lukas', 'x')), 2);
assert.strictEqual(n(e('sbb.ch', 'lukas', 'x'), e('sbb.ch', 'anna', 'x')), 2, 'verschiedene Konten bleiben');
assert.strictEqual(n(e('sbb.ch', 'Lukas', 'x'), e('sbb.ch', 'lukas', 'x')), 2, 'Benutzernamen genau wie geschrieben');
assert.strictEqual(n(e('sbb.ch', 'lukas', 'x'), e('post.ch', 'lukas', 'x')), 2);
{ const r = zf([e('sbb.ch', '', 'x', 9000), e('sbb.ch', 'lukas', 'x', 1000)]); assert.strictEqual(r.items.length, 1); assert.strictEqual(r.items[0].user, 'lukas'); }
assert.strictEqual(n(e('sbb.ch', '', 'x'), e('sbb.ch', 'lukas', 'y')), 2, 'ohne Namen und anderes Passwort bleibt');

// Zufall: nie geht ein Passwort verloren, Reihenfolge egal, zweites Mal ändert nichts
let samen = 7; const z = k => (samen = (samen * 1103515245 + 12345) & 0x7fffffff) % k;
const HO = ['a.ch', 'www.a.ch', 'login.a.ch', 'b.ch', 'x.github.io', 'y.github.io'], NA = ['', 'lukas', 'Lukas', 'l@a.ch', 'L@a.ch'], PW = ['p1', 'p2', 'p3'];
const zufall = k => Array.from({ length: k }, () => e(HO[z(6)], NA[z(5)], PW[z(3)], 1000 + z(4)));
const sortiert = l => l.map(ab.stabil).sort();
const jeSeite = l => { const m = {}; for (const i of l) for (const p of alle([i])) (m[baseDomain(i.host)] ??= new Set()).add(p); return Object.fromEntries(Object.entries(m).sort().map(([k, v]) => [k, [...v].sort()])); };
for (let k = 0; k < 400; k++) {
  const l = zufall(2 + z(9)), r = zf(l);
  assert.deepStrictEqual(jeSeite(r.items), jeSeite(l)); assert.strictEqual(zf(r.items).n, 0);
  assert.deepStrictEqual(sortiert(zf([...l].reverse()).items), sortiert(r.items));
}

// ---- Speicher am Mac ----
const dir = tmp(), S0 = ss('A'), datei = path.join(dir, 'passwoerter.json');
const roh = (i, s = S0) => ({ ...i, pw: s.encryptString(i.pw).toString('base64') });
fs.writeFileSync(datei, JSON.stringify({ items: [roh(e('sbb.ch', 'lukas', 'alt', 1000)), roh(e('sbb.ch', 'lukas', 'neu', 2000)), roh(e('post.ch', 'lukas', 'p')), { ...e('kaputt.ch', 'x', ''), pw: 'AAAA' }], never: ['nie.ch'] }));
let S = pwLib.create(dir, S0);
assert.strictEqual(S.list().length, 3); assert.strictEqual(S.vereint(), 1); assert.strictEqual(S.vereint(), 0, 'nur einmal melden');
let sbb = S.list().find(i => i.host === 'sbb.ch'); assert.strictEqual(S.get(sbb.id), 'neu'); assert.deepStrictEqual(sbb.frueher, [1000]); assert.strictEqual(S.getFrueher(sbb.id, 0), 'alt'); assert.strictEqual(S.getFrueher(sbb.id, 5), null);
assert.ok(S.list().some(i => i.host === 'kaputt.ch'), 'nicht Entschlüsselbares bleibt unberührt');
S = pwLib.create(dir, S0); assert.strictEqual(S.vereint(), 0); assert.strictEqual(S.getFrueher(sbb.id, 0), 'alt', 'bleibt nach Neustart');
assert.ok(!JSON.stringify(S.list()).includes('alt"') && !fs.readFileSync(datei, 'utf8').includes('"alt":[{"pw":"alt'));
// Speichern: altes Passwort wird zum früheren, zurückgesetztes nicht doppelt
S.put({ host: 'sbb.ch', user: 'lukas', pw: 'ganz neu' }); sbb = S.list().find(i => i.host === 'sbb.ch');
assert.deepStrictEqual([0, 1].map(k => S.getFrueher(sbb.id, k)), ['neu', 'alt']);
S.put({ host: 'sbb.ch', user: 'lukas', pw: 'alt' }); sbb = S.list().find(i => i.host === 'sbb.ch'); assert.strictEqual(sbb.frueher.length, 2); assert.strictEqual(S.get(sbb.id), 'alt');
assert.strictEqual(S.state('www.sbb.ch', '', 'alt'), 'same'); assert.strictEqual(S.state('sbb.ch', 'lukas', 'y'), 'changed'); assert.strictEqual(S.state('sbb.ch', 'anna', 'y'), 'new');
// Bearbeiten macht zwei Einträge gleich: zusammengeführt, die Antwort nennt den bleibenden Eintrag
const an = S.put({ host: 'sbb.ch', user: 'anna', pw: 'a1' }), r1 = S.edit(an.id, { user: 'lukas', pw: '' });
assert.strictEqual(S.list().filter(i => i.host === 'sbb.ch').length, 1); assert.ok(S.list().some(i => i.id === r1.id)); assert.strictEqual(S.get(r1.id), 'a1'); assert.strictEqual(r1.frueher.length, 3);
assert.ok(S.put({ host: 'kaputt.ch', user: 'x', pw: 'geht wieder' })); assert.strictEqual(S.get(S.list().find(i => i.host === 'kaputt.ch').id), 'geht wieder');
// Importieren
const csv = 'Title,URL,Username,Password,Notes\nPost,https://post.ch/,lukas,p,\nPost,https://post.ch/login,lukas,p2,Notiz\nNeu,https://neu.ch/,anna,n1,\nNeu,https://www.neu.ch/,anna,n1,\nNie,https://nie.ch,a,b,\n';
let im = S.importCsv(csv); assert.deepStrictEqual(im, { ok: true, n: 5, doppelt: 3 });
const po = () => S.list().find(i => i.host === 'post.ch'); assert.strictEqual(S.get(po().id), 'p2'); assert.strictEqual(S.getFrueher(po().id, 0), 'p'); assert.strictEqual(po().notiz, 'Notiz'); assert.strictEqual(S.state('nie.ch', 'a', 'b'), 'same');
S.put({ host: 'post.ch', user: 'lukas', pw: 'p3' }); const vor = S.list().length; im = S.importCsv(csv);
assert.strictEqual(im.doppelt, 5); assert.strictEqual(S.list().length, vor); assert.strictEqual(S.get(po().id), 'p3', 'alte Datei macht altes Passwort nicht wieder gültig'); assert.strictEqual(po().notiz, 'Notiz');
// Ausfüllen: genaue Adresse zuerst
S.importCsv('url,username,password\nhttps://mail.uni.ch,lukas,m\nhttps://intranet.uni.ch,lukas,i\n');
assert.deepStrictEqual(S.forHost('mail.uni.ch').map(i => S.getForHost(i.id, 'mail.uni.ch')), ['m']); assert.strictEqual(S.forHost('uni.ch').length, 2);
// Umzug: frühere Passwörter kommen mit und sind neu verschlüsselt
const dir2 = tmp(); U.einspielen(dir2, ss('B'), U.oeffnen(U.packen(dir, S0, 'geheim'), 'geheim'));
const S2 = pwLib.create(dir2, ss('B')); assert.strictEqual(S2.list().length, S.list().length); assert.strictEqual(S2.getFrueher(po().id, 0), S.getFrueher(po().id, 0)); assert.ok(S2.getFrueher(po().id, 0));

// ---- Abgleich: Mac, iPhone (abgleich-werk.js mit denselben Dateien wie Web/passwort-lib.js) und ein Gerät mit älterem Lumen ----
const key = crypto.randomBytes(32), lib = f => fs.readFileSync(path.join(__dirname, '..', 'lib', f), 'utf8'), modul = (name, js) => 'var ' + name + ' = (function () { var module = { exports: {} };\n' + js + '\nreturn module.exports; })();\n';
const ctx = vm.createContext({ __hmac: s => crypto.createHmac('sha256', key).update(s).digest('base64') });
vm.runInContext(modul('PSL', lib('psl-bundle.js')) + modul('HA', lib('hauptadresse.js').replace("require('./psl-bundle')", 'PSL')) + modul('PD', lib('passwort-doppelt.js')) + 'var SA = {};\n' + fs.readFileSync(path.join(__dirname, '../../iphone-app/WebEigen/abgleich-werk.js'), 'utf8'), ctx);
const kopie = o => JSON.parse(JSON.stringify(o));
const mac = (k, l, f, b, fz) => PD.zusammen((lo, fe, ba, id, opt) => ab.dreiWege(k, lo, fe, ba, id, opt), l, f, b, fz, baseDomain);
const iphone = (k, l, f, b, fz) => { ctx.a = kopie([l, f, b || {}, !!fz]); return kopie(vm.runInContext("AB.zusammen('passwoerter', a[0], a[1], a[2], a[3])", ctx)); };
const altId = i => i.host.toLowerCase().replace(/^www\./, '') + '\n' + String(i.user || '');
const frueheres = (k, l, f, b = {}, fz) => { const it = ab.dreiWege(k, l.items, f.items, b.i, altId, { zeit: i => i.u || i.t || 0, fernZuerst: fz }), nv = ab.dreiWege(k, l.never, f.never, b.n, x => x, { fernZuerst: fz }); return { obj: { items: it.liste, never: nv.liste }, basis: { i: it.basis, n: nv.basis } }; };
const ohneAlt = m => ({ ...m, items: m.items.map(({ alt, ...i }) => i) });
const geraet = (items, zus, nehmen = m => m) => ({ db: { items, never: [] }, st: { tresor: 'T', basis: {}, stand: {} }, A() { return { lesen: () => kopie(this.db), zusammen: zus, schreiben: m => { this.db = kopie(nehmen(m)); } }; } });
const ab1 = (ordner, g) => ab.bereichAbgleichen({ ordner, name: 'passwoerter', A: g.A(), key, st: g.st });
(async () => {
  for (const [za, zb] of [[mac, iphone], [iphone, mac]]) for (let k = 0; k < 40; k++) {
    const ordner = tmp(), a = geraet(zufall(6), za), b = geraet(zufall(6), zb), vorher = jeSeite([...a.db.items, ...b.db.items]);
    for (let i = 0; i < 3; i++) { await ab1(ordner, a); await ab1(ordner, b); }
    assert.deepStrictEqual(jeSeite(a.db.items), vorher, 'kein Passwort verloren'); assert.ok(ab.gleich(a.db, b.db)); assert.strictEqual(zf(a.db.items).n, 0);
    assert.strictEqual(await ab1(ordner, a), false); assert.strictEqual(await ab1(ordner, b), false, 'kein Hin und Her');
    // Beide ändern gleichzeitig dasselbe Konto: das neuere gilt, das andere bleibt als früheres
    const i = a.db.items[0], j = b.db.items.find(x => x.id === i.id), alt = i.pw;
    a.db.items[0] = PD.mitPasswort(i, 'auf A', 9e12); b.db.items[b.db.items.indexOf(j)] = PD.mitPasswort(j, 'auf B', 9e12 + 5);
    for (let s = 0; s < 3; s++) { await ab1(ordner, a); await ab1(ordner, b); }
    const x = a.db.items.find(x => x.id === i.id); assert.strictEqual(x.pw, 'auf B'); assert.ok(alle([x]).has('auf A') && alle([x]).has(alt)); assert.ok(ab.gleich(a.db, b.db));
    // Löschen geht durch
    a.db.items = a.db.items.filter(y => y.id !== i.id); for (let s = 0; s < 2; s++) { await ab1(ordner, a); await ab1(ordner, b); }
    assert.ok(!b.db.items.some(y => y.id === i.id)); assert.ok(ab.gleich(a.db, b.db));
  }
  { // Hier zusammengeführt, dort gleichzeitig einer der beiden gelöscht: der Zugang bleibt
    const ordner = tmp(), l = [e('a.ch', 'l@a.ch', 'x', 1000), e('login.a.ch', 'l@a.ch', 'x', 2000)], a = geraet(kopie(l), frueheres, ohneAlt), b = geraet(kopie(l), frueheres, ohneAlt);
    await ab1(ordner, a); await ab1(ordner, b);
    const A2 = geraet(zf(a.db.items).items, mac); A2.st = a.st; b.db.items.splice(1, 1); await ab1(ordner, b); await ab1(ordner, A2);
    assert.ok(alle(A2.db.items).has('x')); }
  { // Gerät mit älterem Lumen kennt «alt» nicht und lässt es weg: hier bleiben die früheren Passwörter trotzdem
    const ordner = tmp(), a = geraet(zf([e('a.ch', 'l', 'alt', 1000), e('a.ch', 'l', 'neu', 2000)]).items, mac), b = geraet([], frueheres, ohneAlt);
    for (let i = 0; i < 4; i++) { await ab1(ordner, a); await ab1(ordner, b); }
    b.db.items[0] = { ...b.db.items[0], pw: 'dort neu', u: 9e12 }; for (let i = 0; i < 3; i++) { await ab1(ordner, b); await ab1(ordner, a); }
    assert.strictEqual(a.db.items[0].pw, 'dort neu'); assert.deepStrictEqual([...alle(a.db.items)].sort(), ['alt', 'dort neu', 'neu']); }
  { // Zwei Fassungen mit derselben Dateizeit: die Änderung des anderen Geräts kommt trotzdem an
    const ordner = tmp(), l = [e('a.ch', 'l', 'alt', 1000)], a = geraet(kopie(l), mac), b = geraet(kopie(l), mac), echt = fs.statSync;
    fs.statSync = (...x) => { const r = echt(...x); r.mtimeMs = 5; return r; };
    try {
      await ab1(ordner, a); await ab1(ordner, b);
      a.db.items[0] = PD.mitPasswort(a.db.items[0], 'auf A', 2000); b.db.items[0] = PD.mitPasswort(b.db.items[0], 'auf B', 3000);
      for (let i = 0; i < 2; i++) { await ab1(ordner, a); await ab1(ordner, b); }
    } finally { fs.statSync = echt; }
    for (const g of [a, b]) { assert.strictEqual(g.db.items[0].pw, 'auf B', 'gleiche Dateizeit'); assert.ok(alle(g.db.items).has('auf A')); } }
  for (const [za, zb] of [[mac, iphone], [iphone, mac]]) for (const spaeter of ['A', 'B']) { // Gleichzeitig geändert, die Cloud behält nur die Fassung von A
    const oa = tmp(), ob = tmp(), l = [e('a.ch', 'l', 'alt', 1000)], a = geraet(kopie(l), za), b = geraet(kopie(l), zb);
    const bringen = (von, nach) => fs.copyFileSync(path.join(von, 'passwoerter.lumen'), path.join(nach, 'passwoerter.lumen'));
    await ab1(oa, a); bringen(oa, ob); await ab1(ob, b);
    a.db.items[0] = PD.mitPasswort(a.db.items[0], 'auf A', spaeter === 'A' ? 3000 : 2000); b.db.items[0] = PD.mitPasswort(b.db.items[0], 'auf B', spaeter === 'B' ? 3000 : 2000);
    await ab1(oa, a); await ab1(ob, b); bringen(oa, ob); await ab1(ob, b); bringen(ob, oa); await ab1(oa, a);
    for (const g of [a, b]) { assert.strictEqual(g.db.items[0].pw, 'auf ' + spaeter, 'das neuere gilt'); assert.deepStrictEqual([...alle(g.db.items)].sort(), ['alt', 'auf A', 'auf B']); }
    // Danach dort bewusst geändert, mit nachgehender Uhr: gilt trotzdem, weil die Fassung das bisherige Passwort kennt
    a.db.items[0] = PD.mitPasswort(a.db.items[0], 'danach', 2500); await ab1(oa, a); bringen(oa, ob); await ab1(ob, b);
    assert.strictEqual(b.db.items[0].pw, 'danach'); }
  console.log('passwort-doppelt-test: ok');
})().catch(err => { console.error(err); process.exit(1); });
