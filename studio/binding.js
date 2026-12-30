// A right-bound, four-spread insert. Width of a sheet = 1. In this space the
// board on the left stays on the desk. Camera/lighting use Z as the vertical.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {paint,layerURL,picture,clamp,W,H} from './stock.js';
import plates from './public/layers/poses.json';

const h=H/W,spine=.009,pi=Math.PI,steps=64,rows=12;
const ease=x=>x*x*(3-2*x);
const lerp=(x,y,t)=>x+(y-x)*t;
function spring(v){
  return {v,rate:0,to:v,jump(x){this.to=this.v=x;this.rate=0},
    update(dt,k,instant){
      const gap=this.v-this.to,speed=this.rate+gap*k,decay=Math.exp(-dt*k);
      this.rate=(this.rate-speed*k*dt)*decay;
      this.v=this.to+(gap+dt*speed)*decay;
      if(instant||(Math.abs(this.to-this.v)<.00015&&Math.abs(this.rate)<.0015)){
        this.jump(this.to);return false;
      }
      return true;
    }
  };
}
function tabFace(i){
  const canvas=document.createElement('canvas');canvas.width=196;canvas.height=234;
  const c=canvas.getContext('2d');
  c.fillStyle=['#db928d','#adc1a8','#e3b980','#98afbd'][i]; c.beginPath();c.roundRect(2,2,192,230,15);c.fill();
  c.strokeStyle='rgba(255,249,225,.7)';c.lineWidth=2;c.setLineDash([5,4]);c.strokeRect(10,11,176,200);
  c.fillStyle='#553932';c.textAlign='center';c.font='600 58px Georgia';c.fillText('0'+(4+i),98,83);
  c.beginPath();c.arc(98,105,4,0,pi*2);c.fill();
  return canvas;
}
function contact(){
  const c=document.createElement('canvas');c.width=440;c.height=580;
  const g=c.getContext('2d');
  for(const b of [22,9]){
    g.shadowColor='#2b1409b0';g.shadowBlur=b;g.shadowOffsetX=1;g.shadowOffsetY=9;
    g.fillStyle='#2b1409';g.fillRect(33,34,374,512);
  }
  return c;
}
// Each row conserves its length. Neighbouring rows lag the gripped corner;
// the page and its complete emulsion share UVs on the same pair of surfaces.
function flexible(verso){
  const g=new T.BufferGeometry(),points=new Float32Array((steps+1)*(rows+1)*3),uv=[],indices=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=steps;i++){
    const k=j*(steps+1)+i;
    uv.push(verso?i/steps:1-i/steps,j/rows);
    if(j<rows&&i<steps){
      const b=k+1,c=k+steps+1,d=c+1;
      if(verso)indices.push(k,b,d,k,d,c);else indices.push(k,c,d,k,d,b);
    }
  }
  g.setIndex(indices);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('position',new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage));
  return g;
}
function bend(leaf,q,fan,fanGoal){
  const tag=[q,fan,fanGoal,leaf.tip].join(',');
  if(tag===leaf.last)return;
  leaf.last=tag;
  const {a,b,j}=leaf,pa=a.geometry.attributes.position,pb=b.geometry.attributes.position;
  for(let r=0;r<=rows;r++){
    const y=(r/rows-.5)*h;
    const progress=clamp(q+q*(1-q)*(r/rows-.5)*leaf.tip*.37);
    let x=(progress*2-1)*spine,z=lerp(.012+.011*(4-j),.010+.011*j,progress);
    let theta=0;
    for(let i=0;i<=steps;i++){
      const s=clamp((i-.5)/steps);
      theta=pi*ease(clamp(1.45*progress-.45*(1-s)));
      // A little camber in a resting leaf and a nearly straight fanned sheet.
      theta+=.075*(1-2*progress)*Math.cos(s*pi)*Math.exp(-2.55*s);
      theta=lerp(theta,fanGoal+.094*Math.cos(s*pi),fan);
      const sin=Math.sin(theta),cos=Math.cos(theta);
      if(i){x-=cos/steps;z+=sin/steps}
      const n=r*(steps+1)+i;
      pa.setXYZ(n,x+.0016*sin,y,z+.0016*cos);
      pb.setXYZ(n,x-.0016*sin,y,z-.0016*cos);
      // Pin the flag to a vertex of the curling paper rather than to a timer.
      if(r===rows&&i===Math.round((.77-(j-1)*.177)*steps)){
        leaf.tab.position.set(x,y+.018,z);leaf.tab.rotation.y=theta;
      }
    }
  }
  for(const page of [a,b]){
    page.geometry.attributes.position.needsUpdate=true;
    page.geometry.computeVertexNormals();page.geometry.computeBoundingSphere();
  }
}
export async function bindBook(canvas){
 const [slab,cloth,shade]=await Promise.all(['desktop','linen','shade'].map(k=>picture(layerURL(k))));
 const ctx=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:false,powerPreference:'low-power'});
 if(!ctx)throw new Error('WebGL2 unavailable');
 const gl=new T.WebGLRenderer({canvas,context:ctx,antialias:true,alpha:false});
 gl.toneMapping=T.NoToneMapping;
 gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
 const cam=new T.PerspectiveCamera(35,1,.05,32),scene=new T.Scene();
 scene.background=new T.Color(0x986a47);
 const hw=Math.min(4,gl.capabilities.getMaxAnisotropy());
 const textures=new Set(),all=[],surfaces=[],images=[],leaves=[];
 function texture(source,flip=false){
   const tex=new T.Texture(source);
   tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=hw;
   if(flip){tex.repeat.x=-1;tex.offset.x=1}
   tex.needsUpdate=true;textures.add(tex);return tex;
 }
 const wood=texture(slab);
 wood.wrapS=wood.wrapT=T.MirroredRepeatWrapping;
 const tx=42/(3.62*slab.width/slab.height),ty=42/3.62;
 wood.repeat.set(tx,ty);wood.offset.set((1-tx)/2,(1-ty)/2);
 const lightprint=texture(shade);lightprint.wrapS=lightprint.wrapT=T.MirroredRepeatWrapping;
 lightprint.colorSpace=T.NoColorSpace;
 const material=(color,map=null)=>new T.MeshLambertMaterial({color,map});
 function mesh(parent,geo,m,x=0,y=0,z=0,casts=true){
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=casts;
   parent.add(o);all.push(o);return o;
 }
 function box(parent,a,b,c,x,y,z,color,rad=.004){
   return mesh(parent,new RoundedBoxGeometry(a,b,c,2,rad),material(color),x,y,z);
 }
 mesh(scene,new T.PlaneGeometry(42,42),material(0xffffff,wood),0,0,-.022,false);
 const sun=new T.DirectionalLight(0xfff7ed,1.69);
 sun.position.set(-1.7,2.35,4.5);sun.castShadow=true;scene.add(sun,new T.AmbientLight(0xfffdfa,1.75));
 const shadowCam=sun.shadow.camera;
 Object.assign(shadowCam,{left:-1.82,right:1.82,bottom:-1.68,top:1.68,near:1,far:8});
 shadowCam.updateProjectionMatrix();
 sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.00018;sun.shadow.normalBias=.0019;
 const occlusion=texture(contact());
 function boardShadow(x){
   const m=new T.MeshBasicMaterial({map:occlusion,transparent:true,opacity:.78,depthWrite:false});
   return mesh(scene,new T.PlaneGeometry(1.24,1.73),m,x,-.01,-.021,false);
 }
 boardShadow(-.522);const reflected=boardShadow(.522);
 // Rounded cloth boards, contrasting endpapers and thread between two blocks.
 const pivot=new T.Group();scene.add(pivot);pivot.position.z=.0355;
 box(scene,1.052,h+.058,.021,-.532,0,-.0105,0xaf6661,.01);
 box(pivot,1.052,h+.058,.021,-.532,0,.046,0xc77f7a,.01);
 box(scene,.036,h+.048,.043,0,0,.001,0xb87364,.013);
 box(scene,1.014,h+.004,.013,-.514,0,.0066,0xe9cfaf);
 box(pivot,1.014,h+.004,.010,-.514,0,.030,0xf0d9b6);
 const fid=mesh(pivot,new T.PlaneGeometry(1.035,h+.041),material(0xffffff,texture(cloth)),-.533,0,.0572);
 fid.userData.cover=true;surfaces.push(fid);
 const words=['#d28f80','#e7b67c'];
 for(let i=0;i<2;i++){
   const ribbon=new T.CatmullRomCurve3([new T.Vector3(-.01,0,.008),new T.Vector3(-.036,-.68,.003),
     new T.Vector3(i?-.058:.004,-.762,-.012),new T.Vector3(i?-.136:.075,-.831-i*.025,-.019)]);
   const pos=[],uv=[],indices=[];
   for(let r=0;r<=20;r++){
     const p=ribbon.getPoint(r/20),tan=ribbon.getTangent(r/20);
     for(const s of [-1,1]){pos.push(p.x+.011*s*tan.y,p.y-.011*s*tan.x,p.z+.0011*Math.sin(r*.65));uv.push((s+1)/2,r/20)}
     const n=r*2;if(r<20)indices.push(n,n+1,n+3,n,n+3,n+2);
   }
   const g=new T.BufferGeometry();g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
   const mat=material(words[i]);mat.side=T.DoubleSide;mesh(scene,g,mat);
 }
 function paper(parent,g,index){
   const m=material(0xffffff,texture(paint(index,true)));images[index]=m.map;
   // A single stationary window light, independent of the angle of the turned sheet.
   m.onBeforeCompile=shader=>{
     shader.uniforms.dapple={value:lightprint};
     shader.vertexShader='varying vec3 deskPos;\n'+shader.vertexShader.replace('#include <project_vertex>',
        'deskPos=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
     shader.fragmentShader='varying vec3 deskPos; uniform sampler2D dapple;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
       #include <map_fragment>
       vec2 where=(deskPos.xy+vec2(-.34,.47)*deskPos.z)/vec2(4.67,3.62)+.5;
       float lamp=texture2D(dapple,where).r;
       float seam=abs(deskPos.x)+.43*max(0.,deskPos.z-.055);
       vec2 edges=min(vMapUv,1.-vMapUv);
       diffuseColor.rgb*=(.51+.54*lamp)*(1.-.245*exp(-seam*26.));
       diffuseColor.rgb*=smoothstep(0.,.002,min(edges.x,edges.y))*.12+.88;`);
   };
   const o=mesh(parent,g,m);o.userData.side=index;surfaces.push(o);return o;
 }
 const first=paper(pivot,new T.PlaneGeometry(1,h),1);first.position.set(-.509,0,.024);first.rotation.y=pi;
 const end=paper(scene,new T.PlaneGeometry(1,h),6);end.position.set(-.509,0,.0143);
 const flags=[];
 for(let i=0;i<4;i++){
   const m=new T.MeshBasicMaterial({map:texture(tabFace(i)),transparent:true,alphaTest:.45,side:T.DoubleSide});
   m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',
     'diffuseColor*=texture2D(map,vec2(gl_FrontFacing?vMapUv.x:1.-vMapUv.x,vMapUv.y));')};
   const tab=mesh(scene,new T.PlaneGeometry(.126,.150),m,-.788,h/2+.022,.019,false);
   tab.userData.tab=i;flags.push(tab);surfaces.push(tab);
   if(i<3)leaves.push({j:i+1,tab,a:paper(scene,flexible(false),i*2),b:paper(scene,flexible(true),i*2+3),tip:-1});
 }
 const open=[0,1,2,3].map(()=>spring(0));
 const pitch=spring(0),yaw=spring(0),fan=spring(0),zoom=spring(1),cx=spring(0),cy=spring(0),width=spring(380),offsetX=spring(0),offsetY=spring(0);
 const motions=[pitch,yaw,fan,zoom,cx,cy,width,offsetX,offsetY];
 const ray=new T.Raycaster(),ndc=new T.Vector2();
 let vw=1,vh=1,fiducial,stage=1,mode='turn',single=false,live=false,raf=0,t0=0,grab=null,panX=0,panY=0,side=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const now=()=>performance.now();
 let path=null;
 function approach(i,back=false){
   if(!live||reduced.matches||i<0||i>3){path=null;return}
   const [x,y,w,height]=window.DeskStory.frameBox(256+44*i);
   const gate=document.getElementById('paperScene').dataset.gate||(vw<=vh?'tall':'take');
   const [a,b,c,d]=plates[gate][i].map(([u,v,z])=>new T.Vector3((u-.5)*z,(.5-v)*z*height/w,-z).multiplyScalar(1000/W));
   const right=new T.Vector3().copy(b).add(d).sub(a).sub(c).normalize();
   const vertical=new T.Vector3().copy(c).add(d).sub(a).sub(b).normalize();
   const outward=new T.Vector3().crossVectors(right,vertical).normalize();
   vertical.crossVectors(outward,right);
   const orientation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,vertical,outward)).invert();
   const vector=a.clone().add(b).add(c).add(d).multiplyScalar(-.25).applyQuaternion(orientation);
   vector.z+=.03;
   path={t:now(),back,vector,orientation,focal:w,dx:x+w*.5-vw*.5,dy:y+height*.5-vh*.5};
   kick();
 }
 const fanAngle=i=>{
   const n=stage-1,turned=i<=n,N=turned?n:3-n;
   const order=turned?i-1:3-i;
   const degrees=N>1?34+38*order/(N-1):54;
   return (turned?180-degrees:degrees)*pi/180;
 };
 function render(t){
   raf=0;if(!live)return;
   const dt=clamp((t-t0)/1000,0,.12);t0=t;
   const instant=reduced.matches;
   let more=false;
   motions.forEach(s=>{
     const angle=s===pitch||s===yaw;
     const speed=angle?(grab?26:11):s===fan?11:s===zoom?14: s===cx&&grab?26:13;
     more=s.update(dt,speed,instant)||more;
   });
   open.forEach((s,i)=>{
     if(s.after>t&&!instant){more=true;return}
     more=s.update(dt,i===grab?.leaf?28:13,instant)||more;
     s.v=clamp(s.v,0,i?open[i-1].v:1);
   });
   const p=open[0].v;
   pivot.rotation.y=p*pi;
   reflected.material.opacity=.78*ease(clamp((p-.65)/.35));
   for(const l of leaves)bend(l,open[l.j].v,fan.v,fanAngle(l.j));
   flags[3].position.set(-.24,h*.5+.018,.012);
   const dir=new T.Vector3(Math.sin(yaw.v)*Math.cos(pitch.v),-Math.sin(pitch.v),Math.cos(yaw.v)*Math.cos(pitch.v));
   const center=new T.Vector3(cx.v,cy.v,.03);
   const d=3.42;
   cam.position.copy(center).addScaledVector(dir,d);
   cam.up.set(0,1,0);cam.lookAt(center);
   let focal=width.v*zoom.v*d,dx=offsetX.v,dy=offsetY.v;
   if(path){
     const u=clamp((t-path.t)/(path.back?560:655)),v=path.back?ease(u):1-ease(u);
     cam.position.lerp(path.vector,v);cam.quaternion.slerp(path.orientation,v);
     focal=lerp(focal,path.focal,v);dx=lerp(dx,path.dx,v);dy=lerp(dy,path.dy,v);
     more=more||u<1;
     if(u===1&&!path.back)path=null;
   }
   cam.fov=360/pi*Math.atan(.5*vh/focal);
   cam.aspect=vw/vh;cam.updateProjectionMatrix();
   cam.projectionMatrix.elements[8]=-2*dx/vw;
   cam.projectionMatrix.elements[9]=2*dy/vh;
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
   cam.updateMatrixWorld();
   gl.render(scene,cam);
   if(more)raf=requestAnimationFrame(render);
 }
 function kick(){if(!live||raf)return;t0=now();raf=requestAnimationFrame(render)}
 function frame(){
   if(!fiducial)return;
   const {left,top,width:w,height:y}=fiducial.getBoundingClientRect();
   const one=single&&mode!=='orbit'&&mode!=='fan',closed=stage===0;
   cx.to=(closed?-.532:one?(side%2?.516:-.516):0)+panX;
   cy.to=.018+panY;
   width.to=Math.max(70,Math.min(w/(closed?1.31:one?1.09:2.21),y/1.635))*(mode==='fan'?.715:1);
   if(mode==='fan')cy.to=.192+panY;
   offsetX.to=left+w*.5-vw*.5;offsetY.to=top+y*.5-vh*.5;
   kick();
 }
 function resize(area,portrait,snap=false){
   fiducial=area;single=portrait;
   const rect=canvas.getBoundingClientRect();
   vw=Math.max(1,Math.round(rect.width));vh=Math.max(1,Math.round(rect.height));
   gl.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8,Math.sqrt(4200000/(vw*vh))));
   gl.setSize(vw,vh,false);
   frame();
   if(snap)motions.forEach(s=>s.jump(s.to));
   kick();
 }
 function show(index,face,immediate=false){
   let delay=0;
   stage=index;side=face;
   for(let k=0;k<4;k++){
     const i=index>=Math.round(open.reduce((s,n)=>s+n.v,0))?k:3-k;
     const target=+(i<stage),s=open[i];
     if(immediate){s.jump(target);s.after=0}
     else if(s.to!==target){s.to=target;s.after=now()+delay;delay+=68}
   }
   frame();if(immediate)motions.forEach(s=>s.jump(s.to));
   kick();
 }
 function view(next,reset=true){
   mode=next;fan.to=+(mode==='fan');
   if(reset){
     zoom.to=1;panX=panY=0;
     pitch.to=mode==='fan'?.34:mode==='orbit'?.16:0;
     yaw.to=mode==='fan'?.29:mode==='orbit'?-.18:0;
   }
   frame();
 }
 function locate(x,y){
   const r=canvas.getBoundingClientRect();
   ndc.set((x-r.left)*2/vw-1,1-(y-r.top)*2/vh);
   ray.setFromCamera(ndc,cam);
   const test=ray.intersectObjects(surfaces,false);
   if(!test.length)return null;
   // Hidden inside faces under the cloth covers should not be touchable.
   const {object,uv}=test[0];const meta=object.userData;
   return {...meta,x:uv.x*W,y:(1-uv.y)*H};
 }
 function move(dx,dy){
   if(mode==='orbit'||mode==='fan'){
     yaw.to=clamp(yaw.to-dx*4/vw,-1.18,1.18);
     pitch.to=clamp(pitch.to+dy*3.6/vh,-1.02,1.02);
   }else{
     panX=clamp(panX-dx/(width.v*zoom.v),-1.12,1.12);
     panY=clamp(panY+dy/(width.v*zoom.v),-.86,.86);frame();
   }
   kick();
 }
 function scale(factor){zoom.to=clamp(zoom.to*factor,.64,2.48);kick()}
 function refresh(sides){
   for(const n of sides)if(images[n]){images[n].image=paint(n,true);images[n].needsUpdate=true}
   kick();
 }
 function start(area,portrait,current,face){
   live=true;grab=null;
   for(const l of leaves)l.last=null;
   view('turn');refresh(images.map((_,i)=>i));
   resize(area,portrait,true);show(current,face,true);
   approach(current-1);
   if(raf)cancelAnimationFrame(raf);render(now());
 }
 // Invert the arc length at the grabbed point. This keeps the corner in
 // contact during a slow pull, even while the spine has barely moved.
 function travel(t,s){
   let a=0,b=1;
   for(let k=0;k<10;k++){
     const p=(a+b)*.5;
     let d=0;
     for(let i=0;i<20;i++)d+=(1-Math.cos(pi*ease(clamp(1.45*p-.45*(1-s*(i+.5)/20)))))/40;
     if(d<t)a=p;else b=p;
   }
   return (a+b)*.5;
 }
 function catchPage(leaf,s,y){
   grab={leaf,s};if(leaf>=1&&leaf<=3)leaves[leaf-1].tip=y>H*.5?-1:1;
   return Math.max(.36,2*s)*width.v*zoom.v;
 }
 function pull(t,fromRight,slide=false){
   if(!grab)return;
   const idx=grab.leaf;
   if(slide){cx.to=(fromRight?.516:-.516)+panX+(fromRight?-1:1)*1.032*t;kick();return}
   if(!open[idx])return;
   const pos=fromRight?1-t:t;
   open[idx].to=idx?travel(pos,grab.s):Math.acos(clamp(1-2*pos,-1,1))/pi;
   open[idx].after=0;
   if(idx===0&&!single)cx.to=-.532*(1-pos)+panX;
   kick();
 }
 function stop(){live=false;cancelAnimationFrame(raf);raf=0;grab=null}
 function dispose(){
    stop();for(const mesh of all){mesh.geometry.dispose();mesh.material.dispose()}
    textures.forEach(tex=>tex.dispose());sun.shadow.dispose();gl.dispose();
 }
 return {start,stop,dispose,locate,move,scale,resize,refresh,show,view,pull,catchPage,approach,
   grip(){grab={leaf:-1}},release(){grab=null},pixels:()=>width.v*zoom.v,
   zoomed:()=>zoom.to>1.09,active:()=>live};
}
