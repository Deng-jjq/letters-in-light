"""Construction tools. Model coordinates use millimetres with +Z up and the desk at Z=0."""
import bpy,math,os,sys,random
from math import sin,cos,sqrt,pi,radians,atan2,exp,tau,acos
from mathutils import Vector as V,Matrix,Quaternion,Euler
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
TEX=ROOT/'scene'/'textures'
D=bpy.data
C=bpy.context
S=C.scene
def lin(a): return a/12.92 if a<=.04045 else ((a+.055)/1.055)**2.4
def rgb(x):
    if isinstance(x,str):
        x=x.strip('#')
        return tuple(lin(int(x[i:i+2],16)/255) for i in (0,2,4))+(1.,)
    if isinstance(x,(list,tuple)): return tuple(x)+(1.,)*(4-len(x))
    return (x,x,x,1.)
def mix(a,b,t): return a*(1-t)+b*t
def sat(t): return max(0.,min(t,1.))
def smooth(a,b,t):
    k=sat((t-a)/(b-a))
    return k*k*(3.-2*k)
def ease(a,b,t):
    k=sat((t-a)/(b-a))
    return k*k*k*(10.+k*(-15.+6.*k))
def node(m,k,**props):
    o=m.node_tree.nodes.new('ShaderNode'+k)
    for k,v in props.items():setattr(o,k,v)
    return o
def con(m,u,v): m.node_tree.links.new(u,v)
def feeds(m,o,**kw):
    for k,v in kw.items():
        k=k.replace('_',' ')
        if type(v)==str:v=rgb(v)
        if hasattr(v,'is_output'):con(m,v,o.inputs[k])
        else:o.inputs[k].default_value=v
    return o
def shader(m,k,**kw):
    return feeds(m,node(m,k),**kw)
def material(name,col='ffffff',rough=.45,metal=0.,**props):
    m=D.materials.new(name);m.use_nodes=True
    p=principal(m)
    feeds(m,p,Base_Color=rgb(col),Roughness=rough,Metallic=metal,**props)
    return m
def control_reflections(parent,levels):
    """Suppress hot reflected highlights while keeping the direct view intact."""
    seen=set()
    for ob in parent.children_recursive:
        for slot in ob.material_slots:
            m=slot.material
            if not m or not m.use_nodes or m in seen:continue
            seen.add(m)
            p=principal(m)
            if not p:continue
            # A polarised bounce from paper and yarn is dimmer in a coated
            # lens. Diffuse bounces light the room at the original level.
            path=node(m,'LightPath')
            trace=mathnode(m,'MAXIMUM',path.outputs['Is Glossy Ray'],path.outputs['Is Transmission Ray'])
            trace=mathnode(m,'MAXIMUM',trace,path.outputs['Is Singular Ray'])
            value=mathnode(m,'MULTIPLY',trace,levels)
            socket=m.node_tree.nodes.get('Material Output').inputs[0]
            if not socket.links:continue
            original=socket.links[0].from_socket
            matte=shader(m,'BsdfDiffuse',Color='1a1218',Roughness=.91)
            finish(m,mix_shader(m,original,matte.outputs[0],value))
def principal(m):return m.node_tree.nodes.get("Principled BSDF")
def finish(m,out):con(m,out,m.node_tree.nodes.get('Material Output').inputs[0])
def tex(m,kind='Object'):
    return node(m,'TexCoord').outputs[kind]
def mathnode(m,op,a,b=0.,c=0.):
    n=node(m,'Math',operation=op)
    for i,v in enumerate((a,b,c)):
        if hasattr(v,'is_output'):con(m,v,n.inputs[i])
        else:n.inputs[i].default_value=v
    return n.outputs[0]
def vm(m,op,a,b):
    n=node(m,'VectorMath',operation=op)
    con(m,a,n.inputs[0])
    if hasattr(b,'is_output'):con(m,b,n.inputs[1])
    else:n.inputs[1].default_value=b
    return n.outputs[0]
