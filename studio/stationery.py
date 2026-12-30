"""Sample the original cloth, foil and hand-finished tabletop for the insert.
Separate material plates on a 1:1 capture. No book screenshot is used as a page.
"""
import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from scene import *
from return_path import journal_angle
config(42)
S.frame_set(68)
book=D.objects['03   •   Letters in light']
free()
store=output/'materials'
store.mkdir(exist_ok=True)
cam.data.type='ORTHO'
cam.data.dof.use_dof=False
angle=journal_angle(False)
S.view_settings.exposure=.44
def take(name,x,y,span,w,h,rotation=0):
    if (store/(name+'.png')).exists():return
    cam.data.ortho_scale=span*.001
    place((x,y,1500),Matrix.Rotation(rotation,3,'Z'),1450,18)
    render(store/(name+'.png'),w,h)
a=book.matrix_world@V((-69,0,0))
take('linen',a.x*1000,a.y*1000,137.22,1098,1604,angle)
for ob in list(book.children_recursive)+[book]:
    ob.hide_render=True
# A clean surface without shadows from the original props. The live leaves
# will now cast their own. Keep only the canopy, sky fill and actual window.
for groupName in ['04   •   May tulips','01   •   The instant camera']:
    par=D.objects.get(groupName)
    if par:
        for ob in par.children_recursive:ob.hide_render=True
desk=D.objects['Writing desk']
for pt in desk.data.vertices:
    if pt.co.y<0:pt.co.y-=430.
    if pt.co.x>0:pt.co.x+=270.
for ob in list(S.objects):
    if (ob.name.startswith(('Fallen','Downy tepal','Fountain pen','Ribbon','Silk','Ledge','Wall under sill'))):
        ob.hide_render=True
    if ob.name.startswith(('Left gauze','Right gauze','Window frame','Beading','Mullion')):
        ob.visible_camera=False
S.view_settings.exposure=-.05
take('desktop',180,-228,980,2816,2184)
# Isolate the shifting illumination over an unprinted insert for soft shadows.
desk.data.materials.clear()
desk.data.materials.append(material('Sheet of vellum','fbf0e0',.8))
S.view_settings.exposure=.08
take('shade',180,-228,980,1152,896)
