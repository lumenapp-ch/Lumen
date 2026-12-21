// Werbeblocker und Cookie-Hinweise: alles lokal, Lumen lädt keine Listen aus dem Netz.
// Netz: Ghostery-Engine (EasyList, EasyPrivacy, EasyList Germany, uBlock-Origin-Listen) – fertig gebaut in data/werbeblocker/engine.bin.
// Seite: Werbeflächen ausblenden (Stile + Skriptlets der Listen), Cookie-Banner mit DuckDuckGo-Autoconsent ablehnen («nur nötige»).
// Er schwächt den Inhaltsfilter nie: Lumen prüft zuerst mit dem Inhaltsfilter, der Werbeblocker sperrt höchstens zusätzlich.
const fs = require('fs');
const sicher = require('./sicher-schreiben');
const path = require('path');

let B = null, engine = null, cookieEngine = null, cookieRegeln = null, ladeFehler = false;
let opts = null; // { app, ipcMain, aus(wc) }
let prefs = null;
const zaehler = { tag: '', werbung: 0, cookies: 0 };

const prefFile = () => path.join(opts.app.getPath('userData'), 'werbeblocker.json');
function laden() {
  if (prefs) return prefs;
  try { prefs = JSON.parse(fs.readFileSync(prefFile(), 'utf8')); } catch { prefs = {}; }
  prefs = { an: prefs.an !== false, cookies: prefs.cookies !== false, ausnahmen: Array.isArray(prefs.ausnahmen) ? prefs.ausnahmen.filter(h => typeof h === 'string').slice(0, 500) : [], cookieAus: Array.isArray(prefs.cookieAus) ? prefs.cookieAus.filter(h => typeof h === 'string').slice(0, 500) : [], summe: Number(prefs.summe) || 0 };
  return prefs;
}
let speichernT = null;
function speichern() { clearTimeout(speichernT); speichernT = setTimeout(() => { try { sicher.schreiben(prefFile(), JSON.stringify(prefs)); } catch {} }, 1500); }
function zaehle(art) {
  const h = new Date().toISOString().slice(0, 10);
  if (zaehler.tag !== h) { zaehler.tag = h; zaehler.werbung = 0; zaehler.cookies = 0; }
  zaehler[art]++;
  if (art === 'werbung') { laden().summe++; if (prefs.summe % 50 === 0) speichern(); }
}

function eng() {
  if (engine || ladeFehler) return engine;
  try {
    B = require('./werbeblocker-bundle');
    engine = B.FiltersEngine.deserialize(fs.readFileSync(path.join(__dirname, '..', 'data', 'werbeblocker', 'engine.bin')));
  } catch (e) { ladeFehler = true; console.error('Werbeblocker nicht geladen:', e && e.message); }
  return engine;
}
function cEng() {
  if (cookieEngine === null && eng()) { try { cookieEngine = B.FiltersEngine.deserialize(fs.readFileSync(path.join(__dirname, '..', 'data', 'werbeblocker', 'cookies.bin'))); } catch { cookieEngine = false; } }
  return cookieEngine || null;
}
function regeln() {
  if (!cookieRegeln) { try { cookieRegeln = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'werbeblocker', 'cookie-regeln.json'), 'utf8')); } catch { cookieRegeln = false; } }
  return cookieRegeln;
}

