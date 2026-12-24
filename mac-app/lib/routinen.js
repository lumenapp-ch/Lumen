// «Meine Routinen» (ui/routinen.html): Morgen, Heimkommen und Abend, je mit einem Auslöser und ein bis drei kleinen Schritten.
// Gleiche Regeln am iPhone über JavaScriptCore (Routinen.swift), darum ohne require. Gespeichert wird im Tagebuch:
//   config.routinen = { abend: { a: 'Nach dem Abwasch', s: ['Handy im Gang laden', …], k: 'der kleinste Schritt', an: true } }
//   days[Tag].routinen = { abend: { t: ['abgehakte Schritte'], k: true } }   (k: heute nur das Kleinste)
// Was jemand auslässt, wird nirgends gezählt.
'use strict';
const ZEITEN = ['morgen', 'heim', 'abend'], MAX = 3, LAENGE = 60;
const text = x => typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, LAENGE) : '';
const texte = l => [...new Set((Array.isArray(l) ? l : []).map(text).filter(Boolean))].slice(0, MAX);

function eine(x) {
  const a = text(x && x.a), s = texte(x && x.s); if (!a || !s.length) return null;
  const k = text(x.k); return { a, s, k: s.includes(k) ? k : s[0], an: x.an !== false };
}
function sauber(roh) {
  const r = {}; for (const z of ZEITEN) { const x = eine((roh || {})[z]); if (x) r[z] = x; }
  return r;
}
// Haken von heute: nur Schritte, die es in der Routine noch gibt
function heute(roh, r) {
  const t = {};
  for (const z of ZEITEN) if (r[z]) { const x = (roh || {})[z] || {}; t[z] = { t: texte(x.t).filter(y => r[z].s.includes(y)), k: x.k === true }; }
  return t;
}
// Gibt den neuen Stand zurück; config und tag stehen nur dabei, wenn sie zu speichern sind
function befehl(roh, tagRoh, cmd, arg) {
  const r = sauber(roh), t = heute(tagRoh, r), z = arg && arg.z, raus = {};
  if (ZEITEN.includes(z)) {
    if (cmd === 'setzen') { const x = eine({ ...arg, an: true }); if (x) { r[z] = x; raus.config = r; } }
    else if (r[z]) {
      if (cmd === 'an') { r[z].an = arg.an === true; raus.config = r; }
      if (cmd === 'weg') { delete r[z]; raus.config = r; }
      if (cmd === 'tun' && r[z].s.includes(arg.x)) { t[z].t = t[z].t.filter(y => y !== arg.x).concat(arg.an === true ? [arg.x] : []); raus.tag = t; }
      if (cmd === 'klein') { t[z].k = arg.an === true; raus.tag = t; }
    }
  }
  return { r, t: heute(t, r), ...raus };
}
// Welche Tageszeit war oft schwer? slots aus schwierige-zeiten.js (am iPhone Risk.profile). '' = noch zu wenig bekannt
const zeitVon = h => h >= 4 && h < 10 ? 'morgen' : h >= 16 && h < 20 ? 'heim' : h >= 20 || h < 4 ? 'abend' : '';
function schwer(slots) {
  const x = (slots || []).filter(y => zeitVon(y.from)).sort((a, b) => b.n - a.n)[0];
  return x ? zeitVon(x.from) : '';
}
module.exports = { ZEITEN, sauber, heute, befehl, schwer };
