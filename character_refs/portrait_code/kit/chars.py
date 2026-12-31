import math
from engine import *

STEEL, DARKSTEEL, IRON, GOLD, BRONZE = '#aab4c2', '#4a4755', '#7d8089', '#d6a43c', '#a9713a'

def P(**kw):
    d = dict(DEFAULT); d.update(kw)
    if d['female']:
        d['eye_w'] += 3; d['eye_h'] += 3; d['mouth_w'] = d['mouth_w']*1.1; d['nose_w'] -= 2
        d['blush'] = max(d['blush'], 0 if d['skin'] == '#72904a' else .17)
    else:
        d['eye_dx'] -= 3; d['eye_w'] += 4; d['eye_h'] += 1; d['mouth_w'] = d['mouth_w']*1.2; d['brow_t'] += 3; d['nose_w'] += 4
    return d
def X(sx, v): return CX + sx*v
def S(sx, pts): return [(CX + sx*p[0], p[1], *p[2:]) for p in pts]      # offsets from centre
def sym(right):   # right: offsets from centre, top->bottom; returns closed symmetrical outline
    return smooth(S(1, right) + list(reversed(S(-1, right))))

# ---------------- shared armour ----------------
def torso(a, c, kind='cloth', top=805, wide=350):
    d = smooth([(CX-105, top, 'c'), (CX-200, top+40), (CX-wide+40, top+85), (CX-wide, top+170), (CX-wide-10, 1170, 'c'), (CX+wide+10, 1170, 'c'), (CX+wide, top+170), (CX+wide-40, top+85), (CX+200, top+40), (CX+105, top, 'c'), (CX+58, top+62), (CX, top+90), (CX-58, top+62)])
    if kind == 'mail': a.mail(d)
    elif kind == 'leather': a.leather(d, c)
    elif kind == 'plate': a.plate(d, c)
    else: a.cloth(d, c, [[(CX-190, top+70), (CX-200, top+140), (CX-170, top+190), (CX-175, 1150)], [(CX+190, top+70), (CX+200, top+140), (CX+170, top+190), (CX+175, 1150)]])

def pauldron(a, sx, c, trim=GOLD, lames=3, y=872, x=235, size=1.0, spikes=0, rivet=True, spike_c=None):
    k = size
    for i in range(lames, 0, -1):
        yy = y + i*34*k
        d = smooth(S(sx, [(x-100*k, yy-22), (x-10, yy-52*k), (x+86*k, yy-8), (x+108*k, yy+56*k, 'c'), (x+22, yy+30*k), (x-90*k, yy+44*k, 'c')]))
        a.plate(d, c)
        a.trim('M%s %sQ%s %s %s %s' % (X(sx, x-88*k), yy+33*k, X(sx, x+14), yy+14*k, X(sx, x+98*k), yy+46*k), trim, 8)
        if rivet: a.rivet(X(sx, x+78*k), yy+22*k, trim, 6)
    for s in range(spikes):
        bx = x - 40 + s*55; by = y - 52*k + s*13
        a.plate(smooth(S(sx, [(bx-20, by+14, 'c'), (bx+22+s*16, by-70+s*8, 'c'), (bx+24, by+22, 'c')])), spike_c or c, 4.5, grain=False)
    dome = smooth(S(sx, [(x-112*k, y+18*k), (x-72*k, y-48*k), (x+6, y-70*k), (x+82*k, y-36*k), (x+112*k, y+40*k, 'c'), (x+24, y+4), (x-104*k, y+46*k, 'c')]))
    a.plate(dome, c)
    a.trim('M%s %sC%s %s %s %s %s %s' % (X(sx, x-102*k), y+35*k, X(sx, x-30), y-10*k, X(sx, x+50), y-6, X(sx, x+102*k), y+32*k), trim, 11)
    if rivet:
        for dx, dy in ((-62, -6), (6, -34), (70, -2)): a.rivet(X(sx, x+dx*k), y+dy*k, trim, 7)

def gorget(a, c, trim=GOLD, y=815, w=128):
    for i, dy in enumerate((44, 0)):
        ww = w + (26 if dy else 0)
        d = smooth([(CX-ww*.86, y+dy, 'c'), (CX-48, y+dy+26), (CX, y+dy+36), (CX+48, y+dy+26), (CX+ww*.86, y+dy, 'c'), (CX+ww, y+dy+38, 'c'), (CX+56, y+dy+76), (CX, y+dy+92), (CX-56, y+dy+76), (CX-ww, y+dy+38, 'c')])
        a.plate(d, c)
        a.trim('M%s %sC%s %s %s %s %s %s' % (CX-ww*.9, y+dy+34, CX-60, y+dy+82, CX+60, y+dy+82, CX+ww*.9, y+dy+34), trim, 8)
    for sx in (-1, 1): a.rivet(X(sx, w*.76), y+27, trim)

def breast(a, c, trim=GOLD, y=885):
    d = sym([(0, y, 'c'), (110, y-22), (170, y+30), (160, 1170, 'c')])
    a.plate(d, c)
    a.line('M%s %sL%s 1160' % (CX, y+8, CX), dk(c, .5), 7)
    a.line('M%s %sL%s 1160' % (CX+6, y+12, CX+6), lt(c, .6), 3, .8)
    for sx in (-1, 1):
        a.trim('M%s %sQ%s %s %s %s' % (X(sx, 165), y+40, X(sx, 105), y+55, X(sx, 138), 1150), trim, 9)
        a.filigree(X(sx, 34), y+92, 62, lt(trim, .15), sx)

def strap(a, p0, p1, c='#6b3e22', w=44, buckle=GOLD):
    dx, dy = p1[0]-p0[0], p1[1]-p0[1]; L = math.hypot(dx, dy); nx, ny = -dy/L*w/2, dx/L*w/2
    a.leather(poly([(p0[0]+nx, p0[1]+ny), (p1[0]+nx, p1[1]+ny), (p1[0]-nx, p1[1]-ny), (p0[0]-nx, p0[1]-ny)]), c)
    if buckle:
        mx, my = p0[0]+dx*.42, p0[1]+dy*.42; th = math.degrees(math.atan2(dy, dx))
        a.add('<g transform="rotate(%.1f %.1f %.1f)">' % (th, mx, my))
        a.path('M%s %sh58v66h-58zM%s %sv42h30v-42z' % (mx-29, my-33, mx-15, my-21), a.metal(buckle), INK, 4, extra='fill-rule="evenodd"')
        a.line('M%s %sh34' % (mx-4, my), INK, 9); a.line('M%s %sh32' % (mx-3, my), lt(buckle, .3), 4)
        a.add('</g>')

def studs(a, pts, c=IRON, r=8):
    for x, y in pts: a.rivet(x, y, c, r)

# ---------------- shared hair / wings / halo ----------------
def back_hair(a, c, top=235, wid=195, bottom=930, wave=18):
    for sx in (-1, 1):
        a.lock([(X(sx, 5), top), (X(sx, wid+20), top+40), (X(sx, wid-20+wave), 620), (X(sx, wid+22), bottom)],
               [(X(sx, 2), top+90), (X(sx, 70), top+130), (X(sx, 60-wave), 650), (X(sx, 70), bottom+25)], c, n=40, w=5)

def side_locks(a, c, x=146, top=300, bottom=830, wave=26):
    for sx in (-1, 1):
        a.lock([(X(sx, x-20), top), (X(sx, x+44), top+90), (X(sx, x-4-wave), 600), (X(sx, x+44), bottom)],
               [(X(sx, x-44), top+40), (X(sx, x-4), top+170), (X(sx, x-30+wave), 640), (X(sx, x+2), bottom+22)], c, n=15, w=4.5)

def crop_hair(a, p, c, y=312, side=520, n=900):
    d = head_d(p); cap = smooth([(CX-p['cheek']-8, side), (CX-p['forehead']+10, 370), (CX-70, y), (CX, y+8), (CX+70, y), (CX+p['forehead']-10, 370), (CX+p['cheek']+8, side), (CX+p['cheek']+40, 250), (CX, 200), (CX-p['cheek']-40, 250)])
    a.begin_clip(d); a.begin_clip(cap); a.soft(cap, c, .8, 3)
    for _ in range(n):
        x = a.r.uniform(CX-170, CX+170); yy = a.r.uniform(245, side)
        a.line('M%.1f %.1fl%.1f %.1f' % (x, yy, (x-CX)*.02, a.r.uniform(4, 9)), a.r.choice([dk(c, .45), lt(c, .25)]), 2, .8)
    a.end(); a.end()

def braid(a, pts, c, r=27):
    for i, (x, y) in enumerate(pts):
        rr = r*(1 - i*.3/len(pts))
        for sx in (-1, 1):
            a.lock([(x+sx*rr*1.05, y-rr), (x+sx*rr*1.3, y+rr*.2), (x+sx*rr*.3, y+rr*.9), (x-sx*rr*.2, y+rr*1.2)],
                   [(x+sx*rr*.1, y-rr*1.15), (x, y-rr*.3), (x-sx*rr*.2, y+rr*.2), (x-sx*rr*.5, y+rr*.7)], c, n=8, w=3.5)
    x, y = pts[-1]
    a.plate(poly([(x-20, y+24), (x+20, y+24), (x+18, y+50), (x-18, y+50)]), GOLD, 4, grain=False)
    a.lock([(x-12, y+50), (x-22, y+75), (x-28, y+95), (x-30, y+115)], [(x+12, y+50), (x+22, y+75), (x+16, y+95), (x+8, y+122)], c, n=10, w=3.5)

def wing(a, sx, root, c, tip_c=None, scale=1.0, lift=0, n=9, torn=False):
    rx, ry = root
    arm = [(X(sx, rx), ry), (X(sx, rx+120*scale), ry-190*scale-lift), (X(sx, rx+250*scale), ry-250*scale-lift), (X(sx, rx+330*scale), ry-150*scale-lift)]
    for i in range(n):
        t = i/(n-1); bx, by = bez(arm, .1 + .9*t)
        ang = math.radians(98 - 62*t)
        L = (260 + 140*math.sin(t*2.2)) * scale * (a.r.uniform(.62, 1) if torn else 1)
        a.feather((bx, by), (bx + sx*math.cos(ang)*L, by + math.sin(ang)*L), 27*scale, c, tip_c, bend=sx*9)
    for i in range(n+2):
        t = i/(n+1); bx, by = bez(arm, .04 + .92*t); ang = math.radians(104 - 55*t); L = (125 + 30*t)*scale
        a.feather((bx, by-6), (bx + sx*math.cos(ang)*L, by + math.sin(ang)*L), 22*scale, lt(c, .12), tip_c, bend=sx*5)
    a.line(bezd(arm), INK, 34*scale); a.line(bezd(arm), c, 24*scale); a.line(bezd(split(arm, .05, .9)), lt(c, .35), 6*scale)

