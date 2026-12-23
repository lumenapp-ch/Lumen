// Zwei Dinge, die jede Lumen-Seite braucht, die lange offen bleibt oder beim Tippen von selbst speichert:
// 1. Nichts geht verloren: Eine Seite meldet mit lumenSichernBei(fn), was sie noch zu speichern hat. lumenJetztSichern()
//    speichert es sofort, bevor main.js die Seite schliesst (closeInner, Beenden), und beim Verlassen der Seite (iPhone).
// 2. Ein neuer Tag: Blieb die Seite über Nacht offen, lädt sie sich neu und zeigt wieder den heutigen Tag.
(() => {
  const teile = [];
  window.lumenSichernBei = fn => { teile.push(fn); };
  window.lumenJetztSichern = () => Promise.all(teile.map(fn => { try { return fn(); } catch { return null; } })).catch(() => null);
  addEventListener('pagehide', () => { window.lumenJetztSichern(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) window.lumenJetztSichern(); });

  // Verzögertes Speichern: bald() wartet kurz, sofort() holt ein wartendes Speichern gleich nach
  window.lumenVerzoegert = (fn, ms) => {
    let t = null, wert = null;
    const sofort = () => { if (t === null) return wert; clearTimeout(t); t = null; return (wert = fn()); };
    const bald = () => { clearTimeout(t); t = setTimeout(sofort, ms); };
    window.lumenSichernBei(sofort);
    return { bald, sofort };
  };

  const RUHE = 10 * 60000; // so lange muss niemand mehr getippt oder geklickt haben (der Abend nach Mitternacht läuft weiter)
  const tag = () => new Date().toDateString();
  let geladen = tag(), zuletzt = Date.now();
  // Eine Seite mit halb ausgefüllten Feldern sagt mit lumenNichtNeu, dass sie noch warten soll
  const pruefen = async () => {
    if (tag() === geladen || Date.now() - zuletzt < RUHE || (window.lumenNichtNeu && window.lumenNichtNeu())) return;
    geladen = tag();
    await window.lumenJetztSichern();
    location.reload();
  };
  window.lumenNeuerTag = () => {
    for (const e of ['focus', 'visibilitychange']) (e === 'focus' ? window : document).addEventListener(e, pruefen);
    for (const e of ['keydown', 'input', 'pointerdown']) addEventListener(e, () => { zuletzt = Date.now(); }, true);
    setInterval(pruefen, 30000);
  };
})();
