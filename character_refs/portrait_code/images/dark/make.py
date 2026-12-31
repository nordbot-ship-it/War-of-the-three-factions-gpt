"""Dark-haired swordsman portrait, built on my_character.py.
Put this file in creature_art_kit/code/ and run:  python my_character_dark.py"""
import math, random
from chars import *
from playwright.sync_api import sync_playwright
from PIL import Image
import hairtools as H

# ================================================ HAIR SETTINGS (safe to edit, see AGENTS.md)
HAIR_WARP = []       # [(x, y, radius, dx, dy), ...] in pixels of the finished 1024 image
HAIR_COLOR = None    # e.g. '#8a3b22' recolours every hair shape, keeping light and dark
# =================================================================================

FRAME = 'translate(520 512) scale(.80) translate(-384 -560)'   # 816x1024 measurement frame
MID = 384
SKIN = '#f8d8c4'

_k = 1024/1040
TO_PNG = (0.8*_k, (520 - 0.8*384)*_k, 0.8*0.935*_k, (512 - 0.8*0.935*560)*_k)
def M(p): return [(2*MID-x, y) for x, y in p]

# ------------------------------------------------ hair
# Coordinates follow the front-facing reference, mapped into the 816x1024 frame.
BLACK_INK = '#030204'
HAIR_FIT = 'translate(0 560) scale(1 .935) translate(0 -560)'     # keeps the crown low on the head

def pts(s): return [tuple(map(float, q.split(','))) for q in s.split()]

def lock_d(L, R):
    return bezd(L) + 'C%.1f %.1f %.1f %.1f %.1f %.1fZ' % (*R[2], *R[1], *R[0])

def taper(a, q, w, col, op=1.0):
    """brush stroke: thin at both ends, widest in the middle"""
    L, R = [], []
    for i in range(15):
        t = i/14
        x, y = bez(q, t); x2, y2 = bez(q, min(1, t+.01)); x1, y1 = bez(q, max(0, t-.01))
        n = math.hypot(x2-x1, y2-y1) or 1; nx, ny = -(y2-y1)/n, (x2-x1)/n
        h = w/2*math.sin(math.pi*min(.96, max(.04, t)))**.8
        L.append((x+nx*h, y+ny*h)); R.append((x-nx*h, y-ny*h))
    a.path(poly(L + R[::-1]), col, 'none', 0, op)

def clump(s):
    p = pts(s)                     # root-L, c, c, TIP, c, c, root-R
    return p[0:4], [p[6], p[5], p[4], p[3]]

def between(L, R, t, r=None, j=0):
    return [(L[k][0]+(R[k][0]-L[k][0])*t + (r.uniform(-j, j) if r else 0),
             L[k][1]+(R[k][1]-L[k][1])*t + (r.uniform(-j, j) if r else 0)) for k in range(4)]

def lit(x, y):
    """how strongly the glossy band catches the hair at (x, y)"""
    band = 226 + ((x-372)/330)**2*128 + 17*math.sin(x/23) + 11*math.sin(x/9.5)
    k = max(0, 1 - abs(y-band)/66)
    side = .45 + .55*min(1, abs(x-372)/150) if x < 600 else .75
    return k*side*(1 if x < 430 else .82)

def gloss(a, q, r):
    on = [u/50 for u in range(1, 49) if lit(*bez(q, u/50)) > .12]
    if len(on) < 3: return
    u0, u1 = on[0], on[-1]
    k = lit(*bez(q, (u0+u1)/2))
    if r.random() > .45 + k: return
    u0, u1 = max(0, u0 - r.uniform(0, .06)), min(1, u1 + r.uniform(0, .08))
    if u1 - u0 < .04: return
    taper(a, split(q, u0, u1), r.uniform(3, 6.5), r.choice(['#3f4052', '#4a4b60', '#55576e']), .9*min(1, .35+k))
    if k > .35:
        taper(a, split(q, u0+(u1-u0)*.2, u1-(u1-u0)*.22), r.uniform(1.6, 3.2), r.choice(['#777b95', '#8b90aa', '#6a6d86']), min(1, k+.2))
    if k > .6 and r.random() < .4:
        taper(a, split(q, u0+(u1-u0)*.36, u1-(u1-u0)*.38), 1.5, '#c3c8dc', .9)

