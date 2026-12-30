const dialStop=createDialStop(N);
const returnWindow=$('#backToWindow');
function onDial(){
 return scrollY>=lead-.51&&scrollY<=end+1&&!stage.inert&&!document.body.matches('.visiting,.returning,.finale')&&!document.querySelector('dialog[open]');
}
function returnToWindow(){
 if(!lead)return;
 clearDialCue();
 cancelMotion();stopPlay();opening.stop(true);
 dialStop.reset(performance.now(),500);
 scrollTo(0,0);track();$('#roll').focus({preventScroll:true});
}
returnWindow.onclick=returnToWindow;
const noteBox=$('#note');
function notifyAlbum(text,hint=false){
 clearTimeout(noticeTimer);
 noteBox.classList.toggle('dial-cue',hint);
 noteBox.textContent=text;
 noteBox.classList.add('show');
 noticeTimer=setTimeout(()=>noteBox.classList.remove('show'),hint?2200:1500);
}
function clearDialCue(){
 if(noteBox.classList.contains('dial-cue')){
   clearTimeout(noticeTimer);
   // Leave the message in place through the fade. The next notice
   // replaces its content and presentation together.
   noteBox.classList.remove('show');
 }
}
function updateStops(i){
 clearDialCue();
 const first=!!lead&&i===0;
 returnWindow.hidden=!first;
 $('#windowLink').hidden=!lead;
 stage.classList.toggle('first-stop',first);
}
function markExposure(i){
 clearDialCue();
 dialStop.capture(i);
 const {dot}=items[i];
 dot.classList.add('exposed');
 dot.setAttribute('aria-description','这张相片已显影');
 dot.title=cameras[i].name+' · 已显影';
}
function resetExposures(){
 dialStop.restart();
 for(const {dot} of items){
   if(!dot.classList.contains('exposed'))continue;
   dot.classList.remove('exposed');dot.removeAttribute('aria-description');dot.removeAttribute('title');
 }
}
function edgeCue(back){
 // If this frame is unexposed, draw attention to its shutter. Moving the
 // wheel on a locked stop should never look like an invitation to leave.
 const edge=back?0:N-1;
 const pending=dialStop.pending(edge);
 if(pending)notifyAlbum(pending.index===edge?'这台还没拍，按下快门试试':
   '还有 '+pending.left+' 张没拍，试试第 '+(pending.index+1)+' 台',true);
 const btn=!pending?(back?returnWindow:$('.bookshelf')):pending.index===edge?$('#fire'):items[pending.index].dot;
 if(!btn||!btn.offsetWidth||reduced.matches)return;
 btn.getAnimations().forEach(a=>{if(a.id==='stop-cue')a.cancel()});
 btn.animate([{opacity:1},{opacity:.45},{opacity:1}],{id:'stop-cue',duration:460,easing:'ease-out'});
}
function guardWheel(e){
 if(e.ctrlKey||!onDial())return false;
 const raw=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
 if(!raw)return false;
 const d=raw*(e.deltaMode===1?18:e.deltaMode===2?H:1);
 const now=performance.now(),j=Math.round(target);
 const moving=!!drag||!!scrollFrame||now<until||Math.abs(pos-j)>.065;
 const command=dialStop.tick(j,d,now,moving);
 stopPlay();
 if(command==='pass'&&Math.abs(e.deltaY)>=Math.abs(e.deltaX)){
   if(d<0&&!lead){e.preventDefault();return true}
   if(d>0&&document.body.classList.contains('with-book')){
      e.preventDefault();book.travel(1);return true;
   }
   return false;
 }
 e.preventDefault();
 if(command==='edge')edgeCue(d<0);
 if(command==='step')step(j+Math.sign(d));
 return true;
}
function guardKey(e){
 if(!onDial()||!['Home','End','ArrowUp','ArrowDown','PageUp','PageDown'].includes(e.key))return false;
 e.preventDefault();
 if(e.repeat||drag)return true;
 stopPlay();
 const j=Math.round(target),dir=['ArrowDown','PageDown'].includes(e.key)?1:-1;
 if(e.key==='Home'||e.key==='End'){step(e.key==='Home'?0:N-1);return true}
 if((j===0&&dir<0)||(j===N-1&&dir>0)){
   if(dialStop.all()&&!scrollFrame&&Math.abs(pos-j)<.05){
     if(dir<0)returnToWindow();else book.travel(1);
   }else edgeCue(dir<0);
 }else step(j+dir);
 return true;
}
