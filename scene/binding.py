"""Right-bound linen diary. The end board lies on the desk throughout.
The outer pink lining, cloth hinge, gilt type and three tulips travel with
the cover. The opening shot uses the same board frozen in its closed pose.
"""
from core import *
from track import smooth,ease
HINGE_Z=14.85
BOOK_X=210
BOOK_Y=-135
CLOSED=68
SPREAD=124

def rotation(f):
    t=.73*smooth(CLOSED,SPREAD,f)+.27*ease(CLOSED+1,SPREAD-2,f)
    # The front board clears the book block and settles on the table.
    return -pi*(1-t)

def linen():
    c=material('Woven linen • tea rose','b76b68',.64,Sheen_Weight=.16)
    v=tex(c)
    cloud=noise(c,v,.072,3)
    fine=noise(c,v,7.3,2)
    color=blend(c,'a75552','c77c72',cloud)
    con(c,blend(c,color,ramp(c,fine,[(.25,'e7bcaf'),(.75,'fffff2')]),.37,'MULTIPLY'),principal(c).inputs['Base Color'])
    # Crossed yarns run in the local coordinates of each board.
    o=shader(c,'SeparateXYZ',Vector=v)
    u=mathnode(c,'COSINE',mathnode(c,'MULTIPLY',o.outputs[0],13.96))
    v=mathnode(c,'COSINE',mathnode(c,'MULTIPLY',o.outputs[1],16.22))
    warp=mathnode(c,'ADD',mathnode(c,'MULTIPLY',mathnode(c,'ADD',u,v),.18),fine)
    bump(c,warp,.000071,.48)
    return c

def leaf_gold():
    return material('Blind-stamped pale gold','ffdfa0',.4,.51,Emission_Color='ffdaa1',Emission_Strength=.37)

def sprig(root,foil,x,y,z,scale=1):
    """Continuous fine foil strokes, like an old natural history plate."""
    strokes=[]
    def line(points,width=1):
        strokes.append(([(x+u*scale,y+v*scale,z) for u,v in points],width))
    def B(p,q,r,s,w=1):
        pts=[]
        for k in range(30):
            t=k/29
            pts.append([((1-t)**3*p[i]+3*t*(1-t)**2*q[i]+3*t*t*(1-t)*r[i]+t**3*s[i]) for i in [0,1]])
        line(pts,w)
    def flower(cx,cy,r,tilt):
        def pt(x,y):
            return (cx+r*(x*cos(tilt)-y*sin(tilt)),cy+r*(x*sin(tilt)+y*cos(tilt)))
        def arc(p,q,r,s,width=1):B(pt(*p),pt(*q),pt(*r),pt(*s),width)
        arc((0,0),(-7.3,.3),(-7.5,9.4),(-5.15,14.5),1.22)
        arc((0,0),(6.8,.4),(7.7,8.8),(5.36,15.05),1.24)
        arc((-5.15,14.5),(-2.7,13.1),(.9,9.1),(.3,.12))
        arc((5.36,15.05),(1.3,12.9),(-3.4,5.6),(-.3,.15))
        arc((-4.2,14.05),(-3.6,15.51),(-2.45,16.2),(-1.79,16.9))
        arc((-1.79,16.9),(.63,16.2),(1.69,15.1),(2.99,13.14))
        arc((-.48,16.28),(.24,16.6),(1.85,16.76),(2.68,16.89))
        arc((2.68,16.89),(3.67,16.2),(4.46,15.02),(4.61,14.56))
        arc((-2.72,15.9),(-1.42,14.53),(.41,12.45),(.92,9.57),.7)
        for sign in (-1,1):
            for i in range(3):
                a=i*.74
                arc((0,0),(sign*(4-a*.7),1.3),(sign*(5.35-a*1.6),7.4),(sign*(5.14-a*1.44),11.67-i*.89),.55)
    B((-5,-31),(1,-16),(9,5),(5,13),1.34)
    B((-3,-30),(4,-13),(11,4),(6.06,13),.81)
    B((3,-30),(-2,-10),(-15,1),(-15,5),1.24)
    B((3,-29),(11,-7),(11,-11),(18,-5),1.22)
    flower(-15,5,.86,.44)
    flower(5.4,13,1.05,-.14)
    flower(18,-5,.73,-.76)
    B((.93,-20),(-11,-16),(-10,-5),(-27,-5),1.18)
    B((-27,-5),(-13,-8),(-16,-24),(1,-24),1.18)
    B((-21,-7),(-12,-10),(-15,-19),(-2,-22),.68)
    B((1,-19),(9,-14),(1,-7),(-3,8),1.11)
    B((-3,8),(-2,-5),(2,-7),(1,-19),1.05)
    B((2,-26),(13,-23),(25,-17),(29,-8),1.18)
    B((29,-8),(25,-12),(8,-15),(2,-26),1.18)
    B((6,-23),(13,-17),(22,-17),(26,-11),.65)
    B((-5,-23),(0,-24),(4,-22),(7,-22))
    bundle(root,'Three tulips • foil',strokes,foil,.147*scale,False,2)

