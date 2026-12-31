"""New outfit (hooded black jacket, red lining, wolf-pattern top, silver wolf clasp) and under-eye accent for cellinia_texas."""
import math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
from playwright.sync_api import sync_playwright
from engine import Art, bez, bezd, split, poly
import re, os
import hairtools as HT
# the hair colour is set once, in step1_hair.py; this step follows it
HAIR_COLOR = None
_m = re.search(r'^HAIR_COLOR\s*=\s*[\'"](#[0-9a-fA-F]{6})', open('step1_hair.py').read(), re.M)
if _m: HAIR_COLOR = _m.group(1)

H = 1200
INK = '#140a0b'
a = Art(9); r = a.r

def taper(q, w, col, op=1.0):
    L, R = [], []
    for i in range(15):
        t = i/14
        x, y = bez(q, t); x2, y2 = bez(q, min(1, t+.01)); x1, y1 = bez(q, max(0, t-.01))
        n = math.hypot(x2-x1, y2-y1) or 1; nx, ny = -(y2-y1)/n, (x2-x1)/n
        h = w/2*math.sin(math.pi*min(.96, max(.04, t)))**.8
        L.append((x+nx*h, y+ny*h)); R.append((x-nx*h, y-ny*h))
    a.path(poly(L + R[::-1]), col, 'none', 0, op)

def layer(name):
    a.add('<g id="%s">' % name)

def M(d):      # mirror a path of absolute M/L/C/Q commands about x=512
    out, i = [], 0
    for tok in d.replace('M', ' M ').replace('L', ' L ').replace('C', ' C ').replace('Q', ' Q ').replace('Z', ' Z ').split():
        if tok in 'MLCQZ': out.append(tok); i = 0
        else:
            out.append('%g' % (1024-float(tok) if i % 2 == 0 else float(tok))); i += 1
    return ' '.join(out)

silver = a.lin([(0, '#ffffff'), (.35, '#cfd3de'), (.62, '#868b9b'), (.82, '#c3c7d3'), (1, '#6e7282')], 0, 0, 1, 1)

# ======================= behind the figure
layer('back')
CAPE = 'M300 782C244 790 170 816 128 860C152 872 152 884 134 896C142 942 124 1040 92 1160L330 1160L340 850Z'
for d, hi in ((CAPE, 1), (M(CAPE), 0)):
    a.path(d, a.lin([(0, '#d23238'), (.45, '#a51b27'), (1, '#4e0a14')]), INK, 5)
for sx in (1, -1):
    X = lambda x: 512 + sx*(x-512)
    for x0, y0, x1, y1 in ((250, 808, 150, 950), (216, 846, 128, 1040), (286, 830, 216, 1020)):
        a.softline('M%s %sQ%s %s %s %s' % (X(x0), y0, X(x0-30), (y0+y1)/2, X(x1), y1), '#4a0810', 13, .8, 3)
        a.line('M%s %sQ%s %s %s %s' % (X(x0-9), y0-2, X(x0-41), (y0+y1)/2, X(x1-11), y1), '#ee5a54', 2.6, .75)
_hair0 = len(a.els)
# a little more hair so nothing is missing below the old crop
for sx in (1, -1):
    X = lambda x: 512 + sx*(x-512)
    d = ('M%s 820L%s 820L%s 930L%s 972L%s 942L%s 996L%s 952L%s 984L%s 930L%s 964C%s 920 %s 870 %s 820Z'
         % tuple(map(X, (236, 380, 370, 326, 306, 270, 258, 230, 232, 198, 208, 214, 236))))
    a.path(d, '#121117', INK, 4)
    for i in range(90):
        x, y = r.uniform(236, 345), r.uniform(815, 930); l = r.uniform(40, 90)
        taper([(X(x), y), (X(x-4), y+l*.33), (X(x-7), y+l*.66), (X(x-9), y+l)], r.uniform(1.2, 2.6), r.choice(['#050407', '#2e2d3a', '#3a3a49']), .9)
    for tx, ty, rx, ry in ((198, 964, 232, 850), (232, 984, 258, 862), (270, 996, 292, 868), (326, 972, 330, 870)):
        for j in range(6):
            o = r.uniform(-9, 9)
            taper([(X(rx+o), ry), (X(rx+o*.8-9), ry+(ty-ry)*.4), (X(tx+o*.4+2), ry+(ty-ry)*.75), (X(tx), ty-2)], r.uniform(1.6, 3.4),
                  r.choice(['#050407', '#2e2d3a', '#3a3a49', '#4a4b60']), .95)
