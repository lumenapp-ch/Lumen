
// ======== Lumen für Android (angehängt an mac-app/main.js von android-app/werkzeuge/vorbereiten.py) ========
// Läuft im selben Bereich wie main.js und ersetzt nur, was es am Handy anders gibt.
;(function lumenAndroid() {
  const ab = require('../bridge');
  // Einstellungen an den Android-Wächter (App-Sperren, Zeitlimits, Systemfilter, Löschschutz) weitergeben
  const melden = () => {
    try {
      if (!s) return;
      ab.post({ t: 'android', op: 'einstellungen', s: {
        enabled: s.enabled !== false, blockedApps: s.blockedApps || [], appLimits: s.appLimits || [], quietFrom: s.quietFrom || '', quietTo: s.quietTo || '',
        systemWide: s.systemWide !== false, blockExtended: !!s.blockExtended, blockKeywords: s.blockKeywords !== false, blockDomains: s.blockDomains !== false,
        safeSearch: s.safeSearch !== false, allowlist: s.allowlist || [], blocklist: s.blocklist || [], geschuetzt: !!(s.pinHash && s.setupDone)
      } });
    } catch (e) { console.log('[android] melden', e); }
  };
  const bc = broadcast;
  broadcast = function (ch, data) { bc(ch, data); if (ch === 'settings-changed') melden(); };
  const rs = reloadSettings;
  reloadSettings = function () { rs.apply(this, arguments); melden(); };
  app.whenReady().then(() => { setTimeout(melden, 1500); setInterval(melden, 60000); });

  // Gesicht oder Finger (Android-Entsperrung, mit Geräte-PIN als Ausweg) für die privaten Bereiche, wie Touch ID am Mac
  let bioDa = false;
  const bioFragen = () => ab.request({ t: 'biometricDa' }, 10000).then(r => { bioDa = !!(r && r.ok); }).catch(() => {});
  global.__lumenBio = {
    da: () => bioDa,
    pruefen: grund => ab.request({ t: 'biometric', reason: String(grund || '') }, 120000).then(r => !!(r && r.ok))
  };
  app.whenReady().then(() => { bioFragen(); setInterval(bioFragen, 5 * 60000); });

  // Updates (gleiche Nummer wie Mac, iPhone, Windows): latest-android.json aus dem neuesten Release laden,
  // Signatur (Ed25519, «version, android, Prüfsumme») und SHA-256 prüfen, dann fragt Android einmal «Installieren».
  const updOrdner = path.join(process.env.TMPDIR, '..', 'update');
  let updLaeuft = false, updGemeldet = '';
  const verglV = (x, y) => { const a = String(x).split('.').map(Number), b = String(y).split('.').map(Number); for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0); return 0; };
  async function androidUpdate() {
    if (updLaeuft) return; updLaeuft = true;
    try {
      const pk = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
      const url = ((pk.lumenUpdate || {}).manifest || '').replace(/latest\.json$/, 'latest-android.json');
      if (!/^https:\/\//.test(url)) return;
      const r = await fetch(url, { redirect: 'follow' }); if (!r.ok) return;
      const m = await r.json();
      const key = fs.readFileSync(path.join(__dirname, 'lib', 'update-key.pem'), 'utf8');
      const echt = m && m.version && m.signature && m.android && crypto.verify(null, Buffer.from([m.version, 'android', m.android.sha256].join('\n')), key, Buffer.from(m.signature, 'base64'));
      if (!echt) { console.log('[update] Manifest abgelehnt (Signatur)'); return; }
      if (verglV(m.version, app.getVersion()) <= 0 || !/^https:\/\//.test(m.android.url)) return;
      fs.mkdirSync(updOrdner, { recursive: true });
      const datei = path.join(updOrdner, 'Lumen-' + m.version.replace(/[^0-9.]/g, '') + '.apk');
      let ok = false;
      try { ok = crypto.createHash('sha256').update(fs.readFileSync(datei)).digest('hex') === m.android.sha256; } catch {}
      if (!ok) {
        for (const f of fs.readdirSync(updOrdner)) fs.rmSync(path.join(updOrdner, f), { force: true });
        const z = await fetch(m.android.url, { redirect: 'follow' }); if (!z.ok) return;
        const buf = Buffer.from(await z.arrayBuffer());
        if (crypto.createHash('sha256').update(buf).digest('hex') !== m.android.sha256) { console.log('[update] Prüfsumme stimmt nicht'); return; }
        fs.writeFileSync(datei, buf);
      }
      if (updGemeldet === m.version) return;
      updGemeldet = m.version;
      ab.post({ t: 'android', op: 'updateBereit', datei, version: m.version });
    } catch (e) { console.log('[update]', e && e.message); } finally { updLaeuft = false; }
  }
  app.whenReady().then(() => { setTimeout(androidUpdate, 30000); setInterval(() => { updGemeldet = ''; androidUpdate(); }, 6 * 3600000); });

  // Apps auf dem Handy statt Programme am Mac (Liste «Apps sperren»)
  listMacApps = async function () {
    const r = (await ab.request({ t: 'android', op: 'apps' }, 30000)) || [];
    const blocked = new Set((s.blockedApps || []).map(a => String(a).toLowerCase()));
    const list = r.map(a => ({ name: a.pkg, label: a.label, icon: a.icon || '', blocked: blocked.has(a.pkg.toLowerCase()) || blocked.has(String(a.label).toLowerCase()), system: false, locked: false }));
    return list;
  };
})();
