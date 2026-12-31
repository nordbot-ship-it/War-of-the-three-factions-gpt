# Instructions for an AI agent editing these portraits

Read this whole file before touching any code.

## 0. The one thing that goes wrong

`my_character.py` in the art kit draws **the original template character only**. None of the finished pictures come from it alone. Each picture has **its own script and its own input images**, all in this package. Two of them (Texas, Marauder) are edits painted on top of the artist's own PNG.

Do not copy drawing code into `my_character.py`. Edit the script of the picture you were asked about.

## 1. Setup and the only workflow

```
pip install -r requirements.txt
playwright install chromium        # once
python build.py all
python compare.py marauder         # must print IDENTICAL before you change anything
```

(These were verified identical on the machine that made them. A different Chromium version can shift anti-aliased edges very slightly. If `compare.py` reports a difference before you edit, look at `out/compare_<name>.png`, and if it is only faint edge pixels, copy `out/*.png` over `finished/` to make your own baseline.)

Then, for every change:

1. Edit **one thing**.
2. `python build.py <name>`
3. `python compare.py <name>` and **open** `out/compare_<name>.png`. Red pixels must be only where you meant to change something.
4. **Open the picture itself** and zoom in: `python grid.py out/<file>.png x1 y1 x2 y2` writes `grid.png`.
5. If it looks worse, undo and try a smaller step. Never stack a second change on a bad one.

| name | picture | scripts in `images/<name>/` | made from |
|---|---|---|---|
| `dark` | my_character_dark.png | `make.py` | drawn entirely by code |
| `ascended` | my_character_ascended.png | `make.py` | drawn entirely by code |
| `wolf` | white_wolf_centered.png | `make.py` | artist's wolf PNG + artist's lower-body crop |
| `texas` | cellinia_texas.png | `step1_hair.py`, `mask.py`, `male.py`, then `step2_outfit.py` | artist's PNG |
| `marauder` | Huntvar_Marauder.png | `make.py` | artist's PNG |

Folders: `kit/` engine and helpers, `refs/` the reference images the shapes were traced from (look at them), `finished/` the approved pictures, `out/` your builds, `work/` scratch copies (never edit these, they are overwritten).

## 2. Hair

### 2.1 How a piece of hair is defined

A **lock** (also called a clump) is one string of 7 points:

```
'rootL   c1   c2   TIP   c3   c4   rootR'
 '452,170 520,260 556,380 588,536 548,450 498,330 404,190'
```

- Left edge: cubic curve `rootL, c1, c2, TIP`. Right edge: cubic curve `rootR, c4, c3, TIP`.
- It is pointed at the TIP and wide at the roots.
- Strands, shade and gloss are generated **between the two edges**, so bad edges give bad texture.

A good lock: both edges bow the **same way** (a C or S curve), length is 3 to 6 times the root width, the edges never cross, the roots are hidden under another lock. A bad lock: straight edges (looks like a blade), edges bowing opposite ways (looks like a leaf or balloon), a blunt or far-apart end (looks like a slab).

A **hairstyle** has four parts that must agree:

1. **Silhouette** - one big filled path giving the outline (`FRONT_OUT`, `BACK_OUT`, `MASS`, or a pixel mask).
2. **Locks** - flow from one parting or crown point outward and down.
3. **Texture** - thousands of thin strands, following the locks.
4. **Light** - one soft glossy band around the crown, not random bright lines.

**Why edits usually look terrible:** someone moves the silhouette but not the locks, or moves a few points of one lock and not its neighbours. You then get flat unshaded patches, blades sticking out, and strands that stop in mid-air.

### 2.2 Use the safe controls first (top of each script)

**Move or reshape an area: `HAIR_WARP`** (`dark`, `ascended`, `marauder`)

```python
HAIR_WARP = [(x, y, radius, dx, dy), ...]     # pixels of the finished 1024x1024 picture
```

A soft brush: takes the hair at `(x, y)` and drags it by `(dx, dy)`. Silhouette, locks, strands and highlights move together, so nothing comes apart. Keep the move **under 0.6 x radius**. Radius 60-150 is normal. It moves hair only, never the face. It is symmetric only if you give two mirrored entries (mirror x is about 512).

| Request | Entries to try (then adjust by 5-15 px) |
|---|---|
| ends flare out (marauder) | `(350,470,90,-26,0), (665,470,90,26,0)` |
| ends curve in more (marauder) | `(350,470,90,18,0), (665,470,90,-18,0)` |
| top wider | two entries at the upper sides, `dx` outward |
| lower hairline / less "5 head" | one entry on the fringe, `dy` positive, radius 100+ |
| less height on top | one entry on the crown, `dy` positive |

