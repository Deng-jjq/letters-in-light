from core import *
def daylight():
    # World light fills the shadow like a pale sky. A window, a bounce and a sun share the same temperature.
    S.world=D.worlds.new('Spring afternoon');S.world.use_nodes=True
    bg=S.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value=rgb('e4edf8');bg.inputs[1].default_value=.275
    def light(name,kind,pos,power,color,width=0,h=0,target=(0,0,60)):
        data=D.lights.new(name,kind)
        o=instance(name,data,None,None,V(pos)*.001)
        o.rotation_euler=(V(target)-V(pos)).to_track_quat('-Z','Y').to_euler()
        data.energy=power;data.color=rgb(color)[:3]
        if kind=='SUN':data.angle=radians(width)
        else:data.shape='RECTANGLE';data.size=width*.001;data.size_y=h*.001
        return o
    light('Skylight • cool','AREA',(205,186,411),1.22,'daeafe',650,380)
    light('Cream wall bounce','AREA',(-395,-382,348),.68,'fff1e5',525,680)
    light('Rose wall bounce','AREA',(582,-140,244),.49,'ffede4',315,585)
    light('Sun • oak leaves','SUN',(725,915,1190),23.27,'ffedd9',.688)
    # A warm reflected patch, like the ripple of light through moving leaves outside.
    def sunpatch(name,pos,aim,angle,soft,power,radius):
        data=D.lights.new(name,'SPOT');data.energy=power
        o=instance(name,data,None,None,V(pos)*.001)
        o.rotation_euler=(V(aim)-V(pos)).to_track_quat('-Z','Y').to_euler()
        data.color=rgb('ffe3bc')[:3];data.spot_size=radians(angle);data.spot_blend=soft
        data.shadow_soft_size=radius*.001;data.specular_factor=.025;o.visible_glossy=False;o.visible_transmission=False
        return o
    pos=(294,-172,271)
    pat=sunpatch('Window bounce • face',pos,(17,-14,101),16,.96,2.2,3.5)
    # The broken beam passes through moving foliage. The film sees it mainly on the raised grain of the leather.
    pat.data.use_nodes=True
    src=node(pat.data,'TexCoord')
    dapple=noise(pat.data,src.outputs['Normal'],29,3,.54,.215)
    gobo=ramp(pat.data,dapple,[(.38,.009),(.532,.017),(.575,.76),(.64,3.1)])
    con(pat.data,gobo,pat.data.node_tree.nodes.get('Emission').inputs[0])
    mot(pat.data,'energy',[(0,5.93),(41,.71),(116,.18),(152,3.4),(176,5.86),(206,1.77),(232,.31),(269,.05)])
    mot(pat,'rotation_euler',[(f,(V((12+23*sin(f*.054+1),-15,94+18*sin(f*.062+.1)))-V(pos)).to_track_quat('-Z','Y').to_euler()) for f in range(0,401,7)])
    sunpatch('Touch of light • petals',(252,182,256),(152,50,142),51,.91,5.52,23.)
    lightspot=sunpatch('Glass foot',(199,145,125),(153,45,6),33,.94,9.2,2.6)
    lightspot.data.use_nodes=True
    lightspot.data.cycles.is_caustics_light=True
    sunpatch('Vase • reflected ledge',(131,143,103),(161,61,22),42,.88,3.04,15.)
    upright=S.render.resolution_y>S.render.resolution_x
    glass_receiver=D.collections.new('Sill • specular bounce')
    for i,(x,y,z,w,h,power) in enumerate(((108,138,90,11,127,.226),(219,119,67,5,134,.166),(199,122,142,79,4,.112),(142,83,212,6,9,.086),(104,5,98,3,21,.029))):
        o=light('Refracted light • sill '+str(i),'AREA',(x,y,z),power,'fff8ee',w,h,(161,62,47))
        o.visible_camera=False
        o.location+=V((-.029,.022,0)) if upright else V((-.004,.002,0))
        o.light_linking.receiver_collection=glass_receiver
    sunpatch('Sill reflected through the water',(180,149,180),(158,125,1),39,.93,2.62,9.)
    patterns=noise(lightspot.data,node(lightspot.data,'TexCoord').outputs['Normal'],10,2,.49,1.05)
    spots=ramp(lightspot.data,patterns,[(.19,.16),(.49,.56),(.64,2.2)])
    con(lightspot.data,spots,lightspot.data.node_tree.nodes.get('Emission').inputs[0])
    sunpatch('Honey rim',(71,-209,297),(-34,-332,227),39,.91,3.41,26)
    hairsoft=light('The window reflected on hair','AREA',(81,-248,297),.87,'ffe4c2',159,260,(-98,-359,228))
    hairsoft.visible_glossy=False
    hairsoft.visible_transmission=False
    hairsoft.data.specular_factor=0.0
    fill=light('Pale wall • shoulder','AREA',(-42,-683,408),.366,'fff4e5',495,450,(-117,-381,221))
    fill.visible_glossy=False
    fill.visible_transmission=False
    # A second off-screen window is reflected by the optical surfaces as the viewer arcs in.
    white=material('Window reflected in front glass','ffe9e1',.32,Emission_Color='ffe4ce',Emission_Strength=3.86)
    blue=material('Sky reflected in glass','a6c6ff',.3,Emission_Color='ffdec2',Emission_Strength=3.93)
    rose=material('Late reflected light','f4a7a7',.3,Emission_Color='f4c4b0',Emission_Strength=2.79)
    def catch(par,name,loc,size,m):
        o=box(par,name,loc,size,m,0);o.visible_camera=False;o.visible_shadow=False;o.visible_diffuse=False;o.visible_transmission=False
        return o
    # A second window outside the camera frustum. The glazing has variable
    # luminance across its height, plus the diffuse reflection of the garden.
    win=group('Studio • off axis reflection of panes',world,(1195,-696,492),(.0,-.109,1.057))
    for j,(low,high,pow_) in enumerate([
           ('664130','f7af5d',7.48),('ffc193','ffc7ab',8.06),('ffc0ca','ffd7e8',10.33),('afadd3','696b9c',5.12)]):
        pane=material('Window • reflected sky',low,.62,Emission_Strength=pow_)
        v=tex(pane,'Generated')
        h=shader(pane,'SeparateXYZ',Vector=v).outputs[2]
        tint=ramp(pane,h,[(.01,low),(.98,high)])
        val=tex(pane,'Object')
        flecks=noise(pane,val,.0136,3,.61,.126)
        boughs=ramp(pane,flecks,[(.125,.05),(.417,.095),(.559,.66),(.67,1.)] if j==0 else [(.19,.21),(.34,.374),(.6,.997)])
        shift=ramp(pane,node(pane,'ObjectInfo').outputs['Random'],[(0,.55),(1,1.05)])
        tint=blend(pane,blend(pane,tint,boughs,.86 if j<2 else .26,'MULTIPLY'),shift,.84,'MULTIPLY')
        con(pane,tint,principal(pane).inputs['Emission Color'])
        con(pane,tint,principal(pane).inputs['Base Color'])
        for i in range(5):
            catch(win,'Window • pane',((i-2.29)*187,0,(j-1)*237),(168,9,214),pane)
    sash=material('Sun strip reflected in glass','fff5d3',.38,Emission_Color='ffe3b5',Emission_Strength=9.2)
    catch(win,'Thin bevel • opening',(8,4,-128),(727,16,7.3),sash)

    # Matte below the lens axis flags the indirect floor reflection. The
    # iris remains visible behind the reflections on the front element.
    shade=material('Velvet • negative fill','27242a',.96,Specular_IOR_Level=.021,Emission_Color='deb996',Emission_Strength=.044)
    flag=group('Negative fill • optics',world,(72,-93,19),(0,0,.526))
    catch(flag,'Low flag',(0,0,-31),(219,2,101),shade)
    # A small flocked lens shade on three sides cuts flare from the floor.
    # Only reflections see the flags, as with the off-axis studio window.
    flags=group('Lens shade',world,(38,-44,53),(0,0,.525))
    catch(flags,'Flag • desk',(0,-4,-47),(146,72,1.35),shade)
    catch(flags,'Flag • left',(-78,-21,-3),(1.55,56,78),shade)
    catch(flags,'Flag • edge',(71,-18,-23),(1.35,56,72),shade)
    edge=group('Studio • highlight',world,(-489,-592,180),(0,0,-.56))
    catch(edge,'Silver strip #1',(0,0,40),(78,7,706),white)
    catch(edge,'Silver strip #2',(152,0,32),(18,7,604),rose)
    catch(edge,'Ribbon of skylight',(80,560,580),(225,390,9),white)
