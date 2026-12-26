"""Vergleicht das Core-ML-Modell mit den Werten der Bilderkennung in Lumen (soll.json). Läuft nur auf dem Mac."""
import json, sys
from pathlib import Path
import coremltools as ct
from PIL import Image
hier = Path(__file__).resolve().parent
m = ct.models.MLModel(str(hier.parent / 'App/Bilderkennung.mlpackage'), compute_units=ct.ComputeUnit.CPU_ONLY)
schlimmste = 0
for k, soll in json.loads((hier / 'soll.json').read_text()).items():
    w = m.predict({'bild': Image.open(hier / f'{k}.png').convert('RGB')})['werte'].flatten()
    d = max(abs(float(a) - soll[n]) for a, n in zip(w, ['drawing', 'hentai', 'neutral', 'porn', 'sexy']))
    schlimmste = max(schlimmste, d); print(k, round(d, 4))
print('Grösste Abweichung', round(schlimmste, 4))
# Eigenes Bildmodell: p liegt bei diesen harmlosen Bildern fast bei 0, darum zählen vor allem figur und reiz (Werte von etwa -10 bis 10)
m = ct.models.MLModel(str(hier.parent / 'App/Massstab.mlpackage'), compute_units=ct.ComputeUnit.CPU_ONLY)
neu = 0
for k, soll in json.loads((hier / 'soll-massstab.json').read_text()).items():
    w = m.predict({'bild': Image.open(hier / f'{k}.png').convert('RGB')})['werte'].flatten()
    d = [abs(float(a) - soll[n]) for a, n in zip(w, ['p', 'figur', 'reiz'])]
    neu = max(neu, d[0] * 10, d[1], d[2]); print(k, [round(x, 4) for x in d])
print('Grösste Abweichung Massstab', round(neu, 4)); sys.exit(schlimmste > 0.03 or neu > 0.15)
