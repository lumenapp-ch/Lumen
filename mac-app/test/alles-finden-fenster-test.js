// «Alles finden» im echten Lumen: Gesperrtes bleibt unsichtbar, nach dem Entsperren kommen die Treffer, ein Klick öffnet die Sache, nichts landet auf der Platte.
// Läuft mit Electron und Playwright, unter Linux mit Bildschirm: xvfb-run -a node test/alles-finden-fenster-test.js  (BILDER=<Ordner> speichert Bildschirmfotos)
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const dateien = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? dateien(path.join(d, e.name)) : [path.join(d, e.name)]);
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-finden-')), dir = path.join(home, '.config', 'Lumen');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'darstellung.json'), JSON.stringify({ sprache: 'de' }));
  fs.writeFileSync(path.join(dir, 'aufgaben.json'), JSON.stringify({ liste: [{ id: 'a1', t: 'Alte Zebrapolice kündigen', erstellt: Date.now() }] }));
  fs.writeFileSync(path.join(dir, 'notizen.json'), JSON.stringify({ ordner: [], notizen: [1, 2, 3, 4, 5].map(i => ({ id: 'n' + i, titel: 'Umzug ' + i, html: '<p>Die Zebrapolice liegt im Schrank ' + i + '</p>', erstellt: i, geaendert: Date.now() - i * 1000 })) }));
  const inZweiMonaten = new Date(); inZweiMonaten.setMonth(inZweiMonaten.getMonth() + 2, 15);
  fs.writeFileSync(path.join(dir, 'termine.json'), JSON.stringify({ termine: [{ id: 't1', t: 'Zahnarzt Bern', datum: inZweiMonaten.toLocaleDateString('sv'), von: '14:30', bis: '15:00' }] }));
  const P = require('../lib/privat').create(dir); P.codeSetzen('135790'); P.wahl(['notizen']); // Aufgaben und Kalender offen, Notizen privat
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), LUMEN_TEST: '1' } });
  try {
    await w(7000);
    const palette = async () => {
      await app.evaluate(({ Menu }) => { const f = m => { for (const i of m.items) { if (/^Schnellsuche/.test(i.label)) return i; const u = i.submenu && f(i.submenu); if (u) return u; } }; f(Menu.getApplicationMenu()).click(); });
      await w(1200); return app.windows().find(x => /schnellsuche\.html/.test(x.url()));
    };
    let p = await palette(); assert.ok(p, 'Schnellsuche offen');
    await p.fill('#q', 'wo ist die zebrapolice?'); await w(900);
    let t = await p.innerText('body');
    if (process.env.BILDER) await p.screenshot({ path: path.join(process.env.BILDER, 'zu.png') });
    assert.ok(/Alte Zebrapolice kündigen/.test(t), t); assert.ok(!/Umzug|Schrank/.test(t), 'Gesperrte Notizen bleiben unsichtbar');
    assert.ok(/Auch in deinen privaten Sachen suchen/.test(t));
    // Auch die Schnittstelle selbst verrät nichts
    const roh = await p.evaluate(() => window.lumen.schnellsuche('inhalte', 'zebrapolice'));
    assert.deepEqual(roh.gruppen.map(g => g.b), ['aufgaben']); assert.ok(roh.zu.includes('notizen'));
    await p.click('.privat'); await w(300);
    await p.fill('#sIn', '000000'); await w(700); assert.ok(/stimmt nicht/.test(await p.innerText('#schloss')));
    await p.fill('#sIn', '135790'); await w(900);
    t = await p.innerText('body');
    if (process.env.BILDER) await p.screenshot({ path: path.join(process.env.BILDER, 'offen.png') });
    assert.ok(/Umzug 1/.test(t) && /Alle 5 anzeigen/.test(t) && !/Umzug 5/.test(t), t);
    await p.click('.mehr'); await w(200); assert.ok(/Umzug 5/.test(await p.innerText('body')));
    await p.click('text=Umzug 4'); await w(2500);
    assert.ok(!app.windows().some(x => /schnellsuche\.html/.test(x.url())), 'Suche nach dem Öffnen zu');
    const n = app.windows().find(x => /notizen\.html/.test(x.url())); assert.ok(n, 'Notizen offen');
    if (process.env.BILDER) await n.screenshot({ path: path.join(process.env.BILDER, 'notiz.png') });
    assert.ok(await n.evaluate(() => [...document.querySelectorAll('input,[contenteditable]')].some(e => /Umzug 4|Schrank 4/.test(e.value || e.innerText || ''))), 'richtige Notiz offen');
    // Termin und Aufgabe: der Klick zeigt den richtigen Tag und die richtige Aufgabe
    for (const [q, seite, da] of [['zahnarzt', 'kalender', 'Zahnarzt Bern'], ['kündigen', 'aufgaben', 'Alte Zebrapolice kündigen']]) {
      p = await palette(); await p.fill('#q', q); await w(900); await p.click('text=' + da); await w(2500);
      const s = app.windows().find(x => x.url().includes('/' + seite + '.html')); assert.ok(s, seite + ' offen');
      assert.ok((await s.innerText('body')).includes(da) || await s.evaluate(d => [...document.querySelectorAll('input,textarea')].some(e => e.value.includes(d)), da), da);
      if (process.env.BILDER) await s.screenshot({ path: path.join(process.env.BILDER, seite + '.png') });
    }
    // Kein Suchverzeichnis, kein Suchwort auf der Platte: der Text steht nur in den eigenen Dateien
    const eigen = /(aufgaben|notizen)[^/]*$/;
    for (const f of dateien(home)) if (!eigen.test(f)) assert.ok(!/zebrapolice/i.test(fs.readFileSync(f, 'latin1')), 'Suchtext in ' + f);
    console.log('Alles finden (Fenster) ok');
  } finally { await app.close().catch(() => {}); fs.rmSync(home, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