def halo(a, cy, r, c=GOLD, broken=False, rays=0):
    a.ellipse(CX, cy, r*1.15, r*1.15, lt(c, .3), .35, 18)
    for i in range(rays):
        th = math.pi + (i+.5)/rays*math.pi; r1 = r+14; r2 = r + (70 if i % 2 else 42)
        a.path(poly([(CX+math.cos(th-.045)*r1, cy+math.sin(th-.045)*r1), (CX+math.cos(th)*r2, cy+math.sin(th)*r2), (CX+math.cos(th+.045)*r1, cy+math.sin(th+.045)*r1)]), a.metal(c), INK, 3.5)
    arcs = [(178, 250), (259, 318), (331, 362)] if broken else [(160, 380)]
    for s, e in arcs:
        pt = lambda d: (CX+r*math.cos(math.radians(d)), cy+r*math.sin(math.radians(d)))
        d = 'M%.1f %.1fA%s %s 0 %d 1 %.1f %.1f' % (*pt(s), r, r, 1 if e-s > 180 else 0, *pt(e))
        a.line(d, INK, 24); a.line(d, dk(c, .2), 15); a.line(d, lt(c, .5), 5)

def chain(a, p0, p1, sag, c=GOLD, n=15):
    mid = ((p0[0]+p1[0])/2, (p0[1]+p1[1])/2 + sag*1.33)
    cur = [p0, (p0[0]+(mid[0]-p0[0])*.6, mid[1]), (p1[0]-(p1[0]-mid[0])*.6, mid[1]), p1]
    for i in range(n+1):
        x, y = bez(cur, i/n); rx, ry = (12, 8) if i % 2 else (7, 11)
        a.ellipse(x, y, rx, ry, 'none', 1, 0, INK, 8); a.ellipse(x, y, rx, ry, 'none', 1, 0, c, 4)

# =====================================================================
def grand_inquisitor():
    a = Art(11); a.female = False
    p = P(skin='#e4c2ab', cheek=146, jaw=120, chinw=44, chin=784, forehead=140, iris='#9aa6b4', eye_h=15, eye_tilt=2, lid=.22, brow='#8d8884', brow_in=17, brow_out=-12, brow_arch=2, brow_t=16,
          nose='hooked', nose_w=29, nose_y=604, mouth_w=56, lip=9, mouth_y=668, smile=-6, wrinkles=2)
    a.space('body')
    for sx in (-1, 1): wing(a, sx, (110, 820), '#2c2530', '#8a7a88', .95, 10, 8)
    torso(a, '#2a2130')
    # high collar
    for sx in (-1, 1):
        a.cloth(smooth(S(sx, [(62, 830, 'c'), (112, 700), (190, 648, 'c'), (196, 770), (168, 870), (90, 900, 'c')])), '#57161c')
        a.trim('M%s 830C%s 760 %s 690 %s 650' % (X(sx, 66), X(sx, 94), X(sx, 130), X(sx, 188)), GOLD, 9)
    neck(a, p)
    for sx in (-1, 1): side_locks_part = None
    a.space('head')
    a.lock([(CX-130, 370), (CX-190, 500), (CX-160, 640), (CX-196, 760)], [(CX-118, 420), (CX-146, 520), (CX-118, 640), (CX-140, 770)], '#b7b2ac', 16)
    a.lock([(CX+130, 370), (CX+190, 500), (CX+160, 640), (CX+196, 760)], [(CX+118, 420), (CX+146, 520), (CX+118, 640), (CX+140, 770)], '#b7b2ac', 16)
    face(a, p)
    for sx in (-1, 1):
        a.line('M%s 556Q%s 610 %s 668' % (X(sx, 118), X(sx, 96), X(sx, 100)), dk(p['skin'], .4), 4, .7)
    # goatee + moustache
    a.lock([(CX-58, 690), (CX-62, 750), (CX-30, 800), (CX, 852)], [(CX+58, 690), (CX+62, 750), (CX+30, 800), (CX, 852)], '#bcb7b0', 34)
    for sx in (-1, 1):
        a.lock([(CX, 624), (X(sx, 40), 620), (X(sx, 74), 646), (X(sx, 82), 724)], [(CX, 643), (X(sx, 26), 642), (X(sx, 50), 660), (X(sx, 68), 728)], '#c9c4bd', 12, 3.5)
    # gorget + pauldrons + stole + seal
    a.space('body')
    for sx in (-1, 1): pauldron(a, sx, '#3d3945', GOLD, 2, 878, 250, .98)
    for sx in (-1, 1):
        a.cloth(poly([(X(sx, 60), 875), (X(sx, 142), 855), (X(sx, 150), 1170), (X(sx, 62), 1170)]), '#8c1f2a')
        a.trim('M%s 872L%s 1160' % (X(sx, 70), X(sx, 74)), GOLD, 8); a.trim('M%s 860L%s 1160' % (X(sx, 132), X(sx, 138)), GOLD, 8)
        for y in (925, 975): a.filigree(X(sx, 86), y, 34, '#e6bd5c', sx, 3)
    a.cloth(sym([(0, 824), (70, 812), (80, 862), (40, 905), (0, 915)]), '#e9e2d4', [[(CX-40, 830), (CX-30, 855), (CX-22, 878), (CX-14, 900)], [(CX+40, 830), (CX+30, 855), (CX+22, 878), (CX+14, 900)]])
    chain(a, (CX-128, 866), (CX+128, 866), 62)
    a.circle(CX, 946, 42, a.metal(GOLD), INK, 5); a.circle(CX, 946, 29, '#3a1418', INK, 3)
    a.path('M%s 946Q%s 918 %s 946Q%s 974 %s 946Z' % (CX-24, CX, CX+24, CX, CX-24), '#f2e6c8', INK, 3); a.circle(CX, 946, 9, '#b21f2c', INK, 2.5)
    a.space('head')
    # capotain hat
    crown = smooth([(CX-148, 352, 'c'), (CX-132, 230), (CX-104, 118), (CX-70, 96), (CX, 104), (CX+70, 96), (CX+104, 118), (CX+132, 230), (CX+148, 352, 'c'), (CX, 372)])
    a.leather(crown, '#2d2833', False)
    a.softline('M%s 130Q%s 220 %s 330' % (CX-70, CX-96, CX-108), '#8f86a0', 22, .6)
    band = sym([(0, 300), (139, 290, 'c'), (149, 346, 'c'), (0, 362)])
    a.cloth(band, '#6d1620'); a.trim('M%s 292Q%s 310 %s 292' % (CX-138, CX, CX+138), GOLD, 8); a.trim('M%s 346Q%s 368 %s 346' % (CX-147, CX, CX+147), GOLD, 8)
    for sx in (-1, 1): a.filigree(X(sx, 46), 332, 70, '#e6bd5c', sx)
    a.circle(CX, 327, 40, a.metal(GOLD), INK, 5)
    for i in range(12):
        th = i*math.pi/6; a.line('M%.1f %.1fL%.1f %.1f' % (CX+math.cos(th)*40, 327+math.sin(th)*40, CX+math.cos(th)*56, 327+math.sin(th)*56), INK, 8)
        a.line('M%.1f %.1fL%.1f %.1f' % (CX+math.cos(th)*41, 327+math.sin(th)*41, CX+math.cos(th)*53, 327+math.sin(th)*53), '#e6bd5c', 3.5)
    a.path('M%s 327Q%s 296 %s 327Q%s 358 %s 327Z' % (CX-31, CX, CX+31, CX, CX-31), '#f7ecd0', INK, 3.5); a.gem(CX, 327, 9, 10, '#b21f2c')
    brim = smooth([(CX-262, 356), (CX-170, 336), (CX, 358), (CX+170, 336), (CX+262, 356), (CX+225, 392), (CX+120, 396), (CX, 402), (CX-120, 396), (CX-225, 392)])
    a.leather(brim, '#322c39', False)
    a.line('M%s 366Q%s 350 %s 372T%s 366' % (CX-240, CX-130, CX, CX+240), '#7d7490', 5, .8)
    a.soft(sym([(0, 402), (150, 396), (140, 428), (0, 436)]), '#2a0e0a', .42, 9)
    return a

def doom_harbinger():
    a = Art(12); a.female = True
    p = P(female=True, skin='#cdbcc4', cheek=148, jaw=112, chinw=36, chin=764, forehead=138, iris='#d12b35', eye_w=47, eye_h=18, eye_tilt=14, brow='#241820', brow_t=11, brow_in=18, brow_out=-18, brow_arch=8,
          nose='fine', nose_w=24, nose_y=586, mouth_w=50, lip=15, mouth_y=654, smile=-2, lipc='#6e1f3a')
    hair = '#2b2230'
    a.space('body')
    for sx in (-1, 1): wing(a, sx, (100, 800), '#3a1820', '#b8505a', 1.02, 40, 9, True)
    a.space('head')
    back_hair(a, hair, 250, 196, 920, 30)
    a.space('body')
    torso(a, '#2c2430')
    neck(a, p); face(a, p, '#ff5a50')
    a.space('head')
    # tear marks
    for sx in (-1, 1):
        a.path('M%s 500Q%s 560 %s 640Q%s 560 %s 504Z' % (X(sx, 70), X(sx, 64), X(sx, 82), X(sx, 80), X(sx, 88)), '#7a1022', 'none', 0, .9)
    side_locks(a, hair, 150, 300, 850)
    for sx in (-1, 1):
        a.lock([(X(sx, 2), 270), (X(sx, 70), 268), (X(sx, 138), 330), (X(sx, 160), 470)], [(X(sx, 2), 300), (X(sx, 40), 318), (X(sx, 112), 380), (X(sx, 134), 500)], hair, 18)
    a.space('body')
    # feather mantle + pauldrons
    for sx in (-1, 1):
        for i in range(7):
            bx, by = X(sx, 96+i*26), 850+i*4
            a.feather((bx, by), (bx+sx*(30+i*14), by+150-i*4), 24, '#23181f', '#8c3a48')
    for sx in (-1, 1): pauldron(a, sx, DARKSTEEL, '#9c2f3c', 2, 882, 268, .9, spikes=3, spike_c='#3a3440')
    gorget(a, DARKSTEEL, '#9c2f3c', 822, 108)
    a.gem(CX, 915, 24, 32, '#c4182c', '#8b8794', True)
    a.space('head')
    # crown of iron spikes
    base_y = 330
    for dx, h, w in ((-132, 98, 17), (132, 98, 17), (-96, 150, 20), (96, 150, 20), (-52, 128, 18), (52, 128, 18), (0, 205, 24)):
        x = CX+dx; y = base_y + (dx/132)**2*40
        d = smooth([(x-w, y, 'c'), (x-w*.5, y-h*.5), (x+dx*.16, y-h, 'c'), (x+w*.6, y-h*.45), (x+w, y, 'c')])
        a.plate(d, '#4d4858', 5, grain=False); a.line('M%s %sL%.1f %.1f' % (x, y-10, x+dx*.14, y-h*.86), '#c9c2d8', 3, .8)
    band = smooth([(CX-158, 376, 'c'), (CX-92, 324), (CX, 306), (CX+92, 324), (CX+158, 376, 'c'), (CX+150, 408, 'c'), (CX+80, 364), (CX+28, 362), (CX, 396, 'c'), (CX-28, 362), (CX-80, 364), (CX-150, 408, 'c')])
    a.plate(band, DARKSTEEL)
    a.trim('M%s 384C%s 318 %s 318 %s 384' % (CX-150, CX-80, CX+80, CX+150), '#8f2533', 9)
    for sx in (-1, 1):
        a.filigree(X(sx, 34), 340, 62, '#cfc8dc', sx, 3); a.gem(X(sx, 112), 352, 9, 12, '#c4182c', '#8b8794')
        chain(a, (X(sx, 152), 400), (X(sx, 176), 590), 14, '#a7a1b4', 9); a.gem(X(sx, 176), 612, 9, 17, '#c4182c', '#8b8794')
    a.gem(CX, 348, 19, 27, '#e01f34', '#8b8794', True)
    return a

