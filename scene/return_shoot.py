"""The second take uses the same daylight, window, prop and optics as the first."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import shoot,folio,florals,curtain
from core import S,D
from return_path import CLOSED,PAGES,LETTER,END,view
def table(tall):
    S.frame_end=END
    # Continue the same grain under the lower edge of a tall viewport.
    top=D.objects['Writing desk']
    for p in top.data.vertices:
        if p.co.y<0:p.co.y-=265
    D.objects['Ledge'].location.y+=38
    folio.build(tall)
    florals.build()
    curtain.build()
    shoot.setupcam(lambda f:view(f,tall),[
        (0,'Paper'),(CLOSED,'The diary'),(PAGES[0],'VI / V'),(PAGES[1],'IV / III'),(PAGES[2],'II / I'),
        (PAGES[3],'The envelope'),(LETTER,'Letter'),(END,'Window')])
    # Leave a third more real image on the sides. At the original aspect
    # ratio the scale, projected position and field of view remain intact.
    S.render.resolution_x=round(S.render.resolution_x*4/3)
    S.camera.data.sensor_width=48.
    if shoot.a.breeze:
        import coda
        coda.prepare(S)
    if shoot.a.matte:
        print6=D.objects['Instant print 06']
        for ob in S.objects:
            if ob.type in ('MESH','CURVE','FONT') and ob not in print6.children_recursive:ob.visible_camera=False
        S.render.film_transparent=True
        S.render.image_settings.color_mode='RGBA'
shoot.main(table,'Window-Return')

