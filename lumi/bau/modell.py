"""Baut das kleine Suchmodell der neuen Lumi: lumi/modell/{woerter.bin,schichten.bin,woerter.txt,modell.json}.

Quelle: intfloat/multilingual-e5-small (MIT). Aufruf:
  python3 modell.py <model.safetensors> <tokenizer.json, 250k Wörter> <tokenizer.json, gekürzt> <Zielordner>
Jede Zeile einer Matrix wird auf 8 Bit gerundet und bekommt einen eigenen Massstab. ui: lumi/modell.js rechnet damit.
"""
import json, os, struct, sys
import numpy as np

quelle, voll, kurz, ziel = sys.argv[1:5]
os.makedirs(ziel, exist_ok=True)

with open(quelle, 'rb') as f:
    n = struct.unpack('<Q', f.read(8))[0]
    kopf = json.loads(f.read(n))
roh = np.memmap(quelle, dtype=np.uint8, mode='r', offset=8 + n)


def tensor(name):
    t = kopf[name]
    assert t['dtype'] == 'F32', (name, t['dtype'])
    a, b = t['data_offsets']
    return np.frombuffer(roh[a:b].tobytes(), dtype='<f4').reshape(t['shape'])


def acht_bit(m):
    s = np.abs(m).max(axis=1) / 127
    s[s == 0] = 1
    return np.clip(np.rint(m / s[:, None]), -127, 127).astype(np.int8), s.astype('<f4')


class Datei:
    """Hängt Zahlen aneinander, jeder Teil beginnt bei einem Vielfachen von 4."""

    def __init__(self):
        self.teile, self.lage, self.inhalt = [], 0, {}

    def dazu(self, name, a):
        b = a.tobytes()
        self.inhalt[name] = [self.lage, int(a.size)]
        b += b'\0' * (-len(b) % 4)
        self.teile.append(b)
        self.lage += len(b)

    def matrix(self, name, m):
        q, s = acht_bit(m)
        self.dazu(name + '.w', q)
        self.dazu(name + '.s', s)

    def schreiben(self, pfad):
        with open(pfad, 'wb') as f:
            f.write(b''.join(self.teile))
        print(os.path.basename(pfad), round(self.lage / 1e6, 1), 'MB')


alt = {p: i for i, (p, _) in enumerate(json.load(open(voll))['model']['vocab'])}
wort = json.load(open(kurz))['model']['vocab']
zeilen = [alt[p] for p, _ in wort]

w = Datei()
w.matrix('woerter', tensor('embeddings.word_embeddings.weight')[zeilen])
w.dazu('punkte', np.array([p for _, p in wort], dtype='<f4'))
w.schreiben(f'{ziel}/woerter.bin')

s = Datei()
s.dazu('ort', tensor('embeddings.position_embeddings.weight')[:512].astype('<f4'))
s.dazu('art', tensor('embeddings.token_type_embeddings.weight')[0].astype('<f4'))
s.dazu('norm0.g', tensor('embeddings.LayerNorm.weight'))
s.dazu('norm0.b', tensor('embeddings.LayerNorm.bias'))
TEILE = {'q': 'attention.self.query', 'k': 'attention.self.key', 'v': 'attention.self.value',
         'o': 'attention.output.dense', 'f1': 'intermediate.dense', 'f2': 'output.dense'}
for i in range(12):
    for kuerzel, name in TEILE.items():
        s.matrix(f'{i}.{kuerzel}', tensor(f'encoder.layer.{i}.{name}.weight'))
        s.dazu(f'{i}.{kuerzel}.b', tensor(f'encoder.layer.{i}.{name}.bias'))
    for kuerzel, name in {'n1': 'attention.output.LayerNorm', 'n2': 'output.LayerNorm'}.items():
        s.dazu(f'{i}.{kuerzel}.g', tensor(f'encoder.layer.{i}.{name}.weight'))
        s.dazu(f'{i}.{kuerzel}.b', tensor(f'encoder.layer.{i}.{name}.bias'))
s.schreiben(f'{ziel}/schichten.bin')

assert not any('\n' in p for p, _ in wort)
open(f'{ziel}/woerter.txt', 'w').write('\n'.join(p for p, _ in wort))
json.dump({'woerter': w.inhalt, 'schichten': s.inhalt, 'anzahl': len(wort)}, open(f'{ziel}/modell.json', 'w'), separators=(',', ':'))
