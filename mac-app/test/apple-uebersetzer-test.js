// Prüft die Verbindung zum Mac-Übersetzer (lib/apple-uebersetzer.js) mit einem nachgebauten Hilfsprogramm
// und dass am Mac nichts mehr an Google geht. Das echte Swift-Programm baut iphone-build.yml auf einem Mac.
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const tx = require('../lib/apple-uebersetzer');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-tx-'));
const helfer = path.join(T, 'helfer');
// Nachbau: «übersetzt» in Grossbuchstaben, erkennt «de», kennt «xx» nicht, «laden» = Sprachpaket abgelehnt
fs.writeFileSync(helfer, `#!/usr/bin/env node
require('readline').createInterface({ input: process.stdin }).on('line', z => {
  const a = JSON.parse(z), o = x => process.stdout.write(JSON.stringify(Object.assign({ id: a.id }, x)) + '\\n');
  if (a.ziel === 'xx') return o({ fehler: 'sprache' });
  if (a.texte.includes('laden')) return o({ fehler: 'abgebrochen' });
  setTimeout(() => o({ texte: a.texte.map(t => t.toUpperCase()), von: a.von || 'de' }), Math.random() * 20);
});`, { mode: 0o755 });

(async () => {
  tx._testPfad(path.join(T, 'fehlt'));
  assert.deepStrictEqual(await tx.uebersetzen(['Hallo'], 'auto', 'en'), { fehler: 'fehlt' });
  tx._testPfad(helfer);
  assert.ok(tx.da());
  // viele Texte in Paketen, Reihenfolge bleibt, parallele Aufträge vermischen sich nicht
  const viele = Array.from({ length: 450 }, (_, i) => 'zeile ' + i);
  const [a, b] = await Promise.all([tx.uebersetzen(viele, 'auto', 'en'), tx.uebersetzen(['eins', 'zwei'], 'fr', 'en')]);
  assert.strictEqual(a.texte.length, 450); assert.strictEqual(a.texte[449], 'ZEILE 449'); assert.strictEqual(a.von, 'de');
  assert.deepStrictEqual(b, { texte: ['EINS', 'ZWEI'], von: 'fr' });
  assert.deepStrictEqual(await tx.uebersetzen(['x'], 'auto', 'xx'), { fehler: 'sprache' });
  assert.deepStrictEqual(await tx.uebersetzen(['laden'], 'auto', 'it'), { fehler: 'abgebrochen' });
  for (const f of ['zuAlt', 'sprache', 'abgebrochen', 'fehlt', 'zeit', 'fehler']) assert.ok(tx.MELDUNG[f]);
  // Apple kann weder Latein noch Kroatisch: nicht anbieten
  assert.ok(!tx.SPRACHEN.la && !tx.SPRACHEN.hr && tx.SPRACHEN.de && tx.SPRACHEN.it);
  tx.beenden();

  // main.js: am Mac nur Apple, Google nur noch hinter der Windows-Weiche
  const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  assert.ok(/const TX_APPLE = plattform\.MAC;/.test(main));
  assert.ok(/if \(TX_APPLE\) \{\s*const items = UE_SPRACHEN\.map\(\(\[c, n\]\) => \(\{ label: 'Auf ' \+ n \+ ' übersetzen', click: \(\) => seiteUebersetzen\(wc, c\)/.test(main), 'Seite übersetzen am Mac über Apple');
  assert.ok(/if \(TX_APPLE\) \{ if \(e\.sender\.__lumenTxUrl !== url\) seiteUebersetzen\(e\.sender, ziel, true\); return; \}\s*const z = mitUebersetzung/.test(main), 'automatisch übersetzen am Mac über Apple');
  assert.ok(/if \(cmd === 'text' && arg && typeof arg\.text === 'string' && TX_SPRACHEN\[arg\.ziel\] && TX_APPLE\)/.test(main), 'Übersetzer-Werkzeug am Mac über Apple');
  assert.ok(/if \(TX_APPLE\) \{\s*wc\.__lumenTxUrl = url;[\s\S]{0,200}appleTx\.uebersetzen/.test(main));
  // Release legt das Hilfsprogramm in die App, die Signatur nimmt es als Helfer mit
  const rel = fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'release.yml'), 'utf8');
  assert.ok(rel.includes('name: mac-uebersetzer') && rel.includes('Contents/Frameworks/'));
  assert.ok(fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'iphone-build.yml'), 'utf8').includes('native/uebersetzer/bauen.sh'));
  const plist = fs.readFileSync(path.join(__dirname, '..', 'native', 'uebersetzer', 'Info.plist'), 'utf8');
  assert.ok(plist.includes('<string>Lumen Uebersetzer Helper</string>') && plist.includes('ch.lumen.app.uebersetzer') && plist.includes('LSUIElement'));
  // Texte in allen Sprachen
  for (const l of ['fr', 'it', 'en']) {
    const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'i18n', l + '.json'), 'utf8'));
    for (const k of Object.values(tx.MELDUNG).concat(['Lumen übersetzt mit Apple, direkt auf deinem Mac …', 'Mit Apple auf diesem Mac übersetzt · Neu laden zeigt das Original', 'Übersetzt mit Apple, direkt auf diesem Mac'])) assert.ok(d[k], l + ': ' + k);
  }
  fs.rmSync(T, { recursive: true, force: true });
  console.log('apple-uebersetzer ok');
})().catch(e => { console.error(e); process.exit(1); });
