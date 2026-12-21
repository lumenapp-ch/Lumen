// Prüft, dass Lumen Sicherheits- und Zahlungsdienste nicht blockiert und sich wie Chrome meldet (20.12.).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const w = require('../lib/werbeblocker.js');

for (const u of ['https://h.online-metrix.net/fp/tags.js', 'https://client.px-cloud.net/x', 'https://js.datadome.co/tags.js',
  'https://geo.captcha-delivery.com/c', 'https://challenges.cloudflare.com/turnstile/v0/api.js', 'https://m.stripe.com/6',
  'https://fpnpmcdn.net/v3/x', 'https://client-api.arkoselabs.com/v2/x']) assert.ok(w.sicherHost(u), 'Sicherheitsdienst: ' + u);
for (const u of ['https://securepubads.g.doubleclick.net/x', 'https://www.google-analytics.com/g/collect', 'https://www.20min.ch/'])
  assert.ok(!w.sicherHost(u), 'kein Sicherheitsdienst: ' + u);
for (const u of ['https://www.paypal.com/checkout', 'https://ebanking.zkb.ch/', 'https://www.ubs.com/login', 'https://pay.datatrans.com/x',
  'https://www.twint.ch/', 'https://login.swissid.ch/', 'https://checkout.stripe.com/c/pay']) assert.ok(w.zahlungsSeite(u), 'Zahlungsseite: ' + u);
for (const u of ['https://www.20min.ch/', 'https://www.youtube.com/', 'https://www.google.com/search?q=bank'])
  assert.ok(!w.zahlungsSeite(u), 'keine Zahlungsseite: ' + u);

// «Google Chrome» kommt in Sec-CH-UA dazu, nur einmal
const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
const f = src.slice(src.indexOf('function chromeMarke'));
const chromeMarke = new Function(f.slice(0, f.indexOf('\n}\n') + 3) + '; return chromeMarke;')();
const k = { 'sec-ch-ua': '"Chromium";v="156", "Not.A/Brand";v="99"', 'Sec-CH-UA-Full-Version-List': '"Chromium";v="156.0.1.2"' };
chromeMarke(k); chromeMarke(k);
assert.strictEqual(k['sec-ch-ua'], '"Chromium";v="156", "Not.A/Brand";v="99", "Google Chrome";v="156"');
assert.strictEqual(k['Sec-CH-UA-Full-Version-List'], '"Chromium";v="156.0.1.2", "Google Chrome";v="156.0.1.2"');

// Google-Anmeldung bleibt Firefox: googleKopf entfernt die Chrome-Marke danach wieder (PR 69)
const g = { 'User-Agent': 'Mozilla/5.0 Chrome/156.0.0.0', 'sec-ch-ua': '"Chromium";v="156"' };
chromeMarke(g); require('../lib/anmeldung.js').googleKopf('https://accounts.google.com/v3/signin', g);
assert.ok(!g['sec-ch-ua'] && /Firefox/.test(g['User-Agent']), 'Google-Anmeldung nicht mehr als Firefox');
assert.ok(src.indexOf('chromeMarke(d.requestHeaders)') < src.indexOf('anmeldung.googleKopf(d.url'), 'chromeMarke muss vor googleKopf laufen');
assert.ok(/googleAnmeldung\(location\.href\)/.test(fs.readFileSync(path.join(__dirname, '..', 'build', 'kennung-src.js'), 'utf8')), 'Kennung auf Google-Anmeldung aktiv');

// Captcha-Rahmen bekommen keine Bildprüfung (sonst laden die Rätselbilder nie)
const pre = fs.readFileSync(path.join(__dirname, '..', 'build', 'content-preload-src.js'), 'utf8');
const { pruefRahmen } = require('../lib/bot-pruefung.js');
assert.ok(/bot\.pruefRahmen\(location\.href, self\.origin\)/.test(pre) && pruefRahmen('https://challenges.cloudflare.com/x'), 'Captcha-Ausnahme fehlt');
assert.ok(!pruefRahmen('https://evil.com/cdn-cgi/challenge-platform/x'), 'Pfad-Ausnahme wäre fälschbar');
assert.ok(/if \(!unberuehrt\) \{[^}]*seitenrechte-src[^}]*kennung-src[^}]*websprache-src[^}]*passkeys-src/.test(pre), 'Eingriffe in Menschen-Prüfungen');
console.log('website-test: ok');
