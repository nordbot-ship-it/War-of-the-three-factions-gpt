"""Holo William - dedicated portrait using the shared portrait_code engine.

This is intentionally a one-off character script. It does not modify the shared
my_character template or any existing finished portrait. Reference source:
assets/creatures/named_characters/holo_william.png
"""
import math
import shutil
from playwright.sync_api import sync_playwright
from PIL import Image
from engine import Art, INK, CX, smooth, bezd, dk, lt, mix, neck, head_d, eyes, brows
from chars import P

INK_HAIR = '#512119'
COPPER_DARK = '#71301f'
COPPER = '#b94e2b'
COPPER_LIGHT = '#df753e'
COPPER_HI = '#f3a15f'


def lock(a, left, right, color=COPPER, count=34, outline=2.1):
    """Draw a 7-point clump with the kit's integrated shading and strand engine."""
    a.lock(left, right, color, n=count, w=outline, hi=True, outline=True)


def background_hair(a):
    """One continuous rear silhouette, then hair flow textured inside the silhouette."""
    d = ('M520 246C425 224 333 254 274 328C224 392 211 477 218 574'
         'C224 674 212 793 162 936C143 990 164 1030 220 1038'
         'C286 1047 324 981 350 895C372 820 402 758 456 708'
         'C498 691 542 691 584 708C638 758 668 820 690 895'
         'C716 981 754 1047 820 1038C876 1030 897 990 878 936'
         'C828 793 816 674 822 574C829 477 816 392 766 328'
         'C707 254 615 224 520 246Z')
    a.path(d, a.lin([(0, '#6d2b20'), (.34, '#a74628'), (.7, '#8e3923'), (1, '#4b201b')]), 'none', 0)
    a.begin_clip(d)
    # Long, curved strands follow the side curtains down from the crown.
    for side in (-1, 1):
        for i in range(190):
            root_x = 520 + side*a.r.uniform(72, 270)
            root_y = a.r.uniform(278, 520)
            end_x = 520 + side*a.r.uniform(185, 350)
            end_y = a.r.uniform(870, 1040)
            c1x = root_x + side*a.r.uniform(24, 85)
            c1y = root_y + a.r.uniform(120, 220)
            c2x = end_x - side*a.r.uniform(15, 90)
            c2y = end_y - a.r.uniform(110, 260)
            col = a.r.choice(['#63271d', '#85351f', '#a64526', '#c45b31', '#e17a43'])
            width = a.r.uniform(1.0, 2.0)
            a.line('M%.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1f' %
                   (root_x, root_y, c1x, c1y, c2x, c2y, end_x, end_y), col, width, .58)
        # Broad light ribbons give the back mass one coherent reflected-light band.
        a.softline('M%d 340C%d 520 %d 760 %d 970' %
                   (520+side*175, 520+side*235, 520+side*245, 520+side*285),
                   '#ef8b4b', 20, .16, 12)
    a.end()
    a.path(d, 'none', INK_HAIR, 4.0)


