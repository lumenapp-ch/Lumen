// Ein laufendes Video wird nie unterbrochen. Nach einer Stunde fragt Lumen am Ende des Videos, bei Kurzvideos nach einer Viertelstunde.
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
    if (m) { // mit Bereichen, sonst lässt sich nicht vorspulen
      const d = ton(+m[1]), von = +((/bytes=(\d+)/.exec(q.headers.range || '') || [])[1] || 0);
      a.writeHead(206, { 'Content-Type': 'audio/wav', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${von}-${d.length - 1}/${d.length}`, 'Content-Length': d.length - von }); return a.end(d.subarray(von)); }
    a.setHeader('Content-Type', 'text/html; charset=utf-8'); a.end(`<title>Seite</title><p>Doku über Berge</p><video style="width:70%" src="/${q.url.slice(2)}.wav" loop></video>`);
  }).listen(0, '127.0.0.1'); await new Promise(r => server.once('listening', r));
  const basis = `http://127.0.0.1:${server.address().port}/`;
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-video-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  const env = { ...process.env, HOME: home, LUMEN_TEST: '1' }; delete env.XDG_CONFIG_HOME;
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox', '--autoplay-policy=no-user-gesture-required'], env });
  const seite = re => app.windows().find(x => !x.isClosed() && re.test(x.url()));
  const ui = (cmd, arg) => seite(/browser\.html/).evaluate(([c, a]) => window.lumen.ui(c, a), [cmd, arg]);
  const tick = (vor, was = 'focusTick') => app.evaluate(async ({ BrowserWindow }, [v, w]) => {
    const T = global.__lumenTest, f = T.focus(); if (v) Object.assign(f, v);
    for (const x of BrowserWindow.getAllWindows()) x.isFocused = () => true; // ohne Fensterverwaltung hat unter Linux nichts den Fokus
    await T[w](); return { art: T.overlayArt(), browse: f.browse, kurz: f.kurz };
  }, [vor || null, was]);
  const inSeite = (fn, arg) => seite(/127\.0\.0\.1/).evaluate(fn, arg);
  const auf = async (sek, stumm) => {
    await ui('navigate', basis + '?' + sek); await w(1500);
    await inSeite(async s => { const v = document.querySelector('video'); v.muted = !!s; if (s) v.style.width = '100px'; await v.play(); }, stumm); await w(500);
  };
  const stunde = { browse: 3600, kurz: 0 }, nichts = { browse: 0, kurz: 0 };
  try {
    await w(5000); await app.evaluate(() => { global.__lumenTest.setS({ setupDone: true, modus: 'kampf', focusGuard: true, focusLongMinutes: 60, imageFilter: false, videoFilter: false }); });
    // Ausgesuchtes Video: mittendrin nie eine Frage, auch wenn man es kurz anhält
    await auf(120);
    let r = await tick(stunde); assert.strictEqual(r.art, null, 'laufendes Video: keine Frage'); assert.strictEqual(r.kurz, 0, 'langes Video ist kein Kurzvideo');
    await inSeite(() => { const v = document.querySelector('video'); v.currentTime = 40; v.pause(); }); await w(300);
    r = await tick(stunde); assert.strictEqual(r.art, null, 'kurz angehalten: keine Frage');
    // Am Ende des Videos: eine Frage, ein Tipp, ohne Warten
    await tick(nichts, 'videoFrage');
    await inSeite(async () => { const v = document.querySelector('video'); v.loop = false; await v.play(); v.currentTime = v.duration - 0.2; }); await w(1000);
    r = await tick(nichts, 'videoFrage'); assert.strictEqual(r.art, null, 'vor einer Stunde keine Frage am Ende');
    await tick(stunde, 'videoFrage'); await w(400);
    const b = seite(/browser\.html/); assert.strictEqual(await b.textContent('#fTitle'), 'Noch etwas Bestimmtes oder genug für heute?');
    assert.strictEqual(await b.textContent('#fSub'), 'Du bist seit 60 Minuten im Internet.'); assert.ok(await b.isEnabled('#fCont') && await b.isEnabled('#fBack'), 'keine Wartezeit');
    if (process.env.BILDER) await b.screenshot({ path: path.join(process.env.BILDER, '4-frage.png') });
    await b.click('#fCont'); await w(300); r = await tick(null, 'videoFrage'); assert.strictEqual(r.art, null); assert.strictEqual(r.browse, 0, 'danach zählt eine neue Stunde');
    // Kurzvideos am laufenden Band: nach einer Viertelstunde, auch während eines läuft
    await auf(20); r = await tick({ browse: 14 * 60, kurz: 14 * 60 }); assert.strictEqual(r.art, null); assert.strictEqual(r.kurz, 14 * 60 + 15, 'Kurzvideo zählt');
    await tick({ browse: 15 * 60, kurz: 15 * 60 }, 'videoFrage'); await w(300); assert.strictEqual(await b.textContent('#fSub'), 'Du schaust seit 15 Minuten kurze Videos.');
    await b.click('#fBack'); await w(800); assert.ok(!seite(/127\.0\.0\.1/), '«Genug für heute» führt zur Startseite');
    // Kleine stumme Vorschau: weder Video noch Kurzvideo
    await auf(120, true); r = await tick(stunde); assert.strictEqual(r.art, 'focus', 'kleine stumme Vorschau hält die Frage nicht auf');
    console.log('Laufende Videos bleiben ungestört: alles in Ordnung');
  } finally { await app.close().catch(() => {}); server.close(); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
