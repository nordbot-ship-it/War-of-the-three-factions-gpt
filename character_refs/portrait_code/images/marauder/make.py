"""Huntvar Marauder: spiky hair replaced by a side-parted curtain cut. Armour, fur, neck, mouth and eyes come from the original."""
import math, random
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from playwright.sync_api import sync_playwright
from engine import Art, bez, bezd, split, poly
import hairtools as H

# ================================================ HAIR SETTINGS (safe to edit, see AGENTS.md)
HAIR_WARP = []                  # [(x, y, radius, dx, dy), ...] in pixels of the finished 1024 image
SHIFT = 21                      # bigger = whole cut moves LEFT
SCALE_X, SCALE_Y = 1.88, 1.72   # width / height of the whole cut
TILT = 4.1                      # degrees, levels the head tilt of the reference
# hair colours from darkest to lightest (r, g, b)
PAL = [(30,20,14), (52,37,27), (78,59,44), (108,86,66), (142,117,92), (178,153,123), (206,185,155)]
# =================================================================================

a = Art(21); r = a.r
INK = '#261610'
orig = np.array(Image.open('orig.png').convert('RGBA')).astype(float)
R, G, B = orig[..., 0], orig[..., 1], orig[..., 2]
yy, xx = np.mgrid[0:1024, 0:1024]; rad = np.hypot(xx-512, yy-512)

def pmask(p):
    m = Image.new('L', (4096, 4096), 0); ImageDraw.Draw(m).polygon([(x*4, y*4) for x, y in p], fill=255)
    return np.array(m.resize((1024, 1024), Image.LANCZOS)).astype(float)/255

def svg_layer(els, name):
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 1024 1024"><defs>%s</defs>%s</svg>'
           % (''.join(a.defs), ''.join(els)))
    with sync_playwright() as pw:
        br = pw.chromium.launch(); pg = br.new_page(viewport={'width': 2048, 'height': 2048})
        pg.set_content('<html><body style="margin:0;background:transparent">' + svg + '</body></html>')
        pg.screenshot(path=name + '.png', omit_background=True); br.close()
    return np.array(Image.open(name + '.png').convert('RGBA').resize((1024, 1024), Image.LANCZOS)).astype(float)

def over(top, bot):
    at, ab = top[..., 3:]/255, bot[..., 3:]/255
    out = at + ab*(1-at)
    return np.dstack([(top[..., :3]*at + bot[..., :3]*ab*(1-at))/np.maximum(out, 1e-6), out*255])

def rgba(rgb, alpha):
    return np.dstack([rgb, np.clip(alpha, 0, 1)*255])

# ------------------------------------------------------------------ face
JAW = [(333,580),(340,650),(349,702),(368,736),(418,771),(455,797),(474,808),(513,811),(552,808),(571,797),(608,771),(657,736),(677,702),(684,650),(687,600)]
FACE = [(345,250),(336,340),(330,440),(330,520)] + JAW + [(690,520),(690,400),(678,300),(640,230),(580,190),(512,178),(440,190),(380,225)]
face_a = pmask(FACE)

# skin colour carried smoothly across everything the old fringe covered
valid = (face_a > .99) & (R > 214) & (G > 188) & (B > 165) & (R-B > 25) & (R-B < 80)
for x0, y0, x1, y1 in ((360,430,480,545), (548,430,668,545), (462,540,512,645), (450,670,580,720)):
    valid[y0:y1, x0:x1] = False
valid = ndimage.binary_erosion(valid, iterations=4)
def spread(sig):
    w = ndimage.gaussian_filter(valid.astype(float), sig)
    return np.dstack([ndimage.gaussian_filter(orig[..., c]*valid, sig)/np.maximum(w, 1e-9) for c in range(3)]), w
near, wn = spread(14); far, _ = spread(60)
k = np.clip(wn/.12, 0, 1)[..., None]
skin = near*k + far*(1-k)
# soft shading down both sides of the face, as in the original
side = np.clip((np.abs(xx-512) - 122)/55, 0, 1)*np.clip((700-yy)/60, 0, 1)
skin = skin*(1 - .55*side[..., None]) + np.array([226, 172, 152.])*(.55*side[..., None])
rng = np.random.default_rng(4)
dots = np.zeros((1024, 1024))
for _ in range(42):
    x, y = int(rng.uniform(370, 660)), int(rng.uniform(560, 660)); dots[y:y+3, x:x+3] = .17
