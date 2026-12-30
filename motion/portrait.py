"""9:16 gate on the same dolly, with more headroom for mobile and a centered witness mark."""
from track import *
GATE=9/16
def compose(f):
    _,_,_,_,_,sx,sy,r=pose(f)
    w=shape([(0,.746,0),(29,.737,-.0012),(97,.956,0),(131,.944,-.0015),(180,.693,-.002),(224,.628,0),(265,.625,.0007),(287,.692,.0055),(302,.798,.009),(318,.979,.011),(330,1.09/1.02,0)],f)
    cx=shape([(0,.604,0),(23,.601,-.0003),(66,.508,-.002),(111,.451,0),(147,.447,.00036),(188,.478,.00056),(220,.491,.00035),(251,.5,0)],f)
    cy=shape([(0,.559,0),(40,.542,-.0012),(102,.511,0),(133,.507,0),(187,.539,.0004),(222,.549,.00066),(253,.602,0)],f)
    x=(.5-cx)/w
    y=(.5-cy)/ASPECT/w
    y=lerp(y,r/w+(.1545-.5)/GATE,ease(266,309,f))
    return w,x,y
def portrait_pose(f):
    eye,rot,focus,n,mm,_,_,r=pose(f)
    w,x,y=compose(f)
    return eye,rot,focus,n/w,mm/w,x,y,r/w