def fade(a, L, col_a, col_b):
    i = a.uid(); (x1, y1), (x2, y2) = L[0], L[3]
    a.defs.append('<linearGradient id="%s" gradientUnits="userSpaceOnUse" x1="%s" y1="%s" x2="%s" y2="%s">'
                  '<stop offset="0" stop-color="%s" stop-opacity="0"/><stop offset=".36" stop-color="%s" stop-opacity=".92"/>'
                  '<stop offset=".7" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient>' % (i, x1, y1, x2, y2, col_a, col_a, col_b, col_a))
    return 'url(#%s)' % i

def lock(a, s, tone=0, strands=26, shine=True):
    H.record(s, globals(), TO_PNG, HAIR_WARP)
    L, R = clump(s); d = lock_d(L, R); r = a.r
    base, mid = [('#141319', '#201f29'), ('#191820', '#282733'), ('#0f0e13', '#191820'), ('#1c1b24', '#2d2c39')][tone]
    a.path(d, fade(a, L, base, mid), 'none', 0)
    # deep shade along one side of the clump
    s1 = between(L, R, .7)
    a.path(bezd(split(s1, .22, 1)) + 'C%.1f %.1f %.1f %.1f %.1f %.1fZ' % (*split(R, .22, 1)[2], *split(R, .22, 1)[1], *split(R, .22, 1)[0]),
           '#07060a', 'none', 0, .7)
    for i in range(strands):
        t = (i + r.uniform(.1, .9))/strands
        q = between(L, R, t, r, 3)
        u = r.uniform(.04, .48); v = min(1, u + r.uniform(.3, .62))
        taper(a, split(q, u, v), r.uniform(1.1, 2.8), r.choice(['#050407', '#050407', '#08070b', '#2e2d3a', '#3a3a49']), .92)
    if shine:
        for i in range(int(strands*1.15)):
            gloss(a, between(L, R, r.uniform(.04, .7), r, 2), r)
    taper(a, split(R, .26, 1), 4.2, BLACK_INK, .95)
    taper(a, split(L, .46, 1), 2.6, BLACK_INK, .9)

SIL_TOP = ('6,510 8,440 20,380 42,312 76,240 120,178 170,118 230,82 290,70 355,92,c 374,70 404,52 470,56 540,86 '
           '600,134 656,192 706,262 740,330 764,398 778,442 802,464,c 776,480 780,540 796,594,c 762,588 768,645,c')

def corner_pts(s):
    out = []
    for q in s.split():
        v = q.split(',')
        out.append((float(v[0]), float(v[1])) + (('c',) if len(v) > 2 else ()))
    return out

TOP = ('M-8 590C10 540 0 500 8 440C18 340 60 252 120 178C180 108 260 68 355 92C372 68 392 50 408 52C460 50 510 68 540 86'
       'C650 156 722 268 764 398C772 432 786 452 806 466C792 470 782 474 776 484C778 530 780 564 800 600C786 596 772 590 762 580'
       'C766 608 766 628 772 650')

BACK_OUT = (TOP + 'C756 648 744 640 734 628C744 668 742 694 748 716C732 712 718 700 710 686C716 724 710 750 712 776C698 766 690 756 684 744'
    'C692 800 686 838 694 878C668 862 652 838 644 812C650 856 644 884 638 916C616 896 604 872 598 850C600 886 590 910 572 934'
    'C556 900 552 870 552 840C530 780 460 700 384 700C300 700 250 780 236 860C234 896 232 924 224 954C204 930 194 900 192 872'
    'C184 904 168 930 146 946C146 912 148 880 154 850C142 868 126 874 106 870C122 842 124 810 124 782C112 794 96 798 78 796'
    'C92 772 94 746 92 718C80 728 64 732 46 728C62 712 66 694 62 674C48 674 32 664 18 652C38 640 44 622 42 596C28 596 12 596 -8 590Z')

# fringe edge, read right to left: broad curved blades of uneven length
FRONT_OUT = (TOP + 'C752 650 736 646 722 634C724 656 718 674 704 690C696 668 690 650 684 632C680 652 668 674 648 690C650 650 640 610 628 586'
    'C628 600 622 612 612 622C608 560 590 520 560 484C572 510 578 530 574 552C556 514 530 490 500 470C512 488 514 500 510 514'
    'C492 484 470 460 446 440C438 456 432 476 436 500C424 482 418 462 418 446C404 480 398 530 420 598C378 576 346 536 326 488'
    'C316 500 312 514 314 532C296 506 284 480 282 458C276 476 262 494 240 508C244 490 242 472 236 462C232 492 222 512 204 532'
    'C202 506 200 488 204 468C184 506 172 552 182 606C168 594 160 580 156 564C148 612 148 654 160 700C132 678 118 646 118 614'
    'C112 634 100 650 82 660C90 640 90 624 86 610C76 640 58 666 36 678C48 650 46 628 46 610C36 632 20 648 0 654C20 630 14 606 -8 590Z')

