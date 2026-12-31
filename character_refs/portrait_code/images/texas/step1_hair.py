"""Repaints only the hair of cellinia_texas.png with the same clump / strand technique as my_character_dark.py."""
import ast, math, sys, random
import numpy as np
from PIL import Image
from scipy import ndimage
from engine import Art, bez, bezd, split, poly
from playwright.sync_api import sync_playwright
import hairtools as H

# ================================================ HAIR SETTINGS (safe to edit, see AGENTS.md)
# All coordinates here are STEP 1 pixels (the picture before step 2 shrinks and lifts it).
HAIR_COLOR = None    # e.g. '#5a2a18' recolours the hair, keeping light and dark
HAIR_ADD = []        # extra pointed locks: ['rootL c c TIP c c rootR', ...]  (7 points; both roots inside the hair)
HAIR_CUT = []        # polygons that TRIM the hair outline back to plain background
# =================================================================================

exec(open('mask.py').read())                      # mask (hair), ear, TUFTS
from engine import bez as _bez
for _s in HAIR_ADD:
    _q = [tuple(map(float, v.split(','))) for v in _s.split()]
    _o = [_bez(_q[0:4], t/24) for t in range(25)] + [_bez(_q[3:7], t/24) for t in range(25)]
    mask |= pmask(_o) & (rad < 461) & ~TUFTS
mask |= ndimage.binary_dilation(mask) & (b - r >= 12) & ~TUFTS & ~ear          # blue antialias pixels left on skin

# ---- the strand routines from the male character, unchanged
BLACK_INK = '#030204'
male = open('male.py').read().replace("'#07060a', 'none', 0, .7)", "'#07060a', 'none', 0, .7, 'filter=\"url(#%s)\"' % a.blur(3))")   # softer start on the lock shade
src = ast.parse(male)
want = {'pts', 'lock_d', 'taper', 'clump', 'between', 'gloss', 'fade', 'lock'}
exec(compile(ast.Module([n for n in src.body if isinstance(n, ast.FunctionDef) and n.name in want], []), 'male.py', 'exec'))
_taper = taper
def taper(a, q, w, col, op=1.0): _taper(a, q, w*.78, col, op)      # his head is drawn at a smaller scale

def lit(x, y):
    """glossy band round the crown, plus a fainter one lower down the long side hair"""
    top = 345 + ((x-512)/300)**2*150 + 16*math.sin(x/21) + 10*math.sin(x/8.5)
    k = max(0, 1 - abs(y-top)/66) * (.6 + .4*min(1, abs(x-512)/150))
    low = 665 + 24*math.sin(x/19) + 14*math.sin(x/7.5)
    side = max(0, 1 - abs(y-low)/80) * (.55 if abs(x-512) > 140 else 0)
    return max(k, side)

a = Art(47)
r = a.r
a.path('M0 0H1024V1024H0Z', a.lin([(0, '#1d1c25'), (.35, '#17161e'), (.7, '#0d0c11'), (1, '#121117')]), 'none', 0)
# under-strands following the fall of the hair
for i in range(2400):
    x, y = r.uniform(150, 875), r.uniform(215, 935)
    dx = (x-512)/360; l = r.uniform(45, 120)
    k = max(0, 1 - (y-230)/330)                        # near the crown they radiate from the parting
    ex = dx*l*(.45 + .9*k)
    taper(a, [(x, y), (x+ex*.55, y+l*.34), (x+ex*.66, y+l*.68), (x+ex*.56, y+l)], r.uniform(1.1, 3.0),
          r.choice(['#050407', '#050407', '#08070b', '#262530', '#34343f']), .9)

def mass(s, tone, n=20, shine=True):
    H.record(s, globals(), (1, 0, 1, 0), [])
    L, R = clump(s); d = lock_d(L, R)
    a.add('<g transform="translate(5,9)">'); a.soft(lock_d(split(L, .3, 1), split(R, .3, 1)), '#000000', .5, 6); a.add('</g>')
    lock(a, s, tone, n, shine)

# long hair behind
for i, s in enumerate((
        '300,520 230,640 220,760 196,900 250,790 280,660 360,540', '330,580 270,700 270,820 252,915 312,800 330,690 390,590',
        '390,600 350,720 372,830 352,935 408,820 408,700 440,600', '430,620 400,720 412,800 420,872 440,780 450,700 480,620',
        '724,520 796,640 806,760 830,890 776,790 744,660 664,540', '694,580 754,700 752,820 776,915 712,800 694,690 634,590',
        '634,600 674,720 652,830 672,935 616,820 616,700 584,600', '594,620 624,720 612,800 606,872 584,780 574,700 544,620')):
    mass(s, (0, 2, 1)[i % 3], 18)

