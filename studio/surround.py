"""Finish the parts of the window seat outside the original 16:9 frame.
Only present while making the extra light maps. Never saved to the masters.
"""
from core import *
def build():
    win=D.objects['Window recess']
    desk=D.objects['02   •   Window desk']
    plaster=D.objects['Wall under sill'].data.materials[0]
    trim=D.objects['Ledge'].data.materials[0]
    sill=D.objects['Window frame'].data.materials[0]
    oak=D.objects['Writing desk'].data.materials[0]
    metal=material('Dulled brass','9b7645',.4,.65)
    joint=material('Expansion joints','835d42',.74)
    panel=material('Mushroom paint','aa9076',.72)
    cotton=material('Light above recess','efe3d0',.83)
    backdrop=group('Window casements',win)
    for side in (-1,1):
        box(backdrop,'Jamb',(side*895,304,571),(45,58,972),sill,1.2,2)
        box(backdrop,'Return',(side*1340,326,534),(883,75,2626),plaster,1,2)
        box(backdrop,'Moulding',(side*921,274,542),(32,28,939),trim,2.3,3)
        box(backdrop,'Inlay',(side*938,276,542),(7,14,942),trim,1,2)
        box(backdrop,'Dado',(side*1290,271,-290),(780,32,760),panel,1,2)
        for x in range(940,1700,93):
            box(backdrop,'Groove',(side*x,255,-290),(3,5,750),trim,1,2)
    box(backdrop,'Lintel',(0,298,1004),(1870,58,60),sill,1.5,2)
    box(backdrop,'Cornice',(0,300,1450),(3488,55,853),plaster,1,2)
    box(backdrop,'Coving',(0,268,1040),(3450,45,85),trim,3,3)
    box(backdrop,'Curtain pelmet',(0,127,1024),(1850,162,119),trim,5,4)
    box(backdrop,'Curtain rail',(0,112,966),(1826,153,7),metal,2,2)
    box(backdrop,'Skirting',(0,253,-649),(3340,33,128),trim,3,3)
    box(backdrop,'Lower wall',(0,317,-706),(3340,80,105),panel)
    # The side walls are in room space. A left and right bake preserve the
    # difference between the sunny and shaded returns.
    sidegroups=[]
    for i in (-1,1):
        side=group('Side return',win,(i*1630,282,0),(0,0,-i*pi/2))
        sidegroups.append(side)
        x=1850*i
        box(side,'Plaster',(x,29,535),(3750,65,2610),plaster)
        box(side,'Dado',(x,-4,-300),(3750,25,790),panel,1,2)
        box(side,'Chair rail',(x,-17,84),(3750,34,44),trim,3,2)
        box(side,'Shadow line',(x,-10,54),(3750,29,13),trim,1,2)
        box(side,'Skirting',(x,-23,-650),(3750,30,117),trim,2,2)
        for p in range(35,3620,92):
            box(side,'Tongue',(i*p,-16,-278),(3,4,686),trim,.9,2)
    cupboard=group('Underside',desk)
    box(cupboard,'Apron rail',(0,-551,-111),(1172,27,157),joint,3,2)
    for x in [-389,0,389]:
        box(cupboard,'Drawer',(x,-560,-105),(386,20,125),oak,2.45,3)
        disc(cupboard,'Rosette',(x,-573,-101),14,5,metal,.9,N=18)
        disc(cupboard,'Button',(x,-583,-101),8,18,metal,.8,N=18)
        disc(cupboard,'Pull',(x,-594,-101),12,8,metal,1,N=20)
    for x in [-550,550]:
        for y in [117,-514]:
            box(cupboard,'Leg',(x,y,-368),(65,68,671),oak,4,3)
            box(cupboard,'Brass foot',(x,y,-698),(66,69,28),metal,2,2)
        box(cupboard,'Skirt',(x,-195,-100),(50,643,126),oak,3,3)
    ground=group('Ash floor',win)
    box(ground,'Beneath the boards',(0,-904,-716),(3600,2535,32),joint)
    ash=[]
    for i,color in enumerate(['b98b63','b19072','bf9670','ae8561','bd936b']):
        m=material('Ash',color,.5)
        im=bitmap(m,'walnut.png',scalevec(m,tex(m,'Generated'),(1.86+i*.12,.25,1)))
        con(m,blend(m,im,rgb(color),.62),principal(m).inputs['Base Color'])
        ash.append(m)
    rng=random.Random(433)
    for j in range(21):
        x=-1970-rng.uniform(10,990)
        while x<1710:
            length=rng.uniform(834,1320)
            box(ground,'Ash plank',(x+length*.5,256-j*117,-696.5),(length-.9,116.38,8),rng.choice(ash),.8,2)
            x+=length
    C.view_layer.update()
    return backdrop,sidegroups,cupboard,ground