dots = ndimage.gaussian_filter(dots, .7)[..., None]
skin = skin*(1-dots) + np.array([160, 110, 90.])*dots
# below the old fringe the original face is kept untouched
keep = np.zeros((1024, 1024))                 # the lower face is redrawn too, for the new jaw and mouth
face_rgb = skin*(1-keep[..., None]) + orig[..., :3]*keep[..., None]
face = rgba(face_rgb, np.maximum(face_a, ndimage.binary_dilation(face_a > .5, iterations=4)*keep*(yy > 682)))

# brows, lids, nose
els = []
def path(d, fill='none', stroke='none', w=0, extra=''):
    els.append('<path d="%s" fill="%s" stroke="%s" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round" %s/>' % (d, fill, stroke, w, extra))
for flip in ('', 'transform="translate(1026 0) scale(-1 1)"'):
    els.append('<g %s>' % flip)
    path('M542 473L562 455Q583 443 602 442Q632 442 664 457L664 463Q632 459 600 464L553 489Z', '#4a3629', INK, 2)
    for i in range(12):
        x = 560 + i*8
        path('M%d %dl11 -6' % (x, 462 - 14*math.sin(min(1, (i+1)/9)*1.6)), stroke='#7b5c43', w=1.6)
    path('M570 492Q601 475 660 482', stroke='#b07766', w=3.6)
    els.append('</g>')
els.append('<defs><linearGradient id="ns" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cf9f8d" stop-opacity="0"/>'
           '<stop offset=".45" stop-color="#cf9f8d"/></linearGradient><filter id="b4"><feGaussianBlur stdDeviation="4"/></filter></defs>')
path('M508 520C504 560 492 585 470 606C478 620 492 630 509 636Z', 'url(#ns)')
path('M500 558C494 576 486 592 471 605', stroke='#8d6f66', w=2.6, extra='opacity=".8"')
path('M523 535L524 622', stroke='#fff3ea', w=13, extra='opacity=".28" filter="url(#b4)"')
feat = svg_layer(els, 'feat')

# one clean eye: the uncovered part of the original right eye, outer corner drawn in, then mirrored for the left
els = []
path('M634 498Q652 502 665 513Q652 525 634 535Z', '#f4eeee')
path('M626 494Q652 492 673 516L662 515Q648 505 626 505Z', '#1e0f0b', '#1e0f0b', 2)
path('M641 533Q655 528 664 517', stroke='#3c1c15', w=4)
corner = svg_layer(els, 'corner')
m = pmask([(554,526),(563,512),(580,501),(605,493),(639,492),(639,541),(615,540),(590,534),(570,525)])
eye = over(rgba(orig[..., :3], ndimage.gaussian_filter(m, .6)), corner)
flipped = np.zeros_like(eye)
flipped[:, 3:1024] = eye[:, 1023:2:-1]                      # mirror about x = 513
# nostrils straight from the original
nm = np.zeros((1024, 1024)); nm[616:652, 468:548] = 1
nostril = rgba(orig[..., :3], ndimage.gaussian_filter(nm, 3)*(np.abs(orig[..., :3].mean(-1)) < 150))
face = over(nostril, over(eye, over(flipped, over(feat, face))))
face[..., 3] = np.maximum(face_a, (face_a > .02)*keep)*255 if False else face[..., 3]
# jaw, chin and mouth
els = ['<defs><filter id="j2"><feGaussianBlur stdDeviation="2"/></filter><filter id="j7"><feGaussianBlur stdDeviation="7"/></filter>'
       '<linearGradient id="ul" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c665c"/><stop offset="1" stop-color="#87524a"/></linearGradient>'
       '<linearGradient id="ll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a96f64"/><stop offset=".55" stop-color="#bb8376"/>'
       '<stop offset="1" stop-color="#cc9787"/></linearGradient></defs>']
