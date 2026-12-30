"""Clothbound album. The mounted pictures, ink and pages travel together.
Both sides of each turning leaf are built in 3D at true scale.
"""
from core import *
from track import smooth
import binding
from return_path import (BOOK_X,BOOK_Y,PAGES,LETTER,END,SIX_X,SIX_Y,SIX_ANGLE,
                         SIX_WIDTH,SIX_H,SIX_PAGE,CLOSED,journal_angle,page_arc,print_pos,print_angles)
PHOTOS=[('sun.jpg',1182/886,'窗边的光'),('flowers.jpg',1440/1110,'花间回眸'),
        ('print3.jpg',1440/1070,'一抹深蓝'),('print4.jpg',1440/1473,'发间彩虹'),
        ('print5.jpg',1440/1080,'江边的风'),('print6.jpg',1080/1293,'帽檐之下')]
LETTER_LINES=['翻到最后，才发现我总在拍些小事。','阳光穿过你的发梢，彩线绕进辫子，',
              '还有一顶把眼睛藏起来的格子帽。','','我喜欢你看向镜头的样子，','也喜欢你忘了镜头还在的样子。',
              '','下一卷，换我坐到你身边。','我们把相机调成十秒自拍，好不好？']

def freeze(par):
    C.view_layer.update()
    for child in list(par.children_recursive):
        if child.type not in ('FONT','CURVE'):continue
        ev=child.evaluated_get(C.evaluated_depsgraph_get())
        me=D.meshes.new_from_object(ev)
        ob=instance(child.name+' • ink',me,None,child.parent,child.location.copy(),child.rotation_euler.copy())
        ob.scale=child.scale.copy()
        D.objects.remove(child,do_unlink=True)
    C.view_layer.update()

def rig(turn,start,z0,z1):
    # An album leaf is stiff in the middle and flexes near the binding.
    # Integrate the curved neutral axis, then transform the ink and photos
    # along its normal. The curling leading corner trails the lower edge.
    keys=list(range(start,start+45,2))
    freeze(turn)
    for part in list(turn.children_recursive):
        if part.type!='MESH':continue
        m=turn.matrix_world.inverted() @ part.matrix_world
        inv=m.inverted()
        samples=[m@vert.co for vert in part.data.vertices]
        for sign in (-1,1):
            pts=[]
            for x,y,z in samples:
                s=-x
                a=sign*(.235+.095*y/98)
                length=min(s,31.)
                # bend through 31mm nearest the binding, then a rigid print
                q=a*length/31.
                px=-31*sin(q)/a-(s-length)*cos(q)+z*sin(q)
                pz=31*(1-cos(q))/a+(s-length)*sin(q)+z*cos(q)
                pts.append(inv@V((px,y,pz)))
            weights=[]
            for f in keys:
                u=page_arc(f,start)
                b=sin(2*pi*u)
                weights.append((f,max(0,b*sign)))
            key_shape(part,'Following the spine '+str(sign),pts,weights)
        tip=[]
        for x,y,z in samples:
            # Gentle diagonal twist, with no stretch at the binding.
            a=.14*y/98*(x/134)
            tip.append(inv@V((x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a))))
        key_shape(part,'Fore-edge',tip,[(f,sin(page_arc(f,start)*pi)**2) for f in keys])
    mot(turn,'rotation_euler',[(f,(0,pi*page_arc(f,start),0)) for f in keys])
    mot(turn,'location',[(f,(0,0,mix(z0,z1,page_arc(f,start))+.38*sin(page_arc(f,start)*pi))) for f in keys])

