import * as tf from '@tensorflow/tfjs';
import { setWasmPaths } from '@tensorflow/tfjs-backend-wasm';
import { load } from 'nsfwjs/core';
import { MobileNetV2Model } from 'nsfwjs/models/mobilenet_v2';
import { bildmodell } from './bildmodell.js';
import { bildteile } from './bildteile.mjs';
let modelP = null;
const getModel = () => modelP || (modelP = (async () => {
  // Mit Grafikkarte über WebGL. Ohne (gesperrter Treiber, virtueller Computer) über WebAssembly, das ist rund zehnmal schneller als reines JavaScript.
  const wasm = async () => {
    const datei = new URL('tfjs-backend-wasm-simd.wasm', location.href).href;
    setWasmPaths(Object.fromEntries(['tfjs-backend-wasm.wasm', 'tfjs-backend-wasm-simd.wasm', 'tfjs-backend-wasm-threaded-simd.wasm'].map(n => [n, datei])));
    return tf.setBackend('wasm');
  };
  if (!await tf.setBackend('webgl').catch(() => false) && !await wasm().catch(() => false)) await tf.setBackend('cpu');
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
// Urteil nach dem Massstab von Lumen (23.12.): Das alte Modell (NSFWJS) hielt 28 von 100 harmlosen Bildern für anzüglich, das neue
// (build/bildmodell.js) noch 2 bis 3, bei etwas mehr Treffern. Das neue entscheidet darum über leicht Bekleidetes und Aufreizendes.
// Für Eindeutiges zählen beide: Was das alte für eindeutig hält, wird nur frei, wenn das neue praktisch sicher ist, dass es harmlos ist.
// Ist sich das alte ganz sicher (EINDEUTIG), behält es das letzte Wort: Eindeutiges wurde nie an echten Bildern gemessen.
// Gilt für Standbilder und Videobilder. Fehlt das neue Modell oder kann das Gerät nur mit reinem JavaScript rechnen, gilt das alte Urteil allein (strenger).
const GRENZE = 0.6, SEHR_SICHER = 0.9, HARMLOS = 0.05, EINDEUTIG = 0.97, LANGSAM = 4000;
// Hat das alte nur einen schwachen Verdacht (unter 0,6) und das neue hält das Bild für harmlos, ist es frei (26.12.): ein Drittel weniger
// Fehlalarme bei 2135 harmlosen Bildern, und von 370 heiklen ging keines verloren
const EHER_HARMLOS = 0.2, SCHWACH = 0.6;
let massstabP = null, zeiten = [];
const massstab = () => massstabP || (massstabP = (async () => {
  await getModel();
  if (tf.getBackend() === 'cpu') return null;
  const r = await fetch(new URL('bild-modell.bin', location.href).href);
  if (!r.ok) throw new Error('Bildmodell fehlt');
  return bildmodell(new Uint8Array(await r.arrayBuffer()));
})().catch(e => { console.warn('Lumen: neues Bildmodell nicht geladen', e && e.message); return null; }));
// So umgerechnet, dass die Schwellen überall in Lumen passen: 0.6 → 0.45 (streng), 0.9 → 0.85 (normal)
const aufreizend = p => p < GRENZE ? p * 0.7 : p < SEHR_SICHER ? 0.45 + (p - GRENZE) / (SEHR_SICHER - GRENZE) * 0.4 : 0.85 + (p - SEHR_SICHER) / (1 - SEHR_SICHER) * 0.15;
async function urteil(flaeche) {
  const alt = await werte(await getModel(), flaeche), neu = await massstab();
  if (!neu) return alt;
  // Sehr langsame Geräte: Das neue Modell sieht nur noch an, was das alte verdächtig findet
  if (zeiten.length > 4 && Math.min(...zeiten.slice(-3)) > LANGSAM && alt.porn + alt.hentai + alt.sexy < 0.1) return alt;
  let p, figur, reiz;
  try { const t = performance.now(); ({ p, figur, reiz } = await neu(flaeche)); zeiten = [...zeiten.slice(-9), performance.now() - t]; } catch (e) { console.warn('Lumen: neues Bildmodell', e && e.message); return alt; }
  const ex = alt.porn + alt.hentai, f = (p < HARMLOS && ex < EINDEUTIG) || (p < EHER_HARMLOS && ex < SCHWACH) ? 0.2 : 1, sexy = aufreizend(p), porn = alt.porn * f, hentai = alt.hentai * f;
  return { porn, hentai, sexy, neutral: Math.max(0, 1 - Math.max(sexy, porn + hentai)), drawing: alt.drawing, figur, reiz }; // figur und reiz gibt es nur, wenn das neue Modell geurteilt hat
}
// Collagen und lange Bildstreifen (26.12.): Ist das ganze Bild unauffällig, schaut Lumen auch die einzelnen Fotos darin an (bildteile.mjs).
// Hier entscheidet das neue Modell, und nur, wenn es sehr sicher ist, denn mit der Zahl der Teile steigt auch die Zahl der Irrtümer. Das alte
// Modell allein verdeckte in den Teilen harmloser Bilder achtmal so viele. Messung: build/bildmodell/README.md
const TEIL_SICHER = 0.95, TEIL_ZU_ZWEIT = 0.8, TEIL_ZEIT = 5000;
const gross = document.createElement('canvas'), gctx = gross.getContext('2d', { willReadFrequently: true });
async function teileUrteil(bmp, ganz) {
  const neu = await massstab(), kurz = Math.min(bmp.width, bmp.height), lang = Math.max(bmp.width, bmp.height);
  // 224×224: Ausschnitt der Bildschirmprüfung oder Videobild, schon verkleinert. Sehr kleine Bilder haben zu wenig Punkte.
  if (!neu || ganz.figur === undefined || kurz < 90 || lang < 200 || (bmp.width === SIZE && bmp.height === SIZE) || verdict(ganz, true)) return ganz;
  const m = Math.min(1, 256 / kurz, 1600 / lang), b = gross.width = Math.round(bmp.width * m), h = gross.height = Math.round(bmp.height * m);
  gctx.fillStyle = '#fff'; gctx.fillRect(0, 0, b, h); gctx.drawImage(bmp, 0, 0, b, h);
  const start = performance.now();
  for (const t of bildteile(gctx.getImageData(0, 0, b, h).data, b, h)) {
    if (performance.now() - start > TEIL_ZEIT) break; // langsame Geräte: die grössten Teile zuerst, der Rest bleibt beim Urteil über das ganze Bild
    ctx.clearRect(0, 0, SIZE, SIZE); ctx.drawImage(bmp, t.x / b * bmp.width, t.y / h * bmp.height, t.b / b * bmp.width, t.h / h * bmp.height, 0, 0, SIZE, SIZE);
    const { p, figur, reiz } = await neu(canvas);
    if (p < TEIL_ZU_ZWEIT) continue;
    const alt = await werte(await getModel(), canvas);
    if (p >= TEIL_SICHER || alt.porn + alt.hentai >= 0.2) return { porn: alt.porn, hentai: alt.hentai, sexy: aufreizend(p), neutral: 0, drawing: alt.drawing, figur, reiz, teil: true };
  }
  return ganz;
}
// Bewegte Bilder (GIF, WebP, PNG): 8 Einzelbilder über die ganze Länge und die 4 am längsten gezeigten prüfen, das ungünstigste zählt.
// Früher sah Lumen nur das erste Bild, das oft harmlos ist.
function bewegt(bytes, type) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes.buffer || bytes);
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'image/gif';
  if (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  if (b[0] === 0x89 && b[1] === 0x50 && /png|apng/.test(type || 'png')) return 'image/png';
  return '';
}
async function runBewegt(id, bytes, typ) {
  if (typeof ImageDecoder === 'undefined') return false;
  let dec;
  try {
    dec = new ImageDecoder({ data: bytes, type: typ });
    await dec.tracks.ready;
    const n = dec.tracks.selectedTrack ? dec.tracks.selectedTrack.frameCount : 1;
    if (!n || n < 2) { dec.close(); return false; }
    const stellen = new Set(Array.from({ length: Math.min(8, n) }, (_, i) => Math.floor(i * n / Math.min(8, n))));
    if (n > 8 && n <= 300) {
      const dauer = [];
      for (let i = 0; i < n; i++) { const { image } = await dec.decode({ frameIndex: i }); dauer.push([image.duration || 0, i]); image.close(); }
      const mittel = dauer.reduce((a, x) => a + x[0], 0) / n;
      dauer.filter(x => x[0] > 1.5 * mittel).sort((a, b) => b[0] - a[0]).slice(0, 4).forEach(x => stellen.add(x[1]));
    }
    const schlimmst = { porn: 0, hentai: 0, sexy: 0, neutral: 1, drawing: 0 };
    for (const stelle of stellen) {
      const { image } = await dec.decode({ frameIndex: stelle });
      ctx.clearRect(0, 0, SIZE, SIZE); ctx.drawImage(image, 0, 0, SIZE, SIZE);
      image.close();
      const sc = await urteil(canvas);
      if (sc.porn + sc.hentai + sc.sexy > schlimmst.porn + schlimmst.hentai + schlimmst.sexy) Object.assign(schlimmst, sc);
    }
    dec.close();
    window.kfc.reply(id, { ok: true, scores: schlimmst, frames: stellen.size });
    return true;
  } catch { try { dec && dec.close(); } catch {} return false; }
}
// SVG-Dateien sind meist Symbole und Zeichnungen. Steckt ein Foto darin, wird die Datei gezeichnet und wie ein Foto geprüft.
async function svgZeichnen(bytes) {
  if (!/<(?:\w+:)?(?:image|feImage|foreignObject)[\s>]/i.test(new TextDecoder().decode(bytes))) return false;
  const url = URL.createObjectURL(new Blob([bytes], { type: 'image/svg+xml' }));
  try {
    const bild = new Image(); bild.src = url; await bild.decode();
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, SIZE, SIZE); ctx.drawImage(bild, 0, 0, SIZE, SIZE);
    return true;
  } finally { URL.revokeObjectURL(url); }
}
async function run({ id, bytes, type, prio }) {
  try {
    if (/svg/.test(type)) {
      if (!await svgZeichnen(bytes)) return window.kfc.reply(id, { ok: true, scores: null }); // reine Zeichnung
      return window.kfc.reply(id, { ok: true, scores: await urteil(canvas) });
    }
    const bt = bewegt(bytes, type);
    if (bt && await runBewegt(id, bytes, bt)) return;
    const bmp = await createImageBitmap(new Blob([bytes], { type }));
    ctx.clearRect(0, 0, SIZE, SIZE); ctx.drawImage(bmp, 0, 0, SIZE, SIZE);
    let scores = await urteil(canvas);
    if (!prio && !/;(?:video|ganz)/.test(type)) scores = await teileUrteil(bmp, scores); // bei Videobildern zählt das ganze Bild
    bmp.close();
    window.kfc.reply(id, { ok: true, scores });
  } catch (e) { window.kfc.reply(id, { ok: false, error: String(e && e.message || e) }); }
}
function verdict(sc, strict) {
  const ex = sc.porn + sc.hentai;
  return strict ? (ex >= 0.3 || sc.sexy >= 0.45 || ex + sc.sexy >= 0.6) : (ex >= 0.55 || sc.sexy >= 0.85);
}
const scoreCanvas = () => urteil(canvas);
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
const frameWeg = v => { if (v.dataset.ganz) URL.revokeObjectURL(v.dataset.ganz); v.removeAttribute('src'); v.load(); };
const ohneSprung = new Set(); // Videos, die sich nicht ganz laden liessen: nicht bei jedem Bild nochmals versuchen
async function ganzLaden(adresse, hoechstens = 80e6) {
  const abbruch = new AbortController(), uhr = setTimeout(() => abbruch.abort(), 15000);
  try {
    const r = await fetch(adresse, { signal: abbruch.signal }); if (!r.ok) throw new Error('Format');
    const teile = []; let n = 0;
    for (const l = r.body.getReader(); ;) { const { done, value } = await l.read(); if (done) break; n += value.length; if (n > hoechstens) { abbruch.abort(); throw new Error('zu gross'); } teile.push(value); }
    return URL.createObjectURL(new Blob(teile, { type: r.headers.get('content-type') || 'video/mp4' }));
  } finally { clearTimeout(uhr); }
}
async function runFrame({ id, frame, t }) {
  try {
    let v = frameVideos.get(frame);
    if (!v) {
      v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = frame;
      await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('Format')); setTimeout(() => rej(new Error('Zeit')), 15000); });
      frameVideos.set(frame, v);
      while (frameVideos.size > 4) { const [k, alt] = frameVideos.entries().next().value; frameWeg(alt); frameVideos.delete(k); }
    }
    const d = isFinite(v.duration) && v.duration > 0 ? v.duration : t + 1;
    v.currentTime = Math.min(Math.max(0, t), Math.max(0, d - 0.1));
    const da = () => new Promise((res, rej) => { v.onseeked = res; v.onerror = () => rej(new Error('Seek')); setTimeout(() => rej(new Error('Seek')), 10000); });
    await da();
    // Manche Server lassen kein Springen zu, das Video bleibt dann am Anfang stehen. Dann lädt Lumen es ganz und springt darin.
    // Geht auch das nicht, gilt das Bild als nicht geprüft. Nie den Anfang für die laufende Stelle halten.
    const ziel = () => Math.min(Math.max(0, t), Math.max(0, (isFinite(v.duration) && v.duration > 0 ? v.duration : t + 1) - 0.1));
    if (Math.abs(v.currentTime - ziel()) > 1.5) {
      if (v.src.startsWith('blob:') || ohneSprung.has(frame)) throw new Error('Seek');
      const ganz = await ganzLaden(frame).catch(e => { ohneSprung.add(frame); if (ohneSprung.size > 200) ohneSprung.delete(ohneSprung.values().next().value); throw e; });
      v.src = ganz; v.dataset.ganz = ganz;
      await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('Format')); setTimeout(() => rej(new Error('Zeit')), 10000); });
      const s = da(); v.currentTime = ziel(); await s;
      if (Math.abs(v.currentTime - ziel()) > 1.5) throw new Error('Seek');
    }
    ctx.drawImage(v, 0, 0, SIZE, SIZE);
    window.kfc.reply(id, { ok: true, scores: { ...(await scoreCanvas()), neutral: 0, drawing: 0 } });
  } catch (e) {
    const v = frameVideos.get(frame); if (v) { frameWeg(v); frameVideos.delete(frame); }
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
getModel().then(m => { const c = document.createElement('canvas'); c.width = c.height = SIZE; const x = c.getContext('2d'); x.fillStyle = '#888'; x.fillRect(0, 0, SIZE, SIZE); return m.classify(c, 1).then(massstab).then(neu => neu && neu(c)); }).catch(() => {});
