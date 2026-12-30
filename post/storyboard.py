"""Create the screening booklet from the twelve delivered frames for each gate."""
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics as metrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from pypdf import PdfReader
from os import environ
import sys
diary_only='--diary' in sys.argv
import json

root=Path(__file__).resolve().parents[1]
art=root/'working'/'boards'
fonts=Path(environ.get('WINDIR','C:/Windows'))/'Fonts'
for short,name in [('Song','STSONG.TTF'),('Title','STZHONGS.TTF'),('Regular','msyh.ttc'),('Latin','calibri.ttf'),('Italic','georgiai.ttf'),('Mono','consola.ttf')]:
    metrics.registerFont(TTFont(short,str(fonts/name)))
keys=json.loads((art/'keys.json').read_text())
pages=[
  ('窗帘动了','越过她的肩膀，看见桌上的粉色相机。','风掀起一角纱帘，瓶里的花跟着晃了晃。她面前有一本合着的日记，旁边放着两张相纸。'),
  ('封面的花','三枝郁金香，烫在粉色布面上。','窗前的花垂下头，封面上也有三枝。两张照片靠在手账旁，第一张里，窗边的光落在她发梢。'),
  ('抬眼','光斑掠过相机，光圈轻轻收拢。','手账退到右下角，焦点回到相机。日光扫过粉色皮革，镜头里的光圈收拢了一点。'),
  ('玻璃里的窗','光圈缓缓张开，窗格映进镜片。','相机始终放在桌上。随着视点靠近，粉色皮革退到两侧，窗格的倒影在玻璃深处滑过。'),
  ('对准刻度','贴近镜圈，留住上沿的「2.8」。','镜圈顺时针转过八十度，刻度「2.8」停在指针下。玻璃里的窗光慢慢铺开，照亮一圈黄铜和浅粉色的台面。'),
  ('窗边的光','转盘就位，第一台相机等你按下快门。','按下快门，照片从相机里缓缓吐出来。画面里的她，正是刚才在桌上看到的那一帧。'),
  ('最后一张','第六台相机吐出一张格子帽的照片。','视线跟着相纸落向桌面。刚刚用快门印出的那张照片，顺着页边滑进封面下。'),
  ('等你翻开','照片已经收好，日记还合着。','桌面只剩两片花瓣。停在这里，直到你轻点封面、向右拖动，或继续向下滚动。'),
  ('揭开封面','书脊留在桌上，封面从左边抬起。','手指移动时，露出的第一页越来越宽。向回拖，封面就会原路合上。'),
  ('藏在纸页里','帽檐和江风，排在第一组。','点照片读故事，拖纸页往回看。卷起的纸上，胶带、题字和小页签跟着换到了另一边。'),
  ('写给你','花与信封留在左边，右页是信。','读到这里，可以轻点信纸，把字展开来看。再翻回前一页，就会遇见开场放在桌边的两张照片。'),
  ('还是那扇窗','视线从信纸抬起，回到相机和花。','窗前还吹着风。日记摊开在画面下方，窗边的相机始终没有挪开。')
]
outdir=root/environ.get('WINDOW_STAGE','.')/'output'/'pdf'
outdir.mkdir(parents=True,exist_ok=True)
filename=(root/'working'/'look'/'Window-Diary.pdf') if diary_only else outdir/'Window-Storyboard.pdf'
W,H=1440,848
c=canvas.Canvas(str(filename),pagesize=(W,H),pageCompression=1,invariant=1)
c.setTitle('光影来信 · 窗边与手账分镜')
c.setAuthor('Letters in Light')
c.setSubject('从窗边进入转盘，跟着最后一张相纸回到书桌')
c.setViewerPreference('DisplayDocTitle','true')
paper='#FAF6F1';ink='#312622';mute='#6A5751';accent='#975748';soft='#897670';line='#D7C8BD'
def text(x,y,t,font='Song',size=16,color=ink,track=0,align='left'):
    w=metrics.stringWidth(t,font,size)+max(0,len(t)-1)*track
    left=x-w if align=='right' else x-w/2 if align=='center' else x
    if not (left>=0 and left+w<=W+1):raise ValueError((t,left,w))
    o=c.beginText(left,H-y);o.setFillColor(HexColor(color));o.setFont(font,size);o.setCharSpace(track);o.textOut(t);o.setCharSpace(0);c.drawText(o)
    return w
def rule(x,y,end,weight=.85):
    c.setStrokeColor(HexColor(line));c.setLineWidth(weight);c.line(x,H-y,end,H-y)
def page():
    c.setFillColor(HexColor(paper));c.rect(0,0,W,H,fill=1,stroke=0)
