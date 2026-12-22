// Neuigkeiten und Wahl vor dem Update: node test/update-wahl-test.js
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const N = require('../lib/neuigkeiten'), U = require('../lib/update-wahl');
const { pruefen, github } = require('../build/neuigkeiten.js');
const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
const schluessel = publicKey.export({ type: 'spki', format: 'pem' });
const p = (t, geraete) => ({ geraete, de: t, en: t + ' en', fr: t + ' fr', it: t + ' it' });
const liste = [{ version: '2.40.0', schutz: false, punkte: [p('C')] }, { version: '2.39.0', schutz: true, punkte: [p('nur PC', ['win'])] }, { version: '2.38.0', schutz: false, punkte: [p('A', ['mac'])] }];
const manifest = (l, g = 'mac') => { const m = { version: l[0].version, build: N.buildVon(l[0]), neu: N.fuerManifest(g, l) }; m.signature3 = crypto.sign(null, Buffer.from(N.signedText3(g, m)), privateKey).toString('base64'); return m; };

// Signatur: nur echte Neuigkeiten, nur für dieses Gerät
const m = manifest(liste);
assert.equal(N.ausManifest('mac', m, schluessel).length, 3);
assert.equal(N.ausManifest('win', m, schluessel), null);
assert.equal(N.ausManifest('mac', { ...m, neu: m.neu.replace('"C"', '"X"') }, schluessel), null);
assert.equal(N.ausManifest('mac', { version: '2.40.0' }, schluessel), null); // Manifest von früher
// Übersprungene Versionen zählen mit, auch ihr Schutz-Zeichen; ohne sie ist es kein Schutz-Update
const l = N.ausManifest('mac', m, schluessel);
assert.equal(N.istSchutz(l, 23800, 24000), true); assert.equal(N.istSchutz(l, 23900, 24000), false);
assert.deepEqual(N.inSprache(N.seit(l, 23700, 24000), 'fr').map(e => e.punkte), [['C fr'], [], ['A fr']]);
// Sehr alte Version: älter als alles im Manifest
assert.equal(N.istSchutz(Array.from({ length: 15 }, (_, i) => ({ version: '3.' + (20 - i), build: 32000 - i * 100, punkte: [] })), 20000, 32000), true);

const TAG = 86400000; let t = 1e12;
const neu = () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-wahl-')); return { dir, u: U.create({ dir, geraet: 'mac', schluessel, now: () => t }) }; };
const ohne = manifest([liste[0]]);
{ // Fragen: wartet, zeigt Neuigkeiten, «Jetzt» lädt
  const { u } = neu(); u.auftrag({ modus: 'fragen' });
  assert.equal(u.entscheid(ohne, 23900), false); assert.equal(u.info().da.neu.length, 1); assert.equal(u.info().da.schutz, false);
  t += 30 * TAG; assert.equal(u.entscheid(ohne, 23900), false); // ein gewöhnliches Update wartet beliebig lange
  assert.equal(u.auftrag({ wahl: 'jetzt', build: 99999 }), ''); assert.equal(u.entscheid(ohne, 23900), false); // andere Version als gesehen
  assert.equal(u.auftrag({ wahl: 'jetzt', build: 24000 }), 'jetzt'); assert.equal(u.info().da.laedt, true); assert.equal(u.entscheid(ohne, 23900), true);
  u.fehler(); assert.equal(u.info().da.laedt, false); assert.ok(u.info().da.fehler); assert.equal(u.entscheid(ohne, 23900), true); // nächster Versuch von selbst
  u.nichts(); assert.equal(u.info().da, null); assert.equal(u.info().modus, 'fragen');
}
{ // Später und Überspringen; die nächste Version fragt wieder
  const { u } = neu(); u.auftrag({ modus: 'fragen' }); u.entscheid(ohne, 23900);
  u.auftrag({ wahl: 'spaeter', build: 24000 }); assert.equal(u.info().da.spaeterBis, t + TAG);
  u.auftrag({ wahl: 'weg', build: 24000 }); assert.equal(u.info().da.weg, true); u.entscheid(ohne, 23900); assert.equal(u.info().da.weg, true);
  const naechste = manifest([{ version: '2.41.0', schutz: false, punkte: [p('D')] }, liste[0]]);
  assert.equal(u.entscheid(naechste, 23900), false); assert.equal(u.info().da.weg, false); assert.equal(u.info().da.neu.length, 2);
}
{ // Schutz-Update: nicht überspringbar, nach drei Tagen kommt es von selbst; ein weiteres verlängert die Frist nicht
  const { u, dir } = neu(); u.auftrag({ modus: 'fragen' }); const start = t;
  assert.equal(u.entscheid(m, 23800), false); assert.equal(u.info().da.schutz, true); assert.equal(u.info().da.frist, start + 3 * TAG);
  u.auftrag({ wahl: 'weg', build: 24000 }); assert.equal(u.info().da.weg, false); assert.ok(u.info().da.spaeterBis);
  t += 2 * TAG; const noch = manifest([{ version: '2.41.0', schutz: true, punkte: [p('D')] }, ...liste]);
  assert.equal(u.entscheid(noch, 23800), false); assert.equal(u.info().da.frist, start + 3 * TAG);
  t += TAG; assert.equal(u.entscheid(noch, 23800), true);
  fs.writeFileSync(path.join(dir, 'update-wahl.json'), '{kaputt'); assert.equal(u.info().modus, U.STANDARD); // kein Absturz
}
{ const { u } = neu(); u.auftrag({ modus: 'automatisch' }); assert.equal(u.entscheid(ohne, 23900), true); }
{ const { u } = neu(); u.auftrag({ modus: 'fragen' }); assert.equal(u.entscheid({ version: '2.40.0', build: 24000 }, 23900), false); assert.deepEqual(u.info().da.neu, []); }

