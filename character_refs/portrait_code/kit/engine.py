"""SVG engine for portrait tokens in the style of the finished male/female passes."""
import math, random, colorsys

INK = '#2a1610'
CX = 520

def rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def hx(c): return '#%02x%02x%02x' % tuple(max(0, min(255, int(v))) for v in c)
def mix(a, b, t): return hx([x + (y - x) * t for x, y in zip(rgb(a), rgb(b))])
def dk(c, t=.3): return mix(c, '#1c0c0a', t)
def lt(c, t=.3): return mix(c, '#fff6e8', t)

def mirror(pts): return [(2 * CX - x, y) for x, y in pts]

def smooth(pts, closed=True, k=1/6):
    """Catmull-Rom through points -> cubic path. A point (x,y,'c') is a sharp corner."""
    n = len(pts)
    def g(i): return pts[i % n] if closed else pts[max(0, min(n - 1, i))]
    d = 'M%.1f %.1f' % (pts[0][0], pts[0][1])
    for i in range(n if closed else n - 1):
        p0, p1, p2, p3 = g(i - 1), g(i), g(i + 1), g(i + 2)
        c1 = p1[:2] if len(p1) > 2 else (p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k)
        c2 = p2[:2] if len(p2) > 2 else (p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k)
        d += 'C%.1f %.1f %.1f %.1f %.1f %.1f' % (*c1, *c2, p2[0], p2[1])
    return d + ('Z' if closed else '')

def poly(pts, closed=True):
    return 'M' + 'L'.join('%.1f %.1f' % (p[0], p[1]) for p in pts) + ('Z' if closed else '')

def bez(p, t):
    a, b, c, d = p; u = 1 - t
    return tuple(u**3*a[i] + 3*u*u*t*b[i] + 3*u*t*t*c[i] + t**3*d[i] for i in (0, 1))

def bezd(p): return 'M%.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1f' % tuple(v for q in p for v in q)

def split(p, t0, t1):
    def cut(p, t):
        L = lambda a, b: (a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t)
        a, b, c, d = p; ab, bc, cd = L(a, b), L(b, c), L(c, d); abc, bcd = L(ab, bc), L(bc, cd); m = L(abc, bcd)
        return [a, ab, abc, m], [m, bcd, cd, d]
    _, r = cut(p, t0)
    l, _ = cut(r, (t1 - t0) / (1 - t0))
    return l


