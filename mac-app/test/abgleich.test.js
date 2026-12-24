// Tests für den Abgleich zwischen Geräten (node --test test/abgleich.test.js)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ab = require('../lib/abgleich');

const ordnerNeu = () => fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-abgleich-'));
// Einfaches Gerät mit einer Liste { liste: [{ id, t, u }] }
function geraet(liste, key, tresor) {
  const d = { daten: { liste: liste.map(x => ({ ...x })) }, st: { tresor, basis: {}, stand: {} } };
  d.A = {
    lesen: () => JSON.parse(JSON.stringify(d.daten)),
    zusammen: (k, l, f, b, fz) => { const r = ab.dreiWege(k, l.liste, f.liste, b, x => x.id, { zeit: x => x.u || 0, fernZuerst: fz, kopie: x => ({ ...x, id: x.id + '-k' }) }); return { obj: { liste: r.liste }, basis: r.basis }; },
    schreiben: m => { d.daten = JSON.parse(JSON.stringify(m)); }
  };
  d.sync = (ordner, erzwingen = true) => ab.bereichAbgleichen({ ordner, name: 'notizen', A: d.A, key, st: d.st, erzwingen });
  return d;
}
const texte = d => d.daten.liste.map(x => x.id + ':' + x.t).sort();

test('Tresor: Satz verpackt den Schlüssel, falscher Satz scheitert, Satz ändern behält den Schlüssel', () => {
  const { key, meta } = ab.tresorNeu('vier wörter nur für mich');
  assert.deepStrictEqual(ab.tresorOeffnen(meta, 'vier wörter nur für mich'), key);
  assert.throws(() => ab.tresorOeffnen(meta, 'falscher satz hier'));
  const meta2 = ab.tresorVerpacken(key, meta.id, 'ein ganz neuer satz');
  assert.deepStrictEqual(ab.tresorOeffnen(meta2, 'ein ganz neuer satz'), key);
  assert.throws(() => ab.tresorOeffnen(meta2, 'vier wörter nur für mich'));
  assert.ok(!JSON.stringify(meta).includes(key.toString('base64')));
});

test('Bereichsdateien: verschlüsselt, nicht zwischen Bereichen oder Tresoren vertauschbar', () => {
  const { key } = ab.tresorNeu('vier wörter nur für mich');
  const text = ab.verschluesseln(key, 'T1', 'notizen', { geheim: 'Tagebuchtext' });
  assert.ok(!text.includes('Tagebuchtext'));
  assert.deepStrictEqual(ab.entschluesseln(key, 'T1', 'notizen', text), { geheim: 'Tagebuchtext' });
  assert.throws(() => ab.entschluesseln(key, 'T1', 'passwoerter', text.replace('"bereich":"notizen"', '"bereich":"passwoerter"')));
  assert.throws(() => ab.entschluesseln(key, 'T2', 'notizen', text), e => e.code === 'TRESOR');
});

test('Zwei Geräte: erstes Verbinden nimmt beide Seiten zusammen, Löschen und Ändern gehen durch', async () => {
  const o = ordnerNeu(), { key, meta } = ab.tresorNeu('vier wörter nur für mich');
  const a = geraet([{ id: '1', t: 'A eins', u: 1 }, { id: '2', t: 'A zwei', u: 1 }], key, meta.id);
  const b = geraet([{ id: '3', t: 'B drei', u: 1 }], key, meta.id);
  await a.sync(o); await b.sync(o); await a.sync(o);
  assert.deepStrictEqual(texte(a), ['1:A eins', '2:A zwei', '3:B drei']);
  assert.deepStrictEqual(texte(b), texte(a));
  // B löscht 2 und ändert 1
  b.daten.liste = b.daten.liste.filter(x => x.id !== '2'); b.daten.liste.find(x => x.id === '1').t = 'B geändert';
  await b.sync(o); await a.sync(o);
  assert.deepStrictEqual(texte(a), ['1:B geändert', '3:B drei']);
  // A löscht 3, B hat 3 nicht angefasst
  a.daten.liste = a.daten.liste.filter(x => x.id !== '3');
  await a.sync(o); await b.sync(o);
  assert.deepStrictEqual(texte(b), ['1:B geändert']);
});