def face(board,foil):
    # Looking at the outside of the cover when closed.
    cover=group('Letters in light • recto',board,(69,0,.006),(0,pi,0))
    crease=material('Channel in linen','80443d',.62)
    ochre=material('Thread • tea rose','e5a991',.54)
    brass=material('Corner guards • brushed champagne','d1a468',.27,.78)
    for x in (58.,60.1):
        box(cover,'Pressed spine line',(x,.1,.016),(.48,198,.074),crease,.016)
    def corners(w,h,r):
        path=[]
        for j,(x,y) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
            for k in range(9):
                a=(j+k/8)*pi/2
                path.append((x*(w-r)+r*cos(a)-3,y*(h-r)+r*sin(a),.062))
        return path+[path[0]]
    bundle(cover,'Blind rule',[corners(57.,90.,3.4)],foil,.185,False,2)
    bundle(cover,'Interior rule',[corners(55.6,88.6,2.7)],ochre,.127,False,1)
    st=[]
    for y in (-97.5,97.5):
        st += [[(x,y,.08),(x+1.8,y,.08)] for x in range(-63,56,3)]
    st += [[(-65.3,y,.08),(-65.3,y+1.8,.08)] for y in range(-96,95,3)]
    bundle(cover,'Saddle stitches',st,ochre,.123,False,1)
    for side in (1,-1):
        # Folded brass corners end on the cloth and have a rolled edge.
        def g(u,v):
            dx=13.5*u+.09
            return -68.4+dx,side*(100.4-.03-(13.59-dx)*v),.19+.11*sin(u*pi)
        solid(grid(cover,'Corner guard',g,16,4,brass,reverse=side>0),.12)
        bundle(cover,'Folded brass',[[(-68.2,side*87,.24),(-55.1,side*100.1,.24)]],foil,.265)
        ball(cover,'Tiny rivet',(-65.43,side*97.1,.275),(.58,.58,.243),brass)
    # Restrained horizontal masthead with one small die-stamped bouquet.
    sprig(cover,foil,-3,18,.084,1.135)
    for j,c in enumerate('光影来信'):
        text(cover,'Title • '+c,c,foil,(-3+(j-1.5)*16.2,-32,.101),13.92,'STZHONGS.TTF')
    def nameplate(name,words,y,step,size,font):
        for j,c in enumerate(words):
            if c!=' ':text(cover,name,c,foil,(-3+(j-(len(words)-1)/2)*step,y,.109),size,font)
    nameplate('Foil • english','LETTERS IN LIGHT',-46.6,3.63,4.4,'georgia.ttf')
    text(cover,'Volume','Vol.  01',foil,(-3,-72,.092),5.12,'georgiai.ttf')
    for s in (-1,1):
        bundle(cover,'Short rule',[[(-3+s*13,-72,.084),(-3+s*24,-72,.084)]],foil,.144)
    return cover

TINTS=('b86657','bd9459','91a08b','ad7173')
TAB_X=(-114,-84,-54,-24)
LABELS=('I','II','III','IV')

def divider(parent,index,z):
    # A five-millimetre lap on the top edge, with printing on both sides.
    col=material('Silk divider %d'%index,TINTS[index],.58,Sheen_Weight=.13)
    bump(col,noise(col,tex(col),5.7),.000026,.31)
    tag=group('Tab %d'%index,parent,(TAB_X[index],100.,z))
    def rim(u,v):
        d=v*19.
        t=max(0.,d-15.6)
        ex=8.44+sqrt(max(0.,3.4**2-t**2))
        return (2*u-1)*ex,d-8.,.16*sin(v*pi)
    solid(grid(tag,'Fabric index %d'%index,rim,7,21,col),.31)
    ink=material('Tab numeral %d'%index,'fff8dd',.54,Emission_Color='ffeec8',Emission_Strength=.23)
    for side in (1,-1):
        text(tag,'Page number',LABELS[index],ink,(0,6.,.182 if side>0 else -.38),5.89,'georgia.ttf',(0,0 if side>0 else pi,0))
    return tag

