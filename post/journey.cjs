// Silent local review. Sample the live controls and the book at frame times,
// not at the variable refresh rate of a screen recorder under GPU load.
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawn,spawnSync}=require('node:child_process');
const {once}=require('node:events');
const {chromium}=require('playwright');
const work=process.env.WINDOW_STAGE||'preview',release=process.env.WINDOW_STAGE||'.';
const ffmpeg=process.env.FFMPEG||path.resolve('../opening-study/checks/video/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe');
const portrait=process.argv.includes('--portrait');
const arrival=process.argv.includes('--cover-only');
const suffix=portrait?'-Portrait':'';
const temp=path.resolve('working','journey',arrival?'arrival':'.',portrait?'portrait':'.');
const [W,H,dpr]=portrait?[450,800,2]:[1440,810,4/3];
const rate=24;
const open=path.resolve(release,'Window'+suffix+'.mp4');
const dest=path.resolve(release,(arrival?'Window-Arrival':'Window-Journey')+suffix+'.mp4');
const partial=process.argv.includes('--dial-only');
const fps=1000/rate;
fs.mkdirSync(temp,{recursive:true});
const part=path.join(temp,partial?'dial.mp4':'album.mp4');
const smooth=x=>x*x*(3-2*x);
const diaryShots=[30,68,96,124,290,392];
const rests={68:42,124:52,168:52,212:52,290:158,392:70};
const cameraFrames=24;
const firstCamera=18,otherCameras=38;
function cutPosition(f){
 let frame=384+firstCamera+5*(cameraFrames-1+otherCameras);
 for(let j=-45;j<f;j++)frame+=rests[j]||1;
 return frame;
}
module.exports={diaryShots,cutPosition};
async function photograph(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
 const problems=[];
 try{
   const page=await browser.newPage({viewport:{width:W,height:H},locale:'zh-CN',deviceScaleFactor:dpr,reducedMotion:'no-preference'});
   page.on('pageerror',e=>problems.push(e.message));
   page.on('requestfailed',req=>{if(!req.failure().errorText.includes('ABORT'))problems.push(req.url().slice(-42))});
   await page.context().setOffline(true);
   await page.goto(pathToFileURL(path.resolve(work,'index.html')).href);
   page.setDefaultTimeout(8200);
   await page.evaluate(()=>{scrollTo(0,lead);track()});
   await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
   await page.waitForFunction(()=>$('#film').hidden&&stage.dataset.metal&&!$('main').inert);
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.stage img')].map(img=>img.decode()))});
   await page.mouse.move(2,8);await page.waitForTimeout(320);
   const ff=spawn(ffmpeg,['-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate','24','-c:v','mjpeg','-i','pipe:0',
       '-an','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','4','-preset','medium',
       '-crf','15','-profile:v','high','-level','4.1','-g','48','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
       '-movflags','+faststart',part],{stdio:['pipe','inherit','inherit']});
   const done=once(ff,'close');
   let clock=384,total=0;
   const cues=[{at:0,label:'窗边'}];
   const photo=async(hold=1,name)=>{
     if(problems.length)throw Error(problems.join(' ').slice(0,360));
     const pixels=await page.screenshot({type:'jpeg',quality:98,timeout:15000});
     if(name){
       fs.writeFileSync(path.join(temp,name+'.jpg'),pixels);
       cues.push({at:clock,label:name});
     }
     for(let i=0;i<hold;i++)if(!ff.stdin.write(pixels))await once(ff.stdin,'drain');
     clock+=hold;total+=hold;
   };
   try{
    await photo(firstCamera,'camera1');
    for(let i=1;i<6;i++){
      // Use the album's own drawing and text animation. Freeze Web Animations
      // at exact sample times so the demuxer can wait for each browser image.
      const length=cameraFrames;
      for(let j=1;j<=length;j++){
        const k=j/length;
        await page.evaluate(([next,n,dt])=>{
           cancelAnimationFrame(frame);frame=0;
           pos=target=next;draw();
           for(const a of $('#words').getAnimations()){
              a.pause();a.currentTime=Math.max(0,n*dt);
           }
        },[i-1+smooth(k),j-length/2,fps]);
        await photo(j===length?otherCameras:1,j===length?'camera'+(i+1):'');
      }
      console.log('Album',i+1);
    }
    if(!partial){
      await page.evaluate(()=>{scrollTo(0,end);track();pos=target=5;draw(true)});
      await page.waitForTimeout(340);
      const stops=await page.evaluate(()=>book.stops());
      if(stops[0]!==-46||stops.slice(1).join(',')!==Object.keys(rests).join(','))throw Error('Check diary stop positions');
      const start=stops[0],finish=arrival?stops[1]:stops.at(-1);
      for(let f=start+1;f<=finish;f++){
        await page.evaluate(n=>book.setPosition(book.distance(n),true),f);
        await page.waitForFunction(n=>!$('#desk').hidden&&Math.abs(+$('#paperScene').dataset.frame-n)<.005,f);
        const anchor=stops.includes(f);
        if(clock!==cutPosition(f))throw Error('Diary / frame counter mismatch');
        if(f===stops.at(-1)){
          // Sample the last breeze in film time. Recording wall-clock
          // playback here would make the curtains flicker on a slow GPU.
          await page.waitForFunction(()=>{
             const v=$('#lastBreeze');
             return v.readyState>=3&&v.currentTime>.06&&v.style.opacity==='1';
          });
          await page.evaluate(()=>$('#lastBreeze').pause());
          for(let j=0;j<rests[f];j++){
            await page.evaluate(second=>new Promise((resolve,reject)=>{
               const v=$('#lastBreeze');
               const timer=setTimeout(()=>reject(Error('Window loop seek timed out')),7000);
               v.addEventListener('seeked',()=>{
                 clearTimeout(timer);
                 requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()));
               },{once:true});
               v.currentTime=second;
            }),(j+.15)/rate);
            await photo(1,j===0?'desk'+f:'');
          }
        }else await photo(rests[f]||1,anchor||diaryShots.includes(f)||[-26,-12,0,19,28,49,110,145,189,235,256,336,363].includes(f)?'desk'+f:'');
        if(f%44===0)console.log('Desk',f);
      }
    }
   }finally{ff.stdin.end()}
   const [status]=await done;if(status!==0)throw Error('Encoding the album failed');
   fs.writeFileSync(path.join(temp,partial?'dial.json':'cues.json'),JSON.stringify({rate,total,clock,cues},null,1));
   console.log({rate,total,clock});
 }finally{await browser.close()}
}
function join(){
 const manifest=path.join(temp,'parts.txt');
 // Opening and album share the same gate, AVC profile and 24 fps time base.
 fs.writeFileSync(manifest,[open,part].map(x=>"file '"+x.replaceAll('\\','/').replaceAll("'","'\\''")+"'").join('\n')+'\n');
 const r=spawnSync(ffmpeg,['-y','-hide_banner','-loglevel','error','-f','concat','-safe','0','-i',manifest,
    '-map','0:v','-c','copy','-movflags','+faststart','-metadata','title=光影来信 · 从窗边到手账',dest],{stdio:'inherit'});
 if(r.status!==0)throw Error('Could not join the two parts');
 const {clock}=JSON.parse(fs.readFileSync(path.join(temp,partial?'dial.json':'cues.json'),'utf8'));
 const check=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-i',dest,'-vf',portrait?'scale=90:160':'scale=160:90','-pix_fmt','gray','-f','rawvideo','pipe:1'],{maxBuffer:64*1024*1024});
 const p=check.stdout,area=160*90;
 if(check.status!==0||p.length!==area*clock||check.stderr.length)throw Error('Check the output frame count or decoder '+p.length/area+' / '+clock+' '+check.stderr.toString().slice(0,170));
 const diffs=[];
 for(let k=1;k<clock;k++){
    let d=0,y=0;
    for(let j=k*area;j<(k+1)*area;j++){d+=Math.abs(p[j]-p[j-area]);y+=p[j]}
    if(y<area*8)throw Error('Dark frame at '+k);
    diffs.push([k,Math.round(100*d/area)/100]);
 }
 console.log('Seam',diffs[383],'highest deltas',diffs.slice(382).sort((a,b)=>b[1]-a[1]).slice(0,5));
 if(diffs[383][1]>3)throw Error('Check film-to-browser continuity');
 console.log(dest,Math.round(clock/rate*10)/10+' seconds');
}
if(require.main===module)(async()=>{if(!process.argv.includes('--join'))await photograph();join()})().catch(e=>{console.error(e.stack);process.exitCode=1});
