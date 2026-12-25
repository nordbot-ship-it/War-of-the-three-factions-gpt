"""Builds assets/dungeon/<theme>.webp: 12 room kinds (columns) x 3 variations (rows), 128px tiles.
Run from the repo root: python3 tools/make_dungeon_tiles.py"""
import math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

S, T = 3, 128
N = S * T
KINDS = "corridor_h corridor_v empty chamber throne entrance core trap_h trap_v wall chest safe".split()
# floor, floor detail, wall, wall highlight, trim, accent, floor style, wall style
THEMES = {
 "cave":    ((118,96,74),(86,68,52),(46,39,36),(96,83,72),(150,116,78),(255,190,80),"dirt","rock"),
 "forest":  ((134,112,72),(96,128,62),(28,58,34),(74,128,58),(92,70,44),(245,225,110),"grass","tree"),
 "castle":  ((136,136,128),(88,90,86),(62,64,66),(128,130,124),(168,164,146),(110,160,90),"flag","block"),
 "estate":  ((58,44,58),(96,78,94),(42,18,28),(104,38,52),(206,164,86),(178,24,48),"marble","panel"),
 "volcano": ((70,56,56),(40,30,32),(24,17,19),(68,44,42),(255,104,28),(255,170,40),"basalt","lava"),
 "snow":    ((222,232,240),(184,204,224),(92,116,142),(236,244,250),(142,176,204),(130,215,255),"snow","pine"),
 "factory": ((150,82,62),(98,52,44),(58,46,48),(128,72,58),(150,152,158),(245,170,50),"brick","pipes"),
 "town":    ((140,126,108),(100,88,76),(66,50,42),(138,86,62),(110,78,52),(230,120,50),"cobble","house"),
}
def p(*v): return [x*S for x in v]
def shade(c,f): return tuple(max(0,min(255,int(v*f))) for v in c)
def ell(d,x,y,rx,ry,**k):
    if "width" in k: k["width"]=int(k["width"])
    d.ellipse(p(x-rx,y-ry,x+rx,y+ry),**k)
def box(d,a,b,c,e,r=0,**k):
    if "width" in k: k["width"]=int(k["width"]*S)
    d.rounded_rectangle(p(a,b,c,e),r*S,**k)
def line(d,pts,fill,w=1): d.line([(x*S,y*S) for x,y in pts],fill=fill,width=max(1,int(w*S)),joint="curve")
def poly(d,pts,**k): d.polygon([(x*S,y*S) for x,y in pts],**k)

def grain(img,rng,amt=9):
    g=np.random.default_rng(rng.randrange(1<<30))
    big=np.array(Image.fromarray((g.random((12,12))*255).astype(np.uint8)).resize((N,N),3),float)/255-.5
    fine=np.repeat(np.repeat(g.random((T,T))-.5,S,0),S,1)
    a=np.array(img,float)+(big*amt*2.4+fine*amt)[...,None]
    return Image.fromarray(a.clip(0,255).astype(np.uint8))

