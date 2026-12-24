// Atempause (Wunsch der Person 23.12.): Wer eine Zeitfresser-Seite am selben Tag zum dritten Mal öffnet, atmet zuerst
// zehn Sekunden durch und entscheidet dann. Ersetzt die Unterbrechung nach einigen Minuten, die mitten in Videos kam.
// Ein neuer Besuch zählt erst, wenn man mindestens 10 Minuten nicht dort war. Der Stand gilt nur für heute und nur auf diesem Gerät.
// Läuft auch am iPhone (JavaScriptCore), darum ohne require.
'use strict';
const ABSTAND = 10 * 60000, SEKUNDEN = 10;
const GRUPPEN = {
  youtube: ['youtube.com', 'youtu.be'],
  sozial: ['instagram.com', 'facebook.com', 'tiktok.com', 'x.com', 'twitter.com', 'threads.net', 'threads.com', 'reddit.com', '9gag.com', 'twitch.tv', 'pinterest.com', 'tumblr.com', 'vimeo.com', 'dailymotion.com', 'snapchat.com'],
  news: ['srf.ch', '20min.ch', 'blick.ch', 'watson.ch', 'nzz.ch', 'tagesanzeiger.ch', 'bazonline.ch', 'luzernerzeitung.ch', 'aargauerzeitung.ch', 'nau.ch', 'cash.ch', 'rts.ch', 'rsi.ch', 'lematin.ch', '24heures.ch', 'tdg.ch',
    'spiegel.de', 'bild.de', 'welt.de', 'n-tv.de', 'tagesschau.de', 'zdf.de', 'faz.net', 'sueddeutsche.de', 'focus.de', 't-online.de', 'stern.de', 'zeit.de', 'orf.at', 'krone.at', 'lemonde.fr', 'lefigaro.fr', 'corriere.it', 'repubblica.it',
    'cnn.com', 'bbc.com', 'bbc.co.uk', 'nytimes.com', 'theguardian.com', 'dailymail.co.uk', 'foxnews.com', 'reuters.com', 'apnews.com', 'aljazeera.com', 'news.google.com', 'msn.com',
    'transfermarkt.de', 'transfermarkt.ch', 'kicker.de', 'sport1.de', 'ran.de'],
  shopping: ['amazon.de', 'amazon.com', 'amazon.fr', 'amazon.it', 'amazon.co.uk', 'galaxus.ch', 'digitec.ch', 'zalando.ch', 'zalando.de', 'aliexpress.com', 'temu.com', 'shein.com', 'wish.com', 'ricardo.ch', 'tutti.ch', 'ebay.de', 'ebay.ch', 'ebay.com', 'anibis.ch']
};
const NAMEN = { 'youtube.com': 'YouTube', 'instagram.com': 'Instagram', 'facebook.com': 'Facebook', 'tiktok.com': 'TikTok', 'x.com': 'X', 'reddit.com': 'Reddit', 'threads.com': 'Threads', 'twitch.tv': 'Twitch', 'pinterest.com': 'Pinterest', 'snapchat.com': 'Snapchat', 'vimeo.com': 'Vimeo' };
const GLEICH = { 'youtu.be': 'youtube.com', 'twitter.com': 'x.com', 'threads.net': 'threads.com' };
const alle = () => Object.values(GRUPPEN).flat();
const rein = h => String(h || '').toLowerCase().replace(/^www\./, '');

// Zu welcher Zeitfresser-Seite gehört diese Adresse? gruppen = gewählte Gruppen, eigene = zusätzliche Seiten
function seite(host, gruppen, eigene) {
  const h = rein(host); if (!h) return null;
  const liste = [...(Array.isArray(gruppen) ? gruppen : []).flatMap(g => GRUPPEN[g] || []), ...(Array.isArray(eigene) ? eigene : []).map(rein)];
  const d = liste.find(x => x && (h === x || h.endsWith('.' + x))); if (!d) return null;
  const k = GLEICH[d] || d;
  return { k, name: NAMEN[k] || k };
}
// stand = { tag, besuche: { seite: { n, z } } }: Zahl der Besuche heute und wann man zuletzt dort war
function bereit(stand, tag) { return stand && stand.tag === tag && stand.besuche && typeof stand.besuche === 'object' ? stand : { tag, besuche: {} }; }
// Man ist gerade auf der Seite: verlängert den laufenden Besuch, zählt nicht neu
function da(stand, k, jetzt) { const b = stand.besuche[k] || (stand.besuche[k] = { n: 0, z: 0 }); b.z = jetzt; return b; }
// Seite wird geöffnet. zaehlt = false für Links aus Mail und Chats. Gibt die Nummer des Besuchs zurück, wenn jetzt eine Atempause kommt, sonst 0
function oeffnen(stand, k, jetzt, ab, zaehlt) {
  const b = stand.besuche[k] || (stand.besuche[k] = { n: 0, z: 0 });
  const neu = zaehlt !== false && !(b.z && jetzt - b.z < ABSTAND && jetzt >= b.z);
  b.z = jetzt; if (neu) b.n++;
  return neu && b.n >= Math.max(2, +ab || 3) ? b.n : 0;
}
// Kurzvideos am laufenden Band: eigene Seiten dafür, sonst zählt die Länge des Videos (VIDEO_STAND)
const KURZ_MIN = 15;
function kurzSeite(url) { return /^https?:\/\/([a-z0-9-]+\.)*(youtube\.com\/shorts\/|tiktok\.com\/|(?:instagram|facebook)\.com\/(?:[^/?#]+\/)?reels?(?:[/?#]|$))/i.test(String(url || '')); }
// Läuft in der Seite: 'lang' = ausgesuchtes Video über 90 Sekunden, auch wenn man es kurz anhält (Werbung davor gehört dazu),
// 'kurz' = ein Kurzvideo läuft. Stumme kleine Vorschauen auf Newsseiten zählen nicht.
const VIDEO_STAND = `(() => { let r = '';
  for (const v of document.querySelectorAll('video')) {
    if (v.ended || v.readyState < 2) continue;
    const breit = v.clientWidth > innerWidth * .4, ton = !v.muted && v.volume > 0;
    if (!breit && (v.paused || !ton)) continue;
    if (v.duration > 90 || v.closest('.ad-showing')) { if (!v.paused || (ton && v.currentTime > 5)) return 'lang'; }
    else if (!v.paused && ton) r = 'kurz';
  }
  return r; })()`;
const videoStand = () => VIDEO_STAND; // fürs iPhone
module.exports = { KURZ_MIN, kurzSeite, VIDEO_STAND, videoStand, GRUPPEN, SEKUNDEN, ABSTAND, alle, seite, bereit, da, oeffnen };
