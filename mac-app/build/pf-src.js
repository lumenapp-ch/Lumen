// Mein Profil auf Webseiten: Adresse und Zahlungsangaben mit einem Tipp einfüllen.
// Adresse direkt, Zahlungsangaben erst nach Bestätigung (Touch ID oder Rückfrage). Die Kartenprüfnummer speichert Lumen nie.
const { ipcRenderer } = require('electron');
const lt = require('./lt.js');
const call = (cmd, arg) => ipcRenderer.invoke('pf', cmd, arg).catch(() => null);
const CSS = `:host{all:initial}
.chip{position:absolute;z-index:2147483646;display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:14px;background:#26304f;color:#fff;font:600 12px -apple-system,BlinkMacSystemFont,Helvetica,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;border:0;white-space:nowrap}
.chip:hover{background:#34416b}`;
// Feldart erkennen: zuerst autocomplete, dann Name, ID, Platzhalter und Beschriftung
const ARTEN = [
  ['cc-csc', /cvc|cvv|csc|pr(ü|ue)fnummer|security.?code|sicherheitscode/i],
  ['cc-number', /card.?num|kartennummer|cc.?num|credit.?card|kreditkarte(n)?nummer|^cardnumber$/i],
  ['cc-name', /card.?holder|karteninhaber|name.?on.?card|name auf der karte|cc.?name/i],
  ['cc-exp-month', /exp.*(month|monat|mm\b)|ablauf.*monat|cc.?month/i],
  ['cc-exp-year', /exp.*(year|jahr|yy)|ablauf.*jahr|cc.?year/i],
  ['cc-exp', /expir|ablauf|g(ü|ue)ltig bis|valid.?thru|mm\s*\/\s*(yy|jj)/i],
  ['iban', /iban/i],
  ['kontoinhaber', /kontoinhaber|account.?holder/i],
  ['email', /e-?mail/i],
  ['tel', /tel|phone|mobil|handy|natel/i],
  ['given-name', /vorname|first.?name|fname|given/i],
  ['family-name', /nachname|last.?name|lname|surname|family.?name|familienname/i],
  ['postal-code', /plz|zip|postal|postleitzahl/i],
  ['address-line2', /zusatz|address.?2|line.?2|adresszusatz|c\/o/i],
  ['street-address', /stra(ss|ß)e|street|address.?1|line.?1|adresse|address/i],
  ['address-level2', /\bort\b|city|stadt|town|wohnort|locality|^ort/i],
  ['country', /\bland\b|country/i],
  ['name', /^(name|full.?name|vollst(ä|ae)ndiger name|ihr name)$/i]
];
const AC = { 'given-name': 'given-name', 'family-name': 'family-name', name: 'name', email: 'email', tel: 'tel', 'tel-national': 'tel', 'street-address': 'street-address', 'address-line1': 'street-address', 'address-line2': 'address-line2', 'postal-code': 'postal-code', 'address-level2': 'address-level2', country: 'country', 'country-name': 'country', 'cc-name': 'cc-name', 'cc-number': 'cc-number', 'cc-exp': 'cc-exp', 'cc-exp-month': 'cc-exp-month', 'cc-exp-year': 'cc-exp-year', 'cc-csc': 'cc-csc' };
const ZAHLUNG = ['cc-number', 'cc-name', 'cc-exp', 'cc-exp-month', 'cc-exp-year', 'iban', 'kontoinhaber'];
function label(el) {
  let t = '';
  if (el.id) { try { const l = document.querySelector('label[for="' + CSS_escape(el.id) + '"]'); if (l) t += ' ' + l.textContent; } catch {} }
  const p = el.closest('label'); if (p) t += ' ' + p.textContent;
  return t.slice(0, 120);
}
const CSS_escape = s => (window.CSS && CSS.escape ? CSS.escape(s) : s.replace(/"/g, '\\"'));
function art(el) {
  if (!el || !/^(INPUT|SELECT)$/.test(el.tagName)) return null;
  if (el.tagName === 'INPUT' && !/^(text|email|tel|number|search|)$/.test(el.type)) return null;
  const ac = String(el.autocomplete || '').toLowerCase().split(/\s+/).pop();
  if (AC[ac]) return AC[ac];
  if (el.type === 'email') return 'email';
  if (el.type === 'tel') return 'tel';
  const t = [el.name, el.id, el.placeholder, el.getAttribute('aria-label'), label(el)].filter(Boolean).join(' ');
  if (/such|search|suche|captcha|code|gutschein|coupon|passw/i.test(t) && !/postal|plz|zip/i.test(t)) return null;
  for (const [a, re] of ARTEN) if (re.test(t)) return a;
  return null;
}
// Nur Felder, die man wirklich sieht (21.12.): Seiten verstecken sonst Felder für Telefon oder Adresse ausserhalb des Bildes,
// durchsichtig oder abgedeckt, und bekommen beim Ausfüllen mehr, als die Person sieht.
const visible = el => {
  const r = el.getBoundingClientRect();
  if (r.width <= 20 || r.height <= 8) return false;
  if (r.right < 0 || r.left > innerWidth || r.top + scrollY < 0) return false; // seitlich oder oben ausserhalb der Seite
  for (let e = el, i = 0; e && e.nodeType === 1 && i < 40; e = e.parentElement, i++) {
    const cs = getComputedStyle(e);
    if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.3) return false;
    if (cs.clipPath && cs.clipPath !== 'none' && /inset\(\s*(50|100)%|circle\(\s*0/.test(cs.clipPath)) return false;
    if (cs.clip && /rect\(\s*0(px)?,?\s*0(px)?,?\s*0(px)?,?\s*0(px)?\s*\)/.test(cs.clip)) return false;
  }
  if (r.top >= 0 && r.bottom <= innerHeight) { // im Bild: liegt etwas darüber?
    const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (t && t !== el && !el.contains(t) && !/^LUMEN-/.test(t.tagName) && !(t.tagName === 'LABEL' && t.control === el) && !(el.labels && [...el.labels].includes(t))) return false;
  }
  return true;
};
function setVal(el, v) {
  if (v == null || v === '') return;
  if (el.tagName === 'SELECT') {
    const s = String(v).toLowerCase();
    const o = [...el.options].find(o => o.value.toLowerCase() === s || o.textContent.trim().toLowerCase() === s) || [...el.options].find(o => o.textContent.trim().toLowerCase().startsWith(s) || o.value.toLowerCase() === s.replace(/^0/, ''));
    if (!o) return; el.value = o.value;
  } else {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  el.dispatchEvent(new Event('change', { bubbles: true }));
}
let root = null, chip = null, hat = null;
function ui() {
  if (root) return root;
  const h = document.createElement('lumen-pf'); h.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;z-index:2147483647';
  root = h.attachShadow({ mode: 'closed' }); const st = document.createElement('style'); st.textContent = CSS; root.append(st);
  document.documentElement.append(h); return root;
}
function felder(scope) { return [...(scope || document).querySelectorAll('input,select')].filter(visible).map(el => [el, art(el)]).filter(([, a]) => a && a !== 'cc-csc'); }
// Ist der Knopf wirklich zu sehen? Der Browser prüft selbst, ob die Seite ihn durchsichtig macht, verschiebt oder etwas
// darüber legt. War er nicht mindestens eine halbe Sekunde lang ganz sichtbar, fragt Lumen beim Klick zuerst nach.
const SICHTBAR_AB = 500;
let sichtbarSeit = 0, waechter = null;
function beobachten(b) {
  if (waechter) waechter.disconnect();
  sichtbarSeit = 0;
  waechter = new IntersectionObserver(l => {
    const e = l[l.length - 1], da = e.isVisible && e.intersectionRatio > 0.95;
    sichtbarSeit = da ? sichtbarSeit || performance.now() : 0;
  }, { threshold: [0, 0.5, 0.96, 1], trackVisibility: true, delay: 100 });
  waechter.observe(b);
}
const gutSichtbar = () => sichtbarSeit > 0 && performance.now() - sichtbarSeit >= SICHTBAR_AB;
async function ausfuellen(el, zahlung) {
  const scope = el.form || document;
  const f = felder(scope).filter(([x, a]) => zahlung ? ZAHLUNG.includes(a) : !ZAHLUNG.includes(a));
  const d = await call(zahlung ? 'zahlung' : 'adresse', { sichtbar: gutSichtbar() });
  if (!d) return;
  for (const [x, a] of f) {
    if (x.value && x !== el) continue; // schon Ausgefülltes nicht überschreiben
    let v = d[a];
    if (a === 'name') v = [d['given-name'], d['family-name']].filter(Boolean).join(' ');
    if (a === 'cc-exp' && d['cc-exp-month']) v = d['cc-exp-month'] + '/' + String(d['cc-exp-year'] || '').slice(-2);
    if (a === 'cc-exp-year' && x.tagName === 'SELECT' && v && String(v).length === 2) v = '20' + v;
    setVal(x, v);
  }
  if (chip) { chip.remove(); chip = null; }
}
async function zeigen(el) {
  const a = art(el); if (!a || a === 'cc-csc') return;
  if (hat === null) hat = (await call('hat')) || {};
  const zahlung = ZAHLUNG.includes(a);
  if (zahlung ? !hat.zahlung : !hat.adresse) return;
  const r = ui(); if (chip) chip.remove();
  chip = document.createElement('button'); chip.className = 'chip';
  chip.textContent = lt(zahlung ? '💳 Zahlungsangaben einfüllen' : '👤 Mit meinem Profil ausfüllen');
  chip.onmousedown = ev => { ev.preventDefault(); ev.stopPropagation(); if (ev.isTrusted) ausfuellen(el, zahlung); };
  r.append(chip); beobachten(chip);
  const rc = el.getBoundingClientRect();
  chip.style.left = Math.max(4, rc.left + scrollX) + 'px'; chip.style.top = (rc.bottom + scrollY + 4) + 'px';
}
if (/^https:$/.test(location.protocol)) {
  document.addEventListener('focusin', e => { zeigen(e.target); }, true);
  document.addEventListener('focusout', () => setTimeout(() => { if (chip && !(document.activeElement && art(document.activeElement))) { chip.remove(); chip = null; } }, 200), true);
}
