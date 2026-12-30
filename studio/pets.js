// Original 76-dot sprite art. All coordinates live on the LCD's pixel grid.
// The GIF export and the music-driven sprites share these drawing routines.
export const size=76;
export const companions=[
 {name:'小花兔',key:'bunny'},
 {name:'围巾猫',key:'cat'},
 {name:'豆芽鸭',key:'duck'},
 {name:'耳机熊',key:'bear'}
];
export const palette=['00000000','3d2925','fff2d8','dfb792','eb928a','a5634b','ffc24e','87ae72','fffdf3','96644b','bc7753','774939','b4463f'];
const round=Math.round,pi=Math.PI;
const mix=(a,b,t)=>round(a+(b-a)*t);
export function sprite(type,time=0,pulse=0,energy=0,playing=false,tool){
 const map=tool||new Uint8Array(size*size);map.fill(0);
 const put=(x,y,c)=>{x=round(x);y=round(y);if(x>=0&&y>=0&&x<size&&y<size)map[y*size+x]=c};
 const rect=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,c)};
 function ellipse(x,y,w,h,c){
   x=round(x);y=round(y);w=Math.max(.5,w);h=Math.max(.5,h);
   for(let v=-Math.floor(h);v<=h;v++){
     const span=Math.floor(Math.sqrt(Math.max(0,1-v*v/((h+.22)*(h+.22))))*(w+.3));
     rect(x-span,y+v,2*span+1,1,c);
   }
 }
 function line(a,b,c,d,r,t){
   const n=Math.max(1,Math.abs(c-a),Math.abs(d-b));
   for(let i=0;i<=n;i++){
     const x=mix(a,c,i/n),y=mix(b,d,i/n);
     if(r===0)put(x,y,t);else ellipse(x,y,r,r,t);
   }
 }
 function path(list,r,t){
   for(let i=2;i<list.length;i+=2)line(list[i-2],list[i-1],list[i],list[i+1],r,t);
 }
 function oval(x,y,w,h,c,b=2){
   ellipse(x,y,w,h,1);ellipse(x,y,w-b,h-b,c);
 }
 function star(x,y,c){
    for(let i=-3;i<=3;i++)rect(x-Math.max(0,2-Math.abs(i)),y+i,2*Math.max(0,2-Math.abs(i))+1,1,c);
 }
 function flower(x,y){
   for(const r of [3.4,2.2])for(let j=0;j<5;j++){
     const p=2*pi*j/5-.4;
     ellipse(x+round(Math.cos(p)*3.3),y+round(Math.sin(p)*3.3),r,r,r>3?1:8);
   }
   ellipse(x,y,2.35,2.35,5);ellipse(x,y,1.5,1.5,6);
 }
 const t=playing?time:0;
 const swing=playing?Math.sin(t*6.28):0;
 const jump=playing?round(Math.min(7,5.65*pulse+Math.max(0,Math.sin(t*12.56))*1.1)):0;
 const side=playing?round(Math.sin(t*6.28-.65)*1.95):0;
 const tip=playing?round(Math.sin(t*6.28-1.1)*3):0;
 const turn=playing&&swing>.13?1:playing&&swing<-.13?-1:0;
 const blink=playing&&(t%2.89<.13||pulse>.94);
 const smile=playing&&(pulse>.35||energy>.47);
 const animal=type%4,bunny=animal===0,cat=animal===1,duck=animal===2,bear=animal===3;
 const x=37+side,y=(bunny?43:duck?39:41)-jump;
 const base=67-jump,coat=bear?10:duck?6:2;
 const ee=playing?round(Math.sin(t*12.56-1)*1.7):0;
 // Tail and back leg. Each foot has its own contact and lift phase.
 if(cat){
   const tail=[49,base-4,58,base-2,65,base-5,67,base-12+tip,64,base-15+tip];
   path(tail,4,1);path(tail,2,3);
   rect(63,base-10+tip,5,2,9);
 }
 if(bunny)oval(53,base-5,5,5,8);
 oval(37+turn,base-5,15,11,coat);
 ellipse(37+turn,base-3,10,7,duck?2:8);
 for(const s of [-1,1]){
   const lift=playing?Math.max(0,round(s*swing*3)):0;
   oval(37+10*s,base+2-lift,7,4.4,bear?9:duck?5:2);
   if(!duck)rect(35+10*s,base+3-lift,4,1,bear?10:3);
 }
 // Ears spring behind the face, settling a fraction after each hop.
 if(bunny){
   for(const s of [-1,1]){
     let top=x+s*11+tip,cap=y-28+(s>0?1:-1)+ee;
     if(s===1)top+=5;
     const shape=[x+s*9,y-10,x+s*11,y-21,top,cap];
     path(shape,6.8,1);path(shape,4.6,2);
     path([x+s*10,y-15,x+s*11,y-21,top,cap+1],2,4);
     rect(top-2,cap-3,4,1,8);
   }
 }else if(cat){
   for(const s of [-1,1]){
     const up=x+18*s+turn,yy=y-24+(s===turn?2:0);
     for(let h=0;h<18;h++){
       const dx=round(h*.55);
       const edge=s===1?up-dx:up-round(h*.16)-1;
       const length=dx+3+round(h*.16);
       rect(edge,yy+h,length,1,1);
       if(h>2)rect(edge+2,yy+h,length-4,1,h>6?4:s>0?9:2);
     }
   }
 }else if(duck){
   line(x,y-14,x+tip,y-24,1,1);
   oval(x-4+tip,y-24,6,3.6,7,1.4);oval(x+4+tip,y-27,5,4,7,1.4);
   line(x-4+tip,y-24,x+tip,y-22,0,1);line(x+4+tip,y-27,x+tip,y-23,0,1);
 }else{
   for(const s of [-1,1]){
     oval(x+s*17,y-13,8,8,9);oval(x+s*17,y-13,4,4,3,1);
   }
 }
 // A rounded cheek profile with a flat chin and a small lit edge.
 const half=duck?21:23,hi=duck?18:17;
 for(let i=-hi;i<=hi;i++){
   const s=i/hi,span=round(half*Math.pow(Math.max(.15,1-Math.pow(Math.abs(s),2.25)),.4)*(s<-.15?.94:1));
   rect(x-span,y+i,span*2+1,1,1);
   if(i<=-hi+1||i>=hi-1)continue;
   rect(x-span+2,y+i,span*2-3,1,i>hi-5?(bear?9:duck?5:3):coat);
   if(cat&&i<2){
     const r=round((2-i)*.64);
     if(r>0)rect(x+span-1-r,y+i,r,1,10);
   }
 }
 if(cat){
   for(let i=0;i<3;i++)line(x-6+5*i,y-14,x-5+5*i,y-10-(i%2)*2,1,i===2?9:3);
   for(const s of [-1,1]){
     line(x+s*19,y+5,x+s*26,y+3,0,1);
     line(x+s*19,y+7,x+s*26,y+8,0,1);
   }
 }
 if(bunny)flower(x+15+turn,y-11);
 if(duck)rect(x-11,y-12,7,2,2);
 if(bear){
   path([x-23,y-1,x-22,y-9,x-17,y-16,x-9,y-19,x+9,y-19,x+17,y-16,x+22,y-9,x+23,y],2,1);
   path([x-21,y-9,x-16,y-16,x-8,y-19,x+6,y-19],0,3);
   for(const s of [-1,1]){
      oval(x+s*23,y,5,9,11);
      rect(x+s*24-1,y-4,2,9,6);
   }
   ellipse(x,y+7,10,7,3);
 }
 const gaze=turn;
 for(const s of [-1,1]){
   const cx=x+s*(duck?9:10)+gaze,cy=y+1;
   if(blink){
     path([cx-3,cy,cx-1,cy-2,cx+1,cy-2,cx+3,cy],1,1);
   }else{
     ellipse(cx,cy,2.3,3.1,1);
     rect(cx-1,cy-2,2,2,8);
     put(cx+1,cy+2,5);
   }
   ellipse(x+s*15,y+6,4,2.2,bear?4:duck?12:4);
   if(!duck)for(let n=-1;n<=1;n++)line(x+s*15+2*n,y+7,x+s*15+2*n+1,y+5,0,3);
 }
 if(duck){
   oval(x+gaze,y+6,7,smile?5:3.5,12,1.6);
   rect(x-5+gaze,y+5,11,1,1);if(smile)ellipse(x+gaze,y+8,3,1,4);
 }else{
   if(bear){ellipse(x+gaze,y+3,3,2,1);rect(x-1+gaze,y+2,2,1,8)}
   if(smile){oval(x+gaze,y+8,3.6,3.6,4,1.6);rect(x-2+gaze,y+7,5,1,1)}
   else{
     const mx=x+gaze;
     path([mx-4,y+6,mx-2,y+8,mx,y+6,mx+2,y+8,mx+4,y+6],.65,1);
   }
 }
 if(cat){
   path([x-13,y+15,x,y+18,x+13,y+15],2,1);
   path([x-12,y+15,x,y+17,x+12,y+15],1,12);
   oval(x-1,y+18,3,3,6,1);
 }
 if(bunny||bear)star(37+turn,base-4,bear?6:4);
 for(const s of [-1,1]){
   const lift=playing?round(Math.max(0,s*swing)*6+pulse*5):0;
   const reach=playing?round(4+Math.max(0,s*swing)*4):0;
   const a=37+s*13,u=base-8,c=37+s*(17+reach),d=base-5-lift;
   line(a,u,c,d,4.8,1);line(a,u,c,d,2.8,coat);
   ellipse(c,d,2,1.7,duck?5:bear?3:4);
 }
 return map;
}