class Art:
    def __init__(self, seed=1):
        self.zoom = .89
        self.female, self.cur, self.open = False, None, False
        self.defs, self.els, self.n = [], [], 0
        self.r = random.Random(seed)

    def space(self, name=None):
        if self.open: self.add('</g>'); self.open = False
        self.cur = name
        if name:
            self.add('<g transform="%s">' % self.matrix(name)); self.open = True

    def matrix(self, name):
        if name == 'head':
            sx, sy = (1.24, 1.13) if self.female else (1.27, 1.17)
            return 'translate(520 503) scale(%s %s) translate(-520 -476)' % (sx, sy)
        return 'translate(520 %s) scale(1.1 1) translate(-520 -810)' % (822 if self.female else 840)

    def uid(self): self.n += 1; return 'i%d' % self.n
    def add(self, s): self.els.append(s)

    # ---- primitives ----
    def path(self, d, fill='none', stroke=INK, w=5, op=1, extra=''):
        self.add('<path d="%s" fill="%s" stroke="%s" stroke-width="%s" opacity="%s" stroke-linejoin="round" stroke-linecap="round" %s/>'
                 % (d, fill, stroke if w else 'none', w, op, extra))
    def line(self, d, col=INK, w=3, op=1): self.path(d, 'none', col, w, op)
    def circle(self, x, y, r, fill, stroke=INK, w=3, op=1):
        self.add('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s" stroke="%s" stroke-width="%s" opacity="%s"/>' % (x, y, r, fill, stroke if w else 'none', w, op))
    def ellipse(self, x, y, rx, ry, fill, op=1, blur=0, stroke='none', w=0):
        f = 'filter="url(#%s)"' % self.blur(blur) if blur else ''
        self.add('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="%s" opacity="%s" stroke="%s" stroke-width="%s" %s/>' % (x, y, rx, ry, fill, op, stroke, w, f))

    def lin(self, stops, x1=0, y1=0, x2=0, y2=1):
        i = self.uid()
        self.defs.append('<linearGradient id="%s" x1="%s" y1="%s" x2="%s" y2="%s">%s</linearGradient>' % (
            i, x1, y1, x2, y2, ''.join('<stop offset="%s" stop-color="%s"/>' % s for s in stops)))
        return 'url(#%s)' % i
    def rad(self, stops, cx=.4, cy=.35, r=.75):
        i = self.uid()
        self.defs.append('<radialGradient id="%s" cx="%s" cy="%s" r="%s">%s</radialGradient>' % (
            i, cx, cy, r, ''.join('<stop offset="%s" stop-color="%s"/>' % s for s in stops)))
        return 'url(#%s)' % i
    def blur(self, s):
        i = 'b%d' % int(s)
        t = '<filter id="%s" x="-80%%" y="-80%%" width="260%%" height="260%%"><feGaussianBlur stdDeviation="%s"/></filter>' % (i, s)
        if t not in self.defs: self.defs.append(t)
        return i
    def begin_clip(self, d):
        i = self.uid()
        self.defs.append('<clipPath id="%s"><path d="%s"/></clipPath>' % (i, d))
        self.add('<g clip-path="url(#%s)">' % i)
    def end(self): self.add('</g>')

    def soft(self, d, col, op, blur=8):
        self.add('<path d="%s" fill="%s" opacity="%s" filter="url(#%s)"/>' % (d, col, op, self.blur(blur)))
    def softline(self, d, col, w, op, blur=6):
        self.add('<path d="%s" fill="none" stroke="%s" stroke-width="%s" opacity="%s" stroke-linecap="round" filter="url(#%s)"/>' % (d, col, w, op, self.blur(blur)))

    def speckle(self, d, box, n, col, rr=(1, 2.2), op=.45):
        self.begin_clip(d)
        x0, y0, x1, y1 = box
        for _ in range(n):
            self.circle(self.r.uniform(x0, x1), self.r.uniform(y0, y1), self.r.uniform(*rr), col, w=0, op=op)
        self.end()

    # ---- materials ----
    def metal(self, c, x2=1, y2=.35):
        return self.lin([(0, dk(c, .55)), (.18, c), (.36, lt(c, .65)), (.5, c), (.72, dk(c, .35)), (.88, lt(c, .2)), (1, dk(c, .5))], 0, 0, x2, y2)

    def plate(self, d, c, w=5.5, grain=True, shade=True):
        self.path(d, self.metal(c), INK, 0)
        self.begin_clip(d)
        if shade:
            self.softline(d, dk(c, .75), 30, .65, 9)
            self.add('<g transform="translate(0,5)">'); self.softline(d, lt(c, .8), 7, .55, 2); self.add('</g>')
        if grain:
            xs, ys = self.bbox(d)
            for _ in range(int((xs[1]-xs[0]) * (ys[1]-ys[0]) / 900) + 6):
                x, y = self.r.uniform(*xs), self.r.uniform(*ys); l = self.r.uniform(5, 20)
                self.line('M%.1f %.1fl%.1f %.1f' % (x, y, l, -l*.45), self.r.choice([lt(c, .7), dk(c, .5)]), 1.2, .35)
        self.end()
        self.path(d, 'none', INK, w)

    def bbox(self, d):
        import re
        v = [float(t) for t in re.findall(r'-?\d+\.?\d*', d)]
        return (min(v[0::2]), max(v[0::2])), (min(v[1::2]), max(v[1::2]))

    def trim(self, d, c='#d6a43c', w=13):
        self.line(d, INK, w + 6)
        self.line(d, dk(c, .25), w)
        self.line(d, c, w * .62)
        self.add('<path d="%s" fill="none" stroke="%s" stroke-width="%.1f" stroke-dasharray="2 9" stroke-linecap="round"/>' % (d, lt(c, .75), w * .25))

    def rivet(self, x, y, c='#d6a43c', r=7):
        self.circle(x + 1.5, y + 2.5, r + 1, '#000', w=0, op=.35)
        self.circle(x, y, r, self.rad([(0, lt(c, .85)), (.45, c), (1, dk(c, .55))]), INK, 2.5)
    def rivets(self, p, n, c='#d6a43c', r=6):
        for i in range(n): self.rivet(*bez(p, i / max(1, n - 1)), c, r)

    def gem(self, x, y, rx, ry, c, rim='#d6a43c', glow=False):
        if glow: self.ellipse(x, y, rx * 2.4, ry * 2.2, lt(c, .3), .65, 12)
        o = [(x, y-ry-9), (x+rx+8, y), (x, y+ry+9), (x-rx-8, y)]
        self.path(poly(o), self.metal(rim), INK, 4)
        p = [(x, y-ry), (x+rx*.72, y-ry*.55), (x+rx, y), (x+rx*.72, y+ry*.55), (x, y+ry), (x-rx*.72, y+ry*.55), (x-rx, y), (x-rx*.72, y-ry*.55)]
        self.path(poly(p), self.rad([(0, lt(c, .7)), (.4, c), (1, dk(c, .55))]), INK, 2.5)
        t = [(x, y-ry*.5), (x+rx*.48, y), (x, y+ry*.5), (x-rx*.48, y)]
        self.path(poly(t), 'none', lt(c, .55), 1.5, .8)
        for a, b in zip(t, p[0::2]): self.line(poly([a, b], False), lt(c, .45), 1.3, .7)
        self.ellipse(x-rx*.3, y-ry*.38, rx*.2, ry*.14, '#fff', .95)

    def filigree(self, x, y, s, c='#e6bd5c', flip=1, w=3.5):
        for col, ww, dy in ((INK, w + 3, 1.5), (c, w, 0)):
            d = ('M{x} {y}c{a} {b} {c2} {d} {e} {f}c{g} {h} {i} {j} {k} {l}'
                 ).format(x=x, y=y+dy, a=flip*s*.35, b=-s*.45, c2=flip*s*1.0, d=-s*.35, e=flip*s*.95, f=s*.1,
                          g=flip*-s*.02, h=s*.3, i=flip*-s*.38, j=s*.3, k=flip*-s*.36, l=s*.02)
            self.line(d, col, ww)
            self.line('M%s %sc%s %s %s %s %s %s' % (x+flip*s*.25, y-s*.22+dy, flip*-s*.05, -s*.4, flip*s*.35, -s*.55, flip*s*.55, -s*.45), col, ww*.8)

    def mail(self, d, c='#8d949f'):
        i = self.uid()
        self.defs.append('<pattern id="%s" width="19" height="15" patternUnits="userSpaceOnUse"><rect width="19" height="15" fill="%s"/>'
                         '<g fill="none" stroke-width="3"><path d="M1 3a8.500 8 0 0 0 17 0" stroke="%s"/><path d="M-8.500 10.500a8.500 8 0 0 0 17 0M10.500 10.500a8.500 8 0 0 0 17 0" stroke="%s"/>'
                         '<path d="M4 8a7 5 0 0 0 6 3" stroke="%s" stroke-width="1.800"/></g></pattern>' % (i, dk(c, .55), c, c, lt(c, .75)))
        self.path(d, 'url(#%s)' % i, INK, 0)
        self.begin_clip(d); self.softline(d, '#14100f', 34, .7, 10); self.end()
        self.path(d, 'none', INK, 5)

    def cloth(self, d, c, folds=(), w=5.5):
        self.path(d, self.lin([(0, lt(c, .12)), (.45, c), (1, dk(c, .45))]), INK, 0)
        self.begin_clip(d)
        self.softline(d, dk(c, .7), 30, .6, 10)
        for f in folds:
            self.softline(bezd(f), dk(c, .6), 17, .75, 5)
            self.add('<g transform="translate(13,0)">'); self.softline(bezd(f), lt(c, .4), 8, .6, 4); self.add('</g>')
        xs, ys = self.bbox(d)
        for _ in range(int((xs[1]-xs[0]) * (ys[1]-ys[0]) / 420)):
            x, y = self.r.uniform(*xs), self.r.uniform(*ys)
            self.line('M%.1f %.1fl4 4' % (x, y), self.r.choice([lt(c, .35), dk(c, .4)]), 1.2, .4)
        self.end()
        self.path(d, 'none', INK, w)

    def leather(self, d, c='#7a4a2a', stitch=True, w=5.5):
        self.cloth(d, c, (), w)
        xs, ys = self.bbox(d)
        self.speckle(d, (xs[0], ys[0], xs[1], ys[1]), int((xs[1]-xs[0])*(ys[1]-ys[0])/260), dk(c, .5), (1, 2.6), .35)
        if stitch:
            self.begin_clip(d)
            self.add('<path d="%s" fill="none" stroke="%s" stroke-width="25" opacity=".9"/>' % (d, dk(c, .3)))
            self.add('<path d="%s" fill="none" stroke="%s" stroke-width="19" stroke-dasharray="0" opacity="1"/>' % (d, c))
            self.add('<path d="%s" fill="none" stroke="%s" stroke-width="15" opacity=".55"/>' % (d, dk(c, .2)))
            self.add('<path d="%s" fill="none" stroke="%s" stroke-width="11" opacity="1"/>' % (d, c))
            self.add('<path d="%s" fill="none" stroke="%s" stroke-width="17" stroke-dasharray="3 0" opacity="0"/>' % (d, c))
            self.add('<path d="%s" fill="none" stroke="#ecd2a0" stroke-width="3" stroke-dasharray="9 8" opacity=".85" transform="translate(0,0)"/>' % self.inset(d, .9))
            self.end()
            self.path(d, 'none', INK, w)

    def inset(self, d, k):
        import re
        (x0, x1), (y0, y1) = self.bbox(d)
        mx, my = (x0+x1)/2, (y0+y1)/2
        it = iter(range(10**6))
        def f(m):
            v = float(m.group()); i = next(it)
            return '%.1f' % ((mx + (v-mx)*k) if i % 2 == 0 else (my + (v-my)*k))
        return re.sub(r'-?\d+\.?\d*', f, d)

    def fur(self, pts_path, cols, n, ang=None, L=(20, 42), spread=20, outline=True):
        """tufts scattered along a polyline; ang(x,y)->direction radians"""
        pts = pts_path
        segs = list(zip(pts[:-1], pts[1:]))
        for i in range(n):
            a, b = segs[int(i / n * len(segs))]
            t = self.r.random()
            x = a[0] + (b[0]-a[0])*t + self.r.uniform(-spread, spread)
            y = a[1] + (b[1]-a[1])*t + self.r.uniform(-spread*.6, spread*.6)
            th = (ang(x, y) if ang else math.pi/2) + self.r.uniform(-.35, .35)
            l = self.r.uniform(*L); ex, ey = math.cos(th), math.sin(th); w = self.r.uniform(5, 10)
            col = self.r.choice(cols)
            d = 'M%.1f %.1fQ%.1f %.1f %.1f %.1fQ%.1f %.1f %.1f %.1fZ' % (
                x-ey*w, y+ex*w, x+ex*l*.5-ey*w, y+ey*l*.5+ex*w, x+ex*l, y+ey*l, x+ex*l*.45+ey*w*.5, y+ey*l*.45-ex*w*.5, x+ey*w, y-ex*w)
            self.path(d, col, dk(col, .55) if outline else 'none', 1.6 if outline else 0)

    def feather(self, base, tip, width, c, shaft=None, bend=0):
        bx, by = base; tx, ty = tip
        dx, dy = tx-bx, ty-by; L = math.hypot(dx, dy) or 1; nx, ny = -dy/L, dx/L
        P = lambda t, s: (bx+dx*t+nx*(s*width+bend*math.sin(t*math.pi)), by+dy*t+ny*(s*width+bend*math.sin(t*math.pi)))
        d = smooth([P(0, 0), P(.2, .75), P(.55, 1), P(.86, .7), (*P(1, 0), ), P(.84, -.6), P(.5, -.95), P(.18, -.7)])
        self.path(d, self.lin([(0, dk(c, .45)), (.55, c), (1, lt(c, .18))], 0, 0, 1, 1), INK, 4)
        for k in range(2, 12):
            t = k/13
            for s in (.75, -.75):
                self.line(poly([P(t, 0), P(min(1, t+.11), s*(1-abs(t-.5)))], False), lt(c, .35) if s > 0 else dk(c, .45), 1.6, .65)
        self.line(smooth([P(0, 0), P(.5, 0), P(.93, 0)], False), shaft or lt(c, .5), 3, .9)

    # ---- hair ----
    def lock(self, L, R, c, n=26, w=5, hi=True, outline=True):
        """hair lock bounded by two cubic curves running root->tip"""
        d = bezd(L) + 'L%.1f %.1f' % R[3] + 'C%.1f %.1f %.1f %.1f %.1f %.1f' % (*R[2], *R[1], *R[0]) + 'Z'
        self.path(d, self.lin([(0, dk(c, .25)), (.3, c), (.75, c), (1, dk(c, .35))]), INK, 0)
        self.begin_clip(d)
        for i in range(n):
            t = (i + self.r.uniform(-.3, .3)) / (n-1)
            p = [(L[k][0]+(R[k][0]-L[k][0])*t + self.r.uniform(-5, 5), L[k][1]+(R[k][1]-L[k][1])*t + self.r.uniform(-5, 5)) for k in range(4)]
            col = self.r.choice([dk(c, .45), dk(c, .28), lt(c, .18), lt(c, .34), dk(c, .55)])
            self.line(bezd(p), col, self.r.uniform(1.4, 3.6), .8)
            if hi and self.r.random() < .6:
                a = self.r.uniform(.16, .34)
                self.line(bezd(split(p, a, a + self.r.uniform(.14, .28))), lt(c, .65), self.r.uniform(1.4, 3), .75)
        self.softline(bezd(R), dk(c, .7), 20, .5, 7)
        self.end()
        if outline: self.path(d, 'none', INK, w)

    # ---- output ----
    def svg(self, bg=True):
        self.space(None)
        glow = ('<filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="9"/>'
                '<feGaussianBlur stdDeviation="2.500" result="m"/><feFlood flood-color="#ffffff"/><feComposite in2="m" operator="in" result="g"/>'
                '<feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>')
        ring = ''
        if bg:
            ring = ('<circle cx="520" cy="520" r="508" fill="#6f1a1e"/><circle cx="520" cy="520" r="479" fill="#d8a848"/>'
                    '<circle cx="520" cy="520" r="473" fill="#ead6b0"/>'
                    '<ellipse cx="520" cy="450" rx="300" ry="355" fill="#f9edd2" filter="url(#%s)"/>' % self.blur(14))
        return ('<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="1040" viewBox="0 0 1040 1040"><defs>%s%s'
                '<clipPath id="disc"><circle cx="520" cy="520" r="473"/></clipPath></defs>%s'
                '<g clip-path="url(#disc)"><g filter="url(#glow)"><g transform="translate(520 250) scale(%s) translate(-520 -250)">%s</g></g></g></svg>') % (glow, ''.join(self.defs), ring, self.zoom, ''.join(self.els))


