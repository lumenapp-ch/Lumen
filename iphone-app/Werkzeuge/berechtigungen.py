#!/usr/bin/env python3
"""Schaltet Funktionen frei, die Apple einzeln erlauben muss, und schreibt die passende Berechtigungsdatei (für testflight.yml).

Aufruf: berechtigungen.py <Ziel .entitlements> [--alter ja] [--widgets ja --widgets-ziel <Datei>] [--family ja] [--browser pruefung|ja]
Ausgabe: Bedingungen für den Swift-Compiler, leer = nichts freigeschaltet.
  --alter ja         Altersabfrage für die USA (ALTERSABFRAGE). Braucht nur ein aktives Entwicklerkonto, keinen Antrag.
  --widgets ja       Widgets mit eigenen Inhalten (WIDGETS_EIGENE), gemeinsamer Speicher «App Group». Kein Antrag; schreibt auch die
                     Berechtigungsdatei der Widgets nach --widgets-ziel.
  --family ja        Family Controls (FAMILY_CONTROLS)
  --browser pruefung http/https-Links annehmen, ohne Berechtigung: mit dieser Fassung prüft Apple den Antrag (LINKS_VON_AUSSEN)
  --browser ja       Standardbrowser mit Berechtigung und Seite in der App (STANDARDBROWSER)
"""
import argparse, plistlib
from pathlib import Path

a = argparse.ArgumentParser()
a.add_argument('ziel')
a.add_argument('--alter', default='')
a.add_argument('--widgets', default='')
a.add_argument('--widgets-ziel', default='')
a.add_argument('--family', default='')
a.add_argument('--browser', default='')
a.add_argument('--info', default=str(Path(__file__).resolve().parent.parent / 'Lumen-Info.plist'))
o = a.parse_args()
if o.browser not in ('', 'nein', 'pruefung', 'ja'):
    a.error('--browser: pruefung oder ja')

rechte, bedingungen = {}, []
if o.alter == 'ja':
    rechte['com.apple.developer.declared-age-range'] = True
    bedingungen.append('ALTERSABFRAGE')
if o.widgets == 'ja':
    if not o.widgets_ziel:
        a.error('--widgets braucht --widgets-ziel')
    gruppe = {'com.apple.security.application-groups': ['group.ch.lumenapp.lumen']}   # wie WidgetStand.gruppe
    rechte.update(gruppe)
    bedingungen.append('WIDGETS_EIGENE')
    Path(o.widgets_ziel).write_bytes(plistlib.dumps(gruppe))
if o.family == 'ja':
    rechte['com.apple.developer.family-controls'] = True
    bedingungen.append('FAMILY_CONTROLS')
if o.browser in ('pruefung', 'ja'):
    bedingungen.append('STANDARDBROWSER' if o.browser == 'ja' else 'LINKS_VON_AUSSEN')
    if o.browser == 'ja':
        rechte['com.apple.developer.web-browser'] = True
    # Erst jetzt meldet sich Lumen beim iPhone als Ziel für Weblinks
    p = Path(o.info)
    info = plistlib.loads(p.read_bytes())
    # Ergänzen, nicht ersetzen: lumenapp:// bringt die Widgets in die App
    info['CFBundleURLTypes'] = [t for t in info.get('CFBundleURLTypes', []) if t.get('CFBundleURLName') != 'Web'] + [
        {'CFBundleTypeRole': 'Viewer', 'CFBundleURLName': 'Web', 'CFBundleURLSchemes': ['http', 'https']}]
    p.write_bytes(plistlib.dumps(info, sort_keys=False))
if rechte:
    Path(o.ziel).write_bytes(plistlib.dumps(rechte))
print(' '.join(bedingungen))