def floor_tex(t,rng):
    f,f2,_,_,trim,acc,style,_=t
    im=Image.new("RGB",(N,N),f); d=ImageDraw.Draw(im); r=rng.uniform
    if style in ("dirt","grass","snow"):
        for _ in range(26):
            c=shade(f,r(.93,1.07)) if style!="grass" else (f2 if rng.random()<.35 else shade(f,r(.9,1.08)))
            ell(d,r(0,128),r(0,128),r(5,17),r(4,12),fill=c)
        for _ in range(55):
            x,y=r(0,128),r(0,128)
            if style=="grass": line(d,[(x-2,y-3),(x,y),(x+2,y-4)],shade(f2,r(.9,1.35)),.8)
            else: ell(d,x,y,r(.6,2.2),r(.5,1.6),fill=shade(f2,r(.85,1.15)))
    elif style in ("flag","brick","cobble","marble"):
        w,h={"flag":(32,32),"brick":(24,12),"cobble":(15,13),"marble":(32,32)}[style]
        d.rectangle([0,0,N,N],fill=f2)
        for j in range(-1,128//h+2):
            off=(w/2 if j%2 else 0) if style in ("brick","cobble") else 0
            for i in range(-1,128//w+2):
                x,y=i*w+off,j*h
                if style=="marble":
                    box(d,x,y,x+w,y+h,fill=shade(f if (i+j)%2 else f2,r(.95,1.05)),outline=shade(trim,.45),width=1)
                    line(d,[(x+r(2,12),y+2),(x+r(10,22),y+r(10,22)),(x+r(18,30),y+30)],shade(f2,1.25),.6)
                else:
                    c=shade(f,r(.86,1.12))
                    box(d,x+1,y+1,x+w-1,y+h-1,r={"cobble":6,"flag":3,"brick":1}[style],fill=c)
                    line(d,[(x+3,y+2),(x+w-4,y+2)],shade(c,1.18),.8)
        if style=="flag":
            for _ in range(4):
                x,y=r(8,120),r(8,120); line(d,[(x,y),(x+r(-9,9),y+r(3,10)),(x+r(-12,12),y+r(10,18))],shade(f2,.6),.8)
            for _ in range(14): ell(d,r(0,128),r(0,128),r(1,4),r(1,3),fill=shade(acc,r(.65,.9)))
    else:  # basalt: plates split by glowing seams
        for _ in range(7):
            x,y=r(0,128),r(0,128); pts=[(x,y)]
            for _ in range(4):
                x+=r(-22,22);y+=r(-22,22);pts.append((x,y))
            line(d,pts,(150,44,18),3); line(d,pts,trim,1)
        for _ in range(40): ell(d,r(0,128),r(0,128),r(1,3),r(1,2),fill=shade(f,r(.7,1.25)))
    return grain(im,rng,7)

def wall_tex(t,rng):
    _,_,w,hi,trim,acc,_,style=t
    im=Image.new("RGB",(N,N),w); d=ImageDraw.Draw(im); r=rng.uniform
    cells=[(i*22+r(-5,5),j*22+r(-5,5)) for j in range(7) for i in range(7)]
    if style in ("rock","lava"):
        for x,y in cells:
            pts=[]
            for k in range(7):
                a=k*math.pi/3.5; q=r(10,16); pts.append((x+math.cos(a)*q,y+math.sin(a)*q))
            poly(d,pts,fill=shade(w,r(.9,1.25)),outline=shade(w,.45))
            line(d,[pts[4],pts[5],pts[6]],hi,1.5)
        if style=="lava":
            for _ in range(5):
                x,y,a=r(8,120),r(8,120),r(4,8); ell(d,x,y,a+2,a,fill=(160,40,14)); ell(d,x,y,a,a*.7,fill=trim); ell(d,x-1,y-1,a*.4,a*.3,fill=acc)
    elif style in ("tree","pine"):
        rng.shuffle(cells)
        for x,y in cells:
            ell(d,x+3,y+4,15,15,fill=shade(w,.55))
            if style=="tree":
                ell(d,x,y,14,14,fill=shade(hi,r(.6,.85)))
                for _ in range(5): ell(d,x+r(-8,6),y+r(-8,6),r(3,6),r(3,6),fill=shade(hi,r(.85,1.2)))
            else:
                for rad,c in ((15,(34,70,72)),(11,(52,98,94)),(6,hi)):
                    a0=r(0,1); pts=[]
                    for k in range(14):
                        q=rad if k%2==0 else rad*.55; a=a0+k*math.pi/7
                        pts.append((x+math.cos(a)*q,y+math.sin(a)*q))
                    poly(d,pts,fill=c)
    elif style=="block":
        for j in range(9):
            for i in range(-1,6):
                x,y=i*26+(13 if j%2 else 0),j*15; c=shade(hi,r(.55,.85))
                box(d,x+1,y+1,x+25,y+14,r=2,fill=c); line(d,[(x+3,y+2),(x+22,y+2)],shade(c,1.3),1)
        for _ in range(12): ell(d,r(0,128),r(0,128),r(2,6),r(2,4),fill=shade(acc,r(.5,.75)))
    elif style=="panel":
        for x in range(0,128,16):
            box(d,x+1,0,x+15,128,fill=shade(hi,.62 if (x//16)%2 else .5))
            for y in range(8,128,24): poly(d,[(x+8,y-4),(x+11,y),(x+8,y+4),(x+5,y)],fill=shade(trim,.6))
    elif style=="pipes":
        for j in range(12):
            for i in range(-1,7):
                x,y=i*22+(11 if j%2 else 0),j*11; box(d,x+1,y+1,x+21,y+10,fill=shade(hi,r(.65,.95)))
        for y in (rng.choice((5,9)),rng.choice((119,123))):
            line(d,[(0,y),(128,y)],shade(trim,.5),7); line(d,[(0,y-1),(128,y-1)],trim,2)
            for x in (18,64,108): box(d,x-3,y-5,x+3,y+5,fill=shade(trim,.75))
    else:  # collapsed houses: broken roofs and charred beams
        for x,y in ((20,20),(108,20),(20,108),(108,108),(64,4),(4,64),(124,64),(64,124),(64,64)):
            x+=r(-4,4);y+=r(-4,4); a,b=r(17,23),r(15,21); c=shade(hi,r(.7,1.05))
            box(d,x-a,y-b,x+a,y+b,fill=c,outline=shade(w,.5),width=2)
            for k in range(int(y-b)+5,int(y+b),6): line(d,[(x-a+2,k),(x+a-2,k)],shade(c,.72),1)
            line(d,[(x-a,y),(x+a,y)],shade(c,1.25),2)
            ell(d,x+r(-9,9),y+r(-8,8),r(4,8),r(3,6),fill=(34,26,22))
            line(d,[(x+r(-18,0),y+r(-18,0)),(x+r(0,18),y+r(0,18))],(52,34,24),3)
    return grain(im,rng,8)

def mask_for(kind,t,rng):
    m=Image.new("L",(N,N),0); d=ImageDraw.Draw(m)
    if kind=="corridor": box(d,-4,30,132,98,fill=255)
    elif kind in ("empty","safe"): box(d,-4,-4,132,132,fill=255)
    elif kind!="wall":
        if kind=="entrance": ell(d,64,64,55,55,fill=255)
        else: box(d,11,11,117,117,r=8,fill=255)
        box(d,30,-4,98,132,fill=255); box(d,-4,30,132,98,fill=255)
    if t[6] in ("dirt","grass","snow","basalt","cobble") and kind!="wall":
        # ragged edges that fade out at the tile border so neighbours line up
        g=np.random.default_rng(rng.randrange(1<<30))
        off=[np.array(Image.fromarray((g.random((14,14))*255).astype(np.uint8)).resize((N,N),3),float)/255-.5 for _ in range(2)]
        yy,xx=np.mgrid[0:N,0:N]; fade=np.clip(np.minimum.reduce([xx,yy,N-1-xx,N-1-yy])/(12*S),0,1)*13*S
        m=Image.fromarray(np.array(m)[np.clip(yy+off[0]*fade,0,N-1).astype(int),np.clip(xx+off[1]*fade,0,N-1).astype(int)])
    return m

def base(kind,t,rng):
    fl,wl,m=floor_tex(t,rng),wall_tex(t,rng),mask_for(kind,t,rng)
    im=Image.composite(fl,wl,m)
    if kind!="wall":
        inv=ImageChops.invert(m)
        sh=ImageChops.multiply(ImageChops.offset(inv,2*S,3*S).filter(ImageFilter.GaussianBlur(4*S)),m).point(lambda v:int(v*.8))
        im=Image.composite(Image.new("RGB",(N,N),(8,6,8)),im,sh)
        edge=ImageChops.subtract(m.filter(ImageFilter.MaxFilter(2*S+1)),m)
        im=Image.composite(Image.new("RGB",(N,N),shade(t[4],.9)),im,edge)
    return im

def glow(im,x,y,rad,color,strength=.6):
    a=Image.new("L",(N,N),0); ell(ImageDraw.Draw(a),x,y,rad,rad,fill=int(255*strength))
    return Image.composite(Image.new("RGB",(N,N),color),im,a.filter(ImageFilter.GaussianBlur(rad*S*.55)))

def crystal(d,x,y,s,c):
    pts=[(x,y-s),(x+s*.65,y-s*.25),(x+s*.4,y+s*.7),(x,y+s),(x-s*.4,y+s*.7),(x-s*.65,y-s*.25)]
    poly(d,pts,fill=c,outline=shade(c,.4)); poly(d,[pts[0],(x,y+s*.2),pts[5]],fill=shade(c,1.45)); line(d,[(x,y+s*.2),pts[3]],shade(c,.6),1)

def prop(d,theme,t,x,y,k):
    """Small scenery for the corners; k picks the variation."""
    acc,trim=t[5],t[4]
    ell(d,x+2,y+3,8,6,fill=(20,16,18))
    if theme=="cave":
        if k==0: crystal(d,x,y,8,(90,200,220)); crystal(d,x+7,y+3,5,(130,160,235))
        elif k==1: box(d,x-9,y-3,x+9,y+3,fill=trim); box(d,x-3,y-9,x+3,y+9,fill=shade(trim,.75))
        else:
            for a,b in ((-4,0),(4,2),(0,-5)): ell(d,x+a,y+b,5,4,fill=(128,118,108)); ell(d,x+a,y+b-1,1.5,1.5,fill=acc)
    elif theme=="forest":
        for a,b in ((-4,1),(4,-2),(2,5)):
            if k==0: ell(d,x+a,y+b,4,4,fill=(196,60,50)); ell(d,x+a-1,y+b-1,1,1,fill=(250,240,220))
            else: ell(d,x+a,y+b,3.5,3.5,fill=acc if k==1 else (190,160,235)); ell(d,x+a,y+b,1.3,1.3,fill=(240,140,60))
    elif theme=="estate":
        ell(d,x,y,8,8,fill=shade(trim,.6)); ell(d,x,y,6,6,fill=trim)
        if k==2: ell(d,x,y,4,4,fill=acc)
        else:
            for a,b in ((-4,0),(4,0),(0,-4),(0,4))[:2+k*2]: ell(d,x+a,y+b,1.8,1.8,fill=(255,236,160))
    elif theme=="snow":
        if k==0: crystal(d,x,y,8,(150,215,250))
        else:
            ell(d,x,y,9,7,fill=(196,214,232)); ell(d,x-2,y-2,6,4,fill=(248,251,255))
            if k==2: line(d,[(x-7,y+4),(x+8,y-6)],(102,78,60),2)
    elif theme=="volcano":
        if k==0: crystal(d,x,y,8,(232,88,40))
        elif k==1: ell(d,x,y,8,6,fill=trim); ell(d,x,y,4,3,fill=acc)
        else: ell(d,x,y,4,4,fill=(226,214,190)); line(d,[(x-8,y+6),(x+8,y+3)],(214,200,176),2.5)
    elif theme=="factory":
        if k==0:
            for a in range(8): ell(d,x+7*math.cos(a*.785),y+7*math.sin(a*.785),2.2,2.2,fill=trim)
            ell(d,x,y,7,7,fill=trim); ell(d,x,y,2.5,2.5,fill=(40,36,38))
        elif k==1: box(d,x-8,y-8,x+8,y+8,fill=(128,90,52),outline=(60,40,26),width=2); line(d,[(x-7,y-7),(x+7,y+7)],(70,48,30),2)
        else: ell(d,x,y,8,8,fill=(92,100,110)); ell(d,x,y,6,6,fill=acc); ell(d,x,y,2,2,fill=(80,50,20))
    else:  # castle and town
        if k==0:
            for a,b,s in ((-4,2,5),(4,0,4),(0,-4,3)): box(d,x+a-s,y+b-s,x+a+s,y+b+s,r=1,fill=(150,142,126),outline=(70,66,60),width=1)
        elif k==1:
            ell(d,x,y,8,8,fill=(132,92,56) if theme=="town" else (170,166,154),outline=(60,48,38),width=2*S); ell(d,x,y,4,4,outline=(80,70,58),width=S)
        else: line(d,[(x-9,y+5),(x+8,y-6)],(96,66,42),4); line(d,[(x-6,y-6),(x+6,y+7)],(70,48,32),3)

def corners(d,theme,t,rng,v,pts):
    for i,(x,y) in enumerate(rng.sample(pts,min(len(pts),2+v%2))): prop(d,theme,t,x,y,(v+i)%3)

def tile(theme,kind,v):
    t=THEMES[theme]; rng=random.Random(f"{theme}-{kind}-{v}")
    if kind in ("corridor_v","trap_v"): return tile(theme,kind[:-1]+"h",v).transpose(Image.ROTATE_90)
    trim,acc=t[4],t[5]
    shape="corridor" if kind in ("corridor_h","trap_h") else kind if kind in ("empty","safe","wall","entrance") else "room"
    im=base(shape,t,rng); d=ImageDraw.Draw(im)
    CORN=[(22,22),(106,22),(22,106),(106,106)]
    if kind=="corridor_h":
        if theme=="cave" and v<2:  # mine track
            for x in range(4,128,16): box(d,x,48,x+6,80,fill=(92,66,44))
            for y in (54,74): line(d,[(0,y),(128,y)],(150,146,142),2.5)
        elif theme=="estate":
            box(d,-4,44,132,84,fill=acc)
            for y in (47,81): line(d,[(0,y),(128,y)],trim,2)
        elif theme=="factory" and v==2:
            box(d,-4,48,132,80,fill=(70,72,78))
            for x in range(4,128,9): line(d,[(x,50),(x,78)],(26,24,26),3)
        corners(d,theme,t,rng,v,[(18,38),(110,38),(18,90),(110,90)])
    elif kind=="trap_h":
        if v==0:  # pressure plates
            for x,y in ((20,52),(20,76),(108,64)):
                box(d,x-11,y-10,x+11,y+10,r=2,fill=(22,18,18)); box(d,x-8,y-8,x+8,y+7,r=2,fill=(128,120,108),outline=trim,width=1)
                for a in (-5,5): ell(d,x+a,y,1.3,1.3,fill=(52,46,42))
        elif v==1:  # trip wires
            for x in (23,105):
                line(d,[(x+2,34),(x+2,96)],(20,16,16),1.6); line(d,[(x,33),(x,95)],(236,232,214),1)
                for y in (33,95): ell(d,x,y,4,4,fill=(112,80,48),outline=(40,28,18),width=S)
        else:  # trigger runes
            for x in (21,107):
                im=glow(im,x,64,15,(235,50,60),.55); d=ImageDraw.Draw(im)
                ell(d,x,64,12,12,outline=(255,110,100),width=2*S)
                poly(d,[(x,54),(x+9,69),(x-9,69)],outline=(255,190,170)); ell(d,x,64,2,2,fill=(255,225,210))
    elif kind=="empty":
        if v==2: prop(d,theme,t,*rng.choice(CORN),1)  # mostly bare ground
    elif kind=="chamber": corners(d,theme,t,rng,v,CORN)
    elif kind=="throne":
        carpet=acc if theme=="estate" else (132,34,44)
        box(d,48,30,80,132,fill=carpet)
        for x in (51,77): line(d,[(x,30),(x,128)],(214,172,82),2)
        box(d,36,6,92,34,r=3,fill=(70,62,66),outline=trim,width=2)
        seat=[(150,32,44),(84,44,112),(40,40,52)][v]
        box(d,49,6,79,33,r=4,fill=(214,172,82),outline=(90,66,28),width=1); box(d,53,13,75,30,r=2,fill=seat)
        for x in (52,64,76): poly(d,[(x-4,11),(x,2),(x+4,11)],fill=(236,200,104))
        for x in (26,102): prop(d,theme,t,x,22,v)
        corners(d,theme,t,rng,v,CORN[2:])
    elif kind=="entrance":
        if theme in ("forest","snow","volcano","town"):
            for i in range(5): ell(d,64+(i%2)*10-5,124-i*11,4,6,fill=shade(t[0],.82))
            corners(d,theme,t,rng,v,[(26,26),(102,26),(26,102),(102,102)])
        else:  # stairway down into the dungeon
            box(d,42,4,86,34,r=3,fill=shade(t[3],.9),outline=trim,width=2)
            for i in range(5): box(d,47,29-i*5,81,33-i*5,fill=shade(t[0],1.1-i*.2))
            corners(d,theme,t,rng,v,CORN)
    elif kind=="core":
        c=[(190,50,230),(232,44,76),(40,170,240)][v]
        im=glow(im,64,64,40,c,.55); d=ImageDraw.Draw(im)
        ell(d,64,64,19,19,fill=(38,30,44),outline=trim,width=2*S); ell(d,64,64,15,15,outline=c,width=S)
        for i in range(4+v):
            a=i*math.tau/(4+v); line(d,[(64+19*math.cos(a),64+19*math.sin(a)),(64+25*math.cos(a),64+25*math.sin(a))],c,2)
        crystal(d,64,63,15,c); corners(d,theme,t,rng,v,CORN)
    elif kind=="chest":
        y=22; x=[64,44,84][v]; wood=[(140,88,46),(96,60,84),(70,86,104)][v]
        ell(d,x+2,y+4,18,11,fill=(20,16,18))
        box(d,x-15,y-10,x+15,y+11,r=4,fill=wood,outline=(48,30,18),width=2); line(d,[(x-14,y),(x+14,y)],(48,30,18),2)
        for a in (-9,9): box(d,x+a-2,y-10,x+a+2,y+11,fill=(214,172,82))
        box(d,x-3,y-2,x+3,y+6,r=1,fill=(248,214,116),outline=(96,70,28),width=1)
        for _ in range(5):
            gx=x+rng.choice((-1,1))*rng.uniform(18,24); ell(d,gx,y+rng.uniform(-2,12),2.2,1.8,fill=(246,204,86))
        corners(d,theme,t,rng,v,CORN[2:])
    elif kind=="safe":
        c=[(80,220,255),(120,255,170),(190,150,255)][v]
        if theme=="snow": c=shade(c,.75)
        a=Image.new("L",(N,N),0); box(ImageDraw.Draw(a),9,9,119,119,r=16,outline=255,width=7)
        im=Image.composite(Image.new("RGB",(N,N),c),im,a.filter(ImageFilter.GaussianBlur(4*S)))
        d=ImageDraw.Draw(im); box(d,9,9,119,119,r=16,outline=shade(c,1.25),width=2); box(d,14,14,114,114,r=12,outline=c,width=1)
        for x,y in ((15,15),(113,15),(15,113),(113,113),(64,9),(64,119),(9,64),(119,64)): crystal(d,x,y,6,c)
        im=glow(im,64,64,24,c,.6); d=ImageDraw.Draw(im)
        ell(d,64,64,14,14,outline=shade(c,1.3),width=S); crystal(d,64,63,14,c)
    return im

if __name__=="__main__":
    for theme in THEMES:
        atlas=Image.new("RGB",(T*len(KINDS),T*3))
        for c,kind in enumerate(KINDS):
            for v in range(3):
                atlas.paste(tile(theme,kind,v).resize((T,T),Image.LANCZOS),(c*T,v*T))
        atlas.save(f"assets/dungeon/{theme}.webp",quality=90,method=6)
        print(theme)
