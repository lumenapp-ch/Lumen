# Die vier Tageszeiten der Einführung (ui/einf/*.jpg) aus einem Bild der Bildbibliothek. Aufruf in diesem Ordner: python3 licht.py
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance,ImageChops
import random
o=Image.open('../../ui/bilder/berge-schneeberge-bei-sonnenaufgang.jpg').convert('RGB'); W,H=o.size
def lut(im,g,mul,add=(0,0,0)):
    t=[]
    for c in range(3): t+=[max(0,min(255,round(255*((x/255)**g)*mul[c]+add[c]))) for x in range(256)]
    return im.point(t)
def grad(top,bot,y0,y1):
    m=Image.new('L',(1,H)); 
    for y in range(H): m.putpixel((0,y),round(top+(bot-top)*min(1,max(0,(y-y0)/(y1-y0)))))
    return m.resize((W,H))
out='../../ui/einf/'
# Morgen: klar, hell, frisch
m=ImageEnhance.Color(lut(o,.62,(1.02,1.04,1.08))).enhance(.9)
m=Image.composite(Image.new('RGB',(W,H),(150,198,238)),m,grad(150,0,0,560))
m=Image.composite(Image.new('RGB',(W,H),(255,236,214)),m,grad(30,60,300,800))
g=lut(o,.72,(1.10,.99,.95)); g=ImageEnhance.Color(g).enhance(1.12)
g=Image.composite(Image.new('RGB',(W,H),(255,196,120)),g,grad(40,30,0,700))
d=lut(o,1.0,(.92,.74,.92)); d=ImageEnhance.Color(d).enhance(1.15)
d=Image.composite(Image.new('RGB',(W,H),(52,38,92)),d,grad(130,20,0,620))
n=ImageEnhance.Color(lut(o,1.35,(.42,.52,.86),(4,8,22))).enhance(.55)
n=Image.composite(Image.new('RGB',(W,H),(8,14,40)),n,grad(170,60,0,700))
st=Image.new('L',(W*2,H*2)); dr=ImageDraw.Draw(st); random.seed(7)
for _ in range(420):
    x,y=random.random()*W*2,random.random()**1.3*H*.86; r=random.choice([1,1,1,1.6,2.4]); dr.ellipse((x-r,y-r,x+r,y+r),fill=random.randint(90,240))
st=st.resize((W,H),Image.LANCZOS); n=Image.composite(Image.new('RGB',(W,H),(255,250,235)),n,st)
for k,i in dict(tag=m,gold=g,daemmerung=d,nacht=n).items(): i.save(out+k+'.jpg',quality=80,progressive=True)
