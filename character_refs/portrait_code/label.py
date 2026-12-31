"""Which list entry draws which piece of hair?
    python build.py marauder && python label.py marauder
    python label.py dark FRINGE SWEEP        only those lists
Writes out/labels_<name>.png.  (For texas the picture is step 1, whose coordinates the step 1 settings use.)"""
import colorsys, json, sys
from PIL import Image, ImageDraw, ImageFont
from build import JOBS, J

name, only = sys.argv[1], sys.argv[2:]
pic = 'cellinia_texas_step1.png' if name == 'texas' else JOBS[name][2]
im = Image.open(J('out', pic)).convert('RGBA').resize((2048, 2048), Image.LANCZOS)
shapes = json.load(open(J('work', name, 'shapes.json')))
d = ImageDraw.Draw(im)
font = ImageFont.load_default(20)
groups = []
for label, pts in shapes:
    g = label.split('[')[0].split(' ')[0]
    if only and g not in only: continue
    if g not in groups: groups.append(g)
    col = tuple(int(v*255) for v in colorsys.hsv_to_rgb((groups.index(g)*.23 + .0) % 1, 1, 1))
    pts2 = [(x*2, y*2) for x, y in pts]
    d.line(pts2 + pts2[:1], fill=col, width=2)
    tx, ty = pts2[len(pts2)//2 - 1]                 # near the tip
    tx = min(tx, 2048-d.textlength(label, font=font)-4)
    d.rectangle((tx-2, ty, tx+d.textlength(label, font=font)+3, ty+23), fill=(0, 0, 0, 220)); d.text((tx, ty), label, fill=col, font=font)
im.save(J('out', 'labels_%s.png' % name)); print('wrote out/labels_%s.png  (%d shapes)' % (name, len(shapes)))
