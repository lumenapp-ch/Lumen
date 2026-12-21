// navigator.userAgentData wie in Chrome: zur Marke «Chromium» kommt «Google Chrome» (gleich wie in den Kopfzeilen, main.js chromeMarke).
// Nicht auf der Google-Anmeldung: dort meldet sich Lumen als Firefox (lib/anmeldung.js).
module.exports = function kennung() {
  if (!/^https?:$/.test(location.protocol) || require('../lib/anmeldung.js').googleAnmeldung(location.href)) return;
  try {
    require('electron').contextBridge.executeInMainWorld({ func: function () {
      if (typeof NavigatorUAData === 'undefined') return;
      const P = NavigatorUAData.prototype, d = Object.getOwnPropertyDescriptor(P, 'brands');
      const dazu = (liste, voll) => {
        if (!Array.isArray(liste) || liste.some(b => b.brand === 'Google Chrome')) return liste;
        const c = liste.find(b => b.brand === 'Chromium');
        return c ? [...liste, { brand: 'Google Chrome', version: c.version }] : liste;
      };
      if (d && d.get) {
        const lesen = d.get;
        Object.defineProperty(P, 'brands', { configurable: true, enumerable: d.enumerable, get: { brands() { return Object.freeze(dazu(lesen.call(this))); } }.brands });
      }
      const hev = P.getHighEntropyValues;
      if (hev) P.getHighEntropyValues = { getHighEntropyValues(h) {
        return hev.call(this, h).then(r => { if (r) { if (r.brands) r.brands = dazu(r.brands); if (r.fullVersionList) r.fullVersionList = dazu(r.fullVersionList); } return r; });
      } }.getHighEntropyValues;
      const tj = P.toJSON;
      if (tj) P.toJSON = { toJSON() { const r = tj.call(this); if (r && r.brands) r.brands = dazu(r.brands); return r; } }.toJSON;
    } });
  } catch (e) {}
};
