#!/usr/bin/env python3
"""Übernimmt Tagebuch, Bibel und Tagesverse aus der Mac-App in die iPhone-App.

Aufruf:  python3 Werkzeuge/mac-seiten-uebernehmen.py [Ordner mac-app/ui]
Baut Web/ neu (Mac-Seiten + WebEigen/) und setzt die Versionsnummer aus mac-app/package.json.
So bleiben beide Apps gleich: Änderungen am Mac-Tagebuch einfach erneut übernehmen.
"""
import re, shutil, sys
from pathlib import Path

src = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent.parent / 'mac-app' / 'ui'
app = Path(__file__).resolve().parent.parent
dst = app / 'Web'
# Web/ wird jedes Mal neu gebaut: Mac-Seiten + die iPhone-eigenen Dateien aus WebEigen/ (nur die stehen im Repo)
if dst.exists():
    shutil.rmtree(dst)
shutil.copytree(app / 'WebEigen', dst)
# Gleiche Versionsnummer wie Mac, Windows und Android (mac-app/package.json)
import json as _vj
_ver = _vj.loads((src.parent / 'package.json').read_text(encoding='utf-8'))['version']
_pb = app / 'Lumen.xcodeproj' / 'project.pbxproj'
_pt = re.sub(r'MARKETING_VERSION = [0-9.]+;', 'MARKETING_VERSION = ' + _ver + ';', _pb.read_text(encoding='utf-8'))
_pb.write_text(_pt, encoding='utf-8')
# Alle Lumen-Seiten und ihre Dateien übernehmen (nur die Electron-Vorladeskripte nicht)
SKIP = {'ui-preload.js', 'content-preload.js', 'classifier-preload.js', 'classifier.html', 'classifier.js'}  # Bilderkennung hat eine eigene iPhone-Fassung
# Seiten, die es nur am Mac gibt (Hey Lumen, Sicherung, Mac-Einstellungen und -Browserleiste …),
# kommen nicht ins iPhone-Paket: Apple-Regel 2.5.19 verbietet ruhende, unerreichbare Funktionen in der App.
NUR_MAC = ('assistent', 'assistent-hoerer', 'assistent-kern', 'assistent-sprachen', 'assistent-worklet', 'sprachassistent',
           'sicherung', 'einstellungen', 'settings', 'browser', 'downloads', 'http-anmelden', 'leiste', 'schnellsuche',
           'seitenleiste', 'splash', 'neuigkeiten', 'touchid', 'vorschlaege', 'websprache', 'fehler',
           'wizard', 'kind', 'wizard-vorschau', 'fern', 'fern-ui', 'leiste-wahl', 'privat', 'linkziel', 'teiler',
           'lesezeichen', 'tabliste', 'betrug')  # Einrichtung und Sperre am iPhone sind nativ (SetupWizard.swift, Kinder.swift, Privat.swift)
SKIP |= {n + e for n in NUR_MAC for e in ('.html', '.js', '.css')} - {'browser.css'}  # browser.css braucht ueberlagerung.html
for f in src.iterdir():
    if f.name in SKIP or f.name.startswith('.'):
        continue
    if f.is_dir():
        if (dst / f.name).exists():
            shutil.rmtree(dst / f.name)
        shutil.copytree(f, dst / f.name)
    else:
        shutil.copy2(f, dst / f.name)
# Wörterbücher für fr/it/en (mac-app/i18n), ausgeliefert über sprache.js
if (dst / 'i18n').exists():
    shutil.rmtree(dst / 'i18n')
shutil.copytree(src.parent / 'i18n', dst / 'i18n')
# Texte, die es nur am iPhone gibt (Werkzeuge/iphone-texte.txt: de || fr || it || en)
import json as _j
_extra = {'fr': {}, 'it': {}, 'en': {}}
for _z in (Path(__file__).parent / 'iphone-texte.txt').read_text(encoding='utf-8').splitlines():
    if not _z.strip() or _z.startswith('#'): continue
    _t = [x.strip() for x in _z.split(' || ')]
    assert len(_t) == 4, 'iphone-texte.txt: ' + _z
    for _i, _l in enumerate(['fr', 'it', 'en']): _extra[_l][_t[0]] = _t[_i + 1]
for _l, _w in _extra.items():
    _p = dst / 'i18n' / (_l + '.json'); _d = _j.loads(_p.read_text(encoding='utf-8')); _d.update(_w)
    _p.write_text(_j.dumps(_d, ensure_ascii=False, indent=0), encoding='utf-8')
# Textfilter (für Dokumente, Nachschlagen, Übersetzer)
shutil.copy2(src.parent / 'lib' / 'textfilter.js', dst / 'textfilter.js')
# Lumen-Termine des Kalenders (lib/termine.js, läuft in JavaScriptCore)
shutil.copy2(src.parent / 'lib' / 'termine.js', dst / 'termine.js')
# Lesezeichen: Ordner, Übernahme aus anderen Browsern, Abgleich (lib/lesezeichen.js, läuft in JavaScriptCore)
shutil.copy2(src.parent / 'lib' / 'lesezeichen.js', dst / 'lesezeichen-lib.js')
# «Alles finden»: Suche über die eigenen Sachen (AllesFinden.swift, JavaScriptCore)
shutil.copy2(src.parent / 'lib' / 'alles-finden.js', dst / 'alles-finden-lib.js')
# Schutzregeln für Dienste (Instagram, TikTok …)
shutil.copy2(src.parent / 'lib' / 'dienste.js', dst / 'dienste.js')
# Suchfilter und Umwege/Jugendschutz-Suche des Adressfilters (Suche.swift, JavaScriptCore; Suchfilter auch in YouTube-Seiten)
shutil.copy2(src.parent / 'lib' / 'suchfilter.js', dst / 'suchfilter.js')
shutil.copy2(src.parent / 'lib' / 'versuche.js', dst / 'versuche.js')  # Notfall-Pause von selbst (Versuche.swift)
shutil.copy2(src.parent / 'lib' / 'atempause.js', dst / 'atempause.js')  # Atempause.swift
shutil.copy2(src.parent / 'lib' / 'mail-anhang.js', dst / 'mail-anhang.js')  # MailAnhang.swift
shutil.copy2(src.parent / 'lib' / 'filter.js', dst / 'filter.js')
# «Du hast es dir gewünscht» (zwischenfrage.js): Punkte der Neuigkeiten mit einem Wunsch, dazu die Baunummer dieser Version
import subprocess as _wsp
(dst / 'wuensche.json').write_text(_wsp.run(['node', '-e', 'const N = require(process.argv[1]), p = require(process.argv[2]); '
    'process.stdout.write(JSON.stringify({ build: N.buildVon({ version: p.version, build: p.lumenBuild }), wuensche: N.wuensche("iphone") }))',
    str(src.parent / 'lib' / 'neuigkeiten.js'), str(src.parent / 'package.json')], capture_output=True, text=True, check=True).stdout, encoding='utf-8')
# Wettertexte und Symbole aus main.js (WX_CODES) als JSON
import json as _json, re as _re, subprocess as _sp
_m = _re.search(r'const WX_CODES = (\{[\s\S]*?\});', (src.parent / 'main.js').read_text(encoding='utf-8'))
if _m:
    _codes = _sp.run(['node', '-e', 'process.stdout.write(JSON.stringify(eval("(" + process.argv[1] + ")")))', _m.group(1)],
                     capture_output=True, text=True, check=True).stdout
    (dst / 'wetter-codes.json').write_text(_codes, encoding='utf-8')