const hostVon = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
// Bot-Prüfungen (Cloudflare Turnstile, hCaptcha, reCAPTCHA) nie anfassen: Sie erkennen jede Veränderung der Seite
// und lassen dann nicht durch (19.12.). Hier blockt der Werbeblocker nichts und spritzt nichts ein.
const PRUEFUNG = /^https:\/\/(challenges\.cloudflare\.com|([a-z0-9-]+\.)*hcaptcha\.com|www\.recaptcha\.net|www\.google\.com\/recaptcha|www\.gstatic\.com\/recaptcha)(\/|$)|\/cdn-cgi\/challenge-platform\//i;
const istPruefung = u => PRUEFUNG.test(String(u || ''));
// Anmelde- und Konto-Seiten (Google, Apple, Microsoft, Mail-Dienste): nichts blocken, nichts ausblenden, keine Cookie-Klicks
const { anmeldeSeite } = require('./anmeldung');
// Betrugs- und Bot-Schutz (20.12.): Banken, PayPal, Shops und Bot-Prüfungen brauchen diese Dienste. Gesperrt kommen
// «Zugriff verweigert», endlose «Drücken und halten»-Prüfungen oder abgelehnte Zahlungen. Darum nie sperren.
const SICHER = /(^|\.)(online-metrix\.net|threatmetrix\.com|perimeterx\.net|px-cdn\.net|px-cloud\.net|pxchk\.net|datadome\.co|captcha-delivery\.com|sift\.com|siftscience\.com|iesnare\.com|iovation\.com|fpnpmcdn\.net|fpjscdn\.net|fingerprint\.com|kaptcha\.com|kount\.net|forter\.com|riskified\.com|signifyd\.com|biocatch\.com|arkoselabs\.com|funcaptcha\.com|cardinalcommerce\.com|m\.stripe\.com|m\.stripe\.network|hcaptcha\.com|recaptcha\.net|challenges\.cloudflare\.com|c\.paypal\.com|paypalobjects\.com|nsureapi\.com|seon\.io|accertify\.net|cybersource\.com|nudatasecurity\.com|trusteer\.com|inauth\.com|imperva\.com|incapsula\.com|akamaihd\.net)$/i;
const sicherHost = u => { try { const x = new URL(u); return SICHER.test(x.hostname) || /^\/(fp\/|recaptcha\/)/.test(x.pathname) && /(^|\.)google\.com$/.test(x.hostname); } catch { return false; } };
// Bank-, Zahlungs- und Behörden-Anmeldeseiten: Werbeblocker und Cookie-Klicks ganz aus (dort gibt es keine Werbung,
// aber Prüfskripte, die nicht fehlen dürfen; 3-D Secure, E-Banking, TWINT, SwissID, AGOV)
const ZAHLUNG = /(^|\.)(paypal\.com|paypal\.me|twint\.ch|postfinance\.ch|ubs\.com|credit-suisse\.com|raiffeisen\.ch|migrosbank\.ch|cler\.ch|valiant\.ch|yuh\.com|neon-free\.ch|revolut\.com|n26\.com|wise\.com|swissquote\.ch|swissquote\.com|cembra\.ch|cornercard\.ch|viseca\.ch|one\.viseca\.ch|swisscard\.ch|bonus\.ch|aduno\.ch|cs\.ch|bcge\.ch|bcv\.ch|bcf\.ch|bcvs\.ch|bcn\.ch|bcj\.ch|bancastato\.ch|[a-z]{1,4}kb\.ch|sparkasse\.de|commerzbank\.de|deutsche-bank\.de|dkb\.de|ing\.de|comdirect\.de|postbank\.de|volksbank\.de|vr\.de|raiffeisen\.at|erstebank\.at|bawag\.at|stripe\.com|datatrans\.com|datatrans\.ch|saferpay\.com|six-payment-services\.com|worldline\.com|adyen\.com|klarna\.com|mollie\.com|payrexx\.com|sumup\.com|nexi\.it|cardinalcommerce\.com|swissid\.ch|agov\.ch|eiam\.admin\.ch|login\.admin\.ch|ch\.ch)$|^(ebanking|e-banking|netbanking|onlinebanking|online-banking|banking|secure|3ds|3dsecure|acs|mobilebanking|login|auth|id)[0-9-]*\.[a-z0-9-]*(bank|kb|banque|banca|finance|pay)[a-z0-9-]*\.[a-z.]+$/i;
const zahlungsSeite = u => { try { const x = new URL(u); return x.protocol === 'https:' && ZAHLUNG.test(x.hostname); } catch { return false; } };
// Cookie-Hinweis auf dieser Seite selbst beantworten (z. B. «Zustimmen oder Abo», Karten und Videos, die erst nach Zustimmung laden), 20.12.
function cookieSelbst(url) { const h = hostVon(url); return !!h && laden().cookieAus.some(a => h === a || h.endsWith('.' + a)); }
function ausnahme(url) {
  const h = hostVon(url); if (!h) return true;
  return laden().ausnahmen.some(a => h === a || h.endsWith('.' + a));
}
// Gilt der Werbeblocker für diese Ansicht? Nur für normale Webseiten-Tabs, nicht für Messenger, Karte, Zoom und Lumen-Seiten.
function aktivFuer(wc) {
  if (!laden().an || !wc || wc.isDestroyed()) return false;
  if (opts.aus && opts.aus(wc)) return false;
  const url = wc.getURL();
  if (!/^https?:/.test(url) || anmeldeSeite(url) || zahlungsSeite(url)) return false;
  return !ausnahme(url);
}

