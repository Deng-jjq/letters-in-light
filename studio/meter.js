// Baked envelopes avoid phone decoding latency. A live FFT is only needed
// for files the listener chooses. The meter has no dependency on song tags.
const clip=x=>Math.max(0,Math.min(1,x));
const empty=new Float32Array(8);
function readBands(key){
 return fetch('/s/station/'+key+'.dat').then(r=>{
   if(!r.ok)throw Error('meter unavailable');
   return r.arrayBuffer();
 }).then(b=>new Uint8Array(b));
}
export function score(track){
 if(!track.key)return Promise.resolve();
 if(!track.loading){
    track.loading=readBands(track.key).then(data=>{
      track.envelope=data;
      return readBands(track.key+'-eq').then(b=>{
         if(b.length===data.length/8*36)track.eq=b;
      }).catch(()=>{});
    }).catch(()=>{track.loading=null});
 }
 return track.loading;
}
export function sample(bytes,seconds,eq){
 if(!bytes?.length)return empty;
 const time=Math.min(bytes.length/8-1,Math.max(0,seconds*25)),a=Math.floor(time),k=time-a;
 const b=Math.min(a+1,bytes.length/8-1),values=new Float32Array(eq?44:8);
 for(let i=0;i<8;i++)values[i]=(bytes[8*a+i]*(1-k)+bytes[8*b+i]*k)/255;
 if(eq)for(let i=0;i<36;i++)values[8+i]=(eq[36*a+i]*(1-k)+eq[36*b+i]*k)/255;
 return values;
}
export function meter(audio,context){
 let analyser,bins,source,old=0,impulse=0;
 function unlock(track){
   if(!track.local&&track.loading)return;
   if(analyser)return;
   const ctx=context();if(!ctx)return;
   try{
     const node=ctx.createAnalyser();
     node.fftSize=2048;node.smoothingTimeConstant=.64;
     node.minDecibels=-90;node.maxDecibels=-18;
     bins=new Uint8Array(node.frequencyBinCount);
     source=ctx.createMediaElementSource(audio);
     source.connect(ctx.destination);source.connect(node);analyser=node;
   }catch{/* Playback still works natively without a visualiser. */}
 }
 function level(track,t){
   if(track.envelope)return sample(track.envelope,t,track.eq);
   if(!analyser)return empty;
   analyser.getByteFrequencyData(bins);
   const out=new Float32Array(44),ranges=[0,6,12,24,52,108,232];
   const scale=analyser.fftSize/analyser.context.sampleRate;
   for(let i=0;i<36;i++){
     const from=Math.floor(48*(5550/48)**(i/36)*scale);
     const to=Math.min(bins.length,Math.max(from+1,Math.ceil(48*(5550/48)**((i+1)/36)*scale)));
     let v=0;
     for(let j=from;j<to;j++)v=Math.max(v,bins[j]);
     out[i+8]=clip((v/255-.12)*1.18);
   }
   for(let i=0;i<6;i++){
     let sum=0;
     for(let j=ranges[i];j<ranges[i+1];j++)sum+=bins[j];
     out[i+2]=clip((sum/(ranges[i+1]-ranges[i])/255-.08)*1.26);
   }
   const energy=out[2]*.42+out[3]*.23+(out[4]+out[5]+out[6]+out[7])*.0875;
   impulse=Math.max(impulse*.69,clip((energy-old)*8));
   old=energy;out[0]=energy;out[1]=impulse;
   return out;
 }
 return {level,unlock};
}
