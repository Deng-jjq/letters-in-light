"""Still studies for the proposed paper match cut. Never saves the source .blend.
From window-take: blender -b --disable-autoexec Window-Return.blend -P ending/storyboard.py
"""
import argparse
from math import cos, radians, sin
from pathlib import Path
import sys
import bpy
from mathutils import Matrix, Vector

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "scene"))
from core import box, bump, con, disc, group, instance, material, mesh, node, noise, principal, tex

parser = argparse.ArgumentParser()
parser.add_argument("--proof", action="store_true")
parser.add_argument("--only", default="approach,peel,peek,pull,sleeve")
opts = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
out = root / ("working/visual" if opts.proof else "output/ending")
out.mkdir(parents=True, exist_ok=True)
D, scene = bpy.data, bpy.context.scene
scene.frame_set(392)
slip = D.objects["An unsent letter"]
scale = slip.matrix_world.copy()
cam = scene.camera
cam.animation_data_clear()
cam.data.animation_data_clear()
cam.data.sensor_fit = "HORIZONTAL"
cam.data.sensor_width = 36
cam.data.dof.use_dof = True
scene.render.use_motion_blur = False
scene.render.resolution_percentage = 100
scene.render.resolution_x, scene.render.resolution_y = (800,500) if opts.proof else (1600,1000)
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.quality = 97
scene.cycles.samples = 14 if opts.proof else 128
scene.cycles.use_adaptive_sampling = not opts.proof
scene.cycles.adaptive_threshold = .017
scene.cycles.use_denoising = True
scene.cycles.denoiser = 'OPENIMAGEDENOISE'
options = bpy.context.preferences.addons["cycles"].preferences
options.compute_device_type = "OPTIX"
options.refresh_devices()
for dev in options.devices:
    dev.use = dev.type == "OPTIX"
scene.cycles.device = "GPU" if any(d.use for d in options.devices) else "CPU"

# Lift the front folds of the original envelope by the thickness of its insert.
# The seal, gold edging, flap and letterform turn together around a single crease.
hinge = Vector((0,35.39,.525))
flap = []
folds = []
for piece in list(slip.children):
    if piece.name.startswith(("Folded flap","Foil edging","Rosette","Seal","Letter • mark")):
        flap.append((piece, piece.matrix_basis.copy()))
    elif piece.name.startswith(("Side fold","Lower fold")):
        folds.append((piece, piece.location.z))

def unfold(degrees):
    # The rolled paper at the hinge relaxes flat onto the page. Leave room
    # for the underside of the seal and the packet passing over the hinge.
    f = max(0., min(1., (degrees-100.)/80.))
    for ob, z in folds:
        ob.location.z = z + 1.46 + .68*f
    t = Matrix.Translation(hinge + Vector((0,0,1.46 - 1.275*f))) @ Matrix.Rotation(-radians(degrees),4,"X") @ Matrix.Translation(-hinge)
    for ob, rest in flap:
        ob.matrix_basis = t @ rest

def stock(name, color, roughness=.75):
    m = material(name, color, roughness, Specular_IOR_Level=.14)
    bump(m, noise(m, tex(m), 15., 3), .0000075, .31)
    return m

back = stock("Insert • lining", "1b1718")
lip = stock("Insert • folded edge", "231d1d")
porcelain = stock("Print • pearl", "fff9ed")
cream = stock("Print • handwriting", "fff0d8")
brown = stock("Print • note", "352b2c")
inside = group("Proposed contact print sleeve", slip)
box(inside,"Charcoal back",(0,12.825,.065),(98,62.55,.13),back,.048)
box(inside,"Pocket lip",(0,-9.15,1.17),(98,18.3,.19),lip,.087)
box(inside,"Pocket foot",(0,-18.26,.6),(98,.21,1.13),lip,.083)
for x in [-48.87,48.87]:
    box(inside,"Pocket gusset",(x,-9.1,.59),(.21,18.2,1.12),lip,.055)

# Object-fit cover and the paper's centre/rotation use the same film gate as the page.
def emulsion(parent, asset, w, h, fx, fy):
    im = D.images.load(str(root / "ending/assets" / (asset+".webp")),check_existing=True)
    m = material("Photographic paper • "+asset, "ffffff", .54, Specular_IOR_Level=.085)
    picture = node(m,"TexImage",image=im,extension="EXTEND")
    con(m, picture.outputs[0], principal(m).inputs["Base Color"])
    con(m, picture.outputs[0], principal(m).inputs["Emission Color"])
    principal(m).inputs["Emission Strength"].default_value=.135
    r = (im.size[0]/im.size[1])/(w/h)
    tw,th = min(1.,1./r),min(1.,r)
    u0, v0 = fx*(1.-tw), (1.-fy)*(1.-th)
    corners=[(0,0),(1,0),(1,1),(0,1)]
    mesh("Image • "+asset,[((u-.5)*w,(v-.5)*h,.055) for u,v in corners],
         [(0,1,2,3)],m,parent,smooth=False,uv=[(u0+tw*u,v0+th*v) for u,v in corners])

