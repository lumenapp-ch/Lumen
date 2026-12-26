const $ = id => document.getElementById(id);
const P = (c, a) => window.lumen.programm(c, a);
const datum = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString((window.LUMEN_LOCALE || 'de-CH'), { day: 'numeric', month: 'long', year: 'numeric' }); };
let stand = null, sel = decodeURIComponent(location.hash.slice(1)) || null, neuWahl = false;

function show(id) { for (const x of ['wahl', 'aktiv', 'fertig', 'bereich']) $(x).classList.toggle('hidden', x !== id); }

// Karten der Kurse: Bild, Dauer, Versprechen, was man bekommt, für wen (Werbung im besten Sinn)
const KINFO = {
  erstehilfe: { bild: window.lumenSaeulen.kursBild({ id: 'erstehilfe' }), badge: '7 Tage · etwa 10 Minuten am Tag', lab: 'Für den Anfang', vers: 'Neu anfangen oder nach einem Fall wieder Boden finden.',
    punkte: ['Jeden Tag nur ein Schritt', 'Eine Hürde, ein Mensch, ein Plan', 'Danach geht es weiter, wenn du willst'], fuer: 'du jetzt Hilfe brauchst und noch nicht an 90 Tage denken magst.' },
  frauen: { bild: window.lumenSaeulen.kursBild({ id: 'frauen' }), badge: '28 Tage · etwa 10 Minuten am Tag', lab: 'Für Frauen', vers: 'Du bist nicht die Einzige.',
    punkte: ['Über Geschichten, Chats und Fantasien, nicht nur über Bilder', 'Trost, Einsamkeit, Vergleich und alte Wunden', 'Dein eigener Plan für schwere Momente'], fuer: 'du als Frau damit kämpfst und kaum jemandem davon erzählen kannst.' },
  reinheit: { bild: window.lumenSaeulen.kursBild({ id: 'reinheit' }), badge: '90 Tage · etwa 10 Minuten am Tag', lab: 'Für dich allein', vers: 'Ein Weg zu einem freien Herzen, Tag für Tag.',
    punkte: ['Jeden Tag ein Wort, ein Impuls, ein Vorsatz und eine Übung', 'Dein eigener Plan für schwere Momente wächst mit', 'Wenn du fällst: neu anfangen statt aufgeben'], fuer: 'du ernsthaft von einer Gewohnheit loskommen willst.' }
};
const KURS_KARTE = { bild: 'meer-goldene-stunde', badge: '12 Wochen · 1 Gespräch pro Woche', lab: 'Mit deiner Vertrauensperson', titel: 'Gemeinsam unterwegs', vers: 'Zu zweit ist der Weg leichter.',
  punkte: ['Jede Woche ein ehrliches Gespräch mit drei Fragen', 'Deine Vertrauensperson bekommt einen Leitfaden', 'Gleiche Themen wie «90 Tage Freiheit»'], fuer: 'du nicht mehr allein kämpfen willst.' };
const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
function karte(i, titel) {
  const c = mk('div', 'kk'), b = mk('div', 'bild'); b.style.backgroundImage = `url("bilder/${i.bild}-klein.jpg")`;
  if (i.badge) b.append(mk('span', i.gruen ? 'gruen' : '', i.badge));
  const inn = mk('div', 'in'); inn.append(mk('div', 'lab', i.lab || ''), mk('h2', '', titel));
  if (i.vers) inn.append(mk('p', 'vers', i.vers));
  if (i.punkte) { const ul = mk('ul'); for (const x of i.punkte) ul.append(mk('li', '', x)); inn.append(ul); }
  if (i.fuer) { const f = mk('p', 'fuer'); f.append(mk('b', '', 'Für dich, wenn '), document.createTextNode(i.fuer)); inn.append(f); }
  c.append(b, inn); return [c, inn];
}
async function liste() {
  const L = await P('liste'), box = $('liste'); box.innerHTML = '';
  const kampf = !document.documentElement.classList.contains('modus-glaube');
  for (const p of L) {
    // Advent und Fastenzeit: in Vorbereitung, nur wer schon unterwegs ist, sieht seinen Weg
    if (p.saison && !p.laeuft) continue;
    const info = KINFO[p.id] || { bild: window.lumenSaeulen.kursBild(p), lab: p.untertitel, vers: p.text };
    const [c, inn] = karte(info, p.titel); c.dataset.kurs = p.id;
    const k = mk('div', 'knopfe');
    if (p.laeuft) {
      c.querySelector('.bild').append(Object.assign(mk('span', 'gruen', 'Läuft schon'), { style: 'left:auto;right:12px' }));
      const b = mk('button', '', 'Ansehen'); b.onclick = () => { sel = p.id; neuWahl = false; laden(); }; k.append(b);
      inn.append(k); box.append(c); continue;
    }
    const b1 = mk('button', '', 'Heute beginnen'); b1.onclick = async () => { await P('beginnen', { id: p.id }); sel = p.id; neuWahl = false; laden(); };
    const b2 = mk('button', 'sec', 'Morgen beginnen'); b2.onclick = async () => { await P('beginnen', { id: p.id, morgen: true }); sel = p.id; neuWahl = false; laden(); };
    const b3 = mk('button', 'sec', 'Mehr erfahren');
    const mehr = mk('div', 'mehr hidden');
    if ((p.wochen || []).length) {
      mehr.append(mk('div', '', `${p.tage} Tage in ${p.wochen.length} Wochen:`));
      const ol = mk('ol'); for (const w of p.wochen) ol.append(mk('li', '', w[1])); mehr.append(ol);
    } else mehr.append(mk('div', '', p.text || ''));
    const ein = mk('div', 'small'); ein.style.marginTop = '8px';
    const weiter = mk('a', '', 'Ich bin schon weiter'); weiter.style.cssText = 'cursor:pointer;color:var(--acc)';
    const feld = mk('span', 'hidden'); feld.innerHTML = ' Heute ist Tag <input type="number" min="1" style="width:70px"> ';
    const ok = mk('button', 'mini', 'Einsteigen'); feld.append(ok); ein.append(weiter, feld);
    weiter.onclick = () => { feld.classList.remove('hidden'); feld.querySelector('input').max = p.tage; feld.querySelector('input').focus(); };
    ok.onclick = async () => { const n = parseInt(feld.querySelector('input').value, 10); if (!(n >= 1 && n <= p.tage)) return; await P('beginnen', { id: p.id, tag: n }); sel = p.id; neuWahl = false; laden(); };
    b3.onclick = () => { mehr.classList.toggle('hidden'); b3.textContent = mehr.classList.contains('hidden') ? 'Mehr erfahren' : 'Weniger'; };
    k.append(b1, b2, b3); inn.append(mehr, k, ein); box.append(c);
  }
  if (kampf) {
    const [c, inn] = karte(KURS_KARTE, KURS_KARTE.titel);
    const k = mk('div', 'knopfe'), b = mk('button', '', 'Zum Kurs'); b.onclick = () => window.lumen.ui('seite', 'kurs');
    k.append(b); inn.append(k); $('liste2').replaceChildren(c);
  }
  bereiche();
}

