// Dunkle Werkzeug-Symbole: Jedes farbige Symbol hat eine dunkle Fassung mit dunklem Grund, und die Wahl schaltet richtig um.
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const hoerer = {}, el = () => ({ style: {}, append() {}, appendChild() {} });
const document = { head: el(), documentElement: el(), getElementById: () => null, createElement: el, querySelectorAll: () => [], addEventListener: (n, f) => (hoerer[n] = hoerer[n] || []).push(f) };
const window = { document };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'ui', 'symbole.js'), 'utf8'), { window, document, console });
const stil = s => { window.lumenSymStil = s; for (const f of hoerer['lumen-symstil']) f(); };
const hell = c => { const w = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return Math.max(...w) / 255; };

const namen = Object.keys(window.LUMEN_APPSYM).filter(k => k !== 'nachrichten'); // das Werkzeug gibt es nicht mehr
assert.ok(namen.length >= 40);
for (const k of namen) {
  const d = window.lumenDunkel(k), grund = d.match(/<rect width="64" height="64" fill="(?:url\(#(\w+)\)|(#\w{6}))"/);
  assert.notStrictEqual(d, window.LUMEN_APPSYM[k], k + ': keine dunkle Fassung');
  assert.ok(grund, k + ': kein Kachelgrund');
  const farben = grund[2] ? [grund[2]] : d.match(new RegExp(`id="${grund[1]}"[\\s\\S]*?</linearGradient>`))[0].match(/#\w{6}/g);
  for (const f of farben) assert.ok(hell(f) < 0.34, `${k}: Grund ${f} ist nicht dunkel`);
  const ids = new Set([...d.matchAll(/id="(\w+)"/g)].map(m => m[1]));
  for (const [, id] of d.matchAll(/url\(#(\w+)\)/g)) assert.ok(ids.has(id), `${k}: Verlauf ${id} fehlt`);
}
stil('dunkel');
assert.strictEqual(window.LUMEN_TON.mail, 'app tf-dunkel');
assert.ok(window.lumenSvg('mail', 20).includes('#40434c'));
assert.ok(window.lumenSvg('kalender', 20).includes('>' + new Date().getDate() + '<'), 'der Kalender zeigt auch dunkel das heutige Datum');
stil('app');
assert.strictEqual(window.LUMEN_TON.mail, 'app');
assert.ok(!window.lumenSvg('mail', 20).includes('#40434c'));
stil('linie');
assert.ok(!window.LUMEN_TON.mail.includes('app') && !window.lumenSvg('mail', 20).includes('lapp'));
console.log(`ok: ${namen.length} Symbole hell und dunkel, Umschalten`);
