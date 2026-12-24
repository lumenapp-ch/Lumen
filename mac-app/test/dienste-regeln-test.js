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
// Reels und Shorts (Wahl der Person, 24.12.): wie TikTok nur mit Freigabe, je Dienst, für eine wählbare Zeit
const kurz = { instagram: ['https://www.instagram.com/reels/', 'https://www.instagram.com/reel/x/', 'https://www.instagram.com/jemand/reel/x/', 'https://www.instagram.com/jemand/reels/'], facebook: ['https://www.facebook.com/reel/1', 'https://www.facebook.com/reel/?s=tab', 'https://m.facebook.com/reels/'], 'youtube.com': ['https://www.youtube.com/shorts/abcdefghijk', 'https://m.youtube.com/shorts/', 'https://www.youtube.com/feed/shorts'] };
const regel = r => ({ dienstRegeln: { kurzvideos: r } });
for (const [id, l] of Object.entries(kurz)) for (const u of l) {
  assert.equal(D.freigabeFuer(u, {}), 'kurzvideos:' + id, u); assert(!D.teilZu(u, {}), u); // eine Freigabe öffnet nur die Kurzvideos dieses Dienstes
  assert(D.teilZu(u, regel('zu')) && !D.freigabeFuer(u, regel('zu')), 'gesperrt: ' + u);
  assert(!D.teilZu(u, regel('offen')) && !D.freigabeFuer(u, regel('offen')), 'offen: ' + u);
  assert(D.teilZu(u, { dienstRegeln: { [id]: 'offen', kurzvideos: 'zu' } }), 'gesperrt gilt auch, wenn der Dienst offen ist: ' + u);
  assert.equal(D.freigabeFuer(u, { dienstRegeln: { [id]: 'freigabe' } }), id, 'ganzer Dienst mit Freigabe');
}
for (const u of ['https://www.instagram.com/explore/', 'https://www.facebook.com/watch/', 'https://www.facebook.com/gaming/']) assert(D.teilZu(u, regel('offen')) && !D.freigabeFuer(u, {}), 'bleibt zu: ' + u);
for (const u of ['https://www.instagram.com/', 'https://www.instagram.com/p/x/', 'https://www.youtube.com/watch?v=abcdefghijk', 'https://www.facebook.com/groups/1']) assert(!D.freigabeFuer(u, {}) && !D.teilZu(u, regel('zu')), 'nicht betroffen: ' + u);
const kv = kurz['youtube.com'][0];
assert.equal(D.minuten(kv, {}), 15); assert.equal(D.minuten(kv, { kurzMinuten: 45 }), 45); assert.equal(D.minuten(kv, { kurzMinuten: 999 }), 15); assert.equal(D.minuten('https://www.tiktok.com/', { kurzMinuten: 45 }), 30);
assert.equal(D.kurzSicht(kv, {}, []), 'eingang'); assert.equal(D.kurzSicht(kv, {}, ['kurzvideos:youtube.com']), 'frei'); assert.equal(D.kurzSicht(kv, {}, ['kurzvideos:instagram']), 'eingang'); assert.equal(D.kurzSicht(kv, regel('zu'), ['kurzvideos:youtube.com']), 'zu');
const reelsMenue = 'a[href^="/reels"]'; // ohne Freigabe sieht man nur den Menüpunkt, der zur Freigabe führt
assert(!D.stil(kurz.instagram[0], {}, []).includes(reelsMenue + '{') && D.stil(kurz.instagram[0], {}, []).includes('/reel/') && D.stil(kurz.instagram[0], regel('zu'), []).includes(reelsMenue + '{') && !D.stil(kurz.instagram[0], regel('offen'), []).includes('/reel/'));
assert.deepEqual(D.regelnSaeubern({ kurzvideos: 'schutz' }), {}); assert.deepEqual(D.regelnSaeubern({ kurzvideos: 'freigabe' }), {}); assert.deepEqual(D.regelnSaeubern({ kurzvideos: 'offen' }), { kurzvideos: 'offen' });
assert(D.lockerer({}, regel('offen')) && D.lockerer(regel('zu'), {}) && !D.lockerer({}, regel('zu')));
for (const d of D.DIENSTE) if (d.js) new Function(d.js);
console.log('Schutzregeln: ' + (zu.length + offen.length) + ' Adressen in Ordnung');
