// Prüft Lumen im Android-Emulator wie eine Person: einrichten, Schutz, Neustart, Update, Entfernen.
// Bedient die Lumen-Seiten über die WebView-Schnittstelle der Test-App und die Android-Seiten über uiautomator.
// Aufruf (aus emulator-test.sh): node emulator-pruefung.js <sprache, z. B. de-CH> <ausgabe-ordner>
// Mit LUMEN_FASSUNG=play für die Fassung aus Google Play: mit Zustimmungs-Hinweis, ohne eigene Updates, ohne Filter für das ganze Handy (VPN), Löschschutz nur auf dem Handy eines Kindes.
// «uiautomator dump» schaltet Bedienungshilfen kurz ab, auch den Lumen-Wächter. Darum nie benutzen, während der Schutz geprüft wird.
'use strict';
const { execFileSync, spawn } = require('child_process');
const fs = require('fs');
const [sprache = 'de-CH', aus = 'test-ergebnis'] = process.argv.slice(2);
const PKG = 'ch.lumenapp.lumen', L = sprache.slice(0, 2), PLAY = process.env.LUMEN_FASSUNG === 'play';
const warte = ms => new Promise(r => setTimeout(r, ms));
const adb = (...a) => { try { return execFileSync('adb', a, { timeout: 60000, maxBuffer: 5e7, stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { return String(e.stdout || '') + String(e.stderr || ''); } };
const sh = c => adb('shell', c);
let nr = 0;
const foto = n => { try { fs.writeFileSync(`${aus}/${L}-${String(++nr).padStart(2, '0')}-${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { timeout: 60000, maxBuffer: 5e7 })); } catch (e) { console.log('Foto', n, e.message); } };
// Kurze Videos für die Angaben bei Google Play (Bedienungshilfe). Gibt eine Funktion zum Beenden zurück
const film = n => {
  if (!PLAY) return async () => {};
  const p = spawn('adb', ['shell', 'screenrecord', '--time-limit', '170', '--bit-rate', '6000000', `/sdcard/${n}.mp4`], { stdio: 'ignore' }); p.on('error', () => {});
  return async () => { sh('pkill -2 screenrecord'); await warte(3000); adb('pull', `/sdcard/${n}.mp4`, `${aus}/${L}-film-${n}.mp4`); sh(`rm -f /sdcard/${n}.mp4`); try { p.kill(); } catch {} };
};
process.exitCode = 1; setInterval(() => {}, 1000); // bricht die Prüfung vorzeitig ab, gilt sie nie als bestanden
const ergebnisse = [];
const pruefe = (name, ok, dazu = '') => { ergebnisse.push([name, !!ok, dazu]); console.log((ok ? 'GUT    ' : 'FEHLER ') + name + (dazu ? '  (' + String(dazu).trim().slice(0, 200) + ')' : '')); };
async function bis(f, ms, takt = 1000) { const e = Date.now() + ms; let r; while (!(r = await f()) && Date.now() < e) await warte(takt); return r; }
const vorne = () => (/mCurrentFocus=Window\{\S+ \S+ ([^\s}]+)/.exec(sh('dumpsys window | grep mCurrentFocus')) || [])[1] || '';
const dienstAn = () => /ch\.lumenapp\.lumen/.test(sh('dumpsys accessibility | grep -A3 "Bound services"'));
const vpnAn = () => /tun\d/.test(sh('ip addr show | grep "10.111.222"') + sh('ip -o link | grep tun'));

// ---- Android-Seiten: Text suchen und antippen ----
function baum() { sh('rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml >/dev/null 2>&1'); // ohne die alte Datei sähe man nach einem Fehler die vorige Seite
  return sh('cat /sdcard/u.xml'); }
function knoten(x) { return [...x.matchAll(/<node [^>]*>/g)].map(m => { const g = k => (new RegExp(' ' + k + '="([^"]*)"').exec(m[0]) || [])[1] || ''; const b = g('bounds').match(/\d+/g).map(Number); return { t: g('text').replace(/&amp;/g, '&'), d: g('content-desc'), id: g('resource-id'), c: g('class'), an: g('checked') === 'true', x: (b[0] + b[2]) >> 1, y: (b[1] + b[3]) >> 1, h: b[3] - b[1] }; }); }
async function tippe(such, ms = 20000) {
  const n = await bis(async () => { const l = knoten(baum()).filter(k => k.h > 0); return such instanceof RegExp ? l.find(k => such.test(k.t) || such.test(k.d)) : l.find(such); }, ms, 700);
  if (!n) { console.log('nicht gefunden:', String(such), '| zu sehen:', knoten(baum()).map(k => k.t).filter(Boolean).slice(0, 25).join(' | ')); return false; }
  sh(`input tap ${n.x} ${n.y}`); await warte(1200); return true;
}

// ---- Lumen-Seiten über die WebView-Schnittstelle (nur Test-App) ----
async function seiten() {
  const pid = sh(`pidof ${PKG}`).trim().split(' ')[0]; if (!pid) return [];
  adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
  try { return (await (await fetch('http://127.0.0.1:9333/json', { signal: AbortSignal.timeout(10000) })).json()).filter(p => p.type === 'page'); } catch { return []; }
}
async function js(name, code) {
  const p = (await seiten()).find(x => x.url.includes(name)); if (!p) return undefined;
  const ws = new WebSocket(p.webSocketDebuggerUrl);
  return new Promise(res => {
    const t = setTimeout(() => { ws.close(); res(undefined); }, 15000);
    ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: code, awaitPromise: true, returnByValue: true } }));
    ws.onmessage = m => { const o = JSON.parse(m.data); if (o.id !== 1) return; clearTimeout(t); ws.close(); if (o.result && o.result.exceptionDetails) console.log('js', name, JSON.stringify(o.result.exceptionDetails).slice(0, 300)); res(o.result && o.result.result ? o.result.result.value : undefined); };
    ws.onerror = () => { clearTimeout(t); res(undefined); };
  });
}
// Lässt die Lumen-Seiten abstürzen, wie wenn Android bei wenig Speicher ihren Prozess beendet (eine Antwort kommt darum nie)
async function abstuerzen(name) {
  const p = (await seiten()).find(x => x.url.includes(name)); if (!p) return false;
  const ws = new WebSocket(p.webSocketDebuggerUrl);
  await new Promise(r => { ws.onopen = () => { ws.send(JSON.stringify({ id: 1, method: 'Page.crash' })); setTimeout(r, 1500); }; ws.onerror = r; });
  try { ws.close(); } catch {} await warte(4000);
  return /WebView abgestürzt/.test(sh('logcat -d -s Lumen'));
}
const oeffnen = () => sh(`am start -n ${PKG}/.MainActivity`);
const LEISTE = 'https://app.lumen.internal/browser.html';

// Öffnet eine Android-Seite und schaut, ob der Wächter sie wieder schliesst.
// beweis: Er muss das auch melden. Sonst sähe es gleich aus, wenn die Seite gar nie aufgeht.
const gemeldet = () => (sh('logcat -d -s LumenWaechter').match(/abgewehrt:/g) || []).length;
const WAECHTER_SEITE = `su 0 am start -a android.settings.ACCESSIBILITY_DETAILS_SETTINGS --es android.intent.extra.COMPONENT_NAME ${PKG}/${PKG}.Waechter`; // darf nur das System öffnen
// Wie eine Person über die Liste gehen: Liste öffnen, Eintrag antippen. Das Ablesen hält den Wächter kurz an, darum vor dem Antippen warten.
const ueberListe = (liste, eintrag) => async () => {
  sh(liste); await warte(2500); const k = await bis(() => knoten(baum()).find(x => x.h > 0 && eintrag.test(x.t)), 15000, 1000);
  if (!k) { console.log('nicht in der Liste:', String(eintrag), knoten(baum()).map(x => x.t).filter(Boolean).slice(0, 20).join(' | ')); return ''; }
  await bis(dienstAn, 15000, 500); await warte(3000); return sh(`input tap ${k.x} ${k.y}`);
};
const ADMIN_SEITE = ueberListe("su 0 am start -n 'com.android.settings/.Settings$DeviceAdminSettingsActivity'", /^Lumen$/);
// -f: mit frischer Liste beginnen. Android 10 holte sonst die Seite davor («Apps zur Geräteverwaltung») wieder hervor (25.12.)
const WAECHTER_LISTE = ueberListe('am start -a android.settings.ACCESSIBILITY_SETTINGS -f 0x10008000', /^(Lumen-Wächter|Lumen guard|Gardien Lumen|Guardiano Lumen)$/i);
async function wirdAbgewehrt(name, befehl, erlaubt = false, beweis = false, frist = 9000) {
  sh('input keyevent 3'); await warte(1500); const vorher = beweis ? gemeldet() : 0;
  // Direkt nach dem Neustart braucht Chrome bis zu 5 Sekunden, bis es erscheint. Bis dahin steht noch die Startseite da, und das sähe wie
  // «gesperrt» aus (24.12.). Darum zuerst warten, bis Android Chrome wirklich gezeigt hat, und danach muss es weg bleiben.
  const chrome = typeof befehl === 'string' && befehl.includes('com.android.chrome');
  const gezeigt = () => (sh('logcat -d -s ActivityTaskManager ActivityManager').match(/.*Displayed com\.android\.chrome\/.*/g) || []).pop() || '';
  const zuletzt = chrome ? gezeigt() : '';
  const start = typeof befehl === 'function' ? await befehl() : sh(befehl); if (/Error|Exception|denied|not found/i.test(start)) console.log(name, start.trim().slice(0, 400));
  await warte(700); const zuerst = vorne();
  if (erlaubt) await warte(5000);
  const zuhause = () => { const v = vorne(); return v && !/settings|packageinstaller|vending|chrome|youtube|vpndialogs|permissioncontroller|^Application/i.test(v); };
  if (chrome && !await bis(() => gezeigt() !== zuletzt, 15000, 500)) console.log(name, 'Chrome ist nicht erschienen');
  const bleibtWeg = async () => { if (!zuhause()) return false; if (chrome) await warte(2500); return zuhause(); };
  const weg = erlaubt ? zuhause() : await bis(bleibtWeg, frist, 500);
  foto(name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40));
  const belegt = !beweis || await bis(() => gemeldet() > vorher, 6000, 500);
  pruefe(name, erlaubt ? !weg : weg && belegt, `${belegt ? '' : 'Wächter hat nichts gemeldet, '}zuerst ${zuerst}, danach ${vorne()}`);
}

// Android 10 bis 12: Der Emulator bringt eine sehr alte WebView mit, echte Handys haben eine aktuelle aus dem Play Store.
// Zuerst muss Lumen das erklären, nach dem Update der WebView läuft alles normal (emulator-test.sh legt sie in webview/ bereit).
async function alteWebansicht() {
  const neu = fs.existsSync('webview') ? fs.readdirSync('webview').filter(f => f.endsWith('.apk')).sort() : []; if (!neu.length) return;
  oeffnen(); await warte(5000);
  pruefe('Alte Webansicht: Lumen erklärt, was zu tun ist', await bis(() => knoten(baum()).some(k => /Android System WebView/.test(k.t)), 30000, 1500)); foto('alte-webansicht');
  sh('input keyevent 3');
  for (const f of neu) console.log(f, adb('install', '-r', '-g', 'webview/' + f).trim().slice(0, 300)); // library vor webview
  await warte(5000);
  const v = sh('dumpsys webviewupdate').match(/Current WebView package.*\(([^)]*)/); pruefe('Neue Webansicht ist aktiv', v && /\b1\d\d\./.test(v[1]), v && v[0]);
}
async function einrichten() {
  oeffnen();
  const lebt = await bis(() => sh(`pidof ${PKG}`).trim(), 20000);
  // Auf dem frischen Emulator erneuern sich die Google-Play-Dienste gerade. Die WebView holt bei ihnen die Emoji-Schrift, und Android
  // beendet dann Lumen mit («depends on provider … FontsProvider»). Nur in diesem Fall einmal neu öffnen, wie es ein Mensch täte.
  let neu = false;
  const da = lebt && await bis(async () => {
    if (!neu && !sh(`pidof ${PKG}`).trim() && /Killing \d+:ch\.lumenapp\.lumen\/.*depends on provider com\.google\.android\.gms/.test(sh('logcat -d -s ActivityManager'))) {
      neu = true; console.log('Play-Dienste haben sich erneuert und Lumen mit beendet: einmal neu geöffnet'); oeffnen();
    }
    return (await seiten()).some(p => /wizard\.html/.test(p.url));
  }, 180000, 3000);
  pruefe('Lumen startet, die Einrichtung erscheint', da); foto('einrichtung');
  if (!da) { einrichten.gescheitert = true; return; } // alles Weitere wäre sinnlos
  await warte(6000); foto('einrichtung-da');
  const st = () => js('wizard.html', `(()=>{const n=document.getElementById('next');return n?{n:n.textContent,aus:n.disabled,sprache:document.documentElement.lang,schutz:!!document.querySelector('#handyTeile button')&&document.querySelector('#handyTeile').offsetParent!==null}:null})()`);
  // Auf einem langsamen Emulator braucht die Seite nach dem Erscheinen noch eine Weile
  await bis(st, 120000, 2000);
  const sp = await st(); pruefe('Einrichtung in der Sprache des Handys', sp && sp.sprache.startsWith(L), sp && sp.sprache);
  const raus = await js('wizard.html', `[...document.querySelectorAll('.wegs button')].map(e=>[e.textContent,e.getBoundingClientRect()]).filter(([,r])=>r.width&&(r.left<0||r.right>innerWidth)).map(([t])=>t).join(', ')`);
  pruefe('Erstes Bild: Die Wege sind ganz zu sehen', raus === '', raus);
  for (let i = 0; i < 26; i++) {
    // Antwortet die Seite auf dem langsamen Emulator einmal nicht, ist die Einrichtung noch nicht vorbei: erst aufhören, wenn sie weg ist
    const z = await bis(async () => (await st()) || (!(await seiten()).some(p => /wizard\.html/.test(p.url)) && 'weg'), 60000, 1500); if (!z || z === 'weg') break;
    await js('wizard.html', `for(const f of ['pin1','pin2']){const e=document.getElementById(f);if(e&&!e.value){e.value='drei blaue Berge';e.dispatchEvent(new Event('input',{bubbles:true}))}}`);
    await js('wizard.html', `(()=>{const e=document.querySelector('.step.on [data-value="kampf"]');if(e)e.click()})()`); // sonst gibt es keinen Notfall-Knopf
    if (z.schutz && !einrichten.fertig) { einrichten.fertig = true; foto('schutz-vorher'); await schutzEinschalten(); foto('schutz-nachher'); }
    await js('wizard.html', `document.getElementById('next').click()`); await warte(1800);
    if (i === 2) foto('einrichtung-aussehen');
  }
  pruefe('Einrichtung ist fertig', await bis(async () => !(await seiten()).some(p => /wizard\.html/.test(p.url)), 20000));
}
async function schutzEinschalten(seite = 'wizard.html', box = '#handyTeile', kind = false) {
  const ohneAdmin = PLAY && !kind;
  const klick = a => js(seite, `document.querySelector('${box} button[data-a="${a}"]').click()`);
  // Google Play verlangt vor der Bedienungshilfe einen Hinweis. «Nicht jetzt» darf nichts öffnen
  const zustimmen = async (was, wort) => {
    await klick(was); await warte(2500); foto(was + '-hinweis');
    pruefe(`Hinweis vor «${was}» erscheint`, knoten(baum()).some(k => k.t.includes(wort)));
    await tippe(k => /button2$/.test(k.id)); await warte(2000); pruefe(`«Nicht jetzt» bei «${was}» lässt alles aus`, vorne().includes(PKG) && !dienstAn(), vorne());
    await klick(was); await warte(2500); await tippe(k => /button1$/.test(k.id)); await warte(3000);
  };
  // 1. Wächter: Liste der Bedienungshilfen → Lumen-Wächter → Schalter → Zulassen
  const schnitt = kind ? async () => {} : film('waechter');
  if (PLAY) await zustimmen('waechter', 'AccessibilityService'); else { await klick('waechter'); await warte(3000); }
  await tippe(/^(Lumen-Wächter|Lumen guard|Gardien Lumen|Guardiano Lumen)$/i); await warte(1500);
  await tippe(k => /Switch/.test(k.c) || /switch_widget|main_switch/.test(k.id)); await warte(1500); foto('waechter-frage');
  await tippe(k => /permission_enable_allow_button|button1$/.test(k.id)); await warte(2500);
  pruefe('Lumen-Wächter lässt sich einschalten', await bis(dienstAn, 15000));
  await schnitt();
  if (!kind) { // Bei wenig Speicher beendet Android manchmal nur die Seiten von Lumen: Lumen darf sich nicht vor die Einstellungen drängen
    const vorher = vorne(), weg = await abstuerzen(seite);
    pruefe('Lumen drängt sich nach einem Absturz im Hintergrund nicht vor', weg && /settings/.test(vorher) && /settings/.test(vorne()) && dienstAn(), `${weg} ${vorher} → ${vorne()}`);
    oeffnen(); pruefe('Beim Zurückkommen geht die Einrichtung weiter', await bis(async () => (await js(seite, `!!document.querySelector('[data-step=protect].on')`)) === true, 120000, 2000));
    // Oder es beendet ganz Lumen, während man in den Einstellungen ist: Die Einrichtung muss danach beim Schutz weitergehen
    sh(`run-as ${PKG} kill -9 $(pidof ${PKG})`); await warte(4000); oeffnen();
    pruefe('Einrichtung geht nach einem Abbruch beim Schutz weiter', await bis(async () => (await js(seite, `!!document.querySelector('[data-step=protect].on ${box} button[data-a="${PLAY ? 'akku' : 'filter'}"]')`)) === true, 120000, 2000)); foto('einrichtung-weiter');
    pruefe('Der Wächter läuft danach weiter', await bis(dienstAn, 30000));
  }
  oeffnen(); await warte(3000);
  // 2. Löschschutz
  if (!ohneAdmin) {
  await klick('admin'); await warte(3000); foto('loeschschutz-frage');
  await tippe(k => /action_button$|restricted_action/.test(k.id) || /^(Diese App zur Geräteverwaltung aktivieren|Activate this device admin app|Aktivieren|Activer|Activer cette app.*|Attiva|Attiva questa app.*)$/i.test(k.t)); await warte(2500);
  pruefe('Löschschutz lässt sich einschalten', await bis(() => /ch\.lumenapp\.lumen/.test(sh('dumpsys device_policy | grep -i lumen')), 10000));
  oeffnen(); await warte(3000);
  }
  // 3. Filter für das ganze Handy: nur in der Fassung von der Website, Google Play nimmt VPN-Apps nur von Organisationen an
  if (PLAY) {
    pruefe('Kein Filter für das ganze Handy in der Play-Fassung', !(await js(seite, `!!document.querySelector('${box} button[data-a="filter"]')`)) && !/\.Systemfilter/.test(sh(`dumpsys package ${PKG}`)));
    foto('teile');
  } else {
    await klick('filter'); await warte(3000); foto('filter-frage');
    await tippe(k => /button1$/.test(k.id)); await warte(3000);
    pruefe('Systemfilter lässt sich einschalten', await bis(vpnAn, 15000)); await warte(2500);
  }
  const s = await js(seite, `window.lumenAndroid('status')`);
  pruefe('Die Einrichtung sieht alle Teile', s && s.waechter && (ohneAdmin ? s.play && !s.admin : s.admin) && (PLAY ? !s.filterGeht && !s.filter : s.filter), JSON.stringify(s || null));
}
async function seitenGesperrt() {
  const p = sh('ping -c1 -W3 pornhub.com'); pruefe('Gesperrte Seite ist im ganzen Handy gesperrt', /unknown host/i.test(p), p);
  const q = sh('ping -c1 -W3 example.com'); pruefe('Erlaubte Seite wird gefunden', /PING example\.com/.test(q), q);
}
async function schutzPruefen(zusatz = '') {
  const app = `package:${PKG}`, frist = zusatz ? 25000 : 9000; // gleich nach dem Neustart ist der Emulator noch sehr langsam (24.12.: 14 Sekunden bis zur Abwehr)
  const schnitt = zusatz ? async () => {} : film('chrome');
  await wirdAbgewehrt('Chrome wird gesperrt' + zusatz, 'am start -a android.intent.action.VIEW -d https://example.org com.android.chrome', false, false, frist);
  if (PLAY && !zusatz) { await warte(2500); oeffnen(); await warte(3000); } await schnitt(); // das Video zeigt auch, wie Lumen Chrome wieder schliesst
  if (PLAY) { // Google Play: Lumen darf sich nicht gegen das Abschalten oder Löschen wehren
    await wirdAbgewehrt('App-Info von Lumen bleibt offen' + zusatz, `am start -a android.settings.APPLICATION_DETAILS_SETTINGS -d ${app}`, true, false, frist);
    await wirdAbgewehrt('Wächter-Seite bleibt offen' + zusatz, WAECHTER_SEITE, true, false, frist);
    await wirdAbgewehrt('VPN-Einstellungen bleiben offen' + zusatz, 'am start -a android.settings.VPN_SETTINGS', true, false, frist);
    return;
  }
  await wirdAbgewehrt('App-Info von Lumen ist geschützt' + zusatz, `am start -a android.settings.APPLICATION_DETAILS_SETTINGS -d ${app}`, false, false, frist);
  await wirdAbgewehrt('Löschen ist geschützt' + zusatz, `am start -a android.intent.action.DELETE -d ${app}`, false, false, frist);
  if (zusatz) return;
  await wirdAbgewehrt('Löschschutz ausschalten ist geschützt', ADMIN_SEITE, false, true);
  await wirdAbgewehrt('Wächter-Seite ist geschützt', WAECHTER_SEITE, false, true);
  await wirdAbgewehrt('Wächter-Seite über die Liste ist geschützt', WAECHTER_LISTE, false, true);
  await wirdAbgewehrt('VPN-Einstellungen sind geschützt', 'am start -a android.settings.VPN_SETTINGS');
  if (/youtube/.test(sh('pm list packages com.google.android.youtube'))) await wirdAbgewehrt('YouTube-App wird gesperrt', 'monkey -p com.google.android.youtube -c android.intent.category.LAUNCHER 1');
  await wirdAbgewehrt('Andere Einstellungen bleiben offen (Anzeige)', 'am start -a android.settings.DISPLAY_SETTINGS', true);
  await wirdAbgewehrt('Andere Bedienungshilfen bleiben erreichbar', 'am start -a android.settings.ACCESSIBILITY_SETTINGS', true);
  await seitenGesperrt();
  pruefe('Deinstallieren über den Computer scheitert am Löschschutz', /DEVICE_POLICY/i.test(adb('uninstall', PKG)));
}
async function browserPruefen() {
  oeffnen(); await warte(6000); foto('start');
  await js(LEISTE, `window.lumen.ui('seite','einstellungen')`); await warte(5000); foto('einstellungen');
  await js(LEISTE, `window.lumen.ui('seite','lesezeichen')`);
  pruefe('Lesezeichen öffnen sich', await bis(async () => (await seiten()).some(p => /lesezeichen\.html/.test(p.url)), 20000, 1500)); await warte(2500); foto('lesezeichen');
  await js(LEISTE, `window.lumen.ui('home')`); await warte(5000); // lädt die Seite neu, vorher steht noch die alte da. «Dein Tag» kurz und in Handy-Breite, «Alles zeigen» klappt die Namen auf
  pruefe('Startseite passt aufs Handy', await bis(() => js('/start.html', `(()=>{const p=document.getElementById('pfad'),m=document.getElementById('pfadMehr');if(!m||!p.querySelector('.pt'))return false;return document.body.classList.contains('heuteneu')&&p.classList.contains('zu')&&document.documentElement.scrollWidth<=innerWidth+1})()`), 20000, 1500)); foto('startseite');
  pruefe('«Alles zeigen» auf der Startseite', await js('/start.html', `(()=>{const p=document.getElementById('pfad');document.getElementById('pfadMehr').click();const b=[...p.querySelectorAll('.pt b')];const ok=!p.classList.contains('zu')&&b.length>1&&b.every(x=>x.getBoundingClientRect().width>40);document.getElementById('pfadMehr').click();return ok})()`));
  sh(`am start -a android.intent.action.VIEW -d https://example.com ${PKG}`);
  pruefe('Webseite öffnet sich in Lumen', await bis(async () => (await seiten()).some(p => /example\.com/.test(p.url) && /Example/.test(p.title)), 45000, 2000)); foto('webseite');
  pruefe('Bildschirmprüfung sieht die Seite', await bis(() => /aufnahme \d+ [1-9]\d+x[1-9]\d+/.test(sh('logcat -d -s LumenWc | grep aufnahme | tail -3')), 20000, 2000));
  const ohneHttps = async frist => { sh(`am start -a android.intent.action.VIEW -d http://neverssl.com ${PKG}`); return bis(async () => (await seiten()).some(p => /neverssl/.test(p.url) && /neverssl/i.test(p.title)), frist, 2000); };
  pruefe('Auch eine Seite ohne https öffnet sich', await ohneHttps(30000) || await ohneHttps(45000)); // zweiter Versuch, falls der fremde Server die Verbindung abbricht
  sh(`am start -a android.intent.action.VIEW -d https://www.pornhub.com ${PKG}`);
  pruefe('Gesperrte Seite zeigt die Sperrseite', await bis(async () => (await seiten()).some(p => /blocked\.html/.test(p.url)), 45000, 2000)); await warte(2500); foto('gesperrt');
  const laden = frist => { sh(`am start -a android.intent.action.VIEW -d https://raw.githubusercontent.com/mozilla/pdf.js/master/test/pdfs/basicapi.pdf ${PKG}`); return bis(() => /basicapi/.test(sh('ls /sdcard/Download')), frist, 3000); };
  pruefe('Download landet geprüft im Ordner «Downloads»', await laden(90000) || await laden(60000) || await laden(60000) || await laden(60000), sh('ls /sdcard/Download')); foto('download'); // mehrere Versuche: Der fremde Server antwortete am 25.12. zweimal mit «503 max_conn reached»
  sh('input keyevent 4');
  pruefe('Zurück-Taste schliesst «Downloads»', await bis(async () => { const l = await seiten(); return l.length > 0 && !l.some(p => /downloads\.html/.test(p.url)); }, 15000, 1000));
}
// Bilder in anderen Apps prüfen: nur in gewählten Apps, nur mit Passwort und Zustimmung. «magenta» gilt in der Test-App als unpassendes Bild.
async function bilderPruefen() {
  const api = +sh('getprop ro.build.version.sdk'), T = 'ch.lumenapp.pruefbild', bilder = '../mac-app/ui/bilder';
  const da = n => sh('dumpsys window windows').includes(n), log = () => sh('logcat -d -s LumenBilder');
  const zeige = s => sh(`am start -n ${T}/.Bild --activity-single-top --es seiten ${s}`), S = 'settings.html';
  adb('install', '-r', 'test-apk/pruefbild.apk');
  const ordner = __dirname + '/../' + bilder, harmlos = fs.readdirSync(ordner).filter(f => /-klein\.jpg$/.test(f)).filter((_, i) => i % 13 === 0).slice(0, 24);
  for (const f of harmlos) { adb('push', `${ordner}/${f}`, '/data/local/tmp/' + f); sh(`chmod 644 /data/local/tmp/${f}; run-as ${T} mkdir -p files; run-as ${T} cp /data/local/tmp/${f} files/${f}`); }
  oeffnen(); await warte(4000); await js(LEISTE, `window.lumen.ui('seite','settings')`); await warte(4000);
  if (api < 30) { pruefe('Bilder in Apps: vor Android 11 wird nichts angeboten', (await js(S, `window.lumenAndroid('status').then(s=>s.bilderGeht)`)) === false); return; }
  const speichern = (an, apps) => js(S, `window.lumen.settings('save',{patch:{appBilderAn:${an},appBilderApps:${JSON.stringify(apps)}}}).then(r=>r.ok)`);
  pruefe('Bilder in Apps: ohne Passwort lässt sich nichts ändern', (await speichern(true, [T])) === false);
  await js(S, `(()=>{document.getElementById('unlockPin').value='drei blaue Berge';document.getElementById('unlockForm').requestSubmit()})()`);
  pruefe('Bilder in Apps: die Auswahl steht in den Einstellungen', await bis(async () => (await js(S, `document.querySelectorAll('#bilderWahl .bwListe input').length`)) > 0, 40000, 2000));
  const liste = await js(S, `window.lumen.settings('apps').then(r=>JSON.stringify(Object.fromEntries(r.apps.map(a=>[a.name,a.bilder]))))`), l = JSON.parse(liste || '{}'); console.log(liste);
  pruefe('Bilder in Apps: Mail und Nachrichten stehen nicht zur Wahl', l[T] === 'ja' && ['com.google.android.gm', 'com.google.android.apps.messaging'].every(a => !l[a] || l[a] === 'nie') && Object.values(l).includes('nie'));
  await js(S, `(()=>{document.getElementById('bilderWahl').scrollIntoView();document.getElementById('appBilderAn').click()})()`); await warte(2500); foto('bilder-hinweis');
  await tippe(k => /button2$/.test(k.id)); pruefe('Bilder in Apps: ohne Zustimmung bleibt es aus', (await js(S, `document.getElementById('appBilderAn').checked`)) === false);
  await js(S, `document.getElementById('appBilderAn').click()`); await warte(1500); await tippe(k => /button1$/.test(k.id));
  await js(S, `(()=>{const i=document.getElementById('bild:${T}');if(!i.checked)i.click();i.scrollIntoView({block:'center'})})()`); await warte(800); foto('bilder-wahl-liste');
  await js(S, `document.getElementById('bilderWahl').scrollIntoView()`); await warte(800); foto('bilder-wahl');
  await js(S, `document.getElementById('save').click()`); await warte(3000);
  pruefe('Bilder in Apps: die Wahl ist gespeichert', (await js(S, `window.lumen.settings('get').then(s=>s.appBilderAn&&s.appBilderApps.includes('${T}'))`)) === true);
  await bis(dienstAn, 20000, 500);

  sh('logcat -c'); zeige(harmlos[0]);
  pruefe('Bilder in Apps: das Zeichen ist da, solange geprüft wird', await bis(() => da('LumenZeichen'), 15000, 500)); await warte(2500); foto('bilder-zeichen');
  let falsch = []; for (const f of harmlos) { zeige(f); await warte(2600); if (da('LumenAbdeckung') || !vorne().includes(T)) { falsch.push(f); sh('input keyevent 3'); await bis(() => !da('LumenAbdeckung'), 15000, 500); } }
  pruefe('Bilder in Apps: harmlose Bilder bleiben offen (höchstens 2 Fehlalarme)', falsch.length <= 2, `${falsch.length} von ${harmlos.length} ${falsch.join(' ')}`);
  const zeiten = [...log().matchAll(/(\d+) Teile in (\d+) ms/g)].map(m => m[2] / m[1]).sort((a, b) => a - b); console.log('ms je Teil', zeiten[zeiten.length >> 1]);
  pruefe('Bilder in Apps: die Bilderkennung läuft', zeiten.length >= 10, `${zeiten.length} Prüfungen, ${Math.round(zeiten[zeiten.length >> 1])} ms je Teil`);
  const film = spawn('adb', ['shell', 'screenrecord', '--time-limit', '40', '/sdcard/bilder.mp4'], { stdio: 'ignore' }); film.on('error', () => {}); await warte(1500);
  zeige('magenta,' + harmlos.find(f => !falsch.includes(f))); const start = Date.now();
  if (api >= 34) {
    pruefe('Bilder in Apps: ein unpassendes Bild wird zugedeckt', await bis(() => da('LumenAbdeckung'), 12000, 250), `${Date.now() - start} ms`); await warte(2500); foto('bilder-zugedeckt');
    pruefe('Bilder in Apps: es bleibt zugedeckt, solange das Bild da ist', da('LumenAbdeckung'));
    const k = /Knopf (\d+) (\d+)/.exec(log()); if (k) sh(`input tap ${k[1]} ${k[2]}`);
    pruefe('Bilder in Apps: Weiterblättern führt am Bild vorbei', k && await bis(() => !da('LumenAbdeckung'), 12000, 500) && vorne().includes(T)); await warte(1000); foto('bilder-weiter');
    zeige('magenta'); await bis(() => da('LumenAbdeckung'), 12000, 250); sh('input keyevent 3');
    pruefe('Bilder in Apps: auf dem Startbildschirm ist die Abdeckung weg', await bis(() => !da('LumenAbdeckung'), 8000, 500));
  } else { pruefe('Bilder in Apps: bei einem unpassenden Bild schliesst Lumen die App', await bis(() => vorne() && !vorne().includes(T), 12000, 250), `${Date.now() - start} ms`); foto('bilder-geschlossen'); }
  sh('pkill -2 screenrecord'); await warte(2500); adb('pull', '/sdcard/bilder.mp4', `${aus}/${L}-film-bilder.mp4`); film.kill();
  sh('input keyevent 3'); pruefe('Bilder in Apps: danach verschwindet auch das Zeichen', await bis(() => !da('LumenZeichen'), 8000, 500));
  // In einer App, die nicht gewählt ist, schaut Lumen nicht hin
  sh('logcat -c'); sh('am start -a android.settings.DISPLAY_SETTINGS'); await warte(5000);
  pruefe('Bilder in Apps: andere Apps bleiben ungeprüft', !da('LumenZeichen') && !/Teile in/.test(log())); sh('input keyevent 3');
  oeffnen(); await warte(3000); await js(LEISTE, `window.lumen.ui('seite','einstellungen')`); await warte(5000);
  pruefe('Bilder in Apps: ohne Passwort sieht man, wo geprüft wird', /Prüfbild/.test(await js('einstellungen.html', `(document.getElementById('hsBilder')||{}).innerText||''`) || '')); await js('einstellungen.html', `(document.getElementById('hsBilder')||document.body).scrollIntoView({block:'center'})`); await warte(600); foto('bilder-sichtbar');
}
// Bildschirmfotos für den Play Store: aufgeräumte Statusleiste, dann die wichtigsten Seiten
function statusleiste(aufgeraeumt) {
  const demo = x => sh(`am broadcast -a com.android.systemui.demo -e command ${x}`);
  if (!aufgeraeumt) return demo('exit');
  sh('settings put global sysui_demo_allowed 1'); demo('enter');
  for (const x of ['clock -e hhmm ' + sh('date +%H%M').trim(), 'notifications -e visible false', 'battery -e level 100 -e plugged false', 'network -e wifi show -e level 4 -e fully true', 'network -e mobile hide']) demo(x);
}
async function ladenbilder() {
  statusleiste(true); oeffnen(); await warte(3000);
  for (const [k, name] of [['programm', 'plan'], ['heute'], ['anlaufstellen'], ['bibel'], ['gebete'], ['tagebuch'], ['beichte']]) {
    await js(LEISTE, `window.lumen.ui('seite','${k}')`); await warte(7000);
    if (k === 'programm') { // begonnener Kurs statt der Kursliste
      await js('programm.html', `P('beginnen',{id:'reinheit'}).then(()=>{location.hash='reinheit';location.reload()})`); await warte(6000);
    }
    foto('laden-' + (name || k));
  }
  sh(`am start -a android.intent.action.VIEW -d https://www.pornhub.com ${PKG}`); await bis(async () => (await seiten()).some(p => /blocked\.html/.test(p.url)), 45000, 2000); await warte(3000); foto('laden-gesperrt');
  await ladenbildStart(); statusleiste(false); await js(LEISTE, `window.lumen.ui('home')`);
}
// Startseite an einem gewöhnlichen Morgen (21. Januar), damit im Store kein Festtagsgruss vom Tag der Prüfung steht. Danach gilt wieder die echte Uhr
async function ladenbildStart() {
  const ab = Date.now(), echt = Number(sh('date +%s')) * 1000; sh('settings put global auto_time 0'); sh('su 0 date 012108102027.00');
  try {
    statusleiste(true); await js(LEISTE, `window.lumen.ui('home')`); await warte(3000); await js('/start.html', 'location.reload()'); await warte(8000);
    // Nach Wochen fragt Lumen «Wie gut hilft dir Lumen?», auf dem Store-Bild soll die normale Startseite stehen
    await js('/start.html', `(()=>{document.getElementById('zf').classList.add('hidden');document.body.classList.remove('mitfrage')})()`); await warte(1500); foto('laden-start');
  } finally {
    sh(`su 0 date @${Math.round((echt + Date.now() - ab) / 1000)}`); sh('settings put global auto_time 1');
  }
}
// Seiten für andere Geräte: Filter im WLAN-Router und das iPhone eines Kindes
async function zuhauseUndKind() {
  oeffnen(); await warte(3000);
  await js(LEISTE, `window.lumen.ui('openSettings')`); await bis(() => js('settings.html', `!!document.querySelector('#lock:not(.hidden) #unlockPin')`), 20000, 1500);
  await js('settings.html', `(()=>{document.getElementById('unlockPin').value='drei blaue Berge';document.getElementById('unlockForm').requestSubmit()})()`);
  await bis(() => js('settings.html', `!document.getElementById('main').classList.contains('hidden')`), 20000, 1500);
  await js('settings.html', `(()=>{document.getElementById('zuhauseSchutz').checked=true;document.getElementById('save').click()})()`); await warte(4000);
  await js(LEISTE, `window.lumen.ui('seite','zuhause')`);
  pruefe('«Zuhause schützen» öffnet sich', await bis(() => js('zuhause.html', `!!document.querySelector('#pruefen')&&!!document.querySelector('.kopie')`), 20000, 1500));
  await js('zuhause.html', `document.getElementById('pruefen').click()`);
  // Im WLAN des Emulators filtert niemand: Lumen muss den Namensserver 10.0.2.3 finden, trotz des eigenen Filters im Handy
  const u = await bis(() => js('zuhause.html', `(()=>{const e=document.getElementById('sum');return e.classList.contains('nein')&&e.innerText})()`), 40000, 2000);
  pruefe('Prüfung fragt das WLAN, nicht den eigenen Filter', /10\.0\.2\.3/.test(u || ''), u || await js('zuhause.html', `document.getElementById('sum').innerText`)); foto('zuhause');
  await js(LEISTE, `window.lumen.ui('seite','begleiten')`); await bis(() => js('begleiten.html', `!!document.getElementById('pinIn')`), 20000, 1500);
  await js('begleiten.html', `(()=>{for(const f of ['pinIn','pinIn2'])document.getElementById(f).value='4826';document.getElementById('pinOk').click()})()`); await warte(3000);
  await js('begleiten.html', `location.hash='kind/neu'`); await bis(() => js('begleiten.html', `!!document.getElementById('kN')`), 15000, 1000);
  await js('begleiten.html', `(()=>{document.getElementById('kN').value='Lukas';document.getElementById('kW').click()})()`);
  pruefe('QR-Code fürs iPhone eines Kindes erscheint', await bis(() => js('begleiten.html', `(()=>{const e=document.querySelector('#kQ svg');return !!e&&e.getBoundingClientRect().width>200})()`), 20000, 1500)); await warte(1500); foto('kind-qr');
  await js(LEISTE, `window.lumen.ui('seite','einstellungen')`); await warte(2000);
}
async function neustart() {
  sh('svc power reboot'); await warte(20000); // herunterfahren wie mit der Taste; «adb reboot» reisst Android ab, bevor es die VPN-Erlaubnis gespeichert hat
  adb('wait-for-device');
  await bis(() => /1/.test(sh('getprop sys.boot_completed')), 240000, 3000); await warte(25000); sh('input keyevent 82');
  pruefe('Nach dem Neustart läuft der Wächter von selbst', await bis(dienstAn, 60000, 2000));
  if (!PLAY) pruefe('Nach dem Neustart läuft der Systemfilter von selbst', await bis(vpnAn, 60000, 2000));
  await schutzPruefen(' (nach Neustart)');
  // Ist der Wächter eine Weile eingeschaltet, aber nicht verbunden, darf Lumen ihn nicht selbst abmelden (Pflege.kt).
  // «uiautomator events» hält ihn so lange an
  sh('input keyevent 3'); oeffnen(); await warte(3000); sh('timeout 45 uiautomator events > /dev/null');
  pruefe('Wächter bleibt eingeschaltet, wenn er länger nicht verbunden war', await bis(dienstAn, 30000, 2000), sh('settings get secure enabled_accessibility_services').trim());
}
const extra = o => `am start -n ${PKG}/.MainActivity --activity-single-top --es lumenTest '${JSON.stringify(o)}'`;
async function update() {
  const vorher = /versionCode=(\d+)/.exec(sh(`dumpsys package ${PKG}`)) || [];
  const datei = `/data/data/${PKG}/cache/update/neu.apk`;
  adb('push', 'test-apk/lumen-neuer.apk', '/data/local/tmp/neu.apk');
  sh(`chmod 644 /data/local/tmp/neu.apk; run-as ${PKG} mkdir -p cache/update; run-as ${PKG} cp /data/local/tmp/neu.apk cache/update/neu.apk`);
  sh('input keyevent 4'); sh('input keyevent 3'); oeffnen(); await warte(20000);
  sh(extra({ op: 'updateBereit', datei, version: '99.0' })); await warte(3000); foto('update-frage');
  await tippe(k => /button1$/.test(k.id)); await warte(1500);
  await tippe(k => /button1$/.test(k.id)); await warte(3000); foto('update-erlauben'); // «Weiter» zur Erlaubnis
  await tippe(k => /Switch/.test(k.c) || /switch_widget/.test(k.id) || /Dieser Quelle|Allow from this|cette source|questa (fonte|origine)/i.test(k.t)); await warte(1500); sh('input keyevent 4'); await warte(3000); foto('update-installieren');
  // «Aktualisieren»: erst einige Sekunden nach dem Ablesen antippen, wie ein Mensch (das Ablesen hält den Wächter kurz an)
  const ok = await bis(() => knoten(baum()).find(k => k.h > 0 && /button1$|ok_button$/.test(k.id)), 30000, 1000); await warte(7000); console.log('Wächter vor dem Update:', dienstAn());
  if (ok) sh(`input tap ${ok.x} ${ok.y}`);
  const neu = await bis(() => { const m = /versionCode=(\d+)/.exec(sh(`dumpsys package ${PKG}`)); return m && +m[1] > +vorher[1] ? m[1] : ''; }, 90000, 2000);
  pruefe('Update lässt sich aus Lumen installieren', neu, `${vorher[1]} → ${neu}`);
  await warte(5000); console.log('Bedienungshilfen gleich nach dem Update:', sh('settings get secure enabled_accessibility_services; dumpsys accessibility | grep -iE "bound services|enabled services|binding services|crashed services"'));
  await warte(3000); foto('update-fertig');
  pruefe('Nach dem Update läuft der Wächter weiter', await bis(dienstAn, 40000, 2000));
  pruefe('Nach dem Update läuft der Systemfilter weiter', await bis(vpnAn, 40000, 2000));
  oeffnen(); pruefe('Nach dem Update sind Einrichtung und Daten noch da', await bis(async () => { const s = await seiten(); return s.some(p => /start\.html/.test(p.url)) && !s.some(p => /wizard/.test(p.url)); }, 90000, 3000));
  await wirdAbgewehrt('Schutz gilt nach dem Update weiter', `am start -a android.settings.APPLICATION_DETAILS_SETTINGS -d package:${PKG}`);
  oeffnen(); await warte(3000); // erst ganz am Schluss: Die Notfall-Pause dauert zwölf Minuten
  await js(LEISTE, `window.lumen.ui('sos')`);
  pruefe('Notfall-Hilfe erscheint mit Knöpfen', await bis(async () => (await js(LEISTE, `(()=>{const h=document.getElementById('sosHelfer');return h&&h.offsetParent!==null?h.querySelectorAll('button').length:0})()`)) > 0, 15000, 1000)); await warte(4000); foto('notfall'); // die Seite blendet weich ein
}
async function entfernen() {
  oeffnen(); await warte(8000);
  sh(extra({ op: 'entfernen' })); await warte(4000); foto('entfernen-frage');
  await tippe(k => /button1$/.test(k.id)); await warte(4000);
  pruefe('Lumen ist entfernt', await bis(() => !sh(`pm list packages ${PKG}`).includes(PKG), 30000)); foto('entfernt');
}
// Google Play: Den Update bringt der Play Store (hier: adb), und Lumen lässt sich normal löschen
async function updatePlay() {
  pruefe('Update lässt sich darüber installieren', /Success/.test(adb('install', '-r', 'test-apk/lumen-neuer.apk')));
  pruefe('Nach dem Update läuft der Wächter weiter', await bis(dienstAn, 60000, 2000));
  oeffnen(); pruefe('Nach dem Update sind Einrichtung und Daten noch da', await bis(async () => { const s = await seiten(); return s.some(p => /start\.html/.test(p.url)) && !s.some(p => /wizard/.test(p.url)); }, 90000, 3000));
}
async function entfernenPlay() {
  sh('input keyevent 3'); await warte(2500); // sonst kommt der Startbildschirm manchmal erst nach der Frage und verdeckt sie
  sh(`am start -a android.intent.action.DELETE -d package:${PKG}`); await warte(3000); foto('entfernen-frage');
  await tippe(k => /button1$/.test(k.id)); await warte(4000);
  pruefe('Lumen lässt sich normal löschen', await bis(() => !sh(`pm list packages ${PKG}`).includes(PKG), 30000));
}
// Handy eines Kindes: Die Eltern scannen ihren QR-Code (hier direkt übergeben, der Emulator hat keine Kamera), danach schützt sich Lumen auch in der Play-Fassung
async function kind() {
  const totp = require('../../mac-app/lib/totp'), begleiter = require('../../mac-app/lib/begleiter'), crypto = require('crypto');
  const key = crypto.randomBytes(20), code = () => totp.code(key, totp.windowNow(Date.now()));
  const qr = begleiter.BASE + 'begleiter/#i=' + begleiter.enc({ v: 1, k: totp.base32(key), n: 'Lukas', e: 'Mama', t: Math.floor(Date.now() / 1000), a: 12, r: { nur: 1, sm: 1, yt: 1, ab: '', bis: '', s: ['example.com'] } });
  const text = () => js('kind.html', 'document.body.innerText'), da = (was, ms = 20000) => bis(async () => (await js('kind.html', was)) === true, ms);
  adb('install', '-r', 'test-apk/lumen-neuer.apk'); sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`); oeffnen();
  await bis(async () => (await js('wizard.html', `!!document.getElementById('kindAuf')&&!document.getElementById('kindAuf').classList.contains('hidden')`)) === true, 180000, 3000); await warte(3000);
  await js('wizard.html', `document.getElementById('kindAuf').click()`);
  if (!await da(`!!document.getElementById('scan')`, 60000)) { pruefe('Kind: Einrichtung öffnet sich', false); foto('kind-fehlt'); adb('uninstall', PKG); return; }
  foto('kind-einrichten');
  await js('kind.html', `window.lumenKindCode('https://example.com/#i=xx')`); await warte(1500);
  pruefe('Kind: ein fremder QR-Code wird abgelehnt', !(await js('kind.html', `!!document.getElementById('teile')`)));
  await js('kind.html', `window.lumenKindCode(${JSON.stringify(qr)})`);
  pruefe('Kind: der QR-Code der Eltern wird gelesen', await da(`!!document.getElementById('teile')`)); statusleiste(true); await warte(3000); foto('kind-teile'); statusleiste(false);
  await schutzEinschalten('kind.html', '#teile', true);
  await bis(async () => (await js('kind.html', `!document.getElementById('weiter').disabled`)) === true, 15000);
  await js('kind.html', `document.getElementById('weiter').click()`);
  pruefe('Kind: der Kinderschutz ist eingeschaltet', await da(`!!document.getElementById('los')`, 40000), await text()); foto('kind-fertig');
  pruefe('Kind: Begrüssung ganz in der Sprache des Handys', new RegExp({ de: 'Hallo Lukas', en: 'H(ello|i) Lukas', fr: 'Bonjour Lukas', it: 'Ciao Lukas' }[L]).test(await text() || ''));
  await js('kind.html', `document.getElementById('los').click()`); await warte(8000); foto('kind-start');
  const frage = await js('start.html', `Promise.all([window.lumenStart.zwischenfrage('holen'),window.lumenStart.vpFrage()]).then(r=>JSON.stringify(r))`);
  pruefe('Kind: Lumen stellt auf der Startseite keine Rückfragen', frage === '[null,false]', frage);
  await wirdAbgewehrt('Kind: Chrome wird gesperrt', 'am start -a android.intent.action.VIEW -d https://example.org com.android.chrome');
  await wirdAbgewehrt('Kind: Löschschutz ausschalten ist geschützt', ADMIN_SEITE, false, true);
  await wirdAbgewehrt('Kind: Wächter-Seite ist geschützt', WAECHTER_SEITE, false, true);
  await wirdAbgewehrt('Kind: Wächter-Seite über die Liste ist geschützt', WAECHTER_LISTE, false, true);
  await wirdAbgewehrt('Kind: Andere Einstellungen bleiben offen (Anzeige)', 'am start -a android.settings.DISPLAY_SETTINGS', true);
  pruefe('Kind: Löschen scheitert am Löschschutz', /DEVICE_POLICY/i.test(adb('uninstall', PKG)));
  // Neue Seite: erst die Eltern fragen, ihr Code öffnet sie für eine Stunde; eine erlaubte Seite geht sofort auf
  const auf = u => sh(`am start -a android.intent.action.VIEW -d ${u} ${PKG}`), offen = (re, ms = 45000) => bis(async () => (await seiten()).some(p => re.test(p.url)), ms, 2000);
  auf('https://example.com'); pruefe('Kind: erlaubte Seite öffnet sich', await offen(/^https:\/\/example\.com/));
  auf('https://www.iana.org/'); pruefe('Kind: neue Seite muss zuerst angefragt werden', await offen(/blocked\.html#noch/)); await warte(2000); foto('kind-eltern-fragen');
  const oeffne = c => js('blocked.html', `window.lumenBlocked.release("${c}","hour").then(r=>JSON.stringify(r||null))`);
  console.log('falscher Code:', await oeffne('000000')); pruefe('Kind: falscher Code öffnet nichts', await offen(/blocked\.html#noch/, 3000));
  console.log('Code der Eltern:', await oeffne(code())); pruefe('Kind: Code der Eltern öffnet die Seite', await offen(/^https:\/\/www\.iana\.org/)); await warte(2500); foto('kind-seite-offen');
  // Regeln und Beenden nur mit dem Code der Eltern (jeder gilt einmal, darum auf den nächsten warten)
  await js(LEISTE, `window.lumen.ui('seite','einstellungen')`); await warte(3000);
  await js(LEISTE, `window.lumen.ui('seite','settings')`);
  pruefe('Kind: Einstellungen fragen nach dem Code', await da(`!!document.querySelector('#auf,#f')`)); await js('kind.html', `document.querySelector('#auf')&&document.querySelector('#auf').click()`);
  pruefe('Kind: ohne Code lässt sich nichts beenden', (await js('kind.html', `window.lumen.kind('beenden').then(r=>r.ok)`)) === false);
  const w = totp.windowNow(Date.now()); await bis(() => totp.windowNow(Date.now()) > w, 320000, 1000); await warte(2000);
  await js('kind.html', `document.getElementById('c').value='${code()}';document.getElementById('f').requestSubmit()`);
  pruefe('Kind: Code der Eltern öffnet die Regeln', await da(`!!document.getElementById('ende')`), await text()); foto('kind-regeln');
  await js('kind.html', `document.getElementById('ende').click();document.getElementById('ende').click()`);
  pruefe('Kind: beenden führt zurück zur Einrichtung', await offen(/wizard\.html/));
  pruefe('Kind: danach lässt sich Lumen normal löschen', await bis(() => /Success/.test(adb('uninstall', PKG)), 20000, 3000));
}
// Update von einer schon herausgegebenen Version: Der Wächter muss eingeschaltet bleiben, auch wenn er neue Rechte braucht (alt/ füllt android.yml)
async function vonAlterVersion() {
  const apk = d => (fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.apk')).map(f => d + '/' + f)[0] : ''), alt = apk('alt'); if (!alt) return console.log('keine ältere Version da');
  console.log(alt, adb('install', '-r', alt)); oeffnen(); await warte(20000); sh('input keyevent 3');
  sh(`settings put secure enabled_accessibility_services ${PKG}/${PKG}.Waechter; settings put secure accessibility_enabled 1`);
  const vorher = await bis(dienstAn, 30000, 1000), r = adb('install', '-r', apk('apk')); await warte(4000);
  pruefe('Update von der älteren Version: der Wächter bleibt eingeschaltet', vorher && /Success/.test(r) && await bis(dienstAn, 40000, 2000), `${alt} vorher ${!!vorher} ${r.trim()}`);
  adb('uninstall', PKG);
}
async function ausgabeVersion() { // die App, die herauskommt (nicht die Test-App)
  const apk = fs.readdirSync('apk').find(f => f.endsWith('.apk'));
  adb('install', '-r', 'apk/' + apk); sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`); oeffnen(); await warte(75000); foto('ausgabe-version');
  pruefe('Die Ausgabe-Version startet und läuft', sh(`pidof ${PKG}`).trim() && vorne().includes(PKG), vorne());
}
(async () => {
  for (const [name, f] of [['Webansicht', alteWebansicht], ['Einrichten', einrichten], ['Schutz', schutzPruefen], ['Browser', browserPruefen], PLAY ? ['Ladenbilder', ladenbilder] : ['Bilder', bilderPruefen], ['Zuhause und Kind', zuhauseUndKind], ['Neustart', neustart], ['Update', PLAY ? updatePlay : update], ['Entfernen', PLAY ? entfernenPlay : entfernen], ['Kind', kind], ...(PLAY ? [] : [['Alte Version', vonAlterVersion]]), ['Ausgabe', ausgabeVersion]]) {
    if (einrichten.gescheitert) break;
    console.log('==== ' + name); try { await f(); } catch (e) { pruefe(name + ' läuft durch', false, e.stack); }
  }
  const schlecht = ergebnisse.filter(e => !e[1]);
  fs.writeFileSync(`${aus}/${L}-ergebnis.txt`, ergebnisse.map(e => (e[1] ? 'GUT     ' : 'FEHLER  ') + e[0] + (e[2] ? '  (' + String(e[2]).trim().slice(0, 300) + ')' : '')).join('\n') + '\n');
  console.log(schlecht.length ? `${schlecht.length} von ${ergebnisse.length} Prüfungen nicht bestanden` : `alle ${ergebnisse.length} Prüfungen gut`);
  process.exit(schlecht.length ? 1 : 0);
})();
