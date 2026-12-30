// Convert cinematic frames, leaving all assets of the original cut untouched.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),sharp=require('sharp');
const dir=path.join(__dirname,'..','working','studio','moves'),pub=path.join(__dirname,'public');
const ff=process.env.FFMPEG||path.resolve(__dirname,'../../opening-study/checks/video/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe');
const num=i=>('0000'+i).slice(-4);
async function convert(){
 const map={};
 const ink=path.resolve(dir,'../ink'),folder=path.join(pub,'paper');
 if(fs.existsSync(path.join(ink,'list.json'))){
   fs.mkdirSync(folder,{recursive:true});
   fs.copyFileSync(path.join(ink,'list.json'),path.join(folder,'list.json'));
   for(const id of Object.keys(JSON.parse(fs.readFileSync(path.join(ink,'list.json'))))){
      const f=path.join(ink,id+'.png'),file=path.join(folder,id+'.webp');
      if(!fs.existsSync(file)||fs.statSync(file).mtimeMs<fs.statSync(f).mtimeMs)
        await sharp(f).webp({quality:97,effort:4,smartSubsample:true}).toFile(file);
   }
 }
 for(const gate of ['take','tall']){
   const sourceBook=path.join(dir,'ink',gate),album=path.join(pub,'ink',gate);
   if(fs.existsSync(path.join(sourceBook,'0431.png'))){
     fs.mkdirSync(album,{recursive:true});
     fs.copyFileSync(path.join(sourceBook,'marks.json'),path.join(album,'marks.json'));
     const frames=Array.from({length:219},(_,n)=>213+n);
     await Promise.all(Array.from({length:4},async()=>{
       while(frames.length){
         const frame=frames.shift(),file=path.join(album,num(frame)+'.webp');
         const f=path.join(sourceBook,num(frame)+'.png');
         if(fs.existsSync(file)&&fs.statSync(file).mtimeMs>fs.statSync(f).mtimeMs)continue;
         const still=frame%44===36;
         await sharp(f).webp({quality:still?97:88,effort:4,smartSubsample:true}).toFile(file);
       }
     }));
     console.log(gate,'scrapbook bound',fs.readdirSync(album).length-1);
   }
   const loop=path.join(dir,'breeze',gate),motion=path.join(pub,'breeze-'+gate+'.mp4');
   if(fs.existsSync(path.join(loop,'0167.png'))&&(!fs.existsSync(motion)||fs.statSync(motion).mtimeMs<fs.statSync(path.join(loop,'0167.png')).mtimeMs)){
     const v=cp.spawnSync(ff,['-v','error','-y','-framerate','24','-i',path.join(loop,'%04d.png'),'-vcodec','libx264','-crf','15','-pix_fmt','yuv420p','-g','72','-movflags','+faststart','-an',motion],{windowsHide:true,stdio:'inherit'});
     if(v.status!==0)throw Error('Curtain loop failed');
   }
   const media=path.join(pub,'station',gate);
   const source=path.join(dir,'station',gate);
   const entry=path.join(dir,'arrive',gate);
   fs.mkdirSync(media,{recursive:true});
   if(fs.existsSync(path.join(source,'marks.json')))map[gate]=JSON.parse(fs.readFileSync(path.join(source,'marks.json')));
   for(let i=0;i<=102;i++){
      const f=path.join(source,num(i)+'.png'),file=path.join(media,num(690+i)+'.webp');
      if(!fs.existsSync(f))continue;
      if(!fs.existsSync(file)||fs.statSync(file).mtimeMs<fs.statSync(f).mtimeMs)
        await sharp(f).webp({quality:i===102||i===0?96:89,effort:4,smartSubsample:true}).toFile(file);
   }
   const last=path.join(entry,'0040.png');
   if(fs.existsSync(last)){
      const clip=path.join(pub,'arrive-'+gate+'.mp4');
      if(!fs.existsSync(clip)||fs.statSync(clip).mtimeMs<fs.statSync(last).mtimeMs){
        const ok=cp.spawnSync(ff,['-v','error','-y','-framerate','28','-i',path.join(entry,'%04d.png'),'-vcodec','libx264','-movflags','+faststart','-crf','16','-pix_fmt','yuv420p','-g','16','-an',clip],{windowsHide:true,stdio:'inherit'});
        if(ok.status!==0)throw new Error('Video encoder error');
        await sharp(last).webp({quality:96}).toFile(path.join(pub,'wide-'+gate+'.webp'));
      }
   }
   console.log(gate,fs.readdirSync(media).length,'/ 103 radio frames; move',fs.existsSync(last));
 }
 if(map.tall&&map.take) fs.writeFileSync(path.join(pub,'station','marks.json'),JSON.stringify(map));
}
convert().catch(error=>{console.error(error.message);process.exitCode=1});