// «Was möchtest du stärken?»: jede Säule mit Bild und kurzem Text. Antippen zeigt, wofür sie steht, drei Impulse und was in Lumen dazu passt.
const bild = (e, s) => { const [b, ort] = window.lumenSaeulen.BILD[s]; e.style.backgroundImage = `url("bilder/${b}.jpg"), url("bilder/${b}-klein.jpg")`; e.style.backgroundPosition = ort; return e; };
const fundament = s => s === 'glaube' || s === 'warum';
let offenB = null; // [Säule, Nummer des Impulses oder null]
function bereiche() {
  $('bereiche').replaceChildren(...window.lumenSaeulen.auswahl(window.lumenAusrichtung).map(s => {
    const B = window.lumenBereiche[s], d = mk('div'), b = bild(mk('button', 'tf-sb'), s); b.type = 'button'; b.dataset.saeule = s;
    b.append(mk('b', '', window.lumenSaeulen.NAME[s]), mk('span', '', B.ruf)); b.onclick = () => bereich(s); d.append(b, mk('p', '', B.kurz)); return d;
  }));
}
function bereich(s, n) {
  offenB = [s, n == null ? null : n]; const B = window.lumenBereiche[s], N = window.lumenSaeulen.NAME[s], x = $('bereich'), txt = t => window.lumenAusrichtung === 'christlich' && (B.christlich || {})[t] || t;
  const kopf = bild(mk('div', 'tf-sb'), s), hz = (t, p) => { const h = mk('div', 'hz'); h.append(mk('b', '', t), mk('p', '', p)); return h; }, k = mk('div', 'knopfe');
  const knopf = (t, cls, tun) => { const b = mk('button', cls, t); b.type = 'button'; b.onclick = tun; k.append(b); };
  const zurueck = () => { offenB = null; show('wahl'); const b = document.querySelector(`[data-saeule="${s}"]`); if (b) { b.scrollIntoView({ block: 'center' }); b.focus({ preventScroll: true }); } };
  if (n != null) {
    const [t, p, h] = B.impulse[n]; kopf.append(mk('small', '', N), mk('h1', '', t));
    if (B.impulse[n + 1]) knopf('Nächster Impuls', '', () => bereich(s, n + 1)); else knopf('Fertig', '', () => bereich(s));
    if (B.impulse[n + 1]) knopf('Zurück', 'sec', () => bereich(s));
    x.replaceChildren(kopf, mk('p', 'bsatz', txt(p)), hz('Zum Ausprobieren', txt(h)), k);
  } else {
    kopf.append(mk('h1', '', N), mk('span', '', B.ruf)); knopf('Alle Kurse', 'sec', zurueck);
    const im = B.impulse.map(([t, p], i) => { const b = mk('button', 'im'); b.type = 'button'; b.append(mk('b', '', t), mk('span', '', B.impulse[i][2] && txt(B.impulse[i][2]))); b.onclick = () => bereich(s, i); return b; });
    const da = B.dazu.map(([t, seite]) => { const b = mk('button', 'im'); b.type = 'button'; b.append(mk('b', '', t)); b.onclick = () => window.lumen.ui('seite', seite); return b; });
    x.replaceChildren(kopf, mk('p', 'bsatz', B.satz), mk('h2', '', fundament(s) ? 'Das Fundament' : 'Wofür diese Säule steht'), ...B.sinn.map(t => mk('p', '', txt(t))), hz('Im Zusammenspiel', B.spiel), mk('h2', '', 'Impulse, je eine Minute'), ...im, mk('h2', '', 'In Lumen dazu'), ...da, k);
  }
  show('bereich'); scrollTo(0, 0); const h = kopf.querySelector('h1'); h.tabIndex = -1; h.focus({ preventScroll: true });
}
document.addEventListener('lumen-ausrichtung', () => { if (offenB && !window.lumenSaeulen.auswahl(window.lumenAusrichtung).includes(offenB[0])) { offenB = null; show('wahl'); } if (!$('wahl').classList.contains('hidden')) bereiche(); else if (offenB) bereich(...offenB); });

// Startseite «Kurse»: warum ein Kurs hilft; lässt sich überspringen (nur auf diesem Gerät gemerkt)
const KSTART = 'lumenKurseStartAus';
function kursStart(zwingen) {
  const kampf = !document.documentElement.classList.contains('modus-glaube');
  if (!kampf || (!zwingen && localStorage.getItem(KSTART) === '1')) return false;
  for (const x of ['wahl', 'aktiv', 'fertig', 'bereich']) $(x).classList.add('hidden');
  $('tabs').classList.add('hidden');
  $('kstart').classList.remove('hidden'); $('kstartAus').checked = localStorage.getItem(KSTART) === '1';
  return true;
}
function kursStartZu() { $('kstart').classList.add('hidden'); show('wahl'); }
document.querySelectorAll('.zuKursen').forEach(b => b.onclick = () => { localStorage.setItem(KSTART, $('kstartAus').checked ? '1' : '0'); kursStartZu(); liste(); scrollTo(0, 0); });
$('warumKurs').onclick = () => { kursStart(true); scrollTo(0, 0); };
document.querySelectorAll('#kstart .o[data-zu]').forEach(b => b.onclick = () => {
  localStorage.setItem(KSTART, $('kstartAus').checked ? '1' : '0');
  if (b.dataset.zu === 'kurs') return window.lumen.ui('seite', 'kurs');
  kursStartZu(); liste().then(() => { const k = $('liste').querySelector(`[data-kurs="${b.dataset.zu}"]`); if (k) k.scrollIntoView({ behavior: 'smooth' }); });
});

function weg(s) {
  const w = $('weg'); w.innerHTML = '';
  for (const t of s.tage) {
    const i = document.createElement('i'); i.textContent = t.n;
    if (t.done) i.className = 'd'; else if (t.ausgelassen) i.className = 'x'; else if (t.vorbei) i.className = 'm';
    if (t.n === s.n) i.classList.add('h');
    i.title = t.titel ? `Tag ${t.n}: ${t.titel}` + (t.ausgelassen && !t.done ? ' (vor deinem Einstieg)' : t.vorbei && !t.done ? ' (verpasst)' : '') : `Tag ${t.n} öffnet sich an seinem Tag`;
    w.append(i);
  }
}

