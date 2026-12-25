// App-Store-Regeln, die sich am Code ablesen lassen: Was ins iPhone-Paket kommt, welche Schnittstellen und fremden
// Adressen die App benutzt. Jede Prüfung nennt die Regel (Stand der Richtlinien: .github/workflows/appstore-regeln.yml).
// Aufruf: node test/iphone-paket-test.js   (braucht python3)
const assert = require('assert'), fs = require('fs'), path = require('path');
const { bauen, REPO, IOS } = require('./iphone-paket.js');
const lies = f => fs.readFileSync(f, 'utf8');
const dateien = (d, muster) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? dateien(path.join(d, e.name), muster) : muster.test(e.name) ? [path.join(d, e.name)] : []);
const fehler = [];
const pruefe = (name, fn) => { try { fn(); console.log('✓ ' + name); } catch (e) { fehler.push(name); console.log('✗ ' + name + '\n  ' + e.message.split('\n').slice(0, 14).join('\n  ')); } };
const ohneKommentar = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'])\/\/.*$/gm, '$1');
const swift = ['Lumen', 'LumenWidgets', 'LumenSperrliste'].flatMap(d => dateien(path.join(IOS, d), /\.swift$/)).map(f => [path.relative(IOS, f), lies(f)]);
const code = swift.map(([f, s]) => [f, ohneKommentar(s)]);

