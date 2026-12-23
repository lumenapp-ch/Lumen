// «Alles finden»: gemeinsam für die Schnellsuche (Mac), «Mehr» (iPhone) und die Seiten, die einen Treffer öffnen
(() => {
  const T = s => (window.t ? window.t(s) : s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const teile = l => (l || []).map(x => x.m ? '<mark>' + esc(x.t) + '</mark>' : esc(x.t)).join('');
  // Datum kurz: heute, morgen, gestern, sonst «12. Jan.» (mit Jahr, wenn es ein anderes ist)
  function tag(k, zeit, lang) {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(k || ''); if (!m) return '';
    const d = new Date(+m[1], m[2] - 1, +m[3]), h = new Date(), n = Math.round((d - new Date(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5), loc = window.LUMEN_LOCALE || 'de-CH';
    if (lang) return d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const t = n === 0 ? T('Heute') : n === 1 ? window.lumenMorgen : n === -1 ? T('Gestern') : d.toLocaleDateString(loc, { day: 'numeric', month: 'short', year: d.getFullYear() === h.getFullYear() ? undefined : 'numeric' });
    return t + (zeit ? ', ' + zeit : '');
  }
  // Ein Treffer als { titel, unter, wann } (fertiges HTML, Inhalte der Person werden nie übersetzt)
  window.lumenFund = (b, f) => {
    const tb = b === 'tagebuch', titel = tb ? esc(tag(f.datum, '', true)) : teile(f.titel) || esc(T(b === 'mail' ? '(ohne Betreff)' : 'Ohne Titel'));
    const aus = teile(f.auszug), unter = [f.sub ? esc(f.sub) : '', b === 'dateitresor' || b === 'mail' || b === 'notizen' || tb || !f.sub ? aus : ''].filter(Boolean).join(' · ');
    return { titel: '<span translate="no">' + titel + '</span>', unter: unter ? '<span translate="no">' + unter + '</span>' : '', wann: tb || b === 'kontakte' ? '' : esc(tag(f.datum, f.zeit)) };
  };
  // Seite wurde für einen Treffer geöffnet (#zeige=<id>): einmal melden, dann die Adresse wieder säubern.
  // Erst aufrufen, wenn die Seite ihre Daten hat.
  window.lumenZiel = fn => {
    const lauf = () => {
      const m = /^#zeige=(.+)$/.exec(location.hash); if (!m) return;
      try { history.replaceState(null, '', location.pathname); } catch { location.hash = ''; }
      let id; try { id = decodeURIComponent(m[1]); } catch { return; }
      fn(id);
    };
    addEventListener('hashchange', lauf); lauf();
  };
})();