function urkunde(s) {
  show('fertig');
  $('uTitel').textContent = s.titel;
  const e = s.start.split('-').map(Number), ende = new Date(e[0], e[1] - 1, e[2] + s.len - 1);
  $('uZeit').textContent = `vom ${datum(s.start)} bis ${ende.toLocaleDateString((window.LUMEN_LOCALE || 'de-CH'), { day: 'numeric', month: 'long', year: 'numeric' })}`;
  $('uZahl').textContent = `${s.erledigt} von ${s.len} Tagen bewusst gelebt`;
}

function tabs(L) {
  const t = $('tabs'); t.innerHTML = ''; t.classList.toggle('hidden', !L.length);
  for (const p of L) {
    const b = document.createElement('button'); b.className = !neuWahl && p.id === sel ? 'an' : '';
    const i = document.createElement('i'); if (p.erledigt || p.fertig) i.className = 'ok';
    b.append(i, document.createTextNode(p.titel + (p.n && !p.fertig ? ' · Tag ' + p.n : p.fertig ? ' · geschafft' : p.bald ? ' · ab morgen' : '')));
    b.onclick = () => { sel = p.id; neuWahl = false; laden(); }; t.append(b);
  }
  const n = document.createElement('button'); n.className = 'neu' + (neuWahl ? ' an' : ''); n.textContent = 'Alle Kurse';
  n.onclick = () => { neuWahl = true; laden(); }; t.append(n);
}

// 90 Tage Freiheit: Säule der Woche mit ihrem einen Schritt (saeulen.js)
function saeuleDerWoche() {
  const ws = stand && stand.id === 'reinheit' && stand.heute && window.lumenSaeulen.weg(stand.n, window.lumenAusrichtung);
  $('hSaeule').classList.toggle('hidden', !ws); if (!ws) return;
  $('hSBild').style.backgroundImage = `url("bilder/${ws.bild}-klein.jpg")`; $('hSBild').style.backgroundPosition = ws.ort;
  $('hSName').textContent = ws.name; $('hSSchritt').textContent = ws.schritt;
}
document.addEventListener('lumen-ausrichtung', saeuleDerWoche);
// 90 Tage Freiheit: wozu man in dieser Woche Ja sagt (Woche 9 lautet «ohne Konfession» anders), und einer der eigenen Gründe, jeden Tag ein anderer
const WOCHEN_JA = [
  'Ja zu dem Menschen, der ich werden will.',
  'Ja zum Aufstehen, jedes Mal.',
  'Ja zu einem Leben, in dem ich nichts verstecken muss.',
  'Ja zu ruhigen Abenden und klaren Morgen.',
  'Ja zu einem wachen Blick auf mich selbst.',
  'Ja zu dem, wonach ich mich wirklich sehne.',
  'Ja zur Wahrheit über mich.',
  'Ja zu einem Willen, der auch im Sturm hält.',
  ['Ja zu Gott, aus dem ich lebe.', 'Ja zu dem, was mir Kraft gibt.'],
  'Ja zu einer Liebe, die sich schenkt.',
  'Ja zur Freude und zu den Menschen, die mich brauchen.',
  'Ja zur Treue, auch wenn es gut läuft.',
  'Ja zu einem Leben, das anderen Licht gibt.'
];
function jaDerWoche() {
  const an = !!(stand && stand.id === 'reinheit' && stand.heute), j = an && WOCHEN_JA[Math.floor((stand.n - 1) / 7)];
  $('hJa').classList.toggle('hidden', !j); if (j) $('hJaTxt').textContent = Array.isArray(j) ? j[window.lumenAusrichtung === 'ohne' ? 1 : 0] : j;
}
document.addEventListener('lumen-ausrichtung', jaDerWoche);
async function zielDesTages() {
  const an = !!(stand && stand.id === 'reinheit' && stand.heute && stand.n > 1); $('hZiel').classList.toggle('hidden', !an); if (!an) return $('hZielFeld').classList.add('hidden');
  await schwerLaden(); zielZeigen();
}
function zielZeigen() {
  const g = lumenGruende.desTages(schwerDaten.warum, stand.n), b = $('hGrund'); b.translate = !g; b.textContent = g || 'Wofür willst du frei sein?';
  if ($('hZielFeld').classList.contains('hidden')) $('hZielAend').textContent = g ? 'Ändern' : 'Aufschreiben';
}
$('hZielAend').onclick = async () => {
  const f = $('hZielFeld'), zu = f.classList.toggle('hidden');
  if (zu) { if (f.sichern) await f.sichern(); return zielZeigen(); }
  await schwerLaden(); $('hZielAend').textContent = 'Fertig'; feld('warum', f, zielZeigen, true); f.querySelector('textarea').focus();
};
async function laden() {
  const L = await P('plaene') || [];
  if (!L.find(p => p.id === sel)) sel = (L.find(p => !p.erledigt && !p.bald && !p.fertig) || L[0] || {}).id || null;
  tabs(L);
  if (!sel || neuWahl) { show('wahl'); if (!L.length && !neuWahl) kursStart(false); return liste(); }
  const s = stand = await P('stand', sel);
  if (!s || !s.aktiv) { show('wahl'); return liste(); }
  if (s.n > s.len) return urkunde(s);
  show('aktiv');
  $('aLab').textContent = s.titel + (s.abschnitt ? ' · ' + s.abschnitt : '');
  $('aTag').textContent = s.n < 1 ? 'Beginnt morgen' : `Tag ${s.n} von ${s.len}`;
  $('aStand').textContent = s.erledigt === 1 ? 'Ein Tag abgeschlossen' : `${s.erledigt} Tage abgeschlossen`;
  $('aBar').style.width = Math.max(0, Math.min(100, 100 * s.n / s.len)) + '%';
  $('tagAnders').parentElement.classList.toggle('hidden', !!s.saison);
  $('beenden').textContent = s.saison ? 'Diesen Weg für dieses Jahr beenden' : 'Plan beenden';
  $('heute').classList.toggle('hidden', !s.heute); $('morgen').classList.toggle('hidden', !!s.heute);
  $('fragen').classList.toggle('hidden', !(s.fragen && !s.profil) && !fragenOffen);
  $('fAend').classList.toggle('hidden', !s.fragen || !s.profil);
  neuZeigen(!!(s.gefallen && s.heute));
  if (s.fragen) profilZeigen(s.profil || {});
  if (s.heute) {
    const h = variante(s.heute, s.profil), w = s.woche ? Math.floor((s.n - 1) / 7) + 1 : 0;
    $('hAbschnitt').textContent = w ? (window.t ? window.t('Woche {0} · {1}') : 'Woche {0} · {1}').replace('{0}', w).replace('{1}', s.woche) : 'Heute · Tag ' + s.n;
    saeuleDerWoche(); jaDerWoche(); zielDesTages();
    const band = MEILENSTEIN[s.n]; $('hBand').classList.toggle('hidden', !band || !s.fragen); $('hBand').textContent = band || '';
    $('hTitel').textContent = h.t; $('hVers').textContent = h.v[0]; $('hRef').textContent = h.v[1];
    $('hImp').textContent = h.i; $('hAuf').textContent = h.a; $('hGebet').textContent = h.g;
    $('hZusatz').classList.toggle('hidden', !h.zusatz); $('hZusatz').textContent = h.zusatz || '';
    $('hVorBox').classList.toggle('hidden', !h.vor); $('hVor').textContent = h.vor || '';
    $('hFrageW').classList.toggle('hidden', !h.f); $('hFrage').textContent = h.f || '';
    $('hHilfeBox').classList.toggle('hidden', !h.hilfe); $('hHilfe').textContent = h.hilfe || '';
    planFeld(h.plan);
    appsZeigen(h.apps);
    bewegung(s);
    $('hAufCb').checked = s.aufgabe;
    const done = s.tage[s.n - 1].done;
    $('hFertig').parentElement.classList.toggle('hidden', done);
    $('hGut').classList.toggle('hidden', !done);
    $('hGut').textContent = s.n === s.len ? (s.saison ? 'Gesegnete Festtage!' : 'Geschafft! Morgen wartet deine Urkunde.') : `Gut gemacht. Morgen öffnet sich Tag ${s.n + 1}.`;
  }
  weg(s);
  $('spLinks').classList.toggle('hidden', !s.plan);
  if (!$('schwer').classList.contains('hidden')) schwerZeigen();
}

