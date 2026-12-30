"""Bind four double-sided tipped-in leaves to the real, already animated folio.
Keep frames 0..212 and 256..392 from the filmed edition. Between them, there
are five reversible turns instead of one. All dimensions are in mm.
"""
import os,sys,json,math
sys.path.insert(0,os.path.dirname(__file__))
from scene import *
from return_path import view, page_arc
from bpy_extras.object_utils import world_to_camera_view
p=argparse.ArgumentParser()
p.add_argument('--proof',action='store_true')
p.add_argument('--transfer',action='store_true')
p.add_argument('--letter',action='store_true')
p.add_argument('--frames',type=str,default='')
p.add_argument('--redo',action='store_true')
p.add_argument('--samples',type=int,default=21)
p.add_argument('--start',type=int,default=213)
p.add_argument('--end',type=int,default=431)
args=p.parse_args(sys.argv[sys.argv.index('--')+1:])
tall='Portrait' in Path(D.filepath).stem
gate='tall' if tall else 'take'
folder=output/('transfer' if args.transfer else 'proof' if args.proof else 'moves')/'ink'/gate
if args.letter:
    import correspondence
    correspondence.typeset()
    folder=output/'letter'/gate
folder.mkdir(exist_ok=True,parents=True)
config(12 if args.proof else args.samples)
S.frame_end=470
S.frame_set(212)
book=D.objects['03   •   Letters in light']
# Stretch the same breeze over the added time. This keeps the shadows on
# the desk and the position of the petals continuous at *both* splices.
def stretch_environment():
    protected=set(book.children_recursive)|{book,cam}
    actions=set()
    for ob in S.objects:
        if ob in protected: continue
        for block in (ob,ob.data,getattr(ob.data,'shape_keys',None)):
            anim=getattr(block,'animation_data',None)
            if anim and anim.action:actions.add(anim.action)
    for action in actions:
        curves=getattr(action,'fcurves',None)
        if curves is None:
            curves=[c for layer in action.layers for strip in layer.strips for bag in strip.channelbags for c in bag.fcurves]
        for curve in curves:
            for pt in curve.keyframe_points:
                t=pt.co.x
                left=pt.handle_left.x;right=pt.handle_right.x
                pt.co.x=212+(t-212)*5
                pt.handle_left.x=212+(left-212)*5
                pt.handle_right.x=212+(right-212)*5
            curve.update()
stretch_environment()
first=D.objects['Leaf 2 • reversible']
letter=D.objects['Facing page letter']
envelope=D.objects['Facing page return']
previous=D.objects['Leaf 1 • reversible']
before=D.objects['Leaf 0 • reversible']
printmarks={}
layout=json.loads((output/'ink/list.json').read_text(encoding='utf8'))
# The pages rest on the desk. One sheet of stationery and dry emulsion leave
# 0.31 mm between sheets. Move the unused envelope and underlying mounts down
# a few tenths of a millimetre to accommodate the thickness of the inserts.
paper=material('Cotton deckle','f9f0df',.79)
def imageMaterial(name,path,print=False):
    m=material(name,'ffffff',.48 if print else .82,Coat_Weight=.022 if print else .0,Coat_Roughness=.52,Specular_IOR_Level=.12 if print else .18)
    col=bitmap(m,path)
    con(m,col,principal(m).inputs['Base Color'])
    if print:
        con(m,col,principal(m).inputs['Emission Color'])
        principal(m).inputs['Emission Strength'].default_value=.235
    else:bump(m,noise(m,tex(m),7.83,1.82),.000018,.31)
    return m
def face(turn,id,z):
    left=id.endswith('l')
    root=group('Scrap '+id,turn,(0,0,z if left else -z),(0,0 if left else pi,0))
    sheet=imageMaterial('Hand • '+id,output/'ink'/(id+'.png'))
    def at(u,v):
        x=(u if not left else 1-u)*134.37+.145
        return (-x if left else x),196.04*(v-.5),-.038*exp(-x/4.8)+.013*(x/135)**4*sin(v*5.1)
    grid(root,'Rice paper '+id,at,51,24,sheet,uv=True)
    for photo in layout[id]['photos']:
        key=photo['key']
        w=photo['w'];h=photo['h']
        x=photo['cx']+(-134.5 if left else 0)
        y=98.1-photo['cy']
        rz=-radians(photo['angle'])
        parent=group('Developed print • '+key,root,(x,y,.034),(0,0,rz))
        m=imageMaterial('Matte emulsion • '+key,public/'prints'/(key+'.jpg'),True)
        sheet=grid(parent,'Photo • '+key,lambda u,v:((u-.5)*w,(v-.5)*h,.006*(u-.5)**2+.003*sin(v*4)),26,25,m,uv=True)
        printmarks[key]=(parent,w,h)
    return root

