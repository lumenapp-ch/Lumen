"""Wandelt die Bilderkennung von Lumen (mac-app/ui/bild-modell.bin, Aufbau in mac-app/build/bildmodell.js) in Core ML um.
Aufruf: python massstab-umwandeln.py <Ordner mac-app von main> [Ziel]
Das Ergebnis (rund 75 MB) liegt nicht im Repo, es entsteht vor jedem Bau neu. Braucht coremltools 9."""
import base64, json, struct, sys
from pathlib import Path
import numpy as np
import coremltools as ct
from coremltools.converters.mil import Builder as mb

mac = Path(sys.argv[1])
ziel = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).resolve().parent.parent / 'App/Massstab.mlpackage'
roh = (mac / 'ui/bild-modell.bin').read_bytes()
n = struct.unpack('<I', roh[:4])[0]
kopf = json.loads(roh[4:4 + n])
W, o = {}, 4 + n
for t in kopf['teile']:
    form, anzahl = t['form'], int(np.prod(t['form']))
    if t.get('int8'):
        skala = np.frombuffer(roh, '<f4', form[0], o); o += form[0] * 4
        a = np.frombuffer(roh, np.int8, anzahl, o).reshape(form[0], -1) * skala[:, None]; o += anzahl
    else:
        a = np.frombuffer(roh, '<f4', anzahl, o); o += anzahl * 4
    W[t['name']] = a.reshape(form).astype(np.float32)
assert o == len(roh), 'Bildmodell unvollständig'
B, K, S, feld = kopf['breite'], kopf['koepfe'], kopf['schichten'], kopf['feld']
stufen = [np.frombuffer(base64.b64decode(json.loads((mac / f'build/bildmodell/{x}.json').read_text())['w']), '<f4') for x in ('figur', 'reiz')]


def D(x, name):
    return mb.linear(x=x, weight=W[name + '.w'].T, bias=W[name + '.b'])


def N(x, name):
    return mb.layer_norm(x=x, axes=[-1], gamma=W[name + '.w'], beta=W[name + '.b'], epsilon=1e-5)


def teilen(x):
    return mb.transpose(x=mb.reshape(x=x, shape=[1, -1, K, B // K]), perm=[0, 2, 1, 3])


@mb.program(input_specs=[mb.TensorSpec(shape=(1, 3, 224, 224))])
def programm(bild):
    mittel, streuung = (np.array(kopf[k], np.float32).reshape(1, 3, 1, 1) for k in ('mittel', 'streuung'))
    x = mb.mul(x=mb.sub(x=bild, y=mittel), y=1 / streuung)
    x = mb.conv(x=x, weight=W['pixel'].reshape(B, 3, feld, feld), strides=[feld, feld], pad_type='valid')
    x = mb.transpose(x=mb.reshape(x=x, shape=[1, B, -1]), perm=[0, 2, 1])
    x = mb.concat(values=[W['klasse'].reshape(1, 1, B), x], axis=1)
    x = N(mb.add(x=x, y=W['ort'][None]), 'vor')
    for i in range(S):
        h = N(x, f'{i}.n1')
        q, k, v = (teilen(D(h, f'{i}.{s}')) for s in 'qkv')
        auf = mb.softmax(x=mb.mul(x=mb.matmul(x=q, y=k, transpose_y=True), y=np.float32((B // K) ** -0.5)), axis=-1)
        h = mb.reshape(x=mb.transpose(x=mb.matmul(x=auf, y=v), perm=[0, 2, 1, 3]), shape=[1, -1, B])
        x = mb.add(x=x, y=D(h, f'{i}.a'))
        x = mb.add(x=x, y=D(mb.gelu(x=D(N(x, f'{i}.n2'), f'{i}.m1'), mode='EXACT'), f'{i}.m2'))
    x = N(mb.reshape(x=mb.slice_by_size(x=x, begin=[0, 0, 0], size=[1, 1, B]), shape=[1, B]), 'nach')
    x = mb.mul(x=mb.l2_norm(x=mb.reshape(x=x, shape=[1, B, 1]), epsilon=1e-6), y=np.float32(10))
    x = mb.reshape(x=x, shape=[1, B])
    p = mb.sigmoid(x=D(x, 'kopf'))
    f = mb.linear(x=x, weight=np.stack([s[:B] for s in stufen]), bias=np.array([s[B] for s in stufen], np.float32))
    return mb.concat(values=[p, f], axis=1, name='werte')


m = ct.convert(programm, inputs=[ct.ImageType(name='bild', shape=(1, 3, 224, 224), scale=1 / 255., color_layout=ct.colorlayout.RGB)],
               minimum_deployment_target=ct.target.iOS17, compute_precision=ct.precision.FLOAT16)
m.short_description = 'Bilderkennung nach dem Massstab von Lumen (TinyCLIP, MIT). Werte: p, figur, reiz'
m.save(str(ziel))
print('geschrieben:', ziel)
