// node mac-app/test/eigene-seite-test.js – nur die eigene Lumen-Website gilt als vertrauenswürdig
const assert = require('assert');
const { eigeneSeite } = require('../lib/eigene-seite');
for (const u of ['https://lumenapp-ch.github.io/Lumen/', 'https://lumenapp-ch.github.io/Lumen', 'https://lumenapp-ch.github.io/lumen/begleiter/#heute',
  'https://LUMENAPP-CH.github.io/Lumen/anleitung.html', 'https://lumenapp-ch.github.io/Lumen/img/lumen-film.mp4']) assert.ok(eigeneSeite(u), u);
for (const u of ['http://lumenapp-ch.github.io/Lumen/', 'https://lumenapp-ch.github.io/', 'https://lumenapp-ch.github.io/anderes/', 'https://lumenapp-ch.github.io/Lumenx/',
  'https://andere.github.io/Lumen/', 'https://lumenapp-ch.github.io.boese.ch/Lumen/', 'https://x.lumenapp-ch.github.io/Lumen/', 'https://lumenapp-ch.github.io:8443/Lumen/',
  'https://a@lumenapp-ch.github.io/Lumen/', 'https://github.io/Lumen/', 'lumen://app/start.html', '', null, undefined, 'kein url']) assert.ok(!eigeneSeite(u), String(u));
console.log('eigene-seite ok');