Find the x, y values with `python grid.py out/<file>.png`.

**Recolour: `HAIR_COLOR`** (`dark`, `ascended`, `texas`)

```python
HAIR_COLOR = '#7a2e1c'
```

Every hair colour is remapped and keeps its light and dark. For `texas`, set it in `step1_hair.py`; step 2 reads it and the ears follow. Do **not** find-and-replace hex codes by hand. For `marauder`, edit the `PAL` list (7 colours, darkest to lightest) instead.

**Find which entry draws which hair**

```
python build.py dark
python label.py dark               # every lock outlined and named
python label.py dark SWEEP         # one list only, much easier to read
```

`FRONT[3]` means item 3 (counting from 0) of the list `FRONT`. Marauder shapes are named `sheet 0` ... `sheet 10`: the order of the `sheet(...)` calls in the file.

### 2.3 Editing individual locks (only if a warp cannot do it)

- Change **one lock** at a time, and move points as a group: moving the TIP by (dx,dy) means moving c2 and c3 by about 2/3 of that and c1 and c4 by about 1/3.
- To add a lock, **copy a neighbour that looks good** and shift all 7 points by the same amount.
- Lists draw back to front. Later entries cover earlier ones.
- Strands use one seeded random sequence. Adding or removing a lock changes the fine grain elsewhere a little. That is normal.

### 2.4 Per picture

**`dark`** - lists: `NAPE` (behind the neck), `FRONT` (lock, tone 0-3), `SWEEP` (three big pieces across the forehead), `FLY` (single stray hairs, 4 points each). Silhouettes: `FRONT_OUT` (fringe edge and top) and `BACK_OUT`, both starting with `TOP` (the crown line). Coordinates are **not** picture pixels: they are in a 816x1024 frame with centre x=384, placed on the picture by `TO_PNG`: `px = 0.787692*x + 209.53`, `py = 0.736492*y + 91.7`. `HAIR_FIT` (.935) squashes the hair height to keep the crown low. If you change a lock that reaches past the silhouette, that part has no dark backing: that is fine for a thin tip, not for a wide area.

**`ascended`** - same system, scale differs (`TO_PNG` at the top). Lists: `LONG` and `STREAM` (behind the shoulders; `STREAM` is mirrored automatically), `CROWN`, `FRINGE`, `DRAPE` (in front of the armour), `SWEEP`, `FLY`. Silhouettes `FRONT_OUT`, `BACK_OUT`, `TOP`. Order in `hero()`: back hair, neck, face, front hair, drape hair, armour, laurel, strays.

**`texas`** - `step1_hair.py` repaints hair **only inside a mask** taken from the artist's PNG (`mask.py`). So moving lock points changes the texture but **not the outline**. To change the outline:
  - grow it: `HAIR_ADD = ['300,500 230,560 190,620 150,700 200,660 260,640 330,590']` (a new pointed lock; both roots must be inside existing hair)
  - trim it: `HAIR_CUT = [[(x,y), (x,y), (x,y)]]` (polygon turned back into plain background; use a pointed or curved shape, a straight cut looks chopped, and check the white edge in the result)
  - step 1 coordinates are **not** final coordinates, because step 2 shrinks and lifts the figure. Convert a point read from the final picture: `x1 = 512 + (x - 512)/0.885`, `y1 = 838 + (y - 752)/0.885`. Or read them from `out/cellinia_texas_step1.png`.
  - `male.py` is only read for its strand-drawing functions. Editing its hair lists changes nothing here.
  - The long ends over the jacket are drawn separately in `step2_outfit.py` (sections "a little more hair" and "pointed lock ends"). Move them with the hair they continue.

**`marauder`** - shapes are traced in the coordinates of `refs/marauder_hair_ref.png` and mapped onto him by `P(x, y)`. Settings at the top: `SHIFT` (bigger = whole cut moves left), `SCALE_X` (width), `SCALE_Y` (height), `TILT`, `PAL`. In the code:
  - `MASS` = the silhouette. `sheet('7 points', strand_count, shadow, edge_line)` = the flowing sections. **If you change `MASS`, move the sheets that touch that edge by the same amount**, otherwise you get a bare flat patch or a sheet hanging outside.
  - two `strands(...)` lines inside `begin_clip(MASS)` = base texture; the "fine loose hairs" loop = strays over the face; "grain round the outside" = rim texture; "feathered ends" = the fine points at the bottom (move these whenever the bottom edge moves); the last line = the parting.
  - `GLEAM` = where light falls: `(x, y, length, width, angle, strength)`, negative strength darkens.