# «YouTube in Ruhe» (mac-app/build/yt-src.js) mit kleiner Brücke statt Electron
yt = src.parent / 'build' / 'yt-src.js'
if yt.exists():
    t = yt.read_text(encoding='utf-8')
    t = t.replace("const { ipcRenderer, webFrame } = require('electron');",
        "const __lumenPost = m => window.webkit.messageHandlers.lumen.postMessage(m);\n"
        "let __lumenCfg = null; // aus getPageConfig: Filter an? streng?\n"
        "const ipcRenderer = {\n"
        "  invoke: (ch, m) => ch === 'kf' ? __lumenPost(m).then(r => { if (m && m.type === 'getPageConfig') __lumenCfg = r; return r; }) : Promise.resolve(false),\n"
        "  send: (ch) => { if (ch === 'videosperre' || ch === 'livesperre') __lumenPost({ type: ch }).catch(() => {}); },\n"
        "  // Am Mac synchron über IPC; hier rechnet der gleiche Suchfilter (suchfilter.js) direkt in der Seite\n"
        "  sendSync: (ch, a) => { const an = !__lumenCfg || __lumenCfg.text || __lumenCfg.active || __lumenCfg.video, S = globalThis.__lumenSuche; a = a || {};\n"
        "    if (ch === 'ytfrei-ist') return false;\n"
        "    if (ch === 'seitenart') return (S && S.seitenArt(a)) || '';\n"
        "    if (ch === 'altersurteil') return (S && S.altersUrteil(a)) || 0;\n"
        "    if (ch === 'videoseite') return !!(an && S && S.videoSeite(a));\n"
        "    if (!an || !S) return 'ok';\n"
        "    if (ch === 'videopruefung') return S.videoUrteil(a.titel, a.kanal, a.text, a.kat);\n"
        "    if (ch === 'livepruefung') return S.liveUrteil(a, !__lumenCfg || __lumenCfg.strictness === 'strict');\n"
        "    return null; }\n"
        "};\n"
        "const webFrame = { insertCSS: css => { const st = document.createElement('style'); st.textContent = css + IOS_CSS; (document.head || document.documentElement).appendChild(st); } };\n"
        "// zusätzlich für die Handy-Seite m.youtube.com\n"
        "const IOS_CSS = 'ytm-comment-section-renderer, ytm-comments-entry-point-header-renderer,'"
        " + 'ytm-browse[page-subtype=\"home\"] ytm-rich-grid-renderer, ytm-item-section-renderer[section-identifier=\"related-items\"], ytm-autonav-toggle-button-container { display: none !important; }';")
    # Texte in der Lumen-Sprache (am Mac build/lt.js über IPC); am iPhone setzt die App window.__lumenLT
    t = t.replace("const lt = require('./lt.js');",
        "const lt = (s, ...w) => { const v = (window.__lumenLT || {})[s] ?? s; return w.length ? v.replace(/\\{(\\d)\\}/g, (_, i) => w[+i] ?? '') : v; };")
    # Angaben zum Video (Titel, Kanal, «Music») liest ein Hilfsskript in der Welt der Seite; am iPhone lädt es BrowserModel.swift
    t = t.replace("  if (webFrame.executeJavaScript) webFrame.executeJavaScript(require('../lib/yt-angaben.js')).catch(() => {});\n", '')
    (dst / 'yt-angaben.js').write_text(_sp.run(['node', '-e', 'process.stdout.write(require(process.argv[1]))', str(src.parent / 'lib' / 'yt-angaben.js')],
                                               capture_output=True, text=True, check=True).stdout, encoding='utf-8')
    # Der Werbeblocker greift auf YouTube nie ein (lib/werbe-seiten.js): leere Werbeplätze bleiben, wie YouTube sie zeigt
    assert t.count(' ytd-ad-slot-renderer, #masthead-ad,') == 1, 'yt-src.js: Werbeplätze stehen anders als erwartet'
    t = t.replace(' ytd-ad-slot-renderer, #masthead-ad,', '')
    assert 'require(' not in t, 'yt-src.js: unbekannter Aufbau'
    t = t.replace("document.querySelector('ytd-page-manager')", "document.querySelector('ytd-page-manager') || document.querySelector('ytm-browse')")
    (dst / 'youtube.js').write_text('(() => {\n' + t + '\n})();\n', encoding='utf-8')
# Widgets: Evangelium, Heilige und Tagesworte je Sprache (LumenWidgets/Texte-*.json)
_sp.run(['node', str(Path(__file__).parent / 'widget-texte.js'), str(src), str(app / 'LumenWidgets')], check=True)
# Schriften (Lumen Schrift, Source Sans 3)
if (src / 'fonts').exists():
    if (dst / 'fonts').exists():
        shutil.rmtree(dst / 'fonts')
    shutil.copytree(src / 'fonts', dst / 'fonts')
# Lesemodus: Skript aus mac-app/lib/reader.js (dort als Text in module.exports)
rd = src.parent / 'lib' / 'reader.js'
if rd.exists():
    import subprocess
    body = subprocess.run(['node', '-e', 'process.stdout.write(require(process.argv[1]))', str(rd)],
                          capture_output=True, text=True, check=True).stdout
    (dst / 'reader.js').write_text(body, encoding='utf-8')

# Inhaltsfilter der Chrome-Erweiterung (gleicher Code wie am Mac)
ext = src.parent.parent / 'chrome-erweiterung' / 'src'
for f in ['content.js', 'content.css', 'schatten.js']:
    if (ext / f).exists():
        shutil.copy2(ext / f, dst / f)

# Übersetzer: der Satz ist am Mac mit «PC» geschrieben
_ue = dst / 'uebersetzer.js'
_ue.write_text(_ue.read_text(encoding='utf-8').replace('bleiben auf deinem PC.', 'bleiben auf deinem iPhone.'), encoding='utf-8')

HEAD = ('<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">'
        '<script src="ios-bruecke.js"></script>')
for page in sorted(x.name for x in src.glob('*.html') if x.name not in SKIP):
    p = dst / page
    s = p.read_text(encoding='utf-8')
    s = re.sub(r'(<meta charset="utf-8">)', r'\1' + HEAD, s, count=1)
    s = s.replace('</head>', '<link rel="stylesheet" href="ios.css"></head>', 1)
    s = s.replace('auf diesem Mac', 'auf diesem iPhone')
    s = s.replace('z. B. auf einem USB-Stick', 'z. B. in der Dateien-App oder in iCloud Drive')
    p.write_text(s, encoding='utf-8')

