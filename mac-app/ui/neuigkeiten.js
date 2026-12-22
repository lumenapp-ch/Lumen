// Neuigkeiten: was ein bereitliegendes Update bringt (mit Wahl) und was in den letzten Versionen neu war
const $ = id => document.getElementById(id), k = window.lumen;
const el = (t, text) => { const e = document.createElement(t); if (text != null) e.textContent = text; return e; };
const tag = t => new Date(t).toLocaleDateString(window.LUMEN_LOCALE || 'de-CH', { weekday: 'long', day: 'numeric', month: 'long' });
let da = null, hand = false, meldung = '';
// Eine Version: Überschrift und Punkte. Die Sätze kommen schon in der gewählten Sprache aus Lumen.
function version(ziel, e, mitTitel) {
  if (mitTitel) ziel.append(el('h2', 'Lumen ' + e.version));
  const ul = el('ul'); for (const p of e.punkte.length ? e.punkte : ['Kleine Verbesserungen und Korrekturen.']) ul.append(el('li', p)); ziel.append(ul);
}
async function laden() {
  const d = await k.neuigkeiten('holen'); if (!d) return;
  da = d.da; hand = !d.waechter;
  $('titel').textContent = da ? `Lumen ${da.version} ist da` : `Neu in Lumen ${d.version}`;
  $('sub').textContent = da ? `Du hast Lumen ${d.version}. Das ändert sich mit dem Update:` : 'Du hast die neueste Version, die Lumen kennt.';
  $('update').hidden = !da;
  if (da) {
    $('schutz').hidden = !da.schutz;
    $('schutzText').textContent = da.frist ? `Dieses Update behebt eine Lücke im Schutz. Du kannst es verschieben, am ${tag(da.frist)} kommt es von selbst.` : 'Dieses Update behebt eine Lücke im Schutz. Installiere es am besten gleich.';
    $('neu').textContent = '';
    if (da.neu.length) for (const e of da.neu) version($('neu'), e, da.neu.length > 1);
    else $('neu').append(el('p', 'Für diese Version liegen noch keine Neuigkeiten vor.'));
    const laedt = !!da.laedt;
    $('jetzt').textContent = hand ? 'Auf der Website laden' : 'Jetzt aktualisieren';
    $('jetzt').disabled = laedt; $('spaeter').hidden = hand || laedt; $('weg').hidden = hand || laedt || da.schutz || da.weg;
    $('hinweis').textContent = laedt ? 'Lumen lädt das Update. Das dauert ein paar Minuten. Danach schliesst sich Lumen kurz und öffnet sich wieder mit deinen Tabs.'
      : da.fehler ? 'Das Laden hat nicht geklappt. Prüfe die Internetverbindung und versuch es noch einmal.'
      : meldung ? meldung
      : hand ? 'Ohne eingerichteten Schutz aktualisiert sich Lumen nicht selbst. Lade die neue Version auf der Website und ersetze die alte.'
      : da.weg ? 'Du hast diese Version übersprungen. Du kannst sie trotzdem jederzeit installieren.'
      : 'Lumen schliesst sich dafür kurz und öffnet sich wieder mit deinen Tabs.';
  }
  const b = $('bisher'), offen = !!b.querySelector('details[open]'); b.textContent = '';
  const [erste, ...rest] = d.bisher;
  if (!da && erste) version(b, erste, erste.version !== d.version);
  const alt = da ? d.bisher : rest;
  if (alt.length) { const x = el('details'); x.open = offen; x.append(el('summary', 'Frühere Neuigkeiten')); for (const e of alt) version(x, e, true); b.append(x); }
  b.hidden = !b.childNodes.length;
  $('wahl').hidden = !d.waechter;
  for (const r of document.querySelectorAll('[name=modus]')) r.checked = r.value === d.modus;
}
async function waehle(cmd, text) {
  if (!da) return;
  meldung = text || '';
  for (const id of ['jetzt', 'spaeter', 'weg']) $(id).disabled = true;
  const ok = await k.neuigkeiten(cmd, da.build);
  if (ok === false) meldung = 'Das ging gerade nicht. Versuch es in einer Minute noch einmal.';
  setTimeout(async () => { for (const id of ['jetzt', 'spaeter', 'weg']) $(id).disabled = false; await laden(); }, 1800); // der Wächter liest Aufträge jede Sekunde
}
$('jetzt').onclick = () => hand ? k.neuigkeiten('website') : waehle('jetzt');
$('spaeter').onclick = () => waehle('spaeter', 'Gut, Lumen erinnert dich morgen wieder daran.');
$('weg').onclick = () => waehle('weg');
for (const r of document.querySelectorAll('[name=modus]')) r.onchange = () => k.neuigkeiten('modus', r.value);
laden(); setInterval(laden, 10000);
