// The two gates, the interactive player and the PDF use the same timeline.
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs'),path=require('node:path');
const {heading}=require('./plates.cjs');
const cue=require('../motion/cues.js');
const {id}=require('./develop.cjs');
const ffmpeg=process.env.FFMPEG||path.resolve('../opening-study/checks/video/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe');
async function compositor(tall=false){
 const [W,H,s]=tall?[900,1600,1.5]:[1920,1080,4/3];
 const tag=tall?'portrait':'landscape';
 const source=tall?'upright':'graded';
 const cx=(tall?.5:.68)*W,r=(tall?1.02:1.09)*W,top=(tall?.129:.165)*H;
 const card=await heading(W,H);
 // The engraved plate, bearing, UI and turning camera are captured by
 // Chromium at output size. Only the glass and original title are composited.
 const complete=await loadImage('motion/'+tag+'-full.png');
 if(complete.width!==W||complete.height!==H)throw Error('Wrong plate resolution');
 const scene=createCanvas(W,H),out=scene.getContext('2d');
 const raw=createCanvas(W,H),img=raw.getContext('2d');
 for(const c of [out,img]){c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'}
 let last=null,frameIndex=-1;
 function composite(image,alpha){
   if(alpha<=0)return;
   out.save();out.globalAlpha=Math.min(1,alpha);out.drawImage(image,0,0);out.restore();
 }
 return async f=>{
   const mark=cue.settings(f),filmIndex=Math.min(cue.match,f);
   if(f>306){
     const pass=f>=cue.length?complete:await loadImage('working/match/'+tag+'/'+f+'.png');
     out.drawImage(pass,0,0);
   }
   if(f<340){
     if(frameIndex!==filmIndex){
       last=await loadImage('working/'+source+'/'+id(filmIndex)+'.png');
       frameIndex=filmIndex;
     }
     const box=cue.fit(W,H,last.width,last.height,filmIndex,cx,top,s);
     if(f<=306){
       out.clearRect(0,0,W,H);
       out.drawImage(last,...box);
     }else{
       img.clearRect(0,0,W,H);img.drawImage(last,...box);
       cue.mask(img,f,cx,top+r,r,s);out.drawImage(raw,0,0);
     }
   }
   composite(card,mark.title);
   return scene;
 };
}
async function main(){
 const tall=process.argv.includes('--portrait');
 const size=tall?'900x1600':'1920x1080';
 const render=await compositor(tall);
 const dest=tall?'Window-Portrait.mp4':'Window.mp4';
 const temp=path.join('working',dest);
 const imageTest=process.argv.find(a=>a.startsWith('--keys='));
 if(imageTest){
  fs.mkdirSync('working/mono',{recursive:true});
  for(const f of imageTest.slice(7).split(',').map(Number)){
    const frame=await render(f);
    fs.writeFileSync('working/mono/'+(tall?'P':'')+id(f)+'.png',frame.toBuffer('image/png'));
  }
  return;
 }
 const video=spawn(ffmpeg,['-y','-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',size,'-framerate','24','-i','pipe:0',
   '-an','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
   '-c:v','libx264','-preset','slow','-threads','6','-crf','15','-profile:v','high','-level','4.1','-g','48',
   '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',
   '-metadata','title=光影来信 · 午后窗边','-metadata','comment=One continuous virtual camera, 24 frames per second.',temp],{stdio:['pipe','inherit','inherit']});
 const complete=once(video,'close');
 for(let f=0;f<384;f++){
   const frame=await render(f);
   const rgb=frame.data();
   if(!video.stdin.write(rgb))await once(video.stdin,'drain');
   if(f%24===0)console.log('Film',f,'/ 384');
 }
 video.stdin.end();
 const [status]=await complete;if(status!==0)throw Error('Encoder exited '+status);
 const master=path.join(process.env.WINDOW_STAGE||'.',dest);
 fs.copyFileSync(temp,master);
 console.log(master,'complete');
}
if(require.main===module)main().catch(e=>{console.error(e);process.exit(1)});
module.exports={compositor};
