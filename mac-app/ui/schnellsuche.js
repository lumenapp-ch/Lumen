// Schnellsuche (⌘K): tippen, Enter – und Lumen springt hin. Alles bleibt auf dem Mac.
// Seit 22.12. findet sie auch die eigenen Sachen (Dokumente, Notizen, Kalender, Mail, Tagebuch …, lib/alles-finden.js).
// Gesperrte Bereiche liefert main.js nicht; hier steht dann nur eine Zeile zum Entsperren, ohne zu verraten, ob es Treffer gäbe.
const L = window.lumen, SYM = window.LUMEN_SYM, TON = window.LUMEN_TON, N = window.LUMEN_NAMEN;
const $ = id => document.getElementById(id);
const svg = (p, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const EXTRA = {
  verlauf: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  downloads: '<path d="M12 4v11m0 0-4-4m4 4 4-4"/><path d="M5 20h14"/>',
  status: '<path d="M3 12h4l2.5-6 5 12 2.5-6h4"/>',
  hilfe: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4"/><circle cx="12" cy="16.8" r=".6" fill="currentColor"/>',
  warum: '<path d="M12 20s-7-4.3-9-8.6A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 9 4.4C19 15.7 12 20 12 20z"/>',
  sos: '<path d="M12 20s-7-4.3-9-8.6A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 9 4.4C19 15.7 12 20 12 20z"/><path d="M12 10v4M10 12h4"/>',
  tab: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 9h17"/>',
  stern: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.3 3.4 5.2 3.4 8.5s-1.1 6.2-3.4 8.5c-2.3-2.3-3.4-5.2-3.4-8.5S9.7 5.8 12 3.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  lesen: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  schild: '<path d="M12 3 4.5 6v5.5c0 4.4 3.2 8.2 7.5 9.5 4.3-1.3 7.5-5.1 7.5-9.5V6z"/><path d="m9 9 6 6"/>',
  uhr: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'
};
const icon = k => String(k || '').startsWith('w_') ? window.lumenSvg(k, 18) : svg(SYM[k] || EXTRA[k] || EXTRA.web);

// Suchwörter, damit man auch mit eigenen Worten hinfindet
const WORTE = {
  home: 'startseite anfang zuhause', tagebuch: 'journal notizen abend morgen dankbarkeit routine eintrag', programm: '90 tage plan weg advent fastenzeit', kurs: 'kurs lektion lektionen vertrauensperson gespräch gemeinsam unterwegs begleiter', beichte: 'beichte beichten priester kirche kapelle messe piusbruderschaft petrusbruderschaft fsspx fssp kathedrale dom seelsorge in der nähe karte', anlaufstellen: 'hilfe notfall notruf beratung seelsorge telefon 143 147 144 sucht selbsthilfe gruppe krise dargebotene hand anlaufstelle',
  heute: 'heiliger lesung evangelium tagesevangelium', patron: 'schutzpatron namenspatron', gebete: 'gebet beten rosenkranz vaterunser ave maria', bibel: 'schrift vers evangelium allioli psalm',
  statistik: 'zahlen fortschritt auswertung', kalender: 'termine kirchenjahr datum feiertag', mail: 'email e-mail post posteingang nachricht schreiben',
  aufgaben: 'todo to-do erinnerung liste', notizen: 'notiz notizbuch notes notion checkliste idee aufschreiben ordner', kontakte: 'adressbuch adresse telefon nummer geburtstag geburtstage namenstag freunde familie vcard', haushalt: 'geld budget ausgaben einnahmen finanzen konto haushalt sparen lohn rechnung kosten abo', karte: 'maps google navi navigation route ort', wetter: 'regen temperatur sonne',
  whatsapp: 'chat messenger', telegram: 'chat messenger', threema: 'chat messenger', zoom: 'video treffen meeting anruf',
  dokumente: 'pdf lesen datei bearbeiten unterschreiben unterschrift formular ausfüllen word umwandeln konvertieren zusammenfügen schwärzen scannen scan einscannen', dateitresor: 'tresor safe ausweis identitätskarte pass reisepass versicherung police vertrag zeugnis steuern dokumente sicher verschlüsselt scannen scan ablaufdatum', uebersetzer: 'übersetzen sprache englisch französisch italienisch', nachschlagen: 'wörterbuch duden erklären bedeutung lexikon',
  timer: 'timer kurzzeitwecker stoppuhr alarm lernzeit', rechner: 'rechnen taschenrechner prozent mwst mehrwertsteuer trinkgeld währung franken euro dollar wechselkurs umrechnen einheiten meter kilo meilen grad', qr: 'qr code scannen lesen erstellen wlan kamera barcode', fokuszeiten: 'lernen fokus ablenkung konzentration', mitteilungen: 'benachrichtigung erinnerung erinnerungen schlafenszeit bettzeit schlaf wecken aufstehen still ruhe wochenplan', passwoerter: 'passwort kennwort login anmelden', touchid: 'touch id fingerabdruck code sperre privat entsperren schützen',
  profil: 'adresse zahlung kreditkarte autofill formular', sicherung: 'backup umzug neuer mac sichern', darstellung: 'hintergrund bild schrift farbe stil warm ruhig abendmodus uhr aussehen',
  werkzeuge: 'alle werkzeuge übersicht startseite symbole', verlauf: 'history besuchte seiten', downloads: 'heruntergeladen dateien', status: 'schutz wächter version update', zuhause: 'wlan router fernseher tv konsole playstation xbox switch gäste heimnetz dns familienfilter',
  routinen: 'routine gewohnheit morgenroutine abendroutine heimkommen struktur studien forschung', haus: 'säulen verzicht gewohnheit weglassen instagram tiktok erste hilfe warum', hilfe: 'einführung fragen anleitung faq', warum: 'motivation gründe', verstehen: 'einführung thema pornografie sucht keuschheit tagesroutine tagesablauf routine', sos: 'notfall versuchung hilfe drang'
};
const EINST = [
  ['s-filter', 'Filter', 'strenge inhaltsfilter sperrliste erlaubte seiten youtube bilder'],
  ['s-apps', 'Apps', 'app sperren programme spiele limit pro app'],
  ['s-messenger', 'Messenger', 'whatsapp telegram threema zoom kanäle gruppen'],
  ['s-zeiten', 'Zeiten', 'zeitlimit abendruhe schlafenszeit bildschirmzeit tageslimit'],
  ['s-bericht', 'Bericht und Freigaben', 'wochenbericht vertrauensperson freigabe code'],
  ['s-schutz', 'Schutz und Passwort', 'passwort ändern löschschutz admin schutz']
];

let D = null, BIB = null, items = [], sel = 0, hist = [], histQ = '';
let funde = null, fundeQ = '', auf = new Set(), bewegt = false;
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function hl(text, q) {
  const t = String(text || ''); if (!q) return esc(t);
  const i = norm(t).indexOf(norm(q)); if (i < 0) return esc(t);
  return esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length));
}
// Punkte: Anfang des Namens > Wortanfang > irgendwo > Suchwort > Buchstabenfolge
// Suchwörter auch in der gewählten Sprache
const tw = w => { w = w || ''; const x = window.t && window.LUMEN_LANG && window.LUMEN_LANG !== 'de' ? window.t(w) : ''; return x && x !== w ? w + ' ' + x : w; };
function punkte(q, name, worte) {
  const n = norm(name), w = norm(worte || ''); q = norm(q).trim();
  if (!q) return 1;
  if (n.startsWith(q)) return 100 - Math.min(20, n.length - q.length);
  if (new RegExp('(^|[\\s-])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(n)) return 80;
  if (n.includes(q)) return 65;
  if (w.split(/\s+/).some(x => x.startsWith(q))) return 55;
  if (q.length >= 3 && w.includes(q)) return 45;
  let i = 0; for (const c of n) if (c === q[i]) i++;
  return i === q.length && q.length >= 2 ? 20 : 0;
}

function seiten() {
  const an = D.messenger || [], out = [{ k: 'home', name: 'Start', sub: 'Startseite' }];
  for (const [g, l] of [...window.LUMEN_GRUPPEN, ...window.LUMEN_SUCHE_DAZU]) for (const [k, sub] of l) if (!(window.lumenArWeg ? window.lumenArWeg() : []).includes(k) && (!['whatsapp', 'telegram', 'threema', 'zoom', 'zuhause'].includes(k) || an.includes(k))) out.push({ k, name: N[k], sub: tt(g) + ' · ' + tt(sub) });
  for (const w of window.LUMEN_WEBAPPS || []) out.push({ k: w.id, name: w.name, sub: 'Meine Web-Apps · ' + w.host });
  out.push({ k: 'webapp-neu', name: 'Web-App hinzufügen', sub: 'Eigene Web-App in die Seitenleiste', ic: 'alle' });
  out.push({ k: 'werkzeuge', name: 'Alle Werkzeuge', sub: 'Übersicht, Symbole der Startseite wählen', ic: 'alle' },
    { k: 'verlauf', name: 'Verlauf', sub: 'Besuchte Seiten' }, { k: 'downloads', name: 'Downloads', sub: 'Heruntergeladene Dateien' },
    { k: 'wochenbericht', name: 'Dein Wochenbericht', sub: 'Was deine Vertrauensperson sieht', ic: 'schild' },
    { k: 'touchid', name: 'Touch ID und Code', sub: 'Private Bereiche schützen', ic: 'schild' },
    { k: 'status', name: 'Status', sub: 'Schutz, Wächter und Version' }, { k: 'hilfe', name: 'Einführung und Hilfe', sub: 'Häufige Fragen' },
    { k: 'warum', name: 'Warum es sich lohnt', sub: 'Gründe und Motivation' }, { k: 'datenschutz', name: 'Datenschutz und Impressum', sub: 'Welche Daten wohin gehen', ic: 'schild' });
  if (!D.glaube && (window.lumenAusrichtung || 'katholisch') === 'katholisch') out.push({ k: 'verstehen', name: 'Zuerst verstehen', sub: 'Einführung ins Thema und Tagesroutine', ic: 'warum' });
  out.push({ k: 'haus', name: 'Dein Haus', sub: 'Verzicht, Gewohnheiten und erste Hilfe wählen', ic: 'warum' });
  if (!D.glaube) out.push({ k: 'sos', name: 'Notfall-Hilfe', sub: 'In der Versuchung: sofort Hilfe' });
  return out;
}

// Bibelstellen wie «Joh 3,16», «1 Kor 13» oder «Psalm 23»
function bibelRef(q) {
  if (!BIB) return null;
  const m = /^\s*((?:[1-5]\s*\.?\s*)?[a-zäöüß]+)\.?\s*(\d{1,3})?(?:\s*[,:.]\s*(\d{1,3}))?\s*$/i.exec(q);
  if (!m) return null;
  const n = norm(m[1]).replace(/[\s.]/g, '');
  if (n.length < 2) return null;
  const b = BIB.find(x => norm(x[2]).replace(/[\s.]/g, '') === n) || BIB.find(x => x[5] && norm(x[5]).replace(/[\s.]/g, '') === n) || (m[2] || n.length >= 4 ? BIB.find(x => norm(x[1]).replace(/^das(\d)?buch(der|des)?/, '$1').replace(/[\s.]/g, '').startsWith(n) || norm(x[1]).replace(/[\s.]/g, '').includes(n)) : null);
  if (!b) return null;
  const c = Math.max(1, Math.min(+(m[2] || 1), b[3])), v = +(m[3] || 0);
  return { b, c, v, ref: encodeURIComponent(b[2]) + '/' + c + (v ? '/' + v : ''), titel: b[2] + ' ' + c + (v ? ',' + v : ''), name: b[1] };
}
const versCache = {};
async function versText(r) {
  try {
    if (!versCache[r.b[0]]) versCache[r.b[0]] = await (await fetch('bibel/' + r.b[0] + '.json')).json();
    const data = versCache[r.b[0]], ch = data.find(x => x[0] === r.c) || data[r.c - 1];
    if (!ch) return '';
    if (r.v) { const v = ch[1].find(x => x[0] === r.v); return v ? v[1] : ''; }
    return ch[1].slice(0, 2).map(x => x[1]).join(' ');
  } catch { return ''; }
}

function sammeln() {
  const q = $('q').value.trim(), gesperrt = D.gesperrt, gruppen = [];
  const add = (titel, liste) => { if (liste.length) gruppen.push([titel, liste]); };
  const urlArtig = /^(https?:\/\/)?[^\s]+\.[a-z]{2,}(\/\S*)?$/i.test(q);
  // Rechnung direkt im Suchfeld: «1250*7.7%» zeigt das Ergebnis, Enter öffnet den Rechner
  if (/\d/.test(q) && /[+\-*/×÷^%√]/.test(q.replace(/^-/, '')) && /^[\d\s.,’'+\-*/×÷:()%^√π]+$/.test(q) && window.lumenRechnen) {
    try { const v = window.lumenRechnen(q); if (Number.isFinite(v)) add('Rechnen', [{ art: 'q', seite: 'rechner', q, ic: 'rechner', titel: '= ' + new Intl.NumberFormat('de-CH', { maximumFractionDigits: 10 }).format(v), sub: q + ' · Im Rechner öffnen' }]); } catch {}
  }
  // Bibelstelle zuerst, wenn eine Zahl dabei ist (sonst würde «Joh» nur die Seite finden)
  const r = !gesperrt && q && !urlArtig ? bibelRef(q) : null;
  if (r && /\d/.test(q)) add('Bibel', [{ art: 'bibel', ref: r.ref, ic: 'bibel', titel: r.titel, sub: r.name, vers: r }]);
  const s = seiten().map(x => ({ ...x, p: punkte(q, x.name, tw(WORTE[x.k]) + ' ' + x.sub) })).filter(x => x.p > 0);
  if (!q) {
    const vor = ['home', 'tagebuch', 'heute', 'bibel', 'kalender', 'programm'];
    add('Vorschläge', vor.map(k => s.find(x => x.k === k)).filter(Boolean).map(x => ({ art: 'seite', k: x.k, ic: x.ic || x.k, titel: x.name, sub: x.sub })));
    const ak = [{ art: 'aktion', k: 'neuerTab', ic: 'plus', titel: 'Neuer Tab', sub: '⌘T' }];
    if (D.web) ak.push({ art: 'aktion', k: 'werbeblocker', ic: 'schild', titel: 'Werbeblocker für diese Seite', sub: D.werbe && D.werbe.an ? (D.werbe.ausnahme ? 'Auf dieser Seite aus' : 'An') : 'Aus' });
    add('Aktionen', ak);
    return gruppen;
  }
  s.sort((a, b) => b.p - a.p);
  add('Werkzeuge und Seiten', s.slice(0, 6).map(x => ({ art: 'seite', k: x.k, ic: x.ic || x.k, titel: x.name, sub: x.sub, p: x.p })));
  const e = EINST.map(([sec, name, w]) => ({ sec, name, p: punkte(q, name, tw(w) + ' einstellungen') })).filter(x => x.p > 0).sort((a, b) => b.p - a.p);
  const es = e.slice(0, 3).map(x => ({ art: 'einst', sec: x.sec, ic: 'settings', titel: x.name, sub: 'Schutz und Filter · mit Passwort der Vertrauensperson', p: x.p }));
  const ue = punkte(q, 'Einstellungen', 'optionen übersicht'), sf = punkte(q, 'Schutz und Filter', 'vertrauensperson passwort');
  if (ue > 0) es.unshift({ art: 'seite', k: 'einstellungen', ic: 'settings', titel: 'Einstellungen', sub: 'Übersicht aller Einstellungen', p: ue });
  if (sf > 0 && !es.some(x => x.art === 'einst')) es.push({ art: 'einst', sec: '', ic: 'settings', titel: 'Schutz und Filter', sub: 'Mit Passwort der Vertrauensperson', p: sf });
  add('Einstellungen', es.sort((a, b) => b.p - a.p).slice(0, 4));
  const ak = [];
  for (const a of [{ k: 'neuerTab', ic: 'plus', titel: 'Neuer Tab', w: 'tab öffnen' }, ...(D.web ? [{ k: 'lesemodus', ic: 'lesen', titel: 'Lesemodus', w: 'lesen ruhig artikel' }, { k: 'lesezeichen', ic: 'stern', titel: 'Lesezeichen setzen oder entfernen', w: 'favorit merken' }, { k: 'werbeblocker', ic: 'schild', titel: 'Werbeblocker', w: 'werbung cookies tracker blocker' }] : [])]) {
    const p = punkte(q, a.titel, a.w); if (p > 0) ak.push({ art: 'aktion', k: a.k, ic: a.ic, titel: a.titel, sub: 'Aktion', p });
  }
  add('Aktionen', ak.sort((a, b) => b.p - a.p).slice(0, 3));
  if (!gesperrt) {
    // Eigene Sachen: höchstens drei je Bereich, der Rest hinter «Alle … anzeigen»
    if (funde && fundeQ === q) {
      for (const g of funde.gruppen) {
        const alle = auf.has(g.b), l = g.treffer.slice(0, alle ? 30 : 3).map(f => ({ art: 'fund', b: g.b, id: f.id, ic: g.b, fund: window.lumenFund(g.b, f), fertig: f.fertig, p: f.p, eigen: true }));
        if (!alle && g.zahl > 3) l.push({ art: 'mehr', b: g.b, titel: 'Alle ' + Math.min(30, g.zahl) + ' anzeigen' });
        add(N[g.b] || g.b, l);
      }
      if (funde.zu.length) add('Privat', [{ art: 'entsperren', ic: 'schild', titel: 'Auch in deinen privaten Sachen suchen', sub: funde.zu.slice(0, 4).map(b => tt(N[b] || b)).join(', ') + ' · ' + tt(funde.touchId ? 'mit Touch ID öffnen' : funde.hatCode ? 'mit deinem Code öffnen' : 'mit dem Passwort des Macs öffnen'), p: 40 }]);
    }
    const tb = D.tabs.filter(t => !t.aktiv && /^https?:/.test(t.url) && (norm(t.title).includes(norm(q)) || norm(t.url).includes(norm(q)))).slice(0, 4);
    add('Offene Tabs', tb.map(t => ({ art: 'tab', id: t.id, ic: 'tab', titel: t.title, sub: t.url })));
    const lz = D.lesezeichen.filter(b => norm(b.title).includes(norm(q)) || norm(b.url).includes(norm(q))).slice(0, 5);
    add('Lesezeichen', lz.map(b => ({ art: 'url', url: b.url, ic: 'stern', titel: b.title, sub: b.url })));
    const lzUrls = new Set(lz.map(b => b.url));
    if (histQ === q) add('Verlauf', hist.filter(h => !lzUrls.has(h.url)).slice(0, 4).map(h => ({ art: 'url', url: h.url, ic: 'uhr', titel: h.title, sub: h.url })));
    if (r && !/\d/.test(q)) add('Bibel', [{ art: 'bibel', ref: r.ref, ic: 'bibel', titel: r.name, sub: 'In der Bibel aufschlagen' }]);
    const web = [];
    if (urlArtig) web.push({ art: 'url', url: /^https?:/i.test(q) ? q : 'https://' + q, ic: 'web', titel: 'Öffnen: ' + q, sub: 'Webseite im aktuellen Tab' });
    web.push({ art: 'suche', q, ic: 'web', titel: 'Im Web suchen: «' + q + '»', sub: 'Google mit Lumen-Filter' });
    if (!urlArtig && !r && q.length > 1) web.push({ art: 'q', seite: 'nachschlagen', q, ic: 'nachschlagen', titel: 'Nachschlagen: «' + q + '»', sub: 'Wort erklären lassen' }, { art: 'q', seite: 'uebersetzer', q, ic: 'uebersetzer', titel: 'Übersetzen: «' + q + '»', sub: 'Im Übersetzer öffnen' });
    add('Im Web', web);
  }
  // Beste Gruppe nach oben: wenn ein Werkzeug sehr gut passt, kommt es vor die Bibel
  const best = g => Math.max(0, ...g[1].map(x => x.p || 0));
  const fest = gruppen.filter(g => ['Im Web', 'Offene Tabs', 'Lesezeichen', 'Verlauf'].includes(g[0]));
  const oben = gruppen.filter(g => !fest.includes(g)).sort((a, b) => (a[0] === 'Rechnen' ? -1 : b[0] === 'Rechnen' ? 1 : a[0] === 'Bibel' && /\d/.test(q) ? -1 : b[0] === 'Bibel' && /\d/.test(q) ? 1 : best(b) - best(a)));
  return [...oben, ...fest];
}

const tt = s => (window.t ? window.t(s) : s);
const merk = it => it ? [it.art, it.k, it.sec, it.url, it.b, it.id].join('|') : '';
function zeichnen() {
  const vorher = bewegt ? merk(items[sel]) : '';
  const q = $('q').value.trim(), gr = sammeln(), box = $('liste');
  items = []; let h = '';
  for (const [titel, liste] of gr) {
    h += `<div class="gr">${esc(titel)}</div>`;
    for (const it of liste) {
      const i = items.length; items.push(it);
      if (it.art === 'mehr') { h += `<div class="it mehr" data-i="${i}">${esc(it.titel)}</div>`; continue; }
      if (it.art === 'fund') { h += `<div class="it${it.fertig ? ' fertig' : ''}" data-i="${i}"><span class="tile ${TON[it.ic] || 'gold'}">${icon(it.ic)}</span><span class="tx"><b>${it.fund.titel}</b>${it.fund.unter ? `<small>${it.fund.unter}</small>` : ''}</span><span class="wann">${it.fund.wann}</span><span class="ret">↵</span></div>`; continue; }
      const ton = TON[it.ic] || (it.ic === 'web' || it.ic === 'tab' || it.ic === 'uhr' ? 'blau' : it.ic === 'stern' || it.ic === 'schild' ? 'gold' : it.ic === 'sos' || it.ic === 'warum' ? 'rot' : 'navy');
      h += `<div class="it${it.art === 'entsperren' ? ' privat' : ''}" data-i="${i}"><span class="tile ${ton}">${icon(it.ic)}</span><span class="tx"><b>${hl(it.titel, it.art === 'suche' || it.art === 'q' ? '' : q)}</b><small${it.vers ? ' class="vers" data-v="1"' : ''}>${esc(it.sub)}</small></span><span class="ret">↵</span></div>`;
    }
  }
  box.innerHTML = h || '<div class="leer">Nichts gefunden.</div>';
  if (vorher) { const j = items.findIndex(x => merk(x) === vorher); if (j >= 0) sel = j; } // spätere Treffer verschieben die Auswahl nicht
  sel = Math.min(sel, Math.max(0, items.length - 1));
  markieren();
  const bi = items.find(x => x.vers);
  if (bi) versText(bi.vers).then(t => { const el = box.querySelector('[data-v]'); if (el && t) el.textContent = t; });
}
function markieren(scroll) {
  document.querySelectorAll('.it').forEach(el => el.classList.toggle('on', +el.dataset.i === sel));
  if (scroll) { const el = document.querySelector('.it.on'); if (el) el.scrollIntoView({ block: 'nearest' }); }
}
function los(it) {
  if (!it) return;
  if (it.art === 'mehr') { auf.add(it.b); bewegt = false; return zeichnen(); }
  if (it.art === 'entsperren') return entsperren();
  const { art, k, sec, url, id, ref, q, seite, b } = it;
  L.schnellsuche('los', { art, k, sec, url, id, ref, q, seite, b });
}
// ---------- Eigene Sachen ----------
let ft = null;
async function suchen(q) {
  const r = await L.schnellsuche('inhalte', q);
  if ($('q').value.trim() !== q) return;
  funde = r; fundeQ = q; zeichnen();
  // Der Apple-Kalender braucht länger und kommt nach (nur wenn er in Lumen eingeschaltet ist)
  if (r && r.appleFehlt) { clearTimeout(ft); ft = setTimeout(async () => { if (await L.schnellsuche('apple') && $('q').value.trim() === q) { funde = await L.schnellsuche('inhalte', q); zeichnen(); } }, 700); }
}
let fragt = false;
async function entsperren() {
  if (fragt || !funde) return;
  if (funde.touchId) {
    fragt = true; const r = await L.schnellsuche('touchid'); fragt = false;
    if (r && r.ok) return offen();
    $('q').focus(); if (!funde.hatCode) return;
  }
  schlossZeigen(!funde.hatCode);
}
function offen() { $('schloss').hidden = true; $('schloss').textContent = ''; $('q').focus(); sel = 0; bewegt = false; suchen($('q').value.trim()); }
// Eigener Code oder Passwort des Mac-Kontos, wie auf der Sperrseite (privat.html)
function schlossZeigen(mac) {
  const s = $('schloss'); s.hidden = false;
  s.innerHTML = `<p>${mac ? 'Entsperre deine privaten Sachen mit dem Passwort deines Mac-Benutzerkontos.' : 'Entsperre deine privaten Sachen mit deinem eigenen Code.'}</p><input type="password" id="sIn" aria-label="${mac ? 'Passwort des Macs' : 'Dein Code'}" ${mac ? '' : 'inputmode="numeric" maxlength="6"'}><div class="msg" role="status"></div>${mac ? '' : '<a role="button" tabindex="0">Code vergessen?</a>'}`;
  const f = $('sIn'), msg = s.querySelector('.msg'), a = s.querySelector('a'); f.focus();
  const los = async () => {
    const wert = f.value; f.value = ''; const r = await L.schnellsuche(mac ? 'macpw' : 'code', wert);
    if (r && r.ok) return offen();
    msg.textContent = r && r.pause ? 'Zu viele Versuche. Bitte warte ein paar Minuten.' : mac ? 'Das Passwort stimmt nicht.' : 'Der Code stimmt nicht.';
  };
  if (mac) f.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (f.value) los(); } };
  else f.oninput = () => { f.value = f.value.replace(/\D/g, '').slice(0, 6); if (f.value.length === 6) los(); };
  if (a) a.onclick = () => schlossZeigen(true);
}
let ht = null, it2 = null;
$('q').addEventListener('input', () => {
  sel = 0; bewegt = false; auf.clear(); clearTimeout(ft); if (!$('schloss').hidden) { $('schloss').hidden = true; $('schloss').textContent = ''; }
  zeichnen();
  clearTimeout(ht); const q = $('q').value.trim();
  clearTimeout(it2); if (q.length >= 2 && D && !D.gesperrt) it2 = setTimeout(() => suchen(q), 150);
  if (q.length >= 2 && D && !D.gesperrt) ht = setTimeout(async () => { hist = await L.schnellsuche('verlauf', q) || []; histQ = q; if ($('q').value.trim() === q) zeichnen(); }, 120);
});
document.addEventListener('keydown', e => {
  if (e.target.id === 'sIn' && e.key !== 'Escape') return;
  if (e.key === 'Escape') { e.preventDefault(); L.schnellsuche('zu'); }
  else if (e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); bewegt = true; sel = Math.min(items.length - 1, sel + 1); markieren(true); }
  else if (e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey)) { e.preventDefault(); bewegt = true; sel = Math.max(0, sel - 1); markieren(true); }
  else if (e.key === 'Enter') { e.preventDefault(); los(items[sel]); }
});
$('liste').addEventListener('mousemove', e => { const el = e.target.closest('.it'); if (el && +el.dataset.i !== sel) { sel = +el.dataset.i; markieren(); } });
$('liste').addEventListener('click', e => { const el = e.target.closest('.it'); if (el) los(items[+el.dataset.i]); });
$('hinten').addEventListener('mousedown', () => L.schnellsuche('zu'));

(async () => {
  [D, BIB] = await Promise.all([L.schnellsuche('daten'), fetch('bibel/index.json').then(r => r.json()).catch(() => null)]);
  D = D || { messenger: [], lesezeichen: [], tabs: [], gesperrt: false, web: false };
  zeichnen(); $('q').focus();
})();
