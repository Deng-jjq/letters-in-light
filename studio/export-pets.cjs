// Four hand-drawn stamp GIFs for the outfit selector in the playlist.
// Their ear shapes also appear on the little camera in pixel.js.
const path=require('node:path'),fs=require('node:fs'),esbuild=require('esbuild'),sharp=require('sharp');
const out=path.join(__dirname,'pets');
fs.mkdirSync(out,{recursive:true});
const script=esbuild.buildSync({entryPoints:[path.join(__dirname,'pets.js')],bundle:true,write:false,platform:'node',format:'cjs'}).outputFiles[0].text;
const pkg={exports:{}};
new Function('module',script)(pkg);
const {sprite,companions,size,palette}=pkg.exports;
const cols=palette.map((c,i)=>Buffer.from(i?c+'ff':c,'hex'));
function draw(i,frame){
 const phase=frame/16,motion=frame>=0;
 const pulse=motion?Math.pow(Math.max(0,Math.sin(4*Math.PI*phase)),1.65):0;
 const map=sprite(i,phase,pulse,.43,motion);
 const dots=Buffer.alloc(4*map.length);
 for(let j=0;j<map.length;j++)cols[map[j]].copy(dots,j*4);
 return dots;
}
(async()=>{
 const encode=(frames)=>sharp(Buffer.concat(frames),{raw:{width:size,height:size*frames.length,channels:4,pageHeight:size}})
   .gif({dither:0,delay:frames.map(()=>60),loop:0,effort:7,keepDuplicateFrames:true}).toBuffer();
 for(let i=0;i<companions.length;i++){
   const f=companions[i].key;
   const gif=await encode(Array.from({length:48},(_,n)=>draw(i,n)));
   const still=await encode([draw(i,-1)]);
   fs.writeFileSync(path.join(out,f+'.gif'),gif);
   fs.writeFileSync(path.join(out,f+'-rest.gif'),still);
   console.log(f,gif.length,(await sharp(gif,{animated:true}).metadata()).pages);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