// ---------- 90 Tage Freiheit: Lebensstand, Varianten, Plan für schwere Momente, Neu anfangen ----------
const MEILENSTEIN = { 30: 'Ein Monat! 30 Tage bist du schon unterwegs. Erzähl jemandem davon.', 45: 'Halbzeit! 45 Tage liegen hinter dir. Schau zurück, wie viel schon gewachsen ist.', 60: 'Zwei Drittel geschafft. 60 Tage Treue im Kleinen.' };
// Reihenfolge und Namen der Abschnitte im Plan (die Schlüssel kommen aus den Tagen, Feld «plan»)
const PLAN = [['warum', 'Mein Warum'], ['erstehilfe', 'Das kommt zuerst'], ['wenndann', 'Meine Wenn-Dann-Pläne'], ['ausloeser', 'Meine Auslöser'], ['risikozeiten', 'Meine Risikozeiten'], ['fuechse', 'Kleine Füchse: frühe Warnzeichen'], ['ampel', 'Meine Ampel'], ['kette', 'Hier unterbreche ich die Kette'], ['huerden', 'Meine Hürden'], ['appwahl', 'Meine Apps'], ['gegensaetze', 'Meine Gegen-Sätze'], ['sehnsucht', 'Was ich eigentlich suche'], ['gutes', 'Was mir guttut'], ['notbewegung', 'Meine Notfall-Bewegung'], ['sportziel', 'Mein Bewegungsziel'], ['freuden', 'Meine Freuden'], ['kraft', 'Meine Kraftquellen'], ['menschen', 'Menschen, die mir helfen'], ['neustart', 'Wenn ich falle'], ['tagesschritte', 'Meine Schritte für den Tag'], ['danach', 'Mein Weg nach den 90 Tagen']];
const planName = k => (PLAN.find(p => p[0] === k) || [k, k])[1];
let fragenOffen = false, prof = {};

// Tag an Lebensstand (ls) und Geschlecht (gs) anpassen; «zusatz» ergänzt den Impuls
function variante(h, p) {
  const x = { ...h }, z = []; p = p || {};
  for (const o of [(h.gs || {})[p.gs], (h.ls || {})[p.ls], (h.ls || {})[p.ls + '+' + p.gs]]) {
    if (!o) continue; const { zusatz, ...r } = o; Object.assign(x, r); if (zusatz) z.push(zusatz);
  }
  if (z.length) x.zusatz = z.join(' ');
  return x;
}

function profilZeigen(p) {
  prof = { ls: p.ls, gs: p.gs };
  for (const [box, f] of [['fLs', 'ls'], ['fGs', 'gs']]) $(box).querySelectorAll('button').forEach(b => { b.classList.toggle('an', b.dataset.v === prof[f]); b.onclick = () => { prof[f] = b.dataset.v; profilZeigen(prof); }; });
  $('fLs').querySelector('[data-v=geweiht]').classList.toggle('hidden', !stand || stand.ar !== 'katholisch');
  $('fAbbr').classList.toggle('hidden', !(stand && stand.profil));
  $('fLoe').classList.toggle('hidden', !(stand && stand.profil && (stand.profil.ls !== 'keine' || stand.profil.gs !== 'keine')));
}
$('fOk').onclick = async () => { await P('profil', { id: sel, ls: prof.ls || 'keine', gs: prof.gs || 'keine' }); fragenOffen = false; laden(); };
$('fAbbr').onclick = () => { fragenOffen = false; $('fragen').classList.add('hidden'); };
// Zuerst um Erlaubnis fragen: ohne Ja wird nichts über die Person gespeichert (nur dass sie nicht gefragt werden will)
function fragenSchritt(erlaubt) { $('fErl').classList.toggle('hidden', erlaubt); $('fFr').classList.toggle('hidden', !erlaubt); }
$('fJa').onclick = () => fragenSchritt(true);
const ohneAnpassung = async () => { await P('profil', { id: sel, ls: 'keine', gs: 'keine' }); fragenOffen = false; laden(); };
$('fNein').onclick = ohneAnpassung;
$('fLoe').onclick = ohneAnpassung;
$('fAendA').onclick = () => { fragenOffen = true; fragenSchritt(!!(stand.profil && (stand.profil.ls !== 'keine' || stand.profil.gs !== 'keine'))); $('fragen').classList.remove('hidden'); profilZeigen(stand.profil || {}); $('fragen').scrollIntoView({ behavior: 'smooth' }); };

