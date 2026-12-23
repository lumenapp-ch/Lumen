// Lumi im Hintergrund: lädt Modell und Texte und beantwortet Fragen, damit die Seite flüssig bleibt.
self.window = self; // die gemeinsamen Dateien hängen sich an window
importScripts('modell.js', 'kern.js', 'assistent-sprachen.js', 'assistent-kern.js', 'rechnen-kern.js', 'worte.js');
const GROSS = 56.2e6; let da = 0; // so viel ist beim ersten Mal zu laden
async function holen(f, art) {
  const r = await fetch(f); if (!r.ok) throw new Error(f + ' ' + r.status);
  if (art !== 'arrayBuffer' || !r.body) return r[art]();
  const teile = [], leser = r.body.getReader(); let n = 0;
  for (;;) { const { done, value } = await leser.read(); if (done) break; teile.push(value); n += value.length; da += value.length; postMessage({ stand: da / GROSS }); }
  // Die Versuchsseite liefert die Zahlen als Text (base64), weil Binärdateien dort nicht ausgeliefert werden
  const roh = new Uint8Array(n); let o = 0; for (const t of teile) { roh.set(t, o); o += t.length; }
  const txt = new TextDecoder('latin1'), ende = roh[n - 2] === 61 ? 2 : roh[n - 1] === 61 ? 1 : 0, b = new Uint8Array(n / 4 * 3 - ende), JE = 1 << 20; o = 0;
  for (let i = 0; i < n; i += JE) { const s = atob(txt.decode(roh.subarray(i, i + JE))); for (let k = 0; k < s.length; k++) b[o++] = s.charCodeAt(k); }
  return b.buffer;
}
let modell = null, not = null; const S = {};
async function sprache(l) {
  if (S[l]) return S[l];
  const d = await holen('texte-' + l + '.json', 'json'), k = {};
  for (const [b, titel, sub, text] of LUMI_BEISPIELE[l].d) (k[b] = k[b] || { roh: [] }).roh.push([titel, sub, text]);
  const eigene = LUMI_BEISPIELE[l].d.map(([b, titel, sub, text]) => ({ b, titel, sub, text }));
  const worte = eigene.map(e => new Set(lumiKern.wort([e.titel, e.sub, e.text].join(' ')))), bekannt = new Set(worte.flatMap(w => [...w]));
  return S[l] = {
    seiten: d.seiten, suchen: lumiKern.sucher(d),
    // Versuch: ein Beispiel passt, wenn es alle bekannten Wörter der Frage trägt. In Lumen sucht hier lib/alles-finden.js.
    eigenes: t => { const q = lumiKern.wort(t).filter(w => bekannt.has(w)); return q.length ? eigene.filter((_, i) => q.every(w => worte[i].has(w))) : []; }
  };
}
let bereit = null;
async function start(l) {
  if (!bereit) bereit = (async () => {
    const [plan, woerterTxt, woerterBin, schichtenBin] = await Promise.all([holen('modell.json', 'json'), holen('woerter.txt', 'text'), holen('woerter-zahlen.txt', 'arrayBuffer'), holen('schichten-zahlen.txt', 'arrayBuffer'), holen('not.json', 'json').then(d => { not = lumiKern.notsinn(d); })]);
    modell = lumiModell.laden({ plan, woerterTxt, woerterBin, schichtenBin });
  })();
  await Promise.all([bereit, sprache(l)]);
}
onmessage = async ({ data: { nr, l, frage } }) => {
  try {
    await start(l);
    if (frage === undefined) return postMessage({ nr, bereit: true });
    const t0 = performance.now(), w = await sprache(l);
    const a = await lumiKern.antworten(frage, { sprache: l, suchen: w.suchen, seiten: w.seiten, eigenes: w.eigenes, not, verstehen: lumenAssistent.verstehen, vektor: s => modell.vektor(s) });
    delete a.beste; if (a.b && a.b.art === 'rechnen') a.wert = (() => { try { return lumenRechnen(a.b.ausdruck); } catch { return null; } })();
    postMessage({ nr, a, ms: Math.round(performance.now() - t0) });
  } catch (e) { postMessage({ nr, fehler: String(e && e.message || e) }); }
};
