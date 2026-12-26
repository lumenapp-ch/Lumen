// Adressfilter: Sperrlisten, Stichwörter, eigene Listen und SafeSearch – alles lokal.
const fs = require('fs');
const path = require('path');

// Ausnahmen: jeuxvideo.com (Videospiele), mixxx.org (DJ-Programm), sporny.org, bdsmovement.net
const KEYWORDS = /((?<!s)porn|hentai|(?<!mi)xxx|nsfw|(?<!jeu|matchbo|dropbo|linu|netfli)xvideo|xhamster|redtube|youporn|camgirl|livejasmin|chaturbate|stripchat|bongacams|erotik|erotic|fetish|bdsm(?!ovement)|onlyfans|fansly|seitensprung|sexkontakt|sexdate|swinger|escort)/i;

// Adressen von Hilfeangeboten enthalten oft «porn», meinen aber das Gegenteil (pornofrei.ch, stoppornography.org, freivonporn.de).
// Bekannte Pornoseiten bleiben trotzdem gesperrt, weil die Sperrlisten danach noch geprüft werden.
const HILFE_ADRESSE = /^(porno?-?frei|freivonporn|frei-von-porn|i?stop-?porn(?:ography)?|quit-?porn|nofap|pornosucht(?:-?hilfe)?|pornografiesucht|sexsucht(?:-?hilfe)?|porn-?addiction-?help|pornrecovery|gegen-?porno|porno?-?ausstieg|ohne-?porno|porn-?blocker)$/i;
const hilfeAdresse = host => HILFE_ADRESSE.test(host.split('.').slice(-2)[0] || '');
// Hilfe gegen Pornografie, ein Möbelhaus, zwei Ferienorte: Der Name enthält nur zufällig ein Stichwort
const HARMLOSE_HOSTS = ['yourbrainonporn.com', 'thepornconversation.org', 'antipornography.org', 'strongerthanporn.com', 'theporneffect.com', 'xxxlutz.ch', 'xxxlutz.de', 'xxxlutz.at', 'xxxlgroup.com', 'xxxlshop.de',
  'pornic.fr', 'ville-pornic.fr', 'pornic-tourisme.com', 'pornichet.fr', 'mairie-pornichet.fr', 'meldpunt-kinderporno.nl', 'beautynotporn.com', 'nsfwfilter.com', 'revengepornhelpline.org.uk', 'executivedriveescorts.com'];