def scalevec(m,v,scale):return vm(m,'MULTIPLY',v,scale)
def ramp(m,s,stops):
    cr=node(m,'ValToRGB')
    t=cr.color_ramp;t.interpolation='LINEAR'
    t.elements.remove(t.elements[1])
    for i,(x,c) in enumerate(stops):
        e=t.elements[0] if i==0 else t.elements.new(x)
        e.position=x;e.color=rgb(c)
    con(m,s,cr.inputs[0])
    return cr.outputs[0]
def noise(m,v,s=1,detail=2,rough=.55,dist=0):
    return shader(m,'TexNoise',Vector=v,Scale=s,Detail=detail,Roughness=rough,Distortion=dist).outputs[0]
def bump(m,s,d=.0001,k=.4,connect=True):
    b=shader(m,'Bump',Height=s,Distance=d,Strength=k)
    if connect:con(m,b.outputs[0],principal(m).inputs['Normal'])
    return b
def blend(m,a,b,t=.5,mode='MIX'):
    n=node(m,'MixRGB',blend_type=mode)
    for i,f in enumerate((t,a,b)):
        if hasattr(f,'is_output'):con(m,f,n.inputs[i])
        elif i==0:n.inputs[i].default_value=f
        else:n.inputs[i].default_value=rgb(f)
    return n.outputs[0]
def mix_shader(m,a,b,t):
    n=node(m,'MixShader')
    if hasattr(t,'is_output'):con(m,t,n.inputs[0])
    else:n.inputs[0].default_value=t
    con(m,a,n.inputs[1]);con(m,b,n.inputs[2])
    return n.outputs[0]
def bitmap(m,file,uv=None):
    n=node(m,'TexImage',image=D.images.load(str(TEX/file),check_existing=True))
    if uv is not None:con(m,uv,n.inputs[0])
    return n.outputs[0]
def group(name,parent=None,loc=(0,0,0),rot=(0,0,0)):
    o=D.objects.new(name,None);S.collection.objects.link(o)
    o.empty_display_size=.01 if not parent else 5;o.parent=parent;o.location=loc;o.rotation_euler=rot
    return o
world=group('WINDOW • scale 1 : 1')
world.scale=(.001,)*3
def instance(name,data,m,par,loc=(0,0,0),rot=(0,0,0)):
    o=D.objects.new(name,data)
    S.collection.objects.link(o);o.parent=par;o.location=loc;o.rotation_euler=rot
    if m:data.materials.append(m)
    return o
def mesh(name,vs,fs,m,par,loc=(0,0,0),rot=(0,0,0),smooth=True,uv=None):
    data=D.meshes.new(name)
    data.from_pydata(vs,[],fs);data.update()
    if smooth:
        data.polygons.foreach_set('use_smooth',[True]*len(fs))
    if uv is not None:
        layer=data.uv_layers.new(name='coordinates')
        layer.data.foreach_set('uv',[a for l in data.loops for a in uv[l.vertex_index]])
    return instance(name,data,m,par,loc,rot)
def bevel(o,r,n=4):
    if not r:return o
    md=o.modifiers.new('Rounded edges','BEVEL');md.width=r;md.segments=n;md.limit_method='ANGLE';md.angle_limit=.6;md.harden_normals=True
    md=o.modifiers.new('Planar normals','WEIGHTED_NORMAL');md.keep_sharp=True
    return o
def box(par,name,loc,size,m,b=0,n=5,rot=(0,0,0)):
    x,y,z=[w*.5 for w in size]
    vs=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    fs=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return bevel(mesh(name,vs,fs,m,par,loc,rot,False),b,n)
def spin(par,name,loc,profile,m,N=128,front=True,close=True,sides=False):
    # profile from center back to perimeter and up, then from edge to front centre
    vs=[];fs=[]
    for r,z in profile:
        for i in range(N):
            a=i*tau/N
            vs.append((r*cos(a),r*sin(a),z))
    for j in range(len(profile)-(not close)):
        k=(j+1)%len(profile)
        for i in range(N):
            w=(i+1)%N
            fs.append((j*N+i,j*N+w,k*N+w,k*N+i))
    if sides:fs.extend((tuple(reversed(range(N))),tuple(range(len(vs)-N,len(vs)))))
    return mesh(name,vs,fs,m,par,loc,(pi/2 if front else 0,0,0))
