import cv2, numpy as np
from PIL import Image
src = cv2.cvtColor(cv2.imread('L/main.png'), cv2.COLOR_BGR2RGB)
cur = cv2.cvtColor(cv2.imread('L/main.jpg'), cv2.COLOR_BGR2RGB)      # already-cleaned menu (live texts removed)
# --- gear sprite (grabcut inside its box) ---
x0, y0, x1, y1 = 1058, 526, 1172, 620
roi = src[y0:y1, x0:x1].copy(); h, w = roi.shape[:2]
mask = np.zeros((h, w), np.uint8); bg = np.zeros((1, 65), np.float64); fg = np.zeros((1, 65), np.float64)
cv2.grabCut(roi, mask, (4, 4, w - 8, h - 8), bg, fg, 8, cv2.GC_INIT_WITH_RECT)
m = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
# gear is light blue: keep light-blue pixels inside the grabcut mask (drops the darker button blue)
r, g, b = roi[..., 0].astype(int), roi[..., 1].astype(int), roi[..., 2].astype(int)
light = ((b > 170) & (g > 120) & (r > 60)) | ((b > 120) & (r < 120) & (g > 90) & (b - r > 60) & (g > 140))
m2 = (m > 0) & light
m2 = cv2.morphologyEx(m2.astype(np.uint8) * 255, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(m2); big = 1 + np.argmax(st[1:, 4]); m2 = np.where(lab == big, 255, 0).astype(np.uint8)
m2 = cv2.morphologyEx(m2, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
a = cv2.GaussianBlur(m2, (3, 3), 0.8)
Image.fromarray(np.dstack([roi, a])).save('L/gear.png')
# --- clean the settings button: gear + label -> plain blue button ---
inp = np.zeros(cur.shape[:2], np.uint8)
inp[y0:y1, x0:x1] = cv2.dilate(np.maximum(m, m2), np.ones((13, 13), np.uint8))
tx0, ty0, tx1, ty1 = 1028, 596, 1196, 660
t = cur[ty0:ty1, tx0:tx1].astype(int); white = (t.min(2) > 150).astype(np.uint8) * 255
inp[ty0:ty1, tx0:tx1] = np.maximum(inp[ty0:ty1, tx0:tx1], cv2.dilate(white, np.ones((11, 11), np.uint8)))
out = cv2.inpaint(cur, inp, 7, cv2.INPAINT_TELEA)
Image.fromarray(out).save('L/main.jpg', quality=94, subsampling=0, optimize=True)
Image.fromarray(out[500:720, 960:1270]).resize((620, 440)).save('/tmp/btn_clean.png')
s = Image.new('RGB', (w * 3, h * 3), (70, 40, 80)); gi = Image.open('L/gear.png').resize((w * 3, h * 3)); s.paste(gi, (0, 0), gi); s.save('/tmp/gear.png')
