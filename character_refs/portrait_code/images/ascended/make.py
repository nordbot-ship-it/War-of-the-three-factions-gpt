"""Ascended form: same face as my_character_dark.py, gold hair and eyes, laurel crown, new armour.
Put this file in creature_art_kit/code/ and run:  python my_character_ascended.py"""
import math, random
from chars import *
from playwright.sync_api import sync_playwright
from PIL import Image
import hairtools as H

# ================================================ HAIR SETTINGS (safe to edit, see AGENTS.md)
HAIR_WARP = []       # [(x, y, radius, dx, dy), ...] in pixels of the finished 1024 image
HAIR_COLOR = None    # e.g. '#8a3b22' recolours every hair shape, keeping light and dark
# =================================================================================

FRAME = 'translate(520 458) scale(.68) translate(-384 -560)'   # 816x1024 measurement frame
MID = 384
SKIN = '#f8d8c4'

_k = 1024/1040
TO_PNG = (0.68*_k, (520 - 0.68*384)*_k, 0.68*1.0*_k, (458 - 0.68*1.0*560)*_k)
def M(p): return [(2*MID-x, y) for x, y in p]

# ------------------------------------------------ hair
# Coordinates follow the front-facing ascended reference, mapped into the drawing frame.
HAIR_INK = '#5e360f'

def pts(s): return [tuple(map(float, q.split(','))) for q in s.split()]
def mx(s):  return ' '.join('%g,%g' % (2*MID+4-x, y) for x, y in pts(s))     # mirrored copy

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
    """the glossy ring across the crown, plus a softer one low on the long hair"""
    b1 = 236 + ((x-390)/340)**2*150 + 18*math.sin(x/21) + 11*math.sin(x/9)
    b2 = 815 + 60*math.sin(x/95)
    return max(1 - abs(y-b1)/74, (1 - abs(y-b2)/80)*.4, 0)

def gloss(a, q, r):
    on = [u/50 for u in range(1, 49) if lit(*bez(q, u/50)) > .12]
    if len(on) < 3: return
    # only the first continuous stretch, so a strand crossing both bands is not lit end to end
    run = [on[0]]
    for u in on[1:]:
        if u - run[-1] > .03: break
        run.append(u)
    u0, u1 = run[0], run[-1]
    k = lit(*bez(q, (u0+u1)/2))
    if r.random() > .4 + k or u1-u0 < .04: return
    taper(a, split(q, u0, u1), r.uniform(3, 6.5), r.choice(['#ffe9a6', '#ffefb8']), min(1, .35+k))
    if k > .35:
        taper(a, split(q, u0+(u1-u0)*.2, u1-(u1-u0)*.22), r.uniform(1.6, 3), r.choice(['#fff9e0', '#fffdf2']), min(1, k+.2))

def fade(a, L, stops):
    i = a.uid(); (x1, y1), (x2, y2) = L[0], L[3]
    a.defs.append('<linearGradient id="%s" gradientUnits="userSpaceOnUse" x1="%s" y1="%s" x2="%s" y2="%s">%s</linearGradient>' % (
        i, x1, y1, x2, y2, ''.join('<stop offset="%s" stop-color="%s" stop-opacity="%s"/>' % s for s in stops)))
    return 'url(#%s)' % i

TONES = [  # body, lower length
    ('#f6cf6c', '#e3a63f'), ('#fbdc82', '#edb54c'), ('#e6b04a', '#c4842c'), ('#ffe69a', '#f0c05a'),
]

def lock(a, s, tone=0, strands=28, shine=True, edge=1.0):
    H.record(s, globals(), TO_PNG, HAIR_WARP)
    L, R = clump(s); d = lock_d(L, R); r = a.r
    body, low = TONES[tone]
    a.path(d, fade(a, L, [(0, body, 0), (.3, body, .93), (.66, body, 1), (1, low, 1)]), 'none', 0)
    s1 = between(L, R, .7)
    a.path(bezd(split(s1, .24, 1)) + 'C%.1f %.1f %.1f %.1f %.1f %.1fZ' % (*split(R, .24, 1)[2], *split(R, .24, 1)[1], *split(R, .24, 1)[0]),
           '#b9782a', 'none', 0, .55)
    for i in range(strands):
        t = (i + r.uniform(.1, .9))/strands
        q = between(L, R, t, r, 3)
        u = r.uniform(.05, .5); v = min(1, u + r.uniform(.3, .62))
        taper(a, split(q, u, v), r.uniform(1, 2.6), r.choice(['#a9691f', '#c58a33', '#c58a33', '#fff0bd', '#fff0bd', '#8c531a']), .85)
    if shine:
        for i in range(int(strands*.8)):
            gloss(a, between(L, R, r.uniform(.04, .9), r, 2), r)
    taper(a, split(R, .28, 1), 3.4*edge, HAIR_INK, .9)
    taper(a, split(L, .46, 1), 2.4*edge, HAIR_INK, .85)

