// Dein Wochenbericht: zeigt alle Zahlen, die hinausgehen, und fragt einmal, ob Lumen sie von selbst senden darf (23.12.)
const $ = id => document.getElementById(id), W = cmd => window.lumen.wochenbericht(cmd);
const LOC = window.LUMEN_LOCALE || 'de-CH';
const tagName = (t, o) => new Date(t).toLocaleDateString(LOC, o);
function zeilen(d) {
  const iPhone = d.h === 'i'; // dort gibt es weder Wächter noch Antrag
  const l = [], z = (t, v, gross) => l.push([t, v, gross]), mal = n => `${n}-mal`;
  if (d.md === 'k') {
    z('Reine Tage', `${d.r} von 7`, true); z('Notfall-Hilfe genutzt', mal(d.nf), true);
  }
  z('Schutz gelockert', d.gl ? mal(d.gl) : 'nein', true);
  if (d.md === 'k') {
    z('Schwere Tage', d.f); z('Nicht eingetragen', d.o); z('Reine Tage am Stück', d.st); z('Reine Tage der fünf Wochen davor', (d.w || []).join(' · ') || '–');
    z('Im schwierigen Moment widerstanden', mal(d.nw));
  }
  z('Fokus-Unterbrechungen', d.fo); z('Bewegung statt Bildschirm', mal(d.be)); z('Gesperrte Seiten', d.p); z('Verwischte Bilder', d.i);
  z('Surfzeit', `${Math.floor(d.min / 60)} Std. ${d.min % 60} Min.`); z('Freigaben deiner Vertrauensperson', d.fr); z('Verlauf gelöscht', mal(d.vg)); z('Einzelne Einträge gelöscht', d.ve);
  z('Einstellungen geändert', d.ae);
  if (!iPhone) { z('Lumen gelöscht', mal(d.g)); z('Antrag zum Entfernen gestellt', mal(d.an)); if (d.ao) z('Offener Antrag zum Entfernen', 'ja'); z('Lumen-Wächter', d.gs ? (d.wa ? `${d.wa} Min. aus` : 'lief immer') : 'nicht eingerichtet'); }
  if (d.n) z('Dein Name', d.n);
  return l;
}
function knopf(text, cmd, zweit) {
  const b = document.createElement('button'); b.textContent = text; if (zweit) b.className = 'sec';
  b.onclick = async () => {
    $('msg').textContent = ''; document.querySelectorAll('#knoepfe button').forEach(x => { x.disabled = true; });
    const r = await W(cmd); await zeigen();
    $('msg').textContent = !r || !r.ok ? (r && r.error) || 'Nicht möglich.' : cmd === 'jetzt' ? 'Unterwegs ✓' : '';
  };
  return b;
}
async function zeigen() {
  const r = await W('info'); if (!r) return;
  const d = r.daten, box = $('zeilen'); box.replaceChildren();
  $('tage').replaceChildren(...[...(d.tg || '')].map((c, i) => {
    const t = new Date(d.von + 'T12:00:00'); t.setDate(t.getDate() + i);
    const e = document.createElement('div'), s = document.createElement('i'); s.className = c === 'g' ? 'g' : c === 'f' ? 'f' : ''; e.append(s, tagName(t, { weekday: 'short' }).replace(/\.$/, '')); return e;
  }));
  let ziel = box, rest = null;
  for (const [t, v, gross] of zeilen(d)) {
    // iPhone: Zuerst das Wichtigste, alle übrigen Zahlen hinter einer Zeile zum Aufklappen
    if (window.lumenIOS && !gross && !rest) { rest = document.createElement('details'); rest.className = 'wbrest'; const s = document.createElement('summary'); s.textContent = 'Alle weiteren Zahlen'; rest.append(s); box.append(rest); ziel = rest; }
    const e = document.createElement('div'); e.className = 'zeile' + (gross ? ' gross' : '');
    const a = document.createElement('span'), b = document.createElement('b'); a.textContent = t; b.textContent = v; e.append(a, b); ziel.append(e);
  }
  const an = r.selbst === 'ja', tag = tagName(r.naechster, { weekday: 'long' });
  $('sub').textContent = !r.bereit ? 'Von selbst senden geht, sobald das Handy deiner Vertrauensperson für Sofort-Meldungen verbunden ist.'
    : an ? `Geht am ${tag} um 9 Uhr an deine Vertrauensperson.` : 'Lumen kann ihn jede Woche von selbst an deine Vertrauensperson senden. Du entscheidest.';
  $('knoepfe').replaceChildren(...(!r.bereit ? [] : an ? [knopf('Jetzt schon senden', 'jetzt', true), knopf('Ausschalten', 'aus', true)]
    : [knopf('Ja, jede Woche von selbst senden', 'ein'), ...(r.selbst ? [] : [knopf('Nein, danke', 'nein', true)])]));
  $('klein').textContent = r.bereit && an ? 'Schaltest du den Bericht aus, erfährt deine Vertrauensperson das. Er geht verschlüsselt direkt auf ihr Handy.'
    : r.mail ? 'Im Moment bereitet Lumen jede Woche eine E-Mail vor, die du selbst abschickst.' : '';
}
zeigen();
