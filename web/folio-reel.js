// Two synchronized Cycles passes share the same camera, paper and light.
// 400..792 is the desk. 800..830 is just the falling print with transparency.
function makeReturnReel(canvas,projected,onFrame,onLoss){
 const c=canvas.getContext('2d',{alpha:true});
 const {mix,ramp}=WindowCues;
 let gate='',epoch=0,pending=new Set(),rejected=new Set(),cache=new Map();
 let target=-46,heading=1,visible=false,warmed=false,painted=-100;
 let pendingDraw=0,slot=null,carry=null,density=1,priority=null,losses=0;
 let bridge=null,overscan=null;
 // The last held frame is also frame zero of a short, silent wind pass.
 // No source is attached until the viewer actually reaches the window.
 const breeze=document.getElementById('lastBreeze');
 let breezeGate='',windVisible=false;
 const url=file=>typeof windowReel!=='undefined'?windowReel[file]:file+'?v=__WINDOW_REV__';
 function stopWind(release=false){
    windVisible=false;breeze.style.opacity='0';
    if(!breeze.paused)breeze.pause();
    if(release&&breezeGate){
      breezeGate='';breeze.removeAttribute('src');breeze.load();
    }
 }
 function wind(){
    if(!visible||document.hidden||reduced.matches||navigator.connection?.saveData||painted<386){
       if(breezeGate)stopWind(!visible||reduced.matches||!!navigator.connection?.saveData);
       return;
    }
    if(painted<391.94&&!windVisible)return;
    const [x,y,w,h]=box(painted);
    const mask=x>.01?'right':y>.01?'bottom':'';
    Object.assign(breeze.style,{
        left:x+'px',top:y+'px',width:w+'px',height:h+'px',
        maskImage:mask?'linear-gradient(to '+mask+',transparent,#000 6.5%,#000 93.5%,transparent)':''
    });
    if(gate!==breezeGate){
       stopWind(true);
       breezeGate=gate;breeze.muted=true;
       breeze.src=url('film/'+gate+'-coda.mp4');
    }
    if(breeze.paused&&!breeze.error&&painted>=391.94){
       // Low Power Mode may block even a muted inline video. The canvas
       // underneath already contains the complete composition.
       breeze.play().catch(()=>{});
    }
    if(windVisible)breeze.style.opacity=String(ramp(386,392,painted));
 }
 breeze.addEventListener('playing',()=>{
    if(!visible||painted<386||document.hidden||breezeGate!==gate){stopWind();return}
    windVisible=true;wind();
 });
 breeze.addEventListener('error',()=>stopWind());
 const cap=()=>gate==='tall'?12:16;
 const freeze=()=>{cancelAnimationFrame(pendingDraw);pendingDraw=0};
 const key=(i)=>i<12?800+Math.max(0,i):400+i;
 function layout(){
   const size=W/H<1.125?'tall':'take';
   if(visible&&painted!==-100){
      // Keep the photograph on screen while the other gate decodes.
      bridge=document.createElement('canvas');
      bridge.width=canvas.width;bridge.height=canvas.height;
      bridge.getContext('2d').drawImage(canvas,0,0);
   }
   if(gate!==size){
     stopWind(true);
     ++epoch;gate=size;
     cache=new Map();pending=new Set();rejected=new Set();priority=null;losses=0;
   }
   density=Math.min(devicePixelRatio||1,1.8,2304/Math.max(W,H));
   canvas.width=Math.round(W*density);canvas.height=Math.round(H*density);
   c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
   c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   painted=-100;slot=null;overscan=null;
   if(bridge&&visible){
      const s=Math.max(W/bridge.width,H/bridge.height);
      const x=bridge.width*s,y=bridge.height*s;
      c.drawImage(bridge,(W-x)/2,(H-y)/2,x,y);
   }
 }
 function demand(){
    if(!gate||document.hidden)return;
    if(priority!==null)load(priority);
    if(!visible){if(warmed)load(800);return}
    const n=Math.max(0,Math.round(target));
    const behind=navigator.connection?.saveData?1:2;
    const ahead=navigator.connection?.saveData?2:(n>=3&&n<=32)?4:gate==='tall'?7:9;
    const visit=f=>{
      if(f<0||f>392)return;
      if(f<31)load(f+800);
      if(f>=12)load(f+400);
    };
    visit(n);
    // At frame zero or the final frame there may be no neighbour in the
    // direction of travel. Check the other side even in low-data mode.
    if(n<31)recover(n+800);
    if(n>=12)recover(n+400);
    for(let j=1;j<=ahead&&pending.size<4;j++){
       visit(n+j*heading);
       if(j<=behind)visit(n-j*heading);
    }
 }
 function prune(){
   if(cache.size<=cap())return;
   const dist=n=>Math.abs((n>=800?n-800:n-400)-Math.max(0,target));
   const keys=[...cache.keys()].filter(n=>n!==priority).sort((a,b)=>dist(b)-dist(a));
   while(cache.size>cap()&&keys.length)cache.delete(keys.shift());
 }
 function load(id){
   if(cache.has(id)||pending.size>=4||pending.has(id)||rejected.has(id))return;
   pending.add(id);
   const generation=epoch,img=new Image();
   const file='film/'+gate+'/'+String(id).padStart(4,'0')+'.webp';
   img.decoding='async';img.fetchPriority=id===key(Math.round(target))?'high':'low';
   const done=ok=>{
      if(generation!==epoch)return;
      img.onload=img.onerror=null;pending.delete(id);
      if(ok&&img.naturalWidth){
        losses=0;cache.set(id,img);prune();
      }else{
        rejected.add(id);losses++;
        if(id===priority)priority=null;
        if(losses>=4){onLoss();return}
      }
      if(visible&&painted!==target)request();
      demand();
   };
   img.onload=()=>{if(img.decode)img.decode().then(()=>done(true),()=>done(img.complete));else done(true)};
   img.onerror=()=>done(false);
   img.src=url(file);
 }
 function box(f){
   // Both masters carry a third more width beyond the original gate.
   // Keep the original magnification on phones and standard displays.
   // Wider devices reveal the room at the sides instead of cropping tabs.
   const tall=gate==='tall',ratio=tall?3/4:64/27;
   const read=ramp(255,290,f)*(1-ramp(290,344,f));
   const spread=ramp(66,120,f)*(1-ramp(256,290,f));
   const heightLimit=1.32+.21*spread;
   const w=tall
     ? Math.min(W*1.744,Math.max(W,H*ratio,Math.min(W*1.38,heightLimit*H*ratio)))
     : Math.min(H*ratio*1.055,Math.max(W,H*ratio));
   const h=w/ratio;
   const room=Math.max(0,w*.75-W);
   const x=(W-w)/2-room*(tall?.134*read-.054*ramp(334,386,f):.064*read);
   const y=(H-h)*(tall?.505:.5+.294*ramp(333,383,f));
   return [x,y,w,h];
 }
 function paintDesk(img,bounds,t){
   const [x,y,w,h]=bounds;
   c.save();c.globalAlpha=t;
   if(x>.01||y>.01){
      // Extreme panoramas retain all the handwriting. Use only the soft
      // outer light for any overscan outside the original sensor.
      const s=Math.max(W/w,H/h)*1.09;
      c.save();c.filter='blur('+Math.max(14,Math.round(Math.min(W,H)*.038))+'px)';
      c.drawImage(img,(W-w*s)/2,(H-h*s)/2,w*s,h*s);c.restore();
   }
   if(x>.01||y>.01){
      // Feather only the outermost corners of extreme aspect ratios.
      // Keep all photographed details, page edges and projection geometry.
      if(!overscan){
        const plate=document.createElement('canvas');
        plate.width=canvas.width;plate.height=canvas.height;
        overscan=plate.getContext('2d');
        overscan.setTransform(plate.width/W,0,0,plate.height/H,0,0);
      }
      const m=overscan,bx=x>0;
      const g=m.createLinearGradient(x,y,x+(bx?w:0),y+(bx?0:h));
      g.addColorStop(0,'transparent');g.addColorStop(.065,'#000');
      g.addColorStop(.935,'#000');g.addColorStop(1,'transparent');
      m.clearRect(0,0,W,H);m.drawImage(img,x,y,w,h);
      m.save();m.globalCompositeOperation='destination-in';m.fillStyle=g;
      m.fillRect(0,0,W,H);m.restore();
      c.drawImage(m.canvas,0,0,W,H);
   }else c.drawImage(img,x,y,w,h);
   c.restore();
 }
 function outlet(){
    const camera=items[N-1].camera;
    const b=camera.getBoundingClientRect();
    const [x,y,width,top]=cameras[N-1].outlet;
    return {x:b.left+x*b.width,y:b.top+y*b.height,width:width*b.width,release:b.top+top*b.height-8,face:camera.querySelector('img'),b};
 }
 // The viewer may have already fired the sixth shutter. Hold its actual
 // paper, typography and exposure until the projected emulsion takes over.
 function letGo(){
    carry?.copy.remove();carry=null;
 }
 function takePrint(button,image){
    letGo();slot=null;
    const r=image.getBoundingClientRect(),cs=getComputedStyle(image);
    const w=parseFloat(cs.width),h=parseFloat(cs.height);
    const style=getComputedStyle(button);
    const base=new DOMMatrix().translate(r.left+r.width/2,r.top+r.height/2)
      .multiply(new DOMMatrix(style.transform==='none'?undefined:style.transform))
      .translate(-w/2,-h/2).scale(w,h);
    const local=new DOMMatrix().translate(parseFloat(style.paddingLeft),parseFloat(style.paddingTop)).scale(w,h);
    const copy=button.cloneNode(true);
    // Snapshot the five nodes only once. This keeps the small-screen
    // two-line title and desktop caption without a second set of styles.
    const originals=[button,...button.querySelectorAll('*')];
    const props=('display width height padding box-sizing background-color color box-shadow border-radius '+
      'font-family font-size line-height font-weight letter-spacing text-transform white-space '+
      'flex-direction align-items justify-content gap').split(' ');
    [copy,...copy.querySelectorAll('*')].forEach((node,i)=>{
       const source=getComputedStyle(originals[i]);
       for(const name of props)node.style.setProperty(name,source.getPropertyValue(name));
    });
    copy.inert=true;copy.setAttribute('aria-hidden','true');
    Object.assign(copy.style,{position:'absolute',left:'0',top:'0',margin:'0',maxWidth:'none',
       transformOrigin:'0 0',transform:base.multiply(local.inverse()).toString(),transition:'none',pointerEvents:'none'});
    canvas.after(copy);
    carry={copy,base,w,h,pad:parseFloat(style.paddingLeft),bottom:parseFloat(style.height)-h-parseFloat(style.paddingTop),
       caption:copy.querySelector('.caption')};
 }
 function emulsion(f,bounds){
    const [x,y,w,h]=bounds;
    const [ul,ur,lr,ll]=projected[gate].emulsion[f];
    // A local affine fit about the centre of the image, independent of
    // paper border width. Perspective itself comes from the Cycles frames.
    const a=(ur[0]-ul[0]+lr[0]-ll[0])*w/2,b=(ur[1]-ul[1]+lr[1]-ll[1])*h/2;
    const d=(ll[1]-ul[1]+lr[1]-ur[1])*h/2,g=(ll[0]-ul[0]+lr[0]-ur[0])*w/2;
    const cx=x+(ul[0]+ur[0]+ll[0]+lr[0])*w/4,cy=y+(ul[1]+ur[1]+ll[1]+lr[1])*h/4;
    return new DOMMatrix([a,b,g,d,cx-(a+g)/2,cy-(b+d)/2]);
 }
 function carriedPrint(front,frame,bounds){
    const {copy,base,w,h,pad,bottom,caption}=carry;
    const toRest=ramp(-3,12,frame);
    const lift=base.multiply(emulsion(0,bounds).inverse());
    const {a,b,c:skew,d,e,f}=lift;
    const m=new DOMMatrix([mix(a,1,toRest),mix(b,0,toRest),mix(skew,0,toRest),
       mix(d,1,toRest),mix(e,0,toRest),mix(f,0,toRest)]);
    c.save();
    c.fillStyle='rgba(42,24,17,'+(.68235*(1-ramp(-3,28,frame)))+')';c.fillRect(0,0,W,H);
    if(frame<10){
       const face=emulsion(Math.max(0,Math.round(frame)),bounds);
       if(!copy.isConnected)canvas.after(copy);
       // The responsive preview has a flexible footer. Bring its white
       // margin to the physical 5/85 and 18/85 proportions before revealing
       // the matte, keeping the content box pinned to the same four points.
       const u=ramp(-3,1,frame),edge=mix(pad,5*w/85,u),foot=mix(bottom,18*w/85,u);
       const local=new DOMMatrix().scale(1/w,1/h).translate(-edge,-edge);
       Object.assign(copy.style,{
         width:w+2*edge+'px',height:h+edge+foot+'px',padding:edge+'px '+edge+'px 0',
         transform:m.multiply(face).multiply(local).toString(),opacity:String(1-ramp(1,9,frame))
       });
       caption.style.opacity=String(1-ramp(-3,1.5,frame));
    }else copy.remove();
    c.transform(m.a,m.b,m.c,m.d,m.e,m.f);
    c.globalAlpha=ramp(.45,3,frame);
    c.shadowColor='rgba(51,21,12,'+(.29*(1-ramp(9,30,frame)))+')';
    c.shadowBlur=18;c.shadowOffsetY=13;
    c.drawImage(front,...bounds);c.restore();
 }
 function flight(front,frame,bounds){
    if(carry){carriedPrint(front,frame,bounds);return}
    const [x,y,w,h]=bounds;
    const [tl,tr,br,bl]=projected[gate][0][6];
    const pitch=Math.atan2((tr[1]-tl[1])*h,(tr[0]-tl[0])*w);
    const cw=Math.hypot((tr[0]-tl[0])*w,(tr[1]-tl[1])*h);
    const ch=Math.hypot((bl[0]-tl[0])*w,(bl[1]-tl[1])*h);
    const midX=x+(tl[0]+br[0])*.5*w,midY=y+(tl[1]+br[1])*.5*h;
    if(!slot)slot=outlet();
    const lift=ramp(-44,-24,frame);
    const release=ramp(-24,-19,frame);
    const flight=ramp(-19,12,frame);
    const startScale=Math.min(slot.width/cw,Math.max(14,slot.release-10)/ch,.86);
    const s=mix(startScale,1,flight);
    const rotation=mix(-pitch,0,flight);
    const feed=mix(slot.y,slot.release,release)+(.5-lift)*ch*startScale;
    const tx=mix(slot.x,midX,flight);
    const ty=mix(feed,midY,flight);
    c.save();
    const veil=.095*ramp(-23,10,frame);
    c.fillStyle='rgba(52,32,21,'+veil+')';c.fillRect(0,0,W,H);
    if(frame< -19){
      c.beginPath();c.rect(0,0,W,slot.y);c.clip();
    }
    c.translate(tx,ty);c.scale(s,s);c.rotate(rotation);
    c.shadowColor='rgba(51,21,12,'+(.29*(1-ramp(9,30,frame)))+')';
    c.shadowBlur=Math.min(26,12*s+5);c.shadowOffsetY=3+10*s;
    c.drawImage(front,x-midX,y-midY,w,h);c.restore();
    if(frame< -19&&slot.face.complete&&slot.face.naturalWidth){
       // The same transparent camera front that masks the original shutter.
       c.drawImage(slot.face,slot.b.left,slot.b.top,slot.b.width,slot.b.height);
    }
 }
 // Bridge an isolated damaged WebP using a neighbour in the same pass.
 // Keep the logical contact points and stop positions of the requested page.
 function nearby(id){
   const lo=id>=800?800:412,hi=id>=800?830:792;
   return [id-1,id+1,id-2,id+2].filter(k=>k>=lo&&k<=hi);
 }
 function recover(id){
   if(!rejected.has(id)||sample(id))return;
   const options=nearby(id).filter(k=>!rejected.has(k));
   if(!options.length){onLoss();return}
   for(const k of options)load(k);
 }
 function sample(id){
   if(cache.has(id))return cache.get(id);
   if(!rejected.has(id))return;
   for(const k of nearby(id))if(cache.has(k))return cache.get(k);
 }
 function ready(n){
    return (n>=31||!!sample(800+n)) && (n<12||!!sample(400+n));
 }
 function paint(){
   pendingDraw=0;
   if(!visible)return;
   let f=target,n=Math.max(0,Math.round(f));
   if(!ready(n)){
     let nearest=-1;
     for(let d=1;d<=8&&nearest<0;d++){
       for(const k of [n-d*heading,n+d*heading])if(k>=0&&k<=392&&ready(k)){nearest=k;break}
     }
     if(nearest<0||Math.abs(painted-f)<=Math.abs(nearest-n))return;
     n=nearest;f=n;
   }
   if(painted===f)return;
   // After the physical print lands, one integer frame is one exposure.
   // Sub-frame input still updates the playhead without redrawing a 4K canvas.
   const refresh=n<=30||Math.round(painted)!==n;
   const bounds=box(n<=30?f:n);
   if(refresh){
     c.clearRect(0,0,W,H);
     if(n<=30)flight(sample(800+n),f,bounds);
     if(n>=12)paintDesk(sample(400+n),bounds,ramp(12,30,f));
   }
   bridge=null;painted=f;canvas.dataset.frame=String(f);canvas.dataset.gate=gate;
   if(refresh)onFrame(n<=30?f:n,bounds,projected[gate]);
   if(breezeGate||f>=391.94)wind();
 }
 function request(){if(!pendingDraw&&visible)pendingDraw=requestAnimationFrame(paint)}
 function show(f,force=false){
   visible=true;
   if(!gate||force)layout();
   if(f!==target)heading=f>target?1:-1;
   target=f;
   if(priority!==null&&cache.has(priority))priority=null;
   if(carry&&(f< -4||f>35))letGo();
   if(force||painted!==f)paint();
   demand();
 }
 function hide(){
   if(!visible)return;
   visible=false;slot=null;letGo();target=-46;painted=-100;bridge=null;overscan=null;priority=null;
   stopWind(true);freeze();c.clearRect(0,0,W,H);
 }
 function prepare(f=0){
   if(!gate)layout();
   warmed=true;
   priority=key(f);demand();
 }
 function clear(){
   hide();freeze();warmed=false;priority=null;gate='';epoch++;
   cache.clear();pending.clear();rejected.clear();losses=0;
 }
 document.addEventListener('visibilitychange',()=>{demand();wind()});
 navigator.connection?.addEventListener?.('change',wind);
 return {show,hide,prepare,layout,clear,box,
   takePrint,
   has(f){return ready(Math.max(0,Math.round(f)))},
   current(){return painted}};
}
