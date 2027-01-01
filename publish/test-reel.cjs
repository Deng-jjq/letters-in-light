'use strict';
const vm=require('node:vm');
const assert=require('node:assert/strict');
const makeReader=require('./reel.cjs');

// Run the published loader with the real files, a controlled transport and
// a mock Image. No account, uploads or external requests.
module.exports=async function(manifest,read){
  const calls=[],activeURLs=new Map(),faults=new Set();
  let count=0,aborted=0;
  const context={
    Blob,AbortController,setTimeout,clearTimeout,document:{hidden:false},
    navigator:{connection:{saveData:false}},
    URL:{
      createObjectURL(data){const key='blob:'+(++count);activeURLs.set(key,data);return key},
      revokeObjectURL(key){activeURLs.delete(key)}
    },
    fetch:(url,{signal})=>new Promise((resolve,reject)=>{
      calls.push(url);
      signal.addEventListener('abort',()=>{aborted++;reject(new Error('superseded'))},{once:true});
      setImmediate(()=>{
        if(signal.aborted)return;
        const raw=read(url);
        resolve({ok:true,blob:async()=>new Blob([faults.has(url)?raw.subarray(0,4):raw])});
      });
    })
  };
  const viewer=vm.runInNewContext('('+makeReader.toString()+')',context)(manifest);
  const get=(id,mode='tall',bad=false)=>new Promise((resolve,reject)=>{
    let data;
    const img={
      onload(){resolve(data)},onerror(){reject(new Error('Image failed'))},
      set src(key){
        if(key==='original'){resolve('original');return}
        data=activeURLs.get(key);
        if(bad)this.onerror();else this.onload();
      }
    };
    viewer.assign(img,id,'original',mode,()=>resolve('cancelled'));
  });
  assert.equal(await get(0),'original');
  assert.equal(await get(1,'take'),'original');
  assert.equal(calls.length,0);
  viewer.look(1,1,true);
  const [a,b]=await Promise.all([get(1),get(2)]);
  assert.equal(calls.length,2);
  assert.equal(a.type,'image/webp');
  assert.equal(a.size,manifest[0][2][0]);
  assert.equal(b.size,manifest[0][2][1]);
  const forward=get(95);
  viewer.look(300,1);
  assert.equal(await forward,'cancelled');
  assert(aborted>0);
  await get(300);
  viewer.look(296,-1);
  await get(295);
  viewer.desk(13,1);
  const [paper,desk]=await Promise.all([get(1813),get(413)]);
  assert(paper.size>1000&&desk.size>1000);
  const stop=await get(524);
  assert(Buffer.from(await stop.arrayBuffer()).equals(read('film/tall/0524.webp')));
  assert.equal(await get(525,'tall',true),'original');
  faults.add(manifest.find(([start])=>start===604)[1]);
  assert.equal(await get(604),'original');
  context.navigator.connection.saveData=true;
  const before=calls.length;
  viewer.desk(480,1);await get(880);
  assert.equal(calls.length,before+1);
  assert.equal(activeURLs.size,0);
  console.log('OK  Seek/reverse, parallel passes, deduplication, cancellation, data saver, decode and transport fallback.');
};
