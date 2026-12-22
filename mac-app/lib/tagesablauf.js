// «Mein Tagesablauf» (22.12.): ein Schalter für Morgen, Arbeit, Abend und Ruhetag.
// Reine Regeln ohne require und ohne URL-Klasse: am iPhone läuft dieselbe Datei in JavaScriptCore (Tagesablauf.swift).
// Ruhe ist nicht Schutz: Was hier ruht, öffnet die Person jederzeit selbst, ohne Passwort. Schutz, Notfall und Anlaufstellen bleiben unberührt.
// Gespeichert im Tagebuch (verschlüsselt, Abgleich): { cfg: {…, _t}, heute: { tag, haken, offen, bis, gewohnt, _t } }
const TEILE = ['morgen', 'arbeit', 'abend', 'ruhetag'];
const ARTEN = ['ablenkung', 'shopping', 'mail', 'chat'];
const VORGABE = {
  an: false, ansicht: 'karte',
  morgen: { an: true, von: '06:00', bis: '09:00', ruht: [] },
  arbeit: { an: true, von: '09:00', bis: '17:00', tage: [1, 2, 3, 4, 5], ruht: ['ablenkung', 'shopping'] },
  abend: { an: true, von: '21:00', bis: '06:00', ruht: ['ablenkung', 'shopping', 'mail'] },
  ruhetag: { an: true, tag: 0, ruht: ['shopping', 'mail', 'chat'] }
};
const SHOPPING = ['amazon.de', 'amazon.com', 'amazon.fr', 'amazon.it', 'amazon.co.uk', 'galaxus.ch', 'galaxus.de', 'digitec.ch', 'zalando.ch', 'zalando.de', 'aliexpress.com', 'temu.com', 'shein.com', 'wish.com', 'ricardo.ch', 'tutti.ch',
  'ebay.de', 'ebay.ch', 'ebay.com', 'anibis.ch', 'brack.ch', 'microspot.ch', 'interdiscount.ch', 'mediamarkt.ch', 'mediamarkt.de', 'manor.ch', 'aboutyou.ch', 'hm.com', 'ikea.com', 'otto.de', 'etsy.com', 'kleinanzeigen.de', 'vinted.de', 'vinted.fr'];
const MAIL = ['mail.google.com', 'outlook.live.com', 'outlook.office.com', 'outlook.office365.com', 'mail.yahoo.com', 'mail.proton.me', 'webmail.bluewin.ch', 'webmail.gmx.net', 'navigator.gmx.net', 'navigator.web.de', 'app.tuta.com'];
const CHAT = ['web.whatsapp.com', 'web.telegram.org', 'web.threema.ch', 'web.threema.com', 'messenger.com', 'discord.com', 'web.snapchat.com'];
const SEITEN = { mail: 'mail', whatsapp: 'chat', telegram: 'chat', threema: 'chat', nachrichten: 'ablenkung' }; // Zoom bleibt offen (Termine)

const zeit = (v, d) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : d;
const min = v => +v.slice(0, 2) * 60 + +v.slice(3, 5);
const uhr = v => v.replace(/^0/, '');
const tagKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const inListe = (host, liste) => { const h = String(host || '').toLowerCase().replace(/^www\./, ''); return (liste || []).some(d => h === d || h.endsWith('.' + d)); };
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};

function sauber(roh) {
  const r = obj(roh), out = { an: r.an === true, ansicht: r.ansicht === 'seite' ? 'seite' : 'karte' };
  for (const t of TEILE) {
    const v = VORGABE[t], x = obj(r[t]), z = { an: x.an === undefined ? v.an : x.an === true };
    if (v.von) { z.von = zeit(x.von, v.von); z.bis = zeit(x.bis, v.bis); if (z.von === z.bis) { z.von = v.von; z.bis = v.bis; } }
    if (v.tage) z.tage = Array.isArray(x.tage) ? [0, 1, 2, 3, 4, 5, 6].filter(n => x.tage.includes(n)) : v.tage.slice();
    if (t === 'ruhetag') z.tag = [0, 1, 2, 3, 4, 5, 6].includes(x.tag) ? x.tag : v.tag;
    z.ruht = Array.isArray(x.ruht) ? ARTEN.filter(a => x.ruht.includes(a)) : v.ruht.slice();
    out[t] = z;
  }
  if (typeof r._t === 'number') out._t = r._t;
  return out;
}
const lesen = roh => ({ cfg: sauber(obj(roh).cfg), heute: obj(obj(roh).heute) });

