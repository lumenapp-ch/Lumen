// Was «War diese Sperre richtig?» höchstens melden darf (ui/meldeadresse.js)
const assert = require('assert'), fs = require('fs'), path = require('path');
const m = require('../ui/meldeadresse.js');
const soll = {
  'https://www.garten.ch/beet/tomaten-pflegen/': 'garten.ch/beet/tomaten-pflegen',
  'https://lukas:geheim@garten.ch:8443/beet?suche=geheim#anker': 'garten.ch/beet',
  'https://garten.ch/': 'garten.ch',
  'https://news.ch/story/so-pflegst-du-deine-tomaten-im-sommer-richtig-123456789': 'news.ch/story/so-pflegst-du-deine-tomaten-im-sommer-richtig-123456789',
  'https://de.wikipedia.org/wiki/Liste_der_P%C3%A4pste_2024': 'de.wikipedia.org/wiki/Liste_der_Päpste_2024',
  // Suchwörter
  'https://shop.ch/suche/roter-rock': 'shop.ch/suche', 'https://shop.ch/de/Search/roter/rock': 'shop.ch/de/Search', 'https://shop.fr/recherche/robe': 'shop.fr/recherche',
  'https://shop.it/cerca/gonna': 'shop.it/cerca', 'https://shop.ch/suche-roter-rock.html': 'shop.ch/suche', 'https://shop.ch/suche%2Froter-rock': 'shop.ch/suche',
  'https://shop.ch/a%253Fq%253Dgeheim': 'shop.ch/a', 'https://shop.ch/q=geheim/b': 'shop.ch/q', 'https://shop.ch/farbe=rot/x': 'shop.ch/farbe/x',
  // Kennungen
  'https://shop.ch/a;jsessionid=1A2B3C/b': 'shop.ch/a/b', 'https://a.ch/login/3f2504e0-4f89-11d3-9a0c-0305e82c3301/ok': 'a.ch/login/…/ok',
  'https://a.ch/r/dGhpc0lzQVNlY3JldDEyMw/x': 'a.ch/r/…/x', 'https://a.ch/r/a1B2-c3D4_e5F6-g7H8-i9': 'a.ch/r/…', 'https://a.ch/t/9f86d081884c7d659a2feaa0c55ad015': 'a.ch/t/…',
  'https://a.ch/k/4111111111111111': 'a.ch/k/…', 'https://a.ch/abmelden/lukas@garten.ch': 'a.ch/abmelden/…', 'https://a.ch/abmelden/lukas%40garten.ch': 'a.ch/abmelden/…',
  // Eigenes Netz und anderes: keine Meldung
  'http://192.168.1.1/admin': '', 'http://[fe80::1]/a': '', 'http://nas.local/fotos': '', 'http://fritz.box/': '', 'http://intranet/seite': '', 'http://localhost:3000/': '', 'http://2130706433/': '',
  'file:///Users/lukas/a.html': '', 'lumen://app/start.html': '', 'about:blank': '', '': ''
};
for (const [u, s] of Object.entries(soll)) assert.strictEqual(m(u), s, u);
assert.ok(m('https://a.ch/' + 'wort-'.repeat(80)).length <= 160);
// Unsichtbare und umlenkende Zeichen würden anderes zeigen, als gesendet wird
assert.ok(!/[\u202e\u200b\n]/.test(m('https://a.ch/a%E2%80%AEb%0Ac%E2%80%8Bd')));
// Die Sperrseite sendet genau das, was sie zeigt, und bekommt die Regel auch am iPhone
const js = fs.readFileSync(path.join(__dirname, '../ui/blocked.js'), 'utf8'), html = fs.readFileSync(path.join(__dirname, '../ui/blocked.html'), 'utf8');
assert.ok(html.indexOf('meldeadresse.js') > 0 && html.indexOf('meldeadresse.js') < html.indexOf('src="blocked.js"')); assert.strictEqual((js.match(/m\.url/g) || []).length, 1);
console.log('meldeadresse-test: ok');
