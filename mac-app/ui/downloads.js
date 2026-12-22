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
const loeschFrage = new Set(); // «Löschen» gedrückt: Rückfrage in der Karte zeigen
const loeschFehler = new Map();
function zustand(d) { return [d.state, d.done, d.freigabe, gefragt(d), d.wartet, d.aktiv, loeschFrage.has(d.id), loeschFehler.get(d.id) || ''].join('|'); }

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

const KORB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6.5h15M9.5 6.5V4.5h5v2"/><path d="M6.5 6.5l1 13.5h9l1-13.5M10 10.5v6M14 10.5v6"/></svg>';
const KORB_FEHLER = 'Die Datei liess sich nicht löschen. Vielleicht ist sie gerade geöffnet.';
async function loeschen(d, datei) {
  const r = await k.ui('dlLoeschen', { id: d.id, datei });
  if (r && r.ok) { loeschFrage.delete(d.id); loeschFehler.delete(d.id); } else loeschFehler.set(d.id, KORB_FEHLER);
  render(letzte); fokusNachLoeschen();
}
// Tastatur und VoiceOver: Nach dem Löschen steht der Fokus nicht im Leeren
function fokusNachLoeschen() { if (document.activeElement === document.body) { const b = document.querySelector('.korb, #immerFragen'); if (b) b.focus(); } }
function frageZeigen(d, an) {
  if (an) loeschFrage.add(d.id); else { loeschFrage.delete(d.id); loeschFehler.delete(d.id); }
  render(letzte);
  const c = karten.get(d.id), b = c && c.card.querySelector(an ? '.weg button' : '.korb'); if (b) b.focus();
}
// Rückfrage: fertige Datei in den Papierkorb oder nur aus der Liste; eine zurückgehaltene Datei wird ganz gelöscht
function loeschTeil(d) {
  const box = el('div', 'weg'), reihe = el('div', 'reihe');
  const knopf = (cls, text, fn) => { const b = el('button', cls, text); b.onclick = fn; reihe.append(b); };
  if (d.wartet) {
    box.append(el('div', 'st', 'Die zurückgehaltene Datei und die Anfrage dazu werden gelöscht. Brauchst du sie doch noch, lädst du sie einfach nochmals herunter.'));
    knopf('', 'Löschen', () => loeschen(d, true));
  } else {
    knopf('', window.lumenAndroid ? 'Datei löschen' : 'In den Papierkorb', () => loeschen(d, true));
    knopf('sec', 'Nur aus der Liste', () => loeschen(d, false));
  }
  knopf('sec', 'Abbrechen', () => frageZeigen(d, false));
  box.append(reihe);
  if (loeschFehler.get(d.id)) { const f = el('div', 'st bad', loeschFehler.get(d.id)); f.setAttribute('role', 'alert'); box.append(f); }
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
  if (d.aktiv === 'laden') { const a = el('button', 'sec', 'Abbrechen'); a.onclick = () => k.ui('dlAbbrechen', d.id); acts.append(a); }
  else if (!d.aktiv) { // Fertig oder zurückgehalten: mit Rückfrage. Gesperrt oder abgebrochen: es gibt keine Datei, nur die Zeile
    const frage = d.done || d.wartet, l = el('button', 'sec korb'); l.innerHTML = KORB;
    l.title = frage ? 'Löschen' : 'Aus der Liste entfernen'; l.setAttribute('aria-label', l.title);
    l.onclick = () => (frage ? frageZeigen(d, true) : loeschen(d, false));
    acts.append(l);
  }
  if (loeschFrage.has(d.id) && !d.aktiv) info.append(loeschTeil(d));
  else if (d.freigabe) info.append(freigabeTeil(d, fragInfo));
  card.append(ic, info); if (acts.children.length && !loeschFrage.has(d.id)) card.append(acts); // während der Rückfrage stehen nur deren Knöpfe da
  return { card, st, key: zustand(d) };
}

let letzte = [];
// «Alle löschen»: laufende Downloads und offene Anfragen an die Vertrauensperson bleiben stehen
const loeschbar = () => letzte.filter(d => !d.aktiv && !d.wartet);
let alleOffen = false;
function alleZeigen(an) {
  alleOffen = an; alleNachfuehren();
  const b = document.querySelector(an ? '#alleFrage button' : '#alle'); if (b) b.focus();
}
function alleNachfuehren() {
  const l = loeschbar(), genug = l.length > 1; if (!genug) alleOffen = false;
  document.getElementById('alle').classList.toggle('hidden', !genug || alleOffen);
  document.getElementById('alleFrage').classList.toggle('hidden', !alleOffen);
  document.getElementById('allePapier').classList.toggle('hidden', !l.some(d => d.done));
}
async function alleLoeschen(datei) {
  const r = await k.ui('dlLoeschen', { alle: true, datei });
  document.getElementById('alleFehler').textContent = r && r.ok ? '' : 'Nicht alle Dateien liessen sich löschen. Vielleicht ist eine davon gerade geöffnet.';
  alleOffen = false; alleNachfuehren(); fokusNachLoeschen();
}
document.getElementById('alle').onclick = () => { document.getElementById('alleFehler').textContent = ''; alleZeigen(true); };
document.getElementById('allePapier').onclick = () => alleLoeschen(true);
document.getElementById('alleListe').onclick = () => alleLoeschen(false);
document.getElementById('alleNein').onclick = () => alleZeigen(false);

function render(list) {
  letzte = list || []; alleNachfuehren();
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
