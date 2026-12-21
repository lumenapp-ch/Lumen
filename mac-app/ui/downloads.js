const k = window.lumen;
const fmt = n => n > 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.round(n / 1e3) + ' KB';
const tt = s => (window.t ? window.t(s) : s);
// Jede Karte wird nur einmal gebaut und danach nur noch nachgeführt. Früher wurde bei jedem Fortschritt die ganze
// Liste neu gezeichnet: Die Karten blendeten dabei immer wieder ein (blinkten) und das Eingabefeld verlor den Text.
const karten = new Map();
let fragInfo = { push: false, mail: false };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

const neuFragen = new Set(); // «Nochmals senden» gedrückt: Formular wieder zeigen
const gefragt = d => (d.gefragt && !neuFragen.has(d.id) ? d.gefragt : 0);
function zustand(d) { return [d.state, d.done, d.freigabe, gefragt(d)].join('|'); }

function statusText(d) {
  return d.state === 'Lädt …' && d.total ? `${tt('Lädt …')} ${fmt(d.received)} ${tt('von')} ${fmt(d.total)}` : d.state + (d.reason ? ': ' + d.reason : '');
}

function freigabeTeil(d, info) {
  const box = el('div', 'frei');
  // 1. Vertrauensperson fragen: direkt aufs Handy (Sofort-Meldungen) oder als Nachricht
  const frag = el('div', 'frag');
  const msg = el('div', 'st');
  if (gefragt(d)) {
    const danach = ' Gibt sie frei, schickt sie dir einen Freigabe-Link. Ein Tipp darauf, und die Datei liegt im Ordner Downloads.';
    frag.append(el('div', 'st ok', (d.gefragtWeg === 'push' ? 'Die Anfrage ist auf dem Handy deiner Vertrauensperson.'
      : d.gefragtWeg === 'mail' ? 'Die E-Mail an deine Vertrauensperson ist vorbereitet. Bitte abschicken.'
      : 'Nachricht kopiert. Füge sie in WhatsApp, SMS oder eine E-Mail an deine Vertrauensperson ein.') + danach));
    const nochmal = el('button', 'sec link', 'Nochmals senden');
    nochmal.onclick = () => { neuFragen.add(d.id); render(letzte); };
    frag.append(nochmal);
  } else {
    const grund = el('input'); grund.maxLength = 200; grund.placeholder = 'Wofür brauchst du das Programm? (freiwillig)'; grund.autocomplete = 'off';
    const reihe = el('div', 'reihe');
    const senden = async weg => {
      msg.className = 'st'; msg.textContent = 'Sende …';
      const r = await k.ui('downloadFragen', { id: d.id, grund: grund.value, weg });
      if (r && !r.ok && r.keinPush) { fragInfo.push = false; return senden('kopie'); } // Handy nicht mehr verbunden: als Nachricht
      if (!r || !r.ok) { msg.className = 'st bad'; msg.textContent = (r && r.error) || 'Nicht möglich.'; return; }
      neuFragen.delete(d.id);
      msg.textContent = ''; // die Karte zeigt gleich, wie es weitergeht
    };
    if (info.push) { const b = el('button', '', 'Vertrauensperson fragen'); b.title = 'Schickt die Anfrage direkt auf ihr Handy'; b.onclick = () => senden('push'); reihe.append(b); }
    const kop = el('button', info.push ? 'sec' : '', info.push ? 'Als Nachricht' : 'Vertrauensperson fragen'); kop.title = 'Kopiert eine Nachricht mit Link für den Lumen Begleiter'; kop.onclick = () => senden('kopie');
    reihe.append(kop);
    if (info.mail) { const m = el('button', 'sec', 'Per E-Mail'); m.onclick = () => senden('mail'); reihe.append(m); }
    frag.append(grund, reihe);
  }
  frag.append(msg);
  // 2. Ist die Vertrauensperson da: Passwort oder Code direkt eingeben
  const det = el('details', 'code');
  det.append(el('summary', '', 'Code oder Passwort eingeben'));
  const f = el('form', 'zeile');
  const inp = el('input'); inp.type = 'password'; inp.placeholder = 'Passwort oder 6-stelliger Code'; inp.autocomplete = 'off';
  const b = el('button', '', 'Freigeben');
  const fehler = el('div', 'st bad');
  f.onsubmit = async ev => {
    ev.preventDefault(); fehler.textContent = 'Prüfe …'; b.disabled = true;
    const r = await k.ui('downloadFreigeben', { id: d.id, pin: inp.value }); inp.value = ''; b.disabled = false;
    fehler.textContent = r && r.ok ? '' : (r && r.error) || 'Passwort oder Code stimmt nicht.';
  };
  f.append(inp, b); det.append(f, fehler);
  box.append(frag, det);
  return box;
}

