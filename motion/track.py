"""One continuous take at 24 fps. Positions relative to camera optical axis in mm."""
import math
from math import sin,cos,pi,exp,sqrt
import numpy as np
v=lambda *a:np.array(a,dtype=float)
def sat(t):return max(0.,min(1.,t))
def ease(a,b,t):
    x=sat((t-a)/(b-a))
    return x**3*(10-15*x+6*x*x)
def smooth(a,b,t):
    x=sat((t-a)/(b-a))
    return x*x*(3-2*x)
def lerp(a,b,t):return a+(b-a)*t
def shape(knots,t):
    if t<=knots[0][0]:return knots[0][1]
    for (a,x,s),(b,y,r) in zip(knots,knots[1:]):
        if t<=b:
            k=(t-a)/(b-a)
            return lerp(x,y,k*k*(3-2*k))+(b-a)*k*(1-k)*(s*(1-k)-r*k)
    return knots[-1][1]
ANG=.525
WIDTH=36.
RIM=26.9
ASPECT=16/9
END=384
MATCH=330
N=v(sin(ANG),-cos(ANG),0)
RIGHT=v(cos(ANG),sin(ANG),0)
Z=v(0,0,1)
LENS=RIGHT*13+N*42+Z*53
PRINT=v(131,-132,26)
def pose(f):
    # Arc around a motionless prop. Rack focus and return to the same optical axis.
    sweep=ease(13,218,f)
    yaw=lerp(.042,ANG,sweep)
    elev=shape([(0,.326,0),(24,.32,-.0003),(113,.536,0),(213,.019,-.0012),(246,0,0)],f)
    dist=shape([(0,768,0),(29,754,-1.3),(96,521,-2.05),(121,482,-1.1),(175,408,-2.2),(214,314,-2.5),(257,185,-3.05),(280,117,-2.7),(302,66,-1.95),(330,RIM*(48/WIDTH)/1.09,0)],f)
    cam=LENS+dist*v(cos(elev)*sin(yaw),-cos(elev)*cos(yaw),sin(elev))
    aim0=v(-49,0,72)
    aim1=v(115,-141,23)
    aim2=v(9,-8,72)
    a=ease(9,112,f);b=ease(106,213,f);c=ease(174,245,f)
    target=lerp(lerp(lerp(aim0,aim1,a),aim2,b),LENS,c)
    z=cam-target;z/=np.linalg.norm(z)
    x=np.cross(Z,z);x/=np.linalg.norm(x)
    y=np.cross(z,x)
    rot=np.array((x,y,z)).T
    k=ease(37,101,f)*(1-ease(119,169,f))
    subject=lerp(LENS-N*13,PRINT,k)
    focus=np.dot(cam-subject,z)+12*ease(159,223,f)-25*ease(210,283,f)
    fstop=shape([(0,5.,0),(53,4.53,-.022),(91,5.81,.037),(115,6.73,0),(142,5.12,-.045),(186,6.2,.073),(235,12,.05),(264,17,.3),(300,34,.8),(330,64,0)],f)
    lens=48.
    r=(RIM/dist)*(lens/WIDTH)
    dx=.18*ease(264,MATCH,f)
    dy=(r-.335/ASPECT)*ease(.17,.47,r)
    return cam,rot,focus,fstop,lens,dx,dy,r
def project(f,pt):
    cam,rot,focus,fstop,lens,sx,sy,_=pose(f)
    q=rot.T@(pt-cam)
    return (q[0]/-q[2]*lens/WIDTH+.5+sx, .5+ASPECT*(sy-q[1]/-q[2]*lens/WIDTH),-q[2]-focus)
if __name__=='__main__':
    fmt=lambda a:' '.join('%5.1f'%x for x in a)
    print('frame | camera position | glass x/y/focus err | portrait | flower base | window | ring radius')
    for f in [0,30,60,80,100,114,135,155,181,208,250,266,275,290,298,310,322,330]:
        print('%3d|'%f,fmt(pose(f)[0]),*[fmt([a*(1 if k==2 else 100) for k,a in enumerate(project(f,p))]) for p in [LENS,PRINT,v(161,50,0),v(60,255,45)]],round(pose(f)[-1],3))