def boards(book,cloth,edges,page,animated=False):
    hinge=group('Front hinge',book,(0,0,HINGE_Z),(0,-pi,0))
    board=group('Hinged board',hinge,(0,0,-HINGE_Z))
    if animated:
        mot(hinge,'rotation_euler',[(f,(0,rotation(f),0)) for f in range(CLOSED-2,SPREAD+2)])
        hinge.rotation_euler=(0,0,0)
    foil=leaf_gold()
    rng=random.Random(743)
    for side,parent in [(-1,book),(1,board)]:
        box(parent,'Cloth cover',(side*69,0,1.48),(138,202,2.82),cloth,1.35)
        box(parent,'Sewn pages',(side*67.23,0,5.3),(133.45,196.04,5.22),edges,.57)
        for j in range(9):
            box(parent,'Foredge',(side*67.22,rng.uniform(-.15,.15),7.94+j*.126),
                (133.2+rng.random(),196.1+rng.uniform(-.28,.25),.119),edges if j%3==0 else page,.05,2)
        if not animated:
            z=9.36 if side>0 else 15.76
            box(parent,'Page stack',(side*67.27,0,(z+9.1)*.5),(134.2,196.2,z-9.1),page,.102,2)
    if not animated:
        for j,z in enumerate((15.78,13.64,11.5,9.36)):divider(book,j,z)
    face(board,foil)
    # The rounded cloth spine rolls out beneath the opening board.
    def profile(a,u,v):
        r=HINGE_Z-.13
        return .28+r*sin(a*u)+u*.15,200.7*(v-.5),HINGE_Z-r*cos(a*u)
    spine=grid(book,'Rolling cloth hinge',lambda u,v:profile(pi,u,v),36,4,cloth,reverse=True)
    solid(spine,.64)
    if animated:
        knots=list(range(CLOSED,SPREAD+1,2))
        for j,f in enumerate(knots[1:],1):
            a=max(.021,-rotation(f))
            coords=[profile(a,i/36,k/4) for k in range(5) for i in range(37)]
            keys=[(f-2,0),(f,1)]
            if f<SPREAD:keys.append((f+2,0))
            key_shape(spine,'Hinge %03d'%f,coords,keys)
    # Headband cores fill the cloth roll seen at grazing angles. The fan
    # closes to a narrow seam as the covers come to rest on the wood.
    stock=material('Rose band • edge','ce9781',.63)
    for direction in (-1,1):
        def gusset(a,u,v):
            r=.12+(HINGE_Z-1.12)*v
            return (r*sin(a*u)+.12,direction*98.02,HINGE_Z-r*cos(a*u))
        cap=grid(book,'Headband',lambda u,v:gusset(pi,u,v),28,3,stock,reverse=direction<0)
        solid(cap,.23)
        if animated:
            for f in knots[1:]:
                a=max(.016,-rotation(f))
                coords=[gusset(a,i/28,k/3) for k in range(4) for i in range(29)]
                keys=[(f-2,0),(f,1)]
                if f<SPREAD:keys.append((f+2,0))
                key_shape(cap,'Headband %03d'%f,coords,keys)
    # Two fabric ends lie next to one another below the book.
    tape=material('Rose cloth marker','ac5a58',.55,Sheen_Weight=.35)
    for j,mat in enumerate([tape,material('Oat silk','dcb28a',.45,Sheen_Weight=.25)]):
        def ribbon(u,t):
            yn=52-12*j
            return (-16-8*j+t*(5-8*j)+4*sin(t*6.1+j)+5.85*(u-.5),
                    -96.-t*yn+t**8*(3.4*abs(u-.54)+.8*j),.35+7.09*exp(-t*6)+.23*sin(8*t+j)+.19*u)
        solid(grid(book,'Ribbon end',ribbon,7,38,mat,reverse=True),.18)
    return board

def loose(book):
    # Two loose working prints sit outside the moving covers, on the wood.
    frame=material('Cotton print paper','fff8ee',.54,Sheen_Weight=.046)
    bump(frame,noise(frame,tex(frame),5.2),.000022,.38)
    def one(name,img,x,y,h,angle,ratio):
        root=group(name,book,(x,y,h),(0,0,angle))
        w=76.;iw=68.2;ih=iw/ratio;height=ih+19.2
        m=material(name+' • emulsion','ffffff',.49,Coat_Weight=.012,Coat_Roughness=.51,Specular_IOR_Level=.096)
        tint=blend(m,bitmap(m,img),'fff8ec',.105,'MULTIPLY')
        con(m,tint,principal(m).inputs['Base Color'])
        con(m,tint,principal(m).inputs['Emission Color'])
        principal(m).inputs['Emission Strength'].default_value=.235
        def curve(x,y):return x,y,.29*(x/40)**2+.34*(y/34)**2-.153*sin((y+3)*.05)
        solid(grid(root,'Paper curl',lambda u,v:curve(w*(u-.5),height*(v-.5)),18,28,frame),.26)
        grid(root,'Silver halide',lambda u,v:curve(iw*(u-.5),4.65+ih*(v-.5)),18,28,m,(0,0,.036),uv=True)
    one('Print 1 • afternoon','sun.jpg',-190,11,.552,-.19,1182/886)
    one('Print 2 • tulips','flowers.jpg',-217,-49,1.29,.268,1440/1110)

def closed(tall=False):
    book=group('03   •   The closed diary',world,(BOOK_X,BOOK_Y,.06),(0,0,-.095 if tall else -.121))
    o=boards(book,linen(),material('Deckle','d6bca2',.67),material('Stock','f2e4cc',.67))
    loose(book)
    control_reflections(book,.736)
    return book