test('Gleichzeitig geändert: neuere gewinnt, ältere bleibt als Kopie, keine doppelten Kopien', async () => {
  const o = ordnerNeu(), { key, meta } = ab.tresorNeu('vier wörter nur für mich');
  const a = geraet([{ id: '1', t: 'alt', u: 1 }], key, meta.id), b = geraet([], key, meta.id);
  await a.sync(o); await b.sync(o);
  a.daten.liste[0] = { id: '1', t: 'von A', u: 5 }; b.daten.liste[0] = { id: '1', t: 'von B', u: 9 };
  await a.sync(o); await b.sync(o); await a.sync(o); await b.sync(o);
  assert.deepStrictEqual(texte(a), ['1-k:von A', '1:von B']);
  assert.deepStrictEqual(texte(b), texte(a));
});

test('Hier gelöscht, dort geändert: die Änderung bleibt', async () => {
  const o = ordnerNeu(), { key, meta } = ab.tresorNeu('vier wörter nur für mich');
  const a = geraet([{ id: '1', t: 'x', u: 1 }], key, meta.id), b = geraet([], key, meta.id);
  await a.sync(o); await b.sync(o);
  a.daten.liste = []; b.daten.liste[0].t = 'wichtig'; b.daten.liste[0].u = 2;
  await a.sync(o); await b.sync(o); await a.sync(o);
  assert.deepStrictEqual(texte(a), ['1:wichtig']);
});

test('Unterschiedliche Reihenfolge pendelt sich ein (kein endloses Hin und Her)', async () => {
  const o = ordnerNeu(), { key, meta } = ab.tresorNeu('vier wörter nur für mich');
  const a = geraet([{ id: '1', t: 'a' }, { id: '2', t: 'b' }], key, meta.id), b = geraet([{ id: '2', t: 'b' }, { id: '1', t: 'a' }], key, meta.id);
  await a.sync(o); await b.sync(o);
  const f = path.join(o, 'notizen.lumen'); const stand = () => fs.readFileSync(f, 'utf8');
  await a.sync(o); await b.sync(o); const s1 = stand();
  await a.sync(o); await b.sync(o); await a.sync(o);
  assert.strictEqual(stand(), s1);
  assert.deepStrictEqual(a.daten.liste.map(x => x.id), b.daten.liste.map(x => x.id));
});

test('Ausgelagerte iCloud-Datei: nichts überschreiben, Herunterladen anstossen', async () => {
  const o = ordnerNeu(), { key, meta } = ab.tresorNeu('vier wörter nur für mich');
  fs.writeFileSync(path.join(o, '.notizen.lumen.icloud'), 'x');
  const a = geraet([{ id: '1', t: 'a' }], key, meta.id); let geholt = null;
  const r = await ab.bereichAbgleichen({ ordner: o, name: 'notizen', A: a.A, key, st: a.st, erzwingen: true, herunterladen: n => { geholt = n; } });
  assert.strictEqual(r, false); assert.strictEqual(geholt, 'notizen');
  assert.ok(!fs.existsSync(path.join(o, 'notizen.lumen')));
});

test('iCloud-Konfliktkopie wird dazugenommen und entfernt', async () => {
  const o = ordnerNeu(), { key, meta } = ab.tresorNeu('vier wörter nur für mich');
  const a = geraet([{ id: '1', t: 'a' }], key, meta.id);
  await a.sync(o);
  fs.writeFileSync(path.join(o, 'notizen 2.lumen'), ab.verschluesseln(key, meta.id, 'notizen', { liste: [{ id: '9', t: 'aus Kopie' }] }));
  await a.sync(o);
  assert.deepStrictEqual(texte(a), ['1:a', '9:aus Kopie']);
  assert.ok(!fs.existsSync(path.join(o, 'notizen 2.lumen')));
});

