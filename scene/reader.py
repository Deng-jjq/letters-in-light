"""Over-the-shoulder figure. Only the shoulder, back of the head and hair enter the frustum."""
from core import *
def cardigan():
    m=material('Warm wool','dbc2a4',.91,Sheen_Weight=.24)
    v=tex(m,'UV')
    w=scalevec(m,v,(118,59,1))
    xy=shader(m,'SeparateXYZ',Vector=w)
    phi=mathnode(m,'MULTIPLY',xy.outputs[0],tau)
    ridges=mathnode(m,'COSINE',phi)
    sine=mathnode(m,'SINE',phi)
    v2=mathnode(m,'MULTIPLY',xy.outputs[1],tau)
    stitch=mathnode(m,'SINE',mathnode(m,'MULTIPLY_ADD',ridges,2.35,v2))
    n=noise(m,tex(m),2.15,3,.76)
    h=mathnode(m,'ADD',mathnode(m,'MULTIPLY_ADD',stitch,.147,.36),mathnode(m,'MULTIPLY_ADD',ridges,.26,mathnode(m,'MULTIPLY',n,.275)))
    col=ramp(m,h,[(.05,'75624c'),(.32,'ae977d'),(.68,'baa58d'),(.95,'d6c1a8')])
    con(m,col,principal(m).inputs[0])
    bump(m,h,.00208,.883)
    return m
