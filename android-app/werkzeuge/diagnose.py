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
    'nur-heute': '.sk.tf-saeule{display:none!important}',
}
if v in CSS: neu = {'start.html': start.replace('</style></head>', CSS[v] + '</style></head>', 1).encode()}
print('Variante', v, {k: len(x) for k, x in neu.items()})
with zipfile.ZipFile(ziel, 'w') as o:
    for i in z.infolist():
        if i.filename.startswith('META-INF/') and re.search(r'\.(RSA|SF|MF|EC|DSA)$', i.filename): continue
        d = z.read(i); n = i.filename[len(A):] if i.filename.startswith(A) else None
        o.writestr(i, neu.get(n, d), i.compress_type)
