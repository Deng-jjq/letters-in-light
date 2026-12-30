"""Orthographic material plates for the interactive camera table.

The radius is one design unit. The browser positions these overscanned plates
relative to CX,CY and R, so the live scale lies on the actual metal.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import shoot,room
from core import *
from prop import brushed
a=shoot.a
room.room()
R=147.
tall=a.portrait
# xMin, yMax, width and height in radii. Exported with overscan so a tablet,
# landscape phone, widescreen or narrow tall screen can use the same engraving.
x0,top,w,h=(-.54,1.51,1.08,3.04) if tall else (-.74,1.27,1.14,1.46)
S.render.resolution_y=round(a.width*h/w)
S.render.use_motion_blur=False
S.render.fps=24
S.frame_end=48
data=D.cameras.new('Copy stand • parallel')
data.type='ORTHO'
data.sensor_fit='HORIZONTAL'
data.ortho_scale=.001*R*w
data.clip_start=.001
data.clip_end=25.
S.view_settings.exposure=-.40
# Fill the veiled sunlight like a translucent blind. The paper needs a
# little more ambient bounce than the wood to carry the live type.
D.objects['Sun • oak leaves'].data.energy=16.2
D.objects['Cream wall bounce'].data.energy=1.33
D.objects['Skylight • cool'].data.energy=1.18
D.objects['Window bounce • face'].data.energy=0
D.objects['Touch of light • petals'].data.energy=0
for name in ('Glass foot','Vase • reflected ledge','Sill reflected through the water'):
    D.objects[name].data.energy=0
for ob in list(D.objects):
    if ob.type=='LIGHT' and ob.animation_data:ob.animation_data_clear()
    if ob.name.startswith('Canopy shadows'):
        # The desk below the lens sits under the same branch.
        ob.delta_location=(18,-20,0)
cx,cy=(52,-48) if tall else (96,-49)
data.dof.use_dof=False
camera=instance('Down the optical axis',data,None,None,V((cx+(x0+w/2)*R,cy+(top-h/2)*R,672))*.001)
S.camera=camera
p=group('Memory lens • 294 mm',world,(cx,cy,.22))
paper=material('Unbleached rag board','ecd8bf',.69,Sheen_Weight=.071)
bump(paper,noise(paper,tex(paper),8,2),.000059,.32)
box(p,'Linen mat',(0,0,.73),(625,495,1.47),paper,.56)
champagne=brushed('Satin gold','bc8359',.32,.73)
bright=brushed('Burnished edge','fce1b4',.176,.88)
black=material('Darkening at the seams','4b2d19',.52,.28)
m=material('Blush • turned ivory','eed1c1',.448,.146,Coat_Weight=.12,Coat_Roughness=.33)
v=tex(m)
d=node(m,'VectorMath',operation='LENGTH')
con(m,scalevec(m,v,(1,1,0)),d.inputs[0])
iris=mathnode(m,'SINE',mathnode(m,'MULTIPLY',d.outputs[1],10.2))
groove=mathnode(m,'MULTIPLY_ADD',iris,.28,.472)
n=noise(m,scalevec(m,v,(.475,3.2,1.4)),3.36,3,.59,.18)
silk=blend(m,groove,n,.64)
con(m,ramp(m,silk,[(.13,'c89289'),(.49,'e8b7ad'),(.88,'ffddd0')]),principal(m).inputs[0])
con(m,ramp(m,silk,[(.23,.482),(.73,.398)]),principal(m).inputs['Roughness'])
bump(m,silk,.000032,.47)
brass=material('Blonde anodized alloy','dca777',.296,.49,Coat_Weight=.111,Coat_Roughness=.32)
bump(brass,noise(brass,tex(brass),5.9,2),.000014,.08)
s=1/(612 if tall else 1569.6)
def radius(px):return R*(1-px*s)
def ring(name,lo,hi,z,h,m,b=.04):
    return band(p,name,(0,0,z),radius(hi),radius(lo),h,m,b,False,1024)
disc(p,'Base casting',(0,0,4),R,4.13,champagne,.61,False,1024)
ring('Seam',0,21,6.1,.37,black,.13)
ring('Light-catching lip',.32,3,6.41,.43,bright,.08)
ring('Knurl bed',3.1,17,6.39,.286,champagne,.083)
ring('Hairline edge',16.8,18.6,6.54,.15,bright,.081)
ring('Character wheel',20.3,82,6.49,.58,brass,.169)
ring('Hairline',21.3,21.97,6.78,.034,bright,.009)
ring('Lathe',79,80,6.76,.089,bright,.028)
ring('Dark join',81,87,6.34,.32,black,.084)
ring('Gilding',83,85,6.53,.19,champagne,.072)
disc(p,'Inner field',(0,0,5.72),radius(86),1.95,m,.243,False,1024)
ring('Glint',87,88,6.688,.043,bright,.014)
ring('Detail',115,116,6.692,.052,champagne,.012)
# The rays from a distant branch break into soft little pools of daylight.
for f in map(int,a.frames.split(',')):
    S.frame_set(f)
    dst=ROOT/a.out
    dst.mkdir(parents=True,exist_ok=True)
    S.render.filepath=str(dst/('%04d.png'%f))
    bpy.ops.render.render(write_still=True)

