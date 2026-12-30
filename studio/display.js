import {landscape as dance,snap,sparkle,motion} from './pixel.js';
import {radioClock} from './listening.js';
// The same physical 61.72 × 27.32 mm LCD is seen by both cameras.
// A four-corner pin preserves the edge perspective of each filmed frame.
import landscape from './public/station/lcd-take.json';
import portrait from './public/station/lcd-tall.json';
export const corners=landscape.points;
const W=768,H=340,scale=4,w=192,h=85;
const clamp=v=>Math.max(0,Math.min(1,v));
export function projection(quad,width=W,height=H){
 const [[x,y],[bx,by],[cx,cy],[dx,dy]]=quad;
 const r=bx-cx,t=dx-cx,u=by-cy,v=dy-cy,l=x-bx+cx-dx,m=y-by+cy-dy;
 const det=r*v-t*u;
 if(Math.abs(det)<1e-5)return null;
 const g=(l*v-t*m)/det,k=(r*m-l*u)/det;
 return [(bx-x+g*bx)/width,(by-y+g*by)/width,0,g/width,
         (dx-x+k*dx)/height,(dy-y+k*dy)/height,0,k/height,
         0,0,1,0,x,y,0,1];
}
export function screenQuad(gate,frame,[left,top,width,height]){
 const frames=gate==='tall'?portrait.frames:landscape.frames;
 const at=Math.min(frames.length-1,Math.max(0,Math.round(frame-466)));
 return frames[at].map(([x,y])=>[left+x*width,top+y*height]);
}
export function projectGlass(button,gate,frame,bounds){
 const quad=screenQuad(gate,frame,bounds);
 const mat=projection(quad);
 const hidden=!mat||quad.every(([x,y])=>x<0)||quad.every(([x,y])=>x>innerWidth)||
   quad.every(([x,y])=>y<0)||quad.every(([x,y])=>y>innerHeight);
 button.hidden=hidden;
 if(hidden)return;
 button.style.transform='matrix3d('+mat.join(',')+')';
 const width=Math.hypot(quad[1][0]-quad[0][0],quad[1][1]-quad[0][1]);
 button.classList.toggle('pocket',width<244);
 return quad;
}
function surface(width,height){
 const el=document.createElement('canvas');
 el.width=width;el.height=height;return el;
}
function glass(on){
 const canvas=surface(W,H),g=canvas.getContext('2d');
 g.scale(scale,scale);
 // LCD polarizer, a faint window on the left, shadow of the brass lip.
 const light=g.createRadialGradient(84,50,20,94,51,134);
 const colors=on?['#ffdc8d','#ecc079','#b08149']:['#d9c38f','#c8af7e','#8a714f'];
 light.addColorStop(0,colors[0]);light.addColorStop(.55,colors[1]);light.addColorStop(1,colors[2]);
 g.fillStyle=light;g.fillRect(0,0,w,h);
 const glow=g.createLinearGradient(0,0,0,h);
 for(const [x,c] of [[0,'#1e0b00a8'],[.035,'#3b1c0352'],[.15,'#5a31060a'],[.77,'#ffe39008'],[.962,'#3c1f0218'],[1,'#270e0180']])glow.addColorStop(x,c);
 g.fillStyle=glow;g.fillRect(0,0,w,h);
 const line=g.createLinearGradient(7,4,102,41);
 for(const [x,c] of [[0,'#fff9e437'],[.32,'#fff9ea14'],[.34,'#fffcf005'],[.39,'#fffcf005'],[.4,'#fff9ea13'],[1,'#fff1cc00']])line.addColorStop(x,c);
 g.fillStyle=line;g.fillRect(0,0,w,h);
 g.fillStyle='#583d100f';
 for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++)g.fillRect(x,y,.82,.8);
 g.lineWidth=.65;g.strokeStyle='#37260b93';g.strokeRect(1,1,w-2,h-2);
 return canvas;
}
export function createLCD(canvas){
 const ctx=canvas.getContext('2d',{alpha:false});
 canvas.width=W;canvas.height=H;
 const off=glass(false),lit=glass(true);
 const matrix=surface(w,h),g=matrix.getContext('2d');
 const grid=surface(W,H),r=grid.getContext('2d');
 r.fillStyle='rgba(250,208,131,.12)';
 for(let x=0;x<W;x+=scale)r.fillRect(x,0,.82,H);
 for(let y=0;y<H;y+=scale)r.fillRect(0,y,W,.8);
 let last='',prev=null,pose=motion(),startPose=pose;
 // Lettering is drawn at full resolution above the dance floor. The same
 // texture lives on the live 3D mesh, without a second HTML text overlay.
 const line=surface(W,H),l=line.getContext('2d');
 const font='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
 l.scale(scale,scale);l.textBaseline='middle';
 const fields=[];
 let saved='';
 function label(txt,x,y,width,sz,weight,face=font){
    l.font=weight+' '+sz+'px '+face;
    const len=l.measureText(txt).width;
    if(len>width&&sz>11.8)return label(txt,x,y,width,sz-1,weight,face);
    fields.push({txt,x,y,width,style:l.font,len});
 }
 function labels(title,by,no,n,elapsed,on,ended,reduced){
   const pad=i=>String(i).padStart(2,'0');
   const count=pad(no)+'/'+pad(n),tm=radioClock(elapsed,true);
   const key=[title,by,count,on,ended,reduced].join('|');
   if(key!==saved){
      saved=key;fields.length=0;
      label(title,23,15,113,16,700);label(by,9,32.2,132,10.5,600);
      label(count,184,14.5,0,10,700,'Consolas,"Courier New",monospace');
   }
   const scrolling=on&&!reduced&&fields.some(e=>e.width&&e.len>e.width);
   const marker=key+'|'+tm+'|'+(scrolling?Math.floor(20*elapsed):0);
   if(marker===line.stamp)return;
   line.stamp=marker;
   l.clearRect(0,0,w,h);l.fillStyle='#342212';
   const bar=(x,y,w,h)=>l.fillRect(x,y,w,h);
   if(ended)bar(9,10,9,9);
   else if(on){for(let i=0;i<5;i++)bar(9+i*2,9+i,2,11-i*2)}
   else{bar(9,9,3.5,11);bar(15,9,3.5,11)}
   for(const {txt,x,y,width,style,len} of fields){
     l.save();l.font=style;
     if(!width){l.textAlign='right';l.fillText(txt,x,y)}
     else if(len<=width)l.fillText(txt,x,y);
     else{
       const overflow=len-width;
       if(scrolling){
         l.save();l.beginPath();l.rect(x,y-9,width,18);l.clip();
         const travel=overflow/18+1.4,local=elapsed%(2*travel);
         const offset=Math.min(overflow,Math.max(0,(Math.min(local,2*travel-local)-.7)*18));
         l.fillText(txt,x-offset,y);l.restore();
       }else{
         const trimmed=Array.from(txt);
         while(trimmed.length&&l.measureText(trimmed.join('')+'…').width>width)trimmed.pop();
         l.fillText(trimmed.join('')+'…',x,y);
       }
     }
     l.restore();
   }
   l.font='700 9.75px Consolas,"Courier New",monospace';l.textAlign='right';
   l.fillStyle='#5a381d';l.fillText(tm,184,32.2);l.textAlign='left';
   l.fillStyle='#59361ea6';bar(8,41,176,.75);l.fillStyle='#fff9ca73';bar(8,41.75,176,.5);
 }
 function paint({pet=0,track,title='',by='',no=1,count=1,elapsed=0,on,ended,reduced,levels=[],asking=false,arrival=1,flying=false}={}){
   const move=on&&!reduced,beat=reduced?0:Math.floor(elapsed*25);
   const stamp=asking?['?',pet,Math.round(arrival*50),flying].join('|'):
     JSON.stringify([title,by,no,count,pet,!!on,!!ended,!!reduced,beat,Math.floor(elapsed),!!track?.envelope,!!track?.eq]);
   if(stamp===last)return;last=stamp;
   g.clearRect(0,0,w,h);
   if(asking){
     if(!prev)startPose=pose;
     if(!flying){
       const z=reduced?1:clamp(arrival),t=z*z*(3-2*z);
       const x=Math.round(startPose.x*(1-t)+31*t),y=Math.round(startPose.y*(1-t)+66*t-14*Math.sin(z*Math.PI));
       const size=1+.79*t;
       if(t>.86){sparkle(g,10,28,2);sparkle(g,51,19,2)}
       snap(g,x,y,{pet,size,jump:4*z*(1-z),print:t,bite:t>.85?.75:0});
       g.globalAlpha=clamp((t-.9)*10);
       g.fillStyle='#654123';g.fillRect(13,68,36,1);
       g.fillStyle='#6a482d';g.fillRect(61,13,1,59);
       g.fillStyle='#ffecab';g.fillRect(62,13,1,59);
       g.globalAlpha=1;
     }
   }else{
     pose=motion(track,elapsed,levels,reduced);
     if(!move)pose={x:pose.x,dir:pose.dir,y:78,jump:0,bite:0,step:0,stride:0};
     labels(title,by,no,count,elapsed,on,ended,reduced);
     dance(g,pose,pet,levels,move&&levels.length>=8);
   }
   prev=asking;
   ctx.drawImage(on||asking?lit:off,0,0);ctx.imageSmoothingEnabled=false;
   ctx.globalAlpha=.16;ctx.drawImage(matrix,1,2,W,H);ctx.globalAlpha=1;
   ctx.drawImage(matrix,0,0,W,H);
   if(!asking)ctx.drawImage(line,0,0);
   ctx.drawImage(grid,0,0);
   canvas.revision=(canvas.revision||0)+1;
 }
 return paint;
}