NAPE = [
    '110,560 70,640 80,700 48,728 110,706 132,640 180,580', '130,600 100,700 110,760 80,794 142,752 152,690 200,610',
    '150,640 120,720 130,810 108,868 170,802 172,720 220,650', '170,660 160,760 180,860 150,942 214,862 212,750 250,660',
    '200,700 200,790 222,870 224,950 254,862 252,780 282,700', '650,560 700,640 720,680 744,712 690,702 660,650 610,580',
    '640,580 690,660 700,720 708,772 660,722 640,660 600,590', '620,620 660,700 682,800 690,872 630,802 610,720 570,640',
    '600,650 630,740 640,830 634,914 590,832 570,750 540,660', '570,680 590,780 590,860 572,930 546,862 540,780 510,690',
]
# (clump, tone) drawn back to front: outer sides, crown, fringe, then the sweeping centre piece
FRONT = [
    ('320,95 150,110 10,330 -8,590 72,400 190,200 340,120', 1), ('450,92 630,130 742,260 796,594 784,400 718,180 520,80', 0),
    ('420,90 580,92 720,220 802,464 738,250 640,122 450,75', 1), ('330,120 190,180 50,380 18,652 122,440 222,250 350,140', 0),
    ('440,95 622,160 730,320 768,645 750,420 718,220 520,90', 1), ('320,150 180,260 100,440 62,700 170,470 232,300 350,170', 1),
    ('430,95 600,180 680,370 700,684 722,480 730,270 500,90', 0), ('310,170 200,280 130,450 100,655 200,480 262,300 350,190', 0),
    ('420,100 580,200 628,420 646,686 690,450 690,250 480,90', 3), ('355,95 300,80 180,130 66,290 180,180 280,112 360,105', 3),
    ('360,95 420,52 520,80 650,184 540,142 450,90 370,105', 3), ('420,100 575,200 620,420 636,626 690,440 680,230 470,92', 1),
    ('410,100 540,190 590,370 612,552 660,400 652,220 480,95', 0), ('300,200 200,320 140,500 150,695 204,540 262,350 350,210', 1),
    ('320,190 230,300 156,450 182,606 232,450 292,300 355,200', 0), ('315,120 215,250 170,380 204,532 266,400 296,280 362,140', 3),
    ('400,100 505,200 540,380 574,552 620,400 602,230 462,95', 3), ('340,110 248,240 214,380 240,508 306,390 326,270 380,135', 0),
    ('380,100 465,200 476,380 510,514 560,390 548,220 438,98', 1), ('350,115 270,230 250,390 314,532 340,400 352,260 395,135', 1),
    ('360,105 420,220 410,370 436,500 468,390 505,250 420,105', 0), ('300,120 210,260 190,400 204,532 250,400 270,280 340,130', 2),
    ('330,100 262,240 270,450 420,598 392,450 392,270 428,120', 3),
]
SWEEP = [   # root-L, c, c, TIP, c, c, root-R
    ('236,230 238,330 304,480 428,600 412,478 392,330 366,160', 1),
    ('214,260 196,340 214,440 300,510 292,420 290,320 300,200', 3),
    ('452,170 520,260 556,380 588,536 548,450 498,330 404,190', 1),
]
FLY = [  # single strands breaking the outline
    '355,92 240,50 90,190 22,392', '362,90 480,30 680,150 752,372', '365,88 372,50 420,34 452,44', '352,94 330,62 290,52 262,58',
    '110,300 40,380 34,470 -20,520', '90,480 60,560 40,600 -16,622', '120,560 96,650 70,680 30,688', '690,360 760,420 768,500 816,536',
    '700,480 724,560 752,590 798,622', '150,700 120,800 100,830 66,846', '640,720 668,800 690,830 728,842', '240,300 200,420 200,500 160,562',
    '330,150 290,300 300,420 372,552', '430,130 500,250 520,360 492,474', '470,110 580,210 620,330 590,480', '200,200 120,300 80,420 90,540',
    '372,200 352,330 366,440 448,556', '540,160 640,270 670,400 668,520',
]

