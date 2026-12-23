// Hilfe für iphone-paket-test.js und iphone-seiten-test.js: baut die Seiten der iPhone-App (iphone-app/Web) in einen
// Wegwerf-Ordner, ohne etwas im Repo zu ändern. Gleiches Werkzeug wie beim echten Bau (mac-seiten-uebernehmen.py).
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const REPO = path.join(__dirname, '..', '..'), IOS = path.join(REPO, 'iphone-app');
function bauen() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-iphone-')), app = path.join(tmp, 'iphone-app');
  fs.cpSync(IOS, app, { recursive: true, filter: q => !/iphone-app[\\/](Web|build)([\\/]|$)/.test(q) });
  for (const d of ['mac-app', 'chrome-erweiterung']) fs.symlinkSync(path.join(REPO, d), path.join(tmp, d), 'dir');
  const r = spawnSync('python3', [path.join(app, 'Werkzeuge', 'mac-seiten-uebernehmen.py')], { encoding: 'utf8', maxBuffer: 1e8 });
  return { ok: r.status === 0, text: (r.stdout || '') + (r.stderr || ''), web: path.join(app, 'Web'), weg: () => fs.rmSync(tmp, { recursive: true, force: true }) };
}
module.exports = { bauen, REPO, IOS };