pruefe('2.5.1: nur dokumentierte Schnittstellen', () => {
  const verboten = [/rawValue\s*\+/, /object_setClass|objc_allocateClassPair|class_addMethod|class_replaceMethod|method_exchangeImplementations/, /NSClassFromString|NSSelectorFromString|Selector\("_/, /\b_WK[A-Z]/, /"_[a-z][A-Za-z]+:?"\s*\)/, /(App-Prefs|prefs):/i, /dlopen|dlsym/, /\b(UIWebView|LSApplicationWorkspace)\b/];
  // Bewusste Ausnahme mit Begründung im Code: hält Links aus fremden Apps heraus, Firefox und DuckDuckGo nutzen dieselbe Zeile
  const erlaubt = 'WKNavigationActionPolicy(rawValue: WKNavigationActionPolicy.allow.rawValue + 2) ?? .allow';
  const funde = []; let ausnahme = 0;
  for (const [f, s] of code) for (const [i, z] of s.split('\n').entries()) {
    if (z.includes(erlaubt)) { ausnahme++; continue; }
    for (const v of verboten) if (v.test(z)) funde.push(`${f}:${i + 1} ${z.trim().slice(0, 120)}`);
  }
  assert.deepStrictEqual(funde, []);
  assert(ausnahme <= 1, `die Ausnahme steht ${ausnahme}-mal im Code, erlaubt ist einmal`);
});

pruefe('2.5.9: Telefon, Nachrichten, FaceTime, Karten und Mail auf Webseiten sind nicht gesperrt', () => {
  const s = code.find(([f]) => /BrowserModel\.swift$/.test(f))[1], m = /static func appRueckweg[\s\S]*?let zu: Set<String> = \[([\s\S]*?)\]/.exec(s);
  assert(m, 'Sperrliste in appRueckweg nicht gefunden');
  const zu = [...m[1].matchAll(/"([^"]+)"/g)].map(x => x[1]);
  assert.deepStrictEqual(['tel', 'telprompt', 'sms', 'facetime', 'facetime-audio', 'maps', 'mailto'].filter(x => zu.includes(x)), []);
  for (const x of ['safari', 'googlechrome', 'firefox', 'youtube', 'instagram', 'tiktok', 'itms-apps', 'app-prefs']) assert(zu.includes(x), x + ' muss gesperrt bleiben (Schutz)');
});

pruefe('5.1.1 und 5.1.2: jede fremde Adresse ist bekannt und steht in der Datenschutzerklärung', () => {
  // Wort, das in DATENSCHUTZ.md stehen muss. «-»: Lumen schickt dort nichts von selbst hin (nur ein Link, den man selbst antippt, oder ein Vergleich)
  const bekannt = JSON.parse(lies(path.join(__dirname, 'iphone-adressen.json')));
  const ds = lies(path.join(REPO, 'DATENSCHUTZ.md')), da = new Set(), neu = new Set();
  for (const [f, s] of code) for (const m of s.matchAll(/https?:\/\/([a-zA-Z0-9.-]+\.[a-z]{2,})/g)) { da.add(m[1]); if (!(m[1] in bekannt)) neu.add(m[1] + ' (' + f + ')'); }
  assert.deepStrictEqual([...neu], [], 'neue Adresse: Datenschutzerklärung prüfen, dann in test/iphone-adressen.json eintragen');
  for (const [h, wort] of Object.entries(bekannt)) {
    if (wort !== '-') assert(da.has(h), h + ' kommt im Code nicht mehr vor: aus iphone-adressen.json nehmen, Datenschutzerklärung prüfen');
    if (wort !== '-') assert(ds.includes(wort), `DATENSCHUTZ.md nennt «${wort}» nicht (${h})`);
  }
  // Mitteilungsdienste der Sofort-Meldungen stehen ohne https:// im Code (WebPush.swift): Jeder Anbieter muss in der Tabelle der Empfänger stehen
  const anbieter = { 'push.apple.com': 'Apple', 'fcm.googleapis.com': 'Google', 'android.googleapis.com': 'Google', 'push.services.mozilla.com': 'Mozilla', 'notify.windows.com': 'Microsoft' };
  const dienste = [.../static let dienste = \[([^\]]+)\]/.exec(code.find(([f]) => /WebPush\.swift$/.test(f))[1])[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
  const zeile = ds.split('\n').find(z => z.startsWith('| Sofort-Meldungen an die Vertrauensperson')); assert(dienste.length && zeile);
  for (const d of dienste) assert(anbieter[d] && zeile.includes(anbieter[d]), `Mitteilungsdienst ${d}: Anbieter hier und in der Tabelle in DATENSCHUTZ.md eintragen`);
});

pruefe('5.1.1: Datenschutz-Manifest passt zum Code und zum Label', () => {
  const m = lies(path.join(IOS, 'Lumen', 'PrivacyInfo.xcprivacy')).replace(/<!--[\s\S]*?-->/g, ''), alles = code.filter(([f]) => /^Lumen[\\/]/.test(f)).map(x => x[1]).join('\n');
  assert(/<key>NSPrivacyTracking<\/key>\s*<false\/>/.test(m), 'kein Tracking');
  // Muss zu angaben-fuer-apple.md und zum Label in App Store Connect passen: Ändert sich etwas, beides nachführen
  assert.deepStrictEqual([...m.matchAll(/<string>NSPrivacyCollectedDataType(?!Purpose)([A-Za-z]+)<\/string>/g)].map(x => x[1]).sort(), ['BrowsingHistory', 'CustomerSupport', 'EmailAddress', 'OtherDiagnosticData', 'OtherUserContent']);
  const brauchen = { UserDefaults: /UserDefaults/, FileTimestamp: /modificationDate|creationDate|contentModificationDate|\.creationDateKey/, SystemBootTime: /systemUptime|mach_absolute_time/, DiskSpace: /volumeAvailableCapacity|systemFreeSize|attributesOfFileSystem/, ActiveKeyboards: /activeInputModes/ };
  for (const [k, r] of Object.entries(brauchen)) assert.strictEqual(m.includes('NSPrivacyAccessedAPICategory' + k), r.test(alles), `Manifest und Code passen nicht zusammen: ${k}`);
  assert(!/ASIdentifierManager|ATTrackingManager|AdSupport|FirebaseAnalytics|GoogleAnalytics|Sentry|Crashlytics/.test(alles), 'fremde Messdienste');
});

pruefe('5.1.1 (ii): jede Berechtigung hat einen Zwecktext in vier Sprachen', () => {
  const plist = lies(path.join(IOS, 'Lumen-Info.plist')) + lies(path.join(IOS, 'Lumen.xcodeproj', 'project.pbxproj')), x = JSON.parse(lies(path.join(IOS, 'Lumen', 'InfoPlist.xcstrings'))).strings;
  const da = [...new Set([...plist.matchAll(/NS[A-Za-z]+UsageDescription/g)].map(m => m[0]))];
  assert(da.length >= 5, 'Zwecktexte nicht gefunden');
  for (const k of da) for (const l of ['de', 'en', 'fr', 'it']) assert(x[k] && x[k].localizations && x[k].localizations[l] && x[k].localizations[l].stringUnit.value.length > 20, `${k}: Text auf ${l} fehlt`);
});

const paket = bauen(), W = paket.web;
try {
  pruefe('Paket lässt sich bauen, alle Mac-Texte sind ersetzt', () => {
    assert(paket.ok, paket.text.slice(-1500));
    assert.deepStrictEqual(paket.text.split('\n').filter(z => z.startsWith('Hinweis')), [], 'mac-seiten-uebernehmen.py findet einen Text nicht mehr: dort anpassen');
  });
  const seiten = dateien(W, /\.(html|js|mjs)$/).map(f => [path.relative(W, f), lies(f)]);
  pruefe('2.1, 2.3.1, 2.5.19: nichts Angekündigtes, Ruhendes oder nur für den Mac', () => {
    const p = seiten.find(([f]) => f === 'programm.html')[1];
    assert(!/In Vorbereitung|baldListe|>Bald</.test(p), 'programm.html kündigt Kurse an');
    const s = seiten.find(([f]) => f === 'symbole.js')[1], g = s.slice(s.indexOf('LUMEN_GRUPPEN ='), s.indexOf('LUMEN_NUR_SUCHE'));
    for (const k of ['sprachassistent', 'sicherung']) assert(!g.includes(`['${k}'`), 'symbole.js: ' + k + ' gibt es am iPhone nicht');
    const namen = new Set(seiten.map(x => x[0])), tot = []; // die Ausnahmen unten öffnen eine Webseite oder eine Ansicht in Swift
    for (const [, k] of g.matchAll(/\['([a-z]+)', '/g)) if (!namen.has(k + '.html') && !['mail', 'whatsapp', 'telegram', 'threema', 'zoom', 'nachrichten'].includes(k)) tot.push(k);
    assert.deepStrictEqual(tot, [], 'Werkzeug ohne Seite im Paket');
    for (const f of ['assistent.js', 'sprachassistent.html', 'sicherung.html', 'settings.html', 'browser.js']) assert(!namen.has(f), f + ' gehört nicht ins iPhone-Paket');
  });
  pruefe('2.3.10 und 2.4.4: keine fremden Plattformen, kein Mac-Wortlaut, kein Rat zum Neustart', () => {
    const funde = [], html = seiten.filter(([f]) => /^[^/\\]+\.html$/.test(f));
    for (const [f, roh] of html) {
      const s = roh.replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
      for (const m of s.matchAll(/.{0,40}\b(Windows|Android|Google Play|Microsoft Store)\b.{0,30}/g)) if (!(f === 'datenschutz.html' && /Firebase/.test(m[0]))) funde.push(f + ': ' + m[0]);
    }
    for (const [f, roh] of seiten.filter(([f]) => /^begleiten-(app|sprachen)\.js$/.test(f))) for (const m of ohneKommentar(roh).matchAll(/.{0,40}(Android|Google Play|Play Store|Family Link).{0,30}/g)) funde.push(f + ': ' + m[0]);
    const texte = seiten.filter(([f]) => /^[^/\\]+\.(html|js)$/.test(f) && !/^datenschutz|\.(en|fr|it)\.|-sprachen/.test(f));
    for (const [f, roh] of texte) for (const m of ohneKommentar(roh).matchAll(/.{0,40}(Neustart des (Mac|iPhone)|starte dein(en|) (Mac|iPhone) neu|auf diesem Mac nicht|mit Touch ID (oder|statt|geschützt)|⌘-Klick).{0,30}/g)) funde.push(f + ': ' + m[0]);
    // Der Mac-Satz im gemeinsamen sicherungshinweis.js steht im Zweig, der am iPhone nie läuft
    assert.deepStrictEqual(funde.filter(x => !x.startsWith('sicherungshinweis.js')), []);
  });
  pruefe('5.2.2: YouTube-Werbeplätze bleiben unangetastet', () => {
    assert(!/ytd-ad-slot|masthead-ad|ytp-ad|ad-showing|promoted-/.test(seiten.find(([f]) => f === 'youtube.js')[1]));
  });
  pruefe('2.5.2: kein nachgeladener Programmcode', () => {
    const funde = [];
    for (const [f, s] of seiten) for (const m of s.matchAll(/<script[^>]+src=["']https?:[^"']+|importScripts\(["']https?:[^"')]+|import\(["']https?:[^"')]+/g)) funde.push(f + ': ' + m[0]);
    assert.deepStrictEqual(funde, []);
  });
  pruefe('Verschlüsselung: nur Apples Bausteine (Angabe zur Exportkontrolle, Frankreich)', () => {
    const funde = [];
    for (const [f, s] of seiten) for (const w of ['ARCFourCipher', 'AES128Cipher', 'AES256Cipher', 'AESBaseCipher', 'CryptoJS', 'nacl.secretbox', 'chacha20', 'scryptSync']) if (s.includes(w)) funde.push(f + ': ' + w);
    assert.deepStrictEqual(funde, []);
    assert(!code.some(([, s]) => /\bimport (CryptoSwift|Sodium|OpenSSL)\b|func scrypt|func salsa20/i.test(s)), 'eigene Verschlüsselung in Swift');
  });
  pruefe('Symbole: keine SVG-Filter (WebKit liess am iPad Teile davon weg), sonst alles da', () => {
    const laden = q => { const w = {}; new Function('window', 'document', q)(w, { getElementById: () => ({}), addEventListener: () => {} }); return w.LUMEN_APPSYM; };
    const da = laden(seiten.find(([f]) => path.basename(f) === 'symbole.js')[1]), mac = laden(lies(path.join(REPO, 'mac-app/ui/symbole.js')));
    assert(Object.keys(da).length > 35);
    for (const [k, x] of Object.entries(da)) {
      assert(!/filter/i.test(x), k + ' benutzt noch einen Filter');
      assert.strictEqual((x.match(/<g[ >]/g) || []).length, (x.match(/<\/g>/g) || []).length, k + ': Gruppen gehen nicht auf');
      for (const t of (mac[k].match(/ d="[^"]+"/g) || [])) assert(x.includes(t), k + ': Teil fehlt');
    }
  });
} finally { paket.weg(); }
if (fehler.length) { console.error('Nicht bestanden: ' + fehler.join(' · ')); process.exit(1); }
console.log('iPhone-Paket: ok');
