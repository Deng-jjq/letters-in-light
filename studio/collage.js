import {bindBook} from './binding.js';
import * as paper from './stock.js';
import {project} from './transfer.js';
import {colours,widths,patterns} from './sketch.js';
const {clamp,W,H,titles,lookup,getSelected,mark,stock,contents,findAt}=paper;
const view=window.viewer,story=window.DeskStory,$=id=>document.getElementById(id);
const root=$('studioBook'),canvas=$('leafStage'),region=$('leafArea'),tray=$('paperStock');
const low=matchMedia('(max-aspect-ratio: 19/20)');
const before=$('leafPrev'),after=$('leafNext'),ghost=$('cutaway'),pieceTools=$('pieceTools');
const modes=[...root.querySelectorAll('[data-mode]')],categories=[...$('trays').children];
const fallback=view.enlarge,reading=view.reading;
let side=0,page=1,mode='turn',type='贴纸',session=0,backFocus,overflow,engine,job;
let gesture=null,blockedUntil=0,tipTimer,localKey,resetting=false,undoTimer;
const touches=new Map();
let nib='pen',hue=1,weight=1,drawingFrame=0;
const nibButtons=[...$('nibs').children],weights=[...$('weights').children];
const colourNames=['栗棕','砖红','樱粉','蜜橙','橄榄绿','湖蓝','藤紫'];
const swatches=colours.map((c,i)=>{
 const btn=document.createElement('button');btn.type='button';btn.style.setProperty('--pigment',c);
 btn.title=colourNames[i];btn.setAttribute('aria-label',colourNames[i]);
 btn.onclick=()=>{hue=i;if(nib==='rubber')nib='pen';editBrush()};
 $('paints').append(btn);return btn;
});
const upright=()=>low.matches&&innerWidth<region.clientHeight*1.1;
const single=()=>upright()&&mode!=='orbit'&&mode!=='fan';
const sheets=()=>page===0?[]:single()?[side]:[page*2-2,page*2-1];
const sideForDrop=()=>single()?side:page*2-1;
const hasPage=hit=>hit&&Number.isInteger(hit.side)&&sheets().includes(hit.side);
const switched=()=>root.open&&engine?.active();
const clock=()=>performance.now();

