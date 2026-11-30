import cv2, numpy as np
from PIL import Image
src=cv2.imread('src/match.png'); 
def gc(box, name, iters=8, shrink=14, extra=None):
    x0,y0,x1,y1=box; img=src[y0:y1,x0:x1].copy(); h,w=img.shape[:2]
    mask=np.full((h,w),cv2.GC_PR_BGD,np.uint8)
    mask[shrink:h-shrink,shrink:w-shrink]=cv2.GC_PR_FGD
    mask[:4,:]=cv2.GC_BGD; mask[-4:,:]=cv2.GC_BGD; mask[:,:4]=cv2.GC_BGD; mask[:,-4:]=cv2.GC_BGD
    if extra: extra(mask)
    bg=np.zeros((1,65)); fg=np.zeros((1,65))
    cv2.grabCut(img,mask,None,bg,fg,iters,cv2.GC_INIT_WITH_MASK)
    m=((mask==cv2.GC_FGD)|(mask==cv2.GC_PR_FGD)).astype(np.uint8)*255
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    # keep largest components
    n,lab,st,_=cv2.connectedComponentsWithStats(m)
    keep=np.zeros_like(m)
    for i in range(1,n):
        if st[i,4]>200: keep[lab==i]=255
    keep=cv2.GaussianBlur(keep,(0,0),0.9)
    rgba=np.dstack([cv2.cvtColor(img,cv2.COLOR_BGR2RGB),keep]); Image.fromarray(rgba).save(name)
    return rgba
gc((250,20,700,320),'land/logo_raw.png')
# preview on magenta + dark checker
im=Image.open('land/logo_raw.png'); 
for nm,c in [('mag',(255,0,200)),('lt',(230,230,230))]:
    b=Image.new('RGB',im.size,c); b.paste(im,(0,0),im); b.save(f'/tmp/logo_{nm}.png')

# ---- spinner: ring dots + sandal
rgba=gc((345,515,615,790),'land/spin_raw.png',shrink=8)
h,w=rgba.shape[:2]; cx,cy=135,127
yy,xx=np.mgrid[0:h,0:w]; r=np.hypot(xx-cx,yy-cy)
al=(rgba[...,3]>40).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(al)
big=1+int(np.argmax(st[1:,4])); isS=np.isin(lab,[big])
isS=cv2.dilate(isS.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool)
ring=rgba.copy(); ring[...,3]=np.where(isS,0,rgba[...,3]).astype(np.uint8)
san=rgba.copy(); san[...,3]=np.where(isS,rgba[...,3],0).astype(np.uint8)
Image.fromarray(ring).save('land/spin_ring.png'); Image.fromarray(san).save('land/spin_sandal.png')
b=Image.new('RGB',(w*2+10,h),(60,30,70)); a=Image.fromarray(ring); c=Image.fromarray(san); b.paste(a,(0,0),a); b.paste(c,(w+10,0),c); b.save('/tmp/spin.png')
# ---- runner + exclamation + flying sandal (tip panel art)
rgba=gc((540,1310,870,1520),'land/runner_raw.png',shrink=6)
im=Image.fromarray(rgba); b=Image.new('RGB',im.size,(255,0,200)); b.paste(im,(0,0),im); b.save('/tmp/runner.png')

rgba=gc((248,1334,304,1408),'land/bulb.png',shrink=3)
# people icon (white on dark) by luminance
p=cv2.cvtColor(src[870:932,326:408],cv2.COLOR_BGR2RGB).astype(np.float32); L=p.mean(2)
a=np.clip((L-140)/70,0,1); rgb=np.full_like(p,255)
Image.fromarray(np.dstack([rgb,(a*255)[...,None]]).astype(np.uint8)).save('land/people.png')
