"""Bake directional material and light samples on the original scene geometry.
No viewport screenshots are used. All layers keep true 3D positions in millimetres.
"""
import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from scene import *
from itertools import product
import json
parser=argparse.ArgumentParser()
parser.add_argument('--samples',type=int,default=36)
parser.add_argument('--only',default='')
parser.add_argument('--mesh-only',action='store_true')
parser.add_argument('--redo',action='store_true')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
config(args.samples)
S.frame_set(0)
prepare();free()
raw=output/'bake'
raw.mkdir(exist_ok=True)
desk=D.objects['02   •   Window desk']
book=D.objects['03   •   The closed diary']
pen=D.objects['Fountain pen']
flowers=D.objects['04   •   May tulips']
radio=D.objects['LR-27']
obj=D.objects['01   •   The instant camera']
window=D.objects['Window recess']
curtain=D.objects['05   •   Afternoon breeze']
trees=D.objects['Spring branches']
def visible(root):
    return {o for o in root.children_recursive if o.type in ('MESH','CURVE','FONT','SURFACE') and o.visible_camera and not o.hide_render}
def angles(yaw,el):return [(a,b) for b in el for a in yaw]
def arc(yaw):return angles(yaw,[7,37])+[(-50,68),(15,75),(73,68),(10,89.97)]
# Different bakes for distant environment, cloth, timber, metal, glass, and paper.
cues={
'desk':(visible(desk),(0,-158,0),1210,3584,2530,[(0,90)],1),
'wall':(visible(window),(0,275,140),2390,2816,1220,[(-8,0)],1),
'air':(visible(curtain),(55,155,302),1600,3584,1536,[(-6,2)],1),
'book':(visible(book)-visible(pen),(76,-133,11),349,1256,1112,[(-44,22),(6,20),(64,22),(-41,50),(52,50),(0,90)],3),
'pen':(visible(pen),(378,-154,6),185,720,664,[(-35,26),(37,24),(1,90)],3),
'iris':(visible(obj),(5,-7,66),199,944,944,arc([-46,-5,30,72]),4),
'flowers':(visible(flowers),(149,70,98),246,712,900,arc([-62,-19,20,65]),4),
'radio':(visible(radio),(451,-7,54),222,1000,877,arc([-66,-15,20,63]),4),
'garden':(visible(trees),(0,284,140),2220,2160,1080,[(0,0)],1),
}
extras=['casement','east','west','legs','floor']
if not args.only or set(extras)&set(args.only.split(',')):
    import surround
    casing,side,legs,floor=surround.build()
    cues.update({
      'casement':(visible(casing),(0,258,470),3680,1960,1456,[(-8,0)],1),
      'east':(visible(side[0]),(-1820,-1390,490),4100,1440,1000,[(82,0)],1),
      'west':(visible(side[1]),(1510,-1540,490),4100,1440,1000,[(-98,0)],1),
      'legs':(visible(legs),(0,-239,-367),1480,1000,724,[(-56,12),(0,8),(56,12)],3),
      'floor':(visible(floor),(0,-949,-705),3850,1984,1540,[(0,90)],1)
    })
