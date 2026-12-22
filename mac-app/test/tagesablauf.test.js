// «Mein Tagesablauf»: Teile des Tages, was ruht, Ausnahmen, Karte und Abgleich. node test/tagesablauf.test.js
const assert = require('assert');
const T = require('../lib/tagesablauf');
const { mergeDiary } = require('../lib/tagebuch-zusammen');
const d = (tag, h, m = 0) => new Date(2026, 11, tag, h, m); // 21.12.2026 = Montag, 27.12. = Sonntag
const an = x => T.befehl(null, 'setzen', { an: true, ...x }, {}, d(21, 5)).roh;
const L = { ablenkung: ['srf.ch', 'youtube.com', 'wikipedia.org'], immer: ['vatican.va', '143.ch'] };

// aus: nichts passiert
assert.deepStrictEqual(T.ansicht(null, {}, d(22, 10)), { an: false, teil: null, ruht: [] });
assert.strictEqual(T.ruhtUrl(undefined, 'https://www.srf.ch/', L, d(22, 10)), null);

const r = an(), teil = (x, roh = r) => (T.jetzt(T.lesen(roh).cfg, x) || {}).teil || null;
assert.strictEqual(teil(d(22, 5, 59)), 'abend'); assert.strictEqual(teil(d(22, 6)), 'morgen'); assert.strictEqual(teil(d(22, 9)), 'arbeit');
assert.strictEqual(teil(d(22, 17)), null); assert.strictEqual(teil(d(22, 21)), 'abend'); assert.strictEqual(teil(d(23, 0, 30)), 'abend');
assert.strictEqual(teil(d(26, 10)), null, 'Samstag keine Arbeit'); assert.strictEqual(teil(d(27, 0, 1)), 'ruhetag'); assert.strictEqual(teil(d(27, 23, 59)), 'ruhetag');
assert.strictEqual(teil(d(28, 0, 30)), null, 'nach dem Ruhetag kein Abend vom Vortag');
assert.strictEqual(T.jetzt(T.lesen(r).cfg, d(23, 0, 30)).tag, '2026-12-22', 'Abend gehört zum Tag, an dem er begann');
assert.strictEqual(teil(d(22, 5, 30), an({ morgen: { an: true, von: '05:00', bis: '09:00' } })), 'morgen', 'der später begonnene Teil gilt');

// Arten
const art = u => T.artVon(u, L);
assert.strictEqual(art('https://mail.google.com/mail/u/0/'), 'mail'); assert.strictEqual(art('https://www.icloud.com/mail/'), 'mail'); assert.strictEqual(art('https://www.icloud.com/notes'), null);
assert.strictEqual(art('https://web.whatsapp.com/'), 'chat'); assert.strictEqual(art('https://www.galaxus.ch/x'), 'shopping'); assert.strictEqual(art('https://www.srf.ch/news'), 'ablenkung');
assert.strictEqual(art('https://de.wikipedia.org/wiki/Bern'), null, 'Nachschlagen bleibt offen'); assert.strictEqual(art('https://www.143.ch/'), null); assert.strictEqual(art('https://nichtsrf.ch/'), null);
assert.strictEqual(art('https://srf.ch:443/news'), 'ablenkung'); assert.strictEqual(art('https://bank.ch/?u=https://srf.ch'), null); assert.strictEqual(art('lumen://app/start.html'), null);

// Ruhe
assert.strictEqual(T.ruhtUrl(r, 'https://www.srf.ch/', L, d(22, 10)), 'ablenkung'); assert.strictEqual(T.ruhtUrl(r, 'https://mail.google.com/', L, d(22, 10)), null, 'Mail während der Arbeit offen');
assert.strictEqual(T.ruhtSeite(r, 'mail', d(22, 21, 5)), 'mail'); assert.strictEqual(T.ruhtSeite(r, 'whatsapp', d(22, 21, 5)), null); assert.strictEqual(T.ruhtSeite(r, 'whatsapp', d(27, 9)), 'chat'); assert.strictEqual(T.ruhtSeite(r, 'zoom', d(27, 9)), null);

// Ausnahmen: 15 Minuten, für diesen Teil offen, wieder ruhen
let k = T.befehl(r, 'kurz', null, {}, d(27, 9)).roh;
assert.strictEqual(T.ruhtSeite(k, 'mail', d(27, 9, 14)), null); assert.strictEqual(T.ruhtSeite(k, 'mail', d(27, 9, 16)), 'mail');
k = T.befehl(r, 'offen', 'mail', {}, d(27, 9)).roh;
assert.strictEqual(T.ruhtSeite(k, 'mail', d(27, 20)), null); assert.strictEqual(T.ruhtSeite(k, 'whatsapp', d(27, 20)), 'chat', 'nur Mail bleibt offen');
assert.strictEqual(T.ruhtSeite(T.befehl(k, 'zu', null, {}, d(27, 21)).roh, 'mail', d(27, 21, 1)), 'mail');
k = T.befehl(r, 'offen', 'ablenkung', {}, d(22, 10)).roh;
assert.strictEqual(T.ruhtUrl(k, 'https://srf.ch', L, d(22, 11)), null); assert.strictEqual(T.ruhtUrl(k, 'https://srf.ch', L, d(22, 21, 30)), null, 'heute offen gilt auch am Abend'); assert.strictEqual(T.ruhtUrl(k, 'https://srf.ch', L, d(23, 11)), 'ablenkung', 'am nächsten Tag auch');