test('Unverändert: kein erneutes Schreiben', async () => {
  const o = ordnerNeu(), { key, meta } = ab.tresorNeu('vier wörter nur für mich');
  const a = geraet([{ id: '1', t: 'a' }], key, meta.id);
  await a.sync(o, false); const t1 = fs.statSync(path.join(o, 'notizen.lumen')).mtimeMs;
  await new Promise(r => setTimeout(r, 20));
  await a.sync(o, false);
  assert.strictEqual(fs.statSync(path.join(o, 'notizen.lumen')).mtimeMs, t1);
});

test('Gleiche Dateizeit: der Inhalt entscheidet, bis die Datei zur Ruhe gekommen ist', async () => {
  const o = ordnerNeu(), { key, meta } = ab.tresorNeu('vier wörter nur für mich'), f = path.join(o, 'notizen.lumen');
  const a = geraet([{ id: '1', t: 'alt', u: 1 }], key, meta.id), b = geraet([], key, meta.id), zeit = s => fs.utimesSync(f, s, s);
  const jetzt = Math.floor(Date.now() / 1000);
  await a.sync(o, false); zeit(jetzt); await a.sync(o); await b.sync(o);
  b.daten.liste[0] = { id: '1', t: 'neu', u: 2 }; await b.sync(o); zeit(jetzt);
  assert.strictEqual(a.st.stand.notizen.fern, fs.statSync(f).mtimeMs, 'gleiche Zeit, anderer Inhalt');
  assert.strictEqual(await a.sync(o, false), true); assert.deepStrictEqual(texte(a), ['1:neu']);
  assert.strictEqual(await a.sync(o, false), false); assert.ok(!a.st.stand.notizen.fest, 'frische Datei: weiter nach dem Inhalt sehen');
  // Stand eines älteren Lumen ohne Prüfwert holt eine liegen gebliebene Änderung nach
  delete a.st.stand.notizen.inhalt; a.daten.liste[0].t = 'neu'; assert.strictEqual(await a.sync(o, false), false); assert.ok(a.st.stand.notizen.inhalt);
  // Ruhige Datei: einmal bestätigt, danach wird sie nicht mehr jedes Mal gelesen
  zeit(jetzt - 60); await a.sync(o, false); await a.sync(o, false); assert.strictEqual(a.st.stand.notizen.fest, true);
  const lesen = fs.readFileSync; let n = 0; fs.readFileSync = (...x) => { n++; return lesen(...x); };
  try { assert.strictEqual(await a.sync(o, false), false); } finally { fs.readFileSync = lesen; }
  assert.strictEqual(n, 0);
});

test('Prüfwerte verraten den Inhalt nicht und hängen vom Schlüssel ab', () => {
  const k1 = ab.tresorNeu('vier wörter nur für mich').key, k2 = ab.tresorNeu('vier wörter nur für mich').key;
  assert.notStrictEqual(ab.pruefwert(k1, { pw: 'geheim' }), ab.pruefwert(k2, { pw: 'geheim' }));
  assert.strictEqual(ab.pruefwert(k1, { a: 1, b: 2 }), ab.pruefwert(k1, { b: 2, a: 1 }));
});

// ---- Haushaltsbuch und Kalender (wie die Adapter in main.js: lesen, zusammenführen, bereinigt schreiben) ----
const hbLib = require('../lib/haushalt');
const tmLib = require('../lib/termine');
function bereichGeraet(name, daten, zusammen, bereinigen, key, tresor) {
  const d = { daten: bereinigen(daten), st: { tresor, basis: {}, stand: {} } };
  d.A = { lesen: () => JSON.parse(JSON.stringify(d.daten)), zusammen, schreiben: m => { d.daten = bereinigen(JSON.parse(JSON.stringify(m))); } };
  d.sync = ordner => ab.bereichAbgleichen({ ordner, name, A: d.A, key, st: d.st, erzwingen: true });
  return d;
}
const hbGeraet = (daten, key, tresor) => bereichGeraet('haushalt', daten, ab.zusammenHaushalt, hbLib.bereinigen, key, tresor);

