// Wiederkehrende Aufgaben: das nächste Datum, nachdem man eine abgehakt hat. Reine Logik, damit sie sich testen lässt.
// Am iPhone rechnet Tools.swift gleich.
const p2 = n => String(n).padStart(2, '0');
const key = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const istTag = t => Number.isInteger(t) && t >= 1 && t <= 31;

// Immer nach heute: Wer fünf Tage nicht abgehakt hat, soll nicht fünfmal klicken müssen.
// Monatlich am 31. fällt in kurzen Monaten auf den letzten Tag und danach wieder auf den 31. (x.monatstag).
function naechstes(x, heute) {
  const [y, m, d] = x.datum.split('-').map(Number), tag = istTag(x.monatstag) ? x.monatstag : d;
  for (let n = 1; ; n++) {
    let k;
    if (x.wdh === 'taeglich') k = key(new Date(y, m - 1, d + n));
    else if (x.wdh === 'woechentlich') k = key(new Date(y, m - 1, d + 7 * n));
    else { const letzter = new Date(y, m + n, 0).getDate(); k = key(new Date(y, m - 1 + n, Math.min(tag, letzter))); }
    if (k > heute) return k;
  }
}
// Der Tag im Monat, den die Person gewählt hat; er bleibt, solange sie das Datum nicht ändert
function monatstag(x, alt) {
  if (x.wdh !== 'monatlich' || !x.datum) return 0;
  return alt && alt.wdh === 'monatlich' && alt.datum === x.datum && istTag(alt.monatstag) ? alt.monatstag : +x.datum.slice(8);
}
module.exports = { naechstes, monatstag };
