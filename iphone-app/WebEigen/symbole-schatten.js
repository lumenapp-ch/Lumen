
// iPhone und iPad: Schatten in den Symbolen ohne SVG-Filter. WebKit zeichnete Teile mit Filter auf «Mehr» manchmal gar nicht
// (Simulator, 25.12.: Rosenkranz, Haken und Zahnräder fehlten). Drei blasse, versetzte Kopien sehen gleich aus.
// mac-seiten-uebernehmen.py hängt diese Datei an symbole.js an.
(() => {
  const FILTER = /<filter id="(\w+)"[^>]*><feDropShadow dx="0" dy="([^"]*)" stdDeviation="([^"]*)" flood-color="([^"]*)" flood-opacity="([^"]*)"\/><\/filter>/g;
  const ohne = s => s.replace(/ ?filter="url\(#\w+\)"/g, '');
  const ende = (s, i) => { // Stelle des </g>, das zum <g> vor i gehört
    const r = /<g[ >]|<\/g>/g; r.lastIndex = i;
    for (let t = 1, m; (m = r.exec(s));) if (!(t += m[0] === '</g>' ? -1 : 1)) return m.index;
    return -1;
  };
  const umbauen = (s, w) => {
    const m = /<g [^>]*filter="url\(#(\w+)\)"[^>]*>/.exec(s);
    if (!m) return s;
    const a = m.index + m[0].length, e = ende(s, a), f = w[m[1]], innen = s.slice(a, e);
    let schatten = '';
    if (f) {
      const form = ohne(innen).replace(/ id="[^"]*"/g, '').replace(/ (fill|stroke)="(?!none)[^"]*"/g, ` $1="${f.farbe}"`);
      schatten = [[-.6, 0], [.6, 0], [0, .8]].map(([x, y]) => `<g opacity="${(f.kraft / 3).toFixed(3)}" transform="translate(${(x * f.weich).toFixed(2)} ${(f.tief + y * f.weich).toFixed(2)})">${form}</g>`).join('');
    }
    return s.slice(0, m.index) + ohne(m[0]) + schatten + umbauen(innen, w) + umbauen(s.slice(e), w);
  };
  for (const [k, s] of Object.entries(window.LUMEN_APPSYM)) {
    const w = {};
    const gruppen = s.replace(/<(circle|path|rect)([^>]*?) ?filter="(url\(#\w+\))"([^>]*)\/>/g, '<g filter="$3"><$1$2$4/></g>'); // auch einzelne Formen
    window.LUMEN_APPSYM[k] = umbauen(gruppen.replace(FILTER, (m, id, tief, weich, farbe, kraft) => { w[id] = { tief: +tief, weich: +weich, farbe, kraft: +kraft }; return ''; }), w);
  }
})();