a.add('</g>')

# ======================= pointed lock ends that hide where the old crop sliced the hair
layer('mid')
a.defs.append('<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141319" stop-opacity="0"/>'
              '<stop offset=".3" stop-color="#141319"/><stop offset="1" stop-color="#0b0a0f"/></linearGradient>')
fade = 'url(#fade)'
for sx in (1, -1):
    X = lambda x: 512 + sx*(x-512)
    for rx, ry, tx, ty, w in ((268, 800, 212, 940, 50), (300, 812, 254, 962, 52), (338, 822, 296, 972, 48), (250, 786, 196, 900, 34), (370, 830, 340, 958, 40)):
        L = [(rx-w/2, ry), (rx-w/2-12, ry+(ty-ry)*.35), (tx-2, ty-(ty-ry)*.3), (tx, ty)]
        R = [(rx+w/2, ry), (rx+w/2-10, ry+(ty-ry)*.4), (tx+12, ty-(ty-ry)*.3), (tx, ty)]
        L = [(X(x), y) for x, y in L]; R = [(X(x), y) for x, y in R]
        d = ('M%.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1f' % (*L[0], *L[1], *L[2], *L[3])
             + 'C%.1f %.1f %.1f %.1f %.1f %.1fZ' % (*R[2], *R[1], *R[0]))
        a.path(d, fade, 'none', 0)
        for E in (L, R):
            a.line(bezd(split(E, .45, 1)), '#030204', 2.6, .95)
        for j in range(11):
            u = r.uniform(.08, .92); t0 = r.uniform(.05, .35); t1 = r.uniform(.65, .97)
            q = [(L[k][0]*(1-u) + R[k][0]*u, L[k][1]*(1-u) + R[k][1]*u) for k in range(4)]
            taper(split(q, t0, t1), r.uniform(1.2, 2.8), r.choice(['#050407', '#2e2d3a', '#2e2d3a', '#3a3a49', '#55576c']), .9)
a.add('</g>')

if HAIR_COLOR:
    HT.recolor(a.els, [], HAIR_COLOR, _hair0, 0)
    _k = next(i for i, s in enumerate(a.defs) if 'id="fade"' in s)
    _one = [a.defs[_k]]; HT.recolor([], _one, HAIR_COLOR); a.defs[_k] = _one[0]

# ======================= in front of the figure
layer('front')
# fitted high-neck top with a fur / fang pattern
TOP = 'M444 862Q512 896 580 862L640 884C662 950 668 1060 670 1180L354 1180C356 1060 362 950 384 884Z'
a.path(TOP, a.lin([(0, '#34343e'), (.4, '#25252d'), (1, '#15151b')]), INK, 5)
a.begin_clip(TOP)
for sx in (1, -1):
    X = lambda x: 512 + sx*(x-512)
    for q, w in (([(508, 920), (480, 916), (452, 930), (430, 962)], 13), ([(505, 942), (482, 940), (462, 956), (448, 990)], 10),
                 ([(509, 962), (490, 966), (478, 990), (474, 1030)], 12), ([(466, 918), (446, 912), (428, 920), (414, 942)], 8),
                 ([(500, 990), (470, 1000), (446, 1024), (438, 1066)], 11), ([(510, 1008), (502, 1024), (496, 1044), (498, 1080)], 8),
                 ([(452, 952), (434, 964), (424, 988), (422, 1018)], 7), ([(506, 902), (490, 896), (470, 898), (456, 906)], 7)):
        qq = [(X(x), y) for x, y in q]
        taper(qq, w, '#7d7f8e', .85); taper(split(qq, .12, .72), w*.34, '#c6c8d4', .9)
