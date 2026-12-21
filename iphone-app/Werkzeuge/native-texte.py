#!/usr/bin/env python3
"""Baut Lumen/Localizable.xcstrings aus Werkzeuge/native-texte.txt (Deutsch | Français | Italiano | English)."""
import json, os
d = os.path.dirname(os.path.abspath(__file__))
strings = {}
for z in open(os.path.join(d, 'native-texte.txt'), encoding='utf-8'):
    z = z.rstrip('\n')
    if not z or z.startswith('#'): continue
    t = z.split('|'); assert len(t) == 4, z
    strings[t[0]] = {"localizations": {l: {"stringUnit": {"state": "translated", "value": v}} for l, v in zip(['fr', 'it', 'en'], t[1:])}}
out = {"sourceLanguage": "de", "strings": dict(sorted(strings.items())), "version": "1.0"}
json.dump(out, open(os.path.join(d, '..', 'Lumen', 'Localizable.xcstrings'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print(len(strings), 'Texte')