# =============================== FACE ===============================
DEFAULT = dict(
    skin='#f0c6a4', female=False, elf=0,
    cheek=158, jaw=140, chinw=54, chin=772, forehead=146,
    eye_dx=74, eye_w=45, eye_h=19, eye_tilt=6, lid=0.0, iris='#8a5a22', eye_y=476,
    brow='#3c2214', brow_t=17, brow_in=12, brow_out=-4, brow_arch=8, brow_y=436,
    nose='straight', nose_w=30, nose_y=592,
    mouth_w=62, lip=13, mouth_y=660, smile=0, lipc=None,
    freckles=0, blush=0.0, wrinkles=0, tusks=0, sclera='#f7f0e6', ears=True)


def head_pts(p):
    c, j, w, ch, f, ey = p['cheek'], p['jaw'], p['chinw'], p['chin'], p['forehead'], p['eye_y']
    H = ch - ey
    shapes = {
        'round':   [(.70*f, 268), (f+4, 335), (c+3, 450), (c+8, 560), (c-6, ey+.50*H), (j*.96, ey+.75*H), (w*1.05, ch-16)],
        'block':   [(.82*f, 260), (f+9, 318), (c, 440), (c+2, 560), (c+5, ey+.52*H), (j*1.04, ey+.82*H, 'c'), (w*1.0, ch-3, 'c')],
        'heart':   [(.70*f, 268), (f+7, 334), (c+5, 450), (c-2, 535), (j*.90, ey+.55*H), (j*.62, ey+.80*H), (w*.66, ch-10)],
        'diamond': [(.62*f, 268), (f-12, 335), (c+8, 470), (c+11, 545, 'c'), (j*.84, ey+.60*H), (j*.66, ey+.80*H), (w*.72, ch-6, 'c')]}
    if p.get('shape'):
        right = [(CX+q[0], *q[1:]) for q in shapes[p['shape']]]
        return [(CX, 250)] + right + [(CX, ch+4)] + [(2*CX-q[0], *q[1:]) for q in reversed(right)]
    if p['female']:     # full cheekbones tapering to a soft, narrow chin
        right = [(CX+f*.66, 272), (CX+f, 340), (CX+c, 455), (CX+c-3, 540), (CX+j*1.07, ey+.53*H), (CX+j*.76, ey+.76*H), (CX+w*.78, ch-12)]
        bottom = (CX, ch+2)
    else:               # straight sides, defined jaw corner, broad chin
        right = [(CX+f*.68, 270), (CX+f+1, 332), (CX+c-2, 440), (CX+c+1, 535), (CX+c-5, ey+.48*H), (CX+j*.89, ey+.76*H, 'c'), (CX+w*.72, ch-5, 'c')]
        bottom = (CX, ch+6)
    left = [(2*CX-q[0], *q[1:]) for q in reversed(right)]
    return [(CX, 250)] + right + [bottom] + left

