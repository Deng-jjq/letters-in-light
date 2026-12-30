// Check the actual WebP files after grading. The colour of the flying
// sheet must agree with its appearance in the room during the dissolve.
const sharp=require('sharp');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const base=process.env.WINDOW_STAGE||'preview';
const opts=process.argv.slice(2);
const through=Number(opts.find(x=>x.startsWith('--through='))?.slice(10)??392);
assert.ok(Number.isInteger(through)&&through>=30&&through<=392);
const file=(dir,id)=>path.join(base,'film',dir,String(id).padStart(4,'0')+'.webp');
const mean=data=>data.reduce((sum,v)=>sum+v,0)/data.length;
const compact=x=>Math.round(x*100)/100;
const highest=series=>series.slice().sort((a,b)=>b[1]-a[1]).slice(0,5);
async function verify(dir){
  const [w,h,W,H]=dir==='take'?[256,108,2048,864]:[144,192,1080,1440];
  const exposure=[],colour=[],change=[],light=[];
  let prev;
  for(let f=0;f<=through;f++){
    const source=file(dir,400+f),im=sharp(source,{failOn:'warning'});
    const meta=await im.metadata();
    assert.equal(meta.format,'webp',source);
    assert.equal(meta.width,W,source);assert.equal(meta.height,H,source);
    assert.ok(!meta.hasAlpha,source);
    const frame=await im.resize(w,h).removeAlpha().raw().toBuffer();
    assert.equal(frame.length,w*h*3);
    const y=mean(frame);
    assert.ok(y>20&&y<240,'Exposure at '+source);
    if(prev){
      let sum=0;
      for(let k=0;k<frame.length;k++)sum+=Math.abs(frame[k]-prev[k]);
      const delta=sum/frame.length;
      change.push([f,compact(delta)]);
      exposure.push([f,compact(Math.abs(y-light.at(-1)))]);
      assert.ok(delta>0,'Repeated frame '+source);
    }
    if(f<=30){
      const mask=file(dir,800+f),m=sharp(mask,{failOn:'warning'});
      const info=await m.metadata();
      assert.ok(info.hasAlpha&&info.width===W&&info.height===H,mask);
      const matte=await m.resize(w,h).raw().toBuffer();
      let area=0,error=0;
      for(let j=0;j<w*h;j++){
        if(matte[j*4+3]<252)continue;
        area++;
        for(let c=0;c<3;c++)error+=Math.abs(matte[j*4+c]-frame[j*3+c]);
      }
      assert.ok(area>400&&area<w*h*.65,'Empty or opaque foreground '+mask);
      if(f>=12)colour.push([f,compact(error/(3*area))]);
    }
    light.push(y);prev=frame;
  }
  const report={dir,frames:light.length,peakMotion:highest(change),peakExposure:highest(exposure),printMatch:highest(colour)};
  console.log(JSON.stringify(report));
  fs.mkdirSync('working/log',{recursive:true});
  fs.writeFileSync('working/log/paper-'+dir+'.json',JSON.stringify({report,change,exposure,colour},null,1));
  assert.ok(report.printMatch[0][1]<6,'Recheck the two print renders at '+report.printMatch[0][0]);
  assert.ok(report.peakMotion[0][1]<33,'Possible cut at '+report.peakMotion[0][0]);
  assert.ok(report.peakExposure[0][1]<10,'Possible flash at '+report.peakExposure[0][0]);
}
(async()=>{
  for(const gate of ['take','tall'])if(!opts.includes('take')&&!opts.includes('tall')||opts.includes(gate))await verify(gate);
})().catch(e=>{console.error(e);process.exitCode=1});
