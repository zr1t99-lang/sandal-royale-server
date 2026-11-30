import cv2, numpy as np, json
from PIL import Image
S='src/'
def load(n): return cv2.cvtColor(cv2.imread(S+n+'.png'),cv2.COLOR_BGR2RGB).astype(np.float32)
def rowfill(im,box,pad=5):
    x0,y0,x1,y1=box
    L=im[y0:y1,x0-pad:x0].mean(1); R=im[y0:y1,x1:x1+pad].mean(1)
    t=(np.arange(x0,x1)-x0+0.5)/(x1-x0)
    im[y0:y1,x0:x1]=L[:,None,:]*(1-t)[None,:,None]+R[:,None,:]*t[None,:,None]
def textinp(im,box,cond,dil=3,rad=4):
    x0,y0,x1,y1=box
    sub=im[y0:y1,x0:x1].astype(np.uint8)
    m=cond(sub.astype(np.int32)).astype(np.uint8)*255
    m=cv2.dilate(m,np.ones((dil*2+1,dil*2+1),np.uint8))
    out=cv2.inpaint(sub,m,rad,cv2.INPAINT_TELEA)
    im[y0:y1,x0:x1]=out
def save(im,n):
    a=np.clip(im+0.5,0,255).astype(np.uint8)
    Image.fromarray(a).save(f'{n}.jpg',quality=94,subsampling=0,optimize=True)
# ---- main
m=load('main')
for b in [(146,36,242,72),(146,86,219,121)]: rowfill(m,b,4)
rowfill(m,(716,30,862,70),4); rowfill(m,(772,104,862,140),4)
# xp bar fully redrawn in DOM: neutralise interior so nothing peeks
save(m,'main')
# ---- game
g=load('game')
rowfill(g,(716,42,864,82),4); rowfill(g,(770,114,864,152),4)
textinp(g,(290,444,645,498),lambda s:(s.min(2)>85)&((s.max(2)-s.min(2))<75),6,5)
rowfill(g,(146,1236,264,1386),6)
rowfill(g,(656,1328,826,1386),6)
rowfill(g,(418,1168,522,1200),8)
save(g,'game')
# ---- room
r=load('room')
rowfill(r,(716,42,864,82),4); rowfill(r,(770,114,864,152),4)
rowfill(r,(408,1068,542,1119),6)
rowfill(r,(176,1300,230,1358),5)
rowfill(r,(404,1176,546,1358),8)
rowfill(r,(666,1298,834,1358),6)
save(r,'room')
# ---- match
x=load('match')
rowfill(x,(531,878,632,924),6)
rowfill(x,(62,962,884,1204),8)
save(x,'match')
