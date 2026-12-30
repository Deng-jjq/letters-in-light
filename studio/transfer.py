"""Match chosen inserts to the original two cameras. Only the unprinted cotton
and its lighting are captured. The private collage is drawn in the browser.
"""
from scene import *
def capture(visit,frames,folder,tall,redo):
    ids=[x+y for x in 'ABCD' for y in 'lr']
    leaves=[D.objects['Rice paper '+id] for id in ids]
    blank=material('Archival stock','fbf3e7',.82)
    for o in S.objects:
        if o in leaves:
            o.data.materials.clear()
            o.data.materials.append(blank)
        elif o.name.startswith('Photo • ') and o.parent and o.parent.name.startswith('Developed print'):
            o.hide_render=True
        elif o.type in ('MESH','FONT','CURVE','SURFACE') and not o.hide_render:
            o.is_holdout=True
    S.render.film_transparent=True
    S.render.image_settings.color_mode='RGBA'
    w,h=(288,384) if tall else (640,270)
    S.render.resolution_x=w
    S.render.resolution_y=h
    # Store actual mesh deformations in camera space. Nine rows catch the
    # diagonal lag at the tip. A subpixel grid is enough for both film gates.
    for f in frames:
        png=folder/('%04d.png'%f)
        track=folder/('%04d.bin'%f)
        if png.exists() and track.exists() and not redo:continue
        visit(f)
        group=max(0,min(4,(f-213)//44))
        dg=C.evaluated_depsgraph_get()
        mat=cam.matrix_world.inverted()
        with open(track,'wb') as fi:
            for i in range((group-1)*2,group*2+2):
                if 0<=i<8:
                    mesh=leaves[i].evaluated_get(dg)
                    xyz=np.empty((len(mesh.data.vertices),3),dtype=np.float32)
                    mesh.data.vertices.foreach_get('co',xyz.ravel())
                    m=np.array(mat @ mesh.matrix_world)
                    points=xyz.reshape((25,52,3))[::3,::3].reshape((-1,3))
                    p=points@m[:3,:3].T+m[:3,3]
                    # 48mm lens, 48mm overscan sensor; height follows the gate.
                    d=-p[:,2]
                    uv=np.stack([.5+p[:,0]/d,.5-p[:,1]/d*w/h,d],axis=1)
                    enc=np.clip(np.rint(uv*30000+16000),0,65535).astype('<u2')
                    fi.write(enc.tobytes())
                else:fi.write(bytes(9*18*3*2))
        render(png,w,h)
    print('Captured paper geometry & occlusion',tall,flush=True)
