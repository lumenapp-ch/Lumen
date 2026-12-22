const $ = id => document.getElementById(id);
const P = (c, a) => window.lumen.programm(c, a);
const datum = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString((window.LUMEN_LOCALE || 'de-CH'), { day: 'numeric', month: 'long', year: 'numeric' }); };
let stand = null, sel = decodeURIComponent(location.hash.slice(1)) || null, neuWahl = false;

function show(id) { for (const x of ['wahl', 'aktiv', 'fertig']) $(x).classList.toggle('hidden', x !== id); }

// Karten der Kurse: Bild, Dauer, Versprechen, was man bekommt, für wen (Werbung im besten Sinn)
const KINFO = {
  reinheit: { bild: 'berge-schneeberge-bei-sonnenaufgang', badge: '90 Tage · etwa 10 Minuten am Tag', lab: 'Für dich allein', vers: 'Ein Weg zu einem freien Herzen, Tag für Tag.',
    punkte: ['Jeden Tag ein Wort, ein Impuls, ein Vorsatz und eine Übung', 'Dein eigener Plan für schwere Momente wächst mit', 'Wenn du fällst: neu anfangen statt aufgeben'], fuer: 'du ernsthaft von einer Gewohnheit loskommen willst.' }
};
const KURS_KARTE = { bild: 'wald-fruehlingsweg', badge: '12 Wochen · 1 Gespräch pro Woche', lab: 'Mit deiner Vertrauensperson', titel: 'Gemeinsam unterwegs', vers: 'Zu zweit ist der Weg leichter.',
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
    const info = KINFO[p.id] || { bild: p.saison ? 'kirche-adventskranz' : 'himmel-sonnenaufgang', lab: p.untertitel, vers: p.text };
    const [c, inn] = karte(info, p.titel);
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
    k.append(b); inn.append(k); box.append(c);
  }
}

// Startseite «Kurse»: warum ein Kurs hilft; lässt sich überspringen (nur auf diesem Gerät gemerkt)
const KSTART = 'lumenKurseStartAus';
function kursStart(zwingen) {
  const kampf = !document.documentElement.classList.contains('modus-glaube');
  if (!kampf || (!zwingen && localStorage.getItem(KSTART) === '1')) return false;
  for (const x of ['wahl', 'aktiv', 'fertig']) $(x).classList.add('hidden');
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
  kursStartZu(); liste().then(() => { const k = $('liste').firstElementChild; if (k) k.scrollIntoView({ behavior: 'smooth' }); });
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
  const n = document.createElement('button'); n.className = 'neu' + (neuWahl ? ' an' : ''); n.textContent = '+ Weiteren Kurs beginnen';
  n.onclick = () => { neuWahl = true; laden(); }; t.append(n);
}