dg=C.evaluated_depsgraph_get()
actual={o for o in S.objects if o.visible_camera and not o.hide_render and o.type in ('MESH','FONT','CURVE','SURFACE')}
def geometry(name,objects):
    points=[];tri=[];n=0;counts=[]
    for ob in sorted(objects,key=lambda o:o.name):
        # The embroidery, ink, speaker weave and engraving are captured in
        # their surface radiance. Preserve only geometry affecting parallax.
        if ob.type=='FONT' or ob.name.startswith(('Woven','Type •','Needle','Graduation','Tuner • graduations','Knurling','Knob • detent','Backlit buds','Canopy shadows','Knurl','Air bubble','Index ticks','Flash • reflector','Diffuser','Diamond cut grip','Gilt','Foil •','Saddle stitches','Spring clip','Iris','Metered iris','Retaining','Tapered','Dial ticks','Etched','Fine foil','Silk stitches')):continue
        if name=='garden':continue
        if name=='iris' and (ob.type=='CURVE' or any(o in ob.name.lower() for o in ['inner crown','flint','cell','plano','element','achromat','focus group','doublet','concave','iris','diaphragm','blade','filter','baffle','leaf ','motif'])):continue
        if name=='book' and ob.type=='CURVE':continue
        if name=='flowers' and 'Blown glass' not in ob.name and ('Water' in ob.name or 'under glass' in ob.name):continue
        ev=ob.evaluated_get(dg)
        data=ev.to_mesh()
        if not data:continue
        data.calc_loop_triangles()
        v=np.empty(len(data.vertices)*3,np.float32)
        data.vertices.foreach_get('co',v)
        m=np.array(ob.matrix_world,dtype=np.float32)*1000
        v=v.reshape((-1,3))@m[:3,:3].T + m[:3,3]
        idx=np.empty(len(data.loop_triangles)*3,np.int32)
        data.loop_triangles.foreach_get('vertices',idx)
        ev.to_mesh_clear()
        if name=='air' and len(v)==253*109:
            v=v.reshape(109,253,3)[::3,::2].reshape((-1,3))
            a=(127*np.arange(36)[:,None]+np.arange(126)).ravel()
            idx=np.stack((a,a+1,a+128,a,a+128,a+127),axis=1)
        if not idx.size:continue
        vv=v.max(0)-v.min(0)
        if np.max(vv)<1.22 and name not in ('flowers','pen'):continue
        if name=='iris' and np.max(vv)<4.:continue
        counts.append([ob.name,len(idx)//3])
        points.append(v);tri.append(idx.reshape((-1,3))+n);n+=len(v)
    if points:
        verts=np.concatenate(points,0)
        tris=np.concatenate(tri,0)
        # Grid weld fine machine chamfers below a fraction of a screen pixel.
        step={'desk':.8,'iris':.69,'radio':.48,'air':.6,'book':.28,'pen':.22,'flowers':.48,'wall':.6}.get(name,.3)
        keys=np.rint(verts/step).astype(np.int32)
        _,retain,idx=np.unique(keys,axis=0,return_index=True,return_inverse=True)
        verts=verts[retain]
        vv=idx.ravel()[tris]
        tris=vv[(vv[:,0]!=vv[:,1]) & (vv[:,0]!=vv[:,2]) & (vv[:,1]!=vv[:,2])]
        verts=verts.astype('<f4');tris=tris.astype('<u4')
        print('GEOMETRY',name,len(verts),len(tris),verts.min(0),verts.max(0),flush=True)
        with open(raw/(name+'.mesh'),'wb') as fh:
            fh.write(np.array([len(verts),len(tris)],'<u4').tobytes())
            fh.write(verts.tobytes());fh.write(tris.tobytes())
        (raw/(name+'-stats.json')).write_text(json.dumps(sorted(counts,key=lambda p:-p[1]),ensure_ascii=False),encoding='utf8')
def shot(name,data):
    objects,p,span,w,h,views,cols=data
    geometry(name,objects)
    matches=[]
    S.render.image_settings.color_mode='RGBA'
    S.render.film_transparent=True
    cam.data.type='ORTHO'
    cam.data.ortho_scale=span*.001
    cam.data.dof.use_dof=False
    for o in actual:o.visible_camera=o in objects
    for i,(az,el) in enumerate(views):
        v,rot,_=pos(p,az,el,span)
        if name=='garden':
            cam.data.type='PERSP'
            cam.data.dof.use_dof=True
            cam.data.lens=28
            S.render.film_transparent=False
            # Defocused light beyond the real wooden sash.
            place(V((66,-940,228)),rot,1150,2.3,28)
        else:
            place(V(p)+rot.col[2]*2000,rot,2000,16)
        matches.append([[round(z,7) for z in axis] for axis in rot.col])
        if args.mesh_only:continue
        f=raw/(name+'-'+str(i)+'.png')
        if f.exists() and not args.redo:continue
        render(f,w,h)
    (raw/(name+'.json')).write_text(json.dumps(dict(centre=p,width=span,rx=w,ry=h,axes=matches,cols=cols)),encoding='utf8')
for name,data in cues.items():
    if not args.only or name in args.only.split(','):shot(name,data)