def message(parent, w, h):
    fontfile = root/"working/visual/ending-hand.ttf"
    font = D.fonts.load(str(fontfile if fontfile.is_file() else Path("C:/Windows/Fonts/segoesc.ttf")))
    for j, line in enumerate(("Save a frame","for the two","of us.")):
        t = D.curves.new("Hand","FONT")
        t.font = font
        t.body = line
        t.align_x = t.align_y = "CENTER"
        t.size = w * .103
        instance("Ink on note",t,cream,parent,(-.45*j,h*.345-j*w*.167,.064),rot=(0,0,.115))
    sticker=material("Original spool illustration","ffffff",.7,Specular_IOR_Level=.06)
    art=node(sticker,"TexImage",image=D.images.load(str(root/"ending/assets/mascot.webp")))
    con(sticker,art.outputs[0],principal(sticker).inputs["Base Color"])
    con(sticker,art.outputs[1],principal(sticker).inputs["Alpha"])
    a=w*.56
    uv=[(0,0),(1,0),(1,1),(0,1)]
    mesh("Label",[((u-.5)*a+w*.13, (v-1)*a-h*.38+a, .063) for u,v in uv],
         [(0,1,2,3)],sticker,parent,smooth=False,uv=uv)
    ink=material("Pupil","0b0b0b",.69)
    for u in (.387, .601):
        x,y=(u-.5)*a+w*.13, .524*a-h*.38
        disc(parent,"Pupil",(x,y,.068),a*.036,.005,ink,0,False,32)
        disc(parent,"Glint",(x+a*.018,y+a*.018,.071),a*.009,.002,porcelain,0,False,20)

gate=94.
width = (232*650/634) / 1440*gate
height=width/.65
slots=[
 (168,283,7,1,"01-sleeve",.48,.58),
 (346,207,-12.5,2,"camera",.48,.52),
 (593,276,4.5,3,None,.5,.5),
 (811,256,-8,5,"04-cap",.46,.45),
 (1018,286,-6.5,4,"05-sun",.21,.48),
 (1300,250,7.7,6,"06-mirror",.11,.40),
]
prints=[]
for i,(x,above,a,index,pic,fx,fy) in enumerate(slots):
    theta = radians(a)
    cx = (x/1440-.5)*gate - sin(theta)*height/2
    cy = above*width/232 - cos(theta)*height/2
    mount=group("Loose %02d"%(i+1),inside,(cx,cy,.19+index*.124),(0,0,-theta))
    box(mount,"Stock",(0,0,0),(width,height,.103),porcelain if pic else brown,.024)
    if pic:
        emulsion(mount,pic,width*.94,height-width*.06,fx,fy)
    else:
        message(mount,width,height)
    prints.append((mount,cy))

def camera(target,span,angle,pitch,stop,lens=54,focus_bias=0):
    """Aim in the local frame of the envelope. Distances on paper are mm."""
    a,p=radians(angle),radians(pitch)
    x=Vector((cos(a),sin(a),0))
    z=Vector((sin(a)*sin(p),-cos(a)*sin(p),cos(p)))
    y=z.cross(x)
    rotation=scale.to_quaternion().to_matrix() @ Matrix((x,y,z)).transposed()
    dist=lens/36*span
    cam.data.lens=lens
    cam.data.dof.aperture_fstop=stop
    cam.data.dof.focus_distance=(dist+focus_bias)*.001
    cam.matrix_world=Matrix.Translation(scale @ (Vector(target)+z*dist)) @ rotation.to_4x4()

for name in opts.only.split(","):
    inside.rotation_euler.x=0
    if name=="approach":
        inside.location=(0,-9.5,.18)
        unfold(0)
        camera((-30,64,20),313,3,57,6.8,51,-63)
    elif name=="seal":
        inside.location=(0,-9.5,.18)
        unfold(0)
        camera((1,0,2),159,-13,36,9,58, -3)
    elif name=="peel":
        inside.location=(0,-9.5,.18)
        unfold(28)
        camera((1,7,14),137,-13,20,18,57)
    elif name=="fold":
        inside.location=(0,-9.5,.18)
        unfold(128)
        camera((1,19,8),150,-8,18,22,57)
    elif name=="peek":
        unfold(180)
        inside.location=(0,11,.91)
        camera((1,19,2),132,-7,18,14,56)
    elif name=="pull":
        unfold(180)
        inside.location=(0,28,.91)
        camera((0,31,2),135,-5,14,16,57)
    elif name=="sleeve":
        unfold(180)
        inside.location=(0,54,.91)
        camera((0,54.+gate*200/1440,1.68),gate,0,0,14,59)
    else:
        raise ValueError(name)
    for i,(mount,y) in enumerate(prints):
        exposed = name=="sleeve" or (name=="pull" and i==0)
        mount.location.y=y-(0 if exposed else 6.)
    bpy.context.view_layer.update()
    scene.render.filepath = str(out/("ending-"+name+".jpg"))
    bpy.ops.render.render(write_still=True)
