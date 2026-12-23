// Hinweis in Dateitresor, Passwörtern und Haushaltsbuch: Der Schlüssel bleibt auf diesem Gerät. Ohne Sicherung
// oder Abgleich lassen sich diese Daten auf einem neuen Gerät nicht öffnen. Gehört in <div id="sicherhinweis">.
(async () => {
  'use strict';
  const box = document.getElementById('sicherhinweis'), k = window.lumen;
  if (!box || !k || !k.umzug) return;
  const TAG = 864e5, ALT = 60, SPAETER = 30;                     // Tage: Sicherung gilt als alt, «Später» schweigt
  const iphone = !!window.lumenIOS, kind = document.documentElement.classList.contains('kind');
  const seite = location.pathname.split('/').pop().replace('.html', ''), merk = 'lumenSicherSpaeter'; // «Später» gilt für alle Seiten zugleich
  const T = s => (window.t ? window.t(s) : s);
  const css = document.createElement('style');
  css.textContent = `#sicherhinweis{margin:0 0 14px;font-size:13px;line-height:1.5}#sicherhinweis.leise{color:var(--mut);font-size:12.5px}
#sicherhinweis.laut{background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:9px 14px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}
#sicherhinweis b{font-size:13.5px}#sicherhinweis .warum{background:none;border:0;padding:0;color:var(--acc);font-weight:700;font-size:13px}#sicherhinweis.laut p{flex-basis:100%;order:9}#sicherhinweis p{margin:0;color:inherit;font-size:inherit}
#sicherhinweis .kn{display:flex;gap:8px;flex-wrap:wrap;margin-left:auto}#sicherhinweis .kn button{font-size:13px;padding:5px 13px}`;
  document.head.append(css);
  const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt) e.textContent = txt; if (cls) e.className = cls; return e; };
  const original = seite === 'dateitresor' ? T('Behalte wichtige Originale zusätzlich an einem anderen Ort.') : '';

  async function zeigen() {
    const st = await k.umzug('stand') || {}, tage = st.letzte ? Math.floor((Date.now() - st.letzte) / TAG) : -1;
    let ruhe = 0; try { ruhe = Math.max(0, ...Object.keys(localStorage).filter(k => k.startsWith(merk)).map(k => +localStorage.getItem(k) || 0)); } catch {}
    const leise = s => { box.className = 'leise'; box.replaceChildren(el('p', [T(s), original].filter(Boolean).join(' '))); };
    if (st.abgleich) return leise('Der Abgleich ist an. Auf einem neuen Gerät holst du alles mit deinem Ersatz-Code zurück. Du findest ihn auf der Seite «Abgleich».');
    if (tage >= 0 && tage <= ALT) return leise('Vor Kurzem gesichert. Sichere Lumen auch vor jedem Gerätewechsel.');
    const text = kind ? 'Diese Daten lassen sich nur auf diesem iPhone öffnen. Auf einem neuen iPhone geht es nicht, auch nicht aus einem Backup.'
      : iphone ? 'Diese Daten lassen sich nur auf diesem iPhone öffnen. Auf einem neuen iPhone geht es nicht, auch nicht aus einem Backup. Mit dem Abgleich holst du sie dort zurück.'
        : 'Diese Daten lassen sich nur auf diesem Mac öffnen. Auf einem neuen Mac brauchst du eine Sicherung aus Lumen, Time Machine allein genügt nicht.';
    if (Date.now() - ruhe < SPAETER * TAG) return leise(text);
    box.className = 'laut';
    // Eine schmale Zeile (23.12.); die Erklärung kommt auf «Warum?»
    const p = el('p', [T(text), original].filter(Boolean).join(' ')), w = el('button', T('Warum?'), 'warum');
    p.hidden = true; w.type = 'button'; w.setAttribute('aria-expanded', 'false'); w.onclick = () => { p.hidden = !p.hidden; w.setAttribute('aria-expanded', String(!p.hidden)); };
    const teile = [el('b', T(tage > ALT ? `Letzte Sicherung vor ${tage} Tagen` : 'Sichere Lumen vor einem Gerätewechsel')), w, p];
    const kn = el('div', '', 'kn');
    if (!kind) { const b = el('button', T(iphone ? 'Zum Abgleich' : 'Jetzt sichern')); b.type = 'button'; b.onclick = () => k.ui('seite', iphone ? 'abgleich' : 'sicherung'); kn.append(b); }
    const s = el('button', T(kind ? 'Verstanden' : 'Später'), 'sec'); s.type = 'button';
    s.onclick = () => { try { localStorage.setItem(merk, String(Date.now())); } catch {} zeigen(); }; kn.append(s);
    box.replaceChildren(...teile, kn);
  }
  zeigen();
})();
