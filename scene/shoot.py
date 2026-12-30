"""Run blender -b --factory-startup -P scene/shoot.py -- --frames 0,107,180,228,289,330"""
import bpy,sys,os,argparse,time
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(root/'scene'),str(root/'motion')]
bpy.ops.wm.read_factory_settings(use_empty=True)
from core import *
from track import pose,END,MATCH
import numpy as np
parser=argparse.ArgumentParser()
parser.add_argument('--frames',default='0')
parser.add_argument('--quality',type=int,default=8)
parser.add_argument('--width',type=int,default=896)
parser.add_argument('--out',default='working/keys')
parser.add_argument('--save',action='store_true')
parser.add_argument('--portrait',action='store_true')
parser.add_argument('--breeze',action='store_true')
parser.add_argument('--resume',action='store_true')
parser.add_argument('--cpu',action='store_true')
parser.add_argument('--preset',default='optix')
parser.add_argument('--matte',action='store_true')
a=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
S.render.engine='CYCLES'
S.render.resolution_percentage=100;S.render.resolution_x=a.width;S.render.resolution_y=round(a.width*(16/9 if a.portrait else 9/16))
S.render.fps=24
S.render.use_motion_blur=True
S.render.motion_blur_shutter=.266
S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGB';S.render.image_settings.compression=14
S.render.use_persistent_data=True
S.render.film_transparent=False
S.frame_start=0;S.frame_end=MATCH
S.view_settings.view_transform='AgX'
S.view_settings.look='AgX - Medium High Contrast'
S.view_settings.exposure=.15
cy=S.cycles
cy.samples=a.quality;cy.use_adaptive_sampling=a.quality>=90;cy.use_denoising=True
if cy.use_adaptive_sampling:
    cy.adaptive_min_samples=min(40,a.quality//2);cy.adaptive_threshold=.021
cy.max_bounces=9;cy.diffuse_bounces=2;cy.glossy_bounces=4;cy.transparent_max_bounces=10;cy.transmission_bounces=8
cy.caustics_reflective=False;cy.caustics_refractive=False
cy.sample_clamp_indirect=4.;cy.sample_clamp_direct=28.;cy.blur_glossy=.34;cy.filter_width=1.42
cy.use_animated_seed=False
cy.light_sampling_threshold=.02
if not a.cpu:
    p=C.preferences.addons['cycles'].preferences;p.compute_device_type=a.preset.upper();p.refresh_devices()
    for d in p.devices:d.use=d.type==p.compute_device_type
    if any(d.use for d in p.devices):
        cy.device='GPU'
        print('Device',[(d.name,d.type) for d in p.devices if d.use])
    if a.quality<24:cy.denoiser='OPTIX'
if a.quality>=24 or a.cpu:cy.denoiser='OPENIMAGEDENOISE'
def setupcam(path=None,markers=None):
    data=D.cameras.new('Window • 48mm')
    cam=instance('Viewpoint • over shoulder',data,None,None)
    data.sensor_fit='HORIZONTAL'
    data.lens=48.;data.sensor_width=36.;data.clip_start=.001;data.clip_end=35
    data.dof.use_dof=True;data.dof.aperture_blades=9;data.dof.aperture_ratio=1.
    data.dof.aperture_rotation=.15;S.camera=cam
    cam.rotation_mode='QUATERNION'
    from portrait import portrait_pose
    for f in range(0,S.frame_end+1):
        c,r,focus,n,lens,dx,dy,radius=(path or (portrait_pose if a.portrait else pose))(f)
        cam.location=V(c*.001)
        cam.rotation_quaternion=Matrix(r.tolist()).to_quaternion()
        for k in ('location','rotation_quaternion'):cam.keyframe_insert(data_path=k,frame=f)
        for k,v in [('lens',lens),('shift_x',-dx),('shift_y',dy),('dof.focus_distance',focus*.001),('dof.aperture_fstop',n)]:
            obj=data.dof if k.startswith('dof.') else data
            setattr(obj,k.split('.')[-1],v);data.keyframe_insert(data_path=k,frame=f)
    for t,name in markers or ((0,'I.  Window'),(112,'II.  Handwritten'),(178,'III.  Sun pass'),(228,'IV.  Axis'),(278,'V.  The glass'),(330,'VI.  Dial register')):
        S.timeline_markers.new(name,frame=t)
    return cam
def build(scene_builder=None,filename=None):
    from prop import camera
    from room import room
    room()
    camera(clockwise=scene_builder is None)
    if scene_builder:
        scene_builder(a.portrait)
    else:
        for module in ('journal','florals','curtain','reader'):
            if (root/'scene'/(module+'.py')).exists(): __import__(module).build()
        setupcam()
    S.frame_set(0)
    if a.breeze and scene_builder is None:
        import breeze
        breeze.prepare(S)
    print('Objects',len(bpy.data.objects),'materials',len(bpy.data.materials),flush=True)
    if a.save:
        for img in D.images:
            if img.source=='FILE' and img.filepath:img.pack()
        for font in D.fonts:
            if font.filepath and font.filepath!='<builtin>' and not font.packed_file:
                for ob in list(S.objects):
                    if ob.type=='FONT' and ob.data.font==font:
                        # Store lettering as geometry. No external font required.
                        ev=ob.evaluated_get(C.evaluated_depsgraph_get())
                        me=D.meshes.new_from_object(ev)
                        child=instance(ob.name+' • curves',me,None,ob.parent,ob.location.copy(),ob.rotation_euler.copy())
                        child.scale=ob.scale.copy()
                        D.objects.remove(ob,do_unlink=True)
        for curve in list(D.curves):
            if curve.users==0 and isinstance(curve,bpy.types.TextCurve):D.curves.remove(curve)
        assert not any(o.type=='FONT' for o in S.objects)
        for font in list(D.fonts):
            if font.filepath and font.filepath!='<builtin>':D.fonts.remove(font,do_unlink=True)
        # Leave the scene ready to scrub in camera view. Use embedded images.
        S.camera.data.passepartout_alpha=1
        for m in D.materials:
            if not m.use_nodes:continue
            p=principal(m)
            if p:
                m.diffuse_color=p.inputs['Base Color'].default_value
                m.roughness=p.inputs['Roughness'].default_value
                m.metallic=p.inputs['Metallic'].default_value
            for node in m.node_tree.nodes:
                if node.type=='TEX_IMAGE':m.node_tree.nodes.active=node
        for screen in D.screens:
            for area in screen.areas:
                if area.type!='VIEW_3D':continue
                sp=area.spaces.active
                sp.clip_start=.001;sp.clip_end=36
                sp.overlay.show_overlays=False
                sp.shading.color_type='TEXTURE'
                sp.region_3d.view_perspective='CAMERA'
                sp.region_3d.view_camera_zoom=12
        S.render.filepath='//frames/window-'
        C.preferences.filepaths.save_version=0
        filename=(filename or 'Window')+('-Portrait' if a.portrait else '')+('-Air' if a.breeze else '')+'.blend'
        bpy.ops.wm.save_as_mainfile(filepath=str(root/filename),compress=True)
def main(scene_builder=None,filename=None):
    build(scene_builder,filename)
    frames=[]
    t0=time.perf_counter()
    for token in a.frames.split(','):
        if token=='none':continue
        if ':' in token:frames.extend(list(range(*map(int,token.split(':')))))
        else:frames.append(int(token))
    d=root/a.out;d.mkdir(parents=True,exist_ok=True)
    for i,f in enumerate(frames):
        target=d/('%04d.png'%f)
        if a.resume and target.exists():continue
        S.frame_set(f);S.render.filepath=str(target)
        t=time.perf_counter()
        bpy.ops.render.render(write_still=True)
        print('TAKE',f,'render %0.2fs | total %.2fs'%(time.perf_counter()-t,time.perf_counter()-t0),flush=True)
if __name__=='__main__': main()