a.softline('M512 916L512 1090', '#0b0b10', 7, .75, 2)
a.softline('M436 900C414 960 408 1050 414 1140', '#000000', 34, .5, 9)
a.softline('M588 900C610 960 616 1050 610 1140', '#000000', 34, .5, 9)
a.end()
# collar band
COL = 'M446 846Q512 884 578 846C580 860 583 874 588 886Q512 928 436 886C441 874 444 860 446 846Z'
a.path(COL, a.lin([(0, '#3b3b47'), (1, '#1d1d25')]), INK, 5)
a.line('M450 856Q512 892 574 856', '#8d8f9e', 2.2, .85)
a.line('M442 880Q512 918 582 880', '#000000', 2.4, .8)
for i in range(13):
    x = 452 + i*10
    a.line('M%s %sl%s 22' % (x, 863 + 17*math.sin(math.pi*(i+.3)/13), (x-512)*.05), '#50505e', 1.8, .7)

# jacket
J = ('M446 858C420 866 388 872 340 884C292 896 236 916 206 950C186 976 174 1040 166 1180L404 1180'
     'C402 1090 406 1000 416 952C424 910 436 880 446 858Z')
for d, sx in ((J, 1), (M(J), -1)):
    X = lambda x: 512 + sx*(x-512)
    a.path(d, a.lin([(0, '#2b2a34'), (.35, '#1b1a21'), (1, '#0c0b10')]), INK, 5.5)
    a.begin_clip(d)
    a.softline('M%s 902Q%s 912 %s 962' % (X(350), X(260), X(212)), '#4b4a5a', 22, .75, 8)
    a.softline('M%s 940Q%s 990 %s 1090' % (X(300), X(282), X(286)), '#000000', 18, .85, 4)
    a.softline('M%s 942Q%s 992 %s 1092' % (X(316), X(299), X(303)), '#454453', 7, .8, 2)
    a.softline('M%s 912Q%s 970 %s 1010' % (X(420), X(372), X(330)), '#000000', 11, .75, 3)
    a.softline('M%s 918Q%s 976 %s 1016' % (X(428), X(383), X(342)), '#403f4d', 5, .8, 2)
    a.end()
    # front edge: piping, zip teeth, stitching
    edge = 'M%s 866C%s 884 %s 912 %s 954C%s 1000 %s 1090 %s 1180' % (X(441), X(430), X(418), X(409), X(400), X(397), X(398))
    a.line(edge, '#6f707f', 4.5); a.line(edge, '#dfe2ec', 2.4, .9, ) if False else None
    a.path(edge, 'none', '#d9dce8', 3, .9, 'stroke-dasharray="2.5 5"')
    a.path('M%s 884C%s 906 %s 932 %s 958C%s 1010 %s 1090 %s 1180' % (X(424), X(408), X(396), X(389), X(381), X(378), X(379)), 'none', '#8b8c9b', 2, .75, 'stroke-dasharray="9 7"')
    # shoulder seam
    a.line('M%s 884C%s 920 %s 962 %s 1012' % (X(322), X(292), X(262), X(250)), INK, 4)
    a.path('M%s 888C%s 924 %s 966 %s 1014' % (X(330), X(300), X(270), X(258)), 'none', '#8b8c9b', 1.8, .7, 'stroke-dasharray="8 7"')
    a.line('M%s 862C%s 874 %s 886 %s 898' % (X(440), X(390), X(320), X(262)), '#77788a', 2.2, .7)

