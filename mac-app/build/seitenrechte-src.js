// Kamera, Mikrofon, Mitteilungen, Standort: Was der Nutzer für diese Seite noch nicht beantwortet hat, sieht die Seite als
// «noch nicht gefragt» (wie in Chrome), nicht als «verweigert». Electron kennt dafür nur ja/nein; ohne diese Anpassung
// fragten WhatsApp Web, Gmail, Meet & Co. gar nicht erst und zeigten «In den Browser-Einstellungen erlauben» (20.12.).
// Erlaubt wird weiterhin nur über Lumens eigene Frage (main.js seitenRechtFragen).
module.exports = function seitenrechte(ipcRenderer) {
  if (!/^https:$/.test(location.protocol)) return;
  let st;
  try { st = ipcRenderer.sendSync('seitenRechtStand'); } catch { return; }
  if (!st || !Object.values(st).includes('prompt')) return;
  try {
    require('electron').contextBridge.executeInMainWorld({ args: [st], func: function (st) {
      const offen = new Set(Object.keys(st).filter(k => st[k] === 'prompt'));
      const name = n => (n === 'push' ? 'notifications' : n);
      try {
        const d = Object.getOwnPropertyDescriptor(Notification, 'permission');
        if (d && d.get) {
          const lesen = d.get;
          Object.defineProperty(Notification, 'permission', { configurable: true, enumerable: d.enumerable,
            get: { permission() { const r = lesen.call(this); return r === 'denied' && offen.has('notifications') ? 'default' : r; } }.permission });
        }
        const frage = Notification.requestPermission;
        Notification.requestPermission = { requestPermission(cb) {
          return frage.call(Notification).then(r => { offen.delete('notifications'); if (typeof cb === 'function') cb(r); return r; });
        } }.requestPermission;
      } catch (e) {}
      try {
        const q = Permissions.prototype.query;
        Permissions.prototype.query = { query(desc) {
          return q.call(this, desc).then(status => {
            const k = name(desc && desc.name);
            if (status && status.state === 'denied' && offen.has(k)) {
              try { Object.defineProperty(status, 'state', { configurable: true, get: () => (offen.has(k) ? 'prompt' : 'denied') }); } catch (e) {}
            }
            return status;
          });
        } }.query;
      } catch (e) {}
      try {
        const md = navigator.mediaDevices, gum = md && md.getUserMedia;
        if (gum) md.getUserMedia = { getUserMedia(c) {
          return gum.call(md, c).then(s => { if (c && c.video) offen.delete('camera'); if (c && c.audio) offen.delete('microphone'); return s; },
            e => { if (c && c.video) offen.delete('camera'); if (c && c.audio) offen.delete('microphone'); throw e; });
        } }.getUserMedia;
      } catch (e) {}
    } });
  } catch (e) {}
};
