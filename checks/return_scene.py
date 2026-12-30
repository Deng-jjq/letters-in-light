"""Open an embedded film file. Verify the book and export real screen-space hit targets."""
from pathlib import Path
from hashlib import sha256
from math import pi,dist,isfinite
import bpy,json,sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

root=Path(__file__).resolve().parents[1]
scene=bpy.context.scene
objects=scene.objects
cam=scene.camera
w,h=scene.render.resolution_x,scene.render.resolution_y
tall=h>w
assert (w,h) in [(1200,1600),(2560,1080)]
assert scene.frame_start==0 and scene.frame_end==392 and len(scene.timeline_markers)==8
assert not any(o.type=='FONT' for o in objects)
assert not bpy.data.libraries
embedded=set()
for i in bpy.data.images:
    if i.users and i.type!='RENDER_RESULT':
        assert i.packed_file and min(i.size)>0,i.name
        embedded.add(sha256(i.packed_file.data).digest())
for photo in ['sun.jpg','flowers.jpg']+[f'print{i}.jpg' for i in range(3,7)]:
    data=(root/'scene'/'textures'/photo).read_bytes()
    assert sha256(data).digest() in embedded,photo
assert len([o for o in objects if o.name.startswith('Emulsion ')])==6
assert not any(o.name.startswith('Silver halide') for o in objects)
assert len([o for o in objects if o.name.startswith('Tulip')])==3
assert cam.data.dof.use_dof
def corners(name):
    ob=objects[name]
    verts=ob.data.vertices
    points=[]
    # Print borders are 24x27 grids with UV increasing from the bottom left.
    assert len(verts)==25*28
    for idx in [25*27,25*28-1,24,0]:
        p=world_to_camera_view(scene,cam,ob.matrix_world @ verts[idx].co)
        assert p.z>0
        points.append([round(p.x,6),round(1-p.y,6)])
    return points

def project(m,xyz):
    p=world_to_camera_view(scene,cam,m@Vector(xyz))
    assert p.z>0
    return [round(p.x,5),round(1-p.y,5)]

marks={}
hits={}
stops=[(0,[6]),(68,[]),(124,[6,5]),(168,[4,3]),(212,[2,1]),(256,[]),(290,[])]
book=objects['03   •   Letters in light']
hinge=objects['Front hinge']
board=objects['Hinged board']
for f,indices in stops:
    scene.frame_set(f)
    targets={}
    for idx in indices:
        shape=corners('Border %02d'%idx)
        assert all(-.001<x<1.001 and -.001<y<1.001 for x,y in shape),(f,shape)
        targets[idx]=shape
    marks[f]=targets
    assert cam.data.dof.focus_distance>.01
    if f==0:continue
    if f==68:
        hits[f]={'cover':[project(board.matrix_world,(x,y,0)) for x,y in [(138,101),(0,101),(0,-101),(138,-101)]]}
        assert abs(hinge.rotation_euler.y+pi)<1.e-5
        assert all(0<x<1 and 0<y<1 for x,y in hits[f]['cover'])
        continue
    assert abs(hinge.rotation_euler.y)<1.e-5
    def quad(x1,x2,z):
        return [project(book.matrix_world,(x,y,z)) for x,y in [(x1,98),(x2,98),(x2,-98),(x1,-98)]]
    k=min(3,(f-124)//44)
    hits[f]={
        'left':quad(-134,-1,15.9-k*2.14),
        'right':quad(1,134,9.36+k*2.14),
        'tabs':[project(objects['Tab %d'%i].matrix_world,(0,6,0)) for i in range(4)]}
    if f in (256,290):
        hits[f]['seal']=project(objects['Rosette'].matrix_world,(0,0,.08))
    print('Spread',f,'photos',list(targets),'dividers',hits[f]['tabs'])
marks['hits']=hits

# Store actual 3-D samples of the moving surface, including the curl and
# a slight diagonal twist. Browser hit testing uses the reverse mapping.
arcs=[]
for j,(begin,stop) in enumerate(zip((68,124,168,212),(124,168,212,256))):
    turn=objects['Leaf %d • reversible'%(j-1)] if j else hinge
    if j:
        assert any(m.type=='MESH' and m.data.shape_keys for m in turn.children_recursive)
        sheet=objects['Leaf '+str(8-2*j)]
    angles=[]
    arc=[]
    for f in range(begin,stop+1):
        scene.frame_set(f)
        angles.append(turn.rotation_euler.y)
        # Samples run from the bound edge to the fore-edge, top row first.
        if j:
            ev=sheet.evaluated_get(bpy.context.evaluated_depsgraph_get())
            verts=ev.data.vertices
            def vertex(i,k):
                a=verts[i+53*int(k)].co
                return a if k==int(k) else a.lerp(verts[i+53*int(k+1)].co,.5)
            row=[project(ev.matrix_world,vertex(i,k)) for k in [15,7.5,0] for i in [0,26,52]]
        else:
            row=[project(board.matrix_world,(x,y,0)) for y in [101,0,-101] for x in [0,69,138]]
        arc.append(row)
    assert abs(angles[0]-(0 if j else -pi))<1.e-5 and abs(angles[-1]-(pi if j else 0))<1.e-5
    assert all(a<=b+1e-6 for a,b in zip(angles,angles[1:]))
    assert arc[-1][5][0]-arc[0][5][0]>.24
    print('Fore-edge',j,[p[5] for p in arc[::11]])
    arcs.append(arc)
marks['turns']=arcs
# The emulsion, inside the white border, is the reference plane shared
# by the interactive ejected print and the first moments of the 3D take.
marks['emulsion']=[]
for f in range(13):
    scene.frame_set(f)
    pts=corners('Emulsion 06')
    assert all(0<x<1 and 0<y<1 for x,y in pts)
    marks['emulsion'].append(pts)
p=objects['Instant print 06']
scene.frame_set(0)
start=p.matrix_world.translation.copy()
scene.frame_set(68)
end=p.matrix_world.translation.copy()
assert .172<start.z-end.z<.176 and .0163<end.z<.0167
# Check clearance at *all* entry frames. The leading edge must slip
# between the liner and page VI without touching either.
for f in range(69):
    scene.frame_set(f)
    assert abs(hinge.rotation_euler.y+pi)<1e-5
    border=objects['Border 06']
    space=book.matrix_world.inverted()@border.matrix_world
    incoming=[space@v.co for v in border.data.vertices]
    inside=[pt for pt in incoming if pt.x>-138]
    if inside:assert min(pt.z for pt in inside)>16.29 and max(pt.z for pt in inside)<18.51,(f,min(p.z for p in inside),max(p.z for p in inside))
scene.frame_set(290)
reading=cam.matrix_world.translation.copy()
scene.frame_set(392)
sys.path.insert(0,str(root/'motion'))
from return_path import view
assert dist(cam.matrix_world.translation,view(392,tall)[0]*.001)<.00001
assert dist(reading,view(290,tall)[0]*.001)<.00001
print('Rise travelled',round(1000*dist(cam.matrix_world.translation,reading),2),'mm')
for name in ['Optical axis','04   •   May tulips']:
    q=world_to_camera_view(scene,cam,objects[name].matrix_world.translation)
    assert 0<q.x<1 and 0<q.y<1 and q.z>0,(name,q)
out=root/'motion'/('paper-tall.json' if tall else 'paper-take.json')
out.write_text(json.dumps(marks,separators=(',',':'))+'\n',encoding='utf-8')
print('PASS',out.name, 'first to last height',round(start.z,4),round(end.z,4))