def head_d(p): return smooth(head_pts(p))


def neck(a, p, width=None):
    a.female = p['female']; prev = a.cur; a.space(None)
    s = p['skin']; w = (width or (p['jaw']*.58 if p['female'] else p['jaw']*.74)) * 1.24
    d = smooth([(CX-w, 640, 'c'), (CX-w+4, 760), (CX-w-14, 850), (CX-w-50, 940, 'c'), (CX+w+50, 940, 'c'), (CX+w+14, 850), (CX+w-4, 760), (CX+w, 640, 'c')])
    a.path(d, a.lin([(0, dk(s, .34)), (.55, dk(s, .12)), (1, s)]), INK, 0)
    a.begin_clip(d)
    a.add('<g transform="%s">' % a.matrix('head')); a.soft(head_d({**p, 'chin': p['chin']+28}), dk(s, .5), .7, 12); a.add('</g>')
    a.softline('M%s 720L%s 940' % (CX-w, CX-w-36), dk(s, .55), 26, .55)
    a.softline('M%s 720L%s 940' % (CX+w, CX+w+36), dk(s, .55), 26, .55)
    if not p['female']:
        for sx in (-1, 1):
            a.softline('M%s 735Q%s 820 %s 900' % (CX+sx*w*.72, CX+sx*w*.4, CX+sx*12), dk(s, .4), 7, .5, 3)
    a.end()
    a.path(d, 'none', INK, 5.5)
    a.space(prev)