TOP = ('M-100 480C-20 470 40 430 80 370C110 290 150 190 210 130C260 80 330 56 398 74C412 52 432 48 452 58C510 62 560 94 600 130'
       'C670 200 700 300 722 385C750 440 810 485 885 528C840 528 815 530 792 536C815 550 838 566 866 584')

FRONT_OUT = smooth_none = (TOP + 'C825 580 790 575 764 566C776 586 786 602 798 628C745 618 700 582 680 540C696 610 704 660 722 708'
    'C680 668 650 610 628 560C606 556 592 556 578 558C576 530 566 505 552 488C548 496 542 503 536 508C530 490 516 474 504 464'
    'C500 490 494 512 486 534C480 505 472 486 462 468C456 494 446 524 432 548C430 520 428 498 420 478C410 500 400 528 385 558'
    'C378 525 372 498 368 468C362 494 350 520 335 544C330 518 326 498 318 478C310 494 300 515 285 530C284 505 282 488 274 468'
    'C268 500 254 536 240 564C236 535 232 514 224 498C218 530 206 560 190 584C186 564 182 550 175 538C170 575 146 620 114 648'
    'C124 610 120 580 118 550C90 580 40 602 -30 592C4 572 18 556 26 538C-10 550 -40 552 -82 546C-34 522 -14 504 -6 490'
    'C-40 494 -72 490 -100 480Z')

BACK_OUT = (TOP + 'C826 592 780 584 748 566C752 660 790 720 852 766C892 800 930 816 954 796C944 868 886 884 838 862'
    'C846 930 898 994 958 1000C930 1054 878 1064 836 1040C848 1108 880 1152 934 1184C882 1214 824 1204 790 1170'
    'C792 1230 806 1292 790 1344C750 1310 722 1260 712 1220C712 1260 700 1310 676 1340C650 1290 640 1240 630 1200'
    'C560 1090 470 990 386 990C302 990 212 1090 142 1200C132 1240 122 1290 96 1340C72 1310 60 1260 60 1220'
    'C50 1260 22 1310 -18 1344C-34 1292 -20 1230 -18 1170C-52 1204 -110 1214 -162 1184C-108 1152 -76 1108 -64 1040'
    'C-106 1064 -158 1054 -186 1000C-126 994 -74 930 -66 862C-114 884 -172 868 -182 796C-158 816 -120 800 -80 766'
    'C-18 720 20 660 24 566C-8 584 -54 592 -92 584C-66 566 -44 552 -18 538C-50 550 -80 552 -110 546C-64 522 -30 500 -6 490'
    'C-40 494 -72 490 -100 480Z')

