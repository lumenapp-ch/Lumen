// Downloads auf Android: Die WebView meldet nur Adresse und Kopfzeilen. Hier lädt Lumen die Datei selbst (mit den Cookies
// der Seite) und gibt sie main.js in der Form von Electrons «DownloadItem». Prüfung, Freigabe und Liste sind so genau
// dieselben wie am Mac (setupDownloads in main.js).
'use strict';
const { EventEmitter } = require('events');
const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');

const ENDUNG = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/gif': '.gif', 'image/webp': '.webp', 'text/plain': '.txt', 'text/csv': '.csv', 'text/calendar': '.ics', 'text/vcard': '.vcf',
  'application/zip': '.zip', 'application/epub+zip': '.epub', 'application/json': '.json', 'audio/mpeg': '.mp3', 'audio/mp4': '.m4a', 'video/mp4': '.mp4', 'video/webm': '.webm',
  'application/vnd.android.package-archive': '.apk', 'application/msword': '.doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx' };

// Dateiname wie im Browser: aus Content-Disposition, sonst aus der Adresse, sonst «Download» mit passender Endung
function dateiname(cd, url, mime) {
  let n = '';
  const s = String(cd || '');
  const stern = /filename\*\s*=\s*(?:UTF-8|ISO-8859-1)?'[^']*'([^;]+)/i.exec(s);
  if (stern) { try { n = decodeURIComponent(stern[1].trim().replace(/^"|"$/g, '')); } catch { n = ''; } }
  if (!n) { const m = /filename\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;]+))/i.exec(s); if (m) n = (m[1] || m[2] || '').replace(/\\(.)/g, '$1').trim(); }
  if (!n && /^https?:/i.test(url)) { try { n = decodeURIComponent(new URL(url).pathname.split('/').pop() || ''); } catch {} }
  // eslint-disable-next-line no-control-regex
  n = n.replace(/[/\\:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+/, '').slice(0, 180);
  const art = String(mime || '').split(';')[0].trim().toLowerCase(), endung = ENDUNG[art] || '';
  if (!n) return 'Download' + endung;
  // Eine App bleibt eine App, auch wenn die Seite sie anders nennt: sonst liesse sich die Freigabe umgehen
  if (endung === '.apk' ? !/\.apk$/i.test(n) : !path.extname(n)) n += endung;
  return n;
}

class DownloadItem extends EventEmitter {
  constructor(m) { super(); this.m = m; this.name = dateiname(m.cd, m.url, m.mime); this.total = +m.len > 0 ? +m.len : 0; this.da = 0; this.ziel = ''; this.stand = 'progressing'; this.stopp = new AbortController(); }
  getFilename() { return this.name; }
  getURL() { return this.m.url; }
  getURLChain() { return [this.m.url]; }
  getMimeType() { return this.m.mime || ''; }
  getContentDisposition() { return this.m.cd || ''; }
  getTotalBytes() { return this.total; }
  getReceivedBytes() { return this.da; }
  getState() { return this.stand; }
  setSavePath(p) { this.ziel = p; }
  getSavePath() { return this.ziel; }
  hasUserGesture() { return true; }
  isPaused() { return false; }
  pause() {} resume() {} canResume() { return false; }
  cancel() { this.stopp.abort(); }
  async laden() {
    try {
      if (/^data:/i.test(this.m.url)) {
        const i = this.m.url.indexOf(','), kopf = this.m.url.slice(5, i), rest = this.m.url.slice(i + 1);
        const b = /;base64/i.test(kopf) ? Buffer.from(decodeURIComponent(rest), 'base64') : Buffer.from(decodeURIComponent(rest));
        fs.writeFileSync(this.ziel, b); this.da = this.total = b.length;
      } else if (/^https?:/i.test(this.m.url)) {
        const kopf = {}; for (const [k, v] of [['User-Agent', this.m.ua], ['Cookie', this.m.cookie], ['Referer', this.m.referer]]) if (v) kopf[k] = v;
        const r = await fetch(this.m.url, { headers: kopf, redirect: 'follow', signal: this.stopp.signal });
        if (!r.ok || !r.body) throw new Error('Antwort ' + r.status);
        this.total = +r.headers.get('content-length') || this.total;
        await new Promise((res, rej) => {
          const aus = fs.createWriteStream(this.ziel), ein = Readable.fromWeb(r.body);
          ein.on('data', c => { this.da += c.length; this.emit('updated', {}, 'progressing'); });
          ein.on('error', rej); aus.on('error', rej); aus.on('finish', res); ein.pipe(aus);
        });
      } else throw new Error('Adresse geht nicht');
      this.stand = 'completed';
    } catch (e) { console.log('[download]', e && e.message); this.stand = this.stopp.signal.aborted ? 'cancelled' : 'interrupted'; }
    this.emit('done', {}, this.stand);
  }
}

// Meldung aus der WebView («blob:»-Inhalte liest vorher die Seite selbst und schickt sie als data:-Adresse)
function neu(m, { wcById, session }) {
  const wc = wcById(m.wc), ses = wc ? wc.session : session.defaultSession;
  if (!/^(https?|data):/i.test(String(m.url || ''))) return { ok: false };
  const item = new DownloadItem({ ...m, referer: wc && /^https?:/.test(wc.getURL()) ? wc.getURL() : '' });
  let verhindert = false;
  const ziel = ses.listenerCount('will-download') ? ses : session.fromPartition('persist:lumen'); // auch aus Lumen-Seiten geprüft
  ziel.emit('will-download', { preventDefault() { verhindert = true; } }, item, wc);
  if (verhindert || !item.ziel) return { ok: false };
  item.laden();
  return { ok: true };
}
module.exports = { neu, dateiname, DownloadItem };