# cel shade down the near side of the jaw, and a lighter one opposite
path('M336 600L341 650L350 702L369 735L418 770L455 796L476 807L470 793L432 766L392 728L372 690L364 640L360 600Z', '#dfa690', extra='opacity=".8"')
path('M684 620L681 660L674 701L655 735L607 770L571 796L550 807L556 793L592 768L636 730L656 694L664 640L668 610Z', '#e4ad97', extra='opacity=".65"')
# planes that give the chin its corners
path('M458 794Q464 776 478 764', stroke='#cf9780', w=5, extra='opacity=".32" filter="url(#j2)"')
path('M568 794Q562 776 548 764', stroke='#cf9780', w=5, extra='opacity=".28" filter="url(#j2)"')
path('M484 800Q513 806 542 800', stroke='#d6a08a', w=6, extra='opacity=".55" filter="url(#j2)"')
els.append('<ellipse cx="514" cy="779" rx="30" ry="14" fill="#fbe0d0" opacity=".75" filter="url(#j7)"/>')
path('M513 768L513 786', stroke='#cc937d', w=3, extra='opacity=".45" filter="url(#j2)"')
# philtrum and the shadow the lower lip throws
path('M505 656Q503 665 501 672M521 656Q523 665 525 672', stroke='#d3a08b', w=2.6, extra='opacity=".3"')
path('M482 724Q513 735 544 724Q530 731 513 731Q496 731 482 724Z', '#b97e6b', stroke='#b97e6b', w=4, extra='opacity=".6" filter="url(#j2)"')
# lips
path('M453 696C470 691 488 682 502 682Q508 682 513 684Q518 682 524 682C538 682 556 691 573 696C552 699 534 697 513 698C492 697 474 699 453 696Z', 'url(#ul)')
path('M457 697C474 700 494 698 513 699C532 698 552 700 569 697C560 710 540 719 513 719C486 719 466 710 457 697Z', 'url(#ll)')
path('M452 696C474 700 492 697 513 699C534 697 552 700 574 696', stroke='#4a221d', w=4.2)
path('M450 693Q452 697 456 699M576 693Q574 697 570 699', stroke='#6d3a32', w=2.6)
path('M478 691Q490 683 502 682Q508 682 513 684Q518 682 524 682Q536 683 548 691', stroke='#7d4a43', w=1.6, extra='opacity=".5"')
path('M478 710Q494 719 513 719Q532 719 548 710', stroke='#9d5f55', w=2, extra='opacity=".65"')
path('M492 710Q503 713 512 712M524 711Q532 710 538 708', stroke='#e8bfb2', w=3.4, extra='opacity=".45" filter="url(#j2)"')
# line art
path('M330 440C329 500 330 545 334 585L340 650L349 700Q355 722 368 736L418 771L453 796Q465 809 486 810L540 810Q561 809 573 796L608 771L657 736Q671 722 677 700L684 650L690 450', stroke=INK, w=6.5)
face = over(svg_layer(els, 'jaw'), face)

# ------------------------------------------------------------------ body: armour, fur and neck cut from the original
BODY = pmask([(80,1024),(80,800),(137,785),(139,750),(156,745),(172,749),(194,764),(206,739),(234,741),(252,767),(266,741),(294,749),(313,791),
              (326,777),(346,775),(357,786),(376,792),(376,775),(380,726),(420,755),(493,795),(533,795),(600,757),(645,722),(649,780),(672,778),
              (686,786),(702,800),(721,784),(731,755),(760,740),(756,776),(772,768),(789,749),(821,737),(810,764),(836,764),(857,749),
              (890,751),(869,777),(900,790),(960,840),(960,1024)])
bgcol = ((R > 238) & (G > 232) & (B > 222)) | ((np.abs(R-234) < 9) & (np.abs(G-214) < 9) & (np.abs(B-176) < 12)) | ((R > 240) & (G > 225) & (B > 195))
neck = (xx > 376) & (xx < 648) & (yy < 850)
body = rgba(orig[..., :3], np.minimum(BODY, orig[..., 3]/255)*(~bgcol | neck)*(rad < 465.5))

# ------------------------------------------------------------------ dark blue top with a bound V neck
# carry the neck skin down past its old collar line, so the V opens onto bare skin
neckline = np.interp(np.arange(1024), [376,417,467,513,567,617,649], [792,810,830,838,828,810,792])
bx = body.copy()
for x in range(384, 642):
    y0 = int(neckline[x]) - 15
    fill = orig[y0-4:y0, x, :3].mean(0)
    for y in range(y0, 940):
        t = min(1, (y-y0)/90); k = min(1, (y-y0)/7)
        bx[y, x, :3] = bx[y, x, :3]*(1-k) + (fill*(1-t) + np.array([196, 146, 127.])*t)*k
        bx[y, x, 3] = 255
