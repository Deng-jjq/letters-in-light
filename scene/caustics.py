"""A small, local irradiance cache for a stationary, water-filled vase.
Cycles' shadow caustics handle the broad highlights. This follows refracted
rays through the nested interfaces to recover the fine, moving-camera-stable
portion of the caustic that would be lost to animation denoising.
All distances and the ray footprints below are in millimetres.
"""
from core import *
import numpy as np

def unit(v):
    return v/np.maximum(1e-9,np.linalg.norm(v,axis=1,keepdims=True))

def snell(d,n,eta):
    e=np.broadcast_to(eta,(len(d),))[:,None]
    c=-(d*n).sum(1,keepdims=True)
    k=1-e**2*(1-c*c)
    return unit(e*d+(e*c-np.sqrt(np.maximum(k,0.)))*n),k[:,0]>0.

def surface(profile):
    radius,height=np.transpose(profile)
    def sample(positions):
        x,y,z=positions.T
        r=np.interp(z,height,radius)
        slope=(np.interp(z+1.24,height,radius)-np.interp(z-1.24,height,radius))/2.48
        return r,unit(np.stack([x,y,-slope*r],axis=1))
    return sample

def trace(outer,inner,entry,axis,mask,g,w):
    # Entry, inside wall, water surface, far wall, and exit. A second
    # quadratic solve at the new height accounts for taper of the carafe.
    def cross(p,d,wall,exit):
        a=(d[:,:2]**2).sum(1)
        b=(p[:,:2]*d[:,:2]).sum(1)
        sq=(p[:,:2]**2).sum(1)
        q=p
        for it in range(4):
            r,normal=wall(q)
            k=b*b-a*(sq-r*r)
            t=(-b+exit*np.sqrt(np.maximum(0.,k)))/np.maximum(a,.001)
            q=p+d*t[:,None]
        n=wall(q)[1]
        return q,n,(k>0.)&(t>0.)&(q[:,2]>6.5)
    d=np.broadcast_to(axis,entry.shape)
    d,good=snell(d,outer(entry)[1],1./g)
    p,n,ok=cross(entry,d,inner,-1)
    ok&=good&mask
    dry=p[:,2]>47.5
    d,k=snell(d,n,g/np.where(dry,1.,w))
    ok&=k
    t=(47.5-p[:,2])/np.minimum(-.001,d[:,2])
    q=p+d*t[:,None]
    enters=dry&((q[:,:2]**2).sum(1)<20.52**2)
    wet,k=snell(d,np.array([[0.,0.,1.]]),1./w)
    p=np.where(enters[:,None],q,p)
    d=np.where(enters[:,None],wet,d)
    p,n,k=cross(p,d,inner,+1)
    ok&=k
    d,k=snell(d,-n,np.where(dry&~enters,1.,w)/g)
    ok&=k
    p,n,k=cross(p,d,outer,+1)
    ok&=k
    d,k=snell(d,-n,g)
    ok&=k&(d[:,2]<-.04)
    pt=p-d*(p[:,2]/np.minimum(-.001,d[:,2]))[:,None]
    return pt[ok,:2],ok

def illuminate(parent,profile):
    outer=surface(profile[7:20])
    inner=surface(list(reversed(profile[27:36])))
    x,z=np.meshgrid(np.linspace(-23.55,23.55,336),np.linspace(10,113.,328))
    x=x.flatten()
    z=z.flatten()
    r=outer(np.stack([x,x,z],axis=1))[0]
    rad=np.maximum(0.,r*r-x*x)
    entry=np.stack([x,-np.sqrt(rad),z],axis=1)
    side=304
    span=162.
    lux=np.zeros((side,side,4),np.float32)
    for slope,ratio,energy in ((1.13,.567,1.),(.714,.356,.54)):
        axis=unit(np.array([[0.,1.,-slope]]))[0]
        for channel,(g,w) in enumerate(((1.486,1.331),(1.489,1.334),(1.494,1.337))):
            pts,sel=trace(outer,inner,entry,axis,rad>0.,g,w)
            sx,sy=pts.T
            den=1/sqrt(1+ratio**2)
            u=(sx-sy*ratio)*den
            v=(-sy-sx*ratio)*den
            # The stems interrupt, rather than erase, the caustic fan.
            intensity=(1.-.6*np.exp(-((x[sel]-.1*z[sel]+3.)/3.)**2))
            energy_map=np.histogram2d(v,u,bins=side,range=[[-span*.75,span*.25],[-span*.5,span*.5]],weights=intensity)[0]
            lux[:,:,channel]+=energy_map*energy/slope*.133
    # Integrate the finite solar disc on the desk.
    for _ in range(4):
        for a in [0,1]:
            lux=.5*lux+.25*np.roll(lux,1,axis=a)+.25*np.roll(lux,-1,axis=a)
    lux[:,:,:3]=np.maximum(0,lux[:,:,:3]-.43)*np.array([1.,.905,.797])
    lux[:,:,3]=1.
    data=D.images.new('Irradiance • transmitted sunlight',side,side,alpha=False,float_buffer=True)
    data.colorspace_settings.name='Non-Color'
    data.pixels.foreach_set(lux.ravel());data.update();data.pack()
    m=D.objects['Writing desk'].data.materials[0]
    coords=node(m,'TexCoord',object=parent).outputs['Object']
    uv=vm(m,'ADD',scalevec(m,coords,(1/span,1/span,0.)),(.5,.75,0))
    light=feeds(m,node(m,'TexImage',image=data,extension='CLIP'),Vector=uv).outputs[0]
    p=principal(m)
    base=p.inputs['Base Color'].links[0].from_socket
    con(m,blend(m,base,light,1.,'MULTIPLY'),p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value=6.6

