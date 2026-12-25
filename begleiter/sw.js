// Offline: die wenigen Dateien des Begleiters zwischenspeichern; neue Version lädt im Hintergrund nach.
// Dazu Sofort-Meldungen: Lumen schickt sie verschlüsselt über den Mitteilungsdienst des Handys hierher.
importScripts('speicher.js', 'sprachen.js');
const V = 'begleiter-22';
const DATEIEN = ['./', 'index.html', 'app.js', 'qr.js', 'speicher.js', 'sprachen.js', 'i18n.js', 'kurs-daten.js', 'kurs-sprachen.js', 'style.css', 'manifest.webmanifest', 'einladung.webmanifest', 'manifest-wahl.js', 'icon-192.png', 'icon-64.png', 'apple-touch-icon.png', 'lumen-schrift-normal.woff2', 'lumen-schrift-kursiv.woff2', 'source-sans-3-latin-wght-normal.woff2', 'source-sans-3-latin-wght-kursiv.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => {
    const alt = await c.match(e.request, { ignoreSearch: true });
    const neu = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => alt);
    return alt || neu;
  }));
});

// Jede Meldung muss sichtbar sein (sonst entzieht iOS die Erlaubnis). Gespeichert wird sie nur hier auf dem Handy.
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let m = null; try { m = e.data && e.data.json(); } catch {}
    if (!m || typeof m.t !== 'string') m = { t: '?', z: Date.now() };
    const x = m.t === 'anfrage' && m.x && typeof m.x === 'object' && /^[0-9a-f]{16}$/.test(String(m.x.a)) && typeof m.x.z === 'string'
      ? { a: m.x.a, z: m.x.z.slice(0, 300), u: String(m.x.u || '').slice(0, 120), k: String(m.x.k || '').slice(0, 80), g: String(m.x.g || '').slice(0, 200), n: String(m.x.n || '').slice(0, 40), t: +m.x.t || Date.now() } : null;
    const roh = m.x;
    m = { t: String(m.t).slice(0, 20), k: String(m.k || '').slice(0, 20), d: Math.round(+m.d || 0), z: +m.z || Date.now(), g: String(m.g || '').slice(0, 30), p: String(m.p || '').slice(0, 20), ...(m.h === 'i' ? { h: 'i' } : {}), an: Date.now(), ...(x ? { u: x.z.startsWith('datei:') ? 'Download: ' + x.u : x.u || x.z } : {}) };
    if (x) { // Bitte um Freigabe: die App holt sie beim nächsten Öffnen ab
      const ein = await LumenSpeicher.lesen('anfragenEingang', []);
      ein.push({ p: m.p, x }); await LumenSpeicher.schreiben('anfragenEingang', ein.slice(-30));
    }
    // Wochenbericht, der von selbst kam: die App holt ihn beim nächsten Öffnen ab und prüft das Siegel
    const wb1 = m.t === 'bericht' && roh && typeof roh.p === 'string' && /^[\w-]{20,2500}$/.test(roh.p) && /^[\w-]{10,40}$/.test(String(roh.s));
    if (wb1) {
      const ein = await LumenSpeicher.lesen('berichteEingang', []);
      ein.push({ p: m.p, x: { p: roh.p, s: roh.s } }); await LumenSpeicher.schreiben('berichteEingang', ein.slice(-30));
    }
    // Bitte um Hilfe: Zeit und, wenn sie mitkam, die Nummer. Die App holt beides beim nächsten Öffnen ab (dort hinter der PIN)
    const ruf = m.t === 'hilfe' ? { p: m.p, z: m.z, an: m.an, ...LumenSpeicher.nummer(roh) } : null;
    if (ruf) {
      const ein = await LumenSpeicher.lesen('hilferufEingang', []);
      ein.push(ruf); await LumenSpeicher.schreiben('hilferufEingang', ein.slice(-10));
    }
    const personen = await LumenSpeicher.lesen('personen', {});
    const sp = await LumenSpeicher.lesen('sprache', 'de'), wb = (self.LUMEN_BEGLEITER_T || {})[sp] || {};
    const n = (personen[m.p] && personen[m.p].name) || Object.values(personen)[0]?.name || wb['Deine Person'] || 'Deine Person';
    const liste = await LumenSpeicher.lesen('meldungen', []);
    liste.unshift(m); await LumenSpeicher.schreiben('meldungen', liste.slice(0, 200));
    const leben = await LumenSpeicher.lesen('leben', {});
    leben[m.p + '|' + m.g] = { p: m.p, g: m.g, z: m.z, ...(m.h ? { h: m.h } : {}) }; await LumenSpeicher.schreiben('leben', leben);
    const tx = LumenSpeicher.text(ruf ? { ...m, tipp: ruf.nr || personen[m.p]?.nr ? 'ruf' : 'schreiben' } : m, n, s => wb[s] ?? s);
    const zeit = new Date(m.z).toLocaleTimeString(({ de: 'de-CH', fr: 'fr-CH', it: 'it-CH', en: 'en-GB' })[sp] || 'de-CH', { hour: '2-digit', minute: '2-digit' });
    await self.registration.showNotification(tx.titel, { body: `${tx.text} (${zeit})`, icon: 'icon-192.png', badge: 'icon-64.png', tag: m.t === 'leben' ? 'leben-' + m.p : x ? 'anfrage-' + x.a : undefined, silent: !!tx.leise, requireInteraction: !!(x || ruf), data: { ziel: x ? './#anfrage/' + x.a : ruf ? './#hilferuf/' + encodeURIComponent(m.p) : wb1 ? './#berichte' : m.k === 'antragGesendet' ? './#entfernen' : './#meldungen' } });
    for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage({ meldung: true });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const ziel = new URL((e.notification.data && e.notification.data.ziel) || './#meldungen', self.registration.scope).href;
    for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) { if ('focus' in c) { await c.focus(); c.navigate && c.navigate(ziel).catch(() => {}); return; } }
    await self.clients.openWindow(ziel);
  })());
});