soft = ndimage.gaussian_filter(bx[..., :3], (1.2, 2.5, 0))
region = (yy > neckline[None, :][0][xx] - 12) & (xx >= 390) & (xx < 636) & (yy < 940)
bx[..., :3][region] = soft[region]
body = bx
els = []
els.append('<defs><linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d3049"/><stop offset=".55" stop-color="#17263b"/>'
           '<stop offset="1" stop-color="#0e1826"/></linearGradient><filter id="b6"><feGaussianBlur stdDeviation="6"/></filter>'
           '<filter id="b2"><feGaussianBlur stdDeviation="2"/></filter></defs>')
# clavicle shading inside the opening
path('M462 868Q486 874 502 892M564 868Q540 874 524 892', stroke='#a87364', w=4, extra='opacity=".55" filter="url(#b2)"')
NECK = 'M376 786C402 812 438 838 481 845L513 898L545 845C588 838 624 812 649 786'
TORSO = NECK + 'C700 800 760 850 790 1024L236 1024C262 860 320 806 376 786Z'
els.append('<g transform="translate(0 -5)">'); path(NECK, stroke='#5a2f27', w=9, extra='opacity=".45" filter="url(#b2)"'); els.append('</g>')
path(TORSO, 'url(#sh)', INK, 5)
# fine ribbed weave
els.append('<clipPath id="tc"><path d="%s"/></clipPath><g clip-path="url(#tc)">' % TORSO)
for i in range(120):
    x = 250 + i*4.5
    path('M%.1f 800Q%.1f 900 %.1f 1024' % (x, x + (x-513)*.03, x + (x-513)*.09), stroke='#34507a' if i % 2 else '#08101b', w=1.3, extra='opacity=".34"')
for d, c, w, o in (('M420 876C408 924 398 966 402 1024', '#060c15', 22, .75), ('M606 876C618 924 628 966 624 1024', '#060c15', 22, .75),
                   ('M440 900C432 940 426 972 428 1024', '#35527c', 8, .5), ('M586 900C594 940 600 972 598 1024', '#35527c', 8, .45),
                   ('M338 848C372 872 388 904 394 950', '#060c15', 14, .75), ('M688 848C654 872 638 904 632 950', '#060c15', 14, .75)):
    path(d, stroke=c, w=w, extra='opacity="%s" filter="url(#b6)"' % o)
els.append('</g>')
# black binding round the neckline and down both sides of the V
OUTER = 'C586 857 544 864 556 862L513 935L470 862C428 855 390 830 360 793'
BIND = NECK + 'L666 793C636 830 598 855 556 862L513 935L470 862C428 855 390 830 360 793Z'
path(BIND, '#0a0d14', INK, 4)
path('M372 797C402 825 437 848 476 854L513 916L550 854C589 848 624 825 654 797', stroke='#45597a', w=2, extra='opacity=".8"')
# contrast stitching just outside the binding
path('M358 804C388 840 424 865 462 872L513 950L564 872C602 865 638 840 668 804', stroke='#b09674', w=2.2, extra='stroke-dasharray="7 6" opacity=".8"')
# the two curved seams across the chest
for dy in (0, 11):
    path('M330 %dC400 %d 448 %d 497 %dM529 %dC578 %d 626 %d 696 %d' % (918+dy, 942+dy, 950+dy, 952+dy, 952+dy, 950+dy, 942+dy, 918+dy),
         stroke='#8d7a62', w=2, extra='stroke-dasharray="6 5" opacity=".75"')