def build():
    actor=group('06   •   Reader',world,(-128,-360,-13),(0,0,-.192))
    rng=random.Random(1001)
    skin=material('Ear • warm rim','c09070',.64,Subsurface_Weight=.52,Subsurface_Scale=.0056,Emission_Color='ef955b',Emission_Strength=.089)
    wool=cardigan()
    hairColors=['30211e','241e1d','39251d','493427','563a27','251d1b','30231e']
    hair=[material('Brunette • strand',color,.48,Specular_IOR_Level=.17,Sheen_Weight=.13) for color in hairColors]
    for m in hair: principal(m).inputs['Specular IOR Level'].default_value=.112
    hairlight=material('Fine amber strand','673e24',.339,Sheen_Weight=.165,Emission_Color='d79965',Emission_Strength=.53)
    def shoulder(u,v):
        a=u*tau
        t=v*pi*.5
        r=cos(t)*(1.+.011*sin(13*a+t*5)+.024*sin(6*a-4*t))
        x=187*cos(a)*r
        y=93*sin(a)*r-43-54*(1-v)**2
        return x,y,-135+284*sin(t)**.231-.6*cos(a)*r+1.4*sin(a*4+v*9)*r+11.2*exp(-((x-112)/47)**2)*sin(t)**.76
    torso=grid(actor,'Knitted shoulders',shoulder,332,139,wool,uv=True)
    # Rows of raised yarn following the shoulder contours.
    woolthread=material('Loopy yarn','7e6655',.96,Sheen_Weight=.21)
    def yarn(u,v):
        a=u*tau
        return V(shoulder(u,v))+V((cos(a),sin(a),v))*.67
    ridge=[]
    for i in range(67,127):
        pts=[]
        for k in range(110):
            v=.153+.839*k/109
            u=(i+.085*sin(v*168)+.10*cos(v*88)) /118
            pts.append(yarn(u,v))
        ridge.append((pts,rng.uniform(.75,1.14)))
    bundle(actor,'Shoulder • wool ribs',ridge,woolthread,1.65,False,2)
    mot(actor,'location',[(f,(-128+.74*sin(f*.049),-360+2.5*ease(0,64,f),-13+1.43*sin(f*.055))) for f in range(-5,386,5)])
    head=group('Quiet glance',actor,(13,-2,249),(-.14,0,-.032))
    mot(head,'rotation_euler',[(f,(-.12-.056*ease(1,53,f),.158+.018*sin(f*.038),-.032-.026*ease(22,56,f))) for f in range(-5,386,5)])
    skull=ball(head,'Head',(0,0,6),(76,86,106),hair[1],66)
    jaw=ball(head,'Cheek',(-2,25,-19),(73,62,76),skin,62)
    ear=ball(head,'Ear',(70,16,-15),(8,13,24),skin,32)
    neck=ball(actor,'Neck',(1,-8,173),(50,47,81),skin)
    lock=group('Long hair',head)
    # Angle across the crown, then a subtle fold over the wearer’s right shoulder.
    def strands(a,t,phase=0.,pad=0.,free=0.):
        theta=.09+min(t/.33,1.)*1.54
        d=max(t-.33,0.)
        width=85+2.25*sin(8*a+t*5)+2.76*sin(13*a-8*t)+2.4*sin(4*a+t*7)+pad
        behind=sin(a)
        width+=1.3*cos(14*t+a*4+phase)
        width-=exp(-((a-6.115)/.54)**2)*smooth(.289,.388,t)*14.
        width+=free*(8.3*sin(t*14+phase)+17*sin(t*5+a))
        x=cos(a)*width*sin(theta)
        y=behind*(width+9.4)*sin(theta)-4.7
        z=122*cos(theta)
        if d>0:
            z-=d*457.
            x+=16*d*sin(7*t+3*a)+14*d*sin(4*a+8*t+phase)-8*d
            y-=smooth(.392,.736,t)*(104+11*cos(a))
            x+=smooth(.345,.662,t)*(31+8*cos(a))
            y+=10*d*cos(t*11+2.3*a)+7*d*sin(13*a+2*t)
            y+=free*19*sin(t*11-phase)
        return V((x,y,z))
    def base(u,t):
        return strands(pi*.65+u*pi*1.32,t,pad=-2.)
    grid(lock,'Dark hair • body',base,168,69,hair[1],reverse=True)
    branches=[[] for _ in hair]
    for i in range(2430):
        a=rng.uniform(.93*pi,2.003*pi);p=rng.uniform(0,.45);pad=rng.uniform(-1.25,6.25)
        w=rng.uniform(.093,.66);wphase=rng.uniform(0,tau)
        length=rng.uniform(.83,1.06)
        pts=[strands(a+.025*sin(wphase+t*8)+.04*(t-.5),t,p,pad,0) for t in [j*length/49 for j in range(50)]]
        branches[rng.choices([0,1,2,3,4,5,6],[2,2,3,3,1,1,2])[0]].append((pts,w))
    for ps,m in zip(branches,hair):bundle(lock,'Silken strands',ps,m,.651,True,1)
    # A pair of fine three-strand plaits, on the visible, backlit edge.
    braid=[material('Woven braid',c,.65,Specular_IOR_Level=.045,Sheen_Weight=.125) for c in ('39251e','251c1a','3d2a20')]
    for a in (5.496,5.805):
        for j in range(3):
            paths=[]
            for q in range(6):
                ph=rng.uniform(.0,.12);rad=rng.uniform(.83,1.21)
                pts=[]
                for i in range(171):
                    t=i/170
                    alpha=a+.081*cos(3.5*t+.5)-.014
                    p=strands(alpha,.164+t*.601,.0,10.86)
                    b=t*68+j*tau/3+ph;r=(1.-t*.55)*rad
                    p+=V((-sin(alpha),cos(alpha),0))*4.26*cos(b)*r
                    p+=V((cos(alpha),sin(alpha),0))*1.89*sin(2*b)*r
                    pts.append(p)
                paths.append((pts,rng.uniform(.6,.9)))
            bundle(lock,'Plait',paths,braid[j],2.06,True,2)
    # Narrow locks turn below the ear, then pick up the draft over the shoulder.
    for band in range(7):
        waves=[]
        for k in range(17):
            a=6.123+.024*band+rng.uniform(-.038,.028)
            p=rng.uniform(-.25,.25)
            length=rng.uniform(.62,.74)
            pts=[]
            for j in range(54):
                t=.166+(length-.166)*j/53.
                b=smooth(.207,.325,t)*(1-smooth(.438,.60,t))
                pt=strands(a-.21*sin(3.7*t+band*.51),t,p,pad=1.3)
                pt.x+=b*(1.73+.93*band+3.3*sin(12*t+band*.91))+p*11
                pt.y+=b*(-16+4.5*band)+p*8
                pts.append(pt)
            waves.append((pts,rng.uniform(.3,.89)))
        o=bundle(lock,'Hair • at the temple',waves,hair[(band*3)%7],.139,True,1)
        mot(o,'rotation_euler',[(f,(0,.009*cos(f*.052+band*.35),.022*sin(.043*f+band*.33))) for f in range(-5,389,6)])
    # Motions of the few loose strands are independent of the torso.
    for n in range(6):
        wisps=[]
        for i in range(16):
            a=rng.uniform(5.997,6.313);phase=rng.uniform(0,tau)
            free=rng.uniform(.7,1.44)
            length=rng.uniform(.44,.72)
            pts=[strands(a+.07*sin(t*6+phase),t,phase,8.,free*ease(.12,.45,t)) for t in [j*length/45 for j in range(46)]]
            wisps.append((pts,rng.uniform(.14,.45)))
        o=bundle(lock,'Fine flyaways',wisps,hairlight if n in (1,4) else hair[3],.32,True,1)
        mot(o,'rotation_euler',[(f,(sin(.042*f+n)*.04,-.039*sin(.054*f+.7*n),.025*cos(f*.094+n))) for f in range(-5,386,5)])

    # A couple of luminous flyaways sweep along the contour far enough to lift in the draft.
    loose=material('Edge light • fine hair','603522',.345,Emission_Color='e1974e',Emission_Strength=.84)
    for i in range(7):
        wisps=[]
        offset=i*4.78
        for n in range(2):
            curve=[]
            shift=rng.uniform(-2.,1.8)
            for j in range(61):
                t=j/60
                x=65+20*sin(t*4.38+i*.088)+offset*sin(t*pi)+7.64*sin(t*8+offset)+shift+32*t*t*t
                y=-29+45*t+1.62*i
                z=76-t*(158+i*9)
                curve.append((x,y,z))
            wisps.append((curve,rng.uniform(.51,.87)))
        o=bundle(head,'Highlighted curl',wisps,loose,.121,True,1)
        mot(o,'rotation_euler',[(f,(.022*sin(f*.071+i),-.045*sin(f*.043+1+i*.3),-.033*cos(f*.06+i))) for f in range(-4,389,6)])
    control_reflections(actor,.894)
