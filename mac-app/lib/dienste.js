// Schwierige Dienste und eigene Web-Apps (Wunsch 18.12.)
// Schutzregeln gelten überall in Lumen: im Browser-Tab genauso wie als eigene Web-App in der Seitenleiste.
// Stufen: offen (normaler Filter), schutz (nur das Nötige), freigabe (nur mit Passwort/Code, je 30 Minuten, Streaming je 3 Stunden), zu (gesperrt).
// Die Vertrauensperson kann die Stufe je Dienst oder Web-App in den Einstellungen ändern (settings.dienstRegeln).

const STUFEN = ['offen', 'schutz', 'freigabe', 'zu'];
const RANG = { offen: 0, zeit: 1, schutz: 1, freigabe: 2, zu: 3 };
const FREIGABE_MIN = 30;
const FILM_MIN = 180; // Streaming: eine Freigabe reicht für einen ganzen Film

const SPOTIFY_JS = `(() => { if (window.__lumenSpotify) return; window.__lumenSpotify = 1;
  // Lieder mit «E» (anstössiger Text) überspringen und in Listen ausblenden
  const E = '[aria-label="Explicit"],[aria-label="Explizit"],[title="Explicit"],[title="Explizit"]';
  const istE = el => !!(el && el.querySelector(E));
  const st = document.createElement('style');
  st.textContent = '[data-testid="tracklist-row"]:has([aria-label="Explicit"]),[data-testid="tracklist-row"]:has([aria-label="Explizit"]),[data-testid="tracklist-row"]:has([title="Explicit"]),[data-testid="tracklist-row"]:has([title="Explizit"]){display:none!important}';
  (document.head || document.documentElement).append(st);
  setInterval(() => {
    const now = document.querySelector('[data-testid="now-playing-widget"]');
    if (istE(now)) { const nx = document.querySelector('[data-testid="control-button-skip-forward"]'); if (nx) nx.click(); }
  }, 1500);
})()`;

// Bluesky: «Entdecken» und fremde Feeds sind auf der Startseite nur ein Reiter ohne eigene Adresse. Das CSS blendet sie aus,
// dieses Skript wechselt einmal auf den Reiter der Leute, denen man folgt (Namen aus den Sprachdateien von Bluesky).
const BLUESKY_JS = `(() => { if (window.__lumenBluesky) return; window.__lumenBluesky = 1;
  const FOLGE = ['Following', 'Folge ich', 'Abonnements', 'Seguito'];
  let n = 0;
  const t = setInterval(() => {
    const el = FOLGE.map(x => document.querySelector('[data-testid="homeScreenFeedTabs-' + x + '"]')).find(Boolean);
    const reiter = el && el.closest('[role="tab"]');
    if (reiter && el.getClientRects().length) { clearInterval(t); reiter.click(); } else if (++n > 600) clearInterval(t);
  }, 500);
})()`;