path('M330 912C400 936 448 944 497 946M529 946C578 944 626 936 696 912', stroke='#060b13', w=3.5)
# the line round each fur shoulder, redrawn so it runs unbroken under the tufts
path('M122 799C150 776 174 766 212 766C252 767 292 781 334 807', stroke=INK, w=6.5)
path('M690 809C720 787 760 768 808 766C850 767 880 781 904 800', stroke=INK, w=6.5)
shirt = svg_layer(els, 'shirt')
# the fur shoulders stay on top of the shirt
tan = (R-B > 28) & (G-B > 20) & (orig[..., :3].mean(-1) > 62) & (yy > 735) & (yy < 1010) & ((xx < 420) | (xx > 606)) & (rad < 466)
tan &= ~bgcol                                                               # the cream behind him is tan too
tan = ndimage.binary_fill_holes(ndimage.binary_closing(tan, iterations=3))
lab, n = ndimage.label(tan); sz = ndimage.sum(tan, lab, range(1, n+1)); tan = np.isin(lab, [i+1 for i, v in enumerate(sz) if v > 600])
edge = ndimage.binary_dilation(tan, iterations=5) & (orig[..., :3].mean(-1) < 60) & (R >= B)
edge &= ~ndimage.binary_dilation(shirt[..., 3] > 128, iterations=6)      # no leftovers of the old armour beside the collar
body = body.copy(); body[..., 3] *= pmask([(376,720),(650,720),(650,800),(600,850),(540,870),(513,930),(486,870),(426,850),(376,800)])      # keep only the neck
for x0 in (300, 660):
    edge[755:805, x0:x0+66] &= tan[755:805, x0:x0+66]                      # old hair ends beside the fur tips
# drop stray specks of old armour and hair caught next to the tufts
specks = edge & ~ndimage.binary_dilation(tan, iterations=2)
specks &= ((xx > 270) & (xx < 345) | (xx > 680) & (xx < 755)) & (yy < 800)
edge &= ~specks
edge[770:792, 316:334] = False
edge[748:764, 284:298] = False
fur = rgba(orig[..., :3], ndimage.gaussian_filter((tan | edge).astype(float), .5)*(rad < 465.5))
body = over(fur, over(shirt, body))

# ------------------------------------------------------------------ hair
def pts(s): return [tuple(map(float, q.split(','))) for q in s.split()]

def taper(q, w, col, op=1.0):
    Lp, Rp = [], []
    for i in range(17):
        t = i/16
        x, y = bez(q, t); x2, y2 = bez(q, min(1, t+.01)); x1, y1 = bez(q, max(0, t-.01))
        n = math.hypot(x2-x1, y2-y1) or 1; nx, ny = -(y2-y1)/n, (x2-x1)/n
        h = w/2*math.sin(math.pi*min(.96, max(.04, t)))**.9
        Lp.append((x+nx*h, y+ny*h)); Rp.append((x-nx*h, y-ny*h))
    a.path(poly(Lp + Rp[::-1]), col, 'none', 0, op)

def between(L, Rr, u): return [(L[i][0]*(1-u) + Rr[i][0]*u, L[i][1]*(1-u) + Rr[i][1]*u) for i in range(4)]

def band(x, y):                                  # soft sheen that follows the crown
    top = 262 + ((x-540)/230)**2*105 + 9*math.sin(x/17) + 6*math.sin(x/7)
    return max(0, 1 - abs(y-top)/58)

TONES = [('#4f3e31', '#3a2d23', '#241b14'), ('#5a473a', '#42332a', '#281e17'), ('#665244', '#4b3b30', '#2e231b'), ('#3f3128', '#2e231c', '#1d1510')]

def lock(s, tone=1, n=30, shine=True, shadow=True, soft_root=False):
    p = pts(s); L = p[0:4]; Rr = [p[6], p[5], p[4], p[3]]
    d = 'M%.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1fZ' % (*p[0], *p[1], *p[2], *p[3], *p[4], *p[5], *p[6])
    hi, mid, lo = TONES[tone]
    if shadow:
        a.add('<g transform="translate(3,10)">'); a.soft(d, '#140b06', .45, 7); a.add('</g>')
    if soft_root:                                 # ends added over another lock melt into it instead of starting on an edge
        i = 'sr%d' % len(a.defs)
        a.defs.append('<linearGradient id="%s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="%s" stop-opacity="0"/>'
                      '<stop offset=".45" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient>' % (i, mid, mid, lo))
        a.path(d, 'url(#%s)' % i, 'none', 0)
    else:
        a.path(d, a.lin([(0, mid), (.3, hi), (.68, mid), (1, lo)]), 'none', 0)
    for i in range(n):
        u = r.uniform(.05, .95); q = between(L, Rr, u)
        t0, t1 = r.uniform(.28 if soft_root else 0, .45 if soft_root else .35), r.uniform(.6, .99)
        taper(split(q, t0, t1), r.uniform(1.0, 3.2), r.choice(['#23170f', '#2b1e14', '#2b1e14', '#6e5a4a', '#7d6957', '#94806b']), r.uniform(.5, .85))
    if shine:
        for i in range(n):
            u = r.uniform(.08, .92); q = between(L, Rr, u)
            ts = [t/40 for t in range(41) if band(*bez(q, t/40)) > .15]
            if len(ts) < 2 or r.random() > .8: continue
            t0, t1 = max(0, min(ts) - r.uniform(0, .05)), min(1, max(ts) + r.uniform(0, .08))
            if t1 - t0 > .5: continue
            k = max(band(*bez(q, t)) for t in ts)
            taper(split(q, t0, t1), r.uniform(1.4, 3.4), r.choice(['#9d8871', '#b29d84', '#c9b59b']), .25 + .5*k)
    for E in (L, Rr):                             # line art fades in from the root
        a.line(bezd(split(E, .45 if soft_root else .18, 1)), INK, 2.0, .9)
        a.line(bezd(split(E, .55, 1)), INK, 3.6, .95)

