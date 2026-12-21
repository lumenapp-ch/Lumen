// Schutz-Abgleich (2.22): strenger gilt sofort, lockerer wartet auf das Passwort der Vertrauensperson
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const ab = require('../lib/abgleich');
const SA = require('../lib/schutz-abgleich');
const { DEFAULTS } = require('../lib/settings');

const ordnerNeu = () => fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-schutzab-'));

// Ein Gerät wie in main.js: Einstellungen, wartendes Lockern, fremde Felder
function geraet(art, einst, key, tresor) {
  const d = { art, einst: { ...einst }, offen: {}, fremd: {}, st: { tresor, basis: {}, stand: {} } };
  d.A = {
    lesen() {
      const g = SA.auszug(d.einst, art);
      for (const k of Object.keys(d.offen)) { if (SA.gleich(g[k], d.offen[k].alt)) g[k] = d.offen[k].neu; else delete d.offen[k]; }
      return { v: 1, s: { ...d.fremd, ...g } };
    },
    zusammen: (k, l, f, b) => SA.zusammen(v => ab.pruefwert(k, v), l.s, f.s, b),
    async schreiben(m) {
      const bek = new Set(SA.BEKANNT[art]);
      d.fremd = Object.fromEntries(Object.entries(m.s).filter(([k]) => !bek.has(k)));
      const { sofort, offen } = SA.teilen(Object.fromEntries(Object.entries(m.s).filter(([k]) => bek.has(k))), SA.auszug(d.einst, art));
      Object.assign(d.einst, SA.fuerGeraet(sofort, art));
      d.offen = offen;
    }
  };
  d.lauf = o => ab.bereichAbgleichen({ ordner: o, name: 'schutz', A: d.A, key, st: d.st, erzwingen: true });
  d.lockern = () => { Object.assign(d.einst, SA.fuerGeraet(Object.fromEntries(Object.entries(d.offen).map(([k, v]) => [k, v.neu])), art)); d.offen = {}; };
  return d;
}
const iphoneStandard = { enabled: true, blockDomains: true, blockExtended: false, blockKeywords: true, safeSearch: true, imageFilter: true, bildschirmPruefung: true, videoFilter: true, textFilter: true, strict: true, blockMediaDownloads: true, allowlist: [], blocklist: [], focusGuard: true, focusMinutes: 15, focusLongMinutes: 60, focusSites: [], eveningFrom: '', eveningTo: '06:00', youtubeRuhig: true, shopMode: true, riskLearning: true, dienstRegeln: {}, messenger: [], modus: 'kampf' };

test('Strenger und lockerer auseinanderhalten', () => {
  const g = SA.auszug(DEFAULTS, 'mac');
  assert.strictEqual(g.strict, true);
  assert.ok(!('pinHash' in g) && !('reportEmail' in g) && !('blockMediaDownloads' in g));
  const { sofort, offen } = SA.teilen({ ...g, imageFilter: false, blocklist: ['b.ch', 'a.ch'], focusMinutes: 10, allowlist: ['x.ch'], eveningFrom: '21:00' }, g);
  assert.deepStrictEqual(sofort, { blocklist: ['a.ch', 'b.ch'], focusMinutes: 10 });
  assert.deepStrictEqual(Object.keys(offen).sort(), ['allowlist', 'eveningFrom', 'imageFilter']);
  // Liste mit neuen und entfernten Einträgen: das Dazugekommene gilt sofort, das Entfernen wartet
  const t = SA.teilen({ blocklist: ['a.ch', 'c.ch'] }, { blocklist: ['a.ch', 'b.ch'] });
  assert.deepStrictEqual(t.sofort.blocklist, ['a.ch', 'b.ch', 'c.ch']);
  assert.deepStrictEqual(t.offen.blocklist, { neu: ['a.ch', 'c.ch'], alt: ['a.ch', 'b.ch', 'c.ch'] });
  // 0 Minuten = aus = lockerer
  assert.deepStrictEqual(SA.teilen({ focusMinutes: 0 }, { focusMinutes: 15 }).sofort, {});
  assert.strictEqual(SA.strengster('focusMinutes', 0, 20), 20);
  // Fremde Daten: falsche Typen fallen weg
  assert.deepStrictEqual(SA.teilen({ enabled: 'nein', focusMinutes: 'x', blocklist: 'a', modus: 'irgendwas', pinHash: '00' }, g), { sofort: {}, offen: {} });
  // Mac-Form: strict ↔ strictness
  assert.deepStrictEqual(SA.fuerGeraet({ strict: false, blockMediaDownloads: true }, 'mac'), { strictness: 'normal' });
  assert.deepStrictEqual(SA.fuerGeraet({ strict: false, blockedApps: ['Safari'] }, 'iphone'), { strict: false });
});

