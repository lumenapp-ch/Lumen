// Mail-Anhänge: was Lumen aus einer Mail nie öffnet oder sichert, und was es direkt zeigen kann.
// Gilt auch am iPhone (über JavaScriptCore), darum ohne Node-Bausteine.
(function (raus) {
  // Programme, Skripte und Verknüpfungen für Mac und Windows: häufigster Weg für Schadprogramme, darum ganz gesperrt
  const PROGRAMM = /\.(pkg|mpkg|dmg|app|exe|msi|msp|msix|msixbundle|appx|appxbundle|appinstaller|bat|cmd|com|scr|pif|cpl|ps1|psm1|vbs|vbe|js|jse|mjs|wsf|wsh|hta|lnk|reg|chm|jar|jnlp|command|sh|bash|zsh|csh|tcsh|ksh|fish|py|pyw|pl|rb|terminal|tool|scpt|scptd|applescript|workflow|action|shortcut|mobileconfig|configprofile|prefpane|saver|kext|osax|plugin|bundle|webloc|inetloc|fileloc|url|desktop|iso|img|vhd|vhdx|apk|ipa|deb|rpm|appimage)$/i;
  const BILD = /\.(jpe?g|jfif|png|gif|webp|bmp|avif|heic|heif|tiff?)$/i;
  const SEITE = /\.(pdf|txt|md)$/i; // öffnet «Dokumente»
  const MAX = 20 * 1024 * 1024;     // zusammen, vor der Umwandlung für den Versand
  // Dateiname aus einer fremden Mail: keine Pfade, keine Steuer- und Richtungszeichen («rechnung\u202Efdp.exe» sähe aus wie eine PDF)
  function name(n) {
    const s = String(n || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/[\/\\:*?"<>|]/g, '_').replace(/^\.+/, '').replace(/[. ]+$/, '').trim();
    if (s.length <= 120) return s || 'attachment';
    const p = s.lastIndexOf('.'), e = p > 0 && s.length - p <= 12 ? s.slice(p) : ''; return s.slice(0, 120 - e.length) + e;
  }
  // 'programm' gesperrt, 'bild' zuerst prüfen, 'seite' in «Dokumente», sonst 'datei' (nur sichern)
  function art(n, typ) {
    const x = name(n), t = String(typ || '').toLowerCase();
    if (PROGRAMM.test(x) || /x-msdownload|x-msdos-program|x-apple-diskimage|x-sh\b|x-executable|javascript/.test(t)) return 'programm';
    if (BILD.test(x) || (/^image\//.test(t) && !/svg/.test(t))) return 'bild';
    return SEITE.test(x) ? 'seite' : 'datei';
  }
  raus.name = name; raus.art = art; raus.MAX = MAX;
})(typeof module !== 'undefined' ? module.exports : (globalThis.LumenMailAnhang = {}));