// Netzwerk: Antwort für onBeforeRequest, oder null, wenn Lumen normal weitermacht
// YouTube: die fest eingebauten Listen (Stand beim Herausgeben) veralten schnell, ihre Skripte und Sperren
// auf YouTube legen dann den Player lahm (weisser Bildschirm, Werbeblocker-Sperre von YouTube). Auf YouTube darum nur Werbeflächen ausblenden; der Bild- und Videofilter von Lumen läuft wie überall.
const YT_EIGEN = /(^|\.)(youtube\.com|youtube-nocookie\.com|googlevideo\.com|ytimg\.com|youtubei\.googleapis\.com)$/;
const ytHost = u => { try { return YT_EIGEN.test(new URL(u).hostname); } catch { return false; } };
function netz(d) {
  if (!d.webContents || d.resourceType === 'mainFrame') return null;
  if (ytHost(d.url) || ytHost(d.webContents.getURL())) return null;
  if (istPruefung(d.url) || istPruefung(d.frame && d.frame.url)) return null;
  if (anmeldeSeite(d.frame && d.frame.url)) return null; // eingebettete Anmeldung (z. B. Apple auf icloud.com)
  if (sicherHost(d.url) || zahlungsSeite(d.frame && d.frame.url)) return null; // Betrugsschutz, Zahlungs- und 3-D-Secure-Rahmen
  if (!aktivFuer(d.webContents) || !eng()) return null;
  try {
    const req = B.Request.fromRawDetails({ requestId: String(d.id), url: d.url, sourceUrl: d.frame && d.frame.url ? d.frame.url : (d.referrer || d.webContents.getURL()), type: d.resourceType || 'other', tabId: d.webContents.id });
    if (req.type === 'other') req.guessTypeOfRequest();
    const { match, redirect } = engine.match(req);
    if (redirect) { zaehle('werbung'); return { redirectURL: redirect.dataUrl }; }
    if (match && IMA.test(d.url)) { const r = imaErsatz(); if (r) { zaehle('werbung'); return { redirectURL: r }; } } // Video-Player (SRF, 20 Minuten …) brauchen das Werbe-Paket: leerer Ersatz statt Sperre
    if (match) { zaehle('werbung'); return { cancel: true }; }
  } catch {}
  return null;
}

// Googles Video-Werbe-Paket (IMA): gesperrt bleiben manche Video-Player hängen. Ersatz aus den Werbeblocker-Listen (uBlock «google-ima.js»),
// der so tut, als gäbe es keine Werbung.
const IMA = /^https:\/\/(imasdk\.googleapis\.com\/js\/sdkloader\/ima3(_dai)?\.js|(s0\.2mdn\.net|imasdk\.googleapis\.com)\/.*\/ima3\.js)/i;
let imaUrl;
function imaErsatz() {
  if (imaUrl !== undefined) return imaUrl;
  try { const r = engine.resources.getResource('google-ima.js'); imaUrl = r && (r.dataUrl || (r.body != null ? 'data:application/javascript;base64,' + Buffer.from(r.body).toString('base64') : null)) || null; } catch { imaUrl = null; }
  return imaUrl;
}