def room():
    daylight()
    desk=group('02   •   Window desk',world)
    wood=material('Walnut • satin lacquer','a07555',.42,Coat_Weight=.048,Coat_Roughness=.39,Specular_IOR_Level=.29)
    v=tex(wood,'Generated');im=bitmap(wood,'walnut.png',scalevec(wood,v,(1.9,1.71,1)))
    p=principal(wood)
    v=tex(wood)
    pore=noise(wood,scalevec(wood,v,(.18,2.66,1.02)),1,3,.55,.04)
    n=noise(wood,scalevec(wood,v,(.042,.92,.236)),.74,3,.61,.11)
    tint=blend(wood,im,n,.34)
    fibre=blend(wood,tint,pore,.21)
    base=shader(wood,'HueSaturation',Color=im,Saturation=.754,Value=.68).outputs[0]
    stain=ramp(wood,fibre,[(.17,'715b4c'),(.36,'c9b8a4'),(.59,'fffaf3')])
    con(wood,blend(wood,base,stain,.56,'MULTIPLY'),p.inputs['Base Color'])
    con(wood,ramp(wood,fibre,[(.13,.5),(.56,.34)]),p.inputs['Roughness'])
    bump(wood,fibre,.0004,.56)
    # The specular side of satin walnut is partially polarised. Keep the
    # colours on the desk and attenuate the reflection in coated camera glass.
    path=node(wood,'LightPath')
    polariser=shader(wood,'BsdfDiffuse',Color='302620',Roughness=.7)
    finish(wood,mix_shader(wood,p.outputs[0],polariser.outputs[0],mathnode(wood,'MULTIPLY',path.outputs['Is Glossy Ray'],.829)))
    top=box(desk,'Writing desk',(0,-32,-18),(1200,562,36),wood,4)
    top.visible_glossy=True
    box(desk,'Apron',(0,-276,-131),(1193,27,192),wood,2)
    for x in (-403,0,403):
        box(desk,'Drawer front',(x,-297,-97),(400,18,116),wood,2.43)
    desk=group('Window recess',world,(0,0,-13),(0,0,-.14))
    wall=material('Plaster','c7bca4',.86)
    bump(wall,noise(wall,tex(wall),1.33,2),.00025,.5)
    glint=shader(wall,'Emission',Color='faedd3',Strength=.465)
    finish(wall,mix_shader(wall,principal(wall).outputs[0],glint.outputs[0],node(wall,'LightPath').outputs['Is Transmission Ray']))
    box(desk,'Wall under sill',(0,302,-302),(2340,48,769),wall)
    oak=material('Painted ledge','bca591',.57)
    box(desk,'Ledge',(0,264,82),(2340,110,22),oak,2.5)
    walnut=material('Window rail','534e46',.42,Coat_Weight=.18)
    iron=material('Metal beading','332e2e',.34,.41)
    for z in (102,153,529):
        box(desk,'Window frame',(0,297,z),(1810,35,23 if z==102 else 13),walnut,1.5)
        box(desk,'Beading',(0,290,z+7.4),(1810,12,3.4),iron,1)
    for x in (-716,-207,379,808):
        box(desk,'Mullion',(x,314,539),(23,41,975),walnut,1.3)
    # Tangible leaves on multiple depth planes give real parallax, dappled light and natural bokeh.
    garden=group('Spring branches',world)
    sky=material('Haze beyond garden','d9e5dc',.65,Emission_Color='f5f6f0',Emission_Strength=.551)
    o=box(garden,'Haze',(-1500,3920,1100),(14200,5,5000),sky)
    o.visible_shadow=False;o.visible_diffuse=False
    rng=random.Random(5468)
    for layer in range(3):
        mats=[]
        for color in ['67796f','77816b','58655b','949879','586d61','b1af97','ffedc9']:
            m=material('Leaves • '+color,color,.74,Emission_Color=color,Emission_Strength=(.72,.83,.925)[layer] if color!='ffedc9' else 3.86)
            principal(m).inputs[0].default_value=tuple(a*.189 for a in rgb(color)[:3])+(1.,)
            mats.append(m)
        pts=[];faces=[];ix=[]
        def leaf(x,y,z,r,alpha,theta,shade):
            i=len(pts)
            d=V((x,y,z))
            u=V((cos(alpha),0,sin(alpha)))*r
            v=V((-sin(alpha)*cos(theta),sin(theta),cos(alpha)*cos(theta)))*r*.48
            pts.extend([d-u,d-u*.3+v,d+u*.5+v*.78,d+u,d+u*.4-v*.81,d-u*.3-v])
            faces.append(tuple(i+j for j in range(6)));ix.append(shade)
        for _ in range(198):
            x=rng.uniform(-1910,1440);y=2040+layer*650+rng.uniform(-194,268);z=rng.uniform(-810,821)
            col=rng.randrange(5)
            for j in range(153):
                leaf(x+rng.gauss(0,123),y+rng.gauss(0,44),z+rng.gauss(0,89),rng.uniform(6,24),rng.uniform(0,pi),rng.uniform(-1.6,1.6),col if rng.random()<.922 else rng.randrange(7))
        o=mesh('Garden • '+str(layer),pts,faces,None,garden,smooth=False)
        o.visible_shadow=False;o.visible_diffuse=False
        for m in mats:o.data.materials.append(m)
        o.data.polygons.foreach_set('material_index',ix)
        mot(o,'location',[(f,(7*sin(f*.023+layer),0,2.5*sin(f*.036+layer))) for f in range(0,401,10)])
    # Small gaps between the nearer branches reflect high sun into the
    # out-of-focus background. The bokeh comes from the camera aperture.
    glints=material('Flecks of sun • distant foliage','ffffea',.58,Emission_Color='ffe6b8',Emission_Strength=12.)
    toprng=random.Random(771)
    for j in range(84):
        loc=(toprng.uniform(-527,557),toprng.uniform(1127,1922),toprng.uniform(-206,628))
        ob=ball(garden,'Backlit buds',loc,toprng.uniform(1.6,5.3),glints,n=10)
        ob.visible_shadow=False;ob.visible_diffuse=False;ob.visible_glossy=False
    # A branch above the field of view breaks the sunlight.
    bark=material('Leaf shadows','474838',.56)
    rng=random.Random(501)
    for i in range(3):
        pts=[];faces=[]
        for j in range(65):
            a=rng.uniform(-462,480);b=rng.uniform(-402,390)
            for q in range(rng.randrange(8,19)):
                xx=a+rng.gauss(0,39);yy=b+rng.gauss(0,38);h=rng.uniform(4.6,17.6);p=rng.random()*pi
                idx=len(pts)
                for k in range(8):
                    x0=h*cos(pi*k/4);y0=h*.61*sin(pi*k/4)
                    pts.append((xx+x0*cos(p)-y0*sin(p),yy+y0*cos(p)+x0*sin(p),0.))
                faces.append(tuple(range(idx,idx+8)))
        o=mesh('Canopy shadows',pts,faces,bark,world,smooth=False)
        o.visible_camera=False;o.visible_glossy=False;o.visible_transmission=False;o.visible_diffuse=False
        mot(o,'location',[(f,(326+sin(f*.035+i)*17+4*sin(f*.068+i),478+5*sin(f*.026+i*3),552+i*29)) for f in range(0,401,8)])