def archseraph():
    a = Art(13); a.female = False
    p = P(skin='#a86e4c', cheek=162, jaw=146, chinw=60, chin=776, forehead=148, iris='#e0a422', eye_h=17, brow='#d9d2c4', brow_t=19, brow_in=14, brow_out=-10, brow_arch=4,
          nose='aquiline', nose_w=33, nose_y=598, mouth_w=66, lip=12, mouth_y=664, smile=-3)
    hair = '#e8e2d6'
    a.space('head')
    halo(a, 300, 196, GOLD, True)
    a.space('body')
    for sx in (-1, 1):
        wing(a, sx, (110, 780), '#2b2628', '#e6bd5c', 1.18, 80, 10)
    a.space('head')
    back_hair(a, hair, 240, 205, 920, 24)
    a.space('body')
    torso(a, '#3a2a26')
    neck(a, p); face(a, p)
    a.space('head')
    scar(a, (CX+56, 398), (CX+112, 548), p)
    a.line('M%s 530L%s 596' % (CX-118, CX-80), GOLD, 4, .9); a.line('M%s 552L%s 606' % (CX-126, CX-96), GOLD, 4, .9)
    side_locks(a, hair, 154, 290, 860)
    for sx in (-1, 1):
        a.lock([(X(sx, 2), 258), (X(sx, 90), 250), (X(sx, 160), 320), (X(sx, 168), 500)], [(X(sx, 2), 292), (X(sx, 56), 300), (X(sx, 128), 370), (X(sx, 142), 520)], hair, 22)
    a.space('body')
    breast(a, '#c59538', '#f0d27a', 880)
    for sx in (-1, 1): pauldron(a, sx, '#c59538', '#f3dc92', 3, 870, 252, 1.06)
    for sx in (-1, 1):
        for i in range(3):
            a.feather((X(sx, 196+i*14), 872+i*4), (X(sx, 290+i*22), 772+i*38), 17, '#e3bd58', '#fff0bd')
    gorget(a, '#5a4a3c', '#f0d27a', 812, 122)
    a.gem(CX, 920, 24, 30, '#ff8a1f', GOLD, True)
    for d in ('M520 962l-22 26l20 14l-34 46', 'M536 950l44 22l-6 28l38 24', 'M498 940l-52 8l-14 26'):
        a.line(d, '#ffb23c', 10, .55); a.line(d, INK, 5); a.line(d, '#ffd66a', 2.2)
    a.space('head')
    # sovereign crown
    band = smooth([(CX-160, 356, 'c'), (CX-80, 330), (CX, 322), (CX+80, 330), (CX+160, 356, 'c'), (CX+154, 394, 'c'), (CX+78, 370), (CX, 364), (CX-78, 370), (CX-154, 394, 'c')])
    for sx in (-1, 1):
        a.plate(smooth(S(sx, [(94, 340, 'c'), (146, 278), (178, 176, 'c'), (168, 280), (152, 348, 'c')])), '#3a3138', 5)
        a.plate(smooth(S(sx, [(44, 330, 'c'), (58, 250), (98, 196, 'c'), (96, 268), (110, 336, 'c')])), GOLD, 5)
        a.gem(X(sx, 66), 292, 8, 12, '#2b1b2e')
    a.plate(smooth([(CX-38, 330, 'c'), (CX-30, 258), (CX-52, 224), (CX-18, 214), (CX, 150, 'c'), (CX+18, 214), (CX+52, 224), (CX+30, 258), (CX+38, 330, 'c')]), GOLD)
    a.gem(CX, 262, 14, 26, '#ff8a1f', '#3a3138', True)
    a.plate(band, GOLD)
    a.trim('M%s 370C%s 338 %s 338 %s 370' % (CX-148, CX-70, CX+70, CX+148), '#4a3a44', 9)
    for x, y in ((-122, 362), (-66, 348), (66, 348), (122, 362)): a.gem(CX+x, y, 9, 10, '#2e1f3a', '#f0d27a')
    a.gem(CX, 345, 17, 19, '#e8382a', '#f0d27a')
    return a

def abyssal_seraph():
    a = Art(14); a.female = True
    p = P(female=True, skin='#6d4636', cheek=152, jaw=118, chinw=40, chin=766, iris='#b67cff', sclera='#efe6f6', eye_w=46, eye_h=20, eye_tilt=9, brow='#1d1016', brow_t=12, brow_in=10, brow_out=-8, brow_arch=13,
          nose='broad', nose_w=34, nose_y=588, mouth_w=57, lip=18, mouth_y=654, lipc='#8a3f66')
    a.space('body')
    for sx in (-1, 1):
        wing(a, sx, (120, 640), '#2a2350', '#9f8bf0', .92, 110, 8)
        wing(a, sx, (120, 830), '#211b3e', '#8d7ae0', .84, -40, 8)
    torso(a, '#241d40')
    neck(a, p)
    a.space('head')
    # mail drape of the aventail behind the face
    a.mail(sym([(0, 330), (176, 420), (206, 650), (188, 800, 'c'), (100, 846), (60, 700), (0, 690)]), '#6a6390')
    face(a, p, '#b67cff')
    for sx in (-1, 1):
        a.path('M%s 522l%s 20l%s 34l%s -30z' % (X(sx, 74), sx*12, -sx*12, -sx*12), '#c9a8ff', INK, 2.5)
        a.line('M%s 512Q%s 516 %s 488' % (X(sx, 112), X(sx, 132), X(sx, 142)), '#c9a8ff', 4)
    helm = '#46408a'
    # skull of helm with face opening
    d = smooth([(CX-188, 660, 'c'), (CX-196, 430), (CX-168, 270), (CX-96, 190), (CX, 164), (CX+96, 190), (CX+168, 270), (CX+196, 430), (CX+188, 660, 'c'), (CX+120, 716, 'c'), (CX+92, 624), (CX+142, 520), (CX+139, 410), (CX+92, 376), (CX+34, 392), (CX+13, 426, 'c'), (CX, 500, 'c'), (CX-13, 426, 'c'), (CX-34, 392), (CX-92, 376), (CX-139, 410), (CX-142, 520), (CX-92, 624), (CX-120, 716, 'c')])
    a.soft(sym([(0, 390), (150, 420), (150, 560), (100, 640), (136, 520), (120, 440), (0, 440)]), '#17071c', .55, 9)
    a.plate(d, helm)
    a.trim(smooth([(CX-120, 706), (CX-92, 624), (CX-142, 520), (CX-139, 410), (CX-92, 376), (CX-34, 392), (CX-10, 440), (CX, 492), (CX+10, 440), (CX+34, 392), (CX+92, 376), (CX+139, 410), (CX+142, 520), (CX+92, 624), (CX+120, 706)], False), '#cfc7ef', 11)
    a.plate(smooth([(CX-15, 372, 'c'), (CX-24, 250), (CX-10, 168), (CX, 118, 'c'), (CX+10, 168), (CX+24, 250), (CX+15, 372, 'c')]), '#cfc7ef', 5)
    a.line('M%s 135L%s 360' % (CX, CX), '#5b4f99', 4)
    for sx in (-1, 1):
        a.filigree(X(sx, 40), 270, 92, '#e5ddff', sx); a.filigree(X(sx, 56), 338, 60, '#e5ddff', sx, 3)
        for t in range(5):
            a.feather((X(sx, 158), 396+t*11), (X(sx, 246-t*11), 190+t*62), 19, '#bfb6e8', '#ffffff', bend=sx*10)
        a.circle(X(sx, 166), 420, 29, a.metal('#cfc7ef'), INK, 5); a.gem(X(sx, 166), 420, 10, 11, '#8a3df0', '#46408a')
        for x, y in ((176, 520), (170, 590), (150, 660)): a.rivet(X(sx, x), y, '#cfc7ef', 8)
    a.gem(CX, 332, 21, 30, '#9b45ff', '#cfc7ef', True)
    a.space('body')
    breast(a, helm, '#cfc7ef', 892)
    for sx in (-1, 1): pauldron(a, sx, helm, '#cfc7ef', 3, 872, 258, 1.0)
    gorget(a, '#2f2a5c', '#cfc7ef', 812, 118)
    a.gem(CX, 940, 24, 34, '#9b45ff', '#cfc7ef', True)
    return a