const stichwort = host => KEYWORDS.test(host.replace(/escort(?:ed|ing)/g, '')) && !hilfeAdresse(host) && !inList(host, HARMLOSE_HOSTS);
// Einheitliche Schreibweise des Namens: klein, ohne «www.» und ohne Punkt am Schluss
const sauberHost = h => String(h || '').toLowerCase().replace(/\.+$/, '').replace(/^www\./, '');
// Adresse in einheitlicher Schreibweise, oder null, wenn sie es schon ist
function einheitlich(urlStr) {
  const m = /^(https?:\/\/(?:[^@\/?#]*@)?)([^:\/?#]*[^:\/?#.])\.+((?::\d+)?(?:[\/?#].*)?)$/is.exec(String(urlStr || ''));
  return m ? m[1] + m[2] + m[3] : null;
}

// KI-Dienste, die Menschen ausziehen, und erotische KI-Chats (23.12.): Fast täglich kommen neue Adressen dazu, die Namen gleichen sich.
// Darum zählt zusätzlich zur Sperrliste das Muster im Namen. Hilfe dagegen (stop-nudify …) bleibt offen.
const KI_NAME = /(?:^|[.-])(?:(?:ai|ki|deep|my|best|free|the|just|try)-?)*undress(?!ed|-?code|es)|undress(?:er)?-?(?:ai|app|bot|her|girl)|nudif(?:y|ie|ai)|cloth(?:es)?-?off(?![a-z]*(?:ice|er))|(?:remove|erase)-?cloth(?:es|ing)|cloth(?:es|ing)?-?remover|deep-?nude|nudes?-?ai(?![a-z])|(?:^|[.-])ai-?nude|(?:ai|ki|ia|virtual|nsfw)-?girl-?friend|girl-?friends?-?(?:ai|gpt)(?![a-z])|gpt-?girl-?friend|(?:^|[.-])ai-?(?:gf|bf)(?![a-z])|(?:^|[.-])(?:best|free|my|the|all)?-?ai-?sex|(?<!es|middle|sus|wes)sex-?(?:ai|bots?)(?=$|[.-])|sexting-?(?:ai|bot|chat)|ai-?sexting|(?<![a-z])ai-?waifu|waifu-?(?:ai|chat)|spicy-?(?:chat|ai)|deshabill\w*-?ia|spoglia\w*-?(?:ai|ia)|desnud\w*-?ia|auszieh-?(?:ki|ai|app)|(?:ki|ai)-?auszieh/i;
const KI_GEGEN = /(?:stop|anti|gegen|against|ban|report|end|block|no|contre|contro)-?(?:ai-?|the-?)?(?:nudif|undress|deep-?nude|clothoff)/i;
const kiName = t => KI_NAME.test(t) && !KI_GEGEN.test(t);
// Virtuelle Partner und Rollenspiel-Chats, auch ohne klar erotischen Zweck. Freigeben kann sie die Vertrauensperson wie jede andere Seite.
const KI_PARTNER = ['character.ai', 'c.ai', 'replika.com', 'replika.ai', 'nomi.ai', 'kindroid.ai', 'polybuzz.ai', 'talkie-ai.com', 'linky.ai', 'hiwaifu.com', 'paradot.ai', 'chai-research.com',
  'botify.ai', 'dippy.ai', 'rochat.ai', 'romanticai.com', 'evaapp.ai', 'loveydovey.ai', 'babechat.ai', 'kalon.ai', 'lovelab.ai', 'figgs.ai', 'moescape.ai', 'lunatalk.ai', 'caichat.ai', 'aicupid.org', 'pephop.ai', 'mydreamcompanion.com', 'aniroleplay.com'];
// Grosse Plattformen bleiben offen; zu ist nur die einzelne App, der Bot oder das Forum, das so heisst.
const KI_PLATTFORM = [[/^(?:t\.me|telegram\.me)$/, /^\/(?:s\/)?([^/]+)/], [/^(?:apps|itunes)\.apple\.com$/, /\/app\/([^/]+)/], [/^(?:old\.|new\.)?reddit\.com$/, /^\/r\/([^/]+)/],
  [/^(?:chatgpt\.com|chat\.openai\.com)$/, /^\/g\/([^/]+)/], [/^poe\.com$/, /^\/([^/]+)/], [/^(?:github\.com|huggingface\.co)$/, /^\/((?:spaces\/)?[^/]+(?:\/[^/]+)?)/], [/^discord\.(?:gg|com)$/, /^\/(?:invite\/)?([^/]+)/]];
function kiAdresse(url) {
  let u = url; if (typeof url === 'string') try { u = new URL(url); } catch { return false; }
  const host = sauberHost(u.hostname);
  if (inList(host, KI_PARTNER) || kiName(host.split('.').slice(0, -1).join('.'))) return true;
  if (host === 'play.google.com') return kiName(String(u.searchParams.get('id') || '').replace(/_/g, '-'));
  for (const [h, re] of KI_PLATTFORM) if (h.test(host)) {
    const m = re.exec(u.pathname); if (!m) return false;
    let n = m[1]; try { n = decodeURIComponent(n); } catch {}
    return kiName(n.replace(/[_/ ]/g, '-'));
  }
  return false;
}
let base = null, extended = null;
function loadList(file) {
  return new Set(fs.readFileSync(file, 'utf8').split('\n').map(s => s.trim()).filter(Boolean));
}
function lists(dataDir, wantExtended) {
  if (!base) base = loadList(path.join(dataDir, 'domains.txt'));
  if (wantExtended && !extended) extended = loadList(path.join(dataDir, 'domains_extended.txt'));
  return wantExtended ? [base, extended] : [base];
}

function inSet(host, set) {
  const parts = host.split('.');
  for (let i = 0; i < parts.length - 1; i++) if (set.has(parts.slice(i).join('.'))) return true;
  return false;
}
function inList(host, arr) { return arr.some(d => host === d || host.endsWith('.' + d)); }

// Web-Proxys und «Seite entsperren»-Dienste: zeigen beliebige Seiten unter der eigenen Adresse und umgehen so die Sperrliste
const PROXY_HOSTS = ['croxyproxy.com', 'croxyproxy.rocks', 'croxyproxy.net', 'croxy.network', 'proxysite.com', 'proxysite.cloud', 'proxyium.com', 'proxyorb.com', '4everproxy.com',
  'blockaway.net', 'hidester.com', 'kproxy.com', 'filterbypass.me', 'hidemyass.com', 'hide.me', 'proxfree.com', 'vpnbook.com', 'megaproxy.com', 'genmirror.com', 'sitenable.com',
  'sitenable.co', 'sitenable.info', 'siteget.net', 'zalmos.com', 'unblock-websites.com', 'unblockvideos.com', 'proxy-free.com', 'freeproxy.io', 'plainproxies.com', 'proxypal.net',
  'youtubeunblocked.live', 'whoer.net', 'anonymouse.org', 'hidemy.name', 'hide-my-ip.com', 'proxyscrape.com', 'ninjaweb.xyz', 'steganos.com', 'browserling.com', 'rebrowser.net'];
// Nur der Hauptname der Adresse zählt (z. B. «proxysite» in proxysite.com), nicht Unterdomains wie proxy.duckduckgo.com
const PROXY_WORT = /(proxy|proxies|unblock|bypass)/i;
// Stimmrecht, Umfahrungsstrassen, Herzmedizin, Rugby-Nachrichten (rugbypass.com), Servertechnik (haproxy.org, Firmenzugang von Microsoft)
const PROXY_HARMLOS = /proxy-?(?:voting|vote|statement|click)|bypass-?(?:luzern|emmen)|(?:herz|koronar|coronary|cardiac|gastric|magen|heart)-?bypass|rugbypass|bleachbypass|^(?:ha|envoy|img|map|geomatch|domainsby|msapp|nginx)proxy(?:manager)?$|^proxysql$|^(?:unblockthecity|funblocks|funblocky\p{L}*)$/igu;
function proxyHost(host) { const l = host.split('.'); return inList(host, PROXY_HOSTS) || PROXY_WORT.test((l.length >= 2 ? l[l.length - 2] : '').replace(PROXY_HARMLOS, '')); }

// Seiten, die eine andere Adresse eingebettet zeigen (Archive, Übersetzer, Cache): die eingebettete Adresse wird mitgeprüft
const ARCHIV_TODAY = /^archive\.(ph|today|is|li|md|vn|fo)$/;
function eingebettet(u, host) {
  const p = u.pathname, q = k => u.searchParams.get(k);
  const ab = s => { const m = /(https?:\/\/?[^\s]+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s]*)?)$/i.exec(s || ''); if (!m) return ''; const v = m[1].replace(/^(https?:)\/(?!\/)/i, '$1//'); return /^https?:/i.test(v) ? v : 'https://' + v; };
  if (host === 'web.archive.org' || host === 'wayback.archive.org') { const m = /^\/web\/[^/]*\/(.+)$/.exec(p); return m ? ab(m[1] + u.search) : ab(q('url')); }
  if (host === 'archive.org' && /^\/wayback\//.test(p)) return ab(q('url'));
  if (ARCHIV_TODAY.test(host)) { const m = /^\/(?:newest\/|oldest\/|timegate\/|submit\/|o\/[^/]+\/|\d{8,14}\/)?(.+)$/.exec(p); return m && /[./]/.test(m[1]) ? ab(m[1] + u.search) : ab(q('url')); }
  if (/^translate\.google\.[a-z.]+$/.test(host) && /^\/(translate|website)/.test(p)) return ab(q('u') || q('url'));
  if (host.endsWith('.translate.goog') || host.endsWith('.translated.turbopages.org')) {
    const h = host.replace(/\.(translate\.goog|translated\.turbopages\.org)$/, '').replace(/--/g, '\u0000').replace(/-/g, '.').replace(/\u0000/g, '-');
    return 'https://' + h + p;
  }
  if (host === 'webcache.googleusercontent.com') { const m = /^cache:(?:[^:]+:)?(.+)$/.exec(q('q') || ''); return m ? ab(m[1]) : ''; }
  if (host === '12ft.io' || host === '1ft.io' || host === 'ghostarchive.org' || host === 'removepaywall.com' || host === 'cachedview.nl' || host === 'timetravel.mementoweb.org' || host === 'archive.ph') {
    for (const k of ['url', 'q', 'term', 'u']) if (q(k)) return ab(q(k));
    const m = /^\/(?:proxy\/?|api\/proxy\/|search\/|q\/|list\/[^/]+\/)?(.+)$/.exec(p); return m && /\./.test(m[1]) ? ab(m[1]) : '';
  }
  return '';
}

// Adressen als nackte IP-Nummer (http://66.254.…): umgehen jede Sperrliste. Öffentliche IPs sind gesperrt (Freigabe möglich),
// Heimnetz, Router und das eigene Gerät bleiben offen (21.12.).
function oeffentlicheIp(host) {
  const h = String(host || '').replace(/^\[|\]$/g, '').toLowerCase();
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return !(a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127));
  }
  if (h.includes(':')) {
    if (h === '::1' || h === '::' || /^f[cd]/.test(h) || /^fe[89ab]/.test(h)) return false;
    const m = /^::ffff:(.+)$/.exec(h); // IPv4 in IPv6-Schreibweise
    if (m) { if (m[1].includes('.')) return oeffentlicheIp(m[1]); const t = m[1].split(':').map(x => parseInt(x, 16)); return t.length === 2 ? oeffentlicheIp([t[0] >> 8, t[0] & 255, t[1] >> 8, t[1] & 255].join('.')) : true; }
    return true;
  }
  return false;
}

