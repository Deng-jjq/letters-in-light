// The master film contains no visitor data. This pass follows the evaluated
// vertices of the actual Blender mesh, including the reverse during turns.
// Draw only edited paper. Holdouts protect the old letter, folds and ribbon.
import * as T from 'three';
import * as inks from './stock.js';
import gates from './public/layers/gates.json';
const {W,H,radians,clamp,changed}=inks;
const count=18*9,segments=44;
const start=f=>(Math.floor((f-213)/segments)-1)*2;
const seek=(f,i)=>((f-213)*4+i-start(f))*count*3;
const faces=f=>Array.from({length:4},(_,j)=>start(f)+j).filter(i=>i>=0&&i<8);
const altered=f=>f>=213&&f<=431&&faces(f).some(changed);
const frameSlot=f=>Math.floor((f-213)/22);
const valid=gate=>gate==='tall'?'tall':'take';
async function track(gate){
 const res=await fetch('/s/layers/fold-'+gate+'.dat');
 if(!res.ok)throw Error('Paper path unavailable');
 const source=new Uint16Array(await res.arrayBuffer());
 if(source.length!==219*1944)throw Error('Incomplete paper path');
 return Float32Array.from(source,x=>(x-16000)/30000);
}
function quadAt(data,f,i,it){
 const at=seek(f,i);
 const angle=radians(it.a),cos=Math.cos(angle),sin=Math.sin(angle);
 const asset=inks.stock(it.key);
 const bw=it.w/2,bh=bw*asset.h/asset.w;
 return [[-bw,-bh],[bw,-bh],[bw,bh],[-bw,bh]].map(([dx,dy])=>{
   const u=clamp((it.x+cos*dx-sin*dy)/W)*17,v=(1-clamp((it.y+sin*dx+cos*dy)/H))*8;
   const a=Math.min(16,Math.floor(u)),b=Math.min(7,Math.floor(v)),l=u-a,r=v-b;
   const n=at+3*(b*18+a);
   return [n,n+1].map(k=>(1-r)*((1-l)*data[k]+l*data[k+3])+r*((1-l)*data[k+54]+l*data[k+57]));
 });
}
function grid(){
 const g=new T.BufferGeometry(),uv=[],ix=[];
 for(let j=0;j<9;j++)for(let i=0;i<18;i++){
   uv.push(i/17,j/8);const a=j*18+i;
   if(i<17&&j<8)ix.push(a,a+1,a+19,a,a+19,a+18);
 }
 g.setIndex(ix);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage));
 return g;
}
function projection(paper){
 const layer=document.createElement('canvas');layer.setAttribute('aria-hidden','true');layer.hidden=true;
 Object.assign(layer.style,{position:'absolute',pointerEvents:'none',maxWidth:'none',maxHeight:'none'});
 const gl=new T.WebGLRenderer({canvas:layer,alpha:true,antialias:true,powerPreference:'low-power'});
 paper.after(layer);
 const stage=new T.Scene(),cam=new T.Camera(),lamp={value:null},tile={value:new T.Vector4()},resolution={value:new T.Vector2()},maps=[],lights=new Map();
 const slots=Array.from({length:4},()=>{
    const mat=new T.ShaderMaterial({
      uniforms:{lamp,tile,resolution,ink:{value:null},show:{value:0}},
      vertexShader:`
       varying vec2 paperUV;
       void main(){
         float d=position.z;
         paperUV=uv;
         gl_Position=vec4(2.*position.x-1.,1.-2.*position.y,d-.60,1.)*d;
       }`,
      fragmentShader:`
       varying vec2 paperUV;
       uniform sampler2D lamp;
       uniform sampler2D ink;
       uniform vec2 resolution;
       uniform vec4 tile;
       uniform float show;
       void main(){
         vec2 point=gl_FragCoord.xy/resolution;
         vec2 p=(tile.xy+clamp(point,vec2(.0015),vec2(.9985)))*tile.zw;
         float light=texture2D(lamp,p).r;
         if (show<.5 || light<.25){gl_FragColor=vec4(0.);return;}
         vec3 art=texture2D(ink,paperUV).rgb;
         // All textures are display-referred, as is the photographic master.
         float illumination=clamp(light,.66,1.)/.966;
         vec3 tint=vec3(1.0,.998,.99);
         gl_FragColor=vec4(art*tint*illumination,1.);
       }`
    });
    const obj=new T.Mesh(grid(),mat);obj.frustumCulled=false;stage.add(obj);return obj;
 });
 function apply(data,frame,sun){
   const {gate,f,bounds:[x,y,w,h]}=frame;
   const {cols}=gates[gate],rows=Math.ceil(22/cols),id=(f-213)%22;
   if(!lights.has(sun)){
      const sheet=new T.Texture(sun);sheet.minFilter=T.LinearFilter;sheet.generateMipmaps=false;
      sheet.needsUpdate=true;lights.set(sun,sheet);
      if(lights.size>4){const prev=lights.keys().next().value;lights.get(prev).dispose();lights.delete(prev)}
   }
   lamp.value=lights.get(sun);
   tile.value.set(id%cols,rows-1-Math.floor(id/cols),1/cols,1/rows);
   const scale=Math.min(devicePixelRatio||1,2,Math.sqrt(5000000/(w*h)));
   const px=Math.round(w*scale),py=Math.round(h*scale);
   if(layer.width!==px||layer.height!==py)gl.setSize(px,py,false);
   resolution.value.set(px,py);
   Object.assign(layer.style,{top:y+'px',left:x+'px',width:w+'px',height:h+'px'});
   for(const [j,m] of slots.entries()){
      const n=start(f)+j;
      if(n<0||n>=8){m.visible=false;continue}
      m.visible=true;
      const attr=m.geometry.attributes.position;
      const at=seek(f,n);attr.array.set(data.subarray(at,at+count*3));attr.needsUpdate=true;
      const u=m.material.uniforms;
      u.show.value=+changed(n);
      if(u.show.value){
        if(!maps[n]){
          maps[n]=new T.CanvasTexture(inks.paint(n));maps[n].anisotropy=2;
        }
        u.ink.value=maps[n];
      }else u.ink.value=null;
   }
   gl.render(stage,cam);layer.hidden=false;
 }
 function clear(){
    for(const tex of maps)tex?.dispose();maps.length=0;inks.freeProofs();
 }
 return {apply,hide(){layer.hidden=true},clear};
}
export function project(view,story){
 const reel=document.getElementById('paperScene');
 const ready={},loading={},lamps=new Map(),pending=new Map();
 let frame,renderer,last,need=true,failed=false;
 const oldFrame=view.deskFrame,oldLeave=view.leaveDesk;
 function miss(error){
    if(failed)return;
    console.warn('The flat journal is still available.',error.message);failed=true;
    renderer?.hide();
 }
 function prepare(gate=valid(reel.dataset.gate)){
   if(failed||!inks.hasEdits())return;
   if(!loading[gate]){
     loading[gate]=Promise.all([track(gate),inks.getReady()]).then(([data])=>{
       ready[gate]=data;
       if(frame?.gate===gate){present();story.retarget()}
     }).catch(miss);
   }
   const slot=frame&&altered(frame.f)?frameSlot(frame.f):1;
   for(const n of [slot,slot+1,slot-1]){
     if(n<0||n>9)continue;
     const key=gate+n;
     if(!pending.has(key))pending.set(key,inks.picture(inks.layerURL('lamp-'+gate+'-'+n)).then(img=>{
       lamps.set(key,img);
       if(frame?.gate===gate&&frameSlot(frame.f)===n){present();story.retarget()}
     }).catch(miss));
   }
 }
 function present(){
   if(!frame||!altered(frame.f)||failed){last=null;renderer?.hide();return}
   const {f,gate,bounds}=frame,tag=[f,gate,...bounds].join(':');
   if(!need&&last===tag)return;
   prepare(gate);
   const data=ready[gate],source=lamps.get(gate+frameSlot(f));
   if(!source||!data){last=null;renderer?.hide();return}
   try{
     if(!renderer)renderer=projection(reel);
     if(need){renderer.clear();need=false}
     renderer.apply(data,frame,source);last=tag;
   }catch(e){miss(e)}
 }
 function refresh(){present();story.retarget()}
 view.customTargets=(f,make)=>{
    if(!frame||frame.f!==f||!altered(f)||failed||!ready[frame.gate]||!last)return false;
    const first=(f-256)/22;
    if(first<0||first>6||!Number.isInteger(first))return false;
    for(const side of [first,first+1]){
       for(const record of inks.contents[side]){
          const type=inks.stock(record.key);if(!type||type.kind!=='照片')continue;
          const quad=quadAt(ready[frame.gate],f,side,record);
          make(quad,'阅读《'+type.name+'》',()=>type.story==null?view.ownPhoto(record.key):story.read(type.story));
       }
    }
    return true;
 };
 view.deskFrame=(f,bounds)=>{
   oldFrame?.(f,bounds);const gate=valid(reel.dataset.gate);
   frame={f:Math.round(f),bounds,gate};present();
   if(f>=175&&f<433&&inks.hasEdits()&&!loading[gate])prepare(gate);
 };
 view.leaveDesk=()=>{oldLeave?.();frame=last=null;renderer?.hide()};
 return {prepare,refresh,dirty(){need=true;prepare()}};
}
