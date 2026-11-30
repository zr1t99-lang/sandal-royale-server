# Replaces the PlayStation neon logo on the menu backgrounds with a neon sandal sign (30 Nov 2026, owner request).
# Usage: python3 neon_sign.py <in.jpg> <out.jpg> <search box x0,y0,x1,y1> <cx|-1 auto> <cy> <size|-ratio> <angle> <r,g,b>
# Used with: main 1540,320,1672,440 1606 395 52 -0.18 ; loading 1390,190,1545,310 / room 1480,200,1650,320 / game 1530,210,1665,325 with -1 0 -0.36 -0.18 ; colour 40,110,255
import sys, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter, ImageChops
def sandal_paths(cx, cy, s, ang):
    # side view of a slide sandal (like the one under the logo): thick sole + arched strap over the front half
    sole=[]
    L,Hs,r=1.0,0.17,0.17
    for t in np.linspace(-np.pi/2,np.pi/2,14): sole.append((L-r+r*np.cos(t)*1.0, r*np.sin(t)))       # toe end
    for t in np.linspace(np.pi/2,3*np.pi/2,14): sole.append((-L+r+r*np.cos(t), r*np.sin(t)))          # heel end
    sole.append(sole[0])
    strap=[(0.9-1.45*u, -0.17-0.42*np.sin(np.pi*u)**0.6) for u in np.linspace(0,1,48)]
    tread=[(-0.75,0.03),(0.78,0.03)]
    def tr(pts):
        c,sn=np.cos(ang),np.sin(ang); return [(cx+s*(x*c-y*sn), cy+s*(x*sn+y*c)) for x,y in pts]
    return tr(sole), tr(strap), tr(tread)
def neon_layer(size, cx, cy, s, ang, color, core=(235,245,255), lw=None):
    K=4; W,H=size; lw=(lw or max(3.0,s*0.075))
    sole,strap,tread=sandal_paths(cx*K,cy*K,s*K,ang)
    def draw(width,inner=False):
        im=Image.new('L',(W*K,H*K),0); d=ImageDraw.Draw(im); w=int(width*K)
        for p in (sole,strap):
            d.line(p,fill=255,width=w,joint='curve')
            for q in (p[0],p[-1]): d.ellipse((q[0]-w/2,q[1]-w/2,q[0]+w/2,q[1]+w/2),fill=255)
        return im.resize((W,H),Image.LANCZOS)
    out=np.zeros((H,W,3),np.float32)
    for blur,width,alpha,col in [(s*0.38,lw*2.6,0.85,color),(s*0.12,lw*1.8,0.9,color),(s*0.025,lw*1.05,1.0,color),(0,lw*0.42,0.95,core)]:
        m=draw(width)
        if blur: m=m.filter(ImageFilter.GaussianBlur(blur))
        a=np.asarray(m,np.float32)/255*alpha
        out+=a[...,None]*np.array(col,np.float32)
    return out
def process(src,dst,box,cx,cy,s,ang,color):
    im=np.asarray(Image.open(src).convert('RGB')).copy()
    x0,y0,x1,y1=box; reg=im[y0:y1,x0:x1].astype(int)
    R,G,B=reg[...,0],reg[...,1],reg[...,2]
    m=((B>120)&(B>R+35)&(B>G+15)).astype(np.uint8)*255
    m=cv2.dilate(m,np.ones((9,9),np.uint8),iterations=2)
    full=np.zeros(im.shape[:2],np.uint8); full[y0:y1,x0:x1]=m
    ys,xs=np.nonzero(full)
    if cx<0: cx=float(xs.min()+xs.max())/2; cy=float(ys.min()+ys.max())/2+4
    if s<0: s=float(xs.max()-xs.min())*-s
    print('logo box',xs.min(),ys.min(),xs.max(),ys.max())
    bgr=cv2.cvtColor(im,cv2.COLOR_RGB2BGR); bgr=cv2.inpaint(bgr,full,9,cv2.INPAINT_TELEA)
    im=cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB).astype(np.float32)
    # soften the filled patch so it does not look smeared
    blurred=cv2.GaussianBlur(im,(0,0),6); fm=cv2.GaussianBlur(full.astype(np.float32)/255,(0,0),5)[...,None]
    im=im*(1-fm)+blurred*fm
    glow=neon_layer((im.shape[1],im.shape[0]),cx,cy,s,ang,color)
    im=255-(255-im)*(1-np.clip(glow,0,255)/255)   # screen blend
    Image.fromarray(np.clip(im,0,255).astype(np.uint8)).save(dst,quality=92)
    print('ok',dst,int(full.sum()/255),'px replaced')
if __name__=='__main__':
    a=sys.argv; process(a[1],a[2],tuple(map(int,a[3].split(','))),*map(float,a[4:8]),tuple(map(int,a[8].split(','))))
