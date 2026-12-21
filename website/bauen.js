// Baut die Lumen-Website in einen Zielordner (Standard: _site).
// Aufruf: node website/bauen.js [ziel] [pfad-zu-marked]
// Inhalt: website/src/*.html (Seiten), Datenschutz und Impressum aus DATENSCHUTZ.md / IMPRESSUM.md,
// dazu der Lumen Begleiter (Ordner begleiter/) unter /begleiter/.
const fs = require('fs'), path = require('path');
const W = __dirname, R = path.join(W, '..');
const ZIEL = path.resolve(process.argv[2] || path.join(R, '_site'));
const { marked } = require(process.argv[3] || 'marked');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const kopie = (von, nach) => { fs.mkdirSync(nach, { recursive: true }); for (const f of fs.readdirSync(von)) { const a = path.join(von, f), b = path.join(nach, f); if (fs.statSync(a).isDirectory()) kopie(a, b); else fs.copyFileSync(a, b); } };

// Öffentliche Hauptadresse der Website (Cloudflare Pages; dieselbe Seite liegt auch unter lumenapp-ch.github.io/Lumen/). Mit eigener Domain (z. B. https://lumenapp.ch/) nur diese Zeile ändern:
// Canonical-Links, Sprachverweise, Vorschaubild, Sitemap und robots.txt folgen ihr.
const BASIS = 'https://lumenapp.pages.dev/';
// Bestätigungscode aus der Google Search Console (Methode «HTML-Tag», nur der Wert von content="…"). Leer = kein Tag.
const GOOGLE_BESTAETIGUNG = 'OYx8Rst_upd07Iwu0IsloDFNU4KpWWyW-JwYz_i3rdU';

// Solange BALD gilt, ist die Website nicht öffentlich: nur eine «Bald verfügbar»-Seite, dazu Begleiter, Datenschutz, Impressum.
const BALD = false;

