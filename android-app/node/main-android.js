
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
        safeSearch: s.safeSearch !== false, allowlist: s.allowlist || [], blocklist: s.blocklist || [],
        fremdeBrowser: s.fremdeBrowserSperren !== false, vpnSperren: s.vpnSperren !== false, ausnahmen: s.appAusnahmen || [], geschuetzt: settings.isProtected(), kind: !!s.kind,
        bilderAn: s.appBilderAn === true && !plattform.PLAY, bilderApps: s.appBilderApps || []
      } });
    } catch (e) { console.log('[android] melden', e); }
  };
  // Hinweise, die Android selbst zeigt, in der Sprache von Lumen
  const sprache = () => ab.post({ t: 'android', op: 'sprache', sprache: i18n.sprache() });
  const is = i18n.setzen;
  i18n.setzen = function (...a) { const r = is.apply(this, a); sprache(); return r; };
  sprache();
  const bc = broadcast;
  broadcast = function (ch, data) { bc(ch, data); if (ch === 'settings-changed') melden(); };
  const rs = reloadSettings;
  reloadSettings = function () { rs.apply(this, arguments); melden(); };
  app.whenReady().then(() => { setTimeout(melden, 1500); setInterval(melden, 60000); });

  // ---- Geschützter Modus: Was am Mac der Wächter-Dienst (root) macht, läuft hier in Lumen selbst: Passwort und
  // Freigabe-Codes prüfen, Antrag zum Entfernen, Sofort-Meldungen. Sperren setzt der Android-Wächter durch (Kotlin). ----
  let wache = null, blick = null; // blick: hört auf neue Aufträge im Briefkasten
  const nutzung = { tag: '', sek: 0 };
  function schutzStarten() {
    if (!settings.isProtected()) return;
    if (blick) { try { blick.close(); } catch {} blick = null; }
    const log = (...a) => console.log('[schutz]', ...a);
    const meldung = require('./lib/meldung').create({ log, dir: settings.SYSTEM_DIR, ohneLuecken: true, nurSelbst: plattform.PLAY, geraet: () => i18n.t('Handy') });
    const schutz = require('./lib/schutz').create({ log, dir: settings.SYSTEM_DIR, root: false, win: false, meldung, onUpdate: () => androidUpdate(true), entfernen: lumenEntfernen });
    schutz.setupInbox();
    wache = { schutz, meldung };
    try { blick = fs.watch(schutz.INBOX, () => auftraege()); blick.on('error', () => { blick = null; }); } catch { blick = null; }
    schutzTakt();
  }
  function auftraege() { if (wache) wache.schutz.inbox().catch(e => console.log('[schutz] Auftrag', e && e.message)); }
  setInterval(() => { if (wache && (!blick || Date.now() % 15000 < 1000)) auftraege(); }, 1000).unref();

  // Jede Minute: Nutzungszeit und Lebenszeichen (wie usage.json vom Mac-Wächter), Zustand des Android-Wächters, Meldungen
  async function schutzTakt() {
    if (!wache || !settings.isProtected()) return;
    const st = (await ab.request({ t: 'android', op: 'status' }, 10000).catch(() => null)) || {};
    if (!wache || !settings.isProtected()) return; // inzwischen aufgehoben
    const tag = todayStr();
    if (nutzung.tag !== tag) { nutzung.tag = tag; const u = settings.readUsage(); nutzung.sek = u.date === tag ? +u.browser || 0 : 0; }
    sicher.schreiben(path.join(settings.SYSTEM_DIR, 'usage.json'), JSON.stringify({ date: tag, apps: st.nutzung || {}, browser: Math.max(nutzung.sek, +st.lumenSek || 0), updated: Date.now() }));
    if (st.ausMinuten > 0) { // der Android-Wächter war abgeschaltet, während das Handy lief
      for (let i = 0; i < Math.min(st.ausMinuten, 1440); i++) countDay('waechterAus');
      if (st.ausMinuten >= 5) wache.meldung.melden('umgehung', 'waechterAus', st.ausMinuten);
      ab.post({ t: 'android', op: 'ausGemeldet', minuten: st.ausMinuten });
    }
    wache.meldung.tick(s);
  }
  setInterval(() => { schutzTakt().catch(e => console.log('[schutz] Takt', e && e.message)); }, 60000).unref();
  setInterval(() => { if (win && !win.isDestroyed() && win.isFocused() && !locked) nutzung.sek += 30; }, 30000).unref();

  // Handy eines Kindes: Den Löschschutz gibt es dort auch in der Fassung aus Google Play, sobald ein Code der Eltern gescannt ist
  kindMelden = was => ab.post({ t: 'android', op: 'kind', was });
  kindTeilen = text => ab.request({ t: 'android', op: 'teilen', text }, 10000);
  kindBereit = async () => {
    const st = (await ab.request({ t: 'android', op: 'status' }, 10000)) || {};
    if (!st.waechter || !st.admin) throw new Error('Schalte zuerst den Lumen-Wächter und den Löschschutz ein.');
  };
  const einrichten = settings.protect, aufheben = settings.unprotect;
  settings.protect = async function (...a) {
    const st = (await ab.request({ t: 'android', op: 'status' }, 10000)) || {};
    if (!st.waechter || !(st.admin || (plattform.PLAY && !s.kind))) throw new Error('Zuerst oben unter «Schutz auf diesem Handy» den Lumen-Wächter und den Löschschutz einschalten.');
    const r = await einrichten(...a); schutzStarten(); setTimeout(melden, 50); return r; };
  settings.unprotect = async function (...a) {
    if (blick) { try { blick.close(); } catch {} blick = null; }
    wache = null;
    const r = await aufheben(...a); setTimeout(melden, 50); return r;
  };
  // Antrag bestätigt: Schutz aufheben, dann fragt Android nach dem Löschen. Sagt die Person dort Nein, bleibt Lumen ohne Schutz.
  async function lumenEntfernen() {
    await settings.unprotect(); reloadSettings();
    ab.post({ t: 'android', op: 'entfernen' });
  }
  app.whenReady().then(schutzStarten);

  // Gesicht oder Finger (Android-Entsperrung, mit Geräte-PIN als Ausweg) für die privaten Bereiche, wie Touch ID am Mac
  let bioDa = false;
  const bioFragen = () => ab.request({ t: 'biometricDa' }, 10000).then(r => { bioDa = !!(r && r.ok); }).catch(() => {});
  global.__lumenBio = {
    da: () => bioDa,
    pruefen: grund => ab.request({ t: 'biometric', reason: String(grund || '') }, 120000).then(r => !!(r && r.ok))
  };
  app.whenReady().then(() => { bioFragen(); setInterval(bioFragen, 5 * 60000); });

  // «Zuhause schützen»: Router und Namensserver des WLANs. Lumen selbst läuft nicht durch den eigenen Filter (Systemfilter.kt),
  // die Fragen gehen also wirklich an den Router. Ohne WLAN bleibt das Ergebnis «nicht prüfbar».
  zuhause.netz.holen = () => ab.request({ t: 'android', op: 'wlan' }, 10000).catch(() => null);

  // Telefon, SMS und WhatsApp: nur anbieten, was es auf diesem Handy gibt
  let wege = [];
  const wegeFragen = () => ab.request({ t: 'android', op: 'wege' }, 10000).then(l => { if (Array.isArray(l)) wege = l; }).catch(() => {});
  app.getApplicationNameForProtocol = p => wege.includes(String(p).split(':')[0]) ? String(p) : '';
  app.whenReady().then(() => { wegeFragen(); setInterval(wegeFragen, 5 * 60000); });

  // Updates (gleiche Nummer wie Mac, iPhone, Windows): latest-android.json aus dem neuesten Release laden,
  // Signaturen (Ed25519) und SHA-256 prüfen wie am Mac (lib/updater.js), dann fragt Android einmal «Installieren».
  const updater = require('./lib/updater');
  const updOrdner = path.join(process.env.TMPDIR, '..', 'update');
  const sha = f => new Promise((res, rej) => { const h = crypto.createHash('sha256'); fs.createReadStream(f).on('data', d => h.update(d)).on('end', () => res(h.digest('hex'))).on('error', rej); });
  let updLaeuft = false, updGemeldet = '';
  // Vorher zeigen, was neu ist, und fragen (lib/update-wahl.js). Am Mac entscheidet das der Wächter, hier Lumen selbst.
  const wahl = updateWahlLib.create({ dir: app.getPath('userData'), geraet: 'android', schluessel: updater.PUBKEY, log: (...a) => console.log('[update]', ...a) });
  updQuelle.geraet = 'android';
  updQuelle.bereit = () => !plattform.PLAY;
  updQuelle.info = () => { const i = wahl.info(); if (i.da) i.da = { ...i.da, laedt: updLaeuft }; return i; }; // geladen, aber in Android «Später» gewählt: der Knopf geht wieder
  updQuelle.wahl = job => { if (wahl.auftrag(job)) androidUpdate(true); };
  async function androidUpdate(vonHand) {
    if (plattform.PLAY || updLaeuft) return; updLaeuft = true;
    try {
      const pk = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
      const url = ((pk.lumenUpdate || {}).manifest || '').replace(/latest\.json$/, 'latest-android.json');
      if (!/^https:\/\//.test(url)) return;
      const r = await fetch(url, { redirect: 'follow' }); if (!r.ok) return;
      const m = await r.json();
      if (!updater.verifyManifest(m, 'android') || (m.build != null && !updater.verifyBuild(m, 'android'))) { console.log('[update] Manifest abgelehnt (Signatur)'); return; }
      if (!updater.istNeuer(m, pk, 'android') || !/^https:\/\//.test(m.android.url)) { wahl.nichts(); return; }
      if (!wahl.entscheid(m, updater.buildVon(pk))) return; // wartet auf «Jetzt aktualisieren»
      fs.mkdirSync(updOrdner, { recursive: true });
      const datei = path.join(updOrdner, 'Lumen-' + m.version.replace(/[^0-9.]/g, '') + '.apk');
      let ok = false;
      try { ok = await sha(datei) === m.android.sha256; } catch {}
      if (!ok) {
        for (const f of fs.readdirSync(updOrdner)) fs.rmSync(path.join(updOrdner, f), { force: true });
        const z = await fetch(m.android.url, { redirect: 'follow' }); if (!z.ok || !z.body) { wahl.fehler(); return; }
        await require('stream/promises').pipeline(require('stream').Readable.fromWeb(z.body), fs.createWriteStream(datei));
        if (await sha(datei) !== m.android.sha256) { fs.rmSync(datei, { force: true }); console.log('[update] Prüfsumme stimmt nicht'); wahl.fehler(); return; }
      }
      if (updGemeldet === m.version && !vonHand) return;
      updGemeldet = m.version;
      ab.post({ t: 'android', op: 'updateBereit', datei, version: m.version });
    } catch (e) { console.log('[update]', e && e.message); wahl.fehler(); } finally { updLaeuft = false; updateInfoSenden(); }
  }
  app.whenReady().then(() => { setTimeout(androidUpdate, 30000); setInterval(() => { updGemeldet = ''; androidUpdate(); }, 6 * 3600000); });
  const suchen = updateSuchen;
  updateSuchen = async function () { const r = await suchen(); if (r.neu && !r.waechter) await androidUpdate(true); r.art = updateInfo().modus; return r; }; // ohne Schutz gibt es keinen Briefkasten

  // Geprüfte Downloads zusätzlich in den Ordner «Downloads» des Handys legen (Lumens eigener Ordner ist für andere Apps unsichtbar)
  const gelegt = new Set(), sd = sendDownloads;
  sendDownloads = function (...a) {
    for (const d of downloads) if (d.state === 'Fertig' && d.path && !gelegt.has(d.path)) { gelegt.add(d.path); ab.post({ t: 'android', op: 'ablegen', path: d.path }); }
    return sd.apply(this, a);
  };

  // Das Handy hat keine Seitenleiste, also auch nicht danach fragen
  maybeLeiste = function () {};

  // Apps auf dem Handy statt Programme am Mac (Liste «Apps sperren»)
  listMacApps = async function () {
    const r = (await ab.request({ t: 'android', op: 'apps' }, 30000)) || [];
    const blocked = new Set((s.blockedApps || []).map(a => String(a).toLowerCase()));
    const list = r.map(a => ({ name: a.pkg, label: a.label, icon: a.icon || '', blocked: blocked.has(a.pkg.toLowerCase()) || blocked.has(String(a.label).toLowerCase()), system: false, locked: false, bilder: a.bilder || 'nie' }));
    return list;
  };
})();
