// node mac-app/test/anmeldung-test.js – Anmeldeseiten erkennen, Rückweg in Apps nur ohne andere Browser
const assert = require('assert');
const { anmeldeSeite, appLinkOk } = require('../lib/anmeldung');
for (const u of ['https://accounts.google.com/lifecycle/steps/signup/name', 'https://accounts.google.ch/ServiceLogin', 'https://accounts.google.co.uk/',
  'https://myaccount.google.com/apppasswords', 'https://appleid.apple.com/', 'https://account.apple.com/account/manage', 'https://idmsa.apple.com/appleauth/auth/signin',
  'https://login.microsoftonline.com/common/oauth2/v2.0/authorize', 'https://login.live.com/oauth20_authorize.srf', 'https://signup.live.com/', 'https://login.yahoo.com/',
  'https://auth.gmx.net/', 'https://ACCOUNTS.GOOGLE.COM/x']) assert.ok(anmeldeSeite(u), u);
for (const u of ['http://accounts.google.com/', 'https://google.com/', 'https://www.google.com/search?q=x', 'https://youtube.com/', 'https://apple.com/',
  'https://accounts.google.com.boese.ch/', 'https://x.accounts.google.com/', 'https://a:b@accounts.google.com/', 'https://mail.google.com/', 'https://outlook.live.com/',
  'https://www.icloud.com/', '', null, undefined, 'kein url', 'lumen://app/start.html']) assert.ok(!anmeldeSeite(u), String(u));
for (const u of ['claude://oauth/callback?code=1', 'msauth.com.microsoft.Outlook://auth', 'com.googleusercontent.apps.12345-abc:/oauth2redirect', 'zoommtg://zoom.us/join',
  'mailto:kontakt@example.org', 'slack://open']) assert.ok(appLinkOk(u), u);
for (const u of ['https://x.ch', 'http://x.ch', 'lumen://app/start', 'file:///etc/passwd', 'javascript:alert(1)', 'data:text/html,x', 'x-safari-https://x.ch',
  'googlechrome://x.ch', 'googlechromes://x.ch', 'firefox://open-url?url=x', 'microsoft-edge:https://x.ch', 'opera://x', 'brave://x', 'chrome-extension://x',
  'ms-msdt:/id', 'search-ms:query=x', 'ms-settings:', 'shortcuts://run-shortcut?name=x', 'itms-apps://x', 'macappstore://x', 'smb://server/x', 'ssh://x',
  'youtube://x', 'spotify:track:1', 'netflix://x', 'instagram://x', 'safari-https://x', '', null, 'kein-schema', 'a:x']) assert.ok(!appLinkOk(u), String(u));
console.log('anmeldung ok');
// Google-Anmeldung als Firefox, ohne Chromium-Hinweise; andere Seiten unverändert
{
  const { googleAnmeldung, googleKopf, firefoxUA, firefoxVersion } = require('../lib/anmeldung');
  assert.ok(googleAnmeldung('https://accounts.google.com/v3/signin/identifier') && googleAnmeldung('https://accounts.google.ch/'));
  assert.ok(!googleAnmeldung('https://www.google.com/') && !googleAnmeldung('https://myaccount.google.com/') && !googleAnmeldung('https://appleid.apple.com/'));
  assert.strictEqual(firefoxVersion(Date.UTC(2025, 11, 9)), 146);
  assert.ok(firefoxVersion(Date.UTC(2026, 11, 20)) >= 158);
  assert.match(firefoxUA('darwin'), /^Mozilla\/5\.0 \(Macintosh; Intel Mac OS X 10\.15; rv:\d+\.0\) Gecko\/20100101 Firefox\/\d+\.0$/);
  assert.match(firefoxUA('win32'), /Windows NT 10\.0; Win64; x64; rv:/);
  const k = { 'User-Agent': 'Chrome', 'sec-ch-ua': 'x', 'Sec-CH-UA-Mobile': '?0', 'sec-ch-ua-platform': 'y', Accept: 'a' };
  assert.ok(googleKopf('https://accounts.google.com/x', k, 'darwin'));
  assert.deepStrictEqual(Object.keys(k).sort(), ['Accept', 'User-Agent']);
  assert.match(k['User-Agent'], /Firefox\//);
  const k2 = { 'User-Agent': 'Chrome', 'sec-ch-ua': 'x' };
  assert.ok(!googleKopf('https://mail.google.com/', k2)); assert.strictEqual(k2['User-Agent'], 'Chrome'); assert.strictEqual(k2['sec-ch-ua'], 'x');
}
console.log('google-anmeldung ok');