let schwerDaten = null;
async function schwerLaden() { schwerDaten = await P('schwer'); return schwerDaten; }
async function speichern(key, text, hinweis) { await P('schwerSetzen', { key, text }); if (schwerDaten) { if (key === 'warum') schwerDaten.warum = text.trim(); else schwerDaten.t[key] = text; } if (hinweis) { hinweis.textContent = 'Gespeichert'; setTimeout(() => { hinweis.textContent = ''; }, 1500); } }

// Ein Feld zum Schreiben: Text (mit verzögertem Speichern) oder Wenn-Dann-Liste
function feld(key, box, nachher, vorschlaege) {
  box.innerHTML = '';
  if (key === 'warum') {
    let wert = schwerDaten.warum || ''; const g = mk('span', 'gesp'), f = mk('div'), z = mk('div', 'small', 'Wird automatisch gespeichert.'); z.style.marginTop = '6px'; z.append(g);
    const sp = lumenVerzoegert(() => speichern(key, wert, g).then(() => nachher && nachher()), 600);
    box.append(f, z); lumenGruende.feld(f, wert, x => { wert = x; sp.bald(); }, { vorschlaege }); box.sichern = sp.sofort; return;
  }
  if (key === 'appwahl') { appsLesen(); return appWahl(box, 'plan'); }
  if (key === 'erstehilfe') return lumenErsteHilfeWahl(box, schwerDaten.ersteHilfe, async k => { schwerDaten.ersteHilfe = k; await P('schwerSetzen', { key, text: k }); });
  if (key === 'wenndann') {
    const liste = (schwerDaten.wennDann || []).map(p => ({ ...p }));
    const zeichnen = () => {
      box.innerHTML = '';
      const L = liste.length ? liste : [{ wenn: '', dann: '' }];
      L.forEach((p, i) => {
        const r = document.createElement('div'); r.className = 'wd';
        const a = document.createElement('input'); a.placeholder = 'Wenn … (z. B. ich abends allein bin)'; a.value = p.wenn;
        const b = document.createElement('input'); b.placeholder = 'dann … (z. B. lege ich das Handy in die Küche)'; b.value = p.dann;
        const x = document.createElement('button'); x.className = 'sec'; x.textContent = '✕'; x.title = 'Entfernen';
        a.oninput = () => { L[i].wenn = a.value; }; b.oninput = () => { L[i].dann = b.value; };
        x.onclick = () => { L.splice(i, 1); liste.length = 0; liste.push(...L); zeichnen(); };
        r.append(a, b, x); box.append(r);
        if (!liste.length) liste.push(L[0]);
      });
      const k = document.createElement('div'); k.className = 'knopfe'; k.style.marginTop = '8px';
      const plus = document.createElement('button'); plus.className = 'sec mini'; plus.textContent = '+ Weiterer Plan';
      plus.onclick = () => { liste.push({ wenn: '', dann: '' }); zeichnen(); };
      const ok = document.createElement('button'); ok.className = 'mini'; ok.textContent = 'Speichern';
      const g = document.createElement('span'); g.className = 'gesp';
      ok.onclick = box.sichern = async () => { const L2 = liste.filter(p => p.wenn.trim() && p.dann.trim()); await P('wennDann', { liste: L2 }); schwerDaten.wennDann = L2; g.textContent = 'Gespeichert'; setTimeout(() => { g.textContent = ''; }, 1500); if (nachher) nachher(); };
      k.append(plus, ok, g); box.append(k);
    };
    return zeichnen();
  }
  const ta = document.createElement('textarea'); ta.value = schwerDaten.t[key] || '';
  ta.placeholder = 'Schreib hier auf, was du in der Übung gefunden hast …';
  const g = document.createElement('span'); g.className = 'gesp';
  const sp = lumenVerzoegert(() => speichern(key, ta.value, g).then(() => nachher && nachher()), 600);
  ta.oninput = sp.bald; box.sichern = sp.sofort;
  const z = document.createElement('div'); z.className = 'small'; z.style.marginTop = '4px'; z.append(document.createTextNode('Wird automatisch gespeichert.'), g);
  box.append(ta, z);
}

async function planFeld(key) {
  $('hPlan').classList.toggle('hidden', !key); $('hPlanFeld').classList.add('hidden');
  if (!key) return;
  const alt = $('hPlanFeld').querySelector('.planfeld-in'); if (alt && alt.sichern) await alt.sichern();
  await schwerLaden();
  // Die Gründe stehen gleich offen da, mit Vorschlägen zum Antippen
  const offen = key === 'warum' && stand.id !== 'frauen'; $('hPlanBtn').classList.toggle('hidden', offen);
  if (offen) { const f = mk('div', 'planfeld-in'); $('hPlanFeld').replaceChildren(f); $('hPlanFeld').classList.remove('hidden'); return feld(key, f, null, true); }
  const hat = key === 'warum' ? !!schwerDaten.warum : key === 'wenndann' ? !!(schwerDaten.wennDann || []).length : !!(schwerDaten.t[key] || '').trim();
  $('hPlanBtn').textContent = hat ? 'In meinem Plan ansehen und ergänzen' : 'In meinen Plan schreiben';
  $('hPlanBtn').onclick = () => { $('hPlanFeld').classList.toggle('hidden'); if (!$('hPlanFeld').classList.contains('hidden')) { const h = document.createElement('div'); h.className = 'lab'; h.style.margin = '12px 0 0'; h.textContent = planName(key); const f = document.createElement('div'); $('hPlanFeld').innerHTML = ''; $('hPlanFeld').append(h, f); feld(key, f); } };
}

async function schwerZeigen() {
  await schwerLaden();
  const box = $('spListe'); box.innerHTML = '';
  for (const [key, name] of PLAN) {
    const v = key === 'warum' ? schwerDaten.warum : key === 'erstehilfe' ? lumenErsteHilfeName(schwerDaten.ersteHilfe) : key === 'wenndann' ? (schwerDaten.wennDann || []).map(p => (window.t ? window.t('Wenn {0}, dann {1}.') : 'Wenn {0}, dann {1}.').replace('{0}', p.wenn).replace('{1}', p.dann)).join('\n') : key === 'appwahl' ? appsText() : schwerDaten.t[key] || '';
    const d = document.createElement('div'); d.className = 'sp-teil';
    const h = document.createElement('h3'); h.textContent = name;
    const t = document.createElement('div'); t.className = v && v.trim() ? 'txt' : 'leer'; t.textContent = v && v.trim() ? v : key === 'erstehilfe' ? 'Noch nicht gewählt. Diese Hilfe steht im schweren Moment zuoberst.' : 'Noch leer. Die Übungen im Weg füllen diesen Teil.';
    if ((key === 'appwahl' || key === 'warum') && v.trim()) t.setAttribute('translate', 'no');
    const b = document.createElement('button'); b.className = 'sec mini'; b.textContent = 'Bearbeiten'; b.style.marginTop = '6px';
    const f = document.createElement('div'); f.className = 'planfeld hidden';
    b.onclick = () => { const zu = f.classList.toggle('hidden'); b.textContent = zu ? 'Bearbeiten' : 'Fertig'; if (!zu) feld(key, f); else Promise.resolve(f.sichern && f.sichern()).then(schwerZeigen); };
    d.append(h, t, b, f); box.append(d);
  }
}
$('spAuf').onclick = () => { const zu = $('schwer').classList.toggle('hidden'); if (!zu) { schwerZeigen(); $('schwer').scrollIntoView({ behavior: 'smooth' }); } };
$('spDruck').onclick = () => { document.body.classList.add('druckPlan'); window.print(); setTimeout(() => document.body.classList.remove('druckPlan'), 500); };

