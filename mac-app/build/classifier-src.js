import * as tf from '@tensorflow/tfjs';
import { load } from 'nsfwjs/core';
import { MobileNetV2Model } from 'nsfwjs/models/mobilenet_v2';
import { MobileNetV2MidModel } from 'nsfwjs/models/mobilenet_v2_mid';
let modelP = null;
const getModel = () => modelP || (modelP = (async () => {
  try { await tf.setBackend('webgl'); } catch { await tf.setBackend('cpu'); }
  await tf.ready(); tf.enableProdMode();
  return load('MobileNetV2', { modelDefinitions: [MobileNetV2Model] });
})());
const SIZE = 224;
const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE;
const ctx = canvas.getContext('2d', { willReadFrequently: true });
let chain = Promise.resolve();
async function werte(modell, flaeche) {
  const p = Object.fromEntries((await modell.classify(flaeche, 5)).map(x => [x.className, x.probability]));
  return { porn: p.Porn || 0, hentai: p.Hentai || 0, sexy: p.Sexy || 0, neutral: p.Neutral || 0, drawing: p.Drawing || 0 };
}
// Zweite Meinung für auffällige Standbilder (23.12.): Das kleine Modell hielt auf nau.ch Hockeyspieler, Autos und Ladenregale für
// anzüglich (80 von 990 Bildern zu Unrecht). Ein zweites, etwas grösseres Modell sieht sich darum jedes Bild mit einem Verdacht nochmals
// an, ganz und als Quadrat aus der Mitte. Nur wenn es beide Male praktisch nichts findet, wird das Bild frei; im Zweifel bleibt es verdeckt.
// Umgekehrt meldet es Badebilder, die das erste nur schwach auffällig fand. Videobilder bleiben ohne zweite Meinung (eigene Regeln in content.js).
const VERDACHT = 0.1, NICHTS = 0.06;
let zweitesP = null;
const zweites = () => zweitesP || (zweitesP = getModel().then(() => load('MobileNetV2Mid', { modelDefinitions: [MobileNetV2MidModel] })).catch(e => { zweitesP = null; throw e; }));
const canvas2 = document.createElement('canvas'); canvas2.width = canvas2.height = SIZE;
const ctx2 = canvas2.getContext('2d', { willReadFrequently: true });
const summe = s => s.porn + s.hentai + s.sexy;
async function zweiteMeinung(erste, bild, w, h) {
  if (summe(erste) < VERDACHT) return erste;
  try {
    const m = await zweites(), q = Math.min(w, h);
    const sieh = (x, y, b, c) => { ctx2.imageSmoothingQuality = 'high'; ctx2.fillStyle = '#fff'; ctx2.fillRect(0, 0, SIZE, SIZE); ctx2.drawImage(bild, x, y, b, c, 0, 0, SIZE, SIZE); return werte(m, canvas2); };
    const ganz = await sieh(0, 0, w, h), mitte = w === h ? ganz : await sieh((w - q) / 2, (h - q) / 2, q, q);
    const sicher = erste.sexy >= 0.93 || erste.porn + erste.hentai >= 0.9; // sehr deutlich: bleibt, was immer das zweite Modell sagt
    if (!sicher && Math.max(summe(ganz), summe(mitte)) < NICHTS) return summe(ganz) > summe(mitte) ? ganz : mitte;
    if (!verdict(erste, true) && verdict(ganz, true) && ganz.sexy >= 0.15) return ganz;
  } catch { /* zweites Modell nicht da: Das erste Urteil gilt */ }
  return erste;
}
// Bewegte Bilder (GIF, WebP, PNG): bis zu 8 Einzelbilder über die ganze Länge prüfen, das ungünstigste zählt.
// Früher sah Lumen nur das erste Bild, das oft harmlos ist.
function bewegt(bytes, type) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes.buffer || bytes);
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'image/gif';
  if (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  if (b[0] === 0x89 && b[1] === 0x50 && /png|apng/.test(type || 'png')) return 'image/png';
  return '';
}
async function runBewegt(id, bytes, typ, video) {
  if (typeof ImageDecoder === 'undefined') return false;
  let dec;
  try {
    dec = new ImageDecoder({ data: bytes, type: typ });
    await dec.tracks.ready;
    const n = dec.tracks.selectedTrack ? dec.tracks.selectedTrack.frameCount : 1;
    if (!n || n < 2) { dec.close(); return false; }
    const proben = Math.min(8, n), schlimmst = { porn: 0, hentai: 0, sexy: 0, neutral: 1, drawing: 0 };
    for (let i = 0; i < proben; i++) {
      const { image } = await dec.decode({ frameIndex: Math.floor(i * n / proben) });
      ctx.clearRect(0, 0, SIZE, SIZE); ctx.drawImage(image, 0, 0, SIZE, SIZE);
      let sc = await werte(await getModel(), canvas);
      if (!video) sc = await zweiteMeinung(sc, image, image.displayWidth, image.displayHeight);
      image.close();
      if (sc.porn + sc.hentai + sc.sexy > schlimmst.porn + schlimmst.hentai + schlimmst.sexy) Object.assign(schlimmst, sc);
    }
    dec.close();
    window.kfc.reply(id, { ok: true, scores: schlimmst, frames: proben });
    return true;
  } catch { try { dec && dec.close(); } catch {} return false; }
}
async function run({ id, bytes, type, prio }) {
  const video = !!prio || /;\s*video/.test(type || ''); // Mac: prio, iPhone: Zusatz im Typ
  try {
    if (/svg/.test(type)) return window.kfc.reply(id, { ok: true, scores: null });
    const bt = bewegt(bytes, type);
    if (bt && await runBewegt(id, bytes, bt, video)) return;
    const bmp = await createImageBitmap(new Blob([bytes], { type }));
    ctx.clearRect(0, 0, SIZE, SIZE); ctx.drawImage(bmp, 0, 0, SIZE, SIZE);
    let sc = await werte(await getModel(), canvas);
    if (!video) sc = await zweiteMeinung(sc, bmp, bmp.width, bmp.height);
    bmp.close();
    window.kfc.reply(id, { ok: true, scores: sc });
  } catch (e) { window.kfc.reply(id, { ok: false, error: String(e && e.message || e) }); }
}
function verdict(sc, strict) {
  const ex = sc.porn + sc.hentai;
  return strict ? (ex >= 0.3 || sc.sexy >= 0.45 || ex + sc.sexy >= 0.6) : (ex >= 0.55 || sc.sexy >= 0.85);
}
async function scoreCanvas() {
  const preds = await (await getModel()).classify(canvas, 5);
  const p = Object.fromEntries(preds.map(x => [x.className, x.probability]));
  return { porn: p.Porn || 0, hentai: p.Hentai || 0, sexy: p.Sexy || 0 };
}
// Video-Datei prüfen: viele Einzelbilder über die ganze Länge verteilt
async function runVideo({ id, video, strict }) {
  const v = document.createElement('video');
  v.muted = true; v.preload = 'auto'; v.src = video;
  try {
    await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('Format')); setTimeout(() => rej(new Error('Zeit')), 30000); });
    const d = v.duration;
    if (!isFinite(d) || d <= 0) throw new Error('Dauer');
    const n = Math.max(16, Math.min(120, Math.round(d / 15)));
    let bad = 0;
    for (let i = 0; i < n; i++) {
      v.currentTime = d * (i + 0.5) / n;
      await new Promise((res, rej) => { v.onseeked = res; setTimeout(() => rej(new Error('Seek')), 15000); });
      ctx.drawImage(v, 0, 0, SIZE, SIZE);
      if (verdict(await scoreCanvas(), strict)) { bad++; if (bad >= 2) break; }
    }
    window.kfc.reply(id, { ok: true, bad: bad >= (strict ? 1 : 2), badFrames: bad, frames: n });
  } catch (e) {
    window.kfc.reply(id, { ok: false, error: String(e.message || e) });
  } finally { v.removeAttribute('src'); v.load(); }
}
// PDF-Datei prüfen (Downloads): bis zu 60 Seiten als Bild, dazu der Text. pdf.js kommt aus ui/pdfjs (nicht mitgebündelt).
async function runPdf({ id, pdf, strict, passwort }) {
  try {
    const pdfjs = await import(/* lumen */ new URL('pdfjs/pdf.min.mjs', location.href).href);
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs/pdf.worker.min.mjs', location.href).href;
    const daten = new Uint8Array(await (await fetch(pdf)).arrayBuffer());
    const doc = await pdfjs.getDocument({ data: daten, isEvalSupported: false, ...(passwort ? { password: String(passwort) } : {}) }).promise;
    const n = doc.numPages, proben = Math.min(60, n);
    const seite = document.createElement('canvas'), sctx = seite.getContext('2d');
    let bad = 0, text = '';
    for (let i = 0; i < proben; i++) {
      const page = await doc.getPage(1 + Math.floor(i * n / proben));
      const vp0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: 448 / Math.max(vp0.width, vp0.height) });
      seite.width = Math.ceil(vp.width); seite.height = Math.ceil(vp.height);
      sctx.fillStyle = '#fff'; sctx.fillRect(0, 0, seite.width, seite.height);
      await page.render({ canvasContext: sctx, viewport: vp }).promise;
      ctx.drawImage(seite, 0, 0, SIZE, SIZE);
      if (verdict(await scoreCanvas(), strict)) { bad++; if (bad >= (strict ? 1 : 2)) break; }
      if (text.length < 200000) { try { text += ' ' + (await page.getTextContent()).items.map(x => x.str).join(' '); } catch {} }
      page.cleanup();
    }
    await doc.destroy();
    window.kfc.reply(id, { ok: true, bad: bad >= (strict ? 1 : 2), badFrames: bad, frames: proben, text: text.slice(0, 200000) });
  } catch (e) { window.kfc.reply(id, { ok: false, error: String(e && e.message || e), passwort: !!(e && e.name === 'PasswordException') }); }
}
// Ein Bild aus einem fremden Video (über lumen://app/__vp/…, siehe main.js): Video-Elemente bleiben für weitere Stichproben offen
const frameVideos = new Map();
async function runFrame({ id, frame, t }) {
  try {
    let v = frameVideos.get(frame);
    if (!v) {
      v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = frame;
      await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('Format')); setTimeout(() => rej(new Error('Zeit')), 15000); });
      frameVideos.set(frame, v);
      while (frameVideos.size > 4) { const [k, alt] = frameVideos.entries().next().value; alt.removeAttribute('src'); alt.load(); frameVideos.delete(k); }
    }
    const d = isFinite(v.duration) && v.duration > 0 ? v.duration : t + 1;
    v.currentTime = Math.min(Math.max(0, t), Math.max(0, d - 0.1));
    await new Promise((res, rej) => { v.onseeked = res; v.onerror = () => rej(new Error('Seek')); setTimeout(() => rej(new Error('Seek')), 10000); });
    ctx.drawImage(v, 0, 0, SIZE, SIZE);
    window.kfc.reply(id, { ok: true, scores: { ...(await scoreCanvas()), neutral: 0, drawing: 0 } });
  } catch (e) {
    const v = frameVideos.get(frame); if (v) { v.removeAttribute('src'); v.load(); frameVideos.delete(frame); }
    window.kfc.reply(id, { ok: false, error: String(e && e.message || e) });
  }
}
// Zwei Warteschlangen (19.12.): Standbilder laufender Videos kommen vor allen Seitenbildern dran,
// sonst wartet das erste Video auf YouTube hinter Dutzenden Vorschaubildern.
const eilig = [], normal = []; let laeuft = false;
async function abarbeiten() {
  if (laeuft) return; laeuft = true;
  try { for (let job; (job = eilig.shift() || normal.shift());) { await (job.video ? runVideo(job) : job.frame ? runFrame(job) : job.pdf ? runPdf(job) : run(job)); } } finally { laeuft = false; }
}
window.kfc.onClassify(job => { (job.prio ? eilig : normal).push(job); chain = chain.then(abarbeiten); });
// Gleich beim Start das Modell laden und einmal rechnen lassen: Die erste Rechnung (Grafik-Shader) dauert sonst beim ersten Video Sekunden.
// Auf einer eigenen Fläche: Auf der gemeinsamen übermalte es das erste Bild, das schon wartete, und dieses galt als harmlos (22.12., test/erste-bildpruefung-test.js)
getModel().then(m => { const c = document.createElement('canvas'); c.width = c.height = SIZE; const x = c.getContext('2d'); x.fillStyle = '#888'; x.fillRect(0, 0, SIZE, SIZE); return m.classify(c, 1).then(() => zweites()).then(z => z.classify(c, 1)); }).catch(() => {});