# long flowing lengths behind the shoulders
LONG = [
    ('150,350 -20,560 200,850 -96,1090 250,890 82,560 235,400', 2), ('620,350 800,580 570,860 884,1110 516,900 686,570 535,400', 2),
    ('100,450 -70,700 130,950 -92,1250 184,990 30,700 160,480', 0), ('660,450 846,690 630,960 852,1270 576,1000 736,700 600,480', 0),
    ('180,420 30,700 250,1000 30,1318 310,1030 140,700 265,450', 1), ('590,420 746,690 516,1010 744,1326 460,1030 632,700 505,450', 1),
    ('200,500 100,780 290,1050 140,1340 340,1070 200,770 295,550', 2), ('570,500 674,790 480,1060 636,1300 430,1070 560,780 475,550', 2),
    ('220,600 140,850 310,1000 230,1200 340,1000 240,820 322,620', 0), ('550,600 636,850 462,1000 548,1190 430,1000 530,820 450,620', 0),
]
# streamers that carry the movement out past the shoulders
STREAM = [
    ('230,480 30,690 150,880 -180,800 140,940 170,690 300,500', 1),
    ('240,600 80,850 0,980 -184,1002 90,1030 180,830 320,620', 0),
    ('250,720 120,960 -20,1110 -160,1184 90,1160 200,950 330,740', 3),
]
# upper layers: side flicks, crown, fringe
CROWN = [
    ('380,80 232,90 112,260 -100,480 92,380 232,180 396,96', 1), ('420,80 562,90 692,260 885,528 700,380 570,180 404,96', 1),
    ('370,100 220,162 122,350 -82,546 112,450 232,250 390,116', 0), ('430,100 582,160 682,350 866,584 680,450 560,250 410,116', 0),
    ('370,120 232,222 142,420 -30,592 152,490 252,300 390,132', 3), ('430,120 570,222 652,420 798,628 630,482 540,300 410,132', 3),
    ('345,210 156,340 150,580 48,724 196,570 212,350 382,192', 0), ('440,200 648,340 626,590 736,716 590,570 558,350 400,190', 0),
]
FRINGE = [
    ('390,100 250,170 132,420 92,650 196,430 300,222 412,110', 1), ('410,90 550,170 640,330 690,704 678,420 650,232 452,86', 1),
    ('396,100 292,200 232,360 190,584 290,380 332,240 416,110', 0), ('405,95 500,180 548,340 578,558 600,390 590,212 446,90', 0),
    ('398,100 322,210 272,360 240,564 330,380 372,240 422,110', 3), ('400,100 470,200 510,350 536,508 566,380 540,222 440,98', 3),
    ('400,105 342,230 312,370 285,530 370,380 392,250 426,112', 1), ('395,105 440,220 460,370 486,534 512,380 500,232 436,100', 1),
    ('400,105 372,250 350,390 335,544 405,390 416,260 432,112', 0), ('390,110 410,250 415,390 432,548 466,390 460,240 430,105', 0),
    ('395,110 390,260 390,400 385,558 432,390 442,250 430,112', 3),
]
# locks that fall in front of the armour
DRAPE = [
    ('214,250 20,500 220,850 6,1140 262,870 80,500 262,270', 0), ('556,250 756,510 548,850 768,1150 506,870 690,500 508,270', 0),
    ('190,300 50,560 250,900 110,1100 286,910 108,570 236,320', 1), ('580,300 724,570 520,910 664,1110 484,920 666,580 534,320', 1),
    ('160,330 -20,560 130,760 -40,940 160,770 44,560 196,350', 3), ('610,330 796,570 640,770 812,950 610,780 728,570 574,350', 3),
]
# broad curved pieces that break the fringe into a sweep
SWEEP = [
    ('430,90 290,180 262,390 336,552 312,392 366,246 470,100', 1),
    ('392,96 262,200 190,360 214,548 244,390 320,250 430,100', 3),
    ('380,90 510,160 560,340 650,520 524,392 484,250 340,100', 1),
    ('420,100 448,240 422,400 352,524 382,388 390,250 376,118', 0),
]
FLY = [
    '396,76 280,40 130,180 20,460', '406,74 520,40 660,180 752,468',
    '150,250 70,360 30,430 -118,458', '130,330 60,460 20,520 -104,590', '630,250 720,380 760,440 900,500', '660,340 740,470 780,540 880,620',
    '120,520 40,700 80,880 -24,1010', '660,520 736,700 700,880 802,1010', '200,600 150,820 210,960 120,1110', '570,600 626,820 560,960 660,1110',
    '330,150 250,300 230,420 208,556', '470,140 560,250 590,380 600,540',
]

def back_hair(a):
    r = a.r
    a.path(BACK_OUT, a.lin([(0, '#efc25c'), (.45, '#d99b39'), (.75, '#c68a30'), (1, '#e2a845')]), 'none', 0)
    a.begin_clip(BACK_OUT)
    for _ in range(620):
        x, y = r.uniform(-60, 830), r.uniform(150, 1260)
        side = -1 if x < 384 else 1; l = r.uniform(90, 220)
        wave = lambda v: x + side*38*(math.sin((v-260)/125) - math.sin((y-260)/125))
        taper(a, [(x, y), (wave(y+l*.33), y+l*.33), (wave(y+l*.68), y+l*.68), (wave(y+l), y+l)], r.uniform(1.2, 3.4),
              r.choice(['#8c531a', '#a9691f', '#f6d37a', '#ffe9a8', '#b97a28']), .85)
    a.softline('M225 560Q170 800 240 1080', '#8a4f16', 90, .55, 22)
    a.softline('M545 560Q600 800 530 1080', '#8a4f16', 90, .55, 22)
    a.end()
    a.path(BACK_OUT, 'none', HAIR_INK, 4)
    for s, tone in LONG: lock(a, s, tone, 24)
    for s, tone in STREAM:
        lock(a, s, tone, 26); lock(a, mx(s), (tone+1) % 4, 26)

