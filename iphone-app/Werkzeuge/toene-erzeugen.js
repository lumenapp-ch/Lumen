// Erzeugt die Wecktöne aus Web/klaenge.js als WAV-Dateien für iPhone-Mitteilungen (Web/toene/lumen-<id>.wav).
// iOS spielt bei Mitteilungen nur Tondateien (höchstens 30 s) aus Library/Sounds; die App kopiert sie beim Start dorthin.
// Aufruf: node Werkzeuge/toene-erzeugen.js   (braucht Playwright mit Chromium)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const WEB = path.join(__dirname, '..', 'Web'), RATE = 16000, LAENGE = 15;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.setContent('<html><body></body></html>');
  await p.addScriptTag({ content: fs.readFileSync(path.join(WEB, 'klaenge.js'), 'utf8') });
  const liste = await p.evaluate(() => window.LumenKlaenge.liste.map(k => k.id));
  for (const id of liste) {
    const pcm = await p.evaluate(async ({ id, RATE, LAENGE }) => {
      const ac = new OfflineAudioContext(1, RATE * LAENGE, RATE), z = ac.createGain(); z.connect(ac.destination);
      let t = 0.02;
      while (t < LAENGE - 0.5) { const d = window.LumenKlaenge.runde(ac, z, id, t); t += d; if (t + d > LAENGE) break; }
      const buf = await ac.startRendering(), d = buf.getChannelData(0);
      let ende = d.length; while (ende > RATE && Math.abs(d[ende - 1]) < 1e-4) ende--;
      const teil = d.subarray(0, Math.min(d.length, ende + RATE / 4)); let spitze = 1e-6; for (const x of teil) spitze = Math.max(spitze, Math.abs(x));
      const f = 0.85 / spitze; // auf dem Handy-Lautsprecher gut hörbar: gleiche Spitze für alle Töne
      return Array.from(teil, x => Math.max(-32768, Math.min(32767, Math.round(x * f * 32767))));
    }, { id, RATE, LAENGE });
    const data = Buffer.alloc(pcm.length * 2); pcm.forEach((v, i) => data.writeInt16LE(v, i * 2));
    const h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16);
    h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
    h.write('data', 36); h.writeUInt32LE(data.length, 40);
    fs.writeFileSync(path.join(WEB, 'toene', `lumen-${id}.wav`), Buffer.concat([h, data]));
    console.log(id, (pcm.length / RATE).toFixed(1) + ' s');
  }
  await b.close();
})();
