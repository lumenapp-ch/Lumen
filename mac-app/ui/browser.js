const k = window.lumen;
const $ = id => document.getElementById(id);
let tabs = [], dragTab = null;
let gruppen = [], gruppeTippt = null; // Tab-Gruppen { id, name, farbe, zu }; Gruppe, deren Name gerade eingetippt wird

let innerPage = null;
let waTabs = []; // offene Web-App-Tabs (WhatsApp, Karte, eigene Web-Apps), auch die verdeckten
// Buchstabe für angeheftete Tabs: aus der Adresse, sonst aus dem Titel
function tabBuchstabe(t) { let h = ''; try { h = new URL(t.url).hostname.replace(/^(www|m)\./, ''); } catch {} return ((h || t.title || '·')[0] || '·').toUpperCase(); }
function gruppenSchild(g) {
  const n = tabs.filter(t => t.gruppe === g.id).length;
  if (gruppeTippt === g.id) {
    const el = document.createElement('div'); el.className = 'gruppe gr-' + g.farbe;
    const f = document.createElement('input'); f.maxLength = 30; f.value = g.name || ''; f.placeholder = 'Name der Gruppe'; f.setAttribute('aria-label', 'Name der Gruppe');
    const fertig = ok => { if (gruppeTippt !== g.id) return; gruppeTippt = null; if (ok) { g.name = f.value.trim(); k.ui('gruppeName', { id: g.id, name: f.value }); } render(); };
    f.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fertig(true); else if (e.key === 'Escape') fertig(false); };
    f.onblur = () => fertig(true);
    el.append(f); requestAnimationFrame(() => { f.focus(); f.select(); });
    return el;
  }
  const el = document.createElement('button'); el.className = 'gruppe gr-' + g.farbe + (g.name || g.zu ? '' : ' leer');
  const s = document.createElement('span'); s.textContent = g.name + (g.zu ? (g.name ? ' · ' : '') + n : ''); s.translate = false; el.append(s);
  const name = g.name || (window.t ? window.t('Gruppe ohne Namen') : 'Gruppe ohne Namen');
  el.title = name; el.setAttribute('aria-label', name + ' · ' + n); el.setAttribute('aria-expanded', String(!g.zu));
  el.onclick = () => k.ui('gruppeKlappen', g.id);
  el.oncontextmenu = e => { e.preventDefault(); k.ui('gruppeMenue', g.id); };
  el.ondragover = e => { if (dragTab == null) return; e.preventDefault(); el.classList.add('ziel'); };
  el.ondragleave = () => el.classList.remove('ziel');
  el.ondrop = e => { e.preventDefault(); if (dragTab != null) k.ui('tabInGruppe', { id: dragTab, gruppe: g.id }); };
  return el;
}
function render() {
  if (gruppeTippt && $('tabs').contains(document.activeElement)) return; // beim Eintippen des Gruppennamens nicht neu zeichnen
  const box = $('tabs'); box.textContent = '';
  let letzte = null;
  for (const t of tabs) {
    const g = t.gruppe && gruppen.find(x => x.id === t.gruppe);
    if (g && letzte !== g.id) box.append(gruppenSchild(g));
    letzte = g ? g.id : null;
    if (g && g.zu) continue;
    const el = document.createElement('div');
    el.className = 'tab' + (t.active && !innerPage ? ' active' : '') + (t.geteilt ? ' paar paar-' + t.geteilt : '') + (t.fest ? ' fest' : '') + (g ? ' gr-' + g.farbe : ''); // nebeneinander gezeigte Tabs gehören zusammen
    const label = document.createElement('span'); label.textContent = t.fest ? tabBuchstabe(t) : (t.loading ? '⏳ ' : '') + t.title;
    const x = document.createElement('button'); x.className = 'x'; x.textContent = '×'; x.title = 'Tab schliessen';
    x.onclick = e => { e.stopPropagation(); k.ui('closeTab', t.id); };
    // Lautsprecher, sobald im Tab Ton läuft; Klick schaltet den Tab stumm (21.12.)
    let ton = null;
    if (t.ton || t.stumm) {
      ton = document.createElement('button'); ton.className = 'ton' + (t.stumm ? ' stumm' : '');
      ton.textContent = t.stumm ? '🔇' : '🔊'; ton.title = t.stumm ? 'Ton einschalten' : 'Tab stummschalten';
      ton.setAttribute('aria-label', ton.title);
      ton.onclick = e => { e.stopPropagation(); k.ui('tabStumm', t.id); };
    }
    el.oncontextmenu = e => { e.preventDefault(); k.ui('tabMenue', t.id); };
    el.onclick = () => k.ui('activate', t.id);
    el.setAttribute('role', 'tab'); el.setAttribute('aria-selected', String(!!(t.active && !innerPage))); el.tabIndex = 0; el.dataset.a11yKlick = '1'; el.setAttribute('aria-label', t.title || 'Neuer Tab');
    x.setAttribute('aria-label', 'Tab ' + (t.title || '') + ' schliessen');
    el.addEventListener('auxclick', e => { if (e.button === 1) { e.preventDefault(); k.ui('closeTab', t.id); } }); // Mittelklick schliesst den Tab
    el.title = t.title || ''; // ganzer Titel beim Darüberfahren
    // Reihenfolge der Tabs per Ziehen ändern (wie Safari/Chrome)
    el.draggable = true;
    el.ondragstart = e => { dragTab = t.id; el.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t.url || ''); };
    el.ondragend = () => { dragTab = null; el.classList.remove('dragging'); box.querySelectorAll('.drop-l,.drop-r').forEach(x => x.classList.remove('drop-l', 'drop-r')); };
    el.ondragover = e => {
      if (dragTab == null || dragTab === t.id) return; e.preventDefault();
      const r = el.getBoundingClientRect(), nach = e.clientX > r.left + r.width / 2;
      el.classList.toggle('drop-r', nach); el.classList.toggle('drop-l', !nach);
    };
    el.ondragleave = () => el.classList.remove('drop-l', 'drop-r');
    el.ondrop = e => {
      e.preventDefault(); if (dragTab == null || dragTab === t.id) return;
      const von = tabs.findIndex(x => x.id === dragTab), r = el.getBoundingClientRect();
      let nach = tabs.findIndex(x => x.id === t.id) + (e.clientX > r.left + r.width / 2 ? 1 : 0); if (von < nach) nach--;
      k.ui('moveTab', { id: dragTab, to: nach });
    };
    if (t.fest) { el.append(label); if (ton) el.append(ton); label.translate = false; } // angeheftet: ohne ×, schliessen über Rechtsklick oder ⌘W
    else { if (ton) el.append(ton); el.append(label, x); }
    box.append(el);
  }
  // Messenger, Karte und eigene Web-Apps erscheinen als eigener Tab: die Webseite daneben bleibt offen (Wunsch 18.12.).
  // Sie bleiben auch offen, wenn man in einen anderen Tab wechselt (Wunsch 20.12.), bis man sie mit × schliesst.
  const vorne = innerPage && innerPage.tab ? innerPage.name : null;
  const liste = waTabs.slice();
  if (vorne && !liste.some(w => w.name === vorne)) liste.push({ name: vorne, title: innerPage.title });
  for (const w of liste) {
    const an = w.name === vorne, titel = an ? innerPage.title : w.title;
    const el = document.createElement('div'); el.className = 'tab app' + (an ? ' active' : '');
    const label = document.createElement('span'); label.textContent = (an && innerPage.laedt ? '⏳ ' : '') + titel;
    const x = document.createElement('button'); x.className = 'x'; x.textContent = '×'; x.title = titel + ' schliessen';
    x.onclick = e => { e.stopPropagation(); k.ui(an ? 'innerZu' : 'waZu', w.name); };
    if (!an) { el.onclick = () => k.ui('waTab', w.name); el.dataset.a11yKlick = '1'; }
    el.setAttribute('role', 'tab'); el.setAttribute('aria-selected', String(an)); el.tabIndex = 0; el.setAttribute('aria-label', titel);
    x.setAttribute('aria-label', titel + ' schliessen');
    el.append(label, x); box.append(el);
    if (an) requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  }
  const a = tabs.find(t => t.active);
  // Solange eine Seite lädt: × statt ↻ (wie Safari/Chrome)
  { const laedt = innerPage ? !!innerPage.laedt : !!(a && a.loading), r = $('reload');
    if (r.dataset.laedt !== String(laedt)) {
      r.dataset.laedt = String(laedt);
      r.innerHTML = laedt ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
        : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>';
      const tt = laedt ? 'Laden stoppen' : 'Neu laden'; r.title = window.t ? window.t(tt) : tt; r.setAttribute('aria-label', r.title);
    } }
  $('unsicher').hidden = !!innerPage || !(a && /^http:/.test(a.url));
  $('star').hidden = !!innerPage || !(a && /^https?:/.test(a.url));
  if (innerPage) { $('back').disabled = false; $('forward').disabled = true; if (document.activeElement !== $('addr')) $('addr').value = 'Lumen · ' + innerPage.title + (innerPage.laedt ? ' · ' + (window.t ? window.t('wird geladen …') : 'wird geladen …') : ''); return; }
  if (a) {
    $('back').disabled = !a.canBack; $('forward').disabled = !a.canForward;
    if (document.activeElement !== $('addr')) $('addr').value = a.url;
    $('star').classList.toggle('on', !!a.bookmarked);
    const st = window.t ? window.t(a.bookmarked ? 'Lesezeichen entfernen (⌘D)' : 'Lesezeichen setzen (⌘D)') : (a.bookmarked ? 'Lesezeichen entfernen (⌘D)' : 'Lesezeichen setzen (⌘D)');
    $('star').title = st; $('star').setAttribute('aria-label', st);
  }
}
function showUsage(u) {
  const el = $('time');
  if (!u || !u.limit) return el.classList.add('hidden');
  const left = Math.max(0, u.limit - u.used);
  el.textContent = `Noch ${left} Min. heute`;
  el.classList.toggle('warn', left <= 10);
  el.classList.remove('hidden');
}
function showLock(d) {
  const on = !!d.locked;
  $('lock').classList.toggle('hidden', !on);
  if (d.locked === 'quiet') { $('lockTitle').textContent = 'Sperrzeit'; $('lockText').textContent = (d.quietTo ? `Der Browser ist bis ${d.quietTo} Uhr gesperrt.` : 'Der Browser ist gerade gesperrt.') + ' Tagebuch (⌥⌘T) bleibt offen.'; }
  if (d.locked === 'limit') { $('lockTitle').textContent = 'Zeitlimit für heute erreicht'; $('lockText').textContent = 'Deine Surfzeit für heute ist aufgebraucht. Morgen geht es weiter. Tagebuch (⌥⌘T) und Notfall-Hilfe bleiben offen.'; }
  showUsage(d.usage);
}