def back_hair(a):
    a.add('<g transform="%s">' % HAIR_FIT)
    a.path(BACK_OUT, a.lin([(0, '#1b1a22'), (.6, '#0d0c11'), (1, '#16151c')]), 'none', 0)
    a.begin_clip(BACK_OUT)
    for _ in range(520):
        x, y = a.r.uniform(-10, 790), a.r.uniform(120, 920)
        dx = (x-384)/384; l = a.r.uniform(40, 110)
        taper(a, [(x, y), (x+dx*l*.55, y+l*.33), (x+dx*l*.62, y+l*.68), (x+dx*l*.5, y+l)], a.r.uniform(1.2, 3.2),
              a.r.choice(['#050407', '#050407', '#262530', '#34343f']), .9)
    a.end()
    a.path(BACK_OUT, 'none', BLACK_INK, 4.5)
    for i, s in enumerate(NAPE): lock(a, s, (0, 2, 1)[i % 3], 14, False)
    a.add('</g>')

def front_hair(a):
    r = a.r
    a.add('<g transform="%s">' % HAIR_FIT)
    a.path(FRONT_OUT, a.lin([(0, '#22212c'), (.45, '#17161e'), (1, '#0e0d12')]), 'none', 0)
    a.begin_clip(FRONT_OUT)
    # under-strands flowing out of the crown
    for i in range(460):
        th = r.uniform(-.25, math.pi+.25); R0 = r.uniform(30, 260); R1 = R0 + r.uniform(70, 200)
        P = lambda R, k: (372 + math.cos(th+k)*R*1.12, 92 + math.sin(th+k)*R*1.55)
        bend = .12 if th < math.pi/2 else -.12
        taper(a, [P(R0, -bend), P(R0*.66+R1*.34, 0), P(R0*.34+R1*.66, bend*.4), P(R1, bend)], r.uniform(1.2, 3),
              r.choice(['#08070b', '#08070b', '#2b2a37', '#363646']), .85)
    a.end()
    a.path(FRONT_OUT, 'none', BLACK_INK, 3.4)
    for s, tone in FRONT: lock(a, s, tone)
    for s_, tone in SWEEP:
        L, R = clump(s_); d = lock_d(L, R)
        low_l, low_r = split(L, .34, 1), split(R, .34, 1)
        a.add('<g transform="translate(-6,9)">'); a.soft(lock_d(low_l, low_r), '#000000', .55, 7); a.add('</g>')
        a.path(d, fade(a, L, '#1b1a23', '#24232e'), 'none', 0)
        lock(a, s_, tone, 34)
        taper(a, split(R, .3, 1), 4.6, BLACK_INK, 1)
        taper(a, split(between(L, R, .08), .28, .88), 2.6, '#6c6f88', .9)
    # soft gloss over the whole band, then crisp glints
    a.begin_clip(FRONT_OUT)
    for x, y, rx, ry, op in ((150,328,92,50,.3), (264,252,78,44,.24), (506,248,86,42,.22), (662,330,66,52,.24)):
        a.ellipse(x, y, rx, ry, '#8c92b4', op, 22)
    a.ellipse(384, 140, 66, 46, '#000000', .3, 20)
    a.end()
    for s in FLY: taper(a, pts(s), r.uniform(2.2, 3.4), BLACK_INK, .92)
    for s in FLY[::3]: taper(a, split([(x+9, y+7) for x, y in pts(s)], .2, .8), 1.4, '#6d7088', .8)
    # cowlick at the parting
    for s, w in (('356,100 352,76 372,56 410,54', 11), ('352,100 346,80 330,68 306,66', 8), ('358,104 372,82 398,76 430,86', 8)):
        taper(a, pts(s), w, '#141319', 1); taper(a, split(pts(s), .15, .85), w*.22, '#666a82', .9)
    a.add('</g>')

# ------------------------------------------------ head
FACE = [(384,212),(498,236),(578,318),(608,440),(611,548),(606,650),(592,736),(562,808),(506,866),(444,916),(412,933),
        (384,937),(356,933),(324,916),(262,866),(206,808),(176,736),(162,650),(157,548),(160,440),(190,318),(270,236)]