// Welcher Teil läuft gerade? Der Ruhetag gilt den ganzen Tag. Ein Teil darf über Mitternacht gehen (er gehört zum Tag, an dem er begann).
function jetzt(cfg, d = new Date()) {
  if (!cfg.an) return null;
  const m = d.getHours() * 60 + d.getMinutes(), g = new Date(d.getTime()); g.setDate(g.getDate() - 1);
  const ruhe = x => cfg.ruhetag.an && x.getDay() === cfg.ruhetag.tag;
  if (ruhe(d)) return { teil: 'ruhetag', tag: tagKey(d) };
  let best = null; // überschneiden sich zwei Teile, gilt der, der später begonnen hat
  for (const teil of ['morgen', 'arbeit', 'abend']) {
    const z = cfg[teil]; if (!z.an) continue;
    const a = min(z.von), b = min(z.bis), gilt = x => !ruhe(x) && (!z.tage || z.tage.includes(x.getDay())), seit = (m - a + 1440) % 1440;
    const heute = m >= a && (a > b || m < b) && gilt(d), gestern = a > b && m < b && gilt(g);
    if ((heute || gestern) && (!best || seit < best.seit)) best = { teil, tag: tagKey(heute ? d : g), bis: z.bis, nacht: a > b, seit };
  }
  if (best) delete best.seit;
  return best;
}
// Was heute abgehakt oder geöffnet wurde; gehört es zu einem anderen Tag, beginnt alles neu
function stand(heute, j) {
  const h = j && heute.tag === j.tag ? heute : {};
  return { haken: obj(h.haken), offen: ARTEN.filter(a => Array.isArray(h.offen) && h.offen.includes(a)), bis: typeof h.bis === 'number' ? h.bis : 0, gewohnt: obj(h.gewohnt) };
}
function ruhende(roh, d = new Date()) { // Arten, die jetzt wirklich ruhen
  const { cfg, heute } = lesen(roh), j = jetzt(cfg, d); if (!j) return [];
  const st = stand(heute, j);
  if (st.bis > d.getTime()) return [];
  return cfg[j.teil].ruht.filter(a => !st.offen.includes(a));
}
// listen: { ablenkung, immer } (immer = Kirchliches und Anlaufstellen, ruht nie)
function artVon(url, listen) {
  const m = /^https?:\/\/(?:[^/?#]*@)?([^/?#:]+)[^/?#]*([^?#]*)/i.exec(String(url || '')); if (!m) return null;
  const h = m[1].toLowerCase(), l = obj(listen);
  if (inListe(h, l.immer)) return null;
  if (inListe(h, MAIL) || (/(^|\.)icloud\.com$/.test(h) && /^\/mail(\/|$)/.test(m[2]))) return 'mail';
  if (inListe(h, CHAT)) return 'chat';
  if (inListe(h, SHOPPING)) return 'shopping';
  return h !== 'wikipedia.org' && !h.endsWith('.wikipedia.org') && inListe(h, l.ablenkung) ? 'ablenkung' : null;
}
function ruhtUrl(roh, url, listen, d) { const r = ruhende(roh, d); if (!r.length) return null; const a = artVon(url, listen); return a && r.includes(a) ? a : null; }
function ruhtSeite(roh, name, d) { const a = SEITEN[name]; return a && ruhende(roh, d).includes(a) ? a : null; }

// ---- Karte für die Startseite. Texte auf Deutsch, die Seiten übersetzen sie wie alles andere. ----
const WOCHE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const RUHT = {
  'ablenkung,shopping': 'News, soziale Netzwerke, Videos und Shopping ruhen', 'ablenkung,shopping,mail': 'Mail und Ablenkungen ruhen',
  'shopping,mail,chat': 'Mail, Chats und Shopping ruhen', 'ablenkung,shopping,mail,chat': 'Mail, Chats und Ablenkungen ruhen',
  ablenkung: 'News, soziale Netzwerke und Videos ruhen', shopping: 'Shopping ruht', mail: 'Mail ruht', chat: 'Chats ruhen',
  'ablenkung,mail': 'News, Videos und Mail ruhen', 'ablenkung,chat': 'News, Videos und Chats ruhen', 'ablenkung,mail,chat': 'News, Videos, Mail und Chats ruhen',
  'ablenkung,shopping,chat': 'Chats und Ablenkungen ruhen', 'shopping,mail': 'Mail und Shopping ruhen', 'shopping,chat': 'Chats und Shopping ruhen', 'mail,chat': 'Mail und Chats ruhen'
};
const ruheText = arten => RUHT[ARTEN.filter(a => arten.includes(a)).join(',')] || '';
// ctx: { ar, aufgaben: [{ t, q }], aufgabenTotal, abend, kurs: { titel, n, erledigt } | null, termin: '10:30' | null }
function punkte(teil, cfg, ctx) {
  const ohne = ctx.ar === 'ohne', stille = { t: 'Eine Minute Stille', s: 'Kurz durchatmen', knopf: 'Stille beginnen', ziel: 'heute', hash: '#stille', hak: true };
  if (teil === 'morgen') {
    const l = [ohne ? { k: 'gebet', ...stille } : { k: 'gebet', t: 'Morgengebet', s: 'In Ruhe beginnen', knopf: 'Morgengebet beginnen', ziel: 'gebete', hash: '#morgen', hak: true },
      { k: 'plan', t: 'Plan für heute', s: 'Drei Dinge, die zählen', knopf: 'Tag planen', ziel: 'tagebuch', ok: ctx.aufgabenTotal > 0 }];
    if (ctx.kurs) l.push({ k: 'kurs', t: ctx.kurs.titel, s: `Tag ${ctx.kurs.n}`, knopf: 'Kurs öffnen', ziel: 'programm', ok: !!ctx.kurs.erledigt });
    return l;
  }
  if (teil === 'arbeit') {
    const a = (ctx.aufgaben || []).slice(0, 3);
    if (a.length) return a.map((x, i) => ({ k: 'a' + i, t: x.t, eigen: true, s: i ? 'Danach' : 'Jetzt dran', knopf: 'Aufgaben öffnen', ziel: x.q === 'aufgaben' ? 'aufgaben' : 'tagebuch' }));
    if (ctx.aufgabenTotal > 0) return [{ k: 'fertig', t: 'Alle Aufgaben erledigt', s: 'Gut gemacht', ok: true }];
    return [{ k: 'plan', t: 'Plan für heute', s: 'Was ist heute wichtig?', knopf: 'Tag planen', ziel: 'tagebuch' }];
  }
  if (teil === 'abend') return [
    { k: 'abschluss', t: 'Tag abschliessen', s: 'Dank und Rückblick im Tagebuch', knopf: 'Tag abschliessen', ziel: 'tagebuch', ok: !!ctx.abend },
    ohne ? { k: 'abendgebet', ...stille } : { k: 'abendgebet', t: 'Abendgebet', s: 'Den Tag in Gottes Hand legen', knopf: 'Abendgebet beginnen', ziel: 'gebete', hash: '#abend', hak: true },
    { k: 'vorbereiten', t: 'Morgen vorbereiten', s: 'Was ist morgen wichtig?', knopf: 'Morgen vorbereiten', ziel: 'aufgaben', hak: true }];
  const sonntag = cfg.ruhetag.tag === 0;
  return [
    !ohne && sonntag ? { k: 'messe', t: ctx.ar === 'christlich' ? 'Gottesdienst' : 'Heilige Messe', s: ctx.termin ? `Um ${uhr(ctx.termin)} Uhr, aus deinem Kalender` : 'Zeit für Gott', knopf: 'Lesungen von heute', ziel: 'heute', hak: true }
      : { k: 'draussen', t: 'Nach draussen gehen', s: 'Frische Luft tut gut', hak: true },
    { k: 'andere', t: 'Zeit für andere', s: 'Wen könntest du anrufen?', knopf: 'Kontakte öffnen', ziel: 'kontakte', hak: true },
    { k: 'rueckblick', t: 'Rückblick auf die Woche', s: 'Wofür bist du dankbar?', knopf: 'Ins Tagebuch', ziel: 'tagebuch', hak: true }];
}
function karte(teil, cfg, ctx = {}, haken = {}) {
  const l = punkte(teil, cfg, ctx).map(p => ({ ...p, ok: !!(p.ok || (p.hak && haken[p.k])) }));
  const dran = l.findIndex(p => !p.ok);
  if (dran >= 0) l[dran].jetzt = true;
  const knopf = l.find(p => !p.ok && p.ziel) || null;
  return {
    teil, label: { morgen: 'Morgen', arbeit: 'Arbeit', abend: 'Abend' }[teil] || (cfg.ruhetag.tag === 0 && ctx.ar !== 'ohne' ? 'Sonntag' : 'Ruhetag'),
    bis: teil === 'ruhetag' ? 'den ganzen Tag' : min(cfg[teil].von) > min(cfg[teil].bis) ? 'bis morgen früh' : `bis ${uhr(cfg[teil].bis)} Uhr`,
    titel: dran < 0 ? 'Für jetzt ist alles getan' : { morgen: 'Starte gut in den Tag', arbeit: 'Eines nach dem anderen', abend: 'Lass den Tag ausklingen', ruhetag: 'Heute darf es ruhig sein' }[teil],
    punkte: l, knopf: knopf ? { k: knopf.k, t: knopf.knopf } : null, balken: ['morgen', 'arbeit', 'abend'].filter(t => cfg[t].an)
  };
}
// Alles, was Startseite und iPhone-Karte brauchen
function ansicht(roh, ctx = {}, d = new Date()) {
  const { cfg, heute } = lesen(roh), j = jetzt(cfg, d);
  if (!j) return { an: cfg.an, teil: null, ruht: [] };
  const st = stand(heute, j), r = ruhende(roh, d), kurz = st.bis > d.getTime() ? Math.ceil((st.bis - d.getTime()) / 60000) : 0;
  return { an: true, teil: j.teil, ansicht: cfg.ansicht === 'seite' && !st.gewohnt[j.teil] ? 'seite' : 'karte', ganz: cfg.ansicht === 'seite',
    karte: karte(j.teil, cfg, ctx, st.haken), ruht: r, ruhtSeiten: Object.keys(SEITEN).filter(k => r.includes(SEITEN[k])),
    ruhe: kurz ? `Noch ${kurz} Minuten offen` : ruheText(r), kurz: kurz > 0, ausnahme: kurz > 0 || cfg[j.teil].ruht.length > r.length };
}
// Ruheseite: was ruht und bis wann
const ART_TITEL = { ablenkung: 'Diese Seite ruht gerade', shopping: 'Shopping ruht gerade', mail: 'Mail ruht gerade', chat: 'Chats ruhen gerade' };
function ruheSeite(roh, art, d = new Date()) {
  const { cfg } = lesen(roh), j = jetzt(cfg, d); if (!j || !ARTEN.includes(art)) return null;
  const morgen = WOCHE[(cfg.ruhetag.tag + 1) % 7];
  return { teil: j.teil, art, titel: ART_TITEL[art],
    text: j.teil === 'ruhetag' ? `Heute ist dein Ruhetag. Am ${morgen} ist alles wieder da.` : `${{ morgen: 'Es ist noch Morgen.', arbeit: 'Es ist Arbeitszeit.', abend: 'Der Tag klingt aus.' }[j.teil]} ${j.nacht ? 'Am Morgen ist alles wieder da.' : `Ab ${uhr(j.bis)} Uhr ist alles wieder da.`}` };
}
// Änderungen: gibt den neuen Stand zurück (der Aufrufer speichert), bei «punkt» auch, was sich öffnen soll
function befehl(roh, cmd, arg, ctx = {}, d = new Date()) {
  const { cfg, heute } = lesen(roh), t = d.getTime();
  if (cmd === 'setzen') return { roh: { cfg: { ...sauber({ ...cfg, ...obj(arg) }), _t: t }, heute } };
  const j = jetzt(cfg, d); if (!j) return null;
  const st = stand(heute, j), neu = x => ({ roh: { cfg, heute: { tag: j.tag, ...st, ...x, _t: t } } });
  if (cmd === 'punkt' || cmd === 'haken') {
    const p = karte(j.teil, cfg, ctx, st.haken).punkte.find(x => x.k === arg); if (!p) return null;
    const oeffne = p.ziel ? { seite: p.ziel, hash: p.hash || '' } : null;
    if (cmd === 'haken' && p.hak) { const h = { ...st.haken }; if (h[p.k]) delete h[p.k]; else h[p.k] = true; return neu({ haken: h }); }
    return p.hak ? { ...neu({ haken: { ...st.haken, [p.k]: true } }), oeffne } : { roh: null, oeffne };
  }
  if (cmd === 'kurz') return neu({ bis: t + 15 * 60000 });
  if (cmd === 'offen' && ARTEN.includes(arg)) return neu({ offen: [...new Set([...st.offen, arg])] }); // heute, auch in den späteren Teilen des Tages
  if (cmd === 'zu') return neu({ bis: 0, offen: [] });
  if (cmd === 'gewohnt') return neu({ gewohnt: { ...st.gewohnt, [j.teil]: arg !== false } });
  return null;
}
// Erstes Einschalten: eine Fokuszeit «Arbeit», die schon eingestellt ist, gibt die Arbeitszeit vor (die Schlafenszeit gilt ohnehin für sich)
function vorschlag(fz) {
  const z = obj(fz), out = {}, a = (Array.isArray(z.zeiten) ? z.zeiten : []).find(x => x && x.an !== false && /^(arbeit|work|travail|lavoro)$/i.test(String(x.titel || '').trim()));
  if (a && zeit(a.von, '') && zeit(a.bis, '') && a.von !== a.bis) out.arbeit = { ...VORGABE.arbeit, von: a.von, bis: a.bis, tage: a.tage };
  return sauber(out);
}
// Abgleich: Einstellungen und heutiger Stand für sich, je der neuere
function zusammen(a, b) {
  const x = obj(a), y = obj(b), n = k => (obj(y[k])._t || 0) > (obj(x[k])._t || 0) ? y[k] : x[k];
  return { cfg: n('cfg') || {}, heute: n('heute') || {} };
}
// Messe oder Gottesdienst heute aus dem eigenen Kalender (liste: { t, s: '2026-12-27T10:30', a: ganztägig })
function gottesdienst(liste, tag) {
  const x = (liste || []).filter(x => x && !x.a && String(x.s).slice(0, 10) === tag && /(^|[^\p{L}])(messe|sonntagsmesse|gottesdienst|mass|messa|culto|culte|church)([^\p{L}]|$)/iu.test(String(x.t))).sort((a, b) => a.s < b.s ? -1 : 1)[0];
  return x ? x.s.slice(11, 16) : null;
}
module.exports = { gottesdienst, TEILE, ARTEN, VORGABE, SEITEN, sauber, lesen, jetzt, ruhende, artVon, ruhtUrl, ruhtSeite, ruheText, karte, ansicht, ruheSeite, befehl, vorschlag, zusammen };
