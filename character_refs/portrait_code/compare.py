"""What changed?   python compare.py marauder
Compares out/ with finished/, prints the changed area and writes out/compare_<name>.png
(left: finished, middle: yours, right: changed pixels in red)."""
import os, sys
import numpy as np
from PIL import Image
from build import JOBS, J

name = sys.argv[1]
f = JOBS[name][2]
a = Image.open(J('finished', f)).convert('RGBA'); b = Image.open(J('out', f)).convert('RGBA')
d = np.abs(np.array(a, int) - np.array(b, int)).max(-1) > 8
if not d.any():
    print('IDENTICAL to the finished picture'); 
else:
    ys, xs = np.nonzero(d)
    print('changed pixels: %d   box: x %d-%d, y %d-%d' % (d.sum(), xs.min(), xs.max(), ys.min(), ys.max()))
m = np.array(b).copy(); m[d] = (255, 0, 0, 255)
sheet = Image.new('RGBA', (3072, 1024), (40, 40, 40, 255))
for i, im in enumerate((a, b, Image.fromarray(m))): sheet.alpha_composite(im, (i*1024, 0))
sheet.save(J('out', 'compare_%s.png' % name))
print('wrote out/compare_%s.png' % name)
