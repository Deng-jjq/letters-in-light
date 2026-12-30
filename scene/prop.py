"""A stationary 121 mm instant camera. Front lens index is the mount for the album dial."""
from core import *
from track import ANG, RIM
def brushed(name,color,rough=.24,metal=.84,coat=.063):
    m=material(name,color,rough,metal,Coat_Weight=coat,Coat_Roughness=.155,Anisotropic=.18)
    v=tex(m)
    r=noise(m,scalevec(m,v,(.39,1,7.91)),1.2,2,.54,.15)
    con(m,ramp(m,r,[(.15,rough*.907),(.81,rough*1.142)]),principal(m).inputs['Roughness'])
    bump(m,r,.000006,.056)
    return m
def grain_line(m,coords,scale,aspect):
    cells=node(m,'TexVoronoi',feature='DISTANCE_TO_EDGE')
    feeds(m,cells,Vector=scalevec(m,coords,aspect),Scale=scale)
    return ramp(m,cells.outputs[0],[(0,.022),(.043,.41),(.103,.65),(.258,.94),(.36,1.)])
def hide():
    # Milled calf leather. The large creases have a different direction and
    # relief from the fine pores and from the broad variation in the dye.
    m=material('Blush • grained hide','e0aca7',.52,.02,Sheen_Weight=.072,Coat_Weight=.041,Coat_Roughness=.33)
    v=tex(m)
    wav=shader(m,'TexNoise',Vector=v,Detail=4,Scale=.324,Roughness=.612,Distortion=.55)
    vv=vm(m,'ADD',v,scalevec(m,wav.outputs[1],(1.91,1.9,1.67)))
    wide=grain_line(m,vv,.422,(.79,1.08,1.24))
    pebble=grain_line(m,vv,.934,(1.,1.,.86))
    pores=noise(m,v,7.14,2,.68)
    ht=blend(m,blend(m,wide,pebble,.39),pores,.142)
    dye=ramp(m,ht,[(.1,'b67d76'),(.32,'dd9e98'),(.57,'e5aaa5'),(.94,'f9c7c2')])
    worn=ramp(m,noise(m,v,.094,4,.58),[(.2,'ce8f92'),(.86,'ffd1c4')])
    con(m,blend(m,dye,worn,.18),principal(m).inputs[0])
    con(m,ramp(m,ht,[(.084,.64),(.7,.42),(.93,.386)]),principal(m).inputs['Roughness'])
    bump(m,ht,.000216,.81)
    return m
def turned():
    m=material('Circular satin finish','d5c3b1',.308,.78,Coat_Weight=.09,Coat_Roughness=.24)
    xy=scalevec(m,tex(m),(1,1,0))
    length=node(m,'VectorMath',operation='LENGTH')
    con(m,xy,length.inputs[0])
    line=mathnode(m,'SINE',mathnode(m,'MULTIPLY',length.outputs[1],39.25))
    height=mathnode(m,'MULTIPLY_ADD',line,.25,.51)
    con(m,ramp(m,height,[(.19,.265),(.82,.42)]),principal(m).inputs['Roughness'])
    bump(m,height,.000016,.65)
    return m
def ridges(par,center,r,h,d,count,m,front=True,name='Knurl',w=.57):
    vs=[];fs=[]
    for i in range(count):
        a=tau*i/count
        off=len(vs)
        for s in (-1,1):
            for radius,sign in ((r-d,-1),(r,-.69),(r,.69),(r-d,1)):
                u=a+sign*w*pi/count
                vs.append((radius*cos(u),radius*sin(u),s*h*.5))
        fs.extend(tuple(off+k for k in q) for q in ((0,1,5,4),(1,2,6,5),(2,3,7,6),(0,3,2,1),(4,5,6,7)))
    return mesh(name,vs,fs,m,par,center,(pi/2 if front else 0,0,0),False)