def neck(a):
    s = SKIN
    d = 'M258 760C262 850 250 920 196 1010L384 1120L572 1010C518 920 506 850 510 760Z'
    a.path(d, a.lin([(0, dk(s, .34)), (.55, dk(s, .12)), (1, dk(s, .03))]), INK, 0)
    a.begin_clip(d)
    a.add('<g transform="translate(0,40)">'); a.soft(smooth(FACE), '#8a4438', .62, 7); a.add('</g>')
    a.path('M262 780C270 860 262 930 232 1000L196 1010C250 920 262 850 258 760Z', '#a9624f', 'none', 0, .5)
    a.softline('M292 830Q318 930 372 1012', '#9a5646', 11, .5, 4)
    a.softline('M476 830Q450 930 396 1012', '#9a5646', 9, .35, 4)
    a.softline('M394 946Q404 960 396 978', '#9a5646', 6, .5, 3)
    a.end()
    a.path(d, 'none', INK, 5.5)

def ear(a, sx):
    a.add('<g transform="%s">' % ('' if sx > 0 else 'translate(768 0) scale(-1 1)'))
    a.add('<g transform="translate(0 34)">')
    d = 'M596 586C610 552 654 540 664 576C674 620 652 672 628 704C614 724 590 728 584 704Z'
    a.path(d, a.lin([(0, SKIN), (1, dk(SKIN, .17))]), INK, 5)
    a.path('M614 584C632 564 652 570 650 598C648 628 634 638 630 654C626 668 614 674 606 666C620 648 608 622 614 584Z', mix(SKIN, '#b0453c', .26), dk(SKIN, .5), 2.6)
    a.line('M610 578C626 558 654 558 656 592', dk(SKIN, .45), 3)
    a.add('</g></g>')

def face_skin(a):
    s = SKIN; d = smooth(FACE)
    a.path(d, a.rad([(0, '#ffeade'), (.55, s), (.85, '#f2c6ae'), (1, '#dca08a')], .52, .52, .62), 'none', 0)
    a.begin_clip(d)
    a.path('M140 480C150 640 180 752 240 828C286 884 332 920 384 934C340 898 286 846 250 792C206 724 190 620 192 480Z', '#c67e6a', 'none', 0, .34)
    a.softline('M606 520C606 700 548 820 438 912', '#b76b55', 20, .28, 8)
    a.add('<g transform="translate(-3,17)" opacity=".5"><g transform="%s">' % HAIR_FIT)
    a.path(FRONT_OUT, '#a9604f', 'none', 0)
    a.add('</g></g>')
    a.softline('M180 440Q384 500 590 440', '#a9604f', 80, .32, 20)
    for x in (246, 522):
        a.ellipse(x, 662, 54, 22, '#f07c70', .09, 12)
        a.ellipse(x, 566, 84, 52, '#c47868', .16, 14)
    a.ellipse(492, 644, 44, 20, '#fff6ee', .6, 9)
    a.ellipse(276, 646, 34, 15, '#fff6ee', .35, 9)
    a.ellipse(384, 894, 30, 14, '#fff1e6', .65, 7)
    a.speckle(d, (170, 340, 600, 920), 200, dk(s, .25), (.7, 1.5), .18)
    a.end()
    a.path(d, 'none', INK, 5.5)

