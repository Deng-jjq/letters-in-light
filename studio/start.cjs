// All assets are prebuilt. Only Node is needed on the viewing machine.
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const {setTimeout:delay}=require('node:timers/promises');
const root=path.join(__dirname,'public');
const endpoint=port=>'http://127.0.0.1:'+port+'/';
function tag(name){
 const st=fs.statSync(path.join(root,name));
 return '"'+st.size+'-'+Math.round(st.mtimeMs)+'"';
}
async function check(port){
 for(const [uri,name] of [['','index.html'],['s/studio.js','studio.js']]){
   try{
     const reply=await fetch(endpoint(port)+uri,{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(1100)});
     if(reply.status!==200||reply.headers.get('etag')!==tag(name))return 'busy';
   }catch(e){return e.cause?.code==='ECONNREFUSED'?'free':'busy'}
 }
 return 'ready';
}
async function start(ports=[5180,5181,5182,5183]){
 for(const gate of ['take','tall'])for(const frame of ['0389','0466','0568'])tag('letter/'+gate+'/'+frame+'.webp');
 for(const f of ['index.html','studio.js','studio.css','ending.html','ink/tall/0213.webp','../../preview/film/take/0000.webp'])tag(f);
 for(const {key} of require('./playlist.json')){
   tag(key+'.mp3');tag('station/'+key+'.dat.gz');tag('station/'+key+'-eq.dat.gz');
 }
 for(const port of ports){
   if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid port');
   const state=await check(port);
   if(state==='ready')return endpoint(port);
   if(state==='busy')continue;
   const child=spawn(process.execPath,[path.join(__dirname,'serve.cjs'),String(port)],
       {cwd:__dirname,windowsHide:true,detached:true,stdio:'ignore'});
   let stopped=false;
   child.once('error',()=>{stopped=true});
   child.once('exit',()=>{stopped=true});
   child.unref();
   for(let i=0;i<32;i++){
     await delay(100);const next=await check(port);
     if(next==='ready')return endpoint(port);
     if(next!=='free'||stopped)break;
   }
 }
 throw Error('No free local review port. Close another preview and retry.');
}
module.exports={start,check};
if(require.main===module)start().then(url=>console.log(url)).catch(e=>{console.error(e.message);process.exitCode=1});
