// Prüft, ob jeder deutsche Text in Lumen auch englisch, französisch und italienisch da ist.
//   node mac-app/build/sprachen/pruefen.js                 Bericht, Fehlercode 1 bei Lücken
//   node mac-app/build/sprachen/pruefen.js --bestaetigen   nach dem Übersetzen grosser Texte (Website, Inhalte): neuer Stand gilt
//   node mac-app/build/sprachen/pruefen.js --json          fehlende Texte als JSON (Vorlage zum Übersetzen)
// Braucht acorn und jsdom (NODE_PATH); in der App selbst wird nichts davon gebraucht.
// ausnahmen.json: ueberall/datei = kein Text für Menschen, Eigenname oder Bruchstück eines ganzen Satzes, der im Wörterbuch steht;
// gleich = in dieser Sprache gleich geschrieben wie auf Deutsch; ohneDateien = eigene Sprachlogik, Bibliothek oder Suchwörter.
'use strict';
const S = require('./sammeln.js');
const { fs, path, norm, L3 } = S;
const crypto = require('crypto'), vm = require('vm');
const R = path.join(__dirname, '..', '..', '..'), M = path.join(R, 'mac-app'), UI = path.join(M, 'ui');
const lies = f => fs.readFileSync(path.join(R, f), 'utf8').replace(/\r\n/g, '\n');
const da = f => fs.existsSync(path.join(R, f));
const AUS = JSON.parse(lies('mac-app/build/sprachen/ausnahmen.json'));
const STAND = 'mac-app/build/sprachen/stand.json';
const ueberall = new Set(AUS.ueberall), nurIn = AUS.datei;
const erlaubt = (f, k) => ueberall.has(k) || (nurIn[f] || []).includes(k);

const fehler = [];                    // { art, wo, text, sprachen }
const melde = (art, wo, text, sprachen = L3) => fehler.push({ art, wo, text, sprachen });