// Sprachen: Deutsch liegt oben, die anderen in Unterordnern (fr/, it/, en/) mit eigenen Seiten in src/<sprache>/.
const SPRACHEN = ['de', 'fr', 'it', 'en'];
const UI = {
  de: { name: 'Deutsch', nav: ['Funktionen', 'Anleitung', 'Hilfe'], download: 'Download', menu: 'Menü', skip: 'Zum Inhalt', hauptmenu: 'Hauptmenü', fuss: 'Fusszeile', sprache: 'Sprache',
    claim: 'Kostenlos, ohne Konto, ohne Werbung.', krise: 'In einer Krise: Die Dargebotene Hand, Telefon 143 · Notfall 144 / 112',
    links: ['Anleitung', 'Hilfe', 'Begleiter', 'Datenschutz', 'Impressum', 'Kontakt', 'Nutzungsbedingungen', 'Rückmeldung'],
    ds: ['Datenschutz', 'Datenschutzerklärung', 'Stand:', 'Datenschutz – Lumen', 'Datenschutzerklärung für Lumen, den Lumen Begleiter und diese Website.', 'Inhalt'],
    nb: ['Nutzungsbedingungen', 'Nutzungsbedingungen', 'Stand:', 'Nutzungsbedingungen – Lumen', 'Nutzungsbedingungen für Lumen, den Lumen Begleiter und diese Website.', 'Inhalt'],
    im: ['Impressum', 'Impressum – Lumen', 'Impressum von Lumen.'],
    locale: 'de_CH', app: 'Kostenloser Browser mit eingebautem Inhaltsfilter, Tagebuch, Glaube und Vertrauensperson. Alles bleibt auf deinem Gerät.' },
  fr: { name: 'Français', nav: ['Fonctions', 'Guide', 'Aide'], download: 'Télécharger', menu: 'Menu', skip: 'Aller au contenu', hauptmenu: 'Menu principal', fuss: 'Pied de page', sprache: 'Langue',
    claim: 'Gratuit, sans compte, sans publicité.', krise: 'En cas de crise : La Main Tendue, téléphone 143 · Urgence 144 / 112',
    links: ['Guide', 'Aide', 'Compagnon', 'Confidentialité', 'Mentions légales', 'Contact', 'Conditions d’utilisation', 'Retour'],
    ds: ['Confidentialité', 'Politique de confidentialité', 'Mise à jour :', 'Confidentialité – Lumen', 'Politique de confidentialité de Lumen, du Lumen Compagnon et de ce site.', 'Sommaire'],
    nb: ['Conditions d’utilisation', 'Conditions d’utilisation', 'Mise à jour :', 'Conditions d’utilisation – Lumen', 'Conditions d’utilisation de Lumen, du Lumen Compagnon et de ce site.', 'Sommaire'],
    im: ['Mentions légales', 'Mentions légales – Lumen', 'Mentions légales de Lumen.'],
    locale: 'fr_CH', app: 'Navigateur gratuit avec filtre de contenu intégré, journal, foi et personne de confiance. Tout reste sur ton appareil.' },
  it: { name: 'Italiano', nav: ['Funzioni', 'Guida', 'Aiuto'], download: 'Download', menu: 'Menu', skip: 'Vai al contenuto', hauptmenu: 'Menu principale', fuss: 'Piè di pagina', sprache: 'Lingua',
    claim: 'Gratis, senza account, senza pubblicità.', krise: 'In caso di crisi: Telefono Amico, telefono 143 · Emergenza 144 / 112',
    links: ['Guida', 'Aiuto', 'Compagno', 'Privacy', 'Note legali', 'Contatto', 'Condizioni d’uso', 'Feedback'],
    ds: ['Privacy', 'Informativa sulla privacy', 'Aggiornata al', 'Privacy – Lumen', 'Informativa sulla privacy di Lumen, del Lumen Compagno e di questo sito.', 'Indice'],
    nb: ['Condizioni d’uso', 'Condizioni d’uso', 'Aggiornate al', 'Condizioni d’uso – Lumen', 'Condizioni d’uso di Lumen, del Lumen Compagno e di questo sito.', 'Indice'],
    im: ['Note legali', 'Note legali – Lumen', 'Note legali di Lumen.'],
    locale: 'it_CH', app: 'Browser gratuito con filtro dei contenuti integrato, diario, fede e persona di fiducia. Tutto resta sul tuo dispositivo.' },
  en: { name: 'English', nav: ['Features', 'Guide', 'Help'], download: 'Download', menu: 'Menu', skip: 'Skip to content', hauptmenu: 'Main menu', fuss: 'Footer', sprache: 'Language',
    claim: 'Free, no account, no ads.', krise: 'In a crisis (Switzerland): Die Dargebotene Hand, phone 143 · Emergency 144 / 112',
    links: ['Guide', 'Help', 'Companion', 'Privacy', 'Legal notice', 'Contact', 'Terms of use', 'Feedback'],
    ds: ['Privacy', 'Privacy policy', 'Last updated:', 'Privacy – Lumen', 'Privacy policy for Lumen, the Lumen Companion and this website.', 'Contents'],
    nb: ['Terms of use', 'Terms of use', 'Last updated:', 'Terms of use – Lumen', 'Terms of use for Lumen, the Lumen Companion and this website.', 'Contents'],
    im: ['Legal notice', 'Legal notice – Lumen', 'Legal notice for Lumen.'],
    locale: 'en_GB', app: 'Free browser with a built-in content filter, journal, faith and a trusted person. Everything stays on your device.' }
};
// Volle Adresse einer Seite (index.html ohne Dateinamen, wie Google sie am liebsten hat)
const url = (sp, f) => BASIS + (sp === 'de' ? '' : sp + '/') + (f === 'index.html' ? '' : f);
// Strukturierte Daten für die Startseite (schema.org): die App und die Website. Keine Bewertungen erfinden.
// Sobald Lumen im App Store ist: operatingSystem um «iOS» ergänzen.
function strukturdaten(l, beschreibung) {
  const herausgeber = { '@type': 'Organization', name: 'Lumen App, Schweiz', email: 'kontakt.lumen@icloud.com', url: BASIS };
  return JSON.stringify([
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Lumen', alternateName: 'Lumen Browser mit Schutz', url: BASIS, inLanguage: SPRACHEN },
    { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Lumen', alternateName: 'Lumen Browser mit Schutz',
      description: UI[l].app || beschreibung, url: url(l, 'index.html'), image: BASIS + 'img/vorschau-' + l + '.jpg',
      applicationCategory: 'BrowserApplication', operatingSystem: 'macOS', inLanguage: SPRACHEN, isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'CHF' }, publisher: herausgeber, author: herausgeber }
  ]).replace(/</g, '\\u003c');
}
// Wörterbuch für Datenschutz und Impressum: Übersetzungen der App (mac-app/i18n) plus Ergänzungen der Website
const WB = {};
for (const l of SPRACHEN.slice(1)) {
  WB[l] = JSON.parse(fs.readFileSync(path.join(R, 'mac-app', 'i18n', l + '.json'), 'utf8'));
  Object.assign(WB[l], JSON.parse(fs.readFileSync(path.join(W, 'i18n', 'rechtliches.json'), 'utf8'))[l]);
}
const ohneLinks = t => t.replace(/<a href="[^"]*">([^<]*)<\/a>/g, '$1');
const mitLinks = t => t.replace(/(^|[\s(>])([\w.+-]+@[\w-]+\.[\w.]+\w)/g, '$1<a href="mailto:$2">$2</a>');
function wort(t, l) {
  if (l === 'de') return t;
  const nr = (t.match(/^(\d+)\.\s*/) || [])[0] || '', k = ohneLinks(t.slice(nr.length)).trim();
  const v = WB[l][k];
  if (typeof v !== 'string') { console.warn(`Ohne Übersetzung (${l}):`, k.slice(0, 80)); return t; }
  return nr + (/<a /.test(t) ? mitLinks(v) : v);
}
const uebersetze = (html, l) => l === 'de' ? html : html.replace(/<(p|li|h1|h2|h3|td|th)>([\s\S]*?)<\/\1>/g, (m, tag, inner) => `<${tag}>${wort(inner.trim(), l)}</${tag}>`);
const MONATE = { fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
const DE_MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const datum = (t, l) => l === 'de' ? t : t.replace(/(\d+)\.\s*([A-Za-zä]+)\s+(\d{4})/, (m, d, mo, y) => { const i = DE_MONATE.indexOf(mo); if (i < 0) return m; return l === 'en' ? `${d} ${MONATE.en[i]} ${y}` : `${d} ${MONATE[l][i]} ${y}`; });

function seite({ titel, beschreibung, seite: id }, inhalt, l = 'de', datei = 'index.html') {
  const u = UI[l], pre = l === 'de' ? '' : '../';
  const zu = (sp, f) => `${pre}${sp === 'de' ? '' : sp + '/'}${f}`;
  if (pre) inhalt = inhalt.replace(/(src|href|poster)="(img|begleiter)\//g, `$1="${pre}$2/`);
  const NAV = [['index.html#funktionen', u.nav[0], 'start'], ['anleitung.html', u.nav[1], 'anleitung'], ['hilfe.html', u.nav[2], 'hilfe']];
  const nav = NAV.map(([h, t, s]) => `<a href="${h}"${s === id && s !== 'start' ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  const wahl = SPRACHEN.map(sp => `<a href="${zu(sp, datei)}" hreflang="${sp}" lang="${sp}" title="${UI[sp].name}"${sp === l ? ' aria-current="true"' : ''}>${sp.toUpperCase()}</a>`).join('');
  const alt = SPRACHEN.map(sp => `<link rel="alternate" hreflang="${sp}" href="${url(sp, datei)}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${url('de', datei)}">`;
  return `<!DOCTYPE html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titel)}</title>
<meta name="description" content="${esc(beschreibung)}">
<meta name="theme-color" content="#fbf4e8">
<link rel="canonical" href="${url(l, datei)}">
${GOOGLE_BESTAETIGUNG && l === 'de' && datei === 'index.html' ? `<meta name="google-site-verification" content="${esc(GOOGLE_BESTAETIGUNG)}">\n` : ''}<meta property="og:type" content="website">
<meta property="og:site_name" content="Lumen">
<meta property="og:locale" content="${u.locale}">
<meta property="og:url" content="${url(l, datei)}">
<meta property="og:title" content="${esc(titel)}">
<meta property="og:description" content="${esc(beschreibung)}">
<meta property="og:image" content="${BASIS}img/vorschau-${l}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${alt}
${id === 'start' ? `<script type="application/ld+json">${strukturdaten(l, beschreibung)}</script>\n` : ''}
<link rel="icon" href="${pre}img/icon-64.png">
<link rel="apple-touch-icon" href="${pre}img/apple-touch-icon.png">
<link rel="preload" href="${pre}fonts/fraunces-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${pre}site.css">
${id === 'start' && l === 'de' ? `<script>
// Lumen-Begleiter-Links und Home-Bildschirm-Symbole von früher (Begleiter lag bis Dez. 2026 hier) weiterleiten
if (/^#([kabexmf]=|heute$|berichte$|ermutigen$|hilfe$|einrichten$)/.test(location.hash)) location.replace('begleiter/' + location.hash);
</script>` : ''}
</head>
<body>
<a class="skip" href="#inhalt">${u.skip}</a>
<div class="top" id="top"><div class="wrap">
  <a class="brand" href="index.html"><img src="${pre}img/lumen-192.png" alt="" width="36" height="36">Lumen</a>
  <button class="menu" aria-expanded="false" aria-controls="nav">${u.menu}</button>
  <nav class="nav" id="nav" aria-label="${u.hauptmenu}">${nav}<a class="btn pri" href="index.html#download">${u.download}</a><span class="spr" role="group" aria-label="${u.sprache}">${wahl}</span></nav>
</div></div>
${id === 'start' ? `<main id="inhalt">${inhalt}</main>` : inhalt}
<footer><div class="wrap">
  <div><a class="brand" href="index.html"><img src="${pre}img/lumen-192.png" alt="" width="30" height="30">Lumen</a>
  <div>${u.claim}</div>
  <div class="help">${u.krise}</div></div>
  <nav aria-label="${u.fuss}"><a href="anleitung.html">${u.links[0]}</a><a href="hilfe.html">${u.links[1]}</a><a href="rueckmeldung.html">${u.links[7]}</a><a href="${pre}begleiter/">${u.links[2]}</a><a href="datenschutz.html">${u.links[3]}</a><a href="nutzungsbedingungen.html">${u.links[6]}</a><a href="impressum.html">${u.links[4]}</a><a href="mailto:kontakt.lumen@icloud.com">${u.links[5]}</a></nav>
</div></footer>
<script>
(function () { var t = document.getElementById('top'), m = document.querySelector('.menu'), n = document.getElementById('nav');
  addEventListener('scroll', function () { t.classList.toggle('s', scrollY > 8); }, { passive: true });
  m.addEventListener('click', function () { var o = n.classList.toggle('open'); m.setAttribute('aria-expanded', o); });
  n.addEventListener('click', function (e) { if (e.target.tagName === 'A') { n.classList.remove('open'); m.setAttribute('aria-expanded', false); } }); })();
</script>
</body>
</html>
`;
}

function kopfdaten(html) {
  const m = /^<!--([^]*?)-->\n?/.exec(html), d = {};
  if (m) for (const teil of m[1].split('|')) { const i = teil.indexOf(':'); d[teil.slice(0, i).trim()] = teil.slice(i + 1).trim(); }
  return [d, m ? html.slice(m[0].length) : html];
}

// Markdown → HTML; Links auf die .md-Dateien zeigen auf die Website-Seiten
const md = t => marked.parse(t).replace(/href="DATENSCHUTZ\.md"/g, 'href="datenschutz.html"').replace(/href="IMPRESSUM\.md"/g, 'href="impressum.html"').replace(/href="NUTZUNGSBEDINGUNGEN\.md"/g, 'href="nutzungsbedingungen.html"')
  .replace(/<table>/g, '<div class="tab"><table>').replace(/<\/table>/g, '</table></div>');
const teile = text => text.split('\n## ').slice(1).map(b => { const i = b.indexOf('\n'); return { h: b.slice(0, i).trim(), body: b.slice(i + 1).trim() }; });

// Datenschutzerklärung und Nutzungsbedingungen: gleicher Aufbau (Einleitung, «Kurz gesagt» als Kacheln, nummerierte Abschnitte)
function rechtsSeite(l, md_datei, u, id, datei) {
  const ds = fs.readFileSync(path.join(R, md_datei), 'utf8');
  const stand = datum((ds.match(/^Stand: (.+)$/m) || [])[1] || '', l);
  const intro = ds.split('\n## ')[0].replace(/^# .*\n/, '').replace(/^Stand: .*\n/m, '').trim();
  const secs = teile(ds), kurz = secs.shift();
  const kacheln = kurz.body.split('\n').filter(l2 => l2.startsWith('- ')).map(l2 => `<div class="kachel"><span class="ki">✓</span><div>${wort(marked.parseInline(l2.slice(2)), l)}</div></div>`).join('');
  const h = t => wort(esc(t.replace(/^\d+\.\s*/, '')), l);
  const toc = secs.map((s2, i) => `<a href="#s${i + 1}"><b>${i + 1}</b>${h(s2.h)}</a>`).join('');
  const abs = secs.map((s2, i) => `<h2 id="s${i + 1}">${i + 1}. ${h(s2.h)}</h2>\n${uebersetze(md(s2.body), l)}`).join('\n');
  return seite({ titel: u[3], beschreibung: u[4], seite: id },
    `<main class="page legal" id="inhalt"><div class="wrap"><div class="eyebrow">${u[0]}</div><h1>${u[1]}</h1><p class="mut">${u[2]} ${esc(stand)}</p>${uebersetze(md(intro), l)}<h2>${wort(esc(kurz.h), l)}</h2><div class="kacheln">${kacheln}</div><nav class="toc" aria-label="${u[5]}">${toc}</nav>${abs}</div></main>`, l, datei);
}
const datenschutz = (l = 'de') => rechtsSeite(l, 'DATENSCHUTZ.md', UI[l].ds, 'datenschutz', 'datenschutz.html');
const nutzungsbedingungen = (l = 'de') => rechtsSeite(l, 'NUTZUNGSBEDINGUNGEN.md', UI[l].nb, 'nutzungsbedingungen', 'nutzungsbedingungen.html');

function impressum(l = 'de') {
  const u = UI[l].im;
  const im = fs.readFileSync(path.join(R, 'IMPRESSUM.md'), 'utf8').replace(/^# .*\n/, '');
  return seite({ titel: u[1], beschreibung: u[2], seite: 'impressum' },
    `<main class="page legal" id="inhalt"><div class="wrap"><div class="eyebrow">${u[0]}</div><h1>${u[0]}</h1>${uebersetze(md(im), l)}</div></main>`, l, 'impressum.html');
}

function bald() {
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Lumen</title>
<meta name="theme-color" content="#fbf4e8">
<link rel="icon" href="img/icon-64.png">
<link rel="stylesheet" href="site.css">
<script>
// Lumen-Begleiter-Links von früher weiterleiten
if (/^#([kabexmf]=|heute$|berichte$|ermutigen$|hilfe$|einrichten$)/.test(location.hash)) location.replace('begleiter/' + location.hash);
</script>
</head>
<body>
<main class="hero" style="min-height:100vh;display:flex;align-items:center"><div class="wrap">
  <img class="icon" src="img/lumen-512.png" alt="" width="104" height="104">
  <h1>Lumen</h1>
  <p class="lead">Bald verfügbar.</p>
  <p class="mut" style="margin-top:40px;font-size:14px"><a href="begleiter/">Begleiter</a> · <a href="datenschutz.html">Datenschutz</a> · <a href="nutzungsbedingungen.html">Nutzungsbedingungen</a> · <a href="impressum.html">Impressum</a></p>
</div></main>
</body>
</html>
`;
}

// Sicherheit (21.12.): Schutzregeln (CSP) für jede Seite. Die Website teilt sich die Adresse mit dem Begleiter (gleicher
// Browserspeicher); fremder Code darf hier nie laufen. Nur Skripte dieser Website, eingebettete Blöcke per Prüfsumme,
// Verbindungen nur zum Formular-Dienst der Rückmeldung.
const crypto = require('crypto');
function mitCsp(html, datei) {
  const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${crypto.createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
  const csp = ["default-src 'self'", `script-src 'self'${hashes.length ? ' ' + hashes.join(' ') : ''}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data:",
    "media-src 'self'", "font-src 'self'", `connect-src 'self'${datei === 'rueckmeldung.html' ? ' https://api.web3forms.com' : ''}`, "object-src 'none'", "base-uri 'none'",
    `form-action 'self'`, "upgrade-insecure-requests"].join('; ');
  return html.replace(/<head>/i, `<head>\n<meta http-equiv="Content-Security-Policy" content="${csp}">`);
}
const schreibe = (f, html) => fs.writeFileSync(f, mitCsp(html, path.basename(f)));

fs.rmSync(ZIEL, { recursive: true, force: true });
fs.mkdirSync(ZIEL, { recursive: true });
if (BALD) schreibe(path.join(ZIEL, 'index.html'), bald());
else for (const l of SPRACHEN) {
  const von = l === 'de' ? path.join(W, 'src') : path.join(W, 'src', l), nach = l === 'de' ? ZIEL : path.join(ZIEL, l);
  fs.mkdirSync(nach, { recursive: true });
  for (const f of fs.readdirSync(von).filter(f => f.endsWith('.html'))) {
    const [d, inhalt] = kopfdaten(fs.readFileSync(path.join(von, f), 'utf8'));
    schreibe(path.join(nach, f), seite(d, inhalt, l, f));
  }
}
for (const l of BALD ? ['de'] : SPRACHEN) {
  const nach = l === 'de' ? ZIEL : path.join(ZIEL, l);
  schreibe(path.join(nach, 'datenschutz.html'), datenschutz(l));
  schreibe(path.join(nach, 'nutzungsbedingungen.html'), nutzungsbedingungen(l));
  schreibe(path.join(nach, 'impressum.html'), impressum(l));
}
fs.copyFileSync(path.join(W, 'site.css'), path.join(ZIEL, 'site.css'));
kopie(path.join(W, 'img'), path.join(ZIEL, 'img'));
// Solange die Website nicht öffentlich ist, bleibt der Film draussen.
if (BALD) for (const f of fs.readdirSync(path.join(ZIEL, 'img')).filter(f => f.startsWith('lumen-film'))) fs.rmSync(path.join(ZIEL, 'img', f), { force: true });
kopie(path.join(W, 'fonts'), path.join(ZIEL, 'fonts'));
fs.copyFileSync(path.join(W, 'rueckmeldung.js'), path.join(ZIEL, 'rueckmeldung.js'));
kopie(path.join(R, 'begleiter'), path.join(ZIEL, 'begleiter'));
fs.rmSync(path.join(ZIEL, 'begleiter', 'README.md'), { force: true });
// Früher lag der Begleiter samt Offline-Speicher (Service Worker) hier oben. Dieser Ersatz räumt ihn auf,
// damit die Website nicht aus dem alten Zwischenspeicher kommt. Der Begleiter registriert sich unter /begleiter/ neu.
fs.writeFileSync(path.join(ZIEL, 'sw.js'), `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('begleiter-')) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
`);
fs.writeFileSync(path.join(ZIEL, '.nojekyll'), '');
// Für Suchmaschinen: robots.txt und sitemap.xml (mit allen Sprachfassungen jeder Seite).
// Hinweis: Google liest robots.txt nur ganz oben auf der Domain (unter pages.dev greift sie, unter github.io/Lumen/ nicht);
// massgebend ist die Sitemap, die in der Search Console eingereicht wird.
if (BALD) fs.writeFileSync(path.join(ZIEL, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
else {
  fs.writeFileSync(path.join(ZIEL, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${BASIS}sitemap.xml\n`);
  const SEITEN = ['index.html', 'anleitung.html', 'hilfe.html', 'rueckmeldung.html', 'datenschutz.html', 'nutzungsbedingungen.html', 'impressum.html'];
  const eintraege = SEITEN.flatMap(f => SPRACHEN.filter(l => fs.existsSync(path.join(ZIEL, l === 'de' ? '' : l, f))).map(l => `  <url>
    <loc>${url(l, f)}</loc>
${SPRACHEN.map(sp => `    <xhtml:link rel="alternate" hreflang="${sp}" href="${url(sp, f)}"/>`).join('\n')}
    <xhtml:link rel="alternate" hreflang="x-default" href="${url('de', f)}"/>
  </url>`));
  fs.writeFileSync(path.join(ZIEL, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${eintraege.join('\n')}
</urlset>
`);
}
console.log('Website gebaut:', ZIEL);
