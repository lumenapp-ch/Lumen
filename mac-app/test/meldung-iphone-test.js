// Sofort-Meldungen vom iPhone (node test/meldung-iphone-test.js): Swift und Begleiter sprechen dasselbe wie lib/meldung.js.
// Den Swift-Code selbst prüft iphone-app/Werkzeuge/meldung-test auf einem Mac (iphone-build.yml).
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const lies = p => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
const M = require('../lib/meldung');
const pruef = lies('iphone-app/Werkzeuge/meldung-test/main.swift'), rechnen = lies('iphone-app/Lumen/WebPush.swift'), app = lies('iphone-app/Lumen/Meldung.swift'), bericht = lies('iphone-app/Lumen/Insights.swift');

// Der Link im Swift-Test ist wirklich einer, den auch der Mac liest
const link = /let link = "([\w-]+)"/.exec(pruef)[1], abo = M.aboAusLink(link, Buffer.alloc(20, 7));
assert.strictEqual(abo.e, 'https://web.push.apple.com/Beispiel'); assert.strictEqual(M.aboAusLink(link, Buffer.alloc(20, 8)), null);
// Gleiche Ableitungen, gleicher Kontakt, nur bekannte Dienste
for (const s of ['lumen-meldung-abo', 'WebPush: info\\0', 'Content-Encoding: aes128gcm\\0', 'Content-Encoding: nonce\\0', 'mailto:kontakt.lumen@icloud.com']) assert(rechnen.includes(s) && lies('mac-app/lib/meldung.js').includes(s), s);
const dienste = [.../static let dienste = \[([^\]]+)\]/.exec(rechnen)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
assert.strictEqual(dienste.length, 5); for (const d of dienste) assert(M.dienstErlaubt('https://' + d + '/x'), d);
// Jede Art, die das iPhone meldet, kennt der Begleiter; Pausen wie am Mac
const pause = Object.fromEntries([.../static let pause: \[String: Double\] = \[([^\]]+)\]/.exec(app)[1].matchAll(/"(\w+)": ([^,]+)/g)].map(m => [m[1], m[2].trim()]));
for (const [t, w] of Object.entries(pause)) assert.strictEqual(M.PAUSE[t], w === '0' ? 0 : w === 'minute' ? 60000 : parseInt(w, 10) * 60000, t);
const S = new Function(lies('begleiter/speicher.js') + '; return LumenSpeicher;')();
const alle = [app, bericht, lies('iphone-app/Lumen/AppBlocker.swift'), lies('iphone-app/Lumen/Dienste.swift')].join('\n');
for (const m of alle.matchAll(/(?<!func )melden\("(\w+)"(?:, "(\w*)")?/g)) {
  const x = S.text({ t: m[1], k: m[2] || '', d: 3, g: 'iPhone', h: 'i' }, 'Lukas');
  assert(x.text !== 'Neue Meldung' && !/\{\w\}/.test(x.titel + x.text) && !/Computer|Jemand wollte/.test(x.text), JSON.stringify([m[0], x]));
}
assert.strictEqual(S.text({ t: 'leben', d: 1, g: 'iPhone', h: 'i' }, 'Lukas').text, 'Lukas hat Lumen heute auf dem iPhone geöffnet.');
assert.strictEqual(S.text({ t: 'leben', d: 1, g: 'Mac' }, 'Lukas').titel, 'Lumen läuft');

(async () => {
  // Service Worker merkt sich, dass die Meldung vom iPhone kam
  const h = {}, kv = new Map(), self = { addEventListener: (a, f) => { h[a] = f; }, registration: { showNotification: async () => {} }, clients: { matchAll: async () => [] } };
  new Function('self', 'importScripts', 'LumenSpeicher', 'location', 'caches', lies('begleiter/sw.js'))(self, () => {}, { ...S, lesen: async (k, s) => kv.has(k) ? kv.get(k) : s, schreiben: async (k, v) => { kv.set(k, v); } }, {}, {});
  let v; h.push({ data: { json: () => ({ v: 1, t: 'leben', d: 1, z: 5, g: 'iPhone', p: 'P1', h: 'i' }) }, waitUntil: p => { v = p; } }); await v;
  assert.deepStrictEqual(kv.get('leben'), { 'P1|iPhone': { p: 'P1', g: 'iPhone', z: 5, h: 'i' } });
  // Bericht: Was das iPhone schickt, zeigt «Dein Wochenbericht» auch an (oder es ist Technik)
  const felder = [...bericht.slice(bericht.indexOf('return ["v": 1, "h"'), bericht.indexOf('/// Versiegelt mit')).matchAll(/"(\w+)": /g)].map(m => m[1]), seite = lies('mac-app/ui/wochenbericht.js');
  assert(felder.length > 18); for (const f of felder) if (!['v', 'h', 'von', 'bis', 'md', 'tg'].includes(f)) assert(new RegExp('d\\.' + f + '\\b').test(seite), 'Feld fehlt auf der Seite: ' + f);
  assert(!/reason|host|url/i.test(app.slice(app.indexOf('private static func inhalt'), app.indexOf('// MARK: Verbinden'))), 'nie eine Adresse in der Meldung');
  // Angeschlossen: Notfall-Seite, Sperren, falsches Passwort, Link aus Nachrichten und aus dem Browser
  // Zustimmung zuerst (Regel 5.1.2) und Ausschalten ohne Passwort mit letzter Meldung (5.1.1): Verbunden wird nur aus der Frage heraus
  // Zweiter Weg (Antwort auf die Einladung, Fern.swift): nur nach dem Tipp auf «Verbinden», nie beim Prüfen der Antwort
  const fernSw = lies('iphone-app/Lumen/Fern.swift'), pruefen = fernSw.slice(fernSw.indexOf('func annehmen('), fernSw.indexOf('func zustimmen('));
  assert(/if z\.abo != nil \{ zusage = z \} else \{ await abschliessen\(z, meldungen: false\) \}/.test(pruefen) && !/meldungen: true/.test(pruefen));
  assert.strictEqual((fernSw.match(/Meldung\.ausAntwort/g) || []).length, 1); assert(/if meldungen, let abo = z\.abo \{ Meldung\.ausAntwort\(abo\)/.test(fernSw));
  assert.strictEqual((fernSw.match(/meldungen: true/g) || []).length, 1); assert(/"Verbinden"\) \{ Task \{ await fern\.zustimmen\(meldungen: true\)/.test(fernSw));
  assert.strictEqual((app.match(/\bverbinden\(neu\)/g) || []).length, 2); assert(/static func ausAntwort\(_ neu: Abo\) \{ verbinden\(neu\) \}/.test(app)); assert(/title: I18n\.t\("Verbinden"\), style: \.default\) \{ _ in verbinden\(neu\)/.test(app));
  assert(/static func ausschalten\(\) \{[\s\S]{0,120}melden\("aus"\)/.test(app));
  assert(/case "hilfe"/.test(app)); assert(/Report\.count\("pages"\)\s*\n\s*Meldung\.sperre\(\)/.test(lies('iphone-app/Lumen/BrowserModel.swift')));
  assert.strictEqual((lies('iphone-app/Lumen/Store.swift').match(/Meldung\.falschesPasswort/g) || []).length, 2);
  assert(/url\.host == "meldung"/.test(lies('iphone-app/Lumen/LumenApp.swift')) && /lumenapp:\/\/meldung#m=/.test(lies('begleiter/app.js')));
  console.log('meldung-iphone-test: alles gut');
})().catch(e => { console.error(e); process.exit(1); });
