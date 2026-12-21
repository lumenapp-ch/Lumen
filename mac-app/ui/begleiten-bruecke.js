// Bereich «Ich begleite»: verbindet den Begleiter-Code (begleiten-app.js, Kopie von begleiter/app.js) mit der Lumen-App.
// Gleich auf Mac, Windows, Android (window.lumen.begleiten → main.js) und iPhone (→ Begleiten.swift).
// Sicherheit: Die App kennt nur eine Kennung des eigenen Freigabe-Schlüssels (HMAC, nicht umkehrbar) und lehnt ihn ab.
(() => {
  const L = window.lumen || {};
  const rufe = (cmd, arg) => (L.begleiten ? Promise.resolve(L.begleiten(cmd, arg)) : Promise.resolve(null));
  window.LumenEinbettung = {
    base: 'https://lumenapp-ch.github.io/Lumen/begleiter/',
    icon: '128.png',
    laden: () => rufe('laden'),
    speichern: json => rufe('speichern', String(json)),
    gesichert: () => rufe('gesichert').then(Boolean),
    eigeneKennungen: () => rufe('kennungen').then(l => (Array.isArray(l) ? l.filter(x => typeof x === 'string') : [])),
    eigeneAnfrage: id => rufe('eigeneAnfrage', String(id)).then(Boolean),
    extern: url => rufe('extern', String(url)),
    nurBegleiten: () => rufe('nurBegleiten').then(Boolean),
    schutzEinrichten: () => rufe('schutzEinrichten'),
    qrDa: !!window.lumenIOS,
    qr: () => rufe('qr').then(t => (typeof t === 'string' ? t : null)),
    onLink: fn => {
      if (L.on) L.on('begleiten-link', t => { if (typeof t === 'string') fn(t); });
      rufe('link').then(t => { if (typeof t === 'string') fn(t); }).catch(() => {}); // iPhone: Anfrage aus einer Nachricht (lumenapp://)
    }
  };
})();
