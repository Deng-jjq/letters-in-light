// The live dial and the physical collar share a centre, a radius and a stop.
// Three orthographic passes of one metal surface change the light as it turns.
// Keep the notes in the same visual register as the film title.
const subtitle=document.createElement('small');
subtitle.id='subtitle';
$('h1').after(subtitle);
$('.controls').append($('.count'));
const tabletop=(()=>{
 const origins={take:[-.74,1.27,1.14],tall:[-.54,1.51,1.08]};
 const plates=[900,914,925];
 let type='',frames=[],generation=0,last=-1;
 function load(){
    const which=small?'tall':'take';
    if(type!==which){
       type=which;frames=[];last=-1;generation++;delete stage.dataset.metal;
    }
    if(frames.length||(lead&&scrollY<lead*.38))return;
    const token=generation;
    frames=(navigator.connection?.saveData?plates.slice(0,1):plates).map((n,i)=>{
      const source='film/'+type+'/'+String(n).padStart(4,'0')+'.webp';
      const img=new Image();img.decoding='async';
      img.fetchPriority=i?'low':'high';
      img.onload=()=>{if(token===generation)render(pos,true)};
      img.src=typeof windowReel!=='undefined'?windowReel[source]:source+'?v=__WINDOW_REV__';
      return img;
    });
 }
 function render(index,force=false){
    const q=Math.round(clamp(index/(N-1))*100);
    if(!force&&q===last)return;
    last=q;
    const c=disc,[x,y,w]=origins[type];
    const draw=(img,t=1)=>{
      c.globalAlpha=t;
      c.drawImage(img,CX+x*R,CY-y*R,w*R,w*R*img.naturalHeight/img.naturalWidth);
    };
    const ready=i=>frames[i]?.complete&&frames[i].naturalWidth;
    c.save();
    c.fillStyle='#f3e5d7';c.fillRect(0,0,W,H);
    if(ready(0)){
      const half=q>50?1:0;
      draw(ready(half)?frames[half]:frames[0]);
      if(ready(half+1))draw(frames[half+1],(q-half*50)/50);
      stage.dataset.metal=type;
    }else{
      c.beginPath();c.arc(CX,CY,R,0,2*Math.PI);
      c.fillStyle='#ebcfc4';c.fill();c.strokeStyle='#af7b54';c.stroke();
    }
    c.restore();
 }
 return {load,render};
})();
function drawDisc(){
 tabletop.load();tabletop.render(pos,true);
 // Rest the accessories on the inner face, clear of the engraved numbers.
 items.forEach(({props},i)=>props.forEach((p,k)=>{
    const [,x,y,,size]=cameras[i].acc[k];
    const dx=IW*(small?clamp(x,-.55,.55):x);
    const row=CY-Math.sqrt(Math.max(0,(R-116*scale)**2-dx*dx));
    const intended=CY-RI+(small&&Math.abs(y)<.23?Math.sign(y)*.28:y)*IW;
    const lift=y<0?clamp(row+IW*size*.39+5-intended,0,Math.max(0,CY-RI-IW*(small?.205:.145)-intended)):0;
    p.style.translate='0px '+lift+'px';
 }));
 stage.style.setProperty('--axis-y',CY+'px');
 stage.style.setProperty('--pointer',Math.max(12,18*scale)+'px');
}
function paint(a){
 if(prevAngle===a)return;prevAngle=a;
 tabletop.render(pos);
 const c=ring,s=scale;
 c.clearRect(0,0,W,H);c.save();c.translate(CX,CY);c.rotate(a);
 const range=R-114*s;
 const start=-Math.asin(Math.min(1,(CX+30)/range))-a,stop=Math.asin(Math.min(1,(W-CX+30)/range))-a;
 // Preserve the original angular positions and the physical 12-mark period.
 const unit=delta/60;
 for(let t=0;t<4;t++){
   const stride=t===0?4.3*s/R:unit;
   c.lineWidth=(t===0?1.55:t===1?1:1.7)*s;
   c.strokeStyle=['#60361985','#6642259e','#55321adc','#9f3f37'][t];
   c.beginPath();
   for(let j=Math.floor(start/stride);j<=Math.ceil(stop/stride);j++){
     if(t&&t!==(j%60===0?3:j%5===0?2:1))continue;
     const x=Math.sin(j*stride),y=-Math.cos(j*stride);
     const r1=R-(t?25:4)*s,r2=R-[18,33,42,44][t]*s;
     c.moveTo(x*r1,y*r1);c.lineTo(x*r2,y*r2);
   }c.stroke();
 }
 const values=['2.8','4','5.6','8','11','16','22','∞','1.2','1.4','1.8','2'];
 c.textAlign='center';c.textBaseline='middle';
 c.shadowBlur=.55*s;c.shadowOffsetY=.72*s;c.shadowColor='rgba(255,252,229,.77)';
 for(let k=Math.floor(start/(unit*5));k<=Math.ceil(stop/(unit*5));k++){
   c.save();c.rotate(k*unit*5);
   c.fillStyle=k%12?'#60412edd':'#943b2c';c.font='600 '+Math.max(11,19*s)+'px Barlow,sans-serif';
   c.fillText(values[(k%12+12)%12],0,-R+60*s);c.restore()
 }
 const text='LETTERS IN LIGHT   ·   MEMORY LENS   ·   35 MM   ·   ';
 c.font='600 '+Math.max(9,12*s)+'px Barlow,sans-serif';c.fillStyle='#81523cad';
 const spacing=10.6*s/(R-100*s);
 for(let j=Math.floor(start/spacing);j<=Math.ceil(stop/spacing);j++){
   const ch=text[((j%text.length)+text.length)%text.length];if(ch===' ')continue;
   c.save();c.rotate(j*spacing);c.fillText(ch,0,-R+101*s);c.restore();
 }
 c.restore();blades.setAttribute('transform','rotate('+a*3/rad+' 22 22)');
}