# hood lying over the shoulders, red lining turned out at the edge
HOOD = 'M452 846C414 842 370 856 338 878C316 894 298 914 296 932C322 944 352 946 378 934C396 946 420 932 432 912C440 896 448 884 458 876C448 868 448 856 452 846Z'
for d, sx in ((HOOD, 1), (M(HOOD), -1)):
    X = lambda x: 512 + sx*(x-512)
    a.add('<g transform="translate(0,9)">'); a.soft(d, '#000000', .6, 6); a.add('</g>')
    a.path(d, a.lin([(0, '#3a3946'), (.45, '#201f27'), (1, '#0d0c12')]), INK, 5.5)
    a.line('M%s 858C%s 864 %s 882 %s 902C%s 912 %s 920 %s 928' % (X(440), X(398), X(362), X(342), X(330), X(316), X(302)), '#5d5c6e', 3.4, .85)
    a.softline('M%s 872Q%s 892 %s 926' % (X(424), X(384), X(372)), '#000000', 12, .85, 3)
    a.softline('M%s 876Q%s 898 %s 928' % (X(434), X(398), X(388)), '#4d4c5d', 5, .8, 1)
    lining = 'M%s 932C%s 944 %s 946 %s 934C%s 946 %s 942 %s 934' % (X(296), X(322), X(352), X(378), X(386), X(394), X(400))
    a.line(lining, INK, 11); a.line(lining, '#b3202c', 6.5); a.line(lining, '#f0605a', 1.8, .7)

# chest strap and buckle
strap = 'M404 1000C452 1016 560 1018 620 996L622 1026C560 1048 452 1046 402 1030Z'
a.path(strap, a.lin([(0, '#3c3b47'), (.5, '#1c1b22'), (1, '#0e0d12')]), INK, 4.5)
a.path('M408 1008C456 1023 558 1025 616 1004', 'none', '#a9abb9', 1.8, .8, 'stroke-dasharray="7 6"')
a.path('M408 1025C456 1040 558 1042 618 1019', 'none', '#a9abb9', 1.8, .8, 'stroke-dasharray="7 6"')
a.path('M548 1003L590 998L594 1038L552 1044Z', silver, INK, 4)
a.path('M558 1012L581 1009L583 1029L560 1033Z', '#17161c', INK, 2.5)
a.line('M552 1022L580 1018', '#e9ebf4', 4.5)

# silver rope chain
def chain(q, n, s=1.0):
    for i in range(n):
        t = (i+.5)/n
        x, y = bez(q, t); x2, y2 = bez(q, min(1, t+.02)); x1, y1 = bez(q, max(0, t-.02))
        ang = math.degrees(math.atan2(y2-y1, x2-x1))
        rx, ry = (8.2*s, 4.6*s) if i % 2 == 0 else (7.4*s, 2.6*s)
        a.add('<g transform="translate(%.1f %.1f) rotate(%.1f)">' % (x, y, ang))
        a.add('<ellipse rx="%.1f" ry="%.1f" fill="none" stroke="%s" stroke-width="%.1f"/>' % (rx, ry, INK, 6*s))
        a.add('<ellipse rx="%.1f" ry="%.1f" fill="none" stroke="#c9ccd9" stroke-width="%.1f"/>' % (rx, ry, 2.8*s))
        a.add('<path d="M%.1f %.1fQ0 %.1f %.1f %.1f" fill="none" stroke="#ffffff" stroke-width="1.2"/></g>' % (-rx*.6, -ry*.7, -ry*1.15, rx*.4, -ry*.8))
for q, n, s in (([(424, 930), (466, 962), (560, 964), (626, 930)], 24, 1.0), ([(420, 950), (462, 994), (566, 994), (630, 938)], 27, .85),
                ([(398, 962), (388, 1000), (396, 1050), (392, 1110)], 17, .8)):
    a.add('<g transform="translate(3,8)">'); a.softline(bezd(q), '#000000', 10, .55, 3); a.add('</g>')
    chain(q, n, s)

