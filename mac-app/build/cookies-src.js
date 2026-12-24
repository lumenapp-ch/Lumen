// Cookie-Banner automatisch ablehnen («nur nötige Cookies») mit DuckDuckGo-Autoconsent (MPL-2.0).
// Läuft in der abgeschirmten Welt des Lumen-Preloads; Regeln kommen lokal aus Lumen, nichts geht ins Netz.
const { ipcRenderer } = require('electron');
const AutoConsent = require('@duckduckgo/autoconsent').default;
const hinweisAusblenden = require('./cookies-ausblenden-src.js');
if (/^https?:/.test(location.href)) {
  ipcRenderer.invoke('lumen-cookies', location.href).then(r => {
    if (!r) return;
    let consent = null, rest = false, gefunden = false;
    // Kein bekannter Hinweis abgelehnt: Cookie-Hinweis nur ausblenden, nie zustimmen, einmal je Seite
    const ausblenden = () => {
      if (rest) return; rest = true;
      hinweisAusblenden(f => ipcRenderer.invoke('lumen-cookies-rest', location.href, f)).catch(() => {});
    };
    const send = async msg => {
      if (!msg) return;
      if (msg.type === 'init') setTimeout(() => consent && consent.receiveMessageCallback({ type: 'initResp', rules: r.rules, config: r.config }), 0);
      else if (msg.type === 'eval') {
        const result = await ipcRenderer.invoke('lumen-cookies-eval', msg.snippetId).catch(() => false);
        if (consent) consent.receiveMessageCallback({ type: 'evalResp', id: msg.id, result });
      } else if (msg.type === 'autoconsentDone') ipcRenderer.send('lumen-cookies-fertig');
      else if (msg.type === 'cmpDetected') gefunden = true;
      else if (msg.type === 'report' && msg.state && ['nothingDetected', 'optOutFailed'].includes(msg.state.lifecycle)) ausblenden();
    };
    consent = new AutoConsent(send);
    setTimeout(() => { if (!gefunden) ausblenden(); }, 6000); // Autoconsent meldet «nichts gefunden» auf ruhigen Seiten erst sehr spät
  }).catch(() => {});
}