def ears(a, p):
    s = p['skin']; x = p['cheek'] - 4; e = p['elf']
    for sx in (-1, 1):
        X = lambda v: CX + sx*v
        if e:
            d = smooth([(X(x), 462), (X(x+40), 450), (X(x+75+e*.4), 428-e*.35), (X(x+100+e), 388-e*.55, 'c'), (X(x+78+e*.45), 478), (X(x+44), 540), (X(x+8), 572), (X(x-6), 550)])
            inner = smooth([(X(x+18), 482), (X(x+55+e*.3), 454-e*.2), (X(x+82+e*.7), 416-e*.4), (X(x+55+e*.3), 490), (X(x+24), 535)])
        else:
            d = smooth([(X(x-6), 470), (X(x+22), 448), (X(x+42), 466), (X(x+40), 516), (X(x+22), 570), (X(x-2), 578), (X(x-12), 540)])
            inner = smooth([(X(x+10), 478), (X(x+27), 484), (X(x+25), 522), (X(x+8), 552)])
        a.path(d, a.lin([(0, s), (1, dk(s, .18))]), INK, 5.5)
        a.path(inner, mix(s, '#b2453a', .28), dk(s, .5), 3)
        a.line('M%s %sq%s %s %s %s' % (X(x+12), 500, sx*16, 10, -sx*2, 30), dk(s, .55), 3)


def face_base(a, p):
    s = p['skin']; d = head_d(p); c, j, ch = p['cheek'], p['jaw'], p['chin']
    a.path(d, a.rad([(0, lt(s, .2)), (.45, s), (.82, mix(s, '#8a3c28', .16)), (1, dk(s, .28))], .5, .4, .66), INK, 0)
    a.begin_clip(d)
    a.softline(d, mix(s, '#6a2418', .55), 44, .5, 13)
    for sx in (-1, 1):
        X = lambda v: CX + sx*v
        # cheek planes
        if not p['female']:
            a.soft(poly([(X(c-6), 520), (X(c-44), 548), (X(c-70), 612), (X(c-48), 622), (X(c-30), 682), (X(j-4), 668), (X(c+8), 560)]), mix(s, '#70281c', .5), .34, 4)
        else:
            a.soft(smooth([(X(c-4), 540), (X(c-42), 600), (X(j-20), 672), (X(j+10), 650)]), mix(s, '#a04030', .4), .25, 10)
        a.ellipse(X(p['eye_dx']), p['eye_y']-2, p['eye_w']+10, p['eye_h']+17, mix(s, '#7a2c20', .45), .22, 9)
        a.ellipse(X(p['eye_dx']+22), 558, 34, 18, lt(s, .42), .4, 9)
        if p['blush']:
            a.ellipse(X(p['eye_dx']+30), 578, 44, 27, '#e8605c', p['blush'], 12)
    a.ellipse(CX-8, 352, 66, 36, lt(s, .5), .45, 14)
    a.ellipse(CX, ch-32, 36, 17, lt(s, .4), .45, 8)
    a.softline('M%s %sQ%s %s %s %s' % (CX-j+26, ch-60, CX, ch+38, CX+j-26, ch-60), dk(s, .3), 18, .4, 8)
    if p['freckles']:
        for sx in (-1, 1):
            for _ in range(p['freckles']):
                x = a.r.gauss(CX+sx*68, 36); y = a.r.gauss(552, 24)
                a.circle(x, y, a.r.uniform(1.4, 3), dk(s, .38), w=0, op=.6)
    a.speckle(d, (CX-c, 270, CX+c, ch), 260, dk(s, .3), (.8, 1.7), .28)
    a.end()
    a.path(d, 'none', INK, 6)