### 2.5 A completely new hairstyle

Do not invent shapes from imagination. Trace a reference.

1. Note the reference's two eye centres. In `marauder`, the midpoint between them is (173, 222) in `P()`; replace those numbers there **and in `light()`**. Set `SCALE_X` to (his eye distance / reference eye distance) and `SCALE_Y` to about 0.92 x that. `TILT` levels the reference's eyes.
2. Draw the silhouette first as `MASS`, traced point by point on the reference. Build. Check outline only: width at the top must match the reference, and so must where the hair ends relative to chin and ears.
3. Add 5-11 large sheets from the parting to the ends. Each follows a flow line visible in the reference. Together they must cover the silhouette.
4. Then strays, feathered ends and light. Keep them subtle.
5. Show the artist before polishing further.

## 3. Changes other than hair

**`marauder`**
- Jaw shape: the `JAW` list (cuts the face) **and** the last `path(...)` in the "jaw, chin and mouth" section (the ink outline). Change both with the same numbers. Also check the shading paths above it.
- Lips: the "# lips" block and the `ul` / `ll` gradients. Corners of the mouth x=453 to 573, mouth line y=697.
- Brows, eyelids, nose: "# brows, lids, nose". The left eye is the right eye mirrored about x=513.
- Shirt: "dark blue top with a bound V neck" section: `NECK` (the V opening), `TORSO`, `BIND` + `OUTER` (the edge binding), then seams.
- Armour and fur come from the original pixels (`BODY` polygon). Do not redraw them.

**`dark` / `ascended`**: face outline = the `FACE` list (384 is the centre line, edit points in left/right pairs). Also `eye()` (iris colours are in the `a.rad` call), `brow()`, `nose()`, `mouth()`, `SKIN`. Clothes: `robe()` (dark), the functions listed in `armor()` (ascended), `laurel()`, `halo()`, `marks()`.

**`texas`**: outfit is all in `step2_outfit.py`, drawn in layers `back` (cape), `mid` (hair ends), `front` (top, collar, jacket, hood, strap, chains, clasp, badge). Under-eye red: `accent()`. Figure size and height: `S` and the `inv` line.

**`wolf`**: `SCALE` (size), `FROM` / `TO` (point between the eyes before and after: raise the picture by lowering `TO`'s y). `OUTLINE` cuts the artist's lower-body crop. The lower body is the artist's real art: never repaint it yourself.

## 4. Symptoms and fixes

| You see | Cause | Fix |
|---|---|---|
| "5 head" (huge forehead, hair sits high) | hairline or crown too high | warp the fringe down; lower the crown |
| looks shaggy / like a different character | ends too long, top no wider than bottom | wider top, shorter ends that curve in |
| spiky, stringy | many thin separate locks | fewer, wider, overlapping locks; fewer bright strands |
| flat plain patch | silhouette with no lock or texture over it | move or add a lock to cover it |
| blade or slab sticking out | blunt or straight-edged lock | curve both edges the same way, end in a point |
| hair off-centre | | `marauder`: `SHIFT`. Others: warp |
| strands missing completely | a variable you added reuses an engine name (`poly`, `bez`, `split`, `taper`, `mx`) | rename yours |
| jagged edges | mask made at 1x | build masks at 4x and downsample (see `pmask` in `marauder`) |
| male lips look feminine | glossy, rounded bow | matte, flatter, less pink |
| chin too pointed | jaw lines meet in a narrow V | wider flat chin segment with two clear corners |
| seam or colour box on the face | painted rectangle over skin | fade the edge; sample the skin colour beside it |

## 5. Checklist before you show the result

- `compare.py` shows changes only where asked.
- You looked at the whole picture **and** a 3x zoom of the changed area.
- No flat patches, floating strands, hard cuts or see-through gaps.
- The face, eyes and anything not mentioned are unchanged.
- The ring is untouched and the white edge around the figure is continuous.
- You compared with the reference in `refs/`, side by side.

The artist cares most about hair quality and closeness to the reference. If you cannot make a change look as good as `finished/`, say so and show what you have. Do not hand back a worse picture as done.