# Einführung und Hilfe: Texte, die nur am Mac stimmen, fürs iPhone anpassen
IPHONE_TEXTE = {
    'darstellung.js': [
        ("seg('thema', look.thema || 'creme', 'thema')", "seg('thema', look.themaWahl || look.thema || 'creme', 'thema')"),
    ],
    'beichte.js': [
        ('Dein Standort ist auf diesem Mac nicht verfügbar. Gib einen Ort ein.', 'Dein Standort ist auf diesem iPhone nicht verfügbar. Gib einen Ort ein.'),
        ('Erlaube es in den Systemeinstellungen unter Datenschutz › Ortungsdienste, oder gib einen Ort ein.', 'Erlaube es in den iPhone-Einstellungen unter Datenschutz › Ortungsdienste › Lumen, oder gib einen Ort ein.'),
    ],
    'passwoerter.html': [
        ('Die Passwörter sind auf deinem Mac verschlüsselt. Sie verlassen das Gerät nur, wenn du den Abgleich einschaltest, und dann nur verschlüsselt. Lumen bietet nach dem Anmelden das Sichern an und füllt sie auf der richtigen Seite nach Touch ID aus.', 'Die Passwörter sind auf deinem iPhone verschlüsselt. Sie verlassen das Gerät nur, wenn du den Abgleich einschaltest, und dann nur verschlüsselt. Lumen bietet nach dem Anmelden das Sichern an und füllt sie auf der richtigen Seite nach Face ID aus.'),
    ],
    'abgleich.html': [
        ('<li>Öffne Lumen auf dem iPhone: Mehr › Abgleich mit dem Mac.</li>', '<li>Öffne Lumen auf dem anderen iPhone: Mehr › Abgleich mit dem Mac.</li>'),
        ('<h1 id="qrTitel">iPhone verbinden</h1>', '<h1 id="qrTitel">Weiteres Gerät verbinden</h1>'),
    ],
    'abgleich.js': [
        ('iCloud Drive ist auf diesem Mac nicht eingeschaltet. Schalte es unter Systemeinstellungen → Apple-Account → iCloud → iCloud Drive ein.', 'iCloud Drive ist auf diesem iPhone nicht eingeschaltet. Schalte es unter Einstellungen → Apple-Account → iCloud → iCloud Drive ein.'),
    ],
    'hilfe.js': [
        ('Lumen ist schnell zu bedienen, mit Tastatur, Maus oder Trackpad.', 'Lumen ist mit wenigen Fingertipps bedient.'),
        ("['suche', 'Mit <kbd>⌘</kbd> <kbd>K</kbd> findest du jede Funktion, jede Seite und jede Einstellung.']", "['suche', 'Unter «Mehr» findest du jede Funktion. Oben kannst du suchen.']"),
        ("['leiste', 'Die Seitenleiste links zeigt, was du selbst wählst. Alles andere findest du unter «Alle Werkzeuge».']", "['leiste', 'Die Leiste unten bringt dich zu Browser, Heute, Kurse und Mehr.']"),
        ("['maus', 'Rechtsklick für Kopieren, Einsetzen, Nachschlagen und Übersetzen.']", "['maus', 'Text markieren: Lumen bietet Nachschlagen und Übersetzen an.']"),
        ("['hand', 'Mit zwei Fingern wischen: zurück und vor, auf den Tabs zum nächsten Tab.']", "['hand', 'Vom linken Rand wischen: eine Seite zurück. Im Browser vom rechten Rand: wieder vor.']"),
        ("  { k: 'mail', i: 'mail', b: 'Mail einrichten', s: 'Deine Adressen in Lumen lesen' },\n", ''),
        ("b: 'Startseite und Seitenleiste ordnen'", "b: 'Alle Werkzeuge ansehen'"),
        ("s: 'Drück ⌘ K und tipp «Wetter»'", "s: 'Unter «Mehr» oben «Wetter» tippen'"),
        ('Diese Seite findest du jederzeit unter Hilfe oder mit ⌘ K.', 'Diese Seite findest du jederzeit unter Mehr → Einführung.'),
    ],
    'hilfe.html': [
        ('<script src="hilfe.js"></script>', '<script src="hilfe-ios.js"></script><script src="hilfe.js"></script>'),
        ('Drück <kbd>⌘</kbd> <kbd>K</kbd> und tipp ein paar Buchstaben, zum Beispiel «Mail» oder «Patron». Mit der Eingabetaste öffnet sich die Seite.',
         'Tippe unten auf «Mehr» und oben ins Suchfeld, zum Beispiel «Patron». Ein Tipp auf den Eintrag öffnet die Seite.'),
        ('Klicke mit rechts auf einen Tab: Du kannst ihn anheften oder mit anderen in eine Gruppe legen. Der kleine Pfeil bei den Tabs zeigt alle offenen und kürzlich geschlossenen Seiten, mit Suche. Was du in Ruhe lesen willst, legst du mit «Später lesen» beiseite.',
         'Der Knopf mit den zwei Quadraten unten im Browser zeigt alle offenen Seiten als Karten. Dort öffnest du mit dem Plus eine neue und schliesst, was du nicht mehr brauchst. Was du in Ruhe lesen willst, legst du unter «Mehr» mit «Später lesen» beiseite.'),
        ('Ja. Öffne «Lesezeichen und Später lesen» im Menü der Seite und klicke auf «Übernehmen». Lumen findet die Browser auf deinem Computer oder liest eine exportierte Datei. Die Ordner bleiben erhalten, und im anderen Browser ändert sich nichts.',
         'Ja, über eine Datei. Exportiere die Lesezeichen im anderen Browser, öffne in Lumen «Lesezeichen» und tippe auf «Aus einer Datei übernehmen». Die Ordner bleiben erhalten. Einfacher geht es mit dem Abgleich, wenn du Lumen auch am Computer nutzt.'),
    ],
    'darstellung.html': [
        ('<div class="card"><h2>Hell oder dunkel</h2>', (Path(__file__).parent / 'iphone-stil-karte.html').read_text(encoding='utf-8') + '<div class="card"><h2>Hell oder dunkel</h2>'),
        ('<button data-v="system">Wie der Mac</button>', '<button data-v="system">Wie das iPhone</button>'),
        ('«Wie der Mac» wechselt von selbst zwischen Creme und Dunkel, so wie dein Mac eingestellt ist.', '«Wie das iPhone» wechselt von selbst zwischen Creme und Dunkel, so wie dein iPhone eingestellt ist.'),
    ],
    'uebersetzer.html': [
        # Am iPhone übersetzt Apples Übersetzung auf dem Gerät (Uebersetzen.swift), nicht Google
        ('Lumen übersetzt mit Apples Übersetzung direkt auf deinem Mac. Das Sprachpaket lädt macOS einmal von Apple, danach geht es auch ohne Internet. Dein Text verlässt den Mac nicht.',
         'Lumen übersetzt mit Apples Übersetzung direkt auf dem iPhone. Das Sprachpaket lädt iOS einmal von Apple, danach geht es auch ohne Internet.'),
        ('Übersetzt die Seite im aktiven Tab. Neu laden zeigt wieder das Original. Auch per Rechtsklick auf der Seite möglich.',
         'Übersetzt die Seite, die im Browser offen ist. Neu laden zeigt wieder das Original.'),
    ],
    'wetter.js': [
        ('in den Systemeinstellungen unter Datenschutz → Ortungsdienste', 'in den iPhone-Einstellungen unter Datenschutz → Ortungsdienste'),
    ],
    'qrseite.js': [
        # Kamera: am iPhone liest die App den Code selbst (AVFoundation)
        ("async function kameraAn() {\n", "async function kameraAn() {\n  if (window.lumenIOS) { const r = await Q('scannen'); if (r && r.text) zeigeErgebnis(r.text, 'Mit der Kamera gelesen.'); else if (r && r.fehler) keinCode(r.fehler); return; }\n"),
    ],
    'kalender.js': [
        ("'bleibt auf diesem Mac'", "'bleibt auf diesem iPhone'"),
    ],
    'kontakte.js': [
        ("'Android, Google und andere'", "'Google und andere'"),
        ("'Apple-Kontakte (iPhone, iCloud)', 'Alle Kontakte aus der Kontakte-App dieses Macs, also auch die deines iPhones über iCloud. Notizen gibt Apple nicht heraus, sie bleiben getrennt.'",
         "'iPhone-Kontakte (iCloud)', 'Alle Kontakte aus der Kontakte-App dieses iPhones, also auch die aus iCloud.'"),
        ("'Exportiere deine Kontakte auf dem Handy (Kontakte-App → Exportieren) oder unter contacts.google.com als Datei (.vcf) und wähl sie hier oder zieh sie ins Fenster. Lumen erkennt Doppelte.'",
         "'Exportiere deine Kontakte unter contacts.google.com als Datei (.vcf), leg sie in die Dateien-App und wähl sie hier. Lumen erkennt Doppelte.'"),
        (" macOS fragt einmal, ob Lumen auf deine Kontakte zugreifen darf.", " Das iPhone fragt einmal, ob Lumen deine Kontakte sehen darf."),
        ("'Nicht mit Apple-Kontakten verknüpft'", "'Nicht mit den iPhone-Kontakten verknüpft'"),
        ("'Gleicht mit Apple-Kontakten ab …'", "'Gleicht mit den iPhone-Kontakten ab …'"),
        ("'Apple-Kontakte: ' + a.fehler", "'iPhone-Kontakte: ' + a.fehler"),
        ("'Mit Apple-Kontakten verknüpft · '", "'Mit den iPhone-Kontakten verknüpft · '"),
        ("'Mit Apple-Kontakten verknüpfen'", "'Mit den iPhone-Kontakten verknüpfen'"),
        ("'Änderungen in Lumen gehen auch in die Apple-Kontakte und umgekehrt. Zuletzt abgeglichen: '", "'Änderungen in Lumen gehen auch in die iPhone-Kontakte und umgekehrt. Zuletzt abgeglichen: '"),
        ("'Lumen übernimmt neue und geänderte Apple-Kontakte, ändert dort aber nichts. Zuletzt abgeglichen: '", "'Lumen übernimmt neue und geänderte iPhone-Kontakte, ändert dort aber nichts. Zuletzt abgeglichen: '"),
        ('Die Kontakte liessen sich auf diesem Mac nicht entschlüsseln.', 'Die Kontakte liessen sich auf diesem iPhone nicht entschlüsseln.'),
        ('Alles bleibt verschlüsselt auf diesem Mac.', 'Alles bleibt verschlüsselt auf diesem iPhone.'),
    ],
    'notizen.js': [
        ('sicher auf deinem Mac.', 'sicher auf deinem iPhone.'),
    ],
    # Qualitätsprüfung 21.12.: Texte, die am iPhone nach Mac, Maus oder Tastatur klingen
    'nachschlagen.html': [
        ('Tipp: Markiere auf einer Webseite ein Wort, klicke mit der rechten Maustaste und wähle «nachschlagen».',
         'Tipp: Markiere auf einer Webseite ein Wort und wähle im Menü «In Lumen nachschlagen».'),
    ],
    'rechner.html': [
        ('Tipp: Enter rechnet aus, Esc löscht, ↑ holt die letzte Rechnung. Ein Klick auf das Ergebnis kopiert es.',
         'Tipp: Ein Tipp auf das Ergebnis kopiert es.'),
        ('title="Alles löschen (Esc)"', 'title="Alles löschen"'),
    ],
    'qr.html': [('Alles geschieht auf deinem Mac.', 'Alles geschieht auf deinem iPhone.')],
    # «Zuhause schützen» (23.12.): prüft am iPhone nur auf Tippen (Zuhause.swift), denn ein iPhone ist oft in fremden WLANs
    'zuhause.html': [
        ('Drück auf «Jetzt prüfen», sobald du mit dem WLAN zu Hause verbunden bist.', 'Tippe auf «Jetzt prüfen», sobald dein iPhone mit dem WLAN zu Hause verbunden ist.'),
        ('Drück danach oben auf «Jetzt prüfen». Lumen fragt dafür den Router nach zwei bekannten Erwachsenen-Seiten und einer harmlosen Seite. Wirkt der Filter, findet der Router die Erwachsenen-Seiten nicht mehr. Solange der Schutz eingeschaltet ist, prüft Lumen das alle drei Stunden und meldet sich, wenn der Filter zu Hause nicht mehr wirkt.',
         'Tippe danach oben auf «Jetzt prüfen». Lumen fragt dafür den Router nach zwei bekannten Erwachsenen-Seiten und einer harmlosen Seite. Wirkt der Filter, findet der Router die Erwachsenen-Seiten nicht mehr. Beim ersten Mal fragt das iPhone, ob Lumen Geräte in deinem Netzwerk finden darf. Lumen braucht das nur für die Frage an den Router. Am iPhone prüft Lumen nur, wenn du tippst, weil es oft in fremden WLANs ist.'),
        ('Auf diesem Computer schützt Lumen weiterhin wie bisher, mit oder ohne Filter im Router.', 'Auf diesem iPhone schützt Lumen weiterhin wie bisher, mit oder ohne Filter im Router.'),
        ('In Lumen schaltet die Vertrauensperson diese Seite und die regelmässige Prüfung unter <a href="#" id="zuEinst">Einstellungen › Filter › Schutz fürs ganze Zuhause</a> aus.', 'In Lumen schaltet die Vertrauensperson diese Seite unter <a href="#" id="zuEinst">Einstellungen › Mehr Schutz</a> aus.'),
        ('Dafür hilft «Privates DNS» (Android) oder die Lumen-App.', 'Dafür hilft die Lumen-App oder «Privates DNS» in den Einstellungen des Handys.'),   # Regel 2.3.10
        ('und speichert das Ergebnis nur auf diesem Computer.', 'und speichert das Ergebnis nur auf diesem iPhone.'),
    ],
    'zuhause.js': [
        ("'Der Router filtert, aber dieses Gerät kennt noch einen Namensserver, der nicht filtert. Oft ist das der IPv6-Server des Anbieters: Trag im Router auch die beiden IPv6-Adressen ein.'",
         "'Der Router filtert, aber dieses iPhone findet die Seiten auf einem anderen Weg. Oft ist das der IPv6-Server des Anbieters: Trag im Router auch die beiden IPv6-Adressen ein. Auch ein VPN oder iCloud Privat-Relay kann der Grund sein.'"),
        ("'Nur dieser Computer ist eingestellt', 'Die Filter-Adressen stehen in diesem Computer, nicht im Router. Fernseher, Konsolen und Gäste sind noch nicht geschützt.'",
         "'Auf diesem iPhone wirkt der Filter', 'Beim Router selbst konnte Lumen ihn nicht bestätigen. Prüf in Schritt 2, ob die Adressen im Router stehen. Sonst sind Fernseher, Konsolen und Gäste noch nicht geschützt.'"),
        ("'Lumen erreicht keinen Namensserver. Bist du mit dem WLAN verbunden?'", "'Verbinde dein iPhone mit dem WLAN zu Hause und tippe nochmals auf «Jetzt prüfen».'"),
        ('Die Vertrauensperson schaltet sie in den Einstellungen unter Filter ein.', 'Die Vertrauensperson schaltet sie in den Einstellungen unter «Mehr Schutz» ein.'),
        ("['Android-Handy',", "['Andere Handys',"),
        ('Fernseher mit Google TV oder Android TV (z. B. Sony, Philips)', 'Fernseher mit Google TV (z. B. Sony, Philips)'),
        ('«Router-Seite öffnen» drücken', 'Auf «Router-Seite öffnen» tippen'),
    ],
    'wetter.html': [('Der Standort bleibt auf deinem Mac;', 'Der Standort bleibt auf deinem iPhone;')],
    'qr.html#2': [('<b>Code vor die Kamera halten</b>oder ein Bild hierher ziehen, mit ⌘V einfügen', '<b>Code vor die Kamera halten</b>')],
    'qrseite.js#2': [("Lumen hat keinen Zugriff auf die Kamera. Du kannst ihn in den Systemeinstellungen unter «Datenschutz & Sicherheit» › «Kamera» erlauben.",
                      "Lumen hat keinen Zugriff auf die Kamera. Du kannst ihn in den iPhone-Einstellungen unter Lumen › Kamera erlauben.")],
    'scanner.js': [('Erlaube sie in den Systemeinstellungen unter Datenschutz › Kamera, oder wähle ein Bild oder PDF.',
                    'Erlaube sie in den iPhone-Einstellungen unter Lumen › Kamera, oder wähle ein Bild oder PDF.')],
    'karte.js': [('Erlaube es in den Systemeinstellungen unter Datenschutz › Ortungsdienste.', 'Erlaube es in den iPhone-Einstellungen unter Datenschutz › Ortungsdienste › Lumen.')],
    'rueckmeldung.html': [('Tipp für ein Bildschirmfoto: Drück ⇧⌘4 und zieh einen Rahmen. Das Bild liegt danach auf dem Schreibtisch, und du kannst es in die Mail ziehen. Lumen schickt nur, was du hier schreibst, und nur wenn du auf «Senden» klickst.',
                           'Tipp für ein Bildschirmfoto: Drück gleichzeitig die Seitentaste und die Lauter-Taste. Lumen schickt nur, was du hier schreibst, und nur wenn du auf «Senden» tippst.')],
    'dokumente.html#2': [('placeholder="Suchen (⌘F)"', 'placeholder="Suchen"')],
    'statistik.html': [('Diese Zahlen bleiben auf deinem Mac und', 'Diese Zahlen bleiben auf deinem iPhone und')],
    'haushalt.html': [('Verschlüsselt auf deinem Mac gespeichert', 'Verschlüsselt auf deinem iPhone gespeichert')],
    'haushalt.js': [('Das Haushaltsbuch liess sich mit dem Schlüsselbund dieses Macs nicht öffnen. Lumen ändert nichts an der Datei. Ein Neustart des Macs hilft oft.',
                     'Das Haushaltsbuch liess sich mit dem Schlüsselbund dieses iPhones nicht öffnen. Lumen ändert nichts an der Datei. Schliess Lumen ganz und öffne es nochmals.')],
    'dokumente.html': [('Alles bleibt auf deinem Mac.', 'Alles bleibt auf deinem iPhone.')],
    'dokumente.js': [
        ('aus der ähnlichsten Schrift auf deinem Mac.', 'aus der ähnlichsten Schrift auf deinem iPhone.'),
        ('Sie bleibt nur auf diesem Mac.', 'Sie bleibt nur auf diesem iPhone.'),
        ('Schreibe mit Maus oder Trackpad auf der Linie. Sie wird nur auf diesem Mac gespeichert.', 'Schreibe mit dem Finger auf der Linie. Sie wird nur auf diesem iPhone gespeichert.'),
    ],
    'passwoerter.html#2': [('meldest du dich mit Touch ID statt mit einem Passwort an', 'meldest du dich mit Face ID statt mit einem Passwort an')],
    'dateitresor.js#2': [('ist mit Touch ID oder deinem Code geschützt', 'ist mit Face ID oder deinem Code geschützt')],
    'scanner.js#2': [('verschlüsselt, mit Touch ID geschützt', 'verschlüsselt, mit Face ID geschützt')],
    'dokumente.js#2': [('Ziehen zum Ordnen · ⌘-Klick wählt mehrere · ⌥← → verschiebt', 'Ziehen zum Ordnen')],
    'dateitresor.js': [("t('Datei hierher ziehen')", "t('Datei hinzufügen')")],
    # Am iPhone gibt es Face ID statt Touch ID und keine ⌘-Tasten (App-Store-Prüfung 21.12.)
    'profil.html': [('Touch ID', 'Face ID'), ('Lumen prüft dein Foto mit dem Bildfilter auf dem Mac.', 'Lumen prüft dein Foto mit dem Bildfilter auf dem iPhone.')],
    'status.html': [('Schutz auf dem Mac', 'Schutz auf dem iPhone')],
    'timer.html': [('Lumen muss dafür offen sein.', 'Er kommt als Mitteilung, auch wenn Lumen geschlossen ist.')],
    'darstellung.html#2': [(' Webseiten vergrösserst du mit ⌘+ und ⌘−.', '')],
    'hilfe.html#2': [
        (r'<details><summary>Wie kommen Updates\?</summary>.*?</details>',
         '<details><summary>Wie kommen Updates?</summary><p>Neue Versionen kommen über den App Store, meist von selbst. Unter Einstellungen → Status siehst du, welche Version läuft.</p></details>'),
        (r'<details><summary>Warum öffnen Links aus anderen Apps nicht in Lumen\?</summary>.*?</details>',
         '<details><summary>Warum öffnen Links aus anderen Apps nicht in Lumen?</summary><p>Auf dem iPhone öffnen sie in Safari. Für Safari gibt es die Lumen-Sperrliste (Einstellungen → Mehr Schutz) und die Bildschirmzeit von Apple.</p></details>'),
        (r'<details><summary>Was bedeutet «Wächter antwortet nicht»\?</summary>.*?</details>\n?', ''),
        (r'<details id="tasten">.*?</details>\n?', ''), # Tastenkürzel für Tastatur und Maus
        (r'<details><summary>Lumen warnt mich vor einer Betrugsseite\. Was heisst das\?</summary>.*?</details>\n?', ''), # am iPhone warnt iOS selbst
        (r'<details><summary>Kann ich zwei Seiten nebeneinander sehen\?</summary>.*?</details>\n?', ''), # nur Mac
        ('Lumen kann sie ganz sperren (Einstellungen → Apps).', 'Sperren kann sie die Bildschirmzeit des iPhones (Mehr → Einstellungen → Ganzes iPhone schützen).'),
    ],
}
for name, pairs in IPHONE_TEXTE.items():
    p = dst / name.split('#')[0]
    s = p.read_text(encoding='utf-8')
    for a, b in pairs:
        n = re.subn(a, lambda m: b, s, flags=re.S)[1] if a.startswith('<details') else s.count(a)
        if not n:
            print('Hinweis: Text nicht gefunden in', name, ':', a[:50])
        s = re.sub(a, lambda m: b, s, flags=re.S) if a.startswith('<details') else s.replace(a, b)
    p.write_text(s, encoding='utf-8')

