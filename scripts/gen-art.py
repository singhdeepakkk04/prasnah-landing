"""Generates brand-palette data-art plates + looping GIFs for the landing page.
Run: python3 scripts/gen-art.py   (needs Pillow). Output -> public/images/art-*.{jpg,gif}"""
import math, random, os
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "images")
PAPER=(238,241,234); SURF=(250,251,248); SLATE=(54,66,69); DEEP=(37,46,48); SAGE=(158,176,170)
MINT=(207,213,180); RED=(178,16,29); BLUE=(63,111,140); IRON=(79,81,82); SAGE_D=(112,138,130)
W,H,S=800,1000,2

def mix(a,b,t): return tuple(int(a[i]+(b[i]-a[i])*t) for i in range(3))
def canvas(bg,w=W,h=H,s=S): 
    im=Image.new("RGB",(w*s,h*s),bg); return im,ImageDraw.Draw(im)
def fin(im,w=W,h=H): return im.resize((w,h),Image.LANCZOS)
def glow(im,cx,cy,r,col,a=.5,s=S):
    g=Image.new("RGB",im.size,col); m=Image.new("L",im.size,0); d=ImageDraw.Draw(m)
    d.ellipse([ (cx-r)*s,(cy-r)*s,(cx+r)*s,(cy+r)*s ],fill=int(255*a)); m=m.filter(ImageFilter.GaussianBlur(r*s*.45))
    im.paste(g,(0,0),m)

# 1 — Noise to signal: contour rings, one red
def plate_contour():
    im,d=canvas(PAPER); glow(im,560,300,360,MINT,.7); glow(im,200,800,300,SAGE,.35)
    cx,cy=430,520; random.seed(4)
    for i in range(46):
        r=26+i*11; pts=[]
        for k in range(181):
            a=k/180*2*math.pi
            wob=1+0.07*math.sin(3*a+i*.22)+0.04*math.sin(5*a-i*.3)
            pts.append(((cx+math.cos(a)*r*wob*1.02)*S,(cy+math.sin(a)*r*wob*.92)*S))
        col=mix(SAGE,SLATE,min(1,i/46)*.8); d.line(pts,fill=col,width=int(S*(1.6 if i%5 else 2.8)))
    r=26+30*11
    pts=[((cx+math.cos(a/90*math.pi)*r*1.02)*S,(cy+math.sin(a/90*math.pi)*r*.92)*S) for a in range(181)]
    d.line(pts,fill=RED,width=S*4)
    d.ellipse([(cx-9)*S,(cy-9)*S,(cx+9)*S,(cy+9)*S],fill=RED)
    return fin(im)

# 2 — Heat grid: pattern emerging from uniform survey cells
def plate_heat():
    im,d=canvas(SURF); cols,rows=10,13; gx,gy=62,62; x0,y0=70,84; random.seed(9)
    for r in range(rows):
        for c in range(cols):
            v=0.5+0.5*math.sin(c*.55+r*.35)*math.cos(r*.42-c*.18)
            v=max(0,min(1,v+random.uniform(-.12,.12)))
            col=mix(PAPER,SLATE,v**1.3) if v>.3 else mix(PAPER,SAGE,v/.3*.6)
            x=(x0+c*(gx+6))*S; y=(y0+r*(gy+6))*S
            d.rounded_rectangle([x,y,x+gx*S,y+gy*S],radius=14*S,fill=col)
    for (c,r) in [(6,5),(2,9)]:
        x=(x0+c*(gx+6))*S; y=(y0+r*(gy+6))*S
        d.rounded_rectangle([x,y,x+gx*S,y+gy*S],radius=14*S,fill=RED)
    return fin(im)

# 3 — Choice shares: ranked bars on deep slate
def plate_bars():
    im,d=canvas(DEEP); glow(im,650,150,320,BLUE,.22); glow(im,100,900,300,SAGE_D,.25)
    vals=[.92,.78,.66,.55,.41,.33,.22]; y=140
    for i,v in enumerate(vals):
        d.rounded_rectangle([70*S,y*S,(70+660)*S,(y+66)*S],radius=33*S,fill=mix(DEEP,SLATE,.9))
        col=RED if i==0 else (MINT if i<3 else SAGE)
        d.rounded_rectangle([70*S,y*S,(70+660*v)*S,(y+66)*S],radius=33*S,fill=col)
        d.ellipse([(70+660*v-46)*S,(y+20)*S,(70+660*v-26)*S,(y+40)*S+0],fill=DEEP if i else SURF)
        y+=108
    return fin(im)