function tip(message,time=2300){
 if(!root.open)return;
 clearTimeout(tipTimer);const el=$('leafMessage');
 el.textContent=message;el.hidden=false;
 tipTimer=setTimeout(()=>el.hidden=true,time);
}
function cancelPrompt(){
  clearTimeout(undoTimer);resetting=false;
  $('clearScraps').querySelector('span').textContent='还原';
}
function editBrush(){
 nibButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pencil===nib)));
 weights.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===weight)));
 swatches.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===hue&&nib!=='rubber')));
 const ids=sheets();
 $('changePaper').querySelector('span').textContent=patterns[paper.pattern(ids[0])];
 $('wipeLine').disabled=!ids.some(paper.hasDrawing);
 $('undoLine').disabled=!paper.canUndo();$('redoLine').disabled=!paper.canRedo();
}
function edits(){
 const item=lookup();
 pieceTools.hidden=mode!=='stick'||!item||!sheets().includes(item.side);
 if(!pieceTools.hidden){
   pieceTools.querySelector('[data-edit=back]').disabled=item.index===0;
   pieceTools.querySelector('[data-edit=front]').disabled=item.index>=contents[item.side].length-1;
 }
 $('unpaste').disabled=!paper.canUndo();
 $('repaste').disabled=!paper.canRedo();
 if(mode==='draw')editBrush();
 $('clearScraps').disabled=!paper.hasEdits();
 if(!paper.hasEdits())cancelPrompt();
}
function thumb(asset){
 const img=new Image();img.alt='';img.draggable=false;img.src=asset.thumb;return img;
}
function chooseCutouts(kind){
 type=kind;
 categories.forEach(x=>x.setAttribute('aria-pressed',String(x.textContent===kind)));
 const all=paper.trayList().filter(x=>x.kind===type).map(x=>{
   const btn=document.createElement('button');btn.type='button';btn.append(thumb(x));
   btn.title=x.name;btn.setAttribute('aria-label','放置'+x.name);
   if(x.added)btn.title+=' · 贴上后可在“读照片”里移除本机副本';
   btn.dataset.scrap=x.key;btn.draggable=false;
   btn.onclick=e=>{
     if(e.detail&&clock()<blockedUntil)return;
     if(mode==='stick')paper.place(x.key,sideForDrop());
   };
   return btn;
 });
 tray.replaceChildren(...all);tray.scrollLeft=0;
}
function ownPhoto(key){
 const asset=stock(key);if(!asset?.added)return;
 localKey=key;delete $('forgetPrint').dataset.pending;
 $('ownImage').src=asset.bitmap.toDataURL('image/webp',.94);$('ownImage').alt=asset.name;
 $('forgetPrint').textContent='从本机素材盒删除';$('ownPrint').showModal();$('shutPrint').focus();
}
view.ownPhoto=ownPhoto;
$('shutPrint').onclick=()=>$('ownPrint').close();
$('ownPrint').onclose=()=>{$('ownImage').removeAttribute('src');localKey=null};
$('ownPrint').onkeydown=e=>e.stopPropagation();
$('ownPrint').onwheel=e=>e.stopPropagation();
$('forgetPrint').onclick=async()=>{
 const btn=$('forgetPrint');
 if(!btn.dataset.pending){
    btn.textContent='确认删除本机副本';btn.dataset.pending='true';
    setTimeout(()=>{delete btn.dataset.pending;btn.textContent='从本机素材盒删除'},3000);return;
 }
 const key=localKey;
 delete btn.dataset.pending;
 const done=await paper.forget(key);
 if(done){$('ownPrint').close();chooseCutouts(type);syncCaptions();desk.refresh()}
 else btn.textContent='删除失败，请重试';
};
function closeCaptions(){
 $('pageCaptions').hidden=true;$('openCaptions').setAttribute('aria-expanded','false');
}
function showPrint(asset){
 closeCaptions();
 if(asset?.story!=null)story.read(asset.story);
 else if(asset?.added)ownPhoto(asset.key);
}
function syncCaptions(){
 const list=$('printNotes');
 const group=new Set(sheets().flatMap(k=>contents[k].map(x=>x.key)));
 const photos=[...group].map(stock).filter(item=>item?.kind==='照片');
 $('openCaptions').disabled=!photos.length;
 if(!photos.length)closeCaptions();
 list.replaceChildren(...photos.map(photo=>{
   const b=document.createElement('button');b.type='button';b.append(thumb(photo),document.createTextNode(photo.name));
   b.onclick=()=>showPrint(photo);return b;
 }));
}
function hint(){
 let cue;
 if(mode==='draw')cue=low.matches?'在纸上画一画':'在纸上自由涂鸦，拖动纸外空白处移动手账';
 else if(mode==='stick')cue=getSelected()?'点空白处完成':low.matches?'轻点素材或拖到纸上':'把素材拖到纸上，或挪一挪相片';
 else if(mode==='fan'||mode==='orbit')cue='拖动环绕，轻点俯视回正';
 else if(!page)cue='轻点封面翻开';
 else if(engine?.zoomed())cue=single()?'拖动移看，点俯视回正':'拖动移看，轻点俯视回正';
 else cue=single()?'左右滑，点照片读故事':low.matches?'向右翻页，点照片':'向右翻页，轻点照片读故事';
 if($('leafClue').textContent!==cue)$('leafClue').textContent=cue;
}
function ui(){
 const closed=page===0;
 root.dataset.activity=mode;
 modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 $('inkTray').hidden=mode!=='stick';
 $('brushBox').hidden=mode!=='draw';
 $('leafChapter').textContent=closed?'LETTERS   IN   LIGHT':'Nº  0'+(page+3)+'   /   07';
 $('folioTitle').textContent=closed?'光影来信':titles[page-1];
 $('paperCount').textContent=closed?'涂鸦手账':single()?(side+1)+'   /   8':'';
 before.disabled=closed;
 after.disabled=single()?side===7:page===4;
 before.querySelector('span').textContent=page===1&&(!single()||!side)?'合起':single()?'上一面':'上一页';
 after.querySelector('span').textContent=closed?'翻开':single()?'下一面':'下一页';
 $('bookCover').querySelector('span').textContent=closed?'翻开':'合上';
 edits();hint();syncCaptions();
}
function switchMode(next,relax=true){
 if(gesture)stopGesture(true);
 const last=mode;
 closeCaptions();
 if(next!==last||relax)mark('');
 if(['stick','fan','draw'].includes(next)&&!page){page=1;side=0}
 mode=next;
 if(mode==='stick'&&last!=='stick')chooseCutouts(type);
 ui();
 engine.view(next,relax);engine.resize(region,upright());engine.show(page,side);
}
function turnTo(index,focus=0,force=false){
 if(gesture)stopGesture(true);
 mark('');closeCaptions();
 if(index===0||mode==='fan'){mode='turn';force=true}
 page=clamp(index,0,4);
 side=page>0?(page-1)*2+focus:0;
 ui();
 engine.view(mode,force||!page||mode==='turn'&&engine.zoomed());
 engine.resize(region,upright());engine.show(page,side);
}
function step(direction){
 if(page===0){if(direction>0)turnTo(1);return}
 if(single()){
   const n=side+direction;
   if(n<0)turnTo(0);else if(n<=7)turnTo(1+Math.floor(n/2),n%2);
 }else if(page+direction<=4)turnTo(page+direction);
}
function close(){
 if(!root.open||root.classList.contains('exiting'))return;
 stopGesture(true);
 if(!switched()){root.close();return}
 closeCaptions();mark('');root.classList.add('exiting');
 // A tap on a tab can reach the editor during the last part of a curl.
 // Always return to the flat, settled exposure, even on the same spread.
 story.page(page?4+page:1);
 desk.refresh();
 if(story.reduced()){root.close();return}
 const epoch=session;
 if(page){
   engine.view('turn');engine.approach(page-1,true);
 }
 const fade=root.animate([{opacity:1},{opacity:0}],{delay:page?332:0,duration:308,fill:'both',easing:'ease-in-out'});
 fade.onfinish=()=>{
   if(session===epoch)root.close();
   fade.cancel();
 };
}
function fallbackFor(i){
 session++;engine?.stop();const start=backFocus;
 if(root.open){
   root.dataset.fallback='true';root.close();
   document.body.style.overflow=overflow||'';
 }
 start?.focus?.({preventScroll:true});fallback(i);
}
const desk=project(view,story);
paper.observe((changed,source)=>{
 if(source==='draft'){if(switched())engine.refresh(changed);return}
 if(source!=='selection'&&source!=='art')tip(source,3000);
 if(source==='art')desk.dirty();
 if(!switched())return;
 if(changed.length)engine.refresh(changed);
 edits();hint();
 if(source==='art')syncCaptions();
});
view.reading=()=>root.open||$('ownPrint').open||reading();
view.enlarge=async (idx,activity='turn')=>{
 const i=clamp(idx|0,0,3);
 if(root.open)return;
 const token=++session;
 story.stop();side=i*2;page=i+1;mode='turn';
 backFocus=document.activeElement;overflow=document.body.style.overflow;
 root.classList.add('waiting');$('leafPending').hidden=false;root.showModal();
 story.page(5+i);
 document.body.style.overflow='hidden';
 try{
   await paper.getReady();
   if(!job)job=bindBook(canvas).catch(error=>{job=null;throw error});
   engine=await job;
   if(!root.open||session!==token)return;
   closeCaptions();mark('');mode=activity;ui();engine.start(region,upright(),page,side);
   if(activity!=='turn')engine.view(activity);
   $('leafPending').hidden=true;root.classList.remove('waiting');
   if(!story.reduced())root.animate([{opacity:.04},{opacity:1}],{duration:320,easing:'ease-out'});
   desk.prepare();
 }catch(e){console.warn('Using the flat reading edition.',e.stack||e.message);if(root.open&&session===token)fallbackFor(i)}
};
root.addEventListener('close',()=>{
 stopGesture(true);
 if(root.dataset.fallback){delete root.dataset.fallback;return}
 session++;engine?.stop();mark('');cancelPrompt();
 clearTimeout(tipTimer);$('leafMessage').hidden=true;
 document.body.style.overflow=overflow||'';
 root.classList.remove('exiting');
 desk.refresh();backFocus?.focus?.({preventScroll:true});
});
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault();if(root.open)fallbackFor(Math.max(0,page-1));
 engine?.dispose();engine=job=null;
});
function resize(){
 if(!switched())return;
 stopGesture(true);ui();engine.resize(region,upright(),true);engine.show(page,side,true);
}
addEventListener('resize',resize);low.addEventListener('change',resize);
$('returnDesk').onclick=close;
$('openCaptions').onclick=()=>{
 if(!$('pageCaptions').hidden){closeCaptions();return}
 $('openCaptions').setAttribute('aria-expanded','true');
 $('pageCaptions').hidden=false;$('printNotes').firstElementChild?.focus();
};
$('hideCaptions').onclick=()=>{closeCaptions();$('openCaptions').focus()};
$('flatten').onclick=()=>switchMode('turn');
$('bookCover').onclick=()=>turnTo(page?0:1,0,true);
before.onclick=()=>step(-1);after.onclick=()=>step(1);
modes.forEach(btn=>btn.onclick=()=>switchMode(mode===btn.dataset.mode?'turn':btn.dataset.mode));
for(const btn of root.querySelectorAll('[data-scale]'))btn.onclick=()=>{engine.scale(1.16**Number(btn.dataset.scale));hint()};
for(const btn of root.querySelectorAll('[data-edit]'))btn.onclick=()=>paper.edit(btn.dataset.edit);
$('finishPiece').onclick=()=>mark('');
categories.forEach(btn=>btn.onclick=()=>chooseCutouts(btn.textContent));
$('unpaste').onclick=()=>{cancelPrompt();paper.undo()};
$('repaste').onclick=()=>{cancelPrompt();paper.redo()};
nibButtons.forEach(b=>b.onclick=()=>{nib=b.dataset.pencil;editBrush()});
weights.forEach((b,i)=>b.onclick=()=>{weight=i;editBrush()});
$('undoLine').onclick=()=>paper.undo();
$('redoLine').onclick=()=>paper.redo();
$('wipeLine').onclick=()=>{paper.wipe(sheets());tip('当前笔迹已清空，可以撤销。',1650)};
$('changePaper').onclick=()=>{
 const ids=sheets(),next=(paper.pattern(ids[0])+1)%patterns.length;
 paper.stationery(ids,next);
 tip('换成'+patterns[next]+'，照片和笔迹都保留。',1400);
};
$('clearScraps').onclick=()=>{
 if(!resetting){
   resetting=true;tip('再点一次还原四页排版。添加的相片仍留在素材盒。',3000);
   $('clearScraps').querySelector('span').textContent='确认';undoTimer=setTimeout(cancelPrompt,3000);
 }else{
   cancelPrompt();paper.reset();tip('四页已还原，可以撤销。');
 }
};
$('importPhoto').onclick=()=>$('privatePhoto').click();
$('privatePhoto').onchange=async e=>{
 const set=[...e.target.files],at=sideForDrop();e.target.value='';
 for(const file of set)await paper.addLocal(file,at);
 chooseCutouts('照片');
};
// Use UV picking rather than a rectangle painted on top of the book.
// The same hit test works on the inside of a tilted board and on every curl.
function ghostAt(e){
 const {key,oldId}=gesture,data=stock(key),record=lookup(oldId)?.record;
 if(ghost.hidden){
   ghost.width=data.bitmap.width;ghost.height=data.bitmap.height;
   ghost.getContext('2d').drawImage(data.bitmap,0,0);
   const size=record?record.w/data.w*engine.pixels()/W:78/Math.max(data.aw,data.ah);
   Object.assign(ghost.style,{width:data.aw*size+'px',height:data.ah*size+'px',
     transformOrigin:(data.ax/data.aw)*100+'% '+(data.ay/data.ah)*100+'%',
     transform:'translate('+(-data.ax/data.aw)*100+'%,'+(-data.ay/data.ah)*100+'%) rotate('+(record?.a||0)+'deg)'});
   ghost.hidden=false;
 }
 ghost.style.left=e.clientX+gesture.dx+'px';ghost.style.top=e.clientY+gesture.dy+'px';
}
function separation(){
 const [a,b]=[...touches.values()];
 return Math.max(3,Math.hypot(a.x-b.x,a.y-b.y));
}
// Cast the pointer into the bent sheet, even when enlarged. Crossing the spine
// creates two paper-local paths but remains a single operation in history.
function appendInk(g,hit){
 if(!hasPage(hit)){g.line=null;return}
 const x=Math.round(hit.x*10),y=Math.round(hit.y*10);
 if(!g.line||g.where!==hit.side){
    g.where=hit.side;
    g.line={tool:nib,color:colours[hue],width:widths[nib][weight],path:[]};
    paper.trace(hit.side,g.line);
 }
 const pts=g.line.path;
 if(pts.length&&Math.hypot(pts.at(-2)-x,pts.at(-1)-y)<1.9)return;
 pts.push(x,y);
 if(!drawingFrame)drawingFrame=requestAnimationFrame(()=>{drawingFrame=0;paper.preview()});
}
function finishInk(cancel){
 cancelAnimationFrame(drawingFrame);drawingFrame=0;paper.finishDrawing(cancel);
}
function stopGesture(cancel=false){
 if(gesture?.kind==='line')finishInk(cancel);
 if(gesture?.moving&&gesture.oldId)mark(gesture.oldId);
 if(cancel&&gesture?.kind==='turn')engine?.show(page,side);
 if(gesture?.source&&gesture.source.hasPointerCapture(gesture.id))gesture.source.releasePointerCapture(gesture.id);
 gesture=null;touches.clear();canvas.classList.remove('tugging');ghost.hidden=true;engine?.release();
}
function down(e){
 if(!switched()||e.button>0)return;
 closeCaptions();
 const source=e.currentTarget,x=e.clientX,y=e.clientY;
 const cut=e.target.closest('[data-scrap]');
 if(source===tray&&!cut)return;
 if(gesture&&source!==canvas)return;
 touches.set(e.pointerId,{x,y});
 if(touches.size>1){
   if(!gesture||touches.size>2)return;
   if(gesture.kind==='line')finishInk(true);
   if(gesture.oldId)mark(gesture.oldId);
   ghost.hidden=true;engine.show(page,side);
   gesture.kind='pinch';gesture.last=separation();gesture.moving=true;
   source.setPointerCapture(e.pointerId);return;
 }
 const hit=cut?null:engine.locate(x,y);
 const found=hasPage(hit)?findAt(hit.side,hit.x,hit.y):null;
 const drag=mode==='stick'&&(cut||found);
 const oldId=!cut&&drag?found.uid:'';
 const pointer=gesture={source,id:e.pointerId,x,y,px:x,py:y,dx:0,dy:0,time:clock(),last:clock(),vx:0,hit,found,cut,oldId,
   key:cut?.dataset.scrap||found?.key,kind:drag?'paper':mode==='turn'&&!engine.zoomed()&&(single()||hit)?'turn':'move'};
 if(oldId){
   pointer.dx=(found.x-hit.x)*engine.pixels()/W;pointer.dy=(found.y-hit.y)*engine.pixels()/W;
 }
 if(mode==='draw'&&hasPage(hit)){
   pointer.kind='line';appendInk(pointer,hit);
 }
 if(!cut){canvas.focus({preventScroll:true});source.setPointerCapture(e.pointerId);engine.grip()}
}
function startFold(g,dx){
 if(single()){
   const forward=page===0||dx<0;
   const face=side+(forward?1:-1);
   g.direction=forward?1:-1;
   g.length=innerWidth*.82;
   if(face>7){g.kind='edge';return}
   g.slide=page>0&&face>=0&&(face>>1)===(side>>1);
   const leaf=page===0?0:forward?page:page-1;
   engine.catchPage(leaf,.88,g.hit?.y||H);
 }else{
   const hit=g.hit;
   const forward=page===0||hit.side%2===0;
   const leaf=forward?page:page-1;
   if(leaf>3||!page&&dx<0||hit.tab!=null||page>0&&!hasPage(hit)){g.kind='edge';return}
   g.direction=forward?1:-1;
   const s=clamp(hit.cover?1-hit.x/W:forward?1-hit.x/W:hit.x/W,.13,1);
   g.length=engine.catchPage(leaf,s,hit.y);
 }
}
function move(e){
 const g=gesture;
 if(!g){
   if(e.currentTarget!==canvas||!engine||!switched())return;
   const hit=engine.locate(e.clientX,e.clientY);
   const photo=hasPage(hit)&&findAt(hit.side,hit.x,hit.y);
   canvas.style.cursor=hit?.tab!=null||hit?.cover?'pointer':mode==='draw'&&hasPage(hit)?'crosshair':photo&&mode==='turn'?'zoom-in':mode==='stick'&&photo?'move':'grab';
   return;
 }
 if(!touches.has(e.pointerId))return;
 const x=e.clientX,y=e.clientY,dx=x-g.x,dy=y-g.y;
 touches.set(e.pointerId,{x,y});
 if(g.kind==='pinch'){
   if(touches.size===2){const d=separation();engine.scale(d/g.last);g.last=d;hint()}return;
 }
 if(g.id!==e.pointerId)return;
 if(g.kind==='line'){
   const samples=e.getCoalescedEvents?.()||[];
   if(samples.length>1){
     const stride=Math.max(1,Math.ceil(samples.length/8));
     for(let j=0;j<samples.length-1;j+=stride)appendInk(g,engine.locate(samples[j].clientX,samples[j].clientY));
   }
   appendInk(g,engine.locate(x,y));return;
 }
 if(!g.moving){
   const min=e.pointerType==='touch'?8:4;if(Math.hypot(dx,dy)<min)return;
   if(g.cut&&e.pointerType==='touch'&&Math.abs(dx)>Math.abs(dy)*1.2){stopGesture();return}
   g.moving=true;canvas.classList.add('tugging');
   if(g.cut)tray.setPointerCapture(e.pointerId);
   if(g.kind==='turn')startFold(g,dx);
   if(g.oldId)mark(g.oldId,true);
 }
 const end=clock();
 if(g.kind==='paper')ghostAt(e);
 else if(g.kind==='move')engine.move(x-g.px,y-g.py);
 else if(g.kind==='turn'){
   const dir=single()&&page?-1:1;
   g.fraction=clamp(g.direction*dir*dx/g.length);
   engine.pull(g.fraction,g.direction<0,g.slide);
 }
 g.vx=.38*g.vx+.62*(x-g.px)/Math.max(4,end-g.last);
 g.px=x;g.py=y;g.last=end;
}
function up(e){
 const g=gesture;
 if(!g||!touches.has(e.pointerId))return;
 touches.delete(e.pointerId);
 if(g.kind==='pinch'){
   if(!touches.size)stopGesture();return;
 }
 if(g.id!==e.pointerId)return;
 const {cut,hit,found,oldId,kind,moving}=g;
 gesture=null;touches.clear();engine.release();ghost.hidden=true;
 canvas.classList.remove('tugging');
 if(kind==='line'){
   if(e.type==='pointerup')appendInk(g,engine.locate(e.clientX,e.clientY));
   finishInk(e.type!=='pointerup');return;
 }
 if(e.type!=='pointerup'){
    if(oldId&&moving)mark(oldId);
    if(kind==='turn')engine.show(page,side);
    return;
 }
 if(moving){
   if(cut)blockedUntil=clock()+320;
   if(kind==='paper'){
     const target=engine.locate(e.clientX+g.dx,e.clientY+g.dy);
     if(hasPage(target))paper.place(g.key,target.side,target.x,target.y,oldId);
     else if(oldId)mark(oldId);
   }else if(kind==='turn'){
     const speed=clock()-g.last<105?g.vx*g.direction*(single()&&page?-1:1):0;
     const threshold=single()?.45:.7;
     if(speed>threshold||speed>-threshold&&g.fraction>.5)step(g.direction);
     else engine.show(page,side);
   }
   return;
 }
 if(cut)return;
 if(hit?.tab!=null){turnTo(hit.tab+1);return}
 if(!page&&hit?.cover){turnTo(1,0,true);return}
 if(mode==='stick'){mark(found?.uid||'');return}
 if(found&&mode!=='fan'&&stock(found.key)?.kind==='照片'){showPrint(stock(found.key));return}
 if(mode==='turn'&&hasPage(hit)&&!engine.zoomed()){
    if(single())step(hit.x>W*.35?1:-1);
    else step(hit.side%2?-1:1);
 }
}
for(const surface of [canvas,tray]){
 surface.addEventListener('pointerdown',down);
 surface.addEventListener('pointermove',move);
 for(const event of ['pointercancel','pointerup','lostpointercapture'])surface.addEventListener(event,up);
 surface.ondragstart=e=>e.preventDefault();
}
root.addEventListener('wheel',e=>{
 e.stopPropagation();
 if(e.target.closest('#paperStock')){if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();tray.scrollLeft+=e.deltaY}return}
 if(e.target.closest('#pageCaptions')||!switched())return;
 e.preventDefault();engine.scale(Math.exp(clamp(-e.deltaY*.00165,-.32,.32)));hint();
},{passive:false});
root.addEventListener('cancel',e=>{
 e.preventDefault();
 if(!$('pageCaptions').hidden){e.preventDefault();closeCaptions()}
 else if(gesture||getSelected()){e.preventDefault();stopGesture(true);mark('')}
 else close();
});
root.addEventListener('keydown',e=>{
 e.stopPropagation();
 if(!switched()||e.key==='Tab'||root.classList.contains('exiting'))return;
 const key=e.key;
 if(key==='Escape'){
   if(!$('pageCaptions').hidden||gesture||getSelected()){
      e.preventDefault();stopGesture(true);mark('');closeCaptions();
   }
   return;
 }
 if((e.ctrlKey||e.metaKey)&&['stick','draw'].includes(mode)&&['z','y'].includes(key.toLowerCase())){
   e.preventDefault();if(gesture)stopGesture(true);
   if(e.shiftKey||key.toLowerCase()==='y')paper.redo();else paper.undo();return;
 }
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(mode==='stick'&&getSelected()&&(key.startsWith('Arrow')||key==='Delete'||key==='Backspace')){
   e.preventDefault();paper.edit(key.startsWith('Arrow')?key:'remove');return;
 }
 if(key==='ArrowLeft'||key==='ArrowUp')step(-1);
 else if(key==='ArrowRight'||key==='ArrowDown')step(1);
 else if(key==='0')switchMode('turn');
 else if(key==='='||key==='+'){engine.scale(1.16);hint()}
 else if(key==='-'){engine.scale(1/1.16);hint()}
 else if(e.target===canvas&&['Enter',' '].includes(key))step(1);
 else return;
 e.preventDefault();
});
