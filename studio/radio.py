"""Table receiver, model LR-27. The local coordinate convention is that of scene/core.py."""
from core import *
from prop import brushed
ANGLE=radians(-13)
PLACE=(451.,-5.,0.)
def build():
    radio=group('LR-27',world,PLACE,(0,0,ANGLE))
    walnut=material('Receiver • waxed cherry','995634',.365,Coat_Weight=.22,Coat_Roughness=.37)
    uv=tex(walnut,'Generated')
    grain=bitmap(walnut,'walnut.png',scalevec(walnut,uv,(1.8,.9,1.)))
    fibres=noise(walnut,scalevec(walnut,tex(walnut),(.04,.87,1.7)),1.,4,.62,.2)
    grain=blend(walnut,grain,fibres,.19)
    con(walnut,ramp(walnut,grain,[(.11,'542817'),(.31,'854127'),(.54,'aa6542'),(.73,'c7835e'),(.96,'cd9b7a')]),principal(walnut).inputs['Base Color'])
    bump(walnut,grain,.00034,.29)
    gold=brushed('Receiver • champagne','dcb483',.28,.8)
    light=brushed('Receiver • polished brass','fff1cf',.215,.92)
    aged=brushed('Receiver • aged lip','87735f',.3,.69)
    enamel=material('Receiver • shell','f1dfc1',.34,.014,Coat_Weight=.235,Coat_Roughness=.24)
    ivory=material('Receiver • china','fff1d9',.34,.04,Coat_Weight=.24)
    ink=material('Receiver • warm black','322822',.42)
    typeink=material('Receiver • lettering','523827',.45)
    glass=material('Receiver • dial face','291b16',.298,.36,Coat_Weight=.72,Coat_Roughness=.18)
    lamp=material('Receiver • amber','ffbf78',.24,.024,Emission_Color='ff9846',Emission_Strength=2.5)
    lettering=material('Receiver • luminous ink','ffdfb0',.46,Emission_Color='ffcf80',Emission_Strength=.78)
    red=material('Receiver • carmine','b3402c',.32,.01,Coat_Weight=.18)
    fabric=material('Receiver • inset','513b29',.92)
    def thread(name,col):
        m=material('Grille • '+name,col,.68,Sheen_Weight=.19)
        bump(m,noise(m,tex(m),13.,1.8),.000044,.32)
        return m
    warp=thread('wheat','b08d60')
    weft=thread('hemp','dfbf93')
    raw=thread('raw silk','efdbb3')
    def slab(name,x,y,z,w,d,h,mat,r=.3,rot=0):
        return box(radio,name,(x,y,z),(w,d,h),mat,r,9,(0,0,rot))
    def label(t,x,z,size,depth,m=typeink,font='arialbd.ttf'):
        return text(radio,'Type • '+t,t,m,(x,depth,z),size,font,(pi/2,0,0))
    # Tubular exterior veneer and the inset rolled front panel.
    slab('Routed veneer',0,0,52.6,164,65,97,walnut,8.4)
    slab('Back gasket',0,31.5,52.7,151,5.5,85,ink,2.7)
    slab('Bakelite rear',0,33,52.7,149,5,83,walnut,2.35)
    slab('Brass binding',0,-30.7,52.6,155.6,7.85,89.35,gold,3.9)
    slab('Inset',0,-31.77,52.6,153.3,6.47,87.1,ink,3.18)
    slab('Ivory front',0,-32.58,52.6,152.45,5.99,86.27,enamel,2.96)
    for x in (-55,55):
        for y in (-19,19):
            disc(radio,'Rubber foot',(x,y,2.54),7,5.,ink,.87,False,40)
            band(radio,'Slip ring',(x,y,3.16),6.91,7.14,1.01,gold,.1,False,48)
    # Tensioned linen on top of a recessed speaker. These are interleaved fibres.
    gx,gz=-35.9,52.65
    slab('Speaker rim',gx,-35.25,gz,73.65,3.84,76.4,gold,1.88)
    slab('Speaker backing',gx,-36.2,gz,71.94,2.2,74.72,fabric,.92)
    disc(radio,'Speaker cone',(gx,-37.3,gz),33.95,.18,ink,.06)
    threads=[]
    for i in range(90):
        x=gx+(i-44.5)*.785
        threads.append([(x,-37.8,gz-36.66),(x,-37.8,gz+36.66)])
    bundle(radio,'Woven • warp',threads,warp,.252,False,2)
    for sel,mat in enumerate([weft,raw]):
        threads=[]
        for j in range(80):
            if (j%4==0)!=bool(sel):continue
            z=gz+(j-39.5)*.922
            threads.append([(gx+(i-89)*.3925,-37.93-.207*sin(pi*(i*.5+j)),z) for i in range(179)])
        bundle(radio,'Woven • weft',threads,mat,.236,False,1)
    slab('Enamel logo tablet',-36,-38.6,28.5,32.5,1.37,9.3,gold,.65)
    slab('Cloisonné',-36,-39.29,28.5,31.85,.52,8.64,ink,.25)
    label('Lumière',-36,28.8,7.25,-39.61,lettering,'georgiai.ttf')
    # Long-wave dial. The light and pointer are separate from the panel.
    slab('Dial bezel',37.4,-35.34,72.6,64.82,3.86,30.4,aged,1.9)
    slab('Dial rim',37.4,-35.91,72.6,64.2,3.45,29.84,light,1.7)
    slab('Dial gasket',37.4,-36.91,72.6,63,1.69,28.6,ink,.83)
    slab('Tuner • glass',37.4,-37.72,72.6,61.6,.65,27.2,glass,.32)
    for k in range(51):
        x=11.9+1.02*k
        major=k%5==0
        h=3.24 if major else 1.48
        slab('Tuner • graduations',x,-38.09,72.51+h*.5,.161 if major else .081,.053,h,lettering,.018)
        if major and k%10==0:label(str(88+int(k*.4)),x,78.62,3.33,-38.14,lettering,'arial.ttf')
    slab('Receiver • scale',37.4,-38.09,71.8,53,.06,.19,lettering,.02)
    label('F M',14.1,65.6,2.66,-38.15,lettering)
    label('S T E R E O',37.4,65.6,2.23,-38.15,lettering,'arial.ttf')
    label('MHz',60.5,65.6,2.63,-38.15,lettering,'arial.ttf')
    # The web player projects the moving needle and tuning light onto this glass.
    for i,(x,r,word) in enumerate([(19.6,9.55,'V O L U M E'),(52.9,13.1,'T U N I N G')]):
        z=36.1
        disc(radio,'Ring gasket',(x,-35.64,z),r+1.7,.96,aged,.4)
        disc(radio,'Escutcheon',(x,-36.29,z),r+1.36,1.35,gold,.34)
        disc(radio,'Rotary • boss',(x,-37.6,z),r+.21,2.55,ink,.5)
        disc(radio,'Rotary • shaft',(x,-42,z),r,9.4,gold,.7)
        paths=[]
        n=88 if i else 74
        for k in range(n):
            t=k/n*tau
            xx=x+(r-.03)*cos(t); zz=z+(r-.03)*sin(t)
            paths.append([(xx,-38.47,zz),(xx,-45.72,zz)])
        bundle(radio,'Knurling',paths,light,.158,False,2)
        band(radio,'Knob • raised bevel',(x,-46.68,z),r-1.56,r-.39,.825,light,.18)
        disc(radio,'Knob • inset ivory',(x,-46.78,z),r-1.39,.64,ivory,.27)
        disc(radio,'Knob • centred satin',(x,-47.09,z),r-2.45,.175,enamel,.078)
        label(word,x,18.01,2.36,-35.615)
        for k in range(11):
            a=(k-5)*.411
            disc(radio,'Knob • detent',(x+(r+3.35)*sin(a),-35.604,z+(r+3.35)*cos(a)),.305 if k%5 else .527,.08,typeink,.024,True,18)
    # Push switch and small jewel at the centre of the fascia.
    disc(radio,'Push • surround',(34.48,-35.81,28.4),3.06,1.06,aged,.3)
    disc(radio,'Push • red',(34.48,-36.56,28.4),2.69,1.36,red,.39)
    disc(radio,'Tally • rim',(34.48,-35.86,37.8),1.397,.81,gold,.23)
    disc(radio,'Tally • lamp',(34.48,-36.3,37.8),1.064,.69,lamp,.32)
    # Folded aluminium aerial with a telescoping ferrule.
    for x in (-61.,61.):
        disc(radio,'Aerial base',(x,12.9,101),4.4,1.8,aged,.24,False,42)
        disc(radio,'Aerial socket',(x,12.9,102.5),3.17,2.2,light,.29,False,42)
    for x,w,r,m in [(-55.,15.,3.41,aged),(-10.,80.,2.05,light),(41.,32.,1.75,gold),(61.,9.,2.6,aged),(66.,3.,2.77,light)]:
        o=disc(radio,'Telescoping aerial',(x,12.9,105.7),r,w,m,.24,False,48)
        o.rotation_euler.y=pi/2
    for x in (-66.,66.):
        for y in (-24.,24.):
            disc(radio,'Rear screw',(x,35.56,52.65+y),1.92,.45,aged,.19,True,32)
    control_reflections(radio,.85)
    return radio
