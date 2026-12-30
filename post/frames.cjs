// The same twelve instants from both camera gates, before delivery compression.
const {diaryShots,cutPosition}=require('./journey.cjs');
const sharp=require('sharp');
const {compositor}=require('./compose.cjs');
const fs=require('node:fs');
const path=require('node:path');
const dir='working/boards';
const shots=[0,112,183,275,327,366];
const pair=async()=>{
 fs.mkdirSync(dir,{recursive:true});
 for(const tall of [false,true]){
   const file=k=>path.join(dir,(tall?'P':'H')+k+'.jpg');
   if(!process.argv.includes('--diary')){
     const render=await compositor(tall);
     for(const [k,n] of shots.entries()){
        const c=await render(n);
        fs.writeFileSync(file(k),c.toBuffer('image/jpeg',96));
     }
   }
   for(const [k,n] of diaryShots.entries()){
     const src='working/'+(tall?'deskp':'desk')+'/'+String(n).padStart(4,'0')+'.png';
     const img=sharp(src), {width,height}=await img.metadata();
     if(width!==(tall?1200:2560)||height!==(tall?1600:1080))throw Error('Outdated master '+src);
     await img.extract({left:width/8,top:0,width:width*3/4,height}).jpeg({quality:97,chromaSubsampling:'4:4:4'}).toFile(file(k+6));
   }
 }
 fs.writeFileSync(path.join(dir,'keys.json'),JSON.stringify([...shots,...diaryShots.map(cutPosition)]));
};
pair().catch(err=>{console.error(err);process.exit(1)});