# Was am iPhone fehlt, kommt gar nicht erst ins Paket, statt nur versteckt zu sein (App-Store-Regeln 2.1 und 2.3.1)
def ohne_ruhende_teile():
    p = dst / 'programm.html'
    s = p.read_text(encoding='utf-8')
    for was, muster in (('Kirchenjahr «Bald»', r'\s*<div class="o bald[^"]*">.*?</div>'),
                        ('Kurse «Bald»', r'\s*<h3[^>]*>Bald</h3>\s*<div class="kgrid klein" id="baldListe">(?:\s*<div class="kk bald[^\n]*)*\s*</div>')):
        s, n = re.subn(muster, '', s, flags=re.S)
        assert n == 1 or 'baldListe' not in s and 'In Vorbereitung' not in s, 'programm.html: ' + was + ' anders aufgebaut als erwartet'
    assert 'In Vorbereitung' not in s and '>Bald<' not in s, 'programm.html: noch angekündigte Kurse enthalten'
    p.write_text(s, encoding='utf-8')
    # Werkzeuge, deren Seiten in NUR_MAC stehen, auch aus der Werkzeugliste
    p = dst / 'symbole.js'
    s = p.read_text(encoding='utf-8')
    for k in ('sprachassistent', 'sicherung'):
        s, a = re.subn(r",? ?\['" + k + r"', '[^']*'\]", '', s)
        s, b = re.subn(r"(?<=[ {])" + k + r": '[^']*',? ?", '', s)
        assert a == 1 and b == 1, 'symbole.js: Eintrag ' + k + ' nicht gefunden'
    p.write_text(s, encoding='utf-8')