def eye(a, sx):
    """sx=+1 viewer's right. u runs from the inner corner (-) to the outer corner (+)."""
    cx, cy = MID+sx*122, 568
    X = lambda u: cx + sx*u
    P = lambda pts: [(X(u), cy+v) for u, v in pts]
    top = P([(-62,9), (-40,-15), (20,-25), (64,-13)])
    low = P([(64,-13), (50,10), (20,20), (-12,19)]); low2 = P([(-12,19), (-36,18), (-52,15), (-62,9)])
    d = bezd(top) + 'C%.1f %.1f %.1f %.1f %.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1fZ' % (*low[1], *low[2], *low[3], *low2[1], *low2[2], *low2[3])
    a.path(d, '#fbf8f7', 'none', 0)
    a.begin_clip(d)
    a.softline(bezd(top), '#5e4254', 22, .68, 5)
    a.ellipse(X(-52), cy+12, 15, 11, '#dd8d85', .6, 3)
    a.ellipse(X(56), cy, 22, 24, '#b9a7b4', .35, 7)
    ix, iy, r = cx-sx*1, cy-3, 27
    a.circle(ix, iy, r, a.rad([(0, '#8fe0ff'), (.42, '#2f9fe6'), (.76, '#135fae'), (1, '#0a2c5c')], .5, .74, .74), '#08203f', 4)
    for k in range(40):
        th = k/40*2*math.pi + a.r.uniform(-.05, .05); r0 = a.r.uniform(.36, .5)
        a.line('M%.1f %.1fL%.1f %.1f' % (ix+math.cos(th)*r*r0, iy+math.sin(th)*r*r0, ix+math.cos(th)*r*.85, iy+math.sin(th)*r*.85),
               '#bdeeff' if (k % 2 and math.sin(th) > -.2) else '#0f4a86', 1.25, .8)
    a.circle(ix, iy, 11.5, '#05101f', w=0)
    a.circle(ix, iy, 15, 'none', '#0d3a6e', 2.5, .7)
    a.ellipse(ix, iy-r*.8, r*1.2, r*.56, '#071a36', .72, 3)
    a.line('M%.1f %.1fQ%.1f %.1f %.1f %.1f' % (ix-17, iy+16, ix, iy+28, ix+17, iy+16), '#c8f2ff', 3, .75)
    a.circle(ix-11, iy-9, 8, '#ffffff', w=0)
    a.circle(ix+11, iy+11, 3.8, '#ffffff', w=0, op=.92)
    a.circle(ix+15, iy-12, 2, '#ffffff', w=0, op=.8)
    a.end()
    # lower lid
    a.line(bezd(P([(58,-1), (44,13), (20,20), (-6,19)])), '#2a1210', 3.2, .9)
    a.line(bezd(P([(-6,19), (-28,18), (-46,15), (-58,11)])), dk(SKIN, .45), 2.2, .8)
    # upper lash mass
    q = P([(-65,11), (-44,-22), (24,-38), (66,-19), (77,-22), (70,-12), (62,-9), (22,-21), (-38,-12), (-60,8)])
    a.path('M%.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1fL%.1f %.1fQ%.1f %.1f %.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1fZ' % tuple(v for p in q for v in p), '#140a0c', INK, 1.4)
    for p0, p1 in (((56,-23), (69,-30)),):
        a.line('M%.1f %.1fL%.1f %.1f' % (*P([p0])[0], *P([p1])[0]), '#140a0c', 3)
    a.line(bezd(P([(-48,-24), (-20,-45), (34,-50), (66,-32)])), '#8c4f42', 3.2, .9)
    a.softline(bezd(P([(-46,-31), (-18,-50), (34,-54), (64,-38)])), '#c47a66', 9, .35, 4)

def brow(a, sx, op=1):
    X = lambda u: MID+sx*122 + sx*u
    a.add('<g transform="translate(0 10)" opacity="%s">' % op)
    d = 'M%.1f 511C%.1f 498 %.1f 482 %.1f 481C%.1f 480 %.1f 486 %.1f 495C%.1f 492 %.1f 492 %.1f 494C%.1f 499 %.1f 509 %.1f 523Z' % tuple(
        X(u) for u in (-66, -44, -8, 26, 48, 66, 82, 56, 34, 16, -10, -40, -60))
    a.path(d, '#17131a', '#08060a', 1.4)
    for i in range(30):
        t = i/30; x = -62 + t*134; y = 517 - min(1, t*1.7)*30 + max(0, t-.66)*22
        a.line('M%.1f %.1fl%.1f %.1f' % (X(x), y+a.r.uniform(-1, 4), sx*a.r.uniform(9, 17), a.r.uniform(-8, -2)), a.r.choice(['#08060a', '#3a3440', '#121016']), 1.5, .9)
    a.add('</g>')

def nose(a):
    s = SKIN
    a.softline('M366 566C372 610 366 660 356 690', '#b06a58', 12, .28, 5)
    a.path('M372 640C368 670 356 688 346 700C354 714 366 722 378 726C374 700 378 668 372 640Z', '#b87260', 'none', 0, .48)
    a.line('M368 652C365 674 354 690 346 701', dk(s, .45), 2.6, .7)
    a.softline('M395 596L397 686', '#fff6ee', 11, .5, 5)
    a.ellipse(390, 704, 10, 8, '#fffaf4', .9, 2.5)
    a.line('M347 702Q343 716 357 721', dk(s, .52), 3, .85)
    a.line('M369 724Q385 734 401 723', dk(s, .66), 4.2)
    a.line('M414 712Q422 714 420 706', dk(s, .5), 2.8, .8)
    a.ellipse(367, 721, 6.5, 3.2, dk(s, .66), .75)
    a.softline('M362 736Q386 746 408 734', '#b06a58', 8, .35, 4)