def front_hair(a):
    r = a.r
    a.path(FRONT_OUT, a.lin([(0, '#fbd97c'), (.5, '#f2c45a'), (1, '#dda33f')]), 'none', 0)
    a.begin_clip(FRONT_OUT)
    for i in range(520):
        th = r.uniform(-.3, math.pi+.3); R0 = r.uniform(30, 300); R1 = R0 + r.uniform(80, 220)
        P = lambda R, k: (404 + math.cos(th+k)*R*1.14, 92 + math.sin(th+k)*R*1.5)
        bend = .12 if th < math.pi/2 else -.12
        taper(a, [P(R0, -bend), P(R0*.66+R1*.34, 0), P(R0*.34+R1*.66, bend*.4), P(R1, bend)], r.uniform(1.2, 3),
              r.choice(['#b9772a', '#d59a3a', '#ffe9a8', '#ffe9a8']), .8)
    a.end()
    a.path(FRONT_OUT, 'none', HAIR_INK, 3)
    for s, tone in CROWN: lock(a, s, tone)
    for s, tone in FRINGE: lock(a, s, tone, 26, True, .9)
    for s_, tone in SWEEP:
        L, R = clump(s_)
        a.add('<g transform="translate(-5,9)">'); a.soft(lock_d(split(L, .34, 1), split(R, .34, 1)), '#7a4408', .5, 7); a.add('</g>')
        lock(a, s_, tone, 32, True, 1.25)
    a.begin_clip(FRONT_OUT)
    for x, y, rx, ry, op in ((140,352,92,48,.55), (262,262,82,44,.5), (512,256,88,42,.45), (662,350,70,50,.45), (384,420,120,40,.3)):
        a.ellipse(x, y, rx, ry, '#fff6d4', op, 22)
    a.ellipse(404, 118, 60, 40, '#a9691f', .4, 18)
    a.end()

def drape_hair(a):
    for s, tone in DRAPE:
        L, R = clump(s)
        a.add('<g transform="translate(0,10)">'); a.soft(lock_d(split(L, .4, 1), split(R, .4, 1)), '#6a3a0e', .4, 8); a.add('</g>')
        lock(a, s, tone, 22)

def fly_hair(a):
    for s in FLY: taper(a, pts(s), a.r.uniform(2.2, 3.6), HAIR_INK, .85)
    for s in FLY: taper(a, split([(x+5, y+6) for x, y in pts(s)], .15, .85), 2, '#f7d57e', .95)

# ------------------------------------------------ laurel crown
def leaf(a, x, y, ang, L, w):
    ux, uy = math.cos(ang), math.sin(ang); nx, ny = -uy, ux
    P = lambda t, o: (x+ux*L*t+nx*w*o, y+uy*L*t+ny*w*o)
    d = 'M%.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1fZ' % (
        *P(0, 0), *P(.2, 1.25), *P(.7, .95), *P(1, 0), *P(.7, -.95), *P(.2, -1.25), *P(0, 0))
    half = 'M%.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1fL%.1f %.1fZ' % (*P(0, 0), *P(.2, 1.25), *P(.7, .95), *P(1, 0), *P(0, 0))
    a.add('<g transform="translate(3,9)">'); a.soft(d, '#6a3a08', .42, 4); a.add('</g>')
    a.path(d, a.lin([(0, '#fff3b4'), (.4, '#f1bf3c'), (.75, '#c4861b'), (1, '#ffe27a')], 0, 0, 1, 1), 'none', 0)
    a.path(half, '#8d560c', 'none', 0, .42)
    a.line('M%.1f %.1fQ%.1f %.1f %.1f %.1f' % (*P(.05, 0), *P(.5, .12), *P(.9, 0)), '#fff6c8', 2.4, .95)
    for t in (.28, .46, .64):
        for o in (1, -1):
            a.line('M%.1f %.1fL%.1f %.1f' % (*P(t, 0), *P(t+.14, .52*o)), '#8d560c' if o > 0 else '#fff0b0', 1.5, .75)
    a.path(d, 'none', '#4a2a06', 3)

def blade(a, s):
    p = pts(s); L, R = p[0:4], [p[6], p[5], p[4], p[3]]
    d = lock_d(L, R)
    a.add('<g transform="translate(3,9)">'); a.soft(d, '#6a3a08', .4, 4); a.add('</g>')
    a.path(d, a.lin([(0, '#a96f12'), (.35, '#ffe583'), (.6, '#d99c25'), (1, '#fff1b0')], 0, 0, 1, 1), '#4a2a06', 3.4)
    a.line(bezd(split(between(L, R, .5), .08, .86)), '#fff8d0', 2.6, .95)
    a.line(bezd(split(between(L, R, .75), .12, .7)), '#8d560c', 2.2, .85)

