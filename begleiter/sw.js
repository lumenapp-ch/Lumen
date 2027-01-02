// Offline: die wenigen Dateien des Begleiters zwischenspeichern; neue Version lädt im Hintergrund nach.
// Dazu Sofort-Meldungen: Lumen schickt sie verschlüsselt über den Mitteilungsdienst des Handys hierher.
importScripts('speicher.js', 'sprachen.js');
const V = 'begleiter-27';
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
    const r = await LumenSpeicher.empfangen(m, LumenSpeicher), { x, ruf } = r; m = r.m;
    const personen = await LumenSpeicher.lesen('personen', {});
    const sp = await LumenSpeicher.lesen('sprache', 'de'), wb = (self.LUMEN_BEGLEITER_T || {})[sp] || {};
    const n = (personen[m.p] && personen[m.p].name) || Object.values(personen)[0]?.name || wb['Deine Person'] || 'Deine Person';
    const tx = LumenSpeicher.text(ruf ? { ...m, tipp: ruf.nr || personen[m.p]?.nr ? 'ruf' : 'schreiben' } : m, n, s => wb[s] ?? s);
    const zeit = new Date(m.z).toLocaleTimeString(({ de: 'de-CH', fr: 'fr-CH', it: 'it-CH', en: 'en-GB' })[sp] || 'de-CH', { hour: '2-digit', minute: '2-digit' });
    await self.registration.showNotification(tx.titel, { body: `${tx.text} (${zeit})`, icon: 'icon-192.png', badge: 'icon-64.png', tag: m.t === 'leben' ? 'leben-' + m.p : x ? 'anfrage-' + x.a : undefined, silent: !!tx.leise, requireInteraction: !!(x || ruf), data: { ziel: './' + r.ziel } });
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
