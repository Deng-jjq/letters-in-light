// Final color transform on the 3D animation. The shot is always rendered from geometry.
// The main RGB pass is also the source for the scrub frames, stills and film master.
const fs=require('node:fs'),sharp=require('sharp'),path=require('node:path');
sharp.concurrency(3);
const id=n=>String(n).padStart(4,'0');
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
const look=Array.from({length:256},(_,i)=>{
 const t=i/255;
 return 7.2+240.1*t+9.13*Math.sin(t*Math.PI*.98)+2.3*t;
});
async function develop(source,frame){
 const {data:p,info:{width:w,height:h}}=await sharp(source).removeAlpha().raw().toBuffer({resolveWithObject:true});
 const head=Buffer.alloc(w*h);
 const bloom=Float32Array.from(look,x=>Math.max(0,(x-152)/92)**1.83*124);
 for(let i=0,k=0;k<head.length;i+=3,k++)head[k]=bloom[(p[i]*54+p[i+1]*183+p[i+2]*19)>>8];
 const glow=await sharp(head,{raw:{width:w,height:h,channels:1}}).resize(Math.ceil(w/5)).greyscale().blur(.0054*(w+h)).raw().toBuffer();
 const gx=Math.ceil(w/5),gy=Math.round(glow.length/gx);
 const near=smooth(267,312,frame);
 const turn=smooth(283,325,frame);
 const portrait=h>w;
 const center=portrait?.5:.68;
 const spread=portrait?.5:.37;
 const dawn=1-.22*near;
 const xx=Float64Array.from({length:w},(_,x)=>(2*x/w-1)**2);
 const lightX=Float64Array.from({length:w},(_,x)=>Math.exp(-(((x/w-center)/spread)**2)));
 for(let y=0,k=0;y<h;y++){
   const v=y/h, line=(2*v-1)**2;
   const ly=Math.exp(-(((v-.195)/.405)**2));
   const row=Math.min(gy-1,Math.floor(v*gy))*gx;
   for(let x=0;x<w;x++,k+=3){
     const glowL=glow[row+Math.min(gx-1,Math.floor(x*gx/w))]*.234*dawn;
     const u=xx[x]+line, vig=1-.032*u-.010*u*u;
     const s=lightX[x]*ly;
     // Reflected afternoon light sweeps across the dark glass. The
     // engraved collar itself remains dark until it reaches its stop.
     const serum=turn*s;
     const r=p[k],g=p[k+1],b=p[k+2],l=(r+g+g+b+2)>>2;
     const dust=glowL*(1-l/306);
     const toe=Math.max(0,1-l/117)**2*(1-near);
     const airy=toe*(1-smooth(54,142,frame))*(1.05-.44*x/w);
     const gain=vig*(1+.046*turn*(1-s))*(1+.032*near);
     p[k  ]=clamp((look[r]*.922+look[l]*.078+dust*1.07+.93+serum*39+turn*9+toe*1.3+airy*4.15)*gain);
     p[k+1]=clamp((look[g]*.922+look[l]*.078+dust*.99+.88+serum*26+turn*5+toe*3.42+airy*6.2)*gain);
     p[k+2]=clamp((look[b]*.922+look[l]*.078+dust*.929+.75+serum*22+turn*4+toe*3.42+airy*6.43)*gain);
   }
 }
 return {data:p,raw:{width:w,height:h,channels:3}};
}
const dest=process.env.WINDOW_STAGE||'preview';
const specs={
  wide:['woven','graded','take',1536,84],
  tall:['wovenp','upright','tall',810,84],
  desk:['leaf','desk','take',2048,82,400],
  deskp:['leafp','deskp','tall',1080,82,400],
  print:['sheet','prints','take',2048,88,800],
  printp:['sheetp','printsp','tall',1080,88,800],
  brass:['brass',null,'take',2380,92,900],
  brassp:['brassp',null,'tall',1220,92,900],
  air:['bair','airwide','',0,0],
  airp:['bairp','airtall','',0,0],
  coda:['coda','codawide','',0,0],
  codap:['codap','codatall','',0,0]
};
async function processFrames(mode,frames,force=false){
 const [from,to,web,w,q,offset=0]=specs[mode];
 if(to)fs.mkdirSync('working/'+to,{recursive:true});
 if(web)fs.mkdirSync(dest+'/film/'+web,{recursive:true});
 for(const f of frames){
   const file=id(f),out='working/'+to+'/'+file+'.png',url=dest+'/film/'+web+'/'+id(f+offset)+'.webp';
   const collar='working/'+(mode==='wide'?'brotake':'brotall')+'/'+file+'.png';
   const refresh=(mode==='wide'||mode==='tall')&&f>=228&&fs.existsSync(collar);
   const input=refresh?collar:'working/'+from+'/'+file+'.png';
   if(!fs.existsSync(input)||Date.now()-fs.statSync(input).mtimeMs<950)continue;
   if(!force&&(!to||(fs.existsSync(out)&&fs.statSync(out).mtimeMs>=fs.statSync(input).mtimeMs))&&(!web||fs.existsSync(url)))continue;
   if(offset===900){
     await sharp(input).resize(w).webp({quality:q,effort:5,smartSubsample:true}).toFile(url);
     console.log(mode,file);continue;
   }
   const {data,raw}=await develop(input,web&&!offset?f:133);
   const alpha=offset===800?await sharp(input).extractChannel('alpha').raw().toBuffer():null;
   const base=()=>alpha?sharp(data,{raw}).joinChannel(alpha,{raw:{...raw,channels:1}}):sharp(data,{raw});
   await base().png({compressionLevel:1}).toFile(out);
   if(web){
     const grade=n=>offset===400?([68,124,168,212,256,290,392].includes(f)?93:n):Math.min(92,n+((f<3||f>=313)?5:0))
     // Sharp applies joinChannel after resize. Read the combined RGBA pass
     // so the alpha silhouette and colour travel through one resampler.
     await (alpha?sharp(out):base()).resize(w).webp({quality:grade(q),effort:3,smartSubsample:true}).toFile(url);
   }
   console.log(mode,file);
 }
}
module.exports={id,develop,smooth,clamp};
if(require.main===module){
 let [mode='wide',f='0:331',overwrite]=process.argv.slice(2);
 let frames=f.includes(':')?Array.from({length:+f.split(':')[1]-f.split(':')[0]},(_,i)=>i+(+f.split(':')[0])):f.split(',').map(Number);
 processFrames(mode,frames,overwrite==='-f').catch(err=>{console.error(err);process.exit(1)})
}
