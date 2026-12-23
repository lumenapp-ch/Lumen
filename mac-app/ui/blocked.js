const $ = id => document.getElementById(id);
const ruhtArt = (/^#ruht-(ablenkung|shopping|mail|chat)$/.exec(location.hash) || [])[1]; // «Mein Tagesablauf»: Ruhe, kein Schutz
const kind = ruhtArt ? 'ruht' : location.hash.slice(1) || 'explizit';
const B = window.lumenBlocked;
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
    dienst: ['himmel-sommerwolken', 'himmel-weite', 'himmel-wiese-unter-weitem-himmel'],
    ruht: ['himmel-wiese-unter-weitem-himmel', 'himmel-weizenfeld-im-abendlicht', 'himmel-graeser'],
    warm: ['himmel-weizenfeld-im-abendlicht', 'himmel-kornfeld', 'himmel-graeser', 'meer-goldene-stunde', 'himmel-baum-im-sonnenuntergang', 'himmel-wiese-unter-weitem-himmel', 'himmel-sonnenaufgang', 'himmel-sonnenstrahlen']
  };
  const gruppe = kind === 'abend' || kind === 'schlaf' ? 'abend' : kind === 'fokus' ? 'fokus' : kind === 'ruht' ? 'ruht' : /^dienst/.test(kind) ? 'dienst' : 'warm';
  const liste = BILDER[gruppe], d = new Date();
  const tag = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  const pic = $('pic'); if (pic) pic.style.backgroundImage = `url("bilder/${liste[tag % liste.length]}.jpg")`;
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
if (B && kind !== 'ruht') B.info().then(i => {
  if (i && i.kind === true) return kindSeite(i);
  if (i && kind === 'fokus' && i.fokus) { $('title').textContent = 'Fokuszeit: ' + i.fokus.titel; $('lead').textContent = `Bis ${i.fokus.bis} Uhr bist du bei «${i.fokus.titel}». ` + (i.fokus.art === 'nur' ? 'Diese Seite gehört nicht zu deinen gewählten Seiten.' : 'Diese Seite lenkt eher ab.') + ' Du schaffst das.'; }
  if (i && /^dienst/.test(kind) && i.dienst) {
    if (kind === 'dienst') { $('title').textContent = i.dienst + ' braucht eine Freigabe'; $('lead').textContent = i.dienstText; }
    if (kind === 'dienstteil') { $('title').textContent = 'Dieser Teil von ' + i.dienst + ' ist geschlossen'; $('lead').textContent = i.dienstText; }
    if (kind === 'dienstzu') { $('title').textContent = i.dienst + ' ist gesperrt'; $('lead').textContent = i.dienstText; }
    if (kind === 'dienstteil' && /^https:/.test(i.zurueck || '')) { const z = zeile('Zurück zu ' + i.dienst, 'zurueck'); z.onclick = () => location.replace(i.zurueck); $('home').before(z); }
    if (kind === 'dienst') { $('relHour').textContent = (i.minuten >= 120 ? i.minuten / 60 + ' Stunden freigeben' : (i.minuten || 30) + ' Minuten freigeben'); $('relAlways').classList.add('hidden'); $('rel').open = true; const sm = $('rel').querySelector('summary span'); if (sm) sm.textContent = 'Freigabe durch die Vertrauensperson'; }
  }
  if (!i || kind === 'abend' || kind === 'fokus' || kind === 'schlaf') return;
  if (i.canRelease && i.host && kind !== 'suche' && kind !== 'video' && kind !== 'live' && kind !== 'dienstteil' && kind !== 'dienstzu' && kind !== 'dienstverzicht') { $('rel').classList.remove('hidden'); $('relHost').textContent = kind === 'kanal' ? 'diesen Kanal' : i.host; }
  if (!('push' in i)) $('frag').classList.add('hidden'); // iPhone: Anfrage an den Begleiter gibt es dort (noch) nicht, nur Code oder Passwort
  if (i.push) { $('fragPush').classList.remove('hidden'); $('fragKopie').textContent = 'Als Nachricht'; }
  if (i.mail === false) $('fragMail').classList.add('hidden');
  if (i.why) { $('why').classList.remove('hidden'); $('whyTxt').textContent = i.why; }
  const pl = (i.plaene || []).filter(p => p.wenn && p.dann).slice(0, 3);
  if (pl.length) {
    $('plans').classList.remove('hidden');
    for (const p of pl) { const e = document.createElement('p'); const w = document.createElement('span'); w.textContent = 'Wenn ' + p.wenn + ', '; e.append(w, 'dann ' + p.dann + '.'); $('planList').append(e); }
  }
});