def build(tall=False):
    rng=random.Random(1611)
    cover=binding.linen()
    page=material('Natural Japanese paper','fbf2e4',.73)
    edges=material('Deckle edges','e1cfbc',.64)
    rule=material('Faint ruling','cdbfa9',.81)
    bronze=material('Pale gold','bd8754',.34,.78)
    ink=material('Warm black ink','422e29',.74)
    cinnabar=material('Faded red ink','995938',.75)
    frame=material('Matte instant print','fffaf1',.59,Sheen_Weight=.04)
    for m in (page,edges,frame):
        bump(m,noise(m,tex(m),9.,2),.000026,.36)
    book=group('03   •   Letters in light',world,(BOOK_X,BOOK_Y,.06),(0,0,journal_angle(tall)))
    board=binding.boards(book,cover,edges,page,animated=True)
    fallen_petals(book)
    graphite=material('Pencil','71504c',.84)
    washi=[]
    for name,colour in [('Petals','c88176'),('Faded indigo','8099a1'),('Linen','c69d66'),('Sage','839480')]:
        tape=material(name+' • washi tape',colour,.64,Sheen_Weight=.074)
        flecks=noise(tape,tex(tape),4.32,2)
        con(tape,blend(tape,colour,'fff7d4',mathnode(tape,'MULTIPLY',flecks,.53)),principal(tape).inputs[0])
        bump(tape,flecks,.000028,.53)
        washi.append(tape)
    def write(root,words,x,y,sz=6,angle=0,col=None):
        for i,char in enumerate(words):
            if char.isspace():continue
            t=i*sz*.9
            h=rng.uniform(-.27,.28)+.16*sin(i*.64)
            text(root,'Brush',char,col or ink,(x+t*cos(angle),y+h+t*sin(angle),.077),sz*rng.uniform(.962,1.028),'STXINGKA.TTF',(0,0,angle+rng.uniform(-.071,.07)))
    def mount(root,index,x,y,iw,rot,depth=.52):
        file,ratio,title=PHOTOS[index-1]
        m=material('Colour print • '+str(index),'ffffff',.49,Coat_Weight=.01,Coat_Roughness=.51,Specular_IOR_Level=.072)
        colour=blend(m,bitmap(m,file),'fff8ec',.076,'MULTIPLY')
        con(m,colour,principal(m).inputs['Base Color'])
        con(m,colour,principal(m).inputs['Emission Color'])
        principal(m).inputs['Emission Strength'].default_value=.254
        paper=group('Instant print %02d'%index,root,(x,y,depth),(0,0,rot))
        w=iw+10;ih=iw/ratio;h=ih+23
        def p(x,y):return (x,y,.142*(x/52)**2+.24*(y/60)**2-.12*sin(y*.053))
        base=grid(paper,'Border %02d'%index,lambda u,v:p(w*(u-.5),h*(v-.5)),24,27,frame)
        solid(base,.32)
        grid(paper,'Emulsion %02d'%index,lambda u,v:p(iw*(u-.5),ih*(v-.5)+6.5),24,27,m,(0,0,.028),uv=True)
        # Hand lettering printed on the wide, unexposed margin.
        text(paper,'Frame number','0 '+str(index),cinnabar,(-w/2+10,-h/2+8,.47),4.1,'georgiai.ttf',(0,0,-.04))
        strip=group('Title on the print',paper,(0,-h/2+8.7,.29))
        write(strip,title,-10.82,0.,7.53,.015,ink)
        def tape(tx,ty,length,width,angle,style):
            # A fibrous strip crosses the raised edge of the sheet. It
            # rests on the album page at either end outside the photo.
            def pt(u,v,extra=0):
                a=(u-.5)*length+(.31*sin(v*23)+.26*sin(v*77))*(abs(2*u-1)**13)
                b=(v-.5)*width
                x=tx+a*cos(angle)-b*sin(angle)
                y=ty+a*sin(angle)+b*cos(angle)
                out=max(abs(x)-w/2,abs(y)-h/2)
                z=p(min(w/2,max(-w/2,x)),min(h/2,max(-h/2,y)))[2]+.089
                return x,y,mix(z,-depth+.089,smooth(.1,3.2,out))+extra
            solid(grid(paper,'Torn washi',pt,38,31,washi[style]),.042)
            if style in (0,1):
                for i in range(2,23,2):
                    u=i/24
                    path=[pt(u+.052*(j/20-.5),j/20,.011) for j in range(21)]
                    bundle(paper,'Stripe',[path],frame,.122,False,1)
        if index==1:tape(-10,h/2-1.7,38,10,.082,2)
        if index==2:tape(3,h/2+.3,43,10.4,.043,0)
        if index==3:
            tape(-w/2+5,h/2-5,34,9,.695,1)
            tape(w/2-5,-h/2+6,35,8,.768,1)
        if index==4:tape(-6,h/2-.4,45,10,-.048,3)
        if index==5:tape(11,h/2-.4,44,10.3,-.047,2)
        return paper
    def side(parent,sign,z,idx,verso=False):
        root=group('Facing page '+str(idx),parent,(0,0,(-z if verso else z)),(0,pi if verso else 0,0))
        # A narrow darkening at the binding is a physical gutter.
        if not verso:
            def leaf(u,v):
                x=u*134.5+.12;y=196.2*(v-.5)
                return sign*x,y,(-.235*exp(-x/4.8)+.047*(x/135)**4*sin(v*5.1))
            o=grid(root,'Leaf '+str(idx),leaf,52,15,page,reverse=sign<0)
            solid(o,.25)
        lines=[[(sign*(8+k*7.27),j*8.14,.022) for k in range(17)] for j in range(-10,11)]
        bundle(root,'Ivory ruling',lines,rule,.039,False,0)
        if idx in (1,2,3,4,5,6):
            poses=[(68.,19.,95.,-.076),(-69.,6.,94.,.076),(69.,5.,94.,.081),
                   (-69.,13.,81.,-.096),(70.,18.,94.,.091),(SIX_X,SIX_Y,SIX_WIDTH,SIX_ANGLE)]
            x,y,w,r=poses[idx-1]
            mount(root,idx,x,y,w,r)
            notes=[
                ('连发梢也在发光。',),
                ('花开了满满一片。','你刚好抬头。'),
                ('牛仔裙和车身，','碰巧是两种蓝。'),
                ('一缕蓝，一缕粉。',),
                ('桥少了一截，','照片却刚刚好。'),
                ('帽檐快要碰到鼻尖了。',)]
            base=[-55,-57,-57,-62,-47,-65][idx-1]
            offset=[-29,-37,-32,-31,-36,-36][idx-1]
            for j,row in enumerate(notes[idx-1]):
                write(root,row,x+offset+8*j,base-j*13,7.9,.017-.005*j,graphite)
            if idx in (2,5):
                binding.sprig(root,cinnabar if idx==2 else washi[3],x+40,base-9,.068,.49)
            if idx==4:
                # A few loose coloured threads tucked under a square of tape.
                for i,m in enumerate((washi[1],cinnabar,bronze)):
                    cord=[(x-30+60*t/77,-78+2.8*sin(.114*t+i*2*pi/3),.323+.173*cos(.114*t+i*2*pi/3)) for t in range(78)]
                    bundle(root,'Embroidery silk',[cord],m,.16,False,2)
                box(root,'Sample tape',(x-21,-78,.614),(10.8,11.7,.118),washi[2],.045).rotation_euler.z=.086
            if idx==1:
                binding.sprig(root,washi[3],x+4,-76,.086,.39)
            return
        if idx=='return':
            envelope(root,frame,cinnabar,bronze,write)
        else:
            write(root,'写给你',18,76,9.,.026,cinnabar)
            for j,txt in enumerate(LETTER_LINES):write(root,txt,15+(j%3)*1.07,53-13.5*j,7.22,.004*sin(j))
    writing_tools(book)
    side(board,1,9.36,5)
    side(book,-1,9.36,'return')
    binding.divider(book,3,9.36)
    for j,(front,back) in enumerate(((6,3),(4,1),(2,'letter'))):
        start=PAGES[j]
        a=9.36+2.14*(3-j);b=9.36+2.14*(j+1)
        turn=group('Leaf %d • reversible'%j,book,(0,0,a))
        side(turn,-1,.125,front)
        side(turn,1,.125,back,True)
        binding.divider(turn,j,0)
        rig(turn,start,a,b)
    # Bind in the seated pose before adding the independent entrance.
    card=D.objects['Instant print 06']
    mot(card,'location',[(f,tuple(print_pos(f)-V((0,0,SIX_PAGE)))) for f in range(CLOSED+1)])
    mot(card,'rotation_euler',[(f,tuple(print_angles(f,tall))) for f in range(CLOSED+1)])
    # The exposed binding grows and shrinks with the stack on each side.
    for i in range(3):
        bundle(book,'Sewn signature',[[(.17*sin(j*1.4),-97.5+195*j/42,9.26+.2*i) for j in range(43)]],edges,.17,False,2)
    control_reflections(book,.692)
    return book


