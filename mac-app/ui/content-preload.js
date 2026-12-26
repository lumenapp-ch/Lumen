var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};

// ../chrome-erweiterung/src/content.css
var require_content = __commonJS({
  "../chrome-erweiterung/src/content.css"(exports, module2) {
    module2.exports = 'html:not([data-kf-off]) img:not([data-kf="ok"]),\nhtml:not([data-kf-off]) input[type="image"]:not([data-kf="ok"]),\nhtml:not([data-kf-off]) svg image:not([data-kf="ok"]),\nhtml:not([data-kf-off]) canvas[data-kf]:not([data-kf="ok"]),\nhtml:not([data-kf-off]) object[data-kf]:not([data-kf="ok"]),\nhtml:not([data-kf-off]) embed[data-kf]:not([data-kf="ok"]),\nhtml:not([data-kf-novideo]) video:not([data-kf="ok"]) {\n  filter: blur(28px) !important;\n  clip-path: inset(0) !important;\n}\nhtml:not([data-kf-off]) img[data-kf="bad"],\nhtml:not([data-kf-off]) input[type="image"][data-kf="bad"],\nhtml:not([data-kf-off]) svg image[data-kf="bad"],\nhtml:not([data-kf-off]) canvas[data-kf="bad"],\nhtml:not([data-kf-off]) object[data-kf="bad"],\nhtml:not([data-kf-off]) embed[data-kf="bad"],\nhtml:not([data-kf-novideo]) video[data-kf="bad"] {\n  filter: blur(48px) grayscale(1) brightness(0.55) !important;\n  clip-path: inset(0) !important;\n}\n/* Beitr\xE4ge, die die Seite selbst als \xABnur f\xFCr Erwachsene\xBB markiert (Reddit u. \xE4.) */\nhtml:not([data-kf-off]) shreddit-post[nsfw],\nhtml:not([data-kf-off]) shreddit-post[over-18],\nhtml:not([data-kf-off]) [data-nsfw="true"],\nhtml:not([data-kf-off]) [data-over18="true"] {\n  display: none !important;\n}\nhtml:not([data-kf-off]) [data-kf-text="bad"] {\n  filter: blur(7px) grayscale(1) !important;\n  opacity: 0.35 !important;\n  pointer-events: none !important;\n  user-select: none !important;\n}\nhtml:not([data-kf-off]) [data-kf-bg="wait"],\nhtml:not([data-kf-off]) [data-kf-bg="bad"] {\n  background-image: none !important;\n  border-image-source: none !important;\n  -webkit-mask-image: none !important;\n  mask-image: none !important;\n  list-style-image: none !important;\n}\nhtml:not([data-kf-off]) [data-kf-bg="wait"]::before,\nhtml:not([data-kf-off]) [data-kf-bg="wait"]::after,\nhtml:not([data-kf-off]) [data-kf-bg="bad"]::before,\nhtml:not([data-kf-off]) [data-kf-bg="bad"]::after {\n  background-image: none !important;\n  content: none !important;\n}\n';
  }
});

// lib/bot-pruefung.js
var require_bot_pruefung = __commonJS({
  "lib/bot-pruefung.js"(exports, module2) {
    var RAHMEN = /^https:\/\/(challenges\.cloudflare\.com|([a-z0-9-]+\.)*hcaptcha\.com|www\.recaptcha\.net|www\.google\.com\/recaptcha|geo\.captcha-delivery\.com|([a-z0-9-]+\.)*arkoselabs\.com|([a-z0-9-]+\.)*funcaptcha\.com)(\/|$)/i;
    function pruefRahmen(url, ursprung) {
      url = String(url || "");
      return RAHMEN.test(/^(about|blob):/i.test(url) ? String(ursprung || "") + "/" : url);
    }
    function istPruefseite(status, kopf) {
      if (!(status === 403 || status === 503 || status === 429) || !kopf) return false;
      const k = Object.keys(kopf).find((x) => x.toLowerCase() === "cf-mitigated");
      return !!k && [].concat(kopf[k]).some((v) => String(v).trim().toLowerCase() === "challenge");
    }
    var PRUEFSEITE_CSS = `img,picture,video,canvas,object,embed,svg image,input[type="image"]{opacity:0!important;filter:blur(40px)!important}
*,*::before,*::after,*::marker{background-image:none!important;border-image-source:none!important;-webkit-mask-image:none!important;mask-image:none!important;list-style-image:none!important}
*{content:normal!important}
*::before,*::after,*::marker{filter:blur(40px)!important}`;
    module2.exports = { pruefRahmen, istPruefseite, PRUEFSEITE_CSS };
  }
});

// lib/eigene-seite.js
var require_eigene_seite = __commonJS({
  "lib/eigene-seite.js"(exports, module2) {
    var HOST = "lumenapp-ch.github.io";
    var PFAD = /^\/lumen(\/|$)/i;
    function eigeneSeite(url) {
      let u;
      try {
        u = new URL(String(url || ""));
      } catch {
        return false;
      }
      return u.protocol === "https:" && u.hostname.toLowerCase() === HOST && !u.port && !u.username && !u.password && PFAD.test(u.pathname);
    }
    module2.exports = { eigeneSeite, HOST };
  }
});

// ../chrome-erweiterung/src/schatten.js
var require_schatten = __commonJS({
  "../chrome-erweiterung/src/schatten.js"(exports, module2) {
    module2.exports = function lumenSchatten(CSS) {
      if (window.__lumenSchatten) return;
      window.__lumenSchatten = true;
      let blatt = null;
      try {
        blatt = new CSSStyleSheet();
        blatt.replaceSync(CSS);
      } catch (e) {
        blatt = null;
      }
      const P = typeof ShadowRoot !== "undefined" && ShadowRoot.prototype;
      const d = P && Object.getOwnPropertyDescriptor(P, "adoptedStyleSheets");
      if (blatt && d && d.set && d.get) {
        Object.defineProperty(P, "adoptedStyleSheets", {
          configurable: true,
          enumerable: d.enumerable,
          get() {
            return d.get.call(this);
          },
          set(v) {
            const a = Array.from(v || []);
            if (!a.includes(blatt)) a.push(blatt);
            d.set.call(this, a);
          }
        });
      }
      const orig = Element.prototype.attachShadow;
      if (!orig) return;
      Object.defineProperty(Element.prototype, "attachShadow", {
        configurable: true,
        writable: true,
        value: function attachShadow(init) {
          const zu = init && init.mode === "closed" && /https:\/\/(challenges\.cloudflare\.com|js\.hcaptcha\.com)\//.test(String(new Error().stack));
          const r = orig.call(this, zu ? init : Object.assign({}, init, { mode: "open" }));
          if (blatt && d && d.set) {
            try {
              d.set.call(r, [blatt]);
            } catch (e) {
            }
          }
          return r;
        }
      });
    };
  }
});

// lib/wischen.js
var require_wischen = __commonJS({
  "lib/wischen.js"(exports, module2) {
    function lumenWischen(ipc) {
      if (window.top !== window) return;
      const SCHWELLE = 150;
      let aktiv = false, gesperrt = false, entschieden = false, ausgeloest = false, dx = 0, dy = 0, kann = null, timer = 0, host = null, kreis = null;
      const kannSeitlich = (el, richtung) => {
        for (let e = el && el.nodeType === 1 ? el : el && el.parentElement; e; e = e.parentElement) {
          if (e.scrollWidth > e.clientWidth + 1) {
            const ox = getComputedStyle(e).overflowX;
            if (ox === "auto" || ox === "scroll" || e === document.scrollingElement) {
              const l = Math.abs(e.scrollLeft);
              if (richtung < 0 ? l > 0 : l + e.clientWidth < e.scrollWidth - 1) return true;
            }
          }
        }
        const s = document.scrollingElement;
        return !!s && s.scrollWidth > s.clientWidth + 1 && (richtung < 0 ? window.scrollX > 0 : window.scrollX + window.innerWidth < s.scrollWidth - 1);
      };
      const pfeil = () => {
        if (host && host.isConnected) return;
        host = document.createElement("div");
        host.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483647";
        const sh = host.attachShadow({ mode: "closed" });
        sh.innerHTML = '<style>div{position:fixed;top:50%;width:46px;height:46px;margin-top:-23px;border-radius:50%;background:rgba(255,253,249,.96);box-shadow:0 4px 16px rgba(80,60,30,.22);display:grid;place-items:center;opacity:0;transition:background .15s}div.voll{background:#a8781f}div.voll svg{stroke:#fff}svg{width:22px;height:22px;fill:none;stroke:#7a5a2e;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}</style><div><svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></div>';
        kreis = sh.querySelector("div");
        (document.documentElement || document.body).appendChild(host);
      };
      const zeigen = (p, richtung, voll) => {
        if (!document.documentElement) return;
        pfeil();
        const links = richtung < 0, weg = -50 + 70 * Math.min(1, p);
        kreis.style.left = links ? weg + "px" : "";
        kreis.style.right = links ? "" : weg + "px";
        kreis.style.transform = links ? "" : "scaleX(-1)";
        kreis.style.opacity = String(Math.min(1, p * 1.4));
        kreis.classList.toggle("voll", !!voll);
      };
      const verstecken = () => {
        if (kreis) {
          kreis.style.transition = "opacity .25s, background .15s";
          kreis.style.opacity = "0";
          setTimeout(() => {
            if (!aktiv && host) {
              host.remove();
              host = null;
              kreis = null;
            }
          }, 300);
        }
      };
      const ende = () => {
        aktiv = false;
        verstecken();
      };
      window.addEventListener("wheel", (ev) => {
        if (ev.ctrlKey || ev.deltaMode !== 0) return;
        clearTimeout(timer);
        timer = setTimeout(ende, 200);
        if (!aktiv) {
          aktiv = true;
          gesperrt = false;
          entschieden = false;
          ausgeloest = false;
          dx = 0;
          dy = 0;
          kann = null;
        }
        if (gesperrt || ausgeloest) return;
        if (ev.defaultPrevented) {
          gesperrt = true;
          return;
        }
        dx += ev.deltaX;
        dy += Math.abs(ev.deltaY);
        if (!entschieden) {
          if (Math.abs(dx) + dy < 14) return;
          entschieden = true;
          if (Math.abs(dx) < dy * 2 || kannSeitlich(ev.target, dx)) {
            gesperrt = true;
            return;
          }
          try {
            kann = ipc.sendSync("geste", { frage: 1 });
          } catch {
            kann = null;
          }
          if (!kann || !kann.an) {
            gesperrt = true;
            return;
          }
        }
        const richtung = dx < 0 ? -1 : 1;
        if (!(richtung < 0 ? kann.zurueck : kann.vor)) {
          if (kreis) kreis.style.opacity = "0";
          return;
        }
        const p = Math.abs(dx) / SCHWELLE;
        zeigen(p, richtung, p >= 1);
        if (p >= 1) {
          ausgeloest = true;
          ipc.send("geste", richtung < 0 ? "zurueck" : "vor");
        }
      }, { passive: true });
      let zt = 0, letzte = 1;
      const vv = window.visualViewport;
      if (vv) vv.addEventListener("resize", () => {
        if (zt) return;
        zt = setTimeout(() => {
          zt = 0;
          if (Math.abs(vv.scale - letzte) < 0.01) return;
          letzte = vv.scale;
          ipc.send("geste-zoom", vv.scale);
        }, 80);
      });
    }
    if (typeof module2 !== "undefined" && module2.exports) module2.exports = lumenWischen;
  }
});

// build/seitenrechte-src.js
var require_seitenrechte_src = __commonJS({
  "build/seitenrechte-src.js"(exports, module2) {
    module2.exports = function seitenrechte(ipcRenderer2) {
      if (!/^https:$/.test(location.protocol)) return;
      let st;
      try {
        st = ipcRenderer2.sendSync("seitenRechtStand");
      } catch {
        return;
      }
      if (!st || !Object.values(st).includes("prompt")) return;
      try {
        require("electron").contextBridge.executeInMainWorld({ args: [st], func: function(st2) {
          const offen = new Set(Object.keys(st2).filter((k) => st2[k] === "prompt"));
          const name = (n) => n === "push" ? "notifications" : n;
          try {
            const d = Object.getOwnPropertyDescriptor(Notification, "permission");
            if (d && d.get) {
              const lesen = d.get;
              Object.defineProperty(Notification, "permission", {
                configurable: true,
                enumerable: d.enumerable,
                get: { permission() {
                  const r = lesen.call(this);
                  return r === "denied" && offen.has("notifications") ? "default" : r;
                } }.permission
              });
            }
            const frage = Notification.requestPermission;
            Notification.requestPermission = { requestPermission(cb) {
              return frage.call(Notification).then((r) => {
                offen.delete("notifications");
                if (typeof cb === "function") cb(r);
                return r;
              });
            } }.requestPermission;
          } catch (e) {
          }
          try {
            const q = Permissions.prototype.query;
            Permissions.prototype.query = { query(desc) {
              return q.call(this, desc).then((status) => {
                const k = name(desc && desc.name);
                if (status && status.state === "denied" && offen.has(k)) {
                  try {
                    Object.defineProperty(status, "state", { configurable: true, get: () => offen.has(k) ? "prompt" : "denied" });
                  } catch (e) {
                  }
                }
                return status;
              });
            } }.query;
          } catch (e) {
          }
          try {
            const md = navigator.mediaDevices, gum = md && md.getUserMedia;
            if (gum) md.getUserMedia = { getUserMedia(c) {
              return gum.call(md, c).then(
                (s) => {
                  if (c && c.video) offen.delete("camera");
                  if (c && c.audio) offen.delete("microphone");
                  return s;
                },
                (e) => {
                  if (c && c.video) offen.delete("camera");
                  if (c && c.audio) offen.delete("microphone");
                  throw e;
                }
              );
            } }.getUserMedia;
          } catch (e) {
          }
        } });
      } catch (e) {
      }
    };
  }
});

// lib/anmeldung.js
var require_anmeldung = __commonJS({
  "lib/anmeldung.js"(exports, module2) {
    var HOSTS = /* @__PURE__ */ new Set([
      // Google
      "accounts.google.com",
      "accounts.youtube.com",
      "myaccount.google.com",
      "gds.google.com",
      "signin.google.com",
      // Apple / iCloud
      "appleid.apple.com",
      "account.apple.com",
      "idmsa.apple.com",
      "iforgot.apple.com",
      "signin.apple.com",
      "setup.icloud.com",
      // Microsoft (Outlook, Hotmail, Microsoft 365)
      "login.microsoftonline.com",
      "login.microsoft.com",
      "login.live.com",
      "signup.live.com",
      "account.live.com",
      "account.microsoft.com",
      "mysignins.microsoft.com",
      "login.windows.net",
      "device.login.microsoftonline.com",
      // Weitere Mail-Dienste
      "login.yahoo.com",
      "api.login.yahoo.com",
      "login.aol.com",
      "auth.gmx.net",
      "auth.gmx.ch",
      "auth.gmx.de",
      "auth.gmx.at",
      "auth.gmx.com",
      "auth.web.de",
      "signup.gmx.net",
      "signup.web.de",
      "login.swisscom.ch",
      "account.proton.me",
      "account.protonmail.com",
      "app.fastmail.com",
      "id.zoho.com",
      "accounts.zoho.com",
      "accounts.zoho.eu"
    ]);
    var GOOGLE_LAND = /^accounts\.google\.[a-z]{2,3}(\.[a-z]{2})?$/;
    function host(url) {
      try {
        const u = new URL(String(url || ""));
        return u.protocol === "https:" && !u.username && !u.password ? u.hostname.toLowerCase() : "";
      } catch {
        return "";
      }
    }
    function anmeldeSeite(url) {
      const h = host(url);
      return !!h && (HOSTS.has(h) || GOOGLE_LAND.test(h));
    }
    var GOOGLE_ANMELDUNG = /^accounts\.google\.[a-z]{2,3}(\.[a-z]{2})?$/;
    function googleAnmeldung(url) {
      const h = host(url);
      return !!h && GOOGLE_ANMELDUNG.test(h);
    }
    function firefoxVersion(jetzt = Date.now()) {
      return Math.max(146, 146 + Math.floor((jetzt - Date.UTC(2025, 11, 9)) / (28 * 864e5)));
    }
    function firefoxUA(plattform = process.platform, jetzt) {
      const v = firefoxVersion(jetzt) + ".0";
      const os = plattform === "win32" ? "Windows NT 10.0; Win64; x64" : plattform === "darwin" ? "Macintosh; Intel Mac OS X 10.15" : plattform === "android" ? "Android 14; Mobile" : "X11; Linux x86_64";
      return `Mozilla/5.0 (${os}; rv:${v}) Gecko/20100101 Firefox/${v}`;
    }
    function googleKopf(url, kopf, plattform) {
      if (!googleAnmeldung(url) || !kopf) return false;
      for (const k of Object.keys(kopf)) if (/^(user-agent|sec-ch-ua.*)$/i.test(k)) delete kopf[k];
      kopf["User-Agent"] = firefoxUA(plattform);
      return true;
    }
    var ZU = new Set("http https lumen file ftp ftps sftp smb afp nfs cifs vnc ssh telnet rdp javascript vbscript data blob about chrome chrome-extension chrome-search chrome-untrusted devtools view-source filesystem jar res mk its hcp intent x-safari-http x-safari-https safari com-apple-safari googlechrome googlechromes chrome-http chrome-https firefox firefox-focus fennec focus microsoft-edge microsoft-edge-http microsoft-edge-https msedge opera opera-http opera-https operagx opera-gx brave vivaldi duckduckgo ddgquickhaptic arc orion tor onionbrowser yandexbrowser ucbrowser puffin dolphin kiwi samsunginternet sbrowser x-web-search itms-services applescript shortcuts workflow x-apple-systempreferences x-apple.systempreferences x-apple-helpbasic help x-man-page prefs app-prefs app-settings search-ms search itms itmss itms-apps itms-appss macappstore macappstores youtube vnd.youtube instagram tiktok snssdk1233 snssdk1128 twitter fb spotify netflix nflx".split(" "));
    function appLinkOk(url) {
      const m = /^([a-z][a-z0-9+.-]{1,63}):/i.exec(String(url || ""));
      if (!m || String(url).length > 4e3) return false;
      const sch = m[1].toLowerCase();
      if (ZU.has(sch) || /^(x-)?(safari|chrome|firefox|edge|opera|brave|vivaldi)/.test(sch) || /^ms-/.test(sch)) return false;
      return true;
    }
    var DIREKT = /^(claude|claude-dev|msauth(\.[a-z0-9.-]+)?|com\.googleusercontent\.apps\.[a-z0-9.-]+|com\.anthropic\.[a-z0-9.-]+):/i;
    function appLinkDirekt(url) {
      return appLinkOk(url) && DIREKT.test(String(url || ""));
    }
    module2.exports = { anmeldeSeite, appLinkOk, appLinkDirekt, googleAnmeldung, googleKopf, firefoxUA, firefoxVersion, HOSTS };
  }
});

// build/kennung-src.js
var require_kennung_src = __commonJS({
  "build/kennung-src.js"(exports, module2) {
    module2.exports = function kennung() {
      if (!/^https?:$/.test(location.protocol) || require_anmeldung().googleAnmeldung(location.href)) return;
      try {
        require("electron").contextBridge.executeInMainWorld({ func: function() {
          if (typeof NavigatorUAData === "undefined") return;
          const P = NavigatorUAData.prototype, d = Object.getOwnPropertyDescriptor(P, "brands");
          const dazu = (liste, voll) => {
            if (!Array.isArray(liste) || liste.some((b) => b.brand === "Google Chrome")) return liste;
            const c = liste.find((b) => b.brand === "Chromium");
            return c ? [...liste, { brand: "Google Chrome", version: c.version }] : liste;
          };
          if (d && d.get) {
            const lesen = d.get;
            Object.defineProperty(P, "brands", { configurable: true, enumerable: d.enumerable, get: { brands() {
              return Object.freeze(dazu(lesen.call(this)));
            } }.brands });
          }
          const hev = P.getHighEntropyValues;
          if (hev) P.getHighEntropyValues = { getHighEntropyValues(h) {
            return hev.call(this, h).then((r) => {
              if (r) {
                if (r.brands) r.brands = dazu(r.brands);
                if (r.fullVersionList) r.fullVersionList = dazu(r.fullVersionList);
              }
              return r;
            });
          } }.getHighEntropyValues;
          const tj = P.toJSON;
          if (tj) P.toJSON = { toJSON() {
            const r = tj.call(this);
            if (r && r.brands) r.brands = dazu(r.brands);
            return r;
          } }.toJSON;
        } });
      } catch (e) {
      }
    };
  }
});

// build/websprache-src.js
var require_websprache_src = __commonJS({
  "build/websprache-src.js"(exports, module2) {
    module2.exports = function websprache(ipcRenderer2) {
      if (!/^https:$/.test(location.protocol)) return;
      try {
        require("electron").contextBridge.executeInMainWorld({ func: function() {
          const laufend = /* @__PURE__ */ new Map();
          const senden = (d) => document.dispatchEvent(new CustomEvent("lumen-sprache", { detail: JSON.stringify(d) }));
          const liste = (arr) => {
            const l = arr.slice();
            l.item = (i) => l[i];
            return l;
          };
          class SpeechRecognition extends EventTarget {
            constructor() {
              super();
              this.lang = "";
              this.continuous = false;
              this.interimResults = false;
              this.maxAlternatives = 1;
              this.grammars = null;
              this._id = null;
              for (const n of ["start", "end", "result", "error", "nomatch", "audiostart", "audioend", "soundstart", "soundend", "speechstart", "speechend"]) this["on" + n] = null;
            }
            _feuer(typ, extra) {
              const ev = new Event(typ);
              if (extra) for (const k of Object.keys(extra)) Object.defineProperty(ev, k, { value: extra[k] });
              this.dispatchEvent(ev);
              const h = this["on" + typ];
              if (typeof h === "function") try {
                h.call(this, ev);
              } catch (e) {
                setTimeout(() => {
                  throw e;
                });
              }
            }
            start() {
              if (this._id) throw new DOMException("recognition has already started", "InvalidStateError");
              this._id = Math.random().toString(36).slice(2);
              laufend.set(this._id, this);
              senden({ a: "start", id: this._id, lang: this.lang || document.documentElement.lang || navigator.language, lang2: navigator.language, lang3: "", lange: !!this.continuous });
            }
            stop() {
              if (this._id) senden({ a: "stop", id: this._id });
            }
            abort() {
              if (this._id) senden({ a: "abort", id: this._id });
            }
          }
          document.addEventListener("lumen-sprache-antwort", (ev) => {
            let d;
            try {
              d = JSON.parse(ev.detail);
            } catch (e) {
              return;
            }
            const r = d && laufend.get(d.id);
            if (!r) return;
            if (d.typ === "result") {
              const alt = { transcript: d.text, confidence: 0.9 }, res = liste([alt]);
              res.isFinal = true;
              r._feuer("result", { resultIndex: 0, results: liste([res]) });
            } else if (d.typ === "error") r._feuer("error", { error: d.fehler, message: "" });
            else if (d.typ === "end") {
              laufend.delete(d.id);
              r._id = null;
              r._feuer("end");
            } else r._feuer(d.typ);
          });
          for (const n of ["SpeechRecognition", "webkitSpeechRecognition"]) Object.defineProperty(window, n, { value: SpeechRecognition, writable: true, configurable: true });
        } });
      } catch (e) {
        return;
      }
      const antwort = (d) => document.dispatchEvent(new CustomEvent("lumen-sprache-antwort", { detail: JSON.stringify(d) }));
      const laeufe = /* @__PURE__ */ new Map();
      document.addEventListener("lumen-sprache", async (ev) => {
        let d;
        try {
          d = JSON.parse(ev.detail);
        } catch {
          return;
        }
        if (!d || typeof d.id !== "string") return;
        if (d.a !== "start") {
          const l = laeufe.get(d.id);
          if (l) l.ende(d.a === "abort");
          return;
        }
        const id = d.id, RATE = 16e3;
        let strom, ac, proc, teile = [], sprache = false, still = 0, laenge = 0, fertig = false, abgebrochen = false;
        const aufraeumen = () => {
          try {
            proc && proc.disconnect();
          } catch {
          }
          try {
            ac && ac.close();
          } catch {
          }
          try {
            strom && strom.getTracks().forEach((t) => t.stop());
          } catch {
          }
        };
        const ende = async (abbruch) => {
          if (fertig) return;
          fertig = true;
          abgebrochen = abbruch;
          aufraeumen();
          laeufe.delete(id);
          antwort({ id, typ: "audioend" });
          if (!abbruch && sprache) {
            const pcm = new Float32Array(laenge);
            let o = 0;
            for (const t of teile) {
              pcm.set(t, o);
              o += t.length;
            }
            let r = null;
            try {
              r = await ipcRenderer2.invoke("webSprache", pcm, d.lang);
            } catch {
            }
            if (r && r.text) antwort({ id, typ: "result", text: r.text });
            else antwort({ id, typ: "error", fehler: r && r.fehler || "network" });
          } else if (!abbruch) antwort({ id, typ: "error", fehler: "no-speech" });
          antwort({ id, typ: "end" });
        };
        laeufe.set(id, { ende });
        antwort({ id, typ: "start" });
        try {
          strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        } catch {
          fertig = true;
          laeufe.delete(id);
          antwort({ id, typ: "error", fehler: "not-allowed" });
          antwort({ id, typ: "end" });
          return;
        }
        if (fertig) {
          aufraeumen();
          return;
        }
        antwort({ id, typ: "audiostart" });
        ac = new AudioContext({ sampleRate: RATE });
        const src = ac.createMediaStreamSource(strom);
        proc = ac.createScriptProcessor(4096, 1, 1);
        const maxLaenge = RATE * (d.lange ? 25 : 10);
        proc.onaudioprocess = (e) => {
          if (fertig) return;
          const x = new Float32Array(e.inputBuffer.getChannelData(0));
          teile.push(x);
          laenge += x.length;
          let q = 0;
          for (let i = 0; i < x.length; i++) q += x[i] * x[i];
          const pegel = Math.sqrt(q / x.length);
          if (pegel > 0.015) {
            if (!sprache) antwort({ id, typ: "speechstart" });
            sprache = true;
            still = 0;
          } else still += x.length;
          if (sprache && still > RATE * 1.4 || !sprache && laenge > RATE * 6 || laenge > maxLaenge) {
            if (sprache) antwort({ id, typ: "speechend" });
            ende(false);
          }
        };
        src.connect(proc);
        proc.connect(ac.destination);
      });
    };
  }
});

// build/passkeys-src.js
var require_passkeys_src = __commonJS({
  "build/passkeys-src.js"(exports, module2) {
    module2.exports = function passkeys(ipcRenderer2) {
      if (!/^https:$/.test(location.protocol) || window.top !== window) return;
      let da;
      try {
        da = ipcRenderer2.sendSync("passkeyDa");
      } catch {
        return;
      }
      if (!da || !da.an) return;
      try {
        require("electron").contextBridge.executeInMainWorld({ args: [(art, o) => ipcRenderer2.invoke("passkey", art, o), !!da.bio], func: function(rufen, bio) {
          if (typeof PublicKeyCredential === "undefined" || !navigator.credentials) return;
          const C = CredentialsContainer.prototype, altCreate = C.create, altGet = C.get;
          const roh = (b) => b instanceof ArrayBuffer ? new Uint8Array(b) : ArrayBuffer.isView(b) ? new Uint8Array(b.buffer, b.byteOffset, b.byteLength) : null;
          const zu = (b) => {
            const u = roh(b);
            if (!u) throw new TypeError("BufferSource expected");
            let s = "";
            for (const x of u) s += String.fromCharCode(x);
            return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
          };
          const auf = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)).buffer;
          const bauen = (P, werte) => {
            const o = Object.create(P);
            for (const k of Object.keys(werte)) Object.defineProperty(o, k, { value: werte[k], enumerable: true, configurable: true });
            return o;
          };
          const liste = (l) => Array.from(l || []).filter((x) => x && x.id).map((x) => ({ id: zu(x.id), wege: Array.from(x.transports || []).map(String) }));
          function ergebnis(r, neu) {
            const antwort = neu ? bauen(AuthenticatorAttestationResponse.prototype, {
              clientDataJSON: auf(r.clientDataJSON),
              attestationObject: auf(r.attestationObject),
              getAuthenticatorData: () => auf(r.authenticatorData),
              getPublicKey: () => auf(r.publicKey),
              getPublicKeyAlgorithm: () => -7,
              getTransports: () => ["internal"]
            }) : bauen(AuthenticatorAssertionResponse.prototype, {
              clientDataJSON: auf(r.clientDataJSON),
              authenticatorData: auf(r.authenticatorData),
              signature: auf(r.signature),
              userHandle: r.userHandle ? auf(r.userHandle) : null
            });
            const zusatz = neu && r.credProps ? { credProps: { rk: true } } : {};
            return bauen(PublicKeyCredential.prototype, {
              id: r.id,
              rawId: auf(r.id),
              type: "public-key",
              authenticatorAttachment: "platform",
              response: antwort,
              getClientExtensionResults: () => zusatz,
              toJSON: () => ({
                id: r.id,
                rawId: r.id,
                type: "public-key",
                authenticatorAttachment: "platform",
                clientExtensionResults: zusatz,
                response: neu ? { clientDataJSON: r.clientDataJSON, attestationObject: r.attestationObject, authenticatorData: r.authenticatorData, publicKey: r.publicKey, publicKeyAlgorithm: -7, transports: ["internal"] } : { clientDataJSON: r.clientDataJSON, authenticatorData: r.authenticatorData, signature: r.signature, userHandle: r.userHandle || void 0 }
              })
            });
          }
          async function fragen(art, daten, signal, sonst) {
            const abbruch = () => signal.reason || new DOMException("The operation was aborted.", "AbortError");
            if (signal && signal.aborted) throw abbruch();
            const anfrage = rufen(art, daten);
            const r = await (signal ? Promise.race([anfrage, new Promise((_, nein) => signal.addEventListener("abort", () => {
              rufen("abbruch", {});
              nein(abbruch());
            }, { once: true }))]) : anfrage);
            if (r && r.ok) return ergebnis(r, art === "neu");
            if (!r || r.chromium) return sonst();
            throw new DOMException(r.text || "The operation either timed out or was not allowed.", r.fehler || "NotAllowedError");
          }
          C.create = { create(o) {
            const p = o && o.publicKey, sonst = () => altCreate.call(this, o);
            if (!p || !p.challenge || !p.user || !p.user.id) return sonst();
            const a = p.authenticatorSelection || {}, algs = Array.from(p.pubKeyCredParams || []).map((x) => x && x.alg);
            if (a.authenticatorAttachment === "cross-platform" || algs.length && !algs.includes(-7)) return sonst();
            return (async () => fragen("neu", {
              rpId: p.rp && p.rp.id ? String(p.rp.id) : "",
              challenge: zu(p.challenge),
              userId: zu(p.user.id),
              name: String(p.user.name || ""),
              anzeige: String(p.user.displayName || ""),
              uv: String(a.userVerification || "preferred"),
              ohne: liste(p.excludeCredentials),
              credProps: !!(p.extensions && p.extensions.credProps)
            }, o.signal, sonst))();
          } }.create;
          C.get = { get(o) {
            const p = o && o.publicKey, sonst = () => altGet.call(this, o);
            if (!p || !p.challenge || o.mediation === "conditional" || o.mediation === "silent") return sonst();
            return (async () => fragen("holen", { rpId: p.rpId ? String(p.rpId) : "", challenge: zu(p.challenge), uv: String(p.userVerification || "preferred"), nur: liste(p.allowCredentials) }, o.signal, sonst))();
          } }.get;
          PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable = { isUserVerifyingPlatformAuthenticatorAvailable() {
            return Promise.resolve(bio);
          } }.isUserVerifyingPlatformAuthenticatorAvailable;
          PublicKeyCredential.isConditionalMediationAvailable = { isConditionalMediationAvailable() {
            return Promise.resolve(false);
          } }.isConditionalMediationAvailable;
          const cap = PublicKeyCredential.getClientCapabilities;
          if (cap) PublicKeyCredential.getClientCapabilities = { getClientCapabilities() {
            return cap.call(PublicKeyCredential).then((r) => ({ ...r, conditionalGet: false, conditionalCreate: false, userVerifyingPlatformAuthenticator: bio, passkeyPlatformAuthenticator: bio }));
          } }.getClientCapabilities;
        } });
      } catch (e) {
      }
    };
  }
});

// lib/nachrichten-hook.js
var require_nachrichten_hook = __commonJS({
  "lib/nachrichten-hook.js"(exports, module2) {
    module2.exports = `(() => { if (window.__lumenN) return; window.__lumenN = 1;
  const melden = (t, o) => { try { console.debug('LUMEN-N' + JSON.stringify({ t: String(t || '').slice(0, 200), b: String((o && o.body) || '').slice(0, 400), g: String((o && o.tag) || '').slice(0, 100) })); } catch (e) {} };
  class N extends EventTarget {
    constructor(t, o) { super(); this.title = t; this.body = (o && o.body) || ''; this.tag = (o && o.tag) || ''; this.data = o && o.data; this.onclick = null; this.onclose = null; this.onshow = null; this.onerror = null; melden(t, o); }
    close() {}
    static get permission() { return 'granted'; }
    static requestPermission(cb) { if (typeof cb === 'function') cb('granted'); return Promise.resolve('granted'); }
  }
  try { Object.defineProperty(window, 'Notification', { value: N, configurable: true, writable: true }); } catch (e) {}
  try { if (window.ServiceWorkerRegistration) ServiceWorkerRegistration.prototype.showNotification = function (t, o) { melden(t, o); return Promise.resolve(); }; } catch (e) {}
  try { const q = navigator.permissions && navigator.permissions.query && navigator.permissions.query.bind(navigator.permissions);
    if (q) navigator.permissions.query = d => d && d.name === 'notifications' ? Promise.resolve({ state: 'granted', name: 'notifications', onchange: null, addEventListener() {}, removeEventListener() {} }) : q(d); } catch (e) {}
})();`;
  }
});

// build/lt.js
var require_lt = __commonJS({
  "build/lt.js"(exports, module2) {
    var TEXTE = [
      "Anmelden als {0}",
      "Gespeicherte Anmeldung w\xE4hlen",
      "(ohne Benutzername)",
      "\u{1F511} Starkes Passwort vorschlagen",
      "\u{1F511} Vorgeschlagen. Lumen bietet das Speichern an.",
      "Passwort in Lumen aktualisieren?",
      "Passwort in Lumen speichern?",
      "{0}{1} \xB7 verschl\xFCsselt",
      "Aktualisieren",
      "Speichern",
      "Nicht jetzt",
      "Nie f\xFCr diese Seite",
      "\u{1F511} Passwort sichern?",
      "\u{1F511} Passwort aktualisieren?",
      "Sichern",
      "Verschl\xFCsselt nur auf diesem Ger\xE4t. N\xE4chstes Mal f\xFCllt Lumen es nach Touch ID aus.",
      "Verschl\xFCsselt nur auf diesem Ger\xE4t. N\xE4chstes Mal f\xFCllt Lumen es mit einem Tipp aus.",
      "\u{1F4B3} Zahlungsangaben einf\xFCllen",
      "\u{1F464} Mit meinem Profil ausf\xFCllen",
      "YouTube in Ruhe",
      "Lumen zeigt hier keine Empfehlungen. Such oben gezielt nach einem Video oder \xF6ffne deine Abos.",
      "Meine Abos \xF6ffnen",
      "Dieser Suchbegriff ist gesperrt",
      "In diesem Video kommen heikle Szenen vor. Darum hat Lumen es angehalten.",
      "Dieses Video beginnt mit einem heiklen Bild. Darum hat Lumen es nicht gestartet.",
      "Der Titel dieses Videos ist eindeutig. Darum startet Lumen es nicht.",
      "Dieser Film ist erst ab 18 freigegeben. Darum startet Lumen ihn nicht.",
      "Dieses Video ist kopiergesch\xFCtzt. Lumen kann es nicht pr\xFCfen, darum bleibt es zu.",
      "Lumen kann dieses Video nicht pr\xFCfen. Darum bleibt es zu."
    ];
    var T = null;
    module2.exports = (s, ...werte) => {
      if (T === null) {
        try {
          T = require("electron").ipcRenderer.sendSync("lumen-inhalt-t", TEXTE) || {};
        } catch {
          T = {};
        }
      }
      const v = T[s] ?? s;
      return werte.length ? v.replace(/\{(\d)\}/g, (_, i) => werte[+i] ?? "") : v;
    };
  }
});

// build/pw-src.js
var require_pw_src = __commonJS({
  "build/pw-src.js"() {
    var { ipcRenderer: ipcRenderer2 } = require("electron");
    var lt = require_lt();
    var call = (cmd, arg) => ipcRenderer2.invoke("pw", cmd, arg).catch(() => null);
    var CSS = `
:host{all:initial}
.chip{position:absolute;z-index:2147483646;display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:14px;background:#26304f;color:#fff;font:600 12px -apple-system,BlinkMacSystemFont,Helvetica,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;border:0;white-space:nowrap}
.chip:hover{background:#34416b}
.menu{position:absolute;z-index:2147483647;background:#fffdf9;border:1px solid #eadfcd;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.18);padding:6px;font:13px -apple-system,BlinkMacSystemFont,Helvetica,sans-serif;color:#26304f;min-width:200px}
.menu button{display:block;width:100%;text-align:left;background:none;border:0;padding:8px 10px;border-radius:8px;font:inherit;color:inherit;cursor:pointer}
.menu button:hover{background:#f6ead2}
.toast{position:fixed;right:18px;top:12px;z-index:2147483647;width:380px;box-sizing:border-box;background:#fffdf9;border:1px solid #eadfcd;border-radius:16px;box-shadow:0 18px 44px rgba(0,0,0,.22);padding:18px;font:14px/1.45 -apple-system,BlinkMacSystemFont,Helvetica,sans-serif;color:#26304f;animation:ein .25s ease-out}
@keyframes ein{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.toast{animation:none}}
.toast b{display:block;font-size:16px;margin-bottom:6px}
.toast small{color:#8a7a5f;display:block}
@media (max-width:520px){.toast{left:8px;right:8px;width:auto;top:auto;bottom:10px;border-radius:20px;padding:20px 18px}.toast .row button{flex:1;padding:11px 8px;font-size:15px}.toast b{font-size:17px}}
.toast .x{position:absolute;top:10px;right:12px;border:0;background:none;color:#8a7a5f;font-size:18px;cursor:pointer;padding:2px 6px}
.row{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
.row button{border:1px solid #e2cfa6;background:#fff;color:#a8781f;border-radius:10px;padding:7px 10px;font:600 13px -apple-system,BlinkMacSystemFont,Helvetica,sans-serif;cursor:pointer}
.row button.p{background:#a8781f;border-color:#a8781f;color:#fff}`;
    var host = null;
    var root = null;
    function ui() {
      if (root) return root;
      host = document.createElement("lumen-pw");
      host.style.cssText = "position:absolute;top:0;left:0;width:0;height:0;z-index:2147483647";
      root = host.attachShadow({ mode: "closed" });
      const st = document.createElement("style");
      st.textContent = CSS;
      root.append(st);
      document.documentElement.append(host);
      return root;
    }
    var visible = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 20 && r.height > 8 && getComputedStyle(el).visibility !== "hidden";
    };
    function userFieldFor(pw) {
      const scope = pw.form || document;
      const inputs = [...scope.querySelectorAll("input")].filter((i) => /^(text|email|tel|)$/.test(i.type) && visible(i));
      const before = inputs.filter((i) => pw.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_PRECEDING);
      return before.pop() || inputs.find((i) => /user|mail|login|name|konto/i.test(i.name + i.id + i.autocomplete)) || null;
    }
    function setVal(el, v) {
      const proto = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
      proto.set.call(el, v);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
    var chip = null;
    var menu = null;
    var chipFor = null;
    var accounts = null;
    function closeMenu() {
      if (menu) {
        menu.remove();
        menu = null;
      }
    }
    function place(el, target) {
      const r = target.getBoundingClientRect(), w = el.offsetWidth || 200, h = el.offsetHeight || 26;
      if (r.right + 8 + w < innerWidth - 4) {
        el.style.left = r.right + scrollX + 8 + "px";
        el.style.top = r.top + scrollY + (r.height - h) / 2 + "px";
      } else {
        el.style.left = Math.max(4, r.right + scrollX - w) + "px";
        el.style.top = r.bottom + scrollY + 6 + "px";
      }
    }
    async function fill(pw, a) {
      const v = await call("fill", { id: a.id });
      if (!v) return;
      const u = userFieldFor(pw);
      if (u && a.user) setVal(u, a.user);
      setVal(pw, v);
      closeMenu();
      if (chip) {
        chip.remove();
        chip = null;
      }
    }
    function newPwFields() {
      return [...document.querySelectorAll("input[type=password]")].filter(visible);
    }
    async function scan() {
      const pws = newPwFields();
      if (!pws.length) {
        if (chip) {
          chip.remove();
          chip = null;
        }
        return;
      }
      const isNew = pws.length >= 2 || pws.some((p) => /new-password/.test(p.autocomplete));
      const pw = pws[0];
      if (chip && chipFor === pw && chip.isConnected) {
        place(chip, pw);
        return;
      }
      if (accounts === null) accounts = await call("for") || [];
      const r = ui();
      if (chip) chip.remove();
      chip = document.createElement("button");
      chip.className = "chip";
      chipFor = pw;
      if (accounts.length && !isNew) {
        chip.textContent = "\u{1F511} " + (accounts.length === 1 ? lt("Anmelden als {0}", accounts[0].user || "gespeichert") : lt("Gespeicherte Anmeldung w\xE4hlen"));
        chip.onclick = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (accounts.length === 1) return fill(pw, accounts[0]);
          closeMenu();
          menu = document.createElement("div");
          menu.className = "menu";
          for (const a of accounts) {
            const b = document.createElement("button");
            b.textContent = a.user || lt("(ohne Benutzername)");
            b.onclick = () => fill(pw, a);
            menu.append(b);
          }
          r.append(menu);
          const cr = chip.getBoundingClientRect();
          menu.style.top = cr.bottom + scrollY + 4 + "px";
          menu.style.left = cr.left + scrollX + "px";
        };
      } else if (isNew) {
        chip.textContent = lt("\u{1F511} Starkes Passwort vorschlagen");
        chip.onclick = async (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const g = await call("gen");
          if (!g) return;
          for (const p of pws) setVal(p, g);
          chip.textContent = lt("\u{1F511} Vorgeschlagen. Lumen bietet das Speichern an.");
        };
      } else {
        chip.remove();
        chip = null;
        return;
      }
      r.append(chip);
      place(chip, pw);
    }
    var offen = null;
    function toast(o) {
      const r = ui();
      if (offen) offen.remove();
      const t = document.createElement("div");
      t.className = "toast";
      t.setAttribute("role", "dialog");
      offen = t;
      const b = document.createElement("b");
      b.textContent = lt(o.state === "changed" ? "\u{1F511} Passwort aktualisieren?" : "\u{1F511} Passwort sichern?");
      const sm = document.createElement("small");
      sm.textContent = o.host + (o.user ? " \xB7 " + o.user : "");
      const sm2 = document.createElement("small");
      sm2.textContent = lt(o.bio ? "Verschl\xFCsselt nur auf diesem Ger\xE4t. N\xE4chstes Mal f\xFCllt Lumen es nach Touch ID aus." : "Verschl\xFCsselt nur auf diesem Ger\xE4t. N\xE4chstes Mal f\xFCllt Lumen es mit einem Tipp aus.");
      const row = document.createElement("div");
      row.className = "row";
      const zu = () => {
        t.remove();
        if (offen === t) offen = null;
      };
      const mk = (txt, action, p) => {
        const x2 = document.createElement("button");
        x2.textContent = lt(txt);
        if (p) x2.className = "p";
        x2.onclick = async () => {
          await call("decide", { token: o.token, action });
          zu();
        };
        return x2;
      };
      row.append(mk(o.state === "changed" ? "Aktualisieren" : "Sichern", "save", true), mk("Nicht jetzt", "later"));
      if (o.state === "new") row.append(mk("Nie f\xFCr diese Seite", "never"));
      const x = document.createElement("button");
      x.className = "x";
      x.textContent = "\xD7";
      x.title = lt("Nicht jetzt");
      x.onclick = () => {
        call("decide", { token: o.token, action: "later" });
        zu();
      };
      t.append(x, b, sm, sm2, row);
      r.append(t);
      setTimeout(() => t.isConnected && zu(), 12e4);
    }
    var lastOffer = "";
    var snap = null;
    async function offer(user, pw) {
      const key = user + "\0" + pw;
      if (key === lastOffer) return;
      lastOffer = key;
      snap = null;
      const o = await call("offer", { user, pw });
      if (o && o.token) toast(o);
    }
    function capture(form) {
      const pws = [...(form || document).querySelectorAll("input[type=password]")].filter((p) => p.value);
      if (!pws.length) return;
      const pw = pws[pws.length - 1].value, u = userFieldFor(pws[0]), user = u ? u.value.trim() : "";
      return offer(user, pw);
    }
    function merkeName(scope) {
      if (newPwFields().length) return;
      const f = [...(scope || document).querySelectorAll("input")].find((i) => visible(i) && i.value.trim() && (/^(email)$/.test(i.type) || /username|email/.test(i.autocomplete) || /^(text|tel|)$/.test(i.type) && /user|mail|login|konto|account|ident/i.test(i.name + i.id)));
      if (f) call("merke", { user: f.value.trim() });
    }
    function merkeSnap(el) {
      if (!el || el.type !== "password") return;
      if (!el.value) {
        snap = null;
        return;
      }
      const u = userFieldFor(el);
      snap = { user: u ? u.value.trim() : "", pw: el.value };
    }
    function init() {
      document.addEventListener("submit", (e) => {
        capture(e.target);
        merkeName(e.target);
      }, true);
      document.addEventListener("click", (e) => {
        const b = e.target.closest && e.target.closest("button,input[type=submit],[role=button]");
        if (b && newPwFields().some((p) => p.value)) capture(b.form || null);
        else if (b) merkeName(b.form || null);
        if (menu && !e.composedPath().includes(host)) closeMenu();
      }, true);
      document.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && e.target && e.target.type === "password") capture(e.target.form || null);
        else if (e.key === "Enter" && e.target && e.target.tagName === "INPUT") merkeName(e.target.form || null);
      }, true);
      document.addEventListener("input", (e) => merkeSnap(e.target), true);
      window.addEventListener("pagehide", () => {
        if (snap) offer(snap.user, snap.pw);
      });
      let t = null;
      const deb = () => {
        clearTimeout(t);
        t = setTimeout(() => {
          if (snap && !newPwFields().length) offer(snap.user, snap.pw);
          scan();
        }, 400);
      };
      new MutationObserver(deb).observe(document.documentElement, { childList: true, subtree: true });
      window.addEventListener("resize", deb);
      scan();
      call("pending").then((o) => {
        if (o && o.token) toast(o);
      });
    }
    if (/^https?:$/.test(location.protocol)) {
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
      else init();
    }
  }
});

// build/pf-src.js
var require_pf_src = __commonJS({
  "build/pf-src.js"() {
    var { ipcRenderer: ipcRenderer2 } = require("electron");
    var lt = require_lt();
    var call = (cmd, arg) => ipcRenderer2.invoke("pf", cmd, arg).catch(() => null);
    var CSS = `:host{all:initial}
.chip{position:absolute;z-index:2147483646;display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:14px;background:#26304f;color:#fff;font:600 12px -apple-system,BlinkMacSystemFont,Helvetica,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;border:0;white-space:nowrap}
.chip:hover{background:#34416b}`;
    var ARTEN = [
      ["cc-csc", /cvc|cvv|csc|pr(ü|ue)fnummer|security.?code|sicherheitscode/i],
      ["cc-number", /card.?num|kartennummer|cc.?num|credit.?card|kreditkarte(n)?nummer|^cardnumber$/i],
      ["cc-name", /card.?holder|karteninhaber|name.?on.?card|name auf der karte|cc.?name/i],
      ["cc-exp-month", /exp.*(month|monat|mm\b)|ablauf.*monat|cc.?month/i],
      ["cc-exp-year", /exp.*(year|jahr|yy)|ablauf.*jahr|cc.?year/i],
      ["cc-exp", /expir|ablauf|g(ü|ue)ltig bis|valid.?thru|mm\s*\/\s*(yy|jj)/i],
      ["iban", /iban/i],
      ["kontoinhaber", /kontoinhaber|account.?holder/i],
      ["email", /e-?mail/i],
      ["tel", /tel|phone|mobil|handy|natel/i],
      ["given-name", /vorname|first.?name|fname|given/i],
      ["family-name", /nachname|last.?name|lname|surname|family.?name|familienname/i],
      ["postal-code", /plz|zip|postal|postleitzahl/i],
      ["address-line2", /zusatz|address.?2|line.?2|adresszusatz|c\/o/i],
      ["street-address", /stra(ss|ß)e|street|address.?1|line.?1|adresse|address/i],
      ["address-level2", /\bort\b|city|stadt|town|wohnort|locality|^ort/i],
      ["country", /\bland\b|country/i],
      ["name", /^(name|full.?name|vollst(ä|ae)ndiger name|ihr name)$/i]
    ];
    var AC = { "given-name": "given-name", "family-name": "family-name", name: "name", email: "email", tel: "tel", "tel-national": "tel", "street-address": "street-address", "address-line1": "street-address", "address-line2": "address-line2", "postal-code": "postal-code", "address-level2": "address-level2", country: "country", "country-name": "country", "cc-name": "cc-name", "cc-number": "cc-number", "cc-exp": "cc-exp", "cc-exp-month": "cc-exp-month", "cc-exp-year": "cc-exp-year", "cc-csc": "cc-csc" };
    var ZAHLUNG = ["cc-number", "cc-name", "cc-exp", "cc-exp-month", "cc-exp-year", "iban", "kontoinhaber"];
    function label(el) {
      let t = "";
      if (el.id) {
        try {
          const l = document.querySelector('label[for="' + CSS_escape(el.id) + '"]');
          if (l) t += " " + l.textContent;
        } catch {
        }
      }
      const p = el.closest("label");
      if (p) t += " " + p.textContent;
      return t.slice(0, 120);
    }
    var CSS_escape = (s) => window.CSS && CSS.escape ? CSS.escape(s) : s.replace(/"/g, '\\"');
    function art(el) {
      if (!el || !/^(INPUT|SELECT)$/.test(el.tagName)) return null;
      if (el.tagName === "INPUT" && !/^(text|email|tel|number|search|)$/.test(el.type)) return null;
      const ac = String(el.autocomplete || "").toLowerCase().split(/\s+/).pop();
      if (AC[ac]) return AC[ac];
      if (el.type === "email") return "email";
      if (el.type === "tel") return "tel";
      const t = [el.name, el.id, el.placeholder, el.getAttribute("aria-label"), label(el)].filter(Boolean).join(" ");
      if (/such|search|suche|captcha|code|gutschein|coupon|passw/i.test(t) && !/postal|plz|zip/i.test(t)) return null;
      for (const [a, re] of ARTEN) if (re.test(t)) return a;
      return null;
    }
    var visible = (el) => {
      const r = el.getBoundingClientRect();
      if (r.width <= 20 || r.height <= 8) return false;
      if (r.right < 0 || r.left > innerWidth || r.top + scrollY < 0) return false;
      for (let e = el, i = 0; e && e.nodeType === 1 && i < 40; e = e.parentElement, i++) {
        const cs = getComputedStyle(e);
        if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity) < 0.3) return false;
        if (cs.clipPath && cs.clipPath !== "none" && /inset\(\s*(50|100)%|circle\(\s*0/.test(cs.clipPath)) return false;
        if (cs.clip && /rect\(\s*0(px)?,?\s*0(px)?,?\s*0(px)?,?\s*0(px)?\s*\)/.test(cs.clip)) return false;
      }
      if (r.top >= 0 && r.bottom <= innerHeight) {
        const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (t && t !== el && !el.contains(t) && !/^LUMEN-/.test(t.tagName) && !(t.tagName === "LABEL" && t.control === el) && !(el.labels && [...el.labels].includes(t))) return false;
      }
      return true;
    };
    function setVal(el, v) {
      if (v == null || v === "") return;
      if (el.tagName === "SELECT") {
        const s = String(v).toLowerCase();
        const o = [...el.options].find((o2) => o2.value.toLowerCase() === s || o2.textContent.trim().toLowerCase() === s) || [...el.options].find((o2) => o2.textContent.trim().toLowerCase().startsWith(s) || o2.value.toLowerCase() === s.replace(/^0/, ""));
        if (!o) return;
        el.value = o.value;
      } else {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, String(v));
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
    var root = null;
    var chip = null;
    var hat = null;
    function ui() {
      if (root) return root;
      const h = document.createElement("lumen-pf");
      h.style.cssText = "position:absolute;top:0;left:0;width:0;height:0;z-index:2147483647";
      root = h.attachShadow({ mode: "closed" });
      const st = document.createElement("style");
      st.textContent = CSS;
      root.append(st);
      document.documentElement.append(h);
      return root;
    }
    function felder(scope) {
      return [...(scope || document).querySelectorAll("input,select")].filter(visible).map((el) => [el, art(el)]).filter(([, a]) => a && a !== "cc-csc");
    }
    var SICHTBAR_AB = 500;
    var sichtbarSeit = 0;
    var waechter = null;
    function beobachten(b) {
      if (waechter) waechter.disconnect();
      sichtbarSeit = 0;
      waechter = new IntersectionObserver((l) => {
        const e = l[l.length - 1], da = e.isVisible && e.intersectionRatio > 0.95;
        sichtbarSeit = da ? sichtbarSeit || performance.now() : 0;
      }, { threshold: [0, 0.5, 0.96, 1], trackVisibility: true, delay: 100 });
      waechter.observe(b);
    }
    var gutSichtbar = () => sichtbarSeit > 0 && performance.now() - sichtbarSeit >= SICHTBAR_AB;
    async function ausfuellen(el, zahlung) {
      const scope = el.form || document;
      const f = felder(scope).filter(([x, a]) => zahlung ? ZAHLUNG.includes(a) : !ZAHLUNG.includes(a));
      const d = await call(zahlung ? "zahlung" : "adresse", { sichtbar: gutSichtbar() });
      if (!d) return;
      for (const [x, a] of f) {
        if (x.value && x !== el) continue;
        let v = d[a];
        if (a === "name") v = [d["given-name"], d["family-name"]].filter(Boolean).join(" ");
        if (a === "cc-exp" && d["cc-exp-month"]) v = d["cc-exp-month"] + "/" + String(d["cc-exp-year"] || "").slice(-2);
        if (a === "cc-exp-year" && x.tagName === "SELECT" && v && String(v).length === 2) v = "20" + v;
        setVal(x, v);
      }
      if (chip) {
        chip.remove();
        chip = null;
      }
    }
    async function zeigen(el) {
      const a = art(el);
      if (!a || a === "cc-csc") return;
      if (hat === null) hat = await call("hat") || {};
      const zahlung = ZAHLUNG.includes(a);
      if (zahlung ? !hat.zahlung : !hat.adresse) return;
      const r = ui();
      if (chip) chip.remove();
      chip = document.createElement("button");
      chip.className = "chip";
      chip.textContent = lt(zahlung ? "\u{1F4B3} Zahlungsangaben einf\xFCllen" : "\u{1F464} Mit meinem Profil ausf\xFCllen");
      chip.onmousedown = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.isTrusted) ausfuellen(el, zahlung);
      };
      r.append(chip);
      beobachten(chip);
      const rc = el.getBoundingClientRect();
      chip.style.left = Math.max(4, rc.left + scrollX) + "px";
      chip.style.top = rc.bottom + scrollY + 4 + "px";
    }
    if (/^https:$/.test(location.protocol)) {
      document.addEventListener("focusin", (e) => {
        zeigen(e.target);
      }, true);
      document.addEventListener("focusout", () => setTimeout(() => {
        if (chip && !(document.activeElement && art(document.activeElement))) {
          chip.remove();
          chip = null;
        }
      }, 200), true);
    }
  }
});

// lib/yt-angaben.js
var require_yt_angaben = __commonJS({
  "lib/yt-angaben.js"(exports, module2) {
    module2.exports = `(() => {
  if (!/(^|\\.)youtube(-nocookie)?\\.com$/.test(location.hostname) || window.__lumenYtAngaben) return;
  window.__lumenYtAngaben = true;
  let alt = '', zuletzt = '';
  const lesen = () => { try {
    // Bei Shorts bleibt der Player des vorher ge\xF6ffneten Videos in der Seite: dort z\xE4hlt der eigene
    const p = (/^\\/shorts\\//.test(location.pathname) && document.querySelector('#shorts-player, ytd-shorts .html5-video-player')) || document.getElementById('movie_player') || document.querySelector('.html5-video-player');
    const r = p && p.getPlayerResponse && p.getPlayerResponse(), d = r && r.videoDetails;
    if (!d || !d.videoId || d.videoId === alt) return;
    const m = r.microformat && r.microformat.playerMicroformatRenderer;
    const kat = (m && m.category) || (d.musicVideoType ? 'Music' : '');
    const neu = JSON.stringify({ v: d.videoId, titel: String(d.title || '').slice(0, 300), kanal: String(d.author || '').slice(0, 120), text: String(d.shortDescription || '').slice(0, 1500), kat, ab18: !!m && m.isFamilySafe === false });
    if (neu !== zuletzt) { zuletzt = neu; document.documentElement.setAttribute('data-lumen-yt', neu); }
    if (kat) alt = d.videoId;
  } catch {} };
  setInterval(lesen, 400); lesen();
})();`;
  }
});

// build/yt-src.js
var require_yt_src = __commonJS({
  "build/yt-src.js"() {
    var { ipcRenderer: ipcRenderer2, webFrame: webFrame2 } = require("electron");
    var lt = require_lt();
    var CSS = `
ytd-browse[page-subtype="home"] #primary, ytd-browse[page-subtype="home"] ytd-rich-grid-renderer,
#secondary #related, ytd-watch-next-secondary-results-renderer, #related.ytd-watch-flexy,
.ytp-endscreen-content, .ytp-ce-element, .ytp-autonav-endscreen, .ytp-pause-overlay, .ytp-suggestion-set,
ytd-guide-section-renderer:has(a[href^="/feed/explore"]), ytd-guide-entry-renderer:has(a[href^="/feed/trending"]),
ytd-comments#comments, #comments, ytd-merch-shelf-renderer, ytd-ad-slot-renderer, #masthead-ad,
.ytp-autonav-toggle-button-container { display: none !important; }
ytd-watch-flexy[flexy] #secondary { min-width: 0 !important; width: 0 !important; padding: 0 !important; }
`;
    var SHORTS = `
ytd-reel-shelf-renderer, ytd-rich-shelf-renderer[is-shorts], ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),
ytm-reel-shelf-renderer, ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2, grid-shelf-view-model:has(ytm-shorts-lockup-view-model),
yt-tab-shape[tab-title="Shorts"], ytd-video-renderer:has(a[href^="/shorts/"]) { display: none !important; }
`;
    var SHORTS_EINGANG = `
ytd-guide-entry-renderer:has(a[title="Shorts"]), ytd-mini-guide-entry-renderer[aria-label="Shorts"], ytm-pivot-bar-item-renderer:has(.pivot-shorts) { display: none !important; }
`;
    function homeNote() {
      if (location.pathname !== "/" || document.getElementById("lumen-yt-home")) return;
      const host = document.querySelector('ytd-browse[page-subtype="home"]') || document.querySelector("ytd-page-manager");
      if (!host) return;
      const d = document.createElement("div");
      d.id = "lumen-yt-home";
      d.style.cssText = "max-width:560px;margin:80px auto;padding:28px 30px;border-radius:20px;background:#fffdf9;border:1px solid #eadfcd;color:#26304f;font:15px/1.55 -apple-system,Helvetica,sans-serif;text-align:center";
      const h = document.createElement("div");
      h.textContent = lt("YouTube in Ruhe");
      h.style.cssText = "font:600 22px Georgia,serif;margin-bottom:8px";
      const p = document.createElement("p");
      p.textContent = lt("Lumen zeigt hier keine Empfehlungen. Such oben gezielt nach einem Video oder \xF6ffne deine Abos.");
      const a = document.createElement("a");
      a.href = "/feed/subscriptions";
      a.textContent = lt("Meine Abos \xF6ffnen");
      a.style.cssText = "display:inline-block;margin-top:10px;padding:9px 16px;border-radius:12px;background:#a8781f;color:#fff;text-decoration:none;font-weight:600";
      d.append(h, p, a);
      host.prepend(d);
    }
    function noAutoplay() {
      const b = document.querySelector('.ytp-autonav-toggle-button[aria-checked="true"]');
      if (b) b.click();
    }
    function nichtsVonSelbst() {
      let nutzer = 0, ende = 0, endeId = null;
      const id = () => new URLSearchParams(location.search).get("v") || location.pathname;
      const playlist = () => {
        const l = new URLSearchParams(location.search).get("list");
        return !!l && !/^RD/.test(l);
      };
      for (const art of ["pointerdown", "touchend", "keydown"]) document.addEventListener(art, (e) => {
        if (e.isTrusted) nutzer = Date.now();
      }, true);
      document.addEventListener("ended", (e) => {
        if (e.target instanceof HTMLVideoElement) {
          ende = Date.now();
          endeId = id();
        }
      }, true);
      return () => {
        if (!ende || nutzer >= ende || endeId === id() || playlist()) return;
        const v = [...document.querySelectorAll("video")].find((x) => !x.paused);
        if (v) {
          v.pause();
          ende = 0;
        }
      };
    }
    if (/(^|\.)youtube\.com$/.test(location.hostname)) {
      ipcRenderer2.invoke("kf", { type: "getPageConfig", host: location.hostname }).then((c) => {
        if (!c || !c.yt) return;
        webFrame2.insertCSS(CSS + (c.shorts === "frei" ? "" : SHORTS) + (c.shorts === "frei" || c.shorts === "eingang" ? "" : SHORTS_EINGANG));
        const halt = nichtsVonSelbst();
        document.addEventListener("playing", halt, true);
        const tick = () => {
          homeNote();
          noAutoplay();
          halt();
          const n = document.getElementById("lumen-yt-home");
          if (n && location.pathname !== "/") n.remove();
        };
        document.addEventListener("yt-navigate-finish", tick);
        setInterval(tick, 1500);
        tick();
      }).catch(() => {
      });
    }
    var oben = (() => {
      try {
        return window === window.top;
      } catch {
        return false;
      }
    })();
    var seitenArt = /^https?:$/.test(location.protocol) ? ipcRenderer2.sendSync("seitenart", { host: location.hostname, pfad: location.pathname }) || "" : "bekannt";
    globalThis.__lumenSeitenArt = seitenArt;
    globalThis.__lumenVideoArt = "";
    globalThis.__lumenVideoZu = "";
    var ALTER_TEXT = /(?:^|[^\p{L}\d])(FSK[ -:]{0,2}\d{1,2}|(?:freigegeben |empfohlen )?ab \d{1,2} jahren?|(?:interdit|déconseillé) aux moins de \d{1,2}|vietato ai minori di \d{1,2}|V\.?M\.? ?1[48]|rated (?:r|nc-17|1[58])|TV-MA|NC-17)(?=$|[^\p{L}\d])/giu;
    var FILMTYP = /^(Movie|TVSeries|TVSeason|TVEpisode|Episode|VideoObject|CreativeWork|Clip)$/;
    function strukturDaten() {
      const filme = [];
      const geh = (x, tiefe) => {
        if (!x || typeof x !== "object" || tiefe > 4 || filme.length > 30) return;
        if (Array.isArray(x)) {
          for (const y of x.slice(0, 50)) geh(y, tiefe + 1);
          return;
        }
        if ([].concat(x["@type"] || []).some((a) => FILMTYP.test(a))) filme.push(x);
        for (const k of ["@graph", "mainEntity", "video", "partOfSeries", "partOfSeason", "trailer", "subjectOf"]) if (x[k]) geh(x[k], tiefe + 1);
      };
      for (const el of document.querySelectorAll('script[type="application/ld+json"]')) {
        if (el.textContent.length < 5e5) {
          try {
            geh(JSON.parse(el.textContent), 0);
          } catch {
          }
        }
      }
      return filme;
    }
    var freigaben = (f) => [].concat(f.contentRating || []).map((c) => c && typeof c === "object" ? c.ratingValue || c.name || "" : c).concat(f.isFamilyFriendly === false || /false$/i.test(String(f.isFamilyFriendly)) ? "adults only" : [], f.audience && f.audience.suggestedMinAge ? String(f.audience.suggestedMinAge) : []);
    function umfeld(el, max) {
      let bester = "";
      for (let i = 0; el && i < 5; i++, el = el.parentElement) {
        const t = (el.innerText || "").trim();
        if (t.length > max) break;
        if (t) bester = t;
      }
      return bester;
    }
    var alterVonOben = 0;
    function seitenAlter() {
      const filme = strukturDaten(), l = [];
      if (filme.length && filme.length <= 6) for (const f of filme) l.push(...freigaben(f));
      for (const m of document.querySelectorAll('meta[itemprop="contentRating"],meta[property="video:rating"],meta[property="og:video:rating"],meta[name="contentRating"],meta[name="fsk"]')) l.push(m.content || "");
      for (const m of [...document.querySelectorAll('[itemprop="contentRating"]:not(meta)')].slice(0, 3)) l.push(m.textContent || "");
      const nahe = [umfeld(document.querySelector("h1"), 900), umfeld([...document.querySelectorAll("video")].find((v) => v.offsetWidth >= 240), 900)].join("\n");
      const gefunden = [...nahe.matchAll(ALTER_TEXT)].map((m) => m[1]);
      if (gefunden.length && gefunden.length <= 3) l.push(...gefunden);
      return l.length ? ipcRenderer2.sendSync("altersurteil", l) || 0 : 0;
    }
    function alterWeitergeben(a) {
      if (a && oben) for (const r of document.querySelectorAll("iframe")) {
        try {
          r.contentWindow.postMessage({ lumenAlter: a }, "*");
        } catch {
        }
      }
    }
    if (!oben) window.addEventListener("message", (e) => {
      const a = e.data && e.data.lumenAlter;
      if (e.source === window.top && (a === 16 || a === 18)) alterVonOben = Math.max(alterVonOben, a);
    });
    var GRUND = {
      szenen: "In diesem Video kommen heikle Szenen vor. Darum hat Lumen es angehalten.",
      bild: "Dieses Video beginnt mit einem heiklen Bild. Darum hat Lumen es nicht gestartet.",
      titel: "Der Titel dieses Videos ist eindeutig. Darum startet Lumen es nicht.",
      alter: "Dieser Film ist erst ab 18 freigegeben. Darum startet Lumen ihn nicht.",
      schutz: "Dieses Video ist kopiergesch\xFCtzt. Lumen kann es nicht pr\xFCfen, darum bleibt es zu.",
      pruefung: "Lumen kann dieses Video nicht pr\xFCfen. Darum bleibt es zu."
    };
    var hinweise = /* @__PURE__ */ new Map();
    var hinweisUhr = 0;
    globalThis.__lumenHinweis = (v, grund) => {
      let d = hinweise.get(v);
      if (!d) {
        d = document.createElement("div");
        d.className = "lumen-video-hinweis";
        d.setAttribute("role", "status");
        d.style.cssText = 'all:initial;position:fixed;z-index:2147483646;box-sizing:border-box;display:flex;align-items:center;justify-content:center;text-align:center;padding:16px;background:#fbf4e8;color:#26304f;font:600 15px/1.45 -apple-system,"Segoe UI",Helvetica,sans-serif;pointer-events:none;overflow:hidden';
        hinweise.set(v, d);
      }
      d.textContent = lt(GRUND[grund] || GRUND.szenen);
      const lage = () => {
        for (const [w, h] of hinweise) {
          const b = w.getBoundingClientRect(), weg = !w.isConnected || w.getAttribute("data-kf") !== "bad" || !w.paused || b.width < 100;
          if (weg) {
            h.remove();
            hinweise.delete(w);
            continue;
          }
          if (document.fullscreenElement === w) document.exitFullscreen().catch(() => {
          });
          const ziel = document.fullscreenElement && document.fullscreenElement !== w && document.fullscreenElement.contains(w) ? document.fullscreenElement : document.documentElement;
          if (h.parentNode !== ziel) ziel.appendChild(h);
          h.style.left = b.left + "px";
          h.style.top = b.top + "px";
          h.style.width = b.width + "px";
          h.style.height = b.height + "px";
        }
        if (!hinweise.size) {
          clearInterval(hinweisUhr);
          hinweisUhr = 0;
        }
      };
      lage();
      if (!hinweisUhr) hinweisUhr = setInterval(lage, 200);
    };
    var rahmenZu = false;
    function videoSperren() {
      document.querySelectorAll("video").forEach((v) => {
        try {
          v.pause();
        } catch {
        }
      });
      if (oben) {
        ipcRenderer2.send("videosperre");
        return;
      }
      if (rahmenZu || !document.body) return;
      rahmenZu = true;
      const d = document.createElement("div");
      d.id = "lumen-video-zu";
      d.textContent = "\u{1F512} Lumen";
      d.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:#fbf4e8;color:#26304f;font:600 18px Georgia,serif";
      document.body.replaceChildren(d);
    }
    if (/(^|\.)youtube(-nocookie)?\.com$/.test(location.hostname)) {
      const musikSeite = location.hostname === "music.youtube.com";
      const txt = (sel) => {
        const el = document.querySelector(sel);
        return el ? (el.textContent || "").trim() : "";
      };
      const videoId = () => {
        const m = /^\/(?:embed|live|shorts|v)\/([\w-]{6,})/.exec(location.pathname);
        return m ? m[1] : /^\/watch/.test(location.pathname) ? new URLSearchParams(location.search).get("v") : null;
      };
      const angaben = () => {
        try {
          return JSON.parse(document.documentElement.getAttribute("data-lumen-yt") || "null");
        } catch {
          return null;
        }
      };
      globalThis.__lumenYtBekannt = () => {
        const v = videoId(), a = angaben();
        return !v || !!(a && a.v === v);
      };
      const EINTRAEGE = "ytd-video-renderer,ytd-rich-item-renderer,ytd-compact-video-renderer,ytd-grid-video-renderer,ytd-playlist-video-renderer,ytd-playlist-panel-video-renderer,yt-lockup-view-model,ytm-video-with-context-renderer,ytm-compact-video-renderer,ytm-playlist-video-renderer,ytm-playlist-panel-video-renderer,ytmusic-responsive-list-item-renderer,ytmusic-two-row-item-renderer";
      const listen = () => {
        const kanalSeite = /^\/(@|channel\/|c\/|user\/)/.test(location.pathname) ? document.title.replace(/ - YouTube$/, "") : "";
        document.querySelectorAll(EINTRAEGE).forEach((r) => {
          const t = ((r.querySelector("#video-title,h3,h4,.media-item-headline,.title,a[title]") || {}).textContent || "").trim();
          if (!t) return;
          const k = kanalSeite + " " + ((r.querySelector("ytd-channel-name,#channel-name,yt-content-metadata-view-model,#byline,ytm-badge-and-byline-renderer,.secondary-flex-columns,.subtitle") || {}).textContent || "").replace(/\s+/g, " ").trim();
          const s = t + "|" + k;
          if (r.__lumenGeprueft === s) return;
          r.__lumenGeprueft = s;
          const zu = ipcRenderer2.sendSync("videopruefung", { titel: t, kanal: k, text: "" }) === "bad";
          if (zu) {
            r.style.display = "none";
            r.__lumenZu = true;
          } else if (r.__lumenZu) {
            r.style.display = "";
            r.__lumenZu = false;
          }
        });
      };
      const pruefen = () => {
        globalThis.__lumenYtStreng = false;
        globalThis.__lumenMusik = musikSeite;
        globalThis.__lumenKirche = false;
        globalThis.__lumenVideoArt = /^\/shorts\//.test(location.pathname) ? "ab16" : "";
        listen();
        const v = videoId();
        if (!v || rahmenZu) return;
        const a = angaben(), passt = a && a.v === v ? a : null;
        const kurz = /^\/shorts\//.test(location.pathname), feld = (sel) => kurz ? "" : txt(sel);
        const titel = passt && passt.titel || feld("ytd-watch-metadata h1") || document.title.replace(/ - YouTube( Music)?$/, "");
        if (!titel || /^\(?\d*\)?\s*YouTube( Music)?$/.test(titel)) return;
        const kanal = passt && passt.kanal || feld("ytd-watch-metadata ytd-channel-name a") || feld("#owner #channel-name") || feld("ytm-slim-owner-renderer");
        const text = passt && passt.text || feld("ytd-watch-metadata #description-inline-expander") || feld("#description");
        const kat = passt && passt.kat || (musikSeite ? "music" : "");
        const u = ipcRenderer2.sendSync("videopruefung", { titel, kanal, text, kat });
        if (u === "bad" || passt && passt.ab18) {
          videoSperren();
          return;
        }
        globalThis.__lumenKirche = u === "kirche" && (!a || !!passt);
        globalThis.__lumenYtStreng = u === "streng" || u !== "kirche" && ipcRenderer2.sendSync("ytfrei-ist") === true;
        globalThis.__lumenMusik = u === "musik";
        globalThis.__lumenVideoArt = u === "trailer" ? "trailer" : kurz || alterVonOben >= 16 ? "ab16" : u === "ruhig" && (!a || !!passt) ? "ruhig" : "";
        if ((u === "ok" || u === "kirche" || u === "ruhig") && oben) sperrHinweis(v, titel, kanal, text, kat);
      };
      const versucht = /* @__PURE__ */ new Set();
      const sperrHinweis = (v, titel, kanal, text, kat) => {
        const err = [...document.querySelectorAll("#movie_player .ytp-error, yt-playability-error-supported-renderers")].some((el) => el.offsetParent && el.getClientRects().length);
        if (!err || versucht.has(v) || ipcRenderer2.sendSync("ytfrei-ist") === true) return;
        versucht.add(v);
        ipcRenderer2.invoke("ytfrei", { v, titel, kanal, text, kat }).catch(() => {
        });
      };
      globalThis.__lumenVideoBad = () => {
        if (globalThis.__lumenYtStreng || globalThis.__lumenMusik) videoSperren();
      };
      globalThis.__lumenVideoStopp = (grund) => {
        if (grund === "schutz" || grund === "pruefung") return false;
        videoSperren();
        return true;
      };
      if (!/(^|\.)youtube\.com$/.test(location.hostname)) ipcRenderer2.invoke("kf", { type: "getPageConfig", host: location.hostname }).catch(() => {
      });
      if (webFrame2.executeJavaScript) webFrame2.executeJavaScript(require_yt_angaben()).catch(() => {
      });
      document.addEventListener("yt-navigate-finish", () => setTimeout(pruefen, 400));
      const beobachten = () => new MutationObserver(pruefen).observe(document.documentElement, { attributes: true, attributeFilter: ["data-lumen-yt"] });
      if (document.documentElement) beobachten();
      else document.addEventListener("DOMContentLoaded", beobachten);
      setInterval(pruefen, 1200);
    } else if (/^https?:$/.test(location.protocol) && !/(^|\.)(twitch\.tv|kick\.com)$/.test(location.hostname)) {
      let an = false, videoSeite = null, adresse = location.href, ogGilt = true, alter = 0, alterZeit = 0;
      const meta = (n) => {
        const el = document.querySelector(`meta[property="${n}"],meta[name="${n}"],meta[itemprop="${n}"]`);
        return el ? el.content || "" : "";
      };
      const pruefen = () => {
        if (location.href !== adresse) {
          adresse = location.href;
          ogGilt = false;
          alter = 0;
          alterZeit = 0;
        }
        if (!an || rahmenZu || document.hidden) return;
        if (Date.now() - alterZeit > 4e3 && document.querySelector("video,iframe")) {
          alterZeit = Date.now();
          alter = seitenAlter();
        }
        alterWeitergeben(alter);
        const ab = Math.max(alter, alterVonOben);
        const eigene = ogGilt ? strukturDaten().filter((f) => [].concat(f["@type"]).includes("VideoObject")) : [];
        const namen = [...eigene.length === 1 ? [eigene[0].name] : [], ...[...document.querySelectorAll("video[title],video[aria-label]")].slice(0, 3).map((v) => v.title || v.getAttribute("aria-label"))].filter((x) => typeof x === "string" && x);
        const eigenes = namen.map((t) => ipcRenderer2.sendSync("videopruefung", { titel: t, kanal: "", text: "", kat: "" }));
        globalThis.__lumenVideoZu = ab >= 18 ? "alter" : eigenes.includes("bad") ? "titel" : "";
        const reels = /(^|\.)(instagram|facebook)\.com$/.test(location.hostname) && /^\/(?:[^/]+\/)?reels?(\/|$)/.test(location.pathname);
        globalThis.__lumenVideoArt = ab >= 16 || reels ? "ab16" : ["kirche", "nachrichten", "bildung", "sport"].includes(seitenArt) ? "ruhig" : "";
        const laeuft = [...document.querySelectorAll("video")].some((v) => !v.paused && v.offsetWidth >= 240 && v.offsetHeight >= 130 && !v.srcObject);
        if (!laeuft) return;
        if (videoSeite === null) videoSeite = ipcRenderer2.sendSync("videoseite", location.hostname) === true;
        const h1 = document.querySelector("h1");
        const titel = [document.title, ogGilt ? meta("og:title") : "", videoSeite && h1 ? h1.textContent.trim() : ""].filter((x, i, l) => x && l.indexOf(x) === i);
        const text = videoSeite && ogGilt ? meta("og:description") : "", kat = ogGilt ? meta("genre") : "", kanal = ogGilt ? meta("author") : "";
        const u = titel.map((t) => ipcRenderer2.sendSync("videopruefung", { titel: t, kanal, text, kat }));
        if (videoSeite && u.includes("bad")) {
          videoSperren();
          return;
        }
        globalThis.__lumenYtStreng = videoSeite && u.includes("streng");
        globalThis.__lumenMusik = !globalThis.__lumenYtStreng && globalThis.__lumenVideoArt !== "ruhig" && u.some((x) => ["bad", "streng", "musik"].includes(x));
        if (u.includes("trailer") || eigenes.includes("trailer")) globalThis.__lumenVideoArt = "trailer";
        else if (!globalThis.__lumenVideoArt && seitenArt && u.includes("ruhig") && [...u, ...eigenes].every((x) => x === "ok" || x === "ruhig")) globalThis.__lumenVideoArt = "ruhig";
        globalThis.__lumenKirche = videoSeite && u.includes("kirche") && u.every((x) => x === "ok" || x === "kirche");
      };
      globalThis.__lumenVideoBad = () => {
        if (videoSeite) videoSperren();
        else document.querySelectorAll("video").forEach((v) => {
          try {
            v.pause();
          } catch {
          }
        });
      };
      globalThis.__lumenVideoStopp = (grund) => {
        if (!videoSeite || grund === "schutz" || grund === "pruefung") return false;
        videoSperren();
        return true;
      };
      ipcRenderer2.invoke("kf", { type: "getPageConfig", host: location.hostname }).then((c) => {
        an = !!(c && c.video && !c.messenger);
        pruefen();
      }).catch(() => {
      });
      setInterval(pruefen, 1500);
      document.addEventListener("loadstart", () => setTimeout(pruefen, 0), true);
      document.addEventListener("play", () => pruefen(), true);
    }
    globalThis.__lumenLiveStop = () => {
      if (!oben) return globalThis.__lumenVideoStopp ? globalThis.__lumenVideoStopp("szenen") : false;
      if (!/(^|\.)(twitch\.tv|kick\.com)$/.test(location.hostname) && ipcRenderer2.sendSync("videoseite", location.hostname) !== true) return false;
      ipcRenderer2.send("livesperre");
    };
    if (/(^|\.)(twitch\.tv|kick\.com)$/.test(location.hostname) && window === window.top) {
      const txt = (sel) => {
        const el = document.querySelector(sel);
        return el ? (el.textContent || "").trim() : "";
      };
      const meta = (n) => {
        const el = document.querySelector(`meta[property="${n}"],meta[name="${n}"]`);
        return el ? el.content || "" : "";
      };
      let gesperrt = false;
      const pruefen = () => {
        if (gesperrt) return;
        const twitch = /twitch\.tv$/.test(location.hostname);
        const katLink = twitch ? document.querySelector('a[data-a-target="stream-game-link"]') : document.querySelector('main a[href*="/category/"], #channel-content a[href*="/category/"]');
        const kategorie = katLink ? (katLink.textContent || "").trim() + " " + (katLink.getAttribute("href") || "") : "";
        const titel = (twitch ? txt('[data-a-target="stream-title"]') : "") || meta("og:title") || document.title;
        const kanal = twitch ? txt('h1.tw-title, [data-a-target="stream-info-card-component"] h1') : "";
        const text = meta("og:description") || meta("description");
        const u = ipcRenderer2.sendSync("livepruefung", { pfad: location.pathname, kategorie, titel, kanal, text });
        globalThis.__lumenYtStreng = u === "streng";
        globalThis.__lumenMusik = u === "musik";
        globalThis.__lumenVideoArt = u === "ruhig" ? "ruhig" : "";
        if (u === "bad") {
          gesperrt = true;
          document.querySelectorAll("video").forEach((v) => {
            try {
              v.pause();
            } catch {
            }
          });
          ipcRenderer2.send("livesperre");
        }
      };
      globalThis.__lumenVideoBad = () => {
        gesperrt = true;
        document.querySelectorAll("video").forEach((v) => {
          try {
            v.pause();
          } catch {
          }
        });
        ipcRenderer2.send("livesperre");
      };
      let zuletzt = location.href;
      setInterval(() => {
        if (location.href !== zuletzt) {
          zuletzt = location.href;
          gesperrt = false;
        }
        pruefen();
      }, 1500);
    }
  }
});

// node_modules/@ghostery/adblocker-electron-preload/dist/index.cjs
var require_dist = __commonJS({
  "node_modules/@ghostery/adblocker-electron-preload/dist/index.cjs"() {
    "use strict";
    var electron = require("electron");
    var SCRIPT_ID = "ghostery-adblocker-script";
    var IGNORED_TAGS = /* @__PURE__ */ new Set(["br", "head", "link", "meta", "script", "style", "s"]);
    function debounce(fn, { waitFor, maxWait }) {
      let delayedTimer;
      let maxWaitTimer;
      const clear = () => {
        clearTimeout(delayedTimer);
        clearTimeout(maxWaitTimer);
        delayedTimer = void 0;
        maxWaitTimer = void 0;
      };
      const run = () => {
        clear();
        fn();
      };
      return [
        () => {
          if (maxWaitTimer === void 0) {
            maxWaitTimer = setTimeout(run, maxWait);
          }
          clearTimeout(delayedTimer);
          delayedTimer = setTimeout(run, waitFor);
        },
        clear
      ];
    }
    function isElement(node) {
      return node.nodeType === 1;
    }
    function getElementsFromMutations(mutations) {
      const elements = [];
      for (const mutation of mutations) {
        if (mutation.type === "attributes") {
          if (isElement(mutation.target)) {
            elements.push(mutation.target);
          }
        } else if (mutation.type === "childList") {
          for (const addedNode of mutation.addedNodes) {
            if (isElement(addedNode) && addedNode.id !== SCRIPT_ID) {
              elements.push(addedNode);
            }
          }
        }
      }
      return elements;
    }
    function extractFeaturesFromDOM(roots = [document.documentElement]) {
      const ignoredTags = /* @__PURE__ */ new Set(["br", "head", "link", "meta", "script", "style", "s"]);
      const classes = /* @__PURE__ */ new Set();
      const hrefs = /* @__PURE__ */ new Set();
      const ids = /* @__PURE__ */ new Set();
      const seenElements = /* @__PURE__ */ new Set();
      for (const root of roots) {
        for (const element of [
          root,
          ...root.querySelectorAll("[id]:not(html):not(body),[class]:not(html):not(body),[href]:not(html):not(body)")
        ]) {
          if (seenElements.has(element)) {
            continue;
          }
          seenElements.add(element);
          if (ignoredTags.has(element.nodeName.toLowerCase())) {
            continue;
          }
          const id = element.getAttribute("id");
          if (typeof id === "string") {
            ids.add(id);
          }
          const classList = element.classList;
          for (const classEntry of classList) {
            classes.add(classEntry);
          }
          const href = element.getAttribute("href");
          if (typeof href === "string") {
            hrefs.add(href);
          }
        }
      }
      return {
        classes: Array.from(classes),
        hrefs: Array.from(hrefs),
        ids: Array.from(ids)
      };
    }
    var DOMMonitor = class {
      constructor(cb) {
        this.cb = cb;
        this.knownIds = /* @__PURE__ */ new Set();
        this.knownHrefs = /* @__PURE__ */ new Set();
        this.knownClasses = /* @__PURE__ */ new Set();
        this.observer = null;
      }
      queryAll(window2) {
        this.cb({ type: "elements", elements: [window2.document.documentElement] });
        this.handleUpdatedNodes([window2.document.documentElement]);
      }
      start(window2) {
        if (this.observer === null && window2.MutationObserver !== void 0) {
          const nodes = /* @__PURE__ */ new Set();
          const handleUpdatedNodesCallback = () => {
            this.handleUpdatedNodes(Array.from(nodes));
            nodes.clear();
          };
          const [debouncedHandleUpdatedNodes, cancelHandleUpdatedNodes] = debounce(handleUpdatedNodesCallback, {
            waitFor: 25,
            maxWait: 1e3
          });
          this.observer = new window2.MutationObserver((mutations) => {
            getElementsFromMutations(mutations).forEach(nodes.add, nodes);
            if (nodes.size > 512) {
              cancelHandleUpdatedNodes();
              handleUpdatedNodesCallback();
            } else {
              debouncedHandleUpdatedNodes();
            }
          });
          this.observer.observe(window2.document.documentElement, {
            // Monitor some attributes
            attributes: true,
            attributeFilter: ["class", "id", "href"],
            childList: true,
            subtree: true
          });
        }
      }
      stop() {
        if (this.observer !== null) {
          this.observer.disconnect();
          this.observer = null;
        }
      }
      handleNewFeatures({ hrefs, ids, classes }) {
        const newIds = [];
        const newClasses = [];
        const newHrefs = [];
        for (const id of ids) {
          if (this.knownIds.has(id) === false) {
            newIds.push(id);
            this.knownIds.add(id);
          }
        }
        for (const cls of classes) {
          if (this.knownClasses.has(cls) === false) {
            newClasses.push(cls);
            this.knownClasses.add(cls);
          }
        }
        for (const href of hrefs) {
          if (this.knownHrefs.has(href) === false) {
            newHrefs.push(href);
            this.knownHrefs.add(href);
          }
        }
        if (newIds.length !== 0 || newClasses.length !== 0 || newHrefs.length !== 0) {
          this.cb({
            type: "features",
            classes: newClasses,
            hrefs: newHrefs,
            ids: newIds
          });
          return true;
        }
        return false;
      }
      handleUpdatedNodes(elements) {
        if (elements.length !== 0) {
          this.cb({
            type: "elements",
            elements: elements.filter((e) => IGNORED_TAGS.has(e.nodeName.toLowerCase()) === false)
          });
          return this.handleNewFeatures(extractFeaturesFromDOM(elements));
        }
        return false;
      }
    };
    function injectCosmeticFilters(data) {
      return electron.ipcRenderer.invoke("@ghostery/adblocker/inject-cosmetic-filters", window.location.href, data);
    }
    if (window === window.top && window.location.href.startsWith("devtools://") === false) {
      (() => {
        let DOM_MONITOR = null;
        const unload = () => {
          if (DOM_MONITOR !== null) {
            DOM_MONITOR.stop();
            DOM_MONITOR = null;
          }
        };
        injectCosmeticFilters();
        window.addEventListener("DOMContentLoaded", () => {
          DOM_MONITOR = new DOMMonitor((update) => {
            if (update.type === "features") {
              injectCosmeticFilters({
                ...update
              });
            }
          });
          DOM_MONITOR.queryAll(window);
          electron.ipcRenderer.invoke("@ghostery/adblocker/is-mutation-observer-enabled").then((enableMutationObserver) => enableMutationObserver && DOM_MONITOR?.start(window));
        }, { once: true, passive: true });
        window.addEventListener("unload", unload, { once: true, passive: true });
      })();
    }
  }
});

// node_modules/@duckduckgo/autoconsent/dist/autoconsent.cjs.js
var require_autoconsent_cjs = __commonJS({
  "node_modules/@duckduckgo/autoconsent/dist/autoconsent.cjs.js"(exports, module2) {
    "use strict";
    var __defProp = Object.defineProperty;
    var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
    var __getOwnPropNames2 = Object.getOwnPropertyNames;
    var __hasOwnProp = Object.prototype.hasOwnProperty;
    var __typeError = (msg) => {
      throw TypeError(msg);
    };
    var __export = (target, all) => {
      for (var name in all)
        __defProp(target, name, { get: all[name], enumerable: true });
    };
    var __copyProps = (to, from, except, desc) => {
      if (from && typeof from === "object" || typeof from === "function") {
        for (let key of __getOwnPropNames2(from))
          if (!__hasOwnProp.call(to, key) && key !== except)
            __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
      }
      return to;
    };
    var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
    var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
    var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
    var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
    var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
    var web_exports = {};
    __export(web_exports, {
      decodeRules: () => decodeRules,
      default: () => AutoConsent,
      encodeRules: () => encodeRules,
      evalSnippets: () => snippets,
      filterCMPs: () => filterCMPs,
      filterCompactRules: () => filterCompactRules
    });
    module2.exports = __toCommonJS(web_exports);
    var SUPPORTED_RULE_STEP_VERSION = 3;
    function getRandomID() {
      if (crypto && typeof crypto.randomUUID !== "undefined") {
        return crypto.randomUUID();
      }
      return Math.random().toString();
    }
    var Deferred = class {
      constructor(id, timeout = 1e3) {
        this.id = id;
        this.promise = new Promise((resolve, reject) => {
          this.resolve = resolve;
          this.reject = reject;
        });
        this.timer = window.setTimeout(() => {
          this.reject(new Error("timeout"));
        }, timeout);
      }
    };
    var evalState = {
      pending: /* @__PURE__ */ new Map(),
      sendContentMessage: null
    };
    function requestEval(code, snippetId) {
      if (!evalState.sendContentMessage) {
        return Promise.reject(new Error("AutoConsent is not initialized yet"));
      }
      const id = getRandomID();
      evalState.sendContentMessage({
        type: "eval",
        id,
        code,
        snippetId
      });
      const deferred = new Deferred(id);
      evalState.pending.set(deferred.id, deferred);
      return deferred.promise;
    }
    function resolveEval(id, value) {
      const deferred = evalState.pending.get(id);
      if (deferred) {
        evalState.pending.delete(id);
        deferred.timer && window.clearTimeout(deferred.timer);
        deferred.resolve(value);
      } else {
        console.warn("no eval #", id);
      }
    }
    function getStyleElement(styleOverrideElementId = "autoconsent-css-rules") {
      const styleSelector = `style#${styleOverrideElementId}`;
      const existingElement = document.querySelector(styleSelector);
      if (existingElement && existingElement instanceof HTMLStyleElement) {
        return existingElement;
      } else {
        const parent = document.head || document.getElementsByTagName("head")[0] || document.documentElement;
        const css2 = document.createElement("style");
        css2.id = styleOverrideElementId;
        parent.appendChild(css2);
        return css2;
      }
    }
    function getHidingStyle(method) {
      const hidingSnippet = method === "opacity" ? `opacity: 0` : `display: none`;
      return `${hidingSnippet} !important; z-index: -1 !important; pointer-events: none !important;`;
    }
    function hideElements(styleEl, selector, method = "display") {
      const rule = `${selector} { ${getHidingStyle(method)} } `;
      if (styleEl instanceof HTMLStyleElement) {
        styleEl.innerText += rule;
        return selector.length > 0;
      }
      return false;
    }
    function appendStylesheetRule(styleEl, cssRule, marker) {
      if (!(styleEl instanceof HTMLStyleElement) || cssRule.length === 0) {
        return false;
      }
      const markerComment = marker ? `/* autoconsent:${marker} */` : "";
      if (markerComment && styleEl.innerText.includes(markerComment)) {
        return true;
      }
      if (!markerComment && styleEl.innerText.includes(cssRule.trim())) {
        return true;
      }
      styleEl.innerText += `${markerComment}${markerComment ? " " : ""}${cssRule} `;
      return true;
    }
    async function waitFor(predicate, maxTimes, interval) {
      const result = await predicate();
      if (!result && maxTimes > 0) {
        return new Promise((resolve) => {
          setTimeout(async () => {
            resolve(waitFor(predicate, maxTimes - 1, interval));
          }, interval);
        });
      }
      return Promise.resolve(result);
    }
    function isElementVisible(elem) {
      if (!elem) {
        return false;
      }
      if (elem.offsetParent !== null) {
        return true;
      } else {
        const css2 = window.getComputedStyle(elem);
        if (css2.position === "fixed" && css2.display !== "none") {
          return true;
        }
      }
      return false;
    }
    function copyObject(data) {
      if (globalThis.structuredClone) {
        return structuredClone(data);
      }
      return JSON.parse(JSON.stringify(data));
    }
    function normalizeConfig(providedConfig) {
      const defaultConfig = {
        enabled: true,
        autoAction: "optOut",
        // if falsy, the extension will wait for an explicit user signal before opting in/out
        disabledCmps: [],
        enablePrehide: true,
        enableCosmeticRules: true,
        enableGeneratedRules: true,
        enableHeuristicDetection: false,
        enablePopupMutationObserver: false,
        detectRetries: 20,
        isMainWorld: false,
        prehideTimeout: 2e3,
        visualTest: false,
        logs: {
          lifecycle: false,
          rulesteps: false,
          detectionsteps: false,
          evals: false,
          errors: true,
          messages: false,
          waits: false
        },
        performanceLoggingEnabled: false,
        heuristicPopupSearchTimeout: 100,
        enableHeuristicHitTest: false,
        heuristicMode: "off"
        // heuristic disabled by default
      };
      const updatedConfig = copyObject(defaultConfig);
      for (const key of Object.keys(defaultConfig)) {
        if (typeof providedConfig[key] !== "undefined") {
          updatedConfig[key] = providedConfig[key];
        }
      }
      return updatedConfig;
    }
    function scheduleWhenIdle(callback, timeout = 500) {
      if (globalThis.requestIdleCallback) {
        requestIdleCallback(callback, { timeout });
      } else {
        setTimeout(callback, 0);
      }
    }
    function highlightNode(node) {
      const highlightedNode = node;
      if (!node.style) return;
      if (highlightedNode.__oldStyles !== void 0) {
        return;
      }
      if (node.hasAttribute("style")) {
        highlightedNode.__oldStyles = node.style.cssText;
      }
      node.style.animation = "pulsate .5s infinite";
      node.style.outline = "solid red";
      let styleTag = document.querySelector("style#autoconsent-debug-styles");
      if (!styleTag) {
        styleTag = document.createElement("style");
        styleTag.id = "autoconsent-debug-styles";
      }
      styleTag.textContent = `
      @keyframes pulsate {
        0% {
          outline-width: 8px;
          outline-offset: -4px;
        }
        50% {
          outline-width: 4px;
          outline-offset: -2px;
        }
        100% {
          outline-width: 8px;
          outline-offset: -4px;
        }
      }
    `;
      document.head.appendChild(styleTag);
    }
    function unhighlightNode(node) {
      const highlightedNode = node;
      if (!node.style || !node.hasAttribute("style")) return;
      if (highlightedNode.__oldStyles !== void 0) {
        node.style.cssText = highlightedNode.__oldStyles;
        delete highlightedNode.__oldStyles;
      } else {
        node.removeAttribute("style");
      }
    }
    function isTopFrame() {
      return window.top === window && (!globalThis.location.ancestorOrigins || globalThis.location.ancestorOrigins.length === 0);
    }
    var snippets = {
      // code-based rules
      EVAL_0: () => console.log(1),
      EVAL_DIDOMI_OPT_OUT: () => {
        if (window.Didomi) {
          window.Didomi.setUserDisagreeToAll();
          return true;
        }
        return false;
      },
      EVAL_DIDOMI_TEST: () => {
        const purposes = window.Didomi?.getCurrentUserStatus?.()?.purposes;
        if (purposes) {
          return Object.values(purposes).some((p) => !p.enabled);
        }
        const disabled = window.Didomi?.getUserConsentStatusForAll?.()?.purposes?.disabled;
        return Array.isArray(disabled) && disabled.length > 0;
      },
      EVAL_CONSENTMANAGER_1: () => {
        const cmpData = window.__cmp?.("getCMPData");
        return !!cmpData && typeof cmpData === "object";
      },
      EVAL_CONSENTMANAGER_2: () => window.__cmp?.("consentStatus")?.userChoiceExists === false,
      EVAL_CONSENTMANAGER_3: () => __cmp("setConsent", 0),
      EVAL_CONSENTMANAGER_4: () => __cmp("setConsent", 1),
      EVAL_CONSENTMANAGER_5: () => __cmp("consentStatus").userChoiceExists,
      EVAL_CONSENTMANAGER_NCMP_REJECT: () => {
        if (typeof window.__npcmp !== "function") return false;
        window.__npcmp("reject");
        return true;
      },
      EVAL_CONSENTMANAGER_NCMP_ACCEPT: () => {
        if (typeof window.__npcmp !== "function") return false;
        window.__npcmp("save");
        return true;
      },
      EVAL_COOKIEBOT_1: () => !!window.Cookiebot,
      EVAL_COOKIEBOT_2: () => !window.Cookiebot.hasResponse && window.Cookiebot.dialog?.visible === true,
      EVAL_COOKIEBOT_3: () => window.Cookiebot.withdraw() || true,
      EVAL_COOKIEBOT_4: () => window.Cookiebot.hide() || true,
      EVAL_COOKIEBOT_5: () => window.Cookiebot.declined === true,
      EVAL_KLARO_1: () => {
        const config = globalThis.klaroConfig || globalThis.klaro?.getManager && globalThis.klaro.getManager().config;
        if (!config) {
          return true;
        }
        const optionalServices = (config.services || config.apps).filter((s) => !s.required).map((s) => s.name);
        if (klaro && klaro.getManager) {
          const manager = klaro.getManager();
          return optionalServices.every((name) => !manager.consents[name]);
        } else if (klaroConfig && klaroConfig.storageMethod === "cookie") {
          const cookieName = klaroConfig.cookieName || klaroConfig.storageName;
          const consents = JSON.parse(
            decodeURIComponent(
              document.cookie.split(";").find((c) => c.trim().startsWith(cookieName)).split("=")[1]
            )
          );
          return Object.keys(consents).filter((k) => optionalServices.includes(k)).every((k) => consents[k] === false);
        }
      },
      EVAL_KLARO_OPEN_POPUP: () => {
        klaro.show(void 0, true);
      },
      EVAL_KLARO_TRY_API_OPT_OUT: () => {
        if (window.klaro && typeof klaro.show === "function" && typeof klaro.getManager === "function") {
          try {
            klaro.getManager().changeAll(false);
            klaro.getManager().saveAndApplyConsents();
            return true;
          } catch (e) {
            console.warn(e);
            return false;
          }
        }
        return false;
      },
      EVAL_ONETRUST_1: () => window.OnetrustActiveGroups.split(",").filter((s) => s.length > 0).length <= 1,
      EVAL_TRUSTARC_TOP: () => window && window.truste && window.truste.eu.bindMap.prefCookie === "0",
      EVAL_TRUSTARC_FRAME_TEST: () => window && window.QueryString && window.QueryString.preferences === "0",
      EVAL_TRUSTARC_FRAME_GTM: () => window && window.QueryString && window.QueryString.gtm === "1",
      // declarative rules
      EVAL_ACCEPTRICS_TEST: () => Object.values(JSON.parse(localStorage.getItem("__acceptrics_settings")).purposes).every((purpose) => purpose === "rejected"),
      EVAL_ADOPT_TEST: () => !!localStorage.getItem("adoptConsentMode"),
      EVAL_ADULTFRIENDFINDER_TEST: () => !!localStorage.getItem("cookieConsent"),
      EVAL_AYLO_COOKIE_MANAGER_READY: () => !!(window.wl_cookie_consent_manager || window._Cookie_Consent_Manager_brand),
      // the close handler listens for mouseup, which element.click() does not dispatch
      EVAL_BING_NOTICE_CLOSE: () => {
        const close = document.querySelector("#bnp_ttc_close");
        close.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, view: window }));
        close.click();
        return true;
      },
      EVAL_BIGCOMMERCE_CONSENT_MANAGER_DETECT: () => !!(window.consentManager && window.consentManager.version),
      EVAL_BORLABS_0: () => !JSON.parse(
        decodeURIComponent(
          document.cookie.split(";").find((c) => c.indexOf("borlabs-cookie") !== -1).split("=", 2)[1]
        )
      ).consents.statistics,
      EVAL_CC_BANNER2_0: () => !!document.cookie.match(/sncc=[^;]+D%3Dtrue/),
      // saves the CMP's own "always active" (necessary only) value, as its dismiss/deny/GPC handlers do
      EVAL_CLARIP_OPT_OUT: () => {
        const m = window.claripCookieManager;
        if (!m || typeof m.saveCookiePreferences !== "function" || !m.$cookieAlwaysActiveValue) {
          return false;
        }
        m.saveCookiePreferences("banner", m.$cookieAlwaysActiveValue);
        return true;
      },
      EVAL_CLARIP_TEST: () => {
        const m = window.claripCookieManager;
        return !!m && !!m.$cookieAlwaysActiveValue && m.getCookie(m.$claripCookieName) === m.$cookieAlwaysActiveValue;
      },
      // the close icon is an SVG, which has no click() method
      EVAL_COOKIE_POPUP_CLOSE: () => document.querySelector("#cookie-popup #close-cookies").dispatchEvent(new MouseEvent("click", { bubbles: true })) || true,
      EVAL_COOKIE_LAW_INFO_0: () => {
        if (CLI.disableAllCookies) CLI.disableAllCookies();
        if (CLI.reject_close) CLI.reject_close();
        document.body.classList.remove("cli-barmodal-open");
        return true;
      },
      EVAL_COOKIE_LAW_INFO_DETECT: () => !!window.CLI,
      // plugin 1.5.x has no window.CLI; the script check covers pages where it failed to load
      EVAL_COOKIE_LAW_INFO_LEGACY_DETECT: () => !window.CLI && (typeof window.cli_show_cookiebar === "function" || !!document.querySelector('script[src*="cookielawinfo"]')),
      EVAL_COOKIEFIRST_0: () => ((o) => o.performance === false && o.functional === false && o.advertising === false)(
        JSON.parse(
          decodeURIComponent(
            document.cookie.split(";").find((c) => c.indexOf("cookiefirst") !== -1).trim()
          ).split("=")[1]
        )
      ),
      EVAL_COOKIEFIRST_1: () => document.querySelectorAll("button[data-cookiefirst-accent-color=true][role=checkbox]:not([disabled])").forEach((i) => i.getAttribute("aria-checked") === "true" && i.click()) || true,
      EVAL_COOKIEINFORMATION_0: () => CookieInformation.declineAllCategories() || true,
      EVAL_COOKIEINFORMATION_1: () => CookieInformation.submitAllCategories() || true,
      // banner button order and meaning are configurable per site, so set the consent levels through the public API
      EVAL_COOKIEREPORTS_OPT_OUT: () => {
        const cr = window._cookiereports;
        if (typeof cr?.saveConsent !== "function") return false;
        cr.saveConsent({ 1: true, 2: false, 3: false, 4: false, 5: false });
        cr.processConsent("banner", { trigger: "ok" });
        cr.hideBanner();
        return true;
      },
      EVAL_COOKIEREPORTS_OPT_IN: () => {
        const cr = window._cookiereports;
        if (typeof cr?.saveConsent !== "function") return false;
        cr.saveConsent({ 1: true, 2: true, 3: true, 4: true, 5: true });
        cr.processConsent("banner", { trigger: "ok" });
        cr.hideBanner();
        return true;
      },
      EVAL_COOKIEREPORTS_TEST: () => {
        const levels = window._cookiereports?.loadConsent?.();
        return !!levels && Object.keys(levels).length > 0 && Object.values(levels).every((v) => !v);
      },
      // turn the single-button form into a decline submission, same fields as the CMP's own decline form
      EVAL_EE_CONSENT_DECLINE_0: () => document.querySelectorAll('#cookieConsentFormAccept input[name^="ee:cookies_"]').forEach((i) => i.value = "n") || true,
      EVAL_ETSY_0: () => document.querySelectorAll(".gdpr-overlay-body input").forEach((toggle) => {
        toggle.checked = false;
      }) || true,
      EVAL_ETSY_1: () => document.querySelector(".gdpr-overlay-view button[data-wt-overlay-close]").click() || true,
      EVAL_EZOIC_0: () => ezCMP.handleAcceptAllClick(),
      EVAL_FIDES_DETECT_POPUP: () => window.Fides?.initialized,
      // Zero while the embedding page still keeps the consent iframe collapsed.
      EVAL_IFRAME_SHOWN: () => window.innerHeight > 0,
      EVAL_IUBENDA_0: () => document.querySelectorAll(".purposes-item input[type=checkbox]:not([disabled])").forEach((x) => {
        if (x.checked) x.click();
      }) || true,
      EVAL_IUBENDA_1: () => !!document.cookie.match(/_iub_cs-\d+=/),
      EVAL_KALLES_THEME_TEST: () => {
        const consent = window.Shopify.customerPrivacy.currentVisitorConsent();
        return consent.marketing === "no" && consent.analytics === "no";
      },
      EVAL_KOODOMOBILE_TEST: () => decodeURIComponent(atob(document.cookie.match(/cookieAcknowledge2=([^;]+)/)[1])).includes('"analytics_storage":"denied"'),
      EVAL_KROWN_COOKIE_BANNER_TEST: () => localStorage.getItem("krown-cookie-banner") === "true",
      // the decline handler listens for mouseup/touchend, which element.click() does not dispatch
      EVAL_LETHPOLYTECH_DECLINE: () => document.querySelector(".consent-banner .cookie-decline").dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, view: window })) || true,
      // reading a cross-origin parent's document throws
      EVAL_MERCADOLIBRE_CROSS_ORIGIN_PARENT: () => {
        try {
          return !window.parent.document;
        } catch (e) {
          return true;
        }
      },
      // the embedded preferences page saves its current toggles on this message, normally sent by the parent's Save button
      EVAL_MERCADOLIBRE_SAVE: () => window.postMessage({ eventName: "saveCookiesPreference" }, "*") || true,
      EVAL_MICROSOFT_0: () => Array.from(document.querySelectorAll("div > button")).filter((el) => el.innerText.match("Reject|Ablehnen"))[0].click() || true,
      EVAL_MICROSOFT_1: () => Array.from(document.querySelectorAll("div > button")).filter((el) => el.innerText.match("Accept|Annehmen"))[0].click() || true,
      EVAL_MICROSOFT_2: () => !!document.cookie.match("MSCC|GHCC"),
      EVAL_MOOVE_0: () => document.querySelectorAll("#moove_gdpr_cookie_modal input").forEach((i) => {
        if (!i.disabled) i.checked = i.name === "moove_gdpr_strict_cookies" || i.id === "moove_gdpr_strict_cookies";
      }) || true,
      // the site reloads on banner button clicks, which can abort the SDK's deferred save
      EVAL_NFL_ONETRUST_ALLOW_ALL: () => {
        window.OneTrust.AllowAll();
        return true;
      },
      EVAL_NFL_ONETRUST_REJECT_ALL: () => {
        window.OneTrust.RejectAll();
        return true;
      },
      EVAL_OSANO_DETECT: () => !!window.Osano?.cm?.dialogOpen,
      EVAL_PANDECTES_TEST: () => document.cookie.includes("_pandectes_gdpr=") && JSON.parse(
        atob(
          document.cookie.split(";").find((s) => s.trim().startsWith("_pandectes_gdpr")).split("=")[1]
        )
      ).status === "deny",
      EVAL_PORSCHE_USERCENTRICS_TEST: () => JSON.parse(localStorage.getItem("uc_settings")).services.some((s) => !s.status),
      EVAL_POVR_GOBACK: () => window.history.back() || true,
      EVAL_PUBTECH_0: () => document.cookie.includes("euconsent-v2") && (document.cookie.match(/.YAAAAAAAAAAA/) || document.cookie.match(/.aAAAAAAAAAAA/) || document.cookie.match(/.YAAACFgAAAAA/)),
      EVAL_SHOPIFY_TEST: () => document.cookie.includes("gdpr_cookie_consent=0") || document.cookie.includes("_tracking_consent=") && JSON.parse(
        decodeURIComponent(
          document.cookie.split(";").find((s) => s.trim().startsWith("_tracking_consent")).split("=")[1]
        )
      ).purposes.a === false,
      EVAL_SKYSCANNER_TEST: () => {
        const value = document.cookie.match(/_ketch_consent_v1_=([^;]+)/)?.[1];
        try {
          return JSON.parse(atob(decodeURIComponent(value))).advertising_and_related_technologies.status === "denied";
        } catch (e) {
          return false;
        }
      },
      EVAL_SIRDATA_UNBLOCK_SCROLL: () => {
        document.documentElement.classList.forEach((cls) => {
          if (cls.startsWith("sd-cmp-")) document.documentElement.classList.remove(cls);
        });
        return true;
      },
      EVAL_SOURCEPOINT_RESTORE_SCROLL: () => {
        const root = document.documentElement;
        const saved = root.dataset.previousScrollY;
        if (saved && saved !== "null") {
          root.dataset.previousScrollY = "null";
          const y = -parseInt(saved, 10);
          if (y > 0 && window.scrollY === 0) {
            const behavior = root.style.scrollBehavior;
            root.style.scrollBehavior = "auto";
            window.scrollTo(0, y);
            root.style.scrollBehavior = behavior;
          }
        }
        window.addEventListener("pagehide", () => {
          if (root.dataset.previousScrollY) root.dataset.previousScrollY = "null";
        });
        return true;
      },
      EVAL_SS_COM_OPT_OUT: () => _gdpr_confirm(false) || true,
      EVAL_SS_COM_TEST: () => /-necessary$/.test(localStorage.getItem("ss_cc")),
      EVAL_STEAMPOWERED_0: () => JSON.parse(
        decodeURIComponent(
          document.cookie.split(";").find((s) => s.trim().startsWith("cookieSettings")).split("=")[1]
        )
      ).preference_state === 2,
      EVAL_TARTEAUCITRON_0: () => tarteaucitron.userInterface.respondAll(false) || true,
      EVAL_TARTEAUCITRON_1: () => tarteaucitron.userInterface.respondAll(true) || true,
      EVAL_TARTEAUCITRON_2: () => document.cookie.match(/tarteaucitron=[^;]*/)?.[0].includes("false"),
      EVAL_TEALIUM_0: () => typeof window.utag !== "undefined" && typeof utag.gdpr === "object",
      EVAL_TEALIUM_1: () => utag.gdpr.setConsentValue(false) || true,
      EVAL_TEALIUM_DONOTSELL: () => utag.gdpr.dns?.setDnsState(false) || true,
      EVAL_TEALIUM_2: () => utag.gdpr.setConsentValue(true) || true,
      EVAL_TEALIUM_3: () => utag.gdpr.getConsentState() !== 1,
      EVAL_TEALIUM_DONOTSELL_CHECK: () => utag.gdpr.dns?.getDnsState() !== 1,
      // 0 means no stored decision; otherwise the user reopened the prompt themselves
      EVAL_TEALIUM_NO_DECISION: () => utag.gdpr.getConsentState() === 0,
      EVAL_TESTCMP_STEP: () => !!document.querySelector("#reject-all"),
      EVAL_TESTCMP_0: () => window.results.results[0] === "button_clicked",
      EVAL_TESTCMP_COSMETIC_0: () => window.results.results[0] === "banner_hidden",
      EVAL_TRANSCEND_POPUP_OPEN: () => {
        if (typeof window.transcend?.getViewState !== "function") return true;
        return !["Hidden", "Closed", "Collapsed"].includes(window.transcend.getViewState());
      },
      // hide through the Transcend API, so the site can still reopen its consent settings
      EVAL_TRANSCEND_HIDE: () => {
        if (typeof window.transcend?.hideConsentManager !== "function") return false;
        window.transcend.hideConsentManager();
        return true;
      },
      // some sites keep the page inert until Transcend emits a closed view state, and re-lock it on in-app navigation
      EVAL_TRANSCEND_HIDE_ON_LOCK: () => {
        if (typeof window.transcend?.hideConsentManager !== "function") return false;
        const isLocked = () => !!document.querySelector("body > [inert]");
        if (isLocked()) window.transcend.hideConsentManager();
        new MutationObserver(() => {
          if (isLocked()) window.transcend.hideConsentManager();
        }).observe(document.body, { attributes: true, attributeFilter: ["inert"], subtree: true });
        return true;
      },
      // Same handler the banner buttons call; which button refuses differs per template.
      EVAL_TRUSTCOMMANDER_BANNER_SHOWN: () => {
        const wrapper = document.getElementById("tc-privacy-wrapper");
        return !!wrapper && getComputedStyle(wrapper).visibility !== "hidden";
      },
      EVAL_TRUSTCOMMANDER_OPTIN: () => {
        if (typeof window.tC?.privacy?.clickBanner !== "function") return false;
        window.tC.privacy.clickBanner("optin");
        return true;
      },
      EVAL_TRUSTCOMMANDER_OPTOUT: () => {
        if (typeof window.tC?.privacy?.clickBanner !== "function") return false;
        window.tC.privacy.clickBanner("optout");
        return true;
      },
      EVAL_USERCENTRICS_API_0: () => typeof UC_UI === "object",
      EVAL_USERCENTRICS_API_1: () => !!UC_UI.closeCMP(),
      EVAL_USERCENTRICS_API_2: () => !!UC_UI.denyAllConsents(),
      EVAL_USERCENTRICS_API_3: () => !!UC_UI.acceptAllConsents(),
      EVAL_USERCENTRICS_API_4: () => !!UC_UI.closeCMP(),
      EVAL_USERCENTRICS_API_5: () => UC_UI.areAllConsentsAccepted() === true,
      EVAL_USERCENTRICS_API_6: () => UC_UI.areAllConsentsAccepted() === false,
      EVAL_WBD_LTP_CLOSE: () => document.querySelector("dialog#ltp-dialog").close() || true,
      EVAL_WBD_LTP_REMOVE_INERT: () => document.querySelectorAll("body > [inert]").forEach((e) => e.removeAttribute("inert")) || true,
      EVAL_ZOHO_TEST: () => localStorage.getItem("zglobal_Acookie_optOut") === "3"
    };
    function getFunctionBody(snippetFunc) {
      const snippetStr = snippetFunc.toString();
      return `(${snippetStr})()`;
    }
    var patternOf = (p) => p instanceof RegExp ? p : p.pattern;
    var BY_CONTINUING_PRIVACY = /(?:by continuing.{0,100}privacy)|(?:privacy.{0,100}by continuing)/gi;
    var USE_OF_COOKIES = /use of cookies/gi;
    var UTILISATION_DES_COOKIES = /utilisation.{0,100}des.{0,100}cookies/gi;
    var ACCEPTEZ_UTILISATION = /acceptez.{0,100}l.{0,100}utilisation/gi;
    var VERWENDUNG_VON_COOKIES = /verwendung.{0,100}von.{0,100}cookies/gi;
    var DE_COOKIE_VERB = /\b(?:nutzen|nutzt|verwenden|verwendet|setzen|setzt|benutzen|benutzt|speichert|platzieren)\b(?: \S+){0,4} cookies\b/gi;
    var GEBRUIK_VAN_COOKIES = /gebruik.{0,100}van.{0,100}cookies/gi;
    var USO_DEI_COOKIE = /\b(?:uso|utilizzo) dei cookies?\b/gi;
    var ANVANDNING_AV_COOKIES = /\b(?:användning|användningen|användandet) av (?:\S+ )?(?:cookies|kakor)\b/gi;
    var DE_THIS_SITE_COOKIES = /\b(?:unsere|diese)[rs]? (?:web)?(?:seite|site)\b.{0,100}cookies/gi;
    var DE_SITE_USES_COOKIES = /\b(?:seite|site)\b.{0,100}\b(?:nutzt|benutzt)\b.{0,100}cookies/gi;
    var DETECT_PATTERNS = [
      // no bare "accept all" / "reject all" labels in any language: page content with bulk actions has them too
      /accept cookies/gi,
      /only necessary cookies/gi,
      // "only necessary" is probably too broad
      /(?:by continuing.{0,100}cookie)|(?:cookie.{0,100}by continuing)/gi,
      /\bby using (?:this|our) (?:web)?site\b.{0,100}cookie/gi,
      // "By clicking 'Accept all', you agree to the storing of cookies …"
      /\bby clicking\b.{0,80}?\byou (?:allow|accept|agree|consent)\w*\b.{0,100}?\b(?:cookies?|technologies)\b/gi,
      // button labels count only with the cookie noun: bare "accept all" / "reject all" also label bulk actions in page content
      /accept all cookies/gi,
      /\breject non-(?:essentials?|necessary)\b/gi,
      /\bwhich (?:types? of )?cookies (?:that )?you (?:accept|allow|want)\b/gi,
      /\b(?:stores?|places?) cookies on your (?:device|computer|browser)\b/gi,
      /\byour consent to (?:collect|use|store|process|set)\b/gi,
      /\byou agree to (?:our |the )?cookie use\b/gi,
      /\bblocking some types of cookies\b/gi,
      // consent management platform footers
      /\bpowered by usercentrics\b|\b(?:realisiert mit|realized with) klaro\b/gi,
      BY_CONTINUING_PRIVACY,
      // up to two qualifiers are common: "optional", "essential", "analytics", "google analytics", "third party", ...
      // singular too, but not "cookie-free"
      /we (?:also )?(?:use|serve)(?: \w+){0,2} cookies?\b(?!-)/gi,
      /\bwe use (?:\S+ )?cookie files\b/gi,
      // consent asked as a question: "can I use cookies to …?", "allow analytics cookies?"
      /\b(?:can|may) (?:i|we) use (?:\S+ ){0,2}cookies\b/gi,
      // first-person notices on single-author sites: "I use cookies to keep the site free"
      /\bi use cookies to\b/gi,
      /\ballow (?:\S+ )?cookies\?/gi,
      /\bcookies and similar tools\b/gi,
      /we are using cookies/gi,
      USE_OF_COOKIES,
      /website uses cookies to enhance your browsing experience/gi,
      // Google's standard notice: "<site> uses cookies from Google to deliver and enhance the quality of its services"
      /uses cookies from google to deliver/gi,
      /(?:this|our) (?:web)?site.{0,100}cookies/gi,
      /cookies (?:and|or) .{0,100} technologies/gi,
      /such as cookies/gi,
      /read more about.{0,100}cookies/gi,
      /consent to.{0,100}cookies/gi,
      /we and our (?:\w+ )?partners.{0,100}cookies/gi,
      /we.{0,100}store.{0,100}information.{0,100}such as.{0,100}cookies/gi,
      /store and\/or access information.{0,100}on a device/gi,
      /personalised ads and content, ad and content measurement/gi,
      // TCF wording: "store and/or access information", "and our partners ask for your consent", "we and our N partners"
      /\b(?:store|stores|storing) and\/or access(?:ing)? information\b/gi,
      /\band our partners ask for your consent\b/gi,
      /\bwe and (?:our|up to) (?:\d+ )?(?:partners|vendors)\b/gi,
      // a partner count, in each language: "our 186 partners", "unseren 107 Partnern", "nuestros 1064 socios"
      /\b(?:our|unseren|onze|nos|nuestros|i nostri) \d{2,4} (?:partners|partnern|partner|partenaires|socios|vendors|fornitori)\b/gi,
      /\b\d{2,4} iab[- ]partner/gi,
      // "technologies like cookies", in each language
      /\btechnolog(?:ies|ien|ieën|ías|ie) (?:like|such as|wie|zoals|como(?: las)?|telles que(?: les)?|come(?: i)?) cookies?\b/gi,
      /\buses (?:\S+ ){0,2}cookies\b/gi,
      // any subject: "X and the page you're visiting use cookies to keep things working"; articles explain cookies this way too
      { pattern: /\buse cookies to (?:keep|measure|show|remember|improve|personali[sz]e|analy[sz]e|understand)\b/gi, input: "popup" },
      /\b(?:like|want) to (?:use|set) (?:\S+ ){0,2}cookies\b/gi,
      /\b(?:optional|additional|non-essential) cookies\b/gi,
      /\bstoring of cookies\b|\bplaced cookies\b/gi,
      /\b(?:store|stores) and access (?:data|information) on your device\b|\baccess and store (?:data|information) on your device\b/gi,
      /\bwe use (?:\S+ ){1,4}cookies\b/gi,
      /\bwe only use (?:\S+ ){0,3}cookies\b/gi,
      // US privacy notices: opt-out sentences, not the footer link labels
      /\byou (?:can|may) opt[- ]out of (?:the |this )?(?:sale|sharing|use|selling)\b/gi,
      /\b(?:if you wish to|to) opt[- ]out of the sale\b/gi,
      /\bthis website or its third[- ]party tools (?:process|use)\b/gi,
      /["“]?(?:share|sell)["”]? or ["“]?(?:sell|share)["”]? (?:your )?(?:personal )?information\b/gi,
      /\bresidents have (?:certain )?rights with regard to the sale\b/gi,
      /\bwe use technologies (?:on this website )?(?:that may )?(?:to )?collect\b/gi,
      /\bwe use third[- ]party tools to collect information\b/gi,
      // pay-or-consent walls
      /\bcontinue reading with advertising\b|\b(?:with|mit) (?:advertising|werbung) (?:and|und) tracking\b/gi,
      /\bconsent and continue\b/gi,
      // preference centres are often in the page but hidden, so popup text only
      { pattern: /\bstore or retrieve information on your browser\b|\bstockées dans votre navigateur ou récupérées\b/gi, input: "popup" },
      /\bwe have cookies\b/gi,
      /\b(?:revoke|withdraw) your consent at any time\b|\beinwilligung jederzeit widerrufen\b/gi,
      /\bwe use (?:[\w-]+ )?analytics (?:to|for)\b|\bwe use google analytics\b.{0,100}\bcookie/gi,
      // short mobile notices: "Cookies for visit statistics."
      { pattern: /\bcookies? for (?:\S+ ){0,2}(?:statistics|statistical|analytics)\b/gi, input: "popup" },
      /\b(?:con|senza) il (?:tuo|vostro) consenso\b/gi,
      /\baccept or (?:reject|decline) (?:all |optional |non-essential )?cookies\b/gi,
      // the consent choice itself, as in FR/IT/ES: "continuer sans accepter"
      /\bcontinue without accepting\b/gi,
      // "choose between essential cookies that are required for the site to work or all cookies"
      /\bcookies (?:that are )?(?:strictly )?(?:required|necessary|needed) for (?:the|this|our) (?:web)?site to (?:work|function)\b/gi,
      // the consent choice itself: "Choose what this site may store and measure"
      { pattern: /\bchoose what (?:this|our) (?:web)?site (?:may|can) (?:store|save)\b/gi, input: "popup" },
      // it might be tempting to add the patterns below, but they cause too many false positives. Don't do it :)
      // /cookies? settings/i,
      // /cookies? preferences/i,
      // FR
      /utilisons.{0,100}des.{0,100}cookies/gi,
      /des.{0,100}cookies.{0,100}pour/gi,
      /retirer.{0,100}votre.{0,100}consentement/gi,
      /et.{0,100}nos.{0,100}partenaires/gi,
      /publicités.{0,100}et.{0,100}du.{0,100}contenu/gi,
      /utilise.{0,100}des.{0,100}cookies/gi,
      /utilisent.{0,100}des.{0,100}cookies/gi,
      /stocker.{0,100}et.{0,100}ou.{0,100}accéder/gi,
      /consentement.{0,100}à.{0,100}tout.{0,100}moment/gi,
      /votre.{0,100}consentement/gi,
      UTILISATION_DES_COOKIES,
      /cookies.{0,100}ou.{0,100}technologies/gi,
      ACCEPTEZ_UTILISATION,
      /continuer sans accepter/gi,
      /(?:refuser|rejeter) tous les cookies/gi,
      // not "je refuse d'…" in a headline
      /je refuse(?! d['’e])/gi,
      /refuser et continuer/gi,
      /\ben cliquant sur\b.{0,80}?\bvous (?:acceptez|consentez)\b.{0,60}?\b(?:cookies|traceurs)\b/gi,
      /\bvous consentez\b.{0,60}\bcookies\b/gi,
      /\baccepter ou refuser (?:\S+ ){0,3}cookies\b/gi,
      /\bles cookies nous (?:sont|permettent|aident)\b/gi,
      /\btraceurs (?:optionnels|publicitaires|non essentiels)\b/gi,
      /seulement nécessaires/gi,
      /je désactive les finalités non essentielles/gi,
      /cookies essentiels uniquement/gi,
      /nécessaires uniquement/gi,
      /\b(?:stocker|stockons) et\/ou (?:accéder|accédons)\b/gi,
      /\bnos partenaires demandent votre consentement\b/gi,
      /\bconsentez à l.utilisation (?:de |des )?cookies\b|\bdépôt (?:de|des) cookies\b/gi,
      /\bles cookies nous permettent\b|\bnos partenaires et nous(?:-mêmes)?\b/gi,
      /\baccepter (?:&|et) fermer\b/gi,
      // up to two qualifiers, as in English: "nous utilisons nos propres cookies", "nous utilisons des cookies tiers"
      /\b(?:on utilise|nous utilisons)(?: \S+){0,2} cookies\b/gi,
      /\ben (?:naviguant|poursuivant)\b.{0,100}cookies/gi,
      /(?:en continuant.{0,100}cookie)|(?:cookie.{0,100}en continuant)/gi,
      /\ben (?:naviguant|poursuivant|continuant)\b.{0,100}confidentialité/gi,
      { pattern: /\bchoisissez ce que (?:ce|notre) site peut (?:enregistrer|stocker)\b/gi, input: "popup" },
      // DE
      /wir.{0,100}verwenden.{0,100}cookies/gi,
      /wir.{0,100}und.{0,100}unsere.{0,100}partner/gi,
      /zugriff auf informationen auf/gi,
      /inhalte.{0,100}messung.{0,100}von.{0,100}werbeleistung.{0,100}und/gi,
      /cookies.{0,100}und.{0,100}andere/gi,
      VERWENDUNG_VON_COOKIES,
      /wir.{0,100}nutzen.{0,100}cookies/gi,
      /verwendet.{0,100}cookies/gi,
      /nutzt.{0,100}cookies/gi,
      /sie.{0,100}können.{0,100}ihre.{0,100}auswahl/gi,
      /und.{0,100}ähnliche.{0,100}technologien/gi,
      /cookies.{0,100}wir.{0,100}verwenden/gi,
      /(?:nur|nicht).{0,100}(?:zusätzliche|essenzielle|funktionale|notwendige|erforderliche).{0,100}(?:cookies|akzeptieren|erlauben|ablehnen)/gi,
      /weiter.{0,100}(?:ohne|mit).{0,100}(?:einwilligung|zustimmung|cookies)/gi,
      /(?:cookies|einwilligung).{0,100}ablehnen/gi,
      /nur funktionale cookies akzeptieren/gi,
      /optionale ablehnen/gi,
      /zustimmung verweigern/gi,
      /\bspeichern und\/oder (?:zugreifen|abrufen)\b/gi,
      /\bunsere partner bitten um ihre zustimmung\b/gi,
      DE_COOKIE_VERB,
      /\b(?:werden|wird) (?:\S+ ){0,3}cookies (?:verwendet|eingesetzt|gesetzt|genutzt)\b/gi,
      /\bcookies? zum einsatz\b|\beinsatz von cookies\b/gi,
      /\beinverstanden\b.{0,60}\bcookies\b|\bcookies\b.{0,80}\beinverstanden\b/gi,
      /\b(?:alle|alles) (?:cookies|optionalen \S+) (?:akzeptieren|zulassen|erlauben|zustimmen)\b/gi,
      /\bzustimmen und weiter\b|\bweiter,? ohne zu (?:akzeptieren|zustimmen)\b/gi,
      /\b(?:einwilligung|zustimmung) (?:zu|zur|in die) (?:\S+ )?cookies\b|\bcookie-(?:zustimmung|einwilligung)\b/gi,
      /\btracking-technologien\b/gi,
      DE_SITE_USES_COOKIES,
      // verb before the subject: "Für die Analyse nutzen wir Cookies"
      /\b(?:verwenden|nutzen|benutzen|setzen) wir\b.{0,100}cookies/gi,
      /\bwir\b.{0,100}\bsetzen\b.{0,100}cookies/gi,
      /\bbenutz(?:t|en)\b.{0,100}cookies/gi,
      /\bdurch die (?:weitere )?nutzung (?:unserer|dieser) (?:webseite|website|seite)\b.{0,100}datenschutz/gi,
      /\bakzeptier\w* (?:du |sie )?(?:die )?verwendung (?:\S+ )?cookies\b/gi,
      /\bmit werbetracking weiterlesen\b|\bweiter mit werbung\b|\bcon tracking e annunci\b/gi,
      // in page text, a footer line such as "Diese Website verwendet Cookies. Mehr erfahren" needs a consent control nearby (see heuristic-negatives.ts)
      DE_THIS_SITE_COOKIES,
      /(?:durch die weitere nutzung.{0,100}cookie)|(?:cookie.{0,100}durch die weitere nutzung)/gi,
      /\b(?:analyse|statistik)-?cookies\b/gi,
      /\b(?:marketing|tracking)-?cookies\b/gi,
      /\bcookies oder (?:andere|ähnliche)/gi,
      // "Wenn Sie auf „Alle akzeptieren“ klicken, stimmen Sie …", "Durch Klicken auf „Alle akzeptieren“ gestatten Sie …"
      /\b(?:indem sie auf|wenn sie auf|durch (?:das )?klicken auf)\b.{0,80}?\b(?:stimmen sie|gestatten sie|willigen sie|erklären sie sich)\b/gi,
      /\bbenötigen wir (?:ihre|deine) (?:einwilligung|zustimmung)\b/gi,
      {
        pattern: /\b(?:einwilligung|zustimmung)\b.{0,60}\b(?:jederzeit|widerrufen)\b|\bmit (?:ihrer|deiner) (?:einwilligung|zustimmung)\b/gi,
        input: "popup"
      },
      /\bwelche cookies sie (?:zulassen|akzeptieren)\b/gi,
      /\bcookies?\b.{0,60}\bauf (?:ihrem|deinem) (?:gerät|endgerät)\b/gi,
      /\bin form von cookies\b|\bblockierung bestimmter arten von cookies\b/gi,
      /\b(?:notwendige|essenzielle|funktionale) cookies\b/gi,
      // innerText can put every word on its own line
      /\bwir\s+(?:verwenden|nutzen|setzen)\s+cookies\b/gi,
      /\bzwecken und anbietern\b/gi,
      /\bweiter ohne akzeptanz\b/gi,
      // NL
      GEBRUIK_VAN_COOKIES,
      /(?:we|wij).{0,100}gebruiken.{0,100}cookies.{0,100}om/gi,
      /cookies.{0,100}en.{0,100}vergelijkbare/gi,
      /cookies.{0,100}(?:afwijzen|weigeren|verwerpen)/gi,
      /alleen.{0,100}noodzakelijke?\b/gi,
      /cookies weigeren/gi,
      /weiger.{0,100}cookies/gi,
      /doorgaan zonder (?:te accepteren|akkoord te gaan)/gi,
      /alleen.{0,100}(?:optionele|functionele|functioneel|noodzakelijke|essentiële|standaard).{0,100}cookies/gi,
      /\b(?:op te slaan en\/of te (?:raadplegen|openen|lezen)|opslaan en\/of (?:openen|raadplegen|lezen)|slaan informatie\b.{0,60}\bop en\/of)\b/gi,
      /\bonze partners vragen om (?:jouw|uw|je) toestemming\b/gi,
      /\bwij en onze (?:\d+ )?partners\b/gi,
      /\b(?:gebruiken|gebruikt|plaatsen|plaatst)\b(?: \S+){0,3} cookies\b/gi,
      /\baccepteer alle cookies\b/gi,
      // Dutch words only: "tracking cookies" and "marketing cookies" are also English prose and footer links
      /\b(?:analytische|functionele|essentiële|noodzakelijke) cookies\b/gi,
      /(?:te blijven gebruiken.{0,100}cookie)|(?:cookie.{0,100}te blijven gebruiken)/gi,
      /cookies.{0,100}beste? (?:mogelijke )?(?:ervaring|gebruikerservaring)/gi,
      /\b(?:we|wij) (?:gebruiken|plaatsen)\b.{0,100}cookies/gi,
      /\bgebruiken (?:we|wij) cookies\b/gi,
      /\bplaatsen van\b.{0,50}cookies/gi,
      /\bte blijven gebruiken\b.{0,100}privacy/gi,
      /\bdoor op\b.{0,60}?\bte klikken\b.{0,40}?\bga(?:at)? (?:u|je) akkoord\b/gi,
      /\balle cookies accepteren\b/gi,
      /\btoestemming voor (?:\S+ ){0,3}cookies\b/gi,
      // Spanish (ES)
      /(si|al) contin[úu]a[sr]?( navegando)?.{0,100} cookie/gi,
      /(usamos|utilizar?|utilizamos)( (tanto|las))?.{0,20}cookie/gi,
      /\b(hacemos|hace) uso de cookies\b/gi,
      /\busa cookies de google\b/gi,
      /acepta.{0,80} uso de cookies/gi,
      /al utilizar nuestro sitio web.{0,80}cookie/gi,
      /almacenar la información en un dispositivo y\/?o acceder a ella/gi,
      /cookie.{0,30} utiliza/gi,
      /cookies propias y de/gi,
      /cookies.{0,80}son necesarias/gi,
      /est[ea] (sitio|página|web)( web)?( también)? (usa|utiliza|requiere del uso de|se sirven|emplea) cookies?/gi,
      /navegando.{0,100}cookie/gi,
      /nosotros y nuestros( \d+)? (socios|proveedores).{0,180} cookies/gi,
      /recopilamos y almacenamos datos de usted y de su dispositivo/gi,
      /utilizamos tecnolog[ií]as como las cookies/gi,
      /\b(?:almacenar|almacenamos) y\/o (?:acceder|accedemos)\b/gi,
      /\bnuestros socios solicitan su consentimiento\b/gi,
      /\b(?:tanto nosotros como|nosotros y) nuestros (?:\d+ )?socios\b/gi,
      /\bcontinuar sin aceptar\b|\bsolo las necesarias\b/gi,
      /\bacept\w* (?:\S+ ){0,3}uso de (?:las )?cookies\b/gi,
      /\bcookies (?:técnicas|analíticas|propias|de terceros|opcionales|necesarias)\b/gi,
      /\blas cookies nos (?:ayudan|permiten)\b/gi,
      /\b(?:instalamos|empleamos)\b(?: \S+){0,4} cookies\b/gi,
      /\bacept(?:a|ar|as)? (?:el uso de |las )?(?:\S+ )?cookies\b|\bnecesitamos usar cookies\b/gi,
      /\bal hacer clic en\b.{0,80}?\bcookies\b/gi,
      /\b(?:aceptar|rechazar) todas las cookies\b/gi,
      /\bestrictamente necesarias\b/gi,
      /\balmacenar o acceder a (?:la )?información\b/gi,
      /\btecnolog[ií]as de seguimiento\b/gi,
      // Polish (PL)
      // examples:
      //  wykorzystuje pliki cookie (uses cookies)
      //  Wykorzystujemy informacje w plikach cookie (We use information in cookies)
      //  akceptujesz użycie ciasteczek (you accept the use of cookies)
      /(używamy|stosujemy|stosuje|wykorzystujemy|wykorzyst(uje|ywane))( są)?.{0,20} plik(i|ów|ach) [„"]?cookie/gi,
      /(używać|używamy).{0,80} (ciasteczek|cookie)/gi,
      /cele przetwarzania twoich danych przez zaufanych partnerów iab/gi,
      /dzięki (plikom cookie|ciasteczkom|cookie)/gi,
      /korzysta.{0,80} plików cookie/gi,
      /korzystamy z technologii, takich jak pliki cookie/gi,
      /korzystamy.{0,50} cookies/gi,
      /niektóre pliki cookies/gi,
      /pliki cookies i pokrewne im technologie umożliwiają poprawne działanie strony i pomagają nam dostosować ofertę do twoich potrzeb/gi,
      /przechowywanie informacji na urządzeniu lub dostęp do nich/gi,
      /przechowywanie plików cookie na swoim urządzeniu/gi,
      /przechowywać i uzyskiwać dostęp do informacji na twoich urządzeniach/gi,
      /przetwarzamy.{0,80} cookie/gi,
      /strona.{0,50} używa (ciasteczek|cookie)/gi,
      /ta strona korzysta z ciasteczek/gi,
      /uzyskujemy dostęp i przechowujemy informacje na urządzeniu/gi,
      // "używa skryptów (np. plików cookie)" (uses scripts (e.g. cookies))
      /używa(?:ją)? (?:\S+ ){0,2}plik[ió]w? cookie/gi,
      /używamy plików.{0,20}cookie/gi,
      /(użyci[ea]|używani[ea]|wykorzystywani[ea]|stosowani[ea]) (ciasteczek|plików cookie)/gi,
      /wykorzystują .{0,100}cookie/gi,
      /za pomocą plików cookies.{0,100} my lub nasi partnerzy/gi,
      /zgodą my i nasi partnerzy możemy wykorzystywać precyzyjne dane geolokalizacyjne i identyfikację/gi,
      // Catalan (CA)
      /cookies pròpies i de tercers/gi,
      /utilitzem galetes/gi,
      /únicament utilitza galetes pròpies amb finalitat tècnica\b/gi,
      /este lloc web utilitza només cookies tècniques necessàries per al seu funcionament/gi,
      /utilitza cookies tècniques,\s*de personalització i anàlisi/gi,
      /utilitzem cookies i altres tecnologies/gi,
      /\b(?:utilitz\w*|fa servir|fem servir|usem)\b(?: \S+){0,3} (?:cookies|galetes)\b/gi,
      // Basque (EU)
      /cookie propio eta hirugarrenenak helburu teknikoarekin erabiltzen ditu/gi,
      /cookie propioak eta hirugarrenen cookieak erabiltzen ditugu/gi,
      /cookie propioak eta hirugarrenenak helburu teknikoarekin erabiltzen ditu/gi,
      /cookie[-\s]*ak erabiltzen ditu/gi,
      /cookieak erabiltzen ditu/gi,
      /guk eta gure \d+ bazkideek cookieak eta identifikadoreak erabiltzen ditugu/gi,
      /norberaren eta hirugarrenen cookie-?ak baino ez ditu erabiltzen/gi,
      /web orri honek cookieak erabiltzen ditu/gi,
      /webgune honek cookie propioak eta hirugarrenen cookie-fitxategiak erabiltzen ditu/gi,
      // Galician (GL)
      /^\s*empregamos cookies propias\b/gi,
      /este portal emprega cookies propias ou de terceiros con fins analíticos/gi,
      // Russian (RU)
      // e.g. "мы используем файлы cookie", "сайт использует куки", "используются технологии cookie"
      // note: \w does not match Cyrillic, so these use explicit character ranges
      /использу[а-яё]*.{0,40}(?:файл[а-яё]*[\s-]+)?(?:cookie|куки)/gi,
      /(?:cookie|куки).{0,40}использу[а-яё]*/gi,
      /(?:использовани[а-яё]*|обраб(?:отк|атыва)[а-яё]*|хранени[а-яё]*).{0,20}(?:файл(?:ов|ы)[\s-]+)?(?:cookie|куки)/gi,
      /технологи[а-яё]*\s+(?:cookie|куки)/gi,
      // e.g. "сайт собирает cookie", "мы применяем файлы cookie", "сохраняем куки на вашем устройстве"
      /(?:собира[а-яё]*|сбор|применя[а-яё]*|сохраня[а-яё]*|размеща[а-яё]*|устанавлива[а-яё]*).{0,30}(?:файл[а-яё]*[\s-]+)?(?:cookie|куки)/gi,
      // "файлы cookie" / "cookie-файлы" / "куки-файлы" in any phrasing
      /(?:файл[а-яё]*[\s-]+(?:cookie|куки)|(?:cookie|куки)[\s-]+файл[а-яё]*)/gi,
      // cookies described without the word: "файлов, сохраняемых в браузере пользователя"
      /файл[а-яё]*,?\s+(?:сохраня[а-яё]*|хран[а-яё]*)[а-яё\s]{0,30}браузер/gi,
      // e.g. "продолжая работу, ты принимаешь cookie", "вы принимаете куки"
      /продолжая.{0,100}(?:cookie|куки)/gi,
      /принима[а-яё]*\s+(?:cookie|куки)/gi,
      // Italian (IT)
      // e.g. "usiamo i cookie", "utilizziamo cookie tecnici", "questo sito utilizza i cookie", "noi e i nostri partner utilizziamo i cookie"
      /(?:usiamo|utilizziamo).{0,20}cookie/gi,
      /sito.{0,50}(?:usa|utilizza).{0,20}cookie/gi,
      /noi e i nostri.{0,20}partner.{0,100}cookie/gi,
      /\b(?:utilizziamo|usiamo|impieghiamo|installiamo)\b(?: \S+){0,3} cookies?\b/gi,
      /\b(?:utilizza|utilizzano|usa|usano|impiega|installa|fa uso di)\b(?: \S+){0,3} cookies?\b/gi,
      /\bcookies? (?:tecnici|di profilazione|di terze parti|analitici|statistici|di marketing)\b/gi,
      /\b(?:acconsent|accett)\w*\b.{0,40}\b(?:uso|utilizzo|installazione)\b.{0,15}\bcookies?\b/gi,
      /\b(?:continuando|proseguendo)(?: la| nella)? navigazione\b.{0,80}\b(?:accett|acconsent)\w*/gi,
      /\b(?:continua|prosegui|chiudi) senza accettare\b/gi,
      /\brifiuta e abbonati\b/gi,
      /\bconsenso (?:all.(?:uso|utilizzo) (?:dei |di )?)?cookies?\b/gi,
      /\b(?:insieme ai|con i) nostri (?:\d+ )?partner\b/gi,
      /\bterze parti selezionate\b/gi,
      /\b(?:archiviare|archiviamo|memorizzare|memorizziamo) e\/o (?:accedere|accediamo)\b/gi,
      USO_DEI_COOKIE,
      /\butilizz\w*\b.{0,30}cookie/gi,
      /\b(?:questo|il nostro) sito\b.{0,100}cookie/gi,
      /\bcookie\b.{0,30}\btecnologie (?:simili|analoghe)\b/gi,
      /\bcliccando su\b.{0,80}?\bcookie/gi,
      /\b(?:accetta|rifiuta) tutti i cookie/gi,
      // TCF: "noi e i nostri partner archiviamo …", "… potremmo utilizzare dati di localizzazione", not "partner commerciali"
      /\bnoi e i nostri (?:\d+ )?partner (?:archivia\w*|memorizz\w*|potremmo|trattiamo)\b/gi,
      /\bcookies? (?:essenziali|necessari)\b/gi,
      // Swedish (SV)
      // e.g. "vi använder cookies", "vi använder spårningstekniker såsom cookies", "webbplatsen använder kakor"
      /(?:vi|webbplatsen|webbplats|sajten|sidan)\s+använder.{0,60}(?:cookies|kakor)/gi,
      // any subject and inverted order: "Svenska kraftnät använder kakor", "använder vi också cookies", "vill använda cookies",
      // "vi sätter inga egna cookies"
      /\b(?:använd(?:er|a)|sätter|nyttjar) (?:vi |sig av |oss av )?(?:\S+ ){0,3}(?:cookies|kakor)\b/gi,
      // passive: "på webbplatsen används kakor", "kakor används för att …"
      /\banvänds (?:\S+ ){0,2}(?:cookies|kakor)\b|\b(?:cookies|kakor)\b.{0,60}\banvänds\b/gi,
      ANVANDNING_AV_COOKIES,
      /\b(?:godkänn|accepter|tillåt)\S* (?:\S+ ){0,4}(?:cookies|kakor)\b|\b(?:cookies|kakor) (?:som )?du tillåter\b/gi,
      // a button or "… nödvändiga kakor", not "endast nödvändiga resurser"
      /\b(?:endast|bara|enbart) nödvändiga(?: (?:cookies|kakor))?(?![ \t]*[\wåäö])/gi,
      // TCF wording
      /\blagra och\/eller (?:få åtkomst till|komma åt) information\b/gi,
      /\b(?:dess|våra) partners?\b.{0,100}\b(?:cookies|kakor)\b/gi,
      /\btekniker (?:såsom|som) (?:cookies|kakor)\b/gi,
      // Japanese (JA)
      // e.g. "当サイトはCookieを使用しています", "クッキー（Cookie）を利用しています"
      /(?:cookie|クッキー).{0,20}を(?:使用|利用)/gi,
      // e.g. "閲覧履歴を外部サービスに送信"
      /(?:閲覧履歴|端末情報|利用者情報).{0,30}を外部(?:サービス|事業者|に|へ)/gi,
      // Chinese (ZH), traditional and simplified
      // e.g. "我們使用Cookies為您提供更好的體驗", "本网站使用 cookie", "我们利用cookies和类似的技术"
      /(?:我們|我们|網站|网站|本站)(?:會|会)?(?:使用|利用)\s?cookies?/gi,
      // Danish (DA)
      // e.g. "vi bruger cookies", "hjemmesiden bruger cookies til at ...", "vi bruger nødvendige sessionscookies", "vi bruger vores egne og tredjepartscookies"
      /\b(?:bruger|anvender|benytter) (?:\S+ ){0,3}?\S*cookies\b/gi,
      // Norwegian (NO)
      // e.g. "vi bruker informasjonskapsler", "kan vi bruke valgfrie informasjonskapsler", "nettstedet bruker cookies"
      /\b(?:vi|nettstedet|nettsiden|siden)\s+bruker?\s.{0,60}?(?:informasjonskapsler|cookies)/gi,
      /\bvi benytter(?: \S+)? (?:cookies|informasjonskapsler)\b/gi,
      /\bbruk av (?:cookies|informasjonskapsler)\b/gi,
      // Turkish (TR): the verb comes last, hence the long gap; [ıI]/[iİ] match capitals, where the i flag pairs neither
      // e.g. "çerezler kullanıyoruz", "tanımlama bilgilerini ... için kullanıyoruz"; the verb endings skip "Kullanım Koşulları"
      /(?:çerez|cookie|tan[ıI]mlama b[iİ]lg[iİ])[^.]{0,200}(?:kullan|yararlan|faydalan)(?:[ıI]yor|makta|[ıI]lmakta|[ıI]l[ıI]yor|[ıI]l[ıI]r|[ıI]r)/gi,
      // e.g. "kullandığımız çerezler"
      /kulland[ıI]ğ[ıI]m[ıI]z (?:çerez|cookie|tan[ıI]mlama b[iİ]lg[iİ])/gi,
      // e.g. "Detaylı bilgi için Çerez Politikamızı inceleyebilirsiniz", "çerez aydınlatma metninden ulaşabilirsiniz"
      /çerez (?:pol[iİ]t[iİ]ka|ayd[ıI]nlatma)[^.]{0,40}(?:[iİ]ncele|ula[şŞ]|oku)/gi,
      // Greek (EL); accented vowels are matched with and without tonos, since all-caps Greek drops it
      // e.g. "χρησιμοποιούμε cookies", "η ιστοσελίδα χρησιμοποιεί cookies", "χρησιμοποιεί αρχεία cookie"
      /χρησιμοποι\S{0,6}\s(?:\S+\s){0,3}?(?:cookies?|μπισκ[οό]τα)/gi,
      // e.g. "cookies και άλλες παρόμοιες τεχνολογίες"
      /(?:cookies?|μπισκ[οό]τα).{0,40}παρ[οό]μοιε[σς]\s+τεχνολογ/gi,
      /συγκατ[αά]θεσ[ηή].{0,60}(?:cookies?|μπισκ[οό]τ)/gi,
      /αποδοχ[ηή]\s+[οό]λων/gi,
      /απ[οό]ρριψη\s+[οό]λων/gi,
      // Arabic "we use cookies" / "this site uses cookies"
      /(?:نستخدم|يستخدم (?:هذا الموقع|موقعنا)) (?:\S+ ){0,2}(?:ملفات تعريف الارتباط|الكوكيز)/g
    ];
    var REJECT_PATTERNS_ENGLISH = [
      // e.g. "reject", "reject all", "reject all cookies", "reject cookie", "deny all", "refuse cookies", "decline", "disallow cookies",
      // "reject non-essential cookies", "reject unnecessary cookies", "reject all but necessary", "reject all and close"
      // note that "reject and subscribe" and "reject and pay" are excluded via BUTTON_NEVER_MATCH_PATTERNS
      /^\s*(no,?\s*)?(i\s+)?(reject|deny|refuse|decline|disable|disallow)\s*(all)?\s*(but|except)?\s*(non[- ]?essentials?|un(necessary|required)|optional|additional|targeting|analytics|marketing|non[- ]?necessary|extra|tracking|advertising|necessary|essential)?\s*(cookies?)?\s*(and\s+close)?\s*$/is,
      // e.g. "i do not accept", "do not accept cookies", "i do not accept the use of cookies", "do not allow cookies", "dont allow"
      /^\s*(no,?\s*)?(i\s+)?(do\s+not|dont)\s+(accept|allow)\s*(the\s+use\s+of\s+)?(any\s+)?(cookies)?\s*$/is,
      // e.g. "continue without accepting", "continue without agreeing", "continue without agreeing →"
      /^\s*(continue|proceed|continue\s+browsing)\s+without\s+(accepting|agreeing|consent|cookies|tracking)(\s*→)?\s*$/is,
      // essential/necessary/functional-only, e.g. "essential cookies only", "accept only essential cookies",
      // "allow necessary cookies continue", "use essential cookies only", "functional only", "essential only cookies", "i confirm necessary",
      // "proceed with necessary cookies only"
      /^\s*(i\s+)?(want\s+to\s+)?(only\s+)?(use|accept|allow|keep|enable|choose|continue\s+with|proceed\s+with|i\s+confirm)\s*(only\s+)?(strictly\s+)?(necessary|essential|essentials|functional|required|minimal)\s*(cookies)?\s*(continue|only)?\s*$/is,
      /^\s*(i\s+)?(want\s+to\s+)?only\s+(strictly\s+)?(necessary|essential|essentials|functional|required|minimal)\s*(cookies)?\s*(continue|only)?\s*$/is,
      /^\s*(strictly\s+)?(necessary|essential|essentials|functional|required|minimal)\s+((cookies\s+)?only|only\s+cookies)\s*$/is,
      // e.g. "do not sell or share my personal information", "do not share my personal information", "opt out of sale ..." (CCPA),
      // "reject – do not share/sell" (the slash is stripped)
      // "do not sell page" is a link; "do not sellcookie settings" is two concatenated buttons
      /do\s+not\s+sell(?!\s*(page|cookie settings))|do\s+not\s+share\s*(or\s+|and\s+)?sell|do\s+not\s+share\s+my\s+(personal\s+)?(information|info|data)|opt\s+out\s+of\s+sale/is,
      // e.g. "opt-out of sale/share or targeted advertising", "opt-out of advertising/social media cookies"
      /^opt[ -]?out of /is,
      // e.g. "reject all except strictly necessary", "reject all (except necessary cookies)"
      /except\s+(strictly\s+)?necessary/is,
      // e.g. "disagree", "i disagree", "disagree and close"
      /^(i\s+)?disagree\s*(and\s+close)?$/i,
      "no",
      /^no,? thank(s| you)$/is,
      // e.g. "no cookies", "no cookies for me, thanks", "rather not", "no, rather not"
      /^no,?\s+cookies(\s+for\s+me)?(,?\s*thank(s| you))?$/is,
      /^(no,?\s+)?rather not$/is,
      /^opt[ -]out$/is,
      "dont enable",
      "i do not agree"
    ];
    var REJECT_PATTERNS_DUTCH = [
      // weigeren / afwijzen / verwerpen (reject verbs, any position)
      /weiger|afwijz|verwerp/is,
      // "wijs (alles/ze) af" (reject verb with split particle)
      /wijs\b.*\baf\b/is,
      // "alleen/enkel/uitsluitend ... (noodzakelijk|functioneel|essentieel|...)"
      /(^|\s)(alleen|enkel|uitsluitend)\s+.{0,20}(noodzakelijk|functione|essenti|vereiste|verplichte|strikt|minimale|basis|basic|standaard)/is,
      // essential/necessary-only nouns
      /^\s*(accepteer\s+|aanvaard\s+|gebruik\s+|sta\s+|ik wil\s+)?(alleen\s+|enkel\s+|uitsluitend\s+|strikt\s+)?(de\s+)?(noodzakelijke?|functionele?|functioneel|essentiële|essentieel|vereiste|verplichte|minimale|basiscookies|basis|standaard)\s*(cookies?)?\s*(accepteren|toestaan|aanvaarden)?\s*$/is,
      // continue without accepting / consent
      /(doorgaan|ga door|ga verder|verder)\s+.{0,15}(zonder|aanvaard)/is,
      // "nee" refusals (but not "nee, sluiten" → acknowledge)
      /^nee(,?\s+(bedankt|dank je|dankje|liever niet|liever geen cookies|geen persoonlijke cookies|geen cookies.*|weigeren?))?$/is,
      "niet accepteren",
      "niet akkoord",
      "ik ga niet akkoord",
      "liever niet",
      "geen cookies toestaan",
      "liever geen cookies",
      "functioneel altijd actief",
      // e.g. "ik accepteer geen cookies", "nee, ik wil geen optimale cookies"
      /^(nee,?\s+)?(ik\s+)?(wil|accepteer|aanvaard)\s+geen\s+(\S+\s+)?cookies$/is
    ];
    var REJECT_PATTERNS_FRENCH = [
      // refuser / rejeter / interdire / décliner (reject verbs, any position)
      // "refuser et s'abonner" / "refuser et payer" are excluded via BUTTON_NEVER_MATCH_PATTERNS
      // skip English prose such as "cookies that you can refuse"
      /^(?!.*\bcan refuse\b)(.*\s)?(refus|rejet|rejeter|interdire|interdis|déclin|declin)/is,
      // only necessary / essential / technical / functional
      /^(?=.*(cookie|nécessaire|essentiel|techni|requis|obligatoire|fonctionnel|indispensable|sdk)).*(uniquement|seulement|indispensable|strictement nécessaire|que les cookies\s+(nécessaires|techniques|essentiels|indispensables|fonctionnels))/is,
      // continue/proceed without accepting; refuse everything; disable purposes
      /(sans accepter|ne pas accepter|je naccepte rien|je désactive)/is,
      // "non" / "non, merci"
      /^non(,?\s+merci\.?)?$/is
    ];
    var REJECT_PATTERNS_GERMAN = [
      // "... ablehnen" / "ablehnen ..." (reject/decline). Exclude the settings-list phrase "einstell(ungen|en) oder ablehnen".
      /^(?!einstell(ungen|en) oder ablehnen$).*ablehnen/is,
      // verweigern / verweigere / verweigert (refuse)
      /verweiger/is,
      // essential/necessary/functional-only variants (accepting only necessary → reject)
      /^\s*(nur|ausschließlich|lediglich|weiter\s+mit|mit|akzeptiere?n?|unbedingt|es\s+werden\s+nur)?\s*(technisch\s+)?(notwendige?[nrs]?|essenzielle?[nrs]?|essentielle?[nrs]?|erforderliche?[nrs]?|funktionale?[nrs]?|funktionelle?[nrs]?|wesentliche?[nrs]?)\s*(cookies?|technologien|funktionscookies|dienste)?\s*(akzeptieren|erlauben|zulassen|verwenden|annehmen|setzen|speichern|zustimmen|auswählen)?\.?\s*$/is,
      // continue with only necessary/functional cookies
      /^(weiter\s+|nur\s+)?mit\s+(nur\s+|ausschließlich\s+|lediglich\s+)?(den\s+)?(technisch\s+)?(notwendigen|essenziellen|essentiellen|erforderlichen|funktionalen|funktionellen)\s+(cookies\s+)?fortfahren\.?$/is,
      // continue without consent
      /(^|\s)(ohne\s+(zu\s+)?(einwilligung|zustimmung|einverständnis|annahme|annehmen|akzeptanz|akzeptieren)|(weiter|fortfahren)\s+ohne)/is,
      // negations / refusals not covered by the regexes above
      "nein, danke",
      "nein, bitte nicht",
      "nein, ich stimme nicht zu",
      "nicht zustimmen",
      "nicht einverstanden",
      "ich lehne ab",
      "mit erforderlichen einstellungen fortfahren"
    ];
    var REJECT_PATTERNS_ITALIAN = [
      // rifiuta / rifiutare / rifiuto / nega / negare / blocca (reject verbs)
      /(^|\s)(rifiut|neg(a|are|hi)|blocca i cookie)/is,
      // accept/use only necessary / essential / technical
      /^\s*(accetta|accettare|usa|installa|consenti|chiudi e prosegui( solo con)?)?\s*(solo|soltanto|unicamente)?\s*(i\s+|gli\s+)?(cookies?\s+)?(strettamente\s+)?(necessari|necessary|essenziali|tecnici|di navigazione)\s*(necessari|tecnici|essenziali)?\s*$/is,
      // continue without accepting
      /continua(re)? senza accettare/is,
      "non accetto"
    ];
    var REJECT_PATTERNS_BRAZILIAN_PORTUGUESE = [
      // (deny)
      /^\s*(rejeitar|rejeito|recusar|recuso|desativar|bloquear|negar|não\s*aceito|não \s*aceitar)\s*$/is,
      // (proceed) (without accepting)
      /^\s*(continuar|prosseguir|seguir)\s*(sem\s*aceitar)\s*$/is,
      // (deny) (everything) (optional)
      /^\s*(rejeitar|rejeito|recusar|recuso|desativar|bloquear|negar|não\s*aceito|não \s*aceitar)\s*(tudo|o)?\s*(opcional|(não[-\s](essencial|funcional|obrigatório|necessário)))?\s*$/is,
      // (deny) (all) (the) (optional) (cookies)
      /^\s*(rejeitar|rejeito|recusar|recuso|desativar|bloquear|negar|não\s*aceito|não \s*aceitar)\s*(todos)?\s*(os)?\s*(cookies)?\s*(opcionais|(não[-\s](essenciais|funcionais|obrigatórios|necessários)))?\s*$/is,
      // (accept) (only) (the) (essential)
      /^\s*(aceitar|utilizar)?\s*(apenas|somente|só)?\s*(o)?\s*(essencial|funcional|obrigatório|necessário)\s*$/is,
      // (accept) (only) (the) (essential) (cookies)
      /^\s*(aceitar|utilizar)?\s*(apenas|somente|só)?\s*(os)?\s*(cookies)?\s*(essenciais|funcionais|obrigatórios|necessários)\s*$/is
    ];
    var REJECT_PATTERNS_SPANISH = [
      // rechazar / denegar / declinar / negar (reject verbs, any position)
      // "rechazar y pagar" / "rechazar y suscribirse" are excluded via BUTTON_NEVER_MATCH_PATTERNS
      /(^|\s)(rechaz|recház|deneg|negar|declin)/is,
      // accept/allow/use (only) necessary / essential / technical / functional / own
      /^\s*(aceptar?|acepta|permitir|permite|usar|utilizar)?\s*(solo|sólo|només|únicamente)?\s*(las?\s+|los\s+)?(cookies?\s+)?(estrictamente\s+)?(necesari\w*|esencial\w*|imprescindibl\w*|técnic\w*|obligatori\w*|funcional\w*|propias)\s*$/is,
      // "solo/sólo/no, sólo ... necessary/essential"
      /^(no,?\s+)?(solo|sólo|només)\s+(usar\s+|las?\s+|los\s+|lo\s+)?.{0,20}(necesari|esencial|estrictamente)/is,
      // refusals / opt-outs
      /^(no acept|no consentir|no permitir|no estoy de acuerdo|no,? gracias|sin consentimiento|continuar sin aceptar|prefiero rechazarlas|descartar todas)/is,
      "acceptar nom\xE9s les necess\xE0ries",
      "nom\xE9s sutilitzen cookies quan \xE9s necessari",
      "pulsa aqu\xED para desactivar las cookies opcionales"
    ];
    var REJECT_PATTERNS_SWEDISH = [
      // avvisa / avböj / neka / förneka (reject verbs)
      /(^|\s)(avvisa|avböj|neka|nekar|förneka)/is,
      // (allow/accept/use) only necessary cookies/kakor
      /(bara|endast|enbart)\s+nödvändig/is,
      // "godkänn/acceptera/använd/tillåt (bara/endast/enbart) nödvändiga (cookies/kakor)"
      /^(ok,?\s+|nej,?\s+)?(jag\s+)?(godkänn\w*|godta|acceptera\w*|använd\w*|tillåt|spara)?\s*(bara|endast|enbart)?\s*(strikt\s+)?nödvändiga?t?( (cookies|kakor|tjänster))?\.?$/is,
      // continue without accepting
      /fortsätt utan att (acceptera|godkänna)/is,
      /strikt nödvändig/is,
      "till\xE5t inte cookies",
      "jag accepterar endast grundl\xE4ggande kakor"
    ];
    var REJECT_PATTERNS_DANISH = [
      // afvis / afvis alle / afvis alle cookies (reject verbs)
      /(^|\s)afvis/is,
      // (accept/allow) only necessary cookies
      /^(accepter\s+|tillad\s+)?(kun|udelukkende)\s+(strengt\s+)?nødvendige( cookies)?$/is,
      // "nej tak" (no thanks), e.g. "du kan sige nej tak til statistik"
      /^nej(,?\s+tak)?$/is,
      /^(du kan )?(sige )?nej,? tak til \S+$/is
    ];
    var REJECT_PATTERNS_NORWEGIAN = [
      // avvis / avslå (reject verbs), not the status "avslått" (rejected)
      /(^|\s)(avvis|avslå)(\s|$)/is,
      // (accept/allow/use) only necessary cookies
      /^(godta\s+|tillat\s+|aksepter\s+|bruk\s+)?(kun|bare)\s+(strengt\s+)?nødvendige( (informasjonskapsler|cookies))?$/is,
      // "nei" / "nei takk" (no thanks)
      /^nei(,?\s+takk)?$/is
    ];
    var REJECT_PATTERNS_GREEK = [
      // απόρριψη / απορρίπτω / απόρριψε (reject); not "απόρρητο" (privacy)
      /(^|\s)απ[οό]ρρ[ιί](ψ|πτ)/is,
      /^[αά]ρνηση/is,
      // (accept) only necessary / mandatory / functional, e.g. "αποδοχή υποχρεωτικών", "μόνο τα απαραίτητα cookies"
      /^(αποδοχ[ηή]\s+|αποδ[εέ]χομαι\s+|επιτρ[εέ]ψτε\s+)?(μ[οό]νο\s+)?(των\s+|τα\s+)?(απαρα[ιί]τητ\S*|υποχρεωτικ\S*|αναγκα[ιί]\S*|λειτουργικ\S*|τεχνικ\S*)(\s+(cookies?|μπισκ[οό]τα))?$/is,
      // continue without accepting / consent
      /^συν[εέ]χεια\s+χωρ[ιί][σς]\s+(αποδοχ|συγκατ[αά]θεση)/is,
      // refusals: "δεν αποδέχομαι", "δε συμφωνώ", "όχι, ευχαριστώ"
      /^δεν?\s+(αποδ[εέ]χομαι|συμφων[ωώ]|συναιν[ωώ])/is,
      /^[οό]χι(,?\s+ευχαριστ[ωώ])?$/is
    ];
    var REJECT_PATTERNS_CATALAN = [
      /(^|\s)rebutj/is,
      "no accepto",
      "no, gr\xE0cies",
      // accept/allow/use (only) necessary / essential / technical / functional
      /^\s*(acceptar?|accepto|permetre|utilitzar|usar)?\s*(només|sols|únicament)?\s*(les\s+|els\s+)?(galetes\s+|cookies?\s+)?(estrictament\s+)?(necess[aà]ri\w*|essencial\w*|tècni\w*|funcional\w*|imprescindibles)\s*$/is,
      // continue without accepting
      /^continuar sense acceptar/is
    ];
    var REJECT_PATTERNS_GALICIAN = [/(^|\s)rexeitar/is];
    var REJECT_PATTERNS_BASQUE = [/(^|\s)(baztertu|ukatu)/is];
    var REJECT_PATTERNS_PORTUGUESE = [/^aceitar apenas cookies essenciais\.$/];
    var REJECT_PATTERNS_CZECH = ["povolit pouze nezbytn\xE9 cookie"];
    var REJECT_PATTERNS_POLISH = [
      // odrzuć / odrzucam / odmawiam / rezygnuję / blokuj wszystkie (reject verbs)
      /odrzu(ć|cam|cenie|cać|canie|cić)|odmaw|odmowa|odmów|rezygnuj|blokuj wszystk/is,
      // (accept) only necessary / required
      /(^|\s)tylko\s+(bezwzględnie\s+)?(niezbędn\w*|wymagan\w*|konieczne)/is,
      /(akceptuj|akceptuję|zaakceptuj|zatwierdź|potwierdzam|zezwól)\s+(tylko\s+)?(na\s+)?(niezbędn\w*|wymagan\w*|konieczne)/is,
      /korzystaj wyłącznie z niezbędn/is,
      // continue without accepting / consent
      /kontynuuj bez (akceptacj|akceptowani|wyrażania zgody)/is,
      // refusals
      /nie (akceptuję|zgadzam|wyrażam zgody|wyrażaj zgody|zezwalaj|potwierdzam)/is,
      /^nie(,?\s+(dziękuję|nie zgadzam.*))?$/is,
      "niezb\u0119dne",
      "niezb\u0119dne pliki cookie",
      /^funkcjonalne pliki cookie \(wymagane\)$/
    ];
    var REJECT_PATTERNS_RUSSIAN = [
      // отклонить / отказаться / запретить (reject verbs); \w does not match Cyrillic
      /(^|\s)(отклон[а-яё]*|отказ[а-яё]*|откаж[а-яё]*|запрет[а-яё]*|запрещ[а-яё]*)/is,
      // "только необходимые (файлы cookie)" / "принять только необходимые куки"
      /^\s*(принять\s+|принима[а-яё]+\s+|разрешить\s+|использовать\s+|оставить\s+)?(только|лишь)\s+(строго\s+)?(необходим[а-яё]+|нужн[а-яё]+|обязательн[а-яё]+|техническ[а-яё]+|функциональн[а-яё]+)(\s+файл[а-яё]*)?([\s-]+(cookie|куки)([\s-]+файл[а-яё]*)?)?\s*$/is,
      // refusals: "не принимаю", "не согласен", "не соглашаюсь", "нет, спасибо"
      /^\s*(не\s+(принима[а-яё]+|соглас[а-яё]+|разреша[а-яё]+|хочу)|нет(,?\s+спасибо)?)\s*$/is
    ];
    var REJECT_PATTERNS_TURKISH = [
      // e.g. "tümünü reddet", "isteğe bağlı çerezleri reddet"; [ıi] because text in capitals lowercases I to i
      /^((tümünü|hepsini|tüm çerezleri|çerezleri|isteğe bağl[ıi] çerezleri|zorunlu olmayan çerezleri) )?reddet( ve kapat)?$/,
      "reddediyorum",
      "kabul etmiyorum"
    ];
    var REJECT_PATTERNS_INDONESIAN = ["tolak cookie"];
    var REJECT_PATTERNS_JAPANESE = [
      // e.g. "拒否", "すべて拒否", "全て拒否する", "cookieを拒否"
      /^(すべて|全て)?\s?(の)?(cookie|クッキー)?\s?(を)?拒否(する)?$/i,
      "\u540C\u610F\u3057\u306A\u3044",
      "\u540C\u610F\u3057\u307E\u305B\u3093"
    ];
    var REJECT_PATTERNS_CHINESE = [
      // e.g. "拒绝", "拒绝所有", "全部拒绝", "拒絕所有 cookie"
      /^(全部|所有)?拒[绝絕](全部|所有)?\s?(cookies?)?$/
    ];
    var REJECT_PATTERNS_ARABIC = [
      // "رفض" / "رفض الكل" / "رفض جميع ملفات تعريف الارتباط" (reject (all) (cookies)); \u0651 is an optional shadda
      /^(رفض|ارفض)( (الكل\u0651?|الجميع|جميع ملفات تعريف الارتباط|ملفات تعريف الارتباط))?$/,
      // "الضرورية فقط" / "قبول الضرورية فقط" / "ملفات تعريف الارتباط الضرورية فقط" (necessary only)
      /^((قبول|السماح ب) ?)?(ملفات تعريف الارتباط )?(الضرورية|الضروري) فقط$/
    ];
    var REJECT_PATTERNS = [
      ...REJECT_PATTERNS_ENGLISH,
      ...REJECT_PATTERNS_DUTCH,
      ...REJECT_PATTERNS_FRENCH,
      ...REJECT_PATTERNS_GERMAN,
      ...REJECT_PATTERNS_ITALIAN,
      ...REJECT_PATTERNS_BRAZILIAN_PORTUGUESE,
      ...REJECT_PATTERNS_SPANISH,
      ...REJECT_PATTERNS_SWEDISH,
      ...REJECT_PATTERNS_DANISH,
      ...REJECT_PATTERNS_NORWEGIAN,
      ...REJECT_PATTERNS_GREEK,
      ...REJECT_PATTERNS_CATALAN,
      ...REJECT_PATTERNS_GALICIAN,
      ...REJECT_PATTERNS_BASQUE,
      ...REJECT_PATTERNS_PORTUGUESE,
      ...REJECT_PATTERNS_CZECH,
      ...REJECT_PATTERNS_POLISH,
      ...REJECT_PATTERNS_RUSSIAN,
      ...REJECT_PATTERNS_TURKISH,
      ...REJECT_PATTERNS_INDONESIAN,
      ...REJECT_PATTERNS_JAPANESE,
      ...REJECT_PATTERNS_CHINESE,
      ...REJECT_PATTERNS_ARABIC
    ];
    var BUTTON_NEVER_MATCH_PATTERNS = [
      // text of several concatenated buttons, or popup body text rather than a button
      /accept all.*reject all|reject all.*accept all/is,
      /^.{300,}$/s,
      /pay|subscribe/is,
      /abonneer/is,
      /abonnier/is,
      /abonner/is,
      /abbonati/is,
      /iscriviti/is,
      /abbonare/is,
      /iscrivere/is,
      /sostienici/is,
      /suscribir/is,
      // Spanish (ES)
      /^abandonar este sitio$/,
      /suscribo/,
      /^accede gratis con cookies publicitarias$/,
      /pagar/,
      /suscríbete/,
      /sin cookies .{0,10}euro/s,
      // Polish (PL)
      /subskrybuj|subskrypcj/,
      // Russian (RU): paywall/subscription wording, e.g. "отказаться от подписки", "оплатить"
      /подписатьс|подписк|оплатит|оплачива/is
    ];
    var SETTINGS_PATTERNS = [
      // Multilingual "open customization" patterns: a customization verb next to a
      // cookie/preference/settings/options/details/purposes noun (both word orders).
      // The negative lookahead avoids policy links and save/confirm/accept phrases (those are accept/acknowledge/other).
      /^(?!.*\b(policy|policies|notice|statement|impressum|\w*richtlinie\w*|\w*erklärung|page|beschrijving|privacy$|beleid|politique|política|polityk|speichern|guardar|opslaan|zapisz|enregistrer|sauvegarder|bevestig|bestätig|confirm|save|submit|akzeptier|accept|zaakcept)\b)(customi[sz]e|manage|adjust|configure|personali[sz]e|let me choose|edit|change|set|select|view|see|review|update|open|show|choose|anpassen|verwalten|konfigurieren|bearbeiten|öffnen|anzeigen|einblenden|einstellen|festlegen|auswählen|wählen|aanpassen|beheren|instellen|wijzig\w*|personaliseren|personaliseer|kies|bekijk|toon|personnaliser|paramétrer|gérer|configurer|choisir|afficher|définir|modifier|configurar|personalizar|gestionar|administrar|ajustar|seleccionar|modificar|establecer|dostosuj|zarządzaj|personalizuj|ustaw\w*|zmień|pokaż|wybierz)(?!\w).{0,20}(cookies?|preferences?|settings?|options?|choices?|controls?|details?|purposes?|services?|consent|einstellung\w*|optionen|präferenzen|einzelheiten|zwecke|dienste|datenschutz\w*|auswahl|voorkeur\w*|instelling\w*|opties|diensten|préférences|paramètres|réglages|choix|détails|finalités|témoins|preferencia\w*|opciones|ajustes|configuraci\w*|detalles|servicios|elección|preferencj\w*|ustawie\w*|opcje|szczegół\w*|cele|galetes)\b/is,
      /^(?!.*\b(policy|policies|notice|statement|impressum|\w*richtlinie\w*|\w*erklärung|page|beschrijving|privacy$|beleid|politique|política|polityk|speichern|guardar|opslaan|zapisz|enregistrer|sauvegarder|bevestig|bestätig|confirm|save|submit|akzeptier|accept|zaakcept)\b)(cookies?|preferences?|settings?|options?|choices?|controls?|details?|purposes?|services?|consent|einstellung\w*|optionen|präferenzen|einzelheiten|zwecke|dienste|datenschutz\w*|auswahl|voorkeur\w*|instelling\w*|opties|diensten|préférences|paramètres|réglages|choix|détails|finalités|témoins|preferencia\w*|opciones|ajustes|configuraci\w*|detalles|servicios|elección|preferencj\w*|ustawie\w*|opcje|szczegół\w*|cele|galetes)\b(.{0,14}\W)?(customi[sz]e|manage|adjust|configure|personali[sz]e|let me choose|edit|change|set|select|view|see|review|update|open|show|choose|anpassen|verwalten|konfigurieren|bearbeiten|öffnen|anzeigen|einblenden|einstellen|festlegen|auswählen|wählen|aanpassen|beheren|instellen|wijzig\w*|personaliseren|personaliseer|kies|bekijk|toon|personnaliser|paramétrer|gérer|configurer|choisir|afficher|définir|modifier|configurar|personalizar|gestionar|administrar|ajustar|seleccionar|modificar|establecer|dostosuj|zarządzaj|personalizuj|ustaw\w*|zmień|pokaż|wybierz)(?!\w)/is,
      // settings noun + cookies, e.g. "paramètres des cookies", "ajustes de cookies", "instellingen voor cookies en diensten"
      /^(paramètres|préférences|réglages|ajustes|opciones|elección|preferencias|instellingen)( (de|des|les|voor|van))? cookies( (et des|en|y) (services|diensten|servicios))?$/is,
      "settings",
      "preferences",
      /customi(s|z)e/is,
      "more options",
      /^(?!.*\b(polic(y|ies)|notice|statement|privacy page)\b).*(manage|configure) (my|your) (preferences|choices|cookies)/is,
      /(cookie )?preference center/is,
      "configure",
      "cookie manager",
      "cookie preference",
      "let me choose",
      "cookieconsent preferences",
      /privacy choices/is,
      /^(privacy|cookie|custom) settings$/is,
      /^cookies? (settings|preferences|setting)(?!.*\bdo not\b)/is,
      /^(?!.*\b(polic(y|ies)|notice|statement|privacy page)\b).*(manage|customize|customise|opt-out|edit).*(cookies|preferences|settings|options)/is,
      "cookie consent options",
      "privacy controls",
      // German
      "einstellungen",
      // Spanish (ES)
      /^(configurar|configuración|administrar)$/,
      /^(gestionar|ver|establecer) preferencias$/,
      "ajustes",
      "centro de preferencias",
      "configura",
      /^configuración( de( las)?)? cookies?( y servicios)?$/,
      /^configurar\.\.\.$/,
      "configurarlas",
      "detalles",
      "gestiona tus preferencias",
      /^gestionar ?(las?|mis)? ?(configuración|preferencias)?(( de)? cookies?)?$/,
      "gesti\xF3n cookies",
      "gesti\xF3n de cookies",
      "mis preferencias",
      "mostrar detalles",
      "mostrar los prop\xF3sitos",
      "m\xE1s opciones",
      "no, ajustar",
      "obtener m\xE1s informaci\xF3n y configuraci\xF3n",
      "opciones de gesti\xF3n",
      "panel de configuraci\xF3n de cookies",
      "personalice",
      "personalizar",
      "preferencias de privacidad",
      "preferencias",
      "quiero configurarlas",
      "saber m\xE1s y personalizar",
      "seleccionar fines individuales",
      // Catalan (CA)
      "configura-les",
      "personalitza",
      "veure prefer\xE8ncies",
      /^(configuració|personalitzar|preferències|més opcions)$/,
      /^(configuració|preferències|opcions)( de( les)?)? (galetes|cookies?)$/is,
      /^(gestiona|gestionar|configura|configurar|personalitza|personalitzar|veure|establir|administrar)( les)?( meves)? (preferències|galetes|cookies?|opcions)$/is,
      // Galician (GL)
      "xestionar preferencias",
      // Basque (EU)
      /^(konfigurazioa|konfiguratu)$/,
      // Portuguese (PT)
      "gerenciar cookies",
      // French (FR)
      "param\xE9trage des cookies",
      "param\xE9trer",
      "personnaliser",
      "param\xE8tres",
      "pr\xE9f\xE9rences",
      "r\xE9glages",
      "d\xE9tails",
      "gestion des cookies",
      /^gérer (les |mes )?cookies$/,
      "je choisis",
      "voir les pr\xE9f\xE9rences",
      // German (DE)
      "abschnitt einzelheiten",
      "cookie-details",
      /^datenschutz-?einstellungen$/,
      "cookie-einstellungen",
      /^einstell(ungen|en) oder ablehnen$/,
      "ausw\xE4hlen",
      /^einstellungen (anpassen|ansehen|verwalten|ändern)$/,
      "erweiterte einstellungen",
      "individuelle datenschutz-pr\xE4ferenzen",
      "individuelle datenschutzeinstellungen",
      "konfigurieren",
      "mehr optionen",
      "pr\xE4ferenzen",
      "individuelle einstellungen",
      "privatsph\xE4re einstellungen",
      // Dutch (NL)
      /^(aan|an)passen$/,
      /^cookie[- ]instellingen$/,
      "cookiestatement instellingen",
      /^details (tonen|weergeven)$/,
      "instellingen",
      "meer opties",
      "zelf instellen",
      // Czech (CS)
      "podrobn\xE9 nastaven\xED",
      // Polish (PL)
      // examples:
      //  dostosuj pliki cookie (adjust cookies)
      //  zarządzaj plikami cookie (manage cookies)
      /^(dostosuj|s?personalizuj|chcę dostosować|zarządzaj) ?(moje|moimi)? ?(ustawieniami|preferencjami)? ?(zgody|wybory|(plik(i|ami|ów))? cookies?)?$/,
      /^(preferencje|zarządzaj preferencjami)$/,
      /^(ustawienia|zmień ustawienia|zmiana ustawień|zarządzaj opcjami)$/,
      "centrum preferencji",
      /^chcę dokonać ustawień cookies\.$/,
      "dostosuj wyb\xF3r",
      "edytuj ustawienia",
      "konfiguracja zg\xF3d",
      "otw\xF3rz ustawienia",
      "personalizacja",
      "poka\u017C cele",
      "poka\u017C szczeg\xF3\u0142y",
      "szczeg\xF3\u0142y",
      "pozw\xF3l mi wybra\u0107",
      /^przejdź do ustawień plików cookies\.$/,
      "przejd\u017A do ustawie\u0144 prywatno\u015Bci",
      "przejd\u017A do ustawie\u0144",
      "skonfiguruj",
      "ustaw swoje wybory",
      "ustawienia ciasteczek",
      "ustawienia prywatno\u015Bci",
      "ustawienia zaawansowane",
      "ustawienia zgody",
      /^ustawienia(ch)?( plików)? cookies?$/,
      "ustawieniach",
      "ustawie\u0144 zaawansowanych",
      "wi\u0119cej opcji",
      "wi\u0119cej ustawie\u0144",
      /^wybierz, jakie pliki cookies chcesz zaakceptować\.$/,
      "zaawansowane",
      "zarz\u0105dzaj zgodami dotycz\u0105cymi plik\xF3w cookies",
      "zarz\u0105dzaj zgodami",
      "zarz\u0105dzania zgodami",
      "zarz\u0105dzanie opcjami",
      "zarz\u0105dzanie preferencjami",
      "zarz\u0105dzanie ustawieniami plik\xF3w cookie",
      "zmieniam ustawienia",
      "zmieniam zgody",
      "zmie\u0144 swoje preferencje",
      /^zmień ustawienia( plików)? cookies?$/,
      "zmie\u0144 zgody",
      "zobacz preferencje",
      // Russian (RU)
      // e.g. "настроить", "настройки куки", "параметры конфиденциальности"; \w does not match Cyrillic
      /^\s*((мои|моими|свои|своими)\s+)?(настро[а-яё]+|парамет[а-яё]+|предпочтени[а-яё]+)([\s-]+(мои|моими|свои|своими|файл[а-яё]*|cookie|куки[а-яё]*|конфиденциальност[а-яё]*|согласи[а-яё]*|приватност[а-яё]*))*\s*$/is,
      // e.g. "управление файлами cookie", "изменить настройки", "выбрать категории"
      // "подробн" is deliberately excluded: it would also match the "подробнее о cookie" policy link
      /^\s*(управл[а-яё]+|измен[а-яё]+|выбрать|персонализ[а-яё]+|расширенн[а-яё]+|индивидуальн[а-яё]+)[\s-]+.{0,20}(настройк[а-яё]*|парамет[а-яё]*|предпочтени[а-яё]*|категори[а-яё]*|файл[а-яё]*|cookie|куки[а-яё]*|согласи[а-яё]*|конфиденциальност[а-яё]*)\s*$/is,
      "\u043F\u043E\u0434\u0440\u043E\u0431\u043D\u044B\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438",
      // Turkish (TR)
      // e.g. "çerez ayarları", "seçenekler", "tercihleri yönet", "çerez tercihlerini yapılandır", "kişiselleştir"
      /^((çerez|tan[ıi]mlama bilgisi) )?(ayarlar[ıi]?|tercihler[ıi]?|seçenekler)$/,
      /^(çerezleri|çerez ayarlar[ıi]n[ıi]|çerez tercihlerini|ayarlar[ıi]|tercihleri) (yönet|düzenle|özelleştir|yap[ıi]land[ıi]r)([ıi]n)?$/,
      /^kişiselleştir(in)?$/,
      // Italian (IT)
      "personalizza cookie",
      // Greek (EL), e.g. "ρυθμίσεις", "πληροφορίες και ρυθμίσεις", "διαχείριση cookies", "περισσότερες επιλογές"
      /^(πληροφορ[ιί]ε[σς]\s+και\s+)?(ρυθμ[ιί]σει[σς]|προτιμ[ηή]σει[σς]|προσαρμογ[ηή]|διαχε[ιί]ριση|επιλογ[εέ][σς]|περισσ[οό]τερε[σς]\s+επιλογ[εέ][σς])(\s+(των\s+|για\s+)?(cookies?|μπισκ[οό]των|επιλογ[ωώ]ν|προτιμ[ηή]σεων|συγκατ[αά]θεσης))?$/is,
      // English (EN)
      "advanced settings",
      "consent settings",
      /^details (anzeigen|zeigen|section)$/,
      "no, adjust",
      "personalize",
      "plus doptions",
      "privacy manager"
    ];
    var ACCEPT_PATTERNS = [
      // EN accept/agree/allow/consent/enable (+ all/cookies/selection/continue/close/proceed...).
      // The negative lookahead avoids essential-only/reject wording (those are reject).
      /^(?!.*\b(essential|necessary|required|functional|minimal|reject|deny|refuse|decline|only|dismiss)\b)(?!.*all cookies continue)(yes,?\s+)?(i\s+)?(accept|agree|allow|consent|enable)(\s+(to\s+)?(all( cookies)?|cookies|selection|selected( cookies)?|everything|recommended( cookies| settings)?|optional( cookies)?|additional cookies|analytics cookies))?(\s+(and\s+)?(continue|close|proceed|save))?\s*$/is,
      /^continue (and accept|using cookies|with (all|recommended cookies|cookies))$/is,
      // DE accept verbs
      /^(alle[sn]?\s+|allem\s+|ich\s+|cookies\s+|ausgewählte\s+|webanalyse\s+)?(cookies?\s+)?(akzeptieren|annehmen|zustimmen|zulassen|erlauben|einwilligen|aktivieren|auswählen)(\s+(und\s+)?(weiter|schlie(ß|ss)en))?\s*$/is,
      /^((meine\s+)?auswahl|alle)\s+(bestätigen|akzeptieren|auswählen)$/is,
      /^(alle[nm]?\s+)?(zustimmen|einverstanden|einwilligung|zustimmung)$/is,
      /^ich (bin einverstanden|akzeptiere( alle)?|stimme zu)$/is,
      // NL accept verbs
      /^(ja,?\s+)?(alle[s]?\s+|ik\s+)?(cookies?\s+)?(accepteer|accepteren|toestaan|aanvaard|aanvaarden|ga akkoord|akkoord)(\s+((en\s+)?sluiten|en\s+(doorgaan|verdergaan)|cookies|alle))?\s*$/is,
      /^(selectie (accepteren|toestaan)|accepteer (selectie|alle)|alle (toestaan|accepteren|aanvaarden)|ja, (dat is prima|prima|alles toestaan|accepteren|ik accepteer cookies|ik ga akkoord)|is goed)$/is,
      // FR accept verbs
      /^(oui,?\s+)?(je\s+)?(tout\s+)?(accepter|jaccepte|autoriser)(\s+(tout|tous les (cookies|témoins)|les (cookies|témoins)|la sélection|et (continuer|fermer|poursuivre)))?\s*$/is,
      /^(oui, (jaccepte|je suis daccord)|jaccepte (les cookies|lutilisation de cookies)|accepter (continuer|et poursuivre)|continuer et accepter|fermer et accepter)$/is,
      // ES/CA accept verbs
      /^(sí,?\s+|si,?\s+)?(aceptar|acepta|permitir|permitirlas|consentir|estoy de acuerdo|de acuerdo|estic dacord)(\s+(todo|todas( las cookies)?|cookies|la selección|selección|y (cerrar|continuar|seguir( leyendo)?|leer gratis)))?\s*$/is,
      // save / submit selection / preferences (accept semantics; acknowledge catches "guardar configuración/selección" first)
      /^(save|store|submit|guardar|sauvegarder|zapisz|opslaan|bewaar)\b.{0,25}(preference|setting|selection|choice|mes choix|cookie|voorkeur|keuze|ustawien|zgod)/is,
      /^((meine\s+)?auswahl|einstellungen|einwilligung|voorkeuren|instellingen|selectie|keuzes)\s+(speichern|opslaan)$/is,
      /i (accept|allow)( all)?/is,
      "yes",
      /accept all above/is,
      "close and accept",
      /(^|\s)accept all$/is,
      "im ok with that",
      // Spanish (ES)
      /^acept(ar|o)( cookies)?$/,
      /^acept(o|ar) todas las cookies$/,
      "aceptar cookies opcionales",
      "aceptar gratis",
      "aceptar las cookies",
      "aceptar todas cookies",
      "aceptar todas y cerrar",
      "aceptar todas y continuar",
      "aceptar todo y cerrar",
      /^aceptar y (continuar|seguir|navegar)( gratis)?$/,
      "aceptar y seguir navegando",
      "aceptarlas todas",
      "guardar preferencias",
      "ok, las acepto",
      /^s[íi], acepto todas las cookies$/,
      /^s[íi], acepto$/,
      /^s[íi], estoy de acuerdo$/,
      "x aceptar y cerrar",
      // Catalan (CA)
      /^accept(ar|o)( cookies)?$/,
      "accepta",
      "accepta totes les cookies",
      "accepta-ho tot",
      // FR/CA "d'accord" / "d'acord"
      /^dac?cord( fermer)?$/is,
      "accepta-les totes",
      "acceptar galetes",
      "acceptar i tancar",
      "acceptar tot",
      "acepta-les totes",
      "permet-les totes",
      "permetre totes les cookies",
      "permetre la selecci\xF3",
      // Basque (EU)
      /^denak? onartu$/,
      /^onartu \(cookie\)$/,
      "onartu cookieak",
      "onartu",
      // Portuguese (PT)
      "aceitar cookies",
      "aceitar",
      "de acordo",
      // French (FR)
      /^accepter (tout|tous les cookies|fermer)$/,
      // German (DE)
      /^(alles akzeptieren|alle zulassen|auswahl erlauben|cookies zulassen|einverstanden|einwilligung|zustimmen|zustimmung)$/,
      // Dutch (NL)
      /^(accepteer (alles|alle cookies)|alles (accepteren|toestaan)|alle cookies (accepteren|toestaan))$/,
      // Czech (CS)
      "souhlas\xEDm",
      // Polish (PL)
      // examples:
      //  akceptuj cookies (Accept cookies)
      //  akceptuj wszystkie pliki cookie (Accept all cookies)
      /^(zaakceptuj|akceptuj[eę]|akceptuj) ?(wszystkie|wszystko)?( pliki)? ?(zgody|ciasteczka|cookies?)?$/,
      "akceptowanie plik\xF3w cookie",
      "akceptuj wybrane",
      "akceptuj i zamknij",
      "akceptuj wszystkie i przejd\u017A do serwisu",
      "akceptuj\u0119 i przechodz\u0119 do serwisu",
      "akceptuj\u0119 polityk\u0119 plik\xF3w cookies i przechodz\u0119 do strony",
      "akceptuj\u0119 ustawienia cookies",
      "akceptuj\u0119 wszystkie i korzystam z us\u0142ug",
      "akceptuj\u0119!",
      "ok, zgadzam si\u0119",
      "potwierdzam wszystkie",
      "tak",
      "tak, zgadzam si\u0119 na wszystkie pliki cookie",
      "tak, zgadzam si\u0119",
      "wyra\u017A zgod\u0119 na wszystko",
      "wyra\u017Cam zgod\u0119 na wszystkie",
      "wyra\u017Cam zgod\u0119",
      "w\u0142\u0105cz wszystkie ciasteczka",
      "zaakceptuj i kontynuuj",
      "zaakceptuj i zamknij",
      "zaakceptuj wszystkie i przejd\u017A do serwisu",
      "zaakceptuj wszystkie zgody i wejd\u017A do serwisu",
      "zaakceptuj wszystkie zgody i zapisz",
      "zatwierd\u017A",
      "zezwolenie na wszystkie",
      "zezw\xF3l na wszystkie ciasteczka",
      "zezw\xF3l na wszystkie cookies",
      "zezw\xF3l na wszystkie pliki cookies",
      "zezw\xF3l na wszystkie",
      "zezw\xF3l na wyb\xF3r",
      "zezw\xF3l",
      "zgadzam si\u0119 na wszystkie",
      "zgadzam si\u0119",
      "zgoda na wszystkie",
      "zgoda",
      "zaakceptuj wybrane",
      "zezw\xF3l na wybrane",
      "zgoda na wybrane",
      // Russian (RU)
      // e.g. "принять всё", "принять все файлы cookie", "разрешить куки", "я согласен"
      // confirm/save wording (подтвердить, сохранить) is acknowledge, not accept
      /^\s*(да,?\s+)?(я\s+)?(принять|принима[а-яё]+|соглас[а-яё]+|разрешить|разреша[а-яё]+)(\s+(вс[её]|(все\s+)?(файлы[\s-]+)?(cookie|куки)([\s-]+файл[а-яё]*)?|выбранные|выбор))?\s*$/is,
      "\u043F\u0440\u0438\u043D\u044F\u0442\u044C",
      // Turkish (TR)
      "kabul et",
      // Greek (EL), e.g. "αποδοχή", "αποδοχή όλων", "αποδέχομαι όλα τα cookies", "να επιτρέπονται όλα", "επιτρέπεται η επιλογή"
      /^(ναι,?\s+)?(αποδοχ[ηή]|αποδ[εέ]χομαι|αποδεχτε[ιί]τε|συμφων[ωώ]|συναιν[ωώ]|επιτρ[εέ]ψτε|(να\s+)?επιτρ[εέ]π(ονται|εται))(\s+(τα\s+|η\s+)?([οό]λ(α|ων)|επιλεγμ[εέ]ν(α|ων)|επιλογ[ηή]))?(\s+(τα\s+|των\s+)?(cookies?|μπισκ[οό]τ(α|ων)))?(\s+(και|&)\s+(κλε[ιί]σιμο|συν[εέ]χεια))?$/is,
      // Italian (IT)
      "accetta",
      "accetta tutti i cookie",
      "accetto tutti i cookie"
    ];
    var ACKNOWLEDGE_PATTERNS = [
      // close / dismiss the banner/dialog/message (multilingual). The negative lookahead avoids
      // accept/save phrases (e.g. "agree and close", "akkoord en sluiten", "speichern schließen").
      /^(?!.*\b(accept\w*|accepter|accepteer|accepteren|agree|allow|akkoord|aanvaard\w*|zustimm\w*|annehm\w*|akzeptier\w*|aceptar|acepta|permit\w*|consent\w*|einverstanden|zezw\w*|zgadzam|zgoda|guardar|opslaan|enregistrer|speicher\w*|zapisz)\b)(x\s+|nee,?\s+)?(close|dismiss|schlie(ß|ss)en|sluiten|afsluiten|fermer|cerrar|tanca|beenden|masquer|zamknij|ukryj)( (this|the|ce|le|el|de|des|het|la|een)?\s*(banner|bandeau|banier|bar|dialog|dialogue|disclaimer|window|okno|melding|message|notification|informa\w*|notificaci\w*|cookie\w*|bannière|rgpd|gdpr|hier|des cookies|de cookies|x))*\.?\s*$/is,
      // "ok" / "okay" / "oké" (optionally followed by a short acknowledgement)
      /^(ok|okay|oké|okey|k)([ .!,]*)(got it|verstanden|compris|rozumiem|thanks|gracias|ik begrijp( dat| het)?|continue to website|pour moi|fermer)?[ .!]*$/is,
      // "understood" / "got it" / "that's ok" (multilingual)
      /^(i understand|understood|got it|thats (ok|fine|okay)|alright|alles klar|in ordnung|verstanden|ich verstehe|ho capito|jag förstår|begrepen|jai compris|je comprends|compris|ik begrijp het|ik snap het|entendido|c(e)?st ok pour moi)[ !.,]*(merci|bedankt|dismiss this banner)?[ !.]*$/is,
      // confirm
      /^(confirm|bestätigen|bevestigen|confirmar|potwierdź)[ !.]*$/is,
      // neutral "continue" without accept/reject wording
      /^(continuer|poursuivre|doorgaan|ga verder)$/is,
      // e.g. "continue browsing", "continue to browse the site"
      /^continue (to )?brows(e|ing)( (the|our) (site|website))?$/is,
      // German "hide", e.g. "ausblenden", "hinweis ausblenden", "ok. ausblenden."
      /^(ok[ .!,]*)?(hinweis )?ausblenden[ .!]*$/is,
      "continue",
      "x",
      /^got it!?$/,
      "acknowledge",
      // notice-only banner with no choice
      "i agree, dismiss this banner",
      /^close (banner|cookie notification)$/is,
      /understood$/is,
      "confirm my choices",
      // German (DE)
      "speichern schlie\xDFen",
      // Spanish (ES)
      /^.?( lo)?(entendido|entiendo).?$/s,
      "aceptar seleccionadas",
      "continuar",
      "guardar configuraci\xF3n",
      "guardar selecci\xF3n",
      "guardar y cerrar",
      "ir al contenido principal",
      "seguir",
      "vale",
      "\xA1vamos!",
      // Portuguese (PT)
      "prosseguir",
      // Catalan (CA)
      /^(ho )?(entenc|entès|entesos)[ !.]*$/s,
      // Portuguese (PT)
      // e.g. "ciente" / "estou ciente" (I'm aware), "entendi" (got it)
      /^(estou )?ciente[ !.]*$/s,
      /^entendi[ !.]*$/s,
      // Polish (PL)
      "kontynuuj",
      "ok, zrozumia\u0142em",
      /^ok.? rozumiem.?$/s,
      "rozumiem!",
      "rozumiem",
      "rozumiem, nie pokazuj wi\u0119cej",
      "w porz\u0105dku!",
      "w porz\u0105dku",
      /^zamknij informację o( plikach)? cookies$/,
      "zapisz i zamknij",
      // Greek (EL), e.g. "εντάξει", "το κατάλαβα", "κλείσιμο", "συνέχεια", "αποθήκευση επιλογών"
      /^(εντ[αά]ξει|(το\s+)?κατ[αά]λαβα|κλε[ιί]σιμο|συν[εέ]χεια|επιβεβα[ιί]ωση)[ !.]*$/is,
      /^αποθ[ηή]κευση\s+(των\s+)?(επιλογ[ωώ]ν|ρυθμ[ιί]σεων|προτιμ[ηή]σεων)$/is,
      // Russian (RU)
      // e.g. "понятно", "всё понятно", "хорошо", "ясно"; \w does not match Cyrillic
      /^\s*(ок|окей|хорошо|ясно|(вс[её]\s+)?(понятно|понял[аи]?))[!.]*\s*$/is,
      // e.g. "закрыть", "закрыть уведомление о cookie"
      /^\s*закрыть([\s-]+(это|эту|баннер|уведомлени[а-яё]*|окно|сообщени[а-яё]*|плашк[а-яё]*|информаци[а-яё]*)){0,2}([\s-]+(о|об)[\s-]+(cookie|куки[а-яё]*|файл[а-яё]*[\s-]+cookie))?\s*$/is,
      // e.g. "больше не показывать", "не показывать снова"
      /^\s*(больше\s+не\s+показывать|не\s+показывать(\s+(снова|больше|это\s+сообщение))?)\s*$/is,
      // e.g. "подтвердить", "подтверждаю выбор", "сохранить настройки", "сохранить и закрыть"
      /^\s*(подтвер(дить|ждаю|ждени[а-яё]*)|сохран(ить|яю|ение))([\s-]+(мой|мои|моё|свой|свои|своё)?[\s-]*(выбор[а-яё]*|настройк[а-яё]*|парамет[а-яё]*|предпочтени[а-яё]*|согласи[а-яё]*))?([\s-]+и[\s-]+(закрыть|продолжить))?\s*$/is,
      "\u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C",
      // Japanese (JA)
      // e.g. "閉じる" (close), "確認" / "確認しました" (confirmed), "了解" (understood), "確認して閉じる";
      // not "同意して閉じる" (agree and close) or the verb "確認する" (confirm)
      /^(確認|了解)(しました)?$|^((確認|了解)して)?閉じる$/,
      // Chinese (ZH), e.g. "我知道了" / "知道了" (got it), "我了解了" (understood)
      /^(我)?(知道了|了解了?|明白了?)[!！.。]*$/
    ];
    var COOKIE_CHOICE = [
      "\\b(?:accept|reject|decline|refuse|deny|allow|manage|customi[sz]e)\\b[^\\n]{0,25}\\bcookies?\\b",
      "\\b(?:reject|decline|deny|refuse) all\\b",
      "\\b(?:essential|necessary|required) (?:cookies )?only\\b|\\bonly (?:essential|necessary|required)\\b",
      "\\bcookies? (?:notice|settings|preferences|banner)\\b",
      "\\b(?:alle )?(?:cookies )?ablehnen\\b",
      "\\b(?:alles |alle cookies )?(?:weigeren|weiger|afwijzen)\\b",
      "\\b(?:tout )?refuser\\b",
      "\\brechazar(?: todas?)?\\b",
      "\\brifiuta(?: tutti)?\\b",
      // purposes and vendors as a button or heading line: some consent dialogs ask "under 18?"
      "^[^\\n]{0,40}\\b(?:purposes|finalit\xE9s|prop\xF3sitos|zwecke|doeleinden|finalit\xE0|vendors|fournisseurs|proveedores|leveranciers|fornitori)(?!\\w)[^\\n]{0,10}$",
      "\\b(?:legitimate (?:business )?interest|int\xE9r\xEAt l\xE9gitime|inter\xE9s leg\xEDtimo|berechtigtes interesse|gerechtvaardigd belang|legittimo interesse)\\b",
      "\\b(?:we|nous|wir|wij|noi|nosotros) (?:and|et|und|en|e|y) (?:our|nos|unsere|onze|i nostri|nuestros) (?:\\d+ )?(?:partners|partenaires|partner|socios)\\b"
    ].join("|");
    var BARE_ACCEPT = [
      "\\b(?:accept|allow) all\\b",
      "\\b(?:alle )?(?:cookies )?(?:akzeptieren|erlauben|zulassen)\\b",
      "\\b(?:alles |alle cookies )?(?:accepteren|accepteer|toestaan)\\b",
      "\\b(?:tout )?accepter\\b",
      "\\baceptar(?: todas?)?\\b",
      "\\baccetta(?: tutti)?\\b"
    ].join("|");
    var COOKIE_CHOICE_RE = new RegExp(COOKIE_CHOICE, "im");
    var CONSENT_CHOICE = new RegExp(`${COOKIE_CHOICE}|${BARE_ACCEPT}`, "im");
    var AGE_WORDING = new RegExp(
      [
        "\\b(?:over|above|at least|older than|minimum(?: age of)?)\\s*(?:18|21|eighteen)\\b",
        // "18+" only with age words after it: a bare "18+" also appears in cookie banners on adult sites
        "\\b(?:18|21)\\+?\\s*(?:years?(?: of age| old)?|yo|or older|or over)\\b",
        "\\b(?:you|users?|visitors?) must be (?:over |above |at least )?(?:18|21)\\b",
        "\\b(?:i'?m|i am) (?:over |at least )?(?:18|21)\\b",
        "\\bage (?:verification|confirmation|check|gate|restriction)\\b",
        "\\b(?:adults? only|adult[\\s-](?:oriented|content|material|website)|legal age|age of majority|not a minor|minors)\\b",
        "\\b(?:18|21) jahre\\b",
        "\\balters(?:beschr\xE4nkung|best\xE4tigung|verifikation|pr\xFCfung|kontrolle)",
        "\\b(?:vollj\xE4hrig|f\xFCr erwachsene|minderj\xE4hrige)\\b",
        "\\b(?:18|21) jaar\\b",
        "\\b(?:volwassenen|meerderjarig|minderjarigen|leeftijdsverificatie)\\b",
        "\\b(?:18|21) ans\\b",
        // no \\b before an accented letter: without the u flag it is not a word character
        "\\b(?:pour adultes|v\xE9rification de l.\xE2ge|mineurs)\\b|\xE2ge l\xE9gal\\b",
        "\\b(?:18|21) a\xF1os\\b",
        "\\b(?:mayor(?:es)? de edad|menores de edad|para adultos|verificaci\xF3n de edad)\\b",
        "\\b(?:18|21) anni\\b",
        "\\b(?:maggiorenne|minorenni|per adulti)\\b|\\bverifica dell.et\xE0(?!\\w)"
      ].join("|"),
      "i"
    );
    var DISMISS_LINE = /^\s*(?:(?:yes,? )?(?:i )?(?:ok(?:ay)?|accept|agree|allow|decline|deny|reject|refuse|understand|acknowledge(?: the use of cookies)?|got it|understood)(?: all)?(?:,? (?:and|&) (?:continue|close))?(?: non-essential)?|close|dismiss|akzeptieren|zustimmen|verstanden|einverstanden|ablehnen|accepteren|akkoord|weigeren|accepter|j.accepte|d.accord|refuser|fermer|aceptar|acepto|rechazar|entendido|accetto|accetta|rifiuta|ho capito|chiudi)\s*[!.]?\s*$/im;
    var DISMISS_END = /[.!?]\s+(?:ok(?:ay)?|got it|i agree|accept)\s*!?\s*$|\[\s*[x×]\s*\]|^\s*[x×✕]\s*$/im;
    var NOTICE_CONTROL = new RegExp(`${CONSENT_CHOICE.source}|${DISMISS_LINE.source}|${DISMISS_END.source}`, "im");
    var LEAVE_LINE = /^\s*(?:(?:no,? )?(?:i )?(?:want to )?(?:leave|exit|verlassen|quitter|sortir|salir|abandonar|esci|uscire|verlaten)\b[^\n]{0,30}|no,? take me away|(?:seite|hier) verlassen|(?:i am|i'm|ich bin|ik ben|je suis|soy|sono) (?:under|unter|onder|jonger dan|menor de(?: edad)?|minorenne|mineur)\b[^\n]{0,10})\s*[!.]?\s*$/im;
    var NOTICE_OWN_CONTROL = new RegExp(
      [
        "\\bcookies? verwalten\\b|\\bcookie-?(?:einstellungen|pr\xE4ferenzen)\\b|\\beinstellungen verwalten\\b",
        "\\bconfigura(?:r|ci\xF3n de)(?: las)? cookies\\b|\\bgestionar(?: las)? cookies\\b|\\bpersonalizar(?: las)? cookies\\b",
        "\\bparam[\xE9e]trer(?: les)? cookies\\b|\\bparam[\xE8e]tres(?: des)? cookies\\b|\\bg[\xE9e]rer(?: les)? cookies\\b|\\bpersonnaliser(?: les)? cookies\\b",
        "\\bgestisci(?: i)? cookie|\\bimpostazioni(?: dei| sui)? cookie|\\bpersonalizza(?: i)? cookie",
        "\\bcookie-?instellingen\\b|\\bcookies? beheren\\b|\\bvoorkeuren (?:beheren|aanpassen)\\b",
        "^\\s*(?:customi[sz]e|personnaliser|param\xE9trer|personalizar|configurar|personalizza|anpassen|aanpassen|meer opties|more options|weitere optionen|plus d.options|m\xE1s opciones|altre opzioni|manage (?:options|preferences|choices))\\s*$",
        "^\\s*close (?:this|the) (?:popup|banner|notice|message)\\s*$"
      ].join("|"),
      "im"
    );
    var ageGateUnless = (control) => (text) => !LEAVE_LINE.test(text) && (control.test(text) || NOTICE_OWN_CONTROL.test(text));
    var CONSENT_WORDS = /cookie|consent|track|partner|personali[sz]|advertis|analytic|privacy (?:options|choices|settings|rights)|do not sell|opt[- ]out/i;
    var LEGAL_AGREEMENT = /\b(?:end[- ]user licen[cs]e agreement|licen[cs]e agreement|limitation of liability|governing law|indemnif\w*|hereunder|disclaimers? of warrant\w*|warrant(?:y|ies) of merchantability)\b/i;
    var INVESTOR_GATE = /\beligible\s+counterpart(?:y|ies)\b|\bnot\s+(?:suitable|intended)\s+for\s+retail\s+(?:clients|investors)\b|\bconfirm\w*\s+(?:that\s+)?(?:you\s+are|i\s+am)\s+an?\s+(?:(?:professional|institutional|qualified|accredited|sophisticated)\s+(?:investor|client)|financial\s+(?:intermediary|advis[eo]r))\b/i;
    var DETECT_CONTEXT_NEGATIVES = [
      // popups with their own age confirmation are age gates, even when they mention cookies; a bare accept doesn't count
      // as a cookie choice here, since it may confirm the age
      { name: "age-gate-popup", pattern: AGE_WORDING, unless: ageGateUnless(COOKIE_CHOICE_RE), whole: true, input: "popup" },
      // a license or terms agreement may mention cookies, and its decline button must not be clicked as a cookie reject
      { name: "legal-agreement", pattern: LEGAL_AGREEMENT, whole: true, input: "popup" },
      // an investor eligibility gate may mention cookies, and its decline button must not be clicked as a cookie reject
      { name: "investor-gate", pattern: INVESTOR_GATE, whole: true, input: "popup" },
      // page text next to an age gate, unless a consent control is there too
      { name: "age-gate", pattern: AGE_WORDING, unless: ageGateUnless(NOTICE_CONTROL), lines: [4, 5], input: "page" },
      // terms of use need cookie or consent wording; a privacy-policy-only notice needs that or a button
      {
        name: "terms-without-consent",
        pattern: /\bterms\b|\bconditions\b|\buser agreement\b/i,
        unless: CONSENT_WORDS,
        appliesTo: [BY_CONTINUING_PRIVACY]
      },
      {
        name: "privacy-without-control",
        unless: new RegExp(`${CONSENT_WORDS.source}|${DISMISS_LINE.source}`, "im"),
        appliesTo: [BY_CONTINUING_PRIVACY]
      },
      // a cookie policy link among short footer link lines
      {
        name: "footer-link",
        pattern: /^[^.!?:\n]{0,60}\n[\s]*\n?[^.!?:\s][^.!?:\n]{0,59}(?:\n|$)/,
        unless: NOTICE_CONTROL,
        lines: [0, 2],
        input: "page",
        appliesTo: [USE_OF_COOKIES, VERWENDUNG_VON_COOKIES, UTILISATION_DES_COOKIES, GEBRUIK_VAN_COOKIES]
      },
      {
        name: "acceptez-terms",
        pattern: /conditions (?:générales )?d.utilisation|\bcgu\b/i,
        unless: /cookie|témoin|traceur|partenaire/i,
        appliesTo: [ACCEPTEZ_UTILISATION]
      },
      // the same sentence is also a footer line with only a "learn more" link
      {
        name: "de-cookie-verb-needs-control",
        unless: NOTICE_CONTROL,
        lines: [1, 6],
        input: "page",
        appliesTo: [DE_COOKIE_VERB, DE_THIS_SITE_COOKIES, DE_SITE_USES_COOKIES]
      }
    ];
    var DETECT_PATTERN_LITERALS = [
      ["accept cookies"],
      ["only necessary cookies"],
      [],
      ["by using "],
      ["by clicking"],
      ["accept all cookies"],
      ["reject non-"],
      ["cookies "],
      [" cookies on your "],
      ["your consent to "],
      ["you agree to "],
      ["blocking some types of cookies"],
      ["powered by usercentrics", "realisiert mit", "realized with"],
      [],
      [" cookie"],
      ["cookie files"],
      ["cookies"],
      ["i use cookies to"],
      ["cookies?"],
      ["cookies and similar tools"],
      ["we are using cookies"],
      ["use of cookies"],
      ["website uses cookies to enhance your browsing experience"],
      ["uses cookies from google to deliver"],
      ["cookies"],
      [" technologies"],
      ["such as cookies"],
      ["read more about"],
      ["consent to"],
      ["we and our "],
      ["information"],
      ["store and/or access information"],
      ["personalised ads and content, ad and content measurement"],
      [" and/or access"],
      ["and our partners ask for your consent"],
      ["we and "],
      ["partners", "partnern", "partner", "partenaires", "socios", "vendors", "fornitori"],
      ["partner"],
      ["technolog"],
      ["cookies"],
      ["use cookies to "],
      ["cookies"],
      ["optional", "additional", "non-essential"],
      ["storing of cookies", "placed cookies"],
      [" on your device", "access and store "],
      ["we use "],
      ["we only use "],
      ["out of "],
      ["out of the sale"],
      ["this website or its third"],
      ["information"],
      ["rights with regard to the sale"],
      ["we use technologies "],
      ["party tools to collect information"],
      ["continue reading with advertising", " tracking"],
      ["consent and continue"],
      ["store or retrieve information on your browser", "stock\xE9es dans votre navigateur ou r\xE9cup\xE9r\xE9es"],
      ["we have cookies"],
      [" your consent at any time", "einwilligung jederzeit widerrufen"],
      ["analytics ", "we use google analytics"],
      ["statistics", "statistical", "analytics"],
      [" consenso"],
      ["accept or "],
      ["continue without accepting"],
      ["cookies "],
      ["choose what "],
      ["utilisons"],
      ["cookies"],
      ["consentement"],
      ["partenaires"],
      ["publicit\xE9s"],
      ["utilise"],
      ["utilisent"],
      ["stocker"],
      ["consentement"],
      ["consentement"],
      ["utilisation"],
      ["technologies"],
      ["utilisation"],
      ["continuer sans accepter"],
      [" tous les cookies"],
      ["je refuse"],
      ["refuser et continuer"],
      ["en cliquant sur"],
      ["vous consentez"],
      ["accepter ou refuser "],
      ["les cookies nous "],
      ["optionnels", "publicitaires", "non essentiels"],
      ["seulement n\xE9cessaires"],
      ["je d\xE9sactive les finalit\xE9s non essentielles"],
      ["cookies essentiels uniquement"],
      ["n\xE9cessaires uniquement"],
      ["stocker", "stockons"],
      ["nos partenaires demandent votre consentement"],
      ["consentez \xE0 l", " cookies"],
      ["les cookies nous permettent", "nos partenaires et nous"],
      ["accepter "],
      ["on utilise", "nous utilisons"],
      ["naviguant", "poursuivant"],
      [],
      ["confidentialit\xE9"],
      ["choisissez ce que "],
      ["verwenden"],
      ["partner"],
      ["zugriff auf informationen auf"],
      ["werbeleistung"],
      ["cookies"],
      ["verwendung"],
      ["cookies"],
      ["verwendet"],
      ["cookies"],
      ["auswahl"],
      ["technologien"],
      ["verwenden"],
      ["zus\xE4tzliche", "essenzielle", "funktionale", "notwendige", "erforderliche"],
      ["einwilligung", "zustimmung", "cookies"],
      ["ablehnen"],
      ["nur funktionale cookies akzeptieren"],
      ["optionale ablehnen"],
      ["zustimmung verweigern"],
      ["speichern und/oder "],
      ["unsere partner bitten um ihre zustimmung"],
      [" cookies"],
      ["cookies "],
      [" zum einsatz", "einsatz von cookies"],
      ["einverstanden", "einverstanden"],
      ["akzeptieren", "zulassen", "erlauben", "zustimmen"],
      ["zustimmen und weiter", " ohne zu "],
      ["einwilligung", "zustimmung", "zustimmung", "einwilligung"],
      ["tracking-technologien"],
      ["cookies"],
      ["cookies"],
      ["cookies"],
      ["cookies"],
      ["datenschutz"],
      ["verwendung "],
      ["mit werbetracking weiterlesen", "weiter mit werbung", "con tracking e annunci"],
      ["cookies"],
      [],
      ["analyse", "statistik"],
      ["marketing", "tracking"],
      ["cookies oder "],
      ["stimmen sie", "gestatten sie", "willigen sie", "erkl\xE4ren sie sich"],
      ["ben\xF6tigen wir "],
      ["einwilligung", "zustimmung", "einwilligung", "zustimmung"],
      ["welche cookies sie "],
      ["cookie"],
      ["in form von cookies", "blockierung bestimmter arten von cookies"],
      ["notwendige", "essenzielle", "funktionale"],
      ["cookies"],
      ["zwecken und anbietern"],
      ["weiter ohne akzeptanz"],
      ["gebruik"],
      ["gebruiken"],
      ["vergelijkbare"],
      ["afwijzen", "weigeren", "verwerpen"],
      ["noodzakelijk"],
      ["cookies weigeren"],
      ["cookies"],
      ["doorgaan zonder "],
      ["optionele", "functionele", "functioneel", "noodzakelijke", "essenti\xEBle", "standaard"],
      [],
      ["onze partners vragen om "],
      ["wij en onze "],
      [" cookies"],
      ["accepteer alle cookies"],
      ["analytische", "functionele", "essenti\xEBle", "noodzakelijke"],
      [],
      ["ervaring", "gebruikerservaring"],
      ["gebruiken", "plaatsen"],
      ["gebruiken "],
      ["plaatsen van"],
      ["te blijven gebruiken"],
      ["te klikken"],
      ["alle cookies accepteren"],
      ["toestemming voor "],
      [" contin"],
      ["cookie"],
      [" uso de cookies"],
      ["usa cookies de google"],
      [" uso de cookies"],
      ["al utilizar nuestro sitio web"],
      ["almacenar la informaci\xF3n en un dispositivo y"],
      [" utiliza"],
      ["cookies propias y de"],
      ["son necesarias"],
      [" cookie"],
      ["navegando"],
      ["nosotros y nuestros"],
      ["recopilamos y almacenamos datos de usted y de su dispositivo"],
      ["utilizamos tecnolog"],
      ["almacenar", "almacenamos"],
      ["nuestros socios solicitan su consentimiento"],
      ["tanto nosotros como", "nosotros y"],
      ["continuar sin aceptar", "solo las necesarias"],
      ["uso de "],
      ["cookies "],
      ["las cookies nos "],
      ["instalamos", "empleamos"],
      ["cookies", "necesitamos usar cookies"],
      ["al hacer clic en"],
      [" todas las cookies"],
      ["estrictamente necesarias"],
      ["almacenar o acceder a "],
      ["as de seguimiento"],
      ["cookie"],
      ["u\u017Cywa\u0107", "u\u017Cywamy"],
      ["cele przetwarzania twoich danych przez zaufanych partner\xF3w iab"],
      ["dzi\u0119ki "],
      [" plik\xF3w cookie"],
      ["korzystamy z technologii, takich jak pliki cookie"],
      ["korzystamy"],
      ["niekt\xF3re pliki cookies"],
      ["pliki cookies i pokrewne im technologie umo\u017Cliwiaj\u0105 poprawne dzia\u0142anie strony i pomagaj\u0105 nam dostosowa\u0107 ofert\u0119 do twoich potrzeb"],
      ["przechowywanie informacji na urz\u0105dzeniu lub dost\u0119p do nich"],
      ["przechowywanie plik\xF3w cookie na swoim urz\u0105dzeniu"],
      ["przechowywa\u0107 i uzyskiwa\u0107 dost\u0119p do informacji na twoich urz\u0105dzeniach"],
      ["przetwarzamy"],
      [" u\u017Cywa "],
      ["ta strona korzysta z ciasteczek"],
      ["uzyskujemy dost\u0119p i przechowujemy informacje na urz\u0105dzeniu"],
      [" cookie"],
      ["u\u017Cywamy plik\xF3w"],
      ["ciasteczek", "plik\xF3w cookie"],
      ["wykorzystuj\u0105 "],
      ["za pomoc\u0105 plik\xF3w cookies"],
      ["zgod\u0105 my i nasi partnerzy mo\u017Cemy wykorzystywa\u0107 precyzyjne dane geolokalizacyjne i identyfikacj\u0119"],
      ["cookies pr\xF2pies i de tercers"],
      ["utilitzem galetes"],
      ["\xFAnicament utilitza galetes pr\xF2pies amb finalitat t\xE8cnica"],
      ["este lloc web utilitza nom\xE9s cookies t\xE8cniques necess\xE0ries per al seu funcionament"],
      ["de personalitzaci\xF3 i an\xE0lisi"],
      ["utilitzem cookies i altres tecnologies"],
      ["cookies", "galetes"],
      ["cookie propio eta hirugarrenenak helburu teknikoarekin erabiltzen ditu"],
      ["cookie propioak eta hirugarrenen cookieak erabiltzen ditugu"],
      ["cookie propioak eta hirugarrenenak helburu teknikoarekin erabiltzen ditu"],
      ["ak erabiltzen ditu"],
      ["cookieak erabiltzen ditu"],
      [" bazkideek cookieak eta identifikadoreak erabiltzen ditugu"],
      ["norberaren eta hirugarrenen cookie"],
      ["web orri honek cookieak erabiltzen ditu"],
      ["webgune honek cookie propioak eta hirugarrenen cookie-fitxategiak erabiltzen ditu"],
      ["empregamos cookies propias"],
      ["este portal emprega cookies propias ou de terceiros con fins anal\xEDticos"],
      ["\u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443"],
      ["\u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443"],
      ["cookie", "\u043A\u0443\u043A\u0438"],
      ["\u0442\u0435\u0445\u043D\u043E\u043B\u043E\u0433\u0438"],
      ["cookie", "\u043A\u0443\u043A\u0438"],
      [],
      ["\u0431\u0440\u0430\u0443\u0437\u0435\u0440"],
      ["\u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0430\u044F"],
      ["\u043F\u0440\u0438\u043D\u0438\u043C\u0430"],
      ["usiamo", "utilizziamo"],
      ["cookie"],
      ["noi e i nostri"],
      [" cookie"],
      [" cookie"],
      ["tecnici", "di profilazione", "di terze parti", "analitici", "statistici", "di marketing"],
      ["acconsent", "accett"],
      [" navigazione"],
      [" senza accettare"],
      ["rifiuta e abbonati"],
      ["consenso "],
      [" nostri "],
      ["terze parti selezionate"],
      ["archiviare", "archiviamo", "memorizzare", "memorizziamo"],
      [" dei cookie"],
      ["utilizz"],
      ["questo", "il nostro"],
      ["tecnologie "],
      ["cliccando su"],
      [" tutti i cookie"],
      ["noi e i nostri "],
      ["essenziali", "necessari"],
      ["anv\xE4nder"],
      ["cookies", "kakor"],
      ["anv\xE4nds ", "anv\xE4nds"],
      ["anv\xE4ndning", "anv\xE4ndningen", "anv\xE4ndandet"],
      ["godk\xE4nn", "accepter", "till\xE5t", "du till\xE5ter"],
      [" n\xF6dv\xE4ndiga"],
      ["lagra och/eller "],
      [" partner"],
      ["tekniker "],
      ["cookie", "\u30AF\u30C3\u30AD\u30FC"],
      ["\u95B2\u89A7\u5C65\u6B74", "\u7AEF\u672B\u60C5\u5831", "\u5229\u7528\u8005\u60C5\u5831"],
      ["cookie"],
      ["cookies"],
      ["informasjonskapsler", "cookies"],
      ["vi benytter"],
      ["bruk av "],
      ["kullan", "yararlan", "faydalan"],
      ["kulland"],
      ["\xE7erez "],
      ["\u03C7\u03C1\u03B7\u03C3\u03B9\u03BC\u03BF\u03C0\u03BF\u03B9"],
      ["\u03C4\u03B5\u03C7\u03BD\u03BF\u03BB\u03BF\u03B3"],
      ["\u03C3\u03C5\u03B3\u03BA\u03B1\u03C4"],
      ["\u03B1\u03C0\u03BF\u03B4\u03BF\u03C7"],
      ["\u03C1\u03C1\u03B9\u03C8\u03B7"],
      ["\u0645\u0644\u0641\u0627\u062A \u062A\u0639\u0631\u064A\u0641 \u0627\u0644\u0627\u0631\u062A\u0628\u0627\u0637", "\u0627\u0644\u0643\u0648\u0643\u064A\u0632"]
    ];
    function literalIndex(all) {
      const distinct = [...new Set(all)].sort((a, b) => b.length - a.length);
      if (distinct.length === 0) {
        return { present: () => /* @__PURE__ */ new Set() };
      }
      const escape = (l) => l.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
      const any = new RegExp(`(?=(${distinct.map(escape).join("|")}))`, "g");
      const implies = /* @__PURE__ */ new Map();
      const impliedBy = (m) => {
        let list = implies.get(m);
        if (!list) {
          list = distinct.filter((l) => m.startsWith(l));
          implies.set(m, list);
        }
        return list;
      };
      return {
        present(lower) {
          const found = /* @__PURE__ */ new Set();
          for (const m of lower.matchAll(any)) {
            if (!found.has(m[1])) {
              impliedBy(m[1]).forEach((l) => found.add(l));
            }
          }
          return found;
        }
      };
    }
    var TEXT_LIMIT = 1e5;
    var DEFAULT_WINDOW = 150;
    var builtinLiterals;
    function literalsOf(pattern) {
      if (!builtinLiterals) {
        const fresh = DETECT_PATTERN_LITERALS.length === DETECT_PATTERNS.length;
        builtinLiterals = new Map(fresh ? DETECT_PATTERNS.map((p, i) => [patternOf(p), DETECT_PATTERN_LITERALS[i]]) : []);
      }
      return builtinLiterals.get(pattern) ?? [];
    }
    var index;
    var literalsIn = (lower) => (index ??= literalIndex(DETECT_PATTERN_LITERALS.flat())).present(lower);
    var truncate = (text) => (text || "").slice(0, TEXT_LIMIT);
    var forInput = (scoped, input) => !scoped.input || scoped.input === input;
    var stateless = (re) => new RegExp(re.source, re.flags.replace(/[gy]/g, ""));
    function toPredicate(test) {
      if (typeof test === "function") {
        return test;
      }
      const re = stateless(test);
      return (text) => re.test(text);
    }
    var compiledPatterns = /* @__PURE__ */ new WeakMap();
    var compiledNegatives = /* @__PURE__ */ new WeakMap();
    function compilePatterns(detectPatterns) {
      let compiled = compiledPatterns.get(detectPatterns);
      if (!compiled) {
        compiled = detectPatterns.map((p) => {
          const pattern = patternOf(p);
          const input = p instanceof RegExp ? void 0 : p.input;
          const global = pattern.flags.includes("g") ? pattern : new RegExp(pattern.source, `${pattern.flags}g`);
          return { id: pattern.toString(), pattern, global, input, literals: literalsOf(pattern) };
        });
        compiledPatterns.set(detectPatterns, compiled);
      }
      return compiled;
    }
    function compileNegatives(negatives) {
      let compiled = compiledNegatives.get(negatives);
      if (!compiled) {
        compiled = negatives.map((n) => {
          const pattern = n.pattern ? stateless(n.pattern) : null;
          const unless = n.unless ? toPredicate(n.unless) : null;
          return {
            ...n,
            hits: (context) => (!pattern || pattern.test(context)) && !(unless && unless(context)),
            applies: n.appliesTo ? new Set(n.appliesTo.map(String)) : null
          };
        });
        compiledNegatives.set(negatives, compiled);
      }
      return compiled;
    }
    function negativeContext(text, start2, end, negative) {
      if (negative.whole) {
        return text;
      }
      if (negative.lines === void 0) {
        const w = negative.window ?? DEFAULT_WINDOW;
        return text.slice(Math.max(0, start2 - w), end + w);
      }
      const lineEnd = (i) => {
        const next = text.indexOf("\n", i);
        return next === -1 ? text.length : next;
      };
      const [before, after] = Array.isArray(negative.lines) ? negative.lines : [negative.lines, negative.lines];
      let from = start2 > 0 ? text.lastIndexOf("\n", start2 - 1) + 1 : 0;
      let to = lineEnd(end);
      for (let i = 0; i < before; i++) {
        from = from >= 2 ? text.lastIndexOf("\n", from - 2) + 1 : 0;
      }
      for (let i = 0; i < after; i++) {
        to = to < text.length ? lineEnd(to + 1) : to;
      }
      return text.slice(from, to);
    }
    function checkHeuristicPatterns(allText, input, options = {}) {
      return matchHeuristicPatterns(allText, input, options, false);
    }
    function hasHeuristicPatterns(allText, input, options = {}) {
      return matchHeuristicPatterns(allText, input, options, true).patterns.length > 0;
    }
    function matchHeuristicPatterns(allText, input, { patterns: detectPatterns = DETECT_PATTERNS, negatives = DETECT_CONTEXT_NEGATIVES }, firstOnly) {
      if (input !== void 0 && input !== "popup" && input !== "page") {
        const got = Array.isArray(input) ? "a pattern list (pass it as the `patterns` option)" : JSON.stringify(input);
        throw new TypeError(`heuristic input must be 'popup', 'page' or undefined, got ${got}`);
      }
      allText = truncate(allText);
      const patterns = [];
      const snippets2 = [];
      const suppressed = [];
      const applicable = compileNegatives(negatives).filter((n) => forInput(n, input));
      let present;
      const wholeHits = /* @__PURE__ */ new Map();
      const hitsAt = (n, start2, end) => {
        if (!n.whole) {
          return n.hits(negativeContext(allText, start2, end, n));
        }
        let hit = wholeHits.get(n);
        if (hit === void 0) {
          hit = n.hits(allText);
          wholeHits.set(n, hit);
        }
        return hit;
      };
      for (const d of compilePatterns(detectPatterns)) {
        if (!forInput(d, input)) {
          continue;
        }
        if (d.literals.length) {
          const inText = present ??= literalsIn(allText.toLowerCase());
          if (!d.literals.some((l) => inText.has(l))) {
            continue;
          }
        }
        const own = applicable.filter((n) => !n.applies || n.applies.has(d.id));
        const matched = [];
        const dropped = /* @__PURE__ */ new Set();
        let found = false;
        let kept = own.length === 0;
        for (const m of allText.matchAll(d.global)) {
          found = true;
          if (!kept) {
            const start2 = m.index ?? 0;
            const hit = own.find((n) => hitsAt(n, start2, start2 + m[0].length));
            if (hit) {
              dropped.add(hit.name);
            } else {
              kept = true;
            }
          }
          if (kept && firstOnly) {
            break;
          }
          matched.push(m[0].substring(0, 200));
        }
        if (!found) {
          continue;
        }
        if (!kept) {
          dropped.forEach((negative) => suppressed.push({ pattern: d.id, negative }));
          continue;
        }
        patterns.push(d.id);
        if (firstOnly) {
          break;
        }
        snippets2.push(...matched);
      }
      return { patterns, snippets: snippets2, suppressed };
    }
    function classifyButtons(buttons) {
      for (const button of buttons) {
        button.regexClassification = classifyButtonTextRegex(button.text);
      }
    }
    function classifyPopup(buttons) {
      const { reject, settings, accept, acknowledge } = buttons.reduce(
        (acc, button) => {
          if (button.regexClassification && button.regexClassification !== "other") {
            acc[button.regexClassification]++;
          }
          return acc;
        },
        { reject: 0, settings: 0, accept: 0, acknowledge: 0 }
      );
      if (reject > 0) {
        return "reject";
      }
      if (settings > 0) {
        return "none";
      }
      if (acknowledge > 0) {
        return "tier1";
      }
      if (accept > 0) {
        return accept === 1 ? "tier2" : "none";
      }
      return "none";
    }
    function testButtonMatches(buttonText, matchPatterns, neverMatchPatterns) {
      if (!buttonText) {
        return false;
      }
      const cleanedButtonText = cleanButtonText(buttonText);
      return !neverMatchPatterns.some((p) => p instanceof RegExp && p.test(cleanedButtonText) || p === cleanedButtonText) && matchPatterns.some((p) => p instanceof RegExp && p.test(cleanedButtonText) || p === cleanedButtonText);
    }
    function cleanButtonText(buttonText) {
      let result = buttonText.toLowerCase();
      result = result.replace(/\u0307/g, "");
      result = result.replace(/[“”"'/#&[\]→✕×⟩❯><✗×‘’›«»]+/g, "");
      result = result.replace(
        /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u2600-\u26FF\u2700-\u27BF\u{1F900}-\u{1F9FF}\u{1FA70}-\u{1FAFF}]/gu,
        ""
      );
      result = result.replace(/\n+/g, " ");
      result = result.replace(/\s+/g, " ");
      result = result.trim();
      return result;
    }
    function classifyButtonTextRegex(buttonText) {
      if (testButtonMatches(buttonText, REJECT_PATTERNS, BUTTON_NEVER_MATCH_PATTERNS)) {
        return "reject";
      }
      if (testButtonMatches(buttonText, SETTINGS_PATTERNS, BUTTON_NEVER_MATCH_PATTERNS)) {
        return "settings";
      }
      if (testButtonMatches(buttonText, ACCEPT_PATTERNS, BUTTON_NEVER_MATCH_PATTERNS)) {
        return "accept";
      }
      if (testButtonMatches(buttonText, ACKNOWLEDGE_PATTERNS, BUTTON_NEVER_MATCH_PATTERNS)) {
        return "acknowledge";
      }
      return "other";
    }
    var BUTTON_LIKE_ELEMENT_SELECTOR = 'button, input[type="button"], input[type="submit"], a, [role="button"], [class*="button"]';
    var POPUP_SEARCH_MAX_TIME = 100;
    var FRAGMENT_NEGATIVES = DETECT_CONTEXT_NEGATIVES.filter((n) => !n.whole);
    var hasFragmentPatterns = (text) => hasHeuristicPatterns(text, "popup", { negatives: FRAGMENT_NEGATIVES });
    var ACCEPTED_LEVELS = {
      off: [],
      reject: ["reject"],
      tier1: ["reject", "tier1"],
      tier2: ["reject", "tier1", "tier2"]
    };
    function getActionablePopups(mode = "reject", timeout = POPUP_SEARCH_MAX_TIME, hitTest = false) {
      const acceptedLevels = ACCEPTED_LEVELS[mode];
      const isActionable = (popup) => acceptedLevels.includes(popup.regexClassification) && isConsentPopup(popup);
      const popups = searchPopups(timeout, hitTest, DEFAULT_HIT_TEST_GRID, true).filter(isActionable);
      return popups.sort((a, b) => classificationRank(a) - classificationRank(b));
    }
    function searchPopups(timeout, hitTest, hitTestGrid, stopOnReject = false) {
      if (!isTopFrame()) {
        return getFramePopups();
      }
      const deadline = performance.now() + timeout;
      const hitTestPopups = hitTest ? findPopupsByHitTest(deadline, hitTestGrid) : [];
      if (stopOnReject && hitTestPopups.some((p) => p.regexClassification === "reject" && isConsentPopup(p))) {
        return hitTestPopups;
      }
      const walkPopups = collectPositionedPopups(deadline);
      return [...walkPopups, ...mergeWalkOverlaps(hitTestPopups, walkPopups)];
    }
    var consentPopups = /* @__PURE__ */ new WeakMap();
    function classificationRank(popup) {
      return ACCEPTED_LEVELS.tier2.indexOf(popup.regexClassification);
    }
    function isConsentPopup(popup) {
      if (!ACCEPTED_LEVELS.tier2.includes(popup.regexClassification)) {
        return false;
      }
      let result = consentPopups.get(popup);
      if (result === void 0) {
        const popupText = popup.text.trim();
        result = !!popupText && hasHeuristicPatterns(popupText, "popup");
        consentPopups.set(popup, result);
      }
      return result;
    }
    function mergeWalkOverlaps(hitTestPopups, walkPopups) {
      return hitTestPopups.filter((h) => {
        const hitIsConsent = isConsentPopup(h);
        const absorbs = (p) => !hitIsConsent || isConsentPopup(p) && classificationRank(p) <= classificationRank(h);
        const walkPopup = walkPopups.find((p) => composedOverlaps(p.element, h.element) && absorbs(p));
        if (walkPopup) {
          (walkPopup.hitPoints ??= []).push(...h.hitPoints ?? []);
        }
        return !walkPopup;
      });
    }
    function getFramePopups() {
      if (window.parent && window.parent !== window.top) {
        return [];
      }
      const frameElement = getFramePopupElement(document);
      const popup = frameElement && toPopupData(frameElement);
      if (!popup) {
        return [];
      }
      popup.source = "frame";
      return [popup];
    }
    function collectPositionedPopups(deadline) {
      const { elements, shadowHosts } = getPopupLikeElements(deadline);
      const potentialPopups = [];
      const expanded = [];
      for (const el of elements) {
        const popup = toPopupData(el, shadowHosts);
        if (!popup) {
          continue;
        }
        const root = performance.now() > deadline ? popup : expandPopupFragment(popup, shadowHosts);
        if (potentialPopups.some((p) => p.element === root.element)) {
          continue;
        }
        if (root !== popup) {
          expanded.push(root.element);
        }
        root.source = "walk";
        potentialPopups.push(root);
      }
      return potentialPopups.filter((p) => !expanded.some((root) => root !== p.element && composedContains(root, p.element)));
    }
    var DEFAULT_HIT_TEST_GRID = {
      columns: [0.1, 0.5, 0.9],
      // banners sit along the top and bottom edges and modals in the middle; rows 150px in added almost nothing in crawls
      edgeRows: [30, 90]
    };
    function findPopupsByHitTest(deadline, grid) {
      const climbed = /* @__PURE__ */ new Map();
      const found = [];
      const toPopup = (el) => el.querySelector(TEXT_ENTRY_SELECTOR) ? null : toPopupRoot(el);
      for (const [x, y] of getHitTestPoints(grid)) {
        if (performance.now() > deadline) {
          return found;
        }
        const path = [];
        let reached = null;
        const shouldStop = (el) => {
          if (climbed.has(el)) {
            reached = climbed.get(el) ?? null;
            return true;
          }
          const overlapped = found.find((p) => composedOverlaps(p.element, el));
          if (overlapped) {
            reached = composedContains(overlapped.element, el) ? overlapped : null;
            return true;
          }
          path.push(el);
          return false;
        };
        const hit = closestHTMLElement(deepElementFromPoint(x, y));
        const popup = climbToPopup(hit, MAX_HIT_TEST_CLIMB_DEPTH, toPopup, shouldStop);
        if (popup) {
          popup.source = "hitTest";
          found.push(popup);
          reached = popup;
        }
        for (const el of path) {
          climbed.set(el, reached);
        }
        if (reached) {
          (reached.hitPoints ??= []).push([x, y]);
        }
      }
      return found;
    }
    function getHitTestPoints(grid) {
      const { innerWidth: width, innerHeight: height } = window;
      const rows = [...grid.edgeRows, height / 2, ...grid.edgeRows.map((y) => height - y)].map((y) => Math.round(y));
      const ys = [...new Set(rows)].filter((y) => y >= 0 && y < height);
      return ys.flatMap((y) => grid.columns.map((column) => [Math.round(column * width), y]));
    }
    var TEXT_ENTRY_SELECTOR = 'textarea, input:not([type]), input[type="text"], input[type="email"], input[type="password"], input[type="search"], input[type="tel"], input[type="number"], input[type="url"]';
    function deepElementFromPoint(x, y) {
      let el = document.elementFromPoint(x, y);
      while (el?.shadowRoot) {
        const inner = el.shadowRoot.elementFromPoint(x, y);
        if (!inner || inner === el) {
          break;
        }
        el = inner;
      }
      return el;
    }
    function closestHTMLElement(el) {
      while (el && !(el instanceof HTMLElement)) {
        el = el.parentElement;
      }
      return el;
    }
    function toPopupData(el, shadowHosts, text = getElementText(el)) {
      if (!text) {
        return null;
      }
      const buttons = getButtonData(el, shadowHosts);
      classifyButtons(buttons);
      return { text, element: el, buttons, regexClassification: classifyPopup(buttons) };
    }
    function hasPopupButtons(text, buttons) {
      return !isOnlyButtonText(text, buttons) && buttons.some((b) => b.regexClassification !== "other");
    }
    function isOnlyButtonText(text, buttons) {
      let rest = text;
      for (const button of buttons) {
        rest = rest.replace(button.text, "");
      }
      return rest.replace(/\s+/g, "").length < 10;
    }
    function toPopupRoot(el, shadowHosts) {
      const text = getElementText(el);
      if (!text || !hasFragmentPatterns(text)) {
        return null;
      }
      const popup = toPopupData(el, shadowHosts, text);
      return popup && hasPopupButtons(text, popup.buttons) ? popup : null;
    }
    var MAX_FRAGMENT_EXPANSION_DEPTH = 6;
    var MAX_HIT_TEST_CLIMB_DEPTH = 8;
    function climbToPopup(el, maxDepth, toPopup, shouldStop) {
      for (let depth = 0; el && depth < maxDepth; depth++, el = getComposedParent(el)) {
        if (shouldStop?.(el) || el === document.body || el === document.documentElement || el.getBoundingClientRect().height > window.innerHeight) {
          return null;
        }
        const popup = toPopup(el);
        if (popup) {
          return popup;
        }
      }
      return null;
    }
    function expandPopupFragment(popup, shadowHosts) {
      if (hasFragmentPatterns(popup.text) && hasPopupButtons(popup.text, popup.buttons)) {
        return popup;
      }
      const parent = getComposedParent(popup.element);
      return climbToPopup(parent, MAX_FRAGMENT_EXPANSION_DEPTH, (el) => toPopupRoot(el, shadowHosts)) ?? popup;
    }
    function getComposedParent(el) {
      if (el.parentElement) {
        return el.parentElement;
      }
      const parent = el.parentNode;
      return parent instanceof ShadowRoot && parent.host instanceof HTMLElement ? parent.host : null;
    }
    function getFramePopupElement(doc) {
      const el = doc.body || doc.documentElement;
      const win = doc.defaultView;
      if (!el || !win || win.innerWidth === 0 || win.innerHeight === 0 || !isStyleVisible(el)) {
        return null;
      }
      return getElementText(el).trim() ? el : null;
    }
    function isStyleVisible(el) {
      return typeof el.checkVisibility !== "function" || el.checkVisibility({ checkVisibilityCSS: true });
    }
    function getElementText(el) {
      const text = el.innerText || "";
      if (!el.shadowRoot) {
        return text;
      }
      const shadowTexts = Array.from(el.shadowRoot.children, (child) => isRenderedTextElement(child) ? getElementText(child) : "");
      return [text, ...shadowTexts].filter((t) => t.trim()).join("\n");
    }
    function isRenderedTextElement(el) {
      return el instanceof HTMLElement && !["STYLE", "SCRIPT", "TEMPLATE", "NOSCRIPT", "LINK", "SLOT"].includes(el.tagName) && window.getComputedStyle(el).display !== "none";
    }
    function composedOverlaps(a, b) {
      return composedContains(a, b) || composedContains(b, a);
    }
    function composedContains(container, node) {
      if (container.contains(node)) {
        return true;
      }
      let root = node.getRootNode();
      while (root instanceof ShadowRoot) {
        if (container.contains(root.host)) {
          return true;
        }
        root = root.host.getRootNode();
      }
      return false;
    }
    function isPopupCandidateVisible(el) {
      return isElementVisible(el) && isStyleVisible(el) && isOnScreen(el);
    }
    function isOnScreen(el) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return window.getComputedStyle(el).overflow === "visible" && Array.from(el.children).some((child) => isOnScreen(child));
      }
      return rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;
    }
    function isDialogLikeElement(node) {
      if (node.tagName === "DIALOG" && node.hasAttribute("open")) {
        return true;
      }
      if (node.getAttribute("role") === "dialog" || node.getAttribute("aria-modal") === "true") {
        return true;
      }
      return false;
    }
    function getPopupLikeElements(deadline) {
      const found = [];
      const shadowHosts = [];
      const roots = [document.documentElement];
      for (let i = 0; i < roots.length; i++) {
        if (i > 0 && performance.now() > deadline) {
          break;
        }
        const walker = document.createTreeWalker(
          roots[i],
          NodeFilter.SHOW_ELEMENT,
          // visit only element nodes
          {
            acceptNode(node) {
              if (node.shadowRoot) {
                shadowHosts.push(node);
                roots.push(node.shadowRoot);
              }
              if (node.tagName === "BODY") {
                return NodeFilter.FILTER_SKIP;
              }
              const style = window.getComputedStyle(node);
              if (style.display === "none") {
                return NodeFilter.FILTER_REJECT;
              }
              const cssPosition = style.position;
              if ((cssPosition === "fixed" || cssPosition === "sticky" || isDialogLikeElement(node)) && isPopupCandidateVisible(node)) {
                return NodeFilter.FILTER_ACCEPT;
              }
              if (performance.now() > deadline) {
                return NodeFilter.FILTER_REJECT;
              }
              return NodeFilter.FILTER_SKIP;
            }
          }
        );
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          found.push(node);
        }
      }
      return { elements: excludeContainers(found.filter((element) => getElementText(element).trim())), shadowHosts };
    }
    function getButtonData(el, shadowHosts) {
      const buttons = [];
      for (const b of excludeContainers(getButtonLikeElements(el, shadowHosts))) {
        if (!isElementVisible(b) || isDisabled(b)) {
          continue;
        }
        const text = getElementText(b).trim() || // <input> values do not appear in innerText
        (b instanceof HTMLInputElement && ["submit", "button"].includes(b.type) ? b.value?.trim() : "");
        if (text) {
          buttons.push({ text, element: b });
        }
      }
      return buttons;
    }
    function getButtonLikeElements(el, shadowHosts = findShadowHosts(el)) {
      const buttons = Array.from(el.querySelectorAll(BUTTON_LIKE_ELEMENT_SELECTOR));
      for (const host of shadowHosts) {
        if (composedContains(el, host)) {
          buttons.push(...host.shadowRoot.querySelectorAll(BUTTON_LIKE_ELEMENT_SELECTOR));
        }
      }
      return buttons;
    }
    function findShadowHosts(root) {
      const hosts = [];
      const candidates = root instanceof HTMLElement ? [root, ...root.querySelectorAll("*")] : root.querySelectorAll("*");
      for (const el of candidates) {
        if (el.shadowRoot) {
          hosts.push(el, ...findShadowHosts(el.shadowRoot));
        }
      }
      return hosts;
    }
    function isDisabled(el) {
      return "disabled" in el && Boolean(el.disabled) || el.hasAttribute("disabled");
    }
    function excludeContainers(elements) {
      const candidates = new Set(elements);
      const containers = /* @__PURE__ */ new Set();
      for (const el of elements) {
        for (let node = el.parentNode; node; node = node.parentNode || (node instanceof ShadowRoot ? node.host : null)) {
          if (candidates.has(node)) {
            containers.add(node);
          }
        }
      }
      return elements.filter((el) => !containers.has(el)).reverse();
    }
    var defaultRunContext = {
      main: true,
      frame: false,
      urlPattern: ""
    };
    var AutoConsentCMPBase = class {
      constructor(autoconsentInstance) {
        this.name = "BASERULE";
        this.runContext = defaultRunContext;
        this.autoconsent = autoconsentInstance;
      }
      get hasSelfTest() {
        throw new Error("Not Implemented");
      }
      get isIntermediate() {
        throw new Error("Not Implemented");
      }
      get isCosmetic() {
        throw new Error("Not Implemented");
      }
      mainWorldEval(snippetId) {
        const snippet = snippets[snippetId];
        if (!snippet) {
          this.autoconsent.config.logs.errors && console.warn("Snippet not found", snippetId);
          return Promise.resolve(false);
        }
        const logsConfig = this.autoconsent.config.logs;
        if (this.autoconsent.config.isMainWorld) {
          logsConfig.evals && console.log("inline eval:", snippetId, snippet);
          let result = false;
          try {
            result = !!snippet.call(globalThis);
          } catch (e) {
            logsConfig.evals && console.error("error evaluating rule", snippetId, e);
          }
          return Promise.resolve(result);
        }
        const snippetSrc = getFunctionBody(snippet);
        logsConfig.evals && console.log("async eval:", snippetId, snippetSrc);
        return requestEval(snippetSrc, snippetId).catch((e) => {
          logsConfig.evals && console.error("error evaluating rule", snippetId, e);
          return false;
        });
      }
      checkRunContext() {
        if (!this.checkFrameContext(isTopFrame())) {
          return false;
        }
        if (this.runContext.urlPattern && !this.hasMatchingUrlPattern()) {
          return false;
        }
        return true;
      }
      checkFrameContext(isTop) {
        const runCtx = {
          ...defaultRunContext,
          ...this.runContext
        };
        if (isTop && !runCtx.main) {
          return false;
        }
        if (!isTop && !runCtx.frame) {
          return false;
        }
        return true;
      }
      hasMatchingUrlPattern() {
        return Boolean(this.runContext?.urlPattern && window.location.href.match(this.runContext.urlPattern));
      }
      detectCmp() {
        throw new Error("Not Implemented");
      }
      async detectPopup() {
        return false;
      }
      optOut() {
        throw new Error("Not Implemented");
      }
      optIn() {
        throw new Error("Not Implemented");
      }
      async test() {
        return Promise.resolve(true);
      }
      async highlightElements(elements, all = false, delayTimeout = 2e3) {
        if (elements.length === 0) {
          return;
        }
        if (!all) {
          elements = [elements[0]];
        }
        this.autoconsent.sendContentMessage({
          type: "visualDelay",
          timeout: delayTimeout
        });
        for (const el of elements) {
          this.autoconsent.config.logs.rulesteps && console.log("highlighting", el);
          highlightNode(el);
        }
        await this.wait(delayTimeout);
        for (const el of elements) {
          unhighlightNode(el);
        }
      }
      // Implementing DomActionsProvider below:
      async clickElement(element) {
        if (this.autoconsent.config.visualTest) {
          await this.highlightElements([element]);
        }
        this.autoconsent.updateState({ clicks: this.autoconsent.state.clicks + 1 });
        return this.autoconsent.domActions.clickElement(element);
      }
      async click(selector, all = false) {
        if (this.autoconsent.config.visualTest) {
          await this.highlightElements(this.elementSelector(selector), all);
        }
        this.autoconsent.updateState({ clicks: this.autoconsent.state.clicks + 1 });
        return this.autoconsent.domActions.click(selector, all);
      }
      elementExists(selector) {
        return this.autoconsent.domActions.elementExists(selector);
      }
      elementVisible(selector, check) {
        return this.autoconsent.domActions.elementVisible(selector, check);
      }
      waitForElement(selector, timeout) {
        return this.autoconsent.domActions.waitForElement(selector, timeout);
      }
      waitForVisible(selector, timeout, check) {
        return this.autoconsent.domActions.waitForVisible(selector, timeout, check);
      }
      async waitForThenClick(selector, timeout, all, retries, retryInterval) {
        if (this.autoconsent.config.visualTest) {
          await this.highlightElements(this.elementSelector(selector), all);
        }
        this.autoconsent.updateState({ clicks: this.autoconsent.state.clicks + 1 });
        return this.autoconsent.domActions.waitForThenClick(selector, timeout, all, retries, retryInterval);
      }
      wait(ms) {
        return this.autoconsent.domActions.wait(ms);
      }
      hide(selector, method) {
        return this.autoconsent.domActions.hide(selector, method);
      }
      stylesheet(cssRule, stylesheetId) {
        return this.autoconsent.domActions.stylesheet(cssRule, stylesheetId);
      }
      removeClass(selector, className) {
        return this.autoconsent.domActions.removeClass(selector, className);
      }
      setStyle(selector, css2) {
        return this.autoconsent.domActions.setStyle(selector, css2);
      }
      addStyle(selector, css2) {
        return this.autoconsent.domActions.addStyle(selector, css2);
      }
      cookieContains(substring) {
        return this.autoconsent.domActions.cookieContains(substring);
      }
      prehide(selector) {
        return this.autoconsent.domActions.prehide(selector);
      }
      undoPrehide() {
        return this.autoconsent.domActions.undoPrehide();
      }
      querySingleReplySelector(selector, parent) {
        return this.autoconsent.domActions.querySingleReplySelector(selector, parent);
      }
      querySelectorChain(selectors) {
        return this.autoconsent.domActions.querySelectorChain(selectors);
      }
      elementSelector(selector) {
        return this.autoconsent.domActions.elementSelector(selector);
      }
      waitForMutation(selector) {
        return this.autoconsent.domActions.waitForMutation(selector);
      }
    };
    var AutoConsentCMP = class extends AutoConsentCMPBase {
      constructor(rule, autoconsentInstance) {
        super(autoconsentInstance);
        this.rule = rule;
        this.name = rule.name;
        this.runContext = rule.runContext || defaultRunContext;
      }
      get hasSelfTest() {
        return !!this.rule.test && this.rule.test.length > 0;
      }
      get isIntermediate() {
        return !!this.rule.intermediate;
      }
      get isCosmetic() {
        return !!this.rule.cosmetic;
      }
      get prehideSelectors() {
        return this.rule.prehideSelectors || [];
      }
      async detectCmp() {
        if (this.rule.detectCmp) {
          return this._runRulesSequentially(this.rule.detectCmp, this.autoconsent.config.logs.detectionsteps);
        }
        return false;
      }
      async detectPopup() {
        if (this.rule.detectPopup) {
          return this._runRulesSequentially(this.rule.detectPopup, this.autoconsent.config.logs.detectionsteps);
        }
        return false;
      }
      async optOut() {
        if (!this.rule.optOut?.length) {
          return false;
        }
        const logsConfig = this.autoconsent.config.logs;
        logsConfig.lifecycle && console.log("Initiated optOut()", this.rule.optOut);
        return this._runRulesSequentially(this.rule.optOut, logsConfig.rulesteps);
      }
      async optIn() {
        if (!this.rule.optIn?.length) {
          return false;
        }
        const logsConfig = this.autoconsent.config.logs;
        logsConfig.lifecycle && console.log("Initiated optIn()", this.rule.optIn);
        return this._runRulesSequentially(this.rule.optIn, logsConfig.rulesteps);
      }
      async test() {
        if (this.hasSelfTest && this.rule.test) {
          return this._runRulesSequentially(this.rule.test, this.autoconsent.config.logs.rulesteps);
        }
        return super.test();
      }
      async evaluateRuleStep(rule) {
        const results = [];
        const logsConfig = this.autoconsent.config.logs;
        if (rule.exists) {
          results.push(this.elementExists(rule.exists));
        }
        if (rule.visible) {
          results.push(this.elementVisible(rule.visible, rule.check));
        }
        if (rule.eval) {
          const res = this.mainWorldEval(rule.eval);
          results.push(res);
        }
        if (rule.waitFor) {
          results.push(this.waitForElement(rule.waitFor, rule.timeout));
        }
        if (rule.waitForVisible) {
          results.push(this.waitForVisible(rule.waitForVisible, rule.timeout, rule.check));
        }
        if (rule.click) {
          results.push(this.click(rule.click, rule.all));
        }
        if (rule.waitForThenClick) {
          results.push(this.waitForThenClick(rule.waitForThenClick, rule.timeout, rule.all, rule.retry, rule.retryInterval));
        }
        if (rule.wait) {
          results.push(this.wait(rule.wait));
        }
        if (rule.hide) {
          results.push(this.hide(rule.hide, rule.method));
        }
        if (rule.stylesheet !== void 0) {
          results.push(this.stylesheet(rule.stylesheet, rule.stylesheetId));
        }
        if (rule.removeClass !== void 0) {
          results.push(rule.selector ? this.removeClass(rule.selector, rule.removeClass) : false);
        }
        if (rule.setStyle !== void 0) {
          results.push(rule.selector ? this.setStyle(rule.selector, rule.setStyle) : false);
        }
        if (rule.addStyle !== void 0) {
          results.push(rule.selector ? this.addStyle(rule.selector, rule.addStyle) : false);
        }
        if (rule.cookieContains) {
          results.push(this.cookieContains(rule.cookieContains));
        }
        if (rule.if) {
          if (!rule.if.exists && !rule.if.visible) {
            console.error("invalid conditional rule", rule.if);
            return false;
          }
          if (!rule.then) {
            console.error('invalid conditional rule, missing "then" step', rule.if);
            return false;
          }
          const condition = await this.evaluateRuleStep(rule.if);
          logsConfig.rulesteps && console.log("Condition is", condition);
          if (condition) {
            results.push(this._runRulesSequentially(rule.then, logsConfig.rulesteps));
          } else if (rule.else) {
            results.push(this._runRulesSequentially(rule.else, logsConfig.rulesteps));
          } else {
            results.push(true);
          }
        }
        if (rule.any) {
          let resultOfAny = false;
          for (const step of rule.any) {
            if (await this.evaluateRuleStep(step)) {
              resultOfAny = true;
              break;
            }
          }
          results.push(resultOfAny);
        }
        if (results.length === 0) {
          logsConfig.errors && console.warn("Unrecognized rule", rule);
          return false;
        }
        const all = await Promise.all(results);
        const result = all.reduce((a, b) => a && b, true);
        if (rule.negated) {
          return !result;
        }
        return result;
      }
      async _runRulesParallel(rules) {
        const results = rules.map((rule) => this.evaluateRuleStep(rule));
        const detections = await Promise.all(results);
        return detections.every((r) => !!r);
      }
      async _runRulesSequentially(rules, logSteps = true) {
        for (const rule of rules) {
          logSteps && console.log("Running rule...", rule);
          const result = await this.evaluateRuleStep(rule);
          logSteps && console.log("...rule result", result);
          if (!result && !rule.optional) {
            return false;
          }
        }
        return true;
      }
    };
    var AutoConsentHeuristicCMP = class extends AutoConsentCMPBase {
      constructor(autoconsentInstance, mode = "reject") {
        super(autoconsentInstance);
        this.popups = [];
        this.name = "HEURISTIC";
        this.runContext = {
          main: true,
          frame: false
          // do not run in iframes for security reasons
        };
        this.mode = mode;
      }
      get hasSelfTest() {
        return true;
      }
      get isIntermediate() {
        return false;
      }
      get isCosmetic() {
        return false;
      }
      async detectCmp() {
        await new Promise((resolve) => setTimeout(resolve, 0));
        this.autoconsent.config.performanceLoggingEnabled && performance.mark("heuristicDetectorStart");
        this.popups = getActionablePopups(
          this.mode,
          this.autoconsent.config.heuristicPopupSearchTimeout,
          this.autoconsent.config.enableHeuristicHitTest
        );
        this.autoconsent.config.performanceLoggingEnabled && performance.mark("heuristicDetectorEnd");
        this.autoconsent.config.performanceLoggingEnabled && performance.measure("heuristicDetector", "heuristicDetectorStart", "heuristicDetectorEnd");
        if (this.popups.length > 0) {
          this.name = `HEURISTIC-${this.popups[0].regexClassification?.toUpperCase()}`;
          return Promise.resolve(true);
        }
        return Promise.resolve(false);
      }
      async detectPopup() {
        if (this.popups.length > 0) {
          if (this.popups.length > 1) {
            this.autoconsent.config.logs.errors && console.warn("Heuristic found multiple popups");
          }
          return true;
        }
        return false;
      }
      getTargetButton() {
        const popup = this.popups[0];
        const level = popup.regexClassification;
        const buttons = popup.buttons;
        const targetButtonType = level === "reject" ? "reject" : level === "tier1" ? "acknowledge" : "accept";
        return buttons.find((button) => button.regexClassification === targetButtonType);
      }
      optOut() {
        const button = this.getTargetButton();
        if (button) {
          return this.clickElement(button.element);
        }
        return Promise.resolve(false);
      }
      optIn() {
        throw new Error("Not Implemented");
      }
      async test() {
        const button = this.getTargetButton();
        if (button) {
          await this.wait(500);
          return !isElementVisible(button.element);
        }
        return false;
      }
    };
    var cookieSettingsButton = "#truste-show-consent";
    var shortcutOptOut = "#truste-consent-required";
    var shortcutOptIn = "#truste-consent-button";
    var popupContent = "#truste-consent-content";
    var bannerOverlay = "#trustarc-banner-overlay";
    var bannerContainer = "#truste-consent-track";
    var prefCenterDeclineAll = [
      ".truste_popframe.trustarc_newcm_container",
      'button[data-button-key="decline_all"], .trustarc-declineall-btn'
    ];
    var TrustArcTop = class extends AutoConsentCMPBase {
      constructor(autoconsentInstance) {
        super(autoconsentInstance);
        this.name = "TrustArc-top";
        this.prehideSelectors = [".trustarc-banner-container", `.truste_popframe,.truste_overlay,.truste_box_overlay,${bannerContainer}`];
        this.runContext = {
          main: true,
          frame: false
        };
        this._shortcutButton = null;
        this._optInDone = false;
        this._optOutDone = false;
      }
      get hasSelfTest() {
        return true;
      }
      get isIntermediate() {
        if (this._optInDone || this._optOutDone) {
          return false;
        }
        return !this._shortcutButton;
      }
      get isCosmetic() {
        return false;
      }
      async detectCmp() {
        const result = this.elementExists(`${cookieSettingsButton},${bannerContainer}`);
        if (result) {
          this._shortcutButton = document.querySelector(shortcutOptOut);
        }
        return result;
      }
      async detectPopup() {
        return this.elementVisible(`${popupContent},${bannerOverlay},${bannerContainer}`, "any");
      }
      async optOut() {
        if (this.elementExists(shortcutOptOut)) {
          const shortcutVisible = this.elementVisible(shortcutOptOut, "any");
          await this.click(shortcutOptOut);
          if (shortcutVisible || !this.elementExists(`${bannerContainer}.ta-show`)) {
            return true;
          }
          this._shortcutButton = null;
        }
        hideElements(getStyleElement(), `.truste_popframe, .truste_overlay, .truste_box_overlay, ${bannerContainer}`);
        await this.click(cookieSettingsButton);
        if (await this.waitForElement(prefCenterDeclineAll, 3e3)) {
          this._optOutDone = true;
          await this.click(prefCenterDeclineAll);
        }
        setTimeout(() => {
          getStyleElement().remove();
        }, 1e4);
        return true;
      }
      async optIn() {
        this._optInDone = true;
        return await this.click(shortcutOptIn);
      }
      async test() {
        await this.wait(500);
        return await this.mainWorldEval("EVAL_TRUSTARC_TOP");
      }
    };
    var Cookiebot = class extends AutoConsentCMPBase {
      constructor() {
        super(...arguments);
        this.name = "Cybotcookiebot";
        this.prehideSelectors = [
          "#CybotCookiebotDialog,#CybotCookiebotDialogBodyUnderlay,#dtcookie-container,#cookiebanner,#cb-cookieoverlay,.modal--cookie-banner,#cookiebanner_outer,#CookieBanner"
        ];
      }
      get hasSelfTest() {
        return true;
      }
      get isIntermediate() {
        return false;
      }
      get isCosmetic() {
        return false;
      }
      async detectCmp() {
        return await this.mainWorldEval("EVAL_COOKIEBOT_1");
      }
      async detectPopup() {
        return this.mainWorldEval("EVAL_COOKIEBOT_2");
      }
      async optOut() {
        if (this.elementVisible("#CybotCookiebotDialogBodyLevelButtonLevelOptinDeclineAll")) {
          return await this.click("#CybotCookiebotDialogBodyLevelButtonLevelOptinDeclineAll");
        }
        await this.wait(500);
        let res = await this.mainWorldEval("EVAL_COOKIEBOT_3");
        await this.wait(1e3);
        res = res && await this.mainWorldEval("EVAL_COOKIEBOT_4");
        if (this.elementVisible("#CybotCookiebotDialogBodyButtonDecline")) {
          return await this.click("#CybotCookiebotDialogBodyButtonDecline");
        }
        return res;
      }
      async optIn() {
        if (this.elementExists("#dtcookie-container")) {
          return await this.click(".h-dtcookie-accept");
        }
        await this.click(".CybotCookiebotDialogBodyLevelButton:not(:checked):enabled", true);
        await this.click("#CybotCookiebotDialogBodyLevelButtonAccept");
        await this.click("#CybotCookiebotDialogBodyButtonAccept");
        return true;
      }
      async test() {
        await this.wait(500);
        return await this.mainWorldEval("EVAL_COOKIEBOT_5");
      }
    };
    var SourcePoint = class extends AutoConsentCMPBase {
      constructor() {
        super(...arguments);
        this.name = "Sourcepoint-frame";
        this.prehideSelectors = ["div[id^='sp_message_container_'],.message-overlay", "#sp_privacy_manager_container"];
        this.ccpaNotice = false;
        this.ccpaPopup = false;
        this.runContext = {
          main: true,
          frame: true
        };
      }
      get hasSelfTest() {
        return false;
      }
      get isIntermediate() {
        return false;
      }
      get isCosmetic() {
        return false;
      }
      async detectCmp() {
        const url = new URL(location.href);
        if (url.searchParams.has("message_id") && url.hostname === "ccpa-notice.sp-prod.net") {
          this.ccpaNotice = true;
          return true;
        }
        if (url.hostname === "ccpa-pm.sp-prod.net") {
          this.ccpaPopup = true;
          return true;
        }
        return (url.pathname === "/index.html" || url.pathname === "/privacy-manager/index.html" || url.pathname === "/ccpa_pm/index.html" || url.pathname === "/us_pm/index.html") && (url.searchParams.has("message_id") || url.searchParams.has("requestUUID") || url.searchParams.has("consentUUID"));
      }
      async detectPopup() {
        if (this.ccpaNotice) {
          return true;
        }
        if (this.ccpaPopup) {
          return await this.waitForElement(".priv-save-btn", 2e3);
        }
        await this.waitForElement(
          ".sp_choice_type_11,.sp_choice_type_12,.sp_choice_type_13,.sp_choice_type_ACCEPT_ALL,.sp_choice_type_SAVE_AND_EXIT",
          2e3
        );
        return !this.elementExists(".sp_choice_type_9");
      }
      async optIn() {
        await this.waitForElement(".sp_choice_type_11,.sp_choice_type_ACCEPT_ALL", 2e3);
        if (await this.click(".sp_choice_type_11")) {
          return true;
        }
        if (await this.click(".sp_choice_type_ACCEPT_ALL")) {
          return true;
        }
        return false;
      }
      isManagerOpen() {
        if (location.pathname === "/privacy-manager/index.html" || location.pathname === "/ccpa_pm/index.html") {
          return true;
        }
        if (location.pathname === "/us_pm/index.html" && !document.querySelector(".sp_choice_type_11,.sp_choice_type_ACCEPT_ALL")) {
          return true;
        }
        return false;
      }
      async optOut() {
        await this.wait(500);
        const logsConfig = this.autoconsent.config.logs;
        if (this.ccpaPopup) {
          const toggles = document.querySelectorAll(
            ".priv-purpose-container .sp-switch-arrow-block a.neutral.on .right"
          );
          for (const t of toggles) {
            t.click();
          }
          const switches = document.querySelectorAll(
            ".priv-purpose-container .sp-switch-arrow-block a.switch-bg.on"
          );
          for (const t of switches) {
            t.click();
          }
          return await this.click(".priv-save-btn");
        }
        if (this.elementVisible(".sp_choice_type_SE", "any")) {
          await this.click(
            [
              "xpath///div[contains(., 'Do not share my personal information') and contains(@class, 'switch-container')]",
              ".pm-switch[aria-checked=false] .slider"
            ],
            false
          );
          return await this.click(".sp_choice_type_SE");
        }
        if (!this.isManagerOpen()) {
          const manageSelector = '.sp_choice_type_12,[data-choice]:not([class*="sp_choice_type_"])';
          const actionable = await this.waitForVisible(`${manageSelector},.sp_choice_type_13`);
          if (!actionable) {
            return false;
          }
          if (this.elementVisible(".sp_choice_type_13", "any")) {
            return await this.click(".sp_choice_type_13");
          }
          await this.click(manageSelector);
          await waitFor(() => this.isManagerOpen(), 200, 100);
        }
        await this.waitForElement(".type-modal", 2e4);
        if (this.elementExists("[role=tablist]")) {
          await this.waitForElement("[role=tablist] [role=tab]", 1e4);
        }
        this.waitForThenClick(".ccpa-stack .pm-switch[aria-checked=true] .slider", 500, true);
        try {
          const rejectSelector1 = ".sp_choice_type_REJECT_ALL";
          const rejectSelector2 = ".reject-toggle";
          const path = await Promise.race([
            this.waitForElement(rejectSelector1, 2e3).then((success) => success ? 0 : -1),
            this.waitForElement(rejectSelector2, 2e3).then((success) => success ? 1 : -1),
            this.waitForElement(".pm-features", 2e3).then((success) => success ? 2 : -1)
          ]);
          if (path === 0) {
            await this.waitForVisible(rejectSelector1);
            return await this.click(rejectSelector1);
          } else if (path === 1) {
            await this.click(rejectSelector2);
          } else if (path === 2) {
            await this.waitForElement(".pm-features", 1e4);
            await this.click(".checked > span", true);
            await this.click(".chevron");
          }
        } catch (e) {
          logsConfig.errors && console.warn(e);
        }
        return await this.click(".sp_choice_type_SAVE_AND_EXIT");
      }
    };
    var ConsentManager = class extends AutoConsentCMPBase {
      constructor() {
        super(...arguments);
        this.name = "consentmanager.net";
        this.prehideSelectors = ["#cmpbox,#cmpbox2"];
        this.apiAvailable = false;
      }
      get hasSelfTest() {
        return this.apiAvailable;
      }
      get isIntermediate() {
        return false;
      }
      get isCosmetic() {
        return false;
      }
      async detectCmp() {
        this.apiAvailable = await this.mainWorldEval("EVAL_CONSENTMANAGER_1");
        if (!this.apiAvailable) {
          return this.elementExists("#cmpbox");
        } else {
          return true;
        }
      }
      async detectPopup() {
        if (this.elementVisible("#cmpbox .cmpmore", "any")) {
          return true;
        }
        if (!this.apiAvailable && this.elementVisible("#cmpbox", "any")) {
          this.apiAvailable = await this.mainWorldEval("EVAL_CONSENTMANAGER_1");
        }
        if (this.apiAvailable) {
          await this.wait(500);
          return await this.mainWorldEval("EVAL_CONSENTMANAGER_2");
        }
        return false;
      }
      async optOut() {
        await this.wait(500);
        if (this.apiAvailable) {
          return await this.mainWorldEval("EVAL_CONSENTMANAGER_3");
        }
        if (await this.click(".cmpboxbtnno")) {
          return true;
        }
        if (this.elementExists(".cmpwelcomeprpsbtn")) {
          await this.click(".cmpwelcomeprpsbtn > a[aria-checked=true]", true);
          await this.click(".cmpboxbtnsave");
          return true;
        }
        await this.click(".cmpboxbtncustom");
        await this.waitForElement(".cmptblbox", 2e3);
        await this.click(".cmptdchoice > a[aria-checked=true]", true);
        await this.click(".cmpboxbtnyescustomchoices");
        this.hide("#cmpwrapper,#cmpbox", "display");
        return true;
      }
      async optIn() {
        if (this.apiAvailable) {
          return await this.mainWorldEval("EVAL_CONSENTMANAGER_4");
        }
        return await this.click(".cmpboxbtnyes");
      }
      async test() {
        if (this.apiAvailable) {
          return await this.mainWorldEval("EVAL_CONSENTMANAGER_5");
        }
        return false;
      }
    };
    var Evidon = class extends AutoConsentCMPBase {
      constructor() {
        super(...arguments);
        this.name = "Evidon";
      }
      get hasSelfTest() {
        return false;
      }
      get isIntermediate() {
        return false;
      }
      get isCosmetic() {
        return false;
      }
      async detectCmp() {
        return this.elementExists("#_evidon_banner, #_evidon-barrier-wrapper");
      }
      async detectPopup() {
        return this.elementVisible("#_evidon_banner, #_evidon-barrier-wrapper #_evidon-banner", "any");
      }
      async optOut() {
        if (await this.click("#_evidon-decline-button, #_evidon-barrier-declinebutton, #_evidon_banner #RejectLink")) {
          return true;
        }
        hideElements(getStyleElement(), "#evidon-prefdiag-overlay,#evidon-prefdiag-background,#_evidon-background");
        await this.waitForThenClick("#_evidon-option-button");
        await this.waitForElement("#evidon-prefdiag-overlay", 5e3);
        await this.wait(500);
        await this.waitForThenClick("#evidon-prefdiag-decline");
        return true;
      }
      async optIn() {
        return await this.click("#_evidon-accept-button, #_evidon-banner-acceptbutton");
      }
    };
    var Onetrust = class extends AutoConsentCMPBase {
      constructor() {
        super(...arguments);
        this.name = "Onetrust";
        this.prehideSelectors = ["#onetrust-banner-sdk,#onetrust-consent-sdk,.onetrust-pc-dark-filter,.js-consent-banner"];
      }
      get hasSelfTest() {
        return true;
      }
      get isIntermediate() {
        return false;
      }
      get isCosmetic() {
        return false;
      }
      // Some sites pre-render the banner before the SDK loads, and clicks before then may be lost.
      // Sites that copy the markup without the SDK never get #onetrust-style, so only wait when the page loads the SDK.
      async waitForSdk() {
        if (this.elementExists("#onetrust-style")) {
          return;
        }
        const sdkRef = /cookielaw\.org|otSDKStub|otBannerSdk/;
        const sdkExpected = Array.from(document.scripts).some((s) => sdkRef.test(s.src) || !s.src && sdkRef.test(s.textContent || ""));
        if (sdkExpected) {
          await this.waitForElement("#onetrust-style", 1e4);
        }
      }
      async detectCmp() {
        return this.elementExists("#onetrust-banner-sdk") || this.elementVisible("#onetrust-pc-sdk", "any");
      }
      async detectPopup() {
        return this.elementVisible("#onetrust-banner-sdk,#onetrust-pc-sdk", "any");
      }
      async optOut() {
        await this.wait(500);
        await this.waitForSdk();
        if (this.elementVisible("#onetrust-reject-all-handler", "any")) {
          return await this.click("#onetrust-reject-all-handler");
        }
        if (this.elementVisible(".ot-pc-refuse-all-handler", "any")) {
          return await this.click(".ot-pc-refuse-all-handler");
        }
        if (this.elementVisible(".js-reject-cookies", "any")) {
          return await this.click(".js-reject-cookies");
        }
        if (this.elementVisible(".onetrust-close-btn-handler", "any")) {
          const closeBtn = document.querySelector(".onetrust-close-btn-handler");
          const btnText = closeBtn?.textContent?.toLowerCase() || "";
          const rejectPatterns = ["without", "ohne", "sans", "sin ", "zonder", "senza", "refuse", "decline", "reject", "ablehnen"];
          if (rejectPatterns.some((pattern) => btnText.includes(pattern))) {
            return await this.click(".onetrust-close-btn-handler");
          }
          const banner = document.getElementById("onetrust-banner-sdk");
          const isCloseOnlyNotice = banner?.classList.contains("ot-close-btn-link") && !this.elementExists(
            "#onetrust-accept-btn-handler,#onetrust-reject-all-handler,#onetrust-pc-btn-handler,.ot-sdk-show-settings,button.js-cookie-settings"
          );
          if (isCloseOnlyNotice) {
            return await this.click(".onetrust-close-btn-handler");
          }
        }
        if (this.elementExists("#onetrust-pc-btn-handler")) {
          await this.click("#onetrust-pc-btn-handler");
        } else {
          await this.click(".ot-sdk-show-settings,button.js-cookie-settings");
        }
        await this.waitForElement("#onetrust-consent-sdk", 2e3);
        await this.wait(1e3);
        await this.click("#onetrust-consent-sdk input.category-switch-handler:checked,.js-editor-toggle-state:checked", true);
        await this.wait(1e3);
        await this.waitForElement(".save-preference-btn-handler,.js-consent-save", 2e3);
        await this.click(".save-preference-btn-handler,.js-consent-save");
        await this.waitForVisible("#onetrust-banner-sdk", 5e3, "none");
        return true;
      }
      async optIn() {
        await this.waitForSdk();
        return await this.click("#onetrust-accept-btn-handler,#accept-recommended-btn-handler,.js-accept-cookies");
      }
      async test() {
        return await waitFor(() => this.mainWorldEval("EVAL_ONETRUST_1"), 10, 500);
      }
    };
    var Klaro = class extends AutoConsentCMPBase {
      constructor() {
        super(...arguments);
        this.name = "Klaro";
        this.prehideSelectors = [".klaro"];
        this.settingsOpen = false;
      }
      get hasSelfTest() {
        return true;
      }
      get isIntermediate() {
        return false;
      }
      get isCosmetic() {
        return false;
      }
      async detectCmp() {
        if (this.elementExists(".klaro > .cookie-modal")) {
          this.settingsOpen = true;
          return true;
        }
        return this.elementExists(".klaro > .cookie-notice");
      }
      async detectPopup() {
        return this.elementVisible(".klaro > .cookie-notice,.klaro > .cookie-modal", "any");
      }
      async optOut() {
        const apiOptOutSuccess = await this.mainWorldEval("EVAL_KLARO_TRY_API_OPT_OUT");
        if (apiOptOutSuccess) {
          return true;
        }
        if (await this.click(".klaro .cn-decline")) {
          return true;
        }
        await this.mainWorldEval("EVAL_KLARO_OPEN_POPUP");
        if (await this.click(".klaro .cn-decline")) {
          return true;
        }
        await this.click(
          ".cm-purpose:not(.cm-toggle-all) > input:not(.half-checked,.required,.only-required),.cm-purpose:not(.cm-toggle-all) > div > input:not(.half-checked,.required,.only-required)",
          true
        );
        return await this.click(".cm-btn-accept,.cm-button");
      }
      async optIn() {
        if (await this.click(".klaro .cm-btn-accept-all")) {
          return true;
        }
        if (this.settingsOpen) {
          await this.click(".cm-purpose:not(.cm-toggle-all) > input.half-checked", true);
          return await this.click(".cm-btn-accept");
        }
        return await this.click(".klaro .cookie-notice .cm-btn-success");
      }
      async test() {
        return await this.mainWorldEval("EVAL_KLARO_1");
      }
    };
    var POPUP_SELECTOR = ".unic .unic-box,.unic .unic-bar,.unic .unic-modal";
    var SHADOW_HOST = "#uniccmp";
    var Uniconsent = class extends AutoConsentCMPBase {
      constructor() {
        super(...arguments);
        this.name = "Uniconsent";
      }
      get prehideSelectors() {
        return [".unic", ".modal:has(.unic)", SHADOW_HOST];
      }
      get hasSelfTest() {
        return true;
      }
      get isIntermediate() {
        return false;
      }
      get isCosmetic() {
        return false;
      }
      // Newer versions render the popup inside an open shadow root on #uniccmp
      sel(selector) {
        return document.querySelector(SHADOW_HOST)?.shadowRoot ? [SHADOW_HOST, selector] : selector;
      }
      get root() {
        return document.querySelector(SHADOW_HOST)?.shadowRoot || document;
      }
      async detectCmp() {
        return this.elementExists(this.sel(POPUP_SELECTOR));
      }
      async detectPopup() {
        return this.elementVisible(this.sel(POPUP_SELECTOR), "any");
      }
      async optOut() {
        await this.waitForElement(this.sel(".unic button"), 1e3);
        if (this.elementVisible(this.sel(".unic .unic-reject-all-button"), "any")) {
          return this.rejectAll();
        }
        if (this.elementExists(this.sel(".unic .unic-manage-options-button"))) {
          await this.click(this.sel(".unic .unic-manage-options-button"));
        } else {
          this.root.querySelectorAll(".unic button").forEach((button) => {
            const text = button.textContent || "";
            if (text.includes("Manage Options") || text.includes("Optionen verwalten")) {
              button.click();
            }
          });
        }
        if (await this.waitForElement(this.sel(".unic .unic-reject-all-button"), 1e3)) {
          return this.rejectAll();
        }
        if (await this.waitForElement(this.sel(".unic input[type=checkbox]"), 1e3)) {
          await this.waitForElement(this.sel(".unic button"), 1e3);
          this.root.querySelectorAll(".unic input[type=checkbox]").forEach((c) => {
            if (c.checked) {
              c.click();
            }
          });
          if (this.elementExists(this.sel(".unic .unic-confirm-button"))) {
            await this.click(this.sel(".unic .unic-confirm-button"));
            await this.wait(500);
            return true;
          }
          const buttons = [...this.root.querySelectorAll(".unic button")];
          for (const pattern of [
            "Reject All",
            "Alle ablehnen",
            "Confirm Choices",
            "Save Choices",
            "Auswahl speichern",
            "Auswahl best\xE4tigen"
          ]) {
            const b = buttons.find((button) => (button.textContent || "").includes(pattern));
            if (b) {
              b.click();
              await this.wait(500);
              return true;
            }
          }
        }
        return false;
      }
      async rejectAll() {
        await this.click(this.sel(".unic .unic-reject-all-button"));
        await this.wait(500);
        return true;
      }
      async optIn() {
        if (this.elementExists(this.sel(".unic .unic-agree-all-button"))) {
          return this.click(this.sel(".unic .unic-agree-all-button"));
        }
        return this.waitForThenClick(this.sel(".unic #unic-agree"));
      }
      async test() {
        await this.wait(1e3);
        return this.elementVisible(this.sel(POPUP_SELECTOR), "none");
      }
    };
    var Tiktok = class extends AutoConsentCMPBase {
      constructor() {
        super(...arguments);
        this.name = "tiktok.com";
      }
      get hasSelfTest() {
        return true;
      }
      get isIntermediate() {
        return false;
      }
      get isCosmetic() {
        return false;
      }
      getShadowRoot() {
        const container = document.querySelector("tiktok-cookie-banner");
        if (!container) {
          return null;
        }
        return container.shadowRoot;
      }
      async detectCmp() {
        return this.elementExists("tiktok-cookie-banner");
      }
      async detectPopup() {
        await this.waitForElement(["tiktok-cookie-banner", ".tiktok-cookie-banner"], 1e3);
        const banner = this.getShadowRoot()?.querySelector(".tiktok-cookie-banner");
        return isElementVisible(banner);
      }
      async optOut() {
        const logsConfig = this.autoconsent.config.logs;
        const declineButton = this.getShadowRoot()?.querySelector(".button-wrapper button:first-child");
        if (declineButton) {
          logsConfig.rulesteps && console.log("[clicking]", declineButton);
          declineButton.click();
          return true;
        } else {
          logsConfig.errors && console.log("no decline button found");
          return false;
        }
      }
      async optIn() {
        const logsConfig = this.autoconsent.config.logs;
        const acceptButton = this.getShadowRoot()?.querySelector(".button-wrapper button:last-child");
        if (acceptButton) {
          logsConfig.rulesteps && console.log("[clicking]", acceptButton);
          acceptButton.click();
          return true;
        } else {
          logsConfig.errors && console.log("no accept button found");
          return false;
        }
      }
      async test() {
        const match = document.cookie.match(/cookie-consent=([^;]+)/);
        if (!match) {
          return false;
        }
        const value = JSON.parse(decodeURIComponent(match[1]));
        return Object.values(value).every((x) => typeof x !== "boolean" || x === false);
      }
    };
    var Admiral = class extends AutoConsentCMPBase {
      constructor() {
        super(...arguments);
        this.name = "Admiral";
        this.consentCardSelector = "div > div[class*=Card] > div[class*=Frame] > div[class*=Pills] > button[class*=Pills__StyledPill]";
      }
      getVrmNotice() {
        return Array.from(document.querySelectorAll("body > div")).find((element) => {
          const text = element.innerText || "";
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return style.position === "fixed" && rect.width > 0 && rect.height > 0 && text.includes("Your Privacy") && text.includes("VRM") && text.includes("Admiral");
        });
      }
      isVisibleElement(element) {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
      }
      getVrmCloseButton() {
        const notice = this.getVrmNotice();
        const closeButton = notice?.querySelector('button[aria-label="Close"]');
        return closeButton && this.isVisibleElement(closeButton) ? closeButton : null;
      }
      get hasSelfTest() {
        return false;
      }
      get isIntermediate() {
        return false;
      }
      get isCosmetic() {
        return false;
      }
      async detectCmp() {
        return await this.elementExists(this.consentCardSelector) || Boolean(this.getVrmNotice());
      }
      async detectPopup() {
        return await this.elementVisible(this.consentCardSelector, "any") || Boolean(this.getVrmNotice());
      }
      async optOut() {
        const rejectAllSelector = "xpath///button[contains(., 'Afvis alle') or contains(., 'Reject all') or contains(., 'Odbaci sve') or contains(., 'Rechazar todo') or contains(., 'Atmesti visus') or contains(., 'Odm\xEDtnout v\u0161e') or contains(., '\u0391\u03C0\u03CC\u03C1\u03C1\u03B9\u03C8\u03B7 \u03CC\u03BB\u03C9\u03BD') or contains(., 'Rejeitar tudo') or contains(., 'T\xFCm\xFCn\xFC reddet') or contains(., '\u041E\u0442\u043A\u043B\u043E\u043D\u0438\u0442\u044C \u0432\u0441\u0435') or contains(., 'Noraid\u012Bt visu') or contains(., 'Avvisa alla') or contains(., 'Odrzu\u0107 wszystkie') or contains(., 'Alles afwijzen') or contains(., '\u041E\u0442\u0445\u0432\u044A\u0440\u043B\u044F\u043D\u0435 \u043D\u0430 \u0432\u0441\u0438\u0447\u043A\u0438') or contains(., 'Rifiuta tutto') or contains(., 'Zavrni vse') or contains(., 'Az \xF6sszes elutas\xEDt\xE1sa') or contains(., 'Respinge\u021Bi tot') or contains(., 'Alles ablehnen') or contains(., 'Tout rejeter') or contains(., 'Odmietnu\u0165 v\u0161etko') or contains(., 'L\xFCkka k\xF5ik tagasi') or contains(., 'Hylk\xE4\xE4 kaikki')]";
        if (await this.waitForElement(rejectAllSelector, 500)) {
          const rejectButton = this.elementSelector(rejectAllSelector)[0];
          if (rejectButton.disabled) {
            const cardBody = rejectButton.closest("div[class*=CardHeader]")?.parentElement?.querySelector("div[class*=CardBody]");
            if (cardBody) {
              cardBody.scrollTop = cardBody.scrollHeight;
            }
            await waitFor(() => !rejectButton.disabled, 10, 200);
          }
          return await this.click(rejectAllSelector);
        }
        const vrmCloseButton = this.getVrmCloseButton();
        if (vrmCloseButton) {
          return await this.clickElement(vrmCloseButton);
        }
        const purposesButtonSelector = "xpath///button[contains(., 'Zwecke') or contains(., '\u03A3\u03BA\u03BF\u03C0\u03BF\u03AF') or contains(., 'Purposes') or contains(., '\u0426\u0435\u043B\u0438') or contains(., 'Eesm\xE4rgid') or contains(., 'Tikslai') or contains(., 'Svrhe') or contains(., 'Cele') or contains(., '\xDA\u010Dely') or contains(., 'Finalidades') or contains(., 'M\u0113r\u0137i') or contains(., 'Scopuri') or contains(., 'Fines') or contains(., '\xC4ndam\xE5l') or contains(., 'Finalit\xE9s') or contains(., 'Doeleinden') or contains(., 'Tarkoitukset') or contains(., 'Scopi') or contains(., 'Ama\xE7lar') or contains(., 'Nameni') or contains(., 'C\xE9lok') or contains(., 'Form\xE5l')]";
        const saveAndExitSelector = "xpath///button[contains(., 'Spara & avsluta') or contains(., 'Save & exit') or contains(., 'Ulo\u017Eit a ukon\u010Dit') or contains(., 'Enregistrer et quitter') or contains(., 'Speichern & Verlassen') or contains(., 'Tallenna ja poistu') or contains(., 'I\u0161saugoti ir i\u0161eiti') or contains(., 'Opslaan & afsluiten') or contains(., 'Guardar y salir') or contains(., 'Shrani in zapri') or contains(., 'Ulo\u017Ei\u0165 a ukon\u010Di\u0165') or contains(., 'Kaydet ve \xE7\u0131k\u0131\u015F yap') or contains(., '\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0438 \u0432\u044B\u0439\u0442\u0438') or contains(., 'Salvesta ja v\xE4lju') or contains(., 'Salva ed esci') or contains(., 'Gem & afslut') or contains(., '\u0391\u03C0\u03BF\u03B8\u03AE\u03BA\u03B5\u03C5\u03C3\u03B7 \u03BA\u03B1\u03B9 \u03AD\u03BE\u03BF\u03B4\u03BF\u03C2') or contains(., 'Saglab\u0101t un iziet') or contains(., 'Ment\xE9s \xE9s kil\xE9p\xE9s') or contains(., 'Guardar e sair') or contains(., 'Zapisz & zako\u0144cz') or contains(., 'Salvare \u0219i ie\u0219ire') or contains(., 'Spremi i iza\u0111i') or contains(., '\u0417\u0430\u043F\u0430\u0437\u0432\u0430\u043D\u0435 \u0438 \u0438\u0437\u0445\u043E\u0434')]";
        if (await this.waitForThenClick(purposesButtonSelector) && await this.waitForVisible(saveAndExitSelector)) {
          const popupBody = this.elementSelector(saveAndExitSelector)[0].parentElement?.parentElement;
          const checkboxes = popupBody?.querySelectorAll("input[type=checkbox]:checked");
          checkboxes?.forEach((checkbox) => checkbox.click());
          return await this.click(saveAndExitSelector);
        }
        return false;
      }
      async optIn() {
        return await this.click(
          "xpath///button[contains(., 'Sprejmi vse') or contains(., 'Prihvati sve') or contains(., 'Godk\xE4nn alla') or contains(., 'Prija\u0165 v\u0161etko') or contains(., '\u041F\u0440\u0438\u043D\u044F\u0442\u044C \u0432\u0441\u0435') or contains(., 'Aceptar todo') or contains(., '\u0391\u03C0\u03BF\u03B4\u03BF\u03C7\u03AE \u03CC\u03BB\u03C9\u03BD') or contains(., 'Zaakceptuj wszystkie') or contains(., 'Accetta tutto') or contains(., 'Priimti visus') or contains(., 'Pie\u0146emt visu') or contains(., 'T\xFCm\xFCn\xFC kabul et') or contains(., 'Az \xF6sszes elfogad\xE1sa') or contains(., 'Accept all') or contains(., '\u041F\u0440\u0438\u0435\u043C\u0430\u043D\u0435 \u043D\u0430 \u0432\u0441\u0438\u0447\u043A\u0438') or contains(., 'Accepter alle') or contains(., 'Hyv\xE4ksy kaikki') or contains(., 'Tout accepter') or contains(., 'Alles accepteren') or contains(., 'Aktsepteeri k\xF5ik') or contains(., 'P\u0159ijmout v\u0161e') or contains(., 'Alles akzeptieren') or contains(., 'Aceitar tudo') or contains(., 'Accepta\u021Bi tot')]"
        );
      }
    };
    var dynamicCMPs = [TrustArcTop, Cookiebot, SourcePoint, ConsentManager, Evidon, Onetrust, Klaro, Uniconsent, Tiktok, Admiral];
    var DEFAULT_CLICK_RETRY_INTERVAL = 300;
    var CLICK_RETRY_POLL_INTERVAL = 50;
    var DomActions = class {
      constructor(autoconsentInstance) {
        this.autoconsentInstance = autoconsentInstance;
      }
      async clickElement(element) {
        if (!element || !(element instanceof HTMLElement)) {
          return false;
        }
        this.autoconsentInstance.config.logs.rulesteps && console.log("[clickElement]", element);
        element.click();
        return true;
      }
      async click(selector, all = false) {
        const elements = this.elementSelector(selector);
        this.autoconsentInstance.config.logs.rulesteps && console.log("[click]", selector, all, elements);
        if (elements.length > 0) {
          if (all) {
            for (const e of elements) {
              e.click();
              await new Promise((resolve) => setTimeout(resolve, 0));
            }
          } else {
            elements[0].click();
          }
        }
        return elements.length > 0;
      }
      elementExists(selector) {
        const exists = this.elementSelector(selector).length > 0;
        return exists;
      }
      elementVisible(selector, check = "all") {
        const elem = this.elementSelector(selector);
        const results = new Array(elem.length);
        elem.forEach((e, i) => {
          results[i] = isElementVisible(e);
        });
        if (check === "none") {
          return results.every((r) => !r);
        } else if (results.length === 0) {
          return false;
        } else if (check === "any") {
          return results.some((r) => r);
        }
        return results.every((r) => r);
      }
      waitForElement(selector, timeout = 1e4) {
        const interval = 200;
        const times = Math.ceil(timeout / interval);
        this.autoconsentInstance.config.logs.rulesteps && console.log("[waitForElement]", selector);
        return waitFor(() => this.elementSelector(selector).length > 0, times, interval);
      }
      waitForVisible(selector, timeout = 1e4, check = "any") {
        const interval = 200;
        const times = Math.ceil(timeout / interval);
        this.autoconsentInstance.config.logs.rulesteps && console.log("[waitForVisible]", selector);
        return waitFor(() => this.elementVisible(selector, check), times, interval);
      }
      async waitForThenClick(selector, timeout = 1e4, all = false, retries = 0, retryInterval = DEFAULT_CLICK_RETRY_INTERVAL) {
        await this.waitForElement(selector, timeout);
        let clicked = await this.click(selector, all);
        for (let attempt = 0; clicked && attempt < retries; attempt++) {
          const pollTimes = Math.ceil(retryInterval / CLICK_RETRY_POLL_INTERVAL);
          const isGone = await waitFor(() => !this.elementVisible(selector, "any"), pollTimes, CLICK_RETRY_POLL_INTERVAL);
          if (isGone) {
            break;
          }
          this.autoconsentInstance.config.logs.rulesteps && console.log("[waitForThenClick] retrying click", selector);
          clicked = await this.click(selector, all);
        }
        return clicked;
      }
      wait(ms) {
        this.autoconsentInstance.config.logs.rulesteps && this.autoconsentInstance.config.logs.waits && console.log("[wait]", ms);
        return new Promise((resolve) => {
          setTimeout(() => {
            resolve(true);
          }, ms);
        });
      }
      cookieContains(substring) {
        return document.cookie.includes(substring);
      }
      hide(selector, method) {
        this.autoconsentInstance.config.logs.rulesteps && console.log("[hide]", selector);
        const styleEl = getStyleElement();
        return hideElements(styleEl, selector, method);
      }
      stylesheet(cssRule, stylesheetId) {
        this.autoconsentInstance.config.logs.rulesteps && console.log("[stylesheet]", cssRule, stylesheetId);
        const styleEl = getStyleElement();
        return appendStylesheetRule(styleEl, cssRule, stylesheetId);
      }
      removeClass(selector, className) {
        const elements = this.elementSelector(selector);
        this.autoconsentInstance.config.logs.rulesteps && console.log("[removeClass]", selector, className, elements);
        elements.forEach((el) => el.classList.remove(className));
        return elements.length > 0;
      }
      setStyle(selector, css2) {
        const elements = this.elementSelector(selector);
        this.autoconsentInstance.config.logs.rulesteps && console.log("[setStyle]", selector, css2, elements);
        elements.forEach((el) => el.style.cssText = css2);
        return elements.length > 0;
      }
      addStyle(selector, css2) {
        const elements = this.elementSelector(selector);
        this.autoconsentInstance.config.logs.rulesteps && console.log("[addStyle]", selector, css2, elements);
        elements.forEach((el) => el.style.cssText += "; " + css2);
        return elements.length > 0;
      }
      prehide(selector) {
        const styleEl = getStyleElement("autoconsent-prehide");
        this.autoconsentInstance.config.logs.lifecycle && console.log("[prehide]", styleEl, location.href);
        return hideElements(styleEl, selector, "opacity");
      }
      undoPrehide() {
        const existingElement = getStyleElement("autoconsent-prehide");
        this.autoconsentInstance.config.logs.lifecycle && console.log("[undoprehide]", existingElement, location.href);
        existingElement.remove();
      }
      async createOrUpdateStyleSheet(cssText, styleSheet) {
        if (!styleSheet) {
          styleSheet = new CSSStyleSheet();
        }
        styleSheet = await styleSheet.replace(cssText);
        return styleSheet;
      }
      removeStyleSheet(styleSheet) {
        if (styleSheet) {
          styleSheet.replace("");
          return true;
        }
        return false;
      }
      querySingleReplySelector(selector, parent = document) {
        if (selector.startsWith("aria/")) {
          return [];
        }
        if (selector.startsWith("xpath/")) {
          const xpath = selector.slice(6);
          const result = document.evaluate(xpath, parent, null, XPathResult.ANY_TYPE, null);
          let node;
          const elements = [];
          while (node = result.iterateNext()) {
            elements.push(node);
          }
          return elements;
        }
        if (selector.startsWith("text/")) {
          return [];
        }
        if (selector.startsWith("pierce/")) {
          return [];
        }
        if (parent.shadowRoot) {
          return Array.from(parent.shadowRoot.querySelectorAll(selector));
        }
        if (parent.contentDocument?.querySelectorAll) {
          return Array.from(parent.contentDocument.querySelectorAll(selector));
        }
        return Array.from(parent.querySelectorAll(selector));
      }
      querySelectorChain(selectors) {
        let parent = document;
        let matches = [];
        for (const selector of selectors) {
          matches = this.querySingleReplySelector(selector, parent);
          if (matches.length === 0) {
            return [];
          }
          parent = matches[0];
        }
        return matches;
      }
      elementSelector(selector) {
        if (typeof selector === "string") {
          return this.querySingleReplySelector(selector);
        }
        return this.querySelectorChain(selector);
      }
      waitForMutation(selector, timeout = 6e4) {
        const node = this.elementSelector(selector);
        if (node.length === 0) {
          throw new Error(`${selector} did not match any elements`);
        }
        return new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            reject(new Error("Timed out waiting for mutation"));
            observer.disconnect();
          }, timeout);
          const observer = new MutationObserver(() => {
            clearTimeout(timer);
            observer.disconnect();
            resolve(true);
          });
          observer.observe(node[0] === document.documentElement ? document : node[0], {
            subtree: true,
            childList: true,
            attributes: true
          });
        });
      }
    };
    var compactedRuleSteps = [
      ["exists", "e"],
      ["visible", "v"],
      ["waitForThenClick", "c"],
      ["click", "k"],
      ["waitFor", "w"],
      ["waitForVisible", "wv"],
      ["hide", "h"],
      ["cookieContains", "cc"]
    ];
    function encodeNullableBoolean(value) {
      if (value === true) {
        return 1;
      }
      if (value === false) {
        return 0;
      }
      return 2;
    }
    function decodeNullableBoolean(value) {
      if (value === 1) {
        return true;
      }
      if (value === 0) {
        return false;
      }
      return void 0;
    }
    function buildStrings(existingStrings, rules, options = {}) {
      const usedStrings = /* @__PURE__ */ new Set();
      function collectStrings(step) {
        for (const [longKey] of compactedRuleSteps) {
          if (step[longKey] && typeof step[longKey] === "string") {
            usedStrings.add(step[longKey]);
          }
        }
        if (step.if) {
          collectStrings(step.if);
          step.then?.forEach(collectStrings);
          step.else?.forEach(collectStrings);
        }
        if (step.any) {
          step.any.forEach(collectStrings);
        }
      }
      rules.forEach((rule) => {
        (rule.prehideSelectors || []).forEach((selector) => usedStrings.add(selector));
        rule.detectCmp.forEach(collectStrings);
        rule.detectPopup.forEach(collectStrings);
        rule.optOut.forEach(collectStrings);
        if (options.selfTests !== false) {
          (rule.test || []).forEach(collectStrings);
        }
      });
      const strings = new Array(usedStrings.size).fill(void 0);
      existingStrings.slice(0, usedStrings.size).forEach((s, i) => {
        if (usedStrings.has(s)) {
          strings[i] = s;
          usedStrings.delete(s);
        }
      });
      usedStrings.forEach((s) => {
        if (strings.indexOf(s) === -1) {
          const nextFreeSlot = strings.indexOf(void 0);
          strings[nextFreeSlot] = s;
        }
      });
      return strings;
    }
    function encodeRules(rules, existingCompactRules, options = {}) {
      rules.sort((a, b) => {
        const isGeneric = (r) => !r.runContext?.urlPattern;
        const isFrame = (r) => r.runContext?.frame === true;
        if (isGeneric(a) && !isGeneric(b)) {
          return -1;
        }
        if (!isGeneric(a) && isGeneric(b)) {
          return 1;
        }
        if (isGeneric(a) && isGeneric(b)) {
          if (isFrame(a) && !isFrame(b)) {
            return 1;
          }
          if (!isFrame(a) && isFrame(b)) {
            return -1;
          }
        }
        if (!isGeneric(a) && !isGeneric(b)) {
          if (isFrame(a) && !isFrame(b)) {
            return -1;
          }
          if (!isFrame(a) && isFrame(b)) {
            return 1;
          }
        }
        return a.name.localeCompare(b.name);
      });
      let genericRuleEnd = rules.findIndex((r) => {
        return r.runContext?.urlPattern;
      });
      if (genericRuleEnd === -1) {
        genericRuleEnd = rules.length;
      }
      let frameRuleStart = rules.findIndex((r) => {
        return r.runContext?.frame === true;
      });
      if (frameRuleStart === -1) {
        frameRuleStart = genericRuleEnd;
      }
      let frameRuleEnd = rules.findIndex((r, i) => {
        return !r.runContext?.frame && i >= frameRuleStart;
      });
      if (frameRuleEnd === -1) {
        frameRuleEnd = rules.length;
      }
      const genericStrings = buildStrings(existingCompactRules?.s || [], rules.slice(0, genericRuleEnd), options);
      const frameStrings = buildStrings(genericStrings, rules.slice(0, frameRuleEnd), options);
      const strings = buildStrings(frameStrings.concat(existingCompactRules?.s.slice(frameStrings.length) || []), rules, options);
      function encodeRuleStep(step) {
        const clonedStep = { ...step };
        if (step.comment) {
          delete clonedStep.comment;
        }
        for (const [longKey, shortKey] of compactedRuleSteps) {
          if (clonedStep[longKey] && typeof clonedStep[longKey] === "string") {
            clonedStep[shortKey] = strings.indexOf(clonedStep[longKey]);
            delete clonedStep[longKey];
          }
        }
        if (step.if) {
          clonedStep.if = encodeRuleStep(step.if);
          clonedStep.then = step.then && step.then.map(encodeRuleStep);
          if (step.else) {
            clonedStep.else = step.else.map(encodeRuleStep);
          }
        }
        if (step.any) {
          clonedStep.any = step.any.map(encodeRuleStep);
        }
        return clonedStep;
      }
      const compactRules = rules.map((r) => {
        return [
          r.minimumRuleStepVersion || 1,
          r.name,
          encodeNullableBoolean(r.cosmetic),
          r.runContext?.urlPattern || "",
          parseInt(`${encodeNullableBoolean(r.runContext?.main)}${encodeNullableBoolean(r.runContext?.frame)}`),
          (r.prehideSelectors || []).map((s) => strings.indexOf(s)),
          r.detectCmp.map(encodeRuleStep),
          r.detectPopup.map(encodeRuleStep),
          r.optOut.map(encodeRuleStep),
          // the slot stays even when empty: decoders read it unconditionally
          options.selfTests === false ? [] : (r.test || []).map(encodeRuleStep),
          r.intermediate !== void 0 ? { intermediate: r.intermediate } : {}
        ];
      });
      return {
        v: 1,
        s: strings,
        r: compactRules,
        index: {
          genericRuleRange: [0, genericRuleEnd],
          frameRuleRange: [frameRuleStart, frameRuleEnd],
          specificRuleRange: [genericRuleEnd, compactRules.length],
          genericStringEnd: genericStrings.length,
          frameStringEnd: frameStrings.length
        }
      };
    }
    function decodeRules(encoded) {
      if (encoded.v > 1) {
        throw new Error("Unsupported rule format.");
      }
      return encoded.r.filter((r) => r[0] <= SUPPORTED_RULE_STEP_VERSION).map((rule) => new CompactedCMPRule(rule, encoded.s));
    }
    var CompactedCMPRule = class {
      constructor(rule, strings) {
        this.intermediate = false;
        this.optIn = [];
        this.r = rule;
        this.s = strings;
        if (this.r[10] && this.r[10].intermediate) {
          this.intermediate = this.r[10].intermediate;
        }
      }
      _decodeRuleStep(step) {
        const clonedStep = { ...step };
        const decodeRuleStep = this._decodeRuleStep.bind(this);
        for (const [longKey, shortKey] of compactedRuleSteps) {
          if (clonedStep[shortKey] !== void 0) {
            clonedStep[longKey] = this.s[clonedStep[shortKey]];
            delete clonedStep[shortKey];
          }
        }
        if (step.if) {
          clonedStep.if = decodeRuleStep(step.if);
          clonedStep.then = step.then && step.then.map(decodeRuleStep);
          if (step.else) {
            clonedStep.else = step.else.map(decodeRuleStep);
          }
        }
        if (step.any) {
          clonedStep.any = step.any.map(decodeRuleStep);
        }
        return { ...clonedStep };
      }
      get minimumRuleStepVersion() {
        return this.r[0];
      }
      get name() {
        return this.r[1];
      }
      get cosmetic() {
        return decodeNullableBoolean(this.r[2]);
      }
      get runContext() {
        const runContext = {};
        const urlPattern = this.r[3];
        const mainFrame = this.r[4];
        const runInMainFrame = decodeNullableBoolean(Math.floor(mainFrame / 10) % 10);
        const runInSubFrame = decodeNullableBoolean(mainFrame % 10);
        if (runInMainFrame !== void 0) {
          runContext.main = runInMainFrame;
        }
        if (runInSubFrame !== void 0) {
          runContext.frame = runInSubFrame;
        }
        if (urlPattern !== "") {
          runContext.urlPattern = urlPattern;
        }
        return runContext;
      }
      get prehideSelectors() {
        return this.r[5].map((i) => this.s[i].toString());
      }
      get detectCmp() {
        return this.r[6].map(this._decodeRuleStep.bind(this));
      }
      get detectPopup() {
        return this.r[7].map(this._decodeRuleStep.bind(this));
      }
      get optOut() {
        return this.r[8].map(this._decodeRuleStep.bind(this));
      }
      get test() {
        return this.r[9].map(this._decodeRuleStep.bind(this));
      }
    };
    function clearUnusedStrings(ruleset, ignoreBeforeIndex = 0) {
      const { v, s, r } = ruleset;
      const usedStringIds = /* @__PURE__ */ new Set();
      function addStringIdsFromRuleSteps(steps) {
        steps.forEach((step) => {
          for (const [, shortKey] of compactedRuleSteps) {
            if (step[shortKey] !== void 0) {
              usedStringIds.add(step[shortKey]);
            }
          }
          if (step.if) {
            addStringIdsFromRuleSteps([step.if]);
          }
          if (step.then) {
            addStringIdsFromRuleSteps(step.then);
          }
          if (step.else) {
            addStringIdsFromRuleSteps(step.else);
          }
          if (step.any) {
            addStringIdsFromRuleSteps(step.any);
          }
        });
      }
      ruleset.r.forEach((rule) => {
        addStringIdsFromRuleSteps(rule[6]);
        addStringIdsFromRuleSteps(rule[7]);
        addStringIdsFromRuleSteps(rule[8]);
        addStringIdsFromRuleSteps(rule[9]);
        rule[5].forEach((id) => usedStringIds.add(id));
      });
      return {
        v,
        r,
        s: s.slice(0, Math.max(...usedStringIds) + 1).map((str, idx) => {
          if (idx < ignoreBeforeIndex || usedStringIds.has(idx)) {
            return str;
          }
          return "";
        })
      };
    }
    function shouldRunRuleInContext(rule, mainFrame, url) {
      const runContext = rule[4];
      if (mainFrame && runContext === 1) {
        return false;
      }
      if (!mainFrame && [20, 22, 10, 12].includes(runContext)) {
        return false;
      }
      const urlPattern = rule[3];
      if (urlPattern && urlPattern !== "" && url.match(urlPattern) === null) {
        return false;
      }
      return true;
    }
    function filterCompactRules(rules, context) {
      const { v, s, r, index: index2 } = rules;
      const { url, mainFrame } = context;
      const shouldRunInContext = (rule) => shouldRunRuleInContext(rule, mainFrame, url);
      if (!mainFrame) {
        const ruleset = {
          v,
          s: s.slice(0, index2.frameStringEnd),
          r: r.slice(index2.frameRuleRange[0], index2.frameRuleRange[1]).filter(shouldRunInContext)
        };
        return clearUnusedStrings(ruleset);
      }
      const genericRules = r.slice(index2.genericRuleRange[0], index2.genericRuleRange[1]);
      const specificRules = r.slice(index2.specificRuleRange[0], index2.specificRuleRange[1]).filter(shouldRunInContext);
      if (specificRules.length > 0) {
        const ruleset = {
          v,
          s,
          r: [...genericRules, ...specificRules]
        };
        return clearUnusedStrings(ruleset);
      }
      return {
        v,
        s: s.slice(0, index2.genericStringEnd),
        r: genericRules
      };
    }
    function filterCMPs(rules, config) {
      return rules.filter((cmp) => {
        return (!config.disabledCmps || !config.disabledCmps.includes(cmp.name)) && // CMP is not disabled
        (config.enableCosmeticRules || !cmp.isCosmetic) && // CMP is not cosmetic or cosmetic rules are enabled
        (config.enableGeneratedRules || !cmp.name.startsWith("auto_"));
      });
    }
    var _config;
    var AutoConsent = class {
      constructor(sendContentMessage, config = null, declarativeRules = null) {
        this.id = getRandomID();
        this.rules = [];
        __privateAdd(this, _config);
        this.state = {
          lifecycle: "loading",
          prehideOn: false,
          findCmpAttempts: 0,
          detectedCmps: [],
          detectedPopups: [],
          heuristicPatterns: [],
          heuristicSnippets: [],
          selfTest: null,
          clicks: 0,
          startTime: 0,
          endTime: 0
        };
        evalState.sendContentMessage = sendContentMessage;
        this.sendContentMessage = sendContentMessage;
        this.rules = [];
        this.updateState({ lifecycle: "loading" });
        this.addDynamicRules();
        if (config) {
          this.initialize(config, declarativeRules);
        } else {
          if (declarativeRules) {
            this.parseDeclarativeRules(declarativeRules);
          }
          const initMsg = {
            type: "init",
            url: window.location.href
          };
          sendContentMessage(initMsg);
          this.updateState({ lifecycle: "waitingForInitResponse" });
        }
        this.domActions = new DomActions(this);
      }
      get config() {
        if (!__privateGet(this, _config)) {
          throw new Error("AutoConsent is not initialized yet");
        }
        return __privateGet(this, _config);
      }
      initialize(config, declarativeRules) {
        const normalizedConfig = normalizeConfig(config);
        normalizedConfig.logs.lifecycle && console.log("autoconsent init", window.location.href);
        __privateSet(this, _config, normalizedConfig);
        if (!normalizedConfig.enabled) {
          normalizedConfig.logs.lifecycle && console.log("autoconsent is disabled");
          return;
        }
        if (declarativeRules) {
          this.parseDeclarativeRules(declarativeRules);
        }
        this.rules = filterCMPs(this.rules, normalizedConfig);
        if (this.shouldPrehide) {
          if (document.documentElement) {
            this.prehideElements();
          } else {
            const delayedPrehide = () => {
              window.removeEventListener("DOMContentLoaded", delayedPrehide);
              this.prehideElements();
            };
            window.addEventListener("DOMContentLoaded", delayedPrehide);
          }
        }
        if (document.readyState === "loading") {
          const onReady = () => {
            window.removeEventListener("DOMContentLoaded", onReady);
            this.start();
          };
          window.addEventListener("DOMContentLoaded", onReady);
        } else {
          this.start();
        }
        this.updateState({ lifecycle: "initialized" });
      }
      get shouldPrehide() {
        return this.config.enablePrehide && !this.config.visualTest;
      }
      saveFocus() {
        this.focusedElement = document.activeElement;
        if (this.focusedElement) {
          this.config.logs.lifecycle && console.log("saving focus", this.focusedElement, location.href);
        }
      }
      restoreFocus() {
        if (this.focusedElement) {
          this.config.logs.lifecycle && console.log("restoring focus", this.focusedElement, location.href);
          try {
            this.focusedElement.focus({ preventScroll: true });
          } catch (e) {
            this.config.logs.errors && console.warn("error restoring focus", e);
          }
          this.focusedElement = void 0;
        }
      }
      addDynamicRules() {
        dynamicCMPs.forEach((Cmp) => {
          this.rules.push(new Cmp(this));
        });
      }
      parseDeclarativeRules(declarativeRules) {
        const perfEnabled = __privateGet(this, _config)?.performanceLoggingEnabled;
        perfEnabled && performance.mark("parseDeclarativeRulesStart");
        if (declarativeRules.autoconsent) {
          declarativeRules.autoconsent.forEach((ruleset) => {
            this.addDeclarativeCMP(ruleset);
          });
        }
        if (declarativeRules.compact) {
          try {
            const rules = decodeRules(declarativeRules.compact);
            rules.forEach(this.addDeclarativeCMP.bind(this));
          } catch (e) {
            __privateGet(this, _config)?.logs.errors && console.error(e);
          }
        }
        perfEnabled && performance.mark("parseDeclarativeRulesEnd");
        perfEnabled && performance.measure("parseDeclarativeRules", "parseDeclarativeRulesStart", "parseDeclarativeRulesEnd");
      }
      addDeclarativeCMP(ruleset) {
        if ((ruleset.minimumRuleStepVersion || 1) <= SUPPORTED_RULE_STEP_VERSION) {
          this.rules.push(new AutoConsentCMP(ruleset, this));
        }
      }
      // start the detection process, possibly with a delay
      start() {
        scheduleWhenIdle(() => this._start());
      }
      async _start() {
        const logsConfig = this.config.logs;
        logsConfig.lifecycle && console.log(`Detecting CMPs on ${window.location.href}`);
        this.updateState({ lifecycle: "started" });
        const foundCmps = await this.findCmp(this.config.detectRetries);
        this.updateState({ detectedCmps: foundCmps.map((c) => c.name) });
        if (this.config.performanceLoggingEnabled) {
          this.updateState({ performance: this.measurePerformance() });
        }
        if (foundCmps.length === 0) {
          logsConfig.lifecycle && console.log("no CMP found", location.href);
          if (this.shouldPrehide) {
            this.undoPrehide();
          }
          this.updateState({ lifecycle: "nothingDetected" });
          return false;
        }
        this.updateState({ lifecycle: "cmpDetected" });
        const staticCmps = [];
        const cosmeticCmps = [];
        for (const cmp of foundCmps) {
          if (cmp.isCosmetic) {
            cosmeticCmps.push(cmp);
          } else {
            staticCmps.push(cmp);
          }
        }
        let result = false;
        let foundPopups = await this.detectPopups(staticCmps, async (cmp) => {
          result = await this.handlePopup(cmp);
        });
        if (foundPopups.length === 0) {
          foundPopups = await this.detectPopups(cosmeticCmps, async (cmp) => {
            result = await this.handlePopup(cmp);
          });
        }
        if (foundPopups.length === 0) {
          logsConfig.lifecycle && console.log("no popup found");
          if (this.shouldPrehide) {
            this.undoPrehide();
          }
          return false;
        }
        if (foundPopups.length > 1) {
          const errorDetails = {
            msg: `Found multiple CMPs, check the detection rules.`,
            cmps: foundPopups.map((cmp) => cmp.name)
          };
          logsConfig.errors && console.warn(errorDetails.msg, errorDetails.cmps);
          this.sendContentMessage({
            type: "autoconsentError",
            details: errorDetails
          });
        }
        return result;
      }
      async findCmp(retries) {
        const logsConfig = this.config.logs;
        this.updateState({ findCmpAttempts: this.state.findCmpAttempts + 1 });
        const foundCMPs = [];
        const isTop = isTopFrame();
        const siteSpecificRules = [];
        const genericRules = [];
        this.rules.forEach((cmp) => {
          if (cmp.checkFrameContext(isTop)) {
            const isSiteSpecific = !!cmp.runContext.urlPattern;
            if (cmp.hasMatchingUrlPattern()) {
              siteSpecificRules.push(cmp);
            } else if (!isSiteSpecific) {
              genericRules.push(cmp);
            }
          }
        });
        const heuristicEnabled = isTop && this.config.heuristicMode !== "off";
        const heuristicRules = heuristicEnabled && this.state.findCmpAttempts % 2 === 0 ? [new AutoConsentHeuristicCMP(this, this.config.heuristicMode)] : [];
        const rulesPriorityStages = [
          ["site-specific", siteSpecificRules],
          ["generic", genericRules],
          ["heuristic", heuristicRules]
        ];
        const notifyDetected = (cmp) => {
          logsConfig.lifecycle && console.log(`Found CMP: ${cmp.name} ${window.location.href}`);
          this.sendContentMessage({
            type: "cmpDetected",
            url: location.href,
            cmp: cmp.name
          });
        };
        const runDetectCmp = async (cmp, found = foundCMPs, notify = true) => {
          try {
            const result = await cmp.detectCmp();
            if (result) {
              notify && notifyDetected(cmp);
              found.push(cmp);
            }
          } catch (e) {
            logsConfig.errors && console.warn(`error detecting ${cmp.name}`, e);
          }
        };
        const mutationObserver = this.domActions.waitForMutation("html");
        mutationObserver.catch(() => {
        });
        for (const [stageName, ruleGroup] of rulesPriorityStages) {
          logsConfig.lifecycle && ruleGroup.length > 0 && console.log(
            `Trying ${stageName} rules`,
            ruleGroup.map((r) => r.name)
          );
          this.config.performanceLoggingEnabled && performance.mark(`findCmpStage_${stageName}`);
          if (stageName === "heuristic") {
            const heuristicCMPs = [];
            await Promise.all(ruleGroup.map((cmp) => runDetectCmp(cmp, heuristicCMPs, false)));
            if (heuristicCMPs.length > 0) {
              logsConfig.lifecycle && console.log(
                "Heuristic matched, rechecking rules",
                heuristicCMPs.map((r) => r.name)
              );
              for (const [, rules] of rulesPriorityStages.slice(0, -1)) {
                await Promise.all(rules.map((cmp) => runDetectCmp(cmp)));
                if (foundCMPs.length > 0) {
                  break;
                }
              }
              if (foundCMPs.length === 0) {
                heuristicCMPs.forEach(notifyDetected);
                foundCMPs.push(...heuristicCMPs);
              }
            }
          } else {
            await Promise.all(ruleGroup.map((cmp) => runDetectCmp(cmp)));
          }
          this.config.performanceLoggingEnabled && performance.mark(`findCmpStageEnd_${stageName}`);
          this.config.performanceLoggingEnabled && performance.measure(`findCmp_${stageName}`, `findCmpStage_${stageName}`, `findCmpStageEnd_${stageName}`);
          if (foundCMPs.length > 0) {
            break;
          }
        }
        this.detectHeuristics();
        if (foundCMPs.length === 0 && retries > 0) {
          const waitFor2 = [this.domActions.wait(500)];
          const heuristicSkipped = heuristicEnabled && heuristicRules.length === 0;
          if (this.state.findCmpAttempts > 1 && !heuristicSkipped) {
            waitFor2.push(mutationObserver);
          }
          try {
            await Promise.all(waitFor2);
          } catch (e) {
            return [];
          }
          return this.findCmp(retries - 1);
        }
        return foundCMPs;
      }
      detectHeuristics() {
        if (this.config.enableHeuristicDetection) {
          this.config.performanceLoggingEnabled && performance.mark("detectHeuristicsStart");
          const { patterns, snippets: snippets2 } = checkHeuristicPatterns(document.documentElement?.innerText || "", "page");
          if (patterns.length > 0 && (patterns.length !== this.state.heuristicPatterns.length || this.state.heuristicPatterns.some((p, i) => p !== patterns[i]))) {
            this.config.logs.lifecycle && console.log("Heuristic patterns found", patterns, snippets2);
            this.updateState({ heuristicPatterns: patterns, heuristicSnippets: snippets2 });
          }
          this.config.performanceLoggingEnabled && performance.mark("detectHeuristicsEnd");
          this.config.performanceLoggingEnabled && performance.measure("detectHeuristics", "detectHeuristicsStart", "detectHeuristicsEnd");
        }
      }
      /**
       * Detect if a CMP has a popup open. Fullfils with the CMP if a popup is open, otherwise rejects.
       */
      async detectPopup(cmp) {
        const isOpen = await this.waitForPopup(cmp).catch((error) => {
          this.config.logs.errors && console.warn(`error waiting for a popup for ${cmp.name}`, error);
          return false;
        });
        if (isOpen) {
          this.updateState({ detectedPopups: this.state.detectedPopups.concat([cmp.name]) });
          this.sendContentMessage({
            type: "popupFound",
            cmp: cmp.name,
            url: location.href
          });
          return cmp;
        }
        throw new Error("Popup is not shown");
      }
      /**
       * Detect if any of the CMPs has a popup open. Returns a list of CMPs with open popups.
       */
      async detectPopups(cmps, onFirstPopupAppears) {
        const tasks = cmps.map((cmp) => this.detectPopup(cmp));
        await Promise.any(tasks).then((cmp) => {
          this.detectHeuristics();
          onFirstPopupAppears(cmp);
        }).catch(() => {
        });
        const results = await Promise.allSettled(tasks);
        const popups = [];
        for (const result of results) {
          if (result.status === "fulfilled") {
            popups.push(result.value);
          }
        }
        return popups;
      }
      async handlePopup(cmp) {
        this.updateState({ lifecycle: "openPopupDetected", startTime: Date.now() });
        if (this.shouldPrehide && !this.state.prehideOn) {
          this.prehideElements();
        }
        this.foundCmp = cmp;
        if (this.config.autoAction === "optOut") {
          return await this.doOptOut();
        } else if (this.config.autoAction === "optIn") {
          return await this.doOptIn();
        } else {
          this.config.logs.lifecycle && console.log("waiting for opt-out signal...", location.href);
          return true;
        }
      }
      async doOptOut() {
        const logsConfig = this.config.logs;
        this.updateState({ lifecycle: "runningOptOut" });
        this.saveFocus();
        let optOutResult;
        if (!this.foundCmp) {
          logsConfig.errors && console.log("no CMP to opt out");
          optOutResult = false;
        } else {
          logsConfig.lifecycle && console.log(`CMP ${this.foundCmp.name}: opt out on ${window.location.href}`);
          optOutResult = await this.foundCmp.optOut();
          logsConfig.lifecycle && console.log(`${this.foundCmp.name}: opt out result ${optOutResult}`);
        }
        if (this.shouldPrehide) {
          this.undoPrehide();
        }
        this.sendContentMessage({
          type: "optOutResult",
          cmp: this.foundCmp ? this.foundCmp.name : "none",
          result: optOutResult,
          scheduleSelfTest: Boolean(this.foundCmp && this.foundCmp.hasSelfTest),
          url: location.href
        });
        if (optOutResult && this.foundCmp && !this.foundCmp.isIntermediate) {
          this.state.endTime = Date.now();
          logsConfig.lifecycle && console.log(
            `${this.foundCmp.name}: done in ${this.state.endTime - this.state.startTime}ms with ${this.state.clicks} clicks`
          );
          this.sendContentMessage({
            type: "autoconsentDone",
            cmp: this.foundCmp?.name,
            isCosmetic: this.foundCmp?.isCosmetic,
            url: location.href,
            duration: this.state.endTime - this.state.startTime,
            totalClicks: this.state.clicks
          });
          this.updateState({ lifecycle: "done" });
        } else {
          this.updateState({ lifecycle: optOutResult ? "optOutSucceeded" : "optOutFailed" });
        }
        this.restoreFocus();
        return optOutResult;
      }
      async doOptIn() {
        const logsConfig = this.config.logs;
        this.updateState({ lifecycle: "runningOptIn" });
        this.saveFocus();
        let optInResult;
        if (!this.foundCmp) {
          logsConfig.errors && console.log("no CMP to opt in");
          optInResult = false;
        } else {
          logsConfig.lifecycle && console.log(`CMP ${this.foundCmp.name}: opt in on ${window.location.href}`);
          optInResult = await this.foundCmp.optIn();
          logsConfig.lifecycle && console.log(`${this.foundCmp.name}: opt in result ${optInResult}`);
        }
        if (this.shouldPrehide) {
          this.undoPrehide();
        }
        this.sendContentMessage({
          type: "optInResult",
          cmp: this.foundCmp ? this.foundCmp.name : "none",
          result: optInResult,
          scheduleSelfTest: false,
          // self-tests are only for opt-out at the moment
          url: location.href
        });
        if (optInResult && this.foundCmp && !this.foundCmp.isIntermediate) {
          this.state.endTime = Date.now();
          logsConfig.lifecycle && console.log(
            `${this.foundCmp.name}: done in ${this.state.endTime - this.state.startTime}ms with ${this.state.clicks} clicks`
          );
          this.sendContentMessage({
            type: "autoconsentDone",
            cmp: this.foundCmp.name,
            isCosmetic: this.foundCmp.isCosmetic,
            url: location.href,
            duration: this.state.endTime - this.state.startTime,
            totalClicks: this.state.clicks
          });
          this.updateState({ lifecycle: "done" });
        } else {
          this.updateState({ lifecycle: optInResult ? "optInSucceeded" : "optInFailed" });
        }
        this.restoreFocus();
        return optInResult;
      }
      async doSelfTest() {
        const logsConfig = this.config.logs;
        let selfTestResult;
        if (!this.foundCmp) {
          logsConfig.errors && console.log("no CMP to self test");
          selfTestResult = false;
        } else {
          logsConfig.lifecycle && console.log(`CMP ${this.foundCmp.name}: self-test on ${window.location.href}`);
          selfTestResult = await this.foundCmp.test();
        }
        this.sendContentMessage({
          type: "selfTestResult",
          cmp: this.foundCmp ? this.foundCmp.name : "none",
          result: selfTestResult,
          url: location.href
        });
        this.updateState({ selfTest: selfTestResult });
        return selfTestResult;
      }
      async waitForPopup(cmp, retries = 10, interval = 500) {
        const logsConfig = this.config.logs;
        logsConfig.lifecycle && console.log("checking if popup is open...", cmp.name);
        let mutationObserver = null;
        if (this.config.enablePopupMutationObserver) {
          mutationObserver = this.domActions.waitForMutation("html", 1e4);
          mutationObserver.catch(() => {
          });
        }
        const isOpen = await cmp.detectPopup().catch((e) => {
          logsConfig.errors && console.warn(`error detecting popup for ${cmp.name}`, e);
          return false;
        });
        if (!isOpen && retries > 0) {
          if (mutationObserver) {
            try {
              await Promise.all([this.domActions.wait(interval), mutationObserver]);
            } catch (e) {
              logsConfig.lifecycle && console.log(cmp.name, "popup detection timed out waiting for DOM mutation");
            }
          } else {
            await this.domActions.wait(interval);
          }
          return this.waitForPopup(cmp, retries - 1, interval);
        }
        logsConfig.lifecycle && console.log(cmp.name, `popup is ${isOpen ? "open" : "not open"}`);
        return isOpen;
      }
      prehideElements() {
        const logsConfig = this.config.logs;
        const globalHidden = [
          "#didomi-popup,.didomi-popup-container,.didomi-popup-notice,.didomi-consent-popup-preferences,#didomi-notice,.didomi-popup-backdrop,.didomi-screen-medium"
        ];
        const selectors = this.rules.filter((rule) => rule.prehideSelectors && rule.checkRunContext()).reduce((selectorList, rule) => [...selectorList || [], ...rule.prehideSelectors || []], globalHidden);
        this.updateState({ prehideOn: true });
        setTimeout(() => {
          if (this.shouldPrehide && this.state.prehideOn && !["runningOptOut", "runningOptIn"].includes(this.state.lifecycle)) {
            logsConfig.lifecycle && console.log("Process is taking too long, unhiding elements");
            this.undoPrehide();
          }
        }, this.config.prehideTimeout || 2e3);
        return this.domActions.prehide(selectors.join(","));
      }
      undoPrehide() {
        this.updateState({ prehideOn: false });
        this.domActions.undoPrehide();
      }
      updateState(change) {
        Object.assign(this.state, change);
        this.sendContentMessage({
          type: "report",
          instanceId: this.id,
          url: window.location.href,
          mainFrame: isTopFrame(),
          state: this.state
        });
      }
      async receiveMessageCallback(message) {
        const logsConfig = __privateGet(this, _config)?.logs;
        if (logsConfig?.messages) {
          console.log("received from background", message, window.location.href);
        }
        switch (message.type) {
          case "initResp":
            this.initialize(message.config, message.rules);
            break;
          case "optIn":
            await this.doOptIn();
            break;
          case "optOut":
            await this.doOptOut();
            break;
          case "selfTest":
            await this.doSelfTest();
            break;
          case "evalResp":
            resolveEval(message.id, message.result);
            break;
          case "measurePerformance":
            this.updateState({ performance: this.measurePerformance() });
            break;
        }
      }
      measurePerformance() {
        const getRoundedPerformanceEntries = (name) => performance.getEntriesByName(name).map((m) => Number(m.duration.toFixed(3)));
        return {
          detectHeuristics: getRoundedPerformanceEntries("detectHeuristics"),
          heuristicDetector: getRoundedPerformanceEntries("heuristicDetector"),
          findCmpSiteSpecific: getRoundedPerformanceEntries("findCmp_site-specific"),
          findCmpGeneric: getRoundedPerformanceEntries("findCmp_generic"),
          findCmpHeuristic: getRoundedPerformanceEntries("findCmp_heuristic"),
          parseDeclarativeRules: getRoundedPerformanceEntries("parseDeclarativeRules")
        };
      }
    };
    _config = /* @__PURE__ */ new WeakMap();
  }
});

// build/cookies-ausblenden-src.js
var require_cookies_ausblenden_src = __commonJS({
  "build/cookies-ausblenden-src.js"(exports, module2) {
    var sichtbar = (el) => el.getClientRects().length > 0;
    var schwebt = (el) => ["fixed", "sticky", "absolute"].includes(getComputedStyle(el).position);
    function abdunklung(el) {
      if (getComputedStyle(el).position !== "fixed" || (el.innerText || "").trim() || el.querySelector("img,video,canvas,svg,iframe,input,button,a")) return false;
      const r = el.getBoundingClientRect(), f = getComputedStyle(el);
      return r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.9 && f.backgroundImage === "none" && f.pointerEvents !== "none";
    }
    var anderesFenster = () => [...document.querySelectorAll("dialog[open],[role=dialog],[role=alertdialog],[aria-modal=true]")].some(sichtbar);
    function freigeben() {
      if (anderesFenster()) return;
      const W = document.documentElement, B = document.body;
      if (!B) return;
      for (const el of B.querySelectorAll("div,section,aside,span")) if (sichtbar(el) && abdunklung(el)) el.style.setProperty("display", "none", "important");
      for (const el of document.querySelectorAll("[inert]")) el.removeAttribute("inert");
      if (getComputedStyle(B).position === "fixed") B.style.setProperty("position", "static", "important");
      const w = getComputedStyle(W), b = getComputedStyle(B), zu = (f) => /hidden|clip/.test(f.overflowY);
      if ((zu(w) || zu(b)) && Math.max(W.scrollHeight, B.scrollHeight) > innerHeight + 1) {
        if (zu(b)) {
          if (/hidden|clip/.test(b.overflowX)) W.style.setProperty("overflow-x", "hidden", "important");
          B.style.setProperty("overflow", "visible", "important");
        }
        W.style.setProperty("overflow-y", "auto", "important");
      }
      for (const el of [W, B]) if (getComputedStyle(el).touchAction === "none") el.style.setProperty("touch-action", "auto", "important");
    }
    module2.exports = async (holen) => {
      if (!document.documentElement) return;
      const ids = /* @__PURE__ */ new Set(), classes = /* @__PURE__ */ new Set(), kasten = [];
      for (const el of document.querySelectorAll("[id],[class]")) {
        if (el.id) ids.add(el.id);
        for (const c of el.classList) classes.add(c);
        if (sichtbar(el) && schwebt(el)) kasten.push(el);
        if (ids.size + classes.size > 8e3) break;
      }
      if (!await holen({ ids: [...ids], classes: [...classes] })) return;
      await new Promise((f) => requestAnimationFrame(() => setTimeout(f, 50)));
      const weg = kasten.filter((el) => el.isConnected && !sichtbar(el));
      if (!weg.length) return;
      for (const el of weg) {
        const d = el.closest("dialog[open]");
        if (d && !sichtbar(d)) try {
          d.close();
        } catch {
        }
      }
      freigeben();
      for (const t of [500, 1500, 4e3]) setTimeout(freigeben, t);
    };
  }
});

// build/cookies-src.js
var require_cookies_src = __commonJS({
  "build/cookies-src.js"() {
    var { ipcRenderer: ipcRenderer2 } = require("electron");
    var AutoConsent = require_autoconsent_cjs().default;
    var hinweisAusblenden = require_cookies_ausblenden_src();
    if (/^https?:/.test(location.href)) {
      ipcRenderer2.invoke("lumen-cookies", location.href).then((r) => {
        if (!r) return;
        let consent = null, rest = false, gefunden = false;
        const ausblenden = () => {
          if (rest) return;
          rest = true;
          hinweisAusblenden((f) => ipcRenderer2.invoke("lumen-cookies-rest", location.href, f)).catch(() => {
          });
        };
        const send = async (msg) => {
          if (!msg) return;
          if (msg.type === "init") setTimeout(() => consent && consent.receiveMessageCallback({ type: "initResp", rules: r.rules, config: r.config }), 0);
          else if (msg.type === "eval") {
            const result = await ipcRenderer2.invoke("lumen-cookies-eval", msg.snippetId).catch(() => false);
            if (consent) consent.receiveMessageCallback({ type: "evalResp", id: msg.id, result });
          } else if (msg.type === "autoconsentDone") ipcRenderer2.send("lumen-cookies-fertig");
          else if (msg.type === "cmpDetected") gefunden = true;
          else if (msg.type === "report" && msg.state && ["nothingDetected", "optOutFailed"].includes(msg.state.lifecycle)) ausblenden();
        };
        consent = new AutoConsent(send);
        setTimeout(() => {
          if (!gefunden) ausblenden();
        }, 6e3);
      }).catch(() => {
      });
    }
  }
});

// ../chrome-erweiterung/src/seitenmodell.js
var require_seitenmodell = __commonJS({
  "../chrome-erweiterung/src/seitenmodell.js"(exports, module2) {
    var MASS = 0.081385;
    var START = -1.9272;
    var ZWEITE = [0.9817, 0.0349, 0.4482, 1.4537, 0.8219];
    var START2 = -0.1518;
    var WOERTER = [
      "aachen aalst abbonamento abend abenteuer aber abito able abonnement about above abruzzo absolut abspritzen abspritzt abwechslung accedi accesa accetto",
      "accompagnatore accompagnatori accompagnatrice accompagnatrici accoppiati according achat achern acqua acquario acquires across actions activities",
      "activit\xE9 activit\xE9s actress actrice actrices adblock addicted addison addition addosso adelaide adesso adliswil administration ado adolescent",
      "adolescente adolescentes adolescenti adolescents adolescenziali adopteunmec adora adorano adorare adores adori adoro ados adressen adriana ads adult",
      "adulte adultere adulteres adultes adultfriendfinder adulti adulto adult\xE8re affamata affare affinit\xE9 aff\xE4ren afin aflam africain africaine africani",
      "africano afrikanische agde age agee agen agency agentur agenzia agenzie agit agrigento agropoli aguascalientes aicha aide aime aiment ainsi aires aisha",
      "aisne aix ajaccio akademiker akt aktfotos aktiv alanah alba albacete albanese albertville albi albis album alcova alessandria alexis alfort alfortville",
      "algerienne alghero alina allaperto allargare alleine allemande alles alleud allgau allg\xE4u alluring almeria aloha along alpes alsace alsdorf also alt",
      "alte alten alter altere altopascio alyssa ama amano amant amante amanti amateur amateure amateuren amateurin amateurs amateursex amatoriale amatoriali",
      "amatrices amatuer amature amazing amber amberg ambito americain americaine americane americani ames amica amicale amiche amici amicizia amicizie amico",
      "amie amiens amigos amiti\xE9 amo among amore amour amoureuses amoureux amriswil amsterdam amuser ana anal anale anales anali analplug analsex analverkehr",
      "analyse analysis anastasia anblick ancona and andare andiamo android anfassen anflug angel angelina angers anglet angouleme angoul\xEAme anhalt anima",
      "animati animato anime animierte anissa aniston anita anmelden anmeldung ann annecy annemasse anni anno annoiata annoiati annonay annonce annonces",
      "announced annuaire annual annuci annunci annuncio ann\xE9e ann\xE9es ano anonimato anonym anonymous anorexique anruf anrufen ans ansbach anschauen",
      "anschreiben ansehen ansichten anti antibes antony anuncios anus anya anzeige anzeigen anziana anziane anziani anziano anzuziehen aosta aperta aperte",
      "apos app appartamento appassionata appena appenzell application apprezzi approach apps appuntamento aprirmi apr\xE8s aquila arab arabe arabes arabische",
      "arabo architecture ardeche ardennes ardentemente are area areas arezzo argenteuil argentina ariete arles armor arnsberg arousal arouse aroused arousing",
      "arrapante arrapate arrapati arrapato arras arrivata arsch arschfick arschloch arsizio article articles articolo artikel arts arya aschersleben ascoli",
      "ashley asian asians asiaten asiatica asiatiche asiatici asiatiques asiatisch asiatische asiatischen asiatischer asiatisches asino aspettando aspettare",
      "aspetto aspx ass asses assfucked asshole association assolutamente assouvir asti athis atk atletico att attachee attendere attendo attirano attirare",
      "attivit\xE0 attractive attraktiv attraktive attraktiver attrarre attratta attrezzi attrici aubagne aubervilliers aubrey auf aufgeben aufgeschlossen",
      "aufgeschlossene aufregende aufregendes aufregung aufsteigend aug augen augenfarbe augenschmaus augsburg aulnay aunty aupr\xE8s aus ausgehen ausgelebt",
      "ausgezogen ausleben ausl\xE4ndische ausprobieren aussi austoben author auto autoplay autoreggenti autoroute autres aux auxerre ava avait avale avaler",
      "avellino avere aversa aveva avi avidamente avignon avrai avril avventure award awesome azienda aziende baar babe babes babysitter bacheca",
      "bachecaincontri bachecha bacheka bachekaincontri baciare baciarmi bacio backeca backpage bad badante baden badoo badooo bagascia baggersee bagnata",
      "bagnato bagno bagnolet bains baise baisee baisent baiser bais\xE9 bais\xE9e bakeca bakecaincontri bakecaincontrii bakecaincontrilucca bakeka bakekaincontri",
      "balena balingen ballbusting balls bamberg bambola bambolina band bandant bandantes bande bander bang banged bangkok bangla bank bar barba barcellona",
      "bare bareback bari baring base based basis bassano bastia bate bauch bauer bautzen baveuse bayern bayonne bazoocam bbc bbw bcbg bcn bdsm beach beau",
      "beaune beauties beautiful beauty beauvais beaux beccare becoquin bed beeg been befriedigen befriedigt befriedigung begging begierde begleitservice",
      "begleitungen begl\xFCcken behaart behaarte behaarten behinderte beide beim beine beischlaf beispielsweise bekanntschaft bekanntschaften bekommen bekommst",
      "bekommt bel belen belfort bell bella belle belles belli bellinzone bellissima bellissime bellissimi bello belluno bends bene benedetto benefit benefits",
      "benehmen benevento bensheim benutzen bere bereit bereits bereitwillig bereuen bergamo bergen bergheim bergisch berlin bernau ber\xFChmtheit ber\xFChren",
      "besan\xE7on besorgen besorgt best beste besten bester best\xE4tige besuchbar besuchbare besuchbaren besuche besuchen bethune betrunken betr\xFCgen bett between",
      "beugte beur beurette beute bevo beziehung beziehungen beziers biarritz biella bienne biete big biggest bikini bilder bildertausch bildkontakte",
      "billancourt billig billige bimann bin bionda bionde biondi birichina bisceglie bischen bisessuale bisessuali bisex bisexual bisexuel bisexuell",
      "bisexuelle bisexuelles bisexuels bisogno bisognosa bisous bisschen bist bitch bite bitterfeld bizarr bizarre black blase blasen blind blond blondasse",
      "blonde blonden blonder blondes blondie blondine blondinen blondinette blow blowing blowjob blowjobs bl\xE4ser bl\xE4st bl\xFCmchensex board boario bobigny bocca",
      "bocchino bocholt bodensee bodies body bodybuilder bodysuit bogoss bogota bois boizenburg bollente bollenti bollywood bologna bolzano bomba bombasse",
      "bombshell bon bondage bondy boner bonn bonne boob boobies boobs book books boop booty bordeaux bordel bordell bordelle bordelli bordello borken borse",
      "borsen both bottrop bouche bouffe bouffer boulogne bouncing bourg bourgeoise bourges bourgogne bourgoin boy boyfriend boyfriends boys bra braine",
      "branchement brand brandi brandy branle branler branlette brasil brasile brasiliana brasiliane brasilianerin brasilianische brauchst braunau braune",
      "braunschweig brava brazilian brazzers breanne breast breasted breasts bree bremen bremerhaven brescia bresse brest bretagne brianza bridgette brieuc",
      "brindisi britney brive brooke brothel brothels browse bruchsal bruck bruder bruna brune brunes brunetta brunette brunettes brunn brust bruste",
      "brustwarzen brutta brutti bruxelles br\xFChl br\xFCnett br\xFCnette br\xFCnetten br\xFCnettes br\xFCste br\xFCsten bsx bubba bubble buceta buco buddies buddy budget buenos",
      "building built buio bukkake bulgara bum bums bumsen bumst buon buonanotte buongiorno buscar busen business businesses busto busty but butin butt",
      "butthole buttocks b\xE4sta b\xE9ziers b\xF6ser b\xFCnde cachette cach\xE9e cadre caen cagliari cagna cagnes calabria calais calda calde caldi caldissima caldo",
      "caliente calienti call callboy called callgirl callgirls calore calvados calze cam cambrai camchat cameltoe camera cames camgirl camgirls camionisti",
      "campania cams cam\xE9ra can canaglia cancel candaulisme candauliste candice candy cannes cannet cantal capelli capezzoli capital capitolo capote capri",
      "caprice capricorno carcassonne care caress caresse caresser caresses caressing carezze carina carino carpi carrara carsex cartagena cartoni cartoon cas",
      "casa casale casalinga casalinghi case caserta cases casino cassidy cassino castani castelfranco casting casual casuali catania catanzaro categorie",
      "categories cathy catsuit cattiva cattivo caught cause cavalca cazzi cazzo cazzone cazzoni cazzuto cbt cecilia cecina celeb celebrity celebrit\xE0 celebs",
      "celibataire celibataires celibe cellulare celui cena center centocelle centre centro cerca cercami cercando cercano cercare cercasi cerchi cerco",
      "cercoincontri cergy certains cervello cesena cest cet cette cfnm chaleur challenge challenges chalon chambery chamb\xE9ry champagne change changes chaque",
      "charente charge charleroi charmante charming chartres chat chateauroux chatline chatrandom chatroom chatrooms chatroulette chatr\xE4ume chats chatta",
      "chattare chatte chatten chattes chattiamo chatting chaturbate chaud chaudasse chaude chaudes chauds cheating cheeks cheerleader cheerleaders chelles",
      "chemnitz cher cherche cherchent cherches chi chiacchiere chiama chiamami chiamano chiamare chiamarmi chiamatemi chiami chiamo chiavare chiavari",
      "chiavarmi chiavata chibre chica chick chicks chiedermi chiedete chiedo chienne chiennes chieti children chinesische chinois chinoise chiunque chloe",
      "choisy choix chretien christina christliche chubby church chut ch\xE2lons ciao cieco ciegas cile cim cindy cinema cinese cinesi cinisello ciotat circoncis",
      "cita citas cite citt citta cittadini ciucciare civitanova civitavecchia cken clamart classement classes classifica classy clear cleavage clermont",
      "clients climax clip clips clit clito clitoral clitoride clitoris closeup clothed clothes cloud club clubs coccole cochem cochon cochone cochonne",
      "cochonnes cochons cock cockring cocu code coed coglioni cognata coi cokine col colf collaboration collaboratrice collant collection college collego",
      "colmar colombes colombia com come comics commedie comment comments commerce commercial commessa commission committee communication como compagna",
      "compagnia compagno companies companion company comparatif compiegne compilation compilations compi\xE8gne completamente complete completement completi",
      "completissima complex complicit\xE0 comportarmi comportati compte comte con conditions condividere condom conegliano conference coniugi conjugale conny",
      "conocer conosce conoscere conoscermi conoscersi conosci conoscono consenting consigli construction contacte contacto contactos contacts contatta",
      "contattami contattata contattatemi contatti contatto content contre contro conversazione convertire copain copine copines coppia coppie copulation",
      "copyright coq coquin coquine coquines coquins corbeil cordoba corna corneo cornificare cornuto corn\xE9e corona corpo corporate correre correze corri",
      "corse corset corsico corteggiamento cosa cose cosenza cosicch\xE9 cosplay cost costs cosworth cote cottbus couch cougar cougars couille couilles couleur",
      "couleurs council country county couple couples courcelles cours course court courtesan courtrai cousine covid cowgirl craigslist crailsheim craving",
      "crazy creampie creampies created creating creative credi credo cremona creteil criceto crie crossdresser crotone cr\xE9ation cuckold cuisses cul culetto",
      "culi culo culotte culottes culs culture cum cumming cummings cums cumshot cumshots cuneo cuni cunilingus cunni cunnilingus cunt cupid cupidigia curiosa",
      "current curso curvaceous curves curvy customers cut cute cutie cuties cuxhaven cybersex czech c\xE9libataire c\xE9libataires c\xE9l\xE9brit\xE9 c\xE9tait dachau daddies",
      "daddy dailymotion dall dalla dame damen dancing daniels dann dans danseuse darfst darmstadt darti das data datant datazione date dates dati datieren",
      "datiert datierung dating datingapp datingseiten datingsite datingsites dativ datum dauerfreundschaft dauergeil davanti davoir day decisa decision dee",
      "deep deepthroat deepthroating defonce defoncer deggendorf dehnen dei dein deine deinem deinen deiner del delemont dell della delle dello dem demande",
      "demoiselle dem\xFCtigen den denis denke denken denkst denn dentro department depiction depilato deplace depraved depucelage depuis der dernier derriere",
      "des desenzano desi desidera desiderando desiderare desideri desiderio desidero desiderosa desideroso design designs desio desire desires dessau dessin",
      "det detail details detesto detmold deutsch deutsche deutscher deutschland devant develop developing development devi devote devoten devoter dhommes",
      "dial diamond dich dick dicke dicken dicker dicks dico dicono die dielsdorf dienste dieppe dietro diff\xE9rents digiland digilander digital digitale dijon",
      "dilat\xE9 dildo dildos dimenticherai dinge dinger dingue dinscription dinslaken dir direct director directory dirty disapprovo discover discreet discret",
      "discreta discrete discreto discrezione discr\xE8te discr\xE9tion discuter disease disinibita diskret diskrete diskreten diskreter diskretes diskretion dispo",
      "disponibile disposta dissoluta dita ditalini divano divertenti divertiamoci divertimento divertire divertirmi divertirsi divertirti divertono divorced",
      "divorc\xE9e divorc\xE9es divorziate divorziato dizier doccia docile document documents doggie doggy doggystyle doigts doit dolce dolci doll dolls dom",
      "domicile domicilio domina dominant dominante dominanten dominanter dominas dominateur domination dominatrice dominatrix dominicaine dominicana donau",
      "donc dong donna donne donn\xE9es doppel doppelpenetration dorcel dordogne dorme dormo dorsten dortmund dotati dotato douai douche dove dovrei dovresti",
      "download drague draguer draguignan drammatico drancy drauf dreckige drecksau dreier dresden dreux dripping dritt drole drome drtuber drummondville",
      "drunk dr\xFCckte dubai dude dudes duisburg dun dune dunkelhaarige dunkerque durch durex duri during duro dusseldorf dvd dwt d\xE2ge d\xE9cembre d\xE9fonce d\xE9foncer",
      "d\xE9fonc\xE9e d\xE9monter d\xE9sirs d\xE9veloppement d\xFCnne d\xFCren d\xFCsseldorf each early eau ebacheca ebakeca ebano ebenholz ebersbach ebony ebook ecarte eccita",
      "eccitante eccitanti eccitare eccitarmi eccitata eccitati eccitatissima eccitazione eccito eccomi echange echanger echangistes echat echt echte echten",
      "echter economic ecuador edizione education educato effective effeminati effet efficient effretikon egal ehe ehefrau ehefrauen ehemann ehingen ehrlich",
      "eiaculazione eichel eier eiern einfach einsame einsamen einsatz eintragen eisenach ejac ejaculate ejaculation ejaculations ejakulation ejakulieren",
      "ekstase elemosina elenco elizabethtown elle eller elster embrasser emden emilia emma emo empflix employees empoli emsland enceinte encore encounters",
      "encule endurant energy enge engen engineering enjoy enjoys enkel enkeln enne enormi ensure enter entierement entjungfern entra entrain entreprise",
      "entreprises entspannende entwickelt entwicklung envie environment environnement epernay epinal epouse equipment era erding erect erection erfahrene",
      "erfahrung erfahrungen erfurt erf\xFClle erhalten erika erl erlebe erleben erlebnis erlebt ernsthafte ero erogene eros erot eroti erotic erotica erotiche",
      "erotici erotico erotik erotika erotikanzeigen erotikchat erotikfilme erotikkontakte erotikmassage erotikportal erotiktreff erotique erotiques erotisch",
      "erotische erotischen erotischer erotisches erotisk erotismo erregende erregt erregte erregung errotici erstes erwachsene erwarte erwarten erwischt",
      "erzgeb erziehung erz\xE4hlst esclave esclusivamente esco escord escort escorte escortes escortforum escortgirl escorts escortservice escot esel",
      "esibizionista esibizioniste eskort eskorte esonerare espace espagnole espanol esperienze esperta espion esplicite esporadico essen essential essere",
      "essonne essonnes est estremo estroversa etampes etc etero etienne etter ettlingen etudiant etudiante etwas et\xE0 euch eure euro europ\xE4isch euros eva",
      "evadere evasione event events evitate evito evreux example excitant excitante excitation excite exciter excit\xE9 excit\xE9e excit\xE9es exclusive exemple exhib",
      "exhibe exhibitionist exhibitionnisme existing exotic experimentierfreudig expertise experts explicit explodiert exposes exposing extraconiugali extrait",
      "extrem extreme eyed eyes faccia facciamo facciano faccio facebook facendomi facesitting facial faciale faciales facials facili faenza fai fake families",
      "family famosa famose famosi fanno fano fantasia fantasie fantasien fantasies fantasme fantasmer fantasmes fantasy fapping farbige fare farlo farmela",
      "farmelo farmi farsi farti far\xF2 fat fatevi favolosa featuring feet fehlt feinstem feldkirchen fellatio fellation fellations fem female females femdom",
      "feminin feminisierung femme femmes femmina femmine femminile femminili fente fermo ferrara fesse fessee fesseln fesselspiele fesses fess\xE9e feste",
      "feticcio fetichisme fetichiste feticista fetisch fetische fetish fetishes fett fette fetten fettes feucht feuchte feuchten ffm fica fick fickanzeigen",
      "fickdate fickdates ficke ficken ficker fickfreundin fickgeile fickkontakte fickmaschine ficks ficksahne fickst fickt ficktreff ficktreffen fidanzata",
      "fidanzati fidanzato field figa fighe fighetta figlia figur filipina filippine fille film filmato filmchen filme filmen filmer filmes filmi filmini",
      "filmino films fils filthy final financial finanzielles find finde finden findest fing finger fingered fingering fingern fingers fingert fion firenze",
      "first firstname fishnet fisicati fisico fist fister fisting fitte fiumicino five fkk flash flashing flatrate flensburg fleshlight flirt flirtare",
      "flirten flirting flirts flirtseiten flittchen flotten flotter flv focosa focus foga foggia folle following fonction fontaine fontenay food footjob for",
      "forcee foreplay forli form format formation forme formosa formose forum forzato foss\xE9s foto fotoannunci fotocamera fotoshooting fotte fotto fotze",
      "fotzen foufoune foundation four fourre fourrer foursome foxx foxxx foxy fragte francais francaise francaises france francese francesi franche",
      "franconville frankenberg frankenthal frankfurt franz\xF6sisch fran\xE7ais fran\xE7aise frasi fratello frau frauen fre freaky frech freche frechen free frei",
      "freiburg freie freier freiz\xFCgigen frejus fremd fremde fremden fremdficken fremdgehen french frequentare frequento frere fretta freu freuden",
      "freudenstadt freue freund freunde freundin freundinnen freyung friday friend frisky frivol frivole froci frocio from fr\xE5n ftv fuck fucked fucker",
      "fuckers fuckin fucking fucks fuerteventura fulda full fummeln fun fund fur furry furth further futa futanari futurama future fu\xDFerotik fu\xDFfetisch fwb",
      "f\xE9minine f\xE9tiche f\xE9tichisme f\xE9tichiste f\xE9tichistes f\xF6r f\xFChlen f\xFChlst f\xFChlte f\xFCrth f\xFC\xDFe gabbia gagging gai gaile galerie galerien galeries gallerie",
      "galleries gallery gallipoli galore gambe game games gang gangbang ganz ganzk\xF6rper ganzk\xF6rpermassage garce garcon gargan garges garonne gars garter",
      "gar\xE7on gar\xE7ons gau gay gays gaysex gdl geblasen gebumst gef gefallen gefesselt gefickt gef\xE4llt gef\xFChle gegenseitig gegenseitige gegenst\xFCck geheime",
      "gehen geil geile geilem geilen geiler geiles geilsten geisha geislingen gela geleckt gelegentliche gelosa geloso gelsenkirchen gelutscht gemella gemiti",
      "genau general generation geneve genieen genie\xDFe genie\xDFen genie\xDFt genitali genitals gennevilliers genova gente gentleman gentlemen genug georgen",
      "gepflegt gepflegte gepflegter gepiercte gepoppt gera german gern gerne gers geschichten geschlecht geschlechtsakt geschlechtsverkehr geschluckt",
      "gesch\xE4ftsmann gesicht gesichtsbesamung gestion gestione gestreichelt gesucht get gets getting gev\xF6gelt gewichst gezwungen gfe ggg ghetto gianna",
      "giapponese giapponesi gibst gicle gicler gierig gif gifs gigante giganti gigantic gigolo gigol\xF2 gilf gina ginecologo giocare giocattoli giocattolo",
      "giocchi giochi giochino gioco giovane giovani giovanissime giovanotti girami girl girlfriend girlfriends girls giro gironde giulia gives gi\xE0 glan gland",
      "gleichgesinnte glied global glory gloryhole gl\xE2ne gl\xFCcklich gmbh gnocca goals gode godere godes godo goduto gogo gogol gola golosa golosi gonesse",
      "gonzesse gonzo gorge gorgeous goslar gostosa goth gotha gourmande goussainville gouvernement government gra gradisco gran granada granate granaten",
      "grannies granny grannys grassa grasse grasso gratia gratis gratui gratuis gratuit gratuita gratuite gratuitement gratuites gratuiti gratuito gratuits",
      "gravidanza graz green grenoble grindr grinste gro gros grosse grosses grosseto grossi grosso groups growth gro\xDF gro\xDFe gro\xDFen gro\xDFer gruppenfick",
      "gruppensex gr\xE2ce gto guadalajara guarda guardare guardarmi guardo guardone guardoni guatemala gucken gummi gut gutaussehend gutaussehende guter guy",
      "guys g\xE9n\xE9ral g\xF6ppingen g\xF6re g\xF6rlitz g\xF6ttin haar haare haaren haarfarbe haarige haarigen habe haben had hagen haguenau hahn hai hainaut hair haired",
      "hairy halberstadt halle hallo hamburg hamm hamster han hanau handjob handjobs handmassage handschellen handsome handy handynummer hannover har hard",
      "hardcore harelbeke harem hart harte harten harter harz has hasselt hast hatsan hausbesuch hausbesuche hausen hausfrau hausfrauen hausfrauensex",
      "hausfreund hausgemachten haute have having havre health heels heftig hei heide heidelberg heien heilbronn heiligenhaus heimlich heiraten heiss heisse",
      "heissen heisser heist hei\xDF hei\xDFen hei\xDFer hei\xDFes hei\xDFeste held hellblonden help hemmungen hemmungslos hemmungslose hemmungslosen hengst hentai hentia",
      "her herault herblain here hereinspaziert hermsdorf herne herpes herrin herself hersteller herten herzberg hessen hessisch hetero heubach heute hey",
      "hidden hier higher hildesheim hindi hinten hintern hips histoires history hits hobby hobbyhure hobbyhuren hobbynutte hobbynutten hobbys hoden",
      "hodenmassage hoes hof hohenberg hole holes holly holstein hombre hombres homemade homme hommes homo homosexuel homosexuell homosexuelle homosexuels",
      "hook hooker hookers hookup hookups horgen horney horny hose hostess hostessen hot hotel hotelbesuche hottest hottie hotties hotty hotwife houilles",
      "hourly housewives how however htm http hub hubsche huge human humide humiliation hungry hunk hunks hur hure huren hurle husband hustler hyeres hy\xE8res",
      "h\xE4ngetitten h\xE4rter h\xE9t\xE9ro h\xF6hepunkt h\xF6rte h\xF6schen h\xFCbsch h\xFCbsche h\xFCbschen h\xFCbscher h\xFCbsches ibiza ica ich ida ideas ihm ihn ihre ihrem ihren ikke ile",
      "ille illnau images immagini immagino immature immer imola impact impazzire impegnata impegnato impiegata importance important incest inceste incesto",
      "incinta incinte incintri include included includes including incognito incolta inconcludenti incontr incontra incontrare incontrarlo incontrarmi",
      "incontrarsi incontrarti incontrato incontri incontriamoci incontribakeca incontrii incontrissimi incontrivenezia incontro increase inculare incularmi",
      "inculata inculate independent indian indiano indien indienne indimenticabili indische indischer indre industry infatti infedeli infermiera infidele",
      "infideles infid\xE8le infila infilarmi infirmiere information informationen informations ingoia ingoiare ingoio ingolstadt ingorda inibizioni iniziare inn",
      "innamorare innamorata innkreis innocent innovation innovative ino inoltre insatiable insaziabili inscription insegnante inserate inserieren inserzioni",
      "inside insieme insospettabile installation institute insurance inte integrali intercourse interessa interessanti interesse interessen interessiert",
      "interest interlaken international internet interno interracial interraciale interrazziale intervention intim intimacy intime intimes intimi intimit\xE0",
      "intimit\xE4t intimo intimrasur into intrigante int\xE9rieur invece investment invia invitami invitare inzest iphone irun ischia iscritta iscrivi iscrizione",
      "isere issue issues issy istres ita italia italian italiana italiane italiani italiano item items its itzehoe ivana ivre ivy izegem jacking jada jade",
      "jadore jag jahr jahre jai jaime jallieu jambes janice jans janv janvier japan japanese japanisch japanische japanischer japanisches japonais japonaise",
      "japonaises jasmin jasmine javais jecontacte jeden jeg jemand jemandem jemanden jena jenna jennifer jenny jenter jerk jerking jerks jesi jessica jessie",
      "jetzt jeudi jeune jeunes jeunette jeunot jeux jizz jock johnny joi jolie jolies joliette joost jouets jouir jouis jouissance jour jours joyclub",
      "jugendlich juggs jugs juicy juin jul julia jun jung junge jungen junger junges jungfrau jungfrauen jungfr\xE4ulichkeit jungs jungschwanz junky jupe jura",
      "jusqu jusqu\xE0 justice j\xE9tais j\xFCngere j\xFCngeren kabyle kaiserslautern kaiserstuhl kama kamasutra kamera kan kannst karla karlsruhe karnten kassel kate",
      "kategorie kategorien katja katrina kaufbeuren kaviar kayden kehle kein keine kelly kempten kennen kennenlernen kerl kerle kerlen kerpen keum key kfi",
      "kids kiel kif kiffe kiffer kijiji kik kim kinder kink kinky kino kirn kiss kissed kisses kissing kissingen kitty kitzler klein kleinanzeigen kleine",
      "kleines kleve klick klicke klicken klitoris kloten knackige knackigen knallen knees knien kniete knowledge koblenz kolben koln komm komme kommer kommst",
      "komplett kondom kondome konstanz kontakt kontaktanzeige kontaktanzeigen kontaktborse kontaktb\xF6rse kontakte kontakten konversation kopf kopfkino",
      "koreanische korpersprache korschenbroich korsett kostenfreie kostenlos kostenlose kostenlosen kostenloser kostenloses krankenschwester krefeld kreis",
      "kreisfreie krems kreuznach kriegt kriens krystal kumpel kurven kurvige kuscheln kusel kuss kussen k\xF6ln k\xF6niz k\xF6nnen k\xF6nntest k\xF6rper k\xF6rpergr\xF6\xDFe k\xF6rpern",
      "k\xF6then k\xFCken k\xFCsse k\xFCssen k\xFCsst labbra lache ladies ladung lady ladyboy ladys lahr lair lamezia lamore lamour lancy landkreis landsberg landshut lange",
      "langen langenfeld langes langhaarige languedoc langweilig lanima lannion lanzarote lap lara larga largest lascars lascio lass lasse lassie last",
      "lastname latex latin latina latinas latine latines latino lauenburg laufhaus lautre laval lavo lavoro law laye lead leader leaders leadership leaked",
      "learn learning lebe leben lecca leccare leccarla leccarlo leccarmela leccarmi leccarti leccata leccate lecce lecchi lecco leche leck lecke lecken",
      "leckerbissen leckerchen leckt leckte led leder leer legarsi leggo leggy legs lehrer lei leidenschaft leidenschaftlich leidenschaftliche",
      "leidenschaftlichen leila leipzig lendemain length lenti leon leone lerne les lesbe lesben lesbensex lesbi lesbian lesbians lesbica lesbiche lesbico",
      "lesbien lesbienne lesbiennes lesbisch lesbische lesbischen lesbischer lesbo lesbos less lets letto leur leurs leute levallois levante level levre",
      "levres levrette lewd lexi leyla lhomme libera liberi libero liberti libertin libertina libertinage libertine libertines libertini libertino libertins",
      "libido lich lichtenfels licked licking licks liebe lieben liebend liebesbrief liebesleben liebesspiel liebst liebsten liebt liege ligne likes lil lille",
      "lilly lily lima limburg limiti limoges limonare limousin lina linda lingam lingen lingerie lint\xE9rieur linz lione lippen lips lisa lista liste live",
      "livecam livecams livechat livesex living livorno livry liza load located loch lodi login lohmar loir loire loiret lokale lola lolita lombardia lonely",
      "lookalike looking lope lorgasme lorgasmo lorient lorraine lors loss louvain love lovely lovepedia lover lovers loves low luana lucca luci lucy luder",
      "ludwigsburg ludwigshafen lugano lugo lui lumi\xE8re lundi lunghi lunghissimi luoghi luomo luscious lusso lussuria lust lustenau lustful lustige lustvoll",
      "lusty lutsche lutschen lutscht luxe lynn lyon l\xE4chelte l\xE4sst l\xE8che l\xE8s l\xE9cole l\xF6cher l\xFCdinghausen l\xFCmmel l\xFCnen macchina macchinone macerata mach mache",
      "machen macht madchen made madels madison madre madri madrid maedchen maenner maestra mag magari magdeburg maggiorenne maggiorenni maghrebine maghr\xE9bine",
      "magri magro magst maiala maiale maiali maialini maid maigre mainz maiorca mais maitresse major mal malaga malakoff malata malayalam male maleducati",
      "malkova malo maman mamans mamas mamelons mami mamie mamies mamme man management manager manche manda mandami mandi mandingo mandolino mandy manga",
      "manganello maniaci maniaco mann manner mannern mannes mannheim manosque manovale manquants mans mansarda mantes mantova many marchtrenk march\xE9 marcq",
      "mari mariage mariee mariees marienberg maries marignane maritati mariti marito mari\xE9 mari\xE9e mari\xE9es mari\xE9s market marketing markt marne maroc marocaine",
      "marocaines marque married mars marseille martigues martina martinique marzo maschi maschile maschili maschio maschioni masculin maso massa massage",
      "massagen massager massages massaggi massaggiatore massaggiatori massaggiatrice massaggiatrici massaggio massagi massagio massasje masseur masseuse",
      "massieren massiert masterbate masterbation masturbano masturbant masturbare masturbarmi masturbarsi masturbate masturbates masturbateur masturbating",
      "masturbation masturbator masturbazione masturbe masturbent masturber masturbieren masturbiert masturbo mate mater matera mati\xE8re matrimoniale",
      "matrimoniali matrimonio matta mattina matura mature matures maturi maturo maur maus may maya mayenne maze mdchen meaty meaux mec mecklenburg mecs med",
      "medellin media medical meet meetic meetich mega megan meglio meilleur meilleurs mein meine meinem meinen meiner meld melde meldet melina melissa",
      "melonen melun membr\xE9 men menage menden menen mentalmente mentre mer mercatone mercenari mercenaria mercenario merda mere meretrice merida merignac",
      "mesnil messaggio messenger messico messieurs messina messy mestre metisse mettermi mettmann metto metz meudon meuf meufs meuse mex mexicain mexican mia",
      "miagle mich michaels michelbach michelle microsoft midget mie miei migliaia miglio miglior migliore migliori mignon mignonne mignonnes mignotte mika",
      "milano milanuncios milazzo milena miley milf milfs milionario millau million milly min minded minden mindestens minet minets minette minidotati",
      "ministre minorenni minou minx mio mir mise mission missionario mistress mit mitarbeiter mittelen mmf mms mnnern moana moaning moans mobil mobile moche",
      "mochte model modella modelle models modena moderated modern modi moechte mogen mogli moglie moi moins mois molenbeek mollig mollige molliger molliges",
      "moltissimo molto mom momenti mommy moms mon mondiale monella monroe mons monster monsterschwanz monta montauban montceau montebelluna montelimar",
      "monterotondo monterrey montesilvano monthey montigny montlu\xE7on montpellier montre montreal montreuil montrouge mont\xE9limar monza mora morbihan morelia",
      "morena morettina morlaix mosbach mosca moscarossa moscio moselle mosen motel mouille mouill\xE9e moule moulins mouscron mousquetaires mouth movie movies",
      "msn muff mujer mujeres mulhouse munchen mund mundfick muoviti mur muratore muratori mure mures muschi muschis muscle muscl\xE9s muscolosa muscolosi",
      "muscoloso muscular museum music musst musulman musulmane mutande mutandine mutter mutti m\xE4dchen m\xE4del m\xE4dels m\xE4nner m\xE4nnern m\xE4nnlich m\xE4nnliche m\xE9tisse",
      "m\xEAme m\xF6chte m\xF6chtest m\xF6gen m\xF6nchengladbach m\xF6pse m\xF6psen m\xF6se m\xF6sen m\xFBr m\xFBre m\xFBres m\xFChldorf m\xFChle m\xFClheim m\xFCnchen m\xFCnster m\xFCtter nachbarin nachricht",
      "nacht nachtclubs nackt nacktbilder nackte nackter nacktes nacktfotos nageln nagelt nahaufnahme nahaufnahmen nailed naked nakte nana nancy nanny",
      "nanterre nantes napoli narbonne naruto nascondo nascosta nascosto nass nasse nassen nasty natasha national nationale natur natural naturale naturals",
      "naturgeile naturistes natursekt naturtitten naughty nazaire nazionale nebenan nebensache necessary necessito neckar need negri negro nell nera nerd",
      "nere neri nero nessun net nett nette netten netter nettes neubrandenburg neuchatel neuen neuendorf neuenkirchen neugierig neuilly neukirchen neumarkt",
      "neum\xFCnster neuss neustadt neuwied nevers new news nibards nice nichons nicht nichts nick nickname nicole nie nieder niedersachsen nienburg niente",
      "nigeriane night nightclub nikita nikki nimes nimm nina ninfomane ninfomani ninfomania niort nipote nippel nippeln nipple nipples nips nique niquer",
      "nirvam niveauvolle niveauvollen nivelles nner nocera noir noire noires noirs noisy nombre nome nomi nonna nonne noode nord nordhorn normale normandie",
      "norsk norske norway norwegian nos not notamment note notgeile notre notte notti nous nouvelle novanta novara november novembre novum nrw nsa nsfw",
      "nubilato nubile nuda nude nudes nudi nudist nudista nudiste nudisten nudisti nudists nudity nudo nue nues numeri numero nummer nummern nuove nuovi nur",
      "nuru nus nutte nutten nylon nylons nympho nymphomane nymphomanin n\xE4he n\xEEmes n\xFCrnberg ober oberhausen oberpfalz oberweite oberwil obese occasionale",
      "occasionali occasionnel occasionnelle occasionnelles occhi och octobre odenwald oder off offen offenbach office offro ofi oftringen oggetti",
      "oggettistica ohne okcupid olbia old older oma omas omasex omegle omi omo omosessuale omosessuali onanieren one online onlyfans ons ont oops opa opera",
      "opportunities opportunity option ora oral orale oralsex oralverkehr orbassano orc ordentlich organisation organization orgasm orgasme orgasmen orgasmes",
      "orgasmi orgasmic orgasmo orgasms orgasmus orge orgia orgie orgien orgies orgy orientale orientali oristano orleans orl\xE9ans oslo osnabruck osnabr\xFCck",
      "ospitali ospitare ospito ostende osterreich osteuropa ostfriesland ottiene ottignies ouen our outcall outdoor outdoors outdoorsex ouverture overwatch",
      "ovunque paar paare paaren paca packte paderborn padova padrona paffuto pagamento pagine paio paki pakistani palermo palestrati palestrato palle pamela",
      "panama pankow panna panties pantin pants panty papa paper papier papo par para paradiso paraggi paraguay parchen pareja paris parkplatz parkplatzsex",
      "parlare parlor parlors parma parody parrucchiera parship part parte partenaire participation particolari partie partir partire partner partnerboerse",
      "partnerborse partnerborsen partnerb\xF6rse partnersuche partnertausch partnervermittlung partnervermittlungen partouze partouzes party partytreff passare",
      "passau passif passionale passionali passionate passionately passione passiv passivi passivo password past patata patatina patogeno pau paul pausa pavia",
      "payant pays pazza pecora pecorina pee peeing peilz peitsche peitschen peli pelicula pelo pelosa pelosi peloso pene penetrata penetration penetrazione",
      "penetriert peni penis penispumpe penisring pensi people per perchtoldsdorf perder pere performance perizoma perky permet pero perpignan perret persona",
      "personali personals persone pervers perversa perverse perversen perverser perverses perversi perversione perverted pervertita pervertiti pervertito",
      "per\xF2 pesaro pescara peta petite petites petting peut peuvent pfalz pferdeschwanz pforzheim phantasie phantasien phat phone photo photos php piaccio",
      "piacciono piace piacenza piacere piacerebbe piacerebbero piaci picardie piccante piccanti piceno pics picture pictures piedi piedini pieds piena",
      "piercings pieters pigtails pimmel pimpern pinay pinerolo pink pinneberg piombino piove pipe pipi pirata pirmasens pirno pisa pisello piss pisse pissen",
      "pissing pisst pistoia piu pix placelib placelibert placeliberti placelibertine plage plaisance plaisir plaisirs plan planning plant plantureuse",
      "plaudern play playboy playful playing playlist playmate playmates pleasing pleasure pleasures pleasuring plombier plowed plug plump plumper plusieurs",
      "plz pof poilu poilue poilues point points poissy poitiers poitrine pokemon pokies policies policoro political politique polizistin polnische poloch pom",
      "pompare pomper pompinara pompini pompino pon pongau pono pontault pool popo poppen poppers popular population por porca porcaggine porcate porcella",
      "porcellina porche porchi porci porco pordenone porn pornhub pornmd porno pornobilder pornoclips pornodarstellerin pornofilm pornofilme pornofilmen",
      "pornografia pornografiche pornografici pornografico pornografie pornografische pornographic pornographie pornographique pornographiques pornography",
      "pornogratis pornokino pornos pornoseite pornoseiten pornospiele pornostar pornostars pornotube pornovideo pornovideos porns pornstar pornstars porr",
      "portal portale portami portarmi porti porto portogruaro portugaise posen poses posing positions posizioni posseduta possible posso potermi potrai",
      "potrei potresti potsdam pounded pounding poup\xE9e pour pouvez pov power pozzi pozzuoli practice pralle prallen pranzo prato prediligo preferirei",
      "preferisci preferisco pregnant preliminari premiere premium prend prende prendere prenderlo prendi prendo prepotente pres presentarti presento",
      "preservativi preservativo president presidente presso prestante pretendo pretends pretty price prick prickelnde princess print prior privat private",
      "privaten privater privates privati privato privatsex prive priv\xE8 priv\xE8\xE8 prix priya prno pro probiere problems procace process prodotti prodotto product",
      "production products produit produits produkt produkte produzione prof professionnels professoressa profil profilattico profile profilen profiles",
      "profili profilo profils profonde progetto program programm programme programmi programs proibiti project projekt projet projets promi pron prono pronta",
      "properties property prostate prostatici prostatico prostitue prostituee prostituierte prostituierten prostituta prostitute prostitutes prostitution",
      "prostituzione prostitu\xE9e prostitu\xE9es protection protetto provare provence provide provides provincia provini provins provocante provocare prozent",
      "pr\xE9liminaires pr\xE9sident pr\xFCm puceau pudore puebla puerto puff puffs puffy pugliese pulcini pulcino pulheim pulizie pulls pulpeuse puma pumas punizioni",
      "punjabi punter puoi puppe purchase pure puro pussies pussy pusy puta putain putains putas pute putes puttana puttane puttanella puttanona puzzolenti",
      "pu\xF2 p\xE4rchen p\xE9nis p\xE9n\xE9tration p\xE9tasse qualcuno qualit\xE9 quando quarantenne que quebec quelli quelqu quentin question queue quickie quiero quil quimper",
      "quito racaille raccomando racconti rachel rachen radolfzell ragazza ragazze ragazzi ragazzini ragazzo ragusa rahmen raide rambouillet rammeln rancagua",
      "range rangenommen rapallo rape rapide rapperswil rapport rapporti rapporto rapports raramente rasata rasate rasee rasiert rasierten rassige rastatt",
      "rastplatz ras\xE9 ras\xE9e rated rauchen raum raunchy raven ravenna ravensburg rdv ready real reale reali reality rebeu received recensioni recently",
      "recherche rechte recit recits recklinghausen reco recontre record reddit reden redhead redneck redtube reduce reel reese regalarmi regali regalo",
      "regarde regarder regardez regelm\xE4ssige regensburg reggiseno regina region registrata registrazione registrierung regulier reiben reiche reid reif reife",
      "reifes rein reinach reiten reitet reizw\xE4sche relation relations relationship relax relazione relazioni relevant remore remscheid rencont renconte",
      "rencontr rencontre rencontrer rencontres rencontrez rencontr\xE9 rencotre rendermi renens rennes reply report required research reseau resources respons",
      "responsable reste result retour retrieved retro reunions reutlingen revenge rheda rhein rheine rheinfelden rheinland rhin rhone rh\xF6n rica ricerca",
      "ricevo richterswil richtig richtiges riconquistare rides riding ried riehen riemen riempire riempirmi riesen riesenschwanz riesentitten riesige",
      "riesigen riesiger rieti rilassanti riley rimini rimjob rimming rimorchiare rimouski rina riprendersi riservatezza risi risk rispondo ritegno ritengo",
      "ritt riviere road roanne roche rochelle rodenberg rodez roeselare rohr roleplay rollenspiel rollenspiele roma romanian romantic romantica romantiche",
      "romantici romantico ronde rondes room rosenheim rosette rosny rossa rosse rostock rothaarige rotlicht rottenburg rottweil roubaix rouen rough roumaine",
      "rouquine rousse rousses route rovigo royan rta rubbeln rubbing rubs rue ruhig rumena rumene run running runter russa russe russes russi russian",
      "russisch russische russo rut ryder r\xE9sultats r\xE9unions r\xF6hre r\xF6hren saale saarbrucken saarbr\xFCcken saarland saarlouis sabrina sacco sachen sachsen",
      "saconnex sado sadomaso safety saft saftige sag sagen saggy sah sahne sai said saint sainte saintes saison sakura salaberry salerno salernoincontri",
      "sales salope salopes saltillo salut saluto salve salzburg samantha sambreville same san sandra sankt sanno sans santiago sant\xE9 saone sapere sappia sara",
      "sarah sarai saranno sarcelles saree sarei sarthe sartrouville sar\xF2 sasha satisfy sau saugen saugt saugte saumur sauna saunaclub sauvagement savigny",
      "savoie savona sax sa\xF4ne sballo sbattere sbattermi sbattimi sbattuta sborra sborrami sborrarmi sborrata sborrate sborrato scafati scalea scambi",
      "scambiano scambio scambista scarica scaricare scat scene scenes schamlippen schamlos scharf scharfe scharfen schau scheide schenkel schenkeln schiava",
      "schiave schiavit\xF9 schiavo schien schindler schizzare schlagw\xF6rter schlampe schlampen schlank schlanke schlanken schlanker schlitz schlong schlucke",
      "schlucken schluckt schmelzen schmusen schmutzig schmutzige schmutzigen schn schnell schob schoene schon schone school schoolgirl schoolgirls schools",
      "schoten schreib schreiben schreien schreit schulm\xE4dchen schussenried schw schwanger schwangere schwangerer schwanz schwanze schwanzgeile schwarz",
      "schwarze schwarzen schwarzenbach schwarzer schwarzes schwarzwald schwaz schweinfurt schweiz schwester schwiegermutter schwul schwule schwulen schwuler",
      "schwules schw\xE4nze schw\xE4nzen sch\xE4rfsten sch\xF6n sch\xF6nau sch\xF6ne sch\xF6ner sch\xF6neres sch\xF6nheit sch\xF6nheiten sch\xFCchtern sch\xFClerin science sconosciuti scopa",
      "scopami scopando scopano scopare scoparla scoparmi scopata scopate scopatemi scopato scopatrice scopi scopo scorching scorpione scorso scort screwed",
      "scrivete scrivetemi scrivi scrivo scrupolosa sculacciare sculacciata search searches season sec second secondo secret secteur security sedcards seduce",
      "seducente seduces seduction seductive seductively sedurre seduzione see seeking sega seghe segretamente segretaria sehen sehnst sehr sei sein seine",
      "seins seit seite seiten seitensprung sekret\xE4rin seks selber selbstbefriedigung selection selen selena selfies selon selvagge selvaggiamente selvaggio",
      "semen sempre senegal seni senigallia senior senioren seniors seno sensations sensual sensuale sensuali sensuality sensuel sensuelle sensuels senti",
      "sentimentali sentimenti sentire sentirmi sentirti sento senza sep separata september septembre serate sere seregno serena seri seria seriate serie",
      "serieuse serieuses serieux serio seriose seront serr\xE9 serr\xE9e server ses sess sessi session sessions sesso sessuale sessuali sessualita sessualit\xE0",
      "sessualmente sestri set settimo settore several sevran sevres sex sexabenteuer sexanzeige sexanzeigen sexarbeit sexarbeiterinnen sexbeziehung sexbilder",
      "sexbombe sexcam sexcams sexchat sexdate sexdates sexe sexed sexfilm sexfilme sexfriend sexgeile sexgeschichte sexi sexiest sexinserate sexkino",
      "sexkontake sexkontakt sexkontaktanzeigen sexkontakte sexkontakten sexleben sexo sexpartner sexparty sexpartys sexpositionen sexpuppe sexs sexshop",
      "sexsklave sexsklaven sexsklavin sexspiele sexspielzeug sexspielzeuge sexstellung sexstellungen sexszene sexszenen sexs\xFCchtige sextape sexting sextoy",
      "sextoys sextreff sextreffen sextube sexual sexuality sexualit\xE4t sexualit\xE9 sexualleben sexually sexualtrieb sexuel sexuell sexuelle sexuellement",
      "sexuellen sexuelles sexuels sexvideo sexvideos sexx sexy seyne sfigati sfigato sfoglia sfondare sfregamento sfrenato shaft shakira shaved shaven shay",
      "she shemale shemales shes shirt shitting shot should shoves show shower showing shows shy shyla siate sicher sicura sicuri siderno sie siegburg siegen",
      "sieh siehst siena siete siezenheim siffredi sigmaringen sign significato signora signore sii silikon simmental simpatica simple sims since singel",
      "singels single singleborse singleborsen singleb\xF6rse singleb\xF6rsen singles singletreff singol singoli singolo sinnlich sinnliche sinnlichen sint siracusa",
      "sissy sister site sitede sites siti sito siviglia six skank skimpy skirt sklave sklaven sklavin skype slave slaves slender slim slips slit sloppy slut",
      "sluts slutty smoking sms smut smutty snap snapchat snatch soci\xE9t\xE9 socks soddisfare sodo sodomie sodomise sodomiser sodomis\xE9e soest soeur sofa soffitta",
      "sofort soft softcore software sognare sogni sogno sohn soir soiree soit sola soldi sole solingen solito solltest solo solosex solution solutions som",
      "sondrio sonneberg sono sont sophia sophie soprannome sorella sorprendere sorprese sorrento sortiert sortir sottomessa sottomesso soubrette soumis",
      "soumission source sowie space spagna spagnola spalte spandau spanisch spanked spanking spankwire spanner spass spa\xDF specific speeddating sperimentare",
      "sperm sperma sperme spero spesso spezia spiaggia spielchen spiele spielzeug spielzeuge spillo spinte spinti spinto spitzenklasse spoglia spogliare",
      "spogliarellista spogliarello spogliarmi spoglio spompinarti spontan spontane spontanes sporadici sporchi sporco sport sportlich sportlicher sposare",
      "sposarsi sposata sposate sposati sposato sposto spreading spreads spreizte spremberg spritze spritzen spritzt spritzte spunk sp\xFCren sp\xFCrte squadra",
      "squilli squirt squirtare squirten squirting squirts staff stage stai stalker stallone standard stanza star stare starlet starr starrte stars starved",
      "stata state states stato statt steamy stecher steckbrief steele steh stehe stehst steiermark steifen steifer stellung stellungen stepmom stepson",
      "sternzeichen stiefsohn stieftochter stiefvater stimolazione stimulation sto stockholm storage storie strada straddles straight straming strammen strand",
      "strane strangers straniera stranieri strap strapsen strasbourg strassenstrich straubing streaming streicheln streichelt streichelte stretto string",
      "strings strip stripper stripperin strippers stripping strippt strips striptease stroking stronza stronzi stronzo structure strumpfhose strumpfhosen",
      "str\xFCmpfe str\xFCmpfen stud studenten studentessa studentesse studentinnen students studies studs study stundenhotel stunner stunning stupire stupro stute",
      "stuttgart stuzzicare st\xF6bere st\xF6hnen st\xF6hnte subito submissive success succhia succhiano succhiare succhiartelo succhio suce sucent sucer suceuse",
      "suceuses such suche suchen suchst sucht suck sucked sucking sucks sugardaddy suis suisse sultry sulzbach summer sunbathing sundern suocera suora super",
      "superbe superdotati superdotato supermodel supply support surface surfers susi sutra svedese svensk svenska svestita swallow swallowing swallows",
      "swapping sweet sweetie swinger swingerclub swingerclubs swingers swinging sxe sybian sympathische system syst\xE8me szene s\xE9curit\xE9 s\xE9duction s\xE9duisante",
      "s\xE9rieuse s\xE9rieuses s\xE9rieux s\xF8ker s\xFCdl\xE4nder s\xFCsse s\xFC\xDFe s\xFC\xDFen s\xFC\xDFer tabasco taboo tabou tabous tabu tabulos tabulose tabulosen tabus tacchi tagesfreizeit",
      "tags tall talons tamil tanga tann tanned tanta tante tanten tanto tantra tantramassage tantric tantrico tape tapes taranto tarbes tarn taschengeld",
      "tassativo tattoo tattooed tattoos tatuato taunus tax taxi tbm tchat tchatch tchatche tchate teaching team teams tease teases teasing technical",
      "technique techniques technologie technologies technology tecniche teen teenage teenager teengirl teenie teenies teens teeny teint telecamera",
      "telecharger telefon telefonici telefonico telefonnummer telefonnummern telefono telefonsex telephone telephones televisive telugu tencontre tenerife",
      "teramo termoli terracina terre territorio terzetto tests tette tettona tettone teub tgirl thai thailand thailandais thailandaise thailande thaimassage",
      "thalheim the their therapy there these they thick thighs thionville this thong thonon three threesome threesomes throat throbbing through throughout",
      "thueringen thumbnails thursday th\xFCringen ticino tickets tief tiffany tight tijuana til till timida timide timidi tina tinder tiny tipo tirol tit",
      "titiller titoli titre tits titted titten tittenfick titties tivoli tjejer tlaxcala tochter toes togliermi toi toilette toledo toluca tommasi tongue",
      "tonight tons tools toon top topless torcy tori torinese torino toro torrent torrides torse torture toscana totalement totalmente touching toulon",
      "toulouse tourcoing tournai tours tous toy toying toys track tradimenti tradire traditional trage training tranny trannys trans transe transen",
      "transessuale transessuali transex transexual transexuelle transexuelles transformation transgender transport transsexual transsexuel transsexuelle",
      "trapani trascorrere trasgressione trasgressiva trasgressive trasgressivi trasgressivo trasmissibili trattami trau traum traumfrau traumk\xF6rper",
      "traunstein trav travail travaux travesti travestie travestimenti travestis travestiti travestito treatment treff treffe treffen treffs treiben trento",
      "tres treviso tribbing trier trieste triff triffst tringler trio tripoter troia troie troietta trois troisdorf tromba trombami trombano trombare",
      "trombarmi trombiamo trombo tropez troppo trou trouver trova trovare trovarli trovarmi troverai trovi troviamoci trovo troyes trucchi trujillo tr\xE4ume",
      "tschechische ttbm tua tube tubes tubo tue tukif tulln tumblr tun tunisienne tuo tuoi tutta tutti tutto tuttoannunci twat twerk twerking twink two txxx",
      "typ typen tyra t\xE4towiert t\xE9l\xE9phone t\xE9tons t\xFCbingen t\xFCrkin ubriaco uccello ucraina ucraine udine uhse ulis ulm umgebung umhauen umkreis umschnalldildo",
      "umsonst umwerfend una uncensored understanding underwear undo undress undressed une unerfahren unerfahrener ungherese unglaublich unique unit united",
      "university unkompliziert unrasierte unstrut unten unternehmen unterw\xE4sche unterw\xFCrfige unzensiert unzensierte uol uomini uomo updated upload uploaded",
      "upskirt urbino urdu urlare urlo uro uruguay uscire use used using uster utilisation vacca vado vagin vagina vaginal vaginale vai val valence valencia",
      "valenciennes valentina valladolid valleyfield value vanessa vannes var varese vasto vater vecchi vecchie vecchio vechta vederci vedere vedermi vederti",
      "vedi vediamoci vedio vedo vedova vedove vehicle veit vendee vendredi vend\xE9e veneto venezia venezuela vengo venire venirmi venite vente venuta vera",
      "verabreden verabredung veracruz verbania vercelli verdammt vere verf\xFChren verf\xFChrerische verf\xFChrt verf\xFChrung vergangenen vergessen vergewaltigt vergine",
      "vergini vergn\xFCgen verheiratet verheiratete verheirateter veri verlangen verlieben verliebt vernachl\xE4ssigte vernaschen vernascht vero verona veronica",
      "verpflichtungen versailles versaut versaute versauten versautes verstand versteckte versteckten verviers verw\xF6hne verw\xF6hnen verw\xF6hnt vestita vestiti",
      "vesto vetement vetrina veulent veut veux vevey viareggio vibrating vibrator vibratore vibratoren vibratori vibrators vibro vicenza vicieuse vicieux vid",
      "video videochat videoclip videoclips videokamera videopornogratis videos vido vidoes vid\xE9o vid\xE9os viedo vieil vieille vieilles viel vielleicht vieni",
      "vienimi viens vierge vieux views vigevano vilaine villach villars villefranche villeneuve villeparisis villepinte villers villeurbanne villoso vincenne",
      "vincennes vintage viol violentata violentemente violento vip virgin virginity virgins viril virile virtuale vision vitoria vitrolles vitry vivastreet",
      "vivi vivian vivo vixen vogeln voglie voglio vogliono vogliosa vogliose vogliosi voglioso vogtland voil\xE9es voisine voiture volendo volentieri volere",
      "volete volgari volketswil voll vollbusige voller volume voluptuous vom vomero vorbehalten vorenthalten vorlieben vorrai vorrebbe vorrei vorspiel",
      "vorstadt vos votre votzen vous voyeur voyeurisme voyeurs vrai vraie vraies vraiment vulva vuoi vuole v\xF6geln v\xF6gelt wahr wahrlich wahrscheinlich",
      "waidhofen waiting wald waldshut wanking wanna wannonce want wanting wants warburg warst warte warten wartet watch watching water watermark waver",
      "wearing web webcam webcams website websites weeks wegberg weib weiber weiblich weibliche weiblicher weilheim weitere wei\xDFe wei\xDFen wei\xDFer well wendy",
      "wenn wer were wesseling westerlo westerwald westfalen wet wevelgem whatsapp when which white whore whores wichs wichse wichsen wichst widerstehen",
      "widest wie wien wiesbaden wife wifes wild wildau wilden wildest wilhelmshaven will willig willige willigen willst windows winsen winter wirklich wirst",
      "wismar wissen within witten witwer wives wmv wnsche wohlen wolfsberg wollen woman womanizer women wonach worden work working workopolis workshop",
      "workshops wrde wrestling writing wundersch\xF6nen wuppertal wurde wurden wurttemberg wusste www w\xF6rth w\xFCnsche w\xFCrde w\xFCrgen w\xFCrzburg xhamster xnxx xtube",
      "xvideos xxl xxnx xxx xxxl yahoo yaoi yasmine year yoni york you young youporn youtube yvelines zahle zamora zeig zeige zeigen zell zia zie ziel",
      "zierliche zinnik zittau zob zoccola zoccole zoccolona zoey zog zona zoosk zossen zozza zozzi zozzoni zuckte zuf\xE4llige zuf\xE4lliger zunder zunge zungen",
      "zungenk\xFCssen zur zuruck zur\xFCckerinnern zusammenstellung zuschauen zusehen zweit zwevegem zwickau z\xE4rtlich z\xE4rtliche z\xE4rtlichen z\xE4rtlichkeit \xE2g\xE9es \xE2g\xE9s",
      "\xE4lter \xE4ltere \xE4lteren \xE4lterer \xE9b\xE8ne \xE9changisme \xE9changiste \xE9changistes \xE9coli\xE8re \xE9galement \xE9jaculation \xE9jaculations \xE9jaculer \xE9l\xE9ments \xE9norme \xE9pinay \xE9quipe",
      "\xE9rotique \xE9rotiques \xE9tat \xE9tienne \xE9tudiante \xE9t\xE9 \xE9vreux \xEAtre \xF6ffentlichkeit \xFCberrascht \u0153uvre \u0433ber"
    ].join(" ");
    var GEWICHTE = [
      "/wL37wwD/An17QP7CAYDAfcBDAL/A/4B8foG7vsC8/MG/v4WC/8FB//3/QEI/wf3CgcG8g7//f8EAgIBBvkE+fohC/z+Jg4F/fwEFPsHAgH8//oBBgIF//wYBgUEAQT//gH0Bfnx/wECA/7//v/6BP",
      "4B/wT/AgL+9/n/AgL//wIB/QIQ//4BAwED8QH6AvUUAvn1Dv8ECwgMCAU2BwEKBQEHFgEBAwH6AfoB//z9Avz0A/X29/gE/vjtAwP5+fv0Bfz8/yYXAQ4QEgP97wj/B/f6Avn+ARX1//3/Afr7Af7/",
      "/wgOBAsC+f/99O0B//8e7AH+9P4jDeoYGgMB1P8FAwr9Cf4OCvoGDwQHBg/3/gMBBP8B9QgN9gQJ+v7jA/r6AQH2/PX8/gcB/f//AQr0AfkB/v4H+/8DAQkCBAQCAf8NHv8G/vHv8e/qAf77+fsFAf",
      "r6/gEDCgsFAf/8+gr8Jf4CAuMM+v4BBAcGA/8BA/4HDfb49P8BAgcG/gH2A//+BgIHAgYYBgH5AQIC8wr5FAX8CPkD7Oz/A/7/9AL99gUB+fT96f8B/w3uCQTy4/v9GQz+8v39+///Afz//QEEAfUC",
      "/wEFAQUDATT/Bh8C/ecD+gMC+v4GBBP+/v7p//7x/wMB/P30FgT8BP0DAgsR/P3//xEICgP++///BwgCVAr9/wQT8wL8AQMMAfoB/f0EBP4C/v8GAQUMEA4I8goWDQICCAQDAhcSDvkC+QMBBQEDEf",
      "0XBQT8ARH/EhAD+gT9AgcL/gYP/gMJ//Dv9AX2//4BEP/9Ch78BAcN/gEM+AIC/gb9FAr8/P8DCgH//xgXBwMCAQIB/gUC/AQE//33/xEIEgMX/v4FA/8YAQUBGwn+///9BwEB/h4Q/wYDCAH/FgUB",
      "+w0MAQv+/gYDAv8B+f38AQoOHAEEBAj+AhEG5f8HFQcXEv7//fn//vwMAvsKBAMIBQkG/Qz8B/n/CRABAvwBBgP/BgH/ARED+Q0LCgEB/P4k/gL9/gP49wYIAfwCBv8FCg//B/wDAfsCF/8C+wQDBP",
      "75BAIIBgHzAf7/Af8CBwv0/vD99AcBCgkJC/IG/v/+5wb5FwcBFgECCf8DDP757/75BP4F5gr9AgMT/wEOGQICAf3/CSwHCP0UAQIJ//4Q+PsBEQsJBv3+BwUKAhgIAgP//wHqAw8PBwEI9/8BA/7+",
      "/gX4AwkF/+/7ARIGAwL9Ay7/9Pz9AgID/v7+DwEKNAH+AQEE/gIQDPvzAQb8Dvn8/ez8BQEJDQP/AvL/Af75/gcQEf4G9fQD/AEJ9P4BAef+/wcBH/8D+/kD+P/w+gUZCQYB/hIJ/yAZBwQB/QQBAg",
      "oI/QEd/AMC+wIBAQUNAv8B///+BgIG/v/0Cf/3/f3+BwL/9gML9APnBgEa/v79BwH68///AQH+/vz39/kB/wEHC/30Af/2Df4IEw74+wcKGxcBAxLvCgcKAfwCGAkBNB8D+QEB/gQD8fQF7/7v/wH/",
      "/g0G9AEB9Qj0CwT8CP73+/3vCQX0Af8HAv/z9gP/Afn+CAL4Aez4CAYL8wP4BAH+AQQKCf0C/fsF/wH1/AYJAgoFHf3mBggK+/7lIP/9CCkkCiH9Awj//wP99xH1/wcB9wwBAvQBAQ777/f9DP0FIw",
      "r/BPL4BPPtChcF/gThAv//9QkTAgYeB//7A/oH+P8F/wIBA/kQ+y0HAhoDDgb+Jv8FDBYBCQECAQkD/AgE8v8BCv0I5wIE/wH/B/Xl/wX/EB7+DfkDEAf6CPUmAgwG5QUECAr+8QL+BD8CAf//BQ3+",
      "AwYB8/76/PT9AgH8/Qfa+vcK+wHk/+7u7AcK8wQC8/z7+QIEAfH/AQEBAgL8CQHq/Qb8AfgIAwIFAfP3/ykKA/YF5eICAfH1CPL/9fYEA/T4+wP3+xYYFwr9AxEJ6/7/AgLy/wIR+Qb/MzICAwv+Af",
      "4Z9PkKH/8CCwn/+wUEDRL59wEMCQMBBP/9/wIDDf8E/gEB//4WDf8NBgH/Af0BA/vxAgb/A+EG+AobAwgMCfYB//3/+vP5AgT7+v0EDx0H/wIHAwb7/RULCgH/8/z8AvkDAv/+AwICFPb+/g39/fn+",
      "9P799v4B/wgD+/AEBO4D/wX8//UCCQEFHgz5/wPvB+3//wQC/wQS/wcND/z+/wIBDAEB+v8C/gILB//8/vvy////C/j+C//0CAX/BgX9/wL58gjmCwIDCQkCCAUV+xQIE/8GA/70Cf0E6fv/8PMFBv",
      "4D/wf/CggDAvoG+QP9+wIE+f0B9fYk+gf/AQHz/P0EEv0H9wT/6v0FEQ0VDQ0NARD9EDAqEzo3Qv0ECAsBAgYFJ/8KTxoWAfcZEgYHAgH4GwEE//79AggMAwFsEwL/BFkB///+/QH8AfgHAfv9BgL/",
      "8fwPAf7cAQEB8fv0/v///wP2/v3bAfP8AQPt7QT/AuoPFAwC/hIBBg32A/7/BPcOBfz5FwEEA/33DggD8v35ARTiAQULBgEBBv8HGP3cDAf3Bf4NERMkBQgQHgH/DBcBAgkPDgH0/wIBCw4E/gUjEf",
      "4TCAH+AQoMAfX8+wT99wYPBAURFgUCCQT+IAFBAfUCBP78Cw0BDSAEEAEBQAX/ARAPBv7/LQIN9/oI+QwOAg4KAgHsAwH7AgoF//8E/wX1CPMHAvbjExP+/AEH+wMGA/8C9/4BBREQBf4C/QgNAwf5",
      "Ae0G/Pj1/gYBAgEC8f/6/P4D+wgBA+wBHwIJCwMOAv7y/wEC/wEH//8EAQEG/QEBAQECAQQHBf76/gIG//7/AxwI+fr3GRP+GwYE+BHu+AX9BgYI9ggHEwz/Af/+/AIC7wf8A/wD9wX8AgX/AesFAg",
      "4W/QL+FxH9AQ0CJfoX/P76AQIC+QL/HQcGCwMCAfL/DAb+////AeoGC/4E9wL1DQb9Ag78Av0C/wH6+RYNBwIEEf0BAQoGB/v7Hv8DDAMIAe84KAIlAg/7BwH+Cf3+AQMB+AL+E+ABAQ8QARICBPgG",
      "BAcWBgcD/QUBBPvvDf8C7ggOA/sFCPfyAfwUDREBAfsKA/7+/v8BAf8HAv7//wEGAQESA/sBBwH9A//5BwMFAQ0C/CoC/v4M5f0EBhYH+f//++8F+gMR/wL/Df4I/wH6AgH1BAMB+wH9Afj4///5/A",
      "ECAQb//gL5BBr+/y326BMP9PMLAQjzAgT9D/cUDgUGCAP/A/8BBQEWA//+AQ4B+//9/Arx4/8BGQT+8wH//wH/ARIRAgLqBPwKA/0V/f4EBQkH9AMM/f//EwEEBw8L/Qb/EBABEh8PCAQG/wQHAf8E",
      "AQj/Af7/++r7//ftCAH9/wH//wn6+PgE/v8G+gULAQgF3wf/AQf9JAETBP/3AwL+B/z78v0BEP8DAfT/CAf6/fgGDgL9A/X5BRgBAwcPA//+CA4DBP///wEDEe///wYH9/4DVBT8/xr6/RElCQMYAQ",
      "T9AQP//wf86AIBARf9EwH/BAEBHg8BAv/4/wId/QsKBQr+9QL/AwoKEf4HAgIKBf/1+f76Cf8C9/wFBfkC/gT9/gH/Av7/Ag779wH/Af748QEBAf0BLAH9/f7/B/b/Af8GDAYBD/4F/AID/usJBwP+",
      "BAkF//ve/AEHBwv+AgID+wMBE/7xAQoBBPcCCvn/DP0DCwf3///+DP0HBAL4AeQU7AMC+fP4CBwQDxwEBfUMBfv7/QYB/gn0//4CBf8D5PP+Bf74Dw4O9/EF/Qb//gEHAf8C/P3/3gME+AUwAQML9R",
      "L6/gQF/v39/xj/BPsD//n7Df0E9gH7BAb//PoHCfDwEwEBIAP+Cwz8BP//+BMFBvLmCAIBAw3/Cwoc/wbo+f0DBf8D//8C+/0D/wT+/PkFA/4QG/8KDAr/AQYSDv8M/vgGBu7o+AIU8gYI/v8C5//r",
      "BAH9Af7+/9gCA/IBBAICD//9/AjzBwUFAwX4GP4EAQPzBQLy/wP+DP4BCw4LDgX7CAEE/xcBAQL/BwIBAv0TBwwG+wcBBQIJ/wECAgMMA//+8P4BB/sF9AsEAf7wBAP+AhYFCQn7ARf/8QL+7/8FH/",
      "0BAgb/A/gB/wL++REC/wcW/+v3Lvf1AgUCD/8CAfMD6fj9/PUG+BQB7/n0Ag4BAQH//wIB9f0BAQMB/gECAQT9CvQD//8Q+A0cBv0GEPT+9P76//rfAwj6AiD/+Pr+BwQL/hMK/wH9Ae8D8wzu/v8I",
      "AQMKEf8B/gIEAv8UAiZALAMFKAsO//wKAgXuAf8MGwv39vfsFAb8/Qj6/gYKAv4ECP78EgL9Bfr5CfX68AYBAQL0/AH8BfsD/AUB/woB9wYD/fgBB/8CAv8O9/MVB/z6Dw0I+//+CvwMBAP8/fbx6Q",
      "IED/r/AhMXAf30/P//AQT3FAoCCAj+AwEB//8RAf39Dwv/AwECB/X98wIR/v39/QP9//8D/gILCP4BBf8J/98B9vj///7/EgED/f74AQQB/gEI+e7/9QECAQED/wsCAf/6Cwn///3/BQj//vr9/gkC",
      "9ekF/f/9Af/8A/L0/P8K6wYE6P7/BxH+AwH/E/T+/QEG/wsECDQHEQ0PBv8DCf4DA/oCBwEJAQoDAv8EDA4FBwouMCIVAwsKBgL+EQL4/AHz//8TDgUCAgQDGQH4Af38ARoCC/4CDAQD/P/1KwL5Ag",
      "wW9gUQAQr8AggEBgL5/QECAhH6//n/CP4CA//+AvjtBQX+HPv9AgEB9fgLDP8F/wISASIB+v8DAQz0//4GEO35AwT+BAH/BAz+Rwf9AQP+9/z89QcCAQH6/AMBDQXl9QP59fcF/wMEAwIE9/v+BSvz",
      "ARP8Bv4fAgj99wj16f79+P/9/wr+Ivr9++gCCQIHBQX7BwL///4E/////QQK/gH9/P0H/gEF//77/wT/Af8KBQb+//8GCQQF/QH+BwMW/v8HAf/7Bw4GCQYBAv0D7+EH//0CEO7+IvvxHAf16gQSCg",
      "P9/wUBCgIEBAn//gf2BvIB/wUGHAUO/Pz+AgT9AwFE/xX+AgH8EPwN/v/2+wMOAgsH8BD7AQIBDP8CCxT9BQH3AQId+/0IAfsDAu8PCffuBfr8/gHnAf8D/w0CAf75/v3b1f8CCv0T/wP/DfsN/Q8D",
      "FgX8EAUJBAP+AQT9AgECAQIDA/8C/v8R/u/+AwYBEfkDB/wB9f8QBf3/BQQC/eXsDPMBA/f0//z15QEOC/0HAgY1AgIDAgMB/wIMCBUDB/8H/Rr0DfsBBAb6EQQD/Aj/HQEaBQr+BA8J/f//B/zv//",
      "UW+wPwBfkD+Ab9Av7+IQIFAfsCCvH3BOL8K/4DBRD0/wflBAgDDQUBBQT/+youDhcECSYTIvsBAv39Af0D//8B8gH++xYIAf/5/wYRAe75BAn+9fn6Aw4C/gH/+P8ECvcJAgMFAv8ICfz9BAkG+//8",
      "7P0B+AT+/////f7+/xIBBPkE//cdCxL7CP31+v4G///5+AHeBhgQAwMI/gf//hQCCQP+BQH//gH8/eQCAQHt/QEN/wH+AfsEAQP//wIHAQ4KAfYU/f8EAeYHAfwcBwwDCPj+EfwUDwb/CgUC/wIFAQ",
      "H/Af8F/QMe5QIEJwL+AgsCAQH4GRIBCQr7LwX+BgH++P0V6wQL/AT5BQEHBgMDAhMB/wEF///+AgMF9P4DAv4D9/4G/gH/9AFLERP4Av3/Chj+9/sODAo9BQf9Agz8/v4V8wgEB/7o/f8DBQb8+w0D",
      "CgEE/AEFDggR/wcCAf8CFyP6/f0QAf7///4BAgL9fBMBfwQBAQkK+gcEAwvy/gMCBgUhARAqAQIBCA8CAQT8HhcB8gYCAgL5//8BDgINB//v7f/7/Pr/BgP+COsF8AX/9gYFBf/+AfwC/RXrHvQBAQ",
      "QJ/gMCAfsC/vv37QQDAgr1AgH2Av4NAxn6AwkF//4BAfUDBtkB9gHy6v3w+d4J4A7t+Pj9BAMC/wkU9fb0/vj8+g0C9AH5/vP+DPn/Bfn2BQIBHg1OBQ80HkQWBgv3/Q78+QPuCgERCOUJCQL9BP77",
      "AwX//v7/Agn8Av3/AgMC9gz6CgMQQAH+BgMGFSYKBwT/Ae4HEw0DC/4K/x/6/Q76EA0BCw/8/gICH/7//v4O9gML9e39/wH/8AL/Awr/BAwaDwQE/wEIBAL/AQUC9QP2AQf6/wX6+hgEBQny/fDQCP",
      "8BAQn86/sJBv8S9woBAf768wr8AQ0EERH/+wkBA/b1/f7+6wEFAQT7CA/4DfEB/wH/AgEcDBL//QMB+wH99vcK//748+AE6Q7x//j//wP9AQkCA//33wT+CQH+AQX+AQX//wcBAfwIBPYBA/wBBAT/",
      "B/4G/wMIBPsE//UNBf0B/QH9/vgB/AYZA/8K/f/9/AUCAf/9BQ0BAv4BCvwB//8G9gUBBP7/BPsL/f3t7v0BCAQBAvsB/v4H8gH/A/8E/xIB/P79+P4EAwEDBvoH/yUEBOgC/P/qAgL9AQIuJv/yA/",
      "QC/wEH9QQFCRD58f76+wgc+f0DAwUCAQHxAg8HBQP/DAYB+gn5A/wCAgEBAQEBAQH9Af3/BQEIAe/0/QQYCAEBBAn0AQED/QUMBQYLAQEFEPkB/PYF/wMD+gQCAvoD//QJBPIB/AoEAf/++gIEBf8S",
      "9wQEIwcB9e0V/wb69gH9+Aj++gX+A/0JCAL6/hr8AgIR+/7vCBABAfwxBgkUA///Af0BBP0K/Pv8/wr8AQEDBf/x9/bZEvT9AwQL//UWBv7/Chb7AQf8/AH59QHzIvfvD0MBA+wCEAH+A/gDCgECDP",
      "/6/g4BBAQeJRP3AxAGDgn7DQoDCvn0//77/gwBA/kD9QEJ9v/49/wBAQT9/AEL2OBYKDEIDRf/AQH8AgL/agH/BwkMCP8NEQQMExRpBQIJ/AcFAgL/AQEyAT0LDA0O/f8CEgQS/wMEAgkR/wMCBwcM",
      "Ew4eDSoCKR7uJffy/iYdJQwPOBYBAwRN/wEB+wMEBQb/BgMDHRADAwUE9fMCERYBDv8B/QX///8b/wMJ+/8QAQME+wb4DA0L/gPv///+Aub/B/r/9QcBCQMSCgwE/P/4IwEZHhEC9wYGA/n6/fgSFg",
      "wREfn+H/0FC/37/g0SAvf9Cgz7/gT+FwL2AQEJ/vUBC/T3+f8D9wUFIPbtA//oA/77/vce+wsBAQEE/wP3/v8IBAj5CO8B/xn8BQII/wwHIfQFAgU3EwIa+gT79QQBAv4E/wIBA/4FAf4B/f4B//8B",
      "5vn7+vv0Agb4/Ab//wX/AQf+/wgE9AEFBwEO/+j6AwoBDgXz/QX+AfsE8RIX4+oDAwgG/wP7DAcBIhAEAQECAwINPwMG8vQD/wH9A/v//QP/Bv/2AQPvBv8HBfUDKC0JHwIE/xIF//0C8gP8/gL+Bw",
      "bz/ewD/+z/AQj6/QUI//8M/A4M+wICDAEHAwIN/wMTB/7+6gfyDwQBDwEGAesBAf//Aw8CAgj84fcBCf4BAQEB+/7/Bg0CERAdIg3/Av71AhMLFBP4/O77/v8H/QP/AvgHBRQEBgIDBRUB/fz7/QH/",
      "/v8DDAHxA/n/+gL+9gH/BfsBARX4/wf9Af7x6PoSAff5+P34+goGFvoTAgEBAhMDAf/6/wH8AgYPBAH+/P///QEC5vwB9hb/BAQCCAL+AQP/G+EH3uzyEg7++voB//waBfr9+ez9Au77+fEJ/goB/A",
      "EBC/8K8gEiEAEC//IxAh8B//4E//v+AQH8/wYZBQQJ+wL8HQEBAvn3+AEIDPoDDv//EvsB7AwvASTpAgkP/OQE//0GA/z5Av8EAf8C+Qf/B/oDBgcCAfkKAQUT/QL+AeP4BgL+DfMB9vb9DgUE+Av5",
      "AfwB+v4GCgUDFwf1A/8BAgQC//8B/QH59wgGBfIEAQMG/P76BQb2Fv0D8wj+//oEAgMHAxf5Af/+CfUPAfwBAe8I/v4BAf3+Bf7/BBoEFQIHBfII9gUIAgb0/v///Av+BPr8/QH56BUEBAMBGwr88w",
      "cCAfsKAwr7/+73+wIcAgwWEeskBwL+//IB/wIIBf8H+P8BBP0G///2AQj6/gH6/f75/gT4//P+/w8OAQf0AgkI+f///wIB/AEPEv4hBf7+GwEE//0K+PT/AwL89AEF/wUICPwF+wMBBAoSAQsB//v4",
      "8wn+AggmIEETHA0IAQEBKwL8/Ab/KP8B+xX//gMMD+gM/v/8Awb9+QX//vwCAQIDAQH+Af0BAQYB/wH//QQD9wb//fUGAwv8AQIIDgcEAQH+//8M/wUN/QEBAgf8/PzbAgQBDAH9DAf+Avf/AwcEAg",
      "LrBBIHCgkIAQoG/AEDCP8BCQL/AQ8BCvEP/gkT9gEBA+cXAw4Q7v4IBwn///7l8/75GP8M7AL/AQIHCAL/6P8C/QEBAxwLCgP++P4FAfoCAwv9+wEKA/AP/fD3BQL1E/3/DwUB/wb3ChMDAvHw+P0C",
      "+QH88wcFCPf+Afn+GQMDBAIE9/wBAzP9+wIQ5P/nFv4B4QH8AgQJ+v0CAfH/AwIEAwL//wP1/wIBAQEFAQEBCwsC4gMC/QUH7/4D/RgB//4C/e70AgIDEQcCCwoDCPcGBAJDGfn8CP3+BQMN+QU="
    ].join("");
    var liste = null;
    function laden() {
      const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", roh = [];
      for (let i = 0; i < GEWICHTE.length; i += 4) {
        const [a, b, c, d] = [0, 1, 2, 3].map((k) => Math.max(0, abc.indexOf(GEWICHTE[i + k])));
        roh.push(a << 2 | b >> 4, (b & 15) << 4 | c >> 2, (c & 3) << 6 | d);
      }
      liste = new Map(WOERTER.split(" ").map((w, i) => [w, roh[i] << 24 >> 24]));
    }
    function textWert(text) {
      if (!liste) laden();
      const zahl = /* @__PURE__ */ new Map();
      for (const w of text.slice(0, 2e4).normalize("NFC").toLowerCase().match(/\p{L}{3,20}/gu) || []) if (liste.has(w)) zahl.set(w, (zahl.get(w) || 0) + 1);
      if (zahl.size < 12) return null;
      let summe = 0, laenge = 0;
      for (const [w, n] of zahl) {
        const x = Math.log1p(n);
        summe += x * liste.get(w);
        laenge += x * x;
      }
      return summe / Math.sqrt(laenge) * MASS + START;
    }
    function seitenWert(text, { harteArten, eindeutig, imTitel, verschiedene, woerter }) {
      const t = textWert(text);
      if (t === null) return null;
      const l = Math.log1p;
      return [t, l(harteArten), l(400 * eindeutig / Math.max(60, woerter)), l(imTitel), l(verschiedene)].reduce((s, x, i) => s + x * ZWEITE[i], START2);
    }
    module2.exports = { textWert, seitenWert };
  }
});

// ../chrome-erweiterung/src/content.js
var require_content2 = __commonJS({
  "../chrome-erweiterung/src/content.js"() {
    (() => {
      if (window.__lumen) return;
      window.__lumen = true;
      const root = document.documentElement;
      const MIN_SIZE = 72;
      const VIDEO_INTERVAL = 1e3;
      let cfg = { active: true, video: true, text: true, strictness: "strict" };
      let ready = false;
      const queue = [];
      const eindeutig = (s) => {
        const x = s.porn + s.hentai;
        return x >= 0.6 || x >= 0.4 && x + s.sexy >= 0.9 ? "bad" : "ok";
      };
      const schlechte = /* @__PURE__ */ new Set();
      function schlechtMerken(src) {
        if (!cfg.messenger || !src) return;
        schlechte.add(src);
        if (schlechte.size > 300) schlechte.delete(schlechte.values().next().value);
      }
      function gleichZeigen(el, src) {
        if (cfg.messenger && !el.hasAttribute("data-kf")) el.setAttribute("data-kf", schlechte.has(src) ? "bad" : "ok");
      }
      function verdict(s) {
        if (!s) return "ok";
        if (cfg.messenger) return eindeutig(s);
        const explicit = s.porn + s.hentai;
        if (cfg.shop && shopPage && cfg.strictness === "strict") return explicit >= 0.3 || s.sexy >= 0.85 || explicit + s.sexy >= 0.9 ? "bad" : "ok";
        if (cfg.strictness === "strict") return explicit >= 0.3 || s.sexy >= 0.45 || explicit + s.sexy >= 0.6 ? "bad" : "ok";
        return explicit >= 0.55 || s.sexy >= 0.85 ? "bad" : "ok";
      }
      function videoVerdict(s, anruf) {
        if (!s) return "ok";
        const explicit = s.porn + s.hentai;
        if (cfg.messenger) return eindeutig(s);
        if (anruf) return explicit >= 0.45 || s.sexy >= 0.8 ? "bad" : "ok";
        if (globalThis.__lumenYtStreng || globalThis.__lumenMusik) return explicit >= 0.25 || s.sexy >= 0.35 || explicit + s.sexy >= 0.5 ? "bad" : "ok";
        if (cfg.strictness === "strict") return explicit >= 0.35 || s.sexy >= 0.6 || explicit + s.sexy >= 0.75 ? "bad" : "ok";
        return explicit >= 0.55 || s.sexy >= 0.85 ? "bad" : "ok";
      }
      const deutlich = (s, explizit, sexy, summe) => s.porn + s.hentai >= explizit || s.sexy >= sexy || s.porn + s.hentai + s.sexy >= summe;
      let shopPage = false;
      function detectShop() {
        if (shopPage || !cfg.shop || !document.body) return shopPage;
        const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent).join(" ").slice(0, 2e5);
        const daten = /"@type"\s*:\s*\[?\s*"(Product|ProductGroup|Offer|AggregateOffer|ClothingStore|OnlineStore)"/.test(ld) || !!document.querySelector('meta[property="og:type"][content*="product"],meta[property="product:price:amount"],[itemprop="price"],[itemtype*="schema.org/Product"],[itemtype*="schema.org/Offer"]');
        const txt = (document.body.innerText || "").slice(0, 8e4);
        const korb = /(in den warenkorb|zum warenkorb|warenkorb|add to (cart|bag|basket)|shopping bag|ajouter au panier|aggiungi al carrello|jetzt kaufen|gr(ö|oe|ö)(ss|ß)e w(ä|ae)hlen|select (a )?size|zur kasse|checkout)/i.test(txt);
        const preise = (txt.match(/(CHF|EUR|€|\$|£|Fr\.)\s?\d+(?:[.,]\d{2}|\.–|\.-)|\d+[.,]\d{2}\s?(CHF|€|EUR|Fr\.)/g) || []).length >= 3;
        const n = korb && (daten || preise) ? 2 : 0;
        if (n >= 2) {
          shopPage = true;
          document.querySelectorAll('[data-kf="bad"]').forEach((el) => {
            if (el.__kfScores) setState(el, verdict(el.__kfScores));
          });
        }
        return shopPage;
      }
      const unknownVerdict = () => cfg.strictness === "strict" && !cfg.messenger ? "bad" : "ok";
      function send(msg) {
        return new Promise((resolve) => {
          try {
            chrome.runtime.sendMessage(msg, (r) => {
              void chrome.runtime.lastError;
              resolve(r);
            });
          } catch {
            resolve(null);
          }
        });
      }
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 224;
      const ctx = canvas.getContext("2d");
      function snapshot(el, mitte, teil) {
        ctx.clearRect(0, 0, 224, 224);
        if (teil) ctx.drawImage(el, ...teil, 0, 0, 224, 224);
        else if (mitte) {
          const b = el.videoWidth, h = el.videoHeight, q = Math.min(b, h);
          ctx.drawImage(el, (b - q) / 2, (h - q) / 2, q, q, 0, 0, 224, 224);
        } else ctx.drawImage(el, 0, 0, 224, 224);
        return canvas.toDataURL("image/jpeg", 0.8);
      }
      function standbild(img) {
        const w = img.naturalWidth, h = img.naturalHeight, lang = Math.max(w, h), m = Math.min(1, Math.max(448 / lang, Math.min(256 / Math.min(w, h), 1600 / lang)));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(w * m));
        c.height = Math.max(1, Math.round(h * m));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        return c.toDataURL("image/jpeg", 0.85);
      }
      async function istCode(img) {
        if (typeof BarcodeDetector === "undefined") return false;
        try {
          const found = await new BarcodeDetector({ formats: ["qr_code", "aztec", "data_matrix"] }).detect(img);
          const flaeche = found.reduce((a, c) => a + (c.boundingBox ? c.boundingBox.width * c.boundingBox.height : 0), 0);
          return found.length > 0 && flaeche >= 0.5 * img.naturalWidth * img.naturalHeight;
        } catch {
          return false;
        }
      }
      function setState(el, state) {
        if (state === "bad" && el.getAttribute("data-kf") !== "bad") send({ type: "imageHidden" });
        el.setAttribute("data-kf", state);
      }
      async function checkImage(img) {
        if (!cfg.active) return;
        const src = img.currentSrc || img.src;
        if (!src) return;
        if (!img.complete || !img.naturalWidth) {
          if (!img.__kfWait) {
            img.__kfWait = true;
            img.addEventListener("load", () => {
              img.__kfWait = false;
              checkImage(img);
            }, { once: true });
            img.addEventListener("error", () => {
              img.__kfWait = false;
              setState(img, "ok");
            }, { once: true });
          }
          return;
        }
        if (img.__kfSrc === src && img.hasAttribute("data-kf")) return;
        img.__kfSrc = src;
        if (img.naturalWidth < MIN_SIZE || img.naturalHeight < MIN_SIZE) {
          const b = img.getBoundingClientRect();
          if (b.width < 150 && b.height < 150) {
            setState(img, "ok");
            return;
          }
        }
        const msg = { type: "classify", src };
        if (src.startsWith("data:")) msg.dataUrl = src;
        else {
          let gleich = false;
          try {
            gleich = new URL(src, location.href).origin === location.origin;
          } catch {
          }
          if (src.startsWith("blob:") || gleich && !/\.(gif|webp|apng)(\?|#|$)/i.test(src)) {
            try {
              msg.dataUrl = standbild(img);
            } catch {
            }
          }
          if (await istCode(img)) {
            img.__kfScores = null;
            setState(img, "ok");
            return;
          }
        }
        let r = msg.src.startsWith("blob:") && !msg.dataUrl ? null : await send(msg);
        if (!r || !r.ok) {
          try {
            r = await send({ type: "classify", src, dataUrl: standbild(img) });
          } catch {
            r = null;
          }
        }
        if (img.__kfSrc !== src) return;
        img.__kfScores = r && r.ok ? r.scores : null;
        const urteil = r && r.ok ? verdict(r.scores) : unknownVerdict();
        if (urteil === "bad") schlechtMerken(src);
        setState(img, urteil);
      }
      const BG_MIN = 120;
      const URL_RE = /url\(\s*(['"]?)(.*?)\1\s*\)/g;
      function bildAdressen(el) {
        const out = [];
        const lies = (cs, felder) => {
          for (const f of felder) {
            const v = cs && cs[f];
            if (!v || v === "none" || v === "normal") continue;
            for (const m of v.matchAll(URL_RE)) if (m[2]) out.push(m[2]);
          }
        };
        try {
          lies(getComputedStyle(el), ["backgroundImage", "borderImageSource", "webkitMaskImage", "maskImage", "listStyleImage"]);
        } catch {
        }
        for (const ps of ["::before", "::after"]) {
          try {
            lies(getComputedStyle(el, ps), ["backgroundImage", "content", "borderImageSource", "webkitMaskImage", "maskImage"]);
          } catch {
          }
        }
        const abs = [];
        for (const u of out) {
          try {
            const a = new URL(u, location.href).href;
            if (!abs.includes(a)) abs.push(a);
          } catch {
          }
        }
        return abs;
      }
      async function blobAlsDaten(src) {
        try {
          const b = await (await fetch(src)).blob();
          return await new Promise((r) => {
            const f = new FileReader();
            f.onload = () => r(String(f.result));
            f.onerror = () => r("");
            f.readAsDataURL(b);
          });
        } catch {
          return "";
        }
      }
      async function klassifiziereAdresse(src) {
        if (src.startsWith("data:")) return send({ type: "classify", src, dataUrl: src });
        if (src.startsWith("blob:")) {
          const d = await blobAlsDaten(src);
          return d ? send({ type: "classify", src: "blob", dataUrl: d }) : null;
        }
        return send({ type: "classify", src });
      }
      async function checkBg(el) {
        const liste = bildAdressen(el).filter((u) => !/^(lumen:|chrome-extension:|about:)/.test(u) && !/\.svg(\?|#|$)/i.test(u));
        const sig = liste.join(" ");
        if (!sig) {
          if (el.hasAttribute("data-kf-bg")) el.removeAttribute("data-kf-bg");
          el.__kfBg = "";
          return;
        }
        if (el.__kfBg === sig) return;
        el.__kfBg = sig;
        if (!cfg.messenger) el.setAttribute("data-kf-bg", "wait");
        else if (liste.some((u) => schlechte.has(u))) {
          el.setAttribute("data-kf-bg", "bad");
          return;
        } else el.setAttribute("data-kf-bg", "ok");
        let st = "ok";
        for (const src of liste) {
          const r = await klassifiziereAdresse(src);
          if (el.__kfBg !== sig) return;
          const v = r && r.ok ? verdict(r.scores) : unknownVerdict();
          if (v === "bad") {
            st = "bad";
            schlechtMerken(src);
            break;
          }
        }
        if (st === "bad" && el.getAttribute("data-kf-bg") !== "bad") send({ type: "imageHidden" });
        el.setAttribute("data-kf-bg", st);
      }
      let bgTimer = null;
      const grossGenug = (n, min) => {
        if (n.offsetWidth >= min && n.offsetHeight >= min) return true;
        try {
          const b = n.getBoundingClientRect();
          return b.width >= min && b.height >= min;
        } catch {
          return false;
        }
      };
      function scanBgIn(start2, budget) {
        const w = document.createTreeWalker(start2, NodeFilter.SHOW_ELEMENT);
        let n = start2.nodeType === 1 ? start2 : w.nextNode();
        for (; n && budget.n-- > 0; n = w.nextNode()) {
          const t = n.tagName;
          if (t === "SCRIPT" || t === "STYLE" || t === "VIDEO" || t === "LINK" || t === "META") continue;
          if (t === "IMG" && !n.__kfBg) continue;
          if (!grossGenug(n, BG_MIN) && !n.__kfBg) continue;
          const k = (n.getAttribute("class") || "") + "|" + (n.getAttribute("style") || "");
          if (n.__kfSeen === k) continue;
          n.__kfSeen = k;
          checkBg(n);
        }
      }
      function scanBg() {
        if (!cfg.active || !document.body) return;
        const budget = { n: 6e3 };
        scanBgIn(document.body, budget);
        for (const r of schattenWurzeln) if (r.host && r.host.isConnected) scanBgIn(r, budget);
      }
      const scheduleBg = () => {
        clearTimeout(bgTimer);
        bgTimer = setTimeout(scanBg, 250);
      };
      const videos = /* @__PURE__ */ new Set();
      const MUSIK_STOPP = 4;
      const LIVE_INTERVAL = 1200;
      const LIVE_FREI = 3;
      const LIVE_STOPP = 2;
      const LIVE_FENSTER = 10 * 60 * 1e3;
      const istAnruf = (v) => {
        try {
          return !!v.srcObject && typeof MediaStream !== "undefined" && v.srcObject instanceof MediaStream;
        } catch {
          return false;
        }
      };
      function isLive(v) {
        if (istAnruf(v) || cfg.messenger) return false;
        if (v.duration === Infinity) return true;
        const h = location.hostname, p = location.pathname;
        if (/(^|\.)youtube\.com$/.test(h)) return !!v.closest(".html5-video-player.ytp-live");
        if (/(^|\.)twitch\.tv$/.test(h)) return !/^clips\./.test(h) && !/^\/(videos|clip)\//.test(p) && !/\/(clip|video)\//.test(p);
        if (/(^|\.)kick\.com$/.test(h)) return !/\/(videos?|clips?)(\/|$)/.test(p);
        return false;
      }
      function liveStumm(v) {
        if (!v.muted) {
          v.muted = true;
          v.__kfLiveStumm = true;
        }
      }
      function liveTon(v) {
        if (!v.__kfLiveStumm) return;
        v.__kfLiveStumm = false;
        const lief = !v.paused;
        v.muted = false;
        if (lief) setTimeout(() => {
          if (v.paused && !v.ended && !v.__kfZu && v.getAttribute("data-kf") === "ok") {
            v.muted = true;
            v.play().catch(() => {
            });
          }
        }, 60);
      }
      const SZENEN = { trailer: 1, ab16: 2, fremd: 2, musik: 2, "": 3 };
      const SZENEN_FENSTER = 60 * 60 * 1e3;
      const videoArt = () => globalThis.__lumenVideoArt || (globalThis.__lumenYtStreng || globalThis.__lumenMusik ? "musik" : sofort() || cfg.messenger || !("__lumenSeitenArt" in globalThis) ? "" : "fremd");
      function szene(v, klar) {
        const art = videoArt();
        if (v.__kfSzeneGezaehlt || !(v.__kfBad >= 2 || klar && /^(trailer|ab16|fremd)$/.test(art))) return false;
        v.__kfSzeneGezaehlt = true;
        const jetzt = Date.now();
        v.__kfSzenen = (v.__kfSzenen || []).filter((z) => jetzt - z < SZENEN_FENSTER).concat(jetzt);
        if (v.__kfSzenen.length < (SZENEN[art] || SZENEN[""])) return false;
        anhalten(v, "szenen");
        return true;
      }
      function anhalten(v, grund) {
        v.__kfZu = grund;
        setState(v, "bad");
        try {
          v.pause();
        } catch {
        }
        liveTon(v);
        if (globalThis.__lumenVideoStopp && globalThis.__lumenVideoStopp(grund)) return;
        if (globalThis.__lumenHinweis) globalThis.__lumenHinweis(v, grund);
      }
      const geschuetzt = (v) => !!(v.mediaKeys || v.webkitKeys || v.__kfGeschuetzt);
      function schwarz() {
        try {
          const d = ctx.getImageData(0, 0, 224, 224).data;
          for (let i = 0; i < d.length; i += 68) if (d[i] > 12 || d[i + 1] > 12 || d[i + 2] > 12) return false;
          return true;
        } catch {
          return false;
        }
      }
      const TENDENZ_LAENGE = 8, TENDENZ_AB = 3, GANZE_FIGUR = 3;
      const tendenzSchwelle = () => globalThis.__lumenYtStreng ? 0.2 : cfg.strictness !== "strict" ? 0.45 : globalThis.__lumenMusik ? 0.3 : 0.25;
      const KURZ_ABSTAND = 500, REIZ = 0, REIZ_VORSICHT = 0.3, REIZ_STUETZE = 0.3, REIZ_STUETZE_KLAR = 1, REIZ_AB = { 1: 1.5, 2: 0.7 };
      const kurzvideo = (v) => v.videoHeight > v.videoWidth && !cfg.messenger && !istAnruf(v);
      const reizSchwelle = () => (cfg.strictness !== "strict" ? REIZ + 1 : REIZ) - (globalThis.__lumenYtStreng ? REIZ_VORSICHT : 0);
      const reizSchnitt = (l, dazu) => {
        const x = l.map((y) => y[2]).concat(dazu === void 0 ? [] : dazu).slice(-TENDENZ_LAENGE);
        return x.reduce((a, y) => a + y, 0) / x.length;
      };
      function kurzBestaetigt(v, s) {
        if (typeof s.reiz !== "number" || s.porn + s.hentai >= 0.3) return true;
        return reizSchnitt(v.__kfTendenz || [], s.reiz) >= reizSchwelle() - (s.sexy >= 0.85 ? REIZ_STUETZE_KLAR : REIZ_STUETZE);
      }
      function ausschnitt(v, unten) {
        const b = v.videoWidth, h = v.videoHeight;
        if (h > b) return [0, unten ? Math.max(0, h * 0.95 - b) : Math.min(h * 0.1, h - b), b, b];
        return unten ? [b / 4, h / 8, b / 2, h * 7 / 8] : [(b - h) / 2, 0, h, h];
      }
      async function tendenz(v, ganz, dauer, gen) {
        if (typeof ganz.figur !== "number" || v.__kfTainted || v.readyState < 2 || !v.videoWidth) return;
        v.__kfTeil = (v.__kfTeil || 0) + 1;
        if (dauer > 800 && v.__kfTeil % 3) return;
        v.__kfUnten = !v.__kfUnten;
        let r = null;
        try {
          r = await send({ type: "classify", src: "video-frame", dataUrl: snapshot(v, false, ausschnitt(v, v.__kfUnten)) });
        } catch {
        }
        if (gen !== v.__kfGen || !r || !r.ok || !r.scores || typeof r.scores.figur !== "number") return;
        const l = v.__kfTendenz = (v.__kfTendenz || []).concat([[(ganz.sexy + 2 * r.scores.sexy) / 3, ganz.figur, (ganz.reiz + 2 * r.scores.reiz) / 3]]).slice(-TENDENZ_LAENGE);
        const mittel = (i) => l.reduce((a, x) => a + x[i], 0) / l.length;
        if (kurzvideo(v)) {
          v.__kfTendenzBad = reizSchnitt(l) >= reizSchwelle() + (REIZ_AB[l.length] || 0);
          return;
        }
        v.__kfTendenzBad = l.length >= TENDENZ_AB && mittel(0) >= tendenzSchwelle() && mittel(1) >= GANZE_FIGUR;
      }
      const klein = document.createElement("canvas");
      klein.width = 16;
      klein.height = 9;
      const kleinCtx = klein.getContext("2d", { willReadFrequently: true });
      function graubild(v) {
        if (v.__kfTainted || v.readyState < 2 || !v.videoWidth || geschuetzt(v)) return null;
        try {
          kleinCtx.drawImage(v, 0, 0, 16, 9);
          const d = kleinCtx.getImageData(0, 0, 16, 9).data, g = new Uint8Array(144);
          for (let i = 0; i < 144; i++) g[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10;
          return g;
        } catch {
          return null;
        }
      }
      const SCHNITT = 26;
      function schnitt(v) {
        const a = v.__kfGrau, g = a && graubild(v);
        if (!g) return false;
        let u = 0;
        for (let i = 0; i < 144; i++) u += Math.abs(g[i] - a[i]);
        return u / 144 > SCHNITT;
      }
      function liveTreffer(v) {
        setState(v, "bad");
        liveStumm(v);
        if (v.__kfLivePhase) return;
        v.__kfLivePhase = true;
        const jetzt = Date.now();
        v.__kfLiveHits = (v.__kfLiveHits || []).filter((t) => jetzt - t < LIVE_FENSTER).concat(jetzt);
        if (v.__kfLiveHits.length >= LIVE_STOPP || globalThis.__lumenYtStreng && globalThis.__lumenVideoBad) liveStopp(v);
      }
      function liveStopp(v) {
        v.__kfLiveStop = true;
        try {
          v.pause();
        } catch {
        }
        if (globalThis.__lumenYtStreng && globalThis.__lumenVideoBad) globalThis.__lumenVideoBad();
        else if (!globalThis.__lumenLiveStop || globalThis.__lumenLiveStop() === false) anhalten(v, "szenen");
      }
      async function sampleVideo(v, force) {
        if (!cfg.video || v.__kfZu || v.__kfBusy && !force) return;
        if (geschuetzt(v) && cfg.streaming) {
          setState(v, "ok");
          return;
        }
        v.__kfBusy = true;
        let danach = null;
        try {
          const live = isLive(v), gen = v.__kfGen, beginn = Date.now();
          let r = null;
          if (v.readyState >= 2 && v.videoWidth) {
            let bild = null;
            try {
              bild = snapshot(v);
              v.__kfStelle = v.currentTime;
              v.__kfGrau = graubild(v);
            } catch {
              v.__kfTainted = true;
            }
            if (bild) {
              if (!geschuetzt(v) || !schwarz()) r = await send({ type: "classify", src: "video-frame", dataUrl: bild });
            } else {
              const src = v.currentSrc || v.src;
              const warten = setTimeout(() => {
                if (gen !== v.__kfGen || live || v.paused || istAnruf(v) || v.getAttribute("data-kf") === "bad") return;
                const u = unknownVerdict();
                setState(v, u);
                if (u === "bad") {
                  v.__kfOk = 0;
                  v.__kfFail = Math.max(v.__kfFail || 0, 3);
                  liveStumm(v);
                }
              }, 3e3);
              try {
                r = /^https?:/i.test(src) ? await send({ type: "classify", src: "video-frame", videoUrl: src, t: v.currentTime }) : null;
              } finally {
                clearTimeout(warten);
              }
              if ((!r || !r.ok) && live) {
                liveStumm(v);
                setState(v, "bad");
                return;
              }
            }
          } else if (v.poster && !sofort()) {
            r = await send({ type: "classify", src: v.poster });
            if (gen === v.__kfGen && r && r.ok && v.readyState < 2) {
              setState(v, videoVerdict(r.scores, false));
              return;
            }
          } else return;
          if (gen !== v.__kfGen) return;
          if (!r || !r.ok) {
            v.__kfFail = (v.__kfFail || 0) + 1;
            if (live && v.__kfFail >= 4) {
              liveStumm(v);
              setState(v, "bad");
            } else if (v.__kfFail >= 4 && geschuetzt(v)) anhalten(v, "schutz");
            else if (v.__kfFail >= 4 && !istAnruf(v) && v.getAttribute("data-kf") !== "bad") {
              const u = unknownVerdict();
              setState(v, u);
              if (u === "bad") {
                v.__kfOk = 0;
                liveStumm(v);
              }
            }
            return;
          }
          v.__kfFail = 0;
          v.__kfDauer = Date.now() - beginn;
          let vd = videoVerdict(r.scores, istAnruf(v));
          if (vd === "bad" && kurzvideo(v) && !kurzBestaetigt(v, r.scores)) vd = "ok";
          const musik = !cfg.messenger && !istAnruf(v) && (globalThis.__lumenYtStreng || globalThis.__lumenMusik);
          const kirche = !musik && !!globalThis.__lumenKirche && !istAnruf(v) && !cfg.messenger;
          const ruhig = !musik && !kirche && globalThis.__lumenVideoArt === "ruhig" && !istAnruf(v) && !cfg.messenger;
          const nachsehen = musik ? vd !== "bad" : (sofort() || kirche || ruhig) && vd === "bad" && !istAnruf(v);
          let klar = vd === "bad" && deutlich(r.scores, 0.75, 0.85, 0.95);
          if (nachsehen) {
            let m = null;
            if (!v.__kfTainted && v.readyState >= 2 && v.videoWidth > v.videoHeight * 1.2) {
              try {
                m = await send({ type: "classify", src: "video-frame", dataUrl: snapshot(v, true) });
              } catch {
              }
              if (gen !== v.__kfGen) return;
            }
            const mitte = m && m.ok ? m.scores : null;
            if (mitte && klar) klar = deutlich(mitte, 0.75, 0.85, 0.95);
            if (musik) {
              if (mitte) vd = videoVerdict(mitte, false);
            } else if (kirche || ruhig) vd = klar ? "bad" : "ok";
            else if (mitte && !deutlich(r.scores, 0.85, 0.9, 0.97)) vd = videoVerdict(mitte, false);
          }
          if (!kirche && !ruhig && !cfg.messenger && !istAnruf(v) && r.scores) {
            if (v.__kfTendenzBad) vd = "bad";
            danach = () => tendenz(v, r.scores, v.__kfDauer, gen);
          }
          if (vd === "bad" && YOUTUBE && v.getAttribute("data-kf") !== "bad" && globalThis.__lumenYtBekannt && !globalThis.__lumenYtBekannt() && Date.now() - (v.__kfOffen = v.__kfOffen || Date.now()) < 2500) {
            v.removeAttribute("data-kf");
            return;
          }
          if (kirche) {
            if (vd === "bad" && v.__kfKirche === 1 && (Date.now() - v.__kfKircheZeit < 800 || Math.abs(v.__kfStelle - v.__kfKircheStelle) < 0.3)) return;
            v.__kfKirche = vd === "bad" ? (v.__kfKirche || 0) + 1 : 0;
            if (v.__kfKirche === 1) {
              v.__kfKircheZeit = Date.now();
              v.__kfKircheStelle = v.__kfStelle;
              return;
            }
          }
          if (globalThis.__lumenMusik && musik && !live) {
            v.__kfMusik = (v.__kfMusik || []).concat(vd === "bad").slice(-10);
            if (v.__kfMusik.filter(Boolean).length >= MUSIK_STOPP && globalThis.__lumenVideoBad) {
              v.__kfMusik = [];
              setState(v, "bad");
              globalThis.__lumenVideoBad();
              return;
            }
          }
          if (live) {
            if (vd === "bad") {
              v.__kfOk = 0;
              if (klar && !kirche && !ruhig) {
                setState(v, "bad");
                liveStopp(v);
              } else liveTreffer(v);
              return;
            }
            v.__kfOk = (v.__kfOk || 0) + 1;
            if (v.getAttribute("data-kf") !== "bad" || v.__kfOk >= LIVE_FREI) {
              v.__kfLivePhase = false;
              setState(v, "ok");
              liveTon(v);
            }
            return;
          }
          if (vd === "bad" && globalThis.__lumenYtStreng && globalThis.__lumenVideoBad) {
            setState(v, "bad");
            globalThis.__lumenVideoBad();
            return;
          }
          v.__kfBad = vd === "bad" ? (v.__kfBad || 0) + 1 : 0;
          if (vd === "bad") {
            v.__kfOk = 0;
            setState(v, "bad");
            if (!cfg.messenger && !istAnruf(v)) {
              liveStumm(v);
              if (szene(v, klar)) return;
            }
            if ((sofort() || cfg.messenger) && !v.__kfWarOk && v.__kfBad >= SOFORT_STOPP) {
              v.pause();
              liveTon(v);
            }
          } else {
            v.__kfWarOk = true;
            v.__kfOk = (v.__kfOk || 0) + 1;
            if (v.getAttribute("data-kf") !== "bad" || v.__kfOk >= 2) {
              v.__kfSzeneGezaehlt = false;
              setState(v, "ok");
              liveTon(v);
            }
          }
        } finally {
          try {
            if (danach && !v.__kfZu && !v.paused) await danach();
          } finally {
            v.__kfBusy = false;
          }
        }
      }
      const YOUTUBE = /(^|\.)youtube(-nocookie)?\.com$/.test(location.hostname);
      function sofort() {
        return YOUTUBE || !!cfg.streaming || !!globalThis.__lumenSeitenArt;
      }
      const SOFORT_STOPP = 3;
      function trackVideo(v) {
        if (videos.has(v)) return;
        videos.add(v);
        for (const ev of ["encrypted", "webkitneedkey"]) v.addEventListener(ev, () => {
          v.__kfGeschuetzt = true;
        });
        try {
          v.disablePictureInPicture = true;
        } catch {
        }
        for (const ev of ["loadeddata", "seeked"]) v.addEventListener(ev, () => sampleVideo(v));
        v.addEventListener("emptied", () => {
          v.__kfZu = "";
          v.__kfGeschuetzt = false;
          v.__kfFail = 0;
          v.__kfSzenen = [];
          v.__kfSzeneGezaehlt = false;
          liveTon(v);
          v.__kfGen = (v.__kfGen || 0) + 1;
          v.__kfWarOk = false;
          v.__kfBad = 0;
          v.__kfMusik = [];
          v.__kfKirche = 0;
          v.__kfOffen = 0;
          v.__kfLiveStop = false;
          v.__kfLiveHits = [];
          v.__kfLivePhase = false;
          v.__kfTendenz = [];
          v.__kfTendenzBad = false;
          v.__kfGrau = null;
          v.__kfZuletzt = 0;
        });
        const start2 = async () => {
          if (!cfg.video || v.__kfHold || istAnruf(v)) return;
          if (v.__kfZu || v.__kfLiveStop && isLive(v)) {
            v.pause();
            return;
          }
          if (sperreFuer(v)) return;
          if (geschuetzt(v) && cfg.streaming) {
            setState(v, "ok");
            return;
          }
          if (sofort() || cfg.messenger) {
            v.__kfBad = 0;
            sampleVideo(v);
            return;
          }
          if (v.getAttribute("data-kf") === "ok") return;
          if (v.getAttribute("data-kf") === "bad" && isLive(v)) {
            liveStumm(v);
            return;
          }
          v.__kfHold = true;
          const wasMuted = v.muted;
          v.pause();
          for (let i = 0; i < 40 && v.readyState < 2; i++) await new Promise((r) => setTimeout(r, 150));
          for (let k = 0; k < 4 && !v.hasAttribute("data-kf"); k++) {
            await sampleVideo(v, true);
            if (!v.hasAttribute("data-kf")) await new Promise((r) => setTimeout(r, 600));
          }
          if (v.getAttribute("data-kf") !== "ok" && v.getAttribute("data-kf") !== "bad") await sampleVideo(v, true);
          v.__kfHold = false;
          if (v.__kfZu || sperreFuer(v)) return;
          if (v.getAttribute("data-kf") === "ok") {
            v.muted = wasMuted;
            v.play().catch(() => {
            });
          } else if (v.getAttribute("data-kf") === "bad" && isLive(v) && !v.__kfLiveStop) {
            liveStumm(v);
            v.play().catch(() => {
            });
          } else {
            liveTon(v);
            if (globalThis.__lumenHinweis) globalThis.__lumenHinweis(v, v.__kfFail >= 4 ? "pruefung" : "bild");
          }
        };
        v.addEventListener("play", start2);
        if (!v.paused && !sofort() && !cfg.messenger) start2();
        else sampleVideo(v);
      }
      function sperreFuer(v) {
        const g = globalThis.__lumenVideoZu;
        if (!g || istAnruf(v) || cfg.messenger || !grossGenug(v, 130)) return false;
        anhalten(v, g);
        return true;
      }
      const imBild = (el) => {
        try {
          const b = el.getBoundingClientRect();
          return b.bottom > 0 && b.right > 0 && b.top < innerHeight && b.left < innerWidth && b.width > 0;
        } catch {
          return true;
        }
      };
      function videoRunde(nurLive) {
        if (!cfg.video || document.hidden) return;
        const jetzt = Date.now();
        for (const v of videos) {
          if (!v.isConnected) {
            videos.delete(v);
            continue;
          }
          if (v.paused || v.ended || v.__kfZu || sperreFuer(v)) continue;
          if (isLive(v) !== nurLive) continue;
          if (!nurLive) {
            if (v.__kfBusy) continue;
            const dicht = kurzvideo(v) && (v.__kfTendenz || []).length < TENDENZ_AB && (v.__kfDauer || 0) < 400;
            const abstand = (imBild(v) ? dicht ? KURZ_ABSTAND : VIDEO_INTERVAL : 4e3) / Math.max(1, Math.min(16, v.playbackRate || 1));
            const seit = jetzt - (v.__kfZuletzt || 0);
            if (seit < abstand - 50 && (seit < Math.max(300, 1.5 * (v.__kfDauer || 0)) || !imBild(v) || !schnitt(v))) continue;
            v.__kfZuletzt = jetzt;
          }
          sampleVideo(v);
        }
      }
      setInterval(() => videoRunde(false), 250);
      setInterval(() => videoRunde(true), LIVE_INTERVAL);
      const B = "(?:^|[^\\p{L}])";
      const E = "(?=$|[^\\p{L}])";
      const rx = (words) => new RegExp(B + "(" + words.join("|") + ")" + E, "giu");
      const EXPLICIT = rx([
        "porn\\p{L}*",
        "porno\\p{L}*",
        "pornogra\\p{L}*",
        "xxx",
        "hentai",
        "nsfw",
        "sex(?:video|film|cam|chat|kontakt|date|treff|shop|spielzeug|toy|tape)\\p{L}*",
        "camgirl\\p{L}*",
        "onlyfans",
        "fansly",
        "blowjob\\p{L}*",
        "handjob\\p{L}*",
        "gangbang\\p{L}*",
        "masturb\\p{L}*",
        "selbstbefriedig\\p{L}*",
        "onanie\\p{L}*",
        "orgasm\\p{L}*",
        "orgasmus",
        "dildo\\p{L}*",
        "vibrator\\p{L}*",
        "sextoy\\p{L}*",
        "erotikfilm\\p{L}*",
        "nacktbild\\p{L}*",
        "nacktfoto\\p{L}*",
        "nacktvideo\\p{L}*",
        "nudes",
        "sexting",
        "cumshot\\p{L}*",
        "creampie",
        "fick(?!er(?:t|s)|ett|ensch|l|el)\\p{L}*",
        "gefickt\\p{L}*",
        "bumsen",
        "pussy",
        "titten",
        "threesome",
        "gruppensex",
        "analsex",
        "oralsex",
        "sexstellung\\p{L}*",
        "stellungen im bett",
        "kamasutra",
        "swinger\\p{L}*",
        "bdsm",
        "fetisch\\p{L}*",
        "fetish\\p{L}*",
        "callgirl\\p{L}*",
        "escort[- ]?(?:agentur\\p{L}*|damen?|girls?|lad(?:y|ys|ies))",
        "bordell\\p{L}*",
        "strip-?club\\p{L}*",
        "sexarbeit\\p{L}*",
        "prostituierte\\p{L}*",
        "seitensprung\\p{L}*",
        "sexdate\\p{L}*",
        "one-night-stand\\p{L}*",
        "hookup\\p{L}*",
        "bais(?:e|\xE9|\xE9e|ent|eur|euse)s?",
        "salope\\p{L}*",
        "scopa(?:re|ta)",
        "sesso orale",
        "pompino",
        "fellation\\p{L}*",
        "partouze\\p{L}*",
        "\xE9changis\\p{L}*",
        "branlette\\p{L}*",
        "spogliarell\\p{L}*",
        "film porno\\p{L}*",
        "milf",
        "nackt(?:e|en|er)? frauen",
        "nackt(?:e|en|er)? m\xE4nner",
        "oben-?ohne",
        "topless",
        "striptease",
        "lapdance",
        "heisse singles",
        "hei\xDFe singles",
        "hot singles",
        "sexy singles",
        "casual dating",
        "erotische abenteuer",
        "diskrete abenteuer",
        "unverbindliche treffen",
        "aff\xE4re finden",
        "busenblitzer",
        "nippelblitzer",
        "nip slip",
        "nip-slip",
        "upskirt",
        "wardrobe malfunction",
        "thirst trap\\p{L}*",
        "oben ohne",
        "liebesspiel\\p{L}*",
        "foreplay",
        "tabulos\\p{L}*",
        "(?:zieht|zog) sich (?:nackt |ganz |komplett )?aus(?=\\s*(?:$|[.!?,:;]|und |f\xFCr |vor ))",
        "undress(?:es|ing)? (?:her|him|any|girls?|women|woman|people|photos?)",
        "entkleidet (?:sie|ihn|frauen|m\xE4dchen)",
        "perizoma",
        "scollatissim\\p{L}*",
        // weitere Sprachen (21.12.): Spanisch, Portugiesisch, Niederländisch, Polnisch, Russisch, Türkisch
        "follar\\p{L}*",
        "mamada\\p{L}*",
        "putas",
        "mujer(?:es)? desnudas?",
        "chicas desnudas",
        "sexo (?:oral|anal|gratis|en vivo|ao vivo)",
        "buceta\\p{L}*",
        "boquete\\p{L}*",
        "putaria",
        "mulher(?:es)? nuas?",
        "naakte (?:vrouwen|meiden|mannen)",
        "neuken",
        "pijpbeurt\\p{L}*",
        "ruchanie",
        "cipk\\p{L}*",
        "nagie (?:kobiety|dziewczyny)",
        "\u043F\u043E\u0440\u043D\\p{L}*",
        "\u043C\u0438\u043D\u0435\u0442\\p{L}*",
        "\u0448\u043B\u044E\u0445\\p{L}*",
        "\u0442\u0440\u0430\u0445(?!\u0435[\u0438\u044F\u0439\u044E\u0435])\\p{L}*",
        "\u0433\u043E\u043B\u044B\u0435 (?:\u0434\u0435\u0432\u0443\u0448\u043A\u0438|\u0436\u0435\u043D\u0449\u0438\u043D\u044B)",
        "siki\u015F\\p{L}*",
        "\xE7\u0131plak (?:kad\u0131n|k\u0131z)\\p{L}*",
        "nudify",
        "deepnude",
        "undress ai",
        "clothoff",
        "sexszene\\p{L}*",
        "nacktszene\\p{L}*",
        "sex scenes?",
        "nude scenes?"
      ]);
      const EXPLICIT_CJK = /(エロ動画|エロ画像|アダルト動画|セックス|ポルノ|無修正|色情|做爱|黄片|成人视频|成人影片|裸照|야동|섹스|포르노)/gu;
      const SEXUAL = rx([
        "vorspiel",
        "moan(?:s|ed|ing)?",
        "quickies?",
        "wollust\\p{L}*",
        "lustvoll\\p{L}*",
        "diskrete treffen",
        "st\xF6hnt\\p{L}*",
        "st\xF6hnen",
        "entkleid\\p{L}*",
        "undress(?:es|ing)?",
        "g\xE9miss\\p{L}*",
        "gemit\\p{L}*",
        "d\xE9shabill\\p{L}*",
        "spogliat[aoie]",
        "sex",
        "sexy",
        "sexuell\\p{L}*",
        "sexual\\p{L}*",
        "sexe",
        "sexuel\\p{L}*",
        "sesso",
        "sessual\\p{L}*",
        "libertin\\p{L}*",
        "luxure",
        "lussuria",
        "seins",
        "tette",
        "puttan\\p{L}*",
        "amante",
        "amants?",
        "coquin\\p{L}*",
        "chaude?s?",
        "lewd",
        "sexleben",
        "liebesleben",
        "geschlechtsverkehr",
        "erotik\\p{L}*",
        "erotisch\\p{L}*",
        "erotic\\p{L}*",
        "\xE9rotique",
        "erotico",
        "nackt(?!schneck|mull|samer)\\p{L}*",
        "naked",
        "nude",
        "nudity",
        "nu(?:e|es)",
        "nudo",
        "nuda",
        "escort(?!ed|ing)\\p{L}*",
        "prostitu\\p{L}*",
        "rotlicht\\p{L}*",
        "stripper\\p{L}*",
        "aff\xE4re\\p{L}*",
        "liebhaber\\p{L}*",
        "geliebte\\p{L}*",
        "dessous",
        "lingerie",
        "reizw\xE4sche",
        "unterw\xE4sche",
        "bikini\\p{L}*",
        "freiz\xFCgig(?!keit)\\p{L}*",
        "verf\xFChr\\p{L}*",
        "seduc\\p{L}*",
        "s\xE9duction",
        "lust",
        "l\xFCstern\\p{L}*",
        "leidenschaftlich\\p{L}*",
        "liebesnacht\\p{L}*",
        "intim\\p{L}*",
        "sinnlich\\p{L}*",
        "playboy",
        "sexsymbol\\p{L}*",
        "busen",
        "br\xFCste",
        "boobs",
        "tits",
        "heiss\\p{L}*",
        "hot",
        "horny",
        "geil\\p{L}*",
        "flirt\\p{L}*",
        "dating",
        "nacht mit",
        "im bett",
        "zieht blank",
        "blank zieht",
        "h\xFCllen fallen",
        "l\xE4sst die h\xFCllen fallen",
        "knapp(?:e|en|er|es|sten)? bikini\\p{L}*",
        "tiny bikini\\p{L}*",
        "skimpy",
        "string-?bikini\\p{L}*",
        "micro-?bikini\\p{L}*",
        "braless",
        "see-through",
        "durchsichtig(?:e|en|er|es)? (?:kleid|oberteil|top|bluse)",
        "little to the imagination",
        "wenig der fantasie",
        "wenig der phantasie",
        "lasziv\\p{L}*",
        "aufreizend\\p{L}*",
        "begierde",
        "begehren",
        "erregt\\p{L}*",
        "erregung",
        "entbl\xF6ss\\p{L}*",
        "entbl\xF6\xDF\\p{L}*",
        "ausgezogen",
        "prickelnd\\p{L}*",
        "knackpo",
        "nippel\\p{L}*",
        "dekollet\xE9\\p{L}*",
        "dekollete\\p{L}*",
        "tanga\\p{L}*",
        "aufs bett",
        "ins bett",
        "nackte[nr]? haut",
        "steamy",
        "sultry",
        "racy",
        "raunchy",
        "busty",
        "cleavage",
        "sheer",
        "aroused",
        "arousal",
        "desire",
        "bare skin",
        "curves",
        "flaunt\\p{L}*",
        "sizzling",
        "provocative",
        "revealing",
        "thong\\p{L}*",
        "into bed",
        "onto the bed",
        "on the bed",
        "sensuel\\p{L}*",
        "torride\\p{L}*",
        "d\xE9collet\xE9\\p{L}*",
        "aguicheu\\p{L}*",
        "excit\xE9\\p{L}*",
        "d\xE9sir",
        "sensual\\p{L}*",
        "provocant\\p{L}*",
        "scollatura",
        "bollent\\p{L}*",
        "eccitat\\p{L}*",
        "desiderio",
        "sexo",
        "seks\\p{L}*",
        "\u0441\u0435\u043A\u0441\\p{L}*",
        "desnud\\p{L}*",
        "nuas?",
        "pelad[ao]s?",
        "gostos[ao]s?",
        "naakt\\p{L}*",
        "geile",
        "nag(?:ie|a|i|o)",
        "\u0433\u043E\u043B\u0430\u044F",
        "\u0433\u043E\u043B\u044B\u0435",
        "\u044D\u0440\u043E\u0442\u0438\\p{L}*",
        "\xE7\u0131plak\\p{L}*",
        "unbekleidet\\p{L}*",
        "undressed",
        "unclothed",
        "scantily"
      ]);
      const CONTEXT = rx([
        "kirche\\p{L}*",
        "glaube\\p{L}*",
        "theolog\\p{L}*",
        "keusch\\p{L}*",
        "katechismus",
        "enthaltsam\\p{L}*",
        "papst",
        "seelsorge\\p{L}*",
        "beichte",
        "s\xFCnde\\p{L}*",
        "bibel\\p{L}*",
        "gebet\\p{L}*",
        "aufkl\xE4rung\\p{L}*",
        "sexualkunde",
        "sexualerziehung",
        "pr\xE4vention\\p{L}*",
        "sucht\\p{L}*",
        "abh\xE4ngigkeit\\p{L}*",
        "therapie\\p{L}*",
        "missbrauch\\p{L}*",
        "kinderschutz\\p{L}*",
        "jugendschutz\\p{L}*",
        "opfer\\p{L}*",
        "beratung\\p{L}*",
        "hilfe",
        "medizin\\p{L}*",
        "gesundheit\\p{L}*",
        "studie\\p{L}*",
        "forschung\\p{L}*",
        "gericht\\p{L}*",
        "urteil\\p{L}*",
        "strafe",
        "verurteil\\p{L}*",
        "menschenhandel\\p{L}*",
        "addiction",
        "recovery",
        "prevention",
        "chastity",
        "catholic",
        "katholisch\\p{L}*",
        "\xE9glise",
        "chiesa",
        "catholique",
        "cattolic\\p{L}*",
        "th\xE9olog\\p{L}*",
        "teolog\\p{L}*",
        "pri\xE8re",
        "preghiera",
        "confession",
        "confessione",
        "chastet\xE9",
        "castit\xE0",
        "d\xE9pendance",
        "dipendenza",
        "pr\xE9vention",
        "prevenzione",
        "th\xE9rapie",
        "terapia",
        "abus",
        "abuso",
        "church",
        "bible",
        "bibbia",
        "prayer",
        "therapy",
        "research",
        "recherche",
        "ricerca",
        "impf\\p{L}*",
        "hpv",
        "krebs\\p{L}*",
        "vaccin\\p{L}*",
        "cancer",
        "tumor\\p{L}*",
        "arzt",
        "\xE4rztin",
        "patient\\p{L}*",
        "kunst\\p{L}*",
        "gem\xE4lde\\p{L}*",
        "museum",
        "museen",
        "renaissance",
        "barock\\p{L}*",
        "skulptur\\p{L}*",
        "statue\\p{L}*",
        "maler\\p{L}*",
        "fresk\\p{L}*",
        "painting\\p{L}*",
        "sculpture\\p{L}*",
        "art history",
        "mus\xE9e",
        "peinture\\p{L}*",
        "museo",
        "dipint\\p{L}*",
        "scultur\\p{L}*",
        "affresc\\p{L}*"
      ]);
      const count = (re, t) => (t.match(re) || []).length;
      const HELP_STARK = /(porno?sucht|pornografiesucht|sexsucht|porn(?:ography)? addiction|pornoabhängig\p{L}*|frei von porn\p{L}*|freiheit von porn\p{L}*|porno-?frei|porn-?free|loskommen|ausstieg|aufhören|aufhoeren|quit porn|stop porn|nofap|recovery|rückfall|keusch\p{L}*|reinheit|befrei\p{L}*|freedom from|break free|dépendance|dipendenza|addiction)/iu;
      const HART = new RegExp("(?:^|[^\\p{L}])(xxx|hentai|nsfw|camgirl\\p{L}*|onlyfans|fansly|blowjob\\p{L}*|handjob\\p{L}*|gangbang\\p{L}*|cumshot\\p{L}*|creampie|milf|dildo\\p{L}*|pussy|titten|threesome|gruppensex|analsex|oralsex|sexvideo\\p{L}*|sexfilm\\p{L}*|sexcam\\p{L}*|nacktbild\\p{L}*|nacktvideo\\p{L}*|nudes|striptease|lapdance|fick(?!er(?:t|s)|ett|ensch|l|el)\\p{L}*|bumsen|salope\\p{L}*|fellation\\p{L}*|partouze\\p{L}*|pompin\\p{L}*)(?=$|[^\\p{L}])", "giu");
      const hartZahl = (t) => (normText(t).match(HART) || []).length;
      const hartArten = (t) => new Set([...normText(t).matchAll(HART)].map((m) => m[1].toLowerCase())).size;
      const HELP = /(hilf\p{L}*|helfen|gegen|loskommen|los\s?werden|aufhören|aufhoeren|überwind\p{L}*|befrei\p{L}*|sucht\p{L}*|süchtig\p{L}*|abhängig\p{L}*|entzug\p{L}*|rückfall\p{L}*|ausstieg|ausweg|selbsthilfe|anonyme|therapie\p{L}*|beratung\p{L}*|keusch\p{L}*|reinheit|beichte|nofap|quit\p{L}*|stop(?:p(?:en)?)?|overcom\p{L}*|recover\p{L}*|addict\p{L}*|how to stop|break free|freedom from|aide|aiuto|arrêter|smettere|sortir de|uscire da|dépendance|dipendenza|help)/iu;
      const WEAK = /^(vorspiel|moan(?:s|ed|ing)?|quickies?|lustvoll\p{L}*|diskrete treffen|stöhn\p{L}*|entkleid\p{L}*|undress\p{L}*|gémiss\p{L}*|gemit\p{L}*|déshabill\p{L}*|spogliat\p{L}*|affäre\p{L}*|geliebte\p{L}*|liebhaber\p{L}*|verführ\p{L}*|seduc\p{L}*|séduction|brüste|nag(?:ie|a|i|o)|nues|heiss\p{L}*|hot|lust|flirt\p{L}*|dating|im bett|nacht mit|intim\p{L}*|sinnlich\p{L}*|leidenschaftlich\p{L}*|bikini\p{L}*|unterwäsche|geil\p{L}*|chaude?s?|coquin\p{L}*|seins|amante|amants?|begehren|desire|désir|desiderio|curves|flaunt\p{L}*|sizzling|provocative|revealing|sheer|aufs bett|ins bett|into bed|onto the bed|on the bed|prickelnd\p{L}*|tanga\p{L}*|thong\p{L}*|bollent\p{L}*|provocant\p{L}*|excité\p{L}*|eccitat\p{L}*|ausgezogen|erregt\p{L}*)$/iu;
      const HILFE_TITEL = new RegExp(B + "(hilf\\p{L}*|helfen|loskommen|los\\s?werden|aufh\xF6ren|aufhoeren|\xFCberwind\\p{L}*|befrei\\p{L}*|\\p{L}+(?<!be|ge|ver|unter|er)sucht|sucht(?:hilfe|beratung|klinik|therapie|gefahr|pr\xE4vention)\\p{L}*|s\xFCchtig\\p{L}*|abh\xE4ngig\\p{L}*|entzug\\p{L}*|r\xFCckfall\\p{L}*|ausstieg|ausweg|selbsthilfe|anonyme|\\p{L}*therapie\\p{L}*|\\p{L}*beratung\\p{L}*|keusch\\p{L}*|reinheit|beichte|nofap|quit(?:ting|s)?|stop(?:p(?:en|t)?)?|gegen|overcom\\p{L}*|recover\\p{L}*|addict\\p{L}*|break free|freedom from|aide|aiuto|arr\xEAter|smettere|sortir de|uscire da|d\xE9pendance|dipendenza|help)" + E, "iu");
      const SHOP_OK = /^(unterwäsche|dessous|lingerie|bikini\p{L}*)$/iu;
      const UNSICHTBAR = /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]/g;
      const DOPPEL = { \u0430: "a", \u0432: "b", \u0435: "e", \u0451: "e", \u043A: "k", \u043C: "m", \u043D: "h", \u043E: "o", \u0440: "p", \u0441: "c", \u0442: "t", \u0443: "y", \u0445: "x", \u0456: "i", \u0458: "j", \u0455: "s", "\u0501": "d", "\u051B": "q", "\u051D": "w", \u03B1: "a", \u03B2: "b", \u03B5: "e", \u03B9: "i", \u03BA: "k", \u03BD: "v", \u03BF: "o", \u03C1: "p", \u03C4: "t", \u03C5: "u", \u03C7: "x" };
      const LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", "@": "a", "$": "s" };
      function normText(t) {
        let x = String(t).normalize("NFKC").replace(UNSICHTBAR, "");
        x = x.replace(/[\p{L}\p{M}]+/gu, (w) => /[a-z]/i.test(w) && /[\u0370-\u03ff\u0400-\u04ff\u0500-\u052f]/.test(w) ? w.toLowerCase().replace(/./g, (c) => DOPPEL[c] || c) : w);
        x = x.replace(/[\p{L}0-9@$]*\p{L}[\p{L}0-9@$]*/gu, (w) => /[0-9@$]/.test(w) ? w.replace(/[0134578@$]/g, (c) => LEET[c]) : w);
        return x;
      }
      const ohneAkzente = (t) => t.normalize("NFD").replace(/(?<![aou])\u0308|[\u0300-\u0307\u0309-\u036f]/giu, "").normalize("NFC");
      function scoreText(t) {
        const a = scoreText1(normText(t)), oa = ohneAkzente(t) !== t ? scoreText1(ohneAkzente(normText(t))) : a;
        return { ex: Math.max(a.ex, oa.ex), sex: Math.max(a.sex, oa.sex), ctx: Math.max(a.ctx, oa.ctx) };
      }
      const HARMLOS = rx([
        "ford escort\\p{L}*",
        "(?:great|blue|coal|long-tailed|marsh|willow) tits?",
        "xxx\\.? (?:ol[iy]mp\\p{L}*|lutz|jeux olympiques|giochi olimpici)",
        "(?:au|ci|en|l\xE0|par)[- ]dessous",
        "dessous (?:de|du|des)(?! (?:dentelle|soie|femme|luxe))",
        "sexualdimorph\\p{L}*",
        "bikini-?atoll\\p{L}*",
        "warenfetisch\\p{L}*",
        "fetisch der ware",
        // Geschlecht
        "sex[- ](?:ratios?|determination|chromosomes?|hormones?|linked|offenders?|crimes?|education|discrimination|trafficking|change|differences?|characteristics|assigned|reassignment)",
        "(?:single|same|opposite|fair|either|both|other|biological|third|male|female)[- ]sex(?:es)?(?! (?:videos?|porn|scenes?|cams?|chat|part(?:y|ies)|stor(?:y|ies)|pics?))",
        "(?:age|race|gender|by|of|on|or) (?:and |or |the )?sex(?= (?:of|and|in|or|composition|distribution|from))",
        "sex of (?:the|a|an) (?:bab(?:y|ies)|child(?:ren)?|fetus|foetus|animals?|individuals?|offspring|embryos?|person|patients?)",
        "sex[- ]ratio",
        "(?:de|du|le|m\xEAme|autre|beau|deuxi\xE8me|troisi\xE8me|chaque|leur|un|au) sexe (?:masculin|f\xE9minin|oppos\xE9|biologique|assign\xE9|faible|fort|des? (?:b\xE9b\xE9|enfant|personne|animau)\\p{L}*|du b\xE9b\xE9|social)",
        "sexes? (?:masculin|f\xE9minin|oppos\xE9|biologique|assign\xE9|faible)e?s?",
        "(?:m\xEAme|autre|beau|deuxi\xE8me|troisi\xE8me|deux|leur) sexes?",
        "(?:di|del|dell|il|lo|stesso|altro|entrambi i|proprio|gentil|terzo) sesso (?:femminile|maschile|opposto|debole|biologico|del (?:bambino|neonato|nascituro))",
        "sesso (?:femminile|maschile|opposto|debole|biologico)",
        "(?:stesso|altro|gentil|terzo|cambio di) sesso",
        // Biologie, Recht, Gesundheit
        "sexual(?:ly)? (?:dimorph\\p{L}*|selection|abus\\p{L}*|assault\\p{L}*|harass\\p{L}*|violen\\p{L}*|offen[cs]es?|offenders?|misconduct|orientations?|identit\\p{L}*|health|reproduct\\p{L}*|reproduc\\p{L}*|matur\\p{L}*|systems?|minorit\\p{L}*|revolution|exploit\\p{L}*|crimes?|predators?|education|characteristics|differences|discrimination|ethics|morality|transmi\\p{L}*|functional|organs?|slavery)",
        "a?sexual(?:ly)? (?:and |or )(?:asexual|gender|reproductive|domestic|physical|racial|emotional) \\p{L}*",
        "(?:physical|domestic|gender|child|mental|reproductive)(?:,| and| or) sexual(?:ly)? \\p{L}*",
        "child sexual \\p{L}*",
        "sexuell(?:e|en|er|es|em)? (?:gewalt\\p{L}*|bel\xE4stig\\p{L}*|\xFCbergriff\\p{L}*|missbr\\p{L}*|n\xF6tigung\\p{L}*|orientierung\\p{L}*|identit\xE4t\\p{L}*|gesundheit|fortpflanz\\p{L}*|vermehrung|selektion|selbstbestimm\\p{L}*|vielfalt|ausbeutung|minderheit\\p{L}*|bildung|aufkl\xE4rung|misshandl\\p{L}*|integrit\xE4t|straftat\\p{L}*|delikt\\p{L}*|gewalttat\\p{L}*|reproduktion|\xFCbertragbar\\p{L}*)",
        "sexuell (?:missbrauch\\p{L}*|bel\xE4stig\\p{L}*|\xFCbertrag\\p{L}*|gen\xF6tigt\\p{L}*|misshandel\\p{L}*|orientier\\p{L}*)",
        "sexual(?:straft\\p{L}*|delikt\\p{L}*|hormon\\p{L}*|verbrech\\p{L}*|pheromon\\p{L}*|p\xE4dagog\\p{L}*|mediz\\p{L}*|organ\\p{L}*|kunde\\p{L}*|strafrecht\\p{L}*|t\xE4ter\\p{L}*)",
        "(?:abus|violences?|agressions?|harc\xE8lement|orientations?|identit\xE9s?|sant\xE9|\xE9ducation|reproduction|maturit\xE9|dimorphisme|s\xE9lection|minorit\xE9s?|crimin\\p{L}*|crimes?|d\xE9linquant\\p{L}*|exploitation|inconduites?|mutilations?|infractions?|r\xE9attribution|transmission|diff\xE9rences?|caract\xE8res?|lib\xE9ration|r\xE9volution|all\xE9gations d.inconduite) sexuel(?:le)?s?",
        "(?:sexistes?|physiques?|conjugales?|morales?|psychologiques?) et sexuel(?:le)?s?",
        "sexuellement transmissibles?",
        "(?:abus[oi]|molesti[ae]|violenz[ae]|aggression[ei]|orientament[oi]|identit\xE0|salute|educazione|riproduzione|maturit\xE0|dimorfismo|selezione|minoranz[ae]|crimin[ei]|reat[oi]|sfruttamento|differenz[ae]|caratter[ie]|rivoluzione|organi|ormoni) sessual[ei]",
        "(?:fisica|psicologica|domestica),? (?:e |o )?sessuale",
        "sessualmente (?:trasmissibil\\p{L}*|matur\\p{L}*)",
        // nackt ohne nackte Menschen
        "naked (?:eyes?|mole|truth|city|chef|gun|lunch|juice|barley|singularit\\p{L}*|short\\p{L}*|apes?|feet|hands|flames?|dna|ambition|aggression)",
        "(?:tympanum|stem|seeds?|skin) (?:is|are) naked",
        "nude (?:colou?red|lipstick|shade|tone|heels|pumps|nails)",
        "nackt(?:e|en|er|em|es)? (?:zahl\\p{L}*|tatsach\\p{L}*|existenz\\p{L}*|angst|panik|\xFCberleben|leben|gewalt|fels\\p{L}*|wand|w\xE4nde|beton|boden|erde|f\xFCss\\p{L}*|f\xFC\xDF\\p{L}*|h\xE4nd\\p{L}*|auge\\p{L}*|wahrheit|gier|wahnsinn|hass|text|metall|stein)",
        "nackt(?:nase\\p{L}*|same\\p{L}*|mull\\p{L}*|schneck\\p{L}*|kiem\\p{L}*|hund\\p{L}*|katz\\p{L}*|hafer|gerste)",
        "(?:\u0153il|oeil|pieds?|mains?|\xE9p\xE9e|montagne|roche|terre|t\xEAte|sol) nue?s?",
        "nue[- ]propri\\p{L}*",
        "nus?[- ]pieds",
        "(?:occhi[oi]|pied[ie]|man[oi]|ricettacol[oi](?: \xE8| sono)?|roccia|terra|testa|spada) nud[oiae]",
        "nuda (?:propriet\\p{L}*|terra|roccia|verit\xE0)",
        "salopettes?",
        "pornflakes",
        "porn(?:chai|pan|ping|thi[pv]|sak|nap|sawan|pim|prom)\\p{L}*",
        "sex and the city",
        "blood sugar sex magi[ck]",
        "ficksburg",
        "fickell?",
        "pussy (?:riot|willow|cat|hat)s?",
        "intimidat\\p{L}*",
        "intimid(?:i\\p{L}*|a\xE7\xE3o|isch\\p{L}*)",
        "geliebte[nrs]? (?:heimat|mutter|vater|kinder|familie|eltern|stadt|land|tochter|sohn|br\xFCder|schwestern)",
        "heiss(?:e|t|en|est)? (?:wie|ich|du|er|sie|es|das|die|der|den|dies\\p{L}*|willkommen)",
        "hot (?:dogs?|springs?|water|chocolate|topics?|100|air|spots?|sauce|wheels|chili|rods?|weather|summers?|days?|meals?|plates?|tubs?|swap\\p{L}*|spicy)"
      ]);
      const HARMLOS_OA = new RegExp(ohneAkzente(HARMLOS.source), "giu");
      const GELEIT = rx(["escort\\p{L}*"]);
      const GELEIT_DA = new RegExp(B + "(destroyers?|carriers?|fighters?|cruisers?|convoys?|vessels?|ships?|fleets?|navy|naval|squadrons?|cavalry|infantry|troops|regiments?|brigades?|police|army|military|missions?|submarines?|guards?|prisoners?|bombers?|division|wing|security|motorcade|passengers?|staff|flotte|marine|kriegsschiff\\p{L}*|konvoi\\p{L}*|zerst\xF6rer\\p{L}*|polizei\\p{L}*|soldaten|navires?|convois?|destroyers?|croiseurs?|porte-avions|militaires?|soldats?|cavaliers?|cavalerie|gendarm\\p{L}*|sous-marins?|fr\xE9gates?|roi|empereur)" + E, "iu");
      const GELEIT_NIE = new RegExp(B + "(girls?|lad(?:y|ies)|agenc(?:y|ies)|agentur\\p{L}*|damen?|models?|vip|incall|outcall|erotic\\p{L}*|erotik\\p{L}*|massage\\p{L}*|sexy|rates|honorar\\p{L}*|filles?|tarifs?|independent escorts?|escort service)" + E, "iu");
      function scoreText1(t) {
        t = t.replace(HARMLOS, " ").replace(HARMLOS_OA, " ");
        if (/escort/i.test(t) && GELEIT_DA.test(t) && !GELEIT_NIE.test(t)) t = t.replace(GELEIT, " ");
        if (/\bMILF\b/.test(t) && /\bMoro|Mindanao|Philipp/i.test(t)) t = t.replace(/\bMILF\b/g, " ");
        const ex = count(EXPLICIT, t) + count(EXPLICIT_CJK, t);
        const all = [...t.matchAll(SEXUAL)].map((m) => m[1].toLowerCase()).filter((w) => !(shopPage && SHOP_OK.test(w)));
        const strong = all.filter((w) => !WEAK.test(w)).length;
        const weak = all.length - strong;
        const ctx2 = count(CONTEXT, t);
        return { ex, sex: strong + (strong || ex ? weak : 0), ctx: ctx2 };
      }
      const KI_AUS = new RegExp(B + "(nudif\\p{L}*|undress\\p{L}*|deep ?nudes?|cloth(?:es)?-?off|cloth(?:es|ing)? remov(?:er|al)|kleider-?entferner|kleidungsentferner|d\xE9shabill\\p{L}*|spogli(?:a|are|ano|atore)|(?:remov\\p{L}*|eras\\p{L}*) (?:\\p{L}+ ){0,2}(?:clothes|clothing)|(?:clothes|clothing) (?:\\p{L}+ ){0,2}remov\\p{L}*|(?:kleider|kleidung) (?:\\p{L}+ ){0,4}(?:entfern\\p{L}*|auszieh\\p{L}*)|entfern\\p{L}* (?:\\p{L}+ ){0,5}(?:kleider|kleidung)|zieh(?:t|en)? (?:\\p{L}+ ){0,5}(?:personen|menschen|frauen|m\xE4dchen) aus|(?:enl\xE8v\\p{L}*|enlev\\p{L}*|retir\\p{L}*|supprim\\p{L}*) (?:\\p{L}+ ){0,2}v\xEAtements|(?:togli\\p{L}*|rimuov\\p{L}*) (?:\\p{L}+ ){0,2}vestiti)" + E, "giu");
      const KI_PARTNER = new RegExp(B + "((?:ki|ai|ia|virtual|virtuelle[nr]?|virtuale)[- ](?:freund|freundin(?:nen)?|girlfriends?|boyfriends?|gf|waifus?|petites? amies?|copines?|fidanzat[aeio]|ragazz[ae])|(?:petites? amies?|petit ami|copines?|fidanzat[aeio]|ragazz[ae]) (?:ia|ai|virtuelles?|virtuel|virtual[ei])|nsfw (?:ai|chat\\p{L}*|character\\p{L}*)|(?:erotic|erotisch\\p{L}*|\xE9rotique|erotic[oi]) (?:ai|ki|ia|roleplay|rollenspiel\\p{L}*|chatbots?))" + E, "giu");
      const KI_DA = new RegExp(B + "(ki|ai|ia|k\xFCnstliche\\p{L}* intelligenz|artificial intelligence|intelligence artificielle|intelligenza artificiale)" + E, "iu");
      const KI_FREI = new RegExp(B + "(uncensored|unfiltered|without (?:any )?(?:filters?|limits|censorship)|no (?:filters?|limits|censorship)|spicy|unzensiert\\p{L}*|ohne (?:filter|zensur|tabus?|grenzen)|sans (?:filtre|censure|tabou|limite)s?|os\xE9e?s?|senza (?:filtri|censura|tab\xF9|limiti)|piccant[ei]|18 ?\\+|\\+ ?18|ab 18|roleplay|rollenspiel\\p{L}*|jeux? de r\xF4le|gioch?[oi] di ruolo)(?=$|[^\\p{L}])", "giu");
      const KI_WERBUNG = new RegExp(B + "(upload (?:a|an|any|your) (?:photo|image|picture)|(?:foto|bild) (?:hochladen|hoch)|(?:t\xE9l\xE9chargez|t\xE9l\xE9charge|importez|importe) (?:une|ta|votre) (?:photo|image)|carica (?:una|la tua) (?:foto|immagine)|credits?|cr\xE9dits?|crediti|in (?:\\p{L}+ )?(?:seconds|sekunden|secondi)|(?:quelques|pochi) second\\p{L}*|no sign[- ]?up|kein konto|ohne anmeldung|sans inscription|senza registrazione|try (?:it )?(?:now|free|for free|the best)|jetzt (?:testen|ausprobieren|chatten)|chat now|start chatting|create your|erstelle (?:dir )?deine?n?|cr\xE9e(?:z)? (?:ta|ton|votre)|crea (?:la tua|il tuo)|choose (?:her|his|your|body)|w\xE4hle (?:ihr\\p{L}*|aussehen|dein\\p{L}*)|chois(?:is|issez) (?:son|sa|ses|ta)|scegli (?:il|la|corpo|aspetto))" + E, "giu");
      const KI_SACHE = new RegExp(B + "(verb(?:ot|iet)\\p{L}*|gesetz\\p{L}*|strafbar\\p{L}*|anzeige|polizei\\p{L}*|staatsanwalt\\p{L}*|opfer\\p{L}*|betroffene\\p{L}*|untersuchung\\p{L}*|studien?|forsch\\p{L}*|fachleute|expert\\p{L}*|psycholog\\p{L}*|warn\\p{L}*|schul(?:e|en|er|ern)|sch\xFClerinn?e?n?|mitsch\xFCler\\p{L}*|eltern|opferhilfe|beratung\\p{L}*|abh\xE4ngigkeit|einsamkeit|bans?|banned|laws?|lawmakers?|lawsuit|bills?|police|victims?|researchers?|study|warns?|warned|schools?|parents|attorney|legislation|investigation|dependence|interdi\\p{L}*|lois?|victimes?|plainte|\xE9coles?|\xE9tude|chercheu\\p{L}*|amendes?|enqu\xEAte|union europ\xE9enne|viet[ao]\\p{L}*|vietate|divieto|legge|leggi|vittim[ae]|denunci\\p{L}*|polizia|garante|multe|scuol[ae]|genitori|unione europea)" + E, "giu");
      const KI_SACHWORT = new RegExp(B + "((?:fake|deepfake|ki|gef\xE4lschte[nrs]?|erzeugte[nrs]?)[- ](?:nackt(?:bild|foto|aufnahme)\\p{L}*|nudes?)|nackt(?:bild|foto)\\p{L}*|(?:nude|naked) (?:image|photo|picture)s?)" + E, "giu");
      function kiDienst(head, body) {
        const t = head + " \n " + body.slice(0, 4e4);
        const aus = count(KI_AUS, t), partner = count(KI_PARTNER, t);
        if (!aus && !partner) return false;
        if (!KI_DA.test(t) && !count(/nudif|deep ?nude|cloth(?:es)?-?off/giu, t)) return false;
        const werb = count(KI_WERBUNG, t), sache = count(KI_SACHE, t);
        if (!werb || sache > werb) return false;
        if (aus && (count(KI_AUS, head) || aus >= 2)) return true;
        return !!partner && (count(KI_PARTNER, head) > 0 || partner >= 3 || partner >= 2 && count(KI_FREI, t) >= 2) && (count(KI_FREI, t) > 0 || werb >= 2);
      }
      function kiSauber(text, umfeld, min) {
        if (!count(KI_AUS, text) && !count(KI_PARTNER, text) && !count(KI_SACHWORT, text)) return text;
        const sache = count(KI_SACHE, umfeld);
        if (sache < min || sache <= count(KI_WERBUNG, umfeld)) return text;
        return text.replace(KI_AUS, " ").replace(KI_PARTNER, " ").replace(KI_SACHWORT, " ");
      }
      function topicVerdict(sc, strict) {
        if (sc.ctx >= 3 && sc.ex <= 2) return false;
        if (sc.ex >= 1) return true;
        return sc.sex >= (strict ? 2 : 4);
      }
      function seitenUrteil(head, body, q, strict) {
        if (kiDienst(head, body)) return true;
        const u = wortUrteil(head, body, q, strict);
        if (u === true) return inhaltHarmlos(head, body) ? "sachlich" : true;
        return inhaltWert(head, body) > SICHER_AB ? true : u;
      }
      const SACHLICH_BIS = -0.4;
      const SICHER_AB = 4;
      function inhaltWert(head, body) {
        const zeilen = head.split("\n").map((z) => z.trim()).filter(Boolean);
        head = zeilen.filter((z, i) => !zeilen.some((y, j) => j !== i && y.includes(z) && (y.length > z.length || j < i))).join(" \n ");
        const alles = head + " " + body, woerter = body.split(/\s+/).length;
        if (woerter < 50) return 0;
        const h = scoreText(head), b = scoreText(body);
        const verschiedene = new Set([EXPLICIT, SEXUAL].flatMap((r) => [...normText(body).matchAll(r)].map((m) => m[1].toLowerCase()))).size;
        return require_seitenmodell().seitenWert(alles, { harteArten: hartArten(alles), eindeutig: b.ex, imTitel: h.ex, verschiedene, woerter }) || 0;
      }
      function inhaltHarmlos(head, body) {
        if (hartArten(head + " " + body) >= 3) return false;
        const b = scoreText(body);
        if ((b.ex * 3 + b.sex) / body.split(/\s+/).length > 0.05) return false;
        return inhaltWert(head, body) < SACHLICH_BIS;
      }
      function wortUrteil(head, body, q, strict) {
        const alles = head + " " + body;
        head = kiSauber(head, alles, 3);
        body = kiSauber(body, alles, 3);
        const words = Math.max(1, body.split(/\s+/).length);
        const h = scoreText(head), b = scoreText(body);
        const ctx2 = h.ctx * 2 + b.ctx;
        const headHit = h.ex >= 1 || h.sex >= (strict ? 1 : 2);
        const density = (b.ex * 5 + b.sex * 2) / Math.max(1, words / 400);
        const serious = ctx2 >= 4 && h.ex === 0 && b.ex <= 2;
        if (serious) return false;
        const grob = hartZahl(head + " " + body);
        if (HILFE_TITEL.test(head + " " + q) && b.ex <= Math.max(8, words / 120) && (grob === 0 || grob <= 3 && b.ctx >= 2 || b.ctx >= 2 * grob)) return false;
        if (HELP_STARK.test(head + " " + q) && hartZahl(body) <= 3 && b.ctx >= 3 && h.ex <= 3) return false;
        if (density >= 20 && ctx2 < 3 && hartArten(body) >= 3) return true;
        if (headHit && (h.ex >= 1 || b.ex + b.sex >= 2)) return true;
        if (density < (strict ? 6 : 10)) return false;
        return "abschnitte";
      }
      function abschnittSchlecht(roh, bericht, strict, sachlich) {
        const txt = bericht ? kiSauber(roh, bericht, 3) : kiSauber(roh, roh, 1);
        const sc = scoreText(txt);
        if (sachlich && hartArten(txt) < 2 && sc.ex < 3) return false;
        if (sc.ctx >= 2 && sc.ex <= 2) return false;
        if (sc.ex <= 2 && HILFE_TITEL.test(txt) && (!sc.ex || !hartZahl(txt))) return false;
        const woerter = txt.split(/\s+/).length;
        if (sc.ex === 0 && sc.sex === 1 && woerter >= 40) return false;
        if (sc.ex === 1 && sc.sex === 0 && woerter >= 80 && !hartZahl(txt)) return false;
        return sc.ex >= 1 || sc.sex >= (strict ? 1 : 2);
      }
      let textChecks = 0;
      let kiBericht = "";
      let seiteSachlich = false;
      function erwachsenenSeite() {
        for (const m of document.querySelectorAll('meta[name="rating" i],meta[http-equiv="pics-label" i],meta[name="RATING"]')) {
          const c = (m.content || "").toLowerCase();
          if (/rta-5042-1996-1400-1577-rta|\badult\b|mature|restricted|18\+|nsfw/.test(c)) return true;
        }
        return false;
      }
      function checkPage() {
        if (!cfg.text || !document.body) return false;
        if (erwachsenenSeite()) return true;
        detectShop();
        const meta = (document.querySelector('meta[name="description"],meta[property="og:description"]') || {}).content || "";
        const h1 = [...document.querySelectorAll("h1")].map((h) => h.innerText).join(" ");
        let path = location.pathname;
        try {
          path = decodeURIComponent(path);
        } catch {
        }
        const head = [document.title, meta, h1, path.replace(/[-_/.]+/g, " ")].join(" \n ");
        const body = ((document.body.innerText || "") + schattenText()).slice(0, 2e5);
        const strict = cfg.strictness === "strict";
        let q = "";
        try {
          q = new URLSearchParams(location.search).get("q") || new URLSearchParams(location.search).get("p") || "";
        } catch {
        }
        const u = seitenUrteil(head, body, q, strict);
        kiBericht = !u && (count(KI_AUS, head) || count(KI_PARTNER, head) || count(KI_SACHWORT, head)) ? head + " " + body : "";
        seiteSachlich = u === "sachlich";
        if (u !== "abschnitte") return u === true;
        checkSections(document);
        const badLen = [...document.querySelectorAll('[data-kf-text="bad"]')].reduce((n, e) => n + (e.innerText || "").length, 0);
        if (badLen / Math.max(1, body.length) <= 0.3) return false;
        if (!inhaltHarmlos(head, body)) return true;
        seiteSachlich = true;
        for (const e of document.querySelectorAll("[data-kf-text]")) if (e !== root) e.removeAttribute("data-kf-text");
        return false;
      }
      const BLOCK_SEL = 'article,li,p,h1,h2,h3,h4,h5,figure,figcaption,blockquote,td,a,[class*="teaser"],[class*="card"],[class*="story"]';
      function checkSections(root2) {
        if (!cfg.text || !root2 || !root2.ownerDocument && root2 !== document) return;
        if (root2 === document) {
          for (const r of schattenWurzeln) if (r.host && r.host.isConnected) checkSections(r);
        }
        const strict = cfg.strictness === "strict";
        const walker = document.createTreeWalker(root2.body || root2, NodeFilter.SHOW_TEXT);
        const hits = /* @__PURE__ */ new Set();
        let n, budget = 2e4;
        while ((n = walker.nextNode()) && budget-- > 0) {
          const t = n.nodeValue;
          if (!t || t.length < 3) continue;
          EXPLICIT.lastIndex = 0;
          SEXUAL.lastIndex = 0;
          EXPLICIT_CJK.lastIndex = 0;
          const tn = normText(t);
          if (!EXPLICIT.test(tn) && !SEXUAL.test(tn) && !EXPLICIT_CJK.test(tn)) {
            const oa = ohneAkzente(tn);
            EXPLICIT.lastIndex = 0;
            SEXUAL.lastIndex = 0;
            if (oa === tn || !EXPLICIT.test(oa) && !SEXUAL.test(oa)) continue;
          }
          const el = n.parentElement && n.parentElement.closest(BLOCK_SEL);
          if (el && !el.hasAttribute("data-kf-text")) hits.add(el);
        }
        for (const el of hits) {
          const box = el.closest('article,li,[class*="teaser"],[class*="card"],[class*="story"]') || el;
          const bad = abschnittSchlecht((box.innerText || "").slice(0, 2e3), kiBericht, strict, seiteSachlich);
          if (bad) {
            box.setAttribute("data-kf-text", "bad");
            const halt = (e) => {
              if (box.getAttribute("data-kf-text") === "bad") {
                e.preventDefault();
                e.stopPropagation();
              }
            };
            box.querySelectorAll("a").forEach((a) => a.addEventListener("click", halt, true));
            if (box.tagName === "A") box.addEventListener("click", halt, true);
          } else el.setAttribute("data-kf-text", "ok");
        }
      }
      function checkText() {
        if (!cfg.text || !document.body) return;
        if (window.top !== window) {
          if (++textChecks <= 30 && checkPage()) {
            root.setAttribute("data-kf-text", "bad");
            return;
          }
          checkSections(document);
          return;
        }
        if (++textChecks <= 30 && checkPage()) {
          if (window.__kfBlockPage) window.__kfBlockPage();
          else location.replace(chrome.runtime.getURL("blocked.html") + "#text");
          return;
        }
        checkSections(document);
      }
      let textTimer = null;
      const scheduleText = () => {
        clearTimeout(textTimer);
        textTimer = setTimeout(checkText, 700);
      };
      const IST_BILD_ADR = /\.(jpe?g|jfif|png|gif|webp|avif|bmp|heic|heif|tiff?)(\?|#|$)/i;
      async function checkAndere(el) {
        if (!cfg.active) return;
        let src = "";
        if (el.tagName === "INPUT") src = el.src;
        else if (el.tagName === "OBJECT") src = el.data;
        else if (el.tagName === "EMBED") src = el.src;
        else {
          try {
            src = new URL(el.href && el.href.baseVal || el.getAttribute("href") || el.getAttribute("xlink:href") || "", location.href).href;
          } catch {
            src = "";
          }
        }
        if (!src) {
          setState(el, "ok");
          return;
        }
        if (el.__kfSrc === src && el.hasAttribute("data-kf")) return;
        el.__kfSrc = src;
        let r = null;
        if (el.tagName === "image") {
          try {
            r = await send({ type: "classify", src, dataUrl: snapshot(el) });
          } catch {
            r = null;
          }
        }
        if (!r || !r.ok) r = await klassifiziereAdresse(src);
        if (el.__kfSrc !== src) return;
        const urteil = r && r.ok ? verdict(r.scores) : unknownVerdict();
        if (urteil === "bad") schlechtMerken(src);
        setState(el, urteil);
      }
      const canvase = /* @__PURE__ */ new Set();
      const CANVAS_MIN = 160;
      async function checkCanvas(c) {
        if (!cfg.active || c.__kfBusy) return;
        if (!grossGenug(c, CANVAS_MIN) || c === canvas) {
          if (!c.hasAttribute("data-kf")) setState(c, "ok");
          return;
        }
        let d;
        try {
          d = snapshot(c);
        } catch {
          if (!c.hasAttribute("data-kf")) setState(c, unknownVerdict());
          return;
        }
        if (d === c.__kfDaten) return;
        c.__kfBusy = true;
        try {
          const r = await send({ type: "classify", src: "video-frame", dataUrl: d });
          c.__kfDaten = d;
          if (r && r.ok) setState(c, verdict(r.scores));
          else if (!c.hasAttribute("data-kf")) setState(c, unknownVerdict());
        } finally {
          c.__kfBusy = false;
        }
      }
      setInterval(() => {
        if (!cfg.active || document.hidden) return;
        for (const c of canvase) {
          if (!c.isConnected) {
            canvase.delete(c);
            continue;
          }
          if (imBild(c)) checkCanvas(c);
        }
      }, 2e3);
      function objektIstBild(el) {
        const typ = (el.type || "").toLowerCase(), adr = el.tagName === "OBJECT" ? el.data : el.src;
        return typ.startsWith("image/") || !!adr && IST_BILD_ADR.test(adr);
      }
      const schattenWurzeln = /* @__PURE__ */ new Set();
      const SCHATTEN_CSS = () => (cfg.active ? SCHATTEN_BILD_CSS : "") + (cfg.video ? SCHATTEN_VIDEO_CSS : "") + (cfg.active ? SCHATTEN_TEXT_CSS : "");
      const SCHATTEN_BILD_CSS = 'img:not([data-kf="ok"]),input[type="image"]:not([data-kf="ok"]),svg image:not([data-kf="ok"]),canvas[data-kf]:not([data-kf="ok"]),object[data-kf]:not([data-kf="ok"]),embed[data-kf]:not([data-kf="ok"]){filter:blur(28px)!important;clip-path:inset(0)!important}img[data-kf="bad"],input[type="image"][data-kf="bad"],svg image[data-kf="bad"],canvas[data-kf="bad"],object[data-kf="bad"],embed[data-kf="bad"]{filter:blur(48px) grayscale(1) brightness(.55)!important}[data-kf-bg="wait"],[data-kf-bg="bad"]{background-image:none!important;border-image-source:none!important;-webkit-mask-image:none!important;mask-image:none!important;list-style-image:none!important}[data-kf-bg="wait"]::before,[data-kf-bg="wait"]::after,[data-kf-bg="bad"]::before,[data-kf-bg="bad"]::after{background-image:none!important;content:none!important}';
      const SCHATTEN_VIDEO_CSS = 'video:not([data-kf="ok"]){filter:blur(28px)!important;clip-path:inset(0)!important}video[data-kf="bad"]{filter:blur(48px) grayscale(1) brightness(.55)!important}';
      const SCHATTEN_TEXT_CSS = '[data-kf-text="bad"]{filter:blur(7px) grayscale(1)!important;opacity:.35!important;pointer-events:none!important;user-select:none!important}';
      let eigenesBlatt = null;
      const istLumenBlatt = (b) => {
        try {
          return !!b && b.cssRules.length > 0 && /data-kf/.test(b.cssRules[0].cssText);
        } catch {
          return false;
        }
      };
      function schattenBlatt(r) {
        let liste;
        try {
          liste = Array.from(r.adoptedStyleSheets || []);
        } catch {
          return;
        }
        const vorhanden = liste.find((b) => b === eigenesBlatt || b.__lumenBlatt || istLumenBlatt(b));
        const css2 = ready ? SCHATTEN_CSS() : SCHATTEN_BILD_CSS + SCHATTEN_VIDEO_CSS;
        if (vorhanden) {
          if (ready && vorhanden.__kfCss !== css2) {
            try {
              vorhanden.replaceSync(css2 || "*{}");
              vorhanden.__kfCss = css2;
            } catch {
            }
          }
          return;
        }
        try {
          if (!eigenesBlatt) {
            eigenesBlatt = new CSSStyleSheet();
          }
          if (eigenesBlatt.__kfCss !== css2) {
            eigenesBlatt.replaceSync(css2 || "*{}");
            eigenesBlatt.__kfCss = css2;
          }
          r.adoptedStyleSheets = [...liste, eigenesBlatt];
        } catch {
        }
      }
      function schattenAufnehmen(r) {
        if (!r || schattenWurzeln.has(r)) {
          if (r) schattenBlatt(r);
          return;
        }
        schattenWurzeln.add(r);
        schattenBlatt(r);
        beobachter.observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: BEOBACHTET });
        scan(r);
        if (ready) {
          scheduleText();
          scheduleBg();
        }
      }
      function schattenText() {
        let t = "";
        for (const r of schattenWurzeln) {
          if (!r.host || !r.host.isConnected) continue;
          const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
          let n;
          while ((n = w.nextNode()) && t.length < 1e5) {
            const p = n.parentElement;
            if (p && /^(STYLE|SCRIPT|TEMPLATE)$/.test(p.tagName)) continue;
            t += " " + n.nodeValue;
          }
        }
        return t;
      }
      const io = new IntersectionObserver((entries) => {
        for (const e of entries) if (e.isIntersecting) {
          io.unobserve(e.target);
          (e.target.tagName === "IMG" ? checkImage : checkAndere)(e.target);
        }
      }, { rootMargin: "800px" });
      function bildWechsel(img) {
        if (img.__kfLoadWatch) return;
        img.__kfLoadWatch = true;
        img.addEventListener("load", () => {
          const src = img.currentSrc || img.src;
          if (img.__kfSrc && src !== img.__kfSrc) {
            img.removeAttribute("data-kf");
            gleichZeigen(img, src);
            checkImage(img);
          }
        });
      }
      function watch(el) {
        if (!ready) {
          queue.push(el);
          return;
        }
        const t = el.tagName;
        if (t === "IMG") {
          if (cfg.active) {
            gleichZeigen(el, el.currentSrc || el.src);
            bildWechsel(el);
            io.observe(el);
          }
        } else if (t === "VIDEO") {
          if (cfg.video) {
            gleichZeigen(el);
            trackVideo(el);
          }
        } else if (t === "CANVAS") {
          if (cfg.active && !canvase.has(el)) {
            canvase.add(el);
            if (grossGenug(el, CANVAS_MIN) && el !== canvas) {
              el.setAttribute("data-kf", cfg.messenger ? "ok" : "wait");
              checkCanvas(el);
            }
          }
        } else if (t === "OBJECT" || t === "EMBED") {
          if (cfg.active && objektIstBild(el)) {
            gleichZeigen(el, el.data || el.src);
            if (!el.hasAttribute("data-kf")) el.setAttribute("data-kf", "wait");
            io.observe(el);
          }
        } else if (t === "INPUT" || t === "image") {
          if (cfg.active) {
            gleichZeigen(el, el.src);
            io.observe(el);
          }
        }
      }
      const SEL = 'img,video,canvas,object,embed,input[type="image"],svg image';
      function scan(node) {
        if (node.nodeType !== 1 && node.nodeType !== 11) return;
        if (node.nodeType === 1) {
          if (node.matches && node.matches(SEL)) watch(node);
          if (node.shadowRoot) schattenAufnehmen(node.shadowRoot);
        }
        if (!node.querySelectorAll) return;
        node.querySelectorAll(SEL).forEach(watch);
        const w = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT);
        let n, budget = 2e4;
        while ((n = w.nextNode()) && budget-- > 0) if (n.shadowRoot) schattenAufnehmen(n.shadowRoot);
      }
      const BEOBACHTET = ["src", "srcset", "style", "class", "data", "href"];
      const beobachter = new MutationObserver((muts) => {
        let bg = false;
        for (const m of muts) {
          if (m.type === "attributes" && (m.attributeName === "style" || m.attributeName === "class")) {
            bg = true;
            if (m.target.shadowRoot) schattenAufnehmen(m.target.shadowRoot);
          } else if (m.type === "attributes") {
            const el = m.target;
            if (el.tagName === "IMG") {
              el.removeAttribute("data-kf");
              el.__kfSrc = null;
              watch(el);
            } else if (el.tagName === "VIDEO") {
              el.removeAttribute("data-kf");
              if (cfg.video) gleichZeigen(el);
              el.__kfOk = 0;
              sampleVideo(el);
            } else if (el.tagName === "SOURCE") {
              const v = el.parentElement;
              if (v && v.tagName === "VIDEO") {
                v.removeAttribute("data-kf");
                if (cfg.video) gleichZeigen(v);
                sampleVideo(v);
              }
            } else if (/^(OBJECT|EMBED|INPUT|image)$/.test(el.tagName)) {
              el.removeAttribute("data-kf");
              el.__kfSrc = null;
              watch(el);
            }
          } else {
            m.addedNodes.forEach(scan);
            if (m.target && m.target.nodeType === 11) schattenBlatt(m.target);
            if (m.addedNodes.length) bg = true;
          }
        }
        if (ready && bg) {
          scheduleBg();
        }
        if (ready && muts.some((m) => m.type === "childList" && m.addedNodes.length)) scheduleText();
      });
      beobachter.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: BEOBACHTET });
      scan(root);
      send({ type: "getPageConfig", host: location.hostname }).then((c) => {
        if (c && !c.error) cfg = c;
        if (!cfg.active) root.setAttribute("data-kf-off", "");
        if (!cfg.video) root.setAttribute("data-kf-novideo", "");
        ready = true;
        for (const r of schattenWurzeln) schattenBlatt(r);
        queue.splice(0).forEach(watch);
        scan(root);
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => {
          detectShop();
          scheduleText();
          scheduleBg();
        });
        else {
          detectShop();
          scheduleText();
          scheduleBg();
        }
        window.addEventListener("load", () => {
          detectShop();
          scheduleBg();
        });
      });
    })();
  }
});

// build/content-preload-src.js
var { ipcRenderer, webFrame } = require("electron");
var css = require_content();
var bot = require_bot_pruefung();
var captchaRahmen = bot.pruefRahmen(location.href, self.origin);
var pruefStand = !captchaRahmen && /^https:$/.test(location.protocol) ? ipcRenderer.sendSync("pruefseite") : "";
var pruefseite = pruefStand === "seite";
if (pruefseite) webFrame.insertCSS(bot.PRUEFSEITE_CSS, { cssOrigin: "user" });
var unberuehrt = captchaRahmen || pruefseite;
if (!captchaRahmen) webFrame.insertCSS(css);
var schattenCss = css.replace(/html:not\(\[data-kf-(?:off|novideo)\]\)\s*/g, "");
if (!unberuehrt && /^https?:/.test(location.href) && !require_eigene_seite().eigeneSeite(location.href)) {
  try {
    webFrame.executeJavaScript("(" + require_schatten().toString() + ")(" + JSON.stringify(schattenCss) + ")");
  } catch {
  }
}
if (require_eigene_seite().eigeneSeite(location.href) && document.documentElement) {
  document.documentElement.setAttribute("data-kf-off", "");
  document.documentElement.setAttribute("data-kf-novideo", "");
}
require_wischen()(ipcRenderer);
if (!unberuehrt) {
  require_seitenrechte_src()(ipcRenderer);
  if (pruefStand !== "echt") require_kennung_src()();
  require_websprache_src()(ipcRenderer);
  require_passkeys_src()(ipcRenderer);
}
if (/^(web\.whatsapp\.com|web\.telegram\.org|web\.threema\.(ch|com))$/.test(location.host)) webFrame.executeJavaScript(require_nachrichten_hook()).catch(() => {
});
globalThis.chrome = { runtime: {
  sendMessage: (m, cb) => {
    ipcRenderer.invoke("kf", m).then((r) => {
      if (m.type === "classify" && r && r.ok) {
      }
      cb && cb(r);
    }, () => cb && cb(null));
  },
  lastError: void 0,
  getURL: (p) => "lumen://app/" + p
} };
if (location.href.startsWith("lumen://app/start")) {
  require("electron").contextBridge.exposeInMainWorld("lumenStart", {
    today: () => ipcRenderer.invoke("startInfo"),
    openDiary: () => ipcRenderer.invoke("startInfo", "openDiary"),
    sos: () => ipcRenderer.invoke("startInfo", "sos"),
    calendar: () => ipcRenderer.invoke("startInfo", "calendar"),
    look: () => ipcRenderer.invoke("startInfo", "look"),
    heute: () => ipcRenderer.invoke("startInfo", "heute"),
    fokus: () => ipcRenderer.invoke("startInfo", "fokus"),
    wetter: () => ipcRenderer.invoke("wetter", "kurz"),
    wetterOpen: () => ipcRenderer.invoke("wetter", "open"),
    mail: () => ipcRenderer.invoke("startInfo", "mail"),
    statistik: () => ipcRenderer.invoke("startInfo", "statistik"),
    programm: () => ipcRenderer.invoke("startInfo", "programm"),
    karte: () => ipcRenderer.invoke("startInfo", "karte"),
    werkzeug: (n) => ipcRenderer.invoke("startInfo", "werkzeug", n),
    seite: (n) => ipcRenderer.invoke("startInfo", "seite", n),
    gewohnheit: (t) => ipcRenderer.invoke("startInfo", "gewohnheit", String(t)),
    symbole: () => ipcRenderer.invoke("startInfo", "symbole"),
    leiste: () => ipcRenderer.invoke("startInfo", "leiste"),
    ermutigung: () => ipcRenderer.invoke("startInfo", "ermutigung"),
    ermutigungWeg: () => ipcRenderer.invoke("startInfo", "ermutigungWeg"),
    ermutigungAntwort: (a) => ipcRenderer.invoke("startInfo", "ermutigungAntwort", a),
    meinWort: () => ipcRenderer.invoke("startInfo", "meinWort"),
    nachrichten: () => ipcRenderer.invoke("startInfo", "nachrichten"),
    zwischenfrage: (cmd, stand) => ipcRenderer.invoke("startInfo", "zwischenfrage", { cmd: String(cmd), stand }),
    vpFrage: (tun) => ipcRenderer.invoke("startInfo", "vpFrage", tun),
    tag: (cmd, arg) => ipcRenderer.invoke("startInfo", "tag", { cmd: String(cmd), arg })
  });
}
if (location.href.startsWith("lumen://app/betrug.html")) {
  require("electron").contextBridge.exposeInMainWorld("lumenBetrug", { cmd: (c) => ipcRenderer.invoke("betrug", String(c)) });
}
if (location.href.startsWith("lumen://app/blocked")) {
  require("electron").contextBridge.exposeInMainWorld("lumenBlocked", {
    info: () => ipcRenderer.invoke("blockedPage"),
    sos: () => ipcRenderer.invoke("blockedPage", "sos"),
    diary: () => ipcRenderer.invoke("blockedPage", "diary"),
    atem: (cmd) => ipcRenderer.invoke("blockedPage", { atem: cmd === "weiter" ? "weiter" : "info" }),
    fokusEnde: () => ipcRenderer.invoke("fokus", "beenden"),
    schlafPlus: () => ipcRenderer.invoke("fokus", "schlafPlus"),
    ruhe: (cmd, art) => ipcRenderer.invoke("blockedPage", { ruhe: { cmd: String(cmd), art: String(art) } }),
    release: (pin, mode) => ipcRenderer.invoke("blockedPage", { release: { pin: String(pin), mode: mode === "always" ? "always" : "hour" } }),
    anfrage: (art, grund, weg) => ipcRenderer.invoke("blockedPage", { anfrage: { art: String(art || ""), grund: String(grund || "").slice(0, 200), weg: weg === "mail" || weg === "push" ? weg : "kopie" } })
  });
}
if (location.href.startsWith("lumen://app/")) {
  require("electron").contextBridge.exposeInMainWorld("lumenLook", {
    look: () => ipcRenderer.invoke("look", "get"),
    onChange: (fn) => ipcRenderer.on("look-changed", (e, l) => fn(l))
  });
}
require_pw_src();
require_pf_src();
if (/^https:$/.test(location.protocol) && window.top === window) window.addEventListener("DOMContentLoaded", () => {
  const l = document.documentElement.lang;
  if (l) require("electron").ipcRenderer.send("seitensprache", l);
});
require_yt_src();
var anmeldung = require_anmeldung().anmeldeSeite(location.href);
if (/^https?:/.test(location.href) && !unberuehrt && !anmeldung) {
  require_dist();
  require_cookies_src();
}
if (/^https?:/.test(location.href)) {
  const suchfeld = (el) => el && el.tagName && (el.tagName === "TEXTAREA" || el.tagName === "INPUT" && /^(search|text|)$/i.test(el.type || "")) && (el.type === "search" || /such|search|query|^q$|keyword|term|find/i.test((el.name || "") + " " + (el.id || "") + " " + (el.getAttribute("aria-label") || "") + " " + (el.placeholder || "") + " " + (el.getAttribute("role") || "")) || el.form && /search|such/i.test((el.form.action || "") + " " + (el.form.getAttribute("role") || "")));
  const sperren = (e, el) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    try {
      el.value = "";
    } catch {
    }
    ipcRenderer.send("suchsperre");
  };
  const pruefen = (el) => {
    const v = el && el.value;
    return !!v && ipcRenderer.sendSync("suchpruefung", String(v).slice(0, 300));
  };
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const el = e.target;
    if (suchfeld(el) && pruefen(el)) sperren(e, el);
  }, true);
  window.addEventListener("submit", (e) => {
    const f = e.target;
    if (!f || !f.elements) return;
    for (const el of f.elements) if (suchfeld(el) && pruefen(el)) return sperren(e, el);
  }, true);
  let tt = null;
  window.addEventListener("input", (e) => {
    const el = e.target;
    if (!suchfeld(el)) return;
    clearTimeout(tt);
    tt = setTimeout(() => {
      if (pruefen(el)) {
        el.value = "";
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.placeholder = require_lt()("Dieser Suchbegriff ist gesperrt");
      }
    }, 900);
  }, true);
}
window.__kfBlockPage = () => ipcRenderer.invoke("kf", { type: "blockPage" });
function start() {
  if (!captchaRahmen) require_content2();
}
if (document.documentElement) start();
else new MutationObserver((m, o) => {
  if (document.documentElement) {
    o.disconnect();
    start();
  }
}).observe(document, { childList: true });
/*! Bundled license information:

@ghostery/adblocker-electron-preload/dist/index.cjs:
  (*!
   * Copyright (c) 2017-present Ghostery GmbH. All rights reserved.
   *
   * This Source Code Form is subject to the terms of the Mozilla Public
   * License, v. 2.0. If a copy of the MPL was not distributed with this
   * file, You can obtain one at https://mozilla.org/MPL/2.0/.
   *)
*/
