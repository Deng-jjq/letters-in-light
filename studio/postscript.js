import {projection} from './display.js';
import {passage} from './flight.js';

const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(x,min));
const mix=(a,b,s)=>a+(b-a)*s;
const ease=x=>x*x*x*(10+x*(6*x-15));
const distance=([x,y],[a,b])=>Math.hypot(a-x,b-y);
function rect(q){
 return {
   w:(distance(q[0],q[1])+distance(q[2],q[3]))/2,
   h:(distance(q[1],q[2])+distance(q[0],q[3]))/2,
   x:q.reduce((n,p)=>n+p[0],0)/4,
   y:q.reduce((n,p)=>n+p[1],0)/4
 };
}
// On a narrow phone, move the whole cabinet closer, not just the text.
// The buttons and emitter stay attached to the cabinet throughout.
export function lean(q,width,height){
 const {w,h,x,y}=rect(q);
 // The lower edge of the large dial is .83 display widths below the
 // midpoint of the glass. Reserve the whole transport, including when
 // the two rows collapse into one after a phone rotates.
 const short=height<=550&&width>height;
 const dual=!short&&(width<=730||width<=height);
 const top=short?48:53+.023*height;
 const bottom=height-(short?62:dual?101+.067*height:64+.055*height);
 const reach=.845;
 const size=Math.min(width*.86,(bottom-top)/(reach+h/(2*w)),Math.max(470,w*1.5));
 const k=clamp(size/w,1,3.8),room=clamp((k-1)*1.65);
 const cx=clamp(mix(x,width/2,room),w*k/2+6,width-w*k/2-6);
 const cy=clamp(mix(y,height*.408,room),top+h*k/2,bottom-reach*w*k);
 return [k,cx-x*k,cy-y*k];
}
// The iframe always has the final viewport dimensions. The movie window
// moves from the measured four corners of the LCD to the four screen corners.
// Centre-cropping instead of stretching preserves every print's aspect ratio.
export function portal(q,width,height,t){
 const bounds=[[0,0],[width,0],[width,height],[0,height]];
 const dst=q.map(([x,y],i)=>[mix(x,bounds[i][0],t),mix(y,bounds[i][1],t)]);
 const {w,h}=rect(dst),s=Math.max(w/width,h/height);
 const cropW=w/s,cropH=h/s;
 return {
   dst,transform:projection(dst,cropW,cropH),
   x:Math.max(0,(width-cropW)/2),y:Math.max(0,(height-cropH)/2),
   radius:(1-t)*Math.min(12,w*.021)/s
 };
}
export function createPostscript({story,ready,paint,outfit,fade,announce,hasPlayed,onAccept,onCancel,onFinish,onReturn}){
 const $=id=>document.getElementById(id);
 const desk=$('desk'),deck=$('listening'),panel=$('radioPanel'),glass=$('radioGlass');
 const ask=$('lcdQuestion'),inspect=$('inspectLCD'),zoom=$('readLCD'),yes=$('toPrints'),no=$('keepListening');
 const page=$('lastPage'),crop=$('printWindow'),end=$('endingRoll'),next=$('sweep');
 const flight=passage($('pixelCrossing'),$('filmBite'));
 let q,leaning=0,progress=0,asked=false,sequence='radio',request=0,focusFrame=0,filmFrame=0;
 let loading,trigger=null,reading=false,arriveFrame=0;
 const busy=()=>sequence!=='radio';
 function scene(k,x,y){
   const style=k===1&&x===0&&y===0?'':'matrix('+[k,0,0,k,x,y].join(',')+')';
   desk.style.transform=panel.style.transform=style;
   panel.style.setProperty('--close',k);
   if(q&&asked)ask.style.setProperty('--key-height',clamp(44*768/(rect(q).w*k),114,155)+'px');
 }
 function draw(){
    if(!q)return;
    const w=innerWidth,h=innerHeight;
    const [z,dx,dy]=lean(q,w,h);
    let k=mix(1,z,leaning),x=dx*leaning,y=dy*leaning;
    if(page.open){
       const start=q.map(([a,b])=>[k*a+x,k*b+y]);
       const {x:cx,y:cy}=rect(start);
       const t=ease(clamp((progress-.29)/.71));
       const pin=portal(start,w,h,t);
       const extra=1+.84*t;
       // A smaller dolly on the outer layer keeps the walnut edge visible
       // for the first few frames. The glass travels the rest of the way.
       k*=extra;
       x=x*extra+mix(cx,w/2,t)-cx*extra;y=y*extra+mix(cy,h/2,t)-cy*extra;
       if(t<1){
         crop.style.transform='matrix3d('+pin.transform.join(',')+') translate3d('+(-pin.x)+'px,'+(-pin.y)+'px,0)';
         crop.style.clipPath='inset('+pin.y+'px '+pin.x+'px round '+pin.radius+'px)';
       }else{
         crop.style.transform='';crop.style.clipPath='';
       }
       const lit=clamp(1-t*2.8);
       crop.style.setProperty('--amber',lit);
       page.style.setProperty('--travel',t);
       flight.draw(progress,projection(pin.dst,192,85),outfit());
       ask.style.opacity=String(1-clamp(progress*8));
       fade(ease(progress));
    }
    scene(k,x,y);
 }
 function frame(quad){if(quad){q=quad;draw()}}
 function inspectState(open){
   reading=open;
   const tag=open?'缩小屏幕':'放大小屏';
   zoom.querySelector('span').textContent=tag;
   zoom.setAttribute('aria-pressed',open);
   inspect.setAttribute('aria-pressed',open);
   inspect.title=open?'回到收音机全景':'靠近看看';
   inspect.setAttribute('aria-label',open?'缩小收音机屏幕':'放大收音机屏幕');
 }
 function magnify(){
   if(!ready()||busy()||asked||!q)return;
   inspectState(!reading);focusTo(reading?1:0);
 }
 zoom.onclick=inspect.onclick=magnify;
 function focusTo(goal){
   cancelAnimationFrame(focusFrame);
   const a=leaning,started=performance.now(),ms=story.reduced()?0:410*Math.abs(a-goal);
   function update(now){
     const t=ms?clamp((now-started)/ms):1;
     leaning=mix(a,goal,t*t*(3-2*t));draw();
     focusFrame=t<1?requestAnimationFrame(update):0;
   }
   update(started);
 }
 function prompt(on){
    asked=on;
    ask.hidden=!on;ask.inert=!on;inspect.hidden=zoom.hidden=on;
    glass.classList.toggle('asking',on);
    deck.classList.toggle('inviting',on);
    document.body.classList.toggle('radio-invite',on);
    next.setAttribute('aria-expanded',on);
    const label=on?'留在电台':'去看片尾';
    $('sweepLabel').textContent=label;
    next.setAttribute('aria-label',label);
    next.title=on?'收起提示，留在电台':'在收音机上确认，看看最后的相片';
    cancelAnimationFrame(arriveFrame);
    ask.classList.toggle('landing',on&&!story.reduced());
    if(!on||story.reduced()){paint(1,false);return}
    const began=performance.now();
    function arrive(ms){
       const k=clamp((ms-began)/360);
       if(k>=.86)ask.classList.remove('landing');
       paint(k,false);arriveFrame=k<1?requestAnimationFrame(arrive):0;
    }
    arrive(began);
 }
 function show(manual=false){
    if(!ready()||busy()||asked||!q)return false;
    trigger=document.activeElement;
    prompt(true);focusTo(1);
    if(manual||trigger?.matches(':focus-visible')||trigger===document.body)yes.focus({preventScroll:true});
    warm();
    return true;
 }
 function dismiss(focus=true){
    if(!asked||page.open)return;
    request++;sequence='radio';yes.disabled=false;
    const inside=ask.contains(document.activeElement);
    prompt(false);focusTo(reading?1:0);onCancel();
    if(focus&&inside){
      const el=trigger?.isConnected&&trigger!==document.body&&!trigger.hidden?trigger:next;
      el.focus({preventScroll:true});
    }
 }
 function warm(){
    if(loading)return loading;
    loading=new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('timeout')),10500);
      const done=ok=>{
        clearTimeout(timeout);end.onload=end.onerror=null;
        ok?resolve(true):reject(Error('ending unavailable'));
      };
      end.onload=()=>{
        try{
          const doc=end.contentDocument;
          if(!doc?.getElementById('row'))return done(false);
          const first=Array.from(doc.querySelectorAll('#row img')).slice(0,6);
          Promise.allSettled([doc.fonts.ready,...first.map(x=>x.decode())]).then(()=>done(true));
        }catch{done(false)}
      };
      end.onerror=()=>done(false);end.src='/ending/';
    }).catch(()=>{loading=null;return false});
    return loading;
 }
 const tell=action=>end.contentWindow?.postMessage('letters:'+action,location.origin);
 function clear(restore){
    request++;cancelAnimationFrame(filmFrame);cancelAnimationFrame(focusFrame);cancelAnimationFrame(arriveFrame);
    focusFrame=filmFrame=0;progress=0;leaning=0;sequence='radio';yes.disabled=false;
    if(page.open){tell('hide');page.close()}
    document.body.classList.remove('finale','radio-invite','radio-pass');
    crop.style.cssText='';page.classList.remove('peeking');flight.clear();ask.style.opacity='';
    if(reading)inspectState(false);
    page.inert=true;desk.inert=false;deck.inert=!ready();
    scene(1,0,0);fade(0);
    if(asked)prompt(false);
    if(restore){
       onReturn();next.focus({preventScroll:true});
    }
 }
 function travel(goal){
    cancelAnimationFrame(filmFrame);cancelAnimationFrame(focusFrame);
    const a=progress,started=performance.now(),from=leaning;
    const ms=story.reduced()?0:Math.max(195,Math.abs(goal-a)*(goal?2110:1410));
    sequence=goal?'enter':'leave';
    page.classList.add('peeking');page.inert=true;
    function tick(now){
       const t=ms?clamp((now-started)/ms):1;
       progress=mix(a,goal,t);
       if(!goal)leaning=from*(1-ease(clamp((t-.56)/.44)));
       draw();
       filmFrame=t<1?requestAnimationFrame(tick):0;
       if(t<1)return;
       if(!goal){clear(true);return}
       onFinish();sequence='end';
       page.classList.remove('peeking');page.inert=false;
       document.body.classList.add('finale');end.focus({preventScroll:true});
       tell('show');
    }
    tick(started);
 }
 async function accept(){
    if(!asked||busy())return;
    const token=++request;
    sequence='loading';yes.disabled=true;
    const ok=await warm();
    if(token!==request||!asked)return;
    if(!ok||!ready()){
       sequence='radio';yes.disabled=false;
       if(!ok)announce('相片暂时没有载入，可以再试一次。');
       return;
    }
    // Freeze at the exact scale reached, even on a very quick tap.
    cancelAnimationFrame(arriveFrame);ask.classList.remove('landing');paint(1,true);
    onAccept();document.body.classList.add('radio-pass');
    page.inert=true;page.showModal();
    deck.inert=desk.inert=true;
    ask.inert=true;
    tell(hasPlayed()?'preview-music':'preview');travel(1);
 }
 function back(){
    if(sequence==='loading'||asked&&!page.open){dismiss();return}
    if(!page.open||sequence==='leave')return;
    document.body.classList.remove('finale');
    // Keep the invitation hidden behind the return flight, restoring the
    // current song when the little camera reaches the radio again.
    travel(0);
 }
 yes.onclick=accept;no.onclick=()=>dismiss();
 next.onclick=()=>asked?dismiss():show(true);
 page.addEventListener('cancel',e=>{e.preventDefault();back()});
 window.addEventListener('message',e=>{
   if(e.origin!==location.origin||e.source!==end.contentWindow||!page.open)return;
   if(e.data==='letters:radio')back();
    if(e.data==='letters:replay'&&sequence==='end'){clear(false);onReturn(true);story.home()}
 });
 function keys(e){
    if(reading&&!asked&&!busy()&&e.key==='Escape'){
       e.preventDefault();e.stopImmediatePropagation();magnify();return true;
    }
    if(!busy()&&!asked)return false;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();back();return true}
    if(page.open){e.stopImmediatePropagation();return true}
    if(asked&&!e.target.closest('input,[role=slider]')&&
       ['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(e.key)){
       e.preventDefault();e.stopImmediatePropagation();return true;
    }
    if(ask.contains(e.target)&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){
       e.preventDefault();e.stopImmediatePropagation();
       (e.target===yes?no:yes).focus({preventScroll:true});return true;
    }
    return false;
 }
 return {show,dismiss,warm,keys,frame,asked:()=>asked,busy,reset:()=>clear(false)};
}
