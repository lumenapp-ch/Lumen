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
print('Grösste Abweichung', round(schlimmste, 4)); sys.exit(schlimmste > 0.03)