def fox_ear(a, side):
    """Tall outward-leaning fox ear with an irregular pale inner-fur edge."""
    if side < 0:
        outer = ('M438 370C413 293 382 170 380 68'
                 'C449 116 491 244 526 362'
                 'C505 385 466 390 438 370Z')
        inner = ('M443 337C426 276 402 180 403 119'
                 'L417 139L424 126L439 157L449 144L461 179'
                 'L472 177L478 211L491 225L495 260'
                 'L508 297L506 342C486 357 460 354 443 337Z')
    else:
        outer = ('M602 365C626 267 680 145 756 87'
                 'C773 190 747 309 708 380'
                 'C674 396 628 386 602 365Z')
        inner = ('M624 339C646 267 699 168 737 130'
                 'L733 159L723 166L720 193L708 201L702 234'
                 'L688 246L684 278L669 290L659 326'
                 'C647 345 633 348 624 339Z')
    a.path(outer, a.lin([(0, '#572019'), (.28, '#a54226'), (.62, '#dc6a36'), (1, '#64251c')]), INK_HAIR, 4.2)
    a.path(inner, a.lin([(0, '#e4c4b4'), (.32, '#fff8ef'), (.72, '#fffaf3'), (1, '#d8aa96')]), '#8a432d', 2.0)
    a.begin_clip(inner)
    # Soft pale fur fibres fan from the ear base toward the tip.
    for i in range(76):
        t = a.r.uniform(.08, .98)
        if side < 0:
            x = 418 + t*76; y = 333 - t*192
            ex = x + a.r.uniform(-5, 9); ey = y - a.r.uniform(12, 27)
        else:
            x = 637 + t*86; y = 338 - t*190
            ex = x + a.r.uniform(-9, 5); ey = y - a.r.uniform(12, 27)
        a.line('M%.1f %.1fQ%.1f %.1f %.1f %.1f' % (x, y+7, (x+ex)/2, y-3, ex, ey),
               a.r.choice(['#fffdf8', '#fff8f0', '#f1ded2', '#dfc0b1']), a.r.uniform(1.0, 1.8), .84)
    a.end()
    a.softline(inner, '#fffaf4', 4.5, .42, 4)


def clothing(a):
    """Holo's dark olive travel cloak and simple dark underlayer; no armour."""
    body = ('M118 1080C148 968 246 910 374 884L520 942L666 884'
            'C794 910 892 968 922 1080Z')
    folds = [
        [(160, 958), (238, 930), (306, 948), (370, 1038)],
        [(880, 958), (802, 930), (734, 948), (670, 1038)],
        [(250, 970), (300, 985), (330, 1030), (350, 1080)],
        [(790, 970), (740, 985), (710, 1030), (690, 1080)],
    ]
    a.cloth(body, '#373629', folds, 5.2)
    a.path('M404 880Q520 936 636 880L612 1018Q520 1050 428 1018Z',
           a.lin([(0, '#25251f'), (.5, '#171a17'), (1, '#343327')]), '#211d17', 3.5)
    a.softline('M410 902Q520 956 630 902', '#8b7852', 3, .56, 2)
    # Muted olive shoulder panels echo the dark garment in the original portrait.
    a.path('M152 960Q252 900 360 900L402 958Q300 946 220 1026Z',
           a.lin([(0, '#5b5238'), (1, '#302f26')]), 'none', 0)
    a.path('M888 960Q788 900 680 900L638 958Q740 946 820 1026Z',
           a.lin([(0, '#5b5238'), (1, '#302f26')]), 'none', 0)


def side_locks(a):
    """Continuous side curtains; each large lock overlaps its neighbours."""
    data = [
        # left outer, left inner, right inner, right outer
        ([(300, 344), (248, 405), (232, 620), (210, 1000)],
         [(365, 358), (302, 458), (278, 700), (272, 1010)], '#85371f'),
        ([(348, 360), (312, 470), (310, 700), (316, 1010)],
         [(405, 372), (370, 488), (356, 738), (366, 1010)], '#b34c28'),
        ([(740, 344), (792, 405), (808, 620), (830, 1000)],
         [(675, 358), (738, 458), (762, 700), (768, 1010)], '#85371f'),
        ([(692, 360), (728, 470), (730, 700), (724, 1010)],
         [(635, 372), (670, 488), (684, 738), (674, 1010)], '#b34c28'),
    ]
    for L, R, col in data:
        lock(a, L, R, col, count=54, outline=1.45)


