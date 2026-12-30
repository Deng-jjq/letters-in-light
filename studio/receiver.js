import {collection,isMusic,localTrack,release,credit,reviseTrack} from './tracks.js';
import {createLCD} from './display.js';
import {companions} from './pets.js';
import {meter,score} from './meter.js';
import {radioClock as clock} from './listening.js';
import a from './pets/bunny.gif';
import b from './pets/cat.gif';
import c from './pets/duck.gif';
import d from './pets/bear.gif';
import stillA from './pets/bunny-rest.gif';
import stillB from './pets/cat-rest.gif';
import stillC from './pets/duck-rest.gif';
import stillD from './pets/bear-rest.gif';

const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const running=[a,b,c,d],still=[stillA,stillB,stillC,stillD];
const element=(tag,text='')=>{const x=document.createElement(tag);x.textContent=text;return x};
function strip(c,track){
 const g=c.getContext('2d'),data=track.envelope;
 g.clearRect(0,0,c.width,c.height);
 const count=74;
 g.fillStyle='#6a4430';
 if(!data){g.fillRect(0,22,c.width,2);return}
 for(let i=0;i<count;i++){
   const from=Math.floor((data.length/8)*i/count),to=Math.max(from+1,Math.floor(data.length/8*(i+1)/count));
   let total=0;
   for(let j=from;j<to;j++)total+=data[j*8];
   const h=1+Math.round(20*total/(to-from)/255);
   g.fillRect(i*5,22-h,3,h*2);
 }
}
export function makeReceiver({audio,story,toggle,select,announce,canOpen,context,onListChange,onSheetClose}){
 const tracks=collection(),paint=createLCD($('stationLCD')),measure=meter(audio,context);
 const panel=$('stations'),list=$('tracks'),picker=$('localSong'),glass=$('inspectLCD');
 const liner=$('liner'),title=$('songTitle'),artist=$('songArtist'),composer=$('songComposer');
 let editing=null,stamp='',arrival=1,departing=false;
 const now=()=>tracks[index];
 let index=0,timer=0,frame=0,lastPaint=0,origin=null;
 const options=companions.map(({name},i)=>{
   const btn=element('button');btn.type='button';btn.title=name;
   btn.setAttribute('aria-label','切换成'+name);btn.onclick=()=>changePet(i);
   const img=new Image();img.alt='';img.src=still[i];img.draggable=false;
   btn.append(img);$('pets').append(btn);return btn;
 });
 function note(text){
   if(!panel.open){announce(text);return}
   clearTimeout(timer);$('stHelp').hidden=false;$('stHelp').textContent=text;
   timer=setTimeout(()=>$('stHelp').hidden=true,3600);
 }
 function active(){return !audio.paused&&!audio.ended}
 function animatePet(){
   const on=active()&&!story.reduced();
   options.forEach((el,i)=>{
      const current=i===now().companion;
      const mode=current&&on&&panel.open?'on':'off';
      el.setAttribute('aria-pressed',current);
      if(el.dataset.mode!==mode){
         el.dataset.mode=mode;
         el.firstElementChild.src=mode==='on'?running[i]:still[i];
      }
   });
   glass.setAttribute('aria-description','小咔 · '+companions[now().companion].name);
 }
 function changePet(n){
   const t=now();
   t.companion=n;animatePet();render();
   if(panel.open)drawList();
 }
 function render(){
   const t=now(),time=audio.currentTime||0,on=active(),duration=Number.isFinite(audio.duration)?audio.duration:t.duration;
   if(duration)t.duration=duration;
   const by=credit(t),meta='第 '+(index+1)+' 首，共 '+tracks.length+' 首。'+t.title+'。'+by;
   if(meta!==stamp){$('onDeck').textContent=stamp=meta}
   paint({track:t,pet:t.companion,title:t.title,by,no:index+1,count:tracks.length,elapsed:time,duration,on,ended:audio.ended,
     reduced:story.reduced(),levels:on?measure.level(t,time):[],asking:!$('lcdQuestion').hidden,arrival,flying:departing});
   if(panel.open){
     $('stClock').textContent=clock(time);$('stDuration').textContent=clock(duration);
     const row=list.children[index]?.firstElementChild;
     if(!row)return;
     row.lastElementChild.textContent=duration?clock(duration):'–:––';
     row.style.setProperty('--played',Math.min(100,100*time/(duration||1))+'%');
   }
 }
 function loop(ms){
   frame=0;
   if(!active()||document.hidden||story.reduced())return;
   if(ms-lastPaint>39){lastPaint=ms;render()}
   frame=requestAnimationFrame(loop);
 }
 function sync(){
   const on=active();
   if(panel.open){
     const row=list.children[index]?.firstElementChild;
     row?.setAttribute('aria-label',(on?'暂停':'播放')+'第 '+(index+1)+' 首，'+now().title);
   }
   panel.dataset.state=on?'on':audio.ended?'end':'off';
   $('stToggle').setAttribute('aria-label',on?'暂停播放':audio.ended?'再听一遍':'播放');
   animatePet();render();
   if(on&&!frame)frame=requestAnimationFrame(loop);
   else if(!on&&frame){cancelAnimationFrame(frame);frame=0}
 }
 function drawList(){
   $('stationIndex').textContent=pad(index+1)+'  /  '+pad(tracks.length);
   const items=document.createDocumentFragment();
   tracks.forEach((t,i)=>{
     const row=element('div');row.setAttribute('role','listitem');
     const choose=element('button');choose.type='button';choose.className='lr-choice';
     choose.setAttribute('aria-label',(i===index&&active()?'暂停':'播放')+'第 '+(i+1)+' 首，'+t.title);
     const icon=new Image();icon.alt='';icon.draggable=false;icon.src=still[t.companion];
     const wave=element('canvas');wave.width=370;wave.height=44;wave.setAttribute('aria-hidden','true');
     const stamp=element('small',t.duration?clock(t.duration):'–:––');
     const info=element('span');info.className='st-copy';
     const title=element('b',t.title),by=element('em',credit(t));
     info.append(title,by);
     choose.append(element('span',pad(i+1)),icon,info,wave,stamp);
     choose.title=t.title+' · '+credit(t);choose.setAttribute('aria-description',credit(t));
     if(i===index)choose.setAttribute('aria-current','true');
     choose.onclick=()=>i===index?toggle():switchTo(i,true);
     const edit=element('button');edit.type='button';edit.className='st-edit';
     edit.setAttribute('aria-label','编辑第 '+(i+1)+' 首曲目信息');
     edit.title='编辑歌名与署名';edit.append($('pencil').content.cloneNode(true));
     edit.onclick=()=>editSong(t);row.append(choose,edit);
     if(t.local){
       const close=element('button','×');close.setAttribute('aria-label','移除第 '+(i+1)+' 首');
       close.type='button';close.className='st-drop';
       close.onclick=()=>remove(t);row.append(close);
       if(!t.duration&&!t.probe){
         const temp=t.probe=new Audio();temp.preload='metadata';
         temp.onloadedmetadata=()=>{
           t.duration=Number.isFinite(temp.duration)?temp.duration:0;
           const current=tracks.indexOf(t);
           if(t.duration&&current>=0&&list.children[current])list.children[current].querySelector('small').textContent=clock(t.duration);
           temp.removeAttribute('src');temp.load();t.probe=null;
         };
         temp.onerror=()=>{t.probe=null};
         temp.src=t.src;
       }
     }
     strip(wave,t);
     if(t.key&&!t.envelope)score(t).then(()=>strip(wave,t));
     items.append(row);
   });
   const focused=list.contains(document.activeElement);
   list.replaceChildren(items);
   const chosen=list.querySelector('[aria-current]');
   if(focused)chosen?.focus({preventScroll:true});
   if(chosen)list.scrollTop=chosen.parentElement.offsetTop-(list.clientHeight-chosen.clientHeight)/2;
 }
 function open(){
   if(!canOpen()||panel.open)return;
   origin=document.activeElement;$('stHelp').hidden=true;
   panel.showModal();drawList();sync();
 }
 function fields(t){
   title.value=t.title;artist.value=t.artist;composer.value=t.composer;
   title.setCustomValidity('');
 }
 function editSong(t){
   editing=t;fields(t);
   $('saveScope').textContent=t.local?'本次播放期间有效，原文件保持不变。':'修改只保存在当前浏览器。';
   liner.showModal();
 }
 title.oninput=()=>title.setCustomValidity('');
 $('cancelLiner').onclick=()=>liner.close();
 $('resetLiner').onclick=()=>fields(editing.original);
 liner.addEventListener('keydown',e=>e.stopPropagation());
 liner.onclose=()=>{editing=null};
 $('linerForm').onsubmit=e=>{
   e.preventDefault();
   if(!editing)return;
   if(!title.value.trim()){title.setCustomValidity('请填写歌名');title.reportValidity();return}
   const changes={title:title.value.trim(),artist:artist.value.trim(),composer:composer.value.trim()};
   const reset=Object.keys(changes).every(k=>changes[k]===editing.original[k]);
   const i=tracks.indexOf(editing);
   if(i>=0&&!reviseTrack(editing,reset?null:changes))note('当前浏览器无法保存，修改在本次播放中有效。');
   liner.close();drawList();sync();
   list.children[i]?.querySelector('.st-edit')?.focus({preventScroll:true});
 };
 function switchTo(i,autoplay,sound=true,automatic=false){
   const direction=Math.sign(i-index)||1;
   index=(i+tracks.length)%tracks.length;
   const t=now();
   score(t);select(t,autoplay,sound?direction:0,automatic);
   if(panel.open)drawList();sync();
 }
 function remove(t){
   const i=tracks.indexOf(t);
   if(i<0||!t.local)return;
   const playing=!audio.paused,selected=index===i;
   tracks.splice(i,1);if(i<index)index--;
   if(selected)switchTo(i%tracks.length,playing,false);
   else{if(panel.open)drawList();sync()}
   release(t);onListChange();
 }
 function recover(){
   if(!audio.error)return;
   const t=now();
   if(t.local){
     tracks.splice(index,1);switchTo(0,false,false);release(t);onListChange();
     note('这个文件没能播放，已回到第一首。');
   }else note('暂时无法载入这首曲子，可以切换或选择本机歌曲。');
 }
 function add(files){
   const fresh=files.filter(isMusic).map(localTrack);
   if(!fresh.length){note('请选择能在浏览器里播放的音频。');return}
   const first=tracks.length;
   fresh.forEach((t,j)=>{
     t.companion=(first+j)%companions.length;
     t.tags.then(()=>{
       if(t.removed||!tracks.includes(t))return;
       if(t===now())render();
       if(panel.open&&!liner.open)drawList();
     });
   });
   tracks.push(...fresh);switchTo(first,true);onListChange();
   if(fresh.length>1)note('本页已加入 '+fresh.length+' 首曲子。');
 }
 function choose(){
   (panel.open?panel:$('listening')).append(picker);picker.click();
 }
 picker.onchange=()=>{
   const files=Array.from(picker.files||[]);picker.value='';
   if(files.length)add(files);
 };
 for(const id of ['tuneSong','addSongs'])$(id).onclick=choose;
 for(const type of ['dragover','drop']){
   addEventListener(type,e=>{
     if(!(panel.open||canOpen())||!e.dataTransfer?.types.includes('Files'))return;
     e.preventDefault();
     if(liner.open)return;
     if(type==='dragover'){e.dataTransfer.dropEffect='copy';return}
     add(Array.from(e.dataTransfer.files));
   });
 }
 for(const id of ['prevSong','stPrev'])$(id).onclick=()=>switchTo(index-1,true);
 for(const id of ['nextSong','stNext'])$(id).onclick=()=>switchTo(index+1,true);
 $('openSongs').onclick=open;$('stToggle').onclick=toggle;
 $('closeSongs').onclick=()=>panel.close();
 panel.addEventListener('click',e=>{if(e.target===panel)panel.close()});
 panel.onkeydown=e=>{
   e.stopPropagation();
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();switchTo(index+(e.key==='ArrowLeft'?-1:1),true);
   }
 };
 panel.onwheel=e=>e.stopPropagation();
 panel.onclose=()=>{
   if(liner.open)liner.close();
   animatePet();
   if(origin?.isConnected&&canOpen())origin.focus({preventScroll:true});
   list.replaceChildren();origin=null;onSheetClose();
 };
 addEventListener('pagehide',e=>{audio.pause();if(!e.persisted)tracks.forEach(release)});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
 matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change',sync);
 audio.addEventListener('error',recover);
 score(now());sync();
 return {sync,render,recover,now,playlist:()=>tracks.slice(),change:d=>switchTo(index+d,true),
  paintArrival(p,leaving=false){arrival=p;departing=leaving;render()},
  restart(){if(index!==0)switchTo(0,false,false);else if(audio.readyState)audio.currentTime=0},
  continueWith:t=>{const i=tracks.indexOf(t);if(i!==-1)switchTo(i,true,false,true)},
  unlock(){measure.unlock(now())},close:()=>{if(liner.open)liner.close();if(panel.open)panel.close()}};
}
