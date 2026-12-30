// 小咔 — a pocket camera with a spring shutter, ears, and a paper slot.
// One grid for the playing, invitation and travelling poses. y is the floor.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),round=Math.round;
const ink='#332217',dark='#714026',ivory='#fff2bc',paper='#fff9dc',peach='#e79155',ruby='#b5482d',gold='#ffbf48';
export function snap(g,x,y,{pet=0,dir=1,size=1,jump=0,bite=0,blink=false,print=0,stride=0}={}){
 g.save();g.translate(round(x),round(y));g.scale(dir,1);
 const px=n=>round(n*size);
 const r=(x,y,w,h,c=ink)=>{g.fillStyle=c;g.fillRect(px(x),px(y),px(x+w)-px(x),px(y+h)-px(y))};
 const air=jump>.25,flap=air?1:0;
 // Scarf and short winding legs in independent contact phases.
 r(-15,-8-flap,6,4);r(-16,-9-flap,3,3);r(-15,-8-flap,4,2,ruby);r(-12,-7-flap,3,2,peach);
 for(const s of [-1,1]){
   const i=s<0?-7:3,u=air?1+round(s*stride):s*stride>.65?1:0;
   r(i,-5,3,4-u);r(i+(air?s:0),-3-u,5,3);r(i+1+(air?s:0),-2-u,3,1,dark);
 }
 // Film peeking out of the camera becomes the invitation to the last roll.
 if(print>.03){
   const top=-20-round(9*print);
   r(-5,top,12,12);r(-4,top+1,10,10,paper);r(-3,top+2,8,6,peach);
   r(-3,top+6,8,2,dark);r(-2,top+5,3,1,dark);r(2,top+3,2,2,ivory);
 }
 const dy=air?-1:0;
 if(pet===0){
   for(const s of [-1,1]){
     const i=s<0?-9:5,u=s>0?dy:1-dy;
     r(i,-24+u,5,8);r(i+1,-25+u,3,1);r(i+1,-23+u,3,6,ivory);r(i+2,-22+u,1,4,peach);
     if(air&&s<0){r(i-2,-24+u,3,4);r(i-1,-23+u,2,2,ivory)}
   }
 }else if(pet===1){
   for(let j=0;j<6;j++){
     r(-10,-23+j,2+j,1);r(9-j,-23+j,2+j,1);
     if(j>0){r(-9,-23+j,j,1,j<3?ivory:peach);r(10-j,-23+j,j,1,j<3?ivory:peach)}
   }
 }else if(pet===2){
   r(-1,-23,2,5);r(-6,-24+dy,5,4);r(1,-25,5,4);r(-5,-23+dy,3,2,gold);r(2,-24,3,2,gold);
   r(-2,-22+dy,2,2);r(0,-23,2,2);
 }else{
   for(const i of [-10,4]){
     r(i,-22,7,6);r(i+1,-23,5,1);r(i+1,-21,5,3,peach);r(i+2,-20,3,2,dark);
   }
 }
 // Viewfinder, dark outline and the stepped edge of the enamel case.
 r(-4,-20,9,3);if(print<.04){r(-3,-19,7,1,ivory);r(-2,-19,5,1,dark)}
 r(-9,-18,19,15);r(-11,-16,23,11);r(-10,-17,21,13);
 r(-8,-17,17,13,peach);r(-10,-15,21,9,peach);r(-9,-16,19,11,peach);
 r(-8,-16,17,10,ivory);r(-9,-15,19,8,ivory);r(-9,-15,19,2,paper);
 r(-9,-5,18,1,ruby);r(-8,-17,6,2,ink);r(-7,-17,4,1,ruby);
 r(-12,-13,3,6);r(-11,-12,1,4,gold);r(-8,-14,3,2,peach);
 r(-8,-13,2,1,paper);
 if(pet===3){r(10,-14,3,7);r(11,-13,1,5,gold)}
 for(const i of [-4,5]){
   if(blink){r(i,-11,3,1);r(i+1,-12,1,1)}
   else{r(i,-13,2,4);r(i,-13,1,1,paper)}
   r(i-2+(i>0?3:0),-9,3,2,peach);
 }
 if(bite>.1){
   const b=round(1+2*bite);
   r(-1,-9,6,b+1);r(0,-10,4,2);r(0,-9+b,4,1,ruby);
   r(1,-10,2,1,ivory);
 }else{
   r(-1,-9,1,1);r(3,-9,1,1);r(0,-8,3,1);
 }
 if(air){r(-14,-12,3,3);r(-13,-11,1,1,ivory);r(11,-10,3,3);r(12,-9,1,1,ivory)}
 g.restore();
}
export function sparkle(g,x,y,l=1){
 g.fillStyle=dark;g.fillRect(x-l,y,1+l*2,1);g.fillRect(x,y-l,1,1+l*2);
 g.fillStyle=paper;g.fillRect(x,y,1,1);
}
// Select isolated onsets rather than making a metronome. Seeking to a time
// yields the same frame each time. For a live file, follow FFT transients.
export function accents(bytes){
 const list=[];
 let last=-1;
 for(let i=0;i<bytes.length;i+=8){
   const t=i/200,amp=bytes[i]/255,a=bytes[i+1]/255;
   if(amp<.055||t-last<.32)continue;
   if((a>.24&&a>=(bytes[i+9]||0)/255&&a>=(bytes[i-7]||0)/255)||(t-last>.74&&a>.08)){
     list.push({t,amp:clamp(.68*a+.32*amp),i:list.length});last=t;
   }
 }
 return list;
}
function prev(list,t){
 let l=0,r=list.length;
 while(l<r){const k=(l+r)>>1;if(list[k].t<=t)l=k+1;else r=k}
 return list[l-1];
}
export function motion(track,time,levels,reduced=false){
 const still={x:91,y:78,dir:1,jump:0,bite:0,step:0,stride:0};
 if(!track||reduced)return still;
 let hit;
 if(track.envelope){
   track.steps??=accents(track.envelope);hit=prev(track.steps,time);
 }else{
   hit=track.kick;
   if(hit&&(time<hit.t||time>hit.t+2))hit=track.kick=null;
   if((!hit||time-hit.t>=.34)&&levels[0]>.055&&levels[1]>.19)
     hit=track.kick={t:time,i:hit?hit.i+1:0,amp:clamp(levels[1]*.65+levels[0]*.35)};
 }
 if(!hit)return still;
 const s=clamp((time-hit.t)/.318),step=hit.i+s*s*(3-2*s),swing=(step+7)%32;
 const dir=swing<16?1:-1;
 const jump=4*s*(1-s),stride=Math.cos(Math.PI*(hit.i+s));
 return {
   x:round(35+8*(16-Math.abs(16-swing))),y:78-round((4+5*hit.amp)*jump),dir,
   jump,bite:Math.max(0,1-Math.abs(s-.59)*2.65),step:s,stride,
   blink:s>.76&&s<.99&&hit.i%4===1
 };
}
function bite(g,p,level){
 const eat=clamp((p.step-.19)/.54),y=p.y-10-round(Math.sin(eat*Math.PI)*4);
 const x=p.x+p.dir*round(20-18*eat);
 const col=level>.4?ruby:dark;
 if(eat<1){
   const n=eat>.77?2:4;
   g.fillStyle=ink;g.fillRect(x-n/2,y-n/2,n,n);
   g.fillStyle=level>.17?gold:ivory;g.fillRect(x-n/2+1,y-n/2+1,n-2,n-2);
 }else if(p.step<1){
   const t=(p.step-.72)/.28;
   for(let i=0;i<4;i++){
     g.fillStyle=i%2?col:paper;
     g.fillRect(p.x+p.dir*(11+round((i+1)*2*t)),y-round(3*i*t)+i,2,2);
   }
 }
}
export function towers(levels,x,active){
 const bars=[];
 for(let j=0;j<36;j++){
   const pos=8+5*j,k=j*5/35,i=Math.floor(k),f=k-i;
   const band=(levels[i+2]||0)*(1-f)+(levels[Math.min(7,i+3)]||0)*f;
   const amp=levels[j+8]??band;
   const h=active?1+round(9*amp):[1,3,5,3,2,4,3,2,4,6,3,2][j%12];
   const gap=clamp((Math.abs(pos+1.5-x)-13)/12);
   bars.push(round(h*gap));
 }
 return bars;
}
export function landscape(g,pose,pet,levels,active){
 const bars=towers(levels,pose.x,active);
 for(let j=0;j<bars.length;j++){
   const n=bars[j],pos=8+5*j;
   for(let k=0;k<n;k++){
     g.fillStyle=k===n-1&&n>4?ruby:k===0?dark:ink;
     g.fillRect(pos,77-3*k,4,2);
   }
   if(n>=6){g.fillStyle=dark;g.fillRect(pos,76-3*n,4,1)}
 }
 // The far side of each landing knocks a few illuminated pixels off the
 // nearest column, leaving a brief trail on the way to the next block.
 if(active&&pose.step>.54&&pose.step<1){
   const k=(pose.step-.54)/.46;
   for(let j=0;j<6;j++){
     const px=pose.x+pose.dir*round(14+(j%3-1)*k*13);
     const py=round(75-k*(1-k)*(32+j*7)-j*.6);
     g.fillStyle=[ruby,dark,ink,gold][j%4];g.fillRect(px,py,j%2+1,2);
   }
 }
 g.fillStyle='#5c381fb8';g.fillRect(7,80,178,1);
 const width=round(20-pose.jump*8);
 g.fillRect(pose.x-round(width/2),78,width,1);
 snap(g,pose.x,pose.y,{pet,...pose});bite(g,pose,levels[0]||0);
}