// Dieselbe Frage wie am Morgen im Tagebuch (nachfall.js): einmal beantwortet, kommt sie an keinem der beiden Orte wieder
let neuBeantwortet = false;
const NEU_TEXT = 'Ein Fall löscht deinen Weg nicht aus. Du musst nicht von vorne beginnen, du gehst einfach weiter. Scham will dich verstecken, aber du bist mehr als dein schwächster Moment. Nimm dir zwei Minuten dafür:';
function neuZeigen(an) {
  if (neuBeantwortet) return; // offen lassen, bis man «Weiter» tippt
  const war = !$('neu').classList.contains('hidden'); $('neu').classList.toggle('hidden', !an);
  if (!an || (war && $('neuVor').firstChild)) return;
const zu = () => { neuBeantwortet = true; $('neuVor').replaceChildren(); $('neuVor').className = ''; };
  schwerLaden().then(c => {
    const g = lumenGruende.liste(c.warum).length; lumenGruende.zeigen($('neuGruende'), c.warum, 3); $('neuGruende').classList.toggle('hidden', !g);
    $('neuText').textContent = g ? 'Ein Fall löscht deinen Weg nicht aus. Was du dir am Anfang gewünscht hast, gilt heute noch genauso, und du musst nicht von vorne beginnen. Scham will dich verstecken, aber du bist mehr als dein schwächster Moment. Lies deine Gründe, und dann nimm dir zwei Minuten:' : NEU_TEXT;
    window.lumenNachFall.morgen($('neuVor'), { warum: c.warum, name: '', spaeter: true, sende: arg => { neuBeantwortet = true; return P('nachFall', arg); }, fertig: zu });
  });
}
$('neuOk').onclick = async () => { neuBeantwortet = false; await P('neuGesehen', { id: sel }); $('neu').classList.add('hidden'); };
// Was man nach einem Fall lernt, kommt mit Datum in den Abschnitt «Wenn ich falle»
let neuBasis = null;
$('neuTa').oninput = lumenVerzoegert(async () => {
  if (neuBasis === null) { await schwerLaden(); neuBasis = (schwerDaten.t.neustart || '').trim(); }
  const tx = $('neuTa').value.trim(), tag = new Date().toLocaleDateString((window.LUMEN_LOCALE || 'de-CH'));
  return speichern('neustart', [neuBasis, tx ? tag + ': ' + tx : ''].filter(Boolean).join('\n'));
}, 800).bald;

