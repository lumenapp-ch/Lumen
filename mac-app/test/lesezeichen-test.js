// Lesezeichen-Ordner, Übernahme aus Safari/Chrome/Datei, Später lesen: node test/lesezeichen-test.js
const assert = require('assert');
const L = require('../lib/lesezeichen');
assert.deepStrictEqual(L.sauber([{ url: 'https://a.ch', title: ' A  b ' }, { url: 'https://a.ch', title: 'doppelt' }, { url: 'javascript:1' }, null, { url: 'https://b.ch', ordner: ' Kirche ' }]),
  [{ url: 'https://a.ch', title: 'A b' }, { url: 'https://b.ch', title: 'https://b.ch', ordner: 'Kirche' }]);
assert.deepStrictEqual(L.ordner([{ ordner: 'B' }, {}, { ordner: 'A' }, { ordner: 'B' }]), ['B', 'A']);

// Export von Chrome/Edge/Firefox und Safari
const html = `<!DOCTYPE NETSCAPE-Bookmark-file-1><TITLE>Bookmarks</TITLE><H1>Bookmarks</H1><DL><p>
<DT><H3 PERSONAL_TOOLBAR_FOLDER="true">Lesezeichenleiste</H3><DL><p>
<DT><A HREF="https://lose.ch/?a=1&amp;b=2" ADD_DATE="1">Lose &amp; frei</A>
<DT><H3>Reisen</H3><DL><p><DT><A HREF='https://berg.ch'>Berg</A><DT><H3>Hotels</H3><DL><p><DT><A HREF="https://hotel.ch"><b>Hotel</b> &#8211; See</A></DL><p><DT><A HREF="https://see.ch">See</A></DL><p>
</DL><p><DT><H3 id="com.apple.ReadingList">com.apple.ReadingList</H3><DL><p><DT><A HREF="https://artikel.ch">Artikel</A></DL><p></DL>`;
let r = L.ausHtml(html);
assert.deepStrictEqual(r.liste, [{ url: 'https://lose.ch/?a=1&b=2', title: 'Lose & frei', ordner: '' }, { url: 'https://berg.ch', title: 'Berg', ordner: 'Reisen' },
  { url: 'https://hotel.ch', title: 'Hotel – See', ordner: 'Hotels' }, { url: 'https://see.ch', title: 'See', ordner: 'Reisen' }]);
assert.deepStrictEqual(r.spaeter.map(x => x.url), ['https://artikel.ch']);
assert.deepStrictEqual(L.ausHtml('kein html'), { liste: [], spaeter: [] });

r = L.ausChrome({ roots: { bookmark_bar: { type: 'folder', name: 'Lesezeichenleiste', children: [{ type: 'url', url: 'https://a.ch', name: 'A' }, { type: 'folder', name: 'Schule', children: [{ type: 'url', url: 'https://b.ch', name: 'B' }] }] }, other: { type: 'folder', children: [] } } });
assert.deepStrictEqual(r.liste, [{ url: 'https://a.ch', title: 'A', ordner: '' }, { url: 'https://b.ch', title: 'B', ordner: 'Schule' }]);
assert.deepStrictEqual(L.ausChrome(null).liste, []);

const plist = `<?xml version="1.0"?><plist version="1.0"><dict><key>Children</key><array>
<dict><key>Title</key><string>BookmarksBar</string><key>Children</key><array><dict><key>URIDictionary</key><dict><key>title</key><string>A &amp; B</string></dict><key>URLString</key><string>https://a.ch</string></dict>
<dict><key>Title</key><string>Kirche</string><key>Children</key><array><dict><key>URLString</key><string>https://k.ch</string><key>Sync</key><dict><key>Data</key><data>AAA=</data></dict><key>URIDictionary</key><dict><key>title</key><string>K</string></dict></dict></array></dict></array></dict>
<dict><key>Title</key><string>com.apple.ReadingList</string><key>Children</key><array><dict><key>URLString</key><string>https://lesen.ch</string></dict></array></dict><dict><key>Title</key><string>BookmarksMenu</string><key>Children</key><array/></dict>
</array><key>WebBookmarkFileVersion</key><integer>1</integer></dict></plist>`;
r = L.ausSafariXml(plist);
assert.deepStrictEqual(r.liste, [{ url: 'https://a.ch', title: 'A & B', ordner: '' }, { url: 'https://k.ch', title: 'K', ordner: 'Kirche' }]);
assert.deepStrictEqual(r.spaeter.map(x => x.url), ['https://lesen.ch']);