ohne_ruhende_teile()

# «Ich begleite» › «Musik und Geräte»: in der iPhone-App keine Schritte für Android (App-Store-Regel 2.3.10), auch nicht im Wörterbuch
def begleiter_ohne_android():
    p, w = dst / 'begleiten-app.js', dst / 'begleiten-sprachen.js'
    s = p.read_text(encoding='utf-8')
    raus = re.search(r"[^\n]*\n  // <nicht-iphone>\n(.*?)  // </nicht-iphone>\n", s, flags=re.S)
    if not raus or s.count(", android: 'Android'") != 1:
        print('Hinweis: Teil für Android in begleiten-app.js nicht gefunden')
        return
    s = s.replace(raus.group(0), '').replace(", android: 'Android'", '')
    s, n = re.subn(r", play: 'https://support[^\n]*", '', s)
    if n != 1: print('Hinweis: Hilfeseiten für Android in begleiten-app.js nicht gefunden')
    p.write_text(s, encoding='utf-8')
    weg = tuple(_vj.dumps(x, ensure_ascii=False) + ':' for x in re.findall(r"tr\('([^']+)'", raus.group(1)) if "'" + x + "'" not in s)
    t = w.read_text(encoding='utf-8')
    w.write_text(''.join(z for z in t.splitlines(True) if not z.lstrip().startswith(weg)), encoding='utf-8')
begleiter_ohne_android()

# Notfall- und Fokus-Fenster aus dem Mac-Browser (browser.html / browser.js)
bh = (src / 'browser.html').read_text(encoding='utf-8')
ov = re.search(r'<div id="ov"[\s\S]*?</div>\n(?=<script)', bh).group(0)
bj = (src / 'browser.js').read_text(encoding='utf-8')
part = bj[bj.index('// ---------- Notfall und Fokus'):]
(dst / 'ueberlagerung.js').write_text(
    'const k = window.lumen;\nconst $ = id => document.getElementById(id);\n' + part, encoding='utf-8')
# Elemente, die es nur im Mac-Browser gibt (z. B. Notfall-Knopf in der Leiste), als leere Platzhalter
ids = set(re.findall(r"\$\('([A-Za-z0-9_-]+)'\)", part))
stubs = ''.join(f'<span id="{i}"></span>' for i in sorted(ids) if f'id="{i}"' not in ov)
ov = ov + '<div hidden>' + stubs + '</div>\n'
(dst / 'ueberlagerung.html').write_text(
    '<!doctype html><html lang="de"><head><meta charset="utf-8">' + HEAD +
    '<script src="sprache.js"></script><script src="i18n.js"></script>'   # ohne sie blieb Notfall in jeder Sprache deutsch (23.12.)
    '<title>Lumen</title><link rel="stylesheet" href="style.css"><link rel="stylesheet" href="browser.css">'
    '<link rel="stylesheet" href="helfer.css"><link rel="stylesheet" href="erste-hilfe.css"><link rel="stylesheet" href="ios.css"></head><body class="ov-page">\n' + ov +
    '<script src="verses.js"></script><script src="sos.js"></script><script src="helfer.js"></script><script src="erste-hilfe.js"></script><script src="bewegung.js"></script><script src="motivation.js"></script>'
    '<script src="sichern.js"></script><script src="ueberlagerung.js"></script><script src="look.js"></script>\n</body></html>\n', encoding='utf-8')

# Haushaltsbuch: Logik (lib/haushalt.js) und Befehle (aus main.js) für JavaScriptCore in der iPhone-App
def haushalt_werk():
    m = (src.parent / 'main.js').read_text(encoding='utf-8')
    t = m[m.index("const hbLib = require('./lib/haushalt');"):m.index("// ---------- Nachschlagen und Übersetzen")]
    t = t.replace("const hbLib = require('./lib/haushalt');", "const hbLib = module.exports;")
    la, lb = t.index("const hbLoad = () => {"), t.index("const hbKatIds")
    t = t[:la] + """const hbLoad = () => {
  if (hb) return hb;
  const r = __lesen(); // { daten, fehler } von der iPhone-App (entschlüsselt)
  hbFehler = !!(r && r.fehler);
  hb = hbLib.bereinigen(r && r.daten);
  return hb;
};
const hbSave = () => { if (!hbFehler) __schreiben(JSON.stringify(hb)); };
""" + t[lb:]
    t = t.replace("ipcMain.handle('haushalt', async (e, cmd, arg) => {\n  if (!(e.sender.getURL() || '').startsWith('lumen://app/haushalt')) return null;\n", "var HB = {};\nHB.handle = (cmd, arg) => {\n")
    ia, ib = t.index("  if (cmd === 'importWaehlen') {"), t.index("  if (cmd === 'importSpalten'")
    t = t[:ia] + """  if (cmd === 'importText' && arg && typeof arg.text === 'string') { // Datei hat die iPhone-App gewählt
    if (arg.text.length > 5e6) return { fehler: 'Die Datei ist zu gross.' };
    const zeilen = hbLib.csvZerlegen(arg.text), map = hbLib.csvErkennen(zeilen);
    hbImport = { zeilen, name: String(arg.name || '') };
    return { name: hbImport.name, kopf: map.kopf >= 0 ? zeilen[map.kopf] : (zeilen[0] || []).map((_, i) => 'Spalte ' + (i + 1)), beispiel: zeilen.slice(map.kopf + 1, map.kopf + 4), map, vorschau: hbLib.csvVorschau(a, zeilen, map) };
  }
""" + t[ib:]
    ea = t.index("  if (cmd === 'export' && arg) {"); eb = t.index("  return null;\n});", ea)
    t = t[:ea] + """  if (cmd === 'exportText' && arg) { // die iPhone-App sichert den Text als Datei
    const von = /^\\d{4}(-\\d{2})?$/.test(arg.von || '') ? arg.von : '0000', bis = /^\\d{4}(-\\d{2})?$/.test(arg.bis || '') ? arg.bis + '-99' : '9999';
    return { name: 'Haushaltsbuch ' + String(arg.name || von).replace(/[\\/\\\\:*?"<>|]+/g, ' ') + '.csv', text: hbLib.csvExport(a, von, bis) };
  }
  return null;
};
"""
    for x in ['ipcMain', 'dialog', 'BrowserWindow', 'require(', 'safeStorage']:
        assert x not in t, 'Haushaltsbuch: unbekannter Aufbau in main.js (' + x + ')'
    lib = (src.parent / 'lib' / 'haushalt.js').read_text(encoding='utf-8')
    lib = lib.replace("const crypto = require('crypto');",
        "const crypto = { randomBytes: n => ({ toString: () => __zufall(n) }), createHash: () => { let s = ''; const h = { update: x => { s += x; return h; }, digest: () => __sha256(s) }; return h; } };")
    assert 'require(' not in lib, 'lib/haushalt.js: unbekannter Aufbau'
    (dst / 'haushalt-werk.js').write_text(
        '// Haushaltsbuch am iPhone: gleiche Logik wie am Mac (lib/haushalt.js + Befehle aus main.js).\n'
        '// Erzeugt von Werkzeuge/mac-seiten-uebernehmen.py, nicht von Hand ändern.\n'
        'var module = { exports: {} };\n' + lib + '\n' + t, encoding='utf-8')