def fine(q, w, col, op=.9): taper(pts(q), w, col, op)

# hair shapes are traced on the reference photo, then mapped so its eyes sit on his eyes
TH = math.radians(TILT)
def P(x, y):
    dx, dy = x-173, y-222
    return (513 - SHIFT + (dx*math.cos(TH) + dy*math.sin(TH))*SCALE_X, 518 + (-dx*math.sin(TH) + dy*math.cos(TH))*SCALE_Y)
def Q(s): return [P(*q) for q in pts(s)]

def tone(v):
    v = min(.999, max(0, v))*(len(PAL)-1); i = int(v); f = v-i
    return '#%02x%02x%02x' % tuple(int(PAL[i][c]*(1-f) + PAL[i+1][c]*f) for c in range(3))

GLEAM = [(84,132,78,20,122,.46), (142,160,62,15,138,.40), (112,56,62,17,148,.30), (292,138,72,13,74,.44), (266,44,34,13,36,.24),
         (168,30,44,10,170,.16), (205,92,55,40,120,-.34), (224,55,34,24,100,-.2), (324,215,60,18,100,-.14), (60,235,55,16,70,-.10)]
def light(X, Y):
    # back from canvas to reference coordinates
    dx, dy = (X-513+SHIFT)/SCALE_X, (Y-518)/SCALE_Y
    x, y = 173 + dx*math.cos(TH) - dy*math.sin(TH), 222 + dx*math.sin(TH) + dy*math.cos(TH)
    v = .40 - max(0, y-225)/330
    for cx, cy, ra, rb, ang, s in GLEAM:
        c, sn = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        u, w = (x-cx)*c + (y-cy)*sn, -(x-cx)*sn + (y-cy)*c
        v += s*math.exp(-((u/ra)**2 + (w/rb)**2))
    return v

def outline(s):
    p = Q(s); return p[0:4], [p[6], p[5], p[4], p[3]], ('M%.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1fZ'
                                                       % (*p[0], *p[1], *p[2], *p[3], *p[4], *p[5], *p[6]))

def strands(L, Rr, n, lo=0.0, spread=.13, wmin=.9, wmax=2.6):
    for i in range(n):
        u = r.uniform(.02, .98); q = between(L, Rr, u)
        t0 = r.uniform(0, .72); t1 = min(.995, t0 + r.uniform(.22, .55))
        seg = split(q, t0, t1)
        v = light(*bez(q, (t0+t1)/2)) + r.gauss(0, spread) + lo
        taper(seg, r.uniform(wmin, wmax), tone(v), r.uniform(.6, .95))

def sheet(s, n=150, shade=.42, edge=.6):
    L, Rr, d = outline(s)
    H.record_poly('sheet %d' % len(H.SHAPES), [bez(L, t/12) for t in range(13)] + [bez(Rr, t/12) for t in range(12, -1, -1)], HAIR_WARP)
    a.add('<g transform="translate(2,9)">'); a.soft(d, '#120a05', shade, 8); a.add('</g>')
    # body of the sheet: short overlapping pieces, blurred so the colour drifts smoothly with the light
    a.path(d, tone(light(*bez(between(L, Rr, .5), .6)) - .05), 'none', 0)
    a.begin_clip(d)
    a.add('<g filter="url(#%s)">' % a.blur(9))
    for k in range(9):
        u0, u1 = k/9, min(1, (k+1.6)/9)
        for j in range(5):
            t0, t1 = j/5, min(1, (j+1.45)/5)
            A = split(between(L, Rr, u0), t0, t1); B_ = split(between(L, Rr, u1), t0, t1)
            v = light(*bez(between(L, Rr, (u0+u1)/2), (t0+t1)/2))
            a.path('M%.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1fL%.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1fZ'
                   % (*A[0], *A[1], *A[2], *A[3], *B_[3], *B_[2], *B_[1], *B_[0]), tone(v-.03), 'none', 0, .9)
    a.add('</g>'); a.end()
    strands(L, Rr, int(n*1.25))
    for E, o in ((L, edge*.6), (Rr, edge)):
        a.line(bezd(split(E, .3, 1)), '#1e130c', 1.9, o)

