// Spracheingabe für Webseiten (Mikrofon bei der Google-Suche, Übersetzer …): verborgenes Fenster mit Whisper auf dem Mac.
// Der Ton kommt von der Seite (nur nach Erlaubnis), wird hier erkannt und als Text zurückgegeben. Nichts wird gesendet oder gespeichert.
(() => {
  let p = null;
  const whisper = () => p || (p = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'diktat-whisper.js';
    s.onload = () => window.lumenWhisper.laden().then(res, rej);
    s.onerror = () => rej(new Error('Spracherkennung fehlt'));
    document.head.append(s);
  }).catch(e => { p = null; throw e; }));
  window.lumen.on('websprache', async m => {
    let text = '', fehler = '';
    try { await whisper(); text = String(await window.lumenWhisper.erkennen(new Float32Array(m.pcm), m.sprache) || '').trim(); }
    catch (e) { fehler = String(e && e.message || e); }
    window.lumen.ui('webSpracheFertig', { id: m.id, text, fehler });
  });
  window.lumen.ui('webSpracheBereit', {});
})();