// Kein Release ohne Neuigkeiten
const gut = [{ version: '2.40.0', schutz: false, punkte: [p('Gut')] }];
assert.deepEqual(pruefen(gut, { version: '2.40.0' }), []);
assert.ok(pruefen(gut, { version: '2.41.0' })[0].includes('keinen Eintrag'));
assert.ok(pruefen([{ version: '2.40.0', punkte: [{ de: 'A', en: 'A', fr: '', it: 'Bug' }] }], { version: '2.40.0' }).length >= 4);
assert.ok(github(gut, 'Kopf\n\n## Neu in Lumen 2.39.0\n\nalt').indexOf('2.40.0') < github(gut, 'Kopf\n\n## Neu in Lumen 2.39.0\n\nalt').indexOf('2.39.0'));
// Ganze Kette (Windows-Teil, läuft überall): ohne Ja wird nichts geladen, nach «Jetzt» beginnt das Laden
(async () => {
  const { u } = neu(), up = require('../lib/win/update'), upd = require('../lib/updater'), geholt = [], alt = global.fetch;
  u.auftrag({ modus: 'fragen' });
  global.fetch = async url => { geholt.push(url); if (url.endsWith('.zip')) throw new Error('bis hierher'); return { ok: true, json: async () => ({ ...ohne, win: { url: 'https://test.invalid/l.zip', sha256: 'x' } }) }; };
  const P = require('../lib/plattform'), dir = P.SYSTEM_DIR; P.SYSTEM_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-kette-'));
  const lauf = v => up.checkAndInstall(() => {}, u, { manifestUrl: () => 'https://test.invalid/m.json', installedPkg: () => ({ version: v }), verifyManifest: () => true, verifyBuild: () => true, istNeuer: (m, pkg) => m.build > upd.buildVon(pkg), buildVon: upd.buildVon });
  assert.equal(await lauf('2.39.0'), 'wartet 2.40.0'); assert.deepEqual(geholt, ['https://test.invalid/m.json']); assert.equal(u.info().da.version, '2.40.0');
  u.auftrag({ wahl: 'jetzt', build: 24000 }); await assert.rejects(lauf('2.39.0'), /bis hierher/); assert.ok(geholt.includes('https://test.invalid/l.zip'));
  assert.match(await lauf('2.40.0'), /^aktuell/); assert.equal(u.info().da, null);
  global.fetch = alt; P.SYSTEM_DIR = dir;
  console.log('update-wahl-test: ok');
})().catch(e => { console.error(e); process.exit(1); });