// Streaming mit Kopierschutz (Regel der Person, 23.12.): Lumen kann nicht in diese Filme hineinsehen, darum nur mit Freigabe.
// Am Mac und unter Windows spielt Lumen sie auch mit Freigabe nicht ab (Electron enthält den Kopierschutz «Widevine» nicht).
// Mediatheken der öffentlichen Sender (SRF, ARD, ZDF, arte …) gehören nicht hierher: Sie sind meist ohne Kopierschutz und werden geprüft.
const KURZ_TEXT = 'Hier kommen endlos neue Kurzvideos, die du nicht ausgesucht hast. Die Seite öffnet sich nur mit Freigabe deiner Vertrauensperson, jeweils für 30 Minuten.';
const STREAM_TEXT = 'Diese Filme sind kopiergeschützt, darum kann Lumen sie nicht prüfen. Der Dienst öffnet sich nur mit Freigabe deiner Vertrauensperson, jeweils für 3 Stunden.';
const AMAZON = ['amazon.com', 'amazon.de', 'amazon.fr', 'amazon.it', 'amazon.co.uk', 'amazon.es', 'amazon.at', 'amazon.ca', 'amazon.com.au', 'amazon.co.jp'];
const STREAMING = [
  ['netflix', 'Netflix', ['netflix.com']],
  ['disneyplus', 'Disney+', ['disneyplus.com']],
  ['primevideo', 'Prime Video', ['primevideo.com', ...AMAZON], /^\/(?:-\/[a-z]{2}\/)?(?:gp\/video|video\/detail|amazon-video|prime-video|instant-video)(?:\/|$)/i], // im Laden von Amazon nur der Filmteil
  ['hbomax', 'HBO Max', ['hbomax.com', 'max.com', 'hbo.com']],
  ['appletv', 'Apple TV', ['tv.apple.com']],
  ['paramountplus', 'Paramount+', ['paramountplus.com']],
  ['sky', 'Sky und WOW', ['sky.ch', 'skygo.sky.de', 'wowtv.de', 'nowtv.com', 'nowtv.it']],
  ['canalplus', 'Canal+', ['canalplus.com', 'canalplus.ch']],
  ['rtlplus', 'RTL+', ['plus.rtl.de', 'rtlplus.de', 'rtlplus.com', 'tvnow.de']],
  ['joyn', 'Joyn', ['joyn.de', 'joyn.ch', 'joyn.at']],
  ['crunchyroll', 'Crunchyroll', ['crunchyroll.com']],
  ['mubi', 'MUBI', ['mubi.com']],
  ['hulu', 'Hulu', ['hulu.com']],
  ['peacock', 'Peacock', ['peacocktv.com']],
  ['discoveryplus', 'discovery+', ['discoveryplus.com']],
  ['rakutentv', 'Rakuten TV', ['rakuten.tv']]
];

// Kurzvideos (Wahl der Person, 24.12.): Reels und Shorts sind offen, je Dienst eine eigene feste Zeit am Tag, der Filter läuft mit.
// Ist die Zeit um (s.kurzUm: Liste der Dienste, gezählt in main.js und Guard.swift), gehen sie bis Mitternacht nur noch mit Freigabe auf, je Dienst.
// Eine Regel für alle drei Dienste, einstellbar durch die Vertrauensperson (dienstRegeln.kurzvideos). Je Dienst:
//   kurz: Adressen der Kurzvideos, kurzName, kurzCss: Vorschauen und Links, sichtbar solange sie offen sind,
//   kurzEingang: der Menüpunkt, der zur Freigabe führt (nur bei «Gesperrt» ausgeblendet)
const KURZ = 'kurzvideos';
const KURZ_ZEITEN = [5, 10, 15, 20, 30, 45, 60]; // Minuten am Tag und je Freigabe, wählbar
// Je Dienst: wo die Zeit in den Einstellungen steht und was voreingestellt ist
const KURZ_JE = { instagram: ['kurzInstagram', 30], facebook: ['kurzFacebook', 15], 'youtube.com': ['kurzYoutube', 15] };
const KURZ_STUFEN = ['zeit', 'offen', 'freigabe', 'zu']; // zeit: offen, bis die Zeit des Tages um ist