// ---------- «Was brauche ich wirklich?»: die eigenen Apps durchgehen (Tag 4 eine, Tag 27 alle, Tag 35 und 42 Rückfrage) ----------
// Liegt als JSON im Plan (schwerePlan.appwahl): { a: [{ n Name, w Wahl, r Regel, z Antwort Tag 35, z2 Antwort Tag 42 }], l: was an die leere Stelle kommt }
const APPW = { bleibt: 'Bleibt', computer: 'Nur am Computer', sperren: 'Sperren', loeschen: 'Löschen' };
const APPH = {
  bleibt: 'Gut, wenn sie dir dient. Gib ihr eine klare Regel, zum Beispiel: nur zu festen Zeiten, nie im Bad, nie im Bett.',
  computer: 'Dort läuft sie in Lumen, und der Filter ist dabei. Sperr sie am Handy. Bei Messengern: nicht löschen, denn viele brauchen die App am Handy, damit du am Computer angemeldet bleibst.',
  sperren: 'Am Computer in Lumen unter «Schutz und Filter», am Handy mit der Bildschirmzeit in den Einstellungen. Am besten legt deine Vertrauensperson den Code fest.',
  loeschen: 'Am besten gleich jetzt. Dein Konto bleibt meistens bestehen. Lösch auch das Konto, wenn du nicht mehr zurückwillst.'
};
const APPZ = { gut: 'Bleibt weg', noch: 'Noch eine Woche', doch: 'War doch nötig' };
const APPZH = {
  gut: 'Schön. Du bist ein Stück freier geworden.', noch: 'Gut so. Lumen fragt dich in einer Woche noch einmal.', noch2: 'Gut so. Gib dir noch eine Woche und entscheide dann selbst.',
  doch: 'Auch das ist ehrlich. Sprich zuerst mit deiner Vertrauensperson, dann gib der App eine klare Regel.'
};
const APP_MAX = 20;
let apps = { a: [], l: '' }, appsTm = null;
function appsLesen() {
  let x = null; try { x = JSON.parse(schwerDaten.t.appwahl || 'null'); } catch {}
  apps = { a: (x && Array.isArray(x.a) ? x.a : []).filter(p => p && typeof p.n === 'string' && p.n).slice(0, APP_MAX), l: x && typeof x.l === 'string' ? x.l : '' };
}
const appsSichern = () => { clearTimeout(appsTm); appsTm = null; return speichern('appwahl', JSON.stringify(apps)); };
const appsBald = () => { clearTimeout(appsTm); appsTm = setTimeout(appsSichern, 500); };
lumenSichernBei(() => (appsTm ? appsSichern() : null));
function appsText() {
  appsLesen();
  const z = apps.a.filter(p => APPW[p.w]).map(p => p.n + ': ' + tx(APPW[p.w]) + (p.w === 'bleibt' && p.r ? ' (' + p.r + ')' : '') + (APPZ[p.z2 || p.z] && p.w !== 'bleibt' ? ' · ' + tx(APPZ[p.z2 || p.z]) : ''));
  if (apps.l.trim()) z.push((z.length ? '\n' : '') + tx('Stattdessen: {0}', apps.l.trim()));
  return z.join('\n');
}
function appKnoepfe(o, akt, waehle, drei) {
  const g = mk('div', 'awahl' + (drei ? ' drei' : '')); g.setAttribute('role', 'group');
  for (const k in o) { const b = mk('button', akt === k ? 'an' : '', o[k]); b.type = 'button'; b.setAttribute('aria-pressed', akt === k); b.onclick = () => waehle(k); g.append(b); }
  return g;
}
function appName(p, weg) {
  const n = mk('div', 'n'), s = mk('span', '', p.n); s.setAttribute('translate', 'no'); n.append(s);
  if (weg) { const x = mk('button', '', '✕'); x.type = 'button'; x.title = 'Entfernen'; x.setAttribute('aria-label', tx('{0} entfernen', p.n)); x.onclick = weg; n.append(x); }
  return n;
}
const absatz = (fett, text, cls) => { const p = mk('p', cls || ''); if (fett) p.append(mk('b', '', fett), ' '); if (text) p.append(mk('span', '', text)); return p; };
function appFeld(name, wert, platz, max, setze) {
  const i = mk('input'); i.type = 'text'; i.maxLength = max; i.value = wert; i.placeholder = platz; i.setAttribute('aria-label', name); i.oninput = () => { setze(i.value); appsBald(); }; return i;
}
// art: 'eine' (Tag 4), 'wahl' (Tag 27) oder 'plan' (Bearbeiten im Plan)
function appWahl(box, art) {
  box.innerHTML = ''; const ganz = art === 'wahl';
  if (art === 'eine') box.append(absatz('Welche App ist wirklich nötig?', 'Denk an die App, die dich am häufigsten hinunterzieht. Brauchst du sie, oder hast du dich nur an sie gewöhnt? Schreib sie auf und entscheide.'));
  if (ganz) {
    box.append(absatz('1. Schau nach, was du wirklich nutzt.', 'Öffne auf deinem Handy die Bildschirmzeit. Schreib die Apps auf, die am meisten Zeit nehmen, und jede, die dich schon einmal hinuntergezogen hat.'), absatz('2. Stell bei jeder App diese fünf Fragen.', '', 's'));
    const ol = mk('ol');
    for (const f of ['Wozu brauche ich sie: Arbeit, Familie, ein echter Dienst?', 'Wann habe ich sie zuletzt gebraucht und nicht nur geöffnet?', 'Wie geht es mir, wenn ich sie wieder schliesse?', 'Hat sie mich schon einmal an den Rand gebracht oder darüber hinaus?', 'Ginge es auch am Computer in Lumen?']) ol.append(mk('li', '', f));
    box.append(ol, absatz('3. Entscheide.', 'Tippe bei jeder App an, was du tust. Was du schon entschieden hast, steht bereits da.', 's'));
  }
  const L = mk('div'); box.append(L);
  const zeichnen = () => {
    L.innerHTML = '';
    apps.a.forEach((p, i) => {
      const d = mk('div', 'app1');
      d.append(appName(p, () => { apps.a.splice(i, 1); appsSichern(); zeichnen(); }), appKnoepfe(APPW, p.w, k => { if (p.w !== k) { p.w = k; delete p.z; delete p.z2; } appsSichern(); zeichnen(); }));
      if (APPH[p.w]) {
        const h = mk('div', 'ahin'); h.append(mk('span', '', APPH[p.w]));
        if (p.w === 'bleibt') h.append(appFeld('Meine Regel', p.r || '', 'Meine Regel …', 80, v => { p.r = v; }));
        d.append(h);
      }
      L.append(d);
    });
    neu.classList.toggle('hidden', apps.a.length >= APP_MAX);
  };
  const neu = mk('form', 'aneu'), ein = mk('input'), ok = mk('button', 'sec', 'Hinzufügen');
  ein.type = 'text'; ein.maxLength = 40; ein.placeholder = 'Name der App …'; ein.setAttribute('aria-label', 'Name der App'); neu.append(ein, ok);
  neu.onsubmit = e => { e.preventDefault(); const n = ein.value.trim(); if (!n || apps.a.length >= APP_MAX) return; apps.a.push({ n, w: '' }); ein.value = ''; appsSichern(); zeichnen(); };
  box.append(neu); zeichnen();
  if (ganz) box.append(absatz('4. Fang mit einer an.', 'Nimm die App, bei der du am längsten gezögert hast, und setz deine Entscheidung heute noch um.', 's'), absatz('5. Was kommt an die leere Stelle?', 'Eine Lücke bleibt nicht leer. Schreib auf, was du stattdessen tust.', 's'));
  if (art !== 'eine') box.append(appFeld('Was kommt an die leere Stelle?', apps.l, 'Zum Beispiel: Im Zug lese ich. Nach dem Essen rufe ich jemanden an.', 300, v => { apps.l = v; }));
  const z = mk('div', 'small', 'Kommt in «Mein Plan für schwere Momente». Nur du siehst es.'); z.style.marginTop = '8px'; box.append(z);
  if (ganz) {
    box.append(absatz('Verzicht heisst nicht Rückzug.', 'Behalte, was du für Notfälle, Gesundheit, Bank und Anmelde-Codes brauchst. Behalte auch den Draht zu Menschen, die dir guttun. Wenn du eine Chat-App weglässt, sag ihnen vorher, wie sie dich erreichen.', 's'));
    const d = mk('details'); d.append(mk('summary', '', 'Was sagt die Forschung?'), absatz('', 'In einer Studie mit 467 Erwachsenen wurde das mobile Internet auf dem Handy für zwei Wochen gesperrt. 71 von 100 ging es danach seelisch besser, und im Schnitt konnten sie sich länger konzentrieren. Ehrlich dazu: Nur etwa ein Viertel hielt die ganzen zwei Wochen durch. Es ist also normal, wenn es dir schwerfällt.'), mk('div', 'small', 'Castelo u. a. (2025), PNAS Nexus. Die Studie untersuchte das Handy allgemein, nicht Pornografie.')); box.append(d);
  }
}
// Rückfrage nach einer Woche; feld 'z' (Tag 35: alles, was wegkam) oder 'z2' (Tag 42: nur «Noch eine Woche»)
function appRueck(box, f) {
  const L = apps.a.filter(p => APPW[p.w] && p.w !== 'bleibt' && (f === 'z' || p.z === 'noch'));
  box.innerHTML = '';
  if (!L.length) {
    if (f === 'z2') return box.classList.add('hidden');
    box.append(absatz('Eine Woche ohne', 'Du hast noch keine App weggelassen. Du kannst die Übung «Was brauche ich wirklich?» jetzt nachholen.'));
    const b = mk('button', 'sec mini', 'Apps durchgehen'); b.onclick = () => appWahl(box, 'wahl'); box.append(b); return;
  }
  box.append(absatz('Eine Woche ohne', 'Du hast losgelassen. Wie ist es dir ergangen?'));
  for (const p of L) {
    const d = mk('div', 'app1'), w = mk('div', 'small', APPW[p.w]); w.style.margin = '-6px 0 8px';
    d.append(appName(p), w, appKnoepfe(APPZ, p[f], k => { p[f] = k; appsSichern(); appRueck(box, f); }, true));
    if (APPZ[p[f]]) d.append(mk('div', 'ahin', APPZH[f === 'z2' && p[f] === 'noch' ? 'noch2' : p[f]]));
    box.append(d);
  }
  box.append(absatz('Vielleicht merkst du:', 'Die ersten Tage waren die schwersten. Vielleicht fehlt dir auch immer noch etwas. Beides darf sein.', 's'));
}
async function appsZeigen(art) {
  const box = $('hApps'); box.classList.toggle('hidden', !art); box.innerHTML = '';
  if (!art) return;
  await schwerLaden(); appsLesen();
  if (art === 'rueck' || art === 'noch') appRueck(box, art === 'rueck' ? 'z' : 'z2'); else appWahl(box, art);
}

