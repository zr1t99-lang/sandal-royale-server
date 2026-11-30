import cv2, numpy as np
from PIL import Image, ImageDraw
src=cv2.cvtColor(cv2.imread('src/match.png'),cv2.COLOR_BGR2RGB)
# tile geometry (original px): left empty tile 620-734 x 1017-1137
def rr_mask(w,h,pad,r,ss=4):
    m=Image.new('L',(w*ss,h*ss),0); d=ImageDraw.Draw(m)
    d.rounded_rectangle([pad*ss,pad*ss,(w-pad)*ss-1,(h-pad)*ss-1],radius=r*ss,fill=255)
    return np.array(m.resize((w,h),Image.LANCZOS))
X0,Y0,X1,Y1=616,1013,738,1141   # crop with 4px margin
tile=src[Y0:Y1,X0:X1].copy()
w,h=X1-X0,Y1-Y0
mask=rr_mask(w,h,2,32)
Image.fromarray(np.dstack([tile,mask])).save('tile_empty.png')
# blank: remove silhouette
lum=tile.mean(2)
sil=np.zeros((h,w),np.uint8)
sx0,sy0,sx1,sy1=648-X0,1046-Y0,709-X0,1112-Y0
sub=lum[sy0:sy1,sx0:sx1]
sil[sy0:sy1,sx0:sx1]=(sub>80)*255
sil=cv2.dilate(sil,np.ones((7,7),np.uint8))
blank=cv2.inpaint(tile,sil,6,cv2.INPAINT_TELEA)
Image.fromarray(np.dstack([blank,mask])).save('tile_blank.png')
# crown
CX0,CY0,CX1,CY1=102,966,178,1024
c=src[CY0:CY1,CX0:CX1].astype(np.float32)/255
hsv=cv2.cvtColor((c*255).astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.float32)
S,V=hsv[...,1]/255,hsv[...,2]/255
a=np.clip((V-0.40)/0.18,0,1)*np.clip((S-0.25)/0.2,0,1)
a[44:,:8]=0; a[44:,-8:]=0; a[:3]=0
a=cv2.GaussianBlur(a,(3,3),0.6)
Image.fromarray(np.dstack([(c*255).astype(np.uint8),(a*255).astype(np.uint8)])).save('crown.png')
print(w,h)
