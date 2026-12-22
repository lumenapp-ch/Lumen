"""Wandelt das Modell der Bilderkennung (nsfwjs MobileNetV2) in ein Core-ML-Modell um.
Aufruf: modell-umwandeln.py model.json gewichte.bin Bilderkennung.mlpackage (Dateien aus dem npm-Paket nsfwjs)"""
import sys
import json,numpy as np,coremltools as ct
from coremltools.converters.mil import Builder as mb
import coremltools.converters.mil.mil.types as t
M=json.load(open(sys.argv[1]));B=open(sys.argv[2],'rb').read()
W={};o=0
for w in M['weightsManifest'][0]['weights']:
    n=int(np.prod(w['shape']));q=w.get('quantization')
    if q:
        dt=np.dtype(q['dtype']);a=np.frombuffer(B,dt,n,o).astype(np.float32)*np.float32(q['scale'])+np.float32(q['min'])
    else: dt=np.dtype(w['dtype']);a=np.frombuffer(B,dt,n,o).astype(np.float32)
    o+=n*dt.itemsize;W[w['name']]=a.reshape(w['shape'])
assert o==len(B),(o,len(B))
c=M['modelTopology']['model_config']['config'];L=c['layers'] if isinstance(c,dict) else c
@mb.program(input_specs=[mb.TensorSpec(shape=(1,3,224,224))])
def prog(bild):
    v={}
    for l in L:
        k=l['class_name'];f=l['config'];n=l['name'];i=[v[x[0]] for x in l['inbound_nodes'][0]] if l['inbound_nodes'] else []
        x=i[0] if i else None
        pad={'valid':'valid','same':'same'}.get(f.get('padding')) if isinstance(f.get('padding'),str) else None
        assert f.get('activation') in (None,'linear','relu','softmax')
        if k=='InputLayer': y=bild
        elif k=='ZeroPadding2D': (a,b),(d,e)=f['padding'];y=mb.pad(x=x,pad=[0,0,0,0,a,b,d,e],mode='constant',constant_val=0.0)
        elif k=='Conv2D':
            kw={'bias':W[n+'/bias']} if f['use_bias'] else {}
            y=mb.conv(x=x,weight=W[n+'/kernel'].transpose(3,2,0,1),strides=f['strides'],pad_type=pad,**kw)
        elif k=='DepthwiseConv2D':
            w=W[n+'/depthwise_kernel'].transpose(2,3,0,1);assert w.shape[1]==1 and not f['use_bias']
            y=mb.conv(x=x,weight=w,strides=f['strides'],pad_type=pad,groups=w.shape[0])
        elif k=='BatchNormalization':
            y=mb.batch_norm(x=x,mean=W[n+'/moving_mean'],variance=W[n+'/moving_variance'],gamma=W[n+'/gamma'],beta=W[n+'/beta'],epsilon=float(f['epsilon']))
        elif k=='ReLU': assert f['max_value']==6;y=mb.relu6(x=x)
        elif k=='Add': y=mb.add(x=i[0],y=i[1])
        elif k=='AveragePooling2D': y=mb.avg_pool(x=x,kernel_sizes=f['pool_size'],strides=f['strides'],pad_type=pad)
        elif k=='Flatten': y=mb.reshape(x=mb.transpose(x=x,perm=[0,2,3,1]),shape=[1,-1])
        elif k=='Dense': y=mb.linear(x=x,weight=W[n+'/kernel'].T,bias=W[n+'/bias'])
        elif k=='Dropout': y=x
        else: raise Exception(k)
        if f.get('activation')=='relu': y=mb.relu(x=y)
        if f.get('activation')=='softmax': y=mb.softmax(x=y,axis=-1,name='werte')
        v[n]=y
    return v[L[-1]['name']]
m=ct.convert(prog,inputs=[ct.ImageType(name='bild',shape=(1,3,224,224),scale=1/255.,color_layout=ct.colorlayout.RGB)],minimum_deployment_target=ct.target.iOS17,compute_precision=ct.precision.FLOAT16)
m.short_description='Bilderkennung (nsfwjs MobileNetV2, MIT). Werte: Drawing, Hentai, Neutral, Porn, Sexy'
m.save(sys.argv[3])
