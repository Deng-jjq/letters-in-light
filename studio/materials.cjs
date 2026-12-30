// The real-time reading room and the film share a source for each page.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp'),gzip=require('node:zlib').gzipSync;
const work=path.join(__dirname,'../working/studio'),dir=path.join(__dirname,'public/layers');
const input=(...f)=>path.join(work,...f);
const output=f=>path.join(dir,f);
fs.mkdirSync(dir,{recursive:true});
const gates={take:{cols:4,w:448,h:189},tall:{cols:5,w:210,h:280}};
async function make(){
 for(const folder of ['parts','materials']){
   for(const name of fs.readdirSync(input(folder))){
     if(name==='tray.json')fs.copyFileSync(input(folder,name),output(name));
     if(!name.endsWith('.png'))continue;
     const key=name.slice(0,-4),src=input(folder,name),file=output(key+'.webp');
     if(fs.existsSync(file)&&fs.statSync(file).mtimeMs>fs.statSync(src).mtimeMs)continue;
     let frame=sharp(src);
     if(folder==='parts')frame=frame.resize({height:1850,width:1520,fit:'inside',withoutEnlargement:true});
     const setting=folder==='materials'&&name!=='linen.png'?88:96;
     await frame.webp({quality:setting,alphaQuality:97,smartSubsample:true,effort:4}).toFile(file);
   }
 }
 for(const [gate,set] of Object.entries(gates)){
   const {cols,w,h}=set,rows=Math.ceil(22/cols),acc=[];
   const source=input('transfer','ink',gate);
   for(let j=0;j<10;j++){
     const tiles=[];
     for(let k=0;k<22;k++){
       const f=213+j*22+k;
       if(f>431)break;
       const src=path.join(source,String(f).padStart(4,'0'));
       const bin=fs.readFileSync(src+'.bin');if(bin.length!==3888)throw Error(src+' malformed');
       acc.push(bin);
       const tile=await sharp(src+'.png').flatten({background:'#000'}).resize(w,h).greyscale().png().toBuffer();
       tiles.push({input:tile,left:(k%cols)*w,top:Math.floor(k/cols)*h});
     }
     await sharp({create:{width:cols*w,height:rows*h,channels:3,background:'#000'}}).composite(tiles)
       .webp({quality:88,effort:4}).toFile(output('lamp-'+gate+'-'+j+'.webp'));
   }
   fs.writeFileSync(output('fold-'+gate+'.dat.gz'),gzip(Buffer.concat(acc),{level:9}));
   console.log(gate,acc.length,'samples with both sides & dynamic lighting');
 }
 fs.writeFileSync(output('gates.json'),JSON.stringify(gates));
}
make().catch(e=>{console.error(e);process.exitCode=1})