# side spikes, outermost first
for s, t in (('360,400 300,520 262,680 174,788 290,730 350,590 412,430', 0), ('664,400 724,520 762,680 850,781 734,730 674,590 612,430', 1),
             ('366,470 340,590 290,720 204,779 310,730 370,620 410,490', 2), ('658,470 684,590 734,720 826,788 714,730 654,620 614,490', 0),
             ('330,520 296,650 300,800 317,934 345,800 352,670 400,540', 1), ('694,520 728,650 724,800 712,928 679,800 672,670 624,540', 2),
             ('380,320 300,420 270,520 196,639 300,580 370,470 440,350', 1), ('644,320 724,420 754,520 838,646 724,580 654,470 584,350', 0),
             ('360,300 290,390 262,500 191,618 262,540 320,440 430,290', 0), ('664,300 734,390 752,500 834,606 746,540 698,440 594,290', 1),
             ('420,270 320,330 280,450 229,561 310,470 370,370 470,290', 3), ('604,270 704,330 744,450 810,557 714,470 654,370 554,290', 3)):
    mass(s, t, 24)

# the two long locks framing the face
mass('420,290 340,380 300,540 382,792 366,640 384,480 500,300', 0, 34)
mass('604,290 684,380 724,540 662,794 670,640 640,480 524,300', 1, 34)
mass('400,330 330,430 300,560 322,700 352,560 380,450 440,350', 3, 18)
mass('624,330 694,430 724,560 704,700 672,560 644,450 584,350', 2, 18)

# crown
mass('500,240 400,240 320,330 290,480 360,380 430,320 560,270', 3, 30)
mass('524,240 624,240 704,330 738,480 664,380 594,320 464,270', 0, 30)

# fringe
for s, t in (('452,268 372,320 340,430 345,544 376,430 430,340 510,280', 1), ('590,268 660,330 668,430 642,532 700,430 690,330 640,275', 2),
             ('470,262 396,320 368,430 391,549 406,440 446,350 530,278', 0), ('548,260 612,330 624,440 627,549 652,440 652,330 612,268', 1),
             ('492,256 430,340 402,450 417,549 436,440 474,350 540,276', 3), ('536,258 584,340 594,450 601,553 624,440 622,340 592,266', 0),
             ('506,258 462,360 444,480 463,592 476,470 504,370 552,278', 1), ('514,258 540,340 556,440 569,533 592,430 592,330 572,266', 3),
             ('512,255 470,360 460,500 472,634 500,520 514,400 566,276', 0), ('500,256 524,370 534,500 573,619 580,500 576,380 564,262', 2)):
    mass(s, t, 24)
mass('488,250 432,360 466,520 521,683 548,540 546,380 566,252', 1, 40)

for _s in HAIR_ADD: mass(_s, 0, 20)
# fine single strands on top for texture
for i in range(420):
    x, y = r.uniform(240, 790), r.uniform(255, 640)
    dx = (x-512)/340; l = r.uniform(36, 100)
    taper(a, [(x, y), (x+dx*l*.4, y+l*.34), (x+dx*l*.5, y+l*.68), (x+dx*l*.42, y+l)], r.uniform(.8, 1.5),
          r.choice(['#3a3a49', '#4a4b60', '#050407', '#050407']), .7)
# soft sheen over the crown band
for x, y, rx, ry, op in ((436, 345, 56, 34, .2), (590, 345, 56, 34, .18), (512, 330, 40, 30, .12)):
    a.ellipse(x, y, rx, ry, '#8c92b4', op, 14)
# the loose strands at the parting
for s, w in (('508,270 494,236 460,226 424,250', 12), ('492,268 470,244 432,240 401,263', 9), ('514,266 510,244 488,232 462,238', 7)):
    taper(a, pts(s), w, '#141319', 1); taper(a, split(pts(s), .15, .85), w*.24, '#666a82', .9)

if HAIR_COLOR: H.recolor(a.els, a.defs, HAIR_COLOR)
svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 1024 1024"><defs>%s</defs>%s</svg>'
       % (''.join(a.defs), ''.join(a.els)))