haushalt_werk()
# Kontakte: Logik (lib/kontakte.js) für JavaScriptCore; die Befehle stehen in Web/kontakte-werk.js (iPhone-eigen)
def kontakte_lib():
    lib = (src.parent / 'lib' / 'kontakte.js').read_text(encoding='utf-8')
    lib = lib.replace("const crypto = require('crypto');",
        "const crypto = { randomBytes: n => ({ toString: () => __zufall(n) }) };\n"
        "const __u8 = s => Array.from(unescape(encodeURIComponent(s)), c => c.charCodeAt(0));\n"
        "const Buffer = { from: (x, enc) => typeof x === 'string' ? __u8(x) : { toString: e => { const t = String.fromCharCode.apply(null, x); if (e === 'latin1') return t; try { return decodeURIComponent(escape(t)); } catch (_) { return t; } } },\n"
        "  byteLength: s => __u8(s).length };")
    assert 'require(' not in lib, 'lib/kontakte.js: unbekannter Aufbau'
    (dst / 'kontakte-lib.js').write_text(
        '// Kontakte am iPhone: gleiche Logik wie am Mac (lib/kontakte.js).\n'
        '// Erzeugt von Werkzeuge/mac-seiten-uebernehmen.py, nicht von Hand ändern.\n'
        'var module = { exports: {} };\n' + lib + '\nvar ktLib = module.exports;\n', encoding='utf-8')
kontakte_lib()
# Schutz-Abgleich: gleiche Regeln wie am Mac (lib/schutz-abgleich.js, strenger sofort, lockern mit Passwort)
def schutz_abgleich_lib():
    lib = (src.parent / 'lib' / 'schutz-abgleich.js').read_text(encoding='utf-8')
    assert 'require(' not in lib, 'lib/schutz-abgleich.js: unbekannter Aufbau'
    (dst / 'schutz-abgleich-lib.js').write_text(
        '// Schutz-Abgleich am iPhone: gleiche Regeln wie am Mac (lib/schutz-abgleich.js).\n'
        '// Erzeugt von Werkzeuge/mac-seiten-uebernehmen.py, nicht von Hand ändern.\n'
        'var SA = (function () { var module = { exports: {} };\n' + lib + '\nreturn module.exports; })();\n', encoding='utf-8')
schutz_abgleich_lib()
# Mein Tagesablauf: gleiche Regeln wie am Mac (Tagesablauf.swift)
def tagesablauf_lib():
    lib = (src.parent / 'lib' / 'tagesablauf.js').read_text(encoding='utf-8')
    assert 'require(' not in lib, 'lib/tagesablauf.js: unbekannter Aufbau'
    (dst / 'tagesablauf-lib.js').write_text(
        '// Mein Tagesablauf am iPhone: gleiche Regeln wie am Mac (lib/tagesablauf.js).\n'
        '// Erzeugt von Werkzeuge/mac-seiten-uebernehmen.py, nicht von Hand ändern.\n'
        'var TA = (function () { var module = { exports: {} };\n' + lib + '\nreturn module.exports; })();\n', encoding='utf-8')
tagesablauf_lib()
# Meine Routinen: gleiche Regeln wie am Mac (Routinen.swift)
def routinen_lib():
    lib = (src.parent / 'lib' / 'routinen.js').read_text(encoding='utf-8')
    assert 'require(' not in lib, 'lib/routinen.js: unbekannter Aufbau'
    (dst / 'routinen-lib.js').write_text(
        '// Meine Routinen am iPhone: gleiche Regeln wie am Mac (lib/routinen.js).\n'
        '// Erzeugt von Werkzeuge/mac-seiten-uebernehmen.py, nicht von Hand ändern.\n'
        'var RR = (function () { var module = { exports: {} };\n' + lib + '\nreturn module.exports; })();\n', encoding='utf-8')
routinen_lib()
# Mitteilungen und Wochenplan: gleiche Regeln wie am Mac (Mitteilungsplan.swift)
def mitteilungen_lib():
    lib = (src.parent / 'lib' / 'mitteilungen.js').read_text(encoding='utf-8')
    assert 'require(' not in lib, 'lib/mitteilungen.js: unbekannter Aufbau'
    (dst / 'mitteilungen-lib.js').write_text(
        '// Mitteilungen und Zeiten am iPhone: gleiche Regeln wie am Mac (lib/mitteilungen.js).\n'
        '// Erzeugt von Werkzeuge/mac-seiten-uebernehmen.py, nicht von Hand ändern.\n'
        'var MT = (function () { var module = { exports: {} };\n' + lib + '\nreturn module.exports; })();\n', encoding='utf-8')
mitteilungen_lib()
# Passwörter: gleiche Hauptadressen und gleiches Zusammenführen von Doppelten wie am Mac (Passwoerter.swift, abgleich-werk.js)
def passwort_lib():
    lib = src.parent / 'lib'
    psl, haupt, dopp = ((lib / n).read_text(encoding='utf-8') for n in ('psl-bundle.js', 'hauptadresse.js', 'passwort-doppelt.js'))
    a = "require('./psl-bundle')"
    assert haupt.count(a) == 1, 'lib/hauptadresse.js: unbekannter Aufbau'
    haupt = haupt.replace(a, 'PSL')
    assert not any('require(' in x for x in (psl, haupt, dopp)), 'Passwort-Regeln: unbekannter Aufbau'
    teil = lambda name, js: 'var ' + name + ' = (function () { var module = { exports: {} };\n' + js + '\nreturn module.exports; })();\n'
    (dst / 'passwort-lib.js').write_text(
        '// Passwort-Regeln am iPhone: gleich wie am Mac (lib/hauptadresse.js, lib/passwort-doppelt.js, lib/psl-bundle.js).\n'
        '// Erzeugt von Werkzeuge/mac-seiten-uebernehmen.py, nicht von Hand ändern.\n'
        + teil('PSL', psl) + teil('HA', haupt) + teil('PD', dopp), encoding='utf-8')
passwort_lib()
# Dateitresor: Prüf- und Suchlogik (lib/dateitresor.js) für JavaScriptCore; Dateien und Schlüssel verwaltet Swift
def dateitresor_lib():
    lib = (src.parent / 'lib' / 'dateitresor.js').read_text(encoding='utf-8')
    for a, b in [("const fs = require('fs');", 'const fs = {};'), ("const path = require('path');", 'const path = {};'),
                 ("const crypto = require('crypto');", 'const crypto = { randomBytes: n => ({ toString: () => __zufall(n) }) };'),
                 ("const MAGIC = Buffer.from('LDT1');", "const MAGIC = 'LDT1';")]:
        assert a in lib, 'lib/dateitresor.js: unbekannter Aufbau (' + a + ')'
        lib = lib.replace(a, b)
    assert 'require(' not in lib, 'lib/dateitresor.js: unbekannter Aufbau'
    (dst / 'dateitresor-lib.js').write_text(
        '// Dateitresor am iPhone: gleiche Prüf- und Suchlogik wie am Mac (lib/dateitresor.js).\n'
        '// Erzeugt von Werkzeuge/mac-seiten-uebernehmen.py, nicht von Hand ändern.\n'
        'var module = { exports: {} };\n' + lib + '\nvar dtLib = module.exports;\n', encoding='utf-8')
