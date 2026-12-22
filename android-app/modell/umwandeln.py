#!/usr/bin/env python3
"""Baut aus dem nsfwjs-Modell (MobileNetV2, dasselbe wie am Mac, in ui/classifier.js) die Datei für TensorFlow Lite.
Der Lumen-Wächter auf Android prüft damit Bilder in anderen Apps, auch wenn Lumen selbst zu ist.
Aufruf: npm pack nsfwjs@4.4.0 && tar xzf nsfwjs-4.4.0.tgz && python3 umwandeln.py package <ziel.tflite>   (braucht node, tensorflow)"""
import json, os, subprocess, sys, tempfile
import numpy as np
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
import tensorflow as tf
L = tf.keras.layers

paket, ziel = os.path.abspath(sys.argv[1]), sys.argv[2]
tmp = tempfile.mkdtemp()
subprocess.run(["node", "-e", """
const fs = require('fs'), b = process.argv[1] + '/dist/models/mobilenet_v2/', z = process.argv[2];
let m = require(b + 'model.min.js'), g = require(b + 'group1-shard1of1.min.js'); m = m.default || m; g = g.default || g;
fs.writeFileSync(z + '/model.json', JSON.stringify(m));
fs.writeFileSync(z + '/w.bin', Buffer.from(typeof g === 'string' ? g : Object.values(g)[0], 'base64'));
""", paket, tmp], check=True)
m = json.load(open(tmp + "/model.json")); roh = open(tmp + "/w.bin", "rb").read()

gewichte, pos = {}, 0
for w in m["weightsManifest"][0]["weights"]:
    n = int(np.prod(w["shape"])); q = w["quantization"]; assert q["dtype"] == "uint8"
    gewichte[w["name"]] = (np.frombuffer(roh, np.uint8, n, pos).astype(np.float32) * q["scale"] + q["min"]).reshape(w["shape"]); pos += n
assert pos == len(roh)

def schicht(art, c):
    if art == "ZeroPadding2D": return L.ZeroPadding2D([tuple(p) for p in c["padding"]])
    if art == "Conv2D": return L.Conv2D(c["filters"], c["kernel_size"], c["strides"], c["padding"], use_bias=c["use_bias"], activation=c["activation"])
    if art == "DepthwiseConv2D": return L.DepthwiseConv2D(c["kernel_size"], c["strides"], c["padding"], use_bias=c["use_bias"], activation=c["activation"])
    if art == "BatchNormalization": return L.BatchNormalization(axis=c["axis"], epsilon=c["epsilon"], momentum=c["momentum"])
    if art == "ReLU": return L.ReLU(max_value=c["max_value"])
    if art == "Add": return L.Add()
    if art == "AveragePooling2D": return L.AveragePooling2D(c["pool_size"], c["strides"], c["padding"])
    if art == "Flatten": return L.Flatten()
    if art == "GlobalAveragePooling2D": return L.GlobalAveragePooling2D()
    if art == "Dense": return L.Dense(c["units"], activation=c["activation"], use_bias=c["use_bias"])
    if art == "Dropout": return L.Dropout(c["rate"])
    raise SystemExit("unbekannte Schicht: " + art)

NAMEN = {"Conv2D": ["kernel", "bias"], "DepthwiseConv2D": ["depthwise_kernel", "bias"], "Dense": ["kernel", "bias"], "BatchNormalization": ["gamma", "beta", "moving_mean", "moving_variance"]}
aus, benutzt, setzen = {}, set(), []
eingang = tf.keras.Input((224, 224, 3), batch_size=1)
def bauen(cfg, start):
    d = {}
    for l in cfg["layers"]:
        if l["class_name"] == "InputLayer": d[l["name"]] = start; continue
        ein = [d[x[0]] for x in l["inbound_nodes"][0]] if l.get("inbound_nodes") else [letzt]
        if l["class_name"] in ("Model", "Functional", "Sequential"): letzt = bauen(l["config"], ein[0])
        else:
            s = schicht(l["class_name"], l["config"]); letzt = s(ein if len(ein) > 1 else ein[0])
            namen = [l["name"] + "/" + n for n in NAMEN.get(l["class_name"], []) if l["name"] + "/" + n in gewichte]
            if namen: setzen.append((s, namen)); benutzt.update(namen)
        d[l["name"]] = letzt
    return letzt
k = tf.keras.Model(eingang, bauen(m["modelTopology"]["model_config"]["config"], eingang))
assert benutzt == set(gewichte), set(gewichte) - benutzt
for s, namen in setzen: s.set_weights([gewichte[n] for n in namen])

c = tf.lite.TFLiteConverter.from_keras_model(k); c.optimizations = [tf.lite.Optimize.DEFAULT] # Gewichte mit 8 Bit, wie im Original: halb so gross, praktisch gleiche Urteile
c._experimental_disable_per_channel_quantization_for_dense_layers = True # sonst verlangt die letzte Schicht eine neuere Fassung, als die App mitbringt (2.16.1)
open(ziel, "wb").write(c.convert())
print("gebaut:", ziel, os.path.getsize(ziel), "Bytes, Reihenfolge: Drawing, Hentai, Neutral, Porn, Sexy")
