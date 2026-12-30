// The two section IDs remain real scroll destinations. Between them, one
// continuous playhead follows the loose print, each page, then the window.
const book=(()=>{
 const {mix,ramp}=WindowCues;
 const body=document.body,desk=$('#desk'),paper=$('#paperScene'),targets=$('#photoTargets');
 const timeline=$('#timeline'),letter=$('#letter'),album=$('#album');
 const controls=$('.leaf-tools'),tools=$('.desk-tools'),epilogue=$('#afterword');
 const centre=$('#pageCentre'),next=$('#nextLeaf'),prev=$('#prevLeaf');
 const status=$('#leafStatus'),toLetter=$('#toLetter');
 const rail=$('.folio-rail'),closeDiary=$('#closeDiary'),count=$('#spreadCount');
 const steps=[-46,68,124,168,212,290,392];
 const lastStep=steps.length-1,letterStep=lastStep-1,cover=steps[1];
 let grip=null,lockClickUntil=0,waitForWheel=false,deferredTargets=null;
 const names=['帽檐之下','手账封面','第一页，帽檐之下，江边的风','第二页，发间彩虹，一抹深蓝','第三页，花间回眸，窗边的光','写给你','回到窗边'];
 const reel=makeReturnReel(paper,PaperMarks,rendered,unavailable);
 let enabled=false,active=false,failed=false,marks=[],last=-46,leaf=-1,hot=-1;
 let savedFrame=null,resumeFrame=0;
 let fromPrint=false,auto=null,soft=0,panStart=0,panX=0,panY=0,panNow=0,panTime=0,snap=0,touch=false;
 let parked=0,stopTo=null,previousWheel=0,sign=0,releaseUntil=0,placeFocus=false,forcedFocus=false;
 const sheetButton=document.createElement('button');
 sheetButton.className='bookshelf';sheetButton.innerHTML='回到书桌'+icon('right');
 $('.filmbar').append(sheetButton);
 const fromShot=document.createElement('button');
 fromShot.className='pill primary';fromShot.id='pressBook';
 fromShot.textContent='收进手账';fromShot.hidden=true;
 $('#shot .row').append(fromShot);
 const mail=createSheet(letter,'letterPage','写给你'),index=createSheet(timeline,'albumIndex','相片一览');
 function createSheet(host,id,name){
    const panel=document.createElement('dialog');
    panel.id=id;panel.className='book-sheet';panel.setAttribute('aria-label',name);
    const content=document.createElement('div');
    content.className='sheet-content';
    const close=document.createElement('button');
    close.className='round close-sheet';
    close.setAttribute('aria-label','关闭'+name);close.innerHTML=icon('x');
    close.onclick=()=>panel.close();
    panel.addEventListener('click',e=>{
      if(e.target!==panel)return;
      const r=panel.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
    });
    panel.append(close,content);
    return {host,panel,content};
 }
 function moveSheets(on){
   for(const {host,panel,content} of [mail,index]){
     if(on){
       for(const item of [...host.children]){
          item.classList.add('show');content.append(item);
       }
       host.append(panel);
     }else{
       if(panel.open)panel.close();
       host.append(...content.children);panel.remove();
     }
   }
   $('nav a[href="#timeline"]').textContent=on?'回忆手账':'回忆时间轴';
   $('#timeline h2').textContent=on?'相片一览':'回忆时间轴';
   $('#timeline .tag').textContent=on?'Letters in light':'Memory timeline';
 }
 function openSheet(sheet){
   if(!enabled)return;
   stopMotion();sheet.panel.showModal();sheet.panel.scrollTop=0;
 }
 function placeButton(){
   const low=small&&H<=790;
   const parent=low?$('.actions'):$('.filmbar');
   if(sheetButton.parentElement!==parent)parent.append(sheetButton);
   sheetButton.firstChild.nodeValue=low?'收进手账':'回到书桌';
 }
 function updateCamera(i){
    stage.classList.toggle('last-page',i===N-1&&enabled);
    sheetButton.hidden=i!==N-1||!enabled;
    fromShot.hidden=i!==N-1||!enabled;
 }
 function layout(){
    const resume=grip?.engaged?near():auto;
    if(grip){dropGrip();touch=false}
    savedFrame=active?last:null;
    stopMotion(false);
    const on=!reduced.matches&&!failed;
    if(enabled!==on){
      moveSheets(on);enabled=on;
      body.classList.toggle('with-book',on);
    }
    placeButton();updateCamera(current);hot=-1;
    if(!enabled){
       timeline.style.height=letter.style.height='';
       leave();reel.clear();return;
    }
    const first=Math.round(end+H*3),spread=first+Math.round(H*1.25),read=spread+Math.round(3.58*H);
    const final=read+Math.round(H*2.12);
    marks=[end,first,spread,spread+H,spread+2*H,read,final];
    album.style.height=first+'px';timeline.style.height=(read-first)+'px';letter.style.height=(final-read+H)+'px';
    reel.layout();
    if(active&&resume!==null){
       resumeFrame=requestAnimationFrame(()=>{if(active&&auto===null&&!touch)travel(resume)});
    }
 }
 function reflow(){
    if(savedFrame===null)return null;
    const f=savedFrame;savedFrame=null;
    if(!enabled)return (f>=254?letter:timeline).offsetTop;
    return distance(f);
 }
 function unavailable(){
    if(failed)return;
    failed=true;
    requestAnimationFrame(()=>{
      const chapter=last>=254?letter:timeline,restore=active;
      stopMotion();resize();
      if(restore){scrollTo(0,chapter.offsetTop);track()}
    });
 }
 function interp(input,out,x){
   for(let i=1;i<input.length;i++)
     if(x<=input[i])return mix(out[i-1],out[i],clamp((x-input[i-1])/(input[i]-input[i-1])));
   return out[out.length-1];
 }
 const at=y=>interp(marks,steps,y);
 const distance=f=>interp(steps,marks,f);
 const cursor=()=>auto===null?scrollY:distance(last);
 function near(y=cursor()){
   return marks.reduce((best,v,i)=>Math.abs(v-y)<Math.abs(marks[best]-y)?i:best,0);
 }
 function neighbour(d,y=cursor()){
   const i=marks.findIndex(v=>v>y+1);
   if(d>0)return i<0?lastStep:i;
   for(let j=marks.length-1;j>=0;j--)if(marks[j]<y-1)return j;
   return 0;
 }
 function leave(){
    if(!active)return;
    const restore=desk.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
    dropGrip();
    active=false;fromPrint=false;touch=false;stopTo=null;last=-46;leaf=-1;hot=-1;
    deferredTargets=null;targets.replaceChildren();
    desk.hidden=true;body.classList.remove('returning');
    stage.inert=false;header.inert=scrollY<lead-.51;
    body.style.removeProperty('--room-ui');stage.style.removeProperty('filter');reel.hide();
    if(restore&&scrollY>=lead-1)$('#fire').focus({preventScroll:true});
 }
 function setPosition(y,internal=false){
   if(!enabled)return;
   if(!internal&&auto!==null){
      if(Math.abs(y-parked)<1)return;
      stopMotion(false);
   }
   if(y<=end+1){
     leave();
     if(y>end-segment*.92)reel.prepare();
     return;
   }
   if(!active){
     stopPlay();menu(false);
     placeFocus=forcedFocus||document.activeElement.matches('button:focus-visible,a:focus-visible');
     forcedFocus=false;
     // Anchor the front cut-out before querying the physical outlet.
     cancelAnimationFrame(frame);frame=0;pos=target=N-1;draw(true);
     active=true;leaf=-1;hot=-1;
     stage.inert=header.inert=true;
     desk.hidden=false;
     tools.inert=rail.inert=controls.inert=epilogue.inert=true;
     body.classList.add('returning');
   }
   last=at(y);
   body.style.setProperty('--room-ui',1-ramp(-46,-20,last));
   reel.show(Math.round(last*100)/100);
   if(!touch&&!grip?.engaged&&!scrollFrame&&!shot.open&&!dialog.open&&performance.now()>=panTime&&Math.abs(marks[near(y)]-y)>1){
      clearTimeout(snap);
      if(soft>0)snap=setTimeout(settle,225);
   }
 }
 function hotspots(f,bounds,bookmarks){
   const k=steps.slice(1,-1).find(t=>Math.abs(t-f)<.7)??-1;
   // A native touch sequence belongs to its original DOM node. Keep
   // that node attached until touchend even if its paper is in mid-air.
   if(k<0){hot=-1;deferredTargets=null;
      targets.inert=!touch&&!grip?.engaged;
      if(!targets.inert)targets.classList.add('quiet');return
   }
   if(k===hot)return;
   if(touch){deferredTargets=[f,bounds,bookmarks];return}
   deferredTargets=null;hot=k;targets.inert=false;targets.classList.remove('quiet');targets.replaceChildren();
   const [left,top,w,h]=bounds;
   const hit=bookmarks.hits[k];
   const make=(xy,label,handler,kind='photo')=>{
     const px=xy.map(v=>v[0]*w+left),py=xy.map(v=>v[1]*h+top);
     const x=Math.min(...px),y=Math.min(...py),width=Math.max(...px)-x,height=Math.max(...py)-y;
     const visibleWidth=Math.min(W,x+width)-Math.max(0,x);
     if(visibleWidth<Math.min(26,width*.7)||visibleWidth<.53*width||y+height<6||y>H-6)return;
     const el=document.createElement('button');el.dataset.hit=kind;
     el.setAttribute('aria-label',label);el.title=label;el.type='button';
     Object.assign(el.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
     const corners=px.map((v,i)=>(v-x)+'px '+(py[i]-y)+'px');
     el.style.setProperty('--print-shape','polygon('+corners.join(',')+')');
     el.onclick=handler;targets.append(el);
     return el;
   };
   if(k===cover){
      make(hit.cover,'翻开手账',()=>travel(2),'cover');return;
   }
   const point=(p,dx,dy)=>[[-dx,-dy],[dx,-dy],[dx,dy],[-dx,dy]].map(([x,y])=>[p[0]+x/w,p[1]+y/h]);
   if(k===steps[letterStep]){
      make(hit.right,'展开信纸',()=>openSheet(mail),'letter');
      make(hit.left,'阅读左页的信',()=>openSheet(mail),'seal');
   }else{
      const i=steps.indexOf(k);
      // Blank parts of the paper also work as handles.
      make(hit.left,i===4?'翻到信件':'向后翻一页',()=>travel(i+1),'forward');
      make(hit.right,i===2?'合上封面':'向前翻一页',()=>travel(i-1),'back');
      for(const [number,pts] of Object.entries(bookmarks[k]).reverse()){
         const n=Number(number)-1;
         make(pts,'阅读《'+memories[n][0]+'》',()=>read(n));
      }
   }
   // Follow the physical silk flags as each one moves across the binding.
   hit.tabs.forEach((pos,j)=>{
      const spacing=Math.min(...hit.tabs.filter(p=>p!==pos).map(p=>Math.abs(p[0]-pos[0])*w));
      const r=Math.min(spacing*.485,clamp(w*.022,24,48)),d=clamp(h*.019,20,32);
      const flag=make(point(pos,r,d),'书签 · '+names[j+2],()=>travel(j+2),'tab');
      if(flag){
        flag.dataset.tab=j;
        if(steps[j+2]===k)flag.setAttribute('aria-current','page');
      }
   });
 }
 function rendered(f,bounds,bookmarks){
   const sky=ramp(358,388,f),reveal=ramp(49,67,f),turnAway=ramp(293,327,f);
   const blur=(fromPrint?6:0)+ramp(-12,19,f)*(small?6:11);
   if(f>=31||f< -4)fromPrint=false;
   stage.style.filter=f>=31||blur<.02?'':'blur('+blur.toFixed(1)+'px)';
   desk.style.setProperty('--desk-tools',reveal*(1-turnAway));
   desk.style.setProperty('--page-controls',reveal*(1-turnAway));
   desk.style.setProperty('--epilogue',sky);
   tools.inert=controls.inert=rail.inert=reveal<.92||turnAway>.55;epilogue.inert=sky<.65;
   hotspots(f,bounds,bookmarks);
   const id=f<38?0:f<96?1:f<146?2:f<190?3:f<234?4:f<366?5:6;
   if(id!==leaf){
      leaf=id;desk.dataset.page=id;
      const closed=id<=1,reading=id===letterStep;
      toLetter.hidden=reading;closeDiary.hidden=closed;
      count.textContent=closed?'Vol. 01':(['I','II','III','IV'][id-2]||'IV')+'   /   IV';
      centre.disabled=!reading&&!closed;
      centre.firstChild.textContent=closed?'向右拖动封面':reading?'展开信纸':'向右翻页，轻点照片读故事';
      prev.querySelector('span').textContent=closed?'收回照片':id===2?'合上':'上一页';
      prev.setAttribute('aria-label',closed?'回到第六台相机':id===2?'合上手账':'返回上一页');
      next.querySelector('span').textContent=closed?'翻开手账':reading?'看向窗边':id===4?'读信':'翻页';
      status.textContent=names[id];
   }
   if(placeFocus&&reveal>.94&&turnAway<.03){
     placeFocus=false;
     next.focus({preventScroll:true});
   }
   if(sky>.97&&desk.contains(document.activeElement)&&!epilogue.contains(document.activeElement)){
      $('#replay').focus({preventScroll:true});
   }
 }
 function stopMotion(sync=true){
   cancelAnimationFrame(resumeFrame);resumeFrame=0;
   if(sync&&auto!==null&&active&&marks.length)scrollTo(0,Math.round(distance(last)));
   cancelMotion();clearTimeout(snap);releaseUntil=0;stopTo=null;soft=0;auto=null;
 }
 function travel(i,forceStart,coast=0){
    if(!enabled||!marks.length||!Number.isInteger(i)||i<0||i>lastStep)return;
    dropGrip();stopMotion();stopPlay();menu(false);
    const from=forceStart??at(scrollY),to=steps[i];
    if(Math.abs(from-to)<.08){scrollTo(0,marks[i]);track();return}
    const length=Math.abs(to-from);
    const duration=coast||clamp(length*1000/31,325,4400);
    let time=0,prev=performance.now(),gap=0;
    auto=i;parked=scrollY;
    sign=Math.sign(to-from);
    if(forceStart!==undefined)setPosition(distance(from),true);
    function tick(now){
       const dt=clamp(now-prev,0,1000/31);prev=now;
       // Do not run a turn ahead of the decoder on a slow connection.
       const current=active?last:from;
       if(!document.hidden&&(!active||reel.has(current)||gap>275||Math.abs(current-reel.current())<1.35)){
          time+=dt;gap=0;
       }else gap+=dt;
       const t=clamp(time/duration);
       const smooth=coast?1-(1-t)**2:t*.70+.30*(t*t*(3-2*t));
       const y=t>=1?marks[i]:distance(mix(from,to,smooth));
       // Park native scroll during button/wheel playback. Moving both the
       // browser and the film every frame can expose an unpainted seam.
       if(t<1){
          setPosition(y,true);scrollFrame=requestAnimationFrame(tick);
       }else{
          auto=null;scrollFrame=0;releaseUntil=now+150;waitForWheel=true;
          scrollTo(0,marks[i]);track();
       }
    }
    scrollFrame=requestAnimationFrame(tick);
 }
 function jump(i){
    stopMotion();stopPlay();menu(false);
    if(!enabled||!i)return;
    if(i===1&&Math.abs(scrollY-end)<2){travel(i);return}
    if(active){travel(i);return}
    // A deliberate navigation shortcut bypasses intervening pages. Normal
    // scrolling always follows the complete take in either direction.
    reel.prepare(steps[i]);
    const move=()=>{scrollTo(0,marks[i]);track()};
    if(document.startViewTransition)document.startViewTransition(move);else move();
 }
 function back(first=false){
    stopMotion();stopPlay();
    const move=()=>{step(first?0:N-1);track()};
    if(!first&&active&&near()===1){travel(0);return}
    if(document.startViewTransition)document.startViewTransition(move);else move();
 }
 function settle(){
    clearTimeout(snap);
    if(!enabled||touch||grip?.engaged||scrollFrame||!soft||scrollY<end-1)return;
    const a=near(panStart),b=near(),d=scrollY-panStart;
    const next=b===a&&Math.abs(d)>Math.min(86,H*.13)?clamp(a+Math.sign(d),0,lastStep):b;
    soft=0;travel(next);
 }
 function wheel(e){
   stopTo=null;
   if(!enabled||e.ctrlKey||dialog.open||shot.open||!e.deltaY)return false;
   if(index.panel.open||mail.panel.open)return true;
   if(cursor()<end-1||(cursor()<=end+1&&e.deltaY<0))return false;
   e.preventDefault();
   const d=Math.sign(e.deltaY),now=performance.now();
   const fresh=now-previousWheel>185||d!==sign;
   previousWheel=now;
   if(grip?.engaged||!active&&now<until)return true;
   if(now<releaseUntil&&d===sign||waitForWheel&&!fresh)return true;
   if(auto!==null&&scrollFrame&&d===sign)return true;
   waitForWheel=false;
   if(fresh||!soft){
     stopMotion();panStart=scrollY;soft=1;
   }
   sign=d;
   const coarse=e.deltaMode!==0||Math.abs(e.deltaY)>=48&&Number.isInteger(e.deltaY);
   const j=neighbour(d);
   if(coarse){travel(j);return true}
   // Small deltas from a trackpad scrub continuously and settle on release.
   const bound=marks[neighbour(d,panStart)];
   const dest=scrollY+e.deltaY*1.29;
   scrollTo(0,d>0?Math.min(bound,dest):Math.max(bound,dest));track();
   clearTimeout(snap);snap=setTimeout(settle,225);return true;
 }
 function keydown(e){
   stopTo=null;
   if(!enabled||dialog.open)return false;
   if(index.panel.open||mail.panel.open)return true;
   if(scrollY<end-1)return false;
   if(grip?.engaged)return true;
   if(!active&&e.key!=='ArrowDown'&&e.key!=='PageDown')return false;
   const forward=['ArrowDown','ArrowRight','PageDown'].includes(e.key)
      ||e.code==='Space'&&!e.shiftKey&&!e.target.closest('button,a');
   const backward=['ArrowUp','ArrowLeft','PageUp'].includes(e.key)
      ||e.code==='Space'&&e.shiftKey&&!e.target.closest('button,a');
   if(forward||backward){
     e.preventDefault();
     if(!e.repeat){
        const d=forward?1:-1;
        if(auto!==null&&sign===d)return true;
        forcedFocus=!active;travel(neighbour(d));
     }
     return true;
   }
   if(e.key==='Escape'&&active){e.preventDefault();back();return true}
   if(e.key==='Home'||e.key==='End')stopMotion();
   return active;
 }
 // Grip a point on the cloth or the page. Its projected path is sampled
 // in Blender. A fling completes the turn, a hesitant pull settles back.
 function dropGrip(){
    const id=grip?.id;
    grip=null;desk.classList.remove('turning-page');
    if(id!=null&&desk.hasPointerCapture(id))desk.releasePointerCapture(id);
 }
 desk.addEventListener('pointerdown',e=>{
    if(!enabled||!active||grip||!e.isPrimary||e.button||hot<0||auto!==null)return;
    if(e.target.closest('.leaf-tools,.desk-tools,.folio-rail,#afterword,[data-hit=tab]'))return;
    const atRest=steps.indexOf(hot);
    if(atRest<1||atRest>letterStep)return;
    grip={id:e.pointerId,x:e.clientX,y:e.clientY,rest:atRest,frame:hot,engaged:false,
          prev:e.clientX,t:performance.now(),speed:0,down:performance.now()};
    lockClickUntil=0;
 });
 desk.addEventListener('pointermove',e=>{
    const g=grip;
    if(!g||g.id!==e.pointerId)return;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.engaged){
       if(Math.abs(dx)<6)return;
       if(Math.abs(dx)<Math.abs(dy)*1.14){dropGrip();return}
       const reverse=dx<0;
       const segment=g.rest-1-(reverse?1:0);
       if(segment<0||segment>=4){dropGrip();return}
       const [x,y,w,h]=reel.box(g.frame);
       const arc=PaperMarks[paper.dataset.gate].turns[segment];
       g.curve=paperGrip(arc,reverse,(g.x-x)/w,(g.y-y)/h,w);
       g.i=segment+1;g.reverse=reverse;
       g.engaged=true;stopMotion();touch=false;
       desk.setPointerCapture(e.pointerId);desk.classList.add('turning-page');
    }
    const now=performance.now(),since=now-g.t;
    if(since>0){
       const inst=clamp((e.clientX-g.prev)/Math.max(6,since),-3,3);
       g.speed=mix(g.speed,inst,Math.min(1,since/32));
    }
    g.t=now;g.prev=e.clientX;
    const beforeLetter=g.i===4;
    let pull=dx;
    if(beforeLetter&&g.reverse){
       // First back away from the writing, then take the corner.
       const run=g.curve.reach*.19;
       pull=Math.min(0,dx+run);
       g.frame=dx>-run?mix(290,256,ramp(0,run,-dx)):mix(212,256,g.curve.at(pull));
    }else g.frame=mix(steps[g.i],beforeLetter?256:steps[g.i+1],g.curve.at(pull));
    g.pulled=Math.max(0,dx*(g.reverse?-1:1));
    scrollTo(0,distance(g.frame));track();
 });
 function finishGrip(e,cancel=false){
    const g=grip;
    if(!g||g.id!==e.pointerId)return;
    dropGrip();
    if(!g.engaged)return;
    lockClickUntil=performance.now()+370;
    touch=false;stopTo=null;soft=0;
    const velocity=performance.now()-g.t<105?(g.reverse?-1:1)*g.speed:0;
    const advance=!cancel&&g.pulled>12&&(g.pulled+velocity*118)>g.curve.reach*.37;
    const i=advance?g.rest+(g.reverse?-1:1):g.rest;
    const ms=clamp(Math.abs(steps[i]-g.frame)*19/(1+.29*Math.max(0,velocity)),175,1040);
    travel(i,g.frame,ms);
 }
 desk.addEventListener('pointerup',e=>finishGrip(e));
 desk.addEventListener('pointercancel',e=>finishGrip(e,true));
 // On touch the implicit capture first belongs to the photo button.
 // Ignore its bubbling loss when the desk takes ownership of the drag.
 desk.addEventListener('lostpointercapture',e=>{
    if(e.target===desk&&!desk.hasPointerCapture(e.pointerId))finishGrip(e,true);
 });
 desk.addEventListener('click',e=>{
    if(e.detail&&performance.now()<lockClickUntil&&(e.target===desk||targets.contains(e.target))){
       e.preventDefault();e.stopImmediatePropagation();
    }
 },true);
 document.addEventListener('touchstart',e=>{
    touch=false;stopTo=null;
    if(!enabled||dialog.open||shot.open||index.panel.open||mail.panel.open||e.touches.length!==1)return;
    if(e.target.closest('.leaf-tools,.desk-tools,.folio-rail,#afterword'))return;
    if(scrollY<end-1){
       // A fast flick through the carousel must still land on frame VI.
       if(scrollY>=lead-1){panNow=1;stopTo=end}
       return;
    }
    touch=true;
    panX=e.touches[0].clientX;panY=e.touches[0].clientY;panStart=scrollY;panNow=0;
 },{passive:true});
 document.addEventListener('touchmove',e=>{
    if(!touch||grip?.engaged||e.touches.length!==1)return;
    const d=panY-e.touches[0].clientY;
    if(Math.abs(d)>5&&Math.abs(d)>Math.abs(e.touches[0].clientX-panX)*.88){
       if(auto!==null){stopMotion();panStart=scrollY}
       panNow=d;soft=1;stopTo=marks[neighbour(Math.sign(d),panStart)];
    }
 },{passive:true});
 function releaseTouch(e){
    if(!touch)return;
    touch=false;
    if(deferredTargets)hotspots(...deferredTargets);
    if(soft&&!grip?.engaged){
       panTime=performance.now()+45;
       clearTimeout(snap);snap=setTimeout(settle,260);
    }
 }
 document.addEventListener('touchend',releaseTouch,{passive:true});
 document.addEventListener('touchcancel',()=>{touch=false;stopTo=null;soft=0;if(deferredTargets)hotspots(...deferredTargets)},{passive:true});
 function arrival(y){
   if(enabled&&stopTo!==null&&((panNow>0&&y>stopTo)||(panNow<0&&y<stopTo))){
      scrollTo(0,stopTo);return stopTo;
   }
   return y;
 }
 sheetButton.onclick=()=>travel(1);
 fromShot.onclick=()=>{
   // It has already come out of the camera. Continue with that same print.
   finishPrint();
   fromPrint=true;reel.takePrint(printButton,printImage);
   shot.close();travel(1,-3);
 };
 $('#showIndex').onclick=()=>openSheet(index);
 $('#backDial').onclick=()=>back(true);
 $('#firstFrame').onclick=()=>back(true);
 $('#replay').onclick=()=>{
    stopMotion();stopPlay();
    const move=()=>{scrollTo(0,0);track();$('#roll').focus({preventScroll:true})};
    if(document.startViewTransition)document.startViewTransition(move);else move();
 };
 toLetter.onclick=()=>travel(letterStep);
 closeDiary.onclick=()=>travel(1);
 centre.onclick=()=>{if(leaf<=1)travel(2);else if(leaf===letterStep)openSheet(mail)};
 next.onclick=()=>travel(neighbour(1));
 prev.onclick=()=>travel(neighbour(-1));
 function navigate(hash){
    if(!enabled)return false;
    for(const s of [index,mail])if(s.panel.open)s.panel.close();
    if(hash==='#album'){
       if(active)back(true);else step(0);
    }else if(hash==='#letter'&&!active){
      // The menu can open the text directly without turning the diary
      // behind it. The physical cover stays shut until the desk chapter.
      openSheet(mail);
   }else jump(hash==='#timeline'?1:letterStep);
    return true;
 }
 return {layout,reflow,setPosition,arrival,wheel,keydown,navigate,updateCamera,
         cursor,at,distance,stops:()=>steps.slice()};
})();
