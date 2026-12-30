import {snap,sparkle} from './pixel.js';
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>v*v*(3-2*v);
const mix=(a,b,t)=>a+(b-a)*t;
// The edge of every step is projected through the very same homography as
// the paper behind the glass. The first exposed pixels are under the print.
export function opening(p){
 const t=clamp(p/.405),run=ease(t);
 const x=mix(31,212,run),y=66-14*Math.sin(2*Math.PI*t)**2+5*run;
 const left=31*(1-ease(clamp(t/.25)));
 const edge=[];
 for(let i=0;i<17;i++){
   const ahead=5*(i*7%4)+Math.abs(9-i)*1.6;
   const col=mix(31,235,run)-ahead*4*t*(1-t);
   const at=Math.max(left,Math.min(192,Math.round(col/3)*3));
   edge.push([at,i*5],[at,(i+1)*5]);
 }
 return {x,y,t,left,edge};
}
export function mask(m,left,edge){
 const xy=([x,y])=>{
   const z=x*m[3]+y*m[7]+1;
   return ((x*m[0]+y*m[4]+m[12])/z).toFixed(2)+'px '+((x*m[1]+y*m[5]+m[13])/z).toFixed(2)+'px';
 };
 return 'polygon('+[[left,0],...edge,[left,85]].map(xy).join(',')+')';
}
export function passage(scene,veil){
 const g=scene.getContext('2d');
 function clear(){
   if(scene.hidden&&!veil.style.clipPath)return;
   scene.hidden=true;scene.style.transform='';veil.style.clipPath='';
 }
 function draw(progress,m,pet){
   if(progress>=.405||!m){clear();return}
   const {x,y,t,left,edge}=opening(progress);
   scene.hidden=false;
   scene.style.transform='matrix3d('+m.join(',')+')';
   veil.style.clipPath=mask(m,left,edge);
   g.clearRect(0,0,192,85);
   // First, collect the last four blocks. Then the print cuts its own
   // staircase into the two-dimensional contact sheet.
   if(t>.01){
     for(let i=0;i<6;i++){
       const cx=55+i*25;
       if(cx<x+12)continue;
       const cy=Math.round(54-11*Math.sin((i+1)*1.23)**2);
       g.fillStyle='#633e1e';g.fillRect(cx-2,cy-2,5,5);g.fillStyle='#ffefba';g.fillRect(cx-1,cy-1,3,3);
     }
     for(let i=0;i<edge.length;i+=2){
       const [n,k]=edge[i],pi=Math.round(n);
       if(pi<=left+2||pi>=191)continue;
       g.fillStyle=i%3?'#ffe7a9':'#eba356';g.fillRect(pi-1,k,2,5);
       if(i%4===0&&t<.84){
         g.fillStyle='#a3542c';g.fillRect(pi+3+(i%3)*2,k+2,2,2);
       }
     }
     for(let j=1;j<=5;j++){
       const a=8*j+Math.sin(t*15+j)*4,b=8*(j%3)-14*t;
       sparkle(g,Math.round(x-a),Math.round(y-10+b),j%2+1);
     }
   }
   const leap=Math.abs(Math.sin(2*Math.PI*t));
   snap(g,x,y,{pet,size:1.79-.56*ease(t),jump:leap,bite:.42+.46*Math.cos(10*Math.PI*t),blink:t>.52&&t<.64,print:1,stride:Math.cos(4*Math.PI*t)});
 }
 return {draw,clear};
}
