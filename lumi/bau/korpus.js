// Sammelt die geprüften Texte, aus denen Lumi antwortet, je Sprache: Hilfe, «Zuerst verstehen», Impulse, Heilige, Patrone,
// Gebete, Glaubensgrundlagen (glaube.json) und die Seiten von Lumen. Nichts wird hier umformuliert.
// Braucht jsdom (NODE_PATH).
const fs = require('fs'), path = require('path'), vm = require('vm'), { JSDOM } = require('jsdom');
const APP = path.join(__dirname, '../../mac-app'), UI = path.join(APP, 'ui'), WEB = path.join(__dirname, '../../website/src');
const lies = f => fs.readFileSync(f, 'utf8');
const TEXTE = {
  de: { fest: 'Fest', patron: 'Schutzpatron', hilfe: 'Lumen-Hilfe', heilige: 'Tagesheiliger', mein: 'Mein Patron', gebete: 'Gebete', kapitel: 'Zuerst verstehen' },
  en: { fest: 'Feast day', patron: 'Patron saint', hilfe: 'Lumen help', heilige: 'Saint of the day', mein: 'My patron saint', gebete: 'Prayers', kapitel: 'Understand first' },
  fr: { fest: 'Fête', patron: 'Patron', hilfe: 'Aide de Lumen', heilige: 'Saint du jour', mein: 'Mon saint patron', gebete: 'Prières', kapitel: 'Comprendre d’abord' },
  it: { fest: 'Festa', patron: 'Patrono', hilfe: 'Guida di Lumen', heilige: 'Santo del giorno', mein: 'Il mio patrono', gebete: 'Preghiere', kapitel: 'Prima capire' }
};
const LOCALE = { de: 'de-CH', en: 'en-GB', fr: 'fr-CH', it: 'it-CH' };
// Auszeichnungen weg, Absätze bleiben als Zeilen
const plain = h => String(h || '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<cite>/g, ' (').replace(/<\/cite>/g, ')').replace(/<(br|\/p|\/li|\/tr|\/h[1-4]|\/div)[^>]*>/g, '\n').replace(/<li[^>]*>/g, '• ')
  .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '\u00a0').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/[ \t\r]+/g, ' ').replace(/ *\n\s*/g, '\n').trim();
const zeile = h => plain(h).replace(/\n/g, ' ');

function daten(l) {
  const w = {}, c = vm.createContext({ window: w, globalThis: w, document: { documentElement: { classList: { contains: () => false } } } });
  for (const f of ['heilige', 'patrone', 'motivation', 'verstehen']) vm.runInContext(lies(path.join(UI, f + (l === 'de' ? '' : '.' + l) + '.js')), c);
  vm.runInContext(lies(path.join(UI, 'gebete-texte.js')), c);
  return w;
}
// Eine Lumen-Seite in der Sprache aufrufen, wie es die App tut, und die Fragen herauslesen
function seite(html, l) {
  const d = new JSDOM(html.replace(/<script[\s\S]*?<\/script>/g, ''), { runScripts: 'outside-only' });
  if (l) { d.window.LUMEN_LANG = l; d.window.LUMEN_T = JSON.parse(lies(path.join(APP, 'i18n', l + '.json'))); d.window.eval(lies(path.join(UI, 'i18n.js'))); d.window.document.dispatchEvent(new d.window.Event('DOMContentLoaded')); }
  const out = [...d.window.document.querySelectorAll('details')].map(x => { const s = x.querySelector('summary'), t = s.innerHTML; s.remove(); return [t, x.innerHTML]; });
  const t = d.window.t; return { fragen: out, t: s => (l && t ? t(s) : s) };
}