def laurel(a):
    for sx in (-1, 1):
        flip = (lambda p: p) if sx < 0 else (lambda p: (2*MID+10-p[0], p[1]))
        # sweeping wing blades at the temple
        for s in ('128,392 70,360 24,300 -6,206 58,278 100,320 150,362', '122,420 66,414 8,380 -40,314 30,352 76,378 138,392',
                  '134,366 110,320 92,262 100,188 128,256 148,296 170,340'):
            blade(a, ' '.join('%g,%g' % flip(q) for q in pts(s)))
        br = [flip(q) for q in ((112,436), (128,322), (232,238), (362,232))]
        a.line(bezd(br), '#4a2a06', 14); a.line(bezd(br), '#d99c25', 8.5); a.line(bezd(br), '#fff0a8', 2.6)
        for i in range(8):
            t = .04 + i*.122
            x, y = bez(br, t); x2, y2 = bez(br, min(1, t+.02)); x1, y1 = bez(br, max(0, t-.02))
            th = math.atan2(y2-y1, x2-x1); size = 1.0 - i*.055
            for o in (-1, 1):
                leaf(a, x, y, th + o*.62, (90 if o*sx > 0 else 78)*size, 21*size)
        for t in (.16, .40, .64):
            x, y = bez(br, t)
            a.circle(x, y, 9, a.rad([(0, '#fff6c4'), (.45, '#efbb34'), (1, '#8d560c')]), '#4a2a06', 2.6)
    cx, cy = MID+5, 232
    a.ellipse(cx, cy, 46, 46, '#ffe36a', .6, 13)
    for k in range(8):
        th = k*math.pi/4 - math.pi/2; l = 52 if k % 2 == 0 else 34
        a.path(poly([(cx+math.cos(th-.3)*20, cy+math.sin(th-.3)*20), (cx+math.cos(th)*l, cy+math.sin(th)*l),
                     (cx+math.cos(th+.3)*20, cy+math.sin(th+.3)*20)]), '#f6c845', '#4a2a06', 2.6)
    a.gem(cx, cy, 14, 18, '#ffa41c', '#f4c84a')

# ------------------------------------------------ head
FACE = [(384,212),(498,236),(578,318),(608,440),(611,548),(606,650),(592,736),(562,808),(506,866),(444,916),(412,933),
        (384,937),(356,933),(324,916),(262,866),(206,808),(176,736),(162,650),(157,548),(160,440),(190,318),(270,236)]

def neck(a):
    s = SKIN
    d = 'M258 760C262 870 254 960 214 1040L384 1220L554 1040C514 960 506 870 510 760Z'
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
    a.add('<g transform="translate(-3,17)" opacity=".5"><g>')
    a.path(FRONT_OUT, '#b0683c', 'none', 0)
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
    a.circle(ix, iy, r, a.rad([(0, '#fff3a6'), (.42, '#f5b91f'), (.76, '#b86c0a'), (1, '#5a2e04')], .5, .74, .74), '#3a1e03', 4)
    for k in range(40):
        th = k/40*2*math.pi + a.r.uniform(-.05, .05); r0 = a.r.uniform(.36, .5)
        a.line('M%.1f %.1fL%.1f %.1f' % (ix+math.cos(th)*r*r0, iy+math.sin(th)*r*r0, ix+math.cos(th)*r*.85, iy+math.sin(th)*r*.85),
               '#fff1a0' if (k % 2 and math.sin(th) > -.2) else '#8a4c06', 1.25, .8)
    a.circle(ix, iy, 10.5, '#231002', w=0)
    a.circle(ix, iy, 14, 'none', '#8a4c06', 2.5, .7)
    a.ellipse(ix, iy-r*.8, r*1.2, r*.56, '#3a1c02', .6, 3)
    a.line('M%.1f %.1fQ%.1f %.1f %.1f %.1f' % (ix-17, iy+16, ix, iy+28, ix+17, iy+16), '#fff6c0', 3, .85)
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
    a.path(d, '#a96f24', '#6e440f', 1.4)
    for i in range(30):
        t = i/30; x = -62 + t*134; y = 517 - min(1, t*1.7)*30 + max(0, t-.66)*22
        a.line('M%.1f %.1fl%.1f %.1f' % (X(x), y+a.r.uniform(-1, 4), sx*a.r.uniform(9, 17), a.r.uniform(-8, -2)), a.r.choice(['#7a4c12', '#f2c96a', '#94601c']), 1.5, .9)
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

# ------------------------------------------------ armour
# Traced from the full-armour reference. Paths use the coordinates of a 5x crop of it; ARMOR_AT maps them in.
ARMOR_AT = ('translate(0 -62) translate(384 1014) scale(.76) translate(-384 -1014) '
            'translate(-203.8 894) scale(.6654)')
MIRROR = 'translate(1766 0) scale(-1 1)'
INKG = '#3d1f04'
GOLD_A = [(0, '#fff6c2'), (.16, '#f2bc36'), (.36, '#a9660b'), (.5, '#f6c544'), (.62, '#fff1ac'), (.78, '#d58f18'), (1, '#7a4506')]
GOLD_B = [(0, '#ffe680'), (.3, '#d28f17'), (.55, '#8a5007'), (.75, '#eeb22e'), (1, '#ffef9e')]

