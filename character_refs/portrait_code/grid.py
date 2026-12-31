"""Read coordinates off a picture.
    python grid.py out/Huntvar_Marauder.png                    whole picture with a 100 px grid
    python grid.py out/Huntvar_Marauder.png 200 100 520 420    zoom into x1 y1 x2 y2, grid every 20 px
"""
import sys
from PIL import Image, ImageDraw

src = Image.open(sys.argv[1]).convert('RGBA')
box = tuple(map(int, sys.argv[2:6])) if len(sys.argv) >= 6 else (0, 0) + src.size
step = 100 if box[2]-box[0] > 600 else 20
k = 1200 / max(box[2]-box[0], box[3]-box[1])
im = src.crop(box).resize((round((box[2]-box[0])*k), round((box[3]-box[1])*k)), Image.LANCZOS)
d = ImageDraw.Draw(im)
for x in range((box[0]//step+1)*step, box[2], step):
    d.line((int((x-box[0])*k), 0, int((x-box[0])*k), im.height), fill=(0, 200, 255, 160)); d.text((int((x-box[0])*k)+2, 2), str(x), fill=(255, 0, 0, 255))
for y in range((box[1]//step+1)*step, box[3], step):
    d.line((0, int((y-box[1])*k), im.width, int((y-box[1])*k)), fill=(0, 200, 255, 160)); d.text((2, int((y-box[1])*k)+2), str(y), fill=(255, 0, 0, 255))
im.save('grid.png'); print('wrote grid.png')
