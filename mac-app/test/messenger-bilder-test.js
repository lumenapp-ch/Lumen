// Bilder, Videos und Status in Messengern (22.12.): sofort scharf, nur Eindeutiges wird verdeckt, sobald es erkannt ist.
// Auf anderen Seiten, in fremden Rahmen und mit «erst nach der Prüfung» bleibt alles wie bisher.
// Nachgebaute Seiten laufen in der echten App, ohne Internet. Unter Linux: xvfb-run -a node test/messenger-bilder-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { messengerSeite } = require('../lib/messenger-seiten');
const W = 'https://web.whatsapp.com/';
assert(messengerSeite(W) && messengerSeite(W, 'https://web.whatsapp.com/x'));
// Threema Web leitet von web.threema.ch auf web.threema.com um (gesehen am 22.12.2026)
for (const u of ['https://web.threema.ch/', 'https://web.threema.com/']) assert(messengerSeite(u, u), u);
for (const [a, b] of [['https://www.instagram.com/'], ['http://web.whatsapp.com/'], ['https://web.whatsapp.com.boese.ch/'], [W, 'https://boese.ch/'], [W, ''], ['https://boese.ch/', W]]) assert(!messengerSeite(a, b), a + ' ' + b);

const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..');
const VIDEO = fs.readFileSync(path.join(__dirname, 'daten', 'video.webm')).toString('base64');
// Bild, Hintergrundbild, Canvas und Video, wie ein Chat sie nach dem Laden einfügt. Jedes neue Bild ist ein eigenes blob:.
// window.spur hält je Bild fest, ob es je unscharf gezeichnet wurde.
const SEITE = `<!doctype html><title>Chat</title><body><div id="chat"></div><script>
const spur = window.spur = {};
const blobBild = farbe => new Promise(r => { const c = document.createElement('canvas'); c.width = c.height = 300; const x = c.getContext('2d'); x.fillStyle = farbe; x.fillRect(0, 0, 300, 300); c.toBlob(b => r(URL.createObjectURL(b)), 'image/png'); });
const folgen = (id, el) => { spur[id] = []; const t = () => { if (!el.isConnected) return; const f = getComputedStyle(el).filter; if (spur[id].at(-1) !== f) spur[id].push(f); requestAnimationFrame(t); }; requestAnimationFrame(t); };
window.zeig = async (id, farbe) => { const i = new Image(300, 300); i.id = id; const u = window['u' + id] = await blobBild(farbe); i.src = u; document.getElementById('chat').prepend(i); folgen(id, i); };
window.wieder = id => { document.getElementById(id).remove(); const i = new Image(300, 300); i.id = id; i.src = window['u' + id]; document.getElementById('chat').prepend(i); folgen(id, i); };
window.grund = async id => { const d = document.createElement('div'); d.id = id; d.style.cssText = 'width:300px;height:300px;background-image:url(' + await blobBild('#0a0') + ')'; document.getElementById('chat').prepend(d); };
window.film = async id => { const v = document.createElement('video'); v.id = id; v.width = 320; v.loop = true; window.pausen = 0; v.addEventListener('pause', () => window.pausen++); v.src = URL.createObjectURL(await (await fetch('/daten.webm')).blob()); document.getElementById('chat').prepend(v); folgen(id, v); v.play().catch(() => {}); };
</script>`;
const SAUBER = { porn: 0, hentai: 0, sexy: 0, neutral: 1, drawing: 0 }, BADEKLEID = { porn: 0.2, hentai: 0, sexy: 0.75, neutral: 0.05, drawing: 0 }, NACKT = { porn: 0.9, hentai: 0, sexy: 0.08, neutral: 0.02, drawing: 0 };