def hobgoblin():
    a = Art(15); a.female = False
    p = P(skin='#b98a3e', elf=34, cheek=170, jaw=150, chinw=66, chin=768, forehead=146, iris='#e8c21a', sclera='#f3ead0', eye_w=43, eye_h=16, eye_tilt=13, brow='#231a10', brow_t=23, brow_in=20, brow_out=-12, brow_arch=0, brow_y=440,
          nose='broad', nose_w=43, nose_y=594, mouth_w=78, lip=12, mouth_y=668, smile=-9, tusks=34, lipc='#7d4a2c')
    hair = '#2a2019'
    a.space('head')
    back_hair(a, hair, 300, 176, 800, 12)
    a.space('body')
    torso(a, '#5b3a24', 'leather')
    neck(a, p); face(a, p)
    a.space('head')
    for sx in (-1, 1):
        a.circle(X(sx, 205), 552, 19, 'none', INK, 13); a.circle(X(sx, 205), 552, 19, 'none', '#c99a3c', 6)
    scar(a, (CX-132, 590), (CX-66, 640), p)
    a.path('M%s 438l15 -5l13 34l-15 5z' % (CX+76), p['skin'], 'none', 0)
    for sx in (-1, 1):
        a.lock([(X(sx, 130), 392), (X(sx, 172), 470), (X(sx, 150), 600), (X(sx, 180), 690)], [(X(sx, 110), 400), (X(sx, 130), 480), (X(sx, 128), 590), (X(sx, 140), 700)], hair, 14)
    stubble(a, p, '#4a3018', 200, False)
    a.space('body')
    # studded jerkin, fur, one iron pauldron
    strap(a, (CX-250, 880), (CX+190, 1170), '#3f2616', 52, BRONZE)
    for sx in (-1, 1):
        a.fur([(X(sx, 100), 836), (X(sx, 190), 862), (X(sx, 260), 900)], ['#7b5a38', '#5d432a', '#9a7650'], 70, lambda x, y: math.pi/2 - sx*.0 + (x-CX)*-.002, (26, 54), 16)
    pauldron(a, -1, IRON, '#8c5a2c', 2, 890, 250, 1.02, spikes=2, spike_c='#d9cbb0')
    studs(a, [(CX+120+i*46, 930+i*12) for i in range(5)], IRON, 11)
    a.leather(sym([(0, 862), (92, 838), (104, 884), (0, 922)]), '#46291a')
    chain(a, (CX-86, 858), (CX+86, 858), 62, '#8d9099', 11)
    a.path('M%s 935Q%s 975 %s 1010Q%s 966 %s 938Z' % (CX-18, CX-14, CX+2, CX+22, CX+16), '#efe4c8', INK, 4)
    a.space('head')
    # spangenhelm with nasal
    dome = smooth([(CX-170, 396, 'c'), (CX-158, 270), (CX-96, 188), (CX, 152, 'c'), (CX+96, 188), (CX+158, 270), (CX+170, 396, 'c'), (CX, 374)])
    a.plate(dome, IRON)
    for d in ('M%s 162Q%s 250 %s 380' % (CX, CX-2, CX), 'M%s 168Q%s 236 %s 390' % (CX-20, CX-112, CX-118), 'M%s 168Q%s 236 %s 390' % (CX+20, CX+112, CX+118)):
        a.line(d, INK, 36); a.line(d, '#8c5a2c', 27); a.line(d, '#d09a5a', 7)
    for x, y in ((0, 196), (0, 250), (0, 304), (-68, 228), (-101, 290), (68, 228), (101, 290)): a.rivet(CX+x, y, '#c9a070', 8)
    a.plate(poly([(CX-9, 150), (CX-4, 100), (CX, 86), (CX+4, 100), (CX+9, 150)]), '#8c5a2c', 4)
    for sx in (-1, 1):
        a.leather(smooth(S(sx, [(134, 380, 'c'), (174, 386, 'c'), (182, 470), (162, 528), (134, 500), (140, 430)])), '#5a3820')
        studs(a, [(X(sx, 156), 418), (X(sx, 158), 464)], IRON, 7)
    band = sym([(0, 356), (168, 372, 'c'), (176, 414, 'c'), (0, 398)])
    a.plate(band, '#8c5a2c')
    for x in (-145, -104, -62, 62, 104, 145): a.rivet(CX+x, 388+(1-(x/170)**2)*-6, '#e0c090', 9)
    nasal = smooth([(CX-24, 392, 'c'), (CX-13, 470), (CX-17, 548), (CX, 570), (CX+17, 548), (CX+13, 470), (CX+24, 392, 'c')])
    a.plate(nasal, IRON); a.rivet(CX, 414, '#c9a070', 8); a.rivet(CX, 545, '#c9a070', 6)
    return a

def orc_warrior():
    a = Art(16); a.female = True
    p = P(female=True, skin='#72904a', elf=18, cheek=164, jaw=140, chinw=56, chin=772, iris='#d9881c', sclera='#f1ecd2', eye_w=45, eye_h=18, eye_tilt=10, brow='#1c140e', brow_t=16, brow_in=14, brow_out=-12, brow_arch=5,
          nose='broad', nose_w=36, nose_y=592, mouth_w=66, lip=16, mouth_y=664, smile=-4, tusks=42, lipc='#7c3f3c', freckles=26)
    hair = '#3a1d14'
    a.space('head')
    back_hair(a, hair, 270, 186, 880, 22)
    a.space('body')
    torso(a, '#4a2c1c', 'leather')
    neck(a, p, 92); face(a, p)
    a.space('head')
    for sx in (-1, 1):
        a.path('M%s 505l%s 6l%s 62l%s -10z' % (X(sx, 112), sx*14, -sx*36, -sx*4), '#8e1d17', 'none', 0, .85)
        a.path('M%s 540l%s 4l%s 46l%s -8z' % (X(sx, 134), sx*13, -sx*30, -sx*3), '#8e1d17', 'none', 0, .85)
    scar(a, (CX-44, 608), (CX-22, 706), p)
    a.circle(CX+28, 606, 10, 'none', INK, 9); a.circle(CX+28, 606, 10, 'none', '#d9b45a', 4)
    for sx in (-1, 1):
        a.lock([(X(sx, 120), 360), (X(sx, 176), 430), (X(sx, 150), 520), (X(sx, 170), 590)], [(X(sx, 100), 380), (X(sx, 138), 440), (X(sx, 130), 520), (X(sx, 138), 590)], hair, 14)
        braid(a, [(X(sx, 156+i*5), 610+i*46) for i in range(5)], hair, 30)
    a.space('body')
    # harness, fur mantle, spiked pauldrons
    for sx in (-1, 1): strap(a, (X(sx, 210), 862), (X(sx, -20), 1160), '#2f1b10', 40, None)
    a.circle(CX, 968, 38, a.metal(IRON), INK, 6); a.circle(CX, 968, 16, a.metal(BRONZE), INK, 4)
    for sx in (-1, 1):
        a.fur([(X(sx, 70), 862), (X(sx, 150), 842), (X(sx, 230), 866), (X(sx, 300), 930)], ['#b9a58a', '#8d765c', '#d5c5a8', '#6e5a45'], 150, lambda x, y: math.pi/2 - (x-CX)*.0022, (28, 62), 22)
    pauldron(a, 1, IRON, BRONZE, 2, 902, 268, .96, spikes=3, spike_c='#e2d5b8')
    chain(a, (CX-90, 850), (CX+90, 850), 44, '#8a6a4a', 11)
    for x, y in ((-52, 896), (0, 910), (52, 896)):
        a.path('M%s %sq5 36 %s 60q16 -26 8 -58z' % (CX+x-12, y, 10), '#f0e5c9', INK, 4)
    a.space('head')
    # horned war helm with fur brim
    for sx in (-1, 1):
        d = smooth(S(sx, [(130, 300, 'c'), (192, 278), (220, 210), (206, 122, 'c'), (250, 200), (240, 300), (198, 356), (148, 376, 'c')]))
        a.path(d, a.lin([(0, '#f4e8ca'), (.55, '#c5a878'), (1, '#6e5138')], 1, 0, 0, 1), INK, 6)
        a.begin_clip(d)
        for t in range(6):
            a.line('M%s %sq%s %s %s %s' % (X(sx, 164+t*14), 420-t*44, sx*14, -34, sx*44, -34), '#6e5138', 6, .75)
        a.softline('M%s 320Q%s 280 %s 130' % (X(sx, 164), X(sx, 230), X(sx, 208)), '#fff8e2', 13, .8, 4); a.end()
        a.plate(poly([(X(sx, 138), 298), (X(sx, 178), 290), (X(sx, 186), 374), (X(sx, 146), 380)]), BRONZE)
    dome = smooth([(CX-164, 382, 'c'), (CX-150, 268), (CX-88, 200), (CX, 184), (CX+88, 200), (CX+150, 268), (CX+164, 382, 'c'), (CX, 356)])
    a.plate(dome, '#5d5a62')
    a.plate(smooth([(CX-30, 352, 'c'), (CX-22, 240), (CX, 150, 'c'), (CX+22, 240), (CX+30, 352, 'c')]), BRONZE)
    for sx in (-1, 1):
        a.plate(poly([(X(sx, 58), 214), (X(sx, 86), 160), (X(sx, 100), 228)]), '#e2d5b8', 4)
        for x, y in ((62, 262), (104, 290), (132, 334), (58, 320)): a.rivet(X(sx, x), y, '#c9a070', 9)
    a.gem(CX, 298, 15, 20, '#b5261c', '#d9b45a')
    a.fur([(CX-160, 372), (CX-100, 352), (CX-40, 348), (CX+40, 348), (CX+100, 352), (CX+160, 372)], ['#b9a58a', '#8d765c', '#d5c5a8', '#6e5a45'], 130, lambda x, y: math.pi/2 - (x-CX)*.004, (16, 38), 11)
    return a