def disc(par,name,loc,r,length,m,b=.12,front=True,N=128):
    b=min(b,length*.49,r*.25);h=length*.5
    profile=[(.001,-h),(r-b,-h)]
    for t in (pi/6,pi/3,pi/2):profile.append((r-b+b*sin(t),-h+b-b*cos(t)))
    profile.append((r,h-b))
    for t in (pi/6,pi/3,pi/2):profile.append((r-b+b*cos(t),h-b+b*sin(t)))
    profile.append((.001,h))
    return spin(par,name,loc,profile,m,N,front,False,True)
def band(par,name,loc,ri,ro,h,m,b=.08,front=True,N=192):
    b=min(b,h*.45,(ro-ri)*.45);w=h*.5
    return spin(par,name,loc,[(ri+b,-w),(ro-b,-w),(ro-b*.25,-w+b*.25),(ro,-w+b),(ro,w-b),(ro-b*.25,w-b*.25),(ro-b,w),(ri+b,w),(ri+.21*b,w-.21*b),(ri,w-b),(ri,-w+b)],m,N,front)
def grid(par,name,func,nx,ny,m,loc=(0,0,0),rot=(0,0,0),uv=False,reverse=False):
    vs=[];fs=[];uvs=[]
    for j in range(ny+1):
        for i in range(nx+1):
            x,y=i/nx,j/ny;vs.append(func(x,y))
            if uv:uvs.append((x,y))
            if i<nx and j<ny:
                a=j*(nx+1)+i
                q=(a,a+1,a+nx+2,a+nx+1);fs.append(q[::-1] if reverse else q)
    return mesh(name,vs,fs,m,par,loc,rot,True,uvs if uv else None)
def ball(par,name,loc,r,m,n=24):
    if type(r) in (int,float):r=(r,)*3
    return grid(par,name,lambda u,v:(r[0]*cos(u*tau)*sin(pi*v),r[1]*sin(u*tau)*sin(pi*v),-r[2]*cos(pi*v)),n,n//2,m,loc)
def bundle(par,name,paths,m,thick=.1,taper=False,facets=2):
    crv=D.curves.new(name,'CURVE');crv.dimensions='3D';crv.bevel_depth=thick;crv.bevel_resolution=facets;crv.use_fill_caps=True
    for item in paths:
        if type(item)==tuple: path,r=item
        else:path,r=item,1.
        sp=crv.splines.new('POLY');sp.points.add(len(path)-1)
        sp.points.foreach_set('co',[f for x in path for f in (*x,1.)])
        if taper or r!=1:sp.points.foreach_set('radius',[r*(1-.96*(j/(len(path)-1))**2 if taper else 1.) for j in range(len(path))])
    return instance(name,crv,m,par)
def solid(o,h):
    md=o.modifiers.new('Edge thickness','SOLIDIFY');md.thickness=h
    return o
def mot(o,key,frames):
    for frame,v in frames:
        setattr(o,key,v);o.keyframe_insert(data_path=key,frame=frame)
def key_shape(o,name,points,keys):
    if o.data.shape_keys is None:o.shape_key_add(name='Base')
    k=o.shape_key_add(name=name)
    k.data.foreach_set('co',[v for p in points for v in p])
    k.slider_min=-1.;k.slider_max=1.
    mot(k,'value',keys)
    return k
def text(par,name,content,m,loc,size,font=None,rot=(0,0,0),align='CENTER'):
    t=D.curves.new(name,'FONT')
    if font:
        p=str(Path('C:/Windows/Fonts')/font)
        if not D.fonts.get(font):D.fonts.load(p).name=font
        t.font=D.fonts.get(font)
    t.size=size;t.body=content;t.align_x=align;t.align_y='CENTER';t.resolution_u=5
    return instance(name,t,m,par,loc,rot)

