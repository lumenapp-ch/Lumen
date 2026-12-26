const $ = id => document.getElementById(id);
const ruhtArt = (/^#ruht-(ablenkung|shopping|mail|chat)$/.exec(location.hash) || [])[1]; // «Mein Tagesablauf»: Ruhe, kein Schutz
const kind = ruhtArt ? 'ruht' : location.hash.slice(1) || 'explizit';
const B = window.lumenBlocked;
addEventListener('hashchange', () => location.reload()); // zweite Sperre anderer Art im selben Tab: Chromium wechselt sonst nur den Anker, und die alte Seite bliebe stehen
// Knopf-Zeilen der Liste: Titel und kleine Zeile darunter setzen, ohne Symbol und Pfeil zu verlieren
const SVG = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  zeit: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  offen: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  zurueck: '<path d="M15 6l-6 6 6 6"/>',
  ende: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>'
};
function label(el, text, sub) {
  if (typeof el === 'string') el = $(el);
  const l = el.querySelector('.l'); if (l) l.textContent = text; else el.textContent = text;
  if (sub !== undefined) { const s = el.querySelector('small'); if (s) s.textContent = sub; }
}
function zeile(text, icon, sub) {
  const b = document.createElement('button');
  b.innerHTML = `<span class="i">${SVG(ICON[icon] || ICON.zeit)}</span><span class="t"><span class="l"></span><small></small></span>${SVG('<path d="M9 6l6 6-6 6"/>').replace('class="ic"', 'class="ic chev"')}`;
  label(b, text, sub || '');
  return b;
}
// Ruhiges Bild links: passend zur Lage, sonst jeden Tag ein anderes warmes Bild
(function () {
  const BILDER = {
    abend: ['himmel-abendsee', 'kirche-kerze', 'berge-gipfel-mit-mondsichel'],
    fokus: ['himmel-weite', 'berge-morgendaemmerung', 'himmel-sonnenaufgang'],
    dienst: ['himmel-sommerwolken', 'himmel-weite', 'wald-land-im-abendlicht'],
    ruht: ['wald-fruehlingsweg', 'himmel-weizenfeld-im-abendlicht', 'himmel-graeser'],
    // Morgen in den Bergen und Wege ins Licht: hell, ruhig, ein Weg nach vorn
    warm: ['berge-nebelmeer', 'wald-fruehlingsweg', 'berge-alpengluehen', 'wald-waldweg-durch-kiefern', 'wald-land-im-abendlicht', 'berge-schneeberge-bei-sonnenaufgang']
  };
  // Welcher Teil im Hochformat stehen bleibt (Prozent von links)
  const LAGE = { 'berge-nebelmeer': 30, 'wald-fruehlingsweg': 72, 'berge-alpengluehen': 88, 'wald-waldweg-durch-kiefern': 52, 'wald-land-im-abendlicht': 42, 'berge-schneeberge-bei-sonnenaufgang': 85 };
  const gruppe = kind === 'abend' || kind === 'schlaf' ? 'abend' : kind === 'fokus' ? 'fokus' : kind === 'ruht' ? 'ruht' : /^dienst/.test(kind) ? 'dienst' : 'warm';
  const liste = BILDER[gruppe], d = new Date();
  const tag = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  const pic = $('pic'), name = liste[tag % liste.length];
  if (pic) { pic.style.backgroundImage = `url("bilder/${name}.jpg")`; if (LAGE[name]) pic.style.backgroundPosition = LAGE[name] + '% center'; }
})();
// Bei Sperren des Schutzes und bei dem, was man selbst weglässt: das eigene Haus mit seinen Säulen, das Gebet steht dann oben im Himmel.
// Kinder haben kein Haus (kindSeite nimmt es wieder weg).
const HAUS = ['explizit', 'text', 'suche', 'video', 'live', 'warnung', 'eigene', 'dienstverzicht'].includes(kind);
let hausWeg = () => {};
if (HAUS) {
  const p = $('pic'), alt = [p.style.backgroundImage, p.style.backgroundPosition];
  const zeigen = () => { p.style.backgroundImage = `url("bilder/haus-${window.lumenAusrichtung === 'ohne' ? 'ohne-' : ''}${window.LUMEN_LANG || 'de'}.jpg")`; p.style.backgroundPosition = ''; };
  p.classList.add('haus'); zeigen(); document.addEventListener('lumen-ausrichtung', zeigen);
  hausWeg = () => { document.removeEventListener('lumen-ausrichtung', zeigen); p.classList.remove('haus'); [p.style.backgroundImage, p.style.backgroundPosition] = alt; };
}
if (kind === 'explizit') $('lead').textContent = 'Diese Seite hätte dir nicht gutgetan. Dein Haus trägt dich. Atme einmal tief durch.';
if (kind === 'text') $('lead').textContent = 'Der Text dieser Seite ist nicht gut für dich. Jetzt ist ein guter Moment, dich neu zu entscheiden. Atme einmal tief durch.';
if (kind === 'video') { $('title').textContent = 'Dieses Video ist gesperrt'; $('lead').textContent = 'Lumen hat dieses Video aus Vorsicht gesperrt: Titel, Kanal oder Bilder sind aufgefallen. Du musst dir das nicht ansehen. Was brauchst du gerade wirklich?'; }
if (kind === 'live') { $('title').textContent = 'Dieser Livestream ist angehalten'; $('lead').textContent = 'In diesem Stream sind freizügige oder anzügliche Bilder aufgetaucht, oder er läuft in einer Kategorie, die dir nicht guttut. Was brauchst du gerade wirklich?'; }
if (kind === 'suche') { $('title').textContent = 'Diese Suche ist gesperrt'; $('lead').textContent = 'Der Suchbegriff passt nicht zu dem, was du dir vorgenommen hast. Atme kurz durch. Was brauchst du gerade wirklich?'; }
if (kind === 'warnung') { $('title').textContent = 'Kurz innehalten'; $('lead').textContent = 'Deine Suchen gehen gerade in eine Richtung, die dir nicht guttut. Atme kurz durch. Du musst dem Drang nicht nachgeben.'; }
if (kind === 'kanal') { $('title').textContent = 'Telegram-Kanal gesperrt'; $('lead').textContent = 'Neuen Kanälen und Gruppen beitreten geht in Lumen erst, wenn deine Vertrauensperson sie freigibt. Kanäle und Gruppen, in denen du schon bist, und Chats mit Kontakten gehen weiter.'; }
if (kind === 'eigene') { $('title').textContent = 'Diese Seite ist gesperrt'; $('lead').textContent = 'Sie steht auf deiner eigenen Sperrliste. Was wolltest du eigentlich tun?'; }
if (kind === 'dienst') { $('title').textContent = 'Braucht eine Freigabe'; $('lead').textContent = 'Dieser Dienst öffnet sich in Lumen nur, wenn deine Vertrauensperson zustimmt.'; $('sos').classList.add('hidden'); }
if (kind === 'dienstteil') { $('title').textContent = 'Dieser Teil ist geschlossen'; $('lead').textContent = 'Lumen zeigt hier nur das Nötige. Was wolltest du eigentlich tun?'; $('sos').classList.add('hidden'); }
if (kind === 'dienstverzicht') { $('title').textContent = 'Das lässt du gerade weg'; $('lead').textContent = 'So hast du es dir unter «Dein Haus» vorgenommen. Jedes Mal, wenn du verzichtest, wirst du freier.'; }
if (kind === 'dienstzu') { $('title').textContent = 'Gesperrt'; $('lead').textContent = 'Deine Vertrauensperson hat diesen Dienst in Lumen gesperrt.'; $('sos').classList.add('hidden'); }
if (kind === 'abend' || kind === 'schlaf') $('home').before($('diary')); // am Abend zuerst das Tagebuch
if (kind === 'abend') {
  $('title').textContent = 'Abendruhe';
  $('lead').textContent = 'Am Abend sind nur noch Tagebuch, Bibel und kirchliche Seiten offen. Zeit, den Tag in Ruhe abzuschliessen.';
  $('abendLinks').classList.remove('hidden'); $('sos').classList.add('hidden');
  label('diary', 'Abendreflexion schreiben', '');
  $('prayer').textContent = '«Bleibe bei uns, denn es wird Abend.» (Lk 24,29)';
}
if (kind === 'schlaf') {
  $('title').textContent = 'Zeit zu schlafen';
  $('lead').textContent = 'Deine Schlafenszeit hat begonnen. Leg den Bildschirm weg, sprich ein kurzes Abendgebet und gönn dir Ruhe. Bibel und Tagebuch bleiben offen.';
  $('abendLinks').classList.remove('hidden'); $('sos').classList.add('hidden');
  label('diary', 'Tag im Tagebuch abschliessen', '');
  $('prayer').textContent = '«In Frieden zumal lege ich mich nieder und ruhe.» (Ps 4,9)';
  const more = zeile('30 Minuten verlängern', 'zeit');
  $('home').after(more);
  let armed = 0;
  more.onclick = async () => {
    if (armed === 2) { const r = window.lumenBlocked && window.lumenBlocked.schlafPlus ? await window.lumenBlocked.schlafPlus() : null; if (r && r.ok) location.replace(/^https?:/.test(r.url) ? r.url : 'lumen://app/start.html'); else label(more, (r && r.error) || 'Nicht möglich.'); return; }
    if (armed) return; armed = 1; let n = 30;
    const t = setInterval(() => { label(more, `Kurz innehalten … ${n} s`); if (n-- <= 0) { clearInterval(t); armed = 2; label(more, 'Wirklich verlängern (wird vermerkt)'); } }, 1000);
  };
}
if (kind === 'fokus') {
  $('title').textContent = 'Fokuszeit';
  $('lead').textContent = 'Gerade ist deine Fokuszeit. Diese Seite gehört nicht zu den Seiten, die du dafür gewählt hast.';
  $('sos').classList.add('hidden'); $('diary').classList.add('hidden');
  $('prayer').textContent = '«Was ihr immer tun möget, das tuet von Herzen, als für den Herrn.» (Kol 3,23)';
  const end = zeile('Fokuszeit heute beenden', 'ende'); end.id = 'fzEnd';
  $('home').after(end);
  let armed = 0, t = null;
  end.onclick = async () => {
    if (armed === 2) { const r = B && B.fokusEnde ? await B.fokusEnde() : null; location.replace(r && /^https?:/.test(r.url) ? r.url : 'lumen://app/start.html'); return; }
    if (armed) return;
    armed = 1; let n = 30;
    const tick = () => { label(end, `Kurz innehalten … ${n} s`); if (n-- <= 0) { clearInterval(t); armed = 2; label(end, 'Wirklich beenden (wird im Tagebuch vermerkt)'); } };
    tick(); t = setInterval(tick, 1000);
  };
}
if (kind === 'ruht') {
  document.body.classList.add('ruht');
  document.title = 'Ruhe';
  document.querySelector('.tag span').textContent = 'Mein Tagesablauf';
  $('title').textContent = { ablenkung: 'Diese Seite ruht gerade', shopping: 'Shopping ruht gerade', mail: 'Mail ruht gerade', chat: 'Chats ruhen gerade' }[ruhtArt];
  $('lead').textContent = 'Danach ist alles wieder da.';
  $('sos').classList.add('hidden'); $('diary').classList.add('hidden');
  $('prayer').textContent = '«Kommet abseits an einen einsamen Ort, und ruhet ein wenig aus.» (Mk 6,31)';
  label('home', 'In Ruhe lassen', 'Zurück zur Startseite');
  const auf = async cmd => { const r = B && B.ruhe ? await B.ruhe(cmd, ruhtArt) : null; location.replace(r && r.url || 'lumen://app/start.html'); };
  const kurz = zeile('15 Minuten öffnen', 'zeit', 'Danach ruht wieder alles von selbst'), heute = zeile('Heute offen lassen', 'offen', 'Morgen gilt dein Tagesablauf wieder.');
  kurz.onclick = () => auf('kurz'); heute.onclick = () => auf('offen');
  $('home').after(kurz, heute);
  $('note').textContent = 'Kein Passwort nötig. Das ist nur deine Ruhe, nicht dein Schutz.';
  if (B && B.ruhe) B.ruhe('info', ruhtArt).then(i => { if (!i || !i.titel) return; $('title').textContent = i.name ? i.name + ' ruht gerade' : i.titel; $('lead').textContent = i.text; });
}
if (kind === 'explizit' || kind === 'text' || kind === 'suche' || kind === 'video' || kind === 'live' || kind === 'kanal') $('note').textContent = 'Lumen hat diesen Moment ohne Adresse in deinem Tagebuch vermerkt. So erkennst du später dein Muster.';
if (kind === 'atem') {
  document.body.classList.add('atem'); document.title = 'Kurz innehalten'; $('haupt').hidden = true; $('atem').hidden = false;
  $('atemNein').onclick = () => location.replace('lumen://app/start.html');
  (B && B.atem ? B.atem('info') : Promise.resolve(null)).then(i => {
    if (!i) return location.replace('lumen://app/start.html');
    $('atemText').textContent = `Du öffnest ${i.name} heute zum ${i.n}. Mal.`; $('atemWeiter').textContent = `Weiter zu ${i.name}`;
    const ende = Date.now() + i.sekunden * 1000;
    const tick = () => {
      const n = Math.max(0, Math.ceil((ende - Date.now()) / 1000));
      $('atemWort').textContent = n > i.sekunden / 2 ? 'einatmen' : 'ausatmen';
      $('atemZeit').textContent = n > 1 ? `Noch ${n} Sekunden` : n ? 'Noch 1 Sekunde' : ''; $('atemWeiter').disabled = n > 0;
      if (!n) clearInterval(uhr);
    };
    const uhr = setInterval(tick, 250); tick();
    $('atemWeiter').onclick = () => { $('atemWeiter').disabled = true; B.atem('weiter').then(ok => { if (!ok) $('atemWeiter').disabled = false; }); };
  });
}
$('home').onclick = () => location.replace('lumen://app/start.html');
$('sos').onclick = () => B && B.sos();
$('vorwPause').onclick = () => B && B.sos();
if (['suche', 'explizit', 'warnung'].includes(kind) && B && B.info) B.info().then(i => { if (i && i.warnung) { $('vorw').classList.remove('hidden'); $('sos').classList.add('hidden'); } });
$('diary').onclick = () => B && B.diary();
async function release(mode) {
  $('relErr').textContent = '';
  const r = await B.release($('relPin').value, mode);
  if (!r || !r.ok) $('relErr').textContent = (r && r.error) || 'Freigabe nicht möglich.';
}
async function fragen(weg) {
  const r = B && B.anfrage ? await B.anfrage(kind, $('fragGrund').value, weg) : null;
  const ok = $('fragOk'); ok.classList.remove('hidden');
  if (!r || !r.ok) { ok.style.color = '#b0412e'; ok.textContent = (r && r.error) || 'Nicht möglich.'; return; }
  ok.style.color = '';
  ok.textContent = r.push ? 'Gesendet. Die Anfrage ist jetzt auf dem Handy deiner Vertrauensperson. Ist sie einverstanden, schickt sie dir einen Freigabe-Link. Tippe darauf, dann öffnet sich die Seite.'
    : r.mail ? 'Die E-Mail ist vorbereitet. Bitte abschicken. Tippe dann auf den Freigabe-Link in ihrer Antwort oder gib den Code hier unten ein.'
    : 'Kopiert. Füge die Nachricht in WhatsApp, SMS oder eine E-Mail an deine Vertrauensperson ein. Tippe dann auf den Freigabe-Link in ihrer Antwort oder gib den Code hier unten ein.';
}
$('fragPush').onclick = async () => {
  const r = B && B.anfrage ? await B.anfrage(kind, $('fragGrund').value, 'push') : null;
  if (r && !r.ok && r.keinPush) { $('fragPush').classList.add('hidden'); return fragen('kopie'); } // Handy nicht mehr verbunden: als Nachricht
  const ok = $('fragOk'); ok.classList.remove('hidden');
  if (!r || !r.ok) { ok.style.color = '#b0412e'; ok.textContent = (r && r.error) || 'Nicht möglich.'; return; }
  ok.style.color = ''; ok.textContent = 'Gesendet. Die Anfrage ist jetzt auf dem Handy deiner Vertrauensperson. Ist sie einverstanden, schickt sie dir einen Freigabe-Link. Tippe darauf, dann öffnet sich die Seite.';
};
$('fragKopie').onclick = () => fragen('kopie');
$('fragMail').onclick = () => fragen('mail');
$('relHour').onclick = () => release('hour');
$('relAlways').onclick = () => release('always');
$('relPin').onkeydown = e => { if (e.key === 'Enter') release('hour'); };
// «War diese Sperre richtig?»: nur, wenn Lumen den Text einer Seite selbst beurteilt hat, denn dort kommen Irrtümer vor. Nicht bei Kindern
// (kindSeite) und nicht nach mehreren Sperren kurz hintereinander: Sonst lädt die Frage im schwachen Moment zum Verhandeln ein.
// Ein «Nein» öffnet nie etwas. Es bietet nur an, die Adresse zu melden; öffnen kann weiterhin allein die Vertrauensperson.
const RF = 'lumenSperrfrage', RF_FENSTER = 15 * 60000, RF_RUHE = 7 * 86400000;
const rfLesen = () => { try { const x = JSON.parse(localStorage.getItem(RF)) || {}; return { t: Array.isArray(x.t) ? x.t : [], ruhe: +x.ruhe || 0 }; } catch { return { t: [], ruhe: 0 }; } };
const rfSchreiben = x => { try { localStorage.setItem(RF, JSON.stringify(x)); } catch {} };
if (['explizit', 'text', 'suche', 'warnung', 'video', 'live'].includes(kind)) { // nur Zeitpunkte, keine Adressen
  const x = rfLesen(), n = Date.now(); rfSchreiben({ ...x, t: [...x.t.filter(z => z <= n && n - z < RF_FENSTER), n].slice(-5) });
}
function sperrfrage(i) {
  const m = i.melden, x = rfLesen(), jetzt = Date.now(), adresse = m && window.lumenMeldeadresse(m.url); // gekürzt: genau das wird gezeigt und gesendet
  if (kind !== 'text' || !adresse || !m.key || i.warnung || x.t.length > 2 || (x.ruhe > jetzt && x.ruhe <= jetzt + RF_RUHE)) return;
  const T = s => (window.t ? window.t(s) : s), ort = $('rf');
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = T(txt); return e; };
  const knopf = (cls, txt, fn) => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; };
  const bild = (tag, cls, d) => { const e = el(tag, cls); e.innerHTML = SVG(d); return e; }; // nur feste Symbole von oben
  const HAKEN = '<path d="M5 12.5l4.5 4.5L19 7.5"/>', KREUZ = '<path d="M7 7l10 10M17 7L7 17"/>', LUPE = '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5L20 20"/>', WELT = '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17"/>';
  const zeigen = (...teile) => { ort.replaceChildren(...teile); ort.tabIndex = -1; ort.focus({ preventScroll: true }); };
  const seite = (...teile) => { document.body.classList.add('rfauf'); $('list').before(ort); zeigen(...teile); scrollTo(0, 0); $('haupt').scrollTop = 0; };
  const zurueck = () => { document.body.classList.remove('rfauf'); $('list').after(ort); ort.classList.add('hidden'); };
  // Der Weg einer Meldung: melden, prüfen, für alle behoben. «da» = so weit sind wir
  const weg = da => { const o = el('ol'); ['Du meldest', 'Wir prüfen', 'Behoben für alle'].forEach((w, n) => { const l = el('li', n < da ? 'da' : ''), z = n < da ? bild('i', '', HAKEN) : el('i', '', String(n + 1)); z.setAttribute('aria-hidden', 'true'); l.append(z, el('span', '', w)); o.append(l); }); return o; };
  const ja = () => { rfSchreiben({ ...rfLesen(), ruhe: Date.now() + RF_RUHE }); const k = el('div', 'kopf'), d = el('div'); d.append(el('h2', '', 'Danke'), el('p', '', 'Gut, dass du hier stehen bleibst.')); k.append(bild('span', 'licht', HAKEN), d); zeigen(k); };
  const nein = () => {
    const adr = bild('div', 'adr', WELT), a = el('span'), err = el('p', 'err'); a.translate = false; a.textContent = adresse; adr.append(a); err.hidden = true;
    const s = knopf('voll', 'Einverstanden und senden', async () => {
      s.disabled = true; s.textContent = T('Wird gesendet …'); err.hidden = true;
      if (await melden(m, adresse).catch(() => false)) return fertig();
      s.disabled = false; s.textContent = T('Einverstanden und senden'); err.textContent = T('Das Senden hat nicht geklappt. Prüf deine Internetverbindung und versuch es nochmals.'); err.hidden = false;
    });
    seite(bild('div', 'licht', LUPE), el('h2', '', 'Danke für den Hinweis'), el('p', '', 'Schick uns die Adresse, dann schauen wir nach, was los war. Bis dahin bleibt die Seite zu.'), weg(0), adr,
      el('small', '', 'Gesendet wird nur diese Adresse, dazu Lumen-Version, Gerät und Sprache. Sie geht ohne deinen Namen an Lumen, über den Formular-Dienst Web3Forms, der deine IP-Adresse sieht und mitschickt, und über Gmail. Die KI Claude von Anthropic hilft beim Prüfen.'),
      err, s, knopf('still', 'Nicht senden', zurueck));
  };
  const fertig = () => {
    const vp = !$('rel').classList.contains('hidden');
    seite(bild('div', 'licht', HAKEN), el('h2', '', 'Danke, wir schauen es an'), el('p', '', 'War es ein Irrtum, kommt die Verbesserung mit einem der nächsten Updates.'), weg(1),
      ...(vp ? [el('p', '', 'Eilt es? Deine Vertrauensperson kann die Seite öffnen.'), knopf('sec voll', 'Vertrauensperson fragen', () => { $('rel').open = true; $('rel').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); })] : []));
  };
  const kopf = el('div', 'kopf'), worte = el('div'), wahl = el('div', 'kn');
  worte.append(el('h2', '', 'War diese Sperre richtig?'), el('p', '', 'Auch Lumen irrt sich manchmal.')); kopf.append(bild('span', 'licht', LUPE), worte);
  const mit = (d, txt, fn) => { const b = knopf('', null, fn); b.innerHTML = SVG(d); b.append(el('span', '', txt)); return b; };
  wahl.append(mit(HAKEN, 'Ja, richtig', ja), mit(KREUZ, 'Nein, ein Irrtum', nein));
  ort.replaceChildren(kopf, wahl);
  ort.classList.remove('hidden');
}
// Direkt aus dieser Seite an den Formular-Dienst, wie bei «Rückmeldung geben». Die Mail an Lumen ist immer deutsch.
async function melden(m, adresse) {
  const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ access_key: m.key, subject: 'Lumen: Sperre falsch', from_name: 'Lumen', message: `Zu Unrecht gesperrt (Text der Seite): ${adresse}\n\n---\n${m.technik}`, botcheck: '' }) });
  const j = await r.json().catch(() => ({})); return r.ok && j.success !== false;
}
// iPhone eines Kindes (Kinder.swift): andere Worte, statt der Vertrauensperson die Eltern, kein Vermerk im Tagebuch
function kindSeite(i) {
  hausWeg();
  const T = s => (window.t ? window.t(s) : s), fragen = !['abend', 'schlaf', 'fokus', 'suche', 'video', 'live', 'dienstteil'].includes(kind) && !!i.host;
  $('sos').classList.add('hidden'); $('note').textContent = '';
  const w = {
    noch: ['Diese Seite ist noch zu', 'Neue Seiten öffnen sich, wenn deine Eltern Ja sagen. Frag sie einfach.'],
    text: ['Diese Seite ist gesperrt', 'Der Text auf dieser Seite ist nichts für dich. Du hast nichts falsch gemacht.'],
    explizit: ['Diese Seite ist gesperrt', 'Hier gibt es Dinge, die nichts für dich sind. Du hast nichts falsch gemacht. Hat dich etwas erschreckt? Erzähl es deinen Eltern.'],
    eigene: ['Diese Seite ist gesperrt', 'Deine Eltern haben sie gesperrt.'],
    dienstzu: ['Das ist gesperrt', 'Deine Eltern haben das gesperrt.'], dienst: ['Das ist gesperrt', 'Das öffnet sich nur, wenn deine Eltern Ja sagen.'],
    suche: ['Diese Suche ist gesperrt', 'Such lieber etwas anderes. Du hast eine Frage, die dir wichtig ist? Frag deine Eltern.'],
    video: ['Dieses Video ist gesperrt', 'Hier gibt es Bilder, die nichts für dich sind.'], live: ['Dieser Livestream ist gesperrt', 'Hier gibt es Bilder, die nichts für dich sind.']
  }[kind];
  if (w) { $('title').textContent = w[0]; $('lead').textContent = w[1]; }
  for (const a of document.querySelectorAll('#abendLinks a[href^="https:"]')) a.remove();
  if (!fragen) return;
  if (!/^dienst/.test(kind)) { const z = document.createElement('p'); z.className = 'lead'; z.style.fontWeight = '700'; z.textContent = i.host; z.setAttribute('translate', 'no'); $('lead').after(z); }
  $('kindFrage').classList.remove('hidden');
  $('kfSenden').onclick = async () => {
    $('kfErr').textContent = '';
    const r = await B.anfrage(kind, $('kfGrund').value, 'teilen');
    if (r && r.ok) $('kfOk').classList.remove('hidden');
    else if (r && r.error) $('kfErr').textContent = T(r.error);
  };
  const auf = async () => {
    $('kfErr').textContent = ''; $('kfAuf').disabled = true;
    const r = await B.release($('kfCode').value, 'hour'); $('kfAuf').disabled = false;
    if (!r || !r.ok) { $('kfErr').textContent = T((r && r.error) || 'Nicht möglich.'); $('kfCode').select(); }
  };
  $('kfAuf').onclick = auf; $('kfCode').onkeydown = e => { if (e.key === 'Enter') auf(); };
}
// Film-Dienste laufen oft am Fernseher oder in der App des Dienstes, wo Lumen nicht hinkommt. Dort hilft die Altersgrenze des Dienstes:
// Eine fertige Nachricht bittet die Vertrauensperson, sie einzustellen (Anleitung im Begleiter: Hilfe › Filme und Serien).
function filmBitte(i) {
  if (kind !== 'dienst' || !i.streaming || !i.canRelease || !['Netflix', 'Disney+', 'Prime Video'].includes(i.dienst)) return;
  const T = s => (window.t ? window.t(s) : s);
  const text = T(`Kannst du mir helfen, ${i.dienst} sicherer einzustellen? In deinem Lumen Begleiter steht unter «Hilfe» › «Filme und Serien» Schritt für Schritt, wie es geht. Am besten machen wir es kurz zusammen.`);
  $('filmTitel').textContent = `Schaust du ${i.dienst} am Fernseher oder Handy?`; $('filmText').textContent = text;
  $('film').classList.remove('hidden');
  $('filmBitte').onclick = () => { $('filmBitte').classList.add('hidden'); $('filmNachricht').classList.remove('hidden'); $('filmKopie').focus(); };
  $('filmKopie').onclick = async () => {
    try { await navigator.clipboard.writeText(text); $('filmHinweis').textContent = 'Kopiert. Füge die Nachricht dort ein, wo ihr euch schreibt.'; }
    catch { $('filmHinweis').textContent = 'Das Kopieren ging nicht. Markiere den Text und kopiere ihn von Hand.'; }
  };
}
if (B && kind !== 'ruht') B.info().then(i => {
  if (i && i.kind === true) return kindSeite(i);
  if (i && kind === 'fokus' && i.fokus) { $('title').textContent = 'Fokuszeit: ' + i.fokus.titel; $('lead').textContent = `Bis ${i.fokus.bis} Uhr bist du bei «${i.fokus.titel}». ` + (i.fokus.art === 'nur' ? 'Diese Seite gehört nicht zu deinen gewählten Seiten.' : 'Diese Seite lenkt eher ab.') + ' Du schaffst das.'; }
  if (i && /^dienst/.test(kind) && i.dienst) {
    if (kind === 'dienst') { $('title').textContent = i.dienst + ' braucht eine Freigabe'; $('lead').textContent = i.dienstText; }
    if (kind === 'dienstteil') { $('title').textContent = 'Dieser Teil von ' + i.dienst + ' ist geschlossen'; $('lead').textContent = i.dienstText; }
    if (i.kurz && kind === 'dienst') $('title').textContent = i.kurzUm ? 'Genug für heute' : i.kurz === 'Shorts' ? 'Shorts brauchen eine Freigabe' : 'Reels brauchen eine Freigabe';
    if (i.kurz && kind === 'dienstteil') $('title').textContent = i.kurz === 'Shorts' ? 'Shorts sind gesperrt' : 'Reels sind gesperrt';
    if (kind === 'dienstzu') { $('title').textContent = i.dienst + ' ist gesperrt'; $('lead').textContent = i.dienstText; }
    if ((kind === 'dienstteil' || (kind === 'dienst' && i.kurz)) && /^https:/.test(i.zurueck || '')) { const z = zeile('Zurück zu ' + i.dienst, 'zurueck'); z.onclick = () => location.replace(i.zurueck); $('home').before(z); }
    if (kind === 'dienst') { $('relHour').textContent = (i.minuten >= 120 ? i.minuten / 60 + ' Stunden freigeben' : (i.minuten || 30) + ' Minuten freigeben'); $('relAlways').classList.add('hidden'); $('rel').open = true; const sm = $('rel').querySelector('summary span'); if (sm) sm.textContent = 'Freigabe durch die Vertrauensperson'; }
  }
  if (!i || kind === 'abend' || kind === 'fokus' || kind === 'schlaf') return;
  if (i.canRelease && i.host && kind !== 'suche' && kind !== 'video' && kind !== 'live' && kind !== 'dienstteil' && kind !== 'dienstzu' && kind !== 'dienstverzicht') { $('rel').classList.remove('hidden'); $('relHost').textContent = kind === 'kanal' ? 'diesen Kanal' : i.kurz ? `${i.kurz} (${i.host})` : i.host; }
  if (!('push' in i)) $('frag').classList.add('hidden'); // iPhone: Anfrage an den Begleiter gibt es dort (noch) nicht, nur Code oder Passwort
  if (i.push) { $('fragPush').classList.remove('hidden'); $('fragKopie').textContent = 'Als Nachricht'; }
  if (i.mail === false) $('fragMail').classList.add('hidden');
  filmBitte(i);
  sperrfrage(i);
  if (i.why) { $('why').classList.remove('hidden'); $('whyTxt').textContent = i.why.split('\n').filter(x => x.trim()).slice(0, 3).join('\n'); } // ein Grund je Zeile (gruende.js)
  const pl = (i.plaene || []).filter(p => p.wenn && p.dann).slice(0, 3);
  if (pl.length) {
    $('plans').classList.remove('hidden');
    for (const p of pl) { const e = document.createElement('p'); const w = document.createElement('span'); w.textContent = 'Wenn ' + p.wenn + ', '; e.append(w, 'dann ' + p.dann + '.'); $('planList').append(e); }
  }
});
