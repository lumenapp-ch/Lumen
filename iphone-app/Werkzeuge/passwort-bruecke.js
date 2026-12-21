// Ersatz für «electron» im iPhone-Passwortskript (mac-app/build/pw-src.js → iphone-app/WebEigen/passwort.js):
// Anfragen gehen an die App (BrowserModel, Typ «pw»), die Texte setzt Passwoerter.skript() vorher in __lumenPwT.
module.exports = {
  ipcRenderer: {
    invoke: (kanal, cmd, arg) => window.webkit.messageHandlers.lumen.postMessage({ type: 'pw', cmd, arg: arg === undefined ? null : arg }),
    sendSync: () => globalThis.__lumenPwT || {}
  }
};