function setup(o) {
  opts = o;
  const { ipcMain } = o;
  // Werbeflächen ausblenden (Kanalname vom Ghostery-Preload vorgegeben)
  ipcMain.handle('@ghostery/adblocker/inject-cosmetic-filters', (e, url, msg) => {
    const wc = e.sender, fr = e.senderFrame;
    if (!aktivFuer(wc) || !eng() || typeof url !== 'string' || istPruefung(url) || anmeldeSeite(url) || zahlungsSeite(url)) return;
    try {
      const p = B.parse(url);
      const first = msg === undefined;
      const { active, styles, scripts } = engine.getCosmeticsFilters({
        domain: p.domain || '', hostname: p.hostname || '', url,
        classes: msg && msg.classes, hrefs: msg && msg.hrefs, ids: msg && msg.ids,
        getBaseRules: first, getInjectionRules: first, getExtendedRules: false, getRulesFromHostname: first, getRulesFromDOM: !first,
        callerContext: { frameId: e.frameId, processId: e.processId, lifecycle: msg && msg.lifecycle }
      });
      if (active === false) return;
      const oben = !fr || fr === wc.mainFrame;
      if (styles.length && oben) wc.insertCSS(styles, { cssOrigin: 'user' }).catch(() => {});
      else if (styles.length && fr) fr.executeJavaScript(`(()=>{const s=document.createElement('style');s.textContent=${JSON.stringify(styles)};(document.head||document.documentElement).append(s)})()`, false).catch(() => {});
      if (!ytHost(url)) for (const sc of scripts) (oben ? wc.executeJavaScript(sc, true) : fr.executeJavaScript(sc, true)).catch(() => {});
    } catch {}
  });
  ipcMain.handle('@ghostery/adblocker/is-mutation-observer-enabled', () => true);
  // Cookie-Banner: Regeln für diese Seite, Antwort «nur nötige Cookies»
  ipcMain.handle('lumen-cookies', (e, url) => {
    const wc = e.sender;
    if (!laden().cookies || !aktivFuer(wc) || typeof url !== 'string' || !/^https?:/.test(url) || cookieSelbst(url) || cookieSelbst(wc.getURL()) || istPruefung(url) || anmeldeSeite(url) || zahlungsSeite(url) || !regeln() || !eng()) return null;
    const isTop = !e.senderFrame || e.senderFrame === wc.mainFrame;
    try {
      return {
        config: { enabled: true, autoAction: 'optOut', disabledCmps: [], enablePrehide: true, enableCosmeticRules: true, enableGeneratedRules: true, enableHeuristicDetection: true, enablePopupMutationObserver: true, detectRetries: 20, isMainWorld: false, prehideTimeout: 2000, heuristicMode: 'tier1', logs: { lifecycle: false, rulesteps: false, detectionsteps: false, evals: false, errors: false, messages: false, waits: false } },
        rules: { autoconsent: [], compact: B.filterCompactRules(regeln(), { url, mainFrame: isTop }) }
      };
    } catch { return null; }
  });
  ipcMain.handle('lumen-cookies-eval', async (e, id) => {
    if (!laden().cookies || !aktivFuer(e.sender) || !B || typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(B.evalSnippets, id)) return false;
    const fr = e.senderFrame; if (!fr) return false;
    try { return await fr.executeJavaScript('(' + B.evalSnippets[id].toString() + ')()', true); } catch { return false; }
  });
  // Ablehnen ging nicht (unbekannter Hinweis): dann wenigstens ausblenden, mit den Cookie-Listen (EasyList Cookie, uBlock Origin)
  ipcMain.handle('lumen-cookies-rest', (e, url, f) => {
    const wc = e.sender;
    if (!laden().cookies || !aktivFuer(wc) || typeof url !== 'string' || cookieSelbst(url) || cookieSelbst(wc.getURL()) || anmeldeSeite(url) || !cEng() || !f || typeof f !== 'object') return;
    try {
      const p = B.parse(url), arr = a => Array.isArray(a) ? a.filter(x => typeof x === 'string').slice(0, 8000) : [];
      const basis = { domain: p.domain || '', hostname: p.hostname || '', url, getExtendedRules: false };
      const a = cookieEngine.getCosmeticsFilters({ ...basis, getBaseRules: true, getInjectionRules: false, getRulesFromHostname: true, getRulesFromDOM: false });
      const b = cookieEngine.getCosmeticsFilters({ ...basis, classes: arr(f.classes), ids: arr(f.ids), hrefs: [], getBaseRules: false, getInjectionRules: false, getRulesFromHostname: false, getRulesFromDOM: true });
      const st = [a, b].filter(x => x.active !== false).map(x => x.styles).join('\n');
      if (st.trim()) wc.insertCSS(st, { cssOrigin: 'user' }).catch(() => {});
    } catch {}
  });
  ipcMain.on('lumen-cookies-fertig', e => { if (aktivFuer(e.sender)) zaehle('cookies'); });
}

const info = url => {
  const p = laden();
  return { an: p.an, cookies: p.cookies, heuteWerbung: zaehler.tag === new Date().toISOString().slice(0, 10) ? zaehler.werbung : 0, heuteCookies: zaehler.tag === new Date().toISOString().slice(0, 10) ? zaehler.cookies : 0, summe: p.summe, host: url ? hostVon(url) : '', cookieSelbst: url ? cookieSelbst(url) : false, ausnahme: url ? ausnahme(url) : false, ausnahmen: p.ausnahmen.slice(), bereit: !!eng() };
};
function setzen(k, v, url) {
  const p = laden();
  if (k === 'an') p.an = !!v;
  else if (k === 'cookies') p.cookies = !!v;
  else if (k === 'seite') { const h = hostVon(url); if (!h) return; p.ausnahmen = p.ausnahmen.filter(a => a !== h); if (!v) p.ausnahmen.push(h); }
  else if (k === 'entfernen') p.ausnahmen = p.ausnahmen.filter(a => a !== v);
  else if (k === 'cookieSeite') { const h = hostVon(url); if (!h) return; p.cookieAus = p.cookieAus.filter(a => a !== h); if (v) p.cookieAus.push(h); }
  speichern();
}

module.exports = { istPruefung, sicherHost, zahlungsSeite, setup, netz, info, setzen, aktivFuer };
