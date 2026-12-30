"""Inspect the saved scene in a clean, non-rendering Blender session.
blender -b Window.blend --python-exit-code 1 -P checks/scene.py
"""
from pathlib import Path
from hashlib import sha256
from math import dist, isfinite
import bpy
from bpy_extras.object_utils import world_to_camera_view

root = Path(__file__).resolve().parents[1]
scene = bpy.context.scene
objects = scene.objects
camera = scene.camera
vertical = scene.render.resolution_y > scene.render.resolution_x
size = scene.render.resolution_x, scene.render.resolution_y
print('Opened', Path(bpy.data.filepath).name, size, len(objects), 'objects')
assert size == ((900,1600) if vertical else (1920,1080))
assert (scene.frame_start, scene.frame_end, scene.render.fps) == (0,330,24)
assert len(scene.timeline_markers) == 6 and camera.data.dof.use_dof
assert not any(o.type == 'FONT' for o in objects), 'Live external lettering'
assert not bpy.data.libraries
images = [i for i in bpy.data.images if i.type!='RENDER_RESULT' and i.users]
for img in images:
    print('Image', img.name, list(img.size), bool(img.packed_file))
    assert img.packed_file and min(img.size)>0, img.name
embedded = {sha256(img.packed_file.data).digest() for img in images}
for photo in ['sun.jpg','flowers.jpg']:
    assert sha256((root/'scene'/'textures'/photo).read_bytes()).digest() in embedded, photo
def all_named(prefix,count):
    found=[o for o in objects if o.name.startswith(prefix)]
    assert len(found)==count,(prefix,len(found))
    return found
all_named('Silver halide',2)
all_named('Tab ',4)
board=objects['Front hinge']
assert not board.animation_data and abs(board.rotation_euler.y+3.14159265)<1e-5
assert objects['Letters in light • recto'].matrix_world.translation.z>.029
print('PASS, diary remains closed throughout the prologue')
tulips = all_named('Tulip',3)
petals = all_named('Petal impasto',18)
assert all(len([p for p in petals if p.parent==t])==6 for t in tulips)
leaves = all_named('Metered iris',9)
glass=[objects['Flint • interior reflection'],objects['Inner crown']]
shell=objects['01   •   The instant camera']
curtains=[objects['Left gauze'],objects['Right gauze']]
marks=all_named('Aperture lettering',108)
collar=objects['Clockwise • aperture collar']
poses=[]; rigid=[]; flowers=[]; curtain=[]; pupil=[]; focus=[]; movement=[]
for n in [0,36,70,112,150,177,215,245,269,303,322,330]:
    scene.frame_set(n)
    poses.append(tuple(camera.matrix_world.translation))
    rigid.append(tuple(shell.matrix_world.translation)+tuple(shell.matrix_world.to_quaternion()))
    flowers.append([tuple(t.matrix_world.translation) for t in tulips])
    curtain.append([t.data.shape_keys.key_blocks[1].value for t in curtains])
    pupil.append([o.rotation_euler.y for o in leaves])
    focus.append(camera.data.dof.focus_distance)
    movement.append([o.location.y for o in glass])
assert max(dist(rigid[0],p) for p in rigid) < 1e-6, 'Camera prop moves'
assert all(isfinite(m) and m>0 for m in focus)
assert all(dist(a,b)>1e-4 for a,b in zip(poses,poses[1:])), 'Dolly stalled'
def limits(states):
    return [max(a)-min(a) for a in zip(*states)]
for frame in pupil:
    assert max(frame)-min(frame)<.0001, 'Iris blade desynchronization'
sway=[max(dist(p[0],v) for v in p) for p in zip(*flowers)]
assert min(sway)>.001 and min(limits(curtain))>.12
assert min(limits(pupil))>.09 and min(limits(movement))>.0004
def screen(mark):
    xyz=world_to_camera_view(scene,camera,mark.matrix_world.translation)
    return (xyz.x,1-xyz.y)
witness = screen(objects['Witness • 2.8'])
center = max(marks,key=lambda o:o.matrix_world.translation.z)
mark = screen(center)
target = (.5,.1747) if vertical else (.68,.2333)
pixels=dist([x*y for x,y in zip(mark,size)],[x*y for x,y in zip(target,size)])
print('Final 2.8 engraving',mark,'tick',witness,'error in source pixels',round(pixels,3))
assert abs(witness[0]-target[0])<.0002 and pixels<1.25
arc=[]
for f in range(226,331):
    scene.frame_set(f)
    arc.append(collar.rotation_euler.y)
assert abs(arc[0])<1e-6 and abs(arc[-1]-1.3962634)<1e-5
assert all(a<=b+1e-7 for a,b in zip(arc,arc[1:]))
assert max(arc[-18:])-min(arc[-18:])<1e-7
print('PASS, clockwise travel and lock',round(arc[-1],4))
print('PASS, embedded photographs, flower travel (mm)',[round(m*1000,1) for m in sway], 'iris travel (rad)',round(min(limits(pupil)),4))

