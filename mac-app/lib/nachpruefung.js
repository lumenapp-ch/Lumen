// Nachprüfung verdächtiger Adressen (26.12.): Statt eine Seite nur wegen ihres Namens zu sperren, liest Lumen den Text der Seite und der
// Startseite und entscheidet nach dem Inhalt. Auf geht sie nur mit einem klaren Beleg, dass sie harmlos ist; im Zweifel bleibt sie zu.
// Danach gelten für die Seite dieselben Prüfungen wie überall (Text, Bilder, Videos). Alles auf dem Gerät, keine fremden Dienste.
// Läuft auch am iPhone in JavaScriptCore (NachPruefung.swift): nur reines JavaScript, kein Node.
const { seitenUrteil, scoreText, hartArten, seitenWert } = require('./textfilter');

const ZEICHEN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: '\u00df', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', ograve: 'ò', ugrave: 'ù', igrave: 'ì', icirc: 'î', ucirc: 'û' };
const klartext = t => t.replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]{2,8}));?/gi, (g, d, h, n) => {
  if (n) return ZEICHEN[n] || g;
  const c = d ? parseInt(d, 10) : parseInt(h, 16); return c > 31 && c < 0x110000 ? String.fromCodePoint(c) : ' ';
});
// Titel, Beschreibung und sichtbarer Text einer Seite, ohne sie auszuführen
function lesen(html) {
  const roh = String(html || '').slice(0, 1500000);
  const metas = [...roh.matchAll(/<meta\b[^>]{0,2000}>/gi)].map(m => m[0]);
  const inhalt = m => (/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(m) || []).slice(1).find(Boolean) || '';
  const erwachsen = metas.some(m => /(?:name|http-equiv|property)\s*=\s*["']?(?:rating|pics-label)\b/i.test(m) && /rta-5042|adult|mature|restricted|18\+|nsfw/i.test(inhalt(m)));
  const beschreibung = metas.filter(m => /(?:name|property)\s*=\s*["']?(?:description|og:description|keywords)\b/i.test(m)).map(inhalt).join(' ');
  const titel = (/<title\b[^>]*>([^<]*)/i.exec(roh) || [])[1] || '';
  const text = klartext(roh.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|template|svg|head)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<img\b[^>]*?\balt\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi, ' $1$2 ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  return { titel: klartext(titel).trim(), beschreibung: klartext(beschreibung), text, erwachsen };
}

// Einlasskontrolle («Bist du über 18?») heisst: Die Seite hält sich selbst nicht für harmlos
const AB_18 = /(?:(?:over|at least|older than|under|below) (?:the age of )?(?:18|21|eighteen)\b|18 (?:years|or older|\+)|\b18\s?\+|\+\s?18\b|(?:über|ab|unter|mindestens) 18\b|volljährig|minderjährig(?:en)? (?:ist|sind)|adults only|adult (?:content|material|website|entertainment)|nur für erwachsene|(?:réservé|interdit) aux (?:adultes|mineurs)|(?:plus|moins) de 18 ans|\bmajeure?s?\b.{0,30}18|contenu (?:pour )?adulte|maggiorenn[ei]|vietato ai minori|(?:più|meno) di 18 anni|contenut[io] per adulti)/i;
// Dienste, die gesperrte Seiten durchreichen, reden vom Umgehen
const UMGEHEN = /(?:web|free|online|https?|socks\d?|kostenlose[rn]?|gratuit|residential|anonymous)[- ]prox(?:y|ies)|prox(?:y|ies)[- ](?:server|site|list|servers|sites)|unblock(?:ed|er|ing)? (?:\p{L}+ ){0,2}(?:sites?|websites?|games?|videos?|youtube|movies)|bypass (?:\p{L}+ ){0,2}(?:filter|firewall|restriction|censorship|block)|geo-?(?:block|restrict)|anonym(?:ous)? (?:surf|brows)|(?:sites?|websites?|seiten) (?:entsperren|débloquer|sbloccare)|débloquer (?:\p{L}+ ){0,2}sites?|sbloccare (?:\p{L}+ ){0,2}siti|hide (?:your|my) ip|\bvpn\b/iu;

const WERT_MAX = -1.2, WOERTER_MIN = 80;
// true = Der Inhalt belegt, dass die Seite harmlos ist
function harmlos(html, url) {
  const s = lesen(html);
  let host = '', pfad = '';
  // Ohne «new URL»: das gibt es in JavaScriptCore am iPhone nicht
  const u = /^https?:\/\/(?:[^/?#@]*@)?([^/?#:]+)[^/?#]*([^?#]*)/i.exec(url || '');
  if (u) { host = u[1].toLowerCase().replace(/^www\./, ''); pfad = u[2]; try { pfad = decodeURIComponent(pfad); } catch { /* bleibt, wie sie ist */ } pfad = pfad.replace(/[-_/.]+/g, ' '); }
  // Der eigene Name der Seite ist kein Beleg gegen sie
  const eigen = host.split('.').filter(t => t.length > 4);
  const ohneNamen = t => eigen.reduce((x, n) => x.split(new RegExp(n.split('').map(c => c.replace(/[^\p{L}\d]/u, '[-\\s]?')).join('\\s?'), 'iu')).join(' '), t);
  const kopf = ohneNamen([s.titel, s.beschreibung, pfad].join(' \n ')), text = ohneNamen(s.text);
  const woerter = text.split(/\s+/).length;
  if (s.erwachsen || woerter < WOERTER_MIN || AB_18.test(kopf + ' ' + text) || UMGEHEN.test(kopf + ' ' + text)) return false;
  const alles = kopf + ' ' + text, h = scoreText(kopf), b = scoreText(text);
  if (hartArten(alles) > 0 || h.ex > 0 || b.ex > 1 + woerter / 1000 || seitenUrteil(kopf, text, '', true) === true) return false;
  const wert = seitenWert(alles, { harteArten: 0, eindeutig: b.ex, imTitel: 0, verschiedene: b.ex + b.sex, woerter });
  return wert !== null && wert < WERT_MAX;
}

// Welche Seiten zu lesen sind: die gewünschte und die Startseite. Eine einzelne harmlose Unterseite (AGB, ein Artikel) sagt noch nichts über die Website.
const seiten = url => { const m = /^(https?:\/\/[^/?#]+)([^#]*)/i.exec(url || ''); return !m ? [] : /^\/?$/.test(m[2]) ? [m[1] + '/'] : [m[1] + m[2], m[1] + '/']; };

module.exports = { harmlos, lesen, seiten };
