// Kleiner Speicher für Sofort-Meldungen, den App und Service Worker teilen (IndexedDB; der Service Worker kennt
// kein localStorage). Bleibt nur auf diesem Handy.
'use strict';
const LumenSpeicher = (() => {
  const offen = () => new Promise((res, rej) => {
    const r = indexedDB.open('lumen-begleiter', 1);
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  async function lesen(k, standard) {
    const db = await offen();
    return new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result === undefined ? standard : q.result); q.onerror = () => res(standard); });
  }
  async function schreiben(k, v) {
    const db = await offen();
    return new Promise((res, rej) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
  }
  // Texte der Meldungen. n = Name der Person, g = Gerät, d = Zahl
  const UMGEHUNG = {
    geloescht: 'Lumen wurde gelöscht und sofort wiederhergestellt.',
    kopie: 'Eine Lumen-Kopie ohne Schutz wurde gestartet und beendet.',
    vpn: 'Ein VPN wurde verwendet. Lumen hat es getrennt.',
    browser: 'Ein fremder Browser wurde gestartet. Lumen hat ihn beendet.',
    proxy: 'Ein Proxy wurde eingeschaltet. Lumen hat ihn ausgeschaltet.',
    pin: 'Dein Passwort wurde mehrmals falsch eingegeben ({d} Versuche).',
    antrag: 'Ein Antrag zum Entfernen von Lumen wurde gestellt. Nach 24 Stunden Bedenkzeit kommt er zu dir.',
    antragGesendet: 'Der Antrag zum Entfernen von Lumen wartet jetzt auf deine Antwort.',
    schutzAus: 'Der Filter wurde ausgeschaltet.',
    zugriffWeg: 'Der Bildschirmzeit-Zugriff für Lumen wurde auf dem {g} ausgeschaltet. App-Sperren wirken dort nicht mehr.',
    waechterAus: 'Der Lumen-Wächter war {d} Minuten aus, obwohl der Computer lief.',
    pinGeaendert: 'Dein Lumen-Passwort wurde ohne deinen Freigabe-Code geändert (mit dem Administrator-Passwort des Computers). Warst du das nicht, setze es mit einem Code aus dem Begleiter neu.'
  };
  // Lumen am iPhone löschen: Bitte um ein Ja, Wartezeit, zurückgenommen
  const LOESCHEN = {
    antragGesendet: ['{n} möchte Lumen löschen', 'Tippe hier, um Ja oder Nein zu sagen.'],
    antragWartezeit: ['{n} möchte Lumen löschen', 'Eine Wartezeit von 7 Tagen läuft. Tippe hier, um vorher zu antworten.'],
    antragZurueck: ['{n} behält Lumen', 'Die Bitte, Lumen zu löschen, ist zurückgenommen.']
  };
  // Antwort auf eine Ermutigung (Knöpfe auf der Lumen-Startseite)
  const ANTWORT = {
    danke: ['{n} sagt Danke', 'Deine Worte sind angekommen.'],
    gebet: ['{n} bittet dich um dein Gebet', 'Nimm dir einen Moment. Schreib danach gern ein paar Worte.'],
    reden: ['{n} möchte von dir hören', 'Ruf an oder schreib kurz.']
  };
  // tr übersetzt die Texte (in der Seite window.t, im Service Worker das Wörterbuch aus sprachen.js)
  function text(m, n, tr = s => s) {
    const ers = s => tr(s).replace('{d}', m.d).replace('{g}', m.g || tr('dem Computer')).replace('{n}', n);
    switch (m.t) {
      case 'umgehung': if (m.h === 'i' && LOESCHEN[m.k]) return { titel: ers(LOESCHEN[m.k][0]), text: ers(LOESCHEN[m.k][1]), warn: m.k !== 'antragZurueck' };
        if (/^antrag/.test(m.k)) return { titel: ers('{n}: Antrag zum Entfernen'), text: ers(UMGEHUNG[m.k]), warn: true };
        return { titel: ers('{n}: Lumen wurde umgangen'), text: ers(UMGEHUNG[m.k] || 'Jemand wollte den Schutz umgehen.'), warn: true };
      case 'sperren': return { titel: ers('{n}: mehrere Sperren'), text: ers('In kurzer Zeit wurden {d} Seiten gesperrt.'), warn: true };
      // tipp: nur in der Mitteilung selbst, die beim Antippen die Seite «Hilferuf» öffnet ('ruf' = Nummer ist da)
      case 'hilfe': return { titel: ers('{n} bittet dich um Hilfe'), text: tr(m.tipp === 'ruf' ? 'Jetzt, im schwierigen Moment. Tippe hier, um anzurufen.' : m.tipp ? 'Jetzt, im schwierigen Moment. Tippe hier, um dich zu melden.' : 'Jetzt, im schwierigen Moment. Ruf am besten gleich an oder schreib kurz.'), warn: true };
      case 'leben': if (m.h === 'i') return { titel: tr('Lumen geöffnet'), text: ers(+m.d ? '{n} hat Lumen heute auf dem {g} geöffnet.' : '{n} hat Lumen auf dem {g} geöffnet, aber der Filter ist aus.'), leise: true, warn: !+m.d };
        return { titel: tr('Lumen läuft'), text: ers(+m.d ? 'Alles in Ordnung bei {n} auf {g}.' : 'Lumen läuft bei {n}, aber der Filter ist aus.'), leise: true, warn: !+m.d };
      case 'zurueck': return { titel: ers('{n}: Computer wieder da'), text: ers('{g} war {d} Tage aus oder im Ruhezustand. Lumen läuft wieder.') };
      case 'anfrage': return { titel: ers('{n} bittet um eine Freigabe'), text: (m.u ? m.u.slice(0, 90) + '. ' : '') + tr('Tippe hier, um zu antworten.') };
      case 'antwort': { const a = ANTWORT[m.k] || ANTWORT.danke; return { titel: ers(a[0]), text: tr(a[1]), herz: true }; }
      case 'bericht': return m.k === 'aus'
        ? { titel: ers('{n}: Wochenbericht ausgeschaltet'), text: tr('Er kommt nicht mehr von selbst. Frag ruhig nach, wie es geht.'), warn: true }
        : { titel: ers('Wochenbericht von {n}'), text: tr('Er ist von selbst angekommen. Tippe hier, um ihn anzusehen.') };
      case 'aus': return { titel: ers('{n}: Sofort-Meldungen ausgeschaltet'), text: ers('Vom {g} kommen keine Meldungen mehr. Frag ruhig nach, wie es geht.'), warn: true };
      case 'test': return { titel: tr('Testmeldung'), text: ers('Sofort-Meldungen von {n} kommen an.') };
      case 'verbunden': return { titel: tr('Sofort-Meldungen eingeschaltet'), text: ers('Du bekommst jetzt Meldungen von {n} ({g}).') };
    }
    return { titel: 'Lumen', text: tr('Neue Meldung') };
  }
  // Handynummer aus einer Bitte um Hilfe: { nr, l } (l = Land für die Vorwahl) oder nichts. Nur Zeichen, die in einer Nummer stehen
  function nummer(x) {
    const nr = String((x && typeof x === 'object' && x.nr) || '').replace(/[^\d+ ()/.-]/g, '').trim().slice(0, 30);
    if (nr.replace(/\D/g, '').length < 6) return {};
    return { nr, ...(/^[A-Z]{2}$/.test(x.l) ? { l: x.l } : {}) };
  }
  // Eine angekommene Meldung prüfen und ablegen, gleich ob sie als Mitteilung in den Service Worker kam oder als Brief über iCloud
  // in die Lumen-App. Gelesen und geschrieben wird über L (die Lumen-App legt die Daten in ihren eigenen Speicher).
  // Rückgabe: m = geprüfte Meldung, x = Bitte um Freigabe, ruf = Bitte um Hilfe, ziel = Seite, die sie zeigt
  async function empfangen(roh, L = self.LumenSpeicher) {
    let m = roh; if (!m || typeof m.t !== 'string') m = { t: '?', z: Date.now() };
    const r = m.x, x = m.t === 'anfrage' && r && typeof r === 'object' && /^[0-9a-f]{16}$/.test(String(r.a)) && typeof r.z === 'string'
      ? { a: r.a, z: r.z.slice(0, 300), u: String(r.u || '').slice(0, 120), k: String(r.k || '').slice(0, 80), g: String(r.g || '').slice(0, 200), n: String(r.n || '').slice(0, 40), t: +r.t || Date.now(), ...(r.ti ? { ti: String(r.ti).slice(0, 100) } : {}), ...(r.tx ? { tx: String(r.tx).slice(0, 240) } : {}) } : null;
    m = { t: String(m.t).slice(0, 20), k: String(m.k || '').slice(0, 20), d: Math.round(+m.d || 0), z: +m.z || Date.now(), g: String(m.g || '').slice(0, 30), p: String(m.p || '').slice(0, 20), ...(m.h === 'i' ? { h: 'i' } : {}), ...(m.b === 1 ? { b: 1 } : {}), an: Date.now(), ...(x ? { u: x.z.startsWith('datei:') ? 'Download: ' + x.u : x.u || x.z } : {}) };
    const dazu = async (k, e, n) => { const ein = await L.lesen(k, []); ein.push(e); await L.schreiben(k, ein.slice(-n)); };
    if (x) await dazu('anfragenEingang', { p: m.p, x }, 30); // Bitte um Freigabe: die App holt sie beim nächsten Öffnen ab
    // Wochenbericht, der von selbst kam: die App holt ihn beim nächsten Öffnen ab und prüft das Siegel
    const wb = m.t === 'bericht' && r && typeof r.p === 'string' && /^[\w-]{20,2500}$/.test(r.p) && /^[\w-]{10,40}$/.test(String(r.s));
    if (wb) await dazu('berichteEingang', { p: m.p, x: { p: r.p, s: r.s } }, 30);
    // Bitte um Hilfe: Zeit und, wenn sie mitkam, die Nummer. Die App holt beides beim nächsten Öffnen ab (dort hinter der PIN)
    const ruf = m.t === 'hilfe' ? { p: m.p, z: m.z, an: m.an, ...nummer(r) } : null;
    if (ruf) await dazu('hilferufEingang', ruf, 10);
    const liste = await L.lesen('meldungen', []);
    liste.unshift(m); await L.schreiben('meldungen', liste.slice(0, 200));
    const leben = await L.lesen('leben', {}), k = m.p + '|' + m.g;
    if (!leben[k] || m.z >= leben[k].z) { leben[k] = { p: m.p, g: m.g, z: m.z, ...(m.h ? { h: m.h } : {}) }; await L.schreiben('leben', leben); }
    return { m, x, ruf, ziel: x ? '#anfrage/' + x.a : ruf ? '#hilferuf/' + encodeURIComponent(m.p) : wb ? '#berichte' : /^antrag(Gesendet|Wartezeit)$/.test(m.k) ? '#entfernen' : '#meldungen' };
  }
  return { lesen, schreiben, text, nummer, empfangen };
})();
if (typeof self !== 'undefined') self.LumenSpeicher = LumenSpeicher;
