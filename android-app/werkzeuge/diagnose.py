# Vorübergehend: baut aus der Test-APK eine Variante mit geänderten Seiten (Suche nach dem Absturz des Emulators bei 2.45.0)
import re, subprocess, sys, zipfile
v, quelle, ziel = sys.argv[1:4]
alt = lambda f: subprocess.check_output(['git', 'show', 'e0d3269:mac-app/ui/' + f])
A = 'assets/ui/'
z = zipfile.ZipFile(quelle)
start = z.read(A + 'start.html').decode()
neu = {}
if v == 'start-alt': neu = {f: alt(f) for f in ('start.html', 'start.js')}
if v == 'browser-alt': neu = {'browser.html': alt('browser.html')}
if v == 'wizard-alt': neu = {'wizard.html': alt('wizard.html')}
if v == 'start-leer': neu = {'start.html': b'<!doctype html><html><body>leer</body></html>'}
if v == 'ohne-schatten': neu = {'start.html': start.replace('</style></head>', '*,*::before{text-shadow:none!important;box-shadow:none!important;filter:none!important}</style></head>', 1).encode()}
if v == 'ohne-saeule': neu = {'start.html': start.replace('</style></head>', '.links{display:none!important}</style></head>', 1).encode()}
if v == 'ohne-pfad': neu = {'start.html': start.replace('</style></head>', '.pfad{display:none!important}</style></head>', 1).encode()}
K = '.sk.tf-saeule,.main .heute.tf-heute'; B = '.sk.tf-saeule::before,.heute.tf-heute::before'
CSS = {
    'ohne-radius': K + '{border-radius:0!important}',
    'ohne-verlauf': B + '{background:rgba(16,24,48,.5)!important}',
    'ohne-ebene': B + '{display:none!important}',
    'ohne-isolation': K + '{isolation:auto!important}' + B + '{z-index:0!important;opacity:.5}',
    'ohne-bild': K + '{background-image:none!important}',
    'ohne-overflow': K + '{overflow:visible!important}' + B + '{border-radius:16px}',
    'heute-ohne-text': '.links *{visibility:hidden!important}',
    'links-unsichtbar': '.links{visibility:hidden!important}',
    'nur-saeule': '#heuteCard{display:none!important}',
    'rest-weg': '.main .today,.icons,.band{display:none!important}',
    'nur-heute': '.sk.tf-saeule{display:none!important}',
}
if v in CSS: neu = {'start.html': start.replace('</style></head>', CSS[v] + '</style></head>', 1).encode()}
js = z.read(A + 'start.js').decode(); ZEILE = '`url("bilder/${b}.jpg"), url("bilder/${b}-klein.jpg")`'
assert ZEILE in js
BILD = {'bild-keins': "'none'", 'bild-klein': '`url("bilder/${b}-klein.jpg")`', 'bild-gross': '`url("bilder/${b}.jpg")`',
        'bild-anderes': '`url("bilder/kirche-kerze.jpg"), url("bilder/kirche-kerze-klein.jpg")`'}
def neu_speichern(**k):
    import io
    from PIL import Image
    r = {}
    for b in ('kunst-heilige-familie', 'kirche-krippe'):
        i = Image.open(io.BytesIO(z.read(A + 'bilder/' + b + '.jpg'))).convert('RGB')
        if k.get('klein'): i = i.resize((960, i.height * 960 // i.width))
        o = io.BytesIO(); i.save(o, 'JPEG', quality=85, subsampling=k.get('sub', 2)); r['bilder/' + b + '.jpg'] = o.getvalue()
    return r
SCROLL = "document.documentElement.style.overflowY = document.body.style.overflowY = scrollt ? 'auto' : '';"
ANDROID = " || document.documentElement.classList.contains('android')"
assert SCROLL in start and ANDROID in start
if v == 'scroll-keins': neu = {'start.html': start.replace(ANDROID, '').encode()}
if v == 'scroll-html': neu = {'start.html': start.replace(SCROLL, "document.documentElement.style.overflowY = scrollt ? 'auto' : ''; document.body.style.overflowY = scrollt ? 'visible' : '';").encode()}
if v == 'scroll-aus-gross': neu = {'start.html': start.replace(SCROLL, '').encode()}
if v in BILD: neu = {'start.js': js.replace(ZEILE, BILD[v]).encode()}
if v == 'bild-444': neu = neu_speichern(sub=0)
if v == 'bild-960': neu = neu_speichern(klein=1)
if v == 'bild-einfach': neu = neu_speichern()
print('Variante', v, {k: len(x) for k, x in neu.items()})
with zipfile.ZipFile(ziel, 'w') as o:
    for i in z.infolist():
        if i.filename.startswith('META-INF/') and re.search(r'\.(RSA|SF|MF|EC|DSA)$', i.filename): continue
        d = z.read(i); n = i.filename[len(A):] if i.filename.startswith(A) else None
        o.writestr(i, neu.get(n, d), i.compress_type)