// Karte
const ctx = { ar: 'katholisch', aufgaben: [{ t: 'Offerte', q: 'aufgaben' }, { t: 'Zahnarzt', q: 'tagebuch' }], aufgabenTotal: 2, kurs: { titel: '90 Tage Freiheit', n: 13 }, abend: false };
let a = T.ansicht(r, ctx, d(22, 7));
assert.strictEqual(a.karte.knopf.t, 'Morgengebet beginnen'); assert.deepStrictEqual(a.karte.punkte.map(p => p.ok), [false, true, false]);
let b = T.befehl(r, 'punkt', 'gebet', ctx, d(22, 7));
assert.deepStrictEqual(b.oeffne, { seite: 'gebete', hash: '#morgen' }); assert.strictEqual(T.ansicht(b.roh, ctx, d(22, 7, 5)).karte.knopf.k, 'kurs');
assert.strictEqual(T.ansicht(b.roh, ctx, d(23, 7)).karte.knopf.k, 'gebet', 'am nächsten Morgen neu');
assert.strictEqual(T.ansicht(T.befehl(b.roh, 'haken', 'gebet', ctx, d(22, 7, 6)).roh, ctx, d(22, 7, 7)).karte.knopf.k, 'gebet', 'Haken lässt sich lösen');
assert.strictEqual(T.ansicht(r, ctx, d(22, 10)).karte.punkte[0].t, 'Offerte'); assert.strictEqual(T.befehl(r, 'punkt', 'a1', ctx, d(22, 10)).oeffne.seite, 'tagebuch');
assert.strictEqual(T.ansicht(r, { ar: 'ohne' }, d(27, 9)).karte.label, 'Ruhetag');
for (const x of [d(22, 7), d(22, 10), d(22, 21, 30), d(27, 9)]) assert.ok(!/gebet|messe|gott/i.test(JSON.stringify(T.ansicht(r, { ar: 'ohne', aufgabenTotal: 0 }, x).karte).replace(/"k":"[^"]*"/g, '')), 'ohne Konfession keine religiösen Inhalte');
assert.strictEqual(T.ansicht(r, { ...ctx, termin: '10:30' }, d(27, 9)).karte.punkte[0].s, 'Um 10:30 Uhr, aus deinem Kalender');

// Ansicht B und «Gewohnte Startseite» nur für diesen Teil
const s = an({ ansicht: 'seite' });
assert.strictEqual(T.ansicht(s, ctx, d(22, 7)).ansicht, 'seite');
const g = T.befehl(s, 'gewohnt', true, ctx, d(22, 7)).roh; assert.strictEqual(T.ansicht(g, ctx, d(22, 7)).ansicht, 'karte'); assert.strictEqual(T.ansicht(g, ctx, d(22, 10)).ansicht, 'seite');

// Alle Kombinationen haben einen Satz
for (let i = 1; i < 16; i++) assert.ok(T.ruheText(T.ARTEN.filter((x, n) => i & (1 << n))), 'Satz für ' + i);
// Kaputte Werte
const q = T.sauber({ an: 'ja', arbeit: { von: '25:00', bis: 5, tage: 'x', ruht: ['mail', 'boese'] }, ruhetag: { tag: 9 } });
assert.strictEqual(q.an, false); assert.strictEqual(q.arbeit.von, '09:00'); assert.deepStrictEqual(q.arbeit.ruht, ['mail']); assert.strictEqual(q.ruhetag.tag, 0);
// Fokuszeit «Arbeit» gibt die Arbeitszeit vor
assert.strictEqual(T.vorschlag({ zeiten: [{ titel: 'Arbeit', von: '08:00', bis: '16:00', tage: [1, 2] }] }).arbeit.bis, '16:00');

// Abgleich: Einstellung vom einen, heutiger Haken vom anderen Gerät
const m = mergeDiary({ days: {}, tagesablauf: { cfg: { an: true, _t: 5 }, heute: { tag: 'x', _t: 1 } } }, { days: {}, tagesablauf: { cfg: { an: false, _t: 2 }, heute: { tag: 'y', _t: 9 } } });
assert.strictEqual(m.tagesablauf.cfg.an, true); assert.strictEqual(m.tagesablauf.heute.tag, 'y');
assert.ok(!('tagesablauf' in mergeDiary({ days: {} }, { days: {} })));
console.log('Tagesablauf ok');