k.on('gruppen', g => { gruppen = Array.isArray(g) ? g : []; });
k.on('gruppeName', id => { gruppeTippt = id; render(); });
$('tabListe').onclick = () => k.ui('tabListe');
k.on('tabs', t => { tabs = t; render(); });
k.on('inner', i => { innerPage = i; render(); });
k.on('waTabs', l => { waTabs = Array.isArray(l) ? l : []; render(); });
k.on('locked', showLock);
k.on('usage', showUsage);
k.on('focus-address', () => { $('addr').focus(); $('addr').select(); });
// Enter öffnet, was in der Leiste steht: die ergänzte oder gewählte Seite, sonst Adresse oder Suche
function adresseLos() {
  const a = $('addr'), i = vorI >= 0 && vor[vorI] ? vorI : -1;
  const passt = i >= 0 && (a.value === vor[i].weg || (i === 0 && vor[0].ergaenzt && a.value === getippt + vorErgaenzen(getippt, vor[0].ergaenzt)));
  if (passt) { k.adresse('oeffnen', i); vor = []; vorI = -1; vorNr++; }
  else if (a.value.trim()) { vorWeg(); k.ui('navigate', a.value); }
  a.blur();
}
$('addrForm').onsubmit = e => { e.preventDefault(); adresseLos(); };
// ---------- Adressleiste ergänzt besuchte Seiten, Vorschläge darunter (20.12.) ----------
let vor = [], vorI = -1, vorNr = 0, getippt = '';
const vorRect = () => { const r = $('addrForm').getBoundingClientRect(); return { x: r.left, y: r.bottom + 2, width: r.width }; };
function vorWeg() { vor = []; vorI = -1; vorNr++; k.adresse && k.adresse('zu'); }
function vorErgaenzen(text, weg) {
  const norm = text.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '');
  if (!norm || !weg.startsWith(norm) || /^https?:/i.test(text)) return '';
  return weg.slice(norm.length);
}
$('addr').addEventListener('input', ev => {
  if (!k.adresse) return;
  getippt = $('addr').value;
  const loeschen = /^delete/.test(ev.inputType || ''), nr = ++vorNr;
  if (!getippt.trim()) { vorWeg(); return; }
  k.adresse('suche', { text: getippt, rect: vorRect() }).then(l => {
    if (nr !== vorNr || document.activeElement !== $('addr')) return;
    vor = Array.isArray(l) ? l : []; vorI = -1;
    const a = $('addr');
    if (!loeschen && vor[0] && vor[0].ergaenzt && a.value === getippt && a.selectionStart === a.value.length) {
      const rest = vorErgaenzen(getippt, vor[0].ergaenzt);
      if (rest) { a.value = getippt + rest; a.setSelectionRange(getippt.length, a.value.length); vorI = 0; k.adresse('wahl', 0); }
    }
  });
});
$('addr').addEventListener('keydown', ev => {
  // Enter selbst behandeln (nicht nur über das Formular), auch direkt nach dem Ergänzen
  if (ev.key === 'Enter' && !ev.isComposing && !ev.metaKey && !ev.altKey && !ev.ctrlKey) { ev.preventDefault(); adresseLos(); return; }
  // Esc ohne Vorschläge: Adresse der Seite zurück, wie vorher
  if (!vor.length) { if (ev.key === 'Escape') { const a = tabs.find(t => t.active); if (a && !innerPage) $('addr').value = a.url; $('addr').blur(); } return; }
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
    ev.preventDefault();
    vorI = ev.key === 'ArrowDown' ? Math.min(vor.length - 1, vorI + 1) : Math.max(-1, vorI - 1);
    $('addr').value = vorI >= 0 ? vor[vorI].weg : getippt;
    k.adresse('wahl', vorI);
  } else if (ev.key === 'Escape') { ev.preventDefault(); $('addr').value = getippt; vorWeg(); }
});
$('addr').addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== $('addr')) vorWeg(); }, 150));
k.on('adresseZu', () => { vor = []; vorI = -1; $('addr').blur(); });
// Tasten, die in der Vorschlagsliste gelandet sind, gehören in die Leiste
k.on('adresseTaste', t => {
  const a = $('addr'); if (!t || !t.key) return;
  a.focus();
  if (t.meta || t.control || t.alt) return;
  if (t.key === 'Enter' || t.key === 'ArrowDown' || t.key === 'ArrowUp' || t.key === 'Escape') { a.dispatchEvent(new KeyboardEvent('keydown', { key: t.key, shiftKey: t.shift, bubbles: true, cancelable: true })); return; }
  if (t.key === 'Backspace') { document.execCommand('delete'); return; }
  if (t.key.length === 1) document.execCommand('insertText', false, t.key);
});
// Klick in die Leiste wählt alles, damit man gleich neu tippen kann. Kommt der Fokus aber nur zurück, weil das
// Fenster kurz den Fokus verloren hatte (am Mac nimmt ihn die Vorschlagsliste beim Erscheinen), bleibt alles,
// wie es war: sonst ersetzte der nächste Buchstabe das Getippte («s» → «srf.ch», «r» → nur noch «r», 21.12.).
let fokusZurueck = null;
const fokusMerken = () => { const a = $('addr'); fokusZurueck = [a.selectionStart, a.selectionEnd, a.selectionDirection]; };
window.addEventListener('blur', () => { if (document.activeElement === $('addr')) fokusMerken(); });
$('addr').addEventListener('blur', () => { if (!document.hasFocus()) fokusMerken(); }); // Fenster verliert den Fokus, nicht die Leiste
$('addr').addEventListener('mousedown', () => { fokusZurueck = null; }); // ein Klick wählt wie gewohnt alles
window.addEventListener('focus', () => setTimeout(() => { fokusZurueck = null; }, 0));
$('addr').onfocus = () => {
  const a = $('addr'), z = fokusZurueck; fokusZurueck = null;
  if (z) { try { a.setSelectionRange(z[0], z[1], z[2] || 'none'); } catch {} return; }
  a.select();
};
$('back').onclick = () => k.ui('back');
$('forward').onclick = () => k.ui('forward');
$('reload').onclick = () => k.ui($('reload').dataset.laedt === 'true' ? 'stop' : 'reload');
$('newTab').onclick = () => k.ui('newTab');
$('settings').onclick = () => k.ui('seite', 'einstellungen'); // Übersicht aller Einstellungen (Feinschliff 17.12.)
k.ui('state').then(st => { gruppen = st.gruppen || []; tabs = st.tabs; render(); showLock({ locked: st.locked, usage: st.usage }); });
$('pwBtn').onclick = () => k.ui('openPasswoerter');
$('ueBtn').onclick = () => k.ui('uebersetzen');
$('wbBtn').onclick = () => k.ui('werbeblocker');
$('nachrBtn').onclick = () => k.ui('nachrichten');
k.on('nachrichten', n => { const z = $('nachrZahl'); z.textContent = n.total > 99 ? '99+' : String(n.total); z.classList.toggle('hidden', !n.total); $('nachrBtn').classList.toggle('neu', !!n.total);
  $('nachrBtn').title = n.total ? 'Neue Nachrichten: ' + Object.entries({ Mail: n.z.mail, WhatsApp: n.z.whatsapp, Telegram: n.z.telegram, Threema: n.z.threema }).filter(x => x[1]).map(x => x[0] + ' ' + x[1]).join(', ') : 'Keine neuen Nachrichten'; });
