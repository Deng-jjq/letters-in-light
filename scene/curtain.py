from core import *
def voile():
    m=material('Ivory linen • gauze','ffefe4',.77,Sheen_Weight=.38)
    v=tex(m,'UV')
    shade=blend(m,noise(m,scalevec(m,v,(134,6,1)),1.7,2),noise(m,scalevec(m,v,(7,183,1)),2.1,2),.55)
    fibers=ramp(m,shade,[(.23,'ae967e'),(.693,'fff6ec')])
    p=principal(m);con(m,fibers,p.inputs[0])
    feeds(m,p,Emission_Color=fibers,Emission_Strength=.265)
    b=bump(m,shade,.000209,.32)
    diffuse=shader(m,'BsdfTranslucent',Color=fibers,Normal=b.outputs[0])
    silky=mix_shader(m,p.outputs[0],diffuse.outputs[0],.535)
    clear=shader(m,'BsdfTransparent',Color='fffcf6')
    # Denser stitching along both selvages and the weighted bottom hem.
    xy=shader(m,'SeparateXYZ',Vector=v)
    edges=ramp(m,xy.outputs[0],[(0,.13),(.008,.13),(.009,.72),(.012,.11),(.015,.68),(.982,.68),(.984,.12),(.986,.56),(.987,.14),(1,.14)])
    edge=ramp(m,xy.outputs[1],[(0,.25),(.021,.25),(.022,.91),(.025,.33),(.026,1.)])
    factor=mathnode(m,'MULTIPLY',mathnode(m,'MULTIPLY',edge,edges),mathnode(m,'MULTIPLY_ADD',shade,.553,.08))
    finish(m,mix_shader(m,silky,clear.outputs[0],factor))
    return m
def build():
    room=group('05   •   Afternoon breeze',world,(0,0,-4),(0,0,-.103))
    cloth=voile()
    for side in (-1,1):
        nx=252;ny=108
        def vert(u,v,k1=0,k2=0,k3=0):
            # The heading stays fixed. Each fold opens from a different phase.
            left=side<0
            w=u if left else 1-u
            drape=w**5
            free=(1-v)**1.85*(.59+.41*w)
            phase=9.24*u*tau+1.73*side+1.16*sin(17*u)
            waves=phase+1.1*(1-v)**2+1.47*sin(v*4.1+u*3+side)+.28*sin(phase*.31+v*7)
            fall=.12+.88*(1-v)
            x=(-627+531*u if left else 222+575*u)
            x-=side*(drape*v**.67*120 + 8*sin(u*11+2.5*v))
            x+=fall*(2.85*cos(phase*1.1+3.2*v)+sin(phase*2+v*7)*.64)
            y=183+19*sin(waves)+7.4*cos(waves*1.83+v*1.76)+1.23*sin(phase*3.08-v*3.7)
            y-=18.2*fall*sin(u*5.4+v*3.88+side*2)+8*drape+26*sin(pi*v)
            z=40+525*v if left else 24+583*v
            z+=fall*(4*sin(phase+v)+10*sin(w*8+side)+drape*(96 if left else -3)+7)
            x+=free*(-21*k1-17*k2+5.43*k3*sin(phase*.43+v*9.))
            y+=free*(-24*k1*sin(u*5.3+v*3)-15*k2*cos(2*u+v*5.1)-5.4*k3*cos(phase+v*4.2))
            z+=free*(k1*4.6-k2*4.2+k3*1.52*cos(phase*2.))
            return x,y,z
        o=grid(room,'Left gauze' if side<0 else 'Right gauze',vert,nx,ny,cloth,uv=True)
        for k,offset in enumerate(((1,0,0),(0,1,0),(0,0,1))):
            pts=[vert(i/nx,j/ny,*offset) for j in range(ny+1) for i in range(nx+1)]
            def wave(t):
                return [.73*sin(t*.026+side*.4)+.22*sin(t*.061),.84*sin(t*.033-1.6+side*.7),.89*sin(t*.085+side*2.6)][k]
            key_shape(o,'Breeze '+str(k+1),pts,[(f,wave(f)) for f in range(-5,400,5)])
        o.visible_shadow=True

