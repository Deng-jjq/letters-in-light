from core import *
def fresnel(name,color,ior,rgh):
    return material(name,color,rgh,IOR=ior,Transmission_Weight=1.,Specular_IOR_Level=.5)
def cast(o):
    if hasattr(o.cycles,'is_caustics_caster'):o.cycles.is_caustics_caster=True
    return o
def petal_material(i):
    m=material('Silk petal '+str(i), 'f4a39b',.49,Emission_Color='ffe9e4',Emission_Strength=.096,Subsurface_Weight=.06,Subsurface_Scale=.00062,Sheen_Weight=.142)
    v=tex(m,'UV');xyz=shader(m,'SeparateXYZ',Vector=v)
    cols=[['d9ca90','f1d7bf','f6a9ac','f8b0b3','ffdfdc'],['d5bb88','f2dfbd','ffb7b7','f8aaaa','ffdfd9'],['bfac76','edc6aa','f49599','f39c9f','ffc5bf']][i]
    s=noise(m,scalevec(m,v,(35,3,2)),1.,4)
    s2=noise(m,scalevec(m,v,(7,1.25,1.7)),1.3)
    z=mathnode(m,'ADD',mathnode(m,'MULTIPLY_ADD',s2,.24,-.12),xyz.outputs[1])
    blush=ramp(m,z,list(zip([.0,.18,.42,.79,1.02],cols)))
    streak=ramp(m,s,[(.29,'af655c'),(.65,'fffbe5')])
    flesh=blend(m,blush,streak,.215,'MULTIPLY')
    edge=ramp(m,xyz.outputs[0],[(0,1.),(.14,0.),(.800,.0),(1,.92)])
    col=blend(m,flesh,'fff1df',mathnode(m,'MULTIPLY',edge,.65))
    p=principal(m);con(m,col,p.inputs[0]);b=bump(m,s,.000155,.49)
    leaf=shader(m,'BsdfTranslucent',Color=col,Normal=b.outputs[0])
    finish(m,mix_shader(m,p.outputs[0],leaf.outputs[0],.48))
    return m
def stem_mat():
    m=material('Soft green stem','9c9f47',.585,Sheen_Weight=.22,Emission_Color='b3944b',Emission_Strength=.14)
    col=ramp(m,noise(m,scalevec(m,tex(m),(.63,.63,.06)),1.45,4),[(.12,'677338'),(.83,'cad080')])
    con(m,col,principal(m).inputs[0])
    finish(m,mix_shader(m,principal(m).outputs[0],shader(m,'BsdfTranslucent',Color='c2be68').outputs[0],.24))
    return m
def cubic(p,q,r,s,t):
    return p*(1-t)**3+q*(3*t*(1-t)**2)+r*(3*t*t*(1-t))+s*t*t*t
