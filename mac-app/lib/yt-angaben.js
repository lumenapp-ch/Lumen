// Läuft in der Welt der YouTube-Seite selbst (Mac, Windows: build/yt-src.js; iPhone: BrowserModel.swift) und legt Titel, Kanal und
// YouTubes eigene Einordnung («Music», nur für Erwachsene) am <html>-Element ab. Daran erkennt Lumen Musikvideos auch ohne «Official Video» im Titel,
// am Handy und in eingebetteten Videos. Es wird nichts zusätzlich geladen und nichts verschickt.
module.exports = `(() => {
  if (!/(^|\\.)youtube(-nocookie)?\\.com$/.test(location.hostname) || window.__lumenYtAngaben) return;
  window.__lumenYtAngaben = true;
  let alt = '', zuletzt = '';
  const lesen = () => { try {
    // Bei Shorts bleibt der Player des vorher geöffneten Videos in der Seite: dort zählt der eigene
    const p = (/^\\/shorts\\//.test(location.pathname) && document.querySelector('#shorts-player, ytd-shorts .html5-video-player')) || document.getElementById('movie_player') || document.querySelector('.html5-video-player');
    const r = p && p.getPlayerResponse && p.getPlayerResponse(), d = r && r.videoDetails;
    if (!d || !d.videoId || d.videoId === alt) return;
    const m = r.microformat && r.microformat.playerMicroformatRenderer;
    const kat = (m && m.category) || (d.musicVideoType ? 'Music' : '');
    const neu = JSON.stringify({ v: d.videoId, titel: String(d.title || '').slice(0, 300), kanal: String(d.author || '').slice(0, 120), text: String(d.shortDescription || '').slice(0, 1500), kat, ab18: !!m && m.isFamilySafe === false });
    if (neu !== zuletzt) { zuletzt = neu; document.documentElement.setAttribute('data-lumen-yt', neu); }
    if (kat) alt = d.videoId;
  } catch {} };
  setInterval(lesen, 400); lesen();
})();`;
