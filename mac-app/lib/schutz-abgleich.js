// Schutz zwischen Geräten abgleichen (2.22): Standardmässig gilt auf Mac und iPhone derselbe Schutz.
// Was ein anderes Gerät strenger gemacht hat, gilt hier sofort. Was dort lockerer wurde, wartet hier,
// bis die Vertrauensperson es mit ihrem Passwort übernimmt. Das Passwort selbst wird nie abgeglichen.
// Ohne require: dieselbe Datei läuft am iPhone in JavaScriptCore (Werkzeuge/mac-seiten-uebernehmen.py).

// Art je Feld: an = true ist strenger · mehr = Liste, mehr Einträge sind strenger · weniger = Liste, weniger sind strenger
// minuten = kleinere Zahl ist strenger (0 = aus, also am lockersten) · wert = keine Richtung, jede Änderung zählt als Lockern
const FELDER = {
  enabled: 'an', blockDomains: 'an', blockExtended: 'an', blockKeywords: 'an', safeSearch: 'an', imageFilter: 'an',
  bildschirmPruefung: 'an', messengerPruefen: 'an', videoFilter: 'an', textFilter: 'an', strict: 'an', focusGuard: 'an', youtubeRuhig: 'an', riskLearning: 'an', versuchePause: 'an',
  allowlist: 'weniger', blocklist: 'mehr', focusSites: 'mehr', messenger: 'weniger',
  kurzInstagram: 'minuten', kurzFacebook: 'minuten', kurzYoutube: 'minuten', focusMinutes: 'minuten', focusLongMinutes: 'minuten', atemAb: 'minuten', atemSeiten: 'mehr',
  eveningFrom: 'wert', eveningTo: 'wert', shopMode: 'wert', dienstRegeln: 'wert', modus: 'wert',
  // nur Mac (am iPhone mitgetragen, aber nicht angewendet)
  systemWide: 'an', vpnSperren: 'an', fremdeBrowserSperren: 'an', telegramNurKontakte: 'an',
  blockedApps: 'mehr', appAusnahmen: 'weniger', telegramFrei: 'weniger', browserMinutes: 'minuten',
  quietFrom: 'wert', quietTo: 'wert', appLimits: 'wert',
  // nur iPhone
  blockMediaDownloads: 'an'
};
const NUR_MAC = ['systemWide', 'vpnSperren', 'fremdeBrowserSperren', 'telegramNurKontakte', 'blockedApps', 'appAusnahmen', 'telegramFrei', 'browserMinutes', 'quietFrom', 'quietTo', 'appLimits'];
const NUR_IPHONE = ['blockMediaDownloads'];
const BEKANNT = {
  mac: Object.keys(FELDER).filter(k => !NUR_IPHONE.includes(k)),
  iphone: Object.keys(FELDER).filter(k => !NUR_MAC.includes(k))
};
const DOMAINLISTEN = ['allowlist', 'blocklist', 'focusSites'];