$('sucheBtn').onclick = () => k.ui('schnellsuche');
$('asBtn').onclick = () => k.ui('assistent');
k.on('assistent', a => { if (a && 'hoert' in a) $('asBtn').classList.toggle('hidden', !a.hoert); });
k.on('werbeblocker', w => { $('wbBtn').classList.toggle('aus', !w.an); $('wbBtn').classList.toggle('hidden', !w.web); $('wbBtn').title = w.an ? 'Werbeblocker: an' : 'Werbeblocker: aus für diese Seite'; });
$('zoomBtn').onclick = () => k.ui('zoomMenu');
let zoomJetzt = 100, zoomT = 0;
if (k.on) k.on('zoom', p => { zoomJetzt = p; if (zoomT) return; $('zoomBtn').textContent = '🔍 ' + p + ' %'; $('zoomBtn').classList.toggle('hidden', p === 100); });
if (k.on) k.on('vollbild', an => document.documentElement.classList.toggle('vollbild', !!an));
// Beim Zoomen (zwei Finger, ⌘+/⌘−) erscheint die Grösse kurz hervorgehoben, auch bei 100 %
if (k.on) k.on('zoomHinweis', p => {
  const b = $('zoomBtn'); b.textContent = '🔍 ' + p + ' %'; b.classList.remove('hidden'); b.classList.add('hinweis');
  clearTimeout(zoomT); zoomT = setTimeout(() => { zoomT = 0; b.classList.remove('hinweis'); b.textContent = '🔍 ' + zoomJetzt + ' %'; b.classList.toggle('hidden', zoomJetzt === 100); }, 1600);
});
// Mit zwei Fingern seitwärts über den Tabs wischen: nächster oder vorheriger Tab
{ let sum = 0, fertig = false, wt = 0;
  $('tabs').addEventListener('wheel', ev => {
    if (ev.ctrlKey) return;
    clearTimeout(wt); wt = setTimeout(() => { sum = 0; fertig = false; }, 220);
    if (fertig || Math.abs(ev.deltaX) < Math.abs(ev.deltaY)) return;
    sum += ev.deltaX;
    const da = tabs.filter(t => !gruppen.some(g => g.zu && g.id === t.gruppe));
    if (Math.abs(sum) < 60 || da.length < 2) return;
    fertig = true;
    const i = Math.max(0, da.findIndex(t => t.active)), n = da[(i + (sum > 0 ? 1 : -1) + da.length) % da.length];
    if (n) k.ui('activate', n.id);
  }, { passive: true });
}
// Update: «da» = bereit, zeigt zuerst die Neuigkeiten; «neu» = eben aktualisiert; sonst installiert und wartet auf den Neustart
let updCount = null, updArt = '';
k.on('update-ready', () => { updArt = 'neustart'; $('update').textContent = 'Update bereit: neu starten'; $('update').classList.remove('hidden'); });
k.on('update-info', u => {
  if (updCount || updArt === 'neustart') return;
  const b = $('update'); updArt = u ? u.art : ''; b.classList.toggle('hidden', !u);
  if (u) b.textContent = u.art === 'neu' ? `Neu in Lumen ${u.version}` : u.schutz ? `Schutz-Update ${u.version}` : `Update ${u.version}: was ist neu?`;
});
$('update').onclick = () => updCount ? k.ui('updateNow') : updArt === 'neustart' ? k.ui('restart') : k.ui('seite', 'neuigkeiten');
k.on('update-coming', u => {
  let n = u.seconds || 30; const b = $('update'); b.classList.remove('hidden');
  const show = () => { b.textContent = `Update ${u.version}: Neustart in ${n} s · jetzt`; };
  show(); clearInterval(updCount); updCount = setInterval(() => { n = Math.max(0, n - 1); show(); }, 1000);
});

