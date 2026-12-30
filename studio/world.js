// Real-time, Z-up, one world unit = 1 mm. Each object keeps its own surface
// samples from Cycles. Visibility is tested in the calibrated orthographic
// cameras, not screen space, so obscured parts cannot bleed into a new view.
import * as T from 'three';
import {corners} from './display.js';
const root='/s/world/';
const rad=Math.PI/180;
const vertex=`
varying vec3 p;
varying vec3 v;
uniform float seconds;
void main(){
  p=position;
  vec3 q=p;
  #ifdef CLOTH
    float w=pow(max(0.,1.-p.z/610.),1.9);
    q.x+=w*(5.7*sin(seconds*.59+p.x*.008)+2.2*cos(seconds*1.02+p.y*.032));
    q.y+=w*(7.7*sin(seconds*.79+p.x*.016)+1.7*cos(seconds*1.4+p.x*.022));
    q.z+=w*1.6*sin(seconds*.85+p.x*.019);
    // The original film stops below the heading. Continue these actual
    // folds up behind the pelmet when the visitor pulls back above it.
    q.z+=464.*pow(max(0.,(p.z-289.)/281.),1.4);
  #endif
  #ifdef PETALS
    float free=smoothstep(91.,176.,p.z)*smoothstep(7.,48.,length(p.xy-vec2(157.,64.)));
    q.x+=free*(1.82*sin(seconds*.89+p.x*.015)+.76*sin(seconds*.53+p.y*.032));
    q.z+=free*1.2*sin(seconds*.86+p.x*.013);
  #endif
  v=(modelViewMatrix*vec4(q,1.)).xyz;
  gl_Position=projectionMatrix*vec4(v,1.);
}`;
const frag=`
uniform sampler2D atlas;
uniform vec3 ctr;
uniform float mm;
uniform float ratio;
uniform vec2 cells;
uniform mat3 projectors[NV];
uniform float seconds;
uniform float focus;
varying vec3 p;
varying vec3 v;

vec2 coord(vec3 r,int i){
  vec2 tile=vec2(mod(float(i),cells.x),cells.y-1.-floor(float(i)/cells.x));
  return (tile+r.xy*vec2(1.,ratio)+.5)/cells;
}
void main(){
 vec3 q=(p-ctr)/mm;
 vec3 toEye=normalize(cameraPosition-p);
 vec3 color;
 float defocus=abs(length(v)-focus)/max(65.,length(v));
 #if NV == 1
   vec3 R=q*projectors[0];
   vec2 st=coord(R,0);
   #ifdef DESK
     st=clamp(st,vec2(.007,.011),vec2(.993,.975));
   #endif
   #ifdef SASH
     st.y=clamp(st.y,.08,.976);
   #endif
   vec4 s=texture2D(atlas,st,clamp(defocus*3.-.5,0.,1.35));
   color=s.rgb;
   if(s.a<.05)color=vec3(.48,.365,.265);
   #ifdef DESK
     float shade=1.-smoothstep(5.,105.,-p.z)*.56;
     color*=shade*(1.+.017*sin(p.x*.046+seconds*.9)*sin(p.y*.062+p.x*.012-seconds*.16));
   #endif
   #ifdef CLOTH
     color=mix(vec3(.884,.827,.762),color,.83);
     color*=(1.012+.013*sin(1.2*seconds+p.x*.038))*(1.-.22*smoothstep(475.,556.,p.z));
   #endif
 #else
   vec3 n=normalize(cross(dFdx(p),dFdy(p)));
   float best=-1e4;
   vec3 fallback=vec3(.51,.41,.33);
   float sum=0.;
   vec3 result=vec3(0.);
   for(int i=0;i<NV;++i){
     mat3 frame=projectors[i];
     vec3 R=q*frame;
     vec2 st=coord(R,i);
     vec4 s=texture2D(atlas,st);
     float align=dot(toEye,frame[2]);
     float lit=dot(n,frame[2]);
     float error=abs(s.a*255.-137.-184.*R.z);
     float present=step(.012,s.a);
     float occ=(1.-smoothstep(1.,3.55,error))*present;
     float denom=max(.0,align+.25);
     float w=pow(denom*.8,10.)*max(lit,.03)*occ;
     sum+=w;result+=w*s.rgb;
     float score=(lit*.28+align*.61-.035*error);
     if(score>best&&present>.5){best=score;fallback=s.rgb;}
   }
   color=mix(fallback,result/max(.0000001,sum),smoothstep(.0000001,.000022,sum));
   #ifdef PETALS
     if(p.z<115.)color=mix(color,vec3(.84,.745,.643),.058);
   #endif
 #endif
 gl_FragColor=vec4(color,1.);
}
`;

