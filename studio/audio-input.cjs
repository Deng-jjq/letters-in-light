// Offline inputs for beats.cjs and spectrum.cjs. Pass song keys to process
// just the new recordings, leaving already-timed performances untouched.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=path.join(__dirname,'public');
const bundled=path.resolve(__dirname,'../../opening-study/checks/video/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe');
const ff=process.env.FFMPEG||(fs.existsSync(bundled)?bundled:'ffmpeg');
const keys=require('./playlist.json').map(t=>t.key),requested=process.argv.slice(2);
for(const key of requested)if(!keys.includes(key))throw Error('Unknown song '+key);
const hz=12000,step=hz/25;
function pcm(key){
 const input=path.join(dir,key+'.mp3');
 const raw=execFileSync(ff,['-nostdin','-loglevel','error','-i',input,'-map','0:a:0','-vn','-ar',String(hz),'-ac','1','-f','f32le','pipe:1'],{maxBuffer:64000000,windowsHide:true});
 return new Float32Array(raw.buffer,raw.byteOffset,Math.floor(raw.length/4));
}
module.exports={keys:requested.length?[...new Set(requested)]:keys,pcm,hz,step,dir};