def nightblade():
    a = Art(17); a.female = True
    p = P(female=True, skin='#a96a48', elf=44, cheek=146, jaw=108, chinw=33, chin=766, forehead=138, iris='#7fd6d0', eye_w=47, eye_h=16, eye_tilt=17, lid=.12, brow='#cfc8d8', brow_t=10, brow_in=15, brow_out=-20, brow_arch=4,
          nose='straight', nose_w=23, nose_y=584, mouth_w=49, lip=14, mouth_y=652, smile=3, lipc='#7b2f45')
    hood, hair = '#2c2a3a', '#dcd8e6'
    a.space('body')
    # sword grips over the shoulders
    for sx in (-1, 1):
        x0, y0, x1, y1 = X(sx, 190), 870, X(sx, 330), 560
        a.line('M%s %sL%s %s' % (x0, y0, x1, y1), INK, 38); a.line('M%s %sL%s %s' % (x0, y0, x1, y1), '#4a2530', 27)
        for i in range(1, 9):
            t = i/9; a.line('M%s %sl%s %s' % (x0+(x1-x0)*t-13, y0+(y1-y0)*t-sx*8, 26, sx*16), '#c9b27a', 4)
        a.circle(x1, y1, 24, a.metal(STEEL), INK, 5); a.gem(x1, y1, 7, 8, '#2fb7b0', '#8890a0')
    a.space('head')
    # hood back
    a.cloth(smooth([(CX, 108, 'c'), (CX+130, 176), (CX+228, 330), (CX+250, 560), (CX+232, 760), (CX+290, 900, 'c'), (CX, 940), (CX-290, 900, 'c'), (CX-232, 760), (CX-250, 560), (CX-228, 330), (CX-130, 176)]), dk(hood, .15), [[(CX-190, 300), (CX-240, 480), (CX-190, 640), (CX-230, 860)], [(CX+190, 300), (CX+240, 480), (CX+190, 640), (CX+230, 860)]])
    a.soft(sym([(0, 210), (150, 300), (182, 560), (150, 780), (0, 800)]), '#06040c', .8, 14)
    a.space('body')
    torso(a, '#26222f', 'leather')
    neck(a, p); face(a, p)
    a.space('head')
    a.line('M%s 556L%s 612' % (CX+96, CX+128), '#4a2f70', 7); a.line('M%s 548L%s 596' % (CX+112, CX+140), '#4a2f70', 6)
    a.soft(sym([(0, 230), (160, 300), (170, 440), (120, 396), (0, 380)]), '#140a18', .42, 12)
    # asymmetrical silver fringe + side hair
    a.lock([(CX+92, 272), (CX-30, 262), (CX-130, 350), (CX-158, 540)], [(CX+110, 302), (CX+20, 344), (CX-98, 400), (CX-128, 560)], hair, 34)
    a.lock([(CX+84, 270), (CX+140, 300), (CX+160, 380), (CX+170, 520)], [(CX+66, 292), (CX+108, 340), (CX+126, 420), (CX+134, 540)], hair, 16)
    for sx in (-1, 1):
        a.lock([(X(sx, 156), 480), (X(sx, 176), 640), (X(sx, 108), 740), (X(sx, 176), 880)], [(X(sx, 128), 510), (X(sx, 132), 640), (X(sx, 76), 750), (X(sx, 128), 900)], hair, 16)
    # hood front
    d = smooth([(CX, 112, 'c'), (CX+128, 178), (CX+212, 330), (CX+226, 560), (CX+196, 790), (CX+124, 866, 'c'), (CX+168, 720), (CX+188, 540), (CX+162, 370), (CX+96, 262), (CX, 232, 'c'), (CX-96, 262), (CX-162, 370), (CX-188, 540), (CX-168, 720), (CX-124, 866, 'c'), (CX-196, 790), (CX-226, 560), (CX-212, 330), (CX-128, 178)])
    a.cloth(d, hood, [[(CX-60, 170), (CX-150, 240), (CX-200, 380), (CX-206, 540)], [(CX+60, 170), (CX+150, 240), (CX+200, 380), (CX+206, 540)]])
    a.trim(smooth([(CX-132, 848), (CX-170, 720), (CX-190, 540), (CX-164, 370), (CX-96, 260), (CX, 230), (CX+96, 260), (CX+164, 370), (CX+190, 540), (CX+170, 720), (CX+132, 848)], False), '#aeb4c6', 10)
    # silver circlet
    a.line('M%s 372Q%s 344 %s 356T%s 396Q%s 372 %s 356T%s 372' % (CX-158, CX-90, CX-48, CX, CX+30, CX+48, CX+158), INK, 13)
    a.line('M%s 372Q%s 344 %s 356T%s 396Q%s 372 %s 356T%s 372' % (CX-158, CX-90, CX-48, CX, CX+30, CX+48, CX+158), '#d7dbe8', 6)
    a.gem(CX, 392, 10, 16, '#2fb7b0', '#c6cbda')
    a.space('body')
    # scarf mask pulled down
    a.cloth(smooth([(CX-132, 792), (CX-60, 836), (CX, 846), (CX+60, 836), (CX+132, 792), (CX+180, 868), (CX+90, 930), (CX, 952), (CX-90, 930), (CX-180, 868)]), '#4b2d4f', [[(CX-130, 830), (CX-60, 880), (CX+40, 890), (CX+130, 840)], [(CX-110, 880), (CX-40, 930), (CX+60, 920), (CX+140, 880)]])
    for sx in (-1, 1):
        pauldron(a, sx, '#3a3650', '#aeb4c6', 2, 906, 266, .82, rivet=True)
    strap(a, (CX+170, 900), (CX-190, 1070), '#4a2a1c', 46, STEEL)
    for i in range(3):
        x, y = CX-30-i*46, 994+i*14
        a.plate(poly([(x-7, y-34), (x+7, y-38), (x+11, y+6), (x-5, y+10)]), STEEL, 4, grain=False); a.line('M%s %sl2 -26' % (x-1, y-38), INK, 10); a.line('M%s %sl2 -24' % (x-1, y-39), '#8a3f4a', 5)
    return a

def veteran_scout():
    a = Art(18); a.female = False
    p = P(skin='#c58a62', cheek=156, jaw=138, chinw=56, chin=774, iris='#6f8a5a', eye_h=15, lid=.18, eye_tilt=1, brow='#7a6a58', brow_t=18, brow_in=9, brow_out=2, brow_arch=5,
          nose='broken', nose_w=34, nose_y=596, mouth_w=64, lip=11, mouth_y=664, smile=-2, wrinkles=2, freckles=40)
    hair = '#8f8272'
    a.space('head')
    back_hair(a, hair, 300, 178, 720, 10)
    a.space('body')
    torso(a, '#465a34')
    neck(a, p); face(a, p)
    a.space('head')
    scar(a, (CX-118, 500), (CX-52, 606), p)
    stubble(a, p, '#8d8276', 700)
    for sx in (-1, 1):
        a.lock([(X(sx, 140), 390), (X(sx, 180), 470), (X(sx, 152), 540), (X(sx, 184), 620)], [(X(sx, 124), 400), (X(sx, 142), 470), (X(sx, 132), 540), (X(sx, 142), 630)], hair, 16)
    a.space('body')
    # leather brigandine + cloak
    a.leather(sym([(0, 884), (94, 850), (168, 894), (164, 1170, 'c')]), '#6a4228')
    for row in range(3):
        for i in range(-3, 4):
            a.rivet(CX+i*40+(row % 2)*18, 930+row*44, '#b08a58', 6)
    for sx in (-1, 1):
        d = smooth(S(sx, [(92, 812, 'c'), (210, 850), (318, 930), (360, 1170, 'c'), (170, 1170, 'c'), (146, 930), (80, 870)]))
        a.cloth(d, '#4c6238', [[(X(sx, 140), 850), (X(sx, 210), 900), (X(sx, 230), 960), (X(sx, 280), 1160)]])
        a.trim('M%s 868C%s 915 %s 960 %s 1160' % (X(sx, 86), X(sx, 160), X(sx, 160), X(sx, 180)), '#9c7b3f', 8)
    strap(a, (CX-200, 850), (CX+150, 1170), '#452a18', 46, BRONZE)
    a.cloth(sym([(0, 826), (104, 812), (132, 862), (56, 896), (0, 902)]), '#8a6a3c', [[(CX-110, 835), (CX-50, 880), (CX+30, 885), (CX+110, 840)]])
    a.circle(CX-118, 868, 30, a.metal(BRONZE), INK, 5)
    a.path('M%s 848q24 20 0 44q-24 -24 0 -44z' % (CX-118), '#e8d3a0', INK, 3)
    for i, (dx, h) in enumerate(((250, 170), (284, 190), (318, 160))):
        x = CX+dx
        a.line('M%s 900L%s %s' % (x-30, x+6, 900-h), INK, 13); a.line('M%s 900L%s %s' % (x-30, x+6, 900-h), '#b98e5a', 6)
        a.feather((x-2, 900-h+52), (x+14, 900-h-42), 17, ['#b4563c', '#d9cbb0', '#b4563c'][i])
    a.space('head')
    # leather flying cap with brass goggles
    cap = smooth([(CX-172, 498, 'c'), (CX-170, 320), (CX-112, 228), (CX, 200), (CX+112, 228), (CX+170, 320), (CX+172, 498, 'c'), (CX+140, 470), (CX+136, 392), (CX+74, 366), (CX, 384), (CX-74, 366), (CX-136, 392), (CX-140, 470)])
    a.leather(cap, '#7c4d2b')
    for d in ('M%s 204Q%s 280 %s 378' % (CX, CX-6, CX), 'M%s 224Q%s 290 %s 372' % (CX-74, CX-108, CX-100), 'M%s 224Q%s 290 %s 372' % (CX+74, CX+108, CX+100)):
        a.line(d, '#3d2414', 6); a.add('<path d="%s" fill="none" stroke="#e2c48e" stroke-width="3" stroke-dasharray="8 9" transform="translate(9,0)"/>' % d)
    for sx in (-1, 1):
        a.leather(smooth(S(sx, [(136, 420, 'c'), (184, 430), (190, 540), (162, 592), (140, 540)])), '#6d4224')
        a.plate(poly([(X(sx, 152), 552), (X(sx, 178), 552), (X(sx, 176), 586), (X(sx, 154), 586)]), BRONZE, 4, grain=False)
    a.leather(sym([(0, 282), (168, 312, 'c'), (174, 342, 'c'), (0, 316)]), '#3f2816')
    for sx in (-1, 1):
        a.circle(X(sx, 66), 296, 52, a.metal(BRONZE), INK, 6)
        a.circle(X(sx, 66), 296, 37, a.rad([(0, '#dff4ee'), (.45, '#6fa9a6'), (1, '#1f3a44')]), INK, 5)
        a.line('M%s 284q14 -16 34 -14' % (X(sx, 66)-28), '#ffffff', 7, .85)
        for k in range(6): a.rivet(X(sx, 66)+44*math.cos(k*math.pi/3), 296+44*math.sin(k*math.pi/3), '#e8c480', 4)
    a.plate(poly([(CX-18, 288), (CX+18, 288), (CX+18, 306), (CX-18, 306)]), BRONZE, 4, grain=False)
    return a

def armsman():
    a = Art(19); a.female = False
    p = P(skin='#f2c8a8', cheek=160, jaw=142, chinw=66, chin=758, forehead=148, iris='#3f86c4', eye_w=45, eye_h=22, eye_tilt=2, brow='#a8581f', brow_t=13, brow_in=3, brow_out=3, brow_arch=10, brow_y=434,
          nose='button', nose_w=31, nose_y=588, mouth_w=58, lip=14, mouth_y=654, smile=1, freckles=90, blush=.16)
    hair = '#b9622a'
    a.space('body')
    torso(a, '#8d929c', 'mail')
    neck(a, p)
    a.space('head')
    a.mail(sym([(0, 300), (180, 380), (200, 640), (188, 790), (262, 880, 'c'), (0, 930)]))
    face(a, p)
    for dx, dy, ex in ((-92, 0, -40), (-40, -6, -22), (16, -4, 10), (74, 2, 36)):
        a.lock([(CX+dx, 330), (CX+dx+10, 356), (CX+dx+ex*.6, 380), (CX+dx+ex, 408+dy)], [(CX+dx+56, 332), (CX+dx+50, 356), (CX+dx+ex*.8+20, 382), (CX+dx+ex+6, 408+dy)], hair, 12, 3.5)
    # mail coif edges framing the face
    for sx in (-1, 1):
        a.mail(smooth(S(sx, [(138, 370, 'c'), (188, 392), (200, 600), (178, 760), (96, 800, 'c'), (90, 760), (146, 690), (160, 560), (146, 440)])))
        a.leather(poly([(X(sx, 156), 396), (X(sx, 176), 402), (X(sx, 104), 742), (X(sx, 84), 734)]), '#6d4426', False)
    a.leather(sym([(0, 776), (100, 750), (108, 786), (0, 822)]), '#6d4426', False)
    a.plate('M%s 780h44v34h-44z' % (CX-22), STEEL, 4, grain=False)
    a.space('body')
    # quilted gambeson + tabard
    g = sym([(0, 884, 'c'), (90, 846), (260, 892), (292, 1170, 'c')])
    a.cloth(g, '#b99a68')
    a.begin_clip(g)
    for i in range(-6, 7): a.line('M%s 830q%s 110 %s 240' % (CX+i*48, i*4, i*9), '#6e5636', 6, .9); a.line('M%s 830q%s 110 %s 240' % (CX+i*48+9, i*4, i*9), '#e8d2a2', 3, .7)
    a.end()
    for sx in (-1, 1):
        a.cloth(poly([(X(sx, 0), 930), (X(sx, 100), 866), (X(sx, 160), 878), (X(sx, 138), 1170), (X(sx, 0), 1170)]), '#2f5a86' if sx < 0 else '#8f2f2a')
        a.trim('M%s 876L%s 1160' % (X(sx, 152), X(sx, 134)), '#d8b45a', 9)
    a.path('M%s 958l26 30l-26 40l-26 -40z' % CX, a.metal(GOLD), INK, 5)
    for sx in (-1, 1): pauldron(a, sx, STEEL, IRON, 1, 912, 272, .82)
    a.space('head')
    # kettle hat
    a.soft(sym([(0, 376), (176, 366), (164, 438), (0, 446)]), '#3a150c', .36, 10)
    dome = smooth([(CX-166, 342, 'c'), (CX-154, 236), (CX-92, 166), (CX, 148), (CX+92, 166), (CX+154, 236), (CX+166, 342, 'c'), (CX, 362)])
    a.plate(dome, STEEL)
    a.line('M%s 150Q%s 244 %s 356' % (CX, CX-3, CX), INK, 16); a.line('M%s 150Q%s 244 %s 356' % (CX, CX-3, CX), '#e8eef6', 6)
    band = sym([(0, 300), (160, 290, 'c'), (167, 330, 'c'), (0, 344)])
    a.plate(band, IRON)
    for x in (-136, -92, -46, 46, 92, 136): a.rivet(CX+x, 318+(1-(x/165)**2)*5, '#dfe5ee', 8)
    brim = smooth([(CX-282, 382), (CX-190, 336), (CX-90, 334), (CX, 344), (CX+90, 334), (CX+190, 336), (CX+282, 382), (CX+240, 402), (CX+130, 390), (CX, 398), (CX-130, 390), (CX-240, 402)])
    a.plate(brim, STEEL)
    a.line('M%s 382Q%s 354 %s 372T%s 382' % (CX-260, CX-130, CX, CX+260), '#f4f8ff', 6, .85)
    for x in (-236, -168, -96, 96, 168, 236): a.rivet(CX+x, 375 if abs(x) > 200 else 368, IRON, 7)
    a.rivet(CX, 150, IRON, 15)
    return a

