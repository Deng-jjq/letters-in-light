const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const ff=process.env.FFMPEG||path.resolve('../opening-study/checks/video/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe');
const dest=process.env.WINDOW_STAGE||'preview';
fs.mkdirSync(dest+'/film',{recursive:true});
function air(input,output,scene='air'){
 const target=dest+'/film/'+output+'-'+scene+'.mp4';
 const files=fs.readdirSync('working/'+input).filter(f=>f.endsWith('.png'));
 if(files.length!==168)throw new Error('Incomplete breeze pass: '+files.length);
 const p=spawnSync(ff,['-y','-hide_banner','-loglevel','error','-framerate','24','-start_number','0',
 '-i','working/'+input+'/%04d.png','-frames:v','168','-an',
 '-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
 '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
 '-c:v','libx264','-threads','5','-preset','slow','-crf','17','-g','56','-profile:v','high','-level',scene==='coda'&&output==='take'?'4.2':'4.1',
 '-movflags','+faststart',target],{stdio:'inherit'});
 if(p.status!==0)throw new Error('Air encode failed');
 console.log(output,fs.statSync(target).size);
}
const which=process.argv[2]||'all';
if(!['all','opening','coda','take','tall','coda-take','coda-tall'].includes(which))throw Error('Unknown clip '+which);
if(['all','opening','take'].includes(which))air('airwide','take');
if(['all','opening','tall'].includes(which))air('airtall','tall');
if(['all','coda','coda-take'].includes(which))air('codawide','take','coda');
if(['all','coda','coda-tall'].includes(which))air('codatall','tall','coda');
