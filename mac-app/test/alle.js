// Lässt alle Prüfungen in diesem Ordner laufen (.github/workflows/alle-pruefungen.yml, vor jedem Update).
// Neue Prüfungen (*test.js, *test.mjs) sind von selbst dabei. Wer eine ausnimmt, schreibt unten dazu, wo sie sonst läuft.
//   node test/alle.js ohne-fenster        schnelle Prüfungen
//   node test/alle.js fenster 1/3         Prüfungen in der echten App (unter Linux mit xvfb), hier der erste von drei Teilen
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
// GitHub setzt XDG_CONFIG_HOME: Damit läge der Lumen-Ordner trotz eigenem HOME für alle Prüfungen am selben Ort
const UMGEBUNG = { ...process.env }; delete UMGEBUNG.XDG_CONFIG_HOME;
const AUSGENOMMEN = {
  'mac-passwort-test.js': 'braucht einen Mac und ein Testkonto (mac-test.yml)',
  'netzschutz-win-test.js': 'braucht Windows (windows-test.yml)',
  'windows-app-test.js': 'braucht Windows (windows-test.yml)'
};
const FENSTER_ZUSATZ = { 'sicherheit-test.js': ['--electron'], 'erkennung-neustart-test.js': ['--electron'] }; // laufen auf beide Arten
const alle = fs.readdirSync(__dirname).filter(f => /[.-]test\.m?js$/.test(f)).sort();
for (const f of Object.keys(AUSGENOMMEN)) if (!alle.includes(f)) { console.error('Ausnahme ohne Datei: ' + f); process.exit(1); }
const inApp = f => /require\('playwright'\)/.test(fs.readFileSync(path.join(__dirname, f), 'utf8'));
const art = process.argv[2], [teil, teile] = (process.argv[3] || '1/1').split('/').map(Number);
if (!['ohne-fenster', 'fenster'].includes(art)) { console.error('Aufruf: node test/alle.js ohne-fenster | fenster [Teil/Teile]'); process.exit(1); }
const liste = alle.filter(f => !AUSGENOMMEN[f]).flatMap(f => art === 'fenster'
  ? (inApp(f) || FENSTER_ZUSATZ[f] ? [[f, FENSTER_ZUSATZ[f] || []]] : [])
  : (!inApp(f) || FENSTER_ZUSATZ[f] ? [[f, []]] : [])).filter((_, i) => i % teile === teil - 1);

const lauf = ([f, args]) => new Promise(fertig => {
  const von = Date.now(), xvfb = art === 'fenster' && process.platform === 'linux';
  // -noreset: Sonst setzt sich der Bildschirm zurück, sobald das letzte Fenster zu ist, und ein Start im selben Moment scheitert («Missing X server»)
  const k = spawn(xvfb ? 'xvfb-run' : process.execPath, [...(xvfb ? ['-a', '-s', '-screen 0 1440x900x24 -noreset', process.execPath] : []), path.join(__dirname, f), ...args], { cwd: path.join(__dirname, '..'), detached: process.platform !== 'win32', env: UMGEBUNG });
  let text = ''; k.stdout.on('data', d => { text += d; }); k.stderr.on('data', d => { text += d; });
  const uhr = setTimeout(() => { text += '\nZeit abgelaufen (5 Minuten)'; try { process.kill(-k.pid, 'SIGKILL'); } catch { k.kill('SIGKILL'); } }, 300000);
  k.on('close', code => { clearTimeout(uhr); fertig({ ok: code === 0, text, s: Math.round((Date.now() - von) / 1000) }); });
});
(async () => {
  const offen = [...liste], rot = [];
  await Promise.all(Array.from({ length: art === 'fenster' ? 1 : 4 }, async () => {
    for (let t; (t = offen.shift());) { const r = await lauf(t); console.log(`${r.ok ? '✓' : '✗'} ${t.flat().join(' ')} (${r.s} s)`); if (!r.ok) { rot.push(t[0]); console.log(r.text.slice(-3000)); } }
  }));
  console.log(`${liste.length - rot.length} von ${liste.length} Prüfungen bestanden.`);
  if (rot.length) { console.error('Nicht bestanden: ' + rot.join(', ')); process.exit(1); }
})();