def build():
    upright=S.render.resolution_y>S.render.resolution_x
    vase=group('04   •   May tulips',world,(132,84,0) if upright else (157,64,0))
    glass=fresnel('Clear handblown vase','fcfffe',1.485,.012)
    water=fresnel('Water','fdfefe',1.333,.012)
    feeds(water,principal(water),Emission_Color='ffeccc',Emission_Strength=.034)
    profile=[(.03,1.5),(11,1.48),(17,.37),(20,.09),(21,.18),(22,.63),(23,1.8),(23.65,3.74),(23.85,5.9),(23.77,9.35),
            (23.66,23),(22.99,42.5),(19.03,60.5),(13.7,78.4),(10.9,94.52),(10.84,104.1),(11.44,112.52),(12.39,118.2),(13.1,121.17),(13.63,122.06),
            (13.62,122.52),(13.31,122.96),(12.87,123.06),(12.34,122.91),(12.12,122.63),(12.05,122.15),(11.86,121.58),(11.04,118.26),
            (10.08,112.4),(9.48,104.),(9.54,94.3),(12.32,78.2),(17.62,60.44),(21.61,42.53),(22.16,23),(22.1,12.06),(21.91,10.3),
            (21.4,8.77),(20.39,7.52),(18.4,6.9),(12.4,6.52),(.03,6.48)]
    from caustics import illuminate
    illuminate(vase,profile)
    carafe=cast(spin(vase,'Blown glass',(.0,.0,.0),profile,glass,160,False,False,True))
    sub=carafe.modifiers.new('Polished','SUBSURF');sub.render_levels=1
    cast(spin(vase,'Water • meniscus',(0,0,0),[(.03,6.42),(12.4,6.49),(18.4,6.83),(20.42,7.45),(21.55,8.72),(22.07,10.24),(22.2,11.98),(22.25,23),
        (21.64,42.56),(20.67,48.24),(20.42,48.64),(20.13,47.99),(19.41,47.65),(18.43,47.46),(.03,47.41)],water,160,False,False,True))
    for obj in vase.children:
        D.collections['Sill • specular bounce'].objects.link(obj)
    sun=next(o for o in S.objects if o.type=='LIGHT' and o.data.type=='SUN')
    if hasattr(sun.data.cycles,'is_caustics_light'):
        sun.data.cycles.is_caustics_light=True
        D.objects.get('Writing desk').cycles.is_caustics_receiver=True
    bubbles=fresnel('Air in water','ffffff',.751,.021)
    rng=random.Random(18)
    feeds(bubbles,principal(bubbles),Emission_Color='ffe9ca',Emission_Strength=.36)
    for i in range(62):
        z=rng.uniform(8.29,46.9);q=rng.uniform(pi*.9,2*pi)
        x,y=(21.92-.033*(z-12))*cos(q),(21.92-.033*(z-12))*sin(q)
        o=ball(vase,'Air bubble',(x,y,z),rng.uniform(.168,.53),bubbles,12)
        D.collections['Sill • specular bounce'].objects.link(o)
        o.visible_shadow=False
    # Retain the same bloom cut regardless of the number of bubbles.
    rng=random.Random(18)
    for _ in range(54*3):rng.random()
    stem=stem_mat()
    petals=[petal_material(n) for n in range(3)]
    # Each stem is supported by the mouth of the vase. The weighted bloom lags the gust.
    samples=[
      ((-11,1,6.46),(4,1,122),(6,2,142),(12,6,152),(18,7,157),(.396,.02,.913),1.03),
      ((14,8,7.04),(-4,4,122),(-9,4,144),(-21,2,157),(-42,1,147),(-.98,-.13,-.095),.94),
      ((-4,-15,7.2),(-3,-5,122),(-1,-12,145),(13,-21,145),(27,-22,121),(.604,-.495,-.692),.996)]
    for idx,(base,start,q1,q2,end,axis,s) in enumerate(samples):
        base,start,q1,q2,end,axis=map(V,(base,start,q1,q2,end,axis))
        lower=[cubic(base,base+V((0,0,23)),start-(q1-start).normalized()*16,start,j/35) for j in range(36)]
        rod=bundle(vase,'Stem • under glass',[lower],stem,1.64,False,5)
        D.collections['Sill • specular bounce'].objects.link(rod)
        upper=group('Stem • lever '+str(idx+1),vase,start)
        path=[cubic(start,q1,q2,end,j/39)-start for j in range(40)]
        bundle(upper,'Stem • arch',[path],stem,1.64,False,5)
        if idx==1:
            # A slim, folded upper leaf follows the same support and air as the flower.
            def blade(u,v):
                a,b,c,d=V((1,1,-8)),V((-6,3,13)),V((-21,0,41)),V((-42,0,43))
                w=max(.0005,sin(v*pi))**.51*(2*u-1)
                p=cubic(a,b,c,d,v)+V((.94*w,5.8*w,1.16*w**2+w*.5))
                return p
            grid(upper,'Spring leaf',blade,12,27,stem)
        pivot=group('Bloom angle',upper,end-start)
        head=group('Tulip',pivot);head.rotation_euler=axis.to_track_quat('Z','Y').to_euler()
        head.scale=(s,)*3
        ball(head,'Sepal',(0,0,2.8),(5,5,5.1),stem)
        mot(upper,'rotation_euler',[(f,(.023*sin(f*.039+idx*2.3),-.046*sin(f*.045+.5*idx)-.034*sin(f*.094+.87*idx),.018*cos(f*.056-idx*.2))) for f in range(-5,401,5)])
        mot(pivot,'rotation_euler',[(f,(.025*sin((f-5)*.039+idx),-.048*sin((f-5)*.045+.5*idx),.012*cos(f*.06))) for f in range(-5,401,5)])
        for j in range(6):
            a=(.16,2.25,4.35,1.205,3.30,5.40)[j]+idx*1.37
            wide=[1.23,1.21,1.26,1.24,1.29,1.217][j]
            spread=(1.065-j*.069)*rng.uniform(.95,1.015)
            h=rng.uniform(34.9,38.7)+j*.89
            curl=rng.uniform(-.64,.55)
            def surface(u,t):
                x=u*2-1.0
                w=wide*(.076+.924*(max(.0,sin(pi*(t**1.39)))**.423))
                end=t*(1.-.023*x*x*rampval(t))
                angle=a+x*w+.067*t*x*x+.075*sin(t*4+a)
                r=(3.34+12.62*(sin(end*pi*.80))**.77+1.548*end**2)*spread
                r+=.97*x*x*w+.301*end*x*w+1.116*curl*t*t+.095*sin(17*x+j)*w*t+.265*cos(9*x+a)*w*t**4
                return r*cos(angle),r*sin(angle),h*end+.19*sin(10*u+j)*w*t**6+1.04*curl*x*w*t*t
            def rampval(t):return smooth(.25,1.,t)
            o=grid(head,'Petal impasto',surface,22,28,petals[(idx+j+(j>3))%3],uv=True)
            # Folds and the lip are actual surfaces, with a diffuse/transmissive layer.
            solid(o,.046)

