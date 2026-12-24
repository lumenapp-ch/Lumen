// Beichte und geistliche Begleitung: Liste + Karte (Leaflet, Kartenbilder von OpenStreetMap wie im Karten-Werkzeug).
// Reihenfolge auf Wunsch: zuerst die Bistümer, die Piusbruderschaft am Schluss.
const REIHE = { bistum: 0, fssp: 1, icrsp: 2, fsspx: 3 };
// «In meiner Nähe» fragt den Standort einmal ab und rechnet die Entfernung hier auf dem Mac aus. Ein eingegebener Ort
// geht zur Ortssuche (Nominatim) über Lumen; die Liste der Orte selbst liegt in beichte-daten.js.
const D = window.LUMEN_BEICHTE, A = (c, a) => window.lumen && window.lumen.anlauf ? window.lumen.anlauf(c, a) : null;
const $ = id => document.getElementById(id);
const tr = s => (window.t ? window.t(s) : s);
// Während der Notfall-Pause bleibt der Browser zu: kurz sagen, warum sich die Webseite nicht öffnet
function notfallHinweis(r) {
  if (r !== 'notfall') return;
  let h = document.getElementById('notfallHinweis');
  if (!h) { h = document.createElement('div'); h.id = 'notfallHinweis'; h.setAttribute('role', 'status'); h.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;font-family:LumenText,-apple-system,BlinkMacSystemFont,sans-serif;width:max-content;max-width:min(520px,90vw);padding:13px 18px;border-radius:14px;background:#26304f;color:#fff;font-size:15px;line-height:1.4;box-shadow:0 8px 28px rgba(40,30,10,.3)'; document.documentElement.append(h); }
  h.textContent = tr('Webseiten öffnen sich erst nach der Notfall-Pause wieder. Anrufen kannst du schon jetzt.');
  clearTimeout(notfallHinweis.t); notfallHinweis.t = setTimeout(() => h.remove(), 6000);
}
const esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const BILDER = ['kirche-kerze', 'kirche-meer-von-kerzen', 'kirche-kirchenschiff', 'kirche-kathedrale-mit-glasfenster', 'kirche-opferkerzen'];
const tag = Math.floor(Date.now() / 864e5);
$('held').style.backgroundImage = `url("bilder/${BILDER[tag % BILDER.length]}.jpg")`;
$('stand').textContent = tr('Stand: {0}').replace('{0}', new Date(D.geprueft).toLocaleDateString(window.LUMEN_LOCALE || 'de-CH', { day: 'numeric', month: 'long', year: 'numeric' }));

const ICO = {
  tel: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  web: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  route: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>'
};
// Bistümer und Kathedralen in der gewählten Sprache (beichte-namen.js); wo keiner bekannt ist, bleibt der Name aus den Daten
const NR = { en: 0, fr: 1, it: 2 }[window.LUMEN_LANG], NAMEN = window.LUMEN_BEICHTE_NAMEN;
const inSprache = (art, x) => (NR !== undefined && x && (NAMEN[art][x] || [])[NR]) || x;
const ORTE = D.orte.map((o, i) => ({ ...o, i, name: o.a === 'bistum' ? inSprache('kathedrale', o.n) : o.n, bistum: inSprache('bistum', o.zus) }));
const SEITE = 20; // so viele Karten auf einmal, mehr auf Knopfdruck
let zeigen = SEITE;
// Länderwahl: einzelne Länder oder Gruppen. Ohne gespeicherte Wahl das eigene Land, sonst je nach App-Sprache.
const GRUPPEN = { dach: ['ch', 'de', 'at'] };
const HIER = String(window.LUMEN_LAND || '').toLowerCase();
const STANDARD = ORTE.some(o => o.l === HIER) ? HIER : { de: 'dach', fr: 'fr', it: 'it', en: '' }[window.LUMEN_LANG || 'de'] ?? 'dach';
const LAND = [...new Set([STANDARD, 'ch', 'de', 'at', 'fr', 'it', 'gb', 'ie', 'us', 'ca'])]; // Reihenfolge, solange kein Ort bekannt ist: das eigene Land zuerst
let art = '', land = STANDARD, von = null, akt = -1;
try { const g = localStorage.getItem('lumenBeichteLand'); if (g !== null) land = g; } catch {}
const imLand = o => !land || (GRUPPEN[land] ? GRUPPEN[land].includes(o.l) : o.l === land);
try { const v = JSON.parse(localStorage.getItem('lumenBeichteVon') || 'null'); if (v && isFinite(v.lat) && isFinite(v.lon)) von = v; } catch {}
const km = (a, b) => { const r = x => x * Math.PI / 180, dl = r(b.lat - a.lat), dn = r(b.lon - a.lon), h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const kmText = d => (d < 10 ? d.toFixed(1) : Math.round(d)) + ' km';

// ---------- Karte ----------
const map = L.map('karte', { zoomControl: true, attributionControl: true, worldCopyJump: false }).setView([48.5, 9.5], 6);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, referrerPolicy: 'no-referrer', minZoom: 5, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap-Mitwirkende</a>' }).addTo(map);
const ebene = L.layerGroup().addTo(map); let ichPin = null, pins = new Map();
function pinIcon(o, nr, an) {
  // Ohne Reihenfolge: kleine Punkte, damit die Übersicht ruhig bleibt; gewählt oder nummeriert: Nadel
  if (!nr && !an) return L.divIcon({ className: '', html: `<div class="punkt c-${o.a}"></div>`, iconSize: [14, 14], iconAnchor: [7, 7], popupAnchor: [0, -6] });
  return L.divIcon({ className: '', html: `<div class="pin c-${o.a}${an ? ' akt' : ''}"><span>${nr || ''}</span></div>`, iconSize: an ? [38, 38] : [30, 30], iconAnchor: an ? [19, 38] : [15, 30], popupAnchor: [0, -30] }); }

function gefiltert() {
  let L2 = ORTE.filter(o => (!art || o.a === art) && imLand(o));
  if (von) { L2.forEach(o => o.d = km(von, o)); L2.sort((a, b) => a.d - b.d); }
  else L2.sort((a, b) => (REIHE[a.a] - REIHE[b.a]) || LAND.indexOf(a.l) - LAND.indexOf(b.l) || a.name.localeCompare(b.name, window.LUMEN_LANG || 'de'));
  return L2;
}
// Eine Karte in der Liste; nr ist die Reihenfolge nach Entfernung
function karte(o, nr) {
  const k = document.createElement('div'); k.className = 'k' + (o.i === akt ? ' akt' : ''); k.setAttribute('role', 'listitem'); k.dataset.i = o.i; k.translate = false; // Namen und Adressen nicht nochmals übersetzen
  k.innerHTML = `<div class="ob">${nr ? `<span class="nr c-${o.a}">${nr}</span>` : ''}<div style="flex:1;min-width:0"><b>${esc(o.name)}</b><div class="adr">${o.bistum ? esc(o.bistum) + '<br>' : ''}${esc(o.adr)}${o.ungefaehr ? ' · ' + esc(tr('Punkt nur ungefähr')) : ''}</div><span class="tag t-${o.a}">${esc(tr(D.arten[o.a]))}</span></div>${von ? `<span class="km">${kmText(o.d)}</span>` : ''}</div><div class="kn"></div>`;
  const kn = k.querySelector('.kn');
  const knopf = (ico, text, fn) => { const b = document.createElement('button'); b.innerHTML = ICO[ico] + esc(tr(text)); b.onclick = e => { e.stopPropagation(); fn(); }; kn.append(b); };
  if (o.tel) knopf('tel', 'Anrufen', () => A('anrufen', o.tel));
  if (o.web) knopf('web', 'Webseite', async () => notfallHinweis(await A('oeffnen', o.web)));
  knopf('route', 'Route', async () => notfallHinweis(await A('route', o.a === 'bistum' ? o.n.split(',').reverse().join(' ').trim() : o.adr)));
  k.onclick = () => waehlen(o.i, true);
  return k;
}
function zeichnen(neuAusrichten, mehr) {
  if (!mehr) zeigen = SEITE;
  const L2 = gefiltert(), box = $('liste'); box.innerHTML = ''; ebene.clearLayers(); pins.clear();
  if (!von) box.innerHTML = `<div class="wo"><b>${esc(tr('Wo bist du?'))}</b><p>${esc(tr('Gib oben deinen Ort ein oder tippe auf «In meiner Nähe». Dann stehen hier die nächsten Kirchen und Kapellen.'))}</p></div>`;
  if (!L2.length) box.innerHTML += `<div class="leer">${esc(tr('Hier gibt es keine Einträge. Wähle oben einen anderen Filter.'))}</div>`;
  L2.forEach((o, n) => {
    const nr = von && n < zeigen ? n + 1 : '';
    if (n < zeigen) box.append(karte(o, nr));
    const m = L.marker([o.lat, o.lon], { icon: pinIcon(o, nr, o.i === akt), title: o.name, riseOnHover: true }).addTo(ebene);
    m.bindPopup(`<b>${esc(o.name)}</b><br>${esc(o.adr)}${von ? '<br>' + kmText(o.d) : ''}`);
    m.on('click', () => waehlen(o.i, false));
    pins.set(o.i, { m, o, nr });
  });
  if (L2.length > zeigen) { const b = document.createElement('button'); b.className = 'mehr'; b.textContent = tr('Mehr anzeigen'); b.onclick = () => { const erste = zeigen; zeigen += SEITE; zeichnen(false, true); const k = box.querySelectorAll('.k')[erste]; if (k) { k.tabIndex = -1; k.focus({ preventScroll: true }); } }; box.append(b); }
  if (von) { if (!ichPin) ichPin = L.marker([von.lat, von.lon], { icon: L.divIcon({ className: '', html: '<div class="ich"></div>', iconSize: [16, 16] }), interactive: false, zIndexOffset: -100 }).addTo(map); else ichPin.setLatLng([von.lat, von.lon]); }
  else if (ichPin) { map.removeLayer(ichPin); ichPin = null; }
  if (neuAusrichten) ausrichten(L2);
  vonZeile();
}
function ausrichten(L2) {
  if (!L2.length) return;
  if (von) { const nah = L2.slice(0, 5).map(o => [o.lat, o.lon]); nah.push([von.lat, von.lon]); map.fitBounds(L.latLngBounds(nah).pad(0.25), { maxZoom: 12 }); }
  else map.fitBounds(L.latLngBounds(L2.map(o => [o.lat, o.lon])).pad(0.08));
}
function waehlen(i, zurKarte) {
  const alt = pins.get(akt); akt = i;
  if (alt) alt.m.setIcon(pinIcon(alt.o, alt.nr, false));
  const p = pins.get(i); if (!p) return;
  p.m.setIcon(pinIcon(p.o, p.nr, true)); p.m.setZIndexOffset(1000);
  document.querySelectorAll('.k.akt').forEach(k => k.classList.remove('akt'));
  let k = document.querySelector(`.k[data-i="${i}"]`);
  // Auf der Karte angetippt, aber noch nicht in der kurzen Liste: zuoberst zeigen
  if (!k) { k = karte(p.o, p.nr); $('liste').prepend(k); }
  k.classList.add('akt'); if (!zurKarte) k.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  if (zurKarte) { map.flyTo([p.o.lat, p.o.lon], Math.max(map.getZoom(), 13), { duration: 0.6 }); p.m.openPopup(); }
}
function vonZeile() {
  const z = $('von');
  if (!von) { z.textContent = tr('{0} Orte in Europa und Nordamerika').replace('{0}', ORTE.length); return; }
  z.innerHTML = `${esc(tr('Sortiert nach Entfernung von'))} <b>${esc(von.name)}</b> <button id="vonWeg">${esc(tr('Zurücksetzen'))}</button>`;
  $('vonWeg').onclick = () => { von = null; try { localStorage.removeItem('lumenBeichteVon'); } catch {} akt = -1; zeichnen(true); };
}
function setzeVon(v) { von = v; land = ''; $('land').value = ''; // mit Standort zählt die Entfernung, nicht das Land
  try { localStorage.setItem('lumenBeichteVon', JSON.stringify(v)); } catch {} akt = -1; zeichnen(true); }

// ---------- Ort eingeben ----------
async function suchen() {
  const q = $('q').value.trim(); if (!q) { $('q').focus(); return; }
  $('suchen').disabled = true; $('von').textContent = tr('Suche …');
  const r = await A('ort', q); $('suchen').disabled = false;
  if (r && isFinite(r.lat) && isFinite(r.lon)) setzeVon({ lat: +r.lat, lon: +r.lon, name: r.name || q });
  else { vonZeile(); $('von').textContent = r && r.offline ? tr('Ohne Internet findet Lumen den Ort nicht. Versuch es später nochmals.') : tr('Diesen Ort hat Lumen nicht gefunden. Versuch es mit der PLZ oder einer grösseren Stadt.'); }
}
$('suchen').onclick = suchen;
$('q').onkeydown = e => { if (e.key === 'Enter') suchen(); };

// ---------- In meiner Nähe ----------
$('nah').onclick = () => {
  if (!navigator.geolocation) { $('von').textContent = tr('Dein Standort ist auf diesem Mac nicht verfügbar. Gib einen Ort ein.'); return; }
  $('nah').disabled = true; $('von').textContent = tr('Standort wird bestimmt …');
  navigator.geolocation.getCurrentPosition(p => { $('nah').disabled = false; setzeVon({ lat: p.coords.latitude, lon: p.coords.longitude, name: tr('deinem Standort') }); },
    () => { $('nah').disabled = false; $('von').textContent = tr('Lumen darf deinen Standort nicht sehen. Erlaube es in den Systemeinstellungen unter Datenschutz › Ortungsdienste, oder gib einen Ort ein.'); },
    { timeout: 15000, maximumAge: 600000 });
};

// ---------- Filter ----------
for (const b of document.querySelectorAll('#filter .pill')) b.onclick = () => { art = b.dataset.a; document.querySelectorAll('#filter .pill').forEach(x => x.classList.toggle('on', x === b)); zeichnen(true); };
$('land').value = land; if ($('land').value !== land) { land = ''; $('land').value = ''; }
$('land').onchange = () => { land = $('land').value; try { localStorage.setItem('lumenBeichteLand', land); } catch {} zeichnen(true); };

zeichnen(false);
requestAnimationFrame(() => { map.invalidateSize(); ausrichten(gefiltert()); });
window.addEventListener('resize', () => map.invalidateSize());

// Knopf «Ausrichtung ändern» (ohne onclick-Attribut, wegen der Schutzregeln der Seite)
document.querySelectorAll('[data-seite]').forEach(b => b.addEventListener('click', () => window.lumen && window.lumen.ui && window.lumen.ui('seite', b.dataset.seite)));