# short hair at the nape, only just showing behind the jaw
a.add('<g>')
for d in ('M286 500L372 500L380 640L370 706L354 668L338 700L326 656L302 674L300 620Z', 'M738 500L652 500L644 640L652 706L668 668L684 700L698 656L722 674L724 620Z'):
    a.path(d, '#2a1c13', '#1e130c', 2.5)
for x0, s in ((322, 1), (702, -1)):
    for i in range(70):
        x, y = x0 + r.uniform(-28, 44), r.uniform(520, 660); l = r.uniform(24, 52)
        taper([(x, y), (x-2*s, y+l*.33), (x-5*s, y+l*.66), (x-7*s, y+l)], r.uniform(1.2, 2.6), r.choice(['#4e3a2a', '#6c5440', '#140c07']), .9)
a.add('</g>'); nback = len(a.els)

# the whole cut as one mass: full and rounded up top, curving back in at the ends
def path_ref(cmds):
    out = []
    for tok in cmds.split():
        if tok[0] in 'MCLZ':
            out.append(tok[0]); tok = tok[1:]
        if tok:
            out.append('%.1f %.1f' % P(*map(float, tok.split(','))))
    return ' '.join(out)
MASS = path_ref('M217,121 C194,142 158,174 124,195 C106,208 98,230 96,252 C100,266 98,278 94,292 L84,266 L75,288 C62,268 42,236 34,203 '
                'C28,170 38,128 57,94 C84,44 138,6 190,2 C213,1 229,13 238,27 C251,13 276,9 293,29 C322,60 343,122 341,175 C339,222 320,258 294,283 '
                'L289,266 L274,299 L264,284 C270,250 263,224 254,199 C241,170 231,145 217,121 Z')
a.path(MASS, a.lin([(0, '#5a4331'), (.45, '#4a3727'), (1, '#2b1d14')]), 'none', 0)
a.begin_clip(MASS)
for s in ('160,8 70,40 8,175 74,292 66,190 124,88 232,32', '238,26 310,14 362,150 300,286 322,160 292,70 236,58'):
    strands(*outline(s)[:2], 260, -.04)
a.end()

sheet('150,14 66,58 14,176 72,286 60,196 108,100 224,28', 170)
sheet('238,28 306,22 354,148 308,266 320,162 290,72 236,56', 160)
sheet('232,34 140,28 46,128 92,294 80,200 134,92 234,72', 200)
sheet('236,46 292,54 340,180 280,298 296,180 272,98 232,80', 180)
sheet('236,30 196,-2 120,8 52,112 100,62 166,32 236,54', 150, .3, .15)
sheet('238,28 264,6 310,30 330,108 300,66 270,44 240,48', 80, .3, .4)
sheet('234,52 168,66 78,142 98,258 108,196 162,132 228,98', 220, .5)
sheet('232,72 272,108 300,196 275,298 280,200 253,138 222,110', 150, .5)
sheet('230,70 204,106 146,160 94,238 126,186 184,160 221,119', 160, .45)
sheet('224,100 238,150 260,205 267,276 257,218 236,170 216,122', 60, .35, .45)
sheet('226,104 206,142 176,180 126,212 166,188 204,156 219,120', 50, .25, .3)
# fine loose hairs, mostly where the fringe thins out over the face
for q, w in (('222,112 192,154 150,180 104,222', 1.6), ('214,112 180,150 140,180 98,238', 1.4),
             ('224,110 250,160 272,220 264,282', 1.5), ('150,110 90,170 74,230 90,284', 1.5),
             ('120,70 60,130 44,190 60,250', 1.4), ('270,60 320,120 326,200 296,262', 1.4), ('200,120 150,170 120,230 112,278', 1.2)):
    qq = Q(q); taper(qq, w*1.5, tone(light(*bez(qq, .5)) + .1), .85)