def eyes(a, p, glow=None):
    s = p['skin']; ew, eh, tl = p['eye_w'], p['eye_h'], p['eye_tilt']; ey = p['eye_y']; fem = p['female']
    for sx in (-1, 1):
        cx = CX + sx*p['eye_dx']
        X = lambda v: cx + sx*v
        top = [(X(-ew), ey+5), (X(-ew*.55), ey-eh*1.15+p['lid']*eh), (X(ew*.38), ey-eh*1.3+p['lid']*eh), (X(ew), ey-tl)]
        bot = [(X(ew), ey-tl), (X(ew*.55), ey+eh*.95), (X(-ew*.45), ey+eh*1.05), (X(-ew), ey+5)]
        d = bezd(top) + 'C%.1f %.1f %.1f %.1f %.1f %.1fZ' % (*bot[1], *bot[2], *bot[3])
        a.path(d, p['sclera'], INK, 0)
        a.begin_clip(d)
        a.softline(bezd(top), mix(p['sclera'], '#5a2c28', .6), 17, .7, 4)
        r = eh*1.02; ic = p['iris']; ix = cx - sx*1
        a.circle(ix, ey-1, r, a.rad([(0, lt(ic, .5)), (.55, ic), (1, dk(ic, .55))], .5, .68, .7), dk(ic, .72), 3.5)
        for k in range(26):
            th = k/26*2*math.pi + a.r.uniform(-.08, .08)
            a.line('M%.1f %.1fL%.1f %.1f' % (ix+math.cos(th)*r*.42, ey-1+math.sin(th)*r*.42, ix+math.cos(th)*r*.86, ey-1+math.sin(th)*r*.86),
                   lt(ic, .6) if k % 2 else dk(ic, .45), 1.4, .8)
        if p.get('slit'): a.ellipse(ix, ey-1, r*.16, r*.9, '#120806')
        else: a.circle(ix, ey-1, r*.43, '#120806', w=0)
        a.ellipse(ix, ey-r*.78, r*1.1, r*.45, '#1c0c08', .45, 3)
        a.circle(ix-r*.34, ey-r*.4, r*.23, '#ffffff', w=0)
        a.circle(ix+r*.36, ey+r*.34, r*.11, '#ffffff', w=0, op=.85)
        a.end()
        if glow:
            a.ellipse(cx, ey, ew*.8, eh*1.1, glow, .5, 9)
        a.path(d, 'none', dk(s, .6), 2)
        # lids
        lw = 9 if fem else 7.5
        a.line(bezd(top), '#1d0d09', lw)
        a.path(bezd(top) + 'C%.1f %.1f %.1f %.1f %.1f %.1f' % (X(ew*.45), ey-eh*1.62+p['lid']*eh, X(-ew*.45), ey-eh*1.42+p['lid']*eh, X(-ew), ey+5), '#1d0d09', 'none', 0, .82)
        if fem:
            a.path('M%.1f %.1fQ%.1f %.1f %.1f %.1fQ%.1f %.1f %.1f %.1fZ' % (X(ew*.55), ey-eh*.95, X(ew+8), ey-tl-3, X(ew+19), ey-tl-13, X(ew+11), ey-tl+3, X(ew*.82), ey-tl+4), '#1d0d09', w=0)
            for k, t in enumerate((.6, .72, .84)):
                q = bez(top, t)
                a.line('M%.1f %.1fq%.1f %.1f %.1f %.1f' % (q[0], q[1], sx*4, -7, sx*(10+k*2), -12+k*2), '#1d0d09', 3)
        a.line(bezd(split(bot, .02, .72)), dk(s, .55), 2.6, .85)
        a.line('M%.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1f' % (X(-ew*.8), ey-eh*1.25, X(-ew*.3), ey-eh*2.0, X(ew*.5), ey-eh*2.05, X(ew*.98), ey-eh*1.0-tl), dk(s, .42), 3, .85)
        a.line('M%.1f %.1fQ%.1f %.1f %.1f %.1f' % (X(-ew*.55), ey+eh*1.6, X(0), ey+eh*2.0, X(ew*.6), ey+eh*1.45), dk(s, .3), 2.4, .55)
        if p['wrinkles'] > 1:
            for k in (-1, 0, 1):
                a.line('M%.1f %.1fl%.1f %.1f' % (X(ew+9), ey+k*9, sx*19, k*8), dk(s, .45), 2.4, .8)


def brows(a, p):
    c = p['brow']; t = p['brow_t']; y = p['brow_y']
    for sx in (-1, 1):
        X = lambda v: CX + sx*v
        inner, outer = p['eye_dx']-48, p['eye_dx']+56
        top = [(X(inner), y+p['brow_in']-t*.7), (X(inner+28), y-p['brow_arch']-t*.5+p['brow_in']*.4), (X(outer-34), y-p['brow_arch']-t*.65), (X(outer), y+p['brow_out'])]
        bot = [(X(inner+3), y+p['brow_in']+t*.4), (X(inner+32), y-p['brow_arch']+t*.55+p['brow_in']*.4), (X(outer-34), y-p['brow_arch']+t*.3), (X(outer), y+p['brow_out'])]
        d = bezd(top) + 'C%.1f %.1f %.1f %.1f %.1f %.1f' % (*bot[2], *bot[1], *bot[0]) + 'Z'
        a.path(d, c, dk(c, .5), 2)
        for i in range(34):
            u = i/34
            q0 = bez(bot, u); q1 = bez(top, min(1, u+.14))
            a.line('M%.1f %.1fQ%.1f %.1f %.1f %.1f' % (q0[0], q0[1], (q0[0]+q1[0])/2-sx*3, (q0[1]+q1[1])/2-3, q1[0], q1[1]-a.r.uniform(-1, 4)),
                   a.r.choice([dk(c, .5), lt(c, .3), c]), a.r.uniform(1.2, 2.4), .9)


