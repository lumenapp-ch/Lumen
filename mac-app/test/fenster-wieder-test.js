// Fenster mit × schliessen (Lumen läuft im Dock weiter) und wieder öffnen: die Startseite muss sichtbar laden (21.12.).
// Vorher blieb die zuletzt offene Lumen-Seite im Speicher hängen und verdeckte die neue Startseite (leere Fläche).
// Unter Linux: xvfb-run -a node test/fenster-wieder-test.js
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { _electron } = require('playwright');
const w = ms => new Promise(r => setTimeout(r, ms));
const DIR = path.join(__dirname, '..');
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-wieder-'));
  const ud = path.join(home, '.config', 'Lumen'); fs.mkdirSync(ud, { recursive: true });
  const app = await _electron.launch({ executablePath: require(DIR + '/node_modules/electron'), args: [DIR, '--no-sandbox'], env: { ...process.env, HOME: home, LUMEN_TEST: '1' } });
  const zustand = () => app.evaluate(({ BrowserWindow }) => {
    const b = BrowserWindow.getAllWindows().find(x => /browser\.html/.test(x.webContents.getURL()));
    if (!b) return null;
    return { op: b.getOpacity(), kinder: b.contentView.children.map(v => ({ u: v.webContents && !v.webContents.isDestroyed() ? v.webContents.getURL() : 'weg', vis: v.getVisible ? v.getVisible() : '?' })) };
  });
  try {
    await w(9000);
    await app.evaluate(() => global.__lumenTest.openPage('heute')); await w(2000);
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(x => /browser\.html/.test(x.webContents.getURL())).close());
    await w(1500);
    await app.evaluate(({ app }) => app.emit('activate'));
    await w(5000);
    const z = await zustand();
    assert.ok(z, 'neues Fenster da');
    assert.strictEqual(z.op, 1, 'Fenster wieder sichtbar');
    assert.ok(!z.kinder.some(k => /heute\.html/.test(k.u)), 'alte Lumen-Seite nicht mehr da');
    assert.ok(z.kinder.some(k => /start\.html/.test(k.u) && k.vis === true), 'Startseite sichtbar');
    console.log('ok: Fenster schliessen und wieder öffnen zeigt die Startseite');
  } finally { await app.close().catch(() => {}); }
})().catch(e => { console.error(e); process.exit(1); });
