// Dunkle Werkzeug-Symbole: Jedes farbige Symbol hat eine dunkle Fassung mit dunklem Grund, und die Wahl schaltet richtig um.
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const hoerer = {}, el = () => ({ style: {}, append() {}, appendChild() {} });
const document = { head: el(), documentElement: el(), getElementById: () => null, createElement: el, querySelectorAll: () => [], addEventListener: (n, f) => (hoerer[n] = hoerer[n] || []).push(f) };
const window = { document };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'ui', 'symbole.js'), 'utf8'), { window, document, console });
const stil = s => { window.lumenSymStil = s; for (const f of hoerer['lumen-symstil']) f(); };
const hell = c => .3 * parseInt(c.slice(1, 3), 16) / 255 + .59 * parseInt(c.slice(3, 5), 16) / 255 + .11 * parseInt(c.slice(5, 7), 16) / 255;
const mittel = (s, grund) => { const f = grund[2] ? [grund[2]] : s.match(new RegExp(`id="${grund[1]}"[\\s\\S]*?</(?:linear|radial)Gradient>`))[0].match(/#\w{6}/g); return f.reduce((a, c) => a + hell(c), 0) / f.length; };
const GRUND = /<rect width="64" height="64" fill="(?:url\(#(\w+)\)|(#\w{6}))"/;

const namen = Object.keys(window.LUMEN_APPSYM).filter(k => k !== 'nachrichten'); // das Werkzeug gibt es nicht mehr
assert.ok(namen.length >= 40);
for (const k of namen) {
  const d = window.lumenDunkel(k), grund = d.match(GRUND);
  assert.notStrictEqual(d, window.LUMEN_APPSYM[k], k + ': keine dunkle Fassung');
  assert.ok(grund, k + ': kein Kachelgrund');
  // Auch Bilder bei Nacht (Landschaften) sind im Mittel deutlich dunkler als am Tag
  const nacht = mittel(d, grund), tag = mittel(window.LUMEN_APPSYM[k], window.LUMEN_APPSYM[k].match(GRUND));
  assert.ok(nacht < .45 && nacht < tag, `${k}: Grund ist nicht dunkel (${nacht.toFixed(2)}, hell ${tag.toFixed(2)})`);
  assert.ok(!/NaN|undefined/.test(d + window.LUMEN_APPSYM[k]), k + ': Zeichnung mit Fehler');
  const ids = new Set([...d.matchAll(/id="(\w+)"/g)].map(m => m[1]));
  for (const [, id] of d.matchAll(/url\(#(\w+)\)/g)) assert.ok(ids.has(id), `${k}: Verlauf ${id} fehlt`);
}
stil('dunkel');
assert.strictEqual(window.LUMEN_TON.mail, 'app tf-dunkel');
assert.ok(window.lumenSvg('mail', 20).includes('#2a3547'));
assert.ok(window.lumenSvg('kalender', 20).includes('>' + new Date().getDate() + '<'), 'der Kalender zeigt auch dunkel das heutige Datum');
assert.ok(!window.lumenSvg('kalender', 20).includes('{TAG}'), 'der Kalender zeigt den Wochentag');
stil('app');
assert.strictEqual(window.LUMEN_TON.mail, 'app');
assert.ok(!window.lumenSvg('mail', 20).includes('#2a3547'));
stil('linie');
assert.ok(!window.LUMEN_TON.mail.includes('app') && !window.lumenSvg('mail', 20).includes('lapp'));
console.log(`ok: ${namen.length} Symbole hell und dunkel, Umschalten`);
