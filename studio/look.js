// The camera is independent of the reader. Drag to orbit the object in focus,
// pan the target in table space and change field width without moving props.
import {makeWorld,frameFor,gatePose} from './world.js';
const $=id=>document.getElementById(id);
const panel=$('walk'),canvas=$('scenery'),enter=$('lookEnter'),film=$('film');
const approach=$('approach'),status=$('openingStatus'),label=$('hoverLabel');
const story=window.DeskStory,viewer=window.viewer={start,open,close};
const poses=[...panel.querySelectorAll('[data-pose]')];
const titles={wide:'窗边的午后',iris:'粉色相机',book:'回忆手账',radio:'午后电台',flowers:'窗边的花',pen:'一支钢笔'};
const actions={wide:'进入镜头',iris:'进入镜头',book:'翻开手账',radio:'听收音机',flowers:'看向相机',pen:'翻开手账'};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const narrow=()=>innerHeight>=innerWidth;
const frame=name=>[...frameFor(name,narrow(),innerWidth/innerHeight),0,0,0];
const reduce=()=>story.reduced();
const gate=()=>narrow()?'tall':'take';
const points=new Map();
let world,ready,current,goal,subject='wide',panning=false,epoch=0,active=false,live=false,raf=0,before=0,last=0,secs=0;
let moving=false,grip=null,dragStart=null,returned,lastTarget,freezing=false,arrival;
const blocked=()=>active||freezing;
function changed(){if(!raf&&live)raf=requestAnimationFrame(draw)}
function draw(t){
 raf=0;if(!live||document.hidden)return;
 const dt=Math.min(Math.max(t-last,1),58);
 if(!reduce())secs+=dt*.001;
 last=t;
 const rate=reduce()?1:1-Math.exp(-dt*(grip?.down?.024:.008));
 let smooth=false;
 if(arrival){
   const ratio=clamp((t-arrival.start)/arrival.duration,0,1);
   const u=ratio*ratio*(3-2*ratio);
   current=goal.map((x,i)=>arrival.pose[i]+u*(x-arrival.pose[i]));
   if(ratio===1)arrival=null;
   smooth=true;
 }else for(let i=0;i<goal.length;i++){
   if(Math.abs(current[i]-goal[i])>.006){current[i]+=(goal[i]-current[i])*rate;smooth=true}
   else current[i]=goal[i];
 }
 if(smooth||moving||t-before>42||reduce()){
   world.draw(current,secs);before=t;
 }
 moving=smooth;
 if(smooth||!reduce())changed();
}
function ui(){
 const compact=innerWidth<680||matchMedia('(pointer:coarse)').matches;
 $('walkTitle').textContent=titles[subject];
 $('operate').textContent=panning?(compact?'拖动平移 · 双指缩放':'拖动平移 · 滚轮缩放'):(compact?'拖动环绕 · 双指缩放':'拖动环绕 · 滚轮缩放 · 点击物件');
 $('visitAction').querySelector('span').textContent=actions[subject];
 for(const b of poses)b.setAttribute('aria-pressed',b.dataset.pose===subject);
 $('gesture').setAttribute('aria-pressed',panning);
 panel.dataset.drag=panning?'pan':'turn';
}
function focus(name,force=false){
 arrival=null;
 label.hidden=true;
 if(!force&&subject===name&&name!=='wide'&&live){
   const subjectFrame=frame(name);
   if(subjectFrame.every((v,i)=>Math.abs(goal[i]-v)<1.5)){action();return}
 }
 subject=name;goal=frame(subject);panning=false;ui();changed();
}
function restrict(){
 arrival=null;
 goal[0]=clamp(goal[0],-42,482);goal[1]=clamp(goal[1],-201,83);
 goal[2]=clamp(goal[2],10,136);
 goal[3]=clamp(goal[3],-50,54);goal[4]=clamp(goal[4],9,78);
 goal[5]=clamp(goal[5],narrow()?118:175,Math.max(frame('wide')[5]*1.2,narrow()?652:976));
 changed();
}
function pan(dx,dy){
 const a=goal[3]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),k=goal[5]/innerWidth;
 goal[0]-=k*(c*dx+s*dy);
 goal[1]+=k*(c*dy-s*dx);
 restrict();
}
function zoom(n){goal[5]*=n;restrict()}
function orbit(dx,dy){
 goal[3]-=88*dx/Math.min(innerWidth,1000);
 goal[4]+=56*dy/Math.min(innerHeight,932);
 restrict();
}
function selectMode(){panning=!panning;ui()}
function action(){
 if(!live)return;
 if(subject==='flowers'){focus('iris');return}
 if(subject==='pen'||subject==='book')close('book');
 else close(subject==='radio'?'radio':'iris');
}
function getWorld(){
 if(!ready)ready=makeWorld(canvas,v=>status.querySelector('small').textContent=Math.round(v*100)+'%')
   .then(w=>(world=w)).catch(e=>{ready=null;throw e});
 return ready;
}
async function open(name='wide',intro=true){
 if(blocked())return;
 const key=++epoch;
 returned=document.activeElement;
 story.stop();viewer.silence?.();points.clear();grip=null;
 panel.hidden=false;active=true;live=false;
 const screen=lastTarget=gate(),fromFilm=intro&&!reduce(),fromRadio=name==='radio'&&!reduce();
 current=fromFilm?gatePose('arrive'):fromRadio?gatePose('radio',story.crop('radio')):frame(name);
 focus(name,true);
 document.body.classList.add('visiting');
 film.inert=true;
  if(name==='radio')$('listening').inert=true;
 status.firstElementChild.textContent='窗边的午后';status.querySelector('small').textContent='';
 panel.style.opacity='1';
 panel.classList.toggle('launch',fromFilm||fromRadio);
 panel.style.backgroundImage=fromFilm||fromRadio?'none':'url(/s/wide-'+screen+'.webp)';
 panel.style.backgroundSize='cover';panel.style.backgroundPosition='center';
 canvas.style.opacity=0;
 canvas.focus({preventScroll:true});
 const flight=new Promise(resolve=>{
   if(!fromFilm)return resolve();
   approach.onended=approach.onerror=resolve;
   approach.onplaying=()=>{if(key===epoch&&active&&!live)panel.classList.add('transit')};
   approach.src='/s/arrive-'+screen+'.mp4';
   approach.play().catch(resolve);
   setTimeout(resolve,3800);
 });
 const slow=setTimeout(()=>{if(key===epoch&&!live)panel.classList.remove('launch')},3800);
 try{
   const w=await getWorld();
   if(key!==epoch)return;
   w.resize();w.draw(current,secs);
   await flight;
   if(key!==epoch)return;
   canvas.style.opacity='';
   clearTimeout(slow);
   if(fromFilm||fromRadio){
     const now=performance.now();
     arrival={start:now+250,duration:narrow()?1440:810,pose:current.slice()};
   }
   live=true;last=performance.now();panel.classList.add('live');
   panel.classList.remove('transit','launch');changed();
 }catch(error){
   clearTimeout(slow);
   if(key!==epoch)return;
   console.warn('Unavailable room:',error);
   panel.classList.remove('transit','launch');approach.pause();
   status.firstElementChild.textContent='当前设备无法开启三维视角';
   status.querySelector('small').textContent='返回开场';
   setTimeout(()=>{if(key===epoch)close('home')},2200);
 }
}
function close(dest='home'){
 if(!active||freezing)return;
 const handoff=live&&dest!=='home'&&!reduce();
 ++epoch;freezing=true;active=false;live=false;arrival=null;
 cancelAnimationFrame(raf);raf=0;points.clear();grip=null;
 approach.pause();
 panel.classList.add('leaving');
 panel.classList.remove('live','transit','launch');label.hidden=true;
 document.body.classList.remove('visiting');
 film.inert=false;$('listening').inert=false;
 if(dest==='iris')story.play(176,false);
 else if(dest==='book')story.page(1);
 else if(dest==='radio')story.page('radio');
 else story.home();
 const start=performance.now();
 const origin=current.slice();
 let time=0,width=0,height=0,to;
 function reveal(now){
   if(handoff){
     if(width!==innerWidth||height!==innerHeight){
       width=innerWidth;height=innerHeight;world.resize();
       to=gatePose(dest,story.crop(dest));
       const travel=Math.hypot(...to.slice(0,3).map((x,i)=>x-origin[i]));
       time=clamp(420+1.2*travel+Math.abs(to[5]-origin[5])*.64+5*Math.abs(to[3]-origin[3]),475,1400);
     }
     const t=clamp((now-start)/time,0,1),u=t*t*t*(10+t*(6*t-15));
     const position=origin.map((x,i)=>x+u*(to[i]-x));
     world.draw(position,secs+(now-start)*.001);
     if(t<1||(!story.ready(dest)&&now-start<2350)){requestAnimationFrame(reveal);return}
   }
   const anim=panel.animate([{opacity:1},{opacity:0}],{duration:reduce()?0:handoff?350:465,easing:'ease-in-out',fill:'forwards'});
   anim.onfinish=()=>{
     freezing=false;panel.hidden=true;anim.cancel();panel.classList.remove('leaving');
     if(dest==='iris')story.resume();
     if(dest==='home'&&!enter.hidden)(returned&&returned!==document.body&&returned.isConnected?returned:enter).focus({preventScroll:true});
     if(dest==='book'&&!reduce())story.go(2);
     if(dest==='radio'){story.syncFrame();viewer.focusStation?.()}
   };
 }
 requestAnimationFrame(reveal);
}
function pair(){
 const [p,q]=[...points.values()];
 if(!q)return {...p,d:0};
 return {x:(p.x+q.x)/2,y:(p.y+q.y)/2,d:Math.max(2,Math.hypot(p.x-q.x,p.y-q.y))};
}
function hover(e){
 if(e.pointerType!=='mouse'||!live)return;
 const hit=world.pick(e.clientX,e.clientY);
 label.hidden=!hit;
 canvas.style.cursor=hit?'pointer':'';
 if(!hit)return;
 label.textContent=titles[hit];
 label.style.left=Math.min(innerWidth-label.offsetWidth-8,e.clientX+16)+'px';
 label.style.top=Math.max(8,e.clientY-45)+'px';
}
function bindControls(){
 enter.onclick=()=>open();
 $('toWindow').onclick=()=>close('home');
 $('gesture').onclick=selectMode;
 $('closer').onclick=()=>zoom(.78);$('wider').onclick=()=>zoom(1/.78);
 $('centreDesk').onclick=()=>focus('wide',true);
 $('visitAction').onclick=action;
 poses.forEach(b=>b.onclick=()=>focus(b.dataset.pose,true));
 film.addEventListener('pointerdown',e=>{
   if(enter.hidden||e.target.closest('button')||blocked()||e.button!==0)return;
   dragStart=[e.clientX,e.clientY,e.pointerId];
 });
 film.addEventListener('pointermove',e=>{
   if(!dragStart||dragStart[2]!==e.pointerId)return;
   const x=Math.abs(e.clientX-dragStart[0]),y=Math.abs(e.clientY-dragStart[1]);
   if(y>16||enter.hidden||!e.buttons)dragStart=null;
   else if(x>38&&x>y*2){dragStart=null;open()}
 });
 for(const evt of ['pointercancel','pointerup'])addEventListener(evt,()=>dragStart=null);
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointerdown',e=>{
   if(!live||points.size>=2)return;
   if(arrival){goal=current.slice();arrival=null}
   canvas.setPointerCapture(e.pointerId);label.hidden=true;points.set(e.pointerId,{x:e.clientX,y:e.clientY});
   const p=pair();
   grip={...p,last:p,down:true,moved:points.size>1||e.button!==0,pan:panning||e.button>0||e.shiftKey};
 });
 canvas.addEventListener('pointermove',e=>{
   if(!points.has(e.pointerId)||!grip){if(!grip)hover(e);return}
   points.set(e.pointerId,{x:e.clientX,y:e.clientY});
   const p=pair(),q=grip.last;
   if(Math.hypot(p.x-grip.x,p.y-grip.y)>4)grip.moved=true;
   if(!grip.moved)return;
   grip.last=p;
   if(p.d&&q.d)zoom(q.d/p.d);
   (grip.pan||p.d?pan:orbit)(p.x-q.x,p.y-q.y);
 });
 function release(e){
   if(!points.has(e.pointerId))return;
   points.delete(e.pointerId);
   if(points.size){grip.last=pair();grip.moved=true;return}
   if(grip&&!grip.moved&&e.type==='pointerup'){
     const hit=world.pick(e.clientX,e.clientY);if(hit)focus(hit);
   }
   grip=null;changed();
 }
 for(const evt of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(evt,release);
 canvas.addEventListener('pointerleave',()=>label.hidden=true);
 addEventListener('wheel',e=>{
   if(!blocked())return;
   e.preventDefault();e.stopImmediatePropagation();
   if(!live)return;
   const y=e.deltaY*(e.deltaMode===1?18:1);
   if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.5)pan(-(e.deltaX||y)*.64,0);
   else zoom(Math.exp(clamp(y*(e.ctrlKey?.009:.00105),-.4,.4)));
 },{passive:false,capture:true});
 addEventListener('keydown',e=>{
   if(!blocked())return;
   e.stopImmediatePropagation();
   if(e.key==='Tab'){
     const buttons=[...panel.querySelectorAll('button')];
     if(e.shiftKey&&(e.target===canvas||e.target===buttons[0])){buttons.at(-1).focus();e.preventDefault()}
     else if(!e.shiftKey&&e.target===buttons.at(-1)){buttons[0].focus();e.preventDefault()}
     return;
   }
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.key==='Escape'){e.preventDefault();close();return}
   if(!live||e.target.closest('button')&&['Enter',' '].includes(e.key))return;
   const keys={ArrowLeft:[53,0],ArrowRight:[-53,0],ArrowUp:[0,46],ArrowDown:[0,-46]};
   if(keys[e.key])(panning||e.shiftKey?pan:orbit)(...keys[e.key]);
   else if(e.key==='Home'||e.key==='0')focus('wide',true);
   else if(e.key==='+'||e.key==='=')zoom(.82);
   else if(e.key==='-')zoom(1/.82);
   else if(e.key==='Enter')action();
   else return;
   e.preventDefault();
 },true);
 addEventListener('resize',()=>{
   if(!active)return;
   const changedGate=lastTarget!==gate();lastTarget=gate();
   if(world)world.resize();
   if(changedGate){current=frame(subject);goal=current.slice();arrival=null}
   restrict();ui();changed();
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&live)changed()});
}
function start(){
 bindControls();lastTarget=gate();
 story.syncFrame();
 addEventListener('pageshow',()=>story.syncFrame());
 const q=new URLSearchParams(location.search),view=q.get('view');
 if(view)requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(view==='desk')open('wide',false);
   else if(view==='radio'||view==='letter'){story.page(view);story.syncFrame()}
   else if(view==='book')story.page(clamp(Number(q.get('page'))+1||1,1,story.count()-2));
   else if(view==='collage'||view==='draw'){
     const page=clamp(Math.round(Number(q.get('page'))||4),4,7);
     story.page(page+1);viewer.enlarge(page-4,view==='draw'?'draw':'turn');
   }
   else if(view==='iris')story.play();
 }));
}
