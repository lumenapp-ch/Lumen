// Schutzregeln je Dienst (lib/dienste.js): gesperrte Teile, offene Teile, Länderadressen. Läuft am iPhone mit derselben Datei.
const assert = require('assert');
const D = require('../lib/dienste');
const zu = ['https://bsky.app/search', 'https://bsky.app/search?q=x', 'https://bsky.app/feeds', 'https://bsky.app/hashtag/x', 'https://bsky.app/topics', 'https://bsky.app/video-feed',
  'https://bsky.app/profile/bsky.app/feed/whats-hot', 'https://www.pinterest.com/ideas/', 'https://www.pinterest.com/ideas/kuchen/123/', 'https://ch.pinterest.com/today/', 'https://www.pinterest.ch/ideas/', 'https://www.pinterest.co.uk/today/'];
const offen = ['https://bsky.app/', 'https://bsky.app/messages', 'https://bsky.app/notifications', 'https://bsky.app/profile/a.bsky.social', 'https://bsky.app/profile/a.bsky.social/post/3k', 'https://bsky.app/saved',
  'https://www.pinterest.com/', 'https://www.pinterest.com/login/', 'https://www.pinterest.com/search/pins/?q=kuchen', 'https://www.pinterest.com/pin/123/', 'https://www.pinterest.com/jemand/ideas-garten/'];
for (const u of zu) assert(D.teilZu(u, {}), 'müsste zu sein: ' + u);
for (const u of offen) assert(!D.teilZu(u, {}), 'müsste offen sein: ' + u);
assert.equal(D.schluessel('https://www.pinterest.ch/'), 'pinterest');
assert.equal(D.stufe('https://bsky.app/', { dienstRegeln: { bluesky: 'zu' } }), 'zu');
assert(!D.teilZu('https://bsky.app/search', { dienstRegeln: { bluesky: 'offen' } }), 'Vertrauensperson kann öffnen');
for (const k of ['pinterest', 'bluesky', 'discord', 'gchat']) assert(D.BELIEBT.some(x => x.k === k), k);
for (const d of D.DIENSTE) if (d.js) new Function(d.js);
console.log('Schutzregeln: ' + (zu.length + offen.length) + ' Adressen in Ordnung');
