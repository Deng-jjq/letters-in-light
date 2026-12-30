// Letterpress + watercolours for eight sides. Millimetres, top-left origin.
// Each print remains a separate photograph at its original aspect ratio.
// Only paper and ink are drawn here. Light, shadows and page bends are 3D.
const {createCanvas,GlobalFonts,Path2D}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path');
const parts=process.argv.includes('--layers');
const sizes=require('./prints.json'),base=path.resolve(__dirname,'../working/studio/'+(parts?'parts':'ink'));
fs.mkdirSync(base,{recursive:true});
GlobalFonts.registerFromPath('C:/Windows/Fonts/STXINGKA.TTF','Pen');
GlobalFonts.registerFromPath('C:/Windows/Fonts/georgiai.ttf','Serif');
GlobalFonts.registerFromPath('C:/Windows/Fonts/Inkfree.ttf','Ink');
const W=134.5,H=196.2,px=12;
let c,g,side,seed=6603195;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const between=(a,b)=>a+(b-a)*rand();
const ink='#392521',graphite='#59463d',rose='#b14944',ochre='#a56a2c',green='#486447',blue='#32647a';
const layouts={},theme={};
function area(x,y,deg,paint){
  g.save();g.translate(x,y);g.rotate(deg*Math.PI/180);paint();g.restore();
}
function pathInk(d,color=ink,wd=.55,fill='',dashes=[]){
  const p=new Path2D(d);
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(color){g.strokeStyle=color;g.lineWidth=wd;g.setLineDash(dashes);g.stroke(p);g.setLineDash([])}
}
function circle(x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
function ellipse(x,y,w,h,tilt,color,fill,wd=.5){
 g.beginPath();g.ellipse(x,y,w,h,tilt,0,Math.PI*2);
 if(fill){g.fillStyle=fill;g.fill()}
 if(color){g.strokeStyle=color;g.lineWidth=wd;g.stroke()}
}
function words(str,x,y,size=7,angle=0,color=ink,font='Pen',space=0){
 area(x,y,angle,()=>{
    let a=0;g.fillStyle=color;
    const loose=font==='Pen';
    for(const letter of [...str]){
      const t=size*(loose?between(.963,1.048):1);
      g.font=t+'px "'+font+'"';
      const width=g.measureText(letter).width;
      area(a,loose?between(-.29,.29)+.16*Math.cos(a*.34):0,loose?between(-4.5,3.6):0,()=>g.fillText(letter,0,0));
      a+=loose?width*.96+space:width+space;
    }
 });
}
function highlighter(x,y,w,h,col,angle=0){
 area(x,y,angle,()=>{
  g.save();g.lineCap='round';
  for(let j=0;j<34;j++){
    const xx=between(-1,2),yy=between(-.52,.52)*h;
    g.globalAlpha=between(.06,.21);
    pathInk('M '+xx+' '+yy+' q '+w*.5+' '+between(-1,1.55)+' '+(w+between(-1,1.55))+' '+between(-1,1),col,h/5);
  }
  g.restore();
 });
}
function sparkle(x,y,s,c=ochre){
 area(x,y,between(-13,13),()=>{
  g.scale(s,s);pathInk('M0 -5 Q1 -.4 3.6 .15 Q.6 .8 0 5 Q-.7 .73 -3.6 .25 Q-.7 -.33 0 -5Z',c,.5,'#f3d58b');
 });
}
function tape(x,y,w,h,col,angle=0,pattern=0){
 area(x,y,angle,()=>{
   g.save();
   g.beginPath();g.moveTo(0,0);g.lineTo(w,0);
   for(let j=.42;j<=h;j+=.37)g.lineTo(w+between(-.55,.55),j);
   g.lineTo(w,h);g.lineTo(0,h);
   for(let j=h;j>=0;j-=.39)g.lineTo(between(-.6,.5),j);
   g.closePath();g.fillStyle=col;g.fill();g.clip();
   if(pattern===1)for(let j=-h;j<=w+h;j+=3.15)pathInk('M '+j+' 0 l -4 '+h,'#fffae77e',1.05);
   if(pattern===2)for(let j=-1;j<=w;j+=4.85)for(let k=2;k<h;k+=4.4)circle(j+Math.round(k/4)%2*2,k,.83,'#fffae799');
   if(pattern===3){
    for(let x=0;x<w;x+=3.45)pathInk('M '+x+' 0 v '+h,'#fff1ca72',.81);
    for(let y=0;y<h;y+=3.45)pathInk('M 0 '+y+' h '+w,'#fff1ca72',.81);
   }
   g.globalAlpha=.09;
   for(let i=0;i<w*h*10;i++)circle(rand()*w,rand()*h,between(.025,.18),i%3?'#fff8e5':'#54311f');
   g.restore();
 });
}
function daisy(x,y,r,col,center='#c98835',rot=0){
 area(x,y,rot,()=>{
  for(let i=0;i<7;i++){
   g.rotate(Math.PI*2/7);ellipse(.04,-r*.58,r*.245,r*.46,between(-.09,.04),col,'#fff7df',.32);
  }
  circle(0,0,r*.245,center);
 });
}
function tulip(x,y,s,tilt,tone){
 area(x,y,tilt,()=>{
   g.scale(s,s);pathInk('M0 0 C-.5 6 3 17 1 27',green,.62);
   pathInk('M1 25 Q-9 18 -8 6 Q-1 12 1 25Z M1 22 Q2 9 9 8 Q6 16 1 22Z',green,.45,'#94a07c99');
   pathInk('M-1 0 Q-9 -2 -6 -13 L-2 -10 L.7 -14 L4 -10 L7 -12 Q8 -2 1 0Z',rose,.55,tone);
   pathInk('M-6 -12 Q2 -8 2 -.7 M6 -11 L.1 -6',rose,.38);
 });
}
function label(t,x=12,y=16,c=rose){words(t,x,y,3.68,-1,c,'Serif',.61)}
function sticker(x,y,w,h,color,rotation,paint){
 area(x,y,rotation,()=>{
  g.save();g.shadowColor='#512f2336';g.shadowOffsetX=5;g.shadowOffsetY=12;g.shadowBlur=13;
  g.fillStyle=color;g.fillRect(0,0,w,h);g.restore();paint();
 });
}
function page(id,kind,accent){
 c=createCanvas(Math.round(W*px),Math.round(H*px));g=c.getContext('2d');g.scale(px,px);
 side=id;layouts[id]={photos:[],color:accent,kind};
 g.lineCap=g.lineJoin='round';g.fillStyle='#fbf3e7';g.fillRect(0,0,W,H);
 if(kind==='rule')for(let y=16.7;y<H-9;y+=8.14)pathInk('M8 '+y+' H126.5','#cbb89c89',.112);
 else if(kind==='dot')for(let y=11;y<H-9;y+=5.02)for(let x=9;x<W-7;x+=5.02)circle(x,y,.18,'#bfa9929a');
 else {
   g.strokeStyle='#cfc5aa86';g.lineWidth=.113;
   for(let y=11;y<H-9;y+=6.21)pathInk('M8 '+y+' H126.5','#bfbaa58a',.11);
   for(let x=8;x<W-7;x+=6.21)pathInk('M'+x+' 11 V185','#bfbaa58a',.11);
 }
}
function save(){
 const n='ABCD'.indexOf(side[0])*2+(side[1]==='l'?7:8),left=side[1]==='l';
 const x=left?11:114;
 words(String(n).padStart(2,'0'),x,188,4.25,0,graphite,'Serif',.68);
 pathInk('M'+(left?19:105)+' 186.6h6','#b1977e',.14);
 fs.writeFileSync(path.join(base,side+'.png'),c.toBuffer('image/png'));
}
function print(key,cx,cy,w,angle,opts={}){
 const h=w*sizes[key].height/sizes[key].width;
 const b=opts.b??2.8,caption=opts.margin??4.3;
 const a=angle*Math.PI/180;
 const item={key,cx,cy,w,h,angle,b,caption};
 layouts[side].photos.push(item);
 const stock=g;
 let cut;
 if(parts){
    // Keep each mount, its tape and handwriting in its own transparent
    // layer. The photograph can then be placed behind it at the native ratio.
    const width=w+22,height=h+22+caption;
    cut=createCanvas(Math.round(width*px),Math.round(height*px));
    g=cut.getContext('2d');g.scale(cut.width/width,cut.height/height);
    g.lineJoin=g.lineCap='round';
    g.translate(width/2,h/2+11);
 }
 area(parts?0:cx,parts?0:cy,parts?0:angle,()=>{
  const width=w+b*2,height=h+2*b+caption;
  g.save();g.shadowColor=parts?'transparent':'#38262080';g.shadowOffsetX=4.8;g.shadowOffsetY=10;g.shadowBlur=11.5;
  g.fillStyle='#fffbf5';g.fillRect(-w/2-b,-h/2-b,width,height);
  g.restore();
  if(parts)g.clearRect(-w/2,-h/2,w,h);
  pathInk('M'+(-w/2)+' '+(-h/2)+' h'+w+' v'+h+' h-'+w+'Z','#7b574538',.33);
  if(opts.note)words(opts.note,-w/2+2,h/2+b+caption*.68,opts.sz||4.8,-1,opts.ink||graphite,opts.font||'Pen');
  if(opts.tape){const [tx,ty,len,t,colour,r,p]=opts.tape;tape(tx,ty-h/2,len,t,colour,r,p)}
 });
 if(parts){
   fs.writeFileSync(path.join(base,'mount-'+key+'.png'),cut.toBuffer('image/png'));
   g=stock;
 }
 return item;
}
// A. In the previous spread the portrait is surrounded by these very flowers.
page('Al','dot',rose);
label('04   /   in bloom',13.4,17.6,rose);
highlighter(14,39,52,4.7,'#ffc3ba',-3);
words('这一整片春天',13,40,9.75,-3);
tulip(101,26,.8,-19,'#e29485ae');tulip(115,19,.63,13,'#dc7f90aa');
print('tulips',66.5,89,104, -3.8,{b:3.7,margin:9,note:'粉的、红的，还有一点点紫。',sz:5.45,tape:[-16,-8,36,9,'#8b977e',7,1]});
pathInk('M23 141 q-8 0 -10 5 q-3 6 3 8 M12 153 l5 2 l-.9 -5',graphite,.43);
words('挑不出来。',26,145,6.5,-1,graphite);
const colors=['#efb1b3','#e3776d','#a92548','#87345b','#774267'];
colors.forEach((col,i)=>{highlighter(22+18*i,156+Math.sin(i)*1.7,12,8,col,-9+i*4)});
ellipse(82,156.5,11,8,-.21,rose,null,.42);
words('那就都贴上。',52,178,6.9,1,ink);
sparkle(109,172,.6);sparkle(114,167,.38);save();

page('Ar','rule',rose);
label('a little higher',16,18,green);
print('volunteer',76.6,86,79,3.9,{margin:6.5,b:3.2,note:'伸手，差一点点。',sz:4.8,tape:[-26,-6,35,9,'#dca984',-5,2]});
pathInk('M20 46 c12 10 3 17 1 12 c-2 -5 14 -6 21 3 M36.5 59 L43 61.5 L42 55.5',rose,.63);
daisy(21.8,35.1,7.5,'#864c34');daisy(119,136,5.8,green);
area(18,84,-5,()=>[...'抬头看！'].forEach((v,i)=>words(v,0,i*9,7.6,0,rose)));
words('有的花长在脚边，',14,166.4,7.15,-1.4);
words('有的要踮起脚。',33,179,7.15,-1.4);
pathInk('M47 181 Q69 179 82 180.1',rose,.5);save();

// B. Two honest little views of a real shelf. Small phone pictures stay small.
page('Bl','grid',green);
label('05   /   keep smile',14,17,green);
print('garden',63,77.5,81.7,-4.6,{margin:8.9,note:'今天也没浇水。',sz:5.7,tape:[-9,-8,36,10,'#9ca483',3.9,3]});
area(100,140,7,()=>{
 pathInk('M-10 2 L-7 19 Q0 22 7 19 L10 2 Z',graphite,.54,'#e9c4a6');
 pathInk('M-4 2 C-6 -21 5 -21 4 2 M-4 -4 Q-14 -5 -11 -13 Q-8 -15 -8 -9 L-4 -9 M4 -8 Q8 -9 8 -16 C14 -18 11 -5 4 -4',green,.66,'#a5b083');
 pathInk('M0 -14 V.5 M-2 -11 L-1.6 -7 M2 -9 V-6 M-2 -4 V-.5',green,.25);
 pathInk('M-4 10 Q0 14 4 10',rose,.56);circle(-4,7,.65,ink);circle(3,7,.66,ink);
 daisy(1,-15,3.8,rose);
});
highlighter(16,154,57,5.5,'#d4dcaf',-4);
words('窗台小住户',15,154.5,9,-4.3);
words('三盆，刚好挤一排。',17,174,6.87,.8,graphite);
sparkle(111,27,.64);sparkle(115,21,.4);save();

page('Br','dot',green);
words('把小角落收拾一下',14,27,7.8,-1.7);
pathInk('M15 30 Q56 27 83 29',green,.5);
sticker(11,51,62,70,'#e9dcbb',-7,()=>{
 words('今天的清单',5,11,6.1,1,graphite);
 ['贴福字','擦桌子','给它们晒太阳'].forEach((t,i)=>{
  const y=26+i*15;
  pathInk('M6 '+(y-4.6)+' h4.7 v4.7 h-4.7 Z',green,.42);
  pathInk('M5.8 '+(y-3.4)+' l2.3 3 l5.2 -7',rose,.64);
  words(t,14,y,5.9,0,ink);
 });
 tape(17,-5,28,8,'#89a293',4.5,1);
});
print('shelf',95.8,93.6,51.2,6,{b:2.3,margin:7,note:'过年啦！',sz:5.1,tape:[-6,-6,21,7,'#c2786b',-3.7,2]});
area(101,48,42,()=>{
 pathInk('M-10 -10 H10 V10 H-10 Z','#883424',.48,'#bd4032');
 area(0,0,-42,()=>words('福',-6.68,4.68,13.5,0,'#ffdea1'));
});
area(30,140,7,()=>{pathInk('M-8 -3 Q-3 5 7 0 M4 -3 L7 0 L4 4',rose,.52)});
words('明明才刚收好，',18,155,7.4,2);
words('怎么又摆满了。',39,171.6,7.4,-1.5);
daisy(111,162,6,rose);save();

// C. Classroom, the sky outside, an evening game and something cold.
page('Cl','rule',blue);
label('06   /   after class',13,17,blue);
highlighter(13,38,51,4.6,'#b4d6e1',-3.5);
words('轮到你讲了',13,39.2,9.3,-3.4);
area(103,26,7,()=>{
 pathInk('M-8 2 Q-13 -19 -6 -15 Q-3 -14 -3 -3 L2 -3 C3 -20 11 -19 7 1 C14 11 4 15 -5 13 Q-15 9 -8 2Z',ink,.49,'#fff8ee');
 circle(-4,5,.62,ink);circle(3.5,5,.62,ink);
 pathInk('M-2 7 Q-1 9 0 7.4 Q1 9 2 7',ink,.37);
 ellipse(-7,7,1.9,.9,-.1,null,'#eda897');ellipse(6,7,1.9,.9,.1,null,'#eda897');
 daisy(8,-2,3.3,ochre);
});
print('talk',65,88,99.2,-2.1,{margin:6,note:'前排两位旁听生。',sz:5.5,tape:[-35,-6,37,9,'#97b3ba',-2.1,1]});
print('clouds',90.5,158,54.1,5.5,{b:2.2,margin:2.6,tape:[-3,-5,21,6,'#d1b484',5.3,3]});
words('再看一眼',12.8,151,6.6,-3);
words('窗外。',19.6,162,6.6,-3);
pathInk('M36 166 q11 5 19 -2 M51 162 L56 163 L54 168',blue,.56);save();

page('Cr','grid',blue);
words('下课以后',15.4,26,9.4,1.4);
sparkle(57.2,20,.62);sparkle(65,15,.38);
print('pool',50.2,66,63.8,4.5,{b:2.6,margin:8,note:'这一杆…',sz:5.4,tape:[-21,-7,29,8,'#9caa8a',-7.5,1]});
area(103,60,-8,()=>{
 circle(0,0,10.5,'#2e3832');circle(-1.7,-1,5.4,'#fbf5e4');
 words('8',-4.6,1.3,8.1,0,ink,'Serif');
 pathInk('M-7 -10 L-10 -15 M0 -14 V-18 M7 -11 L11 -16',green,.72);
 pathInk('M-3 14 Q-1 33 -24 42 M-20 35 l-5 7 l8 1',blue,.51,null,[1.5,1.65]);
});
print('ice',86.2,136,63.3,-5,{b:2.7,margin:7.8,note:'加一球冰淇淋。',sz:4.7,tape:[-11,-7,26,7.3,'#d4a777',6.8,2]});
words('等一下，',12,116,6.8,-3,graphite);
words('先拍！',18,127.6,6.8,-3,graphite);
area(33,152,-9,()=>{
 pathInk('M-9 -4 Q-4 -19 7 -8 Q12 -4 8 3 L-10 3Z',ochre,.56,'#f6d69e');
 pathInk('M-12 1 L12 1 Q9 13 -2 12 Q-10 10 -12 1Z M-5 13 h9',graphite,.64,'#fff9e8');
 pathInk('M5 0 L12 -13 Q17 -16 17 -13 L8 1',blue,.48,'#a6bec1');
 circle(-6,-4,2,'#e7a641');circle(-.8,-5,1.9,rose);
});save();

// D. The pen leaves a blue line that ends with a frequency pencilled in.
page('Dl','dot',blue);
label('07   /   on the way',14,17,blue);
words('走慢一点',14,39,10.2,-3.6);
pathInk('M14 42 Q41 40 59 41',rose,.66);
print('bridge',65,92,97.8,-3.8,{margin:9.2,note:'红书包，很好认。',sz:5.6,tape:[-19,-6,43,8,'#c78370',7,3]});
area(101,28,11,()=>{
 pathInk('M-6 -7 C-8 -13 5 -14 5 -7 M-11 2 L-13 1 Q-18 10 -11 12 M10 1 C16 1 16 11 11 12',ink,.52);
 pathInk('M-11 14 Q-13 -9 -5 -9 H4 Q13 -8 10 14Z',graphite,.65,'#c85b4b');
 pathInk('M-7 11 L-7 6 Q-7 3 -5 3 H5 Q7 4 7 6 L7 11Z M-6 5 H6',ink,.46,'#d66a52');
 pathInk('M0 -6 V-1',ink,.54);
});
words('你在看什么呀？',15,156,7.45,-1);
pathInk('M17 170 Q36 165 49 174 T81 171 Q98 154 104 168 Q109 184 92 173 Q83 164 115 155',blue,.5,null,[1.85,1.65]);
circle(16,170,1.5,blue);
pathInk('M108 154 L116 154 L112 160',blue,.67);save();

page('Dr','rule',blue);
label('a little further',15,17,blue);
print('ship',68,68,102,2.1,{margin:6.7,note:'只拍到一艘船。',sz:5.4,tape:[-19,-7,40,9,'#86a6ae',-6,1]});
area(105,118,-7,()=>{
 pathInk('M-14 0 L0 -13 L2 -3 L14 0 L7 7 L-7 7Z M-14 0 L-2 -1 L1 4 L3 -2 L14 0 M0 -13 L-2 -1',blue,.5,'#fff9eb');
 pathInk('M-20 9 q6 2 11 0 t11 0 t11 0 t9 0',blue,.39);
});
words('浪声倒是很近。',14,137.2,7.4,-2.4);
sticker(18,151.4,97,24,'#efdbbd',-2.8,()=>{
  tape(63,-4.3,22,7,'#d2a089',5,2);
  words('FM',7,15.5,5.1,0,blue,'Serif');
  words('92.7',17.7,16.3,9.1,0,blue,'Serif',.3);
  pathInk('M42 5 V19',blue,.21);
  words('留了一首歌',48,15,6.55,0,ink);
  pathInk('M83 12 l9 -1 l-4 -3 M92 11 l-3 4',rose,.54);
});save();
fs.writeFileSync(path.join(base,'list.json'),JSON.stringify(layouts,null,2));
console.log('Eight sides, '+Object.values(layouts).flatMap(x=>x.photos).length+' separate prints.');

if(parts){
 const scraps=[];
 const draw=(id,name,w,h,kind,paint)=>{
    const unit=14;
    c=createCanvas(w*unit,h*unit);g=c.getContext('2d');g.scale(unit,unit);
    g.lineJoin=g.lineCap='round';paint();
    fs.writeFileSync(path.join(base,id+'.png'),c.toBuffer('image/png'));
    scraps.push({key:id,name,w,h,kind});
 };
 draw('iris-bloom','两枝郁金香',40,52,'贴纸',()=>{
   tulip(12.8,21,1.04,-13,'#eaa7a5');tulip(28,15,.87,15,'#f2b8bf');
   pathInk('M14 34 Q11 27 19 34 C25 29 29 35 19 35 Q14 39 11 42 M19 34 L25 43',rose,.92);
 });
 draw('shasta','小雏菊',30,30,'贴纸',()=>daisy(15,15,13.5,'#795531','#eab858',13));
 draw('shy','旁听生',34,39,'贴纸',()=>area(17,21,-2,()=>{
   const shape='M-11 1 Q-16 -19 -9 -19 Q-4 -19 -4 -5 L2 -5 C3 -24 15 -23 10 -2 C19 11 7 16 -5 15 Q-21 10 -11 1Z';
   pathInk(shape,'#fff9ef',1.85,'#fff9ef');pathInk(shape,graphite,.57);
   ellipse(-7.6,6,3.4,1.7,0,'','#ffcbc8');ellipse(7.8,5.8,3.1,1.56,0,'','#ffcbc8');
   pathInk('M-2.1 7 Q-1.4 9 0 7 Q1.4 9.3 2.3 7',graphite,.56);
   circle(-5,2,.88,ink);circle(4.5,1.7,.92,ink);
   daisy(-11.4,-3.5,4.35,ochre);
 }));
 draw('pot','小盆栽',34,44,'贴纸',()=>area(17,24,0,()=>{
    pathInk('M-5 0 L-5 -7 Q-14 -7 -14 -14 Q-11 -20 -9 -12 L-5 -12 Q-5 -22 0 -22 Q5 -22 5 -7 Q10 -7 10 -13 Q15 -16 14 -9 Q14 -3 5 -2 L5 3Z',green,.53,'#8f9d76');
    pathInk('M-13 0 H13 L9 16 Q0 21 -9 16Z M-12 4 H12',graphite,.52,'#eab690');
    circle(-4,9,.84,ink);circle(4,9,.84,ink);pathInk('M-2 12 Q0 14 2 12',rose,.6);
    daisy(3,-17,4.6,rose);
 }));
 draw('sea','小纸船',46,28,'贴纸',()=>area(23,15,0,()=>{
    pathInk('M-19 -1 L0 -14 L5 -3 L19 -1 L10 7 L-10 7Z',blue,.65,'#fffdf2');
    pathInk('M-19 -1 H-6 L0 4 L6 -1 H19 M0 -14 L-6 -1 M-6 -1 L3 -3',blue,.55);
    pathInk('M-22 9 q6 3 11 0 t11 0 t11 0 t10 0',blue,.6);
 }));
 draw('twinkle','两粒星星',27,26,'贴纸',()=>{sparkle(8,16,1.89);sparkle(20,7,1.12)});
 draw('stamp','花信邮票',36,43,'票根',()=>{
   g.fillStyle='#f8ead5';g.fillRect(2,2,32,39);
   g.save();g.globalCompositeOperation='destination-out';
   for(let x=2.15;x<=34;x+=3.46){circle(x,2,.97,ink);circle(x,41,.97,ink)}
   for(let y=2.9;y<=41;y+=3.55){circle(2,y,1,ink);circle(34,y,1,ink)}
   g.restore();
   pathInk('M4.5 4.5 H31.5 V38.5 H4.5 Z',graphite,.32,'#f0c7b8');
   tulip(17,15,.62,-9,'#da8986');words('08',23,12,4.2,0,ink,'Serif');
   words('M A Y',12,36,3.85,0,ink,'Serif');
 });
 draw('station','午后电台票根',84,32,'票根',()=>{
   pathInk('M1 1H83V11Q78 16 83 21V31H1V21Q6 16 1 11Z','#ac6759',.4,'#f5d1be');
   pathInk('M64 2V30',rose,.44,'',[1,1.2]);pathInk('M6 4H60V28H6Z',rose,.22);
   words('FM  92.7',11,17,10,0,rose,'Serif');words('letters in light',13,24,4,0,graphite,'Serif',.27);
   words('07',68,19,6,0,graphite,'Serif');sparkle(55,20,.76,rose);
 });
 draw('airmail','纸信封',51,35,'票根',()=>{
   pathInk('M1 2 H50 V33 H1Z M1 33L25 14L50 33',graphite,.46,'#f7e1c9');
   pathInk('M1 2L25.5 21L50 2Z',graphite,.48,'#f9ebdd');
   circle(25,19,5.25,'#c16d5d');words('光',22.05,21,6.2,0,'#fff9ef');
 });
 for(const [id,n,col,pattern] of [['rose-tape','格纹胶带','#c78272d9',3],['sage','鼠尾草胶带','#82906dcf',1],['ginger','杏色胶带','#deb081ce',2],['sea-tape','海蓝胶带','#86a8b2d6',3]]){
    draw(id,n,52,13,'胶带',()=>tape(1.5,1.5,49,10,col,0,pattern));
 }
 fs.writeFileSync(path.join(base,'tray.json'),JSON.stringify(scraps,null,2));
}