# The original top sheet carries the old portrait on its front. We retain
# its binding and rig, replace only the reverse, then move the actual letter
# to the reverse of the new final leaf. It is never opened like an envelope.
free()
turns=[]
facing=group('New ink on the third sheet',book,(0,0,11.5))
face(facing,'Ar',.174)
# Existing letter geometry was originally rigged to the third leaf. Rebind
# its undeformed coordinates to the last physical curl.
for item in letter.children_recursive:
    if item.type=='MESH' and item.data.shape_keys:item.shape_key_clear()
C.view_layer.update()
for j in range(5):
    start=212+j*44
    a=11.5-.309*j
    b=14.493+j*.32175
    if j==0:t=facing
    else:
        t=group('Insert %d'%j,book,(0,0,a))
        basepaper=grid(t,'Deckle',lambda u,v:(-134.51+134.42*u,196.20*(v-.5),.061),50,20,paper)
        solid(basepaper,.122)
        face(t,'ABCD'[j-1]+'l',.083)
        if j==4:letter.parent=t
        else:face(t,'ABCD'[j]+'r',.083)
    folio.rig(t,start,a,b)
    turns.append(t)
C.view_layer.update()
def frame(f):
    S.frame_set(f)
    # Curves from the source film have constant extrapolation after the turn.
    # Keep the emulsion, underside and original leaf exactly registered.
    # Preserve Blender's authored keys. Cycles re-evaluates location curves
    # when a render begins, so the offset belongs on the delta transform.
    first.delta_location.z=facing.location.z-first.location.z
    previous.delta_location.z=-.68*smooth(213,234,f)*(1-smooth(412,431,f))
    envelope.location.z=9.36-.70*(1-smooth(389,408,f))
    # Same 48 mm lens, focus pull, breathing and exposure as the original.
    effective=min(212,f) if f<=212 else (max(212,f-176) if f>388 else 212+min(35,(f-212)%44))
    xyz,rot,d,stop,lens,sx,sy,_=view(effective,tall)
    if f>212 and f<=388:
        d=(516 if tall else 644)-(43 if tall else 63)*sin(pi*page_arc(f,212+44*((f-212)//44)))
    if f<=388:
        xyz,rot,_,_,_,_,_,_=view(212,tall)
    place(xyz,Matrix(rot.tolist()),d,stop,lens)
    cam.data.sensor_width=48.
    cam.data.shift_x=-sx;cam.data.shift_y=sy
    C.view_layer.update()

# Set a separate physical click quadrilateral for every photograph.
def project(group,p):
    point=world_to_camera_view(S,cam,group.matrix_world@V(p))
    return [round(point.x,6),round(1-point.y,6)]
w,h=(1008,1344) if tall else (2048,864)
S.render.resolution_x=w;S.render.resolution_y=h
marks={}
for i,id in enumerate('ABCD'):
    f=256+44*i
    frame(f)
    marks[f]={}
    for photo in layout[id+'l']['photos']+layout[id+'r']['photos']:
        key=photo['key']
        handle,iw,ih=printmarks[key]
        marks[f][key]=[project(handle,(u*iw/2,v*ih/2,0)) for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]]
(folder/'marks.json').write_text(json.dumps(marks),encoding='utf8')
frames=[int(i) for i in args.frames.split(',')] if args.frames else ([212,234,256,300,344,388,410,432] if args.proof else range(args.start,args.end+1))
if args.transfer:
    import transfer
    transfer.capture(frame,frames,folder,tall,args.redo)
    frames=[]
for f in frames:
    file=folder/('%04d.png'%f)
    if not args.redo and file.exists():continue
    frame(f)
    if args.proof:render(file,int(w*.75),int(h*.75))
    else:render(file,w,h)