function karteBauen(d) {
  const card = el('div', 'card item');
  const ic = el('div', 'ic', d.state === 'Blockiert' ? (d.freigabe ? '⏳' : '⛔') : d.done ? '✓' : '⤓');
  const info = el('div', 'info');
  const n = el('div', 'n', d.name);
  const st = el('div', 'st' + (d.state === 'Blockiert' && !d.freigabe ? ' bad' : d.done ? ' ok' : ''));
  st.textContent = d.freigabe ? 'Wartet auf die Freigabe deiner Vertrauensperson.' : statusText(d);
  info.append(n, st);
  const acts = el('div', 'acts');
  if (d.done) {
    const o = el('button', '', 'Öffnen'); o.onclick = () => k.ui('openDownload', d.id);
    const f = el('button', 'sec', 'Im Finder'); f.onclick = () => k.ui('showDownload', d.id);
    const su = el('button', 'sec', 'Sichern unter …'); su.title = 'An einen anderen Ort legen'; su.onclick = () => k.ui('dlSichernUnter', d.id);
    if (/\.(pdf|txt|md)$/i.test(d.name)) { const l = el('button', '', 'In Lumen lesen'); l.onclick = () => k.ui('openDok', d.id); acts.append(l); }
    acts.append(o, f, su);
  }
  if (d.freigabe) info.append(freigabeTeil(d, fragInfo));
  card.append(ic, info, acts);
  return { card, st, key: zustand(d) };
}

let letzte = [];
function render(list) {
  letzte = list || [];
  const box = document.getElementById('list');
  if (!letzte.length) { karten.clear(); box.textContent = ''; box.append(el('p', '', 'Noch keine Downloads.')); return; }
  const p = box.querySelector(':scope > p'); if (p) p.remove();
  const ids = new Set(letzte.map(d => d.id));
  for (const [id, c] of karten) if (!ids.has(id)) { c.card.remove(); karten.delete(id); }
  let vorher = null;
  for (const d of letzte) {
    let c = karten.get(d.id);
    if (c && c.key !== zustand(d)) { const neu = karteBauen(d); c.card.replaceWith(neu.card); c = neu; karten.set(d.id, c); }
    else if (!c) { c = karteBauen(d); karten.set(d.id, c); }
    else if (!d.freigabe) { const t = statusText(d); if (c.st.textContent !== t) c.st.textContent = t; } // nur den Text nachführen
    const soll = vorher ? vorher.nextSibling : box.firstChild;
    if (soll !== c.card) box.insertBefore(c.card, soll);
    vorher = c.card;
  }
}
k.on('downloads', render);
Promise.all([k.ui('downloadFragenInfo').catch(() => null), k.ui('downloads')]).then(([i, list]) => { if (i) fragInfo = i; render(list); });

// Speicherort: immer fragen (erst nach der Prüfung, gesperrte Dateien landen nie irgendwo)
(async () => { const c = document.getElementById('immerFragen'); if (!c) return; c.checked = !!(await k.ui('dlImmerFragen')); c.onchange = () => k.ui('dlImmerFragen', c.checked); })();