def mouth(a):
    s = SKIN
    a.add('<g transform="translate(385 0) scale(1.12 1) translate(-385 0)">')
    a.softline('M385 746L385 768', '#fff4ea', 10, .5, 4)
    up = 'M328 792C346 790 358 779 371 779C378 779 381 783 385 783C389 783 392 779 399 779C412 779 424 790 442 791C420 796 404 798 385 797C366 798 350 796 328 792Z'
    low = 'M336 795C356 799 370 801 385 799C400 801 416 799 434 794C422 813 406 821 385 821C364 821 348 813 336 795Z'
    a.path(low, a.lin([(0, '#cc7a72'), (.6, '#dd948a'), (1, '#efb9a8')]), 'none', 0)
    a.path(up, a.lin([(0, '#cd8078'), (1, '#a85552')]), 'none', 0)
    a.line('M322 791C330 793 342 794 356 795C368 796 376 797 385 795C394 797 404 796 416 795C428 794 440 793 448 790', '#57231f', 3.8)
    a.line('M321 787q-1 4 3 8M449 786q1 4 -3 8', dk(s, .5), 2.2, .7)
    a.ellipse(370, 810, 12, 3.2, '#ffffff', .4, 1.5)
    a.line('M352 807l3 5M398 810l-1 6', '#b86660', 1.2, .45)
    a.line('M366 832Q385 838 406 831', dk(s, .42), 2.8, .7)
    a.softline('M358 846Q385 857 412 846', '#b06a58', 10, .38, 5)
    a.add('</g>')

# ------------------------------------------------ robe
def S2(sx, pts): return [(CX+sx*(q[0]), *q[1:]) for q in pts]

