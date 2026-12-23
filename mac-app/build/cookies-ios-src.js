// Cookie-Hinweise am iPhone ablehnen («nur nötige Cookies») mit DuckDuckGo-Autoconsent (MPL-2.0), gleicher Ablauf wie
// build/cookies-src.js am Mac. Läuft in der abgeschirmten Welt «lumen»; Regeln kommen aus der App (Werbeblocker.swift).
const AutoConsent = require('@duckduckgo/autoconsent').default;
if (/^https?:/.test(location.href)) {
  const post = m => window.webkit.messageHandlers.lumen.postMessage(m);
  post({ type: 'cookies', url: location.href }).then(antwort => {
    if (!antwort) return;
    const r = JSON.parse(antwort);
    let consent = null, rest = false, gefunden = false;
    // Kein bekannter Hinweis abgelehnt: Cookie-Hinweis nur ausblenden, einmal je Seite
    const ausblenden = () => {
      if (rest || !document.documentElement) return; rest = true;
      const namen = new Set();
      for (const el of document.querySelectorAll('[id],[class]')) { if (el.id) namen.add('#' + el.id); for (const c of el.classList) namen.add('.' + c); if (namen.size > 8000) break; }
      post({ type: 'cookiesRest', url: location.href, namen: [...namen] }).then(css => {
        if (!css) return;
        const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
      }).catch(() => {});
    };
    const send = async msg => {
      if (!msg) return;
      if (msg.type === 'init') setTimeout(() => consent && consent.receiveMessageCallback({ type: 'initResp', rules: r.rules, config: r.config }), 0);
      else if (msg.type === 'eval') {
        const result = await post({ type: 'cookiesEval', id: String(msg.snippetId) }).catch(() => false);
        if (consent) consent.receiveMessageCallback({ type: 'evalResp', id: msg.id, result: result === true });
      } else if (msg.type === 'cmpDetected') gefunden = true;
      else if (msg.type === 'report' && msg.state && ['nothingDetected', 'optOutFailed'].includes(msg.state.lifecycle)) ausblenden();
    };
    consent = new AutoConsent(send);
    setTimeout(() => { if (!gefunden) ausblenden(); }, 6000); // Autoconsent meldet «nichts gefunden» auf ruhigen Seiten erst sehr spät
  }).catch(() => {});
}
