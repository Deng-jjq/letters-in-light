// The reader enters the interactive album through the physical aperture.
const opening=(()=>{
 const cue=WindowCues,film=$('#film'),body=document.body;
 const title=$('#windowTitle'),tools=$('#windowTools'),poster=$('#windowPoster');
 const canvas=$('#windowScene'),ambient=$('#windowAir');
 const c=canvas.getContext('2d',{alpha:true}),roll=$('#roll'),pause=$('#pauseFilm');
 const embedded=typeof windowReel!=='undefined'?windowReel:null;
 let mode='',density=1,active=false,generation=0,position=-1,airReady=false;
 let requested=0,painted=-1,direction=1,busy=0,paintJob=0;
 let travel=0,autoplay=false,wheelGoal=null,playhead=0;
 let failures=0,waitMillis=0,wasPaused=false,framing=false,through=false;
 let cache=new Map(),loading=new Set(),failed=new Set();
 let lastImage=null,tailImage=null,tailIndex=-1,bridging=false;
 let transport='',touchUntil=0,returnFocus=false,numberSize=1,markerSize=1,markerDrop=0;
 // The timeline changes between one, two and three columns on rotation.
 // Keep progress in the section being read, not a stale pixel distance from the dial.
 let reading=null;
 function remember(y){
   if(innerWidth!==W||innerHeight!==H)return;
   const start=$('#timeline').offsetTop;
   if(y<start-1){reading=null;return}
   const letter=$('#letter').offsetTop;
   const inLetter=y>=letter-1;
   const from=inLetter?letter:start, to=inLetter?document.documentElement.scrollHeight-H:letter;
   reading={inLetter,amount:clamp((y-from)/Math.max(1,to-from))};
 }
 function reflow(relative,ratio){
   const paper=book.reflow();
   if(paper!==null)return paper;
   if(reading){
     const from=reading.inLetter?$('#letter').offsetTop:$('#timeline').offsetTop;
     const to=reading.inLetter?document.documentElement.scrollHeight-H:$('#letter').offsetTop;
     return from+reading.amount*Math.max(0,to-from);
   }
   return relative<0?lead*ratio:lead+relative*segment;
 }
 const source=(name)=>embedded?embedded[name]:name+'?v=__WINDOW_REV__';
 const url=(f)=>source('film/'+mode+'/'+String(f).padStart(4,'0')+'.webp');
 const limit=()=>mode==='tall'?11:18;
 const width=()=>Math.round(W*density),height=()=>Math.round(H*density);
 const skip=$('#bypass');
 const filmBodyVars=(key,value)=>body.style.setProperty(key,value);
 function layout(){
   const gate=W<=H?'tall':'take';
   const place=cue.composition(W,H,gate==='tall');
   film.style.setProperty('--gate-x',100*place.x+'%');
   film.style.setProperty('--gate-y',100*place.y+'%');
   framing=true;
   // Keep the last decoded picture as a bridge while the other gate loads.
   if(gate!==mode){
     clearBuffers();mode=gate;tailImage=null;tailIndex=-1;
     ambient.pause();ambient.muted=true;
     if(!navigator.connection?.saveData)ambient.src=source('film/'+mode+'-air.mp4');
     airReady=false;
     film.style.setProperty('--air','0');
   }
   // Reuse the best available macro even after a fast scroll crossed the
   // handoff before the final frame had time to decode.
   if(tailImage&&position>=300){cache.set(tailIndex,tailImage);if(!lastImage)lastImage=tailImage}
   poster.hidden=position>8||!!lastImage;canvas.hidden=true;
   density=Math.min(devicePixelRatio||1,1.85,2304/Math.max(W,H));
   canvas.width=width();canvas.height=height();
   filmBodyVars('--index-zone',Math.max(13,19*scale)+'px');
   filmBodyVars('--index-depth',Math.max(9,scale*12.5)+'px');
   filmBodyVars('--index-level',(topY+60*scale)+'px');
   const sw=cue.fit(W,H,gate==='tall'?810:1536,gate==='tall'?1440:864,330,CX,topY,scale)[2];
   numberSize=clamp(sw*.0204/Math.max(11,19*scale),1,1.91);
   // Transform the live index about its tip. The two film gates have
   // different magnification and the enamel triangle has a .79 aspect.
   const markerWidth=Math.max(12,18*scale);
   markerSize=(gate==='tall'?.038022:.040632)*sw/markerWidth;
   markerDrop=60*scale+.55*markerWidth*2/3-(gate==='tall'?.03453:.03694)*sw;
   c.imageSmoothingQuality='high';painted=-1;
   if(lastImage&&position<340)drawFrame(lastImage,lastImage===tailImage?tailIndex:Math.min(cue.match,Math.round(position)),false);
 }
 function clearBuffers(){
   generation++;cancelAnimationFrame(paintJob);paintJob=0;
   loading=new Set();cache=new Map();failed=new Set();
   painted=-1;busy=0;failures=0;
 }
 function trim(){
   if(cache.size<=limit())return;
   const order=[...cache.keys()].sort((a,b)=>Math.abs(b-requested)-Math.abs(a-requested));
   while(cache.size>limit()&&order.length)cache.delete(order.shift());
 }
 // Decode near the current playhead instead of holding both entire takes in RAM.
 function want(i){
   if(i<0||i>cue.match||loading.has(i)||cache.has(i)||failed.has(i))return false;
   busy++;loading.add(i);
   const token=generation;
   const image=new Image();
   image.decoding='async';
   image.fetchPriority=i===requested?'high':'low';
   const done=ok=>{
     image.onload=null;image.onerror=null;
     if(generation!==token)return;
     loading.delete(i);busy--;
     if(ok&&image.naturalWidth){
       if(i>=314&&i>=tailIndex){tailImage=image;tailIndex=i}
       failures=0;cache.set(i,image);trim();
       if(i===requested||painted<0||Math.abs(i-requested)<Math.abs(painted-requested))schedule();
     }else{
       failed.add(i);failures++;
       if(failures>=5){skipFilm();return}
       if(i===requested)schedule();
     }
     pump();
   };
   image.onload=()=>{if(image.decode)image.decode().then(()=>done(true),()=>done(image.complete));else done(true)};
   image.onerror=()=>done(false);
   image.src=url(i);
   return true;
 }
 function pump(){
   if(!active||busy>=3||position<0||document.hidden)return;
   const stationary=position<.5&&!autoplay&&!failed.size;
   const n=stationary?(navigator.connection?.saveData?0:3):navigator.connection?.saveData?3:mode==='tall'?6:10;
   for(const d of [0,1,2,-1,3,4,-2,5,6,-3,7,8,9,10]){
     if(Math.abs(d)<=n)want(requested+d*direction);
     if(busy>=3)return;
   }
 }
 function schedule(){if(!paintJob&&active)paintJob=requestAnimationFrame(paint)}
 function paint(){
   paintJob=0;
   if(!active)return;
   if(position>=340){canvas.hidden=true;poster.hidden=true;return}
   let i=requested;
   if(!cache.has(i)){
     let nearest=-1,min=Infinity;
     for(const f of cache.keys()){
       const d=Math.abs(f-i);
       if(d<min){nearest=f;min=d}
     }
     // A stale journal frame must not acquire a circular mask while the
     // physical lens is still in transit. Hold the previous unmasked image.
     if(nearest<0||(position>305&&position<335&&min>22))return;
     i=nearest;
   }
   if(painted===i&&position<306&&!framing&&!canvas.hidden)return;
   const frame=cache.get(i);if(!frame)return;
   drawFrame(frame,i,true);
 }
 function drawFrame(frame,i,ready){
   const box=cue.fit(W,H,frame.naturalWidth,frame.naturalHeight,i,CX,topY,scale);
   c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
   if(position>305)c.clearRect(0,0,W,H);
   c.drawImage(frame,...box);
   if(position>306)cue.mask(c,position,CX,CY,R,scale);
   c.resetTransform();
   canvas.hidden=false;poster.hidden=true;
   if(!ready)return;
   if(bridging){
     const m=cue.settings(position);bridging=false;
     filmBodyVars('--index-opacity',m.pin);filmBodyVars('--edge-opacity',m.etch);
   }
   lastImage=frame;painted=i;framing=false;
   canvas.dataset.frame=String(i);
 }
 function ambientPlay(){
   if(!active||position>8||document.hidden||reduced.matches||navigator.connection?.saveData)return;
   if(ambient.paused)ambient.play().catch(()=>{});
 }
 ambient.onplaying=()=>{
   airReady=true;
   if(active)film.style.setProperty('--air',cue.settings(position).air);
 };
 ambient.onerror=()=>{airReady=false;film.style.setProperty('--air','0')};
 function transportUI(){
   const next=autoplay?'暂停':wasPaused?'继续':'播放';
   if(transport===next)return;
   transport=next;
   pause.querySelector('span').textContent=next;
   pause.querySelector('use').setAttribute('href',autoplay?'#pause':'#triangle');
   pause.setAttribute('aria-label',next==='继续'?'继续播放开场':next+'开场');
 }
 function stop(reset=false){
   cancelAnimationFrame(travel);travel=0;
   if(autoplay)wasPaused=!reset;
   if(reset)wasPaused=false;
   autoplay=false;wheelGoal=null;
   transportUI();
 }
 function toggle(v){
   active=v;body.classList.toggle('prologue',v);
   through=false;bridging=false;film.style.pointerEvents='';
   for(const el of [header,$('main'),$('footer')])el.inert=v;
   film.hidden=!v;
   if(v){
     stopPlay();menu(false);layout();transportUI();
   }else{
      stop(true);ambient.pause();lastImage=null;
      if(returnFocus&&scrollY<=lead+1)$('#fire').focus({preventScroll:true});
      returnFocus=false;
      for(const key of ['--approach','--land','--arrive','--index-zone','--index-depth','--index-level','--index-opacity','--edge-opacity','--index-scale','--marker','--marker-scale','--marker-height','--marker-drop'])body.style.removeProperty(key);
      clearBuffers();
   }
 }
 function setPosition(y,force=false){
   const f=lead?clamp(y/lead)*cue.length:cue.length;
   const visible=lead>0&&y<lead-.51;
   const changed=position!==f;
   position=f;
   if(visible!==active||film.hidden===visible)toggle(visible);
   else if(visible&&force)layout();
   if(!visible||(!changed&&!force&&!framing))return;
   // At the tail, the visible album buttons work even if a wheel notch stops
   // a few pixels short of the live origin. A deliberate click completes the fade.
   if(through!==(f>=350)){
     through=f>=350;
     for(const el of [header,$('main'),$('footer')])el.inert=!through;
     film.style.pointerEvents=through?'none':'';
   }
   const index=Math.min(cue.match,Math.round(f));
   if(requested!==index){direction=index>requested?1:-1;requested=index}
   const m=cue.settings(f);
   film.style.setProperty('--title',m.title);title.hidden=m.title<=0;
   film.style.setProperty('--roll',m.hint);roll.hidden=m.hint<=.01;
   tools.hidden=m.skip<=.01;film.style.setProperty('--skip',m.skip);
   if(f<=.01&&wasPaused)stop(true);
   if(f>=310&&film.contains(document.activeElement)&&document.activeElement.matches(':focus-visible'))returnFocus=true;
   if(f<=8)ambientPlay();
   else if(!ambient.paused){ambient.pause();ambient.currentTime=0;airReady=false}
   film.style.setProperty('--air',airReady?m.air:0);
   filmBodyVars('--land',m.prop);filmBodyVars('--arrive',m.ui);
   filmBodyVars('--approach',(-m.sweep*(small?.266:.209))+'rad');
   filmBodyVars('--index-opacity',m.pin);filmBodyVars('--edge-opacity',m.etch);
   if(f>=305||body.style.getPropertyValue('--marker')){
      filmBodyVars('--index-scale',cue.mix(1,numberSize,m.settle));
      filmBodyVars('--marker-scale',cue.mix(1,markerSize,m.settle));
      filmBodyVars('--marker-height',cue.mix(1,markerSize*1.185,m.settle));
      filmBodyVars('--marker-drop',(markerDrop*m.settle)+'px');
      filmBodyVars('--marker',m.marker);
   }
   if(f>=340){poster.hidden=true;canvas.hidden=true}
   else if(cache.has(index)||f>305||framing)paint();
   // A cold return after using Skip has no previous frame. Keep the
   // registered mechanical scale visible until its glass counterpart loads.
   bridging=f<335&&canvas.hidden&&poster.hidden;
   if(bridging){filmBodyVars('--index-opacity',1);filmBodyVars('--edge-opacity',1)}
   pump();
 }
 function skipFilm(){
   touchUntil=0;
   cancelMotion();stop(true);scrollTo(0,lead);track();until=performance.now()+250;
   $('#fire').focus({preventScroll:true});
 }
 function play(){
    if(!active||!lead)return;
    if(autoplay){stop();return}
    cancelMotion();stop(true);autoplay=true;direction=1;transportUI();pump();
    if(document.activeElement===roll)pause.focus({preventScroll:true});
    let time=performance.now();playhead=Math.max(0,position);waitMillis=0;
    function advance(now){
      if(!autoplay||!active)return;
      // A busy browser can miss a refresh. Advance at most one film frame
      // in a callback, including the first refresh after an image finishes.
      const dt=Math.max(0,Math.min(1000/cue.fps,now-time));time=now;
      const next=Math.min(cue.length,playhead+dt*cue.fps/1000);
      const step=Math.round(next),target=Math.min(cue.match,step);
      // A slow decode can hold the transport briefly without dropping a whole scene.
      if(!cache.has(target)&&!failed.has(target)&&waitMillis<200){
        waitMillis+=dt;if(busy<3)want(target);travel=requestAnimationFrame(advance);return;
      }
      waitMillis=0;playhead=next;
      // Keep rounded CSS pixels in the same frame interval that just
      // decoded. Paint now, since native scroll events may be coalesced.
      const unit=lead/cue.length;
      const y=clamp(Math.round(unit*next),Math.ceil(unit*(step-.5)),Math.ceil(unit*(step+.5))-1);
      scrollTo(0,y);
      if(y>=lead){stop(true);track();until=performance.now()+230;return}
      setPosition(scrollY);
      if(autoplay)travel=requestAnimationFrame(advance);
    }
    travel=requestAnimationFrame(advance);
 }
 function wheel(e){
   touchUntil=0;
   if(!lead||!e.deltaY||e.ctrlKey||shot.open||dialog.open||scrollY>lead+.51)return false;
   if(scrollY>=lead-.51&&e.deltaY>=0)return false;
   e.preventDefault();
   if(scrollY>=lead-.51&&performance.now()<until)return true;
   const delta=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?H:1);
   if(wheelGoal!==null){
     // A change in direction cancels queued travel immediately.
     const origin=(wheelGoal-scrollY)*delta<0?scrollY:wheelGoal;
     wheelGoal=clamp(origin+delta,0,lead);return true;
   }
   cancelMotion();stop(true);
   wheelGoal=clamp(scrollY+delta,0,lead);
   let prev=performance.now(),value=scrollY,awaiting=0;
   function glide(now){
     if(wheelGoal===null)return;
     const dt=Math.max(1,Math.min(now-prev,60));prev=now;
     const unit=lead/cue.length;
     let step=(wheelGoal-value)*(1-Math.exp(-dt/74));
     // A large wheel notch should not jump from the frontal glass to the
     // album. Keep the collar legible, even if the next frame is cold.
     if(Math.max(value,value+step)>unit*226&&Math.min(value,value+step)<unit*342){
       const max=Math.min(2.3,.099*dt)*unit;
       const lag=Math.abs(Math.min(value/unit,cue.match)-painted);
       if(value>=unit*227&&value<=unit*333&&lag>3&&awaiting<72){
         awaiting+=dt;
         travel=requestAnimationFrame(glide);return;
       }
       awaiting=0;step=clamp(step,-max,max);
     }
     value+=step;
     const end=Math.abs(wheelGoal-value)<.58;
     if(end)value=wheelGoal;
     scrollTo(0,value);
     if(!end)travel=requestAnimationFrame(glide);
     else{
       if(value===lead)until=now+250;
       wheelGoal=null;travel=0;
     }
   }
   travel=requestAnimationFrame(glide);return true;
 }
 function keydown(e){
   touchUntil=0;
   if(!active||through)return false;
   if(e.key==='Escape'){e.preventDefault();skipFilm()}
   else if((e.code==='Space'||e.key==='Enter')&&!e.target.closest('button,a')){
     e.preventDefault();if(!e.repeat)play();
   }else if(['ArrowUp','ArrowDown','PageDown','PageUp','Home','End'].includes(e.key)){stop(true);cancelMotion()}
   return true;
 }
 document.addEventListener('pointerdown',()=>{
   touchUntil=0;returnFocus=false;
   if(!through)return;
   stop(true);cancelMotion();scrollTo(0,lead);track();
 },true);
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){ambient.pause();stop()}
   else if(active){ambientPlay();pump()}
 });
 // iOS fling inertia can otherwise cross several album detents in the
 // same gesture that entered the lens. Release it on the next interaction.
 document.addEventListener('touchstart',()=>{touchUntil=0},{passive:true,capture:true});
 film.addEventListener('touchstart',e=>{if(!e.target.closest('button'))stop()},{passive:true});
 film.addEventListener('touchmove',e=>{
   if(e.touches.length!==1)return;
   if(autoplay)stop(true);
   touchUntil=performance.now()+1050;
 },{passive:true});
 function arrival(y){
    if(lead&&y>lead&&performance.now()<touchUntil&&!shot.open&&!dialog.open){
      scrollTo(0,lead);return lead;
    }
    return y;
 }
 film.addEventListener('pointerdown',e=>{
   if(autoplay&&!e.target.closest('button')&&e.pointerType==='mouse')stop();
 });
 roll.onclick=play;skip.onclick=skipFilm;pause.onclick=play;
 return {setPosition,stop,wheel,keydown,arrival,remember,reflow};
})();
reduced.addEventListener('change',()=>{cancelMotion();opening.stop(true);resize()});