// ---------- Bewegung: tägliches Ziel je Stufe, steigt über 13 Wochen; Notfall-Bewegung im Plan ----------
const STUFEN = ['sanft', 'mittel', 'sportlich'];
const tx = (k, ...a) => a.reduce((x, v, i) => x.replace('{' + i + '}', v), window.t ? window.t(k) : k);
function bewegung(s) {
  const B = s.bewegung, box = $('hBew');
  box.classList.toggle('hidden', !B || !s.heute);
  if (!B || !s.heute) return;
  const bew = s.bew || {}, stufe = bew.stufe || 'sanft', w = Math.min(B.wochen.length, Math.floor((s.n - 1) / 7) + 1), W = B.wochen[w - 1];
  $('hBewLab').textContent = tx('Bewegung heute · Woche {0}', w);
  const st = $('hBewStufen'); st.innerHTML = '';
  for (const k of STUFEN) {
    const b = mk('button', bew.stufe === k ? 'an' : '', B.stufen[k]); b.setAttribute('aria-pressed', bew.stufe === k);
    b.onclick = async () => { await P('bewStufe', { id: sel, stufe: k }); laden(); }; st.append(b);
  }
  $('hBewText').textContent = W[stufe];
  $('hBewCb').checked = !!(bew.tage || {})[s.n];
  // Die sieben Tage dieser Woche des Wegs (mit echten Wochentagen)
  const a = (w - 1) * 7 + 1, e = Math.min(s.len, a + 6), [y, m, d] = s.start.split('-').map(Number), wo = $('hBewWoche'); wo.innerHTML = '';
  let gemacht = 0;
  for (let n = a; n <= e; n++) {
    const i = mk('i', '', new Date(y, m - 1, d + n - 1).toLocaleDateString((window.LUMEN_LOCALE || 'de-CH'), { weekday: 'short' }));
    if ((bew.tage || {})[n]) { i.classList.add('d'); gemacht++; }
    if (n === s.n) i.classList.add('h'); else if (n > s.n) i.classList.add('spaeter');
    wo.append(i);
  }
  $('hBewZiel').textContent = (bew.stufe ? '' : tx('Wähle deine Stufe, du kannst sie jederzeit ändern.') + ' ') + tx('Ziel: an 5 von 7 Tagen, ein Ruhetag gehört dazu. Diese Woche geschafft: {0}', gemacht);
  $('hBewHin').textContent = W.h || '';
  const pb = $('hBewPlan'); pb.classList.toggle('hidden', !W.plan);
  if (W.plan) { pb.textContent = tx('In meinen Plan: {0}', planName(W.plan)); pb.onclick = () => bewFeld(W.plan); }
  $('hBewNot').onclick = () => bewFeld('notbewegung', B.notfall);
  const L = $('hBewListe'); L.innerHTML = '';
  B.wochen.forEach((x, i) => { const li = mk('li', i + 1 === w ? 'h' : '', x[stufe]); L.append(li); });
  $('hBewAlle').onclick = () => L.classList.toggle('hidden');
}
async function bewFeld(key, vorschlag) {
  const f = $('hBewFeld');
  if (!f.classList.contains('hidden') && f.dataset.key === key) { f.classList.add('hidden'); return; }
  await schwerLaden();
  if (vorschlag && !(schwerDaten.t[key] || '').trim()) await speichern(key, vorschlag);
  f.dataset.key = key; f.innerHTML = ''; f.classList.remove('hidden');
  const h = mk('div', 'lab', planName(key)); h.style.margin = '12px 0 0';
  const x = mk('div'); f.append(h, x); feld(key, x);
}
$('hBewCb').onchange = async () => { await P('bewegung', { id: sel, n: stand.n, wert: $('hBewCb').checked }); laden(); };
$('hAufCb').onchange = () => P('aufgabe', { id: sel, n: stand.n, wert: $('hAufCb').checked });
$('hTb').onclick = () => P('tagebuch');
$('hFertig').onclick = async () => { await P('erledigt', { id: sel, n: stand.n }); laden(); };
$('beenden').onclick = () => $('best').classList.remove('hidden');
$('bestNein').onclick = () => $('best').classList.add('hidden');
$('bestJa').onclick = async () => { await P('beenden', sel); sel = null; $('best').classList.add('hidden'); laden(); };
$('uDruck').onclick = () => window.print();
$('uNeu').onclick = async () => { await P('beenden', sel); sel = null; neuWahl = true; laden(); };
laden();

$('tagAnders').onclick = () => { $('tagBox').classList.remove('hidden'); $('tagNr').max = stand ? stand.len : 90; $('tagNr').value = stand && stand.n > 0 ? stand.n : 1; $('tagNr').focus(); };
$('tagOk').onclick = async () => { const n = parseInt($('tagNr').value, 10); if (!(n >= 1 && n <= (stand ? stand.len : 90))) return; await P('tagSetzen', { id: sel, tag: n }); $('tagBox').classList.add('hidden'); laden(); };


document.querySelectorAll('.zumKurs').forEach(a => a.onclick = () => window.lumen.ui('seite', 'kurs'));
document.querySelectorAll('.zuAnlauf').forEach(a => a.onclick = () => window.lumen.ui('seite', 'anlaufstellen'));
// Einführung «Zuerst verstehen» (nur katholisch, nur mit gewähltem Thema): Karte im Kursstart und in der Kursliste
for (const b of document.querySelectorAll('[data-verst]')) b.onclick = () => window.lumen.ui('seite', 'verstehen');
lumenNeuerTag();
