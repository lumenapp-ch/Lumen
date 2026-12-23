// Mail in Lumen (neu 18.12.): mehrere Adressen, Liste sofort aus dem Speicher, genaue Prüfung erst beim Öffnen einer Mail
const $ = id => document.getElementById(id), M = window.lumen.mail;
let konten = [], sel = { konto: 'alle', fach: 'INBOX' }, aliasF = '', filter = 'alle', such = '', list = [], cur = null, reply = null, offenKonto = null, ladeNr = 0;
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const FARBEN = ['#3f6690', '#4f7a4a', '#b0602e', '#6c4f8e', '#a9503f', '#a8781f', '#26304f', '#5b7f86'];
const farbe = t => { let h = 0; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return FARBEN[h % FARBEN.length]; };
const kuerzel = t => { const w = String(t || '?').replace(/["'<>@].*$/, '').trim().split(/[\s.\-_]+/).filter(Boolean); return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : (w[0] || '')[1] || '')).toUpperCase(); };
const kontoVon = id => konten.find(k => k.id === id) || {};
const zeit = d => { const x = new Date(d), n = new Date(); if (x.toDateString() === n.toDateString()) return x.toTimeString().slice(0, 5); const tage = (n - x) / 864e5; return tage < 6 ? x.toLocaleDateString((window.LUMEN_LOCALE || 'de-CH'), { weekday: 'short' }) : x.toLocaleDateString((window.LUMEN_LOCALE || 'de-CH'), { day: 'numeric', month: 'short' }); };
const gruppe = d => { const x = new Date(d), n = new Date(); const h = new Date(n.getFullYear(), n.getMonth(), n.getDate()); if (x >= h) return 'Heute'; if (x >= new Date(h - 864e5)) return 'Gestern'; if (x >= new Date(h - 6 * 864e5)) return 'Diese Woche'; if (x >= new Date(h - 30 * 864e5)) return 'Dieser Monat'; return 'Früher'; };

async function start() {
  konten = (await M('konten')) || [];
  if (!konten.length) return setupZeigen('', false);
  document.body.classList.remove('einrichten', 'lesend'); $('setup').classList.add('hidden');
  for (const id of ['konten', 'listeBox', 'lesen']) $(id).classList.remove('hidden');
  if (sel.konto !== 'alle' && !konten.some(k => k.id === sel.konto)) sel = { konto: 'alle', fach: 'INBOX' };
  if (konten.length === 1 && sel.konto === 'alle') sel = { konto: konten[0].id, fach: 'INBOX' };
  ordnerGeholt = false;
  kontenZeigen(); laden();
  // Adressvorschläge aus den Lumen-Kontakten; aus «Kontakte» geöffnet: gleich eine neue Mail an diese Adresse
  const ad = (await M('adressen')) || [], dl = $('kontaktListe');
  if (dl) { dl.textContent = ''; for (const a of ad) { const o = document.createElement('option'); o.value = a.n ? a.n.replace(/[<>",]/g, '') + ' <' + a.m + '>' : a.m; dl.append(o); } }
  const an = await M('vorlage'); if (an) compose({ to: an });
}
// Konten klar unterscheiden (Wunsch 19.12.): jedes Konto ist eine eigene Gruppe mit Farbe und Symbol,
// darunter seine Postfächer (Posteingang, Werbung, Entwürfe, Gesendet, Papierkorb, eigene Ordner).
const SYMBOLE = {
  buchstaben: null,
  brief: '<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="m4 7.5 8 5.5 8-5.5"/>',
  haus: '<path d="M3.5 10.5 12 4l8.5 6.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
  arbeit: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M3.5 12.5h17"/>',
  familie: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  kirche: '<path d="M12 3v5M10 5h4"/><path d="M7 21v-8.5l5-4.5 5 4.5V21z"/><path d="M10.5 21v-3.5a1.5 1.5 0 0 1 3 0V21"/>',
  verein: '<circle cx="8.5" cy="9" r="3"/><circle cx="16" cy="9.5" r="2.5"/><path d="M3 20c.6-3.4 2.8-5.2 5.5-5.2s4.9 1.8 5.5 5.2M14 15.2c2.8-.6 5.6.8 6.5 4.8"/>',
  stern: '<path d="m12 3.8 2.5 5.2 5.6.7-4.1 3.9 1 5.6-5-2.7-5 2.7 1-5.6-4.1-3.9 5.6-.7z"/>'
};
const SYM_NAMEN = { buchstaben: 'Anfangsbuchstabe', brief: 'Brief', haus: 'Privat', arbeit: 'Arbeit', familie: 'Familie', kirche: 'Pfarrei', verein: 'Verein', stern: 'Stern' };
const KFARBEN = ['#3f6690', '#4f7a4a', '#b0602e', '#6c4f8e', '#a9503f', '#a8781f', '#2f7f86', '#c0567e'];
const FAECHER = [['INBOX', 'Posteingang', '<path d="M3.5 13.5 6 5.5h12l2.5 8V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18z"/><path d="M3.5 13.5h4.5l1.2 2.3h5.6l1.2-2.3h4.5"/>'],
  ['werbung', 'Werbung', '<path d="M4 10v4l3 .5L16 19V5L7 9.5z"/><path d="M7 14.5 8.5 20h2.5l-1.2-5"/><path d="M19 9.5a3 3 0 0 1 0 5"/>'],
  ['drafts', 'Entwürfe', '<path d="M14.5 4.5 19.5 9.5 9 20H4v-5z"/><path d="m12.5 6.5 5 5"/>'],
  ['sent', 'Gesendet', '<path d="M20.5 3.5 10 14"/><path d="m20.5 3.5-6.5 17-4-6.5-6.5-4z"/>'],
  ['trash', 'Papierkorb', '<path d="M4.5 6.5h15M9.5 6.5V4.5h5v2"/><path d="M6.5 6.5l1 13.5h9l1-13.5"/>']];
const ORDNER_SYM = '<path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h4.5l2 2.2H19A1.5 1.5 0 0 1 20.5 9.2V18A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18z"/>';
const svg = (p, g = 16) => `<svg viewBox="0 0 24 24" width="${g}" height="${g}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const kFarbe = k => (k && k.farbe) || '#999';
// Abzeichen eines Kontos: farbiger Kreis mit Symbol oder Anfangsbuchstaben
const abzeichen = (k, g = 26) => { const p = SYMBOLE[(k && k.sym) || 'buchstaben']; return `<span class="badge" style="background:${esc(kFarbe(k))};width:${g}px;height:${g}px;font-size:${Math.round(g * .44)}px">${p ? svg(p, Math.round(g * .6)) : esc(((k && k.titel) || '?').trim()[0].toUpperCase())}</span>`; };
const fachName = f => (FAECHER.find(x => x[0] === f) || [])[1] || (String(f).startsWith('o:') ? String(f).slice(2).split(/[/.]/).pop() : 'Posteingang');
let zu = new Set(); try { zu = new Set(JSON.parse(localStorage.getItem('mailZu') || '[]')); } catch {}
let eigeneOrdner = {}; // konto-id -> [{ path, name }]
function kontenZeigen() {
  const box = $('konten'); const summe = konten.reduce((a, k) => a + (k.ungelesen || 0), 0);
  let h = '<h1>Mail</h1><button class="schreib" id="neu">✎ Neue Mail</button>';
  if (konten.length > 1) h += `<div class="k alle${sel.konto === 'alle' ? ' an' : ''}" data-k="alle" data-f="INBOX"><span class="stapel">${konten.slice(0, 4).map(k => `<i style="background:${esc(kFarbe(k))}"></i>`).join('')}</span><span class="tx">Alle Posteingänge</span>${summe ? `<span class="z">${summe}</span>` : ''}</div>`;
  for (const k of konten) {
    const istZu = zu.has(k.id) && konten.length > 1, f0 = kFarbe(k);
    h += `<div class="kgrp${istZu ? ' zu' : ''}" style="--kf:${esc(f0)}">`;
    h += `<div class="kkopf" data-zu="${esc(k.id)}" title="${esc(k.user)}">${abzeichen(k)}<span class="kn2"><b>${esc(k.titel)}</b><small>${esc(k.user)}</small></span>${k.ok ? '' : '<span title="Anmeldung prüfen">⚠︎</span>'}<button class="mehr" data-mehr="${esc(k.id)}" title="Farbe, Name, Passwort">⋯</button>${istZu && k.ungelesen ? `<span class="z">${k.ungelesen}</span>` : ''}<span class="pfeil">${istZu ? '›' : '⌄'}</span></div>`;
    if (!istZu) {
      for (const [f, t, ic] of FAECHER) {
        const an = sel.konto === k.id && !aliasF && (f === 'werbung' ? filter === 'werbung' && sel.fach === 'INBOX' : sel.fach === f && (f !== 'INBOX' || filter !== 'werbung'));
        h += `<div class="k sub${an ? ' an' : ''}" data-k="${esc(k.id)}" data-f="${f}">${svg(ic, 15)}<span class="tx">${t}</span>${f === 'INBOX' && k.ungelesen ? `<span class="z">${k.ungelesen}</span>` : ''}</div>`;
      }
      for (const al of (k.aliase || [])) h += `<div class="k sub${aliasF === al && sel.konto === k.id ? ' an' : ''}" data-k="${esc(k.id)}" data-f="INBOX" data-alias="${esc(al)}" title="Mails an ${esc(al)}">${svg('<circle cx="12" cy="12" r="3.5"/><path d="M15.5 12v1.5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.4 6.8"/>', 15)}<span class="tx">${esc(al)}</span></div>`;
      const eo = eigeneOrdner[k.id] || [];
      if (eo.length) {
        const offen = sel.konto === k.id && String(sel.fach).startsWith('o:') || offeneOrdner.has(k.id);
        h += `<div class="k sub mehrord" data-ord="${esc(k.id)}">${svg(ORDNER_SYM, 15)}<span class="tx">Weitere Ordner (${eo.length})</span><span class="pfeil">${offen ? '⌄' : '›'}</span></div>`;
        if (offen) for (const o of eo) h += `<div class="k sub sub2${sel.konto === k.id && sel.fach === 'o:' + o.path ? ' an' : ''}" data-k="${esc(k.id)}" data-f="o:${esc(o.path)}"><span class="tx">${esc(o.name)}</span></div>`;
      }
    }
    h += '</div>';
  }
  h += '<button class="add" id="add">+ Weitere Adresse hinzufügen</button>';
  box.innerHTML = h;
  for (const el of box.querySelectorAll('.k[data-k]')) el.onclick = () => {
    const f = el.dataset.f;
    sel = { konto: el.dataset.k, fach: f === 'werbung' ? 'INBOX' : f }; aliasF = el.dataset.alias || '';
    filter = f === 'werbung' ? 'werbung' : 'alle'; tabsZeigen(); cur = null; kontenZeigen(); laden();
  };
  for (const el of box.querySelectorAll('[data-zu]')) el.onclick = ev => {
    const m = ev.target.closest('[data-mehr]'); if (m) return kontoVerwalten(m.dataset.mehr);
    if (konten.length < 2) return; const id = el.dataset.zu; zu.has(id) ? zu.delete(id) : zu.add(id);
    try { localStorage.setItem('mailZu', JSON.stringify([...zu])); } catch {} kontenZeigen();
  };
  for (const el of box.querySelectorAll('[data-ord]')) el.onclick = () => { const id = el.dataset.ord; offeneOrdner.has(id) ? offeneOrdner.delete(id) : offeneOrdner.add(id); kontenZeigen(); };
  $('neu').onclick = () => compose(null);
  $('add').onclick = () => setupZeigen('', true);
  ordnerHolen();
}
const offeneOrdner = new Set(); let ordnerGeholt = false;
async function ordnerHolen() { if (ordnerGeholt) return; ordnerGeholt = true; const r = await M('ordner'); if (r && typeof r === 'object') { eigeneOrdner = r; kontenZeigen(); } }
function tabsZeigen() { for (const b of document.querySelectorAll('#tabs button')) b.classList.toggle('an', b.dataset.v === filter); }
async function laden(still) {
  const nr = ++ladeNr;
  const c = await M('liste', { ...sel, cache: true });
  if (nr !== ladeNr) return;
  if (c && c.ok && c.list.length) { list = c.list; zeigeListe('Aktualisiere …'); }
  else if (!still) $('liste').innerHTML = '<div class="info">Lade Mails …</div>';
  const r = await M('liste', sel);
  if (nr !== ladeNr) return;
  if (!r || !r.ok) { zeigeListe((r && r.error) || 'Mails konnten nicht geladen werden.'); return; }
  list = r.list;
  const info = [r.gefiltert ? `${r.gefiltert} unangemessene Mail${r.gefiltert > 1 ? 's' : ''} ausgeblendet.` : '', ...(r.fehler || [])].filter(Boolean).join(' ');
  zeigeListe(info);
  konten = (await M('konten')) || konten; kontenZeigen();
}
function zeigeListe(info) {
  const box = $('liste'); const q = such.toLowerCase();
  let l = list.filter(m => sel.fach !== 'INBOX' ? true : filter === 'werbung' ? m.werbung : !m.werbung);
  if (filter === 'ungelesen') l = l.filter(m => !m.seen);
  if (aliasF) l = l.filter(m => String(m.an || '').toLowerCase() === aliasF);
  if (q) l = list.filter(m => (m.subject + ' ' + m.von + ' ' + m.adresse + ' ' + m.vorschau).toLowerCase().includes(q));
  const sk = kontoVon(sel.konto);
  let h = konten.length > 1 || sel.fach !== 'INBOX' ? `<div class="lkopf" style="--kf:${esc(sel.konto === 'alle' ? 'var(--fg)' : kFarbe(sk))}">${sel.konto === 'alle' ? '<span class="stapel">' + konten.slice(0, 4).map(k => `<i style="background:${esc(kFarbe(k))}"></i>`).join('') + '</span><b>Alle Posteingänge</b>' : abzeichen(sk, 22) + `<b>${esc(sk.titel || '')}</b><span class="fach">${esc(aliasF || (filter === 'werbung' ? 'Werbung' : fachName(sel.fach)))}</span>`}</div>` : '', g = '';
  for (const m of l) {
    const gg = gruppe(m.date); if (gg !== g) { g = gg; h += `<div class="tag">${gg}</div>`; }
    const k = kontoVon(m.konto); const name = ['sent', 'drafts'].includes(sel.fach) ? (m.an || m.von) : m.von;
    const mehr = konten.length > 1;
    h += `<div class="m${m.seen ? '' : ' ug'}${mehr ? ' mk' : ''}${cur && cur.uid === m.uid && cur.konto === m.konto ? ' an' : ''}" data-i="${list.indexOf(m)}" style="--kf:${esc(kFarbe(k))}"><div class="av" style="background:${farbe(name)}">${esc(kuerzel(name))}</div><div class="mi"><div class="r1"><b>${esc(name)}</b><span>${esc(zeit(m.date))}</span></div><div class="su">${esc(m.subject || '(ohne Betreff)')}</div><div class="pv">${mehr && sel.konto === 'alle' ? `<span class="chip" title="${esc(k.user || '')}">${esc(k.titel || '')}</span>` : ''}${esc(m.vorschau)}</div></div></div>`;
  }
  if (!l.length) h += `<div class="info">${aliasF ? 'Keine Mails an diese Adresse.' : q ? 'Nichts gefunden.' : filter === 'werbung' ? 'Keine Werbung.' : filter === 'ungelesen' ? 'Alles gelesen.' : sel.fach === 'drafts' ? 'Keine Entwürfe.' : 'Keine Mails.'}</div>`;
  if (info) h += `<div class="info">${esc(info)}</div>`;
  box.innerHTML = h;
  for (const el of box.querySelectorAll('.m[data-i]')) el.onclick = () => lesen(list[+el.dataset.i], el);
}
// Einrichtung in zwei Schritten: Anbieter wählen, dann eine kurze Anleitung nur für diesen Anbieter (Wunsch 17.12.: für iCloud ganz einfach)
const ANBIETER = {
  icloud: { name: 'iCloud', klein: '@icloud.com, @me.com', domain: 'icloud.com', pw: 'App-Passwort von Apple', ph: 'abcd-efgh-ijkl-mnop',
    schritte: ['Das App-Passwort findest du <b>nicht</b> in der Mail-App und <b>nicht</b> in den Systemeinstellungen, nur auf der Webseite von Apple. Klicke dafür auf <b>«account.apple.com öffnen»</b> und melde dich mit deiner Apple-ID an.', 'Wähle <b>«Anmeldung und Sicherheit»</b> und dann <b>«App-spezifische Passwörter»</b>.', 'Klicke auf <b>«+»</b>, gib als Namen <code>Lumen</code> ein und kopiere das Passwort, das erscheint (sieht so aus: <code>abcd-efgh-ijkl-mnop</code>). Komm dann hierher zurück (links in der Seitenleiste auf Mail) und füge es unten ein.'],
    knopf: ['account.apple.com öffnen', 'https://account.apple.com'], hinweis: 'Fehlt dort der Punkt «App-spezifische Passwörter», ist bei dir die Zwei-Faktor-Authentifizierung noch nicht eingeschaltet. Schalte sie zuerst ein (iPhone: Einstellungen → dein Name → Anmelden und Sicherheit). Gib nie dein normales Apple-Passwort ein, das lehnt Apple ab.' },
  gmail: { name: 'Gmail', klein: '@gmail.com', domain: 'gmail.com', pw: 'App-Passwort von Google', ph: '16 Buchstaben',
    schritte: ['Klicke auf <b>«App-Passwort bei Google holen»</b> und melde dich an.', 'Falls Google es verlangt: zuerst die <b>Bestätigung in zwei Schritten</b> einschalten.', 'Gib als Namen <code>Lumen</code> ein und klicke auf <b>Erstellen</b>.', 'Kopiere das Passwort mit 16 Buchstaben, komm hierher zurück und füge es unten ein.'],
    knopf: ['App-Passwort bei Google holen', 'https://myaccount.google.com/apppasswords'] },
  bluewin: { name: 'Bluewin', klein: '@bluewin.ch', domain: 'bluewin.ch', pw: 'Passwort', ph: 'dein Bluewin-Passwort',
    schritte: ['Gib unten deine Bluewin-Adresse und dein normales Passwort ein.', 'Klicke auf <b>Verbinden</b>.'] },
  gmx: { name: 'GMX', klein: '@gmx.ch, @gmx.net', domain: 'gmx.ch', pw: 'Passwort', ph: 'dein GMX-Passwort',
    schritte: ['Bei GMX einmal den Abruf erlauben: anmelden → <b>E-Mail</b> → <b>Einstellungen</b> → <b>POP3 &amp; IMAP Abruf</b> → «erlauben» ankreuzen und speichern.', 'Dann unten Adresse und GMX-Passwort eingeben und auf <b>Verbinden</b> klicken.'],
    knopf: ['GMX öffnen', 'https://www.gmx.ch/'] },
  yahoo: { name: 'Yahoo', klein: '@yahoo.com', domain: 'yahoo.com', pw: 'App-Passwort von Yahoo', ph: '16 Buchstaben',
    schritte: ['Klicke auf <b>«App-Passwort bei Yahoo holen»</b> und melde dich an.', 'Unter <b>App-Passwort generieren</b> den Namen <code>Lumen</code> eingeben.', 'Passwort kopieren, hierher zurückkommen und unten einfügen.'],
    knopf: ['App-Passwort bei Yahoo holen', 'https://login.yahoo.com/account/security'] },
  outlook: { name: 'Outlook / Hotmail', klein: 'zurzeit nicht möglich', aus: true },
  andere: { name: 'Anderer Anbieter', klein: 'Server selbst eingeben', pw: 'Passwort', ph: '', andere: true,
    schritte: ['Gib Adresse und Passwort ein. Die Serverangaben findest du auf der Hilfeseite deines Anbieters (Stichwort «IMAP»).', 'Eingang ist meist Port <code>993</code>, Ausgang <code>587</code> oder <code>465</code>.'] }
};
async function lesen(m, el) {
  cur = m; m.seen = true; offenKonto = null;
  document.body.classList.add('lesend');
  document.querySelectorAll('.m.an').forEach(x => x.classList.remove('an')); el.classList.add('an'); el.classList.remove('ug');
  const box = $('lesen'); box.innerHTML = '<div class="leer">Öffne und prüfe die Mail …</div>';
  const r = await M('lesen', { konto: m.konto, ordner: m.ordner, uid: m.uid });
  if (cur !== m) return;
  box.innerHTML = '';
  if (!r || !r.ok) { box.innerHTML = `<div class="leer">${esc((r && r.error) || 'Fehler beim Laden.')}</div>`; return; }
  if (r.gesperrt) { box.innerHTML = '<div class="leer">Diese Mail enthält unangemessene Inhalte und wird nicht angezeigt.</div>'; return; }
  const name = String(r.from || '').replace(/<.*>/, '').replace(/"/g, '').trim() || r.fromAddr;
  const k = kontoVon(m.konto);
  // Allen antworten: Absender und alle übrigen Empfänger, ohne die eigenen Adressen und ohne Doppelte
  const eigen = new Set(konten.flatMap(x => [x.user, ...(x.aliase || [])]).map(x => String(x).toLowerCase())), vonMir = eigen.has(String(r.fromAddr || '').toLowerCase());
  const einmal = (l, ohne) => { const da = new Set(ohne); return (l || []).filter(x => x.a && !eigen.has(x.a.toLowerCase()) && !da.has(x.a.toLowerCase()) && da.add(x.a.toLowerCase())); };
  const antwort = vonMir ? einmal(r.anListe, []) : (r.antwortAn && r.antwortAn.length ? r.antwortAn : [{ n: '', a: r.fromAddr || m.adresse }]);
  const weitere = einmal([...(vonMir ? [] : r.anListe || []), ...(r.ccListe || [])], antwort.map(x => x.a.toLowerCase())), alle = weitere.length > 0;
  const namen = l => (l || []).map(x => x.n || x.a).join('; '), an = namen(r.anListe), kopie = namen(r.ccListe);
  box.innerHTML = `<h2>${esc(r.subject || '(ohne Betreff)')}</h2>
    <div class="kopf"><div class="av" style="background:${farbe(name)}">${esc(kuerzel(name))}</div><div><b>${esc(name)}</b>${r.fromAddr && r.fromAddr !== name ? ` <span class="small" style="color:var(--mut)">&lt;${esc(r.fromAddr)}&gt;</span>` : ''}<small>${konten.length > 1 ? `<span class="chip" style="--kf:${esc(kFarbe(k))}">${esc(k.titel || r.kontoUser)}<span class="fach">${esc(fachName(sel.konto === 'alle' ? 'INBOX' : sel.fach))}</span></span> ` : ''}${esc(new Date(r.date).toLocaleString((window.LUMEN_LOCALE || 'de-CH'), { dateStyle: 'medium', timeStyle: 'short' }))}</small>${an && (kopie || (r.anListe || []).length > 1) ? `<small>An: <span translate="no">${esc(an)}</span></small>` : ''}${kopie ? `<small>Kopie: <span translate="no">${esc(kopie)}</span></small>` : ''}</div></div>
    <div class="akt">${sel.fach === 'drafts' ? '<button id="rWeiter">✎ Weiter schreiben</button>' : ''}<button id="rAnt">↩ Antworten</button>${alle ? '<button id="rAlle">↩ Allen antworten</button>' : ''}<button id="rWei">↪ Weiterleiten</button><button id="rDel">🗑 Löschen</button></div>
    <div class="pruef${r.hidden ? ' aus' : ''}">${r.hidden ? `Beim Öffnen geprüft: ${r.hidden} Bild${r.hidden > 1 ? 'er' : ''} ausgeblendet` : r.shown ? `✓ Beim Öffnen geprüft: ${r.shown} Bild${r.shown > 1 ? 'er' : ''} unbedenklich` : '✓ Beim Öffnen geprüft'}</div>`;
  const zitat = (r.text || '').split('\n').map(l => '> ' + l).join('\n');
  const anAlias = (k.aliase || []).find(a => String(m.an || '').toLowerCase() === a);
  if (r.anhaenge && r.anhaenge.length) box.append(anhaengeZeigen(r.anhaenge, m));
  const antworten = allen => compose({ konto: m.konto, von: anAlias, to: adrText(antwort), cc: allen ? adrText(weitere) : '', subject: /^(re|aw):/i.test(r.subject) ? r.subject : 'Re: ' + r.subject, text: '\n\n' + zitat, inReplyTo: r.messageId, references: [...(r.references || []), r.messageId].filter(Boolean) });
  $('rAnt').onclick = () => antworten(false); if ($('rAlle')) $('rAlle').onclick = () => antworten(true);
  const nur = (r.anhaenge || []).map(x => x.i);
  $('rWei').onclick = () => compose({ konto: m.konto, to: '', subject: /^(fwd|wg):/i.test(r.subject) ? r.subject : 'Wg: ' + r.subject, text: `\n\n---------- Weitergeleitete Mail ----------\nVon: ${r.from}\nDatum: ${new Date(r.date).toLocaleString((window.LUMEN_LOCALE || 'de-CH'))}\nBetreff: ${r.subject}\n\n${r.text || ''}`, anhVon: nur.length ? { konto: m.konto, ordner: m.ordner, uid: m.uid, nur } : null });
  if ($('rWeiter')) $('rWeiter').onclick = () => compose({ konto: m.konto, von: (String(r.fromAddr || '').toLowerCase()), to: adrText(r.anListe) || r.toAddr || '', cc: adrText(r.ccListe), bcc: adrText(r.bccListe), subject: r.subject || '', text: r.text || '', anhVon: nur.length ? { konto: m.konto, ordner: m.ordner, uid: m.uid, nur, entwurf: true } : null, entwurf: { ordner: m.ordner, uid: m.uid } });
  $('rDel').onclick = async () => { $('rDel').disabled = true; const x = await M('loeschen', { konto: m.konto, ordner: m.ordner, uid: m.uid }); if (x && x.ok) { list = list.filter(y => y !== m); cur = null; zeigeListe(); box.innerHTML = '<div class="leer">In den Papierkorb gelegt.</div>'; } else { $('rDel').disabled = false; alert((x && x.error) || 'Löschen ging nicht.'); } };
  if (r.html) {
    const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-same-origin');
    f.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"><style>body{font:14.5px/1.55 -apple-system,Helvetica,sans-serif;color:#26304f;margin:14px;word-wrap:break-word}img{max-width:100%;height:auto}a{color:#a8781f;cursor:pointer}</style></head><body>${r.html}</body></html>`;
    f.onload = () => { try { f.style.height = (f.contentDocument.documentElement.scrollHeight + 20) + 'px'; f.contentDocument.addEventListener('click', ev => { const a = ev.target.closest && ev.target.closest('a[href]'); if (!a) return; ev.preventDefault(); linkOeffnen(a.getAttribute('href'), m); }); } catch {} };
    box.append(f);
  } else { const d = document.createElement('div'); d.className = 'text'; const p = document.createElement('pre'); p.className = 'tx'; textMitLinks(p, r.text || '', m); d.append(p); box.append(d); }
  if (r.links && r.links.length) {
    const l = document.createElement('details'); l.className = 'links'; const s = document.createElement('summary'); s.className = 'small'; s.textContent = `Links in dieser Mail (${r.links.length}), öffnen im gefilterten Browser`; l.append(s);
    for (const x of r.links) { const b = document.createElement('button'); b.textContent = `${x.text} (${x.host})`; b.onclick = () => window.lumen.ui('openLink', x.url); l.append(b); }
    box.append(l);
  }
}
// { n: Name, a: Adresse }[] → «"Keller, Anna" <anna@…>, …»
const adrText = l => (l || []).map(x => x.n && x.n !== x.a ? `"${x.n.replace(/["\\\r\n]/g, '')}" <${x.a}>` : x.a).join(', ');
const groesse = n => n >= 1e6 ? (n / 1048576).toLocaleString(window.LUMEN_LOCALE || 'de-CH', { maximumFractionDigits: 1 }) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
// Anhänge der geöffneten Mail: Bilder prüft Lumen, bevor man sie öffnen kann; Programme bleiben gesperrt
function anhaengeZeigen(l, m) {
  const kasten = document.createElement('div'); kasten.className = 'anh'; kasten.setAttribute('role', 'group'); kasten.setAttribute('aria-label', 'Anhänge');
  const wo = { konto: m.konto, ordner: m.ordner, uid: m.uid };
  for (const x of l) {
    const z = document.createElement('div'), n = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small');
    z.className = 'z'; n.className = 'n'; b.textContent = x.name; b.setAttribute('translate', 'no'); s.textContent = groesse(x.size); n.append(b, s); z.append(n); kasten.append(z);
    const T = t => window.t ? window.t(t) : t, unten = t => { s.textContent = t ? groesse(x.size) + ' · ' + T(t) : groesse(x.size); };
    const zu = grund => { z.querySelectorAll('button').forEach(y => y.remove()); const g = document.createElement('span'); g.className = 'zu'; g.textContent = 'Gesperrt'; z.append(g); s.textContent = grund || ''; };
    const knopf = (t, fn) => { const y = document.createElement('button'); y.type = 'button'; y.textContent = t; y.setAttribute('aria-label', T(t) + ': ' + x.name); y.onclick = async () => { y.disabled = true; try { await fn(); } finally { y.disabled = false; } }; z.append(y); };
    if (x.art === 'programm') { zu('Programme öffnet Lumen nicht aus Mails.'); continue; }
    const tun = cmd => async () => {
      unten('Wird geprüft …'); const r = await M(cmd, { ...wo, i: x.i });
      if (!r || !r.ok) { if (r && r.abgebrochen) return unten(''); return zu((r && r.error) || 'Prüfung fehlgeschlagen.'); }
      if (cmd === 'anhangZeigen') { unten('geprüft'); bildGross(r.url, x.name); } else if (cmd === 'anhangSichern') unten('Liegt in deinen Downloads');
    };
    const knoepfe = () => {
      if (x.art === 'seite') knopf('Öffnen', tun('anhangOeffnen'));
      if (x.art === 'bild' && !/\.(hei[cf]|tiff?)$/i.test(x.name)) knopf('Öffnen', tun('anhangZeigen'));
      knopf('Speichern', tun('anhangSichern'));
    };
    if (x.art === 'bild') { unten('Wird geprüft …'); M('anhangPruefen', { ...wo, i: x.i }).then(r => { if (r && r.ok) { unten('geprüft'); knoepfe(); } else zu(r && r.error); }); } else knoepfe();
  }
  return kasten;
}
function bildGross(url, name) {
  const h = document.createElement('div'); h.className = 'bildgross'; h.setAttribute('role', 'dialog'); h.setAttribute('aria-modal', 'true');
  const b = document.createElement('img'); b.src = url; b.alt = name; const z = document.createElement('button'); z.textContent = 'Schliessen';
  const weg = () => { h.remove(); document.removeEventListener('keydown', esc2); }, esc2 = e => { if (e.key === 'Escape') weg(); };
  z.onclick = weg; h.onclick = e => { if (e.target === h) weg(); }; document.addEventListener('keydown', esc2);
  h.append(b, z); document.body.append(h); z.focus();
}
// Links in der Mail anklicken (21.12.): Webadressen öffnen im gefilterten Lumen-Browser, mailto: öffnet eine neue Mail
function linkOeffnen(href, m) {
  const u = String(href || '').trim();
  if (/^https?:\/\//i.test(u)) return window.lumen.ui('openLink', u);
  if (/^mailto:/i.test(u)) {
    let an = u.slice(7), betreff = '', text = '';
    const q = an.indexOf('?'); if (q >= 0) { const p = new URLSearchParams(an.slice(q + 1)); betreff = p.get('subject') || ''; text = p.get('body') || ''; an = an.slice(0, q); }
    try { an = decodeURIComponent(an); } catch {}
    return compose({ konto: m && m.konto, to: an, subject: betreff, text });
  }
}
function textMitLinks(el, text, m) {
  let i = 0;
  for (const x of text.matchAll(/https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g)) {
    el.append(text.slice(i, x.index));
    const a = document.createElement('a'); a.href = x[0]; a.textContent = x[0]; a.style.cursor = 'pointer';
    a.onclick = ev => { ev.preventDefault(); linkOeffnen(x[0], m); }; el.append(a); i = x.index + x[0].length;
  }
  el.append(text.slice(i));
}
// Konto verwalten: Name in der Liste ändern oder von Lumen trennen
function kontoVerwalten(id) {
  const k = kontoVon(id); offenKonto = id; cur = null;
  document.body.classList.add('lesend');
  $('lesen').innerHTML = `<div class="kontoKarte card"><h2 class="sh" style="display:flex;align-items:center;gap:10px">${abzeichen(k, 30)} ${esc(k.titel)}</h2><p class="small">${esc(k.user)}</p>
    <label>Name in der Liste</label><input id="kTitel" type="text" value="${esc(k.titel)}"><div style="margin-top:10px;display:flex;gap:8px"><button id="kSave">Speichern</button><button class="sec" id="kNeu">Passwort neu eingeben</button></div>
    <hr style="border:0;border-top:1px solid var(--bd);margin:18px 0"><b>Farbe und Symbol</b>
    <p class="small" style="margin:4px 0 2px">So erkennst du dieses Konto überall in Mail: links, in der Liste und beim Schreiben.</p>
    <div class="farben" id="kFarben">${KFARBEN.map(f => `<button data-f="${f}" style="background:${f}" title="${f}" class="${f === k.farbe ? 'an' : ''}"></button>`).join('')}</div>
    <div class="symw" id="kSym">${Object.keys(SYMBOLE).map(x => `<button data-s="${x}" class="${x === (k.sym || 'buchstaben') ? 'an' : ''}">${SYMBOLE[x] ? svg(SYMBOLE[x], 15) : '<b>' + esc((k.titel || '?')[0].toUpperCase()) + '</b>'}${esc(SYM_NAMEN[x])}</button>`).join('')}</div>
    <div class="small" style="margin-top:8px">Vorschau</div><div class="vorsch" id="kVorsch"></div>
    <hr style="border:0;border-top:1px solid var(--bd);margin:18px 0"><b>Weitere Adressen dieses Kontos</b>
    <p class="small" style="margin:4px 0 8px">Zum Beispiel weitere iCloud-Adressen (Aliase) vom gleichen Apple-Konto. Sie brauchen kein eigenes Passwort. Du kannst damit schreiben und siehst links ihre Mails.</p>
    <div id="kAliase">${(k.aliase || []).map(a => `<div style="display:flex;align-items:center;gap:8px;margin:4px 0"><span style="flex:1">${esc(a)}</span><button class="sec" data-weg="${esc(a)}">Entfernen</button></div>`).join('')}</div>
    <div style="display:flex;gap:8px;margin-top:6px"><input id="kAlias" type="text" placeholder="weitere@icloud.com" autocomplete="off" spellcheck="false"><button id="kAliasAdd">Hinzufügen</button></div><div class="err" id="kErr"></div>
    <hr style="border:0;border-top:1px solid var(--bd);margin:18px 0"><p class="small">Trennen entfernt die Adresse nur aus Lumen. Deine Mails bleiben beim Anbieter, nichts wird gelöscht.</p><button class="sec" id="kWeg">Konto von Lumen trennen</button></div>`;
  const wahl = { farbe: k.farbe, sym: k.sym || 'buchstaben' };
  const vorsch = () => { const kk = { ...k, ...wahl, titel: $('kTitel').value.trim() || k.titel };
    $('kVorsch').innerHTML = `<div class="kgrp" style="--kf:${esc(kk.farbe)}"><div class="kkopf">${abzeichen(kk)}<span class="kn2"><b>${esc(kk.titel)}</b><small>${esc(kk.user)}</small></span></div><div class="k sub an">${svg(FAECHER[0][2], 15)}<span class="tx">Posteingang</span></div></div>`
      + `<div class="m mk" style="--kf:${esc(kk.farbe)}"><div class="av" style="background:#5b7f86">AB</div><div class="mi"><div class="r1"><b>Anna Beispiel</b><span>09:12</span></div><div class="su">Treffen am Sonntag</div><div class="pv"><span class="chip">${esc(kk.titel)}</span>Bis dann, liebe Grüsse</div></div></div>`; };
  vorsch(); $('kTitel').oninput = vorsch;
  for (const b of document.querySelectorAll('#kFarben button')) b.onclick = async () => { wahl.farbe = b.dataset.f; document.querySelectorAll('#kFarben button').forEach(x => x.classList.toggle('an', x === b)); vorsch(); await M('aussehen', { id, ...wahl }); konten = (await M('konten')) || konten; kontenZeigen(); };
  for (const b of document.querySelectorAll('#kSym button')) b.onclick = async () => { wahl.sym = b.dataset.s; document.querySelectorAll('#kSym button').forEach(x => x.classList.toggle('an', x === b)); vorsch(); await M('aussehen', { id, ...wahl }); konten = (await M('konten')) || konten; kontenZeigen(); };
  $('kAliasAdd').onclick = async () => { const r = await M('alias', { id, adresse: $('kAlias').value }); if (r && r.ok) { konten = (await M('konten')) || konten; kontenZeigen(); kontoVerwalten(id); } else $('kErr').textContent = (r && r.error) || 'Ging nicht.'; };
  for (const b of document.querySelectorAll('[data-weg]')) b.onclick = async () => { await M('alias', { id, adresse: b.dataset.weg, weg: true }); if (aliasF === b.dataset.weg) aliasF = ''; konten = (await M('konten')) || konten; kontenZeigen(); kontoVerwalten(id); };
  $('kSave').onclick = async () => { await M('umbenennen', { id, titel: $('kTitel').value }); start(); };
  $('kNeu').onclick = () => setupZeigen(k.user, true);
  $('kWeg').onclick = async () => { if (!confirm(`${k.user} von Lumen trennen?`)) return; await M('abmelden', { id }); $('lesen').innerHTML = '<div class="leer">Konto getrennt.</div>'; start(); };
}
function compose(o) {
  reply = o || {}; $('compose').classList.add('show'); $('cErr').textContent = '';
  $('cTitle').textContent = o && o.entwurf ? 'Entwurf' : o && o.inReplyTo ? 'Antworten' : o && /^Wg:/.test(o.subject || '') ? 'Weiterleiten' : 'Neue Mail';
  const opt = []; for (const k of konten) for (const a of [k.user, ...(k.aliase || [])]) opt.push([k.id + '|' + a, k.name ? `${k.name} <${a}>` : a]);
  $('cVon').innerHTML = opt.map(([v, t]) => `<option value="${esc(v)}">Von: ${esc(t)}</option>`).join('');
  const kid = reply.konto || (sel.konto !== 'alle' ? sel.konto : (konten[0] || {}).id), kk = kontoVon(kid);
  const wahl = reply.von || aliasF || kk.user; $('cVon').value = kid + '|' + wahl; if (!$('cVon').value && opt[0]) $('cVon').value = opt[0][0];
  $('cVonZ').classList.toggle('hidden', opt.length < 2 && konten.length < 2); vonFarbe();
  $('cTo').value = reply.to || ''; $('cSub').value = reply.subject || ''; $('cCc').value = reply.cc || ''; $('cBcc').value = reply.bcc || ''; kopieZeigen(!!(reply.cc || reply.bcc));
  dateien = []; holtDateien = null; dateienZeigen(); if (!reply.anhVon) M('anhangWeg', { alle: true }); $('cVerg').classList.add('hidden'); if (reply.anhVon) dateienHolen(reply, reply.anhVon);
  $('cText').value = reply.text || '';
  (reply.to ? $('cText') : $('cTo')).focus();
  if (reply.to) $('cText').setSelectionRange(0, 0);
}
// Absender-Konto beim Schreiben deutlich: Farbe und Abzeichen des gewählten Kontos
function vonFarbe() { const k = kontoVon(($('cVon').value || '').split('|')[0]); $('cVonZ').style.setProperty('--kf', kFarbe(k)); $('cVonB').innerHTML = k.id ? abzeichen(k, 24) : ''; }
$('cVon').onchange = vonFarbe;
$('cCancel').onclick = () => { $('compose').classList.remove('show'); M('anhangWeg', { alle: true }); };
function kopieZeigen(an) { $('cKopie').classList.toggle('hidden', !an); $('cKopien').classList.toggle('hidden', an); }
$('cKopien').onclick = () => { kopieZeigen(true); $('cCc').focus(); };
// Dateien zum Senden: { id, name, size }
let dateien = [], holtDateien = null;
const dateienSumme = () => dateien.reduce((n, x) => n + x.size, 0);
function dateienZeigen() {
  const box = $('cAnh'); box.textContent = '';
  for (const x of dateien) {
    const z = document.createElement('div'), n = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'), w = document.createElement('button');
    z.className = 'z'; n.className = 'n'; b.textContent = x.name; b.setAttribute('translate', 'no'); s.textContent = groesse(x.size); n.append(b, s);
    w.type = 'button'; w.textContent = 'Entfernen'; w.onclick = () => { M('anhangWeg', { id: x.id }); dateien = dateien.filter(y => y !== x); dateienZeigen(); }; z.append(n, w); box.append(z);
  }
}
function dateienHolen(fuer, von) { // Anhänge der weitergeleiteten Mail oder des Entwurfs; Senden wartet darauf
  $('cErr').textContent = 'Hole Anhänge …';
  holtDateien = M('anhangWeg', { alle: true }).then(() => M('anhaengeVon', von)).then(r => {
    if (reply !== fuer) return; holtDateien = null;
    if (!r || !r.ok) { $('cErr').textContent = (r && r.error) || 'Die Anhänge konnten nicht geholt werden.'; return false; }
    dateien = [...dateien, ...r.liste]; dateienZeigen(); $('cErr').textContent = r.weg ? 'Gesperrte Anhänge gehen nicht mit.' : ''; return true;
  });
}
async function dateiAnhaengen() {
  $('cVerg').classList.add('hidden'); const r = await M('dateiWaehlen', { schon: dateienSumme() }); if (!r) return;
  $('cErr').textContent = r.ok ? '' : r.error || ''; if (r.ok) { dateien = [...dateien, ...r.liste]; dateienZeigen(); }
}
$('cDatei').onclick = $('cVergA').onclick = dateiAnhaengen;
// «Im Anhang …» geschrieben, aber nichts angehängt? Nur der eigene Text zählt, nicht das Zitat. Vier Sprachen, ganze Wörter.
const VON_ANHANG = /(?<![\p{L}])(?:im anhang|als anhang|anhänge|angehängt\p{L}*|anbei|in der beilage|beiliegend\p{L}*|beigelegt\p{L}*|attached|attachments?|enclosed|ci-joints?|ci-jointes?|pièces? jointes?|en annexe|in allegato|allegat[oaie]|allego)(?![\p{L}])/iu;
function anhangVergessen() {
  const eigen = $('cText').value.split(/\n-{6,}[^\n]*-{6,}\n/)[0].split('\n').filter(z => !/^\s*>/.test(z)).join('\n');
  return !dateien.length && VON_ANHANG.test(eigen);
}
const felder = () => { const [vk, va] = $('cVon').value.split('|'); return { konto: vk, von: va, to: $('cTo').value, cc: $('cCc').value, bcc: $('cBcc').value, subject: $('cSub').value, text: $('cText').value, anhaenge: dateien.map(x => x.id) }; };
$('cEntwurf').onclick = async () => {
  if (holtDateien && await holtDateien === false) return; $('cErr').textContent = 'Sichere …';
  const r = await M('entwurf', { ...felder(), alt: reply.entwurf || null });
  if (r && r.ok) { $('compose').classList.remove('show'); if (sel.fach === 'drafts') laden(); } else $('cErr').textContent = (r && r.error) || 'Sichern ging nicht.';
};
$('cSend').onclick = () => senden(false);
$('cVergS').onclick = () => senden(true);
async function senden(trotzdem) {
  if (holtDateien && await holtDateien === false) return;
  if (!$('cTo').value.trim() && !$('cCc').value.trim() && !$('cBcc').value.trim()) { $('cErr').textContent = 'Bitte gib eine Adresse ein.'; $('cTo').focus(); return; }
  if (!trotzdem && anhangVergessen()) { $('cVerg').classList.remove('hidden'); $('cVerg').scrollIntoView({ block: 'nearest' }); return; }
  $('cVerg').classList.add('hidden'); $('cErr').textContent = 'Sende …'; $('cSend').disabled = true;
  const r = await M('senden', { ...felder(), inReplyTo: reply.inReplyTo, references: reply.references, entwurf: reply.entwurf || null });
  $('cSend').disabled = false;
  if (r && r.ok) { $('compose').classList.remove('show'); M('anhangWeg', { alle: true }); } else $('cErr').textContent = (r && r.error) || 'Senden fehlgeschlagen.';
}
$('reload').onclick = () => laden();
$('zurListe').onclick = () => document.body.classList.remove('lesend');
$('such').oninput = () => { such = $('such').value.trim(); zeigeListe(); };
for (const b of document.querySelectorAll('#tabs button')) b.onclick = () => { filter = b.dataset.v; tabsZeigen(); kontenZeigen(); zeigeListe(); };
setInterval(() => { if (!document.hidden && !document.body.classList.contains('einrichten')) laden(true); }, 2 * 60000);
let gewaehlt = null;
function zeigeAnbieter() {
  $('schritt1').classList.remove('hidden'); $('schritt2').classList.add('hidden');
  const box = $('anbieter'); box.innerHTML = '';
  for (const [id, a] of Object.entries(ANBIETER)) {
    const b = document.createElement('button'); if (a.aus) b.className = 'aus';
    b.innerHTML = '<span></span><small></small>'; b.firstChild.textContent = a.name; b.lastChild.textContent = a.klein;
    b.onclick = () => a.aus ? alleinHinweis() : waehle(id); box.append(b);
  }
}
function alleinHinweis() { if (document.getElementById('olHinweis')) return; $('anbieter').insertAdjacentHTML('afterend', '<p id="olHinweis" class="hinweis" style="margin-top:12px">Microsoft (Outlook, Hotmail, Live) lässt fremde Mail-Programme nur noch mit einer eigenen Microsoft-Anmeldung zu. Das kann Lumen noch nicht. Öffne Outlook so lange im Browser: <b>outlook.live.com</b>.</p>'); }
function waehle(id, adresse) {
  gewaehlt = id; const a = ANBIETER[id]; try { localStorage.setItem('mailAnbieter', id); } catch {}
  $('schritt1').classList.add('hidden'); $('schritt2').classList.remove('hidden');
  $('aTitel').textContent = a.name + ' verbinden';
  $('aSchritte').innerHTML = a.schritte.map(x => '<li>' + x + '</li>').join('');
  $('aKnopf').innerHTML = '';
  if (a.knopf) { const b = document.createElement('button'); b.className = 'kn'; b.textContent = a.knopf[0] + ' ↗'; b.onclick = () => { merke(); window.lumen.ui('openLink', a.knopf[1]); }; $('aKnopf').append(b); }
  if (a.hinweis) $('aKnopf').insertAdjacentHTML('beforeend', '<p class="hinweis">' + a.hinweis + '</p>');
  $('sPassL').textContent = a.pw; $('sPass').placeholder = a.ph || '';
  $('sUser').placeholder = a.domain ? 'name@' + a.domain : 'name@anbieter.ch';
  $('sUser').value = ''; $('sName').value = '';
  if (adresse) $('sUser').value = adresse; else { try { const m = JSON.parse(localStorage.getItem('mailMerk') || '{}'); if (m.user) $('sUser').value = m.user; if (m.name) $('sName').value = m.name; } catch {} }
  if (!$('sName').value && konten[0] && konten[0].name) $('sName').value = konten[0].name;
  $('sMore').classList.toggle('hidden', !a.andere); $('sMore').open = !!a.andere;
  const gleich = a.domain ? konten.filter(k => ANBIETER[id] && new RegExp(id === 'icloud' ? '@(icloud|me|mac)\\.com$' : '@' + a.domain.replace('.', '\\.') + '$', 'i').test(k.user)) : [];
  $('sAlias').innerHTML = gleich.length && !adresse ? `<div class="hinweis"><b>Schon verbunden: ${gleich.map(k => esc(k.user)).join(', ')}.</b> Ist die neue Adresse eine weitere Adresse vom <b>gleichen</b> Konto (z. B. ein iCloud-Alias)? Dann brauchst du <b>kein Passwort</b>, gib sie nur hier ein:
    <div style="display:flex;gap:8px;margin-top:8px"><input id="sAliasAdr" type="text" placeholder="weitere@${esc(a.domain)}" autocomplete="off" spellcheck="false"><button id="sAliasBtn">Hinzufügen</button></div><div class="err" id="sAliasErr"></div>
    <span class="small">Ist es ein anderes Konto mit eigenem Passwort, folge den Schritten unten.</span></div>` : '';
  if ($('sAliasBtn')) $('sAliasBtn').onclick = async () => { const r = await M('alias', { id: gleich[0].id, adresse: $('sAliasAdr').value }); if (r && r.ok) { try { localStorage.removeItem('mailMerk'); } catch {} sel = { konto: gleich[0].id, fach: 'INBOX' }; aliasF = ''; start(); } else $('sAliasErr').textContent = (r && r.error) || 'Ging nicht.'; };
  $('sErr').textContent = '';
}
const merke = () => { try { localStorage.setItem('mailMerk', JSON.stringify({ user: $('sUser').value, name: $('sName').value, mehr: !!konten.length })); } catch {} };
$('sZur').onclick = zeigeAnbieter;
$('sAbbruch').onclick = () => { try { localStorage.removeItem('mailMerk'); } catch {} start(); };
$('sUser').oninput = merke; $('sName').oninput = merke;
function setupZeigen(user, weitere) {
  document.body.classList.add('einrichten'); document.body.classList.remove('lesend'); $('setup').classList.remove('hidden');
  for (const id of ['konten', 'listeBox', 'lesen']) $(id).classList.add('hidden');
  $('sAbbruch').classList.toggle('hidden', !weitere); $('sTitel').textContent = weitere ? 'Weitere Adresse hinzufügen' : 'Mail einrichten';
  let id = null; try { id = user ? null : localStorage.getItem('mailMerk') && localStorage.getItem('mailAnbieter'); } catch {}
  const d = String(user || '').split('@')[1] || '';
  if (/^(icloud|me|mac)\.com$/i.test(d)) id = 'icloud'; else if (/^(gmail|googlemail)\.com$/i.test(d)) id = 'gmail'; else if (/^bluewin\.ch$/i.test(d)) id = 'bluewin'; else if (/^gmx\./i.test(d)) id = 'gmx'; else if (user) id = 'andere';
  if (id && ANBIETER[id] && !ANBIETER[id].aus) waehle(id, user); else zeigeAnbieter();
}
$('sSave').onclick = async () => {
  const user = $('sUser').value.trim(), pass = $('sPass').value.trim();
  if (!user.includes('@')) { $('sErr').textContent = 'Bitte die ganze E-Mail-Adresse eingeben.'; return; }
  if (!pass) { $('sErr').textContent = 'Bitte das ' + $('sPassL').textContent + ' einfügen.'; return; }
  let srv = { imapHost: $('sImap').value, imapPort: $('sImapP').value, smtpHost: $('sSmtp').value, smtpPort: $('sSmtpP').value };
  if (!ANBIETER[gewaehlt] || !ANBIETER[gewaehlt].andere) {
    const p = await M('preset', { user }) || await M('preset', { user: 'x@' + ANBIETER[gewaehlt].domain });
    srv = { imapHost: p.imapHost, imapPort: p.imapPort, smtpHost: p.smtpHost, smtpPort: p.smtpPort };
  } else if (!srv.imapHost || !srv.smtpHost) { $('sErr').textContent = 'Bitte die Server für Eingang und Ausgang eintragen.'; return; }
  $('sErr').textContent = 'Verbinde … (kann bis zu einer halben Minute dauern)'; $('sSave').disabled = true;
  const r = await M('setKonto', { name: $('sName').value, user, pass, ...srv });
  $('sSave').disabled = false;
  if (r && r.ok) { $('sPass').value = ''; $('sErr').textContent = ''; try { localStorage.removeItem('mailMerk'); } catch {} sel = { konto: 'alle', fach: 'INBOX' }; start(); } else $('sErr').textContent = (r && r.error) || 'Verbindung fehlgeschlagen.';
};
// War die Einrichtung angefangen (z. B. um das App-Passwort zu holen), geht es dort weiter
(async () => { let m = null; try { m = JSON.parse(localStorage.getItem('mailMerk') || 'null'); } catch {} konten = (await M('konten')) || []; if (m && m.user !== undefined && (m.mehr || !konten.length)) setupZeigen('', !!konten.length); else await start(); window.lumenZiel(zeigeFund); })();
// Treffer aus «Alles finden»: id = konto|uid|ordner
function zeigeFund(id) {
  const [konto, uid, ...o] = id.split('|'), ordner = o.join('|'); if (!konten.some(k => k.id === konto) || !+uid) return;
  const i = list.findIndex(m => m.konto === konto && String(m.uid) === uid && m.ordner === ordner), el = i >= 0 && document.querySelector(`.m[data-i="${i}"]`);
  if (el) el.scrollIntoView({ block: 'nearest' });
  lesen(i >= 0 ? list[i] : { konto, uid: +uid, ordner }, el || document.createElement('div'));
}
