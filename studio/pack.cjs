// Deterministic packer for the Cycles directional light maps. Each surface
// sample carries its visibility depth in the alpha channel (linear, lossless).
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {gzipSync}=require('node:zlib');
const root=path.join(__dirname,'../working/studio/bake');
const pub=path.join(__dirname,'public/world');
fs.mkdirSync(pub,{recursive:true});
const order=['desk','wall','air','book','pen','iris','flowers','radio','garden'];
for(const name of ['casement','east','west','legs','floor']){
 if(fs.existsSync(path.join(root,name+'.json')))order.push(name);
}
function readGeom(name){
  const raw=fs.readFileSync(path.join(root,name+'.mesh'));
  const n=raw.readUInt32LE(0),m=raw.readUInt32LE(4);
  return {n,m,xyz:new Float32Array(raw.buffer,raw.byteOffset+8,n*3),idx:new Uint32Array(raw.buffer,raw.byteOffset+8+n*12,m*3)};
}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
// Orthographic z-buffer of the *delivered* mesh, on the same millimetre
// calibration as Blender, so that invisible back-faces never colour the front.
function zbuf(obj,cal,view){
  const {n,m,xyz,idx}=obj,{rx:w,ry:h,centre,width,axes}=cal;
  const vs=new Float32Array(xyz.length),depth=Buffer.alloc(w*h);
  const [u,v,t]=axes[view];
  for(let j=0;j<3*n;j+=3){
    const x=xyz[j]-centre[0],y=xyz[j+1]-centre[1],z=xyz[j+2]-centre[2];
    vs[j]=(x*u[0]+y*u[1]+z*u[2])*w/width+w/2-.5;
    vs[j+1]=h/2-(x*v[0]+y*v[1]+z*v[2])*w/width-.5;
    vs[j+2]=137+(x*t[0]+y*t[1]+z*t[2])*184/width;
  }
  for(let k=0;k<m*3;k+=3){
    const j1=idx[k]*3,j2=idx[k+1]*3,j3=idx[k+2]*3;
    const x=vs[j1],y=vs[j1+1],z=vs[j1+2];
    const ax=vs[j2]-x,ay=vs[j2+1]-y,az=vs[j2+2]-z;
    const bx=vs[j3]-x,by=vs[j3+1]-y,bz=vs[j3+2]-z;
    let det=ax*by-ay*bx;if(Math.abs(det)<1e-6)continue;
    const x0=Math.max(0,Math.ceil(x+Math.min(0,ax,bx))),x1=Math.min(w-1,Math.floor(x+Math.max(0,ax,bx)));
    const y0=Math.max(0,Math.ceil(y+Math.min(0,ay,by))),y1=Math.min(h-1,Math.floor(y+Math.max(0,ay,by)));
    for(let b=y0;b<=y1;b++){
      const p=b-y;
      for(let a=x0;a<=x1;a++){
        const g=a-x,s=(g*by-p*bx)/det,t=(p*ax-g*ay)/det;
        if(s>=-.000001&&t>=-.000001&&s+t<1.000001){
          const d=clamp(Math.round(z+az*s+bz*t),1,255);
          if(d>depth[b*w+a])depth[b*w+a]=d;
        }
      }
    }
  }
  return depth;
}
function pad(rgba,z,w,h,iterations){
  const n=w*h,filled=Buffer.alloc(n);
  for(let i=0;i<n;i++){
    filled[i]=rgba[i*4+3]>128?1:0;
    if(z)rgba[i*4+3]=filled[i]?z[i]:0;
    else rgba[i*4+3]=filled[i]?255:0;
  }
  for(let pass=1;pass<=iterations;pass++){
    for(let i=w+1;i<n-w-1;i++)if(!filled[i]){
      const j=filled[i-w]&&filled[i-w]<=pass?i-w:
          filled[i+w]&&filled[i+w]<=pass?i+w:
          filled[i+1]&&filled[i+1]<=pass?i+1:
          filled[i-1]&&filled[i-1]<=pass?i-1:0;
      if(j){
        filled[i]=pass+1;
        for(let c=0;c<4;c++)rgba[4*i+c]=rgba[4*j+c];
      }
    }
  }
}
function geometry(name,obj,cal) {
  const {n,m,xyz,idx}=obj;
  const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x);
  for(let i=0;i<n*3;i++){const k=i%3;min[k]=Math.min(min[k],xyz[i]);max[k]=Math.max(max[k],xyz[i])}
  const step=max.map((v,i)=>(v-min[i])/65535||1);
  const packed=new Uint16Array(n*3);
  for(let i=0;i<packed.length;i++)packed[i]=Math.round((xyz[i]-min[i%3])/step[i%3]);
  const triangles=n>65534?idx:Uint16Array.from(idx);
  const bin=Buffer.concat([Buffer.from(packed.buffer),Buffer.from(triangles.buffer,triangles.byteOffset,triangles.byteLength)]);
  fs.writeFileSync(path.join(pub,name+'.dat.gz'),gzipSync(bin,{level:9}));
  Object.assign(cal,{n,m,min,step});
}
async function processMap(name,cal){
  const {rx:w,ry:h,cols,axes}=cal,rows=Math.ceil(axes.length/cols);
  const px=w*cols,py=h*rows;
  const atlas=Buffer.alloc(px*py*4);
  const obj=name==='garden'?null:readGeom(name);
  if(obj)geometry(name,obj,cal);
  for(let i=0;i<axes.length;i++){
    const rgba=await sharp(path.join(root,name+'-'+i+'.png')).ensureAlpha().raw().toBuffer();
    if(axes.length>1)pad(rgba,zbuf(obj,cal,i),w,h,5);
    else if(name!=='garden')pad(rgba,null,w,h,10);
    const nx=(i%cols)*w,ny=Math.floor(i/cols)*h;
    for(let y=0;y<h;y++)rgba.copy(atlas,4*((ny+y)*px+nx),4*w*y,4*w*(y+1));
  }
  const quality=['book','iris','radio'].includes(name)?94:89;
  const input=()=>sharp(atlas,{raw:{width:px,height:py,channels:4}});
  const write=(img,p)=>img.webp({quality,alphaQuality:100,effort:4,smartSubsample:true}).toFile(path.join(pub,p+'.webp'));
  const result=await write(input(),name);
  if(Math.max(px,py)>2048)await write(input().resize(Math.round(px/2),Math.round(py/2)),name+'-s');
  console.log(name,px,py,(result.size/1024).toFixed()+'k',obj?obj.m:0);
}
(async()=>{
 const out={};
 for(const name of order){
    const cal=JSON.parse(fs.readFileSync(path.join(root,name+'.json')));
    if(process.argv.includes('--append')&&!['casement','east','west','legs','floor'].includes(name)){
      out[name]=require('./public/world/map.json')[name];continue;
    }
    await processMap(name,cal);
    out[name]=cal;
 }
 fs.writeFileSync(path.join(pub,'map.json'),JSON.stringify(out));
})().catch(e=>{console.error(e);process.exitCode=1})
