// Part of the build only. Preserve the original cut and its shutter pass.
module.exports=function camera(html,read){
 const note=JSON.parse(read('letter.json')).map(lines=>lines.join('<br>'));
 function replace(a,b){
   if(!html.includes(a))throw Error('Missing camera cue '+a.slice(0,84));
   html=html.replace(a,()=>b);
 }
 replace('<a href="#letter">写给你</a></nav>','<a href="#letter">写给你</a><a href="#window" id="windowLink">回到窗边</a></nav>');
 replace('<div class="row hint"><svg class="icon" aria-hidden="true"><use href="#wheel"/></svg><span>滚动或拖动切换相机</span></div>',
   '<div class="row hint"><svg class="icon" aria-hidden="true"><use href="#wheel"/></svg><span>滚动或拖动切换相机</span></div><button type="button" id="backToWindow" hidden><svg class="icon" aria-hidden="true"><use href="#left"/></svg>回到窗边</button>');
 replace('function wheel(e){\n if(book.wheel(e)||opening.wheel(e))return;',read('dial.js').replaceAll('export function','function')+'\n'+read('gate.js')+'\nfunction wheel(e){\n if(guardWheel(e)||book.wheel(e)||opening.wheel(e))return;');
 // Keep free scrubbing through the whole lens turn. Only the final fade
 // where the album is already interactive settles to its first detent.
 replace('if(through!==(f>=350)){', 'if(through!==(f>=albumVisible)){');
 replace('through=f>=350;', 'through=f>=albumVisible;');
 replace('const WindowCues=(()=>{', 'const albumVisible=350;\nconst WindowCues=(()=>{');
 replace('wheelGoal=clamp(origin+delta,0,lead);return true;', 'wheelGoal=lensStop(origin,delta,lead,albumVisible*lead/cue.length,!dialStop.all());return true;');
 replace('wheelGoal=clamp(scrollY+delta,0,lead);', 'wheelGoal=lensStop(scrollY,delta,lead,albumVisible*lead/cue.length,!dialStop.all());');
 replace('if(!active||through)return false;',`if(!active)return false;
    if(through){
      if(['ArrowUp','ArrowDown','PageDown','PageUp','Home','End','ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();skipFilm();return true;
      }
      return false;
    }
    if(e.key==='End'||(e.key==='PageDown'&&scrollY+H>=lead)){
       e.preventDefault();if(!e.repeat)skipFilm();return true;
    }`);
 replace('if(book.keydown(e)||opening.keydown(e))return;', 'if(guardKey(e)||book.keydown(e)||opening.keydown(e))return;');
 replace('if(book.navigate(el.hash))return;', 'if(el.hash==="#window"){returnToWindow();return}\n if(book.navigate(el.hash))return;');
 replace('stage.classList.toggle(\'last-page\',i===N-1&&enabled);', "updateStops(i);stage.classList.toggle('last-page',i===N-1&&enabled);");
 replace("sheetButton.firstChild.nodeValue=low?'收进手账':'回到书桌';","sheetButton.firstChild.nodeValue='前往手账';");
 replace('cancelMotion();menu(false);captured=i;', 'cancelMotion();menu(false);captured=i;markExposure(i);');
 replace(`const note=$('#note');note.textContent=saved.has(i)?'已加入我的收藏':'已取消收藏';note.classList.add('show');
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>note.classList.remove('show'),1500);`,
   "notifyAlbum(saved.has(i)?'已加入我的收藏':'已取消收藏');");
 replace("dropGrip();stopMotion();stopPlay();menu(false);","clearDialCue();dropGrip();stopMotion();stopPlay();menu(false);");
 replace("function jump(i){\n    stopMotion();stopPlay();menu(false);","function jump(i){\n    clearDialCue();stopMotion();stopPlay();menu(false);");
 replace("shot.addEventListener('close',()=>{if(!shot.open)finishPrint()});","shot.addEventListener('close',()=>{dialStop.reset(performance.now(),400);if(!shot.open)finishPrint()});");
 replace('dialog.onclose=()=>full(false);','dialog.onclose=()=>{dialStop.reset(performance.now(),340);full(false)};');
 replace('if(!e.isPrimary||e.button||scrollY>end+1)return;', 'if(!e.isPrimary||e.button||!onDial())return;');
 replace('drag={id:e.pointerId,x:e.clientX,t:performance.now(),origin:pos,prev:pos,v:0};',
    'dialStop.reset(performance.now());drag={id:e.pointerId,x:e.clientX,y:e.clientY,axis:null,down:0,t:performance.now(),origin:pos,prev:pos,v:0};');
 replace('if(!dragged&&Math.abs(dx)<6)return;',`
 const dy=drag.y-e.clientY;
 if(!drag.axis){
   if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
   drag.axis=Math.abs(dy)>Math.abs(dx)*1.1?'vertical':'horizontal';
 }
 drag.down=dy;`);
 replace('p=clamp(drag.origin-dx/(RI*delta),0,N-1);',"p=clamp(drag.origin+(drag.axis==='vertical'?clamp(dy/Math.min(270,H*.34),-1,1):-dx/(RI*delta)),0,N-1);");
 replace("const {v,prev,t}=drag;drag=null;stage.classList.remove('moving');","const {v,prev,t,origin,down,axis}=drag;drag=null;stage.classList.remove('moving');");
 replace('go(lead+clamp(Math.round(prev+fling),0,N-1)*segment,380);',`
   const dir=Math.abs(down)>Math.min(55,Math.max(31,H*.065))?Math.sign(down):0;
   const vertical=axis==='vertical',i=Math.round(origin);
   const j=e.type==='pointercancel'?i:vertical?i+dir:Math.round(prev+fling);
   if(vertical&&(j<0||j>=N)&&e.type==='pointerup'){
      if(dialStop.all()&&Math.abs(down)>H*.18){
        if(j<0)returnToWindow();else book.travel(1);
      }else{edgeCue(j<0);go(lead+i*segment,260)}
   }else go(lead+clamp(j,0,N-1)*segment,380);
   dialStop.reset(performance.now(),370);`);
 replace('touch=false;stopTo=null;\n    if(!enabled||dialog.open', 'touch=false;stopTo=null;\n    if(onDial()||window.viewer?.reading?.()||document.body.classList.contains("visiting")||e.target.closest("#listening,#stations,#lastPage"))return;\n    if(!enabled||dialog.open');
 replace("if(!dialog.open&&!e.target.closest('#play,#desk,.book-sheet'))", "if(!dialog.open&&!e.target.closest('#play,#desk,.book-sheet,#studioBook,#listening,#walk,#stations'))");
 // The editor has its own navigation. Always open the site's header menu.
 html=html.replaceAll("$('nav').classList","$('header nav').classList");
 replace('那天的光，刚好落在你发梢。\\n我按下快门，想把这一刻留久一点。','窗格映在你的镜片上，\\n发梢也跟着亮了起来。');
 replace('郁金香开了满满一片，\\n我却先看见你抬头的那一瞬间。','本来想拍这一片郁金香。\\n你一抬头，我就按下了快门。');
 replace('牛仔裙和车身，碰巧是两种蓝。\\n你往那儿一站，像选好了整张照片的颜色。','牛仔裙的蓝，车身的蓝，\\n还有玻璃里那一小片天。');
 replace('桥把天空画成一道弧线，\\n你伸出两根手指，给它添了个小小的 V。','桥在天上画了道弧线，\\n你在旁边比了个小小的耶。');
 replace('帽檐低低的，挡住了你的眼睛。\\n这一帧，是我喜欢的寻常日子。','帽檐低低的，你还在看手机。\\n把这一张，贴在手账第一页吧。');
 replace('翻到最后，才发现我总在拍些小事。<br>阳光穿过你的发梢，彩线绕进辫子，<br>还有一顶把眼睛藏起来的格子帽。',note[0]);
 replace('我喜欢你看向镜头的样子，<br>也喜欢你忘了镜头还在的样子。',note[1]);
 replace('下一卷，换我坐到你身边。<br>我们把相机调成十秒自拍，好不好？',note[2]);
 replace('回到第一帧 <svg class="icon" aria-hidden="true"><use href="#up"/></svg></a></div>',
  '回到第一帧 <svg class="icon" aria-hidden="true"><use href="#up"/></svg></a><button type="button" id="letterRadio" class="pill">听收音机 @icon(ArrowRight)</button></div>');
 replace("toLetter.onclick=()=>travel(letterStep);",`toLetter.onclick=()=>travel(letterStep);
 $('#letterRadio').onclick=()=>{
   const atLetter=active&&leaf===letterStep;
   mail.panel.close();
   if(atLetter)travel(lastStep);
   else jump(letterStep);
 };`);
 replace('stopMotion();sheet.panel.showModal();sheet.panel.scrollTop=0;',`stopMotion();
    if(sheet===mail)$('#letterRadio').firstChild.nodeValue=active&&leaf===letterStep?'听收音机 ':'翻到信封 ';
    sheet.panel.showModal();sheet.panel.scrollTop=0;`);
 replace("centre.firstChild.textContent=closed?'向右拖动封面':reading?'展开信纸'", "centre.firstChild.textContent=closed?'向右拖动封面':reading?'读这封信'");
 replace("reading?'听收音机':id===letterStep-1?'读信':'翻页'", "reading?'听收音机':id===letterStep-1?'翻到信封':id===4?'看涂鸦':'下一页'");
 replace("prev.querySelector('span').textContent=closed?'收回照片'", "prev.querySelector('span').textContent=closed?'回到相机'");
 replace('轻点信封，镜头将向右移到收音机。','轻点信封，镜头将向右移到收音机。左旋钮调音量，右旋钮切歌。选完一轮，在小屏上确认，就能看到最后的相片。');
 replace('第六张照片滑进合着的日记','第六张相片滑进合着的手账');
 return html;
};
