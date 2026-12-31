"""Moves the wolf up and to the centre of the ring, and joins the artist's own clothing and hair art underneath."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

SRC = 'wolf_original.png'
SCALE = .85
FROM, TO = (526, 642), (512, 533)          # point between the eyes: before -> after
H = 1240

a = np.array(Image.open(SRC).convert('RGBA')).astype(float)
ring = np.array(Image.open('ring.png').convert('RGBA')).astype(float)
d = np.abs(a[..., :3] - ring[..., :3]).max(-1)
yy, xx = np.mgrid[0:1024, 0:1024]; rad = np.hypot(xx-512, yy-512)

# ---- cut the figure out
core = (d > 9) & (rad < 464)
lab, n = ndimage.label(core); sizes = ndimage.sum(core, lab, range(1, n+1))
core = lab == 1 + int(np.argmax(sizes))
holes, n = ndimage.label(~core); hs = ndimage.sum(~core, holes, range(1, n+1))
core |= np.isin(holes, [i+1 for i, s in enumerate(hs) if s < 60])
fringe = ndimage.binary_dilation(core, iterations=3) & (rad < 464)
alpha = np.where(core, 1.0, np.where(fringe, np.clip(d/10, 0, 1), 0))
fig = np.zeros((H, 1024, 4))
fig[:1024] = np.dstack([a[..., :3], alpha*255])
fig[862:, :270, 3] = 0
fig[858:, 772:, 3] = 0

def over(top, bot):
    at, ab = top[..., 3:]/255, bot[..., 3:]/255
    out = at + ab*(1-at)
    rgb = (top[..., :3]*at + bot[..., :3]*ab*(1-at)) / np.maximum(out, 1e-6)
    return np.dstack([rgb, out*255])

# ---- the real lower half: the artist's own crop, registered on the collar (found by template match)
REF = 'lower_body_art.png'
RS, RX, RY = 1.025, 147.13, 847.0
ref = Image.open(REF).convert('RGB')
# outline of the character in that crop (3x coordinates); everything outside is the red backdrop
OUTLINE = [(485,0), (1800,0), (1820,100), (1855,250), (1890,330), (1930,420), (1958,452), (1976,372), (1996,478), (2015,240),
           (2046,448), (2068,378), (2108,302), (2142,278), (2212,140), (2176,288), (2280,170), (2280,927), (170,927),
           (182,858), (196,780), (216,700), (240,620), (266,540), (302,474), (356,446), (376,398), (402,318), (432,220), (461,110)]
m = Image.new('L', (2280, 927), 0); ImageDraw.Draw(m).polygon(OUTLINE, fill=255)
w, h = round(ref.width*RS), round(ref.height*RS)
m = m.resize((w, h), Image.LANCZOS)
layer = np.zeros((H, 1024, 4))
x0, y0 = round(RX), round(RY)
layer[y0:y0+h, x0:x0+w, :3] = np.array(ref.resize((w, h), Image.LANCZOS))
layer[y0:y0+h, x0:x0+w, 3] = np.array(m)
gy = np.arange(H)[:, None]*np.ones((1, 1024))
mask = layer[..., 3]/255
# drop what the old cut-out kept of the backdrop next to the shoulders
keep = ndimage.binary_dilation(mask > .5, iterations=2)
fig[..., 3] *= np.where(gy < 846, 1, keep)
# tidy the hair edge across the join: trim the backdrop rim, and neutralise red that shows between strands
xx1 = np.arange(1024)[None, :]*np.ones((H, 1))
side = (xx1 < 345) | (xx1 > 735)
band = side & (gy >= 840) & (gy < 935)
ext = mask > .5
ext[:y0 + 2] = ext[y0 + 2]                             # so the trim does not eat the top row of the new art
inner = ndimage.binary_erosion(ext, iterations=3, border_value=1)
layer[..., 3] *= np.where(band, ndimage.gaussian_filter(inner.astype(float), .7), 1)
fig[..., 3] *= np.where(side & (gy >= 846) & (gy < 935), inner, 1)
for img in (fig, layer):
    red = side & (xx1 < 790) & (gy >= 828) & (gy < 935) & (img[..., 0] > img[..., 1] + 14)
    lum = img[..., :3].mean(-1)
    img[..., :3][red] = np.dstack([lum, lum, lum*1.06])[red]
# backdrop caught between the fur spikes on the far right
for img in (layer, fig):
    r, g, b = img[..., 0], img[..., 1], img[..., 2]
    purple = (xx1 > 790) & (gy >= 870) & (r > g + 16) & (b > g + 6)
    img[..., 3] *= 1 - ndimage.gaussian_filter(ndimage.binary_dilation(purple).astype(float), .6).clip(0, 1)
# the old glow fades out above the join instead of stopping on a hard line
outer = (xx1 < 313) | (xx1 > 768)
fig[..., 3] *= np.where(outer, np.clip((842 - gy)/22, 0, 1), 1)
layer[..., 3] *= np.clip((gy - 848)/22, 0, 1)          # soft join just under the chin
# same white edge as the rest of the figure
solid = over(layer, fig)[..., 3] > 128
glow = ndimage.gaussian_filter(ndimage.binary_dilation(solid, iterations=8).astype(float), 2)
glow *= np.where(outer, np.clip((gy - 812)/18, 0, 1), np.clip((gy - 846)/10, 0, 1))
halo = np.dstack([np.full((H, 1024, 3), 255.0), glow*255])
full = over(layer, over(fig, halo))

# ---- place it on a clean ring
big = Image.fromarray(full.clip(0, 255).astype(np.uint8), 'RGBA')
inv = (1/SCALE, 0, FROM[0] - TO[0]/SCALE, 0, 1/SCALE, FROM[1] - TO[1]/SCALE)
moved = np.array(big.transform((1024, 1024), Image.AFFINE, inv, Image.BICUBIC)).astype(float)
big_disc = Image.new('L', (4096, 4096), 0); ImageDraw.Draw(big_disc).ellipse((46*4, 46*4, 978*4, 978*4), fill=255)
disc = np.array(big_disc.resize((1024, 1024), Image.LANCZOS)).astype(float)/255
moved[..., 3] *= disc
out = over(moved, ring)
Image.fromarray(out.clip(0, 255).astype(np.uint8), 'RGBA').save('white_wolf_centered.png')
