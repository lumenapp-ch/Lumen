// Erstellt latest-android.json für ein Android-Update: node build/release-android.mjs <version> <github-owner> <privater-schluessel.pem> <ordner-mit-apk>
// Signiert wird «Version, android, Prüfsumme»; so lässt sich das Android-Manifest nie mit dem Mac- oder Windows-Manifest vertauschen.
import fs from 'node:fs'; import crypto from 'node:crypto';
const [version, owner, keyFile, dir] = process.argv.slice(2);
const base = `https://github.com/${owner}/Lumen/releases/download/v${version}`;
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const m = { version, android: { url: `${base}/Lumen-Android.apk`, sha256: sha(dir + '/Lumen-Android.apk') } };
m.signature = crypto.sign(null, Buffer.from([m.version, 'android', m.android.sha256].join('\n')), readKey(keyFile)).toString('base64');
fs.writeFileSync(dir + '/latest-android.json', JSON.stringify(m, null, 2));
console.log(JSON.stringify(m, null, 2));

function readKey(file) {
  const flat = fs.readFileSync(file, 'utf8').replace(/\s+/g, '');
  const k = flat.match(/MC4CAQAwBQYDK2VwBCIEI[A-Za-z0-9+/]{43}=?/);
  if (!k) throw new Error('Secret LUMEN_SIGNING_KEY: kein privater Ed25519-Schlüssel erkannt.');
  return crypto.createPrivateKey({ key: Buffer.from(k[0], 'base64'), format: 'der', type: 'pkcs8' });
}
