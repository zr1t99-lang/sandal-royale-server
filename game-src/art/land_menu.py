import cv2, numpy as np
from PIL import Image
exec(open('land_logo.py').read().split("gc((250,20")[0].replace("src/match.png","src/main.png"))
B={'btn_play':((160,930,785,1160),12),'btn_set':((155,1150,462,1375),10),'btn_chr':((482,1150,785,1375),10),'btn_brd':((138,1365,468,1605),10),'btn_shp':((478,1365,800,1605),10),
   'coin':((632,12,704,84),3),'gem':((678,86,752,154),3),'plus':((862,16,928,84),3)}
for k,(bx,sh) in B.items():
    r=gc(bx,f'land/{k}.png',shrink=sh,iters=6); print(k,r.shape)
ims=[Image.open(f'land/{k}.png') for k in B]
W=sum(i.width for i in ims)+10*len(ims); H=max(i.height for i in ims)
c=Image.new('RGB',(W,H),(255,0,200)); x=0
for i in ims: c.paste(i,(x,0),i); x+=i.width+10
c.save('/tmp/menu_sheet.png')