def nose(a, p):
    s = p['skin']; w = p['nose_w']; y = p['nose_y']; k = p['nose']; l = dk(s, .66)
    top = p['eye_y'] - 14
    hump = {'aquiline': 15, 'hooked': 20, 'broken': 0, 'button': -5, 'broad': 2, 'straight': 0, 'long': 3, 'fine': -2}[k]
    a.soft(smooth([(CX+8, top+10), (CX+22+hump*.6, 530), (CX+w+6, y-4), (CX+8, y+4), (CX+12, 540)]), mix(s, '#70281c', .55), .42, 4)
    a.softline('M%s %sL%s %s' % (CX-7, top+18, CX-6, y-24), lt(s, .6), 9, .7, 4)
    a.ellipse(CX-4, y-17, 11, 9, lt(s, .65), .8, 3)
    for sx in (-1, 1):
        X = lambda v: CX + sx*v
        h = hump if k != 'broken' else (9 if sx < 0 else -7)
        if k == 'broken':
            bridge = 'M%s %sC%s %s %s %s %s %s' % (X(17), top+6, X(13+h), 505, X(10-h), 540, X(17), y-30)
        else:
            bridge = 'M%s %sC%s %s %s %s %s %s' % (X(18), top, X(12), 515, X(10+h), 535, X(15 + (4 if k == 'broad' else 0)), y-28)
        if k == 'button':
            bridge = 'M%s %sC%s %s %s %s %s %s' % (X(15), 525, X(12), 545, X(11), 552, X(14), y-28)
        if not p['female'] and (sx > 0 or k in ('aquiline', 'hooked', 'broken', 'straight', 'long')):
            a.line(bridge, l, 3.6 if sx > 0 else 2.6, 1 if sx > 0 else .7)
        a.path('M%s %sC%s %s %s %s %s %sC%s %s %s %s %s %s' % (X(w-8), y-22, X(w+9), y-20, X(w+8), y+2, X(w-7), y+2,
               X(w-13), y+3, X(w-16), y-2, X(w-17), y-3), 'none', l, 4)
        a.ellipse(X(w*.46), y-1, w*.23, 4.3, dk(s, .72), .95)
    dip = 14 if k == 'hooked' else 7
    a.line('M%s %sQ%s %s %s %s' % (CX-w*.28, y+2, CX, y+dip+5, CX+w*.28, y+2), l, 4)
    a.softline('M%s %sQ%s %s %s %s' % (CX-w, y+10, CX, y+22, CX+w, y+10), dk(s, .4), 9, .45, 4)


def open_mouth(a, p, kind):
    s = p['skin']; w = p['mouth_w']*1.05; y = p['mouth_y']; sm = p['smile']
    lc = p['lipc'] or mix(s, '#5a1018', .45)
    h = {'grin': 36, 'roar': 70, 'snarl': 44}[kind]; top = y - (16 if kind != 'grin' else 8)
    lift = 0 if kind == 'roar' else sm
    d = smooth([(CX-w, y-lift, 'c'), (CX-w*.55, top-(8 if kind == 'snarl' else 0)), (CX-16, top+4), (CX, top+7), (CX+16, top+4), (CX+w*.55, top-(8 if kind == 'snarl' else 0)), (CX+w, y-lift, 'c'), (CX+w*.56, y+h*.82), (CX, y+h), (CX-w*.56, y+h*.82)])
    a.path(d, lc, INK, 17); a.path(d, lc, lc, 9)
    a.path(d, '#3b0a10', INK, 3)
    a.begin_clip(d)
    if kind != 'grin': a.ellipse(CX, y+h-4, w*.56, h*.36, '#a83a44')
    a.path('M%s %sH%sV%sQ%s %s %s %sZ' % (CX-w, top-14, CX+w, top+15, CX, top+31, CX-w, top+15), '#f4ead2', INK, 3)
    a.path('M%s %sQ%s %s %s %sV%sH%sZ' % (CX-w*.72, y+h-13, CX, y+h-22, CX+w*.72, y+h-13, y+h+20, CX-w*.72), '#e8dcc0', INK, 3)
    for i in range(-4, 5):
        a.line('M%.1f %sv18' % (CX+i*w*.19, top+6), '#9a8a6a', 2.4)
    a.end()
    for sx in (-1, 1):
        x = CX + sx*w*.5
        a.path('M%s %sQ%s %s %s %sQ%s %s %s %sZ' % (x-13, top+7, x-5, top+30, x+sx*3, top+44, x+9, top+27, x+14, top+9), '#fffaec', INK, 3.5)
        x = CX + sx*w*.34
        a.path('M%s %sL%s %sL%s %sZ' % (x-9, y+h-9, x+sx*2, y+h-36, x+10, y+h-9), '#f4ead2', INK, 3)
    a.softline('M%s %sQ%s %s %s %s' % (CX-w*.55, y+h+20, CX, y+h+30, CX+w*.55, y+h+20), dk(s, .42), 10, .5, 4)


