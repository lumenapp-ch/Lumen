// Apple-Kontakte (die Kontakte des Macs, also auch die des iPhones über iCloud) lesen und schreiben, über Apples
// Contacts-Schnittstelle (lib/apple-daten.js). Die Kontakte-App geht dabei nie auf.
const crypto = require('crypto');
const { auftrag } = require('./apple-daten');
const { vergl } = require('./kontakte');

const LABEL_LESEN = { mobile: 'mobil', iphone: 'mobil', home: 'privat', work: 'arbeit', main: 'privat', other: 'andere', 'home fax': 'andere', 'work fax': 'andere', homefax: 'andere', workfax: 'andere', pager: 'andere', school: 'andere' };
const LABEL_SCHREIBEN = { tel: { mobil: '_$!<Mobile>!$_', privat: '_$!<Home>!$_', arbeit: '_$!<Work>!$_', andere: '_$!<Other>!$_' }, mail: { privat: '_$!<Home>!$_', arbeit: '_$!<Work>!$_', andere: '_$!<Other>!$_' }, adr: { privat: '_$!<Home>!$_', arbeit: '_$!<Work>!$_', andere: '_$!<Other>!$_' } };
const artAus = (label, std) => { const l = String(label || '').replace(/^_\$!<|>!\$_$/g, '').toLowerCase(); return LABEL_LESEN[l] || std; };

const FEHLER = {
  mac: 'Die Apple-Kontakte gehen nur auf dem Mac.', fehlt: 'Die Apple-Kontakte sind in dieser Lumen-Version nicht dabei. Sie kommen mit dem nächsten Update.',
  fragen: 'Lumen braucht für die Kontakte einmal deine Erlaubnis. Klick auf «Jetzt».',
  erlaubnis: 'Lumen darf die Kontakte noch nicht nutzen: Systemeinstellungen → Datenschutz & Sicherheit → Kontakte → Lumen einschalten.',
  zeit: 'Das Lesen der Kontakte hat zu lange gedauert. Lumen versucht es später nochmals.', zuViele: 'In den Apple-Kontakten sind mehr als 5000 Einträge. Lumen verknüpft höchstens 5000.'
};
const melden = r => ({ ok: false, grund: r.grund, error: FEHLER[r.grund] || 'Die Apple-Kontakte liessen sich nicht lesen.' });

// Kontakt des Hilfsprogramms → Lumen-Format (ohne Notiz: die gibt Apple nicht heraus, darum bleibt sie in Lumen, wie sie ist)
const ausApple = k => ({ id: k.id, vn: k.vn, nn: k.nn, firma: k.firma, geb: k.geb,
  tel: k.tel.map(t => ({ a: artAus(t.l, 'mobil'), w: t.w, al: t.l })), mail: k.mail.map(t => ({ a: artAus(t.l, 'privat'), w: t.w, al: t.l })),
  adr: k.adr.map(t => ({ a: artAus(t.l, 'privat'), strasse: t.strasse, plz: t.plz, ort: t.ort, land: t.land, al: t.l })) });

const pruefwert = k => crypto.createHash('sha256').update(JSON.stringify([k.vn, k.nn, k.firma, k.geb, k.tel, k.mail, k.adr])).digest('hex').slice(0, 24);

// Apple gibt kein Änderungsdatum heraus. Lumen merkt sich darum je Kontakt einen Prüfwert (a.apple.stand: id → [Prüfwert, Zeit])
// und erkennt daran, ob er sich seit dem letzten Abgleich geändert hat. Setzt t bei jedem Kontakt und gibt den neuen Stand zurück.
function zeiten(a, kontakte, jetzt = Date.now()) {
  const alt = a.apple.stand || {}, stand = {}, perApple = new Map(a.kontakte.filter(k => k.apple).map(k => [k.apple, k]));
  for (const x of kontakte) {
    const h = pruefwert(x), s = alt[x.id], L = perApple.get(x.id);
    // Auf beiden Seiten geändert: Lumen gilt und übernimmt dazu, was in Apple neu ist (appleZusammen), damit nichts verloren geht
    if (s) x.t = s[0] === h ? s[1] : L && L.geaendert > (L.syncT || 0) ? Math.min(jetzt, L.geaendert - 1) : jetzt;
    // Erster Abgleich nach dem Wechsel (vorher kam die Zeit aus der Kontakte-App): Was in Lumen geändert wurde, gilt weiter
    else if (L) x.t = L.geaendert > (L.syncT || 0) || vergl({ ...x, notiz: L.notiz }) === vergl(L) ? L.appleT || 0 : jetzt;
    else x.t = jetzt;
    stand[x.id] = [h, x.t];
  }
  return stand;
}

// fragen: macOS darf nach der Erlaubnis fragen (nur nach einem Klick, nie im Hintergrund)
async function lesen(fragen) {
  const r = await auftrag('kontakteLesen', { fragen: !!fragen }, fragen ? 5 * 60000 : 120000);
  return r.ok && Array.isArray(r.kontakte) ? { ok: true, kontakte: r.kontakte.map(ausApple) } : melden(r);
}
// raus: { neu, aendern, loeschen } aus kontakte.appleZusammen (Lumen-Kontakte)
// → { ok, ids: {lumenId: appleId} (nur, was wirklich gespeichert ist), stand: {appleId: [Prüfwert, Zeit]}, fehler: Anzahl }
async function schreiben(raus) {
  const lab = (f, x) => x.al || LABEL_SCHREIBEN[f][x.a] || LABEL_SCHREIBEN[f].andere;
  const um = k => ({ id: k.apple || '', lid: k.id, vn: k.vn, nn: k.nn, firma: k.firma, geb: k.geb || '',
    tel: k.tel.map(t => ({ w: t.w, l: lab('tel', t) })), mail: k.mail.map(t => ({ w: t.w, l: lab('mail', t) })), adr: k.adr.map(t => ({ ...t, l: lab('adr', t) })) });
  const r = await auftrag('kontakteSchreiben', { neu: raus.neu.slice(0, 2000).map(um), aendern: raus.aendern.slice(0, 2000).map(um), loeschen: raus.loeschen.slice(0, 500) }, 10 * 60000);
  if (!r.ok) return melden(r);
  const jetzt = Date.now(), stand = {};
  for (const k of r.kontakte || []) stand[k.id] = [pruefwert(ausApple(k)), jetzt];
  return { ok: true, ids: r.ids || {}, stand, fehler: +r.fehler || 0 };
}

module.exports = { lesen, schreiben, zeiten, artAus };