test('Haushaltsbuch: Buchungen beider Geräte kommen zusammen, Löschen und Budget gehen durch', async () => {
  const o = ordnerNeu(), { key, meta } = ab.tresorNeu('vier wörter nur für mich');
  const basis = hbLib.neu();
  const a = hbGeraet({ ...basis, buchungen: [{ id: 'b1', datum: '2026-12-01', betrag: 2350, art: 'aus', text: 'Migros', kat: 'lebensmittel' }] }, key, meta.id);
  const b = hbGeraet({ ...basis, buchungen: [{ id: 'b2', datum: '2026-12-02', betrag: 500000, art: 'ein', text: 'Lohn', kat: 'lohn' }] }, key, meta.id);
  await a.sync(o); await b.sync(o); await a.sync(o);
  assert.deepStrictEqual(a.daten.buchungen.map(x => x.id).sort(), ['b1', 'b2']);
  assert.deepStrictEqual(b.daten.buchungen.map(x => x.id).sort(), ['b1', 'b2']);
  // B löscht die Migros-Buchung und setzt ein Budget, A ändert die Währung
  b.daten.buchungen = b.daten.buchungen.filter(x => x.id !== 'b1');
  b.daten.kategorien.find(k => k.id === 'lebensmittel').budget = 60000;
  a.daten.waehrung = 'EUR';
  await b.sync(o); await a.sync(o); await b.sync(o);
  for (const g of [a, b]) {
    assert.deepStrictEqual(g.daten.buchungen.map(x => x.id), ['b2']);
    assert.strictEqual(g.daten.kategorien.find(k => k.id === 'lebensmittel').budget, 60000);
    assert.strictEqual(g.daten.waehrung, 'EUR');
  }
});

test('Haushaltsbuch: Dauerauftrag auf zwei Geräten gebucht ergibt keine doppelte Buchung', async () => {
  const o = ordnerNeu(), { key, meta } = ab.tresorNeu('vier wörter nur für mich');
  const w = { id: 'miete1', text: 'Miete', betrag: 150000, art: 'aus', kat: 'wohnen', rhythmus: 'monat', start: '2026-10-01' };
  const a = hbGeraet({ ...hbLib.neu(), wiederkehrend: [w] }, key, meta.id);
  await a.sync(o);
  const b = hbGeraet({ ...hbLib.neu() }, key, meta.id);
  await b.sync(o);
  // Beide Geräte buchen fällige Daueraufträge selbst (z. B. beim Öffnen des Haushaltsbuchs)
  hbLib.faelligeBuchen(a.daten, '2026-12-19'); hbLib.faelligeBuchen(b.daten, '2026-12-19');
  assert.strictEqual(a.daten.buchungen.length, 3);
  await a.sync(o); await b.sync(o); await a.sync(o);
  for (const g of [a, b]) assert.deepStrictEqual(g.daten.buchungen.map(x => x.datum).sort(), ['2026-10-01', '2026-11-01', '2026-12-01']);
  // Ältere Buchungen mit zufälliger ID (vor diesem Update) werden beim Zusammenführen ebenfalls nur einmal behalten
  const l = { ...hbLib.neu(), buchungen: [{ id: 'x1', datum: '2026-12-01', betrag: 150000, art: 'aus', kat: 'wohnen', wdh: 'miete1' }] };
  const f = { ...hbLib.neu(), buchungen: [{ id: 'y9', datum: '2026-12-01', betrag: 150000, art: 'aus', kat: 'wohnen', wdh: 'miete1' }] };
  assert.strictEqual(ab.zusammenHaushalt(key, l, f, {}).obj.buchungen.length, 1);
});

