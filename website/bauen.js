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

// Öffentliche Adresse der Website. Mit eigener Domain (z. B. https://lumenapp.ch/) nur diese Zeile ändern:
// Canonical-Links, Sprachverweise, Vorschaubild, Sitemap und robots.txt folgen ihr.
const BASIS = 'https://lumenapp-ch.github.io/Lumen/';
// Bestätigungscode aus der Google Search Console (Methode «HTML-Tag», nur der Wert von content="…"). Leer = kein Tag.
const GOOGLE_BESTAETIGUNG = 'OYx8Rst_upd07Iwu0IsloDFNU4KpWWyW-JwYz_i3rdU';

// SCHALTER: true = Website offline. Statt der Startseite erscheint in allen vier Sprachen «Wir arbeiten gerade an dieser Seite»,
// Säulen, Eltern und der Film werden nicht ausgeliefert, und Suchmaschinen sollen nichts aufnehmen. Online bleiben, was App und Vertrauenspersonen
// brauchen: Begleiter samt alten Links, Hilfe, Anleitung, Rückmeldung, Datenschutz, Nutzungsbedingungen, Impressum.
// Wieder einschalten: auf false setzen, mehr nicht. Ganze Website lokal ansehen: LUMEN_VORSCHAU=1 node website/bauen.js
const BALD = true && !process.env.LUMEN_VORSCHAU;