# right-hand clasp
a.circle(630, 930, 17, silver, INK, 4.5); a.circle(630, 930, 8.5, '#3a3c48', INK, 2.5); a.circle(626, 926, 2.8, '#ffffff', w=0)

# wolf-head clasp
def wolf(cx, cy, s):
    a.add('<g transform="translate(%s %s) scale(%s)">' % (cx, cy, s))
    a.add('<g transform="translate(3,7)">'); a.soft('M-36 -40L-14 -20L14 -20L36 -40L34 -4L44 8L24 18L0 44L-24 18L-44 8L-34 -4Z', '#000000', .65, 5); a.add('</g>')
    a.path('M-35 -42L-13 -22L0 -26L13 -22L35 -42L33 -8L45 9L29 10L32 22L15 21L0 44L-15 21L-32 22L-29 10L-45 9L-33 -8Z', silver, INK, 4.5)
    for k in (1, -1):
        a.path('M%s -34L%s -19L%s -10Z' % (k*30, k*16, k*27), '#565a6a', INK, 1.8)
        a.path('M%s -7L%s -1L%s 0Z' % (k*23, k*7, k*17), '#161720', INK, 1.6)
        a.line('M%s -12L%s -4' % (k*27, k*5), '#ffffff', 2.4, .95)
        a.line('M%s 8L%s 14L%s 34' % (k*27, k*11, k*3), '#5b5f70', 2.2)
    a.path('M-5 -22L0 24L5 -22Z', '#f2f4fb', 'none', 0, .85)
    a.path('M-8 24L8 24L0 34Z', '#1d1e27', INK, 2)
    a.add('</g>')
wolf(402, 936, .96)

# diamond badge on the left front
a.path('M318 950L343 978L318 1008L294 978Z', silver, INK, 4.5)
a.path('M318 960L334 978L318 997L303 978Z', '#23232c', INK, 2)
a.line('M309 980L318 968L327 980M313 989L318 982L323 989', '#e8ebf5', 2.6)
a.add('</g>')

# ---------------- render each layer on its own
def render(name):
    body = ''.join(a.els)
    start = body.index('<g id="%s">' % name)
    nxt = {'back': '<g id="mid">', 'mid': '<g id="front">'}.get(name)
    other = body.find(nxt) if nxt else len(body)
    part = body[start:other]
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="%d" viewBox="0 0 1024 %d"><defs>%s</defs>%s</svg>'
           % (H*2, H, ''.join(a.defs), part))
    with sync_playwright() as pw:
        br = pw.chromium.launch(); pg = br.new_page(viewport={'width': 2048, 'height': H*2})
        pg.set_content('<html><body style="margin:0;background:transparent">' + svg + '</body></html>')
        pg.screenshot(path=name + '.png', omit_background=True); br.close()
    return np.array(Image.open(name + '.png').convert('RGBA').resize((1024, H), Image.LANCZOS)).astype(float)

def over(top, bot):
    at, ab = top[..., 3:]/255, bot[..., 3:]/255
    out = at + ab*(1-at)
    return np.dstack([(top[..., :3]*at + bot[..., :3]*ab*(1-at))/np.maximum(out, 1e-6), out*255])

back, mid, front = render('back'), render('mid'), render('front')

# ---- cut the figure out of the previous portrait
base = np.array(Image.open('base.png').convert('RGBA')).astype(float)
R_, G_, B_ = base[..., 0], base[..., 1], base[..., 2]
yy, xx = np.mgrid[0:1024, 0:1024]; rad = np.hypot(xx-512, yy-512)
lab, _ = ndimage.label((R_ >= 212) & (G_ >= 196) & (R_ >= B_ - 3) & (rad < 467))
figm = (rad < 465) & (lab != lab[70, 512])
lab, n = ndimage.label(figm); sz = ndimage.sum(figm, lab, range(1, n+1)); figm = lab == 1 + int(np.argmax(sz))

