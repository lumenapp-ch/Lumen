// Bilderkennung nach dem Massstab von Lumen (23.12.): Sehmodell TinyCLIP ViT-40M/32 (MIT-Lizenz) mit einer
// eigenen Entscheidungsstufe, die nach den Vorgaben von Lumen angelernt ist.
// Es gibt drei Zahlen aus. p, von 0 bis 1: Wie sicher gehört dieses Bild verdeckt? figur, ab 3: Jemand ist in ganzer Figur zu sehen, wie bei Tanz.
// reiz: Wie aufreizend wirkt eine Stichprobe aus einem Kurzvideo? Sagt erst im Schnitt über mehrere Bilder etwas aus. figur und reiz
// helfen nur bei Videos, siehe «tendenz» in chrome-erweiterung/src/content.js. Gerechnet wird mit TensorFlow.js, das
// Lumen schon mitbringt. Das Modell liegt als ui/bild-modell.bin in der App, aus dem Internet wird nichts geladen.
// Herkunft, Messung und Aufbau der Datei: build/bildmodell/README.md
import * as tf from '@tensorflow/tfjs';
import figur from './bildmodell/figur.json';
import reiz from './bildmodell/reiz.json';

// Aufbau der Datei: 4 Byte Länge, Beschreibung als JSON (Name, Form, Skalen), danach die Gewichte (int8 je Zeile, sonst float32)
// Erst entpackt, wenn eine Schicht gebraucht wird: So liegen nie alle Gewichte doppelt im Speicher (iPhone).
export function gewichteLesen(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = v.getUint32(0, true);
  const kopf = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))), w = {};
  let ende = 4 + n;
  for (const { name, form, int8 } of kopf.teile) {
    const anz = form.reduce((a, b) => a * b, 1), o = ende;
    ende += int8 ? form[0] * 4 + anz : anz * 4;
    w[name] = () => {
      const d = new Float32Array(anz);
      if (!int8) { for (let i = 0; i < anz; i++) d[i] = v.getFloat32(o + i * 4, true); return { d, form }; }
      const zeilen = form[0], breite = anz / zeilen, ab = o + zeilen * 4; // eine Skala je Zeile (erste Dimension)
      for (let z = 0; z < zeilen; z++) { const skala = v.getFloat32(o + z * 4, true); for (let i = z * breite, e = i + breite; i < e; i++) d[i] = v.getInt8(ab + i) * skala; }
      return { d, form };
    };
  }
  if (ende !== bytes.byteLength) throw new Error('Bildmodell unvollständig');
  return { kopf, w };
}

export function bildmodell(bytes) {
  const { kopf, w } = gewichteLesen(bytes), { breite: B, koepfe: K, schichten: S, feld, mittel, streuung } = kopf, je = B / K;
  const t = n => { if (!w[n]) throw new Error('Bildmodell: ' + n + ' fehlt'); const { d, form } = w[n](); return tf.keep(tf.tensor(d, form)); };
  const paar = n => ({ w: t(n + '.w'), b: t(n + '.b') });
  const einmal = f => { let x; return () => x || (x = f()); };
  const m = { pixel: einmal(() => tf.tidy(() => tf.keep(t('pixel').reshape([B, 3, feld, feld]).transpose([2, 3, 1, 0])))), klasse: einmal(() => t('klasse')), ort: einmal(() => t('ort')), vor: einmal(() => paar('vor')), nach: einmal(() => paar('nach')), kopf: einmal(() => paar('kopf')),
    s: Array.from({ length: S }, (_, i) => einmal(() => Object.fromEntries(['n1', 'q', 'k', 'v', 'a', 'n2', 'm1', 'm2'].map(x => [x, paar(i + '.' + x)])))) };
  const D = (x, d) => { const [, z, breite] = x.shape; return tf.matMul(x.reshape([z, breite]), d.w).add(d.b).expandDims(0); };
  const N = (x, n) => { const d = x.sub(x.mean(-1, true)); return d.div(d.square().mean(-1, true).add(1e-5).sqrt()).mul(n.w).add(n.b); };
  const teilen = x => x.reshape([x.shape[1], K, je]).transpose([1, 0, 2]);
  const gelu = x => x.mul(0.5).mul(x.div(Math.SQRT2).erf().add(1));
  // Zusätzliche Stufen (figur, reiz) auf denselben 512 Merkmalen: je 512 Gewichte und ein Wert dazu
  const stufen = [figur, reiz].map(x => new Float32Array(Uint8Array.from(atob(x.w), c => c.charCodeAt(0)).buffer));
  const fw = einmal(() => ({ w: tf.keep(tf.tensor2d(stufen.flatMap(f => [...f.slice(0, 512)]), [stufen.length, 512]).transpose()), b: tf.keep(tf.tensor1d(stufen.map(f => f[512]))) }));
  // Fläche (Canvas, 224×224) → { p, figur, reiz }
  return async flaeche => {
    const y = tf.tidy(() => {
      let x = tf.browser.fromPixels(flaeche).toFloat().div(255).sub(tf.tensor1d(mittel)).div(tf.tensor1d(streuung)).expandDims(0);
      x = tf.conv2d(x, m.pixel(), feld, 'valid').reshape([1, -1, B]);
      x = N(tf.concat([m.klasse().reshape([1, 1, B]), x], 1).add(m.ort().expandDims(0)), m.vor());
      for (const schicht of m.s) {
        const s = schicht(), h = N(x, s.n1), auf = tf.matMul(teilen(D(h, s.q)), teilen(D(h, s.k)), false, true).div(Math.sqrt(je)).softmax(-1);
        x = x.add(D(tf.matMul(auf, teilen(D(h, s.v))).transpose([1, 0, 2]).reshape([1, -1, B]), s.a));
        x = x.add(D(gelu(D(N(x, s.n2), s.m1)), s.m2));
      }
      x = N(x.slice([0, 0, 0], [1, 1, B]), m.nach());
      const y = x.div(x.square().sum(-1, true).sqrt()).mul(10);
      return tf.concat([D(y, m.kopf()).sigmoid().reshape([-1]), D(y, fw()).reshape([-1])]);
    });
    const [p, f, r] = await y.data(); y.dispose();
    if (!(p >= 0 && p <= 1)) throw new Error('Bildmodell: kein Ergebnis');
    return { p, figur: f, reiz: r };
  };
}