def photo(i,x,y,w,h,tall=False):
    p=(art/(('P' if tall else 'H')+str(i)+'.jpg'))
    if not p.exists():raise FileNotFoundError(p)
    iw,ih=ImageReader(str(p)).getSize()
    frac=min(w/iw,h/ih);dw=iw*frac;dh=ih*frac
    c.drawImage(str(p),x+(w-dw)/2,H-y-h+(h-dh)/2,dw,dh)
def jump(name,x,y,w,h):
    c.linkRect('',name,(x,H-y-h,x+w,H-y),relative=0,thickness=0)
def timestamp(i):
    t=keys[i]/24
    return '%02d:%05.2f'%(int(t//60),t%60)

margin=53;gap=23
width=(W-2*margin-gap*2)/3;height=width*9/16
sections=['窗边的午后','翻开手账']
starts=[6] if diary_only else [0,6]
for base in starts:
    second=bool(base)
    goto='contents'+str(6-base)
    own='contents'+str(base)
    name=sections[int(second)]
    page();c.bookmarkPage(own);c.addOutlineEntry(name,own,level=0)
    text(margin,67,'光影来信','Title',38,ink,7)
    text(margin+202,63,'LETTERS IN LIGHT','Latin',15,mute,3.25)
    text(W-margin,62,('下篇' if second else '上篇')+'   /   '+name,'Song',19,mute,1.2,align='right')
    rule(margin,93,W-margin)
    for k in range(6):
        i=k+base
        title,caption,detail=pages[i]
        x=margin+(width+gap)*(k%3);y=118+(k//3)*341
        photo(i,x,y,width,height)
        text(x,y+height+31,'%02d'%(i+1),'Italic',20,accent)
        text(x+40,y+height+31,title,'Title',22,ink,1.15)
        text(x+width,y+height+30,timestamp(i),'Mono',15,mute,.3,'right')
        length=text(x,y+height+61,caption,'Regular',15.25,mute,.15)
        assert length<width
        jump('shot'+str(i),x,y,width,height+66)
    rule(margin,790,W-margin)
    text(margin,821,'点击画面查看横竖屏构图。时间码对应完整演示影片。','Regular',14.25,mute,.23)
    if not diary_only:
        text(W-margin,821,('上篇   /   窗边的午后' if second else '下篇   /   翻开手账'),'Regular',15,accent,.44,'right')
        jump(goto,W-margin-215,792,218,49)
    else:text(W-margin,821,'LETTERS IN LIGHT    /    24 FPS','Mono',15,accent,.32,'right')
    c.showPage()
    for k in range(6):
        i=base+k
        title,caption,detail=pages[i]
        page();c.bookmarkPage('shot'+str(i));c.addOutlineEntry('%02d   %s'%(i+1,title),'shot'+str(i),level=1)
        x=margin;right=W-margin
        text(x,61,'光影来信','Title',24,ink,4.5)
        text(x+143,59,'LETTERS IN LIGHT','Latin',14,mute,3.1)
        text(right,60,'返回分镜总览','Regular',15,mute,.6,'right')
        jump(own,right-158,28,158,48)
        rule(x,88,right)
        y=116;mh=670;mw=mh*9/16;dw=right-mw-40-margin
        dh=dw*9/16
        photo(i,x,y,dw,dh)
        photo(i,right-mw,y,mw,mh,True)
        line_y=y+dh
        text(x,line_y+56,'%02d'%(i+1),'Italic',29,accent,.4)
        text(x+63,line_y+57,title,'Title',31,ink,2.3)
        text(x+dw,line_y+54,timestamp(i),'Mono',19,mute,.8,'right')
        length=text(x,line_y+102,detail,'Song',18.7,ink,.15)
        assert length<dw-5,(i,length,dw)
        rule(x,line_y+133,x+dw)
        text(x,line_y+163,name+'    /    %02d  /  12'%(i+1),'Regular',13.5,mute,.5)
        text(x+dw,line_y+163, 'FRAME %04d'%keys[i],'Mono',14.2,mute,.4,'right')
        if k<5:jump('shot'+str(i+1),x,y,dw,dh)
        else:jump(own if diary_only else goto,x,y,dw,dh)
        c.showPage()
c.save()
check=PdfReader(str(filename));assert len(check.pages)==len(starts)*7
for i,p in enumerate(check.pages):
    src=p.extract_text()
    if i%7:
        idx=starts[i//7]+i%7-1
        assert pages[idx][0] in src and pages[idx][-1] in src
    assert len(p['/Annots'])>0
print(filename.name,filename.stat().st_size,len(check.pages),'pages')
