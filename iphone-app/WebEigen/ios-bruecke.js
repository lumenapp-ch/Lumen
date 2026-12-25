// Brücke zwischen den Seiten aus der Mac-App (Tagebuch, Bibel, Notfall/Fokus) und der iPhone-App.
(() => {
  window.lumenIOS = true;
  const post = (kind, cmd, arg) => window.webkit.messageHandlers.lumenui.postMessage({ kind, cmd, arg: arg === undefined ? null : arg });
  const listeners = {};
  // Fehler der Seite ins Protokoll der App (hilft bei der Fehlersuche im Simulator)
  window.addEventListener('error', e => { try { post('log', 'fehler', String(location.pathname.split('/').pop()) + ': ' + e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno); } catch (_) {} });
  window.addEventListener('unhandledrejection', e => { try { post('log', 'fehler', String(location.pathname.split('/').pop()) + ': ' + String(e.reason && (e.reason.stack || e.reason.message) || e.reason).slice(0, 300)); } catch (_) {} });
  // Alle Bereiche wie im Mac-Vorladeskript (ui-preload.js); unbekannte Befehle beantwortet die App mit null
  const NS = ['ui', 'calendar', 'history', 'diary', 'look', 'fokus', 'tagesablauf', 'mitteilungen', 'wetter', 'mail', 'karte', 'timer', 'aufgaben', 'notizen', 'side', 'uebersetzer',
    'werkzeuge', 'nachschlagen', 'dokumente', 'programm', 'schnellsuche', 'profil', 'umzug', 'haushalt', 'rechner', 'qr', 'abgleich', 'privat', 'anlauf', 'kurs', 'saeule', 'haus', 'routinen', 'rueckmeldung', 'kontakte', 'dateitresor', 'privatWahl', 'meldung', 'ocr', 'begleiten', 'leiste', 'wochenbericht', 'zuhause'];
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
  if (/\/(abgleich|aufgaben|bibel|darstellung|dateitresor|datenschutz|dokumente|gebete|haushalt|kalender|karte|kontakte|lizenzen|mitteilungen|nachschlagen|passwoerter|patron|qr|rechner|rueckmeldung|statistik|status|tagebuch|tagesablauf|timer|uebersetzer|verlauf|warum|werkzeuge|wetter|wochenbericht|zuhause)\.html$/.test(location.pathname))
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
    gewohnheit: t => post('start', 'gewohnheit', String(t)),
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
  {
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
    // «Heute» (Säulen, 23.12.): zwei Bilder, dann «Dein Tag» als Weg von oben nach unten (start.js, pfadZeigen),
    // dazwischen der Notfall-Knopf, ganz unten als ruhige Zeile Tagebuch und Bibel.
    const heuteBauen = $ => {
      document.body.classList.add('heuteneu');
      const neu = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
      const schmal = innerWidth <= 700, liste = neu('div'); liste.id = 'hliste'; $('today').after(liste); $('links').after($('sos')); if ($('zf')) $('today').parentElement.prepend($('zf')); // Notfall gleich unter den Bildern: ohne Scrollen sichtbar
      const L = window.lumenStart;
      const zeile = (sym, titel, tun) => {
        const b = neu('button', 'hz halb'); b.type = 'button'; const i = neu('i'); i.setAttribute('aria-hidden', 'true'); i.innerHTML = window.lumenSvg(sym, 24);
        const x = neu('span'); x.append(neu('b', '', titel)); b.append(i, x); b.onclick = tun; return b;
      };
      const zeilen = () => liste.replaceChildren(zeile('tagebuch', 'Tagebuch', () => L.openDiary()), ...(window.lumenAusrichtung === 'ohne' ? [] : [zeile('bibel', 'Bibel', () => L.seite('bibel'))]));
      if (!schmal) { zeilen(); document.addEventListener('lumen-ausrichtung', zeilen); document.addEventListener('lumen-symstil', zeilen); }
      // «Dein Tag» zuerst kurz: der Punkt, der dran ist, und der Tag als Reihe von Punkten; Antippen zeigt alles mit Namen
      const pfad = $('pfad'), mehr = neu('button'); mehr.type = 'button'; mehr.id = 'pfadMehr'; pfad.after(mehr); mehr.setAttribute('aria-controls', 'pfad');
      const kurz = zu => { pfad.classList.toggle('zu', zu); mehr.textContent = T(zu ? 'Alles zeigen' : 'Weniger zeigen'); mehr.setAttribute('aria-expanded', String(!zu)); };
      kurz(true); mehr.onclick = () => kurz(!pfad.classList.contains('zu'));
      pfad.addEventListener('click', e => { if (pfad.classList.contains('zu') && !e.target.closest('.tf-dran')) { e.preventDefault(); e.stopPropagation(); kurz(false); } }, true);
      if (typeof refresh === 'function') refresh(); // start.js hat schon einmal nachgeführt, bevor es diese Seite gab
    };
    // Kurse am iPhone (25.12.): zuerst nur der heutige Tag als ein Bild. Antippen führt Schritt für Schritt hindurch, immer eine Sache pro Seite.
    const kursHeim = ($, T, liste, wegTeil) => {
      const neu = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
      const aktiv = $('aktiv'), k = document.body.classList, heim = neu('div'); heim.id = 'kheim'; aktiv.prepend(heim);
      const fr = $('fragen'); if (fr) { const d = neu('details', 'klappblock kfragen'); d.append(neu('summary', '', T('An mein Leben anpassen'))); const z = neu('section', 'block'); z.append(d); liste.append(z); d.append(fr); }
      if (wegTeil && $('beenden')) wegTeil.append($('beenden').closest('.ende'));
      const kopf = neu('div', 'skopf'), zur = neu('button', 'szur', '‹ ' + T('Kurse')), wo = neu('span', 'swo'), bal = neu('div', 'sbal'), weiter = neu('button', 'sweiter', T('Weiter'));
      zur.type = weiter.type = 'button'; kopf.append(zur, wo); $('heute').before(kopf, bal); $('heute').append(weiter);
      const box = id => { const e = $(id); return e && (e.closest('#heute > .box') || e); };
      const TEILE = [['Lesen', ['hBand', 'hAbschnitt', 'hTitel', 'hVers', 'hImp', 'hZusatz']], ['Üben', ['hSaeule', 'hVorBox', 'hAufCb', 'hApps', 'hHilfeBox']], ['Bewegung', ['hBew']], ['Am Abend', ['hTb', 'hGebet', 'hFertig', 'hGut']]];
      const elem = l => [...new Set(l.map(id => { const e = $(id); return !e ? null : id === 'hVers' ? e.closest('.vers') : id === 'hFertig' ? e.closest('.ab') : box(id); }).filter(Boolean))];
      let schritt = 0;
      const teile = () => TEILE.map(([n, l]) => [n, elem(l)]).filter(([, l]) => l.some(e => !e.classList.contains('hidden')));
      const zeige = n => {
        const t = teile(); schritt = Math.max(0, Math.min(n, t.length - 1));
        for (const [, l] of TEILE) for (const e of elem(l)) e.classList.add('sweg');
        for (const e of t[schritt][1]) e.classList.remove('sweg');
        wo.textContent = T(t[schritt][0]); bal.replaceChildren(...t.map((x, i) => neu('i', i <= schritt ? 'an' : ''))); weiter.hidden = schritt === t.length - 1; scrollTo(0, 0);
      };
      const auf = an => { k.toggle('kurstag', an); k.toggle('kursheim', !an); if (an) zeige(0); else scrollTo(0, 0); };
      zur.onclick = () => schritt ? zeige(schritt - 1) : auf(false); weiter.onclick = () => zeige(schritt + 1);
      const malen = () => {
        const da = !$('heute').classList.contains('hidden'), bild = $('hSaeule').classList.contains('hidden') ? 'url("bilder/himmel-baum-am-weg-bei-sonnenaufgang.jpg")' : $('hSBild').style.backgroundImage.replace('-klein.jpg', '.jpg');
        const fertig = !$('hGut').classList.contains('hidden'), b = neu('button', 'kheute'), x = neu('span', 'kt1', $('aTag').textContent), titel = neu('b', '', da ? $('hTitel').textContent : T('Dein Weg beginnt morgen'));
        b.type = 'button'; b.style.setProperty('background-image', bild, 'important'); b.disabled = !da; b.append(x, titel, neu('i', '', T(fertig ? 'Für heute geschafft' : 'Heute öffnen'))); if (!da) b.lastChild.remove(); b.onclick = () => auf(true);
        const name = neu('h2', 'kname', $('aLab').textContent.split(' · ')[0]), stand = neu('div', 'kbar'); const i = neu('i'); i.style.width = $('aBar').style.width; stand.append(i);
        const andere = [...document.querySelectorAll('#tabs button:not(.an):not(.neu)')].map(t => { const z = neu('button', 'kandere'), [n, ...r] = t.textContent.split(' · '); z.type = 'button'; z.append(neu('b', '', n), neu('small', '', r.join(' · '))); z.onclick = () => t.click(); return z; });
        heim.replaceChildren(neu('h1', '', T('Kurse')), name, b, stand, ...andere);
      };
      let warten = 0; const spaeter = () => { clearTimeout(warten); warten = setTimeout(() => { malen(); if (k.contains('kurstag')) { const s = schritt, y = scrollY; zeige(s); scrollTo(0, y); } }, 30); };
      new MutationObserver(spaeter).observe($('tabs'), { childList: true }); new MutationObserver(spaeter).observe($('hGut'), { attributes: true, attributeFilter: ['class'] });
      auf(false); malen();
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
        const klein = innerWidth <= 700, bew = $('hBew'), bewLab = $('hBewLab'); if (bew && bewLab && !klein) klappe(bewLab, bew, false);
        const abend = document.querySelector('#heute .box.abend'), abLab = abend && abend.querySelector(':scope > .lab'); if (abLab && !klein) klappe(abLab, abend, new Date().getHours() >= 17);
        const weg = $('weg'), wk = weg && weg.closest('.card'); if (wk) {
          const li = document.createElement('div'); li.className = 'klappliste'; wk.before(li);
          const sek = document.createElement('section'); sek.className = 'block'; li.append(sek); sek.append(wk);
          const d = einklappen('Dein Weg', [wk]); const st = $('aStand'), an = $('tagAnders') && $('tagAnders').parentElement;
          if (d) d.append(...[st, an].filter(Boolean));
          const zeile = ziel => { const z = document.createElement('section'); z.className = 'block zeile'; z.append(ziel); li.append(z); };
          if ($('spAuf')) zeile($('spAuf'));
          const ae = $('fAend'); if (ae && ae.firstChild && ae.firstChild.nodeType === 3) ae.firstChild.remove(); // «· » davor
          const neu = document.createElement('a'); neu.textContent = T('Alle Kurse'); neu.setAttribute('role', 'button');
          neu.onclick = () => { const n = document.querySelector('#tabs .neu'); if (n) { n.click(); scrollTo(0, 0); } }; zeile(neu);
          if (klein) kursHeim($, T, li, d);
        }
      }
    };
    const alles = () => ruhig();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', alles); else alles();
  }
  {
    // Eine ruhige Gestaltung für alle Seiten (24.12., ios.css): was sich nicht allein mit CSS lösen lässt
    const seite = (location.pathname.split('/').pop() || '').replace('.html', ''), T = x => window.t ? window.t(x) : x;
    const $ = id => document.getElementById(id), schmal = () => innerWidth <= 700;
    // Leere Seite: das Symbol des Werkzeugs statt einer Zeichnung
    const LEER = { passwoerter: '#list>.leer:not(.schlicht)', dateitresor: '.main .leer', wetter: '#leer' };
    const leerZeigen = () => {
      const w = LEER[seite]; if (!w) return;
      const setze = () => {
        const bild = window.lumenSvg(seite, 64).replace(/currentColor/g, '#a8781f'), mitNs = bild.includes('xmlns=') ? bild : bild.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
        document.documentElement.style.setProperty('--seitensym', 'url("data:image/svg+xml,' + encodeURIComponent(mitNs) + '")');
        const los = () => document.querySelectorAll(w).forEach(e => { if (!e.classList.contains('seitenleer')) e.classList.add('seitenleer'); });
        los(); new MutationObserver(los).observe(document.body, { childList: true, subtree: true });
      };
      if (window.lumenSvg) setze(); else { const s = document.createElement('script'); s.src = 'symbole.js'; s.onload = setze; document.head.append(s); }
    };
    // Kalender: «Neuer Termin» als Plus neben dem Monat (am iPad bleibt er in der Spalte)
    const kalender = () => { const n = $('neu'), o = $('heute'); if (!n || !o || !schmal()) return; n.setAttribute('aria-label', n.textContent.trim()); o.after(n); };
    // Gebete: zuerst die Liste, dann das Gebet für sich, mit einem Weg zurück
    const gebete = () => {
      const l = $('liste'), g = $('seiteGebete'); if (!l || !g || !schmal()) return;
      const k = document.body.classList, b = document.createElement('button'); let y = 0;
      b.type = 'button'; b.className = 'gebetzurueck'; b.textContent = '‹ ' + T('Alle Gebete');
      const zeige = auf => { if (auf) y = scrollY; k.toggle('gebetoffen', auf); k.toggle('gebetliste', !auf); scrollTo(0, auf ? 0 : y); };
      b.onclick = () => zeige(false); g.prepend(b); zeige(false);
      l.addEventListener('click', e => { if (e.target.closest('button[data-id]')) zeige(true); });
      for (const id of ['gVor', 'gNach']) $(id).addEventListener('click', () => scrollTo(0, 0));
    };
    const neuEl = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (tag === 'button') e.type = 'button'; if (text != null) e.textContent = text; return e; };
    // Wecker (25.12.): eine grosse Zeit mit «Starten», darunter drei Vorschläge; alles Weitere hinter «Anpassen»
    const timer = () => {
      const e = document.querySelector('.eigen'), n = $('neu'); if (!e || !n || !schmal() || typeof VORL === 'undefined') return;
      const lab = n.querySelector('.lab'), min = $('eA'), los = $('eGo'), alt = $('vorl'); if (lab) lab.remove(); alt.remove(); n.classList.add('weckerruhig');
      const titel = neuEl('div', 'wtitel'), info = neuEl('div', 'winfo'), z = neuEl('div', 'wzahl'), weniger = neuEl('button', '', '−'), mehr = neuEl('button', '', '+');
      weniger.setAttribute('aria-label', T('Weniger Minuten')); mehr.setAttribute('aria-label', T('Mehr Minuten')); min.setAttribute('aria-label', T('Minuten')); min.inputMode = 'numeric';
      const feld = min.closest('label'); z.append(weniger, min, mehr); if (feld) feld.remove();
      const zeige = () => { titel.textContent = $('eT').value.trim() || T('Eigener Wecker'); const r = +$('eR').value || 1, p = +$('eP').value || 0; info.textContent = r > 1 ? (p ? T('Minuten, {0} Runden mit {1} Minuten Pause').replace('{0}', r).replace('{1}', p) : T('Minuten, {0} Runden').replace('{0}', r)) : T('Minuten'); };
      const setze = v => { min.value = Math.min(600, Math.max(1, v)); min.dispatchEvent(new Event('input')); };
      weniger.onclick = () => { const v = +min.value || 0; setze(v > 5 ? Math.ceil(v / 5) * 5 - 5 : v - 1); }; mehr.onclick = () => { const v = +min.value || 0; setze(v < 5 ? v + 1 : Math.floor(v / 5) * 5 + 5); };
      for (const i of ['eT', 'eP', 'eR']) $(i).addEventListener('input', () => { zeige(); wahl(null); });
      const chips = neuEl('div', 'wchips'); let alle = false;
      const wahl = b => { for (const x of chips.children) x.classList.toggle('an', x === b); };
      const nimm = (v, b) => { $('eT').value = T(v.titel); $('eP').value = v.pause || 0; $('eR').value = v.runden || 1; setze(v.arbeit); zeige(); wahl(b); };
      const malen = () => {
        const ar = window.lumenAusrichtung || 'katholisch'; chips.textContent = '';
        const l = VORL.filter(v => v.titel !== 'Rosenkranz' || ar === 'katholisch').map(v => v.titel === 'Gebet' && ar === 'ohne' ? { ...v, titel: 'Stille' } : v);
        const zuerst = [l[0], l.find(v => /^(Gebet|Stille)$/.test(v.titel)), l.find(v => v.titel === 'Pause')], rest = l.filter(v => !zuerst.includes(v));
        for (const v of alle ? [...zuerst, ...rest] : zuerst) { const b = neuEl('button', '', T(v.titel)); b.onclick = () => nimm(v, b); chips.append(b); }
        if (!alle) { const m = neuEl('button', 'wmehr', '···'); m.setAttribute('aria-label', T('Weitere Vorschläge')); m.onclick = () => { alle = true; const t = $('eT').value; malen(); for (const x of chips.children) x.classList.toggle('an', x.textContent === t); }; chips.append(m); }
      };
      malen(); nimm(VORL[0], chips.children[0]); document.addEventListener('lumen-ausrichtung', malen);
      const d = neuEl('details', 'eigenauf'); d.append(neuEl('summary', '', T('Anpassen')), e, n.querySelector('.chk'), $('zuFokus'), $('timerTon'));
      const satz = document.querySelector('.wrap > p.small'); if (satz) d.append(satz);
      n.prepend(titel, z, info, los, $('eHinweis'), chips, d);
    };
    // Volle Seiten in Reiter teilen (25.12.): immer nur ein Teil auf einmal. teile = [[Name, Auswahl oder Elemente], …]
    const reiter = (vor, teile) => {
      if (!vor || !schmal()) return;
      const el = x => typeof x === 'string' ? [...document.querySelectorAll(x)] : [x].flat().filter(Boolean);
      teile = teile.filter(([, x]) => el(x).some(e => e.getClientRects().length)); if (teile.length < 2) return;
      const n = document.createElement('div'); n.className = 'rt'; n.setAttribute('role', 'tablist');
      const zeige = i => { teile.forEach(([, x], j) => { if (j !== i) el(x).forEach(e => e.classList.add('rtweg')); }); el(teile[i][1]).forEach(e => e.classList.remove('rtweg')); [...n.children].forEach((b, j) => b.setAttribute('aria-selected', String(j === i))); };
      teile.forEach(([t], i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = T(t); b.onclick = () => { zeige(i); scrollTo(0, 0); dispatchEvent(new Event('resize')); }; n.append(b); });
      vor.before(n); zeige(0); return zeige;
    };
    const bis = (von, ende) => { const l = []; for (let e = von; e && e !== ende; e = e.nextElementSibling) l.push(e); return l; };
    // Erst wenn die Seite ihren Inhalt gezeichnet hat
    const sobald = (sel, tun) => { const p = () => { if (!document.querySelector(sel)) return false; tun(); return true; }; if (!p()) { const o = new MutationObserver(() => { if (p()) o.disconnect(); }); o.observe(document.body, { childList: true, subtree: true }); } };
    const mehrKnopf = (liste, n, text) => { // nur die ersten n Einträge, der Rest auf Wunsch
      const b = document.createElement('button'); b.type = 'button'; b.className = 'mehrzeigen'; b.textContent = T(text); liste.after(b); liste.classList.add('kurzliste'); liste.style.setProperty('--n', n);
      const pr = () => { const k = [...liste.children]; k.forEach((e, i) => e.classList.toggle('rtweg', liste.classList.contains('kurzliste') && i >= n)); b.hidden = !liste.classList.contains('kurzliste') || k.length <= n; };
      b.onclick = () => { liste.classList.remove('kurzliste'); pr(); }; new MutationObserver(pr).observe(liste, { childList: true }); pr();
    };
    const SEITEN = {
      heute: () => sobald('#lesungen .les', () => setTimeout(() => { const l = [...document.querySelectorAll('#lesungen .les')]; reiter($('hText'), [['Heute', $('hText')], ...l.map(e => [({ ps: 'Psalm', ev: 'Evangelium' })[['ps', 'ev'].find(x => e.classList.contains(x))] || (e.classList.contains('l2') ? '2. Lesung' : 'Lesung'), e])]); document.body.classList.add('tagruhig'); }, 250)),
      haushalt: () => {
        const c = document.querySelectorAll('.grid .c'), g = c[0] && c[0].parentElement; if (c.length < 4) return;
        const z = reiter(document.querySelector('.kpi'), [['Übersicht', [document.querySelector('.kpi'), $('tipps'), c[1]]], ['Buchungen', c[0]], ['Planen', [...c].slice(2).concat(document.querySelector('.werk'), $('sicherhinweis'))]]);
        if (z) { const b = document.createElement('button'); b.type = 'button'; b.className = 'sweiter'; b.textContent = T('Buchung eintragen'); b.onclick = () => z(1); $('tipps').after(b); b.classList.add('nurueb'); }
      },
      timer: () => { const n = $('neu'), w = $('wecker'), k = w && w.closest('.card'); if (n && k && k !== n) { reiter(n, [['Auf Zeit', n], ['Feste Uhrzeit', k]]); const l = $('lauf'), p = () => document.body.classList.toggle('weckerlaeuft', !l.classList.contains('hidden')); if (l) { new MutationObserver(p).observe(l, { attributes: true }); p(); } } },
      statistik: () => { const a = $('traegt'), b = [...document.querySelectorAll('section.b')]; if (a) reiter(a, [['Säulen', a], ['Reine Tage', b.filter(e => e !== a && e.classList.contains('nur-kampf'))], ['Alltag', b.filter(e => e !== a && !e.classList.contains('nur-kampf'))]]); },
      tagesablauf: () => { const e = $('eigene'), w = document.querySelector('.wrap'), h = [...w.querySelectorAll(':scope > h2')].find(x => x !== e && x.compareDocumentPosition(e) & 2), l = w.querySelector('.lead'), st = [...w.querySelectorAll(':scope > .still')]; if (e && h && l) reiter(l, [['Tag', bis(l, e)], ['Fokuszeit', bis(e, h)], ['Aussehen', bis(h, null)]]); void st; },
      anlaufstellen: () => {
        const k = document.body.classList, c = $('chips'); if (!c || !schmal()) return;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'szur'; b.textContent = '‹ ' + T('Alle Themen'); $('held').before(b);
        const zeige = an => { k.toggle('hilfethema', an); k.toggle('hilfeheim', !an); scrollTo(0, 0); }; zeige(false);
        b.onclick = () => zeige(false); c.addEventListener('click', e => { if (e.target.closest('.thema')) setTimeout(() => zeige(true), 0); });
      },
      beichte: () => {
        const l = $('liste'); if (!l || !schmal()) return; document.body.classList.add('beichteruhig');
        l.addEventListener('click', e => { const o = e.target.closest('.k'); if (o && !e.target.closest('button,a')) o.classList.toggle('offen'); });
        const b = document.createElement('button'); b.type = 'button'; b.className = 'mehrzeigen'; b.textContent = T('Alle Orte ansehen'); b.onclick = () => document.body.classList.add('alleorte');
        // Vor der Suche hilft die Vorbereitung nach der überlieferten Ordnung (fünf Stücke der Beichte), danach stehen zuerst die drei nächsten Orte
        const v = neuEl('div', 'bvor'), teile = [];
        const klapp = (titel, inhalt) => { const d = neuEl('details'); d.append(neuEl('summary', '', T(titel)), inhalt); d.addEventListener('toggle', () => { if (d.open) teile.forEach(x => { if (x !== d) x.open = false; }); }); teile.push(d); v.append(d); };
        const punkte = p => { const ol = neuEl('ol'); for (const [h, t] of p) { const li = neuEl('li'); li.append(neuEl('b', '', T(h)), neuEl('span', '', T(t))); ol.append(li); } return ol; };
        klapp('So bereitest du dich vor', punkte([
          ['Gewissenserforschung', 'Bitte den Heiligen Geist um Licht. Geh die Zehn Gebote und die Gebote der Kirche durch: Was war seit deiner letzten Beichte?'],
          ['Reue', 'Bereue, dass du Gott beleidigt hast. Reue ist eine Sache des Willens, nicht des Gefühls.'],
          ['Guter Vorsatz', 'Nimm dir fest vor, die Sünde zu lassen und die nächste Gelegenheit dazu zu meiden.'],
          ['Bekenntnis', 'Bekenne dem Priester alle schweren Sünden, nach Art und Zahl. Auch lässliche Sünden zu beichten ist gut.'],
          ['Genugtuung', 'Verrichte die Busse, die der Priester dir aufgibt, möglichst bald und danke Gott.']]));
        const gz = neuEl('button', 'bgzeile', T('Gewissenserforschung')); v.append(gz);
        const gew = neuEl('div', 'bgew'), an = new Set(), huelle = document.querySelector('.wrap.nur-glaube'); huelle.after(gew);
        const gzu = () => { an.clear(); gew.replaceChildren(); document.body.classList.remove('gewissen'); scrollTo(0, 0); };
        const gschritt = i => {
          const G = window.LUMEN_GEWISSEN, n = G.length, kopf = neuEl('div', 'skopf'), zur = neuEl('button', 'szur', '‹ ' + T(i < 0 ? 'Beichte' : 'Zurück')), bal = neuEl('div', 'sbal'), los = neuEl('button', 'sweiter');
          zur.onclick = () => i >= 0 ? gschritt(i - 1) : gzu(); kopf.append(zur, neuEl('span', 'swo', i >= 0 && i < n ? `${i + 1} / ${n}` : '')); bal.append(...G.map((_, j) => neuEl('i', j <= i ? 'an' : '')));
          const frage = (t, k, um) => { const b = neuEl('button', 'bfrage', T(t)); b.setAttribute('aria-pressed', String(an.has(k))); b.onclick = () => { an.has(k) ? an.delete(k) : an.add(k); um ? um() : b.setAttribute('aria-pressed', String(an.has(k))); }; return b; };
          const teil = [];
          if (i < 0) teil.push(neuEl('h2', '', T('Gewissenserforschung')), neuEl('p', 'bgsatz', T('Werde still und bitte den Heiligen Geist um Licht. Dann gehst du die Gebote durch, eines nach dem anderen.')), neuEl('p', 'bgsatz', T('Schreib auf einen Zettel, was du beichten möchtest. Du kannst es auch hier antippen: Lumen speichert nichts davon, und beim Schliessen ist alles weg.')));
          else if (i < n) { const l = neuEl('div', 'bfragen'); G[i][2].forEach((t, j) => l.append(frage(t, i + '.' + j))); teil.push(neuEl('h2', '', T(G[i][0])), neuEl('p', 'bgsatz', T(G[i][1])), l, neuEl('p', 'bgzettel', T('Du musst nichts antippen. Ein Zettel genügt.'))); }
          else { teil.push(neuEl('h2', '', T('Für deine Beichte')));
            if (!an.size) teil.push(neuEl('p', 'bgsatz', T('Nimm deinen Zettel mit in den Beichtstuhl und vernichte ihn danach. Bei schweren Sünden nenne auch, wie oft es ungefähr war.')));
            else { const l = neuEl('div', 'bfragen'); G.forEach((g, a) => g[2].forEach((t, j) => { if (an.has(a + '.' + j)) l.append(frage(t, a + '.' + j, () => gschritt(n))); })); teil.push(neuEl('p', 'bgsatz', T('Bei schweren Sünden nenne auch, wie oft es ungefähr war. Bereue sie jetzt vor Gott und nimm dir vor, sie zu lassen.')), l, neuEl('p', 'bgzettel', T('Schreib es dir auf einen Zettel, dann bleibt das Handy draussen. Vernichte ihn nach der Beichte.'))); } }
          los.textContent = T(i < 0 ? 'Beginnen' : i < n ? 'Weiter' : an.size ? 'Schliessen und alles vergessen' : 'Schliessen'); los.onclick = () => i < n ? gschritt(i + 1) : gzu();
          gew.replaceChildren(kopf, bal, ...teil, los); document.body.classList.add('gewissen'); scrollTo(0, 0);
        };
        gz.onclick = () => { if (window.LUMEN_GEWISSEN) return gschritt(-1); const s = document.createElement('script'); s.src = 'gewissen.js'; s.onload = () => gschritt(-1); document.head.append(s); };
        klapp('Im Beichtstuhl', punkte([
          ['Beginn', 'Knie dich hin, mach das Kreuzzeichen und sag: «Segne mich, Vater, denn ich habe gesündigt. Meine letzte Beichte war vor …»'],
          ['Bekenntnis', 'Sag deine Sünden klar und einfach, ohne Entschuldigung. Weisst du nicht weiter, bitte den Priester um Hilfe.'],
          ['Schluss', '«Diese und alle Sünden meines Lebens tun mir von Herzen leid.»'],
          ['Rat und Busse', 'Hör zu, was der Priester dir rät und welche Busse er dir aufgibt.'],
          ['Lossprechung', 'Während er dich losspricht, bete still das Gebet der Reue.']]));
        const ps = neuEl('div', 'bgebet'); ps.translate = false; ps.append(neuEl('p', '', '«Erbarme dich meiner, o Gott! nach deiner großen Barmherzigkeit und nach der Menge deiner Erbarmungen tilge meine Missetat. Gänzlich wasche mich von meiner Verschuldung und von meiner Sünde mache mich rein! Denn ich erkenne meine Missetat und meine Sünde steht mir allezeit vor Augen.»'), neuEl('span', '', 'Ps 50,3–5 (Allioli)'));
        klapp('Gebet der Reue', ps); teile[0].open = !!l.querySelector('.wo');
        const teil = document.querySelector('.teil'), w = neuEl('button', 'szur bweitere', T('Weitere Orte und Karte')); w.onclick = () => document.body.classList.add('alleorte');
        teil.before(v, b); teil.after(w);
        let mitOrt = !l.querySelector('.wo'); new MutationObserver(() => { const da = !l.querySelector('.wo'); if (da !== mitOrt) { mitOrt = da; teile.forEach((x, i) => { x.open = !da && !i; }); document.body.classList.remove('alleorte'); if (da) teil.after(w, v); else teil.before(v, b); } }).observe(l, { childList: true }); if (mitOrt) w.after(v);
      },
      patron: () => { const g = $('grid'); if (g && schmal()) mehrKnopf(g, 7, 'Alle anzeigen'); },
      darstellung: () => { // jede Einstellung eine Zeile; geöffnet steht die Vorschau wie immer daneben
        if (!schmal()) return;
        for (const g of document.querySelectorAll('.grp')) { const c = [...g.querySelectorAll(':scope > .card')].filter(x => x.querySelector('h2') && !x.querySelector('#illu')); if (c.length < 3) continue;
          for (const x of c) { const h = x.querySelector('h2'), z = document.createElement('button'); z.type = 'button'; z.className = 'dzeile'; z.textContent = h.textContent; z.setAttribute('aria-expanded', 'false'); x.classList.add('dzu'); x.prepend(z);
            z.onclick = () => { const zu = x.classList.toggle('dzu'); z.setAttribute('aria-expanded', String(!zu)); if (!zu) for (const y of c) if (y !== x && !y.classList.contains('dzu')) { y.classList.add('dzu'); y.firstChild.setAttribute('aria-expanded', 'false'); } dispatchEvent(new Event('resize')); }; } }
      },
      routinen: () => sobald('.gruende', () => { const u = document.querySelector('.gruende'), h = u.previousElementSibling; if (!h || !schmal()) return; const d = document.createElement('details'), s = document.createElement('summary'); d.className = 'eigenauf'; s.textContent = h.textContent; h.replaceWith(d); d.append(s, u); }),
      tagebuch: () => {
        const w = document.querySelector('.card.word'), li = document.querySelector('.klappliste'), main = document.querySelector('main'); if (!w || !li || !schmal()) return;
        const d = document.createElement('details'), s = document.createElement('summary'), z = document.createElement('section'); d.className = 'klappblock'; z.className = 'block'; s.textContent = T('Wort für heute'); d.append(s, w); z.append(d); li.prepend(z);
        // Eine Frage nach der anderen (25.12.): Der Abschnitt, der jetzt dran ist, führt Schritt für Schritt; einzeln bleibt alles in der Liste darunter
        const auf = [...main.querySelectorAll(':scope > section.klappbar')].find(x => x.querySelector('#routinePct,#taskPct,#pureYes'));
        const jetzt = !auf ? 'abend' : auf.querySelector('#routinePct') ? 'morgen' : auf.querySelector('#taskPct') ? 'tag' : 'abend';
        if (auf) { auf.classList.add('klappzu'); auf.querySelector('.klappkopf').setAttribute('aria-expanded', 'false'); li.prepend(auf); }
        const karte = id => { const e = $(id); return e && e.closest('.card'); };
        const TEILE = {
          morgen: [['Impuls', () => $('impuls')], ['Dein Weg', () => $('weg')], ['Gewohnheiten', () => karte('routine')], ['Leitsatz', () => karte('leitsatz')]],
          tag: [['Verantwortung', () => $('tasks'), 'Was ist heute wichtig?'], ['Gebet', () => karte('ave'), 'Zeit für ein Gebet']],
          abend: [['Was dich trug', () => $('tragCard')], ['Rückblick', () => karte('gewH')], ['Woche', () => $('woche')], ['Dank', () => karte('dank0')], ['Gefühle', () => karte('gefuehle')], ['Dein Tag', () => karte('pureYes')]]
        }[jetzt];
        const TITEL = { morgen: 'Gut in den Tag', tag: 'Halt kurz inne', abend: 'Schau auf deinen Tag zurück' }[jetzt];
        const st = neuEl('div', 'card tbstart'), t = neuEl('h2', '', T(TITEL)), u = neuEl('p'), go = neuEl('button', 'sweiter', T('Beginnen')); st.append(t, u, go); document.querySelector('.hero').after(st);
        const kopf = neuEl('div', 'tbkopf'), zeile = neuEl('div', 'skopf'), zur = neuEl('button', 'szur', '‹ ' + T('Tagebuch')), wo = neuEl('span', 'swo'), bal = neuEl('div', 'sbal'), frage = neuEl('h2', 'tbfrage'), fuss = neuEl('button', 'sweiter tbkopf'); zeile.append(zur, wo); kopf.append(zeile, bal, frage); main.prepend(kopf); main.append(fuss);
        const weg = () => main.querySelectorAll('.tbpfad,.tbda').forEach(e => e.classList.remove('tbpfad', 'tbda'));
        const hin = e => { weg(); if (!e) return false; e.classList.add('tbda'); for (let p = e.parentElement; p && p !== main; p = p.parentElement) p.classList.add('tbpfad'); return e.getClientRects().length > 0; };
        const da = () => { const an = document.body.classList.contains('tbweg'); document.body.classList.add('tbweg'); const l = TEILE.filter(([, f]) => hin(f())); weg(); document.body.classList.toggle('tbweg', an); return l; };
        const wieViel = () => { u.textContent = T('{0} kurze Schritte, einer nach dem anderen.').replace('{0}', da().length); };
        const ende = () => { weg(); document.body.classList.remove('tbweg'); scrollTo(0, 0); };
        let liste = [];
        const zeige = i => { document.body.classList.add('tbweg'); hin(liste[i][1]()); wo.textContent = T(liste[i][0]); frage.textContent = liste[i][2] ? T(liste[i][2]) : ''; bal.replaceChildren(...liste.map((_, j) => neuEl('i', j <= i ? 'an' : ''))); fuss.textContent = T(i < liste.length - 1 ? 'Weiter' : 'Fertig'); scrollTo(0, 0);
          zur.onclick = () => i ? zeige(i - 1) : ende(); fuss.onclick = () => { if (i < liste.length - 1) return zeige(i + 1); ende(); t.textContent = T('Für jetzt geschafft'); u.textContent = T('Du kannst jederzeit etwas ergänzen.'); go.textContent = T('Nochmals ansehen'); }; };
        go.onclick = () => { liste = da(); if (liste.length) zeige(0); }; setTimeout(wieViel, 400);
      }
    };
    const los = () => { leerZeigen(); if (seite === 'timer') timer(); if (seite === 'kalender') kalender(); if (seite === 'gebete') gebete(); if (SEITEN[seite]) setTimeout(SEITEN[seite], 0); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los); else los();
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
