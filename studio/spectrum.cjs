// Offline, 25 pictures per second, one measured band per LCD column.
// Keep the original 8-byte rhythm clock for jumps, playback and the track list.
const fs=require('node:fs'),path=require('node:path');
const {gzipSync,gunzipSync}=require('node:zlib');
const {keys,pcm,hz,step,dir}=require('./audio-input.cjs');
const N=1024,M=36;
const hann=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1)));
const sin=Float64Array.from({length:N},(_,i)=>Math.sin(2*Math.PI*i/N));
const cos=Float64Array.from({length:N},(_,i)=>Math.cos(2*Math.PI*i/N));
const flipped=Uint16Array.from({length:N},(_,i)=>parseInt(i.toString(2).padStart(10,'0').split('').reverse().join(''),2));
const real=new Float64Array(N),imag=new Float64Array(N),bins=new Float64Array(N/2);
const hzAt=i=>48*(5550/48)**(i/M);
function transform(samples,mid){
 for(let i=0;i<N;i++){
   real[flipped[i]]=(samples[mid-N/2+i]||0)*hann[i];imag[i]=0;
 }
 for(let length=2;length<=N;length*=2){
   const half=length/2,scale=N/length;
   for(let i=0;i<N;i+=length)for(let j=0;j<half;j++){
     const p=i+j,q=p+half,idx=j*scale;
     const rx=cos[idx]*real[q]+sin[idx]*imag[q],iy=cos[idx]*imag[q]-sin[idx]*real[q];
     real[q]=real[p]-rx;imag[q]=imag[p]-iy;real[p]+=rx;imag[p]+=iy;
   }
 }
 for(let i=0;i<bins.length;i++)bins[i]=(real[i]**2+imag[i]**2)/N**2;
}
function bands(samples,frames){
 if(Math.abs(frames-samples.length/step)>2)throw Error('Rhythm and spectrum use different source lengths');
 const cols=Array.from({length:M},()=>new Float32Array(frames));
 for(let i=0;i<frames;i++){
   transform(samples,step*i+step/2);
   for(let j=0;j<M;j++){
     const start=hzAt(j)*N/hz,end=hzAt(j+1)*N/hz;
     let total=0;
     for(let k=Math.floor(start);k<end;k++)total+=bins[k]*Math.max(0,Math.min(end,k+1)-Math.max(start,k));
     cols[j][i]=10*Math.log10(1e-12+total/(end-start));
   }
 }
 const data=Buffer.alloc(frames*M);
 cols.forEach((col,j)=>{
   const peak=Math.max(-72,col.slice().sort()[Math.floor(frames*.976)]);
   let held=0;
   for(let i=0;i<frames;i++){
      const v=Math.min(1,Math.max(0,(col[i]-peak+28)/28))**1.43;
      held=Math.max(held*.86,v);
      data[i*M+j]=Math.round(held*255);
   }
 });
 return data;
}
for(const key of keys){
 const prefix=path.join(dir,'station',key),frames=gunzipSync(fs.readFileSync(prefix+'.dat.gz')).length/8;
 const spectrum=bands(pcm(key),frames);
 const packed=gzipSync(spectrum);
 fs.writeFileSync(prefix+'-eq.dat.gz',packed);
 console.log(key,frames+' frames, '+M+' bands, '+packed.length+' bytes');
}
