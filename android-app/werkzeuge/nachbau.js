// Lumen für Android am Rechner nachbauen (ohne Emulator): startet dieselben Node-Dateien wie auf dem Handy, spielt die
// Android-Seite (Kotlin) nach und zeigt jede WebView als Chromium-Seite in Handy-Grösse. Für schnelle Prüfungen von
// Einrichtung, Schutz, Antrag, Downloads und Sprachen. Ersetzt den Test im Emulator nicht (android.yml).
//
// Vorher: vorbereiten.py und regex.js (wie in android.yml). Braucht Playwright und Node 18 (wie nodejs-mobile):
//   LUMEN_NODE18=<pfad zu node 18> node android-app/werkzeuge/nachbau.js <szenario.js> [ausgabe-ordner]
'use strict';
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const ASSETS = path.join(__dirname, '..', 'app', 'src', 'main', 'assets');
const ORIGIN = 'https://app.lumen.internal';
const MIME = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', wasm: 'application/wasm', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav' };
const warte = ms => new Promise(r => setTimeout(r, ms));
const toWeb = u => u.startsWith('lumen://app/') ? ORIGIN + '/' + u.slice(12) : u;
const toNode = u => u.startsWith(ORIGIN + '/') ? 'lumen://app/' + u.slice(ORIGIN.length + 1) : u;