def gold(a, d, stops=GOLD_A, w=11, x2=1, y2=.7, shadow=True):
    if shadow:
        a.add('<g transform="translate(0,18)">'); a.soft(d, '#4a2500', .42, 11); a.add('</g>')
    a.path(d, a.lin(stops, 0, 0, x2, y2), 'none', 0)
    a.begin_clip(d)
    a.softline(d, '#6e3a02', 46, .6, 11)
    a.add('<g transform="translate(5,9)">'); a.softline(d, '#fff6c0', 13, .75, 3); a.add('</g>')
    a.end()
    a.path(d, 'none', INKG, w)

def ridge(a, d, w=20):
    """raised rounded rim"""
    a.line(d, INKG, w+10); a.line(d, '#b9760f', w); a.line(d, '#f4c23e', w*.66)
    a.add('<g transform="translate(-2,-3)">'); a.line(d, '#fff5bd', w*.24); a.add('</g>')

def groove(a, d, w=6):
    a.line(d, '#6e3a02', w, .9)
    a.add('<g transform="translate(3,5)">'); a.line(d, '#fff2ae', w*.55, .9); a.add('</g>')

def plume(a, d, spine):
    gold(a, d, GOLD_A, 9)
    groove(a, spine, 6)

def under_suit(a):
    d = 'M500 300C440 390 300 420 150 462C40 492 -80 510 -200 570L-220 1200L866 1200L866 640C780 560 700 470 640 380L566 210Z'
    a.cloth(d, '#4a3a52', [], 9)

def pauldron(a):
    # upswept point behind the shoulder
    gold(a, 'M20 380C20 250 70 130 222 4C190 100 188 190 214 246C236 290 250 300 270 300C200 340 130 400 90 470Z', GOLD_B)
    ridge(a, 'M52 368C58 268 100 160 196 56', 14)
    # lower lames, then the main guard over them
    for d, r in (('M-230 720C-90 790 60 800 190 750C190 850 150 930 80 990C-60 960 -160 970 -260 930Z', 'M-222 742C-88 808 56 820 184 770'),
                 ('M-240 590C-90 670 70 690 205 630C200 730 170 810 120 860C-30 840 -150 850 -262 800Z', 'M-232 612C-88 688 64 710 200 652')):
        gold(a, d, GOLD_B); ridge(a, r, 16)
    main = 'M-240 430C-110 400 70 350 262 216C250 330 226 460 230 580C232 640 220 670 196 690C90 712 -100 700 -258 620Z'
    gold(a, main, GOLD_A, 12, .9, 1)
    ridge(a, 'M-236 448C-108 420 70 370 250 242', 30)
    ridge(a, 'M226 262C214 370 196 470 200 640', 24)
    groove(a, 'M-230 520C-80 500 60 450 170 370', 9)
    groove(a, 'M-240 570C-90 570 60 540 180 470', 7)
    a.filigree(20, 630, 120, '#f4c23e', 1, 9)
    for d in ('M-200 640C-80 700 40 712 188 666C110 746 -30 770 -210 706Z', 'M-190 760C-70 830 60 830 170 780C100 874 -40 892 -220 830Z',
              'M-150 880C-40 940 50 940 120 900C60 986 -60 992 -190 944Z'):
        gold(a, d, GOLD_A, 8)
    a.begin_clip(main)
    a.softline('M-200 500C-60 470 60 420 190 320', '#fffbe0', 34, .7, 10)
    a.end()

def silver_plate(a):
    d = ('M432 306C452 352 500 386 556 402C588 470 602 560 596 640C590 720 520 772 420 786'
         'C320 800 200 782 128 744C122 650 130 560 152 468C230 440 330 420 392 380C416 356 424 330 432 306Z')
    a.add('<g transform="translate(0,18)">'); a.soft(d, '#4a2500', .42, 11); a.add('</g>')
    a.path(d, a.lin([(0, '#f7f8ff'), (.3, '#cfd5e6'), (.62, '#9aa1bd'), (.82, '#dfe3f0'), (1, '#6f7493')], 1, 0, 0, 1), 'none', 0)
    a.begin_clip(d)
    a.softline(d, '#4b4a68', 44, .6, 11)
    # concentric raised bands, sweeping from the collar down and outward
    for c in ('M436 318C452 420 440 520 372 560C310 594 220 590 128 586',
              'M470 362C494 450 492 552 420 602C344 652 230 642 124 640',
              'M506 394C534 490 532 590 452 648C376 702 240 694 122 692'):
        a.add('<g transform="translate(7,11)">'); a.softline(c, '#454868', 20, .65, 4); a.add('</g>')
        a.line(c, '#747a9a', 15); a.line(c, '#e7eaf6', 9)
        a.add('<g transform="translate(-2,-4)">'); a.line(c, '#ffffff', 3.5); a.add('</g>')
    for _ in range(520):          # hammered grain
        x, y = a.r.uniform(120, 600), a.r.uniform(330, 790)
        a.line('M%.1f %.1fl%.1f %.1f' % (x, y, a.r.uniform(5, 13), -a.r.uniform(2, 7)), a.r.choice(['#ffffff', '#ffffff', '#6d7394']), 3, .55)
    a.softline('M170 500C260 470 350 450 410 390', '#ffffff', 40, .7, 12)
    a.end()
    a.path(d, 'none', INKG, 11)