// Nur ein Verdacht (26.12.): Ein Wort im Namen («dbdsmumbai.org», «houseporn.ca» für Hausfotos) eine nackte IP-Nummer oder ein Eintrag in der erweiterten Liste,
// die auch ganze Blog-Anbieter enthält, beweist noch nichts. Lumen schaut dann zuerst auf der Seite selbst nach (lib/nachpruefung.js).
// Sicher bleiben die Namen bekannter Portale, die Hauptliste, bekannte Web-Proxys und KI-Auszieh-Dienste.
const SICHERER_NAME = /xvideo|xhamster|redtube|youporn|livejasmin|chaturbate|stripchat|bongacams|onlyfans|fansly|camgirl|hentai|sexkontakt|sexdate|seitensprung/i;
const nurVerdacht = host => !SICHERER_NAME.test(host) && !/\.(?:xxx|porn|sex|adult|sexy|cam)$/.test(host) && !inList(host, PROXY_HOSTS);
// Gehören zwei Adressen zur selben Website? (bilder.beispiel.ch und beispiel.ch; bei beispiel.co.uk zählen drei Teile)
const stamm = h => { const t = h.split('.'), n = t.length > 2 && t[t.length - 2].length <= 3 && t[t.length - 1].length === 2 ? 3 : 2; return t.slice(-n).join('.'); };
// Geöffnet ist genau die geprüfte Adresse: «name.bloganbieter.fr» öffnet nicht alle Blogs. Ihre Bilder und Stile dürfen von
// Nachbaradressen derselben Website kommen (s.geprueftTeil), sonst wäre die Seite kaputt; Bilder prüft Lumen wie immer.
const nachgeprueft = (host, s) => !!s.geprueft && s.geprueft.some(g => g === host || (s.geprueftTeil && stamm(g) === stamm(host))) && nurVerdacht(host);
// Name der Seite, wenn sie nur aus Verdacht gesperrt ist, sonst ''. s.geprueft = Seiten, die die Nachprüfung bestanden haben
function verdacht(urlStr, s, dataDir) {
  if (check(urlStr, s, dataDir) !== 'block') return '';
  const host = sauberHost(new URL(urlStr).hostname);
  return check(urlStr, { ...s, geprueft: [...(s.geprueft || []), host] }, dataDir) === 'block' ? '' : host;
}