class Nachbau {
  constructor(o = {}) {
    this.o = { breite: 412, hoehe: 840, sprachen: 'de-CH', ohneIcu: true, ...o };
    this.basis = o.basis || fs.mkdtempSync(path.join(os.tmpdir(), 'lumen-nachbau-'));
    this.user = path.join(this.basis, 'files', 'lumen');
    this.seiten = new Map(); this.meldungen = []; this.log = []; this.offen = new Map(); this.id = 1; this.oben = 58; this.unten = 0;
    // Zustand, den auf dem Handy Android kennt
    this.geraet = { waechter: false, admin: false, filter: false, akku: false, geschuetzt: false, filterBereit: false, privatesDns: false, browser: 0, versuche: 0, standard: false, ...(o.geraet || {}) };
  }
  async start() {
    const { chromium } = require('playwright');
    fs.mkdirSync(this.user, { recursive: true });
    this.browser = await chromium.launch();
    this.ctx = await this.browser.newContext({ viewport: { width: this.o.breite, height: this.o.hoehe }, deviceScaleFactor: this.o.dichte || 1, isMobile: true, hasTouch: true, locale: this.o.sprachen.split(',')[0] });
    this.token = crypto.randomBytes(24).toString('hex');
    this.server = net.createServer(s => this.verbunden(s)); await new Promise(r => this.server.listen(0, '127.0.0.1', r));
    const node = path.join(this.basis, 'files', 'node');
    if (!fs.existsSync(node)) fs.cpSync(path.join(ASSETS, 'node'), node, { recursive: true });
    const version = this.o.version || JSON.parse(fs.readFileSync(path.join(node, 'mac', 'package.json'), 'utf8')).version;
    this.schluessel ||= crypto.createHash('sha256').update('nachbau').digest('hex');
    this.kind = spawn(process.env.LUMEN_NODE18 || process.execPath, ['start.js', String(this.server.address().port), this.token, this.user, version, this.schluessel, this.o.sprachen],
      { cwd: node, env: { PATH: process.env.PATH, HOME: this.basis, ...(this.o.ohneIcu ? { LUMEN_OHNE_ICU: '1' } : {}), ...(this.o.env || {}) } });
    for (const k of ['stdout', 'stderr']) this.kind[k].on('data', d => { this.log.push(String(d)); if (process.env.LAUT) process.stderr.write(d); });
    this.kind.on('exit', c => { this.beendet = c; });
    await this.bis(() => this.sock, 20000, 'Node meldet sich nicht');
    this.senden({ t: 'ready', width: this.o.breite, height: this.o.hoehe });
  }
  async stop() { try { this.kind.kill('SIGKILL'); } catch {} try { await this.browser.close(); } catch {} this.server.close(); }
  async bis(f, ms = 15000, text = 'Zeit abgelaufen') { const e = Date.now() + ms; for (;;) { const r = await f(); if (r) return r; if (Date.now() > e) throw new Error(text + '\n' + this.log.join('').slice(-1500)); await warte(100); } }
  verbunden(s) {
    let p = ''; s.setEncoding('utf8');
    s.on('data', d => { p += d; let i; while ((i = p.indexOf('\n')) >= 0) { const z = p.slice(0, i); p = p.slice(i + 1); if (z) this.zeile(JSON.parse(z), s); } });
    s.on('error', () => {}); s.on('close', () => { this.sock = null; });
  }
  senden(o) { if (this.sock) this.sock.write(JSON.stringify(o) + '\n'); }
  fragen(o) { const id = this.id++; return new Promise(r => { this.offen.set(id, r); this.senden({ ...o, id }); }); }
  async zeile(m, s) {
    if (m.t === 'hello') { if (m.token === this.token) this.sock = s; else s.destroy(); return; }
    if (this.sock !== s) { this.log.push('Erste Zeile ist nicht das Geheimwort: ' + m.t); s.destroy(); return; } // wie Bridge.kt
    if (m.t === 'reply') { const f = this.offen.get(m.id); this.offen.delete(m.id); if (f) f(m.value); return; }
    this.meldungen.push(m);
    let v = null;
    try { v = await this.befehl(m); } catch (e) { v = { error: String(e.message || e) }; }
    if (m.rid) this.senden({ t: 'answer', rid: m.rid, value: v === undefined ? null : v });
  }
  async befehl(m) {
    if (m.t === 'wc') return this.wc(m);
    if (m.t === 'biometricDa' || m.t === 'biometric') return { ok: false };
    if (m.t === 'dialog') return this.o.dialog ? this.o.dialog(m) : { canceled: true, response: 0 };
    if (m.t === 'android') {
      if (m.op === 'sprache') this.sprache = m.sprache;
      if (m.op === 'einstellungen') { this.geraet.geschuetzt = !!m.s.geschuetzt; this.einst = m.s; }
      if (m.op === 'apps') return [{ pkg: 'com.whatsapp', label: 'WhatsApp', icon: '' }, { pkg: 'com.google.android.youtube', label: 'YouTube', icon: '' }];
      if (m.op === 'wlan') return this.o.wlan || null;
      if (m.op === 'wege') return ['tel', 'sms', 'whatsapp'];
      if (m.op === 'status') return { ...this.geraet };
      return null;
    }
    return null;
  }
  async wc(m) {
    if (m.op === 'create') {
      const w = { id: m.wc, kind: m.kind, preload: m.preload, url: '', sichtbar: true, bounds: {}, gezeigt: m.kind === 'window' };
      w.bereit = this.seite(w); this.seiten.set(m.wc, w); return;
    }
    const w = this.seiten.get(m.wc); if (!w) return { error: 'weg' };
    const p = await w.bereit;
    switch (m.op) {
      case 'loadURL': w.url = toWeb(m.url); p.goto(w.url).catch(() => {}); return;
      case 'goToIndex': { const u = (w.verlauf || [])[m.i]; if (u) { w.verlauf = w.verlauf.slice(0, m.i); p.goto(toWeb(u)).catch(() => {}); } return; }
      case 'reload': p.reload().catch(() => {}); return;
      case 'send': p.evaluate(([c, a]) => window.__lumenIpc && window.__lumenIpc.emit(c, a), [m.ch, m.args]).catch(() => {}); return;
      case 'capture': { const jpg = (await p.screenshot({ type: 'jpeg', quality: 60 })).toString('base64'); return { w: 448, h: 900, teile: Array(5).fill({ klein: jpg.slice(0, 400), jpg }) }; }
      case 'exec': try { return { value: await p.evaluate(m.code) ?? null }; } catch (e) { return { error: e.message }; }
      case 'attach': w.dabei = true; w.ordnung = (m.order || []).indexOf(m.wc); return;
      case 'detach': w.dabei = false; return;
      case 'visible': w.sichtbar = m.v; return;
      case 'bounds': w.bounds = m.b || {}; if (w.kind === 'view') { const voll = !w.bounds.x && !w.bounds.y; p.setViewportSize({ width: this.o.breite, height: Math.max(200, voll ? this.o.hoehe : this.o.hoehe - this.oben - this.unten) }).catch(() => {}); } return;
      case 'show': w.gezeigt = true; return;
      case 'hide': w.gezeigt = false; return;
      case 'destroy': this.seiten.delete(m.wc); p.close().catch(() => {}); return;
    }
  }
  async seite(w) {
    const p = await this.ctx.newPage(); w.page = p;
    p.on('console', c => { if (c.type() === 'error') this.log.push(`[seite ${toNode(p.url())}] ${c.text()}\n`); });
    p.on('pageerror', e => this.log.push(`[seite ${toNode(p.url())}] FEHLER ${e.message}\n`));
    await p.exposeBinding('__nativ', (q, data) => this.vonSeite(w, p, JSON.parse(data)));
    const shim = fs.readFileSync(path.join(ASSETS, 'android', 'ipc-shim.js'), 'utf8');
    const vor = w.preload ? fs.readFileSync(path.join(ASSETS, 'ui', w.preload), 'utf8') : '';
    await p.addInitScript(`(()=>{if(${w.preload === 'content-preload.js' ? 'false' : `location.host!=='app.lumen.internal'`})return;
      const hoerer=[];window.__lumenPort={postMessage:s=>window.__nativ(s),addEventListener:(n,f)=>hoerer.push(f)};window.__lumenRein=s=>hoerer.forEach(f=>f({data:s}));
      window.__lumenSync={sendSync:(ch,args)=>{try{const x=new XMLHttpRequest();x.open('POST','${ORIGIN}/__sync/${w.id}',false);x.send(JSON.stringify({ch,args:JSON.parse(args)}));return x.responseText}catch(e){return 'null'}}};
      ${shim}
      if(location.host==='app.lumen.internal'&&window.top===window&&document.documentElement)document.documentElement.classList.add('android');
      try{(function(require,process,module,exports){${vor}\n})(window.__lumenRequire,{platform:'android',env:{},versions:{electron:'45'},argv:[]},{exports:{}},{})}catch(e){console.error('Lumen-Preload',e)}})();`);
    await p.route('**/*', r => this.anfrage(w, r));
    p.on('framenavigated', f => { if (f !== p.mainFrame()) return; w.url = f.url(); w.verlauf = [...(w.verlauf || []), toNode(w.url)]; this.ereignis(w, 'did-navigate', [toNode(w.url), 200, 'OK']); });
    p.on('load', async () => { const t = await p.title().catch(() => ''); w.titel = t; this.ereignis(w, 'page-title-updated', [t, true]); this.ereignis(w, 'did-stop-loading', [], false); this.ereignis(w, 'did-finish-load', [], false); });
    return p;
  }
  ereignis(w, name, args = [], laden) { this.senden({ t: 'wcEvent', wc: w.id, name, args, st: { url: toNode(w.url), title: w.titel || '', canBack: false, canFwd: false, verlauf: w.verlauf || [], index: Math.max(0, (w.verlauf || []).length - 1), ...(laden === undefined ? {} : { loading: laden }) } }); }
  async vonSeite(w, p, m) {
    const zurueck = o => p.evaluate(s => window.__lumenRein && window.__lumenRein(s), JSON.stringify(o)).catch(() => {});
    if (m.k === 'invoke' || m.k === 'send') {
      const v = await this.fragen({ t: m.k, wc: w.id, ch: m.ch, args: m.args || [] });
      if (m.k === 'invoke') zurueck({ k: 'r', id: m.id, ...(v && v.error ? { error: v.error } : { value: v ? v.value ?? null : null }) });
    } else if (m.k === 'insets') { this.oben = m.top; this.unten = m.bottom; for (const x of this.seiten.values()) if (x.kind === 'view') this.wc({ op: 'bounds', wc: x.id, b: x.bounds }); }
    else if (m.k === 'android') {
      const v = this.vonLumen(w, m); if (m.id) zurueck({ k: 'ar', id: m.id, value: v });
    }
  }
  vonLumen(w, m) {
    this.meldungen.push({ t: 'seite', ...m });
    if (m.a === 'status') return { ...this.geraet };
    if (['waechter', 'admin', 'filter', 'akku', 'standard'].includes(m.a)) { this.geraet[m.a] = true; return true; }
    return true;
  }
  // Dateien und Videos für die Prüfung kommen stückweise (BrueckenStrom.kt)
  async strom(w, r, q, pfad) {
    const MB = 1024 * 1024, m = /bytes=(\d+)-/.exec(q.headers().range || ''), teile = []; let von = m ? +m[1] : 0, gesamt = 0, typ = '';
    for (;;) {
      const v = await this.fragen({ t: 'protocol', wc: w.id, url: 'lumen://app/' + pfad, max: MB, headers: { range: `bytes=${von}-${von + MB - 1}` } });
      if (v.status !== 206 && v.status !== 200) return r.fulfill({ status: 404, body: '' });
      const b = Buffer.from(v.body || '', 'base64'), k = /\/(\d+)$/.exec(v.headers['content-range'] || ''); gesamt = v.status === 206 && k ? +k[1] : b.length; typ = v.headers['content-type'] || '';
      if (m) return r.fulfill({ status: 206, headers: { 'content-type': typ, 'accept-ranges': 'bytes', 'content-range': `bytes ${von}-${von + b.length - 1}/${gesamt}` }, body: b });
      teile.push(b); von += b.length; if (!b.length || von >= gesamt) return r.fulfill({ status: 200, headers: { 'content-type': typ }, body: Buffer.concat(teile) });
    }
  }
  async anfrage(w, r) {
    const q = r.request(), u = new URL(q.url());
    if (u.origin !== ORIGIN) {
      if (!/^https?:$/.test(u.protocol)) return r.continue();
      const v = await this.fragen({ t: 'request', wc: w.id, url: q.url(), type: q.isNavigationRequest() && q.frame() === w.page.mainFrame() ? 'mainFrame' : q.resourceType(), method: q.method(), headers: q.headers() });
      if (v && v.redirectURL) return r.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(toWeb(v.redirectURL))})</script>` });
      if (v && v.cancel) return r.fulfill({ status: 403, body: '' });
      const fest = (this.o.netz || {})[q.url()]; return fest ? r.fulfill(fest) : r.fulfill({ contentType: 'text/html', body: '<h1>' + u.hostname + '</h1>' });
    }
    const pfad = decodeURIComponent(u.pathname).replace(/^\//, '') || 'start.html';
    if (pfad.startsWith('__sync/')) { const b = JSON.parse(q.postData() || '{}'); const v = await this.fragen({ t: 'send', wc: w.id, ch: b.ch, args: b.args }); return r.fulfill({ contentType: 'text/plain', body: v && v.value !== undefined ? JSON.stringify(v.value) : 'null' }); }
    if (/^__(dl|vp)\//.test(pfad)) return this.strom(w, r, q, pfad);
    if (Nachbau.DYNAMISCH.test(pfad)) {
      const v = await this.fragen({ t: 'protocol', wc: w.id, url: 'lumen://app/' + pfad + u.search, headers: q.headers() });
      return r.fulfill({ status: v.status || 200, headers: v.headers || {}, body: Buffer.from(v.body || '', 'base64') });
    }
    const datei = path.join(ASSETS, pfad.startsWith('android/') ? pfad : 'ui/' + this.lokal(pfad));
    if (!fs.existsSync(datei)) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(datei); const ext = path.extname(datei).slice(1);
    if (ext === 'html') {
      let h = body.toString('utf8');
      const csp = Nachbau.csp(h, pfad); // gleiche Schutzregeln wie Fenster.kt
      h = h.replace(/<html(?![^>]*class=)/i, '<html class="android"').replace(/<head>/i, x => x + '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">').replace(/<\/head>/i, x => '<link rel="stylesheet" href="/android/handy.css"><link id="lumenAndroidCss" rel="stylesheet" href="/android/android.css">' + x);
      const j = h.lastIndexOf('</body>'), fuss = '<script src="/android/android.js"></script>';
      body = j >= 0 ? h.slice(0, j) + fuss + h.slice(j) : h + fuss;
      return r.fulfill({ contentType: 'text/html', body, headers: { 'Content-Security-Policy': csp } });
    }
    return r.fulfill({ contentType: MIME[ext] || 'application/octet-stream', body, headers: { 'Access-Control-Allow-Origin': ORIGIN } });
  }
  // Inhalte je Sprache, wie lokaleDatei() in Fenster.kt
  lokal(pfad) {
    const sp = this.sprache || 'de'; if (sp === 'de') return pfad;
    const a = pfad.replace(/\.([^.]+)$/, '.' + sp + '.$1'), b = path.join(path.dirname(pfad), sp, path.basename(pfad));
    if (fs.existsSync(path.join(ASSETS, 'ui', a))) return a;
    return /(^|\/)bibel$/.test(path.dirname(pfad)) && fs.existsSync(path.join(ASSETS, 'ui', b)) ? b : pfad;
  }
  // Seite mit diesem Namen (z. B. «wizard»), sobald sie da ist
  finde(name) { return this.bis(() => [...this.seiten.values()].map(w => w.page).find(p => p && new RegExp('/' + name + '\\.html').test(p.url())), 25000, name + ' öffnet sich nicht'); }
  // Bild wie auf dem Handy: Hauptfenster mit der sichtbaren Ansicht dazwischen, Nebenfenster zuoberst
  async foto(datei) {
    const neben = [...this.seiten.values()].filter(w => w.kind === 'window' && w.gezeigt).sort((a, b) => a.id - b.id);
    const oben = neben.length > 1 ? neben[neben.length - 1] : null;
    if (oben) return oben.page.screenshot({ path: datei });
    const ansicht = [...this.seiten.values()].filter(w => w.kind === 'view' && w.dabei && w.sichtbar && !(w.bounds.x === 0 && w.bounds.y > 0) && w.bounds.width).sort((a, b) => a.ordnung - b.ordnung).pop();
    const bild = async w => 'data:image/png;base64,' + (await w.page.screenshot()).toString('base64');
    const p = await this.ctx.newPage(), voll = ansicht && !ansicht.bounds.x && !ansicht.bounds.y;
    await p.setContent(`<meta name="viewport" content="width=device-width"><body style="margin:0"><img src="${await bild(neben[0])}" style="width:100%;display:block">${ansicht ? `<img src="${await bild(ansicht)}" style="position:absolute;left:0;top:${voll ? 0 : this.oben}px;width:100%">` : ''}`);
    await p.screenshot({ path: datei }); await p.close();
  }
}
Nachbau.csp = (html, seite) => {
  const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => ` 'sha256-${crypto.createHash('sha256').update(m[1], 'utf8').digest('base64')}'`).join('');
  return `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'${hashes}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; font-src 'self' data:; ` +
    `connect-src 'self' data: blob:${seite === 'rueckmeldung.html' ? ' https://api.web3forms.com' : ''}; worker-src 'self' blob:; frame-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'`;
};
Nachbau.DYNAMISCH = /^(webapps\.js|sprache\.js|__dl\/|__)/;
module.exports = { Nachbau, warte };

if (require.main === module) {
  const szenario = require(path.resolve(process.argv[2])), aus = path.resolve(process.argv[3] || 'nachbau-bilder');
  fs.mkdirSync(aus, { recursive: true });
  szenario({ Nachbau, warte, aus }).then(() => process.exit(0), e => { console.error(e); process.exit(1); });
}