def marksman():
    a = Art(20); a.female = True
    p = P(female=True, skin='#7c4a30', cheek=150, jaw=122, chinw=46, chin=756, iris='#b9862a', eye_w=44, eye_h=18, eye_tilt=7, brow='#160c08', brow_t=13, brow_in=8, brow_out=0, brow_arch=9,
          nose='broad', nose_w=33, nose_y=582, mouth_w=59, lip=19, mouth_y=648, smile=2, lipc='#8c3f3a', blush=.1)
    hair = '#24150f'
    a.space('head')
    back_hair(a, hair, 270, 180, 760, 8)
    a.space('body')
    torso(a, '#6e2f2a')
    neck(a, p); face(a, p)
    a.space('head')
    a.line('M%s 566l34 -9M%s 580l34 -9' % (CX-128, CX-126), '#e8dcc0', 6)
    for sx in (-1, 1):
        for j, off in enumerate((132, 166)):
            braid(a, [(X(sx, off+i*(3+j*5)), 420+i*40+j*26) for i in range(8 if j == 0 else 7)], hair, 21)
        a.circle(X(sx, 164), 586, 17, 'none', INK, 12); a.circle(X(sx, 164), 586, 17, 'none', GOLD, 6)
    a.lock([(CX+30, 318), (CX-40, 322), (CX-110, 370), (CX-146, 462)], [(CX+44, 344), (CX-10, 362), (CX-86, 400), (CX-126, 470)], hair, 16)
    a.space('body')
    # riveted brigandine
    b = sym([(0, 892, 'c'), (96, 846), (236, 878), (250, 1170, 'c')])
    a.leather(b, '#8a3a30')
    for row in range(4):
        for i in range(-5, 6):
            if abs(i*44) < 236-(3-row)*8: a.rivet(CX+i*44+(row % 2)*14, 910+row*38, '#d8b86a', 6)
    for sx in (-1, 1):
        a.leather(smooth(S(sx, [(52, 808, 'c'), (126, 796), (156, 866), (86, 912, 'c'), (20, 886)])), '#4f2c1a')
    pauldron(a, -1, '#7d5a3a', GOLD, 2, 892, 264, .94)
    pauldron(a, 1, STEEL, GOLD, 1, 916, 268, .74)
    strap(a, (CX+216, 862), (CX-150, 1070), '#3a2414', 48, STEEL)
    for dx, h in ((236, 176), (270, 196), (304, 168)):
        x = CX+dx; y = 892
        a.line('M%s %sL%s %s' % (x-18, y, x+8, y-h), INK, 14); a.line('M%s %sL%s %s' % (x-18, y, x+8, y-h), '#a87848', 7)
        a.plate(poly([(x+8, y-h-30), (x+21, y-h+4), (x+7, y-h-4), (x-5, y-h)]), STEEL, 4, grain=False)
        for k in (0, 18):
            a.path('M%s %sl-18 14l3 20l17 -16l16 12l-3 -22z' % (x-8, y-62-k), '#e6d8b4', INK, 3)
    a.space('head')
    # wide hat, pinned brim, plume
    a.soft(sym([(0, 330), (170, 330), (156, 404), (0, 388)]), '#1c0804', .36, 10)
    for i, (tx, ty, w) in enumerate(((-292, 204, 32), (-268, 140, 28), (-228, 100, 23))):
        a.feather((CX-130, 280), (CX+tx, ty), w, ['#c9452f', '#e8d9b0', '#c9452f'][i], '#fff1d0', bend=-20)
    crown = smooth([(CX-158, 300, 'c'), (CX-138, 186), (CX-72, 140), (CX, 158), (CX+72, 140), (CX+138, 186), (CX+158, 300, 'c'), (CX, 322)])
    a.leather(crown, '#5c3a22')
    a.softline('M%s 165Q%s 195 %s 270' % (CX, CX-4, CX), '#24120a', 18, .7, 5)
    a.leather(sym([(0, 262), (148, 244, 'c'), (158, 292, 'c'), (0, 314)]), '#2f5a50')
    for x in (-110, -58, 58, 110): a.gem(CX+x, 278+(1-(x/150)**2)*14, 8, 9, '#c9452f')
    brim = smooth([(CX-258, 262), (CX-196, 318), (CX-90, 312), (CX, 318), (CX+100, 316), (CX+200, 342), (CX+290, 404), (CX+246, 416), (CX+150, 378), (CX+40, 358), (CX-80, 356), (CX-200, 364), (CX-258, 330)])
    a.leather(brim, '#6b452a')
    a.line('M%s 282Q%s 338 %s 336T%s 396' % (CX-242, CX-130, CX+20, CX+264), '#d8b86a', 5, .9)
    a.circle(CX-134, 288, 29, a.metal(GOLD), INK, 5); a.gem(CX-134, 288, 9, 11, '#2f8a72')
    return a

def knight_banneret():
    a = Art(21); a.female = False
    p = P(skin='#d59a72', cheek=162, jaw=150, chinw=68, chin=778, iris='#5a3418', eye_h=17, eye_tilt=4, brow='#17100c', brow_t=21, brow_in=10, brow_out=0, brow_arch=6,
          nose='aquiline', nose_w=34, nose_y=600, mouth_w=64, lip=12, mouth_y=668, smile=-1)
    RED, WHITE = '#a82530', '#e9e1cf'
    a.space('body')
    # banner behind
    a.line('M%s 1000L%s 60' % (CX+318, CX+318), INK, 26); a.line('M%s 1000L%s 60' % (CX+318, CX+318), '#8a5a30', 16)
    fl = 'M%s 120C%s 90 %s 190 %s 140L%s 300C%s 340 %s 260 %s 330Z' % (CX+316, CX+240, CX+170, CX+110, CX+150, CX+200, CX+240, CX+316)
    a.cloth(fl, RED, [[(CX+270, 130), (CX+240, 190), (CX+270, 250), (CX+250, 310)]]); a.trim('M%s 136C%s 108 %s 200 %s 156' % (CX+310, CX+240, CX+180, CX+124), GOLD, 8)
    a.path('M%s 180l14 30l32 4l-24 22l7 32l-29 -17l-29 17l7 -32l-24 -22l32 -4z' % (CX+232), a.metal(GOLD), INK, 4)
    a.plate(poly([(CX+302, 70), (CX+318, 24), (CX+334, 70), (CX+318, 84)]), STEEL, 4, grain=False)
    torso(a, '#8d929c', 'mail')
    neck(a, p)
    a.space('head')
    a.mail(sym([(0, 300), (176, 400), (190, 700), (150, 830, 'c'), (0, 870)]))
    face(a, p)
    a.line('M%s 420l12 30' % (CX-108), p['skin'], 7)
    stubble(a, p, '#2a1c14', 380, False)
    for sx in (-1, 1):
        a.lock([(CX, 622), (X(sx, 36), 610), (X(sx, 70), 640), (X(sx, 112), 660)], [(CX, 646), (X(sx, 28), 648), (X(sx, 64), 672), (X(sx, 108), 668)], '#1d140f', 16, 3.5)
    a.space('body')
    breast(a, STEEL, GOLD, 884)
    # heraldic tabard panel
    t = sym([(0, 930, 'c'), (92, 910), (104, 1170, 'c')])
    a.cloth(t, RED); a.begin_clip(t); a.path('M%s 1024L%s 962L%s 1024L%s 1170L%s 1002L%s 1170Z' % (CX-110, CX, CX+110, CX+110, CX, CX-110), WHITE, INK, 4); a.end()
    a.trim('M%s 914Q%s 934 %s 914' % (CX-92, CX, CX+92), GOLD, 8)
    for sx in (-1, 1): pauldron(a, sx, STEEL, GOLD, 3, 868, 252, 1.04)
    gorget(a, STEEL, GOLD, 810, 122)
    a.space('head')
    # plume
    for i in range(16):
        t_ = i/15
        a.feather((CX+4, 176), (CX-60-164*math.sin(t_*1.7)-i*4, 98+t_*250), 23, RED if i % 3 else WHITE, '#ffd9c8', bend=-42+t_*20)
    # armet with raised visor
    dome = smooth([(CX-182, 560, 'c'), (CX-188, 380), (CX-156, 246), (CX-86, 176), (CX, 160), (CX+86, 176), (CX+156, 246), (CX+188, 380), (CX+182, 560, 'c'), (CX+128, 640, 'c'), (CX+150, 500), (CX+142, 392), (CX+80, 358), (CX, 374), (CX-80, 358), (CX-142, 392), (CX-150, 500), (CX-128, 640, 'c')])
    a.soft(sym([(0, 366), (150, 392), (150, 446), (0, 420)]), '#3a150c', .4, 10)
    a.plate(dome, STEEL)
    a.trim(smooth([(CX-129, 632), (CX-150, 500), (CX-142, 392), (CX-80, 358), (CX, 374), (CX+80, 358), (CX+142, 392), (CX+150, 500), (CX+129, 632)], False), GOLD, 11)
    a.plate(smooth([(CX-13, 370, 'c'), (CX-12, 240), (CX, 152), (CX+12, 240), (CX+13, 370, 'c')]), GOLD)
    visor = smooth([(CX-162, 318, 'c'), (CX-140, 236), (CX-70, 198), (CX, 188), (CX+70, 198), (CX+140, 236), (CX+162, 318, 'c'), (CX+90, 290), (CX, 318, 'c'), (CX-90, 290)])
    a.plate(visor, '#bfc9d8')
    for sx in (-1, 1):
        for i in range(5):
            x = X(sx, 34+i*22); a.line('M%s %sl0 %s' % (x, 236+i*5, 38-i*3), INK, 11); a.line('M%s %sl0 %s' % (x+5, 240+i*5, 32-i*3), '#eef3fb', 2.5, .8)
        a.circle(X(sx, 166), 340, 27, a.metal(GOLD), INK, 5); a.rivet(X(sx, 166), 340, STEEL, 9)
        for x, y in ((170, 430), (168, 500), (158, 560)): a.rivet(X(sx, x), y, GOLD, 8)
    a.trim('M%s 316Q%s 282 %s 312Q%s 282 %s 316' % (CX-158, CX-80, CX, CX+80, CX+158), GOLD, 9)
    a.gem(CX, 190, 11, 14, RED)
    return a

