// Baut lumi/texte/<sprache>.json: Texte aus korpus.js und ihre Vektoren (8 Bit). Braucht @huggingface/transformers und jsdom.
//   LUMI_HF=<Ordner mit dem Modell> node bau/texte.js de en fr it
const fs = require('fs'), path = require('path'), vm = require('vm'), { JSDOM } = require('jsdom'), { pipeline, env } = require('@huggingface/transformers');
env.cacheDir = env.localModelPath = process.env.LUMI_HF; env.allowLocalModels = true; env.allowRemoteModels = false;
const korpus = require('./korpus.js'), APP = path.join(__dirname, '../../mac-app'), UI = path.join(APP, 'ui'), ZIEL = path.join(__dirname, '../texte');

// Name, Untertitel und Suchwörter der Seiten, wie sie die Schnellsuche kennt
function seiten(l) {
  const d = new JSDOM('<body>', { runScripts: 'outside-only' });
  if (l !== 'de') { d.window.LUMEN_LANG = l; d.window.LUMEN_T = JSON.parse(fs.readFileSync(path.join(APP, 'i18n', l + '.json'), 'utf8')); d.window.eval(fs.readFileSync(path.join(UI, 'i18n.js'), 'utf8')); }
  const t = s => (l === 'de' || !s ? s || '' : d.window.t(s));
  d.window.eval(fs.readFileSync(path.join(UI, 'symbole.js'), 'utf8')); const w = d.window;
  const src = fs.readFileSync(path.join(UI, 'schnellsuche.js'), 'utf8'), W = vm.runInNewContext('(' + /const WORTE = (\{[\s\S]*?\n\});/.exec(src)[1] + ')'), E = vm.runInNewContext('(' + /const EINST = (\[[\s\S]*?\n\]);/.exec(src)[1] + ')');
  const weg = ['whatsapp', 'telegram', 'threema', 'zoom'];
  const out = [...w.LUMEN_GRUPPEN, ...w.LUMEN_SUCHE_DAZU].flatMap(([, s]) => s).filter(([k]) => !weg.includes(k)).map(([k, sub]) => ({ k, name: t(w.LUMEN_NAMEN[k]), sub: t(sub), worte: t(W[k]) }));
  for (const [k, name, worte] of E) out.push({ k: 'einstellungen#' + k, name: t(name), sub: t('Einstellungen'), worte: t(worte) });
  return out;
}

(async () => {
  const f = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { dtype: 'fp32' });
  fs.mkdirSync(ZIEL, { recursive: true });
  const rechnen = async satz => {
    const v = new Int8Array(satz.length * 384), folge = satz.map((_, i) => i).sort((a, b) => satz[a].length - satz[b].length); // ähnlich lange zusammen rechnen
    for (let i = 0; i < folge.length; i += 16) {
      const teil = folge.slice(i, i + 16), r = (await f(teil.map(k => satz[k]), { pooling: 'mean', normalize: true })).data;
      teil.forEach((k, j) => { const e = r.slice(j * 384, (j + 1) * 384), m = Math.max(...e.map(Math.abs)); for (let q = 0; q < 384; q++) v[k * 384 + q] = Math.round(e[q] / m * 127); });
    }
    return Buffer.from(v.buffer).toString('base64');
  };
  for (const l of process.argv.slice(2)) {
    if (l === 'not') { const N = require('./not.js'), s = [...N.not, ...N.sorge, ...N.harmlos]; fs.writeFileSync(path.join(ZIEL, 'not.json'), JSON.stringify({ z: s.map((_, i) => (i < N.not.length ? 1 : 0)), v: await rechnen(s.map(x => 'query: ' + x)) })); continue; }
    const d = korpus(l), satz = [], z = [];
    d.forEach((x, i) => {
      satz.push('passage: ' + x.titel + '. ' + x.text.replace(/\n/g, ' ').slice(0, 600)); z.push(i);
      if (x.frage) { satz.push('query: ' + (typeof x.frage === 'string' ? x.frage : x.titel)); z.push(i); }
      for (const q of x.auch || []) { satz.push('query: ' + q); z.push(i); }
    });
    fs.writeFileSync(path.join(ZIEL, l + '.json'), JSON.stringify({ sprache: l, d, z, seiten: seiten(l), v: await rechnen(satz) }));
    console.log(l, d.length, 'Texte', satz.length, 'Vektoren', (fs.statSync(path.join(ZIEL, l + '.json')).size / 1e6).toFixed(2), 'MB');
  }
})();
