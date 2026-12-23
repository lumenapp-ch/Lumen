// Brücke zwischen den Seiten aus der Mac-App (Tagebuch, Bibel, Notfall/Fokus) und der iPhone-App.
(() => {
  window.lumenIOS = true;
  const post = (kind, cmd, arg) => window.webkit.messageHandlers.lumenui.postMessage({ kind, cmd, arg: arg === undefined ? null : arg });
  const listeners = {};
  // Fehler der Seite ins Protokoll der App (hilft bei der Fehlersuche im Simulator)
  window.addEventListener('error', e => { try { post('log', 'fehler', String(location.pathname.split('/').pop()) + ': ' + e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno); } catch (_) {} });
  window.addEventListener('unhandledrejection', e => { try { post('log', 'fehler', String(location.pathname.split('/').pop()) + ': ' + String(e.reason && (e.reason.stack || e.reason.message) || e.reason).slice(0, 300)); } catch (_) {} });
  // Alle Bereiche wie im Mac-Vorladeskript (ui-preload.js); unbekannte Befehle beantwortet die App mit null
  const NS = ['ui', 'calendar', 'history', 'diary', 'look', 'fokus', 'tagesablauf', 'wetter', 'mail', 'karte', 'timer', 'aufgaben', 'notizen', 'side', 'uebersetzer',
    'werkzeuge', 'nachschlagen', 'dokumente', 'programm', 'schnellsuche', 'profil', 'umzug', 'haushalt', 'rechner', 'qr', 'abgleich', 'privat', 'anlauf', 'kurs', 'rueckmeldung', 'kontakte', 'dateitresor', 'privatWahl', 'meldung', 'ocr', 'begleiten', 'leiste', 'wochenbericht', 'zuhause'];
  window.lumen = {
    settings: (cmd, arg) => post('settings', cmd, arg),
    status: () => post('status', 'get'),
    pw: (cmd, arg) => post('passwoerter', cmd, arg),
    on: (ch, fn) => { (listeners[ch] = listeners[ch] || []).push(fn); },
    blockedInfo: () => Promise.resolve(null)
  };
  for (const n of NS) window.lumen[n] = (cmd, arg) => post(n, cmd, arg);
  // iPhone-Stil (schlicht wie Apples Apps) oder Lumen-Stil: Wechsel in der Darstellung gilt sofort
  // Diese Seiten öffnen als ganze Seite mit Titel in der iPhone-Kopfleiste (ZielSeite): der gleiche Titel steht nicht noch einmal darunter
  if (/\/(abgleich|aufgaben|bibel|darstellung|dateitresor|datenschutz|dokumente|gebete|haushalt|kalender|karte|kontakte|lizenzen|nachschlagen|passwoerter|patron|qr|rechner|rueckmeldung|statistik|status|tagebuch|tagesablauf|timer|uebersetzer|verlauf|warum|werkzeuge|wetter|wochenbericht|zuhause)\.html$/.test(location.pathname))
    document.documentElement.classList.add('ohne-titel');
  window.lumen.on('look-changed', l => { if (l) document.documentElement.classList.toggle('ios-nativ', l.iphoneStil === 'nativ'); });
  // Dokumente: PDF-Daten holt die Seite selbst über lumen://app/__dok/…
  // Binärdaten (PDF, Bilder) gehen als base64 über die Brücke: Uint8Array → { __b64 }, zurück { datenB64 } → Uint8Array
  const zuB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const vonB64 = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  const einpacken = x => {
    if (x instanceof Uint8Array || x instanceof ArrayBuffer) return { __b64: zuB64(x instanceof ArrayBuffer ? new Uint8Array(x) : x) };
    if (Array.isArray(x)) return x.map(einpacken);
    if (x && typeof x === 'object' && Object.getPrototypeOf(x) === Object.prototype) { const o = {}; for (const k in x) o[k] = einpacken(x[k]); return o; }
    return x;
  };
  const auspacken = x => {
    if (Array.isArray(x)) return x.map(auspacken);
    if (x && typeof x === 'object') { if (typeof x.datenB64 === 'string') { x.daten = vonB64(x.datenB64); delete x.datenB64; } for (const k in x) if (x[k] && typeof x[k] === 'object') x[k] = auspacken(x[k]); }
    return x;
  };
  window.lumen.dokumente = async (cmd, arg) => {
    const r = auspacken(await post('dokumente', cmd, einpacken(arg)));
    if (r && r.datenUrl) r.daten = new Uint8Array(await (await fetch(r.datenUrl)).arrayBuffer());
    return r;
  };
  window.lumenLook = { look: () => post('look', 'get'), onChange: fn => window.lumen.on('look-changed', fn) };
  // Startseite (wie window.lumenStart am Mac)
  window.lumenStart = {
    today: () => post('start', 'today'),
    wetter: () => post('wetter', 'kurz'),
    wetterOpen: () => post('wetter', 'open'),
    werkzeug: n => post('start', 'werkzeug', n),
    seite: n => post('start', 'seite', n),
    tag: (cmd, arg) => post('start', 'tag', { cmd: String(cmd), arg: arg === undefined ? null : arg })
  };
  for (const n of ['openDiary', 'sos', 'calendar', 'look', 'heute', 'fokus', 'mail', 'statistik', 'programm', 'karte', 'symbole', 'ermutigung', 'ermutigungWeg', 'meinWort', 'nachrichten'])
    window.lumenStart[n] = () => post('start', n);
  window.lumenStart.vpFrage = tun => post('start', 'vpFrage', tun ? String(tun) : null);
  // Zwischenfrage: Stand und Zeitpunkt aus der App, erfüllte Wünsche aus der Datei, die beim Bau aus den Neuigkeiten entsteht
  window.lumenStart.zwischenfrage = async (cmd, stand) => {
    const r = await post('start', 'zwischenfrage', { cmd: String(cmd), stand: stand || null });
    if (cmd !== 'holen' || !r) return r;
    return { ...r, ...await (await fetch('wuensche.json')).json() };
  };
  window.lumenStart.ermutigungAntwort = a => post('start', 'ermutigungAntwort', { art: String(a.art), text: String(a.text || '').slice(0, 300) });
  // Seite „gesperrt“ (wie window.lumenBlocked am Mac)
  window.lumenBlocked = {
    info: () => post('blocked', 'info'),
    sos: () => post('blocked', 'sos'),
    diary: () => post('blocked', 'diary'),
    fokusEnde: () => post('blocked', 'fokusEnde'),
    atem: cmd => post('blocked', 'atem', cmd === 'weiter' ? 'weiter' : 'info'),
    schlafPlus: () => post('blocked', 'schlafPlus'),
    ruhe: (cmd, art) => post('blocked', 'ruhe', { cmd: String(cmd), art: String(art) }),
    release: (pin, mode) => post('blocked', 'release', { pin: String(pin), mode: mode === 'always' ? 'always' : 'hour' }),
    anfrage: (art, grund, weg) => post('blocked', 'anfrage', { art: String(art || ''), grund: String(grund || '').slice(0, 200), weg: ['mail', 'teilen'].includes(weg) ? weg : 'kopie' })
  };
  // Fenster schliessen (z. B. Ende der Einführung) = Blatt schliessen
  window.close = () => post('ui', 'closePage');
  // Standort über die App (CoreLocation) statt navigator.geolocation
  // Erst nach einer Berührung fragt das iPhone um Erlaubnis; vorher nur, wenn sie schon da ist (Fehler 0 = noch nicht gefragt)
  let beruehrt = false; addEventListener('pointerdown', () => { beruehrt = true; }, { capture: true, once: true });
  const geo = {
    getCurrentPosition(ok, fail) {
      post(location.pathname.endsWith('karte.html') ? 'karte' : location.pathname.endsWith('beichte.html') ? 'anlauf' : 'wetter', 'pos', { still: !beruehrt }).then(r => {
        if (r && typeof r.lat === 'number') ok({ coords: { latitude: r.lat, longitude: r.lon, accuracy: 1000 }, timestamp: Date.now() });
        else if (fail) fail({ code: r && typeof r.error === 'number' ? r.error : 2, message: '' });
      });
    },
    watchPosition() { return 0; }, clearWatch() {}
  };
  try { Object.defineProperty(navigator, 'geolocation', { value: geo, configurable: true }); } catch (e) {}
  // Text markieren in Dokumenten: am iPhone gibt es kein «mouseup», darum nach der Auswahl nachreichen
  // Notizen am iPhone: eine Spalte nach der anderen (Ordner, Liste, Notiz) mit Zurück-Knöpfen
  if (location.pathname.endsWith('notizen.html')) {
    document.addEventListener('DOMContentLoaded', () => {
      const app = document.querySelector('.app'); if (!app) return;
      const zeige = v => { app.classList.remove('v-side', 'v-list', 'v-ed'); app.classList.add('v-' + v); };
      zeige('list');
      const knopf = (txt, v) => { const b = document.createElement('button'); b.className = 'ios-zurueck'; b.textContent = txt; b.onclick = ev => { ev.stopPropagation(); zeige(v); }; return b; };
      const einbauen = () => {
        const such = document.querySelector('#list .search'); if (such && !such.querySelector('.ios-zurueck')) such.prepend(knopf('‹ Ordner', 'side'));
        const tool = document.getElementById('tool'); if (tool && !tool.querySelector('.ios-zurueck')) tool.prepend(knopf('‹', 'list'));
      };
      einbauen(); new MutationObserver(einbauen).observe(app, { childList: true, subtree: true });
      app.addEventListener('click', ev => {
        const t = ev.target;
        if (t.closest('.ios-zurueck') || t.closest('.mehr') || t.closest('input')) return;
        if (t.closest('#side .it')) setTimeout(() => zeige('list'), 0);
        else if (t.closest('#list .n') || t.closest('#list .neu') || t.closest('.nichts button')) setTimeout(() => zeige('ed'), 0);
      }, true);
    });
  }
  if (location.pathname.endsWith('dokumente.html')) {
    let t = 0; document.addEventListener('selectionchange', () => { clearTimeout(t); t = setTimeout(() => document.dispatchEvent(new MouseEvent('mouseup')), 450); });
  }
  // Notfall am iPhone: zuerst nur Zeit, Reden und Drang-Welle; Notiz und weitere Schritte eingeklappt (21.12.)
  {
    const falten = () => {
      if (!document.body || !document.body.classList.contains('ov-page')) return;
      const k = document.getElementById('ovSos'); if (!k || k.querySelector('details.mehrhilfe')) return;
      const teile = [...k.querySelectorAll(':scope > .note, :scope > .plans, :scope > .wissenbox, :scope > .movebox, :scope > .alt')];
      if (!teile.length) return;
      const d = document.createElement('details'); d.className = 'mehrhilfe';
      const s = document.createElement('summary'); s.textContent = window.t ? window.t('Notiz und weitere Schritte') : 'Notiz und weitere Schritte';
      d.appendChild(s); const w = k.querySelector(':scope > .wavebox'); if (w) w.after(d); else teile[0].before(d); teile.forEach(x => d.appendChild(x));
    };
    // «Mein Tag» und «Kurse» ruhig (Wunsch 21.12.: «alles viel zu voll»): nur der Teil, der jetzt dran ist, steht offen
    const T = x => window.t ? window.t(x) : x;
    const klappe = (kopf, teil, offen) => {
      teil.classList.add('klappbar'); teil.classList.toggle('klappzu', !offen);
      kopf.classList.add('klappkopf'); kopf.setAttribute('role', 'button'); kopf.tabIndex = 0; kopf.setAttribute('aria-expanded', String(!!offen));
      const um = () => { const zu = teil.classList.toggle('klappzu'); kopf.setAttribute('aria-expanded', String(!zu)); };
      kopf.addEventListener('click', e => { if (!e.target.closest('button,a,input')) um(); });
      kopf.addEventListener('keydown', e => { if (e.target === kopf && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); um(); } });
    };
    const einklappen = (titel, teile) => {
      teile = teile.filter(Boolean); if (!teile.length) return;
      const d = document.createElement('details'); d.className = 'klappblock';
      const s = document.createElement('summary'); s.textContent = T(titel); d.appendChild(s);
      teile[0].before(d); teile.forEach(x => d.appendChild(x)); return d;
    };
    // «Heute» mit «Mein Tag» zusammengelegt (Wahl der Person 22.12., vier Reiter): oben das eine, was jetzt dran ist,
    // darunter Kurs, Tagesheiliger, Tagebuch und Bibel als Zeilen. Ruft start.js bei jedem Nachführen auf.
    const heuteBauen = $ => {
      document.body.classList.add('heuteneu');
      const neu = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
      const jetzt = neu('div'); jetzt.id = 'jetzt'; $('today').prepend(jetzt);
      const liste = neu('div'); liste.id = 'hliste'; $('today').after(liste); liste.after($('sos')); if ($('zf')) $('today').parentElement.prepend($('zf')); // Zwischenfrage: gleiche Reihe wie der Hilfe-Knopf (ios.css)
      const zeile = (sym, titel, unter, tun) => {
        const b = neu('button', 'hz'); b.type = 'button'; const i = neu('i'); i.setAttribute('aria-hidden', 'true'); i.innerHTML = window.lumenSvg(sym, 24);
        const x = neu('span'); x.append(neu('b', '', titel)); if (unter) x.append(neu('small', '', unter)); b.append(i, x); b.onclick = tun; return b;
      };
      const kranz = document.querySelector('#heuteCard .kranz'), L = window.lumenStart; let alt = '';
      window.lumenHeuteZeigen = (t, kurse, h) => {
        const [r, rAlle] = t.routine, [a, aAlle] = t.tasks, ar = window.lumenAusrichtung || 'katholisch';
        const j = t.zurueck ? ['Guten Morgen', 'Eine kurze Frage zu gestern', 'Kurz zurückschauen']
          : h >= 18 && !t.abend ? ['Abendreflexion', 'Wie war dein Tag?', 'Schreiben']
          : h < 11 && r < rAlle ? ['Morgenroutine', `${r} von ${rAlle}`, 'Abhaken']
          : !aAlle ? ['Ziele für heute', 'Was willst du heute schaffen?', 'Eintragen']
          : a < aAlle ? ['Aufgaben', `${a} von ${aAlle}`, 'Öffnen'] : null;
        const wer = ar === 'ohne' ? 'Gedanke für heute' : ar === 'christlich' ? 'Bibellese für heute' : 'Tagesheiliger';
        const name = $('hName').textContent, unter = name === wer || name === T(wer) ? '' : name;
        const fz = t.fokus ? (t.fokus.aktiv ? `Fokuszeit: ${t.fokus.titel} bis ${t.fokus.bis} Uhr` : `Heute ${t.fokus.von}–${t.fokus.bis} Uhr: ${t.fokus.titel}`) : '';
        const pf = $('patronFest') ? $('patronFest').textContent : '';
        const stand = JSON.stringify([pf, j, kurse.map(k => [k.titel, k.n, k.fertig, k.erledigt]), wer, unter, fz]); if (stand === alt) return; alt = stand;
        jetzt.replaceChildren(neu('div', 'lab', j ? 'Jetzt dran' : 'Dein Tag'), neu('h2', '', j ? j[0] : 'Alles erledigt'));
        if (j) { const k = neu('button', 'big', j[2]); k.type = 'button'; k.onclick = () => L.openDiary(); jetzt.append(neu('p', '', j[1]), k); }
        if (kranz) jetzt.append(kranz); // Adventskranz klein oben rechts
        liste.replaceChildren(...[
          fz && zeile('fokuszeiten', fz, '', () => L.fokus && L.fokus()),
          ...kurse.map(k => zeile('programm', k.titel, k.fertig ? 'geschafft' : `Tag ${k.n}` + (k.erledigt ? ' ✓' : ''), () => L.programm())),
          !document.documentElement.classList.contains('kind') && zeile('heute', wer, unter, () => L.heute()),
          pf && zeile('patron', pf, '', () => L.seite('patron')),
          zeile('tagebuch', 'Tagebuch', '', () => L.openDiary()),
          ar !== 'ohne' && zeile('bibel', 'Bibel', '', () => L.seite('bibel'))
        ].filter(Boolean));
        if (ar !== 'ohne') for (const z of [...liste.children].slice(-2)) z.classList.add('halb'); // Tagebuch und Bibel nebeneinander: mehr Platz fürs Bild
      };
      if (typeof refresh === 'function') refresh(); // start.js hat schon einmal nachgeführt, bevor es diese Seite gab
    };
    const ruhig = () => {
      const $ = id => document.getElementById(id);
      // Heute: Am Mac steht «Notfall» in der Leiste oben, am iPhone gibt es sie auf dieser Seite nicht. Darum hier ein eigener Knopf,
      // vor der Tageskarte, so bleibt er sichtbar, auch wenn sie abends lang ist
      if ($('openDiary') && $('heuteCard') && !$('sos')) {
        const k = document.createElement('button'); k.id = 'sos'; k.classList.add('sos', 'nur-kampf'); k.textContent = T('Hilfe im Moment der Versuchung');
        k.onclick = () => window.lumenStart.sos(); $('heuteCard').after(k);
        heuteBauen($);
      }
      if ($('pureYes') && $('ownBlock')) { // Mein Tag
        document.body.classList.add('meintag');
        const h = new Date().getHours(), jetzt = h >= 4 && h < 11 ? 'routinePct' : h >= 11 && h < 17 ? 'taskPct' : 'abend';
        for (const b of document.querySelectorAll('main > section.block')) {
          const kopf = b.querySelector(':scope > .bhead');
          if (!kopf || b.id === 'ownBlock') continue;
          klappe(kopf, b, jetzt === 'abend' ? !!b.querySelector('#pureYes') : !!b.querySelector('#' + jetzt));
        }
        const phase = $('phase'); if (phase) einklappen('Dein Weg', [phase]);
        // Zuoberst, was jetzt dran ist; alles andere darunter als ruhige Liste
        const bl = [...document.querySelectorAll('main > section.block')], auf = bl.find(b => b.classList.contains('klappbar') && !b.classList.contains('klappzu'));
        if (auf && bl.length) { const li = document.createElement('div'); li.className = 'klappliste'; bl[0].before(auf, li); bl.filter(b => b !== auf).forEach(b => li.append(b)); }
        for (const id of ['moveCard', 'zeitCard']) { const k = $(id), h3 = k && k.querySelector(':scope > h3'); if (h3) klappe(h3, k, false); }
        const vor = $('prior'), b = vor && vor.querySelector(':scope > b');
        if (b) { for (const n of [...vor.childNodes]) if (n.nodeType === 3 && n.textContent.trim()) { const p = document.createElement('p'); n.replaceWith(p); p.append(n); } klappe(b, vor, false); }
      }
      const k = $('kstart'); if (k) { // Kurse
        document.body.classList.add('kurse');
        const finder = k.querySelector('.finder'), hero = k.querySelector('.khero'), ks = [...k.querySelectorAll(':scope > h2.ks')];
        if (finder && hero && ks.length > 1) {
          hero.after(...[k.querySelector(':scope > [data-verst]'), ks[1], finder].filter(Boolean));
          einklappen('Warum ein Kurs hilft', [ks[0], ks[0].nextElementSibling, k.querySelector('.vier'), k.querySelector('.zahlen'), k.querySelector('.kvers')]);
        }
        // Laufender Kurs: nur der heutige Tag steht gross, Bewegung und Abend zum Aufklappen, Übersicht und Nebensachen darunter als Liste
        const bew = $('hBew'), bewLab = $('hBewLab'); if (bew && bewLab) klappe(bewLab, bew, false);
        const abend = document.querySelector('#heute .box.abend'), abLab = abend && abend.querySelector(':scope > .lab'); if (abLab) klappe(abLab, abend, new Date().getHours() >= 17);
        const weg = $('weg'), wk = weg && weg.closest('.card'); if (wk) {
          const li = document.createElement('div'); li.className = 'klappliste'; wk.before(li);
          const sek = document.createElement('section'); sek.className = 'block'; li.append(sek); sek.append(wk);
          const d = einklappen('Dein Weg', [wk]); const st = $('aStand'), an = $('tagAnders') && $('tagAnders').parentElement;
          if (d) d.append(...[st, an].filter(Boolean));
          const zeile = ziel => { const z = document.createElement('section'); z.className = 'block zeile'; z.append(ziel); li.append(z); };
          if ($('spAuf')) zeile($('spAuf'));
          const ae = $('fAend'); if (ae && ae.firstChild && ae.firstChild.nodeType === 3) ae.firstChild.remove(); // «· » davor
          const neu = document.createElement('a'); neu.textContent = T('Weiteren Kurs beginnen'); neu.setAttribute('role', 'button');
          neu.onclick = () => { const n = document.querySelector('#tabs .neu'); if (n) { n.click(); scrollTo(0, 0); } }; zeile(neu);
        }
      }
    };
    const alles = () => { falten(); ruhig(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', alles); else alles();
  }
  // Setzt die Seite selbst den Fokus in ein Feld, rollt iOS es nicht immer über die Tastatur (Tagebuch › Eigene Punkte und Notizen)
  document.addEventListener('focusin', e => {
    const f = e.target; if (!f.matches || !f.matches('textarea,input,[contenteditable]')) return;
    // Je nach iOS wird die ganze Seite kleiner oder nur der sichtbare Teil, und beides erst nach und nach
    const zeigen = () => {
      if (document.activeElement !== f) return;
      const v = window.visualViewport, unten = v ? v.offsetTop + v.height : innerHeight, r = f.getBoundingClientRect();
      // In einem langen Text zählt die Zeile mit der Schreibmarke, nicht das ganze Feld (lange Notiz, ganz unten angetippt)
      const w = f.isContentEditable && getSelection(), k = w && w.rangeCount && f.contains(w.focusNode) ? w.getRangeAt(0) : null;
      if (k) {
        const n = k.startContainer.nodeType === 1 ? k.startContainer.childNodes[k.startOffset] || k.startContainer : k.startContainer;
        // Leere Zeile oder leere Notiz: Dort gibt es kein Rechteck der Schreibmarke, sie steht oben im Element (nicht an seiner Unterkante)
        const l = (n.nodeType === 1 ? n : n.parentElement).getBoundingClientRect(), z = k.getClientRects()[0] || { bottom: Math.min(l.bottom, l.top + 40) };
        let b = f.parentElement; while (b && !(b.scrollHeight > b.clientHeight && /auto|scroll/.test(getComputedStyle(b).overflowY))) b = b.parentElement;
        if (b && z.bottom > unten - 20) b.scrollTop += z.bottom - unten + 60;
        return;
      }
      if (unten - r.top < Math.min(r.height, 120)) f.scrollIntoView({ block: 'center' });
    };
    for (const t of [450, 1000]) setTimeout(zeigen, t);
  });
  window.__lumenEmit = (ch, data) => (listeners[ch] || []).forEach(fn => { try { fn(data); } catch (e) {} });
})();
