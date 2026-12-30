"""Two short moves: drift out of the composed opening, drift right from the letter.
All four cameras use the physical lens and the same window, curtain, desk and clock.
"""
import sys,os,json,math
sys.path.insert(0,os.path.dirname(__file__))
from scene import *
from return_path import view as letterview
from track import pose as original
from portrait import portrait_pose
p=argparse.ArgumentParser()
p.add_argument('--proof',action='store_true')
p.add_argument('--trace',action='store_true',help='Export receiver LCD corners for all frames. No scene render.')
p.add_argument('--letter',action='store_true',help='Bind the new inscription before traversing the radio shot.')
p.add_argument('--breeze',action='store_true')
p.add_argument('--from-frame',type=int,default=0)
p.add_argument('--to-frame',type=int,default=9999)
p.add_argument('--samples',type=int,default=24)
p.add_argument('--redo',action='store_true')
args=p.parse_args(sys.argv[sys.argv.index('--')+1:])
station=bool(D.objects.get('03   •   Letters in light'))
tall='Portrait' in Path(D.filepath).stem
kind='station' if station else 'arrive'
gate='tall' if tall else 'take'
total=102 if station else 40
config(14 if args.proof else args.samples)
S.frame_set(290 if station else 0)
radio=prepare(False)
free()
folder=output/('proof' if args.proof else 'moves')/kind/gate
if args.letter:
    assert station
    import correspondence
    correspondence.typeset()
    folder=output/'letter'/gate
folder.mkdir(exist_ok=True,parents=True)
def path(f):
    if station and f<0:
        xyz,rot,focus,stop,lens,sx,sy,_=letterview(290+f,tall)
        return V(xyz.tolist()),Matrix(rot.tolist()),focus,stop,lens,sx,sy
    u=f/total
    # Short ramp in, long ease out at the listening position.
    k=smooth(0,1,u)
    if station:
        start=letterview(290,tall)
        a=V(start[0].tolist());mat=Matrix(start[1].tolist())
        target0=a-mat.col[2]*float(start[2])
        # Pass just above the pen nib. Floor and curtain are still visible together.
        endpt=V((448,-26,43 if not tall else 30))
        d=k
        posT=target0.lerp(endpt,d)
        posT.x+=20.*sin(pi*k)
        posT.z+=11.*sin(pi*k)
        yaw=-20.8+(6.2 if tall else 0.)
        span=309. if not tall else 224.
        dest,final,dist=pos(endpt,yaw,11.2,span,55.)
        q=mat.to_quaternion().slerp(final.to_quaternion(),smooth(.065,.932,u))
        length=mix(float(start[2]),dist,k)+sin(pi*k)*(17. if tall else 37.)
        loc=posT+q.to_matrix().col[2]*length
        lens=mix(48.,55.,k)
        focus=length-11*k
        stop=mix(14.,7.2,k)
        return loc,q.to_matrix(),focus,stop,lens,0,0
    # Keep the original over-shoulder witness for the first frame.
    start=(portrait_pose if tall else original)(0)
    a=V(start[0].tolist());mat=Matrix(start[1].tolist())
    pt=V((75,-39,62) if tall else (221,-41,45))
    az,el,span,lens=(8,31,410,44) if tall else (14,28,846,41)
    dest,final,dist=pos(pt,az,el,span,lens)
    mid=V((26,0,46))
    target0=a-mat.col[2]*float(start[2])
    v=target0.lerp(pt,k)
    eye=a.lerp(dest,k)+V((103,48,67))*sin(pi*k)
    z=(eye-v).normalized()
    x=V((0,0,1)).cross(z).normalized()
    r=Matrix((x,z.cross(x),z)).transposed()
    return eye,r,(eye-v).length,mix(float(start[3]),16.,k),mix(float(start[4]),lens,k),float(start[5])*(1-k),float(start[6])*(1-k)
def dimensions():
    if station:return (1008,1344) if tall else (2048,864)
    return (960,1706) if tall else (1728,1080)
def projection(pt,pose,w,h):
    xyz,r,focus,stop,lens,_,_=pose
    local=r.transposed()@(V(pt)-xyz)
    return [.5+local.x*lens/(36*(-local.z)),.5-local.y*lens/(36*(-local.z))*(w/h)*(.75 if station else 1.)]
W,H=dimensions()
if args.breeze:
    # Same sensor, projection and lens as the final pose. Animate only the
    # foliage and real cloth. The scale, knobs and lamp stay pixel-registered.
    import coda
    assert station and S.frame_end==392
    folder=output/'moves'/'breeze'/gate
    folder.mkdir(exist_ok=True,parents=True)
    xyz,rot,focus,stop,lens,sx,sy=path(total)
    place(xyz,rot,focus,stop,lens)
    cam.data.sensor_width=48
    cam.data.shift_x=-sx;cam.data.shift_y=sy
    S.view_settings.exposure=.15-.21
    coda.prepare(S)
    for f in range(args.from_frame,min(args.to_frame,coda.LENGTH-1)+1):
        file=folder/('%04d.png'%f)
        if not args.redo and file.exists():continue
        S.frame_set(f);render(file,W,H)
    print('Finished the listening loop')
if station:
    radio_points={'power':[34.48,-37.,28.4], 'pilot':[34.48,-36.8,37.8], 'vol':[19.6,-47.3,36.1], 'tune':[52.9,-47.3,36.1], 'rvol':[29.15,-47.3,36.1], 'rtune':[66,-47.3,36.1],
        'start':[11.9,-38.3,71.8], 'stop':[62.9,-38.3,71.8], 'needleA':[11.9,-38.4,83.9], 'needleB':[62.9,-38.4,83.9], 'lowA':[11.9,-38.4,64.0], 'lowB':[62.9,-38.4,64.0], 'glassA':[6.7,-38.4,86.2],'glassB':[68.2,-38.4,59.0]}
    def worldpoint(v):return V(PLACE)+Matrix.Rotation(ANGLE,3,'Z')@V(v)
    if args.trace:
        # Top left, top right, bottom right and bottom left on the inside lip.
        corners=[worldpoint((x,-38.29,z)) for x,z in [(6.54,86.26),(68.26,86.26),(68.26,58.94),(6.54,58.94)]]
        frames=[]
        for frame in range(total+1):
            points=[]
            for corner in corners:
                u,v=projection(corner,path(frame),W,H)
                points.append([round(.125+u*.75,7),round(v,7)])
            frames.append(points)
        (public/'station'/('lcd-'+gate+'.json')).write_text(json.dumps({'points':[list(v) for v in corners],'frames':frames},separators=(',',':')),encoding='utf8')
        print('Exported projections',gate,frames[-1])
    data={key:projection(worldpoint(point),path(total),W,H) for key,point in radio_points.items()}
    (folder/'marks.json').write_text(json.dumps(data),encoding='utf8')
proofs=([0,35,69,102] if station else [0,12,26,40])
for f in ([] if args.breeze or args.trace else proofs if args.proof else range(args.from_frame,min(args.to_frame,total)+1)):
    file=folder/('%04d.png'%(466+f if args.letter else f))
    if not args.redo and file.exists():continue
    S.frame_set((290 if station else 0)+f)
    xyz,rot,focus,stop,lens,sx,sy=path(f)
    place(xyz,rot,focus,stop,lens)
    cam.data.sensor_width=48 if station else 36
    cam.data.shift_x=-sx;cam.data.shift_y=sy
    # Slight amber shift as the sun reaches the grille.
    if station:S.view_settings.exposure=.15-.21*smooth(20,102,f)
    if args.proof:render(file,W//2,H//2)
    else:render(file,W,H)