let dragUrl = null;
function renderBookmarks(list) {
  const bar = $('bmbar'); bar.textContent = '';
  if (!list.length) { const e = document.createElement('span'); e.className = 'empty'; e.textContent = 'Mit ☆ legst du Lesezeichen an.'; bar.append(e); return; }
  // Ordner zuerst, jeder klappt als Menü auf; ein Lesezeichen lässt sich hineinziehen
  for (const o of [...new Set(list.map(b => b.ordner).filter(Boolean))]) {
    const el = document.createElement('div'); el.className = 'bm ordner'; el.title = o;
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg><span></span><svg class="pf" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    const s = el.querySelector('span'); s.textContent = o; s.translate = false;
    el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-haspopup', 'menu'); el.dataset.a11yKlick = '1'; el.setAttribute('aria-label', o);
    el.onclick = () => k.ui('lzOrdner', o); el.oncontextmenu = e => { e.preventDefault(); k.ui('lzOrdner', o); };
    el.ondragover = e => { if (!dragUrl) return; e.preventDefault(); el.classList.add('ziel'); };
    el.ondragleave = () => el.classList.remove('ziel');
    el.ondrop = e => { e.preventDefault(); if (dragUrl) k.ui('lzInOrdner', { url: dragUrl, ordner: o }); };
    bar.append(el);
  }
  list.forEach((b, idx) => {
    if (b.ordner) return;
    const el = document.createElement('div'); el.className = 'bm'; el.title = b.url; el.oncontextmenu = e => { e.preventDefault(); k.ui('lzMenue', b.url); };
    const fav = document.createElement('span'); fav.className = 'fav'; fav.textContent = '●';
    const t = document.createElement('span'); t.textContent = b.title;
    const rm = document.createElement('button'); rm.className = 'rm'; rm.textContent = '×'; rm.title = 'Lesezeichen entfernen';
    rm.onclick = e => { e.stopPropagation(); k.ui('removeBookmark', b.url); };
    el.onclick = () => k.ui('openBookmark', b.url);
    el.tabIndex = 0; el.setAttribute('role', 'link'); el.dataset.a11yKlick = '1'; el.setAttribute('aria-label', b.title || b.url); rm.setAttribute('aria-label', 'Lesezeichen ' + (b.title || '') + ' entfernen');
    // Reihenfolge per Ziehen ändern
    el.draggable = true;
    el.ondragstart = e => { dragUrl = b.url; el.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', b.url); };
    el.ondragend = () => { dragUrl = null; el.classList.remove('dragging'); bar.querySelectorAll('.drop-l,.drop-r').forEach(x => x.classList.remove('drop-l', 'drop-r')); };
    el.ondragover = e => {
      if (!dragUrl || dragUrl === b.url) return; e.preventDefault();
      const r = el.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2;
      el.classList.toggle('drop-r', after); el.classList.toggle('drop-l', !after);
    };
    el.ondragleave = () => el.classList.remove('drop-l', 'drop-r');
    el.ondrop = e => {
      e.preventDefault(); if (!dragUrl || dragUrl === b.url) return;
      const from = list.findIndex(x => x.url === dragUrl), r = el.getBoundingClientRect();
      let to = idx + (e.clientX > r.left + r.width / 2 ? 1 : 0); if (from < to) to--;
      k.ui('moveBookmark', { url: dragUrl, to });
    };
    el.append(fav, t, rm); bar.append(el);
  });
}
k.on('bookmarks', renderBookmarks);
k.on('do', cmd => k.ui(cmd));
$('star').onclick = () => k.ui('toggleBookmark');
$('star').onmousedown = e => e.preventDefault(); // Stern in der Adressleiste: Feld nicht in Bearbeitung setzen
$('dl').onclick = () => k.ui('openDownloads');
$('hist').onclick = () => k.ui('openHistory');
$('reader').onclick = () => k.ui('reader');
$('diary').onclick = () => k.ui('openDiary');
k.ui('state').then(st => renderBookmarks(st.bookmarks || []));

// ---------- Notfall und Fokus ----------
let tmr = null, fState = {};
function showOverlay(d) {
  const on = !!(d && d.mode);
  $('ov').classList.toggle('hidden', !on);
  if (!on) { clearInterval(tmr); $('sosMove').textContent = ''; $('sosWissen').textContent = ''; return; }
  $('ovSos').classList.toggle('hidden', d.mode !== 'sos');
  $('ovFocus').classList.toggle('hidden', d.mode !== 'focus');
  if (d.mode === 'sos') {
    $('sosContact').textContent = d.contact ? `Schreib oder ruf jetzt ${d.contact} an. Ein ehrliches Wort nimmt der Versuchung die Kraft.` : 'Melde dich bei deiner Vertrauensperson. Ein ehrliches Wort nimmt der Versuchung die Kraft.';
    setupSosNote(a => k.ui('sosNote', a), d);
    sosMeldenZeigen();
    setupAlternatives(a => k.ui('sosNote', a), d.alternativen || [], d.alternative);
    if (!$('sosWissen').childElementCount) { const m = lumenMotivation('drang', Math.floor(Math.random() * 1000)); const w = $('sosWissen'); w.innerHTML = '<div class="q">Gut zu wissen</div><b></b><p></p><small></small>'; w.querySelector('b').textContent = m.h; w.querySelector('p').textContent = m.t; w.querySelector('small').textContent = m.q; }
    if (!$('sosMove').childElementCount) lumenMoveBox($('sosMove'), m => k.ui('move', m), 'notfall');
    window.sosChanged = sel => lumenPlans(d.plaene || [], sel); sosChanged(sosSel);
    lumenWave(a => k.ui('sosNote', a), () => sosSel.drang);
    $('sosWhy').textContent = d.why || 'Trage dein Warum im Tagebuch unter ⚙︎ ein.';
    clearInterval(tmr);
    const tick = () => {
      const left = Math.max(0, Math.ceil(((d.until || 0) - Date.now()) / 1000));
      $('tmr').textContent = left ? String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0') : '✓';
      $('sosWon').disabled = left > 0;
      $('tmrTxt').textContent = left ? 'Der Browser bleibt gesperrt, bis die Zeit um ist. Nutze sie für die Schritte unten.' : 'Geschafft. Gott sei Dank! Du kannst jetzt weitermachen.';
      if (!left) clearInterval(tmr);
    };
    tick(); tmr = setInterval(tick, 1000);
  } else {
    fState = { hilft: null, next: '', info: d };
    $('fTitle').textContent = d.kind === 'long' ? 'Zeit für eine kurze Pause' : 'Kurz innehalten';
    $('fSub').textContent = d.kind === 'long'
      ? `Du surfst seit ${d.minutes} Minuten am Stück. Bevor es weitergeht, ein paar ehrliche Fragen.`
      : `Du bist seit ${d.minutes} Minuten auf Seiten wie ${d.host || 'Nachrichten oder Videos'}. Ist das gerade wirklich wichtig?`;
    $('fQ').classList.remove('hidden'); $('fCalm').classList.add('hidden');
    lumenMoveBox($('fMove'), m => k.ui('move', m), 'fokus');
    $('fZiel').value = ''; $('fNext').value = '';
    document.querySelectorAll('.opt').forEach(b => b.classList.remove('on'));
    const box = $('fTasks'); box.innerHTML = '';
    for (const t of d.tasks || []) {
      const b = document.createElement('button'); b.textContent = t;
      b.onclick = () => { box.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); $('fNext').value = t; checkF(); };
      box.append(b);
    }
    checkF(); setTimeout(() => $('fZiel').focus(), 50);
  }
}
function checkF() {
  const ok = $('fZiel').value.trim().length >= 3 && fState.hilft !== null && $('fNext').value.trim().length >= 2;
  $('fGo').disabled = !ok; $('fHint').textContent = ok ? '' : 'Beantworte alle drei Fragen.';
}
$('fZiel').oninput = checkF; $('fNext').oninput = () => { $('fTasks').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.textContent === $('fNext').value)); checkF(); };
document.querySelectorAll('.opt').forEach(b => b.onclick = () => { document.querySelectorAll('.opt').forEach(x => x.classList.remove('on')); b.classList.add('on'); fState.hilft = b.dataset.h === '1'; checkF(); });
$('fGo').onclick = () => {
  $('fQ').classList.add('hidden'); $('fCalm').classList.remove('hidden');
  const w = lumenWord(); const q = $('fWord'); q.textContent = window.zitat(w.text); const c = document.createElement('cite'); c.textContent = w.ref; q.append(c);
  $('fMine').textContent = 'Dein nächster Schritt: ' + $('fNext').value.trim();
  $('fCont').classList.toggle('hidden', !fState.hilft);
  $('fBack').textContent = fState.info.kind === 'long' && fState.hilft ? 'Pause gemacht, weiter' : 'Zurück zum Fokus';
  let n = 20; $('fBack').disabled = true; $('fCont').disabled = true; $('fWait').textContent = `Noch ${n} Sekunden Stille …`;
  clearInterval(tmr);
  tmr = setInterval(() => { n--; $('fWait').textContent = n > 0 ? `Noch ${n} Sekunden Stille …` : ''; if (n <= 0) { clearInterval(tmr); $('fBack').disabled = false; $('fCont').disabled = false; } }, 1000);
};
const done = action => k.ui('focusDone', { ziel: $('fZiel').value, hilft: fState.hilft, next: $('fNext').value, action });
$('fBack').onclick = () => done(fState.info.kind === 'long' && fState.hilft ? 'continue' : 'close');
$('fCont').onclick = () => done('continue');
$('sosBtn').onclick = () => k.ui('sos');
if ($('sosAnlauf')) $('sosAnlauf').onclick = () => k.ui('sosAnlauf');
if ($('sosAnlaufGross')) $('sosAnlaufGross').onclick = () => k.ui('sosAnlauf');
$('sosWon').onclick = () => k.ui('sosWon');
document.querySelectorAll('[data-ui]').forEach(b => b.onclick = () => k.ui(b.dataset.ui));
k.on('overlay', showOverlay);
k.ui('state').then(st => { if (st.overlay) showOverlay(st.overlay); });

