// Läuft in der Welt der Webseite selbst (nicht im abgeschirmten Lumen-Teil), bevor die Seite eigene Skripte startet.
// Webseiten bauen Teile oft als «Shadow DOM» (z. B. das neue Reddit). Dort wirkt das Verwisch-CSS des Dokuments nicht,
// und Lumen sah die Bilder darin gar nicht. Darum: jeder Schattenbereich bekommt sofort das Verwisch-CSS (Bilder bleiben
// unscharf, bis Lumen sie geprüft hat) und wird für Lumen lesbar («open»), damit die Prüfung hineinschauen kann (21.12.).
// Eingebaut als Text in die Seite (Mac: build/content-preload-src.js, iPhone: BrowserModel.swift), mit dem CSS als Argument.
module.exports = function lumenSchatten(CSS) {
  if (window.__lumenSchatten) return;
  window.__lumenSchatten = true;
  let blatt = null;
  try { blatt = new CSSStyleSheet(); blatt.replaceSync(CSS); } catch (e) { blatt = null; }
  const P = typeof ShadowRoot !== 'undefined' && ShadowRoot.prototype;
  const d = P && Object.getOwnPropertyDescriptor(P, 'adoptedStyleSheets');
  if (blatt && d && d.set && d.get) {
    // Setzt die Seite ihre eigenen Stile (Lit, Stencil …), bleibt das Lumen-Blatt dabei
    Object.defineProperty(P, 'adoptedStyleSheets', {
      configurable: true, enumerable: d.enumerable, get() { return d.get.call(this); },
      set(v) { const a = Array.from(v || []); if (!a.includes(blatt)) a.push(blatt); d.set.call(this, a); }
    });
  }
  const orig = Element.prototype.attachShadow;
  if (!orig) return;
  Object.defineProperty(Element.prototype, 'attachShadow', {
    configurable: true, writable: true,
    value: function attachShadow(init) {
      // Menschen-Prüfung (Cloudflare Turnstile, hCaptcha): ihr Prüffeld bleibt geschlossen, sonst lässt sie nicht durch (21.12.).
      // Keine Lücke: Das Verwisch-CSS gilt auch dort, und was Lumen nicht prüfen kann, bleibt für immer unscharf.
      const zu = init && init.mode === 'closed' && /https:\/\/(challenges\.cloudflare\.com|js\.hcaptcha\.com)\//.test(String(new Error().stack));
      const r = orig.call(this, zu ? init : Object.assign({}, init, { mode: 'open' }));
      if (blatt && d && d.set) { try { d.set.call(r, [blatt]); } catch (e) {} }
      return r;
    }
  });
};