def writing_tools(book):
    # An uncapped pen just outside the opening framing, with a faceted nib.
    ink=material('Oxblood lacquer','432629',.28,Coat_Weight=.4,Coat_Roughness=.11)
    resin=material('Walnut resin','2a1c19',.28)
    brass=material('Rolled brass','d7a36c',.23,.84)
    matte=material('Black enamel','241d19',.37)
    stand=group('Fountain pen',book,(169,1,5.69),(-1.566,.0,-.161))
    spin(stand,'Lacquer', (0,0,0),[(.1,-57),(3.3,-56.6),(4.45,-55.2),(5.12,-36),(5.29,23),(5.29,32),(4.79,33),(.1,33)],ink,96,False,False,True)
    spin(stand,'Nib section',(0,0,0),[(.1,30),(4.66,30),(4.71,34),(4,41),(4.31,45),(4.41,46),(.1,46)],resin,96,False,False,True)
    for z,r,h in [(-54.6,4.63,1.31),(-52.6,4.72,.54),(24,5.4,.56),(28,5.46,2.14),(33,4.91,.78),(45,4.52,1)]:
        disc(stand,'Gold collar',(0,0,z),r,h,brass,.13,False,80)
    ball(stand,'Feed',(0,.45,49.44),(2.33,1.96,6.62),matte)
    def nib(u,v):
        k=2*u-1;w=(4.13*sin((.53+v*.47)*pi)**1.13+.22)*(1-.32*exp(-v*11))
        return k*w,-3.5+1.43*k*k*(1-v)+v*1.03,46+v*15
    solid(grid(stand,'Fine gold point',nib,17,20,brass),.173)
    ball(stand,'Piercing',(0,-3.34,51.31),.48,matte)
    bundle(stand,'Nib slit',[[(0,-3.28,51.63),(0,-2.52,61)]],matte,.048)
    # Cap posted on the barrel.
    spin(stand,'Cap • lacquer',(0,0,0),[(.1,-72),(4.21,-71.62),(5.36,-70.15),(5.85,-65),(5.87,-22),(4.92,-22),(4.89,-66),(.1,-69)],ink,96,False,False,True)
    for z,h in [(-66.1,1.37),(-27.7,.39),(-24.7,2.4)]:
        disc(stand,'Cap band',(0,0,z),5.96,h,brass,.12,False,80)
    bundle(stand,'Spring clip',[[(0,-4.,-66),(0,-7.81,-65.2),(0,-7.65,-42),(0,-7.28,-34)]],brass,.93)
    ball(stand,'Clip bead',(0,-7.04,-34.37),(1.52,1.2,1.74),brass)