// ---------- Notiz im Notfall (wird ins Tagebuch geschrieben) ----------
const FEELINGS = ['müde', 'gelangweilt', 'einsam', 'gestresst', 'überfordert', 'traurig', 'wütend', 'ängstlich', 'leer', 'unruhig', 'abgelehnt', 'unzufrieden'];
const TRIGGERS = ['Allein am Abend', 'Im Bett mit Handy', 'Nichts zu tun', 'Etwas gesehen', 'Social Media', 'Streit', 'Misserfolg', 'Arbeit, Druck', 'Wenig Schlaf', 'Gedanken, Fantasie', 'Alkohol'];
let sosSel = { gefuehle: [], ausloeser: [], drang: 0 }, sosT = null;
function setupSosNote(send, d) {
  sosSel = { gefuehle: (d.gefuehle || []).slice(), ausloeser: (d.ausloeser || []).slice(), drang: d.drang || 0 };
  const push = () => { clearTimeout(sosT); $('sosSaved').textContent = '…'; sosT = setTimeout(async () => { await send({ gedanken: $('sosNote').value, ...sosSel }); $('sosSaved').textContent = 'Im Tagebuch gespeichert ✓'; }, 400); };
  const chips = (id, list, key) => {
    const box = $(id); box.innerHTML = '';
    for (const t of list) {
      const b = document.createElement('button'); b.textContent = t; if (sosSel[key].includes(t)) b.className = 'on';
      b.onclick = () => { const a = sosSel[key], i = a.indexOf(t); if (i >= 0) a.splice(i, 1); else a.push(t); b.classList.toggle('on', i < 0); push(); if (window.sosChanged) sosChanged(sosSel); };
      box.append(b);
    }
  };
  chips('sosFeel', FEELINGS, 'gefuehle'); chips('sosTrig', TRIGGERS, 'ausloeser');
  const dr = $('sosDrang'); dr.innerHTML = '';
  const showD = () => { $('sosDrangV').textContent = sosSel.drang ? sosSel.drang + ' von 10' : '–'; dr.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i < sosSel.drang)); };
  for (let i = 1; i <= 10; i++) { const b = document.createElement('button'); b.textContent = i; b.onclick = () => { sosSel.drang = sosSel.drang === i ? 0 : i; showD(); push(); }; dr.append(b); }
  showD();
  $('sosNote').value = d.gedanken || '';
  $('sosNote').oninput = push;
}