def front_hair(a):
    """Rounded crown plus swept, overlapping fringe traced as connected clumps."""
    cap = ('M258 566C232 482 249 384 310 315'
           'C374 242 471 218 555 235'
           'C650 248 733 308 778 394'
           'C810 456 800 500 770 548'
           'C747 532 726 516 704 502'
           'C680 526 654 542 626 550'
           'C610 525 592 510 572 500'
           'C548 535 524 550 495 554'
           'C473 528 450 512 428 502'
           'C403 530 376 546 347 550'
           'C325 530 302 516 280 512Z')
    a.path(cap, a.lin([(0, '#71301f'), (.34, '#b54c28'), (.62, '#cb5b30'), (1, '#8d3822')]), 'none', 0)
    a.begin_clip(cap)
    for i in range(150):
        x = a.r.uniform(300, 755); y = a.r.uniform(260, 450)
        side = 1 if x > 520 else -1
        ex = x + side*a.r.uniform(18, 90); ey = y + a.r.uniform(95, 205)
        c1x = x + side*a.r.uniform(12, 45); c2x = ex - side*a.r.uniform(4, 28)
        a.line('M%.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1f' %
               (x, y, c1x, y+52, c2x, ey-48, ex, ey),
               a.r.choice(['#8a3821', '#a74627', '#c55c32', '#e17b42']), a.r.uniform(.8, 1.5), .54)
    a.end()

    # Main locks emerge together around the off-centre crown part. The tips are
    # narrow and layered; both edges curve in the same direction, avoiding slabs.
    clumps = [
        # Dominant diagonal sweep from the high right-of-centre part toward the left temple.
        ([(548, 240), (496, 270), (414, 390), (326, 518)],
         [(612, 246), (548, 302), (452, 448), (326, 518)], '#b24b28'),
        # Narrower centre-left lock follows the same flow without making a blunt wedge.
        ([(570, 242), (532, 292), (482, 402), (430, 526)],
         [(628, 250), (580, 322), (514, 444), (430, 526)], '#d06032'),
        # Central and right fringe locks curve down around the eye line.
        ([(600, 248), (584, 310), (568, 414), (548, 532)],
         [(654, 258), (638, 338), (610, 452), (548, 532)], '#df753e'),
        ([(632, 256), (666, 316), (696, 416), (704, 508)],
         [(686, 270), (726, 340), (750, 436), (704, 508)], '#b64d29'),
        ([(664, 274), (716, 324), (760, 408), (768, 510)],
         [(710, 290), (770, 354), (800, 446), (768, 510)], '#8d3822'),
    ]
    for L, R, col in clumps:
        lock(a, L, R, col, count=58, outline=1.2)

    # A handful of fine flyaways follows the clump flow and stays anchored at the crown.
    fly = [
        'M520 250C464 314 390 410 332 488',
        'M552 248C498 324 430 420 390 500',
        'M586 250C560 334 546 424 538 508',
        'M624 258C662 334 690 420 716 492',
        'M664 270C724 342 756 422 778 490',
    ]
    for d in fly:
        a.line(d, '#f0a064', .95, .52)

    a.path(cap, 'none', INK_HAIR, 2.7)


def holo_face_base(a, p):
    """Use the shared face geometry and shading, omitting its generic freckles."""
    s = p['skin']; d = head_d(p); c, j, ch = p['cheek'], p['jaw'], p['chin']
    a.path(d, a.rad([(0, lt(s, .2)), (.45, s), (.82, mix(s, '#8a3c28', .13)), (1, dk(s, .25))], .5, .4, .66), INK, 0)
    a.begin_clip(d)
    a.softline(d, mix(s, '#6a2418', .48), 38, .42, 13)
    for sx in (-1, 1):
        X = lambda v: CX + sx*v
        a.soft(smooth([(X(c-4), 540), (X(c-42), 600), (X(j-20), 672), (X(j+10), 650)]), mix(s, '#a04030', .32), .2, 10)
        a.ellipse(X(p['eye_dx']), p['eye_y']-2, p['eye_w']+8, p['eye_h']+14, mix(s, '#7a2c20', .32), .16, 9)
        a.ellipse(X(p['eye_dx']+24), 558, 30, 16, lt(s, .42), .30, 9)
        a.ellipse(X(p['eye_dx']+30), 578, 42, 24, '#e8605c', .07, 12)
    a.ellipse(CX-8, 352, 66, 36, lt(s, .5), .42, 14)
    a.ellipse(CX, ch-32, 34, 15, lt(s, .4), .38, 8)
    a.softline('M%s %sQ%s %s %s %s' % (CX-j+26, ch-60, CX, ch+38, CX+j-26, ch-60), dk(s, .3), 16, .32, 8)
    a.end()
    a.path(d, 'none', INK, 5.5)