const DIENSTE = [
  { id: KURZ, name: 'Reels und Shorts', hosts: [], stufe: 'zeit', text: 'Die Kurzvideos auf Instagram, Facebook und YouTube.',
    warum: 'Am besten begrenzt lassen: Der Filter arbeitet nicht zu 100 Prozent, einzelne heikle Videos können durchrutschen.',
    tipp: 'Tipp: Lieber kurz halten, zum Beispiel 15 Minuten. Bei Kurzvideos kommt immer gleich das nächste, so vergeht schnell mehr Zeit, als man wollte.' },
  { id: 'instagram', name: 'Instagram', hosts: ['instagram.com'], stufe: 'schutz',
    text: 'Nur Nachrichten und Leute, denen du folgst. Entdecken und Suche bleiben zu. Für Reels gilt eine eigene Regel.',
    zu: [/^\/explore(\/|$)/], start: '/?variant=following',
    kurz: [/^\/reels?(\/|$)/, /^\/[^/]+\/reels?(\/|$)/], kurzName: 'Reels',
    kurzCss: 'a[href*="/reel/"],a[href$="/reels/"]:not([href^="/reels"]){display:none!important}', kurzEingang: 'a[href^="/reels"]{display:none!important}',
    css: 'a[href^="/explore"],a[href="#"]:has(svg[aria-label="Search"]),a[href="#"]:has(svg[aria-label="Suche"]),a[href="#"]:has(svg[aria-label="Suchen"]){display:none!important}' },
  { id: 'facebook', name: 'Facebook', hosts: ['facebook.com', 'fb.com'], stufe: 'schutz',
    text: 'Nur Nachrichten, Gruppen und Freunde. Watch und Gaming bleiben zu. Für Reels gilt eine eigene Regel.',
    zu: [/^\/watch(\/|$)/, /^\/gaming(\/|$)/],
    kurz: [/^\/reels?(\/|$)/, /^\/[^/]+\/reels?(\/|$)/], kurzName: 'Reels',
    kurzCss: 'a[href*="/reel"]:not([href*="/reel/?"]){display:none!important}', kurzEingang: 'a[href*="/reel/?"]{display:none!important}',
    css: 'a[href*="facebook.com/watch"],a[href^="/watch"],a[href^="/gaming"],a[href*="facebook.com/gaming"]{display:none!important}' },
  { id: 'x', name: 'X (Twitter)', hosts: ['x.com', 'twitter.com'], stufe: 'schutz',
    text: 'Nur Leute, denen du folgst. Entdecken und Trends bleiben zu. Bilder und Videos erst nach Prüfung.',
    zu: [/^\/explore(\/|$)/, /^\/i\/(trending|explore)/],
    css: 'a[href="/explore"],a[href^="/explore/"]{display:none!important}' },
  { id: 'threads', name: 'Threads', hosts: ['threads.net', 'threads.com'], stufe: 'schutz',
    text: 'Nur Leute, denen du folgst. Die Suche bleibt zu. Bilder und Videos erst nach Prüfung.',
    zu: [/^\/search(\/|$)/], css: 'a[href="/search"]{display:none!important}' },
  { id: 'reddit', name: 'Reddit', hosts: ['reddit.com'], stufe: 'schutz',
    text: 'Nur Foren, denen du folgst. «Beliebt» und «Alle» bleiben zu. Bilder und Videos erst nach Prüfung.',
    zu: [/^\/r\/(popular|all)(\/|$)/, /^\/explore(\/|$)/], css: 'a[href^="/r/popular"],a[href^="/r/all"],a[href^="/explore"]{display:none!important}' },
  { id: 'bluesky', name: 'Bluesky', hosts: ['bsky.app'], stufe: 'schutz',
    text: 'Nur Leute, denen du folgst. Entdecken, Suche und fremde Feeds bleiben zu. Bilder und Videos erst nach Prüfung.',
    zu: [/^\/search(\/|$)/, /^\/feeds(\/|$)/, /^\/topics?(\/|$)/, /^\/hashtag\//, /^\/video-feed(\/|$)/, /^\/profile\/[^/]+\/feed\//],
    css: 'a[href^="/search"],a[href="/feeds"],a[href^="/topic"],a[href^="/hashtag/"],a[href^="/video-feed"],[data-testid="customFeedPage"],[role="tab"]:has([data-testid="homeScreenFeedTabs-Discover"]),[role="tab"]:has([data-testid="homeScreenFeedTabs-Entdecken"]),[role="tab"]:has([data-testid="homeScreenFeedTabs-Découvertes"]),[role="tab"]:has([data-testid="homeScreenFeedTabs-Scopri"]){display:none!important}', js: BLUESKY_JS },
  { id: 'pinterest', name: 'Pinterest', hosts: ['pinterest.com', 'pinterest.ch', 'pinterest.de', 'pinterest.at', 'pinterest.fr', 'pinterest.it', 'pinterest.co.uk', 'pinterest.ie', 'pinterest.es', 'pinterest.pt', 'pinterest.ca', 'pinterest.com.au', 'pinterest.nz', 'pinterest.se', 'pinterest.dk', 'pin.it'], stufe: 'schutz',
    text: '«Entdecken» bleibt zu. Startseite, Merklisten und Suche sind offen. Bilder und Videos erst nach Prüfung.',
    zu: [/^\/ideas(\/|$)/, /^\/today(\/|$)/, /^\/explore(\/|$)/],
    css: 'a[href^="/ideas"],a[href^="/today"],a[href^="/explore"],a[href*="pinterest."][href*="/ideas/"],a[href*="pinterest."][href*="/today/"]{display:none!important}' },
  // Kennung «youtube.com»: So hiess die Regel schon, bevor YouTube hier stand (auch am iPhone der Kinder)
  { id: 'youtube.com', name: 'YouTube', hosts: ['youtube.com'], stufe: 'schutz',
    text: 'Suche, Abos und ganze Videos sind offen. Für Shorts gilt eine eigene Regel.',
    kurz: [/^\/shorts(\/|$)/, /^\/feed\/shorts(\/|$)/, /^\/source\/[^/]+\/shorts/], kurzName: 'Shorts',
    kurzCss: 'ytd-reel-shelf-renderer,ytd-rich-shelf-renderer[is-shorts],ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),grid-shelf-view-model:has(ytm-shorts-lockup-view-model),ytm-shorts-lockup-view-model,ytm-shorts-lockup-view-model-v2,ytm-reel-shelf-renderer,yt-tab-shape[tab-title="Shorts"],ytd-video-renderer:has(a[href^="/shorts/"]){display:none!important}',
    kurzEingang: 'ytd-guide-entry-renderer:has(a[title="Shorts"]),ytd-mini-guide-entry-renderer[aria-label="Shorts"],ytm-pivot-bar-item-renderer:has(.pivot-shorts){display:none!important}' },
  { id: 'spotify', name: 'Spotify', hosts: ['spotify.com'], stufe: 'schutz',
    text: 'Lieder mit «E»-Zeichen (anstössiger Text) werden ausgeblendet und übersprungen.', js: SPOTIFY_JS },
  { id: 'microsoft', name: 'Microsoft 365', stufe: 'offen', text: 'Outlook, Word, Excel und Co. Läuft durch den Lumen-Filter wie Mail. Bing und MSN gehören nicht dazu.',
    hosts: ['microsoft.com', 'live.com', 'office.com', 'office.net', 'office365.com', 'microsoftonline.com', 'cloud.microsoft', 'sharepoint.com', 'onedrive.com', 'microsoft365.com', 'msauth.net', 'msftauth.net', 'live.net', 'outlook.com', 'onenote.com', 'onenote.net', 'skype.com', 'svc.ms', 'officeapps.live.com'] },
  { id: 'tiktok', name: 'TikTok', hosts: ['tiktok.com'], stufe: 'freigabe',
    text: 'TikTok zeigt endlos neue Videos, die du nicht ausgesucht hast. Es öffnet sich nur mit Freigabe deiner Vertrauensperson, jeweils für 30 Minuten.' },
  { id: 'snapchat', name: 'Snapchat', hosts: ['snapchat.com'], stufe: 'freigabe',
    text: 'Snapchat öffnet sich nur mit Freigabe deiner Vertrauensperson, jeweils für 30 Minuten.' },
  ...[['likee', 'Likee', ['likee.video', 'likee.com']], ['triller', 'Triller', ['triller.co']], ['kwai', 'Kwai', ['kwai.com', 'kuaishou.com']], ['douyin', 'Douyin', ['douyin.com']]]
    .map(([id, name, hosts]) => ({ id, name, hosts, stufe: 'freigabe', text: KURZ_TEXT })),
  ...STREAMING.map(([id, name, hosts, pfad]) => ({ id, name, hosts, pfad, stufe: 'freigabe', streaming: true, minuten: FILM_MIN, text: STREAM_TEXT }))
];

// Gängige Web-Apps zum Hinzufügen (für dich unter «Alle Werkzeuge», für die Vertrauensperson in den Einstellungen)
const MSICON = n => `https://res.cdn.office.net/files/fabric-cdn-prod_20230815.002/assets/brand-icons/product/png/${n}_48x1.png`;
const BELIEBT = [
  { k: 'instagram', name: 'Instagram', url: 'https://www.instagram.com/' },
  { k: 'facebook', name: 'Facebook', url: 'https://www.facebook.com/' },
  { k: 'fbmessenger', name: 'Messenger', url: 'https://www.messenger.com/' },
  { k: 'x', name: 'X', url: 'https://x.com/home' },
  { k: 'threads', name: 'Threads', url: 'https://www.threads.net/' },
  { k: 'reddit', name: 'Reddit', url: 'https://www.reddit.com/' },
  { k: 'pinterest', name: 'Pinterest', url: 'https://www.pinterest.com/' },
  { k: 'bluesky', name: 'Bluesky', url: 'https://bsky.app/' },
  { k: 'discord', name: 'Discord', url: 'https://discord.com/channels/@me' },
  { k: 'linkedin', name: 'LinkedIn', url: 'https://www.linkedin.com/feed/' },
  { k: 'spotify', name: 'Spotify', url: 'https://open.spotify.com/' },
  { k: 'tiktok', name: 'TikTok', url: 'https://www.tiktok.com/' },
  { k: 'snapchat', name: 'Snapchat', url: 'https://www.snapchat.com/web' },
  // YouTube: feste Symboladresse, weil youtube.com in Europa zuerst auf die Cookie-Seite (consent.youtube.com) umleitet (21.12.)
  { k: 'youtube', name: 'YouTube', url: 'https://www.youtube.com/', icons: ['https://www.gstatic.com/youtube/img/branding/favicon/favicon_144x144.png'] },
  { k: 'notion', name: 'Notion', url: 'https://www.notion.so/' },
  { k: 'gkalender', name: 'Google Kalender', url: 'https://calendar.google.com/' },
  { k: 'gdrive', name: 'Google Drive', url: 'https://drive.google.com/' },
  { k: 'gchat', name: 'Google Chat', url: 'https://chat.google.com/' },
  { k: 'duolingo', name: 'Duolingo', url: 'https://www.duolingo.com/learn' },
  { k: 'outlook', name: 'Outlook', url: 'https://outlook.office.com/mail/', gruppe: 'Microsoft 365', icons: [MSICON('outlook')] },
  { k: 'word', name: 'Word', url: 'https://www.office.com/launch/word', gruppe: 'Microsoft 365', icons: [MSICON('word')] },
  { k: 'excel', name: 'Excel', url: 'https://www.office.com/launch/excel', gruppe: 'Microsoft 365', icons: [MSICON('excel')] },
  { k: 'powerpoint', name: 'PowerPoint', url: 'https://www.office.com/launch/powerpoint', gruppe: 'Microsoft 365', icons: [MSICON('powerpoint')] },
  { k: 'onedrive', name: 'OneDrive', url: 'https://onedrive.live.com/', gruppe: 'Microsoft 365', icons: [MSICON('onedrive')] },
  { k: 'onenote', name: 'OneNote', url: 'https://www.office.com/launch/onenote', gruppe: 'Microsoft 365', icons: [MSICON('onenote')] },
  { k: 'teams', name: 'Teams', url: 'https://teams.microsoft.com/', gruppe: 'Microsoft 365', icons: [MSICON('teams')], kamera: true },
  { k: 'todo', name: 'To Do', url: 'https://to-do.office.com/tasks/', gruppe: 'Microsoft 365', icons: [MSICON('todo')] }
];
const ZWEITE = new Set(['co', 'com', 'org', 'net', 'ac', 'gov', 'edu']);
// Hauptdomain (instagram.com, bbc.co.uk): gilt mit allen Unterseiten als «dieselbe Seite»
function basis(host) {
  const l = String(host || '').toLowerCase().replace(/^www\./, '').replace(/\.$/, '').split('.');
  if (l.length <= 2) return l.join('.');
  const n = ZWEITE.has(l[l.length - 2]) && l[l.length - 1].length === 2 ? 3 : 2;
  return l.slice(-n).join('.');
}
const hostVon = url => { try { return new URL(url).hostname.toLowerCase(); } catch { return ''; } };
const passt = (host, h) => host === h || host.endsWith('.' + h);
// Nur nach Adresse des Servers: Dienste, die bloss ein Teil einer Seite sind (Prime Video bei Amazon), findet dienstVon
// Hilfeseiten der Film-Dienste zeigen keine Filme: offen, damit die Anleitung «Filme und Serien» des Begleiters dorthin führen kann
const HILFESEITEN = ['help.netflix.com', 'help.disneyplus.com'];
function finde(host) { host = String(host || '').toLowerCase(); if (HILFESEITEN.includes(host)) return null; return DIENSTE.find(d => d.hosts.some(h => passt(host, h) && !(d.pfad && AMAZON.includes(h)))) || null; }
function dienstVon(url) {
  const h = hostVon(url); if (!h) return null;
  let p = '/'; try { p = new URL(url).pathname; } catch {}
  if (h === 'www.primevideo.com' && p === '/help') return null; // Hilfeseite, siehe HILFESEITEN
  const d = finde(h); if (d) return d;
  return DIENSTE.find(x => x.pfad && x.pfad.test(p) && x.hosts.some(z => passt(h, z))) || null;
}

// Schlüssel für die Regel: Dienst-Kennung oder Hauptdomain
function schluessel(url) { const h = hostVon(url); if (!h) return null; const d = dienstVon(url); return d ? d.id : basis(h); }
function stufe(url, s) {
  const h = hostVon(url); if (!h) return 'offen';
  const d = dienstVon(url), k = d ? d.id : basis(h);
  const r = s && s.dienstRegeln && s.dienstRegeln[k];
  if (STUFEN.includes(r)) return r === 'schutz' && !d ? 'offen' : r;
  // Film-Dienst, den die Vertrauensperson schon früher unter «Immer erlaubt» eingetragen hat: bleibt offen
  if (d && d.streaming && ((s && s.allowlist) || []).some(a => passt(h.replace(/^www\./, ''), a))) return 'offen';
  return d ? d.stufe : 'offen';
}
const pfadVon = url => { try { return new URL(url).pathname; } catch { return '/'; } };
// Reels oder Shorts? Gibt den Dienst zurück
function kurzVon(url) { const d = finde(hostVon(url)); return d && d.kurz && d.kurz.some(re => re.test(pfadVon(url))) ? d : null; }
const kurzWahl = s => { const r = s && s.dienstRegeln && s.dienstRegeln[KURZ]; return KURZ_STUFEN.includes(r) ? r : 'zeit'; };
// Was gerade gilt: «auf Zeit» heisst offen, bis die Zeit um ist, danach nur mit Freigabe
const kurzRegel = (s, id) => { const r = kurzWahl(s); return r !== 'zeit' ? r : istUm(s, id) ? 'freigabe' : 'offen'; };
const istUm = (s, id) => ((s && s.kurzUm) || []).includes(id);
// Läuft auf dieser Seite gerade die Zeit des Tages?
const kurzZaehlt = (url, s) => { const d = kurzWahl(s) === 'zeit' && stufe(url, s) === 'schutz' && kurzVon(url); return d && !istUm(s, d.id) ? d.id : null; }; // Kennung des Dienstes
// Stand des Tages { tag, sek: { instagram: 60, … } }: neuer Tag, neue Zeit. Eine zurückgestellte Uhr gibt keine neue.
function kurzStand(stand, tag) {
  const da = !!stand && /^\d{4}-\d\d-\d\d$/.test(stand.tag) && stand.tag >= tag, alt = (da && stand.sek) || {};
  return { tag: da ? stand.tag : tag, sek: Object.fromEntries(Object.keys(KURZ_JE).map(id => [id, Math.max(0, +alt[id] || 0)])) };
}
const kurzVorbei = (stand, tag, s) => { const { sek } = kurzStand(stand, tag); return kurzWahl(s) === 'zeit' ? Object.keys(KURZ_JE).filter(id => sek[id] >= kurzMinuten(s, id) * 60) : []; };
// Gesperrter Teil eines Dienstes mit Schutzregeln (z. B. Instagram «Entdecken»)? Gesperrte Kurzvideos sind es auch, wenn der Dienst selbst offen ist.
function teilZu(url, s) {
  if (kurzWahl(s) === 'zu' && kurzVon(url)) return true;
  if (stufe(url, s) !== 'schutz') return false;
  const d = finde(hostVon(url)); if (!d || !d.zu) return false;
  return d.zu.some(re => re.test(pfadVon(url)));
}
// Braucht diese Adresse eine Freigabe? Gibt den Schlüssel zurück, unter dem sie gilt: der ganze Dienst oder nur seine Kurzvideos, sonst null.
// Eine Freigabe für Shorts öffnet darum nie mehr als Shorts.
function freigabeFuer(url, s) {
  const st = stufe(url, s);
  if (st === 'freigabe') return schluessel(url);
  const d = st === 'schutz' && kurzVon(url);
  return d && kurzRegel(s, d.id) === 'freigabe' ? KURZ + ':' + d.id : null;
}
// frei: Funktion (Schlüssel → gilt gerade eine Freigabe?) oder Liste der geltenden Schlüssel (iPhone)
const gilt = (frei, k) => typeof frei === 'function' ? frei(k) : (frei || []).includes(k);
// Was sieht man von den Kurzvideos eines Dienstes? 'zu' (nichts), 'eingang' (nur den Menüpunkt) oder 'frei'
function kurzSicht(url, s, frei) {
  const d = finde(hostVon(url)); if (!d || !d.kurz) return 'zu';
  const r = kurzRegel(s, d.id); if (r !== 'freigabe') return r === 'zu' ? 'zu' : 'frei';
  return gilt(frei, KURZ + ':' + d.id) ? 'frei' : 'eingang';
}
// Seitenstil des Dienstes, solange die Schutzregeln gelten
function stil(url, s, frei) {
  if (stufe(url, s) !== 'schutz') return '';
  const d = finde(hostVon(url)); if (!d) return '';
  const k = d.kurz ? kurzSicht(url, s, frei) : 'frei';
  return (d.css || '') + (k === 'frei' ? '' : d.kurzCss) + (k === 'zu' ? d.kurzEingang : '');
}
// Startseite eines Dienstes umleiten (Instagram: nur Gefolgte)
function startZiel(url, s) {
  if (stufe(url, s) !== 'schutz') return null;
  const d = finde(hostVon(url)); if (!d || !d.start) return null;
  try { const u = new URL(url); if (u.pathname === '/' && !u.search) return u.origin + d.start; } catch {}
  return null;
}
function name(url) { const h = hostVon(url); const d = dienstVon(url); if (d) return d.name; const b = basis(h).split('.')[0]; return b ? b[0].toUpperCase() + b.slice(1) : ''; }
function regelText(url, s) {
  if (kurzVon(url)) { // Sperrseite für Reels und Shorts
    if (kurzWahl(s) === 'zu') return 'Reels und Shorts sind in Lumen gesperrt. Das kann nur deine Vertrauensperson ändern.';
    if (kurzWahl(s) === 'zeit' && istUm(s, kurzVon(url).id)) return 'Deine Zeit hier ist für heute um. Morgen geht es wieder. Mehr Zeit gibt es heute nur mit Freigabe deiner Vertrauensperson.';
    if (freigabeFuer(url, s)) return 'Hier kommen endlos neue Videos, die du nicht ausgesucht hast. Lumen prüft sie, erkennt aber nicht jedes heikle Video. Darum öffnen sie sich nur mit Freigabe deiner Vertrauensperson und nur für kurze Zeit.';
  }
  const st = stufe(url, s), d = dienstVon(url), n = name(url);
  if (st === 'zu') return `${n} ist in Lumen gesperrt. Das kann nur deine Vertrauensperson ändern.`;
  if (st === 'freigabe') return d && d.stufe === 'freigabe' ? d.text : `${n} öffnet sich nur mit Freigabe deiner Vertrauensperson, jeweils für 30 Minuten.`;
  if (st === 'schutz' && d) return d.text + ' Jedes Bild läuft durch den Lumen-Filter.';
  return 'Läuft durch den Lumen-Filter wie im Browser.';
}
// So lange gilt eine Freigabe
const kurzMinuten = (s, id) => { const [k, std] = KURZ_JE[id], n = +(s && s[k]); return KURZ_ZEITEN.includes(n) ? n : std; };
const kurzLaenger = (a, b) => Object.keys(KURZ_JE).some(id => kurzMinuten(b, id) > kurzMinuten(a, id));
const minuten = (url, s) => { if (String(freigabeFuer(url, s)).startsWith(KURZ)) return kurzMinuten(s, kurzVon(url).id); const d = dienstVon(url); return (d && d.minuten) || FREIGABE_MIN; };
// Film-Dienst mit Kopierschutz? Ist er freigegeben, darf ein geschütztes Video laufen, obwohl Lumen es nicht prüfen kann.
const streaming = url => { const d = dienstVon(url); return !!(d && d.streaming); };
// Liste für die Einstellungen der Vertrauensperson
const liste = () => DIENSTE.map(d => ({ id: d.id, name: d.name, host: d.hosts[0] || '', stufe: d.stufe, text: d.text, warum: d.warum || '', tipp: d.tipp || '', schutz: d.stufe === 'schutz', minuten: d.minuten || FREIGABE_MIN }));
function lockerer(a, b) { // wurde irgendeine Regel gelockert? (für den Wochenbericht)
  const ra = (a && a.dienstRegeln) || {}, rb = (b && b.dienstRegeln) || {};
  const std = k => { const d = DIENSTE.find(x => x.id === k); return d ? d.stufe : 'offen'; };
  return [...new Set([...Object.keys(ra), ...Object.keys(rb)])].some(k => RANG[rb[k] || std(k)] < RANG[ra[k] || std(k)]);
}
function regelnSaeubern(r) {
  const out = {};
  for (const [k, v] of Object.entries(r || {})) {
    if (!/^[a-z0-9.-]{2,80}$/.test(k) || !(k === KURZ ? KURZ_STUFEN : STUFEN).includes(v)) continue;
    const d = DIENSTE.find(x => x.id === k);
    if (d ? v !== d.stufe : v !== 'offen') out[k] = v; // nur Abweichungen speichern
  }
  return out;
}

// Säule Verzicht: Was jemand für sich selbst weglässt («Dein Haus»), steht im Tagebuch, nicht bei den Regeln der Vertrauensperson.
// Wieder öffnen gilt erst am nächsten Morgen, damit nicht der schwache Moment entscheidet. In den ersten zehn Minuten geht es sofort.
const VERZICHT = ['instagram', 'tiktok', 'snapchat'];
function verzichtet(url, v, jetzt) { const d = dienstVon(url), x = d && (v || {})[d.id]; return !!x && !(x.bis && jetzt >= x.bis); }
function verzichtSetzen(v, id, an, jetzt) {
  const out = {}; for (const k of VERZICHT) { const x = (v || {})[k]; if (x && typeof x === 'object' && !(x.bis && jetzt >= x.bis)) out[k] = { seit: +x.seit || jetzt, ...(x.bis ? { bis: +x.bis } : {}) }; }
  if (!VERZICHT.includes(id)) return out;
  if (an) out[id] = { seit: out[id] ? out[id].seit : jetzt };
  else if (out[id]) { const m = new Date(jetzt); m.setDate(m.getDate() + 1); m.setHours(5, 0, 0, 0); if (jetzt - out[id].seit < 600000) delete out[id]; else if (!out[id].bis || out[id].bis > m.getTime()) out[id].bis = m.getTime(); }
  return out;
}

// Nach einem Fall: eine App für eine feste Zeit weglassen. Wer sie schon ohne Ende oder länger weglässt, bei dem bleibt es so.
function verzichtTage(v, id, tage, jetzt) {
  const out = verzichtSetzen(v, '', false, jetzt); if (!VERZICHT.includes(id)) return out;
  const m = new Date(jetzt); m.setDate(m.getDate() + tage); m.setHours(5, 0, 0, 0); const x = out[id];
  if (!x || (x.bis && x.bis < m.getTime())) out[id] = { seit: x ? x.seit : jetzt, bis: m.getTime() };
  return out;
}
module.exports = { KURZ, KURZ_JE, KURZ_ZEITEN, kurzLaenger, kurzWahl, kurzZaehlt, kurzStand, kurzVorbei, kurzMinuten, VERZICHT, verzichtet, verzichtSetzen, verzichtTage, BELIEBT, DIENSTE, STUFEN, FREIGABE_MIN, minuten, streaming, basis, finde, schluessel, stufe, teilZu, freigabeFuer, kurzVon, kurzSicht, stil, startZiel, name, regelText, liste, lockerer, regelnSaeubern, passt };
