// Ersetzt für die Bilder der Einführung die Verbindung zur App: feste Uhrzeit, Beispielperson «Lukas», Daten aus daten.json.
// bilder.js setzt vorher window.__E = { sprache, ausrichtung, ios, seite, daten }.
{
  const { sprache, ausrichtung, ios, seite, daten } = window.__E;
  const E = Date, t0 = new E(2026, 11, 24, 13, 5).getTime(), r0 = E.now();
  window.Date = class extends E { constructor(...a) { a.length ? super(...a) : super(t0 + E.now() - r0); } static now() { return t0 + E.now() - r0; } };
  const m = {}; Object.defineProperty(window, 'localStorage', { value: { getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } } });
  const look = { ...daten.look, sprache, ausrichtung, thema: ios ? 'weiss' : 'creme' }, D = daten[seite] || {};
  const antwort = (art, cmd, arg) => {
    if (art === 'look') return look;
    if (art === 'wetter' && cmd === 'kurz' || cmd === 'wetter') return { ort: 'Bern', temp: 3, text: 'Bewölkt' };
    if (cmd === 'leiste') return ['tagebuch', 'programm', 'aufgaben', 'notizen', 'kalender', 'mail'];
    const k = art + '|' + cmd + '|', da = k + JSON.stringify(arg ?? null);
    const r = da in D ? D[da] : D[Object.keys(D).find(x => x.startsWith(k))];
    return r == null ? null : JSON.parse(JSON.stringify(r));
  };
  if (ios) {
    window.webkit = { messageHandlers: { lumenui: { postMessage: async o => antwort(o.kind, o.cmd, o.arg) } } };
    new MutationObserver((_, o) => { if (document.documentElement) { document.documentElement.classList.add('ios-nativ'); o.disconnect(); } }).observe(document, { childList: true });
  } else {
    window.lumenStart = new Proxy({}, { get: (_, c) => ['then', 'zwischenfrage', 'vpFrage', 'ermutigung'].includes(c) ? undefined : async a => antwort('start', c, a) });
    window.lumenLook = { look: async () => look, onChange() {} };
    window.lumen = new Proxy({}, { get: (_, art) => art === 'then' ? undefined : art === 'on' ? () => {} : async (c, a) => antwort(art, c, a) });
  }
}