def holo_nose(a, p):
    """Small, softly shaded nose; avoid the stronger generic nose contour."""
    s = p['skin']
    a.softline('M520 552C519 580 511 604 500 621', dk(s, .30), 7, .34, 5)
    a.softline('M520 556C520 584 524 605 536 620', lt(s, .46), 7, .58, 4)
    a.softline('M501 622Q520 631 539 621', dk(s, .52), 3.1, .52, 2)
    a.ellipse(505, 621, 4.8, 2.5, dk(s, .56), .52, 2)
    a.ellipse(535, 621, 4.8, 2.5, dk(s, .56), .52, 2)


def holo_smile(a, p):
    """Slightly sly, closed smile taken from the source expression."""
    s = p['skin']; y = p['mouth_y']; w = p['mouth_w']
    lip = mix(s, '#a8323a', .43)
    top = 'M%s %sC%s %s %s %s %s %sC%s %s %s %s %s %s' % (
        CX-w, y-2, CX-w*.55, y-17, CX-w*.18, y-11, CX, y-7,
        CX+w*.22, y-12, CX+w*.58, y-14, CX+w, y-2)
    bottom = 'M%s %sC%s %s %s %s %s %sC%s %s %s %s %s %sZ' % (
        CX-w, y-2, CX-w*.55, y+11, CX-w*.18, y+17, CX, y+16,
        CX+w*.45, y+15, CX+w*.78, y+8, CX+w, y-2)
    a.path(bottom, a.lin([(0, dk(lip, .18)), (.5, lip), (1, mix(lip, s, .45))]), dk(lip, .34), 1.6)
    a.path(top, lip, 'none', 0)
    a.line('M%s %sQ%s %s %s %s' % (CX-w, y-2, CX, y+7, CX+w, y-2), '#4a191c', 3.2, .92)
    a.softline('M%s %sQ%s %s %s %s' % (CX-w*.45, y+22, CX, y+27, CX+w*.4, y+19), dk(s, .38), 6, .35, 4)


def portrait():
    a = Art(seed=918); a.zoom = 1.0; a.female = True
    p = P(
        female=True, skin='#f6d4bf', ears=False,
        cheek=150, jaw=124, chinw=48, chin=778, forehead=150,
        eye_dx=76, eye_w=49, eye_h=22, eye_tilt=5, lid=.10,
        iris='#c92e39', eye_y=536,
        brow='#5b2a22', brow_t=11, brow_in=8, brow_out=-2, brow_arch=7, brow_y=493,
        nose='fine', nose_w=16, nose_y=618,
        mouth_w=54, lip=9, mouth_y=690, smile=5,
        freckles=0, blush=.12,
    )
    background_hair(a)
    fox_ear(a, -1); fox_ear(a, 1)
    neck(a, p)
    clothing(a)
    a.space('head')
    holo_face_base(a, p)
    holo_nose(a, p)
    holo_smile(a, p)
    eyes(a, p)
    brows(a, p)
    a.space(None)
    side_locks(a)
    front_hair(a)
    return a


def main():
    svg = portrait().svg()
    with sync_playwright() as pw:
        chromium = shutil.which('chromium') or shutil.which('chromium-browser')
        launch = {'args': ['--no-sandbox']}
        if chromium:
            launch['executable_path'] = chromium
        browser = pw.chromium.launch(**launch)
        page = browser.new_page(viewport={'width': 1040, 'height': 1040}, device_scale_factor=1)
        page.set_content('<html><body style="margin:0;background:transparent">' + svg + '</body></html>')
        page.screenshot(path='Holo-William-raw.png', omit_background=True)
        browser.close()
    Image.open('Holo-William-raw.png').convert('RGBA').resize((1024, 1024), Image.Resampling.LANCZOS).save('Holo-William.png')
    print('Wrote Holo-William.png')

if __name__ == '__main__':
    main()
