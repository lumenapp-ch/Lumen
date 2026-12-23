// Werbeblocker am iPhone: Listen vollständig und für WebKit lesbar, Entscheide (Ausnahmen, Bank, Anmelden, YouTube) richtig.
// Ob Swift sie richtig einhängt, zeigt erst der iPhone-Bau. Aufruf: node test/werbeblocker-iphone-test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const WEB = path.join(__dirname, '..', '..', 'iphone-app', 'WebEigen');
const lies = f => fs.readFileSync(path.join(WEB, f), 'utf8');
const gepackt = f => zlib.inflateRawSync(fs.readFileSync(path.join(WEB, f + '.deflate'))).toString('utf8'); // wie NSData.decompressed(using: .zlib)

assert(/^[0-9a-f]{8,}$/.test(JSON.parse(lies('werbung-stand.json')).id), 'werbung-stand.json ohne Kennung');
for (const f of ['werbung-sperren', 'werbung-ausblenden', 'tracker-sperren']) {
  const r = JSON.parse(gepackt(f));
  assert(r.length > 1000 && r.length <= 150000, `${f}: ${r.length} Regeln (WebKit nimmt höchstens 150 000)`);
  for (const x of r) {
    assert(x.trigger && typeof x.trigger['url-filter'] === 'string' && x.action, f + ': Regel unvollständig');
    assert(/^[\x00-\x7f]*$/.test(x.trigger['url-filter']), f + ': WebKit nimmt im url-filter nur ASCII: ' + x.trigger['url-filter']);
    assert(!(x.trigger['if-domain'] && x.trigger['unless-domain']), f + ': if-domain und unless-domain zusammen');
    assert(['block', 'css-display-none', 'ignore-previous-rules'].includes(x.action.type), f + ': unerwartete Aktion ' + x.action.type);
  }
  console.log(`✓ ${f}: ${r.length} Regeln`);
}

// Wie in JavaScriptCore: ohne Node und ohne Browser, nur mit URL (dort aus Dienste.urlPolyfill)
const c = vm.createContext({ URL });
vm.runInContext(lies('werbeblocker-kern.js'), c);
const WB = vm.runInContext('WB', c), p = x => ({ an: true, cookies: true, ausnahmen: [], cookieAus: [], ...x });
assert(vm.runInContext('Object.prototype.hasOwnProperty.call(globalThis, "WB")', c), 'WB muss für Swift erreichbar sein (var)');
const ja = (u, x) => assert.strictEqual(WB.wirkt(u, p(x)), true, u + ' soll blockiert werden');
const nein = (u, x) => assert.strictEqual(WB.wirkt(u, p(x)), false, u + ' darf nicht angefasst werden');
ja('https://www.20min.ch/story'); ja('http://example.org/');
nein('https://www.20min.ch/', { an: false }); nein('https://www.20min.ch/', { ausnahmen: ['20min.ch'] });
nein('https://sport.20min.ch/', { ausnahmen: ['20min.ch'] }); ja('https://nicht20min.ch/', { ausnahmen: ['20min.ch'] });
for (const u of ['https://www.youtube.com/watch?v=x', 'https://m.youtube.com/', 'https://www.paypal.com/ch', 'https://www.zkb.ch/', 'https://accounts.google.com/signin', 'https://challenges.cloudflare.com/x', 'about:blank', 'lumen://app/heute.html']) nein(u);
assert.strictEqual(WB.wirkt('https://example.org/', { an: true }), true, 'nieHier() in Swift übergibt nur «an»');
console.log('✓ Ausnahmen, Bank, Anmelden, Bot-Prüfung und YouTube');

assert.strictEqual(WB.cookies('https://example.org/', 'https://example.org/', true, p()), '', 'vor dem Laden der Regeln keine Antwort');
WB.laden(gepackt('cookies-regeln'), gepackt('cookies-ausblenden'));
const r = JSON.parse(WB.cookies('https://example.org/', 'https://example.org/', true, p()));
assert(r.config.autoAction === 'optOut' && r.rules.compact, 'Regeln zum Ablehnen fehlen');
assert.strictEqual(WB.cookies('https://example.org/', 'https://example.org/', true, p({ cookieAus: ['example.org'] })), '');
assert.strictEqual(WB.cookies('https://rahmen.net/', 'https://example.org/', false, p({ ausnahmen: ['example.org'] })), '', 'die Ausnahme gilt auch in Rahmen');
assert.strictEqual(WB.pruefschritt('constructor'), ''); assert.strictEqual(WB.pruefschritt('alert(1)'), '');
const css = WB.ausblenden('https://example.org/', 'https://example.org/', ['#onetrust-consent-sdk', '.gibtesnicht-xyz', 'body{x:y}'], p());
assert(!css.includes('gibtesnicht') && !css.includes('body{x'), 'nur bekannte Namen ausblenden');
console.log('✓ Cookie-Hinweise');

// Regeln, die nur einen Zustimmen-Knopf drücken, müssen in lib/cookie-hinweise.js stehen (gilt auch für Mac und Windows)
const { NUR_OK, config } = require('../lib/cookie-hinweise'), RG = path.join(__dirname, '..', 'node_modules', '@duckduckgo', 'autoconsent', 'rules', 'autoconsent');
const JA = /accept|agree|allow|akzept|zustimm|accett|acept|btn-ok|cookies?-ok|\bok\b|got-?it|understand|einverstanden/i;
const NEIN = /reject|den[yi]|declin|necess|essential|refus|setting|save|select|only|disagree|disallow|dont|donot|notallow|nothing|none|strict|functional|required|_req|without|minim|false|not\(|edit|choice|close|dismiss|options|customi|manage|preferenc|technical|need|mandatory|partial|message-x|basicAgree|\+ button/i;
const neu = [];
for (const f of fs.readdirSync(RG).filter(x => x.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(path.join(RG, f), 'utf8')), t = JSON.stringify(d.optOut || []);
  const k = (d.optOut || []).map(x => x.waitForThenClick || x.click).filter(Boolean).map(x => JSON.stringify(x));
  if (k.length === 1 && !/"(eval|hide)"/.test(t) && JA.test(k[0]) && !NEIN.test(k[0]) && !NUR_OK.includes(d.name)) neu.push(d.name + ' ' + k[0]);
}
assert.deepStrictEqual(neu, [], 'Regel drückt nur «OK»: ansehen und in lib/cookie-hinweise.js eintragen');
assert.strictEqual(config().heuristicMode, 'reject'); assert.deepStrictEqual(r.config.disabledCmps, NUR_OK);
console.log('✓ Lumen stimmt nie von selbst zu');
