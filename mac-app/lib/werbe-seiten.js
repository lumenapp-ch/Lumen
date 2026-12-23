// Wo der Werbeblocker nie eingreift. Reines JavaScript: am Mac und unter Windows in lib/werbeblocker.js, am iPhone in
// JavaScriptCore (Werbeblocker.swift) und beim Bauen der iPhone-Listen (build/werbeblocker-ios.mjs).
// Bot-Prüfungen (Cloudflare Turnstile, hCaptcha, reCAPTCHA) nie anfassen: Sie erkennen jede Veränderung der Seite
// und lassen dann nicht durch (19.12.). Hier blockt der Werbeblocker nichts und spritzt nichts ein.
const PRUEFUNG = /^https:\/\/(challenges\.cloudflare\.com|([a-z0-9-]+\.)*hcaptcha\.com|www\.recaptcha\.net|www\.google\.com\/recaptcha|www\.gstatic\.com\/recaptcha)(\/|$)|\/cdn-cgi\/challenge-platform\//i;
const istPruefung = u => PRUEFUNG.test(String(u || ''));
// Anmelde- und Konto-Seiten (Google, Apple, Microsoft, Mail-Dienste): nichts blocken, nichts ausblenden, keine Cookie-Klicks
const { anmeldeSeite } = require('./anmeldung');
// Betrugs- und Bot-Schutz (20.12.): Banken, PayPal, Shops und Bot-Prüfungen brauchen diese Dienste. Gesperrt kommen
// «Zugriff verweigert», endlose «Drücken und halten»-Prüfungen oder abgelehnte Zahlungen. Darum nie sperren.
const SICHER_HOSTS = [
  'online-metrix.net', 'threatmetrix.com', 'perimeterx.net', 'px-cdn.net', 'px-cloud.net', 'pxchk.net',
  'datadome.co', 'captcha-delivery.com', 'sift.com', 'siftscience.com', 'iesnare.com', 'iovation.com',
  'fpnpmcdn.net', 'fpjscdn.net', 'fingerprint.com', 'kaptcha.com', 'kount.net', 'forter.com',
  'riskified.com', 'signifyd.com', 'biocatch.com', 'arkoselabs.com', 'funcaptcha.com', 'cardinalcommerce.com',
  'm.stripe.com', 'm.stripe.network', 'hcaptcha.com', 'recaptcha.net', 'challenges.cloudflare.com', 'c.paypal.com',
  'paypalobjects.com', 'nsureapi.com', 'seon.io', 'accertify.net', 'cybersource.com', 'nudatasecurity.com',
  'trusteer.com', 'inauth.com', 'imperva.com', 'incapsula.com', 'akamaihd.net'
];
const SICHER = new RegExp('(^|\\.)(' + SICHER_HOSTS.map(h => h.replace(/\./g, '\\.')).join('|') + ')$', 'i');
const sicherHost = u => { try { const x = new URL(u); return SICHER.test(x.hostname) || /^\/(fp\/|recaptcha\/)/.test(x.pathname) && /(^|\.)google\.com$/.test(x.hostname); } catch { return false; } };
// Bank-, Zahlungs- und Behörden-Anmeldeseiten: Werbeblocker und Cookie-Klicks ganz aus (dort gibt es keine Werbung,
// aber Prüfskripte, die nicht fehlen dürfen; 3-D Secure, E-Banking, TWINT, SwissID, AGOV)
const ZAHLUNG = /(^|\.)(paypal\.com|paypal\.me|twint\.ch|postfinance\.ch|ubs\.com|credit-suisse\.com|raiffeisen\.ch|migrosbank\.ch|cler\.ch|valiant\.ch|yuh\.com|neon-free\.ch|revolut\.com|n26\.com|wise\.com|swissquote\.ch|swissquote\.com|cembra\.ch|cornercard\.ch|viseca\.ch|one\.viseca\.ch|swisscard\.ch|bonus\.ch|aduno\.ch|cs\.ch|bcge\.ch|bcv\.ch|bcf\.ch|bcvs\.ch|bcn\.ch|bcj\.ch|bancastato\.ch|[a-z]{1,4}kb\.ch|sparkasse\.de|commerzbank\.de|deutsche-bank\.de|dkb\.de|ing\.de|comdirect\.de|postbank\.de|volksbank\.de|vr\.de|raiffeisen\.at|erstebank\.at|bawag\.at|stripe\.com|datatrans\.com|datatrans\.ch|saferpay\.com|six-payment-services\.com|worldline\.com|adyen\.com|klarna\.com|mollie\.com|payrexx\.com|sumup\.com|nexi\.it|cardinalcommerce\.com|swissid\.ch|agov\.ch|eiam\.admin\.ch|login\.admin\.ch|ch\.ch)$|^(ebanking|e-banking|netbanking|onlinebanking|online-banking|banking|secure|3ds|3dsecure|acs|mobilebanking|login|auth|id)[0-9-]*\.[a-z0-9-]*(bank|kb|banque|banca|finance|pay)[a-z0-9-]*\.[a-z.]+$/i;
const zahlungsSeite = u => { try { const x = new URL(u); return x.protocol === 'https:' && ZAHLUNG.test(x.hostname); } catch { return false; } };
// YouTube: nichts sperren, nichts einspritzen (Begründung in lib/werbeblocker.js)
const YT_EIGEN = /(^|\.)(youtube\.com|youtube-nocookie\.com|googlevideo\.com|ytimg\.com|youtubei\.googleapis\.com)$/;
const ytHost = u => { try { return YT_EIGEN.test(new URL(u).hostname); } catch { return false; } };

module.exports = { istPruefung, anmeldeSeite, sicherHost, zahlungsSeite, ytHost, SICHER_HOSTS };