dateitresor_lib()
# pdf.js bringt eigenen Code zum Entschlüsseln geschützter PDFs mit (AES, RC4). Am iPhone soll nur Apples eigene Verschlüsselung laufen
# (Exportbestimmungen, Frankreich): Der Teil fällt weg, geschützte PDFs entschlüsselt iOS (PDFWerk.lesbar). MD5 bleibt, nur als Prüfsumme.
def pdfjs_ohne_verschluesselung():
    p = dst / 'pdfjs' / 'pdf.worker.min.mjs'
    s = p.read_text(encoding='utf-8')
    marken = ['class ARCFourCipher{', 'const $n=function calculateMD5Closure(', 'class Word64{', 'class CipherTransformFactory{', 'function decodeString(e){']
    orte = [s.find(m) for m in marken]
    assert all(s.count(m) == 1 for m in marken) and orte == sorted(orte), 'pdf.js ist anders aufgebaut als erwartet, bitte den Schnitt anpassen'
    rc4, md5, wort64, _, ende = orte
    s = s[:rc4] + s[md5:wort64] + 'class CipherTransformFactory{constructor(){throw new PasswordException("No password given",1)}}' + s[ende:]
    for rest in ('ARCFour', 'AESBase', 'AES128Cipher', 'AES256Cipher', 'calculateSHA', 'PDF17', 'PDF20', 'NullCipher'):
        assert rest not in s, 'pdf.js: noch Verschlüsselung enthalten: ' + rest
    p.write_text(s, encoding='utf-8')
pdfjs_ohne_verschluesselung()
# Texterkennung: am iPhone Apple Vision statt Tesseract (kein 15-MB-Sprachpaket)
shutil.copy(Path(__file__).parent / 'ocr-ios.js', dst / 'ocr.js')
# Diktieren: am iPhone übernimmt das Mikrofon der Tastatur (Apple-Diktat, läuft auf dem iPhone); Lumens eigener Knopf entfällt
(dst / 'diktat.js').write_text('// Am iPhone diktierst du mit dem Mikrofon der Tastatur (Apple-Diktat). Lumens eigener Diktier-Knopf ist nur am Mac.\n', encoding='utf-8')
print('Übernommen nach', dst)

# ---------- Datenschutz-Seite am iPhone: nur Mac und iPhone nennen (App-Store-Regel 2.3.10) ----------
# Ganze Abschnitte (Android, Chrome-Erweiterung) fallen weg, einzelne Satzteile werden ersetzt. Weil die Wörterbücher
# (Web/i18n/*.json) den deutschen Text als Schlüssel nehmen, bekommen geänderte Sätze ihre Übersetzung gleich mit:
# derselbe Satzteil wird in fr/it/en ersetzt (Muster mit «re:» davor sind reguläre Ausdrücke).
def ersetzen_uebersetzt(datei, paare):
    p = dst / datei
    s = p.read_text(encoding='utf-8')
    dicts = {l: _j.loads((dst / 'i18n' / (l + '.json')).read_text(encoding='utf-8')) for l in ('fr', 'it', 'en')}
    def rep(text, alt, neu):
        if alt.startswith('re:'):
            return re.subn(alt[3:], lambda m: neu, text)
        return text.replace(alt, neu), text.count(alt)
    for de_alt, de_neu, spr in paare:
        s, n = rep(s, de_alt, de_neu)
        if not n:
            print('Hinweis: Text nicht gefunden in', datei, ':', de_alt[:60])
            continue
        for l, d in dicts.items():
            l_alt, l_neu = spr.get(l, (de_alt, de_neu))
            for k in [k for k in d if rep(k, de_alt, de_neu)[1]]:
                v, m = rep(d[k], l_alt, l_neu)
                if not m:
                    print('Hinweis: Übersetzung', l, 'ohne', l_alt[:40], 'in', k[:50])
                d[rep(k, de_alt, de_neu)[0]] = v
    p.write_text(s, encoding='utf-8')
    for l, d in dicts.items():
        (dst / 'i18n' / (l + '.json')).write_text(_j.dumps(d, ensure_ascii=False, indent=0), encoding='utf-8')