async function request(name,as){
  const r=await fetch(root+name);
  if(!r.ok)throw new Error('Missing surface '+name);
  return r[as]();
}
const lensTargets={
  wide:[221,-41,45,14,28,846,41],phone:[244,-34,58,44,42,605,47],
  iris:[4,-5,63,18,14,335,50],
  book:[133,-128,13,-6,67,385,50],
  radio:[427,-25,52,-27,18,351,50],
  flowers:[152,68,110,-6,11,345,50],
  pen:[373,-154,10,7,61,271,52],
};
export const frameFor=(subject,tall,aspect)=>{
  const t=lensTargets[subject==='wide'&&tall?'phone':subject].slice();
  if(subject==='wide'){
    if(tall){
      const blend=Math.min(1,Math.max(0,(aspect-.54)/.37));
      t.forEach((value,i)=>t[i]=value+(lensTargets.wide[i]-value)*blend);
    }else t[5]=Math.max(806,475*aspect);
  } else if(tall){
    t[5]=({book:236,radio:224,iris:222,flowers:224,pen:176})[subject];
    if(subject==='radio'){t[2]=30;t[3]=-14.6}
  } else t[5]=Math.max(t[5],t[5]*aspect/1.72);
  return t;
};
// Reproduce the physical sensor at both ends of every move, including the
// off-axis crop used for vertical film and the overscan of the desktop.
// Pose = target, azimuth, elevation, width (mm), lens, shift x/y, roll.
export function gatePose(destination,box){
  let p,sensor=36,shiftX=0,shiftY=0,roll=0;
  const a=innerWidth/innerHeight;
  if(destination==='arrive'){
    const tall=innerWidth<=innerHeight;
    p=tall?[75,-39,62,8,31,410,44]:lensTargets.wide.slice();
    const aspect=tall?960/1706:1.6;
    const w=Math.max(innerWidth,innerHeight*aspect),h=w/aspect;
    box=[(innerWidth-w)/2,(innerHeight-h)/2,w,h];
  }else if(destination==='iris'){
    // motion/track.py and portrait.py on frame 176, the first clean
    // three-quarter view after the journal, before the macro push.
    const tall=a<=1;
    p=[22.09633,-18.1844,56.56136,28.84972,10.38401,314.97185,48];
    if(tall){p[5]=221.75348;p[6]=68.17773;shiftX=.04386;shiftY=-.02618}
  }else{
    const tall=a<1.125;sensor=48;
    if(destination==='radio')p=tall?[448,-26,30,-14.6,11.2,224,55]:[448,-26,43,-20.8,11.2,309,55];
    else {
      p=tall?[143.7764,-123.6671,29.8,3.87731,57.91436,258,48]:
             [140.5118,-126.5506,29.8,3.87731,67.65465,462,48];
      roll=-2.7314;
    }
  }
  if(!box)return [...p,0,0,roll];
  const [x,y,w,h]=box,gain=w*36/(sensor*innerWidth);
  p[5]/=gain;p[6]*=gain;
  return [...p,(x+w*(.5+shiftX))/innerWidth-.5,(y+h*.5+w*shiftY-innerHeight*.5)/innerWidth,roll];
}
export function posePoint(pt){
 const [cx,cy,cz,az,el,span,lens]=pt,dist=span*lens/36;
 const x=Math.sin(rad*az)*Math.cos(rad*el),y=-Math.cos(rad*az)*Math.cos(rad*el),z=Math.sin(rad*el);
 return [cx+dist*x,cy+dist*y,cz+dist*z];
}
export async function makeWorld(canvas,progress){
 const device=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
 if(!device)throw Error('WEBGL_UNAVAILABLE');
 const renderer=new T.WebGLRenderer({canvas,context:device,alpha:false,antialias:true,stencil:false});
 renderer.setClearColor(0xb69878,1);renderer.autoClear=true;
 const room=new T.Scene(),camera=new T.PerspectiveCamera(45,1,3,5200);
 camera.up.set(0,0,1);
 const pointer=new T.Vector2(),ray=new T.Raycaster();
 const meshes=[],hit=[],tex=new T.TextureLoader();
 const data=await request('map.json','json');
 const compact=Math.min(innerWidth,innerHeight)<550||renderer.capabilities.maxTextureSize<4096||navigator.deviceMemory<5;
 let done=0;
 const time={value:0},focus={value:600};
 const resources=[];
 await Promise.all(Object.entries(data).map(async ([name,c])=>{
   const d=c.axes.length,rows=Math.ceil(d/c.cols);
   const small=compact&&Math.max(c.rx*c.cols,c.ry*rows)>2048;
   const [texture,file]=await Promise.all([
     tex.loadAsync(root+name+(small?'-s':'')+'.webp'), c.n?request(name+'.dat','arrayBuffer'):null
   ]);
   texture.generateMipmaps=true;
   texture.minFilter=T.LinearMipmapLinearFilter;
   texture.anisotropy=name==='desk'||name==='book'?4:1;
   texture.colorSpace=T.NoColorSpace;
   resources.push(texture);
   let geo,mat;
   if(!file){
     const sky=new T.PlaneGeometry(5700,2730);
     sky.rotateX(Math.PI/2);sky.translate(20,855,255);
     geo=sky;
     mat=new T.ShaderMaterial({uniforms:{view:{value:texture}},
       vertexShader:'varying vec2 st; void main(){st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
       fragmentShader:'varying vec2 st; uniform sampler2D view; void main(){gl_FragColor=vec4(texture2D(view,st*vec2(.93,.83)+vec2(.025,.03),1.62).rgb*1.06,1.);}',
       side:T.DoubleSide});
   } else {
     geo=new T.BufferGeometry();
     const compressed=new Uint16Array(file,0,3*c.n),verts=new Float32Array(3*c.n);
     for(let k=0;k<verts.length;k++)verts[k]=compressed[k]*c.step[k%3]+c.min[k%3];
     geo.setAttribute('position',new T.BufferAttribute(verts,3));
     const idx=c.n>65534?new Uint32Array(file,6*c.n):new Uint16Array(file,6*c.n);
     geo.setIndex(new T.BufferAttribute(idx,1));geo.computeBoundingSphere();
     const defines={NV:d};
     if(name==='desk')defines.DESK=1;
     if(name==='air')defines.CLOTH=1;
     if(name==='flowers')defines.PETALS=1;
     if(name==='wall')defines.SASH=1;
     mat=new T.ShaderMaterial({defines,uniforms:{
       atlas:{value:texture},ctr:{value:new T.Vector3(...c.centre)},mm:{value:c.width},
       ratio:{value:c.rx/c.ry},cells:{value:new T.Vector2(c.cols,rows)},
       projectors:{value:c.axes.map(m=>new T.Matrix3().fromArray(m.flat()))},seconds:time,focus
     },vertexShader:vertex,fragmentShader:frag,side:T.DoubleSide});
   }
   const mesh=new T.Mesh(geo,mat);mesh.name=name;meshes.push(mesh);room.add(mesh);
   if(['book','iris','radio','flowers','pen'].includes(name))hit.push(mesh);
   progress(++done/Object.keys(data).length);
 }));
 // Put the display on the radio itself so the knobs, flowers and book can
 // pass in front of it and the glass foreshortens naturally when exploring.
 const panel=document.getElementById('stationLCD');
 const surface=new T.CanvasTexture(panel);
 surface.colorSpace=T.SRGBColorSpace;surface.anisotropy=4;
 const face=new T.BufferGeometry();
 face.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3));
 face.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));
 face.setIndex([0,2,1,0,3,2]);
 const screen=new T.Mesh(face,new T.MeshBasicMaterial({map:surface,toneMapped:false,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 room.add(screen);meshes.push(screen);resources.push(surface);
 let revision=0,aspect=1;
 function resize(){
   const w=innerWidth,h=innerHeight;
   aspect=w/h;
   renderer.setPixelRatio(Math.min(2,devicePixelRatio||1,(compact?1550:2290)/Math.max(w,h)));
   renderer.setSize(w,h,false);
 }
 resize();
 function draw(pose,seconds){
   if(panel.revision!==revision){surface.needsUpdate=true;revision=panel.revision}
   const dist=pose[5]*pose[6]/36;focus.value=dist;time.value=seconds;
   camera.aspect=aspect;
   camera.fov=2*Math.atan(18/(pose[6]*aspect))/rad;
   camera.position.set(...posePoint(pose));camera.lookAt(...pose.slice(0,3));
   if(pose[9])camera.rotateZ(rad*pose[9]);
   camera.updateProjectionMatrix();
   if(pose[7]||pose[8]){
     camera.projectionMatrix.elements[8]-=2*(pose[7]||0);
     camera.projectionMatrix.elements[9]+=2*(pose[8]||0)*aspect;
     camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
   }
   renderer.render(room,camera);
 }
 function pick(x,y){
   pointer.set(x/innerWidth*2-1,1-y/innerHeight*2);
   ray.setFromCamera(pointer,camera);
   return ray.intersectObjects(hit,false)[0]?.object.name||'';
 }
 function project(at){
   const p=new T.Vector3(...at).project(camera);
   return [(p.x+1)*innerWidth*.5,(1-p.y)*innerHeight*.5];
 }
 function dispose(){
   for(const mesh of meshes){mesh.material.dispose();mesh.geometry.dispose();}
   resources.forEach(t=>t.dispose());renderer.dispose();
 }
 return {resize,draw,pick,project,dispose};
}
