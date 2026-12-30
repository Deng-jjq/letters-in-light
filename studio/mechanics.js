// Four short pieces of recorded rotary foley. The small clicks belong to
// the volume wheel, and the heavier spring belongs to the station wheel.
import detents from './detents.wav';

let ctx,samples,ordinal=0,last=-1;
export function context(){
 try{
   if(!ctx){
     const Device=window.AudioContext||window.webkitAudioContext;
     if(!Device)return null;
     ctx=new Device({latencyHint:'interactive'});
     samples=ctx.decodeAudioData(detents.slice().buffer).catch(()=>null);
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
   return ctx;
 }catch{return null}
}
export function clickStop(kind,level,dir=1){
 const device=context();if(!device||level<=.003)return;
 const fine=kind==='volume',at=device.currentTime;
 if(fine&&at-last<.057)return;
 if(fine)last=at;
 const variant=fine?ordinal++%2:dir>0?3:2;
 samples.then(data=>{
   if(!data||device.state!=='running'||device.currentTime-at>.22)return;
   const sound=device.createBufferSource(),gain=device.createGain();
   sound.buffer=data;sound.playbackRate.value=fine?.89+.19*level:dir>0?.98:.96;
   gain.gain.value=Math.min(1,Math.sqrt(level))*(fine?.23:.45);
   sound.connect(gain).connect(device.destination);
   sound.onended=()=>{sound.disconnect();gain.disconnect()};
   sound.start(0,variant*.16,.1595);
 });
}
// A continuous displacement for the fingers and a single, stable detent on
// release. Vertical motion does not change the track or reveal the ending.
export function notch(dx,width){
 const threshold=Math.max(18,Math.min(37,width*.3));
 const travel=Math.abs(dx)/threshold;
 const sign=Math.sign(dx);
 return {step:travel>=1?sign:0,angle:sign*(travel<1?26*travel:32+5*(1-Math.exp(1-travel)))};
}