# ---- under-eye accent: outer part of the lower lid only, on skin, never on hair
def accent():
    k = 4
    wash = Image.new('L', (1024*k, 1024*k), 0); line = wash.copy()
    for sx in (1, -1):
        X = lambda x: (512 + sx*(x-512))*k
        ImageDraw.Draw(wash).ellipse(sorted([X(373), X(410)]) [:1] + [596*k] + sorted([X(373), X(410)])[1:] + [612*k], fill=255)
        top = [bez([(372, 591), (381, 599), (394, 604), (412, 605)], i/20) for i in range(21)]
        bot = [bez([(372, 600), (383, 607), (397, 609), (412, 605)], i/20) for i in range(21)]
        ImageDraw.Draw(line).polygon([(X(x), y*k) for x, y in top + bot[::-1]], fill=255)
    wash = np.array(wash.filter(ImageFilter.GaussianBlur(5*k)).resize((1024, 1024), Image.LANCZOS))/255
    line = np.array(line.resize((1024, 1024), Image.LANCZOS))/255
    return wash, line
wash, line = accent()
skin = ndimage.gaussian_filter(((base[..., :3].mean(-1) > 130) & (R_ - B_ > -2)).astype(float), .5)
skin = np.clip((skin - .25)/.6, 0, 1)
for alpha, col in ((wash*.6, (214, 52, 58)), (line*.95, (190, 26, 40))):
    al = (alpha*skin)[..., None]
    base[..., :3] = base[..., :3]*(1-al) + np.array(col, float)*al

fig = np.zeros((H, 1024, 4))
fig[:1024, :, :3] = base[..., :3]
fig[:1024, :, 3] = ndimage.gaussian_filter(figm.astype(float), .5)*255*(rad < 465.5)

# the two hair tips that fall over the shoulders stay on top of the jacket
tips = Image.new('L', (1024, H), 0); d = ImageDraw.Draw(tips)
d.polygon([(298, 862), (340, 862), (322, 940), (313, 940)], fill=255)
d.polygon([(690, 862), (726, 862), (716, 932), (707, 932)], fill=255)
tip = fig.copy()
dark = np.zeros((H, 1024)); dark[:1024] = ((R_ < 110) & (B_ >= R_ - 3)).astype(float)
if HAIR_COLOR: dark[:1024] = (base[..., :3].mean(-1) < 120).astype(float)
tip[..., 3] *= np.array(tips)/255 * ndimage.gaussian_filter(dark, .5)
tip[..., 3] *= front[..., 3]/255                  # only where they cross the jacket, so no seam above it

full = over(tip, over(front, over(mid, over(fig, back))))

# ---- move up a little so the outfit shows, then put it on a clean ring with the same white edge
S = .885
inv = (1/S, 0, 512 - 512/S, 0, 1/S, 838 - 752/S)
moved = np.array(Image.fromarray(full.clip(0, 255).astype(np.uint8), 'RGBA').transform((1024, 1024), Image.AFFINE, inv, Image.BICUBIC)).astype(float)
solid = moved[..., 3] > 128
glow = ndimage.gaussian_filter(ndimage.binary_dilation(solid, iterations=10).astype(float), 2)
halo = np.dstack([np.full((1024, 1024, 3), 255.0), glow*255])
fg = over(moved, halo)
disc = Image.new('L', (4096, 4096), 0); ImageDraw.Draw(disc).ellipse((46*4, 46*4, 978*4, 978*4), fill=255)
fg[..., 3] *= np.array(disc.resize((1024, 1024), Image.LANCZOS))/255
ring = np.array(Image.open('ring.png').convert('RGBA')).astype(float)
Image.fromarray(over(fg, ring).clip(0, 255).astype(np.uint8), 'RGBA').save('cellinia_texas.png')