// Rückgabe: 'allow' | 'block' | { redirect: url }
function check(urlStr, s, dataDir, tiefe = 0) {
  let u;
  try { u = new URL(urlStr); } catch { return 'allow'; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return 'allow';
  const host = sauberHost(u.hostname);
  if (!s.enabled) return 'allow';
  if (inList(host, s.allowlist)) return 'allow';
  if (inList(host, s.blocklist)) return 'block';
  const ok = nachgeprueft(host, s);
  if (s.blockKeywords && !ok && stichwort(host)) return 'block';
  if (s.blockKeywords && kiAdresse(u)) return 'block';
  if (s.blockDomains && !ok && oeffentlicheIp(host)) return 'block';
  if (s.blockDomains && lists(dataDir, s.blockExtended && !ok).some(set => inSet(host, set))) return 'block';
  if (s.blockDomains && !ok && proxyHost(host)) return 'block';
  if (tiefe < 2) { const innen = eingebettet(u, host); if (innen && check(innen, { ...s, safeSearch: false }, dataDir, tiefe + 1) === 'block') return 'block'; }
  if (s.safeSearch) {
    if (ohneJugendschutz(u, host)) return 'block';
    const r = safeSearch(u, host);
    if (r) return { redirect: r };
  }
  return 'allow';
}

function setParam(u, k, v) {
  if (u.searchParams.get(k) === v) return null;
  u.searchParams.set(k, v);
  return u.toString();
}
const sub = (host, d) => host === d || host.endsWith('.' + d);
function safeSearch(u, host) {
  const p = u.pathname, has = k => u.searchParams.has(k);
  if (/^(images\.)?google\.[a-z.]+$/.test(host) && /^\/(search|images|imgres)/.test(p)) return setParam(u, 'safe', 'active');
  if (sub(host, 'bing.com') && /search/.test(p)) return setParam(u, 'adlt', 'strict');
  if (sub(host, 'duckduckgo.com') && has('q')) return setParam(u, 'kp', '1');
  if (sub(host, 'search.yahoo.com') && has('p')) return setParam(u, 'vm', 'r');
  if (host === 'ecosia.org' && has('q')) return setParam(u, 'safesearch', 'strict');
  if (host === 'search.brave.com' && has('q')) return setParam(u, 'safesearch', 'strict');
  if (/^(eu\.)?startpage\.(com|ch|de)$/.test(host) && (has('query') || has('q'))) return setParam(u, 'qadf', 'heavy');
  if (sub(host, 'qwant.com') && has('q')) return setParam(u, 's', '2');
  if (host === 'mojeek.com' && has('q')) return setParam(u, 'safe', '1');
  if (/^yandex\.[a-z.]+$/.test(host) && /^\/search/.test(p)) return setParam(u, 'family', 'yes');
  if (host === 'yep.com' && has('q')) return setParam(u, 'safeSearch', 'strict');
  // SearXNG-Instanzen (viele eigene Adressen): erkennbar an «searx» im Namen
  if (/(^|[.-])searx(ng)?[.-]/.test(host) && /^\/search/.test(p) && has('q')) return setParam(u, 'safesearch', '2');
  return null;
}
// Bilder- und Videosuchen ohne verlässlichen Jugendschutz: ganz gesperrt
function ohneJugendschutz(u, host) {
  return (/^yandex\.[a-z.]+$/.test(host) && /^\/(images|video)/.test(u.pathname))
    || (host === 'kagi.com' && /^\/(images|videos)/.test(u.pathname)) || (/^search\.yahoo\.co\.jp$/.test(host) && /^\/(image|video)/.test(u.pathname)) || /^(image|video|v)\.baidu\.com$/.test(host) || (host === 'baidu.com' && u.searchParams.get('tn') === 'baiduimage');
}

const YT = /(^|\.)(youtube\.com|youtube-nocookie\.com|youtubei\.googleapis\.com|youtube\.googleapis\.com)$/;
function needsYouTubeRestrict(urlStr) {
  try { return YT.test(sauberHost(new URL(urlStr).hostname)); } catch { return false; }
}

// Für das iPhone (JavaScriptCore, DomainFilter.swift): gleiche Regeln mit Text statt URL-Objekt
const hostOhneWww = u => sauberHost(u.hostname);
function sucheSicher(urlStr) { let u; try { u = new URL(urlStr); } catch { return null; } const h = hostOhneWww(u); return ohneJugendschutz(u, h) ? 'block' : safeSearch(u, h); }
function eingebetteteAdresse(urlStr) { let u; try { u = new URL(urlStr); } catch { return ''; } return eingebettet(u, hostOhneWww(u)); }

module.exports = { check, verdacht, nurVerdacht, stamm, needsYouTubeRestrict, eingebettet, proxyHost, sucheSicher, eingebetteteAdresse, oeffentlicheIp, kiAdresse, stichwort, einheitlich };