def camera(clockwise=False):
    cam=group('01   •   The instant camera',world,rot=(0,0,ANG))
    leather=hide()
    gold=brushed('Warm champagne','c5ae92',.265,.855)
    light=brushed('Polished highlight','f4e4d2',.18,.905)
    satin=brushed('Blushed champagne • matte','c9b9a6',.326,.79)
    polished=turned()
    dark=brushed('Bezel recess','3c332b',.308,.715)
    steel=brushed('Steel','c2bcbc',.205,.87)
    black=material('Black anodised','181520',.27,.46)
    rubber=material('Film slot flocking','110e12',.62)
    ink=material('Etched numerals','493d3a',.48,.26)
    pearl=material('Ivory enamel','eaded3',.32,.17,Emission_Color='fff0e5',Emission_Strength=.059)
    enamel=material('Rose enamel','faafba',.27,.32,Emission_Color='ffc0cc',Emission_Strength=.18)
    def B(name,loc,size,mat,r,n=6):return box(cam,name,loc,size,mat,r,n)
    cover=B('Leather bound shell',(-.4,0,63.35),(127.8,39.3,126.38),leather,8.4,16)
    frame=B('Satin top and base plates',(-.4,0,63.31),(126.3,36.2,126.6),satin,7.65,14)
    # A real recess for the light path. The wrapped shell and the plates would
    # otherwise sit right between the inner crown and the shutter.
    bore=disc(cam,'Optical chamber • cutter',(13,-14,53),20.2,35,rubber,.17,True,128)
    bore.hide_render=True
    bore.hide_set(True)
    bore.display_type='WIRE'
    for piece in [cover,frame]:
        md=piece.modifiers.new('Film chamber','BOOLEAN')
        md.operation='DIFFERENCE';md.solver='EXACT';md.object=bore
    spine=group('Instrument panel',cam,(-3.34,0,0))
    def B(name,loc,size,mat,r,n=7):return box(spine,name,loc,size,mat,r,n)
    B('Bronze seam',(-43.44,0,63.32),(32.47,40.39,126.48),brushed('Panel join','746058',.28,.55),5.57)
    B('Brushed instrument spine',(-43.46,0,63.3),(31.96,40.77,126.6),satin,5.57,12)
    for z in (7.5,121.2):B('Spine hairline',(-27.85,-18,z),(.36,1.1,6),gold,.15)
    box(cam,'Top lip',(12.3,1,126.65),(71,11.4,1.15),gold,.55)
    box(cam,'Film exit surround',(12.3,1,127.22),(67.5,8.5,.66),light,.31)
    box(cam,'Felt bed',(12.3,1,127.47),(65.2,6.4,.45),rubber,.2)
    box(cam,'Slot',(12.3,1,127.69),(64.7,2.68,.09),dark,.04)
    box(cam,'Film seal',(12.3,1,127.73),(64.3,2.32,.09),black,.04)
    B('Flash outer rim',(-43,-20.63,102.3),(22.25,3.1,18.52),gold,1.51)
    B('Flash gasket',(-43,-21.55,102.3),(21.1,3.27,17.44),black,1.59)
    B('Flash • brushed trim',(-43,-22.02,102.3),(19.45,2.61,15.91),steel,1.26)
    B('Flash • shadow gap',(-43,-22.5,102.3),(18.01,1.78,14.57),dark,.83)
    lamp=material('Pearl reflector','fff4e3',.29,.46,Emission_Color='f9e6cd',Emission_Strength=.46)
    mirror=material('Mercury backing','a09a95',.193,.92)
    B('Flash • reflector',(-43,-23.17,102.3),(17.52,.56,14.17),steel,.25)
    B('Flash tube',(-43,-23.48,102.3),(15.58,.27,5.68),lamp,.13)
    for i in range(-11,12):
        B('Diffuser grille',(-43+i*.718,-23.61,102.3),(.175,.33,13.83),lamp,.134,3)
    for j in range(-5,6):
        B('Diffuser fresnel',(-43,-23.78,102.3+j*1.189),(17.14,.23,.189),mirror,.089,3)
    flashglass=material('Tempered flash cover','f5fbff',.12,Transmission_Weight=1.,IOR=1.524,Coat_Weight=.22,Coat_Roughness=.085)
    B('Flash • glass',(-43,-24.21,102.3),(17.95,.64,14.28),flashglass,.305)
    def knob(label,x,y,z,r,h,kind='front',mode=False):
        root=group(label,spine,(x,y,z),(0,0,0) if kind=='front' else ((-pi/2,0,0) if kind=='top' else (0,0,-pi/2)))
        def disk(rr,at,sz,mat,b=.12):return disc(root,label,(0,-at,0),rr,sz,mat,b)
        disk(r+.13,.25,.65,dark,.14);disk(r-.84,.64,.53,rubber)
        disk(r-.59,.79+.5*h,h,dark,.25)
        ridges(root,(0,-.77-.5*h,0),r-.15,h-.54,.63,int(r*6.17),gold)
        disk(r-.24,h+.64,.42,light)
        disk(r-.63,h+.85,.4,polished)
        band(root,'Chamfer',(0,-h-1.043,0),r-1.1,r-.94,.05,gold,.02)
        if mode:
            for i,s in enumerate(['A','B','M','S','30','60','125','250']):
                a=i*tau/8
                text(root,'Mode engravings',s,ink,((r-3.44)*sin(a),-h-1.07,(r-3.44)*cos(a)),3.33,'calibrib.ttf',(pi/2,0,-a)).rotation_euler=(pi/2,a,0)
            disk(4.69,h+1.047,.05,light,.017)
            disk(4.5,h+1.089,.045,polished,.015)
            disk(1.96,h+1.13,.095,dark,.04)
            disk(1.58,h+1.184,.05,steel,.016)
    knob('Top • mode dial',-42,0,126.47,13.56,6.2,'top',True)
    knob('Range dial',-60.28,0,83,9.97,4.9,'side')
    knob('Meter trim',-43,-20.23,29,8.82,3.48)
    for i in range(16):
        a=tau*i/16
        disc(spine,'Scale',(-43+10.52*sin(a),-20.4,29+10.52*cos(a)),.289 if i else .6,.07,ink,.02,N=20)
    disc(cam,'Release socket',(-19,-3.6,126.63),5.93,1.38,dark,.29,False)
    disc(cam,'Shutter button',(-19,-3.6,127.62),5.26,1.75,steel,.56,False)
    disc(cam,'Shutter inset',(-19,-3.6,128.48),4.28,.15,light,.074,False)
    disc(spine,'Exposure control',(-43,-20.78,77.05),8.65,1.36,black,.38)
    disc(spine,'Exposure control chamfer',(-43,-21.07,77.05),8.03,1.39,light,.28)
    disc(spine,'Exposure button',(-43,-22.08,77.05),7.18,1.82,polished,.55)
    B('Sensor bezel',(-43,-20.31,53.6),(3.35,1.58,5.92),light,.78)
    B('Meter',(-43,-20.6,53.6),(2.58,1.25,5.33),black,.6)
    for sign in (-1,1):
        cap=group('Strap lug',cam,(sign*63.41-.4,-1.5,13.5),(0,0,sign*pi/2))
        disc(cap,'Socket',(0,0,0),2.66,.53,dark)
        band(cap,'Eyelet',(0,-.25,0),1.68,2.65,.54,gold,.15)
        disc(cap,'Inside',(0,-.26,0),1.66,.22,black)
    # The mount is built in increasing axial distances from the film plane.
    lens=group('Optical axis',cam,(13,0,53))
    def mount(z,ri,ro,w,mat,b=.12,name='Barrel'):
        return band(lens,name,(0,-z,0),ri,ro,w,mat,b,N=256)
    mount(19.5,24.9,39.55,1.04,dark)
    mount(20.2,24.7,39.45,1.2,light,.32)
    mount(21.55,24.6,38.94,1.82,satin,.23)
    mount(22.42,24.55,38.64,.45,dark,.08)
    mount(23.74,24.4,38.62,2.3,gold,.38)
    mount(27.94,24.3,38.15,6.83,dark,.29)
    ridges(lens,(0,-27.94,0),38.72,6.24,.653,155,light,name='Diamond cut grip',w=.54)
    mount(32.14,24,38.55,1.72,gold,.47)
    mount(33.08,24,38.1,.61,light,.29)
    mount(33.33,25,37.76,.68,satin,.2)
    mount(33.69,37.23,37.44,.09,light,.04)
    mount(33.67,25,34.71,.17,ink,.07)
    mount(35.99,24.3,34.2,4.45,gold,.49)
    mount(37.47,24.1,34.18,.28,light,.079)
    mount(38.55,25,33.82,1.28,light,.32)
    mount(39.53,25,33.45,1.5,satin,.35)
    mount(40.27,25,32.8,.21,gold,.079)
    mount(40.41,30.71,32.23,.18,dark,.073)
    mount(40.47,30.9,32,.164,gold,.074)
    mount(40.31,25,30.1,.3,light,.13)
    mount(40.57,24,29.88,.42,dark,.15)
    mount(41.03,24,29.61,1.14,black,.26)
    mount(41.34,24,28.96,.75,ink,.16)
    mount(41.57,24,28.67,.53,black,.18)
    mount(41.74,24,27.6,.46,dark,.16)
    mount(41.84,23.68,27,.32,black,.14,'Aperture scale')
    for r in (24.18,24.64,26.59):
        mount(42.01,r,r+.055,.02,dark,.007)
    # The 12 labels repeat nine times. Advancing two full groups places the
    # unique rose enamel witness at twelve o'clock just before the live dial.
    index=-24 if clockwise else 0
    witness_angle=tau*index/108
    values=['2.8','4','5.6','8','11','16','22','∞','1.2','1.4','1.8','2']
    for i in range(-54,54):
        a=tau*i/108
        tx=text(lens,'Aperture lettering',values[i%12],enamel if i==index else pearl,(25.938*sin(a),-42.018,25.938*cos(a)),.541,'calibrib.ttf',(pi/2,a,0))
    def etch(count,lo,hi,step,m,major=False):
        vs=[];fs=[]
        for i in range(count):
            if major and i%5!=0:continue
            a=tau*i/count;w=step/lo*.5
            idx=len(vs)
            for r,s in ((lo,-1),(hi,-1),(hi,1),(lo,1)):
                vs.append((r*sin(a+s*w),-42.021-major*.004,r*cos(a+s*w)))
            fs.append((idx,idx+1,idx+2,idx+3))
        mesh('Index ticks',vs,fs,m,lens,smooth=False)
    etch(540,26.36,26.52,.021,pearl);etch(540,26.2,26.52,.038,pearl,True)
    box(lens,'Witness • 2.8',(26.30*sin(witness_angle),-42.04,26.30*cos(witness_angle)),(.093,.028,.451),enamel,.01,rot=(0,witness_angle,0))
    mount(41.1,23.2,24.1,1.8,black,.18)
    for i in range(8):mount(40.72-i*.51,22.91-i*.31,23.98-i*.3,.69,dark if i in (2,6) else black,.22)
    mount(33.9,19,23,6.9,rubber,.5)
    def element(name,R,center,sag,ior,tint,rgh,coat,back,film):
        # The radii of the two spherical surfaces are independent. Distinct
        # centres create the moving, nested virtual images of the room.
        glass=material(name,tint,rgh,Transmission_Weight=1,IOR=ior,Coat_Weight=coat,Coat_IOR=1.34,Coat_Roughness=.031,Coat_Tint='ebd3e7')
        p=principal(glass)
        if 'Thin Film Thickness' in p.inputs:
            p.inputs['Thin Film Thickness'].default_value=film
            p.inputs['Thin Film IOR'].default_value=1.428
        def arc(s,u):
            rad=(R*R+s*s)/(2*abs(s))
            return math.copysign(rad-sqrt(max(.0,rad*rad-(R*u)**2)),s)
        profile=[]
        for j in range(69):
            t=j/68.
            profile.append((max(.001,R*t),back[0]-arc(back[1],t)))
        for j in range(68,-1,-1):
            t=j/68.
            profile.append((max(.001,R*t),center-arc(sag,t)))
        return spin(lens,name,(0,0,0),profile,glass,288,True,False,True)
    element('Coated front meniscus',22.81,44.71,7.22,1.519,'f7efea',.015,.064,(40.5,3.79),128)
    focus_a=element('Flint • interior reflection',20.54,36.73,5.87,1.68,'fff0dc',.017,.086,(28.27,-1.18),217)
    focus_b=element('Inner crown',16.58,27.735,5.26,1.534,'ebe2fd',.017,.081,(21.32,-.65),269)
    # An internally focused doublet travels on its own rail, without
    # disturbing the registration of the engravings or the outer barrel.
    for glass in (focus_a,focus_b):
        mot(glass,'location',[(f,(0,d,0)) for f,d in [(0,.27),(135,.27),(176,.56),(215,.44),(245,.07),(269,.02),(330,.02)]])
    for j in range(6):mount(23-j*1.46,15.9-j*.94,20.5,1.8,black,.43)
    # Nine pivoting blades meter the bright patch on the leather. At full
    # aperture the entrance pupil corresponds to the 2.8 witness.
    blade=brushed('Blackened iris leaves','594c49',.395,.51)
    lip=material('Burnished blade edges','716058',.57,.178,Emission_Color='ffedd8',Emission_Strength=.023)
    feeds(blade,principal(blade),Emission_Color='a28478',Emission_Strength=.084)
    for j in range(9):
        ang=j*tau/9
        def polar(a,r,z):return (r*sin(a),-z,r*cos(a))
        pin=V(polar(ang-.712,18.84,15.2))
        leaf=group('Metered iris • '+str(j+1),lens,pin)
        mot(leaf,'rotation_euler',[(f,(0,d,0)) for f,d in [(0,.066),(128,.066),(158,.083),(177,.106),(188,.104),(214,.067),(246,.019),(268,0),(330,0)]])
        def contour(u,t):
            angle=ang+u*.858-.746*t
            radius=4.98-.26*sin(u*pi)+13.95*t
            return V(polar(angle,radius,15.97-.65*u-.74*t))-pin
        grid(leaf,'Iris leaf',contour,21,14,blade)
        bundle(leaf,'Iris edge',[[contour(i/21,0) for i in range(22)]+[contour(1,i/13) for i in range(1,14)]],lip,.022,False,1)
    mount(9.93,6.45,20.1,6.39,rubber)
    mount(19.57,10.73,11.63,.47,dark,.196)
    mount(19.84,10.94,11.065,.16,gold,.075)
    mount(18.98,9.91,11.4,.35,black,.14)
    disc(lens,'Rear cell',(0,-4,0),24.42,2.2,rubber)
    # The two maker's marks live on the lower retaining ring, outside the
    # engraved witness that aligns with the live dial.
    lettering=material('Ivory index inlay','d4c4b0',.44,.21,Emission_Color='f7e2cd',Emission_Strength=.06)
    for label,center in [('INSTANT   1:2.8   f = 60 mm',pi*.745),('LETTERS  IN  LIGHT',pi*1.245)]:
        for j,char in enumerate(label):
            if char==' ':continue
            a=center-(j-(len(label)-1)*.5)*.0446
            tx=text(lens,'Retaining ring engraving',char,lettering,(28.154*sin(a),-41.854,28.154*cos(a)),1.475,'calibri.ttf',(pi/2,a+pi,0))
    if clockwise:
        # Move only the collar. The body, glass and reflections stay in world
        # space. The last few degrees ease into the mechanical stop.
        barrel=group('Clockwise • aperture collar',lens)
        names=('Aperture scale','Index ticks','Aperture lettering','Retaining ring engraving',
               'Witness • 2.8','Diamond cut grip')
        for ob in list(lens.children):
            if ob.name.startswith(names):ob.parent=barrel
        # The painted index is legible even before the numerals resolve.
        # Carry it along with the milled ring, separate from the fixed glass.
        rose=material('Rose gold • index','ffa68b',.24,.49,Emission_Color='ffcab7',Emission_Strength=.28)
        flag=group('Index recess',barrel,(0,0,0),(0,witness_angle,0))
        spot=mesh('Inset pointer',[(-.50,-42.09,27.58),(.50,-42.09,27.58),(0,-42.09,26.79)],[(0,2,1)],rose,flag)
        solid(spot,.027)
        for sign in (-1,1):
            bundle(flag,'Gold hairline',[[(27.39*sin(sign*(.029+.112*j/44)),-42.062,27.39*cos(.029+.112*j/44)) for j in range(45)]],rose,.052,True,2)
        mot(barrel,'rotation_euler',[(f,(0,-witness_angle*(.80*smooth(228,295,f)+.20*ease(273,312,f)),0))
                                    for f in range(228,314,2)])
    return cam