test('Kalender: Termine beider Geräte, Änderung und Löschen gehen durch; Laden ändert nichts', async () => {
  const o = ordnerNeu(), { key, meta } = ab.tresorNeu('vier wörter nur für mich');
  const sauber = d => ({ termine: (d.termine || []).map(x => tmLib.bereinigen(x, true)).filter(Boolean) });
  const neuT = (id, t, datum) => tmLib.bereinigen({ id, t, datum, von: '10:00' });
  const a = bereichGeraet('kalender', { termine: [neuT('aaaa1', 'Zahnarzt', '2026-12-22')] }, ab.zusammenTermine, sauber, key, meta.id);
  const b = bereichGeraet('kalender', { termine: [neuT('bbbb1', 'Chorprobe', '2026-12-23')] }, ab.zusammenTermine, sauber, key, meta.id);
  await a.sync(o); await b.sync(o); await a.sync(o);
  assert.deepStrictEqual(a.daten.termine.map(x => x.t).sort(), ['Chorprobe', 'Zahnarzt']);
  // Neu laden (wie nach einem Neustart) darf den Änderungszeitpunkt nicht verschieben
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-tm-'));
  fs.writeFileSync(path.join(dir, 'termine.json'), JSON.stringify({ termine: a.daten.termine }));
  assert.deepStrictEqual(new tmLib.Termine(dir).laden().termine.map(x => x.geaendert), a.daten.termine.map(x => x.geaendert));
  // B verschiebt den Zahnarzt, A löscht die Chorprobe
  const z = b.daten.termine.find(x => x.t === 'Zahnarzt'); b.daten.termine[b.daten.termine.indexOf(z)] = tmLib.bereinigen({ ...z, von: '15:00' });
  a.daten.termine = a.daten.termine.filter(x => x.t !== 'Chorprobe');
  await b.sync(o); await a.sync(o); await b.sync(o);
  for (const g of [a, b]) { assert.deepStrictEqual(g.daten.termine.map(x => x.t), ['Zahnarzt']); assert.strictEqual(g.daten.termine[0].von, '15:00'); }
});

test('Koppeln per QR-Code: Einmal-Code öffnet den Schlüssel, falscher oder abgelaufener Code nicht', () => {
  const { key, meta } = ab.tresorNeu('vier wörter nur für mich');
  const k = ab.kopplungNeu(key, meta.id, 1000);
  assert.match(k.text, /^lumen-koppeln:1:/);
  assert.ok(!k.text.includes(key.toString('base64url')) && !JSON.stringify(k.datei).includes(key.toString('base64')));
  const code = ab.kopplungLesen(k.text);
  assert.strictEqual(code.tresor, meta.id);
  assert.deepStrictEqual(ab.kopplungOeffnen(code, JSON.parse(JSON.stringify(k.datei)), 2000), key);
  assert.throws(() => ab.kopplungOeffnen(code, k.datei, 1000 + ab.KOPPELN_MS + 1), /abgelaufen/);
  const anderes = ab.kopplungLesen(ab.kopplungNeu(key, meta.id, 1000).text);
  assert.throws(() => ab.kopplungOeffnen({ ...anderes, kid: code.kid }, k.datei, 2000));
  assert.strictEqual(ab.kopplungLesen('https://example.com'), null);
  assert.strictEqual(ab.kopplungLesen(k.text + 'x'), null);
  const o = ordnerNeu();
  fs.writeFileSync(path.join(o, k.name), JSON.stringify(k.datei));
  const k2 = ab.kopplungNeu(key, meta.id, Date.now());
  fs.writeFileSync(path.join(o, k2.name), JSON.stringify(k2.datei));
  assert.strictEqual(ab.kopplungenAufraeumen(o), 1);
  assert.deepStrictEqual(fs.readdirSync(o), [k2.name]);
});