# 4 — Convergence: scattered points settling onto a curve
def plate_converge():
    im,d=canvas(PAPER); glow(im,200,250,330,MINT,.65); glow(im,640,820,300,SAGE,.4); random.seed(21)
    for i in range(520):
        t=i/520; x=60+t*680
        curve=520-300*math.sin(t*math.pi*1.1)*(0.6+0.4*t)
        spread=(1-t)**1.6*260+6
        y=curve+random.gauss(0,spread*.5)
        r=(2.4+4*t) if i%23 else 6.5
        col=RED if i%23==0 else mix(SAGE,SLATE,t)
        d.ellipse([(x-r)*S,(y-r)*S,(x+r)*S,(y+r)*S],fill=col)
    pts=[((60+t*680)*S,(520-300*math.sin(t*math.pi*1.1)*(0.6+0.4*t))*S) for t in [i/120 for i in range(121)]]
    d.line(pts,fill=SLATE,width=S*3)
    return fin(im)

# GIF 1 — rotating calibration rings
def gif_rings(n=36,w=480,h=600):
    frames=[]
    for f in range(n):
        im,d=canvas(PAPER,w,h); glow(im,w/2,h/2,230,MINT,.6)
        cx,cy=w/2,h/2; a0=f/n*2*math.pi
        d.ellipse([(cx-190)*S,(cy-190)*S,(cx+190)*S,(cy+190)*S],outline=mix(PAPER,SAGE,.7),width=S*2)
        for k in range(36):
            a=k/36*2*math.pi+a0*.5
            if k%2==0: d.arc([(cx-150)*S,(cy-150)*S,(cx+150)*S,(cy+150)*S],math.degrees(a),math.degrees(a)+6,fill=SAGE_D,width=S*3)
        px,py=cx+math.cos(a0*.5)*150,cy+math.sin(a0*.5)*150
        d.ellipse([(px-9)*S,(py-9)*S,(px+9)*S,(py+9)*S],fill=RED)
        d.ellipse([(cx-98)*S,(cy-98)*S,(cx+98)*S,(cy+98)*S],outline=SLATE,width=S*4)
        ax,ay=cx+math.cos(-a0)*98,cy+math.sin(-a0)*98; bx,by=cx+math.cos(-a0)*62,cy+math.sin(-a0)*62
        d.line([ax*S,ay*S,bx*S,by*S],fill=RED,width=S*5)
        d.ellipse([(cx-34)*S,(cy-34)*S,(cx+34)*S,(cy+34)*S],fill=SURF,outline=mix(PAPER,SLATE,.3),width=S)
        frames.append(fin(im,w,h))
    return frames

# GIF 2 — pulse wave through a dot grid
def gif_pulse(n=36,w=480,h=600):
    frames=[]
    for f in range(n):
        im,d=canvas(DEEP,w,h); glow(im,w*.7,h*.3,200,BLUE,.22); t=f/n*2*math.pi
        cols,rows=12,15
        for r in range(rows):
            for c in range(cols):
                x=34+c*(w-68)/(cols-1); y=40+r*(h-80)/(rows-1)
                dist=math.hypot(c-cols/2,r-rows/2)
                v=.5+.5*math.sin(dist*.7-t)
                rad=3+7*v**2
                col=RED if (v>.97 and (c+r)%3==0) else mix(SLATE,MINT,v*.9)
                d.ellipse([(x-rad)*S,(y-rad)*S,(x+rad)*S,(y+rad)*S],fill=col)
        frames.append(fin(im,w,h))
    return frames

def save_gif(frames,name,ms=60):
    pal=frames[0].quantize(colors=128,method=Image.MEDIANCUT)
    q=[fr.quantize(palette=pal,dither=Image.Dither.NONE) for fr in frames]
    q[0].save(os.path.join(OUT,name),save_all=True,append_images=q[1:],duration=ms,loop=0,optimize=True,disposal=1)

for name,fn in [("art-contour",plate_contour),("art-heat",plate_heat),("art-bars",plate_bars),("art-converge",plate_converge)]:
    fn().save(os.path.join(OUT,name+".jpg"),quality=88,optimize=True)
save_gif(gif_rings(),"art-rings.gif"); save_gif(gif_pulse(),"art-pulse.gif")
print("done")