async function laden() {
  const L = await P('plaene') || [];
  if (!L.find(p => p.id === sel)) sel = (L.find(p => !p.erledigt && !p.bald && !p.fertig) || L[0] || {}).id || null;
  tabs(L);
  if (!sel || neuWahl) { show('wahl'); $('wahlH').textContent = L.length ? 'Weiteren Kurs beginnen' : 'Kurse'; if (!L.length && !neuWahl) kursStart(false); return liste(); }
  const s = stand = await P('stand', sel);
  if (!s || !s.aktiv) { show('wahl'); return liste(); }
  if (s.n > s.len) return urkunde(s);
  show('aktiv');
  $('aLab').textContent = s.titel + (s.abschnitt ? ' · ' + s.abschnitt : '');
  $('aTag').textContent = s.n < 1 ? 'Beginnt morgen' : `Tag ${s.n} von ${s.len}`;
  $('aStand').textContent = `${s.erledigt} Tage abgeschlossen`;
  $('aBar').style.width = Math.max(0, Math.min(100, 100 * s.n / s.len)) + '%';
  $('tagAnders').parentElement.classList.toggle('hidden', !!s.saison);
  $('beenden').textContent = s.saison ? 'Diesen Weg für dieses Jahr beenden' : 'Plan beenden';
  $('heute').classList.toggle('hidden', !s.heute); $('morgen').classList.toggle('hidden', !!s.heute);
  $('fragen').classList.toggle('hidden', !(s.fragen && !s.profil) && !fragenOffen);
  $('fAend').classList.toggle('hidden', !s.fragen || !s.profil);
  $('neu').classList.toggle('hidden', !s.gefallen || !s.heute);
  if (s.fragen) profilZeigen(s.profil || {});
  if (s.heute) {
    const h = variante(s.heute, s.profil), w = s.woche ? Math.floor((s.n - 1) / 7) + 1 : 0;
    $('hAbschnitt').textContent = w ? (window.t ? window.t('Woche {0} · {1}') : 'Woche {0} · {1}').replace('{0}', w).replace('{1}', s.woche) : 'Heute · Tag ' + s.n;
    const band = MEILENSTEIN[s.n]; $('hBand').classList.toggle('hidden', !band || !s.fragen); $('hBand').textContent = band || '';
    $('hTitel').textContent = h.t; $('hVers').textContent = h.v[0]; $('hRef').textContent = h.v[1];
    $('hImp').textContent = h.i; $('hAuf').textContent = h.a; $('hGebet').textContent = h.g;
    $('hZusatz').classList.toggle('hidden', !h.zusatz); $('hZusatz').textContent = h.zusatz || '';
    $('hVorBox').classList.toggle('hidden', !h.vor); $('hVor').textContent = h.vor || '';
    $('hFrageW').classList.toggle('hidden', !h.f); $('hFrage').textContent = h.f || '';
    $('hHilfeBox').classList.toggle('hidden', !h.hilfe); $('hHilfe').textContent = h.hilfe || '';
    planFeld(h.plan);
    bewegung(s);
    $('hAufCb').checked = s.aufgabe;
    const done = s.tage[s.n - 1].done;
    $('hFertig').parentElement.classList.toggle('hidden', done);
    $('hGut').classList.toggle('hidden', !done);
    $('hGut').textContent = s.n === s.len ? (s.saison ? 'Gesegnete Festtage!' : 'Geschafft! Morgen wartet deine Urkunde.') : `Gut gemacht. Morgen öffnet sich Tag ${s.n + 1}.`;
  }
  weg(s);
  $('spLinks').classList.toggle('hidden', !s.fragen);
  if (!$('schwer').classList.contains('hidden')) schwerZeigen();
}

// ---------- 90 Tage Freiheit: Lebensstand, Varianten, Plan für schwere Momente, Neu anfangen ----------
const MEILENSTEIN = { 30: 'Ein Monat! 30 Tage bist du schon unterwegs. Erzähl jemandem davon.', 45: 'Halbzeit! 45 Tage liegen hinter dir. Schau zurück, wie viel schon gewachsen ist.', 60: 'Zwei Drittel geschafft. 60 Tage Treue im Kleinen.' };
// Reihenfolge und Namen der Abschnitte im Plan (die Schlüssel kommen aus den Tagen, Feld «plan»)
const PLAN = [['warum', 'Mein Warum'], ['wenndann', 'Meine Wenn-Dann-Pläne'], ['ausloeser', 'Meine Auslöser'], ['risikozeiten', 'Meine Risikozeiten'], ['fuechse', 'Kleine Füchse: frühe Warnzeichen'], ['ampel', 'Meine Ampel'], ['kette', 'Hier unterbreche ich die Kette'], ['huerden', 'Meine Hürden'], ['gegensaetze', 'Meine Gegen-Sätze'], ['sehnsucht', 'Was ich eigentlich suche'], ['gutes', 'Was mir guttut'], ['notbewegung', 'Meine Notfall-Bewegung'], ['sportziel', 'Mein Bewegungsziel'], ['freuden', 'Meine Freuden'], ['kraft', 'Meine Kraftquellen'], ['menschen', 'Menschen, die mir helfen'], ['neustart', 'Wenn ich falle'], ['tagesschritte', 'Meine Schritte für den Tag'], ['danach', 'Mein Weg nach den 90 Tagen']];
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
function feld(key, box, nachher) {
  box.innerHTML = '';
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
      ok.onclick = async () => { const L2 = liste.filter(p => p.wenn.trim() && p.dann.trim()); await P('wennDann', { liste: L2 }); schwerDaten.wennDann = L2; g.textContent = 'Gespeichert'; setTimeout(() => { g.textContent = ''; }, 1500); if (nachher) nachher(); };
      k.append(plus, ok, g); box.append(k);
    };
    return zeichnen();
  }
  const ta = document.createElement('textarea'); ta.value = key === 'warum' ? schwerDaten.warum || '' : schwerDaten.t[key] || '';
  ta.placeholder = key === 'warum' ? 'Ich will frei sein, weil …' : 'Schreib hier auf, was du in der Übung gefunden hast …';
  const g = document.createElement('span'); g.className = 'gesp'; let tm = null;
  ta.oninput = () => { clearTimeout(tm); tm = setTimeout(() => speichern(key, ta.value, g).then(() => nachher && nachher()), 600); };
  const z = document.createElement('div'); z.className = 'small'; z.style.marginTop = '4px'; z.append(document.createTextNode('Wird automatisch gespeichert.'), g);
  box.append(ta, z);
}

