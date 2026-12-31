import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
im = np.array(Image.open('orig.png').convert('RGBA')).astype(int)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
mx = im[..., :3].max(-1); mn = im[..., :3].min(-1); lum = im[..., :3].mean(-1)
yy, xx = np.mgrid[0:1024, 0:1024]; rad = np.hypot(xx-512, yy-512)

def pmask(p):
    m = Image.new('L', (1024, 1024), 0); ImageDraw.Draw(m).polygon(p, fill=255); return np.array(m) > 0

blue = ((b - r >= 5) | ((mx < 48) & (b >= r - 1))) & (rad < 466) & (im[..., 3] > 200)
REGION = pmask([(268,402),(305,394),(335,400),(366,398),(372,360),(366,305),(398,268),(404,232),(470,222),(522,240),(565,254),(625,262),
               (662,292),(668,378),(715,398),(765,396),(800,470),(872,640),(874,800),(750,935),(722,945),(706,912),(690,884),(604,866),
               (580,842),(565,818),(512,860),(450,820),(445,838),(414,868),(336,892),(322,945),(300,940),(270,925),(190,915),(150,800),(150,600),(225,520),(262,455)])
# white ear tufts stay as they are
white = (mn > 160)
lab, _ = ndimage.label(white)
tuft = np.zeros_like(white)
for sx, sy in ((330,335), (322,372), (352,310), (690,335), (700,372), (668,310)):
    if lab[sy, sx]: tuft |= lab == lab[sy, sx]
tuft = ndimage.binary_dilation(ndimage.binary_fill_holes(ndimage.binary_closing(tuft, iterations=3)), iterations=2)
TUFTS = tuft
eyes = (pmask([(376,540),(474,560),(474,605),(372,605)]) | pmask([(550,560),(648,540),(652,605),(550,605)])) & (lum > 140)
mask = blue & REGION & ~TUFTS & ~eyes
# red liner (and the lash tail) that runs over the hair is replaced by hair
FORCE = pmask([(320,536),(385,536),(377,578),(371,620),(367,662),(320,662)]) | pmask([(641,538),(704,536),(704,668),(660,668),(655,632),(650,592),(642,556)])
mask |= FORCE
mask = ndimage.binary_closing(mask, iterations=1) | mask
lab, n = ndimage.label(mask); s = ndimage.sum(mask, lab, range(1, n+1))
mask = np.isin(lab, [i+1 for i, v in enumerate(s) if v > 120])
holes, n = ndimage.label(~mask); hs = ndimage.sum(~mask, holes, range(1, n+1))
mask |= np.isin(holes, [i+1 for i, v in enumerate(hs) if v < 40]) & ~TUFTS
# ears: the dark fur outside the hair region
ear = ((b - r >= 3) | ((mx < 60) & (b >= r - 2))) & ~mask & ~TUFTS & (rad < 466) & (yy < 420) & (pmask([(240,100),(430,230),(430,420),(240,420)]) | pmask([(600,230),(790,100),(790,420),(600,420)])) & (im[..., 3] > 200)
