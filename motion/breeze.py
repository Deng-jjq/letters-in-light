"""A stationary 7-second loop, keeping the exact pose used to open the dolly take.
Band-limit the environmental F-curves to three complete harmonics of the loop.
All motion is baked on the 3D objects, never applied as a warp to the render.
"""
import bpy
import numpy as np
from math import sin,tau
LENGTH=168
def periodic(action,curve):
    name=action.name
    path=curve.data_path
    i=curve.array_index
    hold=(name.startswith(('Viewpoint','Metered iris','Flint •','Inner crown')) or ('Reader' in name and i==1)
        or (name.startswith('Quiet glance') and i!=1))
    samples=np.array([curve.evaluate(f) for f in range(LENGTH)])
    amplitude=.32 if name.startswith('Window bounce') else .88
    if path=='energy':
        return np.array([samples[0]+.25*sin(tau*k/LENGTH)-.13*sin(tau*k*2/LENGTH) for k in range(LENGTH)])
    if hold or np.ptp(samples)<1e-6:
        return np.repeat(samples[0],LENGTH)
    coeff=np.fft.rfft(samples)
    coeff[4:]=0;coeff[3]*=.82
    loop=np.fft.irfft(coeff,LENGTH)
    result=samples[0]+amplitude*(loop-loop[0])
    # The gauze blend shapes use the unit interval on either side of rest.
    if path.startswith('key_blocks'):
        a=np.maximum(0,np.abs(result).max()-1)
        if a>0:
            fac=min(1.,max(.05,(1.-abs(samples[0]))/(abs(result-samples[0]).max()+1e-6)))
            result=samples[0]+fac*(result-samples[0])
    return result
def prepare(scene):
    scene.frame_set(0)
    for action in bpy.data.actions:
        for slot in action.slots:
            bag=action.layers[0].strips[0].channelbag(slot)
            if not bag:continue
            for curve in bag.fcurves:
                values=periodic(action,curve)
                keys=curve.keyframe_points
                keys.clear()
                for f in range(-3,LENGTH+4,3):
                    key=keys.insert(f,float(values[f%LENGTH]),options={'FAST'})
                    key.interpolation='BEZIER'
                curve.update()
    scene.frame_end=LENGTH-1
    scene.frame_set(0)
    for marker in list(scene.timeline_markers):scene.timeline_markers.remove(marker)
    scene.timeline_markers.new('Breeze • seamless 7 s loop',frame=0)