def battle_cleric():
    a = Art(22); a.female = True
    p = P(female=True, skin='#e8b98e', cheek=158, jaw=130, chinw=50, chin=760, iris='#3a2416', eye_w=43, eye_h=14, eye_tilt=10, lid=.1, brow='#3c3230', brow_t=13, brow_in=6, brow_out=-2, brow_arch=7,
          nose='straight', nose_w=30, nose_y=590, mouth_w=57, lip=13, mouth_y=656, smile=0, wrinkles=1, lipc='#a3524c')
    hair, WHITE = '#2b2526', '#efe6d0'
    a.space('head')
    halo(a, 316, 176, GOLD, False, 13)
    a.space('body')
    torso(a, WHITE)
    neck(a, p)
    a.space('head')
    a.mail(sym([(0, 250), (176, 340), (200, 620), (180, 780), (250, 880, 'c'), (0, 930)]))
    face(a, p)
    for sx in (-1, 1):
        a.line('M%s 512q%s 8 %s 4' % (X(sx, 110), sx*14, sx*26), dk(p['skin'], .4), 2.4, .8)
        a.lock([(X(sx, 2), 318), (X(sx, 68), 322), (X(sx, 138), 390), (X(sx, 150), 560)], [(X(sx, 2), 344), (X(sx, 48), 362), (X(sx, 112), 430), (X(sx, 130), 570)], hair, 18)
    a.line('M%s 330Q%s 362 %s 470' % (CX+22, CX+108, CX+136), '#cfcac6', 8, .9); a.line('M%s 324Q%s 350 %s 452' % (CX+14, CX+112, CX+144), '#e8e4e0', 4, .9)
    for sx in (-1, 1):
        a.mail(smooth(S(sx, [(132, 340, 'c'), (184, 380), (198, 600), (176, 752), (94, 800, 'c'), (92, 756), (142, 682), (158, 540), (148, 430)])))
    a.space('body')
    breast(a, STEEL, GOLD, 896)
    for sx in (-1, 1):
        a.cloth(poly([(X(sx, 44), 838), (X(sx, 132), 842), (X(sx, 112), 1170), (X(sx, 46), 1170)]), WHITE, [[(X(sx, 86), 870), (X(sx, 76), 920), (X(sx, 90), 970), (X(sx, 76), 1150)]])
        a.trim('M%s 846L%s 1052' % (X(sx, 52), X(sx, 54)), GOLD, 9); a.trim('M%s 850L%s 1052' % (X(sx, 122), X(sx, 106)), '#8e2a30', 9)
    for sx in (-1, 1): pauldron(a, sx, STEEL, GOLD, 2, 884, 258, .96)
    for sx in (-1, 1):
        x, y = X(sx, 258), 872
        for k in range(8):
            th = k*math.pi/4; a.line('M%.1f %.1fL%.1f %.1f' % (x, y, x+math.cos(th)*40, y+math.sin(th)*36), INK, 10); a.line('M%.1f %.1fL%.1f %.1f' % (x, y, x+math.cos(th)*37, y+math.sin(th)*33), GOLD, 5)
        a.circle(x, y, 19, a.metal(GOLD), INK, 4)
    chain(a, (CX-112, 846), (CX+112, 846), 62)
    x, y = CX, 946
    for k in range(12):
        th = k*math.pi/6; r = 56 if k % 3 == 0 else 45
        a.path(poly([(x+math.cos(th-.16)*26, y+math.sin(th-.16)*26), (x+math.cos(th)*r, y+math.sin(th)*r), (x+math.cos(th+.16)*26, y+math.sin(th+.16)*26)]), a.metal(GOLD), INK, 3)
    a.circle(x, y, 28, a.metal(GOLD), INK, 5); a.gem(x, y, 11, 12, '#f0a92a')
    a.space('head')
    # steel coif crown + sun diadem
    dome = smooth([(CX-178, 428, 'c'), (CX-166, 280), (CX-98, 200), (CX, 180), (CX+98, 200), (CX+166, 280), (CX+178, 428, 'c'), (CX+140, 382), (CX+74, 318), (CX, 306), (CX-74, 318), (CX-140, 382)])
    a.plate(dome, STEEL)
    a.trim(smooth([(CX-172, 420), (CX-140, 374), (CX-74, 312), (CX, 299), (CX+74, 312), (CX+140, 374), (CX+172, 420)], False), GOLD, 15)
    for sx in (-1, 1):
        a.filigree(X(sx, 38), 262, 92, '#e6bd5c', sx); a.filigree(X(sx, 104), 306, 52, '#e6bd5c', sx, 3)
        a.gem(X(sx, 108), 336, 8, 9, '#8e2a30')
        a.circle(X(sx, 170), 436, 24, a.metal(GOLD), INK, 5); a.rivet(X(sx, 170), 436, STEEL, 8)
        a.cloth(smooth(S(sx, [(158, 450, 'c'), (188, 452, 'c'), (206, 640), (196, 716, 'c'), (178, 690, 'c'), (162, 716, 'c'), (164, 600)])), WHITE)
        a.trim('M%s 470Q%s 580 %s 690' % (X(sx, 174), X(sx, 178), X(sx, 180)), '#8e2a30', 7)
    for k in range(9):
        th = math.pi + (k+.5)/9*math.pi; r = 62 if k == 4 else (50 if k % 2 == 0 else 40)
        a.path(poly([(CX+math.cos(th-.13)*30, 292+math.sin(th-.13)*30), (CX+math.cos(th)*(r+14), 292+math.sin(th)*(r+14)), (CX+math.cos(th+.13)*30, 292+math.sin(th+.13)*30)]), a.metal(GOLD), INK, 3.5)
    a.circle(CX, 296, 33, a.metal(GOLD), INK, 5); a.gem(CX, 296, 13, 14, '#f0a92a', GOLD, True)
    return a

def deepwood_ranger():
    a = Art(23); a.female = False
    p = P(skin='#8a5638', cheek=154, jaw=132, chinw=48, chin=778, forehead=142, iris='#6fae4a', eye_h=17, eye_tilt=8, brow='#1a100a', brow_t=16, brow_in=8, brow_out=-6, brow_arch=8,
          nose='long', nose_w=33, nose_y=604, mouth_w=61, lip=15, mouth_y=668, smile=1, lipc='#7a3d32')
    hood, hair = '#35502c', '#1f130d'
    a.space('head')
    a.cloth(smooth([(CX, 100, 'c'), (CX+140, 190), (CX+232, 360), (CX+244, 600), (CX+220, 770), (CX+300, 900, 'c'), (CX, 950), (CX-300, 900, 'c'), (CX-220, 770), (CX-244, 600), (CX-232, 360), (CX-140, 190)]), dk(hood, .2))
    a.soft(sym([(0, 210), (156, 300), (180, 560), (140, 770), (0, 800)]), '#050a03', .8, 14)
    a.space('body')
    for sx in (-1, 1):
        x0, y0 = X(sx, 236), 900
        if sx > 0:
            a.line('M%s 930Q%s 660 %s 300' % (CX+226, CX+356, CX+270), INK, 30); a.line('M%s 930Q%s 660 %s 300' % (CX+226, CX+356, CX+270), '#8b5a2e', 19)
            a.line('M%s 930Q%s 660 %s 300' % (CX+226, CX+356, CX+270), '#c08a52', 5); a.line('M%s 300L%s 930' % (CX+270, CX+226), '#eee4c8', 4)
    torso(a, '#4a3420', 'leather')
    neck(a, p); face(a, p)
    a.space('head')
    for sx in (-1, 1):
        for k in range(2): a.line('M%s %sq%s 8 %s 34' % (X(sx, 108), 532+k*24, sx*18, sx*34), '#4f7a34', 8, .9)
    beard(a, p, hair, 58)
    for sx in (-1, 1):
        a.lock([(X(sx, 6), 300), (X(sx, 70), 292), (X(sx, 140), 350), (X(sx, 156), 500)], [(X(sx, 6), 332), (X(sx, 50), 340), (X(sx, 116), 392), (X(sx, 138), 520)], hair, 18)
    a.space('body')
    a.path('M%s 800h40v34h-40z' % (CX-20), a.metal(BRONZE), INK, 4)
    a.space('head')
    d = smooth([(CX, 104, 'c'), (CX+134, 186), (CX+212, 350), (CX+222, 570), (CX+192, 790), (CX+128, 866, 'c'), (CX+168, 700), (CX+182, 520), (CX+158, 372), (CX+92, 286), (CX, 262, 'c'), (CX-92, 286), (CX-158, 372), (CX-182, 520), (CX-168, 700), (CX-128, 866, 'c'), (CX-192, 790), (CX-222, 570), (CX-212, 350), (CX-134, 186)])
    a.cloth(d, hood, [[(CX-70, 160), (CX-160, 250), (CX-200, 390), (CX-204, 560)], [(CX+70, 160), (CX+160, 250), (CX+200, 390), (CX+204, 560)]])
    greens = ['#5f8a38', '#7aa446', '#44682a', '#a88c3a']
    for sx in (-1, 1):
        pts = [(2, 254), (58, 264), (108, 294), (146, 340), (172, 400), (188, 470), (194, 548), (188, 626), (174, 700), (154, 772)]
        for i, (x, y) in enumerate(pts):
            a.feather((X(sx, x+2), y-6), (X(sx, x+46+min(i, 4)*3), y+30+i*3 - (44 if i < 3 else 0)), 17, greens[i % 4], '#dcecae')
        a.filigree(X(sx, 26), 222, 70, '#c9a14c', sx)
    # antler brooch on the hood
    for sx in (-1, 1):
        d = 'M%s 214C%s 190 %s 170 %s 128M%s 186q%s -2 %s -32M%s 162q%s -6 %s -34' % (X(sx, 8), X(sx, 54), X(sx, 76), X(sx, 66), X(sx, 46), sx*32, sx*56, X(sx, 68), sx*22, sx*34)
        a.line(d, INK, 17); a.line(d, '#e6d6ac', 8)
    a.gem(CX, 222, 17, 22, '#3f9a4a', BRONZE, True)
    a.space('body')
    for sx in (-1, 1):
        for i in range(6):
            a.feather((X(sx, 130+i*22), 852+i*8), (X(sx, 180+i*30), 1010-i*8), 34, greens[(i+sx) % 4], '#dcecae')
        pauldron(a, sx, '#6b4a2a', '#a8c060', 1, 884, 250, .86)
        a.filigree(X(sx, 226), 872, 62, '#d6e692', sx)
    strap(a, (CX-206, 884), (CX+160, 1066), '#3b2313', 50, BRONZE)
    return a