// Sprachen: Deutsch liegt oben, die anderen in Unterordnern (fr/, it/, en/) mit eigenen Seiten in src/<sprache>/.
const SPRACHEN = ['de', 'fr', 'it', 'en'];
const UI = {
  de: { name: 'Deutsch', ja: 'Ja', nav: ['Die Säulen', 'Für Eltern', 'Fragen', 'Routinen', 'Warum Lumen'], download: 'Kostenlos laden', menu: 'Menü', zu: 'Schliessen', start: 'Lumen, zur Startseite', skip: 'Zum Inhalt', hauptmenu: 'Hauptmenü', fuss: 'Fusszeile', sprache: 'Sprache',
    claim: 'Kostenlos, ohne Konto, ohne Werbung.', krise: 'In einer Krise (Schweiz): Die Dargebotene Hand, Telefon 143 · Notfall 144 / 112',
    links: ['Anleitung', 'Hilfe', 'Begleiter', 'Datenschutz', 'Impressum', 'Kontakt', 'Nutzungsbedingungen', 'Rückmeldung'],
    ds: ['Datenschutz', 'Datenschutzerklärung', 'Stand:', 'Datenschutz – Lumen', 'Datenschutzerklärung für Lumen, den Lumen Begleiter und diese Website.', 'Inhalt'],
    nb: ['Nutzungsbedingungen', 'Nutzungsbedingungen', 'Stand:', 'Nutzungsbedingungen – Lumen', 'Nutzungsbedingungen für Lumen, den Lumen Begleiter und diese Website.', 'Inhalt'],
    im: ['Impressum', 'Impressum – Lumen', 'Impressum von Lumen.'],
    locale: 'de_CH', app: 'Kostenloser Browser mit eingebautem Inhaltsfilter, Tagebuch, Glaube und Vertrauensperson. Alles bleibt auf deinem Gerät.' },
  fr: { name: 'Français', ja: 'Oui', nav: ['Les piliers', 'Pour les parents', 'Questions', 'Les routines', 'Pourquoi Lumen'], download: 'Télécharger', menu: 'Menu', zu: 'Fermer', start: 'Lumen, page d’accueil', skip: 'Aller au contenu', hauptmenu: 'Menu principal', fuss: 'Pied de page', sprache: 'Langue',
    claim: 'Gratuit, sans compte, sans publicité.', krise: 'En cas de crise (Suisse) : La Main Tendue, téléphone 143 · Urgence 144 / 112',
    links: ['Guide', 'Aide', 'Compagnon', 'Confidentialité', 'Mentions légales', 'Contact', 'Conditions d’utilisation', 'Ton avis'],
    ds: ['Confidentialité', 'Politique de confidentialité', 'Mise à jour :', 'Confidentialité – Lumen', 'Politique de confidentialité de Lumen, du Lumen Compagnon et de ce site.', 'Sommaire'],
    nb: ['Conditions d’utilisation', 'Conditions d’utilisation', 'Mise à jour :', 'Conditions d’utilisation – Lumen', 'Conditions d’utilisation de Lumen, du Lumen Compagnon et de ce site.', 'Sommaire'],
    im: ['Mentions légales', 'Mentions légales – Lumen', 'Mentions légales de Lumen.'],
    locale: 'fr_CH', app: 'Navigateur gratuit avec filtre de contenu intégré, journal, foi et personne de confiance. Tout reste sur ton appareil.' },
  it: { name: 'Italiano', ja: 'Sì', nav: ['I pilastri', 'Per i genitori', 'Domande', 'Le routine', 'Perché Lumen'], download: 'Scarica gratis', menu: 'Menu', zu: 'Chiudi', start: 'Lumen, pagina iniziale', skip: 'Vai al contenuto', hauptmenu: 'Menu principale', fuss: 'Piè di pagina', sprache: 'Lingua',
    claim: 'Gratis, senza account, senza pubblicità.', krise: 'In caso di crisi (Svizzera): Telefono Amico, telefono 143 · Emergenza 144 / 112',
    links: ['Guida', 'Aiuto', 'Compagno', 'Privacy', 'Note legali', 'Contatto', 'Condizioni d’uso', 'Feedback'],
    ds: ['Privacy', 'Informativa sulla privacy', 'Aggiornata al', 'Privacy – Lumen', 'Informativa sulla privacy di Lumen, del Lumen Compagno e di questo sito.', 'Indice'],
    nb: ['Condizioni d’uso', 'Condizioni d’uso', 'Aggiornate al', 'Condizioni d’uso – Lumen', 'Condizioni d’uso di Lumen, del Lumen Compagno e di questo sito.', 'Indice'],
    im: ['Note legali', 'Note legali – Lumen', 'Note legali di Lumen.'],
    locale: 'it_CH', app: 'Browser gratuito con filtro dei contenuti integrato, diario, fede e persona di fiducia. Tutto resta sul tuo dispositivo.' },
  en: { name: 'English', ja: 'Yes', nav: ['The pillars', 'For parents', 'Questions', 'Routines', 'Why Lumen'], download: 'Get it free', menu: 'Menu', zu: 'Close', start: 'Lumen, home page', skip: 'Skip to content', hauptmenu: 'Main menu', fuss: 'Footer', sprache: 'Language',
    claim: 'Free, no account, no ads.', krise: 'In a crisis (Switzerland): Die Dargebotene Hand, phone 143 · Emergency 144 / 112',
    links: ['Guide', 'Help', 'Companion', 'Privacy', 'Legal notice', 'Contact', 'Terms of use', 'Feedback'],
    ds: ['Privacy', 'Privacy policy', 'Last updated:', 'Privacy – Lumen', 'Privacy policy for Lumen, the Lumen Companion and this website.', 'Contents'],
    nb: ['Terms of use', 'Terms of use', 'Last updated:', 'Terms of use – Lumen', 'Terms of use for Lumen, the Lumen Companion and this website.', 'Contents'],
    im: ['Legal notice', 'Legal notice – Lumen', 'Legal notice for Lumen.'],
    locale: 'en_GB', app: 'Free browser with a built-in content filter, journal, faith and a trusted person. Everything stays on your device.' }
};
// Soziale Medien: kleine Symbole in der Fusszeile jeder Seite. Nur gewöhnliche Links, nichts wird eingebunden (Datenschutz, CSP).
// Ein Dienst erscheint erst mit zeigen: true, also wenn dort etwas zu sehen ist. Vorschau mit allen: LUMEN_SOZIAL=alle node website/bauen.js
const SOZIAL = [
  { name: 'Instagram', url: '', zeigen: false,
    ico: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="16.8" cy="7.2" r=".6" fill="currentColor"/>' },
  { name: 'TikTok', url: 'https://www.tiktok.com/@lumen_browser', zeigen: false,
    ico: '<path d="M13 3.5v11.8a3.7 3.7 0 1 1-3.7-3.7M13 3.5c.3 2.9 2.3 4.9 5.2 5.1"/>' },
  { name: 'YouTube', url: 'https://www.youtube.com/@Lumen.Browser', zeigen: false,
    ico: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.2 9.3v5.4l4.6-2.7z" fill="currentColor"/>' }
];
const sozialDa = SOZIAL.filter(s => process.env.LUMEN_SOZIAL === 'alle' || (s.zeigen && s.url));
const TEILEN = {
  de: { titel: 'Kennst du jemanden, dem Lumen guttun würde?', knoepfe: ['Per WhatsApp senden', 'Per Mail senden', 'Link kopieren'], kopiert: 'Link kopiert', nicht: 'Kopieren ging nicht',
    betreff: 'Lumen, ein Browser mit Schutz', am: ['Lumen am Computer laden', 'Öffne diese Seite am Computer und lade Lumen:'], text: 'Schau dir Lumen an: ein kostenloser Browser mit eingebautem Schutz, ohne Konto und ohne Werbung.', folgen: 'Lumen in den sozialen Medien', auf: 'Lumen auf #' },
  fr: { titel: 'Tu connais quelqu’un à qui Lumen ferait du bien ?', knoepfe: ['Envoyer par WhatsApp', 'Envoyer par e-mail', 'Copier le lien'], kopiert: 'Lien copié', nicht: 'Copie impossible',
    betreff: 'Lumen, un navigateur qui protège', am: ['Télécharger Lumen sur l’ordinateur', 'Ouvre cette page sur ton ordinateur et télécharge Lumen :'], text: 'Découvre Lumen : un navigateur gratuit avec protection intégrée, sans compte et sans publicité.', folgen: 'Lumen sur les réseaux sociaux', auf: 'Lumen sur #' },
  it: { titel: 'Conosci qualcuno a cui Lumen farebbe bene?', knoepfe: ['Invia con WhatsApp', 'Invia per e-mail', 'Copia il link'], kopiert: 'Link copiato', nicht: 'Copia non riuscita',
    betreff: 'Lumen, un browser che protegge', am: ['Scaricare Lumen sul computer', 'Apri questa pagina sul computer e scarica Lumen:'], text: 'Dai un’occhiata a Lumen: un browser gratuito con protezione integrata, senza account e senza pubblicità.', folgen: 'Lumen sui social media', auf: 'Lumen su #' },
  en: { titel: 'Know someone Lumen would be good for?', knoepfe: ['Send via WhatsApp', 'Send by email', 'Copy link'], kopiert: 'Link copied', nicht: 'Could not copy',
    betreff: 'Lumen, a browser with protection', am: ['Get Lumen on your computer', 'Open this page on your computer and download Lumen:'], text: 'Have a look at Lumen: a free browser with built-in protection, no account and no ads.', folgen: 'Lumen on social media', auf: 'Lumen on #' }
};
const sozialFuss = l => sozialDa.length ? `<div class="sf" role="group" aria-label="${TEILEN[l].folgen}">${sozialDa.map(s => `<a href="${s.url}" rel="me noreferrer" aria-label="${TEILEN[l].auf.replace('#', s.name)}" title="${s.name}"><svg viewBox="0 0 24 24" aria-hidden="true">${s.ico}</svg></a>`).join('')}</div>` : '';
// Weitersagen (unten auf der Startseite): WhatsApp und Mail öffnen sich erst beim Anklicken mit einem fertigen Text, den man noch ändern kann
const mail = (betreff, text) => `mailto:?subject=${encodeURIComponent(betreff)}&amp;body=${encodeURIComponent(text)}`;
function weitersagen(l) {
  const t = TEILEN[l], adr = url(l, 'index.html');
  return `<section class="wt" id="weitersagen">
  <div class="w">
    <h2 class="g">${t.titel}</h2>
    <a class="btn gold" href="https://wa.me/?text=${encodeURIComponent(t.text + ' ' + adr)}" rel="noreferrer">${t.knoepfe[0]}</a>
    <a class="btn ra" href="${mail(t.betreff, t.text + '\n\n' + adr)}">${t.knoepfe[1]}</a>
    <button class="btn ra" type="button" id="kopieren" data-link="${adr}" data-ok="${t.kopiert}" data-nicht="${t.nicht}"><span aria-live="polite">${t.knoepfe[2]}</span></button>
  </div>
</section>`;
}
// Platzhalter in src/*.html: {{ja}} und {{pfeil}} sind Zeichen, {{balken}} die 90 Balken des Wegs, {{senden}} die Mail an den eigenen
// Computer (am Handy, wo es Lumen noch nicht zu laden gibt), {{weitersagen}} der Abschnitt oben, {{stimmen}} der Abschnitt mit den Rückmeldungen anderer.
const BALKEN = Array.from({ length: 90 }, (_, i) => `<i style="height:${(26 + 74 * Math.pow((i + 1) / 90, 1.25)).toFixed(1)}%"></i>`).join('');
const platzhalter = (html, l) => html.replace(/{{(\w+)}}/g, (m, k) => ({
  ja: () => `<svg class="ja" viewBox="0 0 24 24" role="img" aria-label="${UI[l].ja}"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  pfeil: () => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  balken: () => BALKEN,
  senden: () => mail(TEILEN[l].am[0], TEILEN[l].am[1] + '\n\n' + url(l, 'index.html')),
  weitersagen: () => weitersagen(l),
  stimmen: () => stimmen(l)
})[k]());
// Stimmen auf der Startseite ({{stimmen}}, vor «Fang heute an»). Der Abschnitt erscheint erst, wenn in stimmen.json etwas steht, die erste
// Stimme gross mit Bild. Nur echte Worte mit Einverständnis, höchstens gekürzt, nie bezahlt und nie erfunden. Ein Eintrag:
//   { "einverstanden": "2027-01-31", "original": "de", "vorname": "", "geraet": "mac", "text": { "de": "…", "en": "…", "fr": "…", "it": "…" } }
// einverstanden = Tag, an dem die Person der Website zugestimmt hat. vorname leer = ohne Namen. geraet = mac, windows, iphone, begleiter oder leer.
// Nie Mail-Adresse, Nachname oder IP eintragen: Die Datei ist öffentlich. Will jemand die Worte weghaben, den Eintrag löschen.
const STIMMEN = JSON.parse(fs.readFileSync(process.env.LUMEN_STIMMEN || path.join(W, 'stimmen.json'), 'utf8'));
for (const s of STIMMEN) if (!/^\d{4}-\d\d-\d\d$/.test(s.einverstanden || '') || SPRACHEN.some(l => !(s.text || {})[l]) || !SPRACHEN.includes(s.original)) throw new Error('stimmen.json: Einverständnis, Originalsprache oder ein Text fehlt');
const STIMMEN_TEXT = {
  de: { titel: 'Was andere mit Lumen erleben.', lead: 'Echte Worte von Menschen, die Lumen nutzen. Jede Stimme steht mit Einverständnis hier, und niemand wurde dafür bezahlt.', ohne: 'Ohne Namen', uebersetzt: 'übersetzt',
    geraet: { mac: 'nutzt Lumen am Mac', windows: 'nutzt Lumen unter Windows', iphone: 'nutzt Lumen am iPhone', begleiter: 'Vertrauensperson' }, auch: 'Möchtest du auch etwas schreiben?', link: 'Schick uns deine Worte', zitat: ['«', '»'] },
  en: { titel: 'What others experience with Lumen.', lead: 'Real words from people who use Lumen. Every one is here with their consent, and nobody was paid for it.', ohne: 'Name withheld', uebersetzt: 'translated',
    geraet: { mac: 'uses Lumen on a Mac', windows: 'uses Lumen on Windows', iphone: 'uses Lumen on an iPhone', begleiter: 'trusted person' }, auch: 'Would you like to write something too?', link: 'Send us your words', zitat: ['“', '”'] },
  fr: { titel: 'Ce que d’autres vivent avec Lumen.', lead: 'De vraies paroles de personnes qui utilisent Lumen. Chacune figure ici avec leur accord, et personne n’a été payé pour cela.', ohne: 'Sans nom', uebersetzt: 'traduit',
    geraet: { mac: 'utilise Lumen sur Mac', windows: 'utilise Lumen sous Windows', iphone: 'utilise Lumen sur iPhone', begleiter: 'personne de confiance' }, auch: 'Tu veux écrire quelque chose, toi aussi ?', link: 'Envoie-nous tes mots', zitat: ['« ', ' »'] },
  it: { titel: 'Che cosa vivono gli altri con Lumen.', lead: 'Parole vere di persone che usano Lumen. Ognuna è qui con il loro consenso, e nessuno è stato pagato per questo.', ohne: 'Senza nome', uebersetzt: 'tradotto',
    geraet: { mac: 'usa Lumen sul Mac', windows: 'usa Lumen su Windows', iphone: 'usa Lumen sull’iPhone', begleiter: 'persona di fiducia' }, auch: 'Vuoi scrivere qualcosa anche tu?', link: 'Mandaci le tue parole', zitat: ['«', '»'] }
};
function stimmen(l) {
  if (!STIMMEN.length) return '';
  const t = STIMMEN_TEXT[l], eine = s => `<figure><blockquote lang="${l}">${t.zitat[0]}${esc(s.text[l])}${t.zitat[1]}</blockquote><figcaption><b>${esc(s.vorname || t.ohne)}</b>${[t.geraet[s.geraet], s.original !== l && t.uebersetzt].filter(Boolean).join(', ')}</figcaption></figure>`;
  return `<section class="sti" id="stimmen">
  <div class="w">
    <h2 class="g">${t.titel}</h2>
    <p class="lead">${t.lead}</p>
    <div class="gross"><i class="spaet"></i>${eine(STIMMEN[0])}</div>
    ${STIMMEN.length > 1 ? `<div class="weitere">${STIMMEN.slice(1).map(eine).join('')}</div>` : ''}
    <p class="auch">${t.auch} <a href="rueckmeldung.html#lob">${t.link}</a>.</p>
  </div>
</section>
`;
}
// Volle Adresse einer Seite (index.html ohne Dateinamen, wie Google sie am liebsten hat)
const url = (sp, f) => BASIS + (sp === 'de' ? '' : sp + '/') + (f === 'index.html' ? '' : f);
// Strukturierte Daten für die Startseite (schema.org): die App und die Website. Keine Bewertungen erfinden.
// Sobald Lumen im App Store ist: operatingSystem um «iOS» ergänzen.
function strukturdaten(l, beschreibung) {
  const herausgeber = { '@type': 'Organization', name: 'Lumen App, Schweiz', email: 'kontakt.lumen@icloud.com', url: BASIS, ...(sozialDa.length ? { sameAs: sozialDa.map(s => s.url) } : {}) };
  return JSON.stringify([
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Lumen', alternateName: 'Lumen Browser mit Schutz', url: BASIS, inLanguage: SPRACHEN },
    { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Lumen', alternateName: 'Lumen Browser mit Schutz',
      description: UI[l].app || beschreibung, url: url(l, 'index.html'), image: BASIS + 'img/vorschau-' + l + '.jpg',
      applicationCategory: 'BrowserApplication', operatingSystem: 'macOS, Windows', inLanguage: SPRACHEN, isAccessibleForFree: true,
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

// Neu gestaltete Seiten nehmen neu.css, alle übrigen (Anleitung, Rückmeldung, Rechtliches) site.css. rahmen.css (Kopf und Fuss) haben beide.
const NEU = ['start', 'warum', 'geraete', 'saeulen', 'routinen', 'eltern', 'hilfe'];
function seite({ titel, beschreibung, seite: id, kopf }, inhalt, l = 'de', datei = 'index.html') {
  const u = UI[l], pre = l === 'de' ? '' : '../';
  const zu = (sp, f) => `${pre}${sp === 'de' ? '' : sp + '/'}${f}`;
  inhalt = platzhalter(inhalt, l);
  if (pre) inhalt = inhalt.replace(/(src|srcset|href|poster)="(img|begleiter)\//g, `$1="${pre}$2/`);
  // Offline gibt es nur die Seiten, die App und Vertrauenspersonen brauchen: dann stehen oben Anleitung und Fragen
  const NAV = BALD ? [['anleitung.html', u.links[0], 'anleitung'], ['hilfe.html', u.nav[2], 'hilfe']]
    : [['warum.html', u.nav[4], 'warum'], ['saeulen.html', u.nav[0], 'saeulen'], ['routinen.html', u.nav[3], 'routinen'], ['eltern.html', u.nav[1], 'eltern'], ['anleitung.html', u.links[0], 'anleitung'], ['hilfe.html', u.nav[2], 'hilfe']];
  const nav = NAV.map(([h, t, s]) => `<a href="${h}"${s === id ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  const flaggen = SPRACHEN.map(sp => `<a href="${zu(sp, datei)}" hreflang="${sp}" lang="${sp}" title="${UI[sp].name}"${sp === l ? ' aria-current="true"' : ''}><img src="${pre}img/flagge-${sp}.svg" alt="" width="27" height="18"><span>${UI[sp].name}</span></a>`).join('');
  const wahl = SPRACHEN.map(sp => `<a href="${zu(sp, datei)}" hreflang="${sp}" lang="${sp}"${sp === l ? ' aria-current="true"' : ''}>${UI[sp].name}</a>`).join('');
  const skripte = { start: ['start.js', 'kerze.js'], saeulen: ['seiten.js'], geraete: ['seiten.js'], routinen: ['seiten.js', 'kerze.js'], eltern: ['seiten.js'], hilfe: ['seiten.js'] }[id] || [];
  const alt = SPRACHEN.map(sp => `<link rel="alternate" hreflang="${sp}" href="${url(sp, datei)}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${url('de', datei)}">`;
  return `<!DOCTYPE html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${BALD ? '<meta name="robots" content="noindex">\n' : ''}<title>${esc(titel)}</title>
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
<link rel="preload" href="${pre}fonts/lumen-schrift-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${pre}${NEU.includes(id) ? 'neu.css' : 'site.css'}">
<link rel="stylesheet" href="${pre}rahmen.css">
${id === 'start' && l === 'de' ? `<script>
// Lumen-Begleiter-Links und Home-Bildschirm-Symbole von früher (Begleiter lag bis Dez. 2026 hier) weiterleiten
if (/^#([kabexmfivw]=|heute$|berichte$|ermutigen$|hilfe$|einrichten$)/.test(location.hash)) location.replace('begleiter/' + location.hash);
</script>` : ''}
</head>
<body>
<a class="skip" href="#inhalt">${u.skip}</a>
<nav class="n${kopf === 'hell' ? ' hell' : ''}" id="nav" aria-label="${u.hauptmenu}">
  <a class="lg" href="index.html" aria-label="${u.start}"><img src="${pre}img/schriftzug.svg" alt="Lumen" width="127" height="36"></a>
  ${nav}${BALD ? '' : `<a class="lad" href="${id === 'start' ? '' : 'index.html'}#ende">${u.download}</a>`}
  <div class="spr" role="group" aria-label="${u.sprache}">${flaggen}</div>
  <button class="mt" type="button" aria-expanded="false" aria-controls="nav" data-zu="${u.zu}">${u.menu}</button>
</nav>
${NEU.includes(id) ? `<main id="inhalt">\n${inhalt}</main>` : inhalt}
<footer class="fu"><div class="w">
  <div>
    <img src="${pre}img/schriftzug.svg" alt="Lumen" width="120" height="34">
    <p>${u.claim}</p>
    <p class="klein">${u.krise}</p>
    ${sozialFuss(l)}
  </div>
  <nav aria-label="${u.fuss}"><a href="anleitung.html">${u.links[0]}</a><a href="hilfe.html">${u.links[1]}</a><a href="rueckmeldung.html">${u.links[7]}</a><a href="${pre}begleiter/">${u.links[2]}</a><a href="datenschutz.html">${u.links[3]}</a><a href="nutzungsbedingungen.html">${u.links[6]}</a><a href="impressum.html">${u.links[4]}</a><a href="mailto:kontakt.lumen@icloud.com">${u.links[5]}</a></nav>
  <div class="sprf" role="group" aria-label="${u.sprache}">${wahl}</div>
</div></footer>
<script src="${pre}rahmen.js"></script>${skripte.map(f => `\n<script src="${pre}${f}"></script>`).join('')}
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
    `<main class="page legal" id="inhalt"><div class="wrap"><h1>${u[1]}</h1><p class="mut">${u[2]} ${esc(stand)}</p>${uebersetze(md(intro), l)}<h2>${wort(esc(kurz.h), l)}</h2><div class="kacheln">${kacheln}</div><nav class="toc" aria-label="${u[5]}">${toc}</nav>${abs}</div></main>`, l, datei);
}
const datenschutz = (l = 'de') => rechtsSeite(l, 'DATENSCHUTZ.md', UI[l].ds, 'datenschutz', 'datenschutz.html');
const nutzungsbedingungen = (l = 'de') => rechtsSeite(l, 'NUTZUNGSBEDINGUNGEN.md', UI[l].nb, 'nutzungsbedingungen', 'nutzungsbedingungen.html');

function impressum(l = 'de') {
  const u = UI[l].im;
  const im = fs.readFileSync(path.join(R, 'IMPRESSUM.md'), 'utf8').replace(/^# .*\n/, '');
  return seite({ titel: u[1], beschreibung: u[2], seite: 'impressum' },
    `<main class="page legal" id="inhalt"><div class="wrap"><h1>${u[0]}</h1>${uebersetze(md(im), l)}</div></main>`, l, 'impressum.html');
}

// Startseite, solange BALD gilt
const BALD_TEXT = {
  de: ['Wir arbeiten gerade an dieser Seite', 'Die Website von Lumen wird überarbeitet und ist bald wieder online.', 'Nutzt du Lumen schon? Die App, der Begleiter und die Hilfe funktionieren wie gewohnt.'],
  fr: ['Nous travaillons sur ce site', 'Le site de Lumen est en cours de remaniement et sera bientôt de retour.', 'Tu utilises déjà Lumen ? L’app, le Compagnon et l’aide fonctionnent comme d’habitude.'],
  it: ['Stiamo lavorando a questo sito', 'Il sito di Lumen è in fase di revisione e tornerà presto online.', 'Usi già Lumen? L’app, il Compagno e l’aiuto funzionano come sempre.'],
  en: ['We’re working on this site', 'The Lumen website is being reworked and will be back online soon.', 'Already using Lumen? The app, the Companion and the help pages work as usual.']
};
// Weihnachtszeit: Das Bild wechselt von selbst (Schweizer Zeit), ab dem letzten Eintrag erscheint das gewöhnliche Bergbild.
// Gemeinfreie Gemälde: Michael Rieser (1828–1905), Carl Bloch (1834–1890), Gerard van Honthorst (1592–1656),
// James Tissot (1836–1902).
const WEIHNACHT = [
  ['2026-12-01T00:00:00+01:00', 'bild unterwegs'],
  ['2026-12-24T00:00:00+01:00', 'bild hirten'],
  ['2026-12-24T21:00:00+01:00', 'bild krippe'],
  ['2027-01-06T00:00:00+01:00', 'bild koenige'],
  ['2027-01-11T00:00:00+01:00', '']
];
const WUNSCH = { de: 'Lumen wünscht dir gesegnete Weihnachten', fr: 'Lumen te souhaite un saint et joyeux Noël', it: 'Lumen ti augura un santo Natale', en: 'Lumen wishes you a blessed Christmas' };
const STERN = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0 53.5 43 72 28 57 46.500 100 50 57 53.500 72 72 53.500 57 50 100 46.500 57 28 72 43 53.500 0 50 43 46.500 28 28 46.500 43z"/></svg>';
function bald(l) {
  const u = UI[l], [titel, text, nutzer] = BALD_TEXT[l], pre = l === 'de' ? '' : '../';
  const wahl = SPRACHEN.map(sp => `<a href="${pre}${sp === 'de' ? '' : sp + '/'}index.html" hreflang="${sp}" lang="${sp}" title="${UI[sp].name}"${sp === l ? ' aria-current="true"' : ''}>${sp.toUpperCase()}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Lumen – ${esc(titel)}</title>
<meta name="description" content="${esc(text)}">
<meta name="theme-color" content="#2b2438">
${GOOGLE_BESTAETIGUNG && l === 'de' ? `<meta name="google-site-verification" content="${esc(GOOGLE_BESTAETIGUNG)}">\n` : ''}<link rel="icon" href="${pre}img/icon-64.png">
<link rel="apple-touch-icon" href="${pre}img/apple-touch-icon.png">
<link rel="stylesheet" href="${pre}rahmen.css"><link rel="stylesheet" href="${pre}site.css">
${l === 'de' ? `<script>
// Lumen-Begleiter-Links von früher weiterleiten
if (/^#([kabexmfivw]=|heute$|berichte$|ermutigen$|hilfe$|einrichten$)/.test(location.hash)) location.replace('begleiter/' + location.hash);
</script>` : ''}
<script>
(function () { var j = Date.now(), k = ''; ${JSON.stringify(WEIHNACHT)}.forEach(function (w) { if (j >= Date.parse(w[0])) k = w[1]; });
  if (k) document.documentElement.className = 'weihnacht ' + k; })();
</script>
</head>
<body class="bald">
<main class="held">
  <picture><source media="(max-width:720px)" srcset="${pre}img/berge-handy.webp"><img class="held-b" src="${pre}img/berge.webp" alt="" width="1920" height="1080" loading="lazy"></picture>
  <div class="wn-b" aria-hidden="true"></div>
  <div class="wrap">
    <img class="bald-i" src="${pre}img/lumen-192.png" alt="Lumen" width="76" height="76">
    <p class="wn-w">${STERN}${WUNSCH[l]}</p>
    <h1>${titel}.</h1>
    <p class="lead">${text}</p>
    <p class="bald-n">${nutzer}</p>
    <nav class="bald-l" aria-label="${u.fuss}"><a href="${pre}begleiter/">${u.links[2]}</a><a href="hilfe.html">${u.links[1]}</a><a href="mailto:kontakt.lumen@icloud.com">${u.links[5]}</a><a href="datenschutz.html">${u.links[3]}</a><a href="nutzungsbedingungen.html">${u.links[6]}</a><a href="impressum.html">${u.links[4]}</a></nav>
    <div class="bald-s" role="group" aria-label="${u.sprache}">${wahl}</div>
  </div>
</main>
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
// Französisch: vor : ; ! ? » und nach « steht ein geschütztes Leerzeichen, sonst beginnt eine Zeile mit dem Satzzeichen
const geschuetzt = html => html.split(/(<script>[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>|<[^>]*>)/)
  .map((t, i) => i % 2 ? t : t.replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')).join('');
const schreibe = (f, html) => fs.writeFileSync(f, mitCsp(/<html lang="fr"/.test(html) ? geschuetzt(html) : html, path.basename(f)));

fs.rmSync(ZIEL, { recursive: true, force: true });
fs.mkdirSync(ZIEL, { recursive: true });
for (const l of SPRACHEN) {
  const von = l === 'de' ? path.join(W, 'src') : path.join(W, 'src', l), nach = l === 'de' ? ZIEL : path.join(ZIEL, l);
  fs.mkdirSync(nach, { recursive: true });
  for (const f of fs.readdirSync(von).filter(f => f.endsWith('.html'))) {
    if (BALD && ['index.html', 'warum.html', 'saeulen.html', 'routinen.html', 'eltern.html', 'geraete.html'].includes(f)) { schreibe(path.join(nach, f), bald(l)); continue; }
    const [d, inhalt] = kopfdaten(fs.readFileSync(path.join(von, f), 'utf8'));
    schreibe(path.join(nach, f), seite(d, inhalt, l, f));
  }
}
for (const l of SPRACHEN) {
  const nach = l === 'de' ? ZIEL : path.join(ZIEL, l);
  schreibe(path.join(nach, 'datenschutz.html'), datenschutz(l));
  schreibe(path.join(nach, 'nutzungsbedingungen.html'), nutzungsbedingungen(l));
  schreibe(path.join(nach, 'impressum.html'), impressum(l));
}
for (const f of ['site.css', 'neu.css', 'rahmen.css', 'rahmen.js', 'start.js', 'seiten.js', 'kerze.js', 'rueckmeldung.js']) fs.copyFileSync(path.join(W, f), path.join(ZIEL, f));
kopie(path.join(W, 'img'), path.join(ZIEL, 'img'));
// Solange die Website nicht öffentlich ist, bleibt der Film draussen.
if (BALD) for (const f of fs.readdirSync(path.join(ZIEL, 'img')).filter(f => f.startsWith('lumen-film'))) fs.rmSync(path.join(ZIEL, 'img', f), { force: true });
kopie(path.join(W, 'fonts'), path.join(ZIEL, 'fonts'));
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
// Hinweis: Google liest robots.txt nur ganz oben auf der Domain; unter github.io/Lumen/ zählt die Sitemap,
// die in der Search Console eingereicht wird. Mit eigener Domain greift auch robots.txt.
// Offline kein «Disallow»: Sonst sähen Suchmaschinen das noindex auf den Seiten nicht.
if (BALD) fs.writeFileSync(path.join(ZIEL, 'robots.txt'), 'User-agent: *\nAllow: /\n');
else {
  fs.writeFileSync(path.join(ZIEL, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${BASIS}sitemap.xml\n`);
  const SEITEN = ['index.html', 'warum.html', 'saeulen.html', 'routinen.html', 'eltern.html', 'geraete.html', 'anleitung.html', 'hilfe.html', 'rueckmeldung.html', 'datenschutz.html', 'nutzungsbedingungen.html', 'impressum.html'];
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
