// Bind only the freshly printed pages. Every frame uses the same pixel gate
// and stage coordinates as the existing paper-turn and LCD projections.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'..','working','studio','letter');
const dest=path.join(__dirname,'public','letter');
const sizes={take:[2048,864],tall:[1008,1344]};
const first=389,last=568;
const signature=()=>crypto.createHash('sha256')
 .update(JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'letter.json'),'utf8')))).digest('hex');
const number=n=>String(n).padStart(4,'0');
const manifest=path.join(dest,'manifest.json');
function verify(){
 const saved=JSON.parse(fs.readFileSync(manifest,'utf8'));
 if(saved.signature!==signature()||saved.first!==first||saved.last!==last||
    saved.count!==(last-first+1)*Object.keys(sizes).length)
   throw Error('Reprint the letter and run bind-letter.cjs before building the site.');
 return saved;
}
async function bind(){
 const sharp=require('sharp'),signatureAtStart=signature();
 const jobs=[];
 for(const [gate,[w,h]] of Object.entries(sizes)){
   fs.mkdirSync(path.join(dest,gate),{recursive:true});
   for(let n=first;n<=last;n++){
     const f=path.join(root,gate,number(n)+'.png'),out=path.join(dest,gate,number(n)+'.webp');
     const stat=fs.statSync(f);
     if(!stat.isFile()||stat.size<50000)throw Error('Incomplete print '+f);
     jobs.push({f,out,n,w,h,mtime:stat.mtimeMs});
   }
 }
 const count=jobs.length;
 let encoded=0,total=0;
 await Promise.all(Array.from({length:4},async()=>{
   while(jobs.length){
     const {f,out,n,w,h,mtime}=jobs.shift();
     const cached=fs.statSync(out,{throwIfNoEntry:false});
     const fresh=cached&&cached.mtimeMs>=mtime&&cached.size>3000;
     if(fresh){
       const meta=await sharp(out).metadata();
       if(meta.width===w&&meta.height===h){total+=cached.size;continue}
     }
     const buffer=await sharp(f).webp({quality:n===466||n===568?97:89,effort:4,smartSubsample:true})
       .toBuffer({resolveWithObject:true});
     const {width,height}=buffer.info;
     if(width!==w||height!==h)throw Error('Gate mismatch on '+f);
     const tmp=out+'.part';
     fs.writeFileSync(tmp,buffer.data);fs.renameSync(tmp,out);
     total+=buffer.data.length;encoded++;
   }
 }));
 if(signatureAtStart!==signature())throw Error('The text changed during binding.');
 const summary={signature:signatureAtStart,first,last,count,sizes,total};
 fs.writeFileSync(manifest+'.part',JSON.stringify(summary,null,2)+'\n');
 fs.renameSync(manifest+'.part',manifest);verify();
 console.log('Bound '+count+' frames ('+encoded+' new), '+(total/1048576).toFixed(1)+' MiB.');
}
module.exports={verify,first,last,sizes,number};
if(require.main===module)bind().catch(err=>{console.error(err);process.exitCode=1});