def datenschutz_iphone():
    p = dst / 'datenschutz.html'
    s = p.read_text(encoding='utf-8')
    # Abschnitte 9 (Android) und 10 (Chrome-Erweiterung) samt Inhaltsverzeichnis weg, danach neu nummerieren
    for nr in ('9', '10'):
        s, a = re.subn(r'<a href="#s' + nr + r'"><b>' + nr + r'</b>[^<]*</a>', '', s)
        s, b = re.subn(r'<section class="abs" id="s' + nr + r'">.*?</div></section>\n?', '', s, flags=re.S)
        assert a == 1 and b == 1, 'datenschutz.html: Abschnitt ' + nr + ' nicht gefunden'
    for alt, neu in (('11', '9'), ('12', '10'), ('13', '11'), ('14', '12')):
        s = s.replace(f'<a href="#s{alt}"><b>{alt}</b>', f'<a href="#s{alt}"><b>{neu}</b>')
        s = s.replace(f'id="s{alt}"><div class="nr">{alt}</div>', f'id="s{alt}"><div class="nr">{neu}</div>')
    # Zeilen, die es nur am Mac gibt (am iPhone steht das Eigene in Abschnitt 8)
    for anfang in ('Apple-Kalender (nur wenn', 'Apple-Kontakte (nur wenn du sie in Lumen', 'Mikrofon beim Diktieren', 'Mikrofon beim Sprachassistenten',
                   'Kamera beim Scannen von Dokumenten', 'Touch ID und eigener Code', 'Administrator-Recht abgeben',
                   'Laufende Programme', 'Unbekannte Browser, VPN', 'Erstes Öffnen der Mac-App',
                   'Schutz fürs ganze Zuhause', 'Termine in einem Apple-Kalender',
                   'Apple-Kontakte (nur wenn du sie verknüpfst)', 'Älterer Tagebuch-Abgleich'):
        s, n = re.subn(r'<tr>\s*<td>' + re.escape(anfang) + r'.*?</tr>\s*', '', s, flags=re.S)
        if n != 1: print('Hinweis: Mac-Zeile nicht genau einmal gefunden:', anfang, n)
    # Speicherort am Mac und Schlüssel am Mac: am iPhone ein eigener Satz (Übersetzung in mac-app/i18n)
    s, n = re.subn(r'<p>Lumen speichert seine Daten in deinem Benutzerordner.*?</p>', '<p>Am iPhone liegen alle Daten im geschützten Bereich der App. Die Tabelle beschreibt Lumen am Mac; was am iPhone anders ist, steht in Abschnitt 8.</p>', s, flags=re.S)
    if n != 1: print('Hinweis: Absatz Speicherort nicht gefunden')
    s, n = re.subn(r'<p><strong>Zum Schlüssel am Mac:</strong>.*?</p>\s*', '', s, flags=re.S)
    if n != 1: print('Hinweis: Absatz «Zum Schlüssel am Mac» nicht gefunden')
    # Zeile «Windows Hello» und Windows-Ordner
    s, n = re.subn(r'<tr>\s*<td>Windows Hello für private Bereiche \(Windows\)</td>.*?</tr>\s*', '', s, flags=re.S)
    if not n: print('Hinweis: Zeile Windows Hello nicht gefunden')
    s, n = re.subn(r'<tr>\s*<td>Installieren unter Windows \(SmartScreen\)</td>.*?</tr>\s*', '', s, flags=re.S)
    if not n: print('Hinweis: Zeile Installieren unter Windows nicht gefunden')
    s = re.sub(r', unter Windows (?:unter|in) <code>[^<]*</code>', '', s)
    p.write_text(s, encoding='utf-8')
    ersetzen_uebersetzt('datenschutz.html', [
        ('für Mac, Windows, iPhone, iPad und Android', 'für Mac, iPhone und iPad', {
            'en': ('for Mac, Windows, iPhone, iPad and Android', 'for Mac, iPhone and iPad'), 'fr': ('pour Mac, Windows, iPhone, iPad et Android', 'pour Mac, iPhone et iPad'),
            'it': ('per Mac, Windows, iPhone, iPad e Android', 'per Mac, iPhone e iPad')}),
        (', die <strong>Lumen-Chrome-Erweiterung</strong>', '', {
            'en': (', the <strong>Lumen Chrome extension</strong>', ''), 'fr': (', à l’<strong>extension Chrome Lumen</strong>', ''),
            'it': (', per l’<strong>estensione Chrome di Lumen</strong>', '')}),
        ('(Mac, Windows, iPhone, Android)', '(Mac, iPhone)', {}),
        ('(Mac, Windows, iPhone und Android)', '(Mac und iPhone)', {
            'en': ('(Mac, Windows, iPhone and Android)', '(Mac and iPhone)'), 'fr': ('(Mac, Windows, iPhone et Android)', '(Mac et iPhone)'),
            'it': ('(Mac, Windows, iPhone e Android)', '(Mac e iPhone)')}),
        ('Touch ID, Face ID, Windows Hello, Fingerabdruck oder', 'Touch ID, Face ID oder', {
            'en': ('Touch ID, Face ID, Windows Hello, fingerprint or', 'Touch ID, Face ID or'), 'fr': ('Touch ID, Face ID, Windows Hello, l’empreinte digitale ou', 'Touch ID, Face ID ou'),
            'it': ('Touch ID, Face ID, Windows Hello, impronta digitale o', 'Touch ID, Face ID o')}),
        ('App Store und Google Play', 'App Store', {
            'en': ('App Store and Google Play', 'App Store'), 'fr': ('App Store et Google Play', 'App Store'), 'it': ('App Store e Google Play', 'App Store')}),
        ('über den App Store von Apple oder über Google Play beziehst', 'über den App Store von Apple beziehst', {
            'en': ('from Apple’s App Store or from Google Play', 'from Apple’s App Store'), 'fr': ('via l’App Store d’Apple ou Google Play', 'via l’App Store d’Apple'),
            'it': ('dall’App Store di Apple o da Google Play', 'dall’App Store di Apple')}),
        ('Apple und Google sind für Lumen und seinen Support nicht verantwortlich', 'Apple ist für Lumen und seinen Support nicht verantwortlich', {
            'en': ('Apple and Google are not responsible', 'Apple is not responsible'), 'fr': ('Apple et Google ne sont pas responsables', 'Apple n’est pas responsable'),
            'it': ('Apple e Google non sono responsabili', 'Apple non è responsabile')}),
        ('re:\\s*\\(unter Windows über «iCloud für Windows»\\)', '', {
            'en': ('re:\\s*\\(on Windows via “iCloud for Windows”\\)', ''), 'fr': ('re:\\s*\\(sous Windows via «\\s*iCloud pour Windows\\s*»\\)', ''),
            'it': ('re:\\s*\\(su Windows tramite «iCloud per Windows»\\)', '')}),
        (', auf Android zusätzlich TensorFlow Lite', '', {
            'en': (', and TensorFlow Lite on Android', ''), 'fr': (', et TensorFlow Lite sur Android', ''), 'it': (', e su Android TensorFlow Lite', '')}),
        (', auf Android alle sechs Stunden', '', {
            'en': (', every six hours on Android', ''), 'fr': (', toutes les six heures sur Android', ''), 'it': (', ogni sei ore su Android', '')}),
        ('Betrugsseiten am Mac und unter Windows (', 'Betrugsseiten am Mac (', {
            'en': ('scam sites on Mac and Windows (', 'scam sites on Mac ('), 'fr': ('connus sur Mac et Windows (', 'connus sur Mac ('), 'it': ('noti su Mac e Windows (', 'noti su Mac (')}),
        (', unter Windows mit der Datenverschlüsselung von Windows', '', {
            'en': ('; on Windows with Windows data encryption', ''), 'fr': (', sous Windows avec le chiffrement des données de Windows', ''),
            'it': (', su Windows con la crittografia dei dati di Windows', '')}),
        ('re:;\\s*Windows:\\s*BitLocker oder Geräteverschlüsselung', '', {
            'en': ('re:;\\s*Windows:\\s*BitLocker or device encryption', ''), 'fr': ('re:\\s*;\\s*Windows\\s*:\\s*BitLocker ou chiffrement de l’appareil', ''),
            'it': ('re:;\\s*Windows:\\s*BitLocker o crittografia del dispositivo', '')}),
        ('re:,? bzw\\. (?:mit )?der Datenverschlüsselung von Windows', '', {
            'en': ('re:,? (?:or|and) (?:by |with )?Windows data (?:encryption|protection)', ''),
            'fr': ('re:,? ou (?:par |avec )?le chiffrement des données de Windows', ''),
            'it': ('re:,? (?:o|oppure) (?:dalla |con la |la )?(?:crittografia|cifratura) dei dati di Windows', '')}),
        ('re:\\.\\s*Unter Windows: Google Übersetzer', '', {
            'en': ('re:\\.\\s*On Windows: Google Translate', ''), 'fr': ('re:\\.\\s*Sous Windows\\s*: Google Traduction', ''),
            'it': ('re:\\.\\s*Su Windows: Google Traduttore', '')}),
        ('re:\\.\\s*Unter Windows erfährt Google die Adresse der Seite oder den Text, den du übersetzen lässt', '', {
            'en': ('re:\\.\\s*On Windows, Google learns the address of the page or the text you have translated', ''),
            'fr': ('re:\\.\\s*Sous Windows, Google apprend l’adresse de la page ou le texte que tu fais traduire', ''),
            'it': ('re:\\.\\s*Su Windows Google viene a sapere l’indirizzo della pagina o il testo che fai tradurre', '')}),
        ('liegt am Mac und unter Windows nur für', 'liegt am Mac nur für', {
            'en': ('on Mac and Windows, readable', 'on the Mac, readable'), 'fr': ('sur Mac et Windows dans la zone', 'sur Mac dans la zone'), 'it': ('su Mac e Windows nell’area', 'su Mac nell’area')}),
        # Der Absatz «Zum Schlüssel am Mac» fehlt am iPhone: Verweise darauf weg
        ('re:,\\s*siehe unten', '', {'en': ('re:,\\s*see below', ''), 'fr': ('re:,\\s*voir ci-dessous', ''), 'it': ('re:,\\s*vedi sotto', '')}),
        ('durch macOS bzw. Windows', 'durch macOS bzw. iOS', {
            'en': ('macOS or Windows', 'macOS or iOS'), 'fr': ('macOS ou Windows', 'macOS ou iOS'), 'it': ('macOS o Windows', 'macOS o iOS')}),
    ])
    rest = re.findall(r'[^.>]{0,60}\b(?:Windows|Android)\b[^.<]{0,60}', p.read_text(encoding='utf-8'))
    rest = [x for x in rest if 'Firebase' not in x]  # Handy der Vertrauensperson (Begleiter) darf Android sein
    if rest: print('Hinweis: datenschutz.html nennt noch Windows/Android:', [x.strip()[:80] for x in rest])
datenschutz_iphone()

# Übersetzungen für Texte, die oben nur «Mac» gegen «iPhone» tauschen (21.12.): sonst fehlen sie in fr/it/en
# und erscheinen deutsch. Texte mit anderem Inhalt brauchen einen Eintrag in iphone-texte.txt.
def mac_zu_iphone_uebersetzungen():
    paare = [('auf diesem Mac', 'auf diesem iPhone'), ('z. B. auf einem USB-Stick', 'z. B. in der Dateien-App oder in iCloud Drive')]
    for ps in IPHONE_TEXTE.values():
        paare += ps
    tausch = {
        'en': [(r'\bMac\b', 'iPhone')],
        'fr': [(r'\bce Mac\b', 'cet iPhone'), (r'\bdu Mac\b', 'de l’iPhone'), (r'\ble Mac\b', 'l’iPhone'), (r'\bMac\b', 'iPhone')],
        'it': [(r'\bquesto Mac\b', 'questo iPhone'), (r'\bsul Mac\b', 'sull’iPhone'), (r'\bil Mac\b', 'l’iPhone'), (r'\bdel Mac\b', 'dell’iPhone'), (r'\bMac\b', 'iPhone')],
    }
    mac = {l: _j.loads((src.parent / 'i18n' / (l + '.json')).read_text(encoding='utf-8')) for l in tausch}
    fehlt = 0
    seiten = ''.join(f.read_text(encoding='utf-8', errors='ignore') for f in dst.iterdir() if f.suffix in ('.html', '.js'))
    for l, w in tausch.items():
        pfad = dst / 'i18n' / (l + '.json'); d = _j.loads(pfad.read_text(encoding='utf-8'))
        for k, v in mac[l].items():
            nk = k
            for a, b in paare:
                nk = re.sub(a, lambda m: b, nk, flags=re.S) if a.startswith('<details') else nk.replace(a, b)
            if nk == k or nk in d:
                continue
            if nk == re.sub(r'\bMac\b', 'iPhone', k.replace('Touch ID', 'Face ID')):
                v = v.replace('Touch ID', 'Face ID')
                for x, y in w: v = re.sub(x, y, v)
                d[nk] = v
            elif l == 'en' and nk in seiten:
                fehlt += 1
                print('Hinweis: Übersetzung fehlt (iphone-texte.txt):', nk[:80])
        pfad.write_text(_j.dumps(d, ensure_ascii=False, indent=0), encoding='utf-8')
mac_zu_iphone_uebersetzungen()