def robe(a):
    WHITE = '#e8e9f1'; G = '#d9ab48'
    # shoulders
    for sx in (-1, 1):
        body = smooth(S2(sx, [(92,838,'c'), (170,830), (262,858), (340,912), (396,1000), (420,1080,'c'), (0,1080,'c'), (0,960,'c')]))
        a.cloth(body, WHITE, [[(CX+sx*170,880),(CX+sx*190,930),(CX+sx*200,980),(CX+sx*196,1050)], [(CX+sx*120,900),(CX+sx*120,950),(CX+sx*110,1000),(CX+sx*96,1050)]], 5)
        a.begin_clip(body)
        for k in range(9):
            a.line('M%s %sQ%s %s %s %s' % (CX+sx*(118+k*30), 846+k*13, CX+sx*(130+k*27), 930+k*6, CX+sx*(104+k*24), 1050), '#b9bdd0', 1.6, .75)
        a.end()
        # layered shoulder guard
        for i, (dy, k) in enumerate(((40, 1.0), (0, .9))):
            pl = smooth(S2(sx, [(150+i*6,846+dy,'c'), (232,820+dy), (322,842+dy), (392,904+dy,'c'), (322,890+dy), (246,886+dy), (182,904+dy,'c')]))
            a.plate(pl, '#dfe3ee', 5, False)
            a.trim('M%s %sQ%s %s %s %sQ%s %s %s %s' % (CX+sx*(154+i*6), 848+dy, CX+sx*240, 806+dy, CX+sx*322, 842+dy, CX+sx*366, 866+dy, CX+sx*390, 902+dy), G, 10)
            a.trim('M%s %sQ%s %s %s %s' % (CX+sx*186, 901+dy, CX+sx*274, 868+dy, CX+sx*386, 903+dy), G, 6)
        a.filigree(CX+sx*218, 866, 68, '#e8c066', sx, 3.5)
        a.gem(CX+sx*292, 862, 9, 11, '#2b86e0', G)
    # dark inner collar
    inner = smooth([(CX-104,802,'c'), (CX-60,868), (CX,934,'c'), (CX+60,868), (CX+104,802,'c'), (CX+116,900), (CX,1000,'c'), (CX-116,900)])
    a.cloth(inner, '#2c3150', [], 5)
    for sx in (-1, 1):
        a.trim('M%s 812Q%s 884 %s 932' % (CX+sx*96, CX+sx*54, CX+sx*4), G, 8)
    # standing white collar with gold edge
    for sx in (-1, 1):
        flap = smooth(S2(sx, [(112,766,'c'), (146,800), (164,858), (140,930), (72,990), (0,1040,'c'), (6,956,'c'), (58,906), (100,850), (112,796)]))
        a.cloth(flap, '#f3f3f8', [[(CX+sx*132,800),(CX+sx*138,860),(CX+sx*100,920),(CX+sx*34,988)]], 5)
        a.trim('M%s 770C%s 800 %s 830 %s 852C%s 908 %s 930 %s 962' % (CX+sx*112, CX+sx*114, CX+sx*108, CX+sx*98, CX+sx*66, CX+sx*34, CX+sx*8), G, 13)
        a.line('M%s 772C%s 806 %s 848 %s 864C%s 920 %s 960 %s 1010' % (CX+sx*120, CX+sx*154, CX+sx*164, CX+sx*154, CX+sx*130, CX+sx*66, CX+sx*16), '#2a2f4e', 9)
        a.line('M%s 772C%s 806 %s 848 %s 864C%s 920 %s 960 %s 1010' % (CX+sx*122, CX+sx*157, CX+sx*169, CX+sx*159, CX+sx*136, CX+sx*72, CX+sx*20), G, 4)
    # pointed crest and sapphire
    a.add('<g transform="translate(0,-22)">')
    for sx in (-1, 1):
        wing_ = smooth(S2(sx, [(24,948,'c'), (62,928), (132,906,'c'), (86,956), (114,964,'c'), (58,986), (26,1010,'c')]))
        a.path(wing_, a.lin([(0, '#fbe6a6'), (.45, G), (1, '#8a6222')]), INK, 4)
        a.line('M%s 956Q%s 938 %s 914' % (CX+sx*34, CX+sx*76, CX+sx*118), '#fff0c0', 2.4, .9)
    crest = poly([(CX,884), (CX+30,928), (CX+52,962), (CX+28,1002), (CX,1046), (CX-28,1002), (CX-52,962), (CX-30,928)])
    a.path(crest, a.lin([(0, '#fff0bc'), (.35, G), (.7, '#a97a2a'), (1, '#e8c468')], 0, 0, 1, 1), INK, 4.5)
    a.path(poly([(CX,898), (CX+22,932), (CX+40,962), (CX+20,998), (CX,1030), (CX-20,998), (CX-40,962), (CX-22,932)]), 'none', '#fff2c4', 2, .9)
    a.ellipse(CX, 962, 46, 56, '#7fd0ff', .5, 13)
    a.path(poly([(CX,920), (CX+28,962), (CX,1008), (CX-28,962)]), a.rad([(0, '#c6f1ff'), (.4, '#2e9bea'), (1, '#0b3a80')], .5, .66, .7), INK, 4)
    a.path(poly([(CX,938), (CX+14,962), (CX,988), (CX-14,962)]), 'none', '#bfeaff', 1.8, .85)
    for q in ((CX,920), (CX+28,962), (CX,1008), (CX-28,962)):
        x, y = CX+(q[0]-CX)*.5, 962+(q[1]-962)*.55
        a.line('M%s %sL%s %s' % (*q, x, y), '#bfeaff', 1.4, .8)
    a.ellipse(CX-9, 948, 5.5, 8, '#ffffff', .95)
    a.add('</g>')

for _n in ['back_hair', 'front_hair']:
    globals()[_n] = H.wrap(globals()[_n], TO_PNG, HAIR_WARP, HAIR_COLOR)

def hero():
    a = Art(47); a.zoom = 1.0
    F = '<g transform="%s">' % FRAME
    a.add(F); back_hair(a); neck(a); a.add('</g>')
    robe(a)
    a.add(F)
    for sx in (-1, 1): ear(a, sx)
    face_skin(a)
    nose(a); mouth(a)
    for sx in (-1, 1): eye(a, sx); brow(a, sx)
    front_hair(a)
    for sx in (-1, 1): brow(a, sx, .3)          # brows read through the fringe
    a.add('</g>')
    return a

svg = hero().svg()
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width':1040,'height':1040})
    pg.set_content('<html><body style="margin:0;background:transparent">'+svg+'</body></html>')
    pg.screenshot(path='raw_dark.png', omit_background=True); b.close()
Image.open('raw_dark.png').resize((1024,1024), Image.LANCZOS).save('my_character_dark.png')
H.save_shapes()