// Übernehmen: nichts doppelt, Gesperrtes nicht, Loses in den Ordner des Browsers, Vorhandenes unverändert
const u = L.uebernehmen([{ url: 'https://a.ch', title: 'Mein A', ordner: 'X' }], [{ url: 'https://a.ch', title: 'A' }, { url: 'https://neu.ch', title: 'Neu' }, { url: 'https://zu.ch', title: 'Zu' }, { url: 'chrome://x' }, { url: 'https://o.ch', title: 'O', ordner: 'Schule' }], 'Chrome', x => !/zu\.ch/.test(x));
assert.deepStrictEqual([u.dazu, u.doppelt, u.gesperrt], [2, 1, 1]);
assert.deepStrictEqual(u.liste, [{ url: 'https://a.ch', title: 'Mein A', ordner: 'X' }, { url: 'https://neu.ch', title: 'Neu', ordner: 'Chrome' }, { url: 'https://o.ch', title: 'O', ordner: 'Schule' }]);

const s = L.spaeterSauber([{ url: 'https://a.ch', titel: 'A', at: 1, min: 6.4 }, { url: 'https://b.ch', at: 2, gelesen: 5, geaendert: 9 }, { url: 'lumen://app/x' }, { url: 'https://a.ch' }]);
assert.deepStrictEqual(s, [{ url: 'https://b.ch', titel: 'https://b.ch', at: 2, min: 0, gelesen: 5, geaendert: 9 }, { url: 'https://a.ch', titel: 'A', at: 1, min: 6, gelesen: 0, geaendert: 1 }]);
assert.deepStrictEqual([L.minuten(10), L.minuten(100), L.minuten(1320)], [0, 1, 6]);

// Abgleich: Ordner reisen in einem eigenen Feld. Ein älteres Gerät lässt es weg, hier geht dabei nichts verloren
const A = require('../lib/abgleich'), key = Buffer.alloc(32, 1), drei = (x, y, z) => A.dreiWege(key, x, y, z, e => e && e.url, {});
const da = [{ url: 'https://a.ch', title: 'A' }, { url: 'https://b.ch', title: 'B', ordner: 'O' }];
const r1 = L.abZusammen(drei, L.abLesen(da), L.abLesen([]), {});
assert.deepStrictEqual(L.abAlle(r1.obj), da);
const r2 = L.abZusammen(drei, L.abLesen(da), { liste: r1.obj.liste }, r1.basis);
assert.deepStrictEqual(L.abAlle(r2.obj), da);
assert.deepStrictEqual(L.abAlle(L.abZusammen(drei, L.abLesen(da), L.abLesen([]), r2.basis).obj), [], 'anderswo gelöscht');
const um = [{ ...da[0], ordner: 'O' }, da[1]], r3 = L.abZusammen(drei, L.abLesen(da), L.abLesen(um), r1.basis);
assert.deepStrictEqual(L.sauber(L.abAlle(r3.obj)).map(x => x.ordner), ['O', 'O'], 'anderswo in einen Ordner gelegt');
// Basis aus der Zeit vor den Ordnern: { Adresse: Prüfwert }
assert.deepStrictEqual(L.abAlle(L.abZusammen(drei, L.abLesen(da), { liste: [] }, drei([da[0]], [da[0]], {}).basis).obj), [da[1]]);
console.log('Lesezeichen: alles in Ordnung');
