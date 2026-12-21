// Menschen-Prüfungen («Bestätigen Sie, dass Sie ein Mensch sind»: Cloudflare, hCaptcha, reCAPTCHA, DataDome, Arkose).
// Sie erkennen, wenn ein Browser ihre Umgebung verändert, und lassen dann nicht durch. Lumen löst oder umgeht sie nie,
// es verändert sie nur nicht mehr: in den Prüffeldern bleibt alles, wie Chromium es liefert (21.12.).
// Wird im Hauptprozess und im Seiten-Preload (gebündelt) gebraucht: nur reines JavaScript.
const RAHMEN = /^https:\/\/(challenges\.cloudflare\.com|([a-z0-9-]+\.)*hcaptcha\.com|www\.recaptcha\.net|www\.google\.com\/recaptcha|geo\.captcha-delivery\.com|([a-z0-9-]+\.)*arkoselabs\.com|([a-z0-9-]+\.)*funcaptcha\.com)(\/|$)/i;
// Rahmen eines Prüfdienstes. Leere Unterrahmen (about:blank) erben den Ursprung ihres Erstellers: dann zählt dieser.
function pruefRahmen(url, ursprung) {
  url = String(url || '');
  return RAHMEN.test(/^(about|blob):/i.test(url) ? String(ursprung || '') + '/' : url);
}
// Ganze Prüfseite von Cloudflare («Sicherheitsüberprüfung wird durchgeführt»): Cloudflare kennzeichnet sie selbst mit
// diesem Antwortkopf. Eine fremde Seite könnte ihn fälschen, darum blendet Lumen dort alle Bilder aus (PRUEFSEITE_CSS).
function istPruefseite(status, kopf) {
  if (!(status === 403 || status === 503 || status === 429) || !kopf) return false;
  const k = Object.keys(kopf).find(x => x.toLowerCase() === 'cf-mitigated');
  return !!k && [].concat(kopf[k]).some(v => String(v).trim().toLowerCase() === 'challenge');
}
// Als Benutzer-Stil eingefügt: gilt auch in geschlossenen Schattenbereichen, und die Seite kann ihn nicht überschreiben.
const PRUEFSEITE_CSS = `img,picture,video,canvas,object,embed,svg image,input[type="image"]{opacity:0!important;filter:blur(40px)!important}
*,*::before,*::after,*::marker{background-image:none!important;border-image-source:none!important;-webkit-mask-image:none!important;mask-image:none!important;list-style-image:none!important}
*{content:normal!important}
*::before,*::after,*::marker{filter:blur(40px)!important}`;
module.exports = { pruefRahmen, istPruefseite, PRUEFSEITE_CSS };