async function planFeld(key) {
  $('hPlan').classList.toggle('hidden', !key); $('hPlanFeld').classList.add('hidden');
  if (!key) return;
  await schwerLaden();
  const hat = key === 'warum' ? !!schwerDaten.warum : key === 'wenndann' ? !!(schwerDaten.wennDann || []).length : !!(schwerDaten.t[key] || '').trim();
  $('hPlanBtn').textContent = hat ? 'In meinem Plan ansehen und ergänzen' : 'In meinen Plan schreiben';
  $('hPlanBtn').onclick = () => { $('hPlanFeld').classList.toggle('hidden'); if (!$('hPlanFeld').classList.contains('hidden')) { const h = document.createElement('div'); h.className = 'lab'; h.style.margin = '12px 0 0'; h.textContent = planName(key); const f = document.createElement('div'); $('hPlanFeld').innerHTML = ''; $('hPlanFeld').append(h, f); feld(key, f); } };
}

async function schwerZeigen() {
  await schwerLaden();
  const box = $('spListe'); box.innerHTML = '';
  for (const [key, name] of PLAN) {
    const v = key === 'warum' ? schwerDaten.warum : key === 'wenndann' ? (schwerDaten.wennDann || []).map(p => (window.t ? window.t('Wenn {0}, dann {1}.') : 'Wenn {0}, dann {1}.').replace('{0}', p.wenn).replace('{1}', p.dann)).join('\n') : schwerDaten.t[key] || '';
    const d = document.createElement('div'); d.className = 'sp-teil';
    const h = document.createElement('h3'); h.textContent = name;
    const t = document.createElement('div'); t.className = v && v.trim() ? 'txt' : 'leer'; t.textContent = v && v.trim() ? v : 'Noch leer. Die Übungen im Weg füllen diesen Teil.';
    const b = document.createElement('button'); b.className = 'sec mini'; b.textContent = 'Bearbeiten'; b.style.marginTop = '6px';
    const f = document.createElement('div'); f.className = 'planfeld hidden';
    b.onclick = () => { const zu = f.classList.toggle('hidden'); b.textContent = zu ? 'Bearbeiten' : 'Fertig'; if (!zu) feld(key, f); else schwerZeigen(); };
    d.append(h, t, b, f); box.append(d);
  }
}
$('spAuf').onclick = () => { const zu = $('schwer').classList.toggle('hidden'); if (!zu) { schwerZeigen(); $('schwer').scrollIntoView({ behavior: 'smooth' }); } };
$('spDruck').onclick = () => { document.body.classList.add('druckPlan'); window.print(); setTimeout(() => document.body.classList.remove('druckPlan'), 500); };

$('neuOk').onclick = async () => { await P('neuGesehen', { id: sel }); $('neu').classList.add('hidden'); };
// Was man nach einem Fall lernt, kommt mit Datum in den Abschnitt «Wenn ich falle»
let neuBasis = null, neuTm = null;
$('neuTa').oninput = () => { clearTimeout(neuTm); neuTm = setTimeout(async () => {
  if (neuBasis === null) { await schwerLaden(); neuBasis = (schwerDaten.t.neustart || '').trim(); }
  const tx = $('neuTa').value.trim(), tag = new Date().toLocaleDateString((window.LUMEN_LOCALE || 'de-CH'));
  speichern('neustart', [neuBasis, tx ? tag + ': ' + tx : ''].filter(Boolean).join('\n'));
}, 800); };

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
$('hBewCb').onchange = async () => { await P('bewegung', { id: sel, wert: $('hBewCb').checked }); laden(); };
$('hAufCb').onchange = () => P('aufgabe', { id: sel, wert: $('hAufCb').checked });
$('hTb').onclick = () => P('tagebuch');
$('hFertig').onclick = async () => { await P('erledigt', sel); laden(); };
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