test('Verlauf und Mail-Konten: zusammenführen, Löschen geht durch, Form gleich', () => {
  const key = Buffer.alloc(32, 7), n = Date.now();
  const a = { u: 'https://a.ch/', ti: 'A', t: n - 3000 }, b = { u: 'https://b.ch/', ti: 'B', t: n - 2000 }, c = { u: 'https://c.ch/', ti: 'C', t: n - 1000 };
  const r1 = ab.zusammenVerlauf(key, { liste: [a, b] }, { liste: [b, c] }, {}, false);
  assert.deepStrictEqual(r1.obj.liste.map(x => x.u), [a.u, b.u, c.u]);
  // a auf dem anderen Gerät gelöscht: bleibt nicht hier
  const r2 = ab.zusammenVerlauf(key, { liste: [a, b, c] }, { liste: [b, c] }, r1.basis, false);
  assert.deepStrictEqual(r2.obj.liste.map(x => x.u), [b.u, c.u]);
  assert.deepStrictEqual(ab.verlaufSauber([{ u: 'javascript:alert(1)', t: n }, { u: 'https://x.ch', t: n - 100 * 86400000 }]), []);
  const k = { id: 'k1', user: 'ich@beispiel.ch', pass: 'geheim', imapHost: 'imap.beispiel.ch', imapPort: 993, smtpHost: 'smtp.beispiel.ch', smtpPort: 587 };
  const m = ab.zusammenMail(key, { konten: [] }, { konten: [{ ...k, imapHost: 'böse host; rm', farbe: 'gold' }] }, {}, false);
  assert.strictEqual(m.obj.konten.length, 1);
  assert.strictEqual(m.obj.konten[0].imapHost, '');
  assert.strictEqual(m.obj.konten[0].pass, 'geheim');
  assert.strictEqual(ab.mailKontoSauber({ user: 'ohne-pass@x.ch' }), null);
});

test('Ersatz-Code: zufällig, wieder lesbar, tippfehlertolerant, passt zu älteren Versionen', () => {
  const t = ab.tresorNeuMitCode();
  assert.match(t.code, /^([0-9A-HJKMNP-TV-Z]{4}-){5}[0-9A-HJKMNP-TV-Z]{4}$/);
  assert.notStrictEqual(ab.codeNeu(), ab.codeNeu());
  assert.deepStrictEqual(ab.tresorOeffnen(t.meta, t.code), t.key);
  // klein, mit Leerzeichen, langem Strich, O statt 0 und l statt 1
  const fest = 'A0B1-C2D3-E4F5-G6H7-J8K9-MNPQ', m = ab.tresorMitCode(t.key, t.meta.id, fest);
  assert.deepStrictEqual(ab.tresorOeffnen(m, ' aOBl c2d3–e4f5 g6h7j8k9mnpq '), t.key);
  assert.throws(() => ab.tresorOeffnen(m, 'A0B1-C2D3-E4F5-G6H7-J8K9-MNPR'));
  // Der Code steht nirgends im Klartext und ist nur mit dem Tresor-Schlüssel lesbar
  assert.ok(!JSON.stringify(t.meta).includes(t.code));
  assert.strictEqual(ab.codeLesen(t.key, JSON.parse(JSON.stringify(t.meta))), t.code);
  assert.strictEqual(ab.codeLesen(Buffer.alloc(32, 1), t.meta), null);
  // Ein Code aus einem anderen Stand (öffnet den Tresor nicht mehr) wird nicht gezeigt; ein eigener Satz nie
  assert.strictEqual(ab.codeLesen(t.key, { ...m, ersatz: t.meta.ersatz }), null);
  assert.strictEqual(ab.codeLesen(t.key, ab.tresorVerpacken(t.key, t.meta.id, 'vier wörter nur für mich')), null);
  // Nur PBKDF2, das iOS selbst mitbringt (das iPhone rechnet mit CommonCrypto dasselbe)
  assert.deepStrictEqual(t.meta.kdf, { art: 'pbkdf2', i: 600000 });
  const { createDecipheriv, pbkdf2Sync } = require('crypto'), b = x => Buffer.from(x, 'base64');
  const d = createDecipheriv('aes-256-gcm', pbkdf2Sync(t.code, b(t.meta.salt), 600000, 32, 'sha256'), b(t.meta.iv)); d.setAAD(Buffer.from('lumen-tresor:' + t.meta.id)); d.setAuthTag(b(t.meta.tag));
  assert.deepStrictEqual(Buffer.concat([d.update(b(t.meta.data)), d.final()]), t.key);
  // Ein eigener Satz, der zufällig 24 erlaubte Zeichen hat, geht wie geschrieben
  assert.deepStrictEqual(ab.tresorOeffnen(ab.tresorVerpacken(t.key, 'x', 'acht tage regen am see ganz'), 'acht tage regen am see ganz'), t.key);
});

