// Unterteilte Seitenleiste als Standard (21.12.): neue Benutzer und bestehende ohne eigene Wahl sehen Abschnitte, wer sie ausschaltet, behält einen Block.
// Läuft mit Electron und Playwright, unter Linux mit Bildschirm: xvfb-run -a node test/seitenleiste-test.js  (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const WEBAPPS = [['w_instagram', 'Instagram', 'www.instagram.com', ''], ['w_outlook', 'Outlook', 'outlook.office.com', 'Microsoft 365']]
  .map(([id, name, host, gruppe]) => ({ id, name, host, url: 'https://' + host + '/', ton: 'navy', gruppe, symVersuch: Date.now() }));
const GEMISCHT = ['w_outlook', 'timer', 'w_instagram', 'tagebuch', 'zoom', 'mail', 'whatsapp'];
async function leiste(name, werkzeuge) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-leiste-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'webapps.json'), JSON.stringify(WEBAPPS));
  fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  if (werkzeuge) fs.writeFileSync(path.join(dir, 'werkzeuge.json'), JSON.stringify(werkzeuge));
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, HOME: home, LUMEN_TEST: '1' } });
  try {
    await w(6000);
    await app.evaluate(() => { global.__lumenTest.setS({ messenger: ['whatsapp', 'zoom'] }); });
    const p = app.windows().find(x => /seitenleiste\.html/.test(x.url()));
    await p.reload(); await w(1500);
    const r = await p.evaluate(() => { const l = []; for (const e of document.querySelectorAll('#oben > *')) { if (e.classList.contains('lab')) l.push([e.textContent]); else if (e.dataset.s && e.dataset.s !== 'home') l[l.length - 1].push(e.dataset.s); } return l; });
    if (process.env.BILDER) { await p.screenshot({ path: path.join(process.env.BILDER, name + '.png') }); }
    const datei = path.join(dir, 'werkzeuge.json');
    return { r, gespeichert: fs.existsSync(datei) ? JSON.parse(fs.readFileSync(datei, 'utf8')) : null };
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
}
(async () => {
  const neu = await leiste('neu', null);
  console.log(JSON.stringify(neu.r));
  assert.deepStrictEqual(neu.r.map(x => x[0]), ['Deine Leiste', 'Meine Web-Apps', 'Microsoft 365'], 'neuer Benutzer: drei Abschnitte');
  assert.deepStrictEqual(neu.r[2].slice(1), ['w_outlook']);
  const da = await leiste('bestehend', { leiste: GEMISCHT, leisteGewaehlt: true });
  console.log(JSON.stringify(da.r));
  assert.deepStrictEqual(da.r, [['Deine Leiste', 'timer', 'tagebuch', 'mail'], ['Meine Web-Apps', 'w_instagram', 'zoom', 'whatsapp'], ['Microsoft 365', 'w_outlook']], 'eigene Reihenfolge bleibt in jedem Abschnitt');
  assert.deepStrictEqual(da.gespeichert.leiste, GEMISCHT, 'gespeicherte Reihenfolge bleibt unangetastet');
  const an = await leiste('an', { leiste: GEMISCHT, leisteGewaehlt: true, webAppsAbschnitt: true });
  assert.deepStrictEqual(an.r, da.r, 'wer die Abschnitte schon eingeschaltet hat, sieht dasselbe');
  const aus = await leiste('aus', { leiste: GEMISCHT, leisteGewaehlt: true, webAppsAbschnitt: false });
  assert.deepStrictEqual(aus.r, [['Deine Leiste', ...GEMISCHT]], 'ausgeschaltet: ein Block in eigener Reihenfolge');
  console.log('Seitenleiste ok');
})().catch(e => { console.error(e); process.exit(1); });