def mouth(a, p):
    s = p['skin']; w = p['mouth_w']; y = p['mouth_y']; t = p['lip']; sm = p['smile']
    if p.get('mouth'): return open_mouth(a, p, p['mouth'])
    lc = p['lipc'] or mix(s, '#a8323a', .5 if p['female'] else .3)
    up = smooth([(CX-w, y-sm, 'c'), (CX-w*.45, y-t*.8), (CX-13, y-t), (CX, y-t*.6), (CX+13, y-t), (CX+w*.45, y-t*.8), (CX+w, y-sm, 'c'), (CX+w*.4, y+1), (CX, y+4), (CX-w*.4, y+1)])
    low = smooth([(CX-w*.88, y-sm*.7, 'c'), (CX-w*.35, y+2), (CX, y+4), (CX+w*.35, y+2), (CX+w*.88, y-sm*.7, 'c'), (CX+w*.5, y+t*1.15), (CX, y+t*1.55), (CX-w*.5, y+t*1.15)])
    a.path(low, a.lin([(0, dk(lc, .12)), (.55, lc), (1, mix(lc, s, .45))]), dk(lc, .35), 2)
    a.path(up, a.lin([(0, lc), (1, dk(lc, .28))]), dk(lc, .45), 2.5)
    a.line('M%s %sC%s %s %s %s %s %sS%s %s %s %s' % (CX-w-9, y-sm+3, CX-w*.6, y-sm*.5-2, CX-w*.25, y+6, CX, y+3, CX+w*.6, y-sm*.5-2, CX+w+9, y-sm+3), '#3d130f', 4.6)
    a.ellipse(CX-w*.2, y+t*.8, w*.2, t*.22, '#fff', .5, 1)
    a.ellipse(CX+w*.22, y+t*.7, w*.07, t*.14, '#fff', .55)
    a.softline('M%s %sQ%s %s %s %s' % (CX-w*.55, y+t*1.9, CX, y+t*2.4, CX+w*.55, y+t*1.9), dk(s, .42), 10, .5, 4)
    a.line('M%s %sQ%s %s %s %s' % (CX-16, y+t+30, CX, y+t+25, CX+16, y+t+30), dk(s, .45), 2.6, .7)
    a.softline('M%s %sL%s %s' % (CX, p['nose_y']+16, CX, y-t-8), lt(s, .5), 8, .6, 3)
    for sx in (-1, 1):
        a.line('M%s %sL%s %s' % (CX+sx*9, p['nose_y']+17, CX+sx*13, y-t-7), dk(s, .3), 2, .45)
    if p['tusks']:
        for sx in (-1, 1):
            x = CX + sx*w*.62; h = p['tusks']
            d = 'M%s %sQ%s %s %s %sQ%s %s %s %sZ' % (x-sx*12, y+7, x-sx*4, y-h*.45, x+sx*7, y-h, x+sx*17, y-h*.35, x+sx*10, y+8)
            a.path(d, a.lin([(0, '#fffaf0'), (1, '#c9b184')]), INK, 4)
            a.line('M%s %sQ%s %s %s %s' % (x-sx*2, y+2, x+sx*2, y-h*.4, x+sx*7, y-h*.75), '#a89064', 2, .8)


def face(a, p, glow=None):
    a.female = p['female']; a.space('head')
    if p['ears']: ears(a, p)
    face_base(a, p)
    if p['wrinkles']:
        s = p['skin']
        for k, y in enumerate((338, 366)[:p['wrinkles']]):
            a.line('M%s %sQ%s %s %s %s' % (CX-84+k*14, y+6, CX-20, y-7, CX+80-k*10, y+4), dk(s, .34), 2.8, .75)
        for sx in (-1, 1):
            a.line('M%s %sQ%s %s %s %s' % (CX+sx*(p['nose_w']+14), p['nose_y']-6, CX+sx*(p['mouth_w']+22), 628, CX+sx*(p['mouth_w']+14), 674), dk(s, .38), 3, .75)
            a.line('M%s %sl%s %s' % (CX+sx*9, p['brow_y']+6, sx*3, -23), dk(s, .45), 2.6, .7)
    nose(a, p); mouth(a, p); eyes(a, p, glow); brows(a, p)


def scar(a, p0, p1, p):
    s = p['skin']; c = mix(s, '#c0392b', .45)
    d = 'M%s %sQ%s %s %s %s' % (*p0, (p0[0]+p1[0])/2+9, (p0[1]+p1[1])/2-7, *p1)
    a.line(d, dk(c, .35), 9, .85); a.line(d, lt(s, .45), 4.5)
    dx, dy = p1[0]-p0[0], p1[1]-p0[1]; L = math.hypot(dx, dy); nx, ny = -dy/L*10, dx/L*10
    for t in (.25, .5, .75):
        x, y = p0[0]+dx*t+4, p0[1]+dy*t-3
        a.line('M%.1f %.1fL%.1f %.1f' % (x+nx, y+ny, x-nx, y-ny), dk(c, .3), 2.6, .8)


def stubble(a, p, col, n=520, moustache=True):
    d = head_d(p); c, ch = p['cheek'], p['chin']; y = p['mouth_y']
    zone = smooth([(CX-c-6, 545), (CX-p['mouth_w']-26, 636), (CX-40, 616 if moustache else 690), (CX, 624 if moustache else 696), (CX+40, 616 if moustache else 690), (CX+p['mouth_w']+26, 636), (CX+c+6, 545), (CX+c+6, ch+20), (CX-c-6, ch+20)])
    a.begin_clip(d); a.begin_clip(zone)
    a.soft(zone, col, .2, 9)
    for _ in range(n*2):
        x = a.r.uniform(CX-c, CX+c); yy = a.r.uniform(548, ch)
        if ((x-CX)/(p['mouth_w']*.95))**2 + ((yy-y-4)/(p['lip']*1.8))**2 < 1: continue
        a.line('M%.1f %.1fl%.1f %.1f' % (x, yy, a.r.uniform(-1.5, 1.5), a.r.uniform(2, 4.5)), col, 1.7, .55)
    a.end(); a.end()


def beard(a, p, col, length=70, mustache=True):
    j, ch, y = p['jaw'], p['chin'], p['mouth_y']
    for sx in (-1, 1):
        X = lambda v: CX + sx*v
        a.lock([(X(p['cheek']+2), 520), (X(j+22), 660), (X(j*.75), ch+length*.55), (X(2), ch+length)],
               [(X(p['cheek']-24), 535), (X(j-24), 660), (X(70), y+44), (X(2), y+38)], col, n=34, w=4.5)
    if mustache:
        for sx in (-1, 1):
            X = lambda v: CX + sx*v
            a.lock([(X(0), y-33), (X(34), y-44), (X(62), y-20), (X(p['mouth_w']+34), y+34)],
                   [(X(0), y-12), (X(24), y-13), (X(44), y-4), (X(p['mouth_w']+22), y+40)], col, n=15, w=3.5)
