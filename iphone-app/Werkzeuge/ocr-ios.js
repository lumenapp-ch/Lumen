// Texterkennung am iPhone: Apple Vision in der App (schnell, ganz auf dem Gerät, ohne Sprachpakete in Lumen).
// Gleiche Schnittstelle wie ui/ocr.js am Mac (Tesseract). Wird von Werkzeuge/mac-seiten-uebernehmen.py als ocr.js eingesetzt.
function alsDataUrl(bild) {
  if (typeof bild === 'string') return Promise.resolve(bild);
  if (bild instanceof Blob) return new Promise((ok, nein) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = nein; r.readAsDataURL(bild); });
  let c = bild;
  if (!(bild instanceof HTMLCanvasElement)) { c = document.createElement('canvas'); c.width = bild.naturalWidth || bild.width; c.height = bild.naturalHeight || bild.height; c.getContext('2d').drawImage(bild, 0, 0); }
  return Promise.resolve(c.toDataURL('image/jpeg', 0.92));
}
// → { text, woerter: [{ t, x, y, w, h, sicherheit }], zeilen: [{ t, x, y, w, h, woerter }] } in Pixeln des Bildes
export async function erkennen(bild, opt = {}) {
  const r = await window.lumen.ocr('erkennen', { bild: await alsDataUrl(bild), sprache: window.LUMEN_LANG || 'de' });
  if (!r || r.fehler) throw new Error((r && r.fehler) || 'Die Texterkennung ging nicht.');
  const min = opt.minSicherheit ?? 35;
  const zeilen = (r.zeilen || []).map(z => ({ ...z, woerter: (z.woerter || []).filter(w => w.sicherheit >= min) })).filter(z => z.woerter.length);
  return { text: r.text || '', woerter: zeilen.flatMap(z => z.woerter), zeilen };
}
export async function beenden() {}
export const verfuegbar = async () => true;