(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-mess-'));
  const ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ setupDone: true }));
  fs.writeFileSync(path.join(ud, 'werkzeuge.json'), JSON.stringify({ leisteGefragt: true }));
  fs.writeFileSync(path.join(ud, 'einfuehrung.json'), '{}');
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox', '--no-proxy-server'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  const T = (name, ...a) => app.evaluate((e, [n, a]) => global.__lumenTest[n](...a), [name, a]);
  const fehler = [];
  const pruefe = (ok, was) => { console.log((ok ? 'ok     ' : 'FEHLER ') + was); if (!ok) fehler.push(was); };
  try {
    await w(6000);
    await app.evaluate(({ session, ipcMain }, { SEITE, VIDEO }) => {
      session.fromPartition('persist:lumen').protocol.handle('https', q => {
        const u = new URL(q.url);
        if (u.pathname === '/daten.webm') return new Response(Buffer.from(VIDEO, 'base64'), { headers: { 'content-type': 'video/webm' } });
        return new Response(SEITE, { headers: { 'content-type': 'text/html; charset=utf-8' } });
      });
      // Nur das Urteil der Bild-KI ist vorgegeben, alles andere läuft echt
      const echt = ipcMain._invokeHandlers.get('kf');
      ipcMain.removeHandler('kf');
      ipcMain.handle('kf', async (e, m) => {
        if (!m || m.type !== 'classify') return echt(e, m);
        await new Promise(r => setTimeout(r, 700));
        return global.__sc ? { ok: true, scores: global.__sc } : { ok: false, error: 'timeout' };
      });
    }, { SEITE, VIDEO });
    await T('setS', { bildschirmPruefung: false });
    const urteil = sc => app.evaluate((e, sc) => { global.__sc = sc; }, sc);
    const js = (id, c) => T('tabJs', id, c);
    const auf = async url => { const id = await T('newTab', url); await w(2500); return id; };
    const bild = async (id, n, warten = 2000) => { await js(id, `zeig('${n}', '#c60').then(() => 1)`); await w(warten); return js(id, `({ spur: spur['${n}'], kf: document.getElementById('${n}').getAttribute('data-kf') })`); };

    const id = await auf(W);
    await urteil(SAUBER); let x = await bild(id, 'a');
    pruefe(x.spur.length === 1 && x.spur[0] === 'none', 'Foto im Chat ist vom ersten Moment an scharf ' + JSON.stringify(x));
    await urteil(BADEKLEID); x = await bild(id, 'b');
    pruefe(x.spur.length === 1 && x.spur[0] === 'none', 'leichte Kleidung bleibt im Chat sichtbar ' + JSON.stringify(x));
    await urteil(null); x = await bild(id, 'c');
    pruefe(x.spur.length === 1 && x.spur[0] === 'none', 'nicht prüfbares Bild bleibt im Chat sichtbar ' + JSON.stringify(x));
    await urteil(NACKT); x = await bild(id, 'd');
    pruefe(x.kf === 'bad' && x.spur[0] === 'none' && /blur/.test(x.spur.at(-1)), 'eindeutige Nacktheit wird verdeckt, sobald erkannt ' + JSON.stringify(x));
    await js(id, `wieder('d'); 1`); await w(300); x = await js(id, `spur.d`);
    pruefe(x.every(f => /blur/.test(f)), 'beim Zurückscrollen gleich wieder verdeckt ' + JSON.stringify(x));
    await js(id, `grund('g').then(() => 1)`); await w(500); const g1 = await js(id, `getComputedStyle(document.getElementById('g')).backgroundImage`); await w(1800); const g2 = await js(id, `getComputedStyle(document.getElementById('g')).backgroundImage`);
    pruefe(/^url/.test(g1) && g2 === 'none', 'Hintergrundbild: sofort da, Eindeutiges danach weg ' + g1.slice(0, 12) + ' / ' + g2);
    await urteil(SAUBER); await js(id, `film('v').then(() => 1)`); await w(3000);
    x = await js(id, `(() => { const v = document.getElementById('v'); return { spur: spur.v, pausen, steht: v.paused, zeit: v.currentTime }; })()`);
    pruefe(x.spur.length === 1 && x.spur[0] === 'none' && !x.pausen && !x.steht, 'Video und Status laufen sofort, scharf und ohne Anhalten ' + JSON.stringify(x));
    await urteil(NACKT); await w(2500); x = await js(id, `getComputedStyle(document.getElementById('v')).filter`);
    pruefe(/blur/.test(x), 'Video mit eindeutigem Inhalt wird verdeckt ' + x);

    // Fremder Rahmen in einem Chat: normaler Filter
    await urteil(SAUBER);
    await js(id, `new Promise(r => { const f = document.createElement('iframe'); f.src = 'https://fremd.example/'; f.width = 400; f.height = 400; f.onload = () => r(1); document.body.prepend(f); })`); await w(800);
    const rahmen = await app.evaluate(async ({ webContents }) => {
      for (const wc of webContents.getAllWebContents()) for (const f of wc.mainFrame.framesInSubtree) if (f.url === 'https://fremd.example/') { await f.executeJavaScript(`zeig('f', '#c60').then(() => 1)`); await new Promise(r => setTimeout(r, 2000)); return f.executeJavaScript('spur.f'); }
      return null;
    });
    pruefe(rahmen && /blur/.test(rahmen[0]) && rahmen.at(-1) === 'none', 'fremder Rahmen im Chat: erst prüfen, dann zeigen ' + JSON.stringify(rahmen));

    const n = await auf('https://normal.example/');
    x = await bild(n, 'a'); pruefe(/blur/.test(x.spur[0]) && x.spur.at(-1) === 'none', 'andere Seiten: erst prüfen, dann zeigen ' + JSON.stringify(x));
    await urteil(BADEKLEID); x = await bild(n, 'b'); pruefe(x.kf === 'bad', 'andere Seiten: volle Strenge bleibt ' + JSON.stringify(x));

    await T('setS', { messengerPruefen: true });
    const s2 = await auf(W + '?streng');
    x = await bild(s2, 'b'); pruefe(/blur/.test(x.spur[0]) && x.kf === 'bad', 'Einstellung «erst nach der Prüfung»: im Chat gilt die volle Strenge ' + JSON.stringify(x));
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
  if (fehler.length) { console.error(fehler.length + ' Fehler'); process.exit(1); }
  console.log('Alles gut');
})().catch(e => { console.error(e); process.exit(1); });
