"""Safe hair editing. Nothing here changes a picture unless HAIR_WARP / HAIR_COLOR are set.

HAIR_WARP = [(x, y, radius, dx, dy), ...]   finished-image pixels
    Grabs the hair around (x, y) and drags it by (dx, dy), like a soft brush.
    Full strength at (x, y), about a third at `radius`, nothing beyond 2 x radius.
    Outline, strands, shading and highlights all move together, so nothing comes apart.
"""
import colorsys, json, math, re
import numpy as np

SHAPES = []                                    # filled while painting, read by label.py

def shift(x, y, warps):
    """how far the point (x, y) moves"""
    dx = dy = 0.0
    for cx, cy, rad, mx, my in warps:
        w = math.exp(-((x-cx)**2 + (y-cy)**2) / rad**2)
        dx += mx*w; dy += my*w
    return dx, dy

def check(warps):
    for cx, cy, rad, mx, my in warps:
        if math.hypot(mx, my) > .6*rad:
            print('WARNING: warp at (%s, %s) moves %.0f px with radius %s. Keep the move under 0.6 x radius '
                  'or the hair will fold over itself.' % (cx, cy, math.hypot(mx, my), rad))

# ---------------------------------------------------------------- vector (SVG) hair
_NUM = re.compile(r'-?\d+(?:\.\d+)?')

def _warp_d(d, to_png, warps):
    sx, ox, sy, oy = to_png
    out = []
    for cmd, args in re.findall(r'([A-Za-z])([^A-Za-z]*)', d):
        if cmd not in 'MLCQZ':
            return d                           # unknown command: leave the path alone
        n = [float(v) for v in _NUM.findall(args)]
        pairs = []
        for x, y in zip(n[0::2], n[1::2]):
            dx, dy = shift(x*sx + ox, y*sy + oy, warps)
            pairs.append('%.1f %.1f' % (x + dx/sx, y + dy/sy))
        out.append(cmd + ' '.join(pairs))
    return ''.join(out)

def _warp_el(s, to_png, warps):
    s = re.sub(r'\bd="([^"]*)"', lambda m: 'd="%s"' % _warp_d(m.group(1), to_png, warps), s)
    def ell(m):
        sx, ox, sy, oy = to_png
        x, y = float(m.group(1)), float(m.group(2))
        dx, dy = shift(x*sx + ox, y*sy + oy, warps)
        return '<ellipse cx="%.1f" cy="%.1f"' % (x + dx/sx, y + dy/sy)
    return re.sub(r'<ellipse cx="([^"]*)" cy="([^"]*)"', ell, s)

def _ramp(target):
    t = tuple(int(target.lstrip('#')[i:i+2], 16)/255 for i in (0, 2, 4))
    h, l, s = colorsys.rgb_to_hls(*t)
    def f(m):
        c = tuple(int(m.group(1)[i:i+2], 16)/255 for i in (0, 2, 4))
        _, cl, cs = colorsys.rgb_to_hls(*c)
        # keep each colour's own lightness (so shading survives), lifted or lowered toward the target
        nl = cl*(l/.35) if cl <= .35 else l + (cl-.35)/.65*(1-l)
        nl = max(0, min(1, .5*nl + .5*cl))
        rgb = colorsys.hls_to_rgb(h, nl, s)
        return '#%02x%02x%02x' % tuple(int(round(v*255)) for v in rgb)
    return lambda text: re.sub(r'#([0-9a-fA-F]{6})\b', f, text)

def recolor(els, defs, target, start_el=0, start_def=0):
    f = _ramp(target)
    for i in range(start_el, len(els)): els[i] = f(els[i])
    for i in range(start_def, len(defs)): defs[i] = f(defs[i])

def wrap(fn, to_png, warps, color):
    """run a hair painting function, then warp / recolour only what it drew"""
    check(warps)
    def run(a, *args):
        e0, d0 = len(a.els), len(a.defs)
        fn(a, *args)
        if warps:
            for i in range(e0, len(a.els)): a.els[i] = _warp_el(a.els[i], to_png, warps)
            for i in range(d0, len(a.defs)): a.defs[i] = _warp_el(a.defs[i], to_png, warps)
        if color: recolor(a.els, a.defs, color, e0, d0)
    return run

# ---------------------------------------------------------------- raster hair layer
def warp_layer(rgba, warps):
    """the same soft drag applied to an already painted RGBA hair layer"""
    if not warps: return rgba
    from scipy import ndimage
    check(warps)
    yy, xx = np.mgrid[0:rgba.shape[0], 0:rgba.shape[1]].astype(float)
    sx, sy = xx.copy(), yy.copy()
    for _ in range(4):                         # find which source pixel lands on each output pixel
        dx = np.zeros_like(xx); dy = np.zeros_like(yy)
        for cx, cy, rad, mx, my in warps:
            w = np.exp(-((sx-cx)**2 + (sy-cy)**2) / rad**2)
            dx += mx*w; dy += my*w
        sx, sy = xx - dx, yy - dy
    pre = rgba.copy(); pre[..., :3] *= pre[..., 3:]/255       # premultiply so edges stay clean
    out = np.dstack([ndimage.map_coordinates(pre[..., c], [sy, sx], order=1, mode='nearest') for c in range(4)])
    out[..., :3] /= np.maximum(out[..., 3:], 1e-6)/255
    return out.clip(0, 255)

# ---------------------------------------------------------------- shape records for label.py
def record_poly(name, pts, warps):
    moved = []
    for x, y in pts:
        dx, dy = shift(x, y, warps); moved.append((round(x+dx, 1), round(y+dy, 1)))
    SHAPES.append((name, moved))

def record(s, scope, to_png, warps):
    """name a clump by the list it sits in, e.g. FRINGE[3]"""
    name = 'mirrored or unlisted #%d' % len(SHAPES)
    for key, val in scope.items():
        if key.isupper() and isinstance(val, list):
            for i, item in enumerate(val):
                if item == s or (isinstance(item, tuple) and item and item[0] == s):
                    name = '%s[%d]' % (key, i)
    if name.startswith('mirrored') and callable(scope.get('mx')):
        for key, val in scope.items():
            if key.isupper() and isinstance(val, list):
                for i, item in enumerate(val):
                    base = item[0] if isinstance(item, tuple) else item
                    if isinstance(base, str) and base.count(',') == 7 and scope['mx'](base) == s:
                        name = '%s[%d] mirrored' % (key, i)
    p = [tuple(map(float, q.split(','))) for q in s.split()]
    from engine import bez
    L, R = p[0:4], [p[6], p[5], p[4], p[3]]
    sx, ox, sy, oy = to_png
    ring = [bez(L, t/12) for t in range(13)] + [bez(R, t/12) for t in range(12, -1, -1)]
    record_poly(name, [(x*sx+ox, y*sy+oy) for x, y in ring], warps)

def save_shapes(path='shapes.json'):
    with open(path, 'w') as f: json.dump(SHAPES, f)
