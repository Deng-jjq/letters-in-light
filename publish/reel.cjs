'use strict';

// Serialized by the static exporter. Keep the existing canvas players in
// charge of timing, projection, transparency, hit testing and page edits.
module.exports = function makeReader(manifest) {
  const supported = typeof fetch === 'function' && typeof AbortController === 'function'
    && typeof Blob === 'function' && typeof URL.createObjectURL === 'function';
  const index = new Map(), cache = new Map(), pending = new Map(), broken = new Set();
  const budget = 7 * 1024 * 1024;
  let bytes = 0, last = '';
  for (const [start,path,sizes] of manifest) {
    const pack = {start,path,end:start+sizes.length-1,length:0};
    sizes.forEach((length,n)=>{
      index.set(start+n,{pack,offset:pack.length,length});
      pack.length+=length;
    });
  }
  function fetchPack(pack,priority) {
    if (cache.has(pack)) {
      const blob=cache.get(pack);
      cache.delete(pack);cache.set(pack,blob);
      return Promise.resolve(blob);
    }
    if (pending.has(pack)) return pending.get(pack).task;
    if (broken.has(pack)) return Promise.resolve(null);
    const controller=new AbortController();
    const job={controller,obsolete:false};
    const timeout=setTimeout(()=>controller.abort(),6500);
    job.task=fetch(pack.path,{signal:controller.signal,priority})
      .then(async response=>{
        if(!response.ok)throw Error('Incomplete film response');
        const blob=await response.blob();
        if(blob.size!==pack.length)throw Error('Incomplete film segment');
        if(job.obsolete)return false;
        cache.set(pack,blob);bytes+=blob.size;
        while(bytes>budget&&cache.size>1){
          const first=cache.keys().next().value;
          bytes-=cache.get(first).size;cache.delete(first);
        }
        return blob;
      }).catch(()=>{
        if(job.obsolete)return false;
        broken.add(pack);
        return null;
      }).finally(()=>{
        clearTimeout(timeout);
        if(pending.get(pack)===job)pending.delete(pack);
      });
    pending.set(pack,job);
    return job.task;
  }
  function assign(image,id,original,gate,cancel) {
    const frame=index.get(id);
    if(!supported||gate!=='tall'||!frame||broken.has(frame.pack)){
      image.src=original;
      return;
    }
    const {pack,offset,length}=frame;
    fetchPack(pack,'high').then(blob=>{
      if(blob===false){cancel();return}
      if(!blob){image.src=original;return}
      let url;
      try{url=URL.createObjectURL(blob.slice(offset,offset+length,'image/webp'))}
      catch{image.src=original;return}
      const load=image.onload, error=image.onerror;
      function release(){
        image.onload=load;image.onerror=error;
        URL.revokeObjectURL(url);
      }
      image.onload=()=>{release();load()};
      image.onerror=()=>{release();broken.add(pack);image.src=original};
      image.src=url;
    });
  }
  function plan(keys,dir,stationary) {
    if(!supported||document.hidden)return;
    const saving=navigator.connection?.saveData;
    const here=keys.map(id=>index.get(id)?.pack).filter(Boolean);
    const ahead=saving?0:stationary?1:2;
    const signature=here.map(p=>p.start).join(',')+'/'+dir+'/'+ahead;
    if(signature===last)return;
    last=signature;
    const keep=new Set(here);
    // The same gesture can cover many seconds of film on a phone. Stop
    // spending bandwidth on abandoned transfers and release decoder slots.
    for(const [p,job] of pending){
      if(here.some(q=>Math.abs(q.start-p.start)<=36))continue;
      pending.delete(p);job.obsolete=true;job.controller.abort();
    }
    for (const p of here) fetchPack(p,'high');
    for(let j=0;j<ahead;j++){
      for(const pack of here){
        const next=index.get(dir===1?pack.end+1+j*12:pack.start-1-j*12)?.pack;
        if(next&&!keep.has(next)&&pending.size<5){
          keep.add(next);
          fetchPack(next,'low');
        }
      }
    }
  }
  function look(n,dir,stationary=false) {
    plan([Math.max(1,n)],dir,stationary);
  }
  function desk(f,dir) {
    const n=Math.max(0,Math.round(f)),keys=[];
    if(n<31)keys.push(n+1800);
    if(n>=12||!navigator.connection?.saveData)keys.push(Math.max(412,n+400));
    plan(keys,dir,false);
  }
  return {assign,look,desk};
};