with sync_playwright() as pw:
    br = pw.chromium.launch(); pg = br.new_page(viewport={'width': 2048, 'height': 2048})
    pg.set_content('<html><body style="margin:0">' + svg + '</body></html>')
    pg.screenshot(path='hair_raw.png'); br.close()
hair = np.array(Image.open('hair_raw.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)).astype(float)

# ---- composite onto the original, only where hair already was
orig = np.array(Image.open('orig.png').convert('RGBA')).astype(float)
out = orig.copy()

# ears: same black as the hair, with some fur grain
lm = orig[..., :3].mean(-1)
black_fur = np.dstack([lm*.66, lm*.63, lm*.76])
if HAIR_COLOR:
    _t = np.array([int(HAIR_COLOR[i:i+2], 16) for i in (1, 3, 5)], float); black_fur = lm[..., None]*.67*_t/max(_t.mean(), 1)
grain = np.zeros((1024, 1024))
rng = random.Random(3)
from PIL import ImageDraw
g = Image.new('L', (4096, 4096), 128); d = ImageDraw.Draw(g)
for tip, base in (((268, 130), (372, 390)), ((756, 130), (652, 390))):
    ux, uy = tip[0]-base[0], tip[1]-base[1]; n = math.hypot(ux, uy); ux, uy = ux/n, uy/n
    for i in range(900):
        x = rng.uniform(min(tip[0], base[0])-30, max(tip[0], base[0])+40); y = rng.uniform(115, 405); l = rng.uniform(9, 24)
        d.line((x*4, y*4, (x+ux*l)*4, (y+uy*l)*4), fill=rng.choice((60, 70, 196, 210)), width=rng.choice((3, 4)))
grain = (np.array(g.resize((1024, 1024), Image.LANCZOS)).astype(float) - 128)*.2
inner = ndimage.gaussian_filter(ndimage.binary_erosion(ear, iterations=3).astype(float), 1)
black_fur += (grain*inner)[..., None]
ea = ndimage.gaussian_filter(ear.astype(float), .5)[..., None]*ear[..., None]
out[..., :3] = out[..., :3]*(1-ea) + black_fur.clip(0, 255)*ea

# the old blue strand lying across the white tufts goes grey with everything else
streak = TUFTS & (orig[..., 2] - orig[..., 0] > 38) & (lm > 95)
grey = np.dstack([lm*1.02, lm*1.02, lm*1.1])
out[..., :3][streak] = grey[streak]

# ink line just inside the edge of the hair
dist = ndimage.distance_transform_edt(mask)
near_tuft = ndimage.binary_dilation(TUFTS, iterations=5)
ink = np.clip(2.8 - dist, 0, 1)*mask*~near_tuft*(rad < 461)*~(ndimage.binary_dilation(ear, iterations=4) & (yy > 370))
hair = hair*(1-ink[..., None]) + np.array([3, 2, 4.])*ink[..., None]

# anti-aliased edge: rebuild the mask outline at 4x
big = np.array(Image.fromarray((mask*255).astype(np.uint8)).resize((4096, 4096), Image.BICUBIC)).astype(float)/255
big = (ndimage.gaussian_filter(big, 4) > .45).astype(np.uint8)*255
soft = np.array(Image.fromarray(big).resize((1024, 1024), Image.BOX)).astype(float)/255*(~TUFTS)*(rad < 466.5)
out[..., :3] = out[..., :3]*(1-soft[..., None]) + hair*soft[..., None]
# what is left of the old see-through brow arcs on the forehead skin
box = (yy >= 505) & (yy < 534) & (((xx >= 388) & (xx < 475)) | ((xx >= 555) & (xx < 640)))
arc = box & ~mask & (orig[..., 0] - orig[..., 2] < 30) & (lm < 200)
away = ndimage.gaussian_filter(soft, .5) < .04                  # leave the soft edge of the fringe alone
arc = ndimage.binary_dilation(arc & away) & box & away
skin = box & ~arc & ~mask & (lm > 180)
_, (iy, ix) = ndimage.distance_transform_edt(~skin, return_indices=True)
out[..., :3][arc] = orig[iy[arc], ix[arc], :3]
if HAIR_CUT:
    ring = np.array(Image.open('ring.png').convert('RGBA')).astype(float)
    cut = np.zeros((1024, 1024), bool)
    for _p in HAIR_CUT: cut |= pmask(_p)
    out[cut & (rad < 466)] = ring[cut & (rad < 466)]
Image.fromarray(out.clip(0, 255).astype(np.uint8), 'RGBA').save('cellinia_texas.png')
H.save_shapes()
