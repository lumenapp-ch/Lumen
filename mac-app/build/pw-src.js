// Passwortspeicher auf Webseiten: anbieten zu speichern, mit einem Tipp ausfüllen.
// Läuft in der isolierten Welt des Preloads; Knöpfe liegen in einem geschlossenen Shadow-DOM.
const { ipcRenderer } = require('electron');
const lt = require('./lt.js');
const call = (cmd, arg) => ipcRenderer.invoke('pw', cmd, arg).catch(() => null);
const CSS = `
:host{all:initial}
.chip{position:absolute;z-index:2147483646;display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:14px;background:#26304f;color:#fff;font:600 12px -apple-system,BlinkMacSystemFont,Helvetica,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;border:0;white-space:nowrap}
.chip:hover{background:#34416b}
.menu{position:absolute;z-index:2147483647;background:#fffdf9;border:1px solid #eadfcd;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.18);padding:6px;font:13px -apple-system,BlinkMacSystemFont,Helvetica,sans-serif;color:#26304f;min-width:200px}
.menu button{display:block;width:100%;text-align:left;background:none;border:0;padding:8px 10px;border-radius:8px;font:inherit;color:inherit;cursor:pointer}
.menu button:hover{background:#f6ead2}
.toast{position:fixed;right:18px;top:12px;z-index:2147483647;width:380px;box-sizing:border-box;background:#fffdf9;border:1px solid #eadfcd;border-radius:16px;box-shadow:0 18px 44px rgba(0,0,0,.22);padding:18px;font:14px/1.45 -apple-system,BlinkMacSystemFont,Helvetica,sans-serif;color:#26304f;animation:ein .25s ease-out}
@keyframes ein{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.toast{animation:none}}
.toast b{display:block;font-size:16px;margin-bottom:6px}
.toast small{color:#8a7a5f;display:block}
@media (max-width:520px){.toast{left:8px;right:8px;width:auto;top:auto;bottom:10px;border-radius:20px;padding:20px 18px}.toast .row button{flex:1;padding:11px 8px;font-size:15px}.toast b{font-size:17px}}
.toast .x{position:absolute;top:10px;right:12px;border:0;background:none;color:#8a7a5f;font-size:18px;cursor:pointer;padding:2px 6px}
.row{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
.row button{border:1px solid #e2cfa6;background:#fff;color:#a8781f;border-radius:10px;padding:7px 10px;font:600 13px -apple-system,BlinkMacSystemFont,Helvetica,sans-serif;cursor:pointer}
.row button.p{background:#a8781f;border-color:#a8781f;color:#fff}`;
let host = null, root = null;
function ui() {
  if (root) return root;
  host = document.createElement('lumen-pw'); host.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;z-index:2147483647';
  root = host.attachShadow({ mode: 'closed' });
  const st = document.createElement('style'); st.textContent = CSS; root.append(st);
  document.documentElement.append(host);
  return root;
}
const visible = el => { const r = el.getBoundingClientRect(); return r.width > 20 && r.height > 8 && getComputedStyle(el).visibility !== 'hidden'; };
function userFieldFor(pw) {
  const scope = pw.form || document;
  const inputs = [...scope.querySelectorAll('input')].filter(i => /^(text|email|tel|)$/.test(i.type) && visible(i));
  const before = inputs.filter(i => pw.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_PRECEDING);
  return before.pop() || inputs.find(i => /user|mail|login|name|konto/i.test(i.name + i.id + i.autocomplete)) || null;
}
function setVal(el, v) {
  const proto = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  proto.set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
}
let chip = null, menu = null, chipFor = null, accounts = null;
function closeMenu() { if (menu) { menu.remove(); menu = null; } }
function place(el, target) { // rechts neben dem Passwortfeld, sonst darunter
  const r = target.getBoundingClientRect(), w = el.offsetWidth || 200, h = el.offsetHeight || 26;
  if (r.right + 8 + w < innerWidth - 4) { el.style.left = (r.right + scrollX + 8) + 'px'; el.style.top = (r.top + scrollY + (r.height - h) / 2) + 'px'; }
  else { el.style.left = Math.max(4, r.right + scrollX - w) + 'px'; el.style.top = (r.bottom + scrollY + 6) + 'px'; }
}
async function fill(pw, a) {
  const v = await call('fill', { id: a.id }); if (!v) return;
  const u = userFieldFor(pw), name = v.pw ? v.user : a.user; // Android: Name erst nach der Bestätigung
  if (u && name) setVal(u, name);
  setVal(pw, v.pw || v); closeMenu(); if (chip) { chip.remove(); chip = null; }
}
function newPwFields() { return [...document.querySelectorAll('input[type=password]')].filter(visible); }
async function scan() {
  const pws = newPwFields();
  if (!pws.length) { if (chip) { chip.remove(); chip = null; } return; }
  const isNew = pws.length >= 2 || pws.some(p => /new-password/.test(p.autocomplete));
  const pw = pws[0];
  if (chip && chipFor === pw && chip.isConnected) { place(chip, pw); return; }
  if (accounts === null) accounts = (await call('for')) || [];
  const r = ui(); if (chip) chip.remove();
  chip = document.createElement('button'); chip.className = 'chip'; chipFor = pw;
  if (accounts.length && !isNew) {
    chip.textContent = '🔑 ' + (accounts.length === 1 ? lt('Anmelden als {0}', accounts[0].user || 'gespeichert') : lt('Gespeicherte Anmeldung wählen'));
    chip.onclick = ev => {
      ev.preventDefault(); ev.stopPropagation();
      if (accounts.length === 1) return fill(pw, accounts[0]);
      closeMenu(); menu = document.createElement('div'); menu.className = 'menu';
      for (const a of accounts) { const b = document.createElement('button'); b.textContent = a.user || lt('(ohne Benutzername)'); b.onclick = () => fill(pw, a); menu.append(b); }
      r.append(menu); const cr = chip.getBoundingClientRect(); menu.style.top = (cr.bottom + scrollY + 4) + 'px'; menu.style.left = (cr.left + scrollX) + 'px';
    };
  } else if (isNew) {
    chip.textContent = lt('🔑 Starkes Passwort vorschlagen');
    chip.onclick = async ev => { ev.preventDefault(); ev.stopPropagation(); const g = await call('gen'); if (!g) return; for (const p of pws) setVal(p, g); chip.textContent = lt('🔑 Vorgeschlagen. Lumen bietet das Speichern an.'); };
  } else { chip.remove(); chip = null; return; }
  r.append(chip); place(chip, pw);
}
let offen = null;
function toast(o) {
  const r = ui(); if (offen) offen.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'dialog'); offen = t;
  const b = document.createElement('b'); b.textContent = lt(o.state === 'changed' ? '🔑 Passwort aktualisieren?' : '🔑 Passwort sichern?');
  const sm = document.createElement('small'); sm.textContent = o.host + (o.user ? ' · ' + o.user : '');
  const sm2 = document.createElement('small'); sm2.textContent = lt(o.bio ? 'Verschlüsselt nur auf diesem Gerät. Nächstes Mal füllt Lumen es nach Touch ID aus.' : 'Verschlüsselt nur auf diesem Gerät. Nächstes Mal füllt Lumen es mit einem Tipp aus.');
  const row = document.createElement('div'); row.className = 'row';
  const zu = () => { t.remove(); if (offen === t) offen = null; };
  const mk = (txt, action, p) => { const x = document.createElement('button'); x.textContent = lt(txt); if (p) x.className = 'p'; x.onclick = async () => { await call('decide', { token: o.token, action }); zu(); }; return x; };
  row.append(mk(o.state === 'changed' ? 'Aktualisieren' : 'Sichern', 'save', true), mk('Nicht jetzt', 'later'));
  if (o.state === 'new') row.append(mk('Nie für diese Seite', 'never'));
  const x = document.createElement('button'); x.className = 'x'; x.textContent = '×'; x.title = lt('Nicht jetzt'); x.onclick = () => { call('decide', { token: o.token, action: 'later' }); zu(); };
  t.append(x, b, sm, sm2, row); r.append(t);
  setTimeout(() => t.isConnected && zu(), 120000);
}
let lastOffer = '', snap = null;
async function offer(user, pw) {
  const key = user + '\u0000' + pw; if (key === lastOffer) return; lastOffer = key; snap = null;
  const o = await call('offer', { user, pw });
  if (o && o.token) toast(o);
}
function capture(form) {
  const pws = [...(form || document).querySelectorAll('input[type=password]')].filter(p => p.value);
  if (!pws.length) return;
  const pw = pws[pws.length - 1].value, u = userFieldFor(pws[0]), user = u ? u.value.trim() : '';
  return offer(user, pw);
}
// Zweistufige Anmeldung (erst Name, dann Passwort): den Namen aus dem ersten Schritt merken
function merkeName(scope) {
  if (newPwFields().length) return;
  const f = [...(scope || document).querySelectorAll('input')].find(i => visible(i) && i.value.trim() && (/^(email)$/.test(i.type) || /username|email/.test(i.autocomplete) || (/^(text|tel|)$/.test(i.type) && /user|mail|login|konto|account|ident/i.test(i.name + i.id))));
  if (f) call('merke', { user: f.value.trim() });
}
// Seiten ohne echtes Formular: zuletzt getipptes Passwort merken und anbieten, wenn das Feld verschwindet oder die Seite wechselt
function merkeSnap(el) {
  if (!el || el.type !== 'password') return;
  if (!el.value) { snap = null; return; }
  const u = userFieldFor(el); snap = { user: u ? u.value.trim() : '', pw: el.value };
}
function init() {
  document.addEventListener('submit', e => { capture(e.target); merkeName(e.target); }, true);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button,input[type=submit],[role=button]'); if (b && newPwFields().some(p => p.value)) capture(b.form || null); else if (b) merkeName(b.form || null); if (menu && !e.composedPath().includes(host)) closeMenu(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.type === 'password') capture(e.target.form || null); else if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT') merkeName(e.target.form || null); }, true);
  document.addEventListener('input', e => merkeSnap(e.target), true);
  window.addEventListener('pagehide', () => { if (snap) offer(snap.user, snap.pw); });
  let t = null; const deb = () => { clearTimeout(t); t = setTimeout(() => { if (snap && !newPwFields().length) offer(snap.user, snap.pw); scan(); }, 400); };
  new MutationObserver(deb).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', deb); scan();
  call('pending').then(o => { if (o && o.token) toast(o); });
}
if (/^https?:$/.test(location.protocol)) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
}
