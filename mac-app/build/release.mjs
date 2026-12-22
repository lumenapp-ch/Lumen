// Erstellt latest.json für ein Update: node build/release.mjs <version> <github-owner> <privater-schluessel.pem> [ordner-mit-zips]
import fs from 'node:fs'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process';
const [version, owner, keyFile, dir = '/tmp/work/release'] = process.argv.slice(2);
const base = `https://github.com/${owner}/Lumen/releases/download/v${version}`;
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const m = { version,
  arm64: { url: `${base}/Lumen-mac-AppleSilicon.zip`, sha256: sha(dir + '/Lumen-mac-AppleSilicon.zip') },
  x64: { url: `${base}/Lumen-mac-Intel.zip`, sha256: sha(dir + '/Lumen-mac-Intel.zip') } };
const text = [m.version, m.arm64.sha256, m.x64.sha256].join('\n');
const key = readKey(keyFile);
m.signature = crypto.sign(null, Buffer.from(text), key).toString('base64');
// Baunummer (zählt nur aufwärts, auch bei einem Neustart der Versionsnummer): lumenBuild aus package.json, sonst aus der Version
const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
if (pkg.version !== version) throw new Error(`Version ${version} passt nicht zu package.json (${pkg.version})`);
const { buildVon, signedText2 } = (await import('../lib/updater.js')).default;
m.build = buildVon(pkg);
m.signature2 = crypto.sign(null, Buffer.from(signedText2(m)), key).toString('base64');
// Was neu ist, in vier Sprachen: Lumen zeigt es vor dem Update (data/neuigkeiten.json, eigene Signatur)
const { fuerManifest, signedText3 } = (await import('../lib/neuigkeiten.js')).default;
m.neu = fuerManifest('mac');
m.signature3 = crypto.sign(null, Buffer.from(signedText3('mac', m)), key).toString('base64');
// Nötige macOS-Version, damit ältere Macs das Update gar nicht erst laden (nur ein Hinweis, geprüft wird im Paket selbst)
const plist = execFileSync('unzip', ['-p', dir + '/Lumen-mac-Intel.zip', 'Lumen.app/Contents/Info.plist'], { encoding: 'utf8' });
const macos = (plist.match(/<key>LSMinimumSystemVersion<\/key>\s*<string>([\d.]+)<\/string>/) || [])[1];
if (macos) m.macos = macos; else console.warn('LSMinimumSystemVersion nicht gefunden');
fs.writeFileSync(dir + '/latest.json', JSON.stringify(m, null, 2));
console.log(JSON.stringify(m, null, 2));

// Schlüssel tolerant lesen: beim Einfügen ins GitHub-Secret gehen oft Zeilenumbrüche verloren
// oder Bindestriche werden zu Gedankenstrichen. Ein Ed25519-Schlüssel (PKCS#8) beginnt immer gleich.
function readKey(file) {
  const flat = fs.readFileSync(file, 'utf8').replace(/\s+/g, '');
  const m = flat.match(/MC4CAQAwBQYDK2VwBCIEI[A-Za-z0-9+/]{43}=?/);
  if (m) return crypto.createPrivateKey({ key: Buffer.from(m[0], 'base64'), format: 'der', type: 'pkcs8' });
  const hint = /MCowBQYDK2VwAyEA/.test(flat) ? 'Es ist der öffentliche Schlüssel, nicht der private.'
    : `Kein privater Ed25519-Schlüssel erkannt (${flat.length} Zeichen).`;
  throw new Error('Secret LUMEN_SIGNING_KEY: ' + hint + ' Bitte den ganzen Inhalt von update-signaturschluessel.pem einfügen.');
}
