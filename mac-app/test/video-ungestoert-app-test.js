// Ein laufendes Video wird nie unterbrochen, zählt nicht als Ablenkung, und nach «Weiter surfen» ist eine halbe Stunde Ruhe.
// Unter Linux: xvfb-run -a node test/video-ungestoert-app-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const ton = sek => { // stilles «Video»: WAV, 8 kHz, 8 Bit
  const n = 8000 * sek, b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40); return b;
};
(async () => {
  const server = http.createServer((q, a) => {
    const m = /^\/(\d+)\.wav/.exec(q.url);
    if (m) { a.setHeader('Content-Type', 'audio/wav'); return a.end(ton(+m[1])); }
    a.setHeader('Content-Type', 'text/html; charset=utf-8'); a.end(`<title>Seite</title><p>Doku über Berge</p><video src="/${q.url.slice(2)}.wav" loop></video>`);
  }).listen(0, '127.0.0.1'); await new Promise(r => server.once('listening', r));
  const basis = `http://127.0.0.1:${server.address().port}/`;
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-video-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  const env = { ...process.env, HOME: home, LUMEN_TEST: '1' }; delete env.XDG_CONFIG_HOME;
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox', '--autoplay-policy=no-user-gesture-required'], env });
  const seite = re => app.windows().find(x => !x.isClosed() && re.test(x.url()));
  const ui = (cmd, arg) => seite(/browser\.html/).evaluate(([c, a]) => window.lumen.ui(c, a), [cmd, arg]);
  const tick = vor => app.evaluate(async ({ BrowserWindow }, v) => {
    const T = global.__lumenTest, f = T.focus(); if (v) Object.assign(f, v);
    for (const x of BrowserWindow.getAllWindows()) x.isFocused = () => true; // ohne Fensterverwaltung hat unter Linux nichts den Fokus
    await T.focusTick(); return { art: T.overlayArt(), distract: f.distract, browse: f.browse, ruhe: f.graceUntil - Date.now() };
  }, vor || null);
  const auf = async (sek, stumm) => {
    await ui('navigate', basis + '?' + sek); await w(1500);
    await seite(/127\.0\.0\.1/).evaluate(async s => { const v = document.querySelector('video'); v.muted = !!s; if (s) v.style.width = '100px'; await v.play(); }, stumm); await w(500);
  };
  const reif = { distract: 15 * 60, browse: 0, graceUntil: 0 };
  try {
    await w(5000); await app.evaluate(() => { global.__lumenTest.setS({ setupDone: true, modus: 'kampf', focusGuard: true, focusMinutes: 15, focusLongMinutes: 60, focusSites: ['127.0.0.1'], imageFilter: false, videoFilter: false }); });
    await auf(120);
    let r = await tick(reif); assert.strictEqual(r.art, null, 'laufendes Video: keine Frage'); assert.strictEqual(r.distract, 15 * 60, 'laufendes Video zählt nicht als Ablenkung');
    r = await tick({ distract: 0, browse: 3 * 3600 }); assert.strictEqual(r.art, null, 'auch die Pause nach einer Stunde wartet');
    await seite(/127\.0\.0\.1/).evaluate(() => document.querySelector('video').pause()); await w(200);
    r = await tick(reif); assert.strictEqual(r.art, 'focus', 'ohne laufendes Video fragt Lumen');
    await ui('focusDone', { ziel: 'Doku schauen', hilft: true, next: 'Abendessen', action: 'continue' });
    r = await tick(); assert.ok(r.ruhe > 29 * 60000, 'eine halbe Stunde Ruhe'); assert.strictEqual(r.distract, 0, 'während der Ruhe zählt nichts, sonst käme die Frage gleich danach');
    await auf(20); r = await tick(reif); assert.strictEqual(r.art, 'focus', 'Kurzvideos halten die Frage nicht auf');
    await ui('focusDone', { ziel: 'Kurzvideo', hilft: true, next: 'Abendessen', action: 'continue' });
    await auf(120, true); r = await tick(reif); assert.strictEqual(r.art, 'focus', 'kleine stumme Vorschau hält die Frage nicht auf');
    console.log('Laufende Videos bleiben ungestört: alles in Ordnung');
  } finally { await app.close().catch(() => {}); server.close(); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