function stabil(v) {
  if (Array.isArray(v)) return '[' + v.map(stabil).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + stabil(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
const gleich = (a, b) => stabil(a) === stabil(b);

// Werte von einem anderen Gerät sind fremde Daten: Typ und Grösse prüfen. Gibt undefined zurück, wenn unbrauchbar.
function sauber(k, v) {
  const art = FELDER[k];
  if (!art) return undefined;
  if (art === 'an') return typeof v === 'boolean' ? v : undefined;
  if (art === 'minuten') { const n = Math.round(+v); return Number.isFinite(n) && n >= 0 ? Math.min(n, 1440) : undefined; }
  if (art === 'mehr' || art === 'weniger') {
    if (!Array.isArray(v)) return undefined;
    const raus = [];
    for (const x of v) {
      if (typeof x !== 'string') continue;
      let t = x.trim().slice(0, 253);
      if (DOMAINLISTEN.includes(k)) t = t.toLowerCase();
      if (t && !raus.includes(t)) raus.push(t);
      if (raus.length >= 5000) break;
    }
    return raus.sort();
  }
  // wert
  if (k === 'eveningFrom' || k === 'eveningTo' || k === 'quietFrom' || k === 'quietTo') return typeof v === 'string' && /^(\d{1,2}:\d{2})?$/.test(v) ? v : undefined;
  if (k === 'shopMode') return typeof v === 'boolean' ? v : undefined;
  if (k === 'modus') return v === 'glaube' || v === 'kampf' ? v : undefined;
  if (k === 'dienstRegeln') {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
    const o = {};
    for (const [d, r] of Object.entries(v).slice(0, 300)) if (/^[a-z0-9.-]{2,80}$/.test(d) && typeof r === 'string' && /^[a-z]{1,20}$/.test(r)) o[d] = r;
    return o;
  }
  if (k === 'appLimits') {
    if (!Array.isArray(v)) return undefined;
    return v.filter(l => l && typeof l.app === 'string' && l.app.trim()).slice(0, 200)
      .map(l => ({ app: l.app.trim().slice(0, 120), minutes: Math.max(0, Math.min(1440, Math.round(+l.minutes || 0))) }));
  }
  return undefined;
}

// Die abgeglichenen Felder aus den Einstellungen dieses Geräts (Mac: strictness → strict)
function auszug(einst, geraet) {
  const e = { ...(einst || {}) };
  if (geraet === 'mac' && !('strict' in e)) e.strict = e.strictness !== 'normal';
  const o = {};
  for (const k of BEKANNT[geraet] || []) { const v = sauber(k, e[k]); if (v !== undefined) o[k] = v; }
  return o;
}
// Abgeglichene Werte zurück in die Form dieses Geräts (nur bekannte Felder)
function fuerGeraet(werte, geraet) {
  const o = {};
  for (const k of BEKANNT[geraet] || []) { if (!(k in (werte || {}))) continue; const v = sauber(k, werte[k]); if (v !== undefined) o[k] = v; }
  if (geraet === 'mac' && 'strict' in o) { o.strictness = o.strict ? 'strict' : 'normal'; delete o.strict; }
  return o;
}

const minuten = n => n > 0 ? n : Infinity; // 0 = aus = am lockersten
// Der strengere von zwei Werten (bei «wert» gibt es keinen: dann bleibt a)
function strengster(k, a, b) {
  if (a === undefined) return b;
  if (b === undefined) return a;
  switch (FELDER[k]) {
    case 'an': return a || b;
    case 'mehr': return [...new Set([...a, ...b])].sort();
    case 'weniger': return a.filter(x => b.includes(x));
    case 'minuten': { const m = Math.min(minuten(a), minuten(b)); return m === Infinity ? 0 : m; }
    default: return a;
  }
}

// Neue Werte gegen die geltenden teilen: was strenger ist, gilt sofort; was lockerer ist, wartet auf das Passwort.
// Gibt { sofort: {feld: wert}, offen: {feld: {neu, alt}} } zurück. alt = der Wert, der hier nach «sofort» gilt.
function teilen(neu, geltend) {
  const sofort = {}, offen = {};
  for (const k of Object.keys(neu || {})) {
    if (!FELDER[k]) continue;
    const n = sauber(k, neu[k]); if (n === undefined) continue;
    const g = geltend[k];
    if (gleich(n, g)) continue;
    const s = g === undefined ? n : strengster(k, g, n);
    if (!gleich(s, g)) sofort[k] = s;
    if (!gleich(s, n)) offen[k] = { neu: n, alt: s };
  }
  return { sofort, offen };
}

// Drei-Wege-Zusammenführung je Feld. pw(v) = Prüfwert (HMAC). Ohne gemeinsame Basis (erstes Verbinden) und wenn
// beide Seiten dasselbe Feld geändert haben, gilt der strengere Wert. Felder, die dieses Gerät nicht kennt, kommen von fern.
function zusammen(pw, l, f, b) {
  l = l || {}; f = f || {}; b = b || {};
  const ersteMal = !Object.keys(b).length, obj = {}, basis = {};
  for (const k of new Set([...Object.keys(l), ...Object.keys(f)])) {
    if (!FELDER[k]) continue;
    const lv = l[k], fv = sauber(k, f[k]);
    let w;
    if (lv === undefined) w = fv;
    else if (fv === undefined) w = lv;
    else {
      const hl = pw(lv), hf = pw(fv), hb = b[k] || null;
      if (hl === hf) w = lv;
      else if (!ersteMal && hl === hb) w = fv;
      else if (!ersteMal && hf === hb) w = lv;
      else w = FELDER[k] === 'wert' ? lv : strengster(k, lv, fv);
    }
    if (w === undefined) continue;
    obj[k] = w; basis[k] = pw(w);
  }
  return { obj: { v: 1, s: obj }, basis };
}

// Kurze Namen für die Liste «wartet auf das Passwort»
const NAMEN = {
  enabled: 'Schutz an', blockDomains: 'Sperrliste', blockExtended: 'Erweiterte Sperrliste', blockKeywords: 'Suchwörter sperren',
  safeSearch: 'Sichere Suche', imageFilter: 'Bildfilter', bildschirmPruefung: 'Bildschirm prüfen', videoFilter: 'Videofilter',
  textFilter: 'Textfilter', strict: 'Strenge Stufe', focusGuard: 'Atempause', youtubeRuhig: 'YouTube in Ruhe',
  riskLearning: 'Schwierige Zeiten lernen', versuchePause: 'Pause nach mehreren Versuchen', allowlist: 'Immer erlaubte Seiten', blocklist: 'Eigene gesperrte Seiten',
  focusSites: 'Ablenkende Seiten', messenger: 'Messenger', messengerPruefen: 'Bilder in Messengern erst nach der Prüfung', focusMinutes: 'Minuten bis zur Unterbrechung',
  focusLongMinutes: 'Minuten bis zur Pause', atemAb: 'Atempause ab', atemSeiten: 'Seiten mit Atempause', eveningFrom: 'Abendruhe ab', eveningTo: 'Abendruhe bis', shopMode: 'Einkaufen',
  kurzInstagram: 'Minuten für Reels auf Instagram', kurzFacebook: 'Minuten für Reels auf Facebook', kurzYoutube: 'Minuten für Shorts auf YouTube', dienstRegeln: 'Regeln für Dienste', modus: 'Ausrichtung', systemWide: 'Sperrliste für alle Apps', vpnSperren: 'VPN sperren',
  fremdeBrowserSperren: 'Andere Browser sperren', telegramNurKontakte: 'Telegram nur Kontakte', blockedApps: 'Gesperrte Apps',
  appAusnahmen: 'Erlaubte Apps', telegramFrei: 'Freigegebene Telegram-Kanäle', browserMinutes: 'Zeitlimit Browser',
  quietFrom: 'Sperrzeit ab', quietTo: 'Sperrzeit bis', appLimits: 'Zeitlimits für Apps', blockMediaDownloads: 'Downloads von Bildern und Filmen'
};

module.exports = { FELDER, BEKANNT, NAMEN, sauber, auszug, fuerGeraet, strengster, teilen, zusammen, gleich, stabil };
