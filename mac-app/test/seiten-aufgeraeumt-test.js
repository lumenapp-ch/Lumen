// Aufgeräumte Seiten (23.12.): «Alle Werkzeuge» in Kästen mit «Anpassen», Tagebuch mit Reitern, «Schutz und Filter» mit einem Bereich pro Klick.
// Läuft mit Electron und Playwright, unter Linux mit Bildschirm: xvfb-run -a node test/seiten-aufgeraeumt-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-seiten-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true });
  const schreibe = (f, x) => fs.writeFileSync(path.join(dir, f), JSON.stringify(x)), lies = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  schreibe('darstellung.json', { sprache: 'de', thema: 'weiss' });
  schreibe('werkzeuge.json', { start: ['heute', 'mail'], leiste: ['tagebuch', 'w_instagram'], leisteGewaehlt: true, leisteGefragt: true });
  schreibe('webapps.json', [{ id: 'w_instagram', name: 'Instagram', host: 'www.instagram.com', url: 'https://www.instagram.com/', ton: 'navy', gruppe: '', symVersuch: Date.now() }]);
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, HOME: home, LUMEN_TEST: '1' } });
  const seite = async k => {
    await app.evaluate((_, x) => global.__lumenTest.seite(x), k); await w(2500);
    const u = await app.evaluate(() => { const i = global.__lumenTest.inner(); return i && i.url; });
    return app.windows().find(x => x.url() === u);
  };
  try {
    await w(6000);
    // ---------- Alle Werkzeuge ----------
    let p = await seite('werkzeuge');
    assert.deepStrictEqual(await p.$$eval('.grp', l => l.map(e => e.textContent)), ['Mein Weg', 'Hilfe und Begleitung', 'Glaube', 'Dokumente und Wissen', 'Planen und Kontakt', 'Meine Web-Apps', 'Praktisches']);
    assert.strictEqual(await p.$$eval('.star,.pin,.weg', l => l.length), 0, 'ohne «Anpassen» keine Knöpfe an den Symbolen');
    const alle = await p.$$eval('.i[data-k]', l => l.map(e => e.dataset.k));
    assert.strictEqual(new Set(alle).size, alle.length, 'jedes Werkzeug genau einmal');
    await p.click('#anpassen');
    assert.strictEqual(await p.$$eval('.star.on', l => l.length), 2);
    await p.click('[data-p="bibel"]'); await p.click('[data-f="bibel"]'); await w(500);
    assert.deepStrictEqual(lies('werkzeuge.json').leiste, ['tagebuch', 'w_instagram', 'bibel']);
    assert.deepStrictEqual(lies('werkzeuge.json').start, ['heute', 'mail', 'bibel']);
    assert.strictEqual(await p.$$eval('.weg', l => l.length), 1, 'eigene Web-App lässt sich entfernen');
    await p.click('#anpassen'); await p.fill('#suche', 'rosenkranz');
    assert.deepStrictEqual(await p.$$eval('.i[data-k]', l => l.map(e => e.dataset.k)), ['gebete'], 'Suche findet auch die Beschreibung');
    // ---------- Tagebuch ----------
    p = await seite('tagebuch');
    const sichtbar = () => p.$$eval('main > .block', l => [...new Set(l.filter(e => getComputedStyle(e).display !== 'none').map(e => e.dataset.zeit))]);
    for (const z of ['morgen', 'tag', 'abend']) { await p.click(`#reiter [data-z=${z}]`); assert.deepStrictEqual(await sichtbar(), [z]); }
    assert.strictEqual(await p.$$eval('main > .block:not([data-zeit])', l => l.length), 0, 'jeder Abschnitt gehört zu einem Reiter');
    // ---------- Farben im Thema «Weiss»: umgerechnete Grundfarbe darf die Farbe für «rein» und «gefallen» nicht verdrängen ----------
    const punkte = (s, html) => p.evaluate(([s, html]) => { const d = document.createElement('div'); d.className = s; d.innerHTML = html; document.body.append(d); const f = [...d.children].map(e => getComputedStyle(e).backgroundColor); d.remove(); return new Set(f).size; }, [s, html]);
    assert.strictEqual(await punkte('dots', '<i></i><i class="y"></i><i class="n"></i>'), 3, 'Tagebuch: leer, rein und gefallen sehen verschieden aus');
    p = await seite('statistik');
    assert.strictEqual(await punkte('strip', '<i></i><i class="r"></i><i class="f"></i>'), 3, 'Statistik: leer, rein und gefallen sehen verschieden aus');
    // Leeres Adressbuch: Das Bild für leere Listen gehört nicht an die ganze Seite (schob alles nach unten, 23.12.)
    p = await seite('kontakte');
    assert.strictEqual(await p.evaluate(() => getComputedStyle(document.body, '::before').content), 'none', 'Kontakte: kein Bild über der ganzen Seite');
    // ---------- Schutz und Filter ----------
    p = await seite('settings');
    const auf = () => p.$$eval('main .auf', l => l.map(e => e.id));
    assert.deepStrictEqual(await auf(), ['s-uebersicht', 's-modus']);
    for (const s of ['s-filter', 's-apps', 's-messenger', 's-zeiten', 's-bericht', 's-schutz', 's-webapps']) { await p.click(`nav a[data-s=${s}]`); assert.deepStrictEqual(await auf(), [s]); }
    await p.evaluate(() => { location.hash = 's-bericht'; }); await w(200); assert.deepStrictEqual(await auf(), ['s-bericht'], 'Sprung aus der Schnellsuche');
    await p.click('nav a[data-s=s-webapps]');
    const namen = await p.$$eval('.dz:not(.kopf) b', l => l.map(e => e.textContent));
    assert.strictEqual(new Set(namen).size, namen.length, 'jeder Dienst genau einmal');
    await p.selectOption('.dz select[data-k="reddit"]', 'zu'); await p.uncheck('.dz input[data-id="w_instagram"]');
    assert.match(await p.textContent('#saveMsg'), /2 Änderungen/);
    await p.click('#save'); await w(2500);
    assert.strictEqual(await p.$eval('.dz select[data-k="reddit"]', e => e.value), 'zu', 'Regel bleibt nach dem Speichern');
    assert.ok(!lies('webapps.json').some(x => x.id === 'w_instagram'), 'ausgeschaltete Web-App ist weg');
    console.log('Seiten ok');
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
