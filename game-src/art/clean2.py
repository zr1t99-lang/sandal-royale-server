import cv2, numpy as np
from PIL import Image
def load(n): return cv2.cvtColor(cv2.imread('L/'+n+'.png'),cv2.COLOR_BGR2RGB).astype(np.float32)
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
    im[y0:y1,x0:x1]=cv2.inpaint(sub,m,rad,cv2.INPAINT_TELEA)
def save(im,n):
    Image.fromarray(np.clip(im+0.5,0,255).astype(np.uint8)).save(f'L/{n}.jpg',quality=94,subsampling=0,optimize=True)
white=lambda s:(s.min(2)>150)
yellow=lambda s:(s[...,0]>190)&(s[...,1]>140)&(s[...,2]<130)
blue=lambda s:(s[...,2]>170)&(s[...,0]<160)
bright=lambda s:(s.min(2)>110)
# main
m=load('main')
textinp(m,(180,55,310,108),white,4)
textinp(m,(190,118,285,165),yellow,4)
textinp(m,(284,122,432,162),blue,3)
textinp(m,(1400,50,1562,102),white,4); textinp(m,(1455,130,1562,188),white,4)
save(m,'main')
# game
g=load('game')
textinp(g,(1415,38,1565,92),white,4); textinp(g,(1465,115,1565,172),white,4)
textinp(g,(1010,425,1440,480),white,4)
textinp(g,(960,515,1085,660),bright,4)
textinp(g,(1360,605,1500,660),white,4)
rowfill(g,(440,838,556,876),6)     # carousel dots -> drawn live (4 modes)
save(g,'game')
gt=g.copy(); rowfill(gt,(1088,318,1364,421),5)
Image.fromarray(np.clip(gt[312:420,1080:1372]+0.5,0,255).astype(np.uint8)).save('L/game_title_bg.png')
# room
r=load('room')
textinp(r,(1415,30,1568,82),white,4); textinp(r,(1470,108,1568,168),white,4)
textinp(r,(335,818,478,878),white,4)
textinp(r,(805,525,905,580),white,4)
textinp(r,(1050,395,1205,590),bright,4)
textinp(r,(1270,520,1520,585),white,4)
save(r,'room')
# loading
x=load('loading')
textinp(x,(400,636,500,686),lambda s:(s[...,0]>180)&(s[...,1]>100)&(s[...,2]<140),4)
rowfill(x,(236,405,478,622),6)
rowfill(x,(656,352,1586,640),6)
save(x,'loading')
