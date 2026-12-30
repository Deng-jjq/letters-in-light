"""A second, silent window loop. Start at the last frame of the diary.
Only wind-driven geometry keeps moving. The physical diary, metallic
collar, lens assembly and optical camera stay at their resting positions.
"""
import bpy
import numpy as np
from breeze import LENGTH

WIND=('Left gauze','Right gauze','Stem • lever','Bloom angle','Garden •','Canopy shadows')

def cycle(curve,last):
    # Project the recent real movement onto three smooth, periodic modes.
    # Anchor the displacement at zero so the first exposure registers.
    samples=np.array([curve.evaluate(f) for f in range(last-LENGTH,last)],dtype=float)
    origin=curve.evaluate(last)
    if np.ptp(samples)<1.e-7:return None
    spectrum=np.fft.rfft(samples)
    spectrum[4:]=0
    spectrum[3]*=.7
    phase=np.fft.irfft(spectrum,n=LENGTH)
    wave=phase-phase[0]
    amplitude=.74
    if curve.data_path.startswith('key_blocks'):
        # Limit excursions of the blend shapes without clipping the wave.
        if wave.max()>1.e-8:amplitude=min(amplitude,(.998-origin)/wave.max())
        if wave.min()<-1.e-8:amplitude=min(amplitude,(-.998-origin)/wave.min())
    return origin+max(0,amplitude)*wave

def prepare(scene):
    last=scene.frame_end
    scene.frame_set(last)
    origin=scene.camera.matrix_world.copy()
    fixed=[(ob,ob.matrix_world.translation.copy()) for ob in (
        bpy.data.objects['Instant print 06'],bpy.data.objects['Front hinge'],
        bpy.data.objects['Fountain pen'],bpy.data.objects['Rosette'])]
    moving=[]
    for action in bpy.data.actions:
        for slot in action.slots:
            bag=action.layers[0].strips[0].channelbag(slot)
            if not bag:continue
            for curve in bag.fcurves:
                rest=curve.evaluate(last)
                wind=cycle(curve,last) if action.name.startswith(WIND) else None
                keys=curve.keyframe_points
                keys.clear()
                if wind is None:
                    keys.insert(0,rest,options={'FAST'})
                else:
                    moving.append(action.name)
                    for f in range(-3,LENGTH+4,3):
                        key=keys.insert(f,float(wind[f%LENGTH]),options={'FAST'})
                        key.interpolation='BEZIER'
                curve.update()
    assert all(any(name.startswith(label) for name in moving) for label in WIND)
    scene.frame_end=LENGTH-1
    for marker in list(scene.timeline_markers):scene.timeline_markers.remove(marker)
    scene.timeline_markers.new('Window after the last letter',frame=0)
    for f in [0,57,91,167]:
        scene.frame_set(f)
        for ob,p in fixed:assert (ob.matrix_world.translation-p).length<.000001,ob.name
        assert (scene.camera.matrix_world.translation-origin.translation).length<.000001
        assert abs(scene.camera.matrix_world.to_quaternion().dot(origin.to_quaternion()))>.999999
    scene.frame_set(0)
    print('Coda • fixed camera and paper, animated tracks',len(moving),flush=True)
