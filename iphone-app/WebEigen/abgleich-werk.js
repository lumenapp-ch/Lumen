// Abgleich zwischen Geräten am iPhone: gleiche Zusammenführung wie am Mac (mac-app/lib/abgleich.js und AB in main.js).
// Swift stellt bereit: __hmac(text) → HMAC-SHA256 mit dem Tresor-Schlüssel, Base64. Verschlüsselung und Dateien macht Swift.
var AB = (function () {
  function stabil(v) {
    if (Array.isArray(v)) return '[' + v.map(stabil).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ':' + stabil(v[k]); }).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }
  var pruefwert = function (v) { return __hmac(stabil(v)).slice(0, 22); };

  function dreiWege(lokal, fern, basis, idVon, opt) {
    opt = opt || {}; basis = basis || {};
    var L = new Map(), F = new Map();
    (lokal || []).forEach(function (e) { var id = idVon(e); if (id != null && !L.has(id)) L.set(id, e); });
    (fern || []).forEach(function (e) { var id = idVon(e); if (id != null && !F.has(id)) F.set(id, e); });
    var lk = Array.from(L.keys()), fk = Array.from(F.keys());
    var reihe = opt.fernZuerst ? fk.concat(lk.filter(function (k) { return !F.has(k); })) : lk.concat(fk.filter(function (k) { return !L.has(k); }));
    var raus = [], extra = [], konflikte = 0;
    reihe.forEach(function (id) {
      var l = L.get(id), f = F.get(id);
      var hl = l === undefined ? null : pruefwert(l), hf = f === undefined ? null : pruefwert(f), hb = basis[id] || null;
      var wahl;
      if (hl === hf) wahl = l;
      else if (hl === hb) wahl = f;
      else if (hf === hb) wahl = l;
      else if (l === undefined) wahl = f;
      else if (f === undefined) wahl = l;
      else {
        konflikte++;
        var zl = opt.zeit ? +opt.zeit(l) || 0 : 0, zf = opt.zeit ? +opt.zeit(f) || 0 : 0;
        wahl = zf > zl ? f : l;
        var verlierer = wahl === l ? f : l;
        if (opt.kopie) { var k = opt.kopie(verlierer); if (k) extra.push(k); }
      }
      if (wahl !== undefined) raus.push(wahl);
    });
    var alle = raus.concat(extra), neueBasis = {};
    alle.forEach(function (e) { neueBasis[idVon(e)] = pruefwert(e); });
    return { liste: alle, basis: neueBasis, konflikte: konflikte };
  }
  function dreiWegeObjekt(lokal, fern, basis, fernZuerst) {
    var zuListe = function (o) { return Object.keys(o || {}).map(function (k) { return { k: k, v: o[k] }; }); };
    var r = dreiWege(zuListe(lokal), zuListe(fern), basis, function (e) { return e.k; }, { fernZuerst: fernZuerst });
    var obj = {}; r.liste.forEach(function (e) { obj[e.k] = e.v; });
    return { obj: obj, basis: r.basis };
  }
  var nachId = function (x) { return x && x.id; };
  // Verlauf und Mail-Konten (2.22): gleiche Form wie verlaufSauber/mailKontoSauber in lib/abgleich.js
  function verlaufSauber(liste) {
    var cut = Date.now() - 90 * 86400000;
    return (Array.isArray(liste) ? liste : []).filter(function (h) { return h && typeof h.u === 'string' && /^https?:\/\/[^\s]{1,4000}$/i.test(h.u) && +h.t > cut; })
      .map(function (h) { return { u: h.u, ti: String(h.ti || '').slice(0, 300), t: +h.t }; }).sort(function (a, b) { return a.t - b.t; }).slice(-8000);
  }
  var MAIL_HOST = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i;
  function mailKontoSauber(k) {
    if (!k || typeof k.user !== 'string' || k.user.indexOf('@') < 0 || typeof k.pass !== 'string' || !k.pass) return null;
    var host = function (h) { return typeof h === 'string' && h.length <= 253 && MAIL_HOST.test(h) ? h : ''; };
    var port = function (p, d) { p = +p; return Math.floor(p) === p && p > 0 && p < 65536 ? p : d; };
    var o = { id: /^[A-Za-z0-9_-]{1,40}$/.test(k.id) ? k.id : 'k' + k.user.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30),
      user: k.user.trim().slice(0, 200), name: String(k.name || '').slice(0, 80), imapHost: host(k.imapHost), imapPort: port(k.imapPort, 993), smtpHost: host(k.smtpHost), smtpPort: port(k.smtpPort, 587), pass: k.pass.slice(0, 1000) };
    if (typeof k.imapUser === 'string' && k.imapUser && k.imapUser !== o.user) o.imapUser = k.imapUser.slice(0, 200);
    if (typeof k.farbe === 'string' && /^[a-z]{1,20}$/.test(k.farbe)) o.farbe = k.farbe;
    if (typeof k.sym === 'string' && /^[a-z]{1,20}$/.test(k.sym)) o.sym = k.sym;
    if (typeof k.titel === 'string' && k.titel.trim()) o.titel = k.titel.slice(0, 40);
    if (Array.isArray(k.aliase) && k.aliase.length) o.aliase = k.aliase.filter(function (x) { return typeof x === 'string' && x.indexOf('@') >= 0; }).map(function (x) { return x.toLowerCase().slice(0, 200); }).slice(0, 20);
    return o;
  }
  var SAUBER = {
    verlauf: function (o) { return { liste: verlaufSauber(o && o.liste) }; },
    mail: function (o) { return { konten: ((o && o.konten) || []).map(mailKontoSauber).filter(Boolean).slice(0, 20) }; }
  };
  var ZUS = {
    notizen: function (l, f, b, fz) {
      b = b || {};
      var o = dreiWege(l.ordner, f.ordner, b.o, nachId, { fernZuerst: fz });
      var n = dreiWege(l.notizen, f.notizen, b.n, nachId, { fernZuerst: fz,
        zeit: function (x) { return x.geaendert || x.erstellt || 0; },
        kopie: function (x) { return x.geloescht ? null : Object.assign({}, x, { id: x.id + '-k' + pruefwert(x).replace(/[^a-z0-9]/gi, '').slice(0, 6).toLowerCase(), titel: ((x.titel || 'Notiz') + ' (Fassung von anderem Gerät)').slice(0, 200), pin: false }); }
      });
      return { obj: { ordner: o.liste, notizen: n.liste }, basis: { o: o.basis, n: n.basis } };
    },
    passwoerter: function (l, f, b, fz) {
      b = b || {};
      var id = function (i) { return i && typeof i.host === 'string' ? i.host.toLowerCase().replace(/^www\./, '') + '\n' + String(i.user || '') : null; };
      var it = dreiWege(l.items, f.items, b.i, id, { fernZuerst: fz, zeit: function (i) { return i.u || i.t || 0; } });
      var nv = dreiWege(l.never, f.never, b.n, function (x) { return typeof x === 'string' ? x : null; }, { fernZuerst: fz });
      return { obj: { items: it.liste, never: nv.liste }, basis: { i: it.basis, n: nv.basis } };
    },
    verlauf: function (l, f, b, fz) {
      var r = dreiWege(l.liste, f.liste, b, function (x) { return x && typeof x.u === 'string' ? x.t + '|' + x.u : null; }, { fernZuerst: fz });
      return { obj: { liste: verlaufSauber(r.liste) }, basis: r.basis };
    },
    mail: function (l, f, b, fz) {
      var r = dreiWege(l.konten, f.konten, b, function (x) { return x && typeof x.user === 'string' ? x.user.toLowerCase() : null; }, { fernZuerst: fz });
      return { obj: { konten: r.liste.map(mailKontoSauber).filter(Boolean).slice(0, 20) }, basis: r.basis };
    },
    aufgaben: function (l, f, b, fz) { var r = dreiWege(l.liste, f.liste, b, nachId, { fernZuerst: fz }); return { obj: { liste: r.liste }, basis: r.basis }; },
    kalender: function (l, f, b, fz) {
      var r = dreiWege(l.termine, f.termine, b, nachId, { fernZuerst: fz, zeit: function (x) { return x.geaendert || 0; } });
      return { obj: { termine: r.liste }, basis: r.basis };
    },
    haushalt: function (l, f, b, fz) {
      b = b || {};
      var teil = function (n) { return dreiWege(l[n], f[n], b[n], nachId, { fernZuerst: fz }); };
      var bu = teil('buchungen'), ka = teil('kategorien'), wi = teil('wiederkehrend'), zi = teil('ziele');
      var werte = function (x) { return { waehrung: x.waehrung, verbergen: x.verbergen, gesamtBudget: x.gesamtBudget, lernen: x.lernen }; };
      var ei = dreiWegeObjekt(werte(l), werte(f), b.e, fz);
      var gesehen = {};
      var buchungen = bu.liste.filter(function (x) { if (!x || !x.wdh) return true; var k = x.wdh + '|' + x.datum; if (gesehen[k]) return false; gesehen[k] = 1; return true; });
      return { obj: Object.assign({ v: 1 }, ei.obj, { kategorien: ka.liste, buchungen: buchungen, wiederkehrend: wi.liste, ziele: zi.liste }), basis: { buchungen: bu.basis, kategorien: ka.basis, wiederkehrend: wi.basis, ziele: zi.basis, e: ei.basis } };
    },
    kontakte: function (l, f, b, fz) {
      b = b || {};
      var k = dreiWege(l.kontakte, f.kontakte, b.k, nachId, { fernZuerst: fz, zeit: function (x) { return x.geaendert || x.erstellt || 0; } });
      var g = dreiWege(l.gruppen, f.gruppen, b.g, function (x) { return typeof x === 'string' ? x : null; }, { fernZuerst: fz });
      return { obj: { kontakte: k.liste, gruppen: g.liste }, basis: { k: k.basis, g: g.basis } };
    },
    lesezeichen: function (l, f, b, fz) { var r = dreiWege(l.liste, f.liste, b, function (x) { return x && x.url; }, { fernZuerst: fz }); return { obj: { liste: r.liste }, basis: r.basis }; },
    webapps: function (l, f, b, fz) { var r = dreiWege(l.liste, f.liste, b, nachId, { fernZuerst: fz }); return { obj: { liste: r.liste }, basis: r.basis }; },
    profil: function (l, f, b, fz) { return dreiWegeObjekt(l, f, b, fz); },
    darstellung: function (l, f, b, fz) { return dreiWegeObjekt(l, f, b, fz); },
    // Schutz (2.22): Logik aus mac-app/lib/schutz-abgleich.js (Web/schutz-abgleich-lib.js, var SA)
    schutz: function (l, f, b) { return SA.zusammen(pruefwert, l.s, f.s, b); },
    dateitresor: function (l, f, b, fz) {
      b = b || {};
      var k = dreiWege(l.kategorien, f.kategorien, b.k, nachId, { fernZuerst: fz });
      var d = dreiWege(l.dokumente, f.dokumente, b.d, nachId, { fernZuerst: fz, zeit: function (x) { return x.geaendert || 0; } });
      return { obj: { kategorien: k.liste, dokumente: d.liste }, basis: { k: k.basis, d: d.basis } };
    }
  };
  return {
    stabil: stabil,
    pruefwert: function (v) { return pruefwert(v); },
    gleich: function (a, b) { return stabil(a) === stabil(b); },
    zusammen: function (name, l, f, b, fz) { return ZUS[name](l || {}, f || {}, b || {}, !!fz); },
    sauber: function (name, o) { return SAUBER[name] ? SAUBER[name](o) : o; },
    // Schutz lesen: wartendes Lockern zählt als abgeglichener Stand, solange hier nichts anderes eingestellt wurde
    schutzLesen: function (einst, offen, fremd) {
      var g = SA.auszug(einst, 'iphone'), o = {};
      Object.keys(offen || {}).forEach(function (k) { if (SA.gleich(g[k], offen[k].alt)) { g[k] = offen[k].neu; o[k] = offen[k]; } });
      return { obj: { v: 1, s: Object.assign({}, fremd || {}, g) }, offen: o };
    },
    // Schutz schreiben: Strengeres sofort (patch), Lockereres wartet (offen), Mac-Felder werden nur mitgetragen (fremd)
    schutzSchreiben: function (m, einst) {
      var s = (m && m.s) || {}, eigen = {}, fremd = {};
      Object.keys(s).forEach(function (k) { if (SA.BEKANNT.iphone.indexOf(k) >= 0) eigen[k] = s[k]; else if (SA.FELDER[k]) fremd[k] = s[k]; });
      var t = SA.teilen(eigen, SA.auszug(einst, 'iphone'));
      return { patch: SA.fuerGeraet(t.sofort, 'iphone'), offen: t.offen, fremd: fremd };
    },
    schutzLockern: function (offen) {
      var w = {}; Object.keys(offen || {}).forEach(function (k) { w[k] = offen[k].neu; });
      return SA.fuerGeraet(w, 'iphone');
    },
    schutzNamen: function (offen) { return Object.keys(offen || {}).map(function (k) { return SA.NAMEN[k] || k; }); }
  };
})();
