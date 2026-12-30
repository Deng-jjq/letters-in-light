// LR-27. Knobs are projected from the actual cabinet, including the 4:3
// overscan on the filmed plate. No recordings leave the device.
import markers from './public/station/marks.json';
import {makeReceiver} from './receiver.js';
import {projectGlass} from './display.js';
import {context,clickStop,notch} from './mechanics.js';
import {createPostscript} from './postscript.js';
import {listeningLog,radioClock} from './listening.js';
const $=id=>document.getElementById(id),story=window.DeskStory,view=window.viewer;
const deck=$('listening'),scrub=$('scrub'),audio=$('broadcast'),tune=$('lrTune');
const vol=$('lrSound'),play=$('listen'),power=$('lrPower'),glass=$('radioGlass');
const page=$('lastPage'),next=$('sweep'),tip=$('dialTip');
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const film=$('paperScene');
let tunePosition=0,concluded=false,announcement=0,started=false,fullFrame=false;
let pins,level=.62,press=null,scrubbing=false,tuneAngle=-62;
let tour=listeningLog(),offerTimer=0,passive=false;
function announce(message,ms=2900){
 const note=$('radioNote');note.textContent=message;note.hidden=false;
 clearTimeout(announcement);announcement=setTimeout(()=>note.hidden=true,ms);
}
// Keep the uploaded stereo MP3 intact. Its playback trim must also apply
// while the LCD opens and the user changes the volume or switches songs.
function applyVolume(){
 const db=receiver.now().trimDb||0;
 audio.volume=clamp(level*(1-tunePosition)*10**(db/20));
}
function levelTo(x,feedback=false){
 const before=level;
 level=clamp(x);
 if(feedback&&Math.round(before*24)!==Math.round(level*24))clickStop('volume',level,level-before);
 vol.firstElementChild.style.transform='rotate('+(level*274-137)+'deg)';
 vol.setAttribute('aria-valuenow',Math.round(level*100));
 vol.setAttribute('aria-valuetext',Math.round(level*100)+'%');
 applyVolume();
}
function dot(el,x,y){
 el.style.left=x+'px';el.style.top=y+'px';
}
function size(el,d){el.style.width=d+'px';el.style.height=d+'px'}
function turnStation(offset=0){
 tune.firstElementChild.style.transform='rotate('+(tuneAngle+offset)+'deg)';
}
function stepStation(dir){
 if(!dir)return;
 tuneAngle+=dir*36;turnStation();
 clickStop('station',level,dir);
}
function align(bounds){
 const gate=film.dataset.gate==='tall'?'tall':'take';
 const [left,top,w,h]=bounds;
 pins=Object.fromEntries(Object.entries(markers[gate]).map(([key,[x,y]])=>[key,[left+(.125+x*.75)*w,top+y*h]]));
 const rS=pins.rvol[0]-pins.vol[0],rT=pins.rtune[0]-pins.tune[0];
 dot(power,...pins.power);size(power,.87*rS);
 dot(vol,...pins.vol);size(vol,1.78*rS);
 dot(tune,...pins.tune);size(tune,1.78*rT);
 const light=$('lrLight');dot(light,...pins.pilot);size(light,Math.max(4,.18*rS));
 if(press?.el!==tune)turnStation();
}
function buttonLabels(){
 const on=!audio.paused&&!audio.ended;
 deck.classList.toggle('on-air',on);deck.classList.toggle('complete',!on&&concluded);
 play.setAttribute('aria-label',on?'暂停播放':concluded?'再听一遍':'播放');
 power.setAttribute('aria-label',on?'暂停收音机':'打开收音机');
 power.setAttribute('aria-pressed',on);
 receiver.sync();
}
function display(){
 const loaded=Number.isFinite(audio.duration)&&audio.duration>0;
 const duration=loaded?audio.duration:receiver.now().duration;
 scrub.max=duration||1;
 scrub.disabled=!loaded;
 const current=scrubbing?Number(scrub.value):audio.currentTime||0;
 if(!scrubbing)scrub.value=current;
 const elapsed=radioClock(current),length=duration?radioClock(duration):'–:––';
 $('length').textContent=length;
 $('elapsed').textContent=elapsed;
 scrub.setAttribute('aria-valuetext',elapsed+' / '+length);
 scrub.style.setProperty('--fill',clamp(current/(duration||1))*100+'%');
 receiver.render();
}
function rewind(){
 if(audio.ended||concluded)audio.currentTime=0;
 concluded=false;buttonLabels();display();
}
function standby(){
 clearTimeout(offerTimer);receiver.close();
 if(!page.open&&post.asked())post.dismiss(false);
 audio.pause();clearTimeout(announcement);$('radioNote').hidden=true;
}
function toggle(){
 if(!audio.paused){audio.pause();return}
 if(audio.error){receiver.recover();return}
 context();receiver.unlock();rewind();started=true;
 audio.play().catch(error=>{
   if(error.name!=='AbortError'&&!audio.error)announce('轻点一次播放键，就可以继续听了。');
 });
}
const present=()=>fullFrame&&$('walk').hidden&&!page.open;
const ready=()=>present()&&!press&&!scrubbing&&!$('stations').open;
const post=createPostscript({story,ready,announce,
 hasPlayed:()=>tour.hasPlayed(),
 outfit:()=>receiver.now().companion,
 paint:(progress,flying)=>{if(post.asked())tip.hidden=true;receiver.paintArrival(progress,flying)},
 fade:t=>{tunePosition=t;applyVolume()},
 onAccept(){tour.answered();clearTimeout(offerTimer);tip.hidden=true},
 onCancel(){if(tour.ready(receiver.playlist()))tour.answered();clearTimeout(offerTimer)},
 onFinish(){audio.pause()},
 onReturn(replay=false){
    if(replay){
      tour=listeningLog();passive=false;receiver.restart();concluded=false;
      tuneAngle=-62;turnStation();
    }
    buttonLabels();display();
 }
});
function offer(delay=1100){
 clearTimeout(offerTimer);
 if(!tour.ready(receiver.playlist())||post.asked()||post.busy()||!present()||document.hidden)return;
 // If the radio advanced by itself, let the final piece finish. If the
 // listener tuned the whole set, offer the choice without stopping it.
 if(passive&&!audio.ended)return;
 offerTimer=setTimeout(()=>{
   if(!tour.ready(receiver.playlist())||post.asked()||post.busy()||!present()||document.hidden||$('stations').open)return;
   if(press||scrubbing){offer(600);return}
   post.show();
 },delay);
}
const receiver=makeReceiver({audio,story,toggle,announce,context,
 canOpen:()=>present()&&!press&&!post.busy(),
 onListChange(){tour.revise(receiver.playlist());offer()},
 onSheetClose(){offer(390)},
 select(t,autoplay,dir,automatic){
   if(post.asked())post.dismiss(false);
   clearTimeout(offerTimer);passive=automatic;
   audio.pause();scrubbing=false;concluded=false;started=true;
   clearTimeout(announcement);$('radioNote').hidden=true;
   audio.src=t.src;applyVolume();audio.preload='metadata';audio.load();
   stepStation(dir);buttonLabels();display();
   if(autoplay)toggle();
 }
});
audio.addEventListener('playing',()=>{
 if(audio.paused||audio.error||!present())return;
 tour.playing(receiver.now());offer();
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)offer()});
audio.addEventListener('ended',()=>{
 concluded=true;display();buttonLabels();
 if(!present()||post.asked()||post.busy())return;
 const another=tour.next(receiver.playlist(),receiver.now());
 if(another)receiver.continueWith(another);
 else offer(180);
});
for(const type of ['pause','play','playing'])audio.addEventListener(type,buttonLabels);
for(const type of ['loadedmetadata','timeupdate','durationchange','seeked'])audio.addEventListener(type,display);
scrub.oninput=()=>{
 if(!Number.isFinite(audio.duration))return;
 scrubbing=true;audio.currentTime=Number(scrub.value);concluded=false;display();buttonLabels();
};
scrub.onchange=()=>{scrubbing=false;display()};
scrub.addEventListener('pointercancel',()=>scrubbing=false);
power.onclick=play.onclick=toggle;
$('fromRadio').onclick=()=>view.open('radio',false);
$('toLetterAgain').onclick=()=>{standby();story.letter()};
levelTo(level);
function whenReady(){
 if(!started){audio.src=receiver.now().src;audio.preload='metadata';audio.load();started=true}
 display();buttonLabels();
 // The first station is already tuned when the lens arrives. Subsequent
 // stations only count once the audio element has actually begun to play.
 tour.saw(receiver.now());offer();
}
const oldFrame=view.deskFrame,oldLeave=view.leaveDesk;
view.deskFrame=(f,bounds)=>{
 oldFrame?.(f,bounds);
 const last=story.count()>7?568:392;
 if(f<=last-102){if(!deck.hidden)view.leaveDesk();return}
 deck.hidden=false;
 const quad=projectGlass(glass,film.dataset.gate,568-last+f,bounds);
 const p=clamp((f-last+21)/19);
 deck.style.setProperty('--radio-fade',p*p*(3-2*p));
 const parked=f>=last-.5;
 deck.classList.toggle('arrived',parked);
 deck.inert=!parked||page.open||!$('walk').hidden;
 if(parked){
   align(bounds);post.frame(quad);
   if(!fullFrame){fullFrame=true;whenReady()}
 }else if(fullFrame){fullFrame=false;post.reset();standby()}
};
view.silence=standby;
view.focusStation=()=>{
 if(!present())return;
 deck.inert=false;
 if(document.activeElement.matches(':focus-visible'))play.focus({preventScroll:true});
 offer();
};
view.leaveDesk=()=>{
 oldLeave?.();deck.hidden=true;fullFrame=false;tip.hidden=true;
 press=null;tune.classList.remove('turning');
 post.reset();
 standby();
};
function help(which){
 if(!pins||!fullFrame||post.asked())return;
 const powerButton=which===power,levelButton=which===vol;
 tip.hidden=false;
 tip.textContent=levelButton?'音量  '+Math.round(level*100)+'%':powerButton?audio.paused?'打开收音机':'暂停':'← 上一首　下一首 →';
 const r=which.getBoundingClientRect(),c=r.left+r.width/2,h=tip.offsetHeight;
 const bottom=deck.querySelector('.playbar').getBoundingClientRect().top;
 const y=r.bottom+13+h>bottom-12?r.top-h-12:r.bottom+13;
 dot(tip,clamp(c,tip.offsetWidth/2+8,innerWidth-tip.offsetWidth/2-8),y);
}
for(const el of [power,vol,tune]){
 el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')help(el)});
 el.addEventListener('pointerleave',()=>{if(!press)tip.hidden=true});
 el.addEventListener('blur',()=>tip.hidden=true);
 el.addEventListener('focus',()=>{if(el.matches(':focus-visible'))help(el)});
}
function grab(e){
 if(!fullFrame||e.button!==0||press||post.busy())return;
 const el=e.currentTarget,range=el===vol;
 press={el,x:e.clientX,y:e.clientY,id:e.pointerId,range,moved:false,level};
 el.setPointerCapture(e.pointerId);
 context();help(el);if(el===tune)tune.classList.add('turning');
}
function turn(e){
 if(press?.id!==e.pointerId)return;
 const delta=e.clientX-press.x,up=press.y-e.clientY;
 if(!press.moved&&Math.max(Math.abs(delta),Math.abs(up))<4)return;
 press.moved=true;
 if(press.range){
   levelTo(press.level+(delta+up)*.0065,true);help(vol);
 }else if(press.el===tune){
   const {step,angle}=notch(delta,tune.offsetWidth);
   turnStation(story.reduced()?36*step:angle);
   tip.hidden=!step;
   if(step)tip.textContent=step>0?'下一首 →':'← 上一首';
 }
}
const preventClick=new WeakMap();
function release(e){
 if(press?.id!==e.pointerId)return;
 const p=press;press=null;tip.hidden=true;
 if(p.el===tune)tune.classList.remove('turning');
 if(!p.moved)return;
 preventClick.set(p.el,performance.now()+420);
 if(p.el===tune){
   const dir=e.type==='pointerup'?notch(e.clientX-p.x,tune.offsetWidth).step:0;
   if(dir)receiver.change(dir);else turnStation();
 }
}
for(const el of [tune,vol]){
 el.onpointerdown=grab;el.onpointermove=turn;
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=release;
 el.onclick=e=>{
   if(e.detail&&performance.now()<(preventClick.get(el)||0))return;
   if(el===vol){help(vol);return}
   if(el===tune){
     const r=tune.getBoundingClientRect();
     receiver.change(e.detail&&e.clientX<r.left+r.width*.5?-1:1);return;
   }
 };
}
vol.onwheel=e=>{
 if(!fullFrame||e.ctrlKey)return;
 e.preventDefault();e.stopPropagation();levelTo(level-Math.sign(e.deltaY)*.045,true);help(vol);
};
let lastTune=-Infinity;
tune.onwheel=e=>{
 if(!fullFrame||e.ctrlKey)return;
 e.preventDefault();e.stopPropagation();
 const now=performance.now(),d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
 if(d&&now-lastTune>420){lastTune=now;receiver.change(Math.sign(d))}
};
addEventListener('keydown',e=>{
 if(!fullFrame||!$('walk').hidden||$('stations').open)return;
 if(post.keys(e))return;
 if(document.querySelector('dialog[open]'))return;
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 const key=e.key;
 if(e.target===vol){
   const values={ArrowUp:level+.04,ArrowRight:level+.04,ArrowDown:level-.04,ArrowLeft:level-.04,Home:0,End:1};
   if(key in values){e.preventDefault();e.stopImmediatePropagation();levelTo(values[key],true);help(vol);return}
 }
 if(e.target===scrub){e.stopImmediatePropagation();return}
 if(e.target===next&&key==='ArrowRight'){e.preventDefault();e.stopImmediatePropagation();post.show(true);return}
 if(key==='Escape'){e.preventDefault();e.stopImmediatePropagation();standby();story.letter();return}
 if(['[',']','ArrowLeft','ArrowRight'].includes(key)){
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat)receiver.change(key==='['||key==='ArrowLeft'?-1:1);
   return;
 }
 if(e.target.closest('button')&&['Enter',' '].includes(key)){e.stopImmediatePropagation();return}
 if(key===' '){e.preventDefault();e.stopImmediatePropagation();toggle()}
},true);
// Protect the choice and the transport. Outside them, the desk may
// still be scrubbed in reverse.
addEventListener('wheel',e=>{
 if(!present()||e.ctrlKey||$('stations').open||e.target.closest?.('#lrTune,#lrSound'))return;
 if(!post.asked()&&!press&&!scrubbing&&!e.target.closest?.('#listening button,#scrub'))return;
 e.preventDefault();e.stopImmediatePropagation();
},{passive:false,capture:true});
