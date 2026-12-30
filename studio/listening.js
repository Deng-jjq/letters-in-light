// The end of an encoded minute can land a few samples before the boundary.
// All three readouts use the same clock, independent of the slider's 0.1 s step.
export function radioClock(time,padded=false){
 const seconds=Number.isFinite(time)?Math.floor(Math.max(0,time)+.005):0;
 const minutes=String(Math.floor(seconds/60));
 return (padded?minutes.padStart(2,'0'):minutes)+':'+String(seconds%60).padStart(2,'0');
}

// A station is identified by the item, never by a filename or a track
// number. Deleting an earlier song must not change which ones have played.
export function listeningLog(){
 const heard=new Set();
 let offered=false,played=false;
 function revise(list){
   for(const item of heard)if(!list.includes(item))heard.delete(item);
   if(list.some(t=>!heard.has(t)))offered=false;
 }
 function next(list,now){
   const i=list.indexOf(now);
   for(let j=1;j<list.length;j++){
     const t=list[(i+j)%list.length];
     if(!heard.has(t))return t;
   }
   return null;
 }
 return {
   saw(t){if(t)heard.add(t)},
   // Landing on the first station counts for navigation, not for the
   // words in the postscript. Those change only after a playing event.
   playing(t){if(t){heard.add(t);played=true}},
   hasPlayed(){return played},
   revise,next,
   ready(list){return !offered&&list.length>0&&list.every(t=>heard.has(t))},
   answered(){offered=true}
 };
}