function setupAlternatives(send, list, chosen) {
  const box = $('sosAlt'); box.innerHTML = '';
  for (const t of list) {
    const b = document.createElement('button'); b.textContent = t; if (t === chosen) b.className = 'on';
    b.onclick = () => { box.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); send({ alternative: t }); };
    box.append(b);
  }
}

k.on('risk', r => { $('risk').classList.toggle('hidden', !r); $('sosBtn').classList.toggle('pulse', !!(r && r.active)); });

// ---------- Aufräumen (19.12.): «…»-Menü, Profilbild, Downloads nur während des Ladens, Timer auf jedem Tab ----------
$('mehrBtn').onclick = () => k.ui('mehrMenu');
$('fbBtn').onclick = () => k.ui('seite', 'rueckmeldung');
$('profilBtn').onclick = () => k.ui('profilMenu');
function profilZeigen(p) {
  const b = $('profilBild'); if (!b || !p) return;
  if (p.foto) { b.style.backgroundImage = `url("${p.foto}")`; b.textContent = ''; }
  else { b.style.backgroundImage = ''; b.textContent = (String(p.name || '').trim()[0] || '').toUpperCase(); if (!b.textContent) b.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/></svg>'; }
}
k.ui('profilbild').then(profilZeigen).catch(() => {});
if (k.on) { k.on('profilbild', profilZeigen); k.on('look-changed', () => k.ui('profilbild').then(profilZeigen).catch(() => {})); }
let dlBisT = null;
if (k.on) k.on('downloads', list => {
  const laeuft = (list || []).some(d => !d.done && (d.state === 'Lädt …' || d.freigabe));
  const b = $('dl');
  if (laeuft) { clearTimeout(dlBisT); dlBisT = null; b.classList.add('laedt'); }
  else if (b.classList.contains('laedt') && !dlBisT) dlBisT = setTimeout(() => { b.classList.remove('laedt'); dlBisT = null; }, 30000); // nach dem Laden noch kurz sichtbar
});
// Timer: kleine Anzeige mit Restzeit, Klick öffnet den Timer
let tmL = null, tmDiff = 0, tmI = null;
function tmZeigen() {
  const b = $('tmBtn');
  if (tmKlingelt) return;
  if (!tmL || !tmL.ende) { b.classList.add('hidden'); clearInterval(tmI); tmI = null; return; }
  const rest = Math.max(0, Math.round((tmL.ende - (Date.now() + tmDiff)) / 1000));
  const mm = Math.floor(rest / 60), ss = String(rest % 60).padStart(2, '0');
  const h = Math.floor(mm / 60), zeit = h ? `${h}:${String(mm % 60).padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
  b.textContent = '⏱ ' + zeit + (tmL.phase === 'pause' ? ' · ' + (window.t ? t('Pause') : 'Pause') : '');
  b.classList.toggle('pause', tmL.phase === 'pause');
  b.title = (tmL.titel || 'Timer') + ' · ' + (window.t ? t('Timer öffnen') : 'Timer öffnen');
  b.classList.remove('hidden');
}
function tmSetzen(st) { tmL = st && st.laeuft; tmDiff = st && st.jetzt ? st.jetzt - Date.now() : 0; tmZeigen(); if (tmL && !tmI) tmI = setInterval(tmZeigen, 1000); }
$('tmBtn').onclick = () => { if (tmKlingelt) return tmKlingelnAus(); k.ui('openTimer'); };
k.ui('timerStand').then(tmSetzen).catch(() => {});
if (k.on) k.on('timer', tmSetzen);
// Klang aus ui/klaenge.js (Wecktöne wählbar, Wunsch 19.12.). Pause/Runde einmal kurz.
// Ende und Wecker klingen weiter, bis man oben auf «Ausschalten» klickt (Wunsch 19.12.), höchstens 10 Minuten.
let tmKlingelt = null;
function tmKlingelnAus() {
  if (!tmKlingelt) return;
  clearTimeout(tmKlingelt.max); tmKlingelt.klang.stopp(); tmKlingelt = null;
  $('tmBtn').classList.remove('klingelt'); tmZeigen();
}
function timerKlang(d) {
  try {
    const art = typeof d === 'string' ? d : (d && d.art), ton = d && d.ton;
    if (art === 'stopp') return tmKlingelnAus();
    if (!window.LumenKlaenge) return;
    if (art !== 'ende' && art !== 'wecker') { LumenKlaenge.spiele(ton, 1); return; }
    tmKlingelnAus();
    tmKlingelt = { klang: LumenKlaenge.spiele(ton, 0), max: setTimeout(tmKlingelnAus, 10 * 60000) };
    const b = $('tmBtn');
    b.textContent = (art === 'wecker' ? '⏰ ' + (window.t ? t('Wecker') : 'Wecker') : '⏱ ' + (window.t ? t('Zeit ist um') : 'Zeit ist um')) + ' · ' + (window.t ? t('Ausschalten') : 'Ausschalten');
    b.title = window.t ? t('Ton ausschalten') : 'Ton ausschalten';
    b.classList.remove('hidden', 'pause'); b.classList.add('klingelt');
  } catch {}
}
if (k.on) k.on('timerKlang', timerKlang);

// Hilfe-Knopf: schickt der Vertrauensperson sofort eine Meldung aufs Handy (nur wenn Sofort-Meldungen eingerichtet sind)
async function sosMeldenZeigen() {
  const b = $('sosMelden'); if (!b || !k.meldung) return;
  const m = await k.meldung('get').catch(() => null);
  b.classList.toggle('hidden', !(m && m.bereit && m.abos && m.abos.length));
}
$('sosMelden')?.addEventListener('click', async () => {
  const b = $('sosMelden'); b.disabled = true; $('sosGemeldet').textContent = 'Einen Moment …';
  const r = await k.meldung('hilfe').catch(() => null);
  $('sosGemeldet').textContent = r && r.ok ? (r.schon ? 'Deine Vertrauensperson wurde gerade benachrichtigt.' : 'Deine Vertrauensperson weiss jetzt Bescheid. Du bist nicht allein.') : ((r && r.error) || 'Das hat nicht geklappt. Ruf sie direkt an.');
  b.disabled = false;
});

// ---------- Auf der Seite suchen (⌘F, 20.12.) ----------
{
  const leiste = $('suchLeiste'), feld = $('suchFeld'), zahl = $('suchZahl');
  let uhr = null;
  const suchen = weiter => { const t = feld.value; if (!t) { zahl.textContent = ''; zahl.classList.remove('keine'); } k.ui('suchen', { text: t, weiter: weiter ? 1 : 0, zurueck: weiter === -1 }); };
  const zu = () => { leiste.classList.add('hidden'); zahl.textContent = ''; k.ui('suchenZu'); };
  feld.addEventListener('input', () => { clearTimeout(uhr); uhr = setTimeout(() => suchen(0), 120); });
  feld.addEventListener('keydown', ev => {
    if (ev.key === 'Enter') { ev.preventDefault(); suchen(ev.shiftKey ? -1 : 1); }
    else if (ev.key === 'Escape') { ev.preventDefault(); zu(); }
  });
  $('suchHoch').onclick = () => suchen(-1);
  $('suchRunter').onclick = () => suchen(1);
  $('suchZu').onclick = zu;
  k.on('suchen', d => {
    if (!d) return;
    if (d.auf) { leiste.classList.remove('hidden'); feld.focus(); feld.select(); if (feld.value) suchen(0); }
    else if (d.zu) { leiste.classList.add('hidden'); zahl.textContent = ''; }
    else if (d.weiter) { if (leiste.classList.contains('hidden')) { leiste.classList.remove('hidden'); feld.focus(); } if (feld.value) suchen(d.weiter); }
    else if ('treffer' in d) {
      if (!feld.value) { zahl.textContent = ''; return; }
      zahl.textContent = d.treffer ? t('{0} von {1}').replace('{0}', d.aktiv).replace('{1}', d.treffer) : t('Keine Treffer');
      zahl.classList.toggle('keine', !d.treffer);
    }
  });
}
