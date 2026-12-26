#!/usr/bin/env python3
"""Bereitet den Android-Bau vor: übernimmt die Seiten und die Logik der Mac-App (mac-app/)
und legt nodejs-mobile (libnode.so) an die richtige Stelle.

Aufruf: python3 werkzeuge/vorbereiten.py <ordner-mit-nodejs-mobile-paket> [node_modules-ordner]
        python3 werkzeuge/vorbereiten.py --liste   (nur die Dateiliste neu schreiben)
Das Paket kommt aus «npm pack nodejs-mobile-react-native» (Ordner package/android/libnode).
"""
import json, os, re, shutil, sys

HIER = os.path.dirname(os.path.abspath(__file__))
ANDROID = os.path.dirname(HIER)
REPO = os.path.dirname(ANDROID)
MAC = os.path.join(REPO, 'mac-app')
MAIN = os.path.join(ANDROID, 'app', 'src', 'main')
ASSETS = os.path.join(MAIN, 'assets')
HOST = 'app.lumen.internal'
# pdf.js braucht Neuerungen, die eine ältere «Android System WebView» (vor 2024) noch nicht kennt; auch im eigenen Worker
PDF_AELTER = ('if(!Promise.withResolvers)Promise.withResolvers=function(){let resolve,reject;const promise=new this((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}};'
    'if(!Promise.try)Promise.try=function(f,...a){return new this(r=>r(f(...a)))};'
    'if(!AbortSignal.any)AbortSignal.any=l=>{const c=new AbortController();for(const s of l){if(s.aborted){c.abort(s.reason);break}s.addEventListener("abort",()=>c.abort(s.reason),{once:true,signal:c.signal})}return c.signal};\n')

def text_anpassen(name, s):
    """Lumen-Adressen (lumen://app/…) auf die Android-Adresse umstellen."""
    s = s.replace('lumen://app/', 'https://%s/' % HOST)
    s = s.replace(r'lumen:\/\/app\/', r'https:\/\/app\.lumen\.internal\/')
    if name.endswith('.html'):
        s = re.sub(r'(?<![\w/])lumen:(?!//)', 'https://%s' % HOST, s)
    if name == 'ui-preload.js':
        s = s.replace("location.protocol === 'lumen:' && location.host === 'app'", "location.host === '%s'" % HOST)
        s = s.replace("location.protocol !== 'lumen:'", "location.host !== '%s'" % HOST)
    if name == 'content-preload.js':
        # Auf Android läuft das Preload in derselben Welt wie die Seite: den Schatten-Teil sofort aufrufen statt als Text einspielen
        alt = 'webFrame.executeJavaScript("(" + require_schatten().toString() + ")(" + JSON.stringify(schattenCss) + ")");'
        assert alt in s, 'content-preload.js hat sich geändert (Schatten-Teil)'
        s = s.replace(alt, 'require_schatten()(schattenCss);')
        # Lumen-Seiten sind auf Android https-Seiten: die Webseiten-Teile dort nicht ausführen
        s = s.replace('/^https?:$/.test(location.protocol)', "(/^https?:$/.test(location.protocol) && location.host !== '%s')" % HOST)
        s = s.replace('/^https:$/.test(location.protocol)', "(/^https:$/.test(location.protocol) && location.host !== '%s')" % HOST)
    if name in ('pdf.min.mjs', 'pdf.worker.min.mjs'):
        s = PDF_AELTER + s
    return s

def ui_kopieren():
    ziel = os.path.join(ASSETS, 'ui')
    for wurzel, ordner, dateien in os.walk(os.path.join(MAC, 'ui')):
        rel = os.path.relpath(wurzel, os.path.join(MAC, 'ui'))
        os.makedirs(os.path.join(ziel, rel), exist_ok=True)
        for d in dateien:
            q, z = os.path.join(wurzel, d), os.path.join(ziel, rel, d)
            if d.endswith(('.html', '.js', '.mjs', '.css')) and os.path.getsize(q) < 8_000_000:
                with open(q, encoding='utf-8') as f: s = f.read()
                with open(z, 'w', encoding='utf-8') as f: f.write(text_anpassen(d, s))
            else:
                shutil.copyfile(q, z)

def einfuehrung():
    """Die Einführung zeigt auf Android ein Handy statt eines Laptops: eigene Texte und Bilder, ohne die vom Mac."""
    ui = os.path.join(ASSETS, 'ui')
    shutil.rmtree(os.path.join(ui, 'einf-mac')); os.remove(os.path.join(ui, 'einfuehrung-mac.js'))
    quelle = os.path.join(ANDROID, 'einf-android')
    if os.path.isdir(quelle): shutil.copytree(quelle, os.path.join(ui, 'einf-android'))
    alt = '<script src="einf-mac/stellen.js"></script><script src="einfuehrung-mac.js"></script>'
    with open(os.path.join(ui, 'hilfe.html'), encoding='utf-8') as f: s = f.read()
    assert s.count(alt) == 1, 'hilfe.html hat sich geändert (Einführung)'
    with open(os.path.join(ui, 'hilfe.html'), 'w', encoding='utf-8') as f: f.write(s.replace(alt, alt.replace('-mac', '-android')))