def grand_paladin():
    a = Art(24); a.female = True
    p = P(female=True, skin='#d9a274', cheek=156, jaw=132, chinw=56, chin=764, iris='#2f6fb8', eye_w=46, eye_h=19, eye_tilt=5, brow='#5a2818', brow_t=15, brow_in=12, brow_out=-9, brow_arch=8,
          nose='straight', nose_w=30, nose_y=590, mouth_w=60, lip=15, mouth_y=656, smile=-3, lipc='#a34a44')
    PEARL, BLUE, hair = '#cfd6e4', '#2a4f9c', '#8e3b1e'
    a.space('head')
    halo(a, 340, 204, GOLD, False, 0)
    a.space('body')
    a.cloth(sym([(0, 700), (230, 780), (380, 900), (400, 1170, 'c')]), BLUE, [[(CX-250, 820), (CX-300, 900), (CX-290, 960), (CX-330, 1150)], [(CX+250, 820), (CX+300, 900), (CX+290, 960), (CX+330, 1150)]])
    torso(a, PEARL, 'plate', 815, 300)
    neck(a, p); face(a, p)
    a.space('head')
    scar(a, (CX-104, 418), (CX-62, 440), p)
    for sx in (-1, 1):
        a.lock([(X(sx, 4), 322), (X(sx, 90), 330), (X(sx, 176), 470), (X(sx, 120), 700)], [(X(sx, 4), 348), (X(sx, 66), 372), (X(sx, 130), 480), (X(sx, 96), 680)], hair, 26)
    a.space('body')
    breast(a, PEARL, GOLD, 880)
    for sx in (-1, 1): pauldron(a, sx, PEARL, GOLD, 3, 858, 258, 1.14)
    for sx in (-1, 1):
        x, y = X(sx, 264), 852
        a.circle(x, y, 33, a.metal(GOLD), INK, 5); a.gem(x, y, 11, 12, BLUE, '#f3dc92')
    gorget(a, PEARL, GOLD, 800, 130)
    a.gem(CX, 916, 25, 30, '#2b62d8', GOLD, True)
    a.space('head')
    # metal wings on the helm
    for sx in (-1, 1):
        for i in range(7):
            a.feather((X(sx, 156), 362+i*7), (X(sx, 232+math.sin(i/6*2.6)*30-i*5), 120+i*44), 22, '#e9edf6', '#e6bd5c', bend=sx*16)
    dome = smooth([(CX-180, 610, 'c'), (CX-184, 390), (CX-156, 260), (CX-90, 188), (CX, 164), (CX+90, 188), (CX+156, 260), (CX+184, 390), (CX+180, 610, 'c'), (CX+112, 718, 'c'), (CX+102, 636), (CX+146, 530), (CX+141, 398), (CX+78, 362), (CX+24, 376), (CX, 398), (CX-24, 376), (CX-78, 362), (CX-141, 398), (CX-146, 530), (CX-102, 636), (CX-112, 718, 'c')])
    a.soft(sym([(0, 372), (146, 400), (150, 450), (0, 424)]), '#3a150c', .38, 10)
    a.plate(dome, PEARL)
    a.trim(smooth([(CX-112, 708), (CX-102, 636), (CX-146, 530), (CX-141, 398), (CX-78, 362), (CX-24, 376), (CX, 398), (CX+24, 376), (CX+78, 362), (CX+141, 398), (CX+146, 530), (CX+102, 636), (CX+112, 708)], False), GOLD, 14)
    a.plate(smooth([(CX-22, 368, 'c'), (CX-30, 290), (CX-16, 196), (CX, 92, 'c'), (CX+16, 196), (CX+30, 290), (CX+22, 368, 'c')]), GOLD)
    a.line('M%s 120L%s 250' % (CX, CX), '#fff0bd', 4)
    for sx in (-1, 1):
        a.filigree(X(sx, 44), 262, 90, '#e6bd5c', sx); a.filigree(X(sx, 66), 330, 66, '#e6bd5c', sx)
        a.circle(X(sx, 162), 390, 33, a.metal(GOLD), INK, 5); a.gem(X(sx, 162), 390, 10, 11, BLUE, '#f3dc92')
        for x, y in ((166, 470), (164, 540), (158, 600)): a.rivet(X(sx, x), y, GOLD, 8)
    a.gem(CX, 312, 22, 30, '#2b62d8', GOLD, True)
    return a

def war_arcanist():
    a = Art(25); a.female = True
    p = P(female=True, skin='#f5d4bc', cheek=144, jaw=110, chinw=40, chin=768, forehead=142, iris='#1fa88f', eye_w=47, eye_h=22, eye_tilt=8, brow='#9c4420', brow_t=10, brow_in=6, brow_out=-6, brow_arch=15, brow_y=432,
          nose='button', nose_w=25, nose_y=586, mouth_w=51, lip=15, mouth_y=654, smile=4, freckles=55, blush=.14, lipc='#b4454e')
    hair, ROBE, GLOW = '#c25a24', '#3b2a63', '#53e6d0'
    a.space('head')
    a.ellipse(CX, 470, 310, 330, '#8fead8', .3, 42)
    back_hair(a, hair, 236, 236, 960, 56)
    a.space('body')
    torso(a, ROBE)
    # standing collar
    for sx in (-1, 1):
        d = smooth(S(sx, [(56, 838, 'c'), (110, 760), (246, 672, 'c'), (238, 794), (300, 880), (170, 900), (80, 910, 'c')]))
        a.cloth(d, '#4c3580', [[(X(sx, 230), 690), (X(sx, 180), 760), (X(sx, 180), 820), (X(sx, 150), 890)]])
        a.trim('M%s 836C%s 770 %s 720 %s 676C%s 760 %s 830 %s 878' % (X(sx, 60), X(sx, 106), X(sx, 180), X(sx, 244), X(sx, 228), X(sx, 250), X(sx, 296)), GOLD, 9)
    neck(a, p); face(a, p)
    a.space('head')
    for sx in (-1, 1):
        a.path('M%s 532l8 14l15 4l-13 9l2 16l-12 -11l-13 9l6 -15l-10 -11l15 0z' % (X(sx, 106)), GLOW, '#146e62', 2.5)
    side_locks(a, hair, 150, 300, 880, 46)
    a.lock([(CX-40, 262), (CX+60, 268), (CX+142, 350), (CX+158, 516)], [(CX-30, 300), (CX+10, 340), (CX+92, 392), (CX+134, 530)], hair, 30)
    a.lock([(CX-40, 260), (CX-90, 270), (CX-142, 340), (CX-156, 500)], [(CX-32, 292), (CX-66, 326), (CX-112, 392), (CX-132, 510)], hair, 20)
    a.space('body')
    breast(a, '#8d84a8', GOLD, 902)
    for sx in (-1, 1): pauldron(a, sx, '#7a6c9e', GOLD, 2, 892, 262, .94)
    for sx in (-1, 1):
        x, y = X(sx, 262), 868
        a.ellipse(x, y, 40, 34, GLOW, .55, 10)
        d = 'M%s %sl22 30l-22 30l-22 -30zM%s %sv60M%s %sh44' % (x, y-30, x, y-30, x-22, y)
        a.line(d, '#0f5a52', 9); a.line(d, '#b6fff0', 4)
    a.leather(sym([(0, 866), (78, 836), (92, 876), (0, 916)]), '#2a1c48')
    a.gem(CX, 884, 18, 24, '#1fc7ae', GOLD, True)
    a.space('head')
    # arcane diadem
    for sx in (-1, 1):
        d = smooth(S(sx, [(30, 348, 'c'), (96, 314), (152, 260), (178, 170, 'c'), (190, 278), (164, 344), (176, 416, 'c'), (138, 372), (84, 362)]))
        a.plate(d, GOLD)
        a.filigree(X(sx, 66), 340, 74, '#fff0bd', sx, 3); a.gem(X(sx, 156), 318, 9, 16, '#7b4fd0')
        a.plate(smooth(S(sx, [(20, 326, 'c'), (52, 280), (84, 224, 'c'), (80, 290), (64, 332, 'c')])), GOLD, 5, grain=False)
        for x, y, h in ((226, 236, 40), (262, 322, 28)):
            a.ellipse(X(sx, x), y, h*.8, h*1.3, GLOW, .65, 9)
            a.path(poly([(X(sx, x), y-h), (X(sx, x+h*.45), y-h*.2), (X(sx, x+h*.2), y+h), (X(sx, x-h*.42), y+h*.3)]), a.lin([(0, '#e6fffa'), (.5, GLOW), (1, '#127c72')], 0, 0, 1, 1), '#0f4f48', 4)
            a.line('M%s %sL%s %s' % (X(sx, x), y-h*.8, X(sx, x+h*.12), y+h*.8), '#ffffff', 2.5, .9)
    a.path(smooth([(CX-44, 352, 'c'), (CX-16, 306), (CX, 246, 'c'), (CX+16, 306), (CX+44, 352, 'c'), (CX, 396, 'c')]), a.metal(GOLD), INK, 5)
    a.gem(CX, 338, 17, 27, '#1fc7ae', '#8a5cd6', True)
    return a

HUMANOIDS = [
    ('Grand Inquisitor', grand_inquisitor), ('Doom Harbinger', doom_harbinger), ('Archseraph of Ruin', archseraph), ('Abyssal Seraph', abyssal_seraph),
    ('Hobgoblin', hobgoblin), ('Orc Warrior', orc_warrior), ('Nightblade', nightblade), ('Veteran Border Scout', veteran_scout),
    ('Armsman', armsman), ('Marksman', marksman), ('Knight Banneret', knight_banneret), ('Battle Cleric', battle_cleric),
    ('Deepwood Ranger', deepwood_ranger), ('Grand Paladin', grand_paladin), ('War Arcanist', war_arcanist)]