def envelope(root,paper,ink,brass,write):
    """A very flat, folded piece of stationery nested under the last leaf."""
    stock=material('Envelope • peony','eac2b4',.69,Sheen_Weight=.052)
    blush=material('Envelope • reverse','dea99d',.71)
    for m in [stock,blush]:
        bump(m,noise(m,tex(m),6.8,3),.000024,.41)
    slip=group('An unsent letter',root,(-69,-4,.114),(0,0,.078))
    box(slip,'Stationery', (0,0,.078),(106,71,.15),blush,.061)
    # Overlapping paper triangles with visible folded edges.
    for j,(x,y,z,mat) in enumerate([(-52.92,35.4,.247,stock),(52.92,-35.4,.252,stock)]):
        o=mesh('Side fold',[(x,y,z),(x,-y,z),(-x*.13,0,z)],[(0,1,2)],mat,slip)
        solid(o,.061)
    a=mesh('Lower fold',[(-52.92,-35.36,.384),(52.92,-35.36,.384),(4.,4.7,.39),(-4.,4.7,.39)],[(0,1,2,3)],stock,slip)
    solid(a,.087)
    b=mesh('Folded flap',[(52.96,35.39,.525),(-52.96,35.39,.525),(-5.4,-7.92,.53),(0,-9.66,.529),(5.4,-7.92,.53)],[(0,1,2,3,4)],stock,slip)
    solid(b,.071)
    bundle(slip,'Foil edging',[[(-52.61,35.46,.566),(-5.4,-7.64,.57),(0,-9.35,.57),(5.4,-7.64,.57),(52.61,35.46,.566)]],brass,.123)
    # A pressed, gummed paper seal is thin enough to close under the letter.
    seal=material('Paper seal','b25a54',.49,.137)
    disc(slip,'Rosette',(0,-6,.715),10.38,.221,seal,.1,False,80)
    circle=[(9.13*cos(i*tau/88),-6.+9.13*sin(i*tau/88),.855) for i in range(89)]
    bundle(slip,'Seal • border',[circle],brass,.166)
    text(slip,'Letter • mark','光',paper,(0,-6,.86),10.79,'STZHONGS.TTF')
    binding.sprig(root,ink,-70,57,.1,.764)
    write(root,'下 一 卷',-87,-65,8.32,.008,ink)
    text(root,'Imprint','L E T T E R S   I N   L I G H T',ink,(-68,-79,.083),3.94,'georgia.ttf')

def fallen_petals(book):
    # Time has passed. The loose prints from the opening are now mounted
    # on spread III. Two petals occupy the space under the lens instead.
    from florals import petal_material
    for j,(x,y,h,angle,scale) in enumerate([(-192,11,.36,.84,1.),(-221,-16,.36,-2.32,.82)]):
        petal=group('Fallen • '+str(j+1),book,(x,y,h),(0,0,angle))
        def curl(u,t):
            s=2*u-1
            a=sin(t*pi)**.54
            w=(.35+10.3*a*(.6+.97*t))
            return (w*s+2*sin(t*2.8),39*(t-.5)-2.5*t*s*s,
                    4.4*(1.1-.43*t)*(s*a)**2+12.2*(t-.46)**2+.44*sin(9*t+2.8*s+j)+.36*s)
        o=grid(petal,'Downy tepal',curl,32,41,petal_material((j+1)%3),uv=True)
        o.scale=(scale,)*3
        solid(o,.13)

