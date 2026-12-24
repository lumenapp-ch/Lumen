// Dienste, die man am iPhone unter «Hinzufügen» einschaltet (node test/dienste-iphone-test.js): Jeder muss auch wirklich auf
// die Startseite kommen. Telegram tat es bei gesperrten Einstellungen nicht, der Schalter stand trotzdem auf «ein» (24.12.).
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const lies = p => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
const D = require('../lib/dienste');
const wahl = lies('iphone-app/Lumen/DienstWahl.swift'), store = lies('iphone-app/Lumen/Store.swift'), dienste = lies('iphone-app/Lumen/Dienste.swift');

const alle = [...wahl.matchAll(/Dienst\(id: "(\w+)", name: "[^"]+", url: "([^"]+)"/g)].map(m => ({ id: m[1], url: m[2] }));
assert(alle.length >= 13, 'Liste in DienstWahl.swift nicht gelesen');
const gesperrt = new Set(lies('iphone-app/WebEigen/domains.txt').split('\n'));
for (const { id, url } of alle) {
  const b = D.BELIEBT.find(x => x.k === id);
  if (id === 'telegram') assert(dienste.includes(`"telegram": "${url}"`), 'Telegram: andere Adresse in Messenger.urls');
  else assert(b, id + ' fehlt in BELIEBT (lib/dienste.js) und erschiene nie');
  const ziel = b ? b.url : url, teile = new URL(ziel).hostname.split('.');
  assert.notStrictEqual(D.stufe(ziel, { dienstRegeln: {} }), 'zu', id);
  for (let i = 0; i < teile.length - 1; i++) assert(!gesperrt.has(teile.slice(i).join('.')), id + ' steht auf der Sperrliste');
}

// Gesperrte Einstellungen lehnen updateSettings ohne force stumm ab: Die Liste darf nur über messengerSetzen speichern
assert(!/updateSettings/.test(wahl), 'DienstWahl speichert an der Sperre vorbei ins Leere');
assert(/messengerSetzen\(k, v\)/.test(wahl));
assert(/func messengerSetzen[\s\S]{0,500}updateSettings\(force: true\)/.test(store));
console.log('ok: alle ' + alle.length + ' Dienste lassen sich hinzufügen');
