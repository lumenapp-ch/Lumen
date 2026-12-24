// Erstellt latest-android.json für ein Android-Update: node build/release-android.mjs <version> <github-owner> <privater-schluessel.pem> <ordner-mit-apk>
// Signiert wird «Version, android, Prüfsumme»; so lässt sich das Android-Manifest nie mit dem Mac- oder Windows-Manifest vertauschen.
import fs from 'node:fs'; import crypto from 'node:crypto';
const [version, owner, keyFile, dir] = process.argv.slice(2);
const base = `https://github.com/${owner}/Lumen/releases/download/v${version}`;
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const m = { version, android: { url: `${base}/Lumen-Android.apk`, sha256: sha(dir + '/Lumen-Android.apk') } };
const key = readKey(keyFile);
const { buildVon, signedTextAndroid, signedText2Android } = (await import('../lib/updater.js')).default;
m.signature = crypto.sign(null, Buffer.from(signedTextAndroid(m)), key).toString('base64');
// Baunummer (zählt nur aufwärts, auch bei einem Neustart der Versionsnummer), wie am Mac in release.mjs
const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
if (pkg.version !== version) throw new Error(`Version ${version} passt nicht zu package.json (${pkg.version})`);
m.build = buildVon(pkg);
m.signature2 = crypto.sign(null, Buffer.from(signedText2Android(m)), key).toString('base64');
// Was neu ist, in vier Sprachen: Lumen zeigt es vor dem Update (data/neuigkeiten.json, eigene Signatur)
const { fuerManifest, signedText3 } = (await import('../lib/neuigkeiten.js')).default;
m.neu = fuerManifest('android');
m.signature3 = crypto.sign(null, Buffer.from(signedText3('android', m)), key).toString('base64');
fs.writeFileSync(dir + '/latest-android.json', JSON.stringify(m, null, 2));
console.log(JSON.stringify(m, null, 2));

function readKey(file) {
  const flat = fs.readFileSync(file, 'utf8').replace(/\s+/g, '');
  const k = flat.match(/MC4CAQAwBQYDK2VwBCIEI[A-Za-z0-9+/]{43}=?/);
  if (!k) throw new Error('Secret LUMEN_SIGNING_KEY: kein privater Ed25519-Schlüssel erkannt.');
  return crypto.createPrivateKey({ key: Buffer.from(k[0], 'base64'), format: 'der', type: 'pkcs8' });
}
