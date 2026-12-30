// In the default cut both the prologue and the desk see a wheel event
// before the camera. Keep one owner for the whole physical wheel gesture.
export function createDialStop(count){
 const exposed=new Set();
 let last=-Infinity,direction=0,distance=0,spent=false,settle=0;
 function reset(now=0,delay=0){
   last=-Infinity;direction=distance=0;spent=false;settle=now+delay;
 }
 function tick(at,delta,now,moving){
   const dir=Math.sign(delta);
   if(!dir)return 'hold';
   const fresh=now-last>210||direction!==dir;
   if(fresh){spent=false;distance=0}
   direction=dir;last=now;
   if(moving||now<settle){spent=true;return 'hold'}
   if(spent)return 'hold';
   distance+=Math.abs(delta);
   const edge=at+dir<0||at+dir>=count;
   if(distance<(edge&&exposed.size===count?62:24))return 'hold';
   spent=true;
   if(edge)return exposed.size===count?'pass':'edge';
   settle=now+425;return 'step';
 }
 function restart(){exposed.clear();reset()}
 function pending(edge){
   const left=count-exposed.size;
   if(!left)return null;
   // Prefer the body in front of the viewer, then the next missing print.
   for(let i=0;i<count;i++){
     const index=(edge+i)%count;
     if(!exposed.has(index))return {index,left};
   }
 }
 return {tick,reset,restart,pending,capture:i=>exposed.add(i),seen:i=>exposed.has(i),all:()=>exposed.size===count};
}

// In the last few frames the controls on the live album already accept
// input. Finish the tiny remaining fade before the wheel can leave the dial.
export function lensStop(value,delta,goal,firstLive,locked){
 const dest=Math.max(0,Math.min(goal,value+delta));
 if(locked&&value<goal&&value>=firstLive)return goal;
 return delta>0&&dest>=firstLive?goal:dest;
}
