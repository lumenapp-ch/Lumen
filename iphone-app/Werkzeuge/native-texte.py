#!/usr/bin/env python3
"""Baut Lumen/Localizable.xcstrings aus Werkzeuge/native-texte.txt (Deutsch | Français | Italiano | English)."""
import json, os, re
d = os.path.dirname(os.path.abspath(__file__))
strings = {}
# Am iPad steht in denselben Sätzen «iPad» (Gerätevariante von iOS). Ausnahmen wie in Lumen/Geraet.swift.
LASSEN = re.compile('«iPhone|anderen iPhone|WhatsApp, Threema')
def einheit(de, v):
    u = lambda x: {"stringUnit": {"state": "translated", "value": x}}
    if 'iPhone' not in v or LASSEN.search(de): return u(v)
    return {"variations": {"device": {"ipad": u(v.replace('iPhone', 'iPad')), "other": u(v)}}}
for z in open(os.path.join(d, 'native-texte.txt'), encoding='utf-8'):
    z = z.rstrip('\n')
    if not z or z.startswith('#'): continue
    t = z.split('|'); assert len(t) == 4, z
    strings[t[0]] = {"localizations": {l: einheit(t[0], v) for l, v in zip(['fr', 'it', 'en'], t[1:])}}
    if 'iPhone' in t[0] and not LASSEN.search(t[0]): strings[t[0]]["localizations"]["de"] = einheit(t[0], t[0])
out = {"sourceLanguage": "de", "strings": dict(sorted(strings.items())), "version": "1.0"}
json.dump(out, open(os.path.join(d, '..', 'Lumen', 'Localizable.xcstrings'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print(len(strings), 'Texte')
