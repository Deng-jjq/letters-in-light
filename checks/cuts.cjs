// Luma continuity checks on the actual encoded film and all four repeating clips.
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const ff=process.env.FFMPEG||path.resolve('../opening-study/checks/video/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe');
const site=process.env.WINDOW_STAGE||'preview';
function measure(file,count,w,h,loop=false){
 const {status,stderr,stdout:p}=spawnSync(ff,['-loglevel','error','-i',file,'-vf','scale='+w+':'+h,'-pix_fmt','gray','-f','rawvideo','pipe:1'],{maxBuffer:128*1024*1024});
 assert.equal(status,0,stderr.toString());assert.equal(p.length,count*w*h,file);
 const delta=[],flash=[],light=[],length=w*h;
 for(let f=0;f<count;f++){
   let base=f*length,prev=((f+count-1)%count)*length,change=0,brightness=0;
   for(let i=0;i<length;i++){
     change+=Math.abs(p[base+i]-p[prev+i]);
     brightness+=p[base+i];
   }
   light[f]=brightness/length;
   if(f||loop)delta.push({frame:f,delta:change/length});
   if(f)flash.push(Math.abs(light[f]-light[f-1]));
 }
 const max=Math.max(...delta.map(o=>o.delta)),rank=delta.slice().sort((a,b)=>b.delta-a.delta);
 const report={file,count,top:rank.slice(0,6),range:[Math.min(...light),Math.max(...light)],maxExposureStep:Math.max(...flash),boundary:loop?delta[0]:delta.slice(319,361).sort((a,b)=>b.delta-a.delta)[0]};
 if(loop){
   // The idle video and the scroll sequence are two independent Cycles passes.
   // Check both sides of their seam, not just the last and first video frames.
   const first=file.replace('-air.mp4','/0000.webp').replace('-coda.mp4','/0792.webp');
   const still=spawnSync(ff,['-loglevel','error','-i',first,'-vf','scale='+w+':'+h,'-frames:v','1','-pix_fmt','gray','-f','rawvideo','pipe:1']);
   assert.equal(still.status,0,still.stderr.toString());assert.equal(still.stdout.length,length);
   const lumaDifference=f=>still.stdout.reduce((sum,v,i)=>sum+Math.abs(v-p[f*length+i]),0)/length;
   report.seam=[lumaDifference(0),lumaDifference(count-1)];
   report.sway=Math.max(...[28,56,84,112,140].map(lumaDifference));
   assert.ok(Math.max(...report.seam)<4,'Check the idle / scroll seam '+file+' '+report.seam);
   assert.ok(report.sway>report.seam[0]+.4,'The breeze is missing in '+file);
 }
 console.log(JSON.stringify(report));
 assert.ok(max<(loop?7:19),'Review a possible cut near '+rank[0].frame);
 assert.ok(report.range[0]>9,'Black frame');
 if(loop)assert.ok(report.boundary.delta<4,'Loop boundary');
 return {report,light,delta};
}
const report={},base=process.env.WINDOW_STAGE||'.';
const tallOnly=process.argv.includes('--portrait'),wideOnly=process.argv.includes('--landscape');
const masterOnly=process.argv.includes('--master-only');
assert.ok(!tallOnly||!wideOnly,'Choose one film gate or leave both flags out');
if(!tallOnly)report.master=measure(path.join(base,'Window.mp4'),384,256,144);
if(!wideOnly&&(!masterOnly||tallOnly))report.portrait=measure(path.join(base,'Window-Portrait.mp4'),384,144,256);
if(!masterOnly&&!tallOnly){
 report.horizontal=measure(site+'/film/take-air.mp4',168,256,144,true);
 report.closing=measure(site+'/film/take-coda.mp4',168,256,108,true);
}
if(!masterOnly&&!wideOnly){
 report.vertical=measure(site+'/film/tall-air.mp4',168,144,256,true);
 report.returnVertical=measure(site+'/film/tall-coda.mp4',168,144,192,true);
}
fs.writeFileSync('working/log/cuts.json',JSON.stringify(report,null,1));
