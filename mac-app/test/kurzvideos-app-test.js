// Reels und Shorts in der echten App, ohne Internet: offen für die Zeit des Tages (je Dienst), danach zu, mehr mit Passwort, und der Filter läuft dabei mit.
// Unter Linux: xvfb-run -a node test/kurzvideos-app-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const hashPin = (pin, salz) => require('crypto').pbkdf2Sync(pin, salz, 200000, 32, 'sha256').toString('hex');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..'), fehler = [];
const pruefe = (ok, was, mehr) => { console.log((ok ? 'ok     ' : 'FEHLER ') + was + (ok || mehr === undefined ? '' : ' ' + JSON.stringify(mehr))); if (!ok) fehler.push(was); };
// Nachgebaute Seite: Menü, Vorschauen und ein Video. Auf YouTube liegt wie beim echten noch der Player eines früheren Videos in der Seite.
const SEITE = `<!doctype html><meta charset=utf-8><title>Seite</title><style>video{width:360px;height:640px}</style>
<a id=menueReels href="/reels/">Reels</a><a id=vorschauReel href="/jemand/reel/abc/">Vorschau</a>
<ytd-guide-entry-renderer id=menueShorts><a title="Shorts" href="/shorts/">Shorts</a></ytd-guide-entry-renderer><ytd-reel-shelf-renderer id=vorschauShorts>Vorschau</ytd-reel-shelf-renderer>
<ytd-watch-metadata><h1>Sexy twerk dance</h1></ytd-watch-metadata><div id=movie_player class=html5-video-player></div><div id=shorts-player class=html5-video-player></div><video id=v></video><script>
const id = () => location.pathname.split('/')[2] || '', titel = () => new URLSearchParams(location.search).get('t') || 'Kuchen backen';
const antwort = (v, t) => ({ videoDetails: { videoId: v, title: t, author: 'Kanal', shortDescription: '' }, microformat: { playerMicroformatRenderer: { category: 'Howto & Style', isFamilySafe: true } } });
document.getElementById('movie_player').getPlayerResponse = () => antwort('frueheres11', 'Sexy twerk dance');
document.getElementById('shorts-player').getPlayerResponse = () => antwort(id(), titel());
document.title = titel() + ' - YouTube'; const v = document.getElementById('v'); v.src = '/daten.webm'; v.loop = true; v.play().catch(() => {});
</script>`;
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-kv-')), ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ setupDone: true, pinSalt: 'salz', pinHash: hashPin('geheim-123', 'salz') }));
  fs.writeFileSync(path.join(ud, 'werkzeuge.json'), JSON.stringify({ leisteGefragt: true })); fs.writeFileSync(path.join(ud, 'einfuehrung.json'), '{}');
  fs.writeFileSync(path.join(ud, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const T = (name, ...a) => app.evaluate((e, [n, a]) => global.__lumenTest[n](...a), [name, a]);
  try {
    await w(5000);
    await app.evaluate(({ session, ipcMain }, { SEITE, VIDEO }) => {
      session.fromPartition('persist:lumen').protocol.handle('https', q => {
        if (new URL(q.url).pathname !== '/daten.webm') return new Response(SEITE, { headers: { 'content-type': 'text/html; charset=utf-8' } });
        const buf = Buffer.from(VIDEO, 'base64'), m = /bytes=(\d+)-(\d*)/.exec(q.headers.get('range') || ''), a = m ? +m[1] : 0, z = m && m[2] ? +m[2] : buf.length - 1;
        return new Response(buf.subarray(a, z + 1), { status: m ? 206 : 200, headers: { 'content-type': 'video/webm', 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${z}/${buf.length}`, 'content-length': String(z - a + 1) } });
      });
      const echt = ipcMain._invokeHandlers.get('kf'); global.__plan = []; ipcMain.removeHandler('kf');
      ipcMain.handle('kf', async (e, m) => {
        if (!m || m.type !== 'classify') return echt(e, m);
        const t = await e.senderFrame.executeJavaScript('(document.querySelector("video") || {}).currentTime || 0').catch(() => 0), heikel = global.__plan.some(([a, b]) => t >= a && t < b);
        return { ok: true, scores: heikel ? { porn: 0.9, hentai: 0, sexy: 0.1, neutral: 0, drawing: 0 } : { porn: 0, hentai: 0, sexy: 0, neutral: 1, drawing: 0 } };
      });
    }, { SEITE, VIDEO: fs.readFileSync(path.join(__dirname, 'daten', 'video.webm')).toString('base64') });
    await T('setS', { bildschirmPruefung: false });
    const js = (id, c) => T('tabJs', id, c), plan = p => app.evaluate((e, p) => { global.__plan = p; }, p);
    const sperre = id => js(id, `(() => { const m = /blocked\\.html#(.*)/.exec(location.href); return m && { art: m[1], titel: document.getElementById('title').textContent, text: document.getElementById('lead').textContent, knopf: document.getElementById('relHour').textContent, seite: document.getElementById('relHost').textContent, immer: !document.getElementById('relAlways').classList.contains('hidden'), zurueck: !!document.getElementById('zurueck') || /Zurück zu/.test(document.body.innerText) }; })()`);
    const sicht = id => js(id, `Object.fromEntries(['menueReels', 'vorschauReel', 'menueShorts', 'vorschauShorts'].map(k => [k, getComputedStyle(document.getElementById(k)).display !== 'none']))`);
    const video = id => js(id, `(() => { const v = document.querySelector('video'); return v ? { zeit: v.currentTime, steht: v.paused, kf: v.getAttribute('data-kf'), stumm: v.muted } : { weg: location.href }; })()`);
    const freigeben = async (id, pin) => { await js(id, `document.getElementById('relPin').value = ${JSON.stringify(pin)}; document.getElementById('relHour').click(); 1`); await w(pin === 'geheim-123' ? 2500 : 3000); };
    const SHORT = 'https://www.youtube.com/shorts/abcdefghijk', REEL = 'https://www.instagram.com/reels/abc/';

    const vergeht = sek => T('kurzTick', sek), sek = () => T('kurzSek');
    let id = await T('newTab', SHORT); await w(3000); let x = await video(id); pruefe(!x.weg && !x.steht && x.kf === 'ok', 'Short läuft ohne Freigabe, der Titel des früheren Videos stört nicht', x);
    let y = await T('newTab', 'https://www.youtube.com/feed/subscriptions'); await w(1800); x = await sicht(y); pruefe(x.menueShorts && x.vorschauShorts, 'YouTube: Menüpunkt und Vorschauen sind da', x);
    y = await T('newTab', 'https://www.youtube.com/shorts/zweites1111?t=Sexy%20twerk%20dance'); await w(3000); x = await sperre(y); pruefe(x && x.art === 'video', 'Filter läuft mit: eindeutiger Titel ist gesperrt', x);
    const zwei = [[1.5, 3], [5.5, 7]];
    await plan(zwei); y = await T('newTab', 'https://www.youtube.com/shorts/drittes1111'); const l = []; for (let i = 0; i < 45; i++) { await w(200); l.push(await video(y)); }
    pruefe(l.some(z => z.kf === 'bad' && z.stumm), 'Filter läuft mit: heikle Szene im Short ist verdeckt und stumm', l.at(-1));
    x = await sperre(y); pruefe(x && x.art === 'video', 'Short: schon die zweite Szene beendet es', x || l.at(-1));
    y = await T('newTab', 'https://www.instagram.com/reels/def/'); await w(9500); x = await video(y); pruefe(x.steht && x.kf === 'bad', 'Reel: schon die zweite Szene hält es an', x);
    await plan([]);

    // Zeit des Tages: zählt nur, solange ein Video läuft
    x = await sek(); pruefe(x['youtube.com'] >= 10 && x['youtube.com'] < 120, 'die Zeit läuft mit', x);
    await js(id, `document.querySelector('video').pause(); 1`); await w(300); const vor = await sek(); await vergeht(600); x = await sek(); pruefe(x['youtube.com'] === vor['youtube.com'], 'angehalten zählt nicht', [vor, x]);
    await js(id, `document.querySelector('video').play().then(() => 1)`); await w(300); await vergeht(15 * 60 - vor['youtube.com'] - 30); await w(500); x = await video(id); pruefe(!x.weg, 'kurz vor Ablauf noch offen', x);
    await vergeht(60); await w(2000); x = await sperre(id);
    pruefe(x && x.art === 'dienst' && x.titel === 'Genug für heute' && /für heute um/.test(x.text) && x.knopf === '15 Minuten freigeben' && /^Shorts/.test(x.seite) && !x.immer && x.zurueck, 'nach 15 Minuten geht es von selbst zu, mehr nur mit der Vertrauensperson', x);
    x = JSON.parse(fs.readFileSync(path.join(ud, 'kurzvideos.json'), 'utf8')); pruefe(x.sek['youtube.com'] >= 900, 'der Stand überlebt einen Neustart', x);
    y = await T('newTab', SHORT); await w(1500); x = await sperre(y); pruefe(x && x.art === 'dienst', 'auch neu geöffnet bleibt es zu', x);
    y = await T('newTab', 'https://www.youtube.com/feed/subscriptions'); await w(1800); x = await sicht(y); pruefe(x.menueShorts && !x.vorschauShorts, 'danach: Menüpunkt ja, Vorschauen nein', x);
    const r = await T('newTab', REEL); await w(3000); x = await video(r); pruefe(!x.weg && !x.steht, 'Instagram hat seine eigene Zeit und ist noch offen', x);
    await vergeht(20 * 60); await w(1500); x = await video(r); pruefe(!x.weg, 'Reels auf Instagram: nach 20 Minuten noch offen (30 voreingestellt)', x);
    await vergeht(10 * 60); await w(2000); x = await sperre(r); pruefe(x && x.art === 'dienst' && x.knopf === '30 Minuten freigeben', 'Reels auf Instagram: nach 30 Minuten zu', x);

    // Ausnahme der Vertrauensperson
    await freigeben(id, 'falsch'); x = await sperre(id); pruefe(x && x.art === 'dienst', 'falsches Passwort öffnet nichts', x);
    await freigeben(id, 'geheim-123'); x = await video(id); pruefe(!x.weg && !x.steht, 'mit Passwort läuft das Short weiter', x);
    x = await sperre(r); pruefe(x && x.art === 'dienst', 'die Freigabe für Shorts öffnet keine Reels', x);
    await app.evaluate(() => { const echt = Date.now; Date.now = () => echt() + 16 * 60000; }); await w(21000); x = await sperre(id); pruefe(x && x.art === 'dienst', 'die Ausnahme endet nach 15 Minuten', x);

    await T('setS', { kurzYoutube: 60 }); id = await T('newTab', SHORT); await w(2500); x = await video(id); pruefe(!x.weg, 'längere Zeit gewählt: wieder offen', x);
    await T('setS', { dienstRegeln: { kurzvideos: 'zu' } }); id = await T('newTab', SHORT); await w(1500); x = await sperre(id); pruefe(x && x.art === 'dienstteil' && x.titel === 'Shorts sind gesperrt', 'Regel «Gesperrt»: keine Freigabe möglich', x);
    y = await T('newTab', 'https://www.instagram.com/jemand/'); await w(1800); x = await sicht(y); pruefe(!x.menueReels && !x.vorschauReel, 'Regel «Gesperrt»: auch der Menüpunkt ist weg', x);
    await T('setS', { dienstRegeln: { kurzvideos: 'offen' } }); id = await T('newTab', SHORT); await w(2500); x = await video(id); pruefe(!x.weg && x.kf === 'ok', 'Regel «Offen, ohne Zeitlimit»: läuft, mit Filter', x);
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
  assert.deepStrictEqual(fehler, []);
  console.log('Reels und Shorts: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
