// Convert a local soundtrack to a small, non-audio envelope: energy,
// percussion onset and six band levels at 25 Hz. Only a few kB per minute.
const fs=require('node:fs'),path=require('node:path'),{gzipSync}=require('node:zlib');
const {keys,pcm,hz,step,dir}=require('./audio-input.cjs');
const clamp=a=>Math.min(1,Math.max(0,a));
function analyze(data){
 const bands=[110,235,490,1080,2260,4900].map(f=>1-Math.exp(-2*Math.PI*f/hz));
 const state=bands.map(()=>0),power=[],percussion=[];
 let old=bands.map(()=>0),bass=0;
 for(let n=0;n<data.length;n+=step){
   const sum=bands.map(()=>0);
   let rms=0;
   for(let i=n;i<Math.min(n+step,data.length);i++){
     const val=data[i];rms+=val*val;
     let low=0;
     for(let k=0;k<bands.length;k++){
       state[k]+=bands[k]*(val-state[k]);
       sum[k]+=(state[k]-low)**2;low=state[k];
     }
   }
   const current=sum.map(v=>Math.sqrt(v/step));
   const flux=current.reduce((v,a,i)=>v+Math.max(0,a-old[i])*(i<2?1.5:.8),0);
   const edge=Math.max(0,current[0]-bass);bass+=.22*(current[0]-bass);
   old=current;
   power.push([Math.sqrt(rms/step),...current]);
   percussion.push(flux+.8*edge);
 }
 const q=(values,p)=>values.slice().sort((a,b)=>a-b)[Math.floor(p*values.length)]||1;
 const scale=power[0].map((_,i)=>q(power.map(frame=>frame[i]),.965));
 const top=q(percussion,.969),out=Buffer.alloc(power.length*8);
 let impulse=0;
 for(let j=0;j<power.length;j++){
    const [volume,...levels]=power[j].map((v,k)=>clamp(v/scale[k]));
    const strength=clamp((percussion[j]/top-.12)/.94);
    impulse=Math.max(strength,impulse*.74);
    out[j*8]=Math.round(255*volume);out[j*8+1]=Math.round(255*impulse);
    for(let i=0;i<6;i++)out[j*8+i+2]=Math.round(255*Math.sqrt(levels[i]));
 }
 return out;
}
for(const key of keys){
 const beats=analyze(pcm(key));
 fs.writeFileSync(path.join(dir,'station',key+'.dat.gz'),gzipSync(beats));
 console.log(key,beats.length/200,'seconds');
}