def collar(a):
    # outer flange that frames the silver plate
    flange = ('M446 226C462 290 500 318 546 350C580 376 594 402 598 440C606 500 606 560 628 620C644 670 668 712 704 748'
              'C730 770 752 778 790 780L760 860C670 840 620 790 590 724C560 658 558 590 552 520C548 440 540 408 500 386'
              'C452 362 424 300 446 226Z')
    gold(a, flange, GOLD_B)
    ridge(a, 'M456 252C470 300 506 330 546 360C576 384 582 420 586 470C592 560 596 640 650 720C676 758 710 788 762 806', 17)
    # the standing collar plate: round shoulder at the top, straight inner edge
    plate = ('M576 168C620 214 700 232 756 272C818 314 862 372 866 430L868 610C868 640 854 664 832 684L774 744'
             'C760 764 752 790 750 830L748 880L690 880C690 790 672 740 648 690C620 630 606 570 602 500C596 390 562 280 576 168Z')
    gold(a, plate, GOLD_A, 12)
    field = ('M626 290C672 282 724 300 766 332C808 366 826 402 826 446L828 604C826 626 816 640 800 656L742 712'
             'C722 724 700 720 684 704C650 650 634 590 630 520C628 430 624 360 626 290Z')
    a.path(field, a.lin([(0, '#6b4632'), (.5, '#3f2a2c'), (1, '#5a4058')]), 'none', 0)
    a.begin_clip(field)
    a.softline(field, '#1c0c04', 40, .75, 9)
    # phoenix in relief: curled crest and neck, raised wing, trailing tail
    gold(a, 'M652 420C640 372 650 330 690 312C724 298 762 318 764 352C766 380 746 396 724 390C744 382 748 356 730 344'
            'C710 332 682 346 680 376C678 406 700 424 716 446C734 470 730 500 712 520C690 500 664 466 652 420Z', GOLD_A, 6, shadow=False)
    gold(a, 'M690 318C700 296 728 286 756 296C736 298 722 306 716 320Z', GOLD_B, 4, shadow=False)
    for k, (tx, ty) in enumerate(((816, 392), (826, 432), (826, 476), (816, 518), (796, 552))):
        d = 'M706 %sC736 %s 770 %s %s %sC%s %s 756 %s 708 %sZ' % (470+k*14, 420+k*24, 392+k*32, tx, ty, tx-26, ty+34, 500+k*20, 500+k*14)
        gold(a, d, GOLD_A, 5, shadow=False)
    for d in ('M712 506C690 560 690 620 656 660C712 640 728 570 734 520Z',
              'M724 516C732 580 764 620 750 690C784 640 772 560 742 508Z',
              'M696 500C660 530 636 540 628 590C660 560 692 556 710 530Z'):
        gold(a, d, GOLD_B, 5, shadow=False)
    a.circle(716, 352, 7, '#2a1204', w=0)
    a.end()
    a.path(field, 'none', INKG, 8)
    ridge(a, 'M588 204C636 236 700 250 752 288C810 330 844 380 846 436L848 606C848 630 838 648 820 668L762 728C744 752 732 780 730 860', 22)
    ridge(a, 'M606 290C610 390 608 480 618 540C630 620 660 680 700 724C722 744 750 724 800 678', 13)

def wing_crest(a):
    """the gold wing that sweeps across the chest under the silver plates"""
    plume(a, 'M440 850C300 860 190 900 40 820C90 930 200 990 340 990C430 990 500 960 560 930Z', 'M90 866C200 940 340 950 500 900')
    plume(a, 'M640 800C500 800 360 880 190 832C150 800 140 760 160 720C190 790 260 800 320 786C440 758 540 730 650 750Z',
          'M176 770C260 850 440 820 620 770')
    plume(a, 'M760 740C650 760 530 850 390 800C340 772 330 730 350 690C380 750 430 766 490 752C580 730 640 690 740 690Z',
          'M366 736C420 800 560 790 720 716')
    plume(a, 'M868 660C790 680 700 790 590 760C540 740 524 706 540 668C570 716 620 720 660 700C720 664 750 610 830 600Z',
          'M556 706C620 760 730 720 840 626')
    plume(a, 'M866 668C830 720 800 780 720 820C640 860 520 860 450 900C560 940 700 920 780 880C850 840 872 790 872 740Z',
          'M520 896C660 900 800 830 856 716')
    plume(a, 'M872 800C820 860 730 920 640 960C740 990 840 960 884 900Z', 'M700 950C790 940 850 900 872 830')