def kanaele():
    """Welche Kanäle Webseiten benutzen dürfen: nur die, die das Webseiten-Preload selbst braucht."""
    with open(os.path.join(MAC, 'ui', 'content-preload.js'), encoding='utf-8') as f: s = f.read()
    web = set(re.findall(r'ipcRenderer\d*\.(?:invoke|send|sendSync)\(\s*["\']([^"\']+)["\']', s))
    sync = set(re.findall(r'ipcRenderer\d*\.sendSync\(\s*["\']([^"\']+)["\']', s))
    # Weitere Kanäle des Webseiten-Preloads, die über Variablen laufen (Passwörter, Gesten, Video-Prüfung)
    web |= {'pw', 'pf', 'geste', 'geste-zoom', 'videopruefung', 'videosperre', 'ytfrei-ist', 'ytfrei', 'kf', 'classified'}
    sync |= {'geste', 'videopruefung', 'ytfrei-ist', 'suchpruefung'}
    with open(os.path.join(ASSETS, 'android', 'kanaele.json'), 'w') as f:
        json.dump({'web': sorted(web), 'sync': sorted(sync)}, f, indent=1)
    return web, sync

def node_projekt():
    ziel = os.path.join(ASSETS, 'node')
    liste = []
    def kopiere(q, rel):
        z = os.path.join(ziel, rel)
        os.makedirs(os.path.dirname(z), exist_ok=True)
        shutil.copyfile(q, z)
        liste.append(rel)
    for d in os.listdir(os.path.join(ANDROID, 'node')):
        if d.endswith('.js') and d != 'main-android.js': kopiere(os.path.join(ANDROID, 'node', d), d)
    kopiere(os.path.join(MAC, 'main.js'), 'mac/main.js')
    # Android-Ergänzungen im selben Bereich wie main.js (ersetzt einzelne Funktionen)
    with open(os.path.join(ziel, 'mac', 'main.js'), 'a', encoding='utf-8') as f, open(os.path.join(ANDROID, 'node', 'main-android.js'), encoding='utf-8') as g:
        f.write(g.read())
    kopiere(os.path.join(MAC, 'package.json'), 'mac/package.json')
    for teil in ('lib', 'data', 'i18n'):  # i18n: Wörterbücher fr/it/en (lib/i18n.js)
        for wurzel, _, dateien in os.walk(os.path.join(MAC, teil)):
            for d in dateien:
                q = os.path.join(wurzel, d)
                kopiere(q, os.path.join('mac', os.path.relpath(q, MAC)))
    # Skripte aus ui/, die main.js selbst lädt (require oder lesen), z. B. assistent-kern.js, anlaufstellen-daten.js
    with open(os.path.join(MAC, 'main.js'), encoding='utf-8') as f: mjs = f.read()
    ui_js = {d if d.endswith('.js') else d + '.js' for d in re.findall(r"require\('\./ui/([\w.-]+)'\)", mjs)} | set(re.findall(r"path\.join\(__dirname, 'ui', '([\w.-]+\.js)'\)", mjs))
    fertig = set()
    while ui_js:  # auch, was diese Skripte selbst laden (z. B. assistent-sprachen.js)
        d = ui_js.pop()
        if d in fertig or d.endswith('-preload.js') or not os.path.exists(os.path.join(MAC, 'ui', d)): continue
        fertig.add(d)
        kopiere(os.path.join(MAC, 'ui', d), os.path.join('mac', 'ui', d))
        with open(os.path.join(MAC, 'ui', d), encoding='utf-8') as f: ui_js |= set(re.findall(r"require\(['\"]\./([\w.-]+\.js)['\"]\)", f.read()))
    # Die Logik liest einige Daten aus ui/ (Pläne, Wege, Bibel-Verzeichnis, Bilderliste)
    for wurzel, _, dateien in os.walk(os.path.join(MAC, 'ui')):
        for d in dateien:
            q = os.path.join(wurzel, d)
            rel = os.path.relpath(q, MAC)
            if (d.endswith('.json') and os.path.dirname(rel) == 'ui') or rel in ('ui/bibel/index.json', 'ui/bilder/liste.json'):
                kopiere(q, os.path.join('mac', rel))
    return liste_schreiben()

