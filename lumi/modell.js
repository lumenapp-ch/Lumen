// Das kleine Suchmodell der neuen Lumi (multilingual-e5-small, 12 Schichten, auf 8 Bit gerundet), in reinem JavaScript:
// kein WebAssembly, kein Netz, läuft gleich auf Mac, Windows und iPhone. Es macht aus einem Satz 384 Zahlen.
// Sätze mit ähnlichem Sinn bekommen ähnliche Zahlen. Schreiben oder antworten kann es nicht.
(function (root) {
  const D = 384, KOEPFE = 12, JE = D / KOEPFE, INNEN = 1536, SCHICHTEN = 12, ANFANG = 0, ENDE = 2, UNBEKANNT = 3, MAX = 128;

  // ---------- Text in Wortstücke zerlegen: die Zerlegung mit der höchsten Punktzahl gewinnt (Unigram) ----------
  function zerleger(woerter, punkte) {
    const nr = new Map(); let laengstes = 1, tiefste = 0;
    woerter.forEach((w, i) => { if (i > UNBEKANNT) { nr.set(w, i); laengstes = Math.max(laengstes, w.length); } tiefste = Math.min(tiefste, punkte[i]); });
    const fremd = tiefste - 10;
    return text => {
      const t = String(text).normalize('NFKC').replace(/[\u0000-\u001f\u200b-\u200f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim(); if (!t) return [];
      const s = '▁' + t.replace(/ /g, '▁'), n = s.length;
      const best = new Float64Array(n + 1).fill(-Infinity), von = new Int32Array(n + 1), wer = new Int32Array(n + 1); best[0] = 0;
      for (let a = 0; a < n; a++) {
        if (best[a] === -Infinity) continue;
        let einzeln = false; const z = s.codePointAt(a) > 0xffff ? 2 : 1;
        for (let l = 1; l <= laengstes && a + l <= n; l++) {
          const i = nr.get(s.slice(a, a + l)); if (i === undefined) continue;
          if (l === z) einzeln = true;
          if (best[a] + punkte[i] > best[a + l]) { best[a + l] = best[a] + punkte[i]; von[a + l] = a; wer[a + l] = i; }
        }
        if (!einzeln && best[a] + fremd > best[a + z]) { best[a + z] = best[a] + fremd; von[a + z] = a; wer[a + z] = UNBEKANNT; }
      }
      const out = []; for (let e = n; e > 0; e = von[e]) if (!(wer[e] === UNBEKANNT && out[out.length - 1] === UNBEKANNT)) out.push(wer[e]);
      return out.reverse();
    };
  }

  // ---------- Rechnen ----------
  function laden({ plan, woerterTxt, woerterBin, schichtenBin }) {
    const f32 = (b, [o, n]) => new Float32Array(b, o, n), i8 = (b, [o, n]) => new Int8Array(b, o, n);
    const W = plan.woerter, S = plan.schichten;
    const emb = i8(woerterBin, W['woerter.w']), embS = f32(woerterBin, W['woerter.s']);
    const zerlegen = zerleger(woerterTxt.split('\n'), f32(woerterBin, W.punkte));
    const ort = f32(schichtenBin, S.ort), art = f32(schichtenBin, S.art);
    // Gewichte einmal auf Kommazahlen ausrechnen, das ist beim Fragen viel schneller
    const mat = (k, ein) => {
      const q = i8(schichtenBin, S[k + '.w']), s = f32(schichtenBin, S[k + '.s']), w = new Float32Array(q.length);
      for (let i = 0; i < q.length; i++) w[i] = q[i] * s[(i / ein) | 0];
      return { w, b: f32(schichtenBin, S[k + '.b']), ein };
    };
    const norm = k => ({ g: f32(schichtenBin, S[k + '.g']), b: f32(schichtenBin, S[k + '.b']) });
    const norm0 = norm('norm0'), L = [];
    for (let i = 0; i < SCHICHTEN; i++) L.push({ q: mat(i + '.q', D), k: mat(i + '.k', D), v: mat(i + '.v', D), o: mat(i + '.o', D), f1: mat(i + '.f1', D), f2: mat(i + '.f2', INNEN), n1: norm(i + '.n1'), n2: norm(i + '.n2') });

    function mal(m, x, zeilen) {
      // Vier Wörter zugleich: Jedes Gewicht wird nur einmal geholt, das ist bei langen Sätzen deutlich schneller
      const { w, b, ein } = m, aus = b.length, out = new Float32Array(zeilen * aus); let r = 0;
      for (; r + 3 < zeilen; r += 4) for (let o = 0; o < aus; o++) {
        let a0 = 0, a1 = 0, a2 = 0, a3 = 0, p = o * ein, q0 = r * ein, q1 = q0 + ein, q2 = q1 + ein, q3 = q2 + ein; const e = q1;
        for (; q0 < e; q0++, q1++, q2++, q3++, p++) { const g = w[p]; a0 += g * x[q0]; a1 += g * x[q1]; a2 += g * x[q2]; a3 += g * x[q3]; }
        const z = b[o]; out[r * aus + o] = a0 + z; out[(r + 1) * aus + o] = a1 + z; out[(r + 2) * aus + o] = a2 + z; out[(r + 3) * aus + o] = a3 + z;
      }
      for (; r < zeilen; r++) for (let o = 0; o < aus; o++) {
        let a0 = 0, a1 = 0, a2 = 0, a3 = 0, p = o * ein, q = r * ein; const e = q + ein;
        for (; q < e; q += 4, p += 4) { a0 += w[p] * x[q]; a1 += w[p + 1] * x[q + 1]; a2 += w[p + 2] * x[q + 2]; a3 += w[p + 3] * x[q + 3]; }
        out[r * aus + o] = a0 + a1 + a2 + a3 + b[o];
      }
      return out;
    }
    function normieren(x, { g, b }, zeilen) {
      for (let r = 0; r < zeilen; r++) {
        const o = r * D; let m = 0, v = 0;
        for (let i = 0; i < D; i++) m += x[o + i]; m /= D;
        for (let i = 0; i < D; i++) v += (x[o + i] - m) ** 2; const s = 1 / Math.sqrt(v / D + 1e-12);
        for (let i = 0; i < D; i++) x[o + i] = (x[o + i] - m) * s * g[i] + b[i];
      }
      return x;
    }
    // GELU wie im Modell (genaue Fassung über die Fehlerfunktion)
    function gelu(v) {
      if (v > 5) return v; if (v < -5) return 0;
      const z = Math.abs(v) / Math.SQRT2, t = 1 / (1 + .3275911 * z);
      const e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-z * z);
      return .5 * v * (1 + (v < 0 ? -e : e));
    }

    // Ein Satz → 384 Zahlen (Länge 1, damit das Skalarprodukt die Ähnlichkeit ist)
    function vektor(text) {
      const ids = [ANFANG, ...zerlegen(text).slice(0, MAX - 2), ENDE], n = ids.length; let x = new Float32Array(n * D);
      ids.forEach((id, r) => { for (let i = 0; i < D; i++) x[r * D + i] = emb[id * D + i] * embS[id] + ort[r * D + i] + art[i]; });
      normieren(x, norm0, n);
      const wert = new Float32Array(n);
      for (const l of L) {
        const q = mal(l.q, x, n), k = mal(l.k, x, n), v = mal(l.v, x, n), h = new Float32Array(n * D);
        for (let c = 0; c < KOEPFE; c++) for (let r = 0; r < n; r++) {
          let max = -Infinity, sum = 0; const ro = r * D + c * JE;
          for (let j = 0; j < n; j++) { let a = 0; const jo = j * D + c * JE; for (let i = 0; i < JE; i++) a += q[ro + i] * k[jo + i]; a /= Math.sqrt(JE); wert[j] = a; if (a > max) max = a; }
          for (let j = 0; j < n; j++) { wert[j] = Math.exp(wert[j] - max); sum += wert[j]; }
          for (let j = 0; j < n; j++) { const a = wert[j] / sum, jo = j * D + c * JE; for (let i = 0; i < JE; i++) h[ro + i] += a * v[jo + i]; }
        }
        const a = mal(l.o, h, n); for (let i = 0; i < a.length; i++) a[i] += x[i];
        normieren(a, l.n1, n);
        const f = mal(l.f1, a, n); for (let i = 0; i < f.length; i++) f[i] = gelu(f[i]);
        const b = mal(l.f2, f, n); for (let i = 0; i < b.length; i++) b[i] += a[i];
        x = normieren(b, l.n2, n);
      }
      const out = new Float32Array(D); let l2 = 0;
      for (let r = 0; r < n; r++) for (let i = 0; i < D; i++) out[i] += x[r * D + i];
      for (let i = 0; i < D; i++) l2 += out[i] ** 2; l2 = Math.sqrt(l2);
      for (let i = 0; i < D; i++) out[i] /= l2;
      return out;
    }
    return { vektor, zerlegen };
  }

  const api = { laden, D };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.lumiModell = api;
})(typeof self !== 'undefined' ? self : this);
