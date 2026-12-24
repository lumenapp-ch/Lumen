// Cookie-Hinweise: Lumen lehnt ab oder blendet aus, stimmt aber nie von selbst zu (24.12.). Reines JavaScript, gemeinsam für
// Mac und Windows (lib/werbeblocker.js) und iPhone (build/werbeblocker-kern-src.js).
// Regeln von Autoconsent für Hinweise, deren einziger Knopf «OK» oder «Akzeptieren» heisst: aus, der Hinweis wird ausgeblendet.
// Nach einem Update von Autoconsent die Liste prüfen (test/werbeblocker-iphone-test.js sucht neue solche Regeln).
const NUR_OK = [
  'vandkunsten.com', 'heyzine', 'globo-lgpd', 'orion.ch', 'cg-barra-cookies', 'soleil-sitevision-cookie-message', 'asahi-interactive',
  'whcookies', 'gamepoint', 'worldbank', 'alps.museum', 'imobie', 'nyu-langone', 'nhs.uk', 'wwdjapan.com', 'odia.ig.com.br', 'landgate',
  'naturalnews', 'readawrite', 'thomsonlocal.com', 'codeur', 'cookie-box-notice', 'kenstechtips', 'pharmasave', 'vidal.ru', 'add-cookiewet',
  'asm-cookie-consent', 'cnnbrasil', 'innogames-cookie-notice', 'szczecin-ciasteczka', 'trewknowledge-gdpr'
];
// heuristicMode 'reject': auf unbekannten Seiten nur «Ablehnen» drücken, nie ein blosses «OK»
const config = () => ({
  enabled: true, autoAction: 'optOut', disabledCmps: NUR_OK.slice(), enablePrehide: true, enableCosmeticRules: true, enableGeneratedRules: true,
  enableHeuristicDetection: true, enablePopupMutationObserver: true, detectRetries: 20, isMainWorld: false, prehideTimeout: 2000, heuristicMode: 'reject',
  logs: { lifecycle: false, rulesteps: false, detectionsteps: false, evals: false, errors: false, messages: false, waits: false }
});
module.exports = { NUR_OK, config };
