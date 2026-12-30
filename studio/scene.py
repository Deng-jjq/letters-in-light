"""Independent setup for the moving desktop and the LR-27. Does not save the input file."""
from pathlib import Path
import sys, argparse, os
base=Path(__file__).resolve().parent
project=base.parent
sys.path[:0]=[str(base), str(project/'scene'), str(project/'motion')]
from core import *
from radio import build,PLACE,ANGLE
import folio
from mathutils import Matrix,Euler
import numpy as np
output=project/'working/studio'
output.mkdir(exist_ok=True,parents=True)
public=base/'public'
public.mkdir(exist_ok=True)
cam=S.camera
def config(samples=24):
    S.render.resolution_percentage=100
    S.render.image_settings.file_format='PNG'
    S.render.image_settings.compression=11
    S.render.image_settings.color_mode='RGB'
    S.render.film_transparent=False
    S.render.use_persistent_data=True
    S.render.use_motion_blur=False
    cy=S.cycles
    cy.samples=samples
    cy.use_adaptive_sampling=samples>=60
    cy.adaptive_threshold=.021
    cy.use_denoising=True
    cy.denoiser='OPENIMAGEDENOISE' if samples>=15 else 'OPTIX'
    pref=bpy.context.preferences.addons["cycles"].preferences
    try:
        pref.compute_device_type='OPTIX'
        pref.refresh_devices()
        for d in pref.devices:d.use=d.type=='OPTIX'
        cy.device='GPU' if any(d.use for d in pref.devices) else 'CPU'
    except TypeError:cy.device='CPU'
    if cy.device=='CPU':cy.denoiser='OPENIMAGEDENOISE'

def prepare(hide=True):
    reader=D.objects.get('06   •   Reader')
    if reader and hide:
        for o in reader.children_recursive:o.hide_render=True
    if reader:
        # The diary has the same spine position in the two original takes.
        folio.writing_tools(D.objects['03   •   The closed diary'])
        top=D.objects['Writing desk']
        for p in top.data.vertices:
            if p.co.y<0:p.co.y-=265.
        D.objects['Ledge'].location.y+=38
    radio=build()
    # Window light falls across the face, with a soft bounce from the page.
    d=D.lights.new('LR • page bounce',type='AREA')
    p=V(PLACE)+V((-135,-231,205))
    l=instance('LR • page bounce',d,None,None,p*.001)
    l.rotation_euler=(V(PLACE)+V((0.,0.,49.))-p).to_track_quat('-Z','Y').to_euler()
    d.color=rgb('ffe3be')[:3]; d.energy=.86;d.shape='DISK';d.size=.25
    l.visible_glossy=False
    C.view_layer.update()
    return radio

def free():
    cam.animation_data_clear()
    cam.data.animation_data_clear()
    cam.data.lens=48
    cam.data.shift_x=0
    cam.data.shift_y=0
    cam.data.sensor_width=36.
    cam.data.sensor_fit='HORIZONTAL'
    cam.data.dof.use_dof=True

def pos(pt,az,el,span,lens=48):
    a=radians(az);e=radians(el)
    x=V((cos(a),sin(a),0))
    z=V((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
    rot=Matrix((x,z.cross(x),z)).transposed()
    dist=span*lens/36
    return V(pt)+z*dist,rot,dist

def place(at,rot,focus,stop,lens=48):
    cam.matrix_world=Matrix.Translation(V(at)*.001)@rot.to_4x4()
    cam.data.lens=lens
    cam.data.dof.aperture_fstop=stop
    cam.data.dof.focus_distance=focus*.001
    C.view_layer.update()

def pose(pt,az,el,span,stop=7.2,lens=48,offset=0):
    xyz,rot,dist=pos(pt,az,el,span,lens)
    place(xyz,rot,dist+offset,stop,lens)

def render(name,w=1120,h=700):
    S.render.resolution_x=w; S.render.resolution_y=h
    S.render.filepath=str(output/name)
    bpy.ops.render.render(write_still=True)

def test():
    config(18)
    S.frame_set(0)
    prepare();free()
    print('ROOTS',[(o.name,len(o.children_recursive)) for o in D.objects if o.type=='EMPTY' and len(o.children_recursive)>=2 and (o.parent is None or o.parent.name.startswith('WINDOW'))])
    pose((188,-36,48),7,25,779,10.6,40)
    render('whole.png')
    pose((450,-25,53),-23,11,255,5.6,55,-14)
    render('lr.png')
    pose((86,-35,65),12,18,473,6,48)
    render('near.png')
    pose((208,-80,24),-8,59,612,9,45)
    render('table.png')
if __name__=='__main__':test()