def armor(a):
    a.add('<g transform="%s">' % ARMOR_AT)
    a.cloth('M780 700C840 760 926 760 986 700L1010 1240L756 1240Z', '#4a3a52', [], 8)
    for side in (0, 1):
        if side: a.add('<g transform="%s">' % MIRROR)
        under_suit(a)
        silver_plate(a)
        a.add('<g transform="translate(34 0)">'); pauldron(a); a.add('</g>')
        collar(a)
        wing_crest(a)
        if side: a.add('</g>')
    a.gem(883, 812, 26, 34, '#5f58c8', '#f4c84a', True)
    a.add('</g>')

def halo():
    """sunburst behind the head, drawn under the figure so it gets no white edge"""
    r = random.Random(5); cx, cy = 520, 395; out = []
    out.append('<defs><radialGradient id="sun"><stop offset="0" stop-color="#fffdf0"/><stop offset=".55" stop-color="#ffe7a0" stop-opacity=".85"/>'
               '<stop offset="1" stop-color="#f4c04c" stop-opacity="0"/></radialGradient><clipPath id="hd"><circle cx="520" cy="520" r="473"/></clipPath></defs>'
               '<g clip-path="url(#hd)"><circle cx="520" cy="395" r="520" fill="url(#sun)"/>')
    for k in range(64):
        th = k/64*2*math.pi; l = 640 if k % 2 == 0 else 520; h = .014 if k % 2 == 0 else .008
        out.append('<path d="M%.1f %.1fL%.1f %.1fL%.1f %.1fZ" fill="%s" opacity="%s"/>' % (
            cx+math.cos(th-h)*300, cy+math.sin(th-h)*300, cx+math.cos(th)*l, cy+math.sin(th)*l,
            cx+math.cos(th+h)*300, cy+math.sin(th+h)*300, '#d99c25', .55 if k % 2 == 0 else .4))
    for rad, w, op in ((388, 7, .8), (404, 2.5, .7), (428, 2, .55)):
        out.append('<circle cx="520" cy="395" r="%s" fill="none" stroke="#d99c25" stroke-width="%s" opacity="%s"/>' % (rad, w, op))
    for k in range(36):
        th = k/36*2*math.pi
        out.append('<circle cx="%.1f" cy="%.1f" r="5.5" fill="#fff0ac" stroke="#b97c14" stroke-width="2"/>' % (cx+math.cos(th)*388, cy+math.sin(th)*388))
    return ''.join(out) + '</g>'

for _n in ['back_hair', 'front_hair', 'drape_hair', 'fly_hair']:
    globals()[_n] = H.wrap(globals()[_n], TO_PNG, HAIR_WARP, HAIR_COLOR)

def hero():
    a = Art(53); a.zoom = 1.0
    a.add('<g transform="%s">' % FRAME)
    back_hair(a); neck(a)
    for sx in (-1, 1): ear(a, sx)
    face_skin(a)
    nose(a); mouth(a)
    for sx in (-1, 1): eye(a, sx); brow(a, sx)
    front_hair(a)
    for sx in (-1, 1): brow(a, sx, .34)          # brows read through the fringe
    drape_hair(a)
    marks(a)
    armor(a)                                     # the hair hangs behind the armour
    laurel(a)
    fly_hair(a)
    a.add('</g>')
    return a

def marks(a):
    """gold ascension marks: one on the brow, a short row under one eye"""
    def drop(x, y, rx, ry):
        a.ellipse(x, y, rx*2.4, ry*1.8, '#ffd23a', .55, 5)
        a.path('M%s %sQ%s %s %s %sQ%s %s %s %sZ' % (x, y-ry, x+rx, y, x, y+ry, x-rx, y, x, y-ry), '#ffcf2e', '#a86a08', 1.6)
        a.ellipse(x-rx*.2, y-ry*.2, rx*.3, ry*.35, '#fffbe0', 1)
    drop(386, 505, 8, 24); drop(372, 522, 4, 11); drop(400, 522, 4, 11)
    for x, y, h in ((480,620,7), (503,626,10), (527,627,13), (550,621,9)):
        drop(x, y, 3.6, h)

svg = hero().svg().replace('<g clip-path="url(#disc)">', halo() + '<g clip-path="url(#disc)">', 1)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width':1040,'height':1040})
    pg.set_content('<html><body style="margin:0;background:transparent">'+svg+'</body></html>')
    pg.screenshot(path='raw_asc.png', omit_background=True); b.close()
Image.open('raw_asc.png').resize((1024,1024), Image.LANCZOS).save('my_character_ascended.png')
H.save_shapes()
