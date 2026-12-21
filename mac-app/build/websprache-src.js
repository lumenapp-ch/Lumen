// Spracheingabe auf Webseiten (SpeechRecognition): Electron hat keine eigene Erkennung, der Mikrofon-Knopf bei Google, Übersetzern
// usw. tat darum nichts. Lumen stellt die gleiche Schnittstelle bereit; der Ton wird nach Erlaubnis aufgenommen und auf dem Mac
// mit Whisper erkannt (main.js webSprache). Nichts verlässt den Mac (20.12.).
module.exports = function websprache(ipcRenderer) {
  if (!/^https:$/.test(location.protocol)) return;
  try {
    require('electron').contextBridge.executeInMainWorld({ func: function () {
      const laufend = new Map();
      const senden = d => document.dispatchEvent(new CustomEvent('lumen-sprache', { detail: JSON.stringify(d) }));
      const liste = arr => { const l = arr.slice(); l.item = i => l[i]; return l; };
      class SpeechRecognition extends EventTarget {
        constructor() { super(); this.lang = ''; this.continuous = false; this.interimResults = false; this.maxAlternatives = 1; this.grammars = null; this._id = null;
          for (const n of ['start', 'end', 'result', 'error', 'nomatch', 'audiostart', 'audioend', 'soundstart', 'soundend', 'speechstart', 'speechend']) this['on' + n] = null; }
        _feuer(typ, extra) { const ev = new Event(typ); if (extra) for (const k of Object.keys(extra)) Object.defineProperty(ev, k, { value: extra[k] }); this.dispatchEvent(ev); const h = this['on' + typ]; if (typeof h === 'function') try { h.call(this, ev); } catch (e) { setTimeout(() => { throw e; }); } }
        start() {
          if (this._id) throw new DOMException('recognition has already started', 'InvalidStateError');
          this._id = Math.random().toString(36).slice(2); laufend.set(this._id, this);
          senden({ a: 'start', id: this._id, lang: this.lang || document.documentElement.lang || navigator.language, lang2: navigator.language, lang3: '', lange: !!this.continuous });
        }
        stop() { if (this._id) senden({ a: 'stop', id: this._id }); }
        abort() { if (this._id) senden({ a: 'abort', id: this._id }); }
      }
      document.addEventListener('lumen-sprache-antwort', ev => {
        let d; try { d = JSON.parse(ev.detail); } catch (e) { return; }
        const r = d && laufend.get(d.id); if (!r) return;
        if (d.typ === 'result') {
          const alt = { transcript: d.text, confidence: 0.9 }, res = liste([alt]); res.isFinal = true;
          r._feuer('result', { resultIndex: 0, results: liste([res]) });
        } else if (d.typ === 'error') r._feuer('error', { error: d.fehler, message: '' });
        else if (d.typ === 'end') { laufend.delete(d.id); r._id = null; r._feuer('end'); }
        else r._feuer(d.typ);
      });
      for (const n of ['SpeechRecognition', 'webkitSpeechRecognition']) Object.defineProperty(window, n, { value: SpeechRecognition, writable: true, configurable: true });
    } });
  } catch (e) { return; }
  const antwort = d => document.dispatchEvent(new CustomEvent('lumen-sprache-antwort', { detail: JSON.stringify(d) }));
  const laeufe = new Map();
  document.addEventListener('lumen-sprache', async ev => {
    let d; try { d = JSON.parse(ev.detail); } catch { return; }
    if (!d || typeof d.id !== 'string') return;
    if (d.a !== 'start') { const l = laeufe.get(d.id); if (l) l.ende(d.a === 'abort'); return; }
    const id = d.id, RATE = 16000;
    let strom, ac, proc, teile = [], sprache = false, still = 0, laenge = 0, fertig = false, abgebrochen = false;
    const aufraeumen = () => { try { proc && proc.disconnect(); } catch {} try { ac && ac.close(); } catch {} try { strom && strom.getTracks().forEach(t => t.stop()); } catch {} };
    const ende = async abbruch => {
      if (fertig) return; fertig = true; abgebrochen = abbruch; aufraeumen(); laeufe.delete(id);
      antwort({ id, typ: 'audioend' });
      if (!abbruch && sprache) {
        const pcm = new Float32Array(laenge); let o = 0; for (const t of teile) { pcm.set(t, o); o += t.length; }
        let r = null; try { r = await ipcRenderer.invoke('webSprache', pcm, d.lang); } catch {}
        if (r && r.text) antwort({ id, typ: 'result', text: r.text });
        else antwort({ id, typ: 'error', fehler: (r && r.fehler) || 'network' });
      } else if (!abbruch) antwort({ id, typ: 'error', fehler: 'no-speech' });
      antwort({ id, typ: 'end' });
    };
    laeufe.set(id, { ende });
    antwort({ id, typ: 'start' });
    try { strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch { fertig = true; laeufe.delete(id); antwort({ id, typ: 'error', fehler: 'not-allowed' }); antwort({ id, typ: 'end' }); return; }
    if (fertig) { aufraeumen(); return; }
    antwort({ id, typ: 'audiostart' });
    ac = new AudioContext({ sampleRate: RATE });
    const src = ac.createMediaStreamSource(strom);
    proc = ac.createScriptProcessor(4096, 1, 1);
    const maxLaenge = RATE * (d.lange ? 25 : 10);
    proc.onaudioprocess = e => {
      if (fertig) return;
      const x = new Float32Array(e.inputBuffer.getChannelData(0)); teile.push(x); laenge += x.length;
      let q = 0; for (let i = 0; i < x.length; i++) q += x[i] * x[i];
      const pegel = Math.sqrt(q / x.length);
      if (pegel > 0.015) { if (!sprache) antwort({ id, typ: 'speechstart' }); sprache = true; still = 0; } else still += x.length;
      if ((sprache && still > RATE * 1.4) || (!sprache && laenge > RATE * 6) || laenge > maxLaenge) { if (sprache) antwort({ id, typ: 'speechend' }); ende(false); }
    };
    src.connect(proc); proc.connect(ac.destination);
  });
};