def liste_schreiben():
    """Liste aller Node-Dateien (Android packt sie beim ersten Start aus)."""
    ziel = os.path.join(ASSETS, 'node')
    liste = []
    for wurzel, _, dateien in os.walk(ziel):
        for d in dateien:
            rel = os.path.relpath(os.path.join(wurzel, d), ziel)
            if rel != 'dateien.txt': liste.append(rel)
    with open(os.path.join(ziel, 'dateien.txt'), 'w') as f: f.write('\n'.join(sorted(liste)) + '\n')
    return len(liste)

def handy_css():
    """Die Handy-Anpassungen der Lumen-Seiten gibt es schon fürs iPhone. Android übernimmt sie, ohne Apples eigenen Stil."""
    with open(os.path.join(REPO, 'iphone-app', 'WebEigen', 'ios.css'), encoding='utf-8') as f: s = f.read()
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    # Nur iPhone: Apple-Stil, Titel in der Kopfleiste, Passwörter vom System, Updates über den App Store
    weg = ('ios-nativ', 'ohne-titel', 'data-w="passwoerter"', '#updSuchen')
    zeilen = [z for z in s.split('\n') if z.strip() and not any(w in z for w in weg)]
    s = '\n'.join(zeilen)
    assert s.count('{') == s.count('}'), 'ios.css liess sich nicht übernehmen'
    with open(os.path.join(ASSETS, 'android', 'handy.css'), 'w', encoding='utf-8') as f: f.write(s + '\n')

def handy_js():
    """Was zu diesen Anpassungen kein CSS ist (Gebete als Liste, eigener Timer zum Aufklappen …), steht in einem Block der iPhone-Brücke.
    Derselbe Block läuft auf Android am Ende von android.js."""
    with open(os.path.join(REPO, 'iphone-app', 'WebEigen', 'ios-bruecke.js'), encoding='utf-8') as f: s = f.read()
    treffer = re.findall(r'^  \{\n    // Eine ruhige Gestaltung für alle Seiten.*?^  \}\n', s, flags=re.S | re.M)
    assert len(treffer) == 1, 'Gestaltungs-Block in ios-bruecke.js nicht gefunden'
    assert 'webkit' not in treffer[0], 'Der Gestaltungs-Block braucht etwas, das es nur am iPhone gibt'
    with open(os.path.join(ASSETS, 'android', 'android.js'), 'a', encoding='utf-8') as f: f.write('\n// Aus iphone-app/WebEigen/ios-bruecke.js (vorbereiten.py)\n(() => {\n' + treffer[0] + '})();\n')

def libnode(paket):
    q = os.path.join(paket, 'android', 'libnode')
    if not os.path.isdir(q): q = os.path.join(paket, 'package', 'android', 'libnode')
    # LUMEN_LIBNODE: Ordner mit selbst gebauten libnode-<abi>.so für Speicherseiten von 16 KB (Google Play, libnode.yml)
    eigen = os.environ.get('LUMEN_LIBNODE')
    if eigen:
        for d in os.listdir(eigen):
            m = re.fullmatch(r'libnode-(.+)\.so', d)
            if not m: continue
            z = os.path.join(MAIN, 'jniLibs', m.group(1))
            os.makedirs(z, exist_ok=True)
            shutil.copyfile(os.path.join(eigen, d), os.path.join(z, 'libnode.so'))
    # Was nicht selbst gebaut ist (z. B. weil libnode.yml noch läuft), kommt fertig von nodejs-mobile
    for abi in os.listdir(os.path.join(q, 'bin')):
        if eigen and os.path.exists(os.path.join(eigen, f'libnode-{abi}.so')): continue
        z = os.path.join(MAIN, 'jniLibs', abi)
        os.makedirs(z, exist_ok=True)
        shutil.copyfile(os.path.join(q, 'bin', abi, 'libnode.so'), os.path.join(z, 'libnode.so'))
    inc = os.path.join(MAIN, 'cpp', 'libnode', 'include')
    shutil.rmtree(inc, ignore_errors=True)
    shutil.copytree(os.path.join(q, 'include'), inc)

if __name__ == '__main__':
    if sys.argv[1:] == ['--liste']:
        print(liste_schreiben(), 'Node-Dateien'); sys.exit(0)
    shutil.rmtree(ASSETS, ignore_errors=True)
    os.makedirs(os.path.join(ASSETS, 'android'))
    ui_kopieren()
    einfuehrung()
    for d in os.listdir(os.path.join(ANDROID, 'web')):
        shutil.copyfile(os.path.join(ANDROID, 'web', d), os.path.join(ASSETS, 'android', d))
    handy_css()
    handy_js()
    web, sync = kanaele()
    if len(sys.argv) > 2: shutil.copytree(sys.argv[2], os.path.join(ASSETS, 'node', 'node_modules'))
    n = node_projekt()
    if len(sys.argv) > 1: libnode(sys.argv[1])
    print('Seiten übernommen, %d Node-Dateien, %d Web-Kanäle (%d synchron)' % (n, len(web), len(sync)))