# grain round the outside so the rim is not a flat band
a.begin_clip(MASS)
for s, n in (('236,26 200,0 110,10 62,92', 70), ('120,26 60,70 26,150 38,225', 90), ('62,92 34,150 36,205 76,268', 50),
             ('240,28 274,2 318,48 334,130', 70), ('292,36 338,100 350,190 312,268', 90)):
    q0 = pts(s)
    for i in range(n):
        o = r.uniform(1, 15)
        q = [P(x + (175-x)*o/170, y + (170-y)*o/170) for x, y in q0]
        t0 = r.uniform(0, .6); seg = split(q, t0, min(1, t0 + r.uniform(.25, .5)))
        taper(seg, r.uniform(.9, 2.4), tone(light(*bez(q, t0+.15)) + r.gauss(.03, .12)), r.uniform(.5, .85))
a.end()
# feathered ends: fine points of different lengths running past the blunt edge
for (x0, y0), (x1, y1), n in (((46,240), (74,286), 28), ((76,252), (100,282), 20), ((262,250), (282,292), 18), ((290,278), (322,240), 20)):
    for i in range(n):
        u = (i + r.random())/n
        bx, by = x0 + (x1-x0)*u, y0 + (y1-y0)*u
        inx = (173 - bx)*.02
        q = [P(bx-inx*2 + r.uniform(-4, 4), by-44), P(bx-inx + r.uniform(-3, 3), by-22), P(bx, by-6), P(bx+inx*3 + r.uniform(-3, 3), by+r.uniform(2, 15))]
        taper(q, r.uniform(2.6, 5.4), tone(light(*q[1]) - .05 + r.gauss(0, .1)), .97)
# the part
a.line(bezd(Q('238,28 234,50 228,80 218,120')), '#1a100a', 3.2, .75)

back = H.warp_layer(svg_layer(a.els[:nback], 'back'), HAIR_WARP)
front = H.warp_layer(svg_layer(a.els[nback:], 'front'), HAIR_WARP)
H.save_shapes()
# one ink line round the outside of the cut, matching the line art on the rest of him
mk = front[..., 3] > 128
ink = np.clip(2.9 - ndimage.distance_transform_edt(mk), 0, 1)*mk
front[..., :3] = front[..., :3]*(1-.92*ink[..., None]) + np.array([30, 18, 11.])*.92*ink[..., None]

# the fringe casts a soft flat shadow on the skin, matching the cel shading elsewhere
cast = np.zeros((1024, 1024)); cast[11:, 3:] = front[:-11, :-3, 3]/255
cast = ndimage.gaussian_filter(cast, .8)*face_a*np.clip((690-yy)/30, 0, 1)
eyes_clear = 1 - .65*np.clip(ndimage.gaussian_filter((eye[..., 3] + flipped[..., 3] > 128).astype(float), 3)*1.3, 0, 1)
face[..., :3] *= 1 - (cast*eyes_clear)[..., None]*(1 - np.array([.86, .75, .73]))

chin = np.zeros((1024, 1024)); chin[13:] = face[:-13, :, 3]/255
chin = ndimage.gaussian_filter(chin, 3)*((yy > 720) & (body[..., 0] > body[..., 2] + 18) & (body[..., 0] > 110) & (xx > 380) & (xx < 646))
body[..., :3] *= 1 - chin[..., None]*(1 - np.array([.84, .74, .73]))
fig = over(front, over(face, over(body, back)))
solid = fig[..., 3] > 128
glow = ndimage.gaussian_filter(ndimage.binary_dilation(solid, iterations=10).astype(float), 2)
fig = over(fig, rgba(np.full((1024, 1024, 3), 255.0), glow))
fig[..., 3] *= pmask([(512 + 466*math.cos(i/360*6.28319), 512 + 466*math.sin(i/360*6.28319)) for i in range(360)])
ring = np.array(Image.open('ring.png').convert('RGBA')).astype(float)
Image.fromarray(over(fig, ring).clip(0, 255).astype(np.uint8), 'RGBA').save('Huntvar_Marauder.png')