// So hat Lumen den Tresor bis 2.41 geschrieben: scrypt, Verfahren als { N, r, p }
function tresorAlt(key, id, satz, code) {
  const crypto = require('crypto'), zu = (k, klar, aad) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', k, iv); c.setAAD(Buffer.from(aad)); const data = Buffer.concat([c.update(klar), c.final()]); return { iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') }; };
  const salt = crypto.randomBytes(16), k = crypto.scryptSync(satz, salt, 32, { N: 1 << 15, r: 8, p: 1, maxmem: 64 << 20 });
  return { lumen: 'tresor', v: 2, id, salt: salt.toString('base64'), kdf: { N: 1 << 15, r: 8, p: 1 }, ...zu(k, key, 'lumen-tresor:' + id), ...(code ? { ersatz: zu(key, Buffer.from(code), 'lumen-ersatz:' + id) } : {}) };
}
test('Tresor von früher: bleibt lesbar und wird mit demselben Ersatz-Code neu verpackt', () => {
  const key = Buffer.alloc(32, 7), code = ab.codeNeu(), alt = tresorAlt(key, 'id1', code, code);
  assert.deepStrictEqual(ab.tresorOeffnen(alt, code.toLowerCase()), key);
  assert.strictEqual(ab.codeLesen(key, alt), code);
  const neu = ab.tresorErneuern(key, alt);
  assert.strictEqual(neu.id, 'id1'); assert.strictEqual(neu.kdf.art, 'pbkdf2');
  assert.deepStrictEqual(ab.tresorOeffnen(neu, code), key); assert.strictEqual(ab.codeLesen(key, neu), code);
  assert.strictEqual(ab.tresorErneuern(key, neu), null, 'nur einmal');
  // Eigener Satz: nirgends gespeichert, bleibt darum wie er ist
  const satz = tresorAlt(key, 'id1', 'vier wörter nur für mich');
  assert.deepStrictEqual(ab.tresorOeffnen(satz, 'vier wörter nur für mich'), key); assert.strictEqual(ab.tresorErneuern(key, satz), null);
  // Ein geschwächtes oder unbekanntes Verfahren in der Datei wird nicht angenommen
  assert.throws(() => ab.tresorOeffnen({ ...neu, kdf: { art: 'pbkdf2', i: 1 } }, code), /Verfahren/);
});

test('Neu anfangen: alles liegt danach im Unterordner, nichts ist weg', () => {
  const o = ordnerNeu(), namen = ['tresor.json', 'notizen.lumen', 'notizen 2.lumen', '.tagebuch.lumen.icloud', 'koppeln-abcdefgh.json'];
  for (const n of namen) fs.writeFileSync(path.join(o, n), n);
  fs.mkdirSync(path.join(o, 'dateitresor')); fs.writeFileSync(path.join(o, 'dateitresor', 'd-1.bin'), 'x');
  fs.writeFileSync(path.join(o, 'fremd.txt'), 'bleibt');
  const alt = ab.beiseitelegen(o);
  assert.deepStrictEqual(fs.readdirSync(o).sort(), [path.basename(alt), 'fremd.txt'].sort());
  for (const n of namen) assert.strictEqual(fs.readFileSync(path.join(alt, n), 'utf8'), n);
  assert.strictEqual(fs.readFileSync(path.join(alt, 'dateitresor', 'd-1.bin'), 'utf8'), 'x');
  assert.deepStrictEqual(ab.dateienVon(o, 'notizen'), { haupt: null, kopien: [], platzhalter: false });
});
