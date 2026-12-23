// Atempause am iPhone: verglichen wird mit der wirklich geladenen Seite, nie mit webView.url. Nach load() steht dort schon die neue
// Adresse, und die Atempause käme über Adressfeld und Kacheln nie (gefunden im Simulator, 23.12.). node test/atempause-iphone-test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const lies = d => fs.readFileSync(path.join(__dirname, '../../iphone-app/Lumen', d), 'utf8');
const atem = lies('Atempause.swift'), modell = lies('BrowserModel.swift');
const teil = (t, von) => { const i = t.indexOf(von); assert.ok(i > 0, von); return t.slice(i, t.indexOf('\n    }\n', i)); };
assert.ok(!/web(View)?\.url/.test(teil(atem, 'static func noetig')), 'Atempause liest webView.url nicht');
assert.ok(/Atempause\.noetig\(url, von: seiten\.first \{ \$0\.ansicht === webView \}\?\.geladen\)/.test(modell), 'Vergleich je offene Seite');
assert.ok(/\.geladen = webView\.url\?\.host/.test(teil(modell, 'didCommit navigation')), 'gemerkt, sobald die Seite wirklich lädt');
for (const f of ['func goHome()', 'private func showBlocked(']) assert.ok(/aktiv\.geladen = nil/.test(teil(modell, f)), f + ' vergisst die Seite');
console.log('Atempause am iPhone: alles in Ordnung');