test('Mac und iPhone: strenger überall sofort, lockern nur mit Passwort, Mac-Felder bleiben erhalten', async () => {
  const o = ordnerNeu();
  const { key, meta } = ab.tresorNeu('vier wörter nur für mich');
  const mac = geraet('mac', { ...DEFAULTS, blocklist: ['mac.ch'], allowlist: ['a.ch', 'b.ch'] }, key, meta.id);
  const ip = geraet('iphone', { ...iphoneStandard, imageFilter: false, blocklist: ['handy.ch'] }, key, meta.id);
  await mac.lauf(o); await ip.lauf(o); await mac.lauf(o);
  // Erstes Verbinden: auf beiden der strengere Stand
  assert.deepStrictEqual(mac.einst.blocklist, ['handy.ch', 'mac.ch']);
  assert.deepStrictEqual(ip.einst.blocklist, ['handy.ch', 'mac.ch']);
  assert.strictEqual(ip.einst.imageFilter, true);
  assert.deepStrictEqual(ip.einst.allowlist, []); assert.deepStrictEqual(mac.einst.allowlist, [], 'erlaubte Seiten: nur was beide erlauben');
  assert.deepStrictEqual(ip.fremd.blockedApps, [...DEFAULTS.blockedApps].sort());
  assert.deepStrictEqual(mac.offen, {}); assert.deepStrictEqual(ip.offen, {});
  // iPhone macht strenger: Mac übernimmt ohne Passwort
  ip.einst.focusSites = ['news.ch']; ip.einst.focusMinutes = 5;
  await ip.lauf(o); await mac.lauf(o);
  assert.deepStrictEqual(mac.einst.focusSites, ['news.ch']); assert.strictEqual(mac.einst.focusMinutes, 5);
  // Mac lockert (dort mit Passwort): iPhone bleibt streng, bis das Passwort kommt
  mac.einst.allowlist = ['a.ch', 'b.ch', 'c.ch']; mac.einst.imageFilter = false;
  await mac.lauf(o); await ip.lauf(o); await ip.lauf(o); await mac.lauf(o);
  assert.deepStrictEqual(ip.einst.allowlist, []); assert.strictEqual(ip.einst.imageFilter, true);
  assert.deepStrictEqual(Object.keys(ip.offen).sort(), ['allowlist', 'imageFilter']);
  assert.strictEqual(mac.einst.imageFilter, false, 'das iPhone schreibt den strengeren Stand nicht zurück');
  ip.lockern(); await ip.lauf(o); await mac.lauf(o);
  assert.deepStrictEqual(ip.einst.allowlist, ['a.ch', 'b.ch', 'c.ch']); assert.strictEqual(ip.einst.imageFilter, false);
  // Mac-Felder sind nach dem Weg über das iPhone noch da
  assert.deepStrictEqual(mac.einst.blockedApps, DEFAULTS.blockedApps);
  // Beide ändern dasselbe Feld gleichzeitig: der strengere Wert gilt
  mac.einst.focusLongMinutes = 30; ip.einst.focusLongMinutes = 45;
  await mac.lauf(o); await ip.lauf(o); await mac.lauf(o);
  assert.strictEqual(mac.einst.focusLongMinutes, 30); assert.strictEqual(ip.einst.focusLongMinutes, 30);
});

test('Wächter: übernimmt ohne Passwort nur Strengeres, Lockern nur mit Passwort', async () => {
  const dir = ordnerNeu();
  const schutz = require('../lib/schutz').create({ dir, app: path.join(dir, 'gibtsnicht.app'), plist: path.join(dir, 'x.plist'), win: false, root: false, now: () => Date.now() });
  schutz.setupInbox();
  fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify({ ...DEFAULTS, pinHash: 'waechter', pinSalt: null }));
  const salt = 'abc', pinHash = crypto.pbkdf2Sync('geheim', salt, 200000, 32, 'sha256').toString('hex');
  fs.writeFileSync(path.join(dir, 'pin.json'), JSON.stringify({ pinHash, pinSalt: salt }));
  const id = () => crypto.randomBytes(16).toString('hex');
  const job = o => fs.writeFileSync(path.join(schutz.INBOX, o.cmd + '-' + o.id + '.json'), JSON.stringify(o));
  const antwort = i => JSON.parse(fs.readFileSync(path.join(dir, 'antwort', i + '.json')));
  const einst = () => JSON.parse(fs.readFileSync(path.join(dir, 'settings.json')));
  const i1 = id(); job({ cmd: 'schutzStrenger', id: i1, p: { imageFilter: false, enabled: false, blocklist: ['neu.ch'], strict: false, pinHash: null } });
  await schutz.inbox();
  assert.strictEqual(antwort(i1).ergebnis, 'ok');
  let s = einst();
  assert.strictEqual(s.imageFilter, true); assert.strictEqual(s.enabled, true); assert.strictEqual(s.strictness, 'strict');
  assert.deepStrictEqual(s.blocklist, ['neu.ch']); assert.strictEqual(s.pinHash, 'waechter');
  const i2 = id(); job({ cmd: 'schutzLockern', id: i2, pin: 'falsch', p: { imageFilter: false } });
  await schutz.inbox();
  assert.strictEqual(antwort(i2).ergebnis, 'falsch'); assert.strictEqual(einst().imageFilter, true);
  const i3 = id(); job({ cmd: 'schutzLockern', id: i3, pin: 'geheim', p: { imageFilter: false, pinHash: null, reportEmail: 'x@y.ch' } });
  await schutz.inbox();
  assert.strictEqual(antwort(i3).ergebnis, 'ok');
  s = einst(); assert.strictEqual(s.imageFilter, false); assert.strictEqual(s.pinHash, 'waechter'); assert.strictEqual(s.reportEmail, '');
});