// ---------- 1. Wörterbücher ----------
const T = Object.fromEntries(L3.map(l => [l, JSON.parse(lies(`mac-app/i18n/${l}.json`))]));
const teile = lies('iphone-app/Werkzeuge/iphone-texte.txt').split('\n').filter(z => z.trim() && !z.startsWith('#')).map(z => z.split(' || ').map(x => x.trim()));
const zahl = (s, re) => (s.match(re) || []).sort().join();
function woerterbuch(name, D) {
  const alle = new Set(L3.flatMap(l => Object.keys(D[l]).filter(k => typeof D[l][k] === 'string')));
  for (const k of alle) {
    const ohne = L3.filter(l => D[l][k] === undefined);
    // Gleich wie Deutsch darf fehlen: der Text erscheint dann unverändert (z. B. «Filter» auf Englisch). Das prüft Teil 2.
    if (ohne.length && ohne.length < 3 && S.deutsch(k) && !S.rauschen(k) && k.length > 25) melde('Wörterbuch', name, k, ohne);
    for (const l of L3) {
      const v = D[l][k]; if (v === undefined) continue;
      if (!v.trim()) melde('Leere Übersetzung', name, k, [l]);
      const soll = new Set(k.match(/\{\w\}|%@|%lld/g) || []);
      for (const p of v.match(/\{\w\}|%@|%lld/g) || []) if (!soll.has(p)) melde('Platzhalter gibt es im Deutschen nicht', name, k, [l]);
      if ((v.match(/#/g) || []).length > (k.match(/#/g) || []).length) melde('Zu viele # in der Übersetzung', name, k, [l]);
      if (zahl(v, /<\/?[a-z]+/gi) !== zahl(k, /<\/?[a-z]+/gi) && !erlaubt('auszeichnung', k)) melde('Andere Auszeichnung (<b>, <a> …)', name, k, [l]);
    }
  }
}
woerterbuch('mac-app/i18n', T);
for (const z of teile) if (z.length !== 4 || z.some(x => !x)) melde('Zeile braucht «Deutsch || Français || Italiano || English»', 'iphone-app/Werkzeuge/iphone-texte.txt', z.join(' || '));

// ---------- 2. Seiten und Skripte (Mac und iPhone) ----------
const Tios = Object.fromEntries(L3.map((l, i) => [l, { ...T[l], ...Object.fromEntries(teile.map(z => [z[0], z[[3, 1, 2][i]]])) }]));
const ctx = { window: {} }; ctx.self = ctx.window; ctx.globalThis = ctx.window;
vm.runInNewContext(lies('begleiter/sprachen.js'), ctx);
const Tb = Object.fromEntries(L3.map(l => [l, { ...T[l], ...(ctx.window.LUMEN_BEGLEITER_T || {})[l] }]));
const skripte = html => [...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
function dateiPruefen(f, u) {
  const src = lies(f), offen = new Map();
  const dazu = (l, liste) => { for (const k of liste) if (!(AUS.gleich[l] || []).includes(k) && !S.rauschen(k) && S.deutsch(k) && !erlaubt(f, k)) offen.set(k, [...(offen.get(k) || []), l]); };
  const js = f.endsWith('.html') ? skripte(src) : [src];
  const texte = js.flatMap(s => [...S.jsTexte(s, f).keys()]);
  for (const l of L3) {
    if (f.endsWith('.html')) dazu(l, u[l].seite(src));
    for (const s of texte) dazu(l, u[l].text(s, /main\.js$|\/lib\//.test(f)));
  }
  for (const [k, l] of offen) melde('Übersetzung fehlt', f, k, [...new Set(l)]);
}
const macher = D => Object.fromEntries(L3.map(l => [l, new S.Uebersetzer(l, D[l])]));
const liste = (ordner, re) => fs.readdirSync(path.join(R, ordner)).filter(n => re.test(n)).sort().map(n => ordner + '/' + n);
const ohne = new Set(AUS.ohneDateien);
const eigene = f => /\.(en|fr|it)\.js$/.test(f) || (f.endsWith('.js') && da(f.replace(/\.js$/, '.en.js'))); // eigene Datei je Sprache: Teil 4
let u = macher(T);
for (const f of [...liste('mac-app/ui', /\.(html|js)$/), 'mac-app/main.js', ...liste('mac-app/lib', /\.js$/), ...liste('mac-app/build', /-src\.js$/)])
  if (!eigene(f) && !ohne.has(f)) dateiPruefen(f, u);
u = macher(Tios);
for (const f of liste('iphone-app/WebEigen', /\.(html|js)$/)) if (!ohne.has(f)) dateiPruefen(f, u);
u = macher(Tb);
for (const f of ['begleiter/index.html', 'begleiter/app.js', 'begleiter/sw.js']) dateiPruefen(f, u);

// ---------- 3. iPhone (Swift) ----------
const XC = JSON.parse(lies('iphone-app/Lumen/Localizable.xcstrings')).strings;
const wert = (k, l) => { const e = XC[k]?.localizations?.[l]; return (e?.stringUnit || e?.variations?.device?.other?.stringUnit)?.value; }; // «other»: Texte mit eigener iPad-Fassung
const form = s => norm(s.replace(/\\\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|%(?:\d\$)?(?:@|lld|ld|d)|\{\d\}/g, '¤'));
const xc = Object.fromEntries(L3.map(l => [l, new Set(Object.keys(XC).filter(k => wert(k, l)).map(form))]));
const wb = Object.fromEntries(L3.map(l => [l, new Set(Object.keys(Tios[l]).map(form))]));
{ // Localizable.xcstrings entsteht aus native-texte.txt (Werkzeuge/native-texte.py)
  const q = lies('iphone-app/Werkzeuge/native-texte.txt').split('\n').filter(z => z && !z.startsWith('#')).map(z => z.split('|'));
  const kq = new Set(q.map(z => z[0]));
  for (const z of q) { if (z.length !== 4 || z.some(x => !x.trim())) melde('Zeile braucht «Deutsch|Français|Italiano|English»', 'iphone-app/Werkzeuge/native-texte.txt', z.join('|'));
    else ['fr', 'it', 'en'].forEach((l, i) => { if (wert(z[0], l) !== z[i + 1]) melde('Localizable.xcstrings ist veraltet: python3 iphone-app/Werkzeuge/native-texte.py', 'iphone-app/Werkzeuge/native-texte.txt', z[0], [l]); }); }
  for (const k in XC) if (!kq.has(k)) melde('Steht nur in Localizable.xcstrings, gehört in native-texte.txt', 'iphone-app/Lumen/Localizable.xcstrings', k);
}
const ANZEIGE = /(?:\b(?:Text|Button|Label|Toggle|Picker|Section|TextField|SecureField|Link|Menu|Stepper|DatePicker|ProgressView|LabeledContent|DisclosureGroup|showToast|MailFehler)|\.(?:navigationTitle|alert|confirmationDialog|accessibilityLabel|accessibilityHint|help|t|text)|localized:)\(?\s*$/;
const SWIFTUI = /(?:\b(?:Text|Button|Label|Toggle|Picker|Section|TextField|SecureField|Link|Menu|Stepper|DatePicker|ProgressView|LabeledContent|DisclosureGroup)|\.(?:navigationTitle|alert|confirmationDialog|accessibilityLabel|accessibilityHint)|String\(localized:)\(?\s*$/;
for (const f of liste('iphone-app/Lumen', /\.swift$/)) {
  if (ohne.has(f)) continue;
  const src = lies(f).replace(/"""[\s\S]*?"""/g, m => '\n'.repeat(m.split('\n').length - 1)).replace(/^\s*\/\/.*$/gm, '');
  for (const m of src.matchAll(/"((?:\\\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|\\.|[^"\\\n])*)"/g)) {
    const roh = m[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\u\{([0-9A-Fa-f]+)\}/g, (_, h) => String.fromCodePoint(parseInt(h, 16)));
    const k = form(roh), vor = src.slice(Math.max(0, m.index - 60), m.index);
    if (!/\p{L}{2,}/u.test(k.replace(/¤/g, ''))) continue;
    const zeigt = ANZEIGE.test(vor);
    if (!zeigt && (!/ /.test(k) || S.rauschen(k))) continue;
    if (!S.deutsch(k) && !(zeigt && / /.test(k))) continue;
    if (/(?:print|contains|hasPrefix|hasSuffix|evaluateScript|range\(of:|systemName:|systemImage:|options:)\(?\s*$/.test(vor)) continue;
    // Direkt in SwiftUI geschriebene Texte sucht iOS nur in Localizable.xcstrings, I18n.t(…) nur im Wörterbuch.
    const nur = SWIFTUI.test(vor) ? [xc] : /\bI18n\.(?:t|satz)\(\s*$/.test(vor) ? [wb] : [xc, wb];
    const fehlt = L3.filter(l => !nur.some(w => w[l].has(k) || (/:$/.test(k) && w[l].has(k + ' ¤'))));
    if (fehlt.length && !erlaubt(f, k)) melde('Übersetzung fehlt', f, k, fehlt);
  }
}

// ---------- 4. Grosse Texte mit eigener Datei je Sprache (Heilige, Gedanken, Website …) ----------
// Gleicher Aufbau wie Deutsch, und der deutsche Text darf sich nicht ändern, ohne dass die Übersetzungen nachgezogen
// und mit --bestaetigen abgenommen sind.
const kurz = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const paare = [];
for (const f of [...liste('mac-app/ui', /\.(js|json)$/)]) { const e = path.extname(f), en = f.slice(0, -e.length) + '.en' + e; if (!/\.(en|fr|it)\.\w+$/.test(f) && da(en)) paare.push([f, l => f.slice(0, -e.length) + '.' + l + e]); }
for (const f of liste('website/src', /\.html$/)) paare.push([f, l => f.replace('website/src/', `website/src/${l}/`)]);
const daten = f => { if (f.endsWith('.json')) return JSON.parse(lies(f)); const w = {}; vm.runInNewContext(lies(f), { window: w, self: w, globalThis: w }); return w; };
const aufbau = (x, p = '') => Array.isArray(x) ? x.flatMap((v, i) => aufbau(v, p + '/' + i)) : x && typeof x === 'object' ? Object.keys(x).flatMap(k => aufbau(x[k], p + '/' + k)) : [p + (typeof x === 'string' && x.trim() ? '=t' : '')];
const geruest = html => [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(h[1-6]|p|li|section|details|summary|table|tr|img|video|button|form|input|label)\b/g)].map(m => m[1]).join(' ');
const alt = da(STAND) ? JSON.parse(lies(STAND)) : {}, neu = {};
for (const [de, zu] of paare) {
  const h = kurz(lies(de)); neu[de] = { de: h };
  for (const l of L3) {
    const f = zu(l); if (!da(f)) { melde('Datei fehlt', f, 'Übersetzung von ' + de, [l]); continue; }
    neu[de][l] = kurz(lies(f));
    if (de.endsWith('.html')) { if (geruest(lies(de)) !== geruest(lies(f)) && !erlaubt('aufbau', f)) melde('Anderer Aufbau als Deutsch', f, de, [l]); }
    else {
      const a = aufbau(daten(de)), b = new Set(aufbau(daten(f))), weg = a.filter(x => !b.has(x));
      if (weg.length && !erlaubt('aufbau', f)) melde('Einträge fehlen', f, weg.slice(0, 5).join(', ') + (weg.length > 5 ? ` … (${weg.length})` : ''), [l]);
    }
    if (alt[de] && alt[de].de !== h && alt[de][l] === neu[de][l]) melde('Deutsch geändert, Übersetzung nicht (danach --bestaetigen)', f, de, [l]);
  }
  if (!alt[de] || alt[de].de !== h) { if (!process.argv.includes('--bestaetigen') && !fehler.some(e => e.text === de)) melde('Neuer Stand noch nicht bestätigt (--bestaetigen)', de, de); }
}

// ---------- 5. Schreibweise ----------
// Deutsch: Schweizer Schreibweise (ss statt ß). Bibel und Gebete haben ihren eigenen Wortlaut.
const ALLE = [...liste('mac-app/ui', /\.(html|js|json)$/), 'mac-app/main.js', ...liste('mac-app/lib', /\.js$/), ...liste('iphone-app/Lumen', /\.swift$/), ...liste('begleiter', /\.(html|js)$/), ...liste('website/src', /\.html$/), 'DATENSCHUTZ.md', 'IMPRESSUM.md', 'NUTZUNGSBEDINGUNGEN.md'];
for (const f of ALLE) {
  if (ohne.has(f) || AUS.mitEszett.includes(f) || /\.(en|fr|it)\.\w+$/.test(f)) continue;
  for (const m of lies(f).matchAll(/[\p{L}-]*ß[\p{L}-]*/gu)) if (!erlaubt(f, m[0]) && !erlaubt('ß', m[0])) melde('Schweizer Schreibweise: ss statt ß', f, m[0], ['de']);
}
const US = /\b(colou?rize|color(?!-)|favorites?|center(?!:)|recognize[ds]?|organize[ds]?|customize[ds]?|personalize[ds]?|synchronize[ds]?|canceled|behavior|license[ds]? agreement|gray)\b/i;
for (const [k, v] of Object.entries(T.en)) if (typeof v === 'string' && US.test(v.replace(/<[^>]*>/g, '')) && !erlaubt('en', k)) melde('Britische Schreibweise: ' + v.replace(/<[^>]*>/g, '').match(US)[0], 'mac-app/i18n', k, ['en']);

// Anführungszeichen von <q> kommen aus ui/i18n.js (--zitat), sonst stehen in jeder Sprache die deutschen
for (const f of [...liste('mac-app/ui', /\.(html|css)$/), ...liste('iphone-app/WebEigen', /\.(html|css)$/)]) for (const m of lies(f).matchAll(/quotes:\s*["'][^;}]*/g)) melde('Feste Anführungszeichen, richtig: quotes:var(--zitat,"«" "»")', f, m[0]);
// Website: gibt es ein Bild in dieser Sprache, muss die Seite es zeigen
for (const l of L3) for (const f of liste('website/src/' + l, /\.html$/)) for (const m of lies(f).matchAll(/img\/([\w-]+)\.(jpg|png|mp4)/g)) if (da(`website/img/${m[1]}-${l}.${m[2]}`)) melde('Bild ist deutsch, es gibt eins in dieser Sprache', f, m[0], [l]);

// ---------- Bericht ----------
if (process.argv.includes('--bestaetigen')) { fs.writeFileSync(path.join(R, STAND), JSON.stringify(neu, null, 1) + '\n'); for (let i = fehler.length - 1; i >= 0; i--) if (/bestaetigen/.test(fehler[i].art)) fehler.splice(i, 1); console.log('Stand bestätigt: ' + STAND); }
if (process.argv.includes('--json')) { console.log(JSON.stringify(fehler, null, 1)); process.exit(0); }
const gruppen = {};
for (const e of fehler) (gruppen[e.art] = gruppen[e.art] || []).push(e);
for (const a in gruppen) { console.log(`\n${a} (${gruppen[a].length})`); for (const e of gruppen[a]) console.log(`  ${e.wo} [${e.sprachen.join(' ')}]  ${e.text.slice(0, 200)}`); }
if (fehler.length) {
  console.log(`\n${fehler.length} Stellen. Neue Texte in mac-app/i18n/{en,fr,it}.json (iPhone-eigene: iphone-app/Werkzeuge/iphone-texte.txt bzw. native-texte.txt,\nBegleiter: begleiter/sprachen.js) übersetzen. Kein Text für Menschen? Dann in mac-app/build/sprachen/ausnahmen.json eintragen.`);
  process.exit(1);
}
console.log('Sprachen: alle Texte sind auf Deutsch, Englisch, Französisch und Italienisch da.');