// Stellenangaben, wie sie in der Sprache üblich sind
const STELLEN = {
  de: [], en: [['KKK', 'CCC'], ['Johannes Paul II.', 'John Paul II'], ['Dtn', 'Deut'], ['Makk', 'Macc'], ['Kor', 'Cor'], ['Jes', 'Isa'], [/(\d),(\d)/g, '$1:$2']],
  fr: [['KKK', 'CEC'], ['Johannes Paul II.', 'Jean-Paul II'], ['Dtn', 'Dt'], ['Makk', 'M'], ['Kor', 'Co'], ['Jes', 'Is']], it: [['KKK', 'CCC'], ['Johannes Paul II.', 'Giovanni Paolo II'], ['Dtn', 'Dt'], ['Makk', 'Mac'], ['Kor', 'Cor'], ['Jes', 'Is']]
};
const stelle = (q, l) => STELLEN[l].reduce((s, [a, b]) => s.replace(a, b), q);

module.exports = l => {
  const T = TEXTE[l], w = daten(l), D = [], da = new Set();
  const dazu = d => { d.titel = zeile(d.titel); d.text = plain(d.text); const k = d.art + d.titel.replace(/\s/g, ' '); if (d.text && !da.has(k)) { da.add(k); D.push(d); } };
  const hilfe = seite(lies(path.join(UI, 'hilfe.html')), l === 'de' ? null : l);
  for (const [h, t] of hilfe.fragen) dazu({ art: 'hilfe', titel: h, frage: 1, text: t, quelle: T.hilfe, ziel: 'hilfe' });
  for (const [h, t] of seite(lies(path.join(WEB, l === 'de' ? '' : l, 'hilfe.html'))).fragen) dazu({ art: 'hilfe', titel: h, frage: 1, text: t, quelle: T.hilfe, ziel: 'hilfe' });
  for (const g of require('../glaube.json')) dazu({ art: 'glaube', titel: g[l][0], frage: g[l][1], text: g[l][2], quelle: stelle(g.q, l), ziel: '' });
  for (const k of w.LUMEN_VERSTEHEN.kap) {
    k.h.split('<h2>').forEach((t, i) => { const [h, ...r] = i ? t.split('</h2>') : [k.t, t]; dazu({ art: 'thema', titel: i ? h : k.t, text: r.join(' '), quelle: T.kapitel + ': ' + zeile(k.t), beleg: [].concat(k.q || []).map(zeile).join(' '), ziel: 'verstehen' }); });
    if (k.b) dazu({ art: 'bibel', titel: k.b[1], text: k.b[0], quelle: k.b[1], ziel: 'bibel' });
  }
  for (const m of w.LUMEN_MOTIVATION) dazu({ art: 'thema', titel: m.h, text: m.t, quelle: zeile(m.q), ziel: 'warum' });
  const tag = d => { const [m, t] = d.split('-').map(Number); return new Date(2024, m - 1, t).toLocaleDateString(LOCALE[l], { day: 'numeric', month: 'long' }); };
  for (const [d, v] of Object.entries(w.LUMEN_HEILIGE)) dazu({ art: 'heilige', titel: v[0], text: T.fest + ': ' + tag(d) + '\n' + v[1], quelle: T.heilige, ziel: 'heute' });
  for (const p of w.LUMEN_PATRONE) dazu({ art: 'patron', titel: p.name, text: T.fest + ': ' + tag(p.fest) + '\n' + T.patron + ': ' + p.schutz + '\n' + p.kurz, quelle: T.mein, ziel: 'patron' });
  for (const g of Object.values(w.LUMEN_GEBETE[l].gebete)) dazu({ art: 'gebet', titel: g.t, text: (g.v || '') + '\n' + (g.a || ''), quelle: T.gebete, ziel: 'gebete' });
  // Andere Arten, dasselbe zu fragen (umfragen.json): zählen nur beim Suchen, angezeigt wird der geprüfte Text
  for (const [t, q] of Object.entries(require('../umfragen.json')[l])) {
    const d = D.filter(x => x.titel.replace(/\s/g, ' ') === t); if (!d.length) throw new Error(`umfragen.json (${l}): «${t}» gibt es nicht`);
    d.forEach(x => { x.auch = q; });
  }
  return D;
};
if (require.main === module) for (const l of ['de', 'en', 'fr', 'it']) { const z = {}, D = module.exports(l); D.forEach(d => { z[d.art] = (z[d.art] || 0) + 1; }); console.log(l, D.length, z, JSON.stringify(D[8]).slice(0, 260)); }
