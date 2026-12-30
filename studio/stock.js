// Millimetres in the flat leaf's own coordinate system, even in orbit view.
// The negative and the mount have different sizes: move both by the same centre.
import layout from './public/paper/list.json';
import cutouts from './public/layers/tray.json';
import photos from './journal.json';
import {clean,valid,blank,overlay,patterns} from './sketch.js';
export const W=134.5,H=196.2;
export const faces=Object.keys(layout);
export const titles=['花开的时候','我的小角落','下课以后','去吹吹风'];
export const layerURL=key=>'/s/layers/'+key+'.webp';
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const radians=a=>a*Math.PI/180;
const prefix='letters-in-light.scrapbook.v1',assets=new Map(),papers=[],cache=new Map(),mats=new Map();
let saved,seq=0,selection='',omit='',history=[],future=[],connection,endpoints;
const sketches=faces.map(clean),draft=new Map();
const src=key=>'/s/prints/'+key+'.jpg';
export const ink=Object.fromEntries(photos.map(([key,name],i)=>[key,{key,name,story:i+6,kind:'照片',src:src(key)}]));
export const mounted=faces.flatMap(key=>layout[key].photos);
const defaults=faces.map(face=>layout[face].photos.map(({key,cx,cy,w,angle})=>({uid:key,key,x:cx,y:cy,w,a:angle})));
const original=defaults.map(x=>JSON.stringify(x));
const copy=target=>JSON.parse(JSON.stringify(target));
export const changed=side=>!!(sketches[side]?.under||sketches[side]?.strokes.length)||JSON.stringify(contents[side])!==original[side];
function read(){
  let value;
  try{value=JSON.parse(localStorage.getItem(prefix))}catch{}
  // Accept the original array of mounts, as well as pages with drawn ink.
  if(value?.pages){
    if(Array.isArray(value.sketches)&&value.sketches.length===faces.length&&value.sketches.every(valid))
      sketches.splice(0,faces.length,...value.sketches);
    value=value.pages;
  }
  if(!Array.isArray(value)||value.length!==faces.length||
    value.some(p=>!Array.isArray(p)||p.length>80||p.some(it=>
      !it||typeof it.uid!=='string'||typeof it.key!=='string'||
      ![it.x,it.y,it.w,it.a].every(Number.isFinite)||it.w<=0||it.w>230)))return copy(defaults);
  return value;
}
export const contents=read();
export const hasEdits=()=>contents.some((_,i)=>changed(i));
const listeners=new Set();
export const observe=cb=>listeners.add(cb);
const notify=(which,source='art')=>listeners.forEach(fn=>fn(which,source));
const warn=(s)=>notify([],s);
export const getSelected=()=>selection;
export const canUndo=()=>history.length>0;
export const canRedo=()=>future.length>0;
export const pattern=i=>sketches[i]?.under||0;
export const hasDrawing=i=>!!sketches[i]?.strokes.length;
export function lookup(id=selection){
  if(!id)return null;
  for(let side=0;side<faces.length;side++){
    const index=contents[side].findIndex(i=>i.uid===id);
    if(index>=0)return {side,index,record:contents[side][index]};
  }
  return null;
}
export function mark(id,hide=false){
  const old=lookup()?.side;selection=id||'';omit=hide?id:'';
  const now=lookup()?.side;
  notify([...new Set([old,now].filter(n=>n!==undefined))],'selection');
}
function persist(){
  try{
    const data=JSON.stringify({pages:contents,sketches});
    if(hasEdits())localStorage.setItem(prefix,data);else localStorage.removeItem(prefix);
  }catch{warn('浏览器未允许保存，拼贴只在本次打开时保留。')}
}
const snapshot=()=>({pages:copy(contents),sketches:sketches.slice(),id:selection});
function write(fn){
  const previous=snapshot();
  fn();
  const dirty=contents.flatMap((p,i)=>sketches[i]===previous.sketches[i]&&JSON.stringify(p)===JSON.stringify(previous.pages[i])?[]:[i]);
  if(dirty.length){
    history.push(previous);if(history.length>60)history.shift();
    future.length=0;
    persist();
  }
  omit='';
  notify([...new Set(dirty.concat(lookup()?.side).filter(n=>n!==undefined))]);
}
function restore(from,to){
  const x=from.pop();if(!x)return;
  to.push(snapshot());draft.clear();
  selection=x.id;omit='';contents.splice(0,8,...x.pages);
  sketches.splice(0,8,...x.sketches);
  persist();notify(faces.map((_,i)=>i));
}
export const undo=()=>restore(history,future);
export const redo=()=>restore(future,history);
export function reset(){
  draft.clear();
  write(()=>{selection=omit='';contents.splice(0,8,...copy(defaults));sketches.splice(0,8,...faces.map(clean))});
}
export function stationery(sides,under){
 if(!Number.isInteger(under)||!patterns[under])return;
 write(()=>{for(const i of sides)if(pattern(i)!==under)sketches[i]={...sketches[i],under}});
}
export function wipe(sides){
 write(()=>{for(const i of sides)if(hasDrawing(i))sketches[i]={...sketches[i],strokes:[]}});
}
export function trace(side,line){
 if(!draft.has(side))draft.set(side,{list:[]});
 const list=draft.get(side).list;
 if(list.at(-1)!==line)list.push(line);
}
export function preview(){
 if(draft.size)notify([...draft.keys()],'draft');
}
export function finishDrawing(cancel=false){
 if(!draft.size)return;
 const done=[...draft];draft.clear();
 if(cancel){notify(done.map(([i])=>i),'draft');return}
 write(()=>{
   for(const [i,d] of done){
     if(!hasDrawing(i)&&d.list.every(s=>s.tool==='rubber'))continue;
     sketches[i]={...sketches[i],strokes:sketches[i].strokes.concat(d.list)};
   }
 });
 if(done.some(([i])=>!hasDrawing(i)))notify(done.map(([i])=>i),'draft');
}
export const stock=k=>assets.get(k);
export const pieces=()=>[...assets.values()].sort((a,b)=>(b.added||0)-(a.added||0));
export function position(rec){
  const a=assets.get(rec.key);if(!a)return {x:0,y:0,w:0,h:0};
  const s=rec.w/a.w;
  return {x:-a.ax*s,y:-a.ay*s,w:a.aw*s,h:a.ah*s};
}
function constrain(it){
  const a=assets.get(it.key);
  if(!a)return;
  const h=it.w*a.h/a.w;
  const theta=radians(it.a);
  const dx=.5*(Math.abs(Math.cos(theta)*it.w)+Math.abs(Math.sin(theta)*h));
  const dy=.5*(Math.abs(Math.sin(theta)*it.w)+Math.abs(Math.cos(theta)*h));
  it.x=clamp(it.x,Math.min(7,dx),W-Math.min(7,dx));it.y=clamp(it.y,Math.min(7,dy),H-Math.min(7,dy));
}
export function place(key,side,x=W*.50,y=H*.52,move=''){
  const cut=assets.get(key);if(!cut||side<0||side>7)return;
  if(contents[side].length>=80){warn('这一面有点挤了，换一面试试。');return}
  write(()=>{
    const entry=lookup(move);
    let record;
    if(entry)record=contents[entry.side].splice(entry.index,1)[0];
    else{
      const uid='p'+Date.now().toString(36)+'-'+(++seq);
      const width=cut.kind==='照片'?Math.min(73,89*cut.w/cut.h):cut.w;
      record={uid,key,w:width,a:cut.kind==='胶带'?-7:seq%2===0?4:-4};
    }
    Object.assign(record,{x,y});constrain(record);
    contents[side].push(record);
    selection=record.uid;
  });
}
export function edit(which){
  const ent=lookup();
  if(!ent)return;
  const {side,index,record}=ent;
  write(()=>{
    const all=contents[side];
    if(which==='front'||which==='back'){
      const dir=which==='front'?1:-1;
      const k=clamp(index+dir,0,all.length-1);
      [all[k],all[index]]=[all[index],all[k]];
    }else if(which==='remove'){
      all.splice(index,1);selection='';
    }else if(which==='ccw'||which==='cw')record.a=(record.a+(which==='cw'?15:-15))%360;
    else if(which==='bigger'||which==='smaller')record.w=clamp(record.w*(which==='bigger'?1.1:1/1.1),W*.06,W*1.3);
    else if(which in {ArrowUp:1,ArrowDown:1,ArrowLeft:1,ArrowRight:1}){
      const [x,y]={ArrowUp:[0,-1.7],ArrowDown:[0,1.7],ArrowLeft:[-1.7,0],ArrowRight:[1.7,0]}[which];
      record.x+=x;record.y+=y;
    }
    constrain(record);
  });
}
export function findAt(side,x,y){
  const all=contents[side];
  if(!all)return null;
  for(let i=all.length-1;i>=0;i--){
    const it=all[i],a=assets.get(it.key);if(!a)continue;
    const rect=position(it),rad=radians(it.a);
    const dx=x-it.x,dy=y-it.y;
    const u=((dx*Math.cos(rad)+dy*Math.sin(rad))-rect.x)/rect.w;
    const v=((-dx*Math.sin(rad)+dy*Math.cos(rad))-rect.y)/rect.h;
    if(u<0||u>=1||v<0||v>=1)continue;
    if(a.alpha&&a.alpha[(Math.floor(v*96)*96+Math.floor(u*96))*4+3]<22&&a.kind!=='胶带')continue;
    return it;
  }
  return null;
}
function canvas(w,h){
  const c=document.createElement('canvas');
  c.width=Math.round(w);c.height=Math.round(h);return c;
}
const art=(key)=>new Promise((yes,no)=>{
    const img=new Image();img.decoding='async';
    img.onload=()=>yes(img);img.onerror=()=>no(new Error('Missing printed material'));
    img.src=key;
});
export function picture(path){
  if(!cache.has(path))cache.set(path,art(path).catch(e=>{cache.delete(path);throw e}));
  return cache.get(path);
}
function keep(data,bitmap){
  const p=canvas(96,96),q=p.getContext('2d');
  q.drawImage(bitmap,0,0,96,96);
  const thumb=canvas(132,132),u=thumb.getContext('2d'),r=130/Math.max(data.aw,data.ah);
  u.drawImage(bitmap,(132-data.aw*r)/2,(132-data.ah*r)/2,data.aw*r,data.ah*r);
  assets.set(data.key,{...data,bitmap,alpha:q.getImageData(0,0,96,96).data,thumb:thumb.toDataURL('image/webp',.86)});
}
async function mountedPhoto(spec){
  if(assets.has(spec.key))return;
  const {w,h,key,caption}=spec,aw=w+22,ah=h+22+caption;
  const [holder,photo]=await Promise.all([art(layerURL('mount-'+key)),art(src(key))]);
  const pad=canvas(aw*9.5,ah*9.5),ctx=pad.getContext('2d');
  ctx.scale(pad.width/aw,pad.height/ah);ctx.imageSmoothingQuality='high';
  ctx.drawImage(photo,10.86,10.86,w+.28,h+.28);
  ctx.drawImage(holder,0,0,aw,ah);
  keep({...ink[key],w,h,aw,ah,ax:w*.5+11,ay:h*.5+11,margin:spec.b,caption},pad);
}
function loose(key,img,name,story,added){
  const scale=88/Math.max(img.width,img.height),w=img.width*scale,h=img.height*scale;
  const margin=3.94,aw=w+margin*2,ah=h+margin*2+3.5;
  const c=canvas(aw*11,ah*11),g=c.getContext('2d');
  g.scale(c.width/aw,c.height/ah);g.fillStyle='#fffaf1';g.fillRect(0,0,aw,ah);
  g.imageSmoothingQuality='high';g.drawImage(img,margin,margin,w,h);
  keep({key,w,h,aw,ah,ax:aw*.5,ay:h*.5+margin,name,story,kind:'照片',margin,caption:3.5,added},c);
}
async function store(){
 if(!connection)connection=new Promise((ok,no)=>{
   const r=indexedDB.open(prefix,1);
   r.onupgradeneeded=()=>r.result.createObjectStore('negatives',{keyPath:'key'});
   r.onerror=r.onblocked=()=>no(Error('Photo storage unavailable'));r.onsuccess=()=>ok(r.result);
 });
 return connection;
}
async function storage(action,val){
 const db=await store();
 return new Promise((ok,no)=>{
   const tx=db.transaction('negatives',action==='getAll'?'readonly':'readwrite');
   const collection=tx.objectStore('negatives'),q=action==='put'?collection.put(val):action==='delete'?collection.delete(val):collection.getAll();
   tx.oncomplete=()=>ok(q.result);tx.onabort=tx.onerror=()=>no(tx.error);
 });
}
async function loadLocal(){
 let records=[];
 try{records=await storage('getAll')}
 catch{if(hasEdits())warn('本机存档暂时不可用。')}
 for(const {blob,key,name,added} of records.reverse()){
   const url=URL.createObjectURL(blob);
   try{loose(key,await art(url),name,null,added)}
   catch{warn('有一张本机照片暂时无法读取。')}
   finally{URL.revokeObjectURL(url)}
 }
}
export async function forget(key){
 if(!assets.get(key)?.added)return;
 try{if(!assets.get(key)?.temporary)await storage('delete',key)}
 catch{warn('未能删除本机副本。');return false}
 assets.delete(key);
 for(const [i,items] of contents.entries())contents[i]=items.filter(r=>r.key!==key);
 history=[];future=[];selection=omit='';persist();notify(faces.map((_,i)=>i));
 warn('已从这个浏览器移除相片。');return true;
}
export async function addLocal(file,side){
 if(!file||(!file.type.startsWith('image/')&&!/\.(jpg|jpeg|png|gif|webp|avif|bmp)$/i.test(file.name))||file.type==='image/svg+xml'){
   warn('请选择能在浏览器里打开的照片。');return;
 }
 let url;
 try{
   url=URL.createObjectURL(file);
   const img=await art(url);
   if(!img.width||!img.height||Math.max(img.width/img.height,img.height/img.width)>12)throw Error();
   const key='private-'+crypto.randomUUID(),added=Date.now(),name='我的相片 '+(1+pieces().filter(p=>p.added).length);
   const k=Math.min(1,1920/Math.max(img.width,img.height));
   const c=canvas(img.width*k,img.height*k),g=c.getContext('2d');
   g.fillStyle='#fffaf1';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
   // Store a local copy without camera metadata. No file input is submitted.
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/webp',.94));
   if(!blob)throw Error();
   let retained=true;
   try{await storage('put',{key,blob,name,added})}
   catch{retained=false}
   loose(key,c,name,null,added);place(key,side);
   if(!retained)assets.get(key).temporary=true;
   warn(retained?'照片已保存在本机。':'浏览器未允许保存，这张照片只在本次打开时保留。');
   return key;
 }catch{warn('没能读出这张照片，试试 JPG 或 PNG。')}
 finally{if(url)URL.revokeObjectURL(url)}
}
export function getReady(){
 if(!saved){
   saved=Promise.all([
     ...faces.map(async(name,i)=>papers[i]=await picture(layerURL(name))),
     ...mounted.map(mountedPhoto),
     ...cutouts.map(async x=>{
       const {w,h,key}=x;
       keep({...x,aw:w,ah:h,ax:w/2,ay:h/2},await picture(layerURL(key)));
     }),
     ...window.DeskStory.photos().map(async({name,src},i)=>loose('memory'+i,await art(src),name,i,0)),
     loadLocal()
   ]).catch(e=>{saved=null;throw e});
 }
 return saved;
}
export const ready=()=>papers.filter(Boolean).length===8;
export function trayList(){
  if(!endpoints)endpoints=[...photos.map(a=>a[0]),...Array.from({length:6},(_,i)=>'memory'+i),...cutouts.map(x=>x.key)];
  return [...pieces().filter(x=>x.added),...endpoints.map(k=>assets.get(k)).filter(Boolean)];
}
// Also used by the projection back onto the filmed diary. Drawing into the
// leaf UVs means tape, lettering, shadow and emulsion take the same curl.
export function paint(side,editor=false,scale=7.25){
 const key=(editor?'e':'p')+side;
 let record=mats.get(key);
 const list=contents[side];
 const signature=JSON.stringify(list)+(editor?selection+omit:'')+scale;
 const layer=sketches[side],live=editor?draft.get(side):null;
 if(record?.signature===signature&&record.sheet===layer&&!live&&!record.draft)return record.canvas;
 if(live?.buffers&&record?.signature===signature&&record.sheet===layer){
   overlay(record.canvas,record.canvas,layer.strokes,live,W,H);
   return record.canvas;
 }
 const c=record?.canvas||canvas(W*scale,H*scale),g=c.getContext('2d');
 const k=c.width/W;
 g.setTransform(k,0,0,c.height/H,0,0);
 g.imageSmoothingQuality='high';
 g.clearRect(0,0,W,H);
 if(layer.under)blank(g,layer.under,W,H);else g.drawImage(papers[side],0,0,W,H);
 for(const item of list){
   if(editor&&item.uid===omit)continue;
   const type=assets.get(item.key);
   if(!type)continue;
   const r=position(item);
   g.save();g.translate(item.x,item.y);g.rotate(radians(item.a));
   g.shadowColor=type.kind==='胶带'?'#50241238':'#51281472';g.shadowBlur=k*1.12;
   g.shadowOffsetX=k*.39;g.shadowOffsetY=k*.98;
   g.drawImage(type.bitmap,r.x,r.y,r.w,r.h);
   g.shadowColor='transparent';
   if(editor&&item.uid===selection){
     const s=item.w/type.w;
     const m=type.margin||0,n=type.caption||0;
     const x=-(type.w*.5+m)*s-1.05,y=-(type.h*.5+m)*s-1.05;
     g.strokeStyle='#ae3b2f';g.lineWidth=.5;
     g.strokeRect(x,y,-x*2,-y*2+n*s);
     g.fillStyle='#ae3b2f';for(const u of [x,-x])for(const v of [y,-y+n*s])g.fillRect(u-.88,v-.88,1.76,1.76);
   }
   g.restore();
 }
 if(live)live.buffers=null;
 if(live||layer.strokes.length)overlay(c,c,layer.strokes,live,W,H);
 mats.set(key,{canvas:c,signature,sheet:layer,draft:!!live});
 return c;
}
export function freeProofs(){
 for(const key of mats.keys())if(key.startsWith('p'))mats.delete(key);
}
