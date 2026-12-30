// A silent sample of the live LCD animation, generated from the same
// drawing functions and measured timing as the web player. No audio track.
const path=require('node:path'),fs=require('node:fs');
const {buildSync}=require('esbuild'),{gunzipSync}=require('node:zlib');
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas'),sharp=require('sharp');
const root=__dirname,output=path.join(root,'../working/studio');
const pkg={exports:{}};
const code=buildSync({
 stdin:{resolveDir:root,contents:"export {createLCD} from './display.js';export {credit,collection} from './tracks.js';export {sample} from './meter.js';"},
 bundle:true,platform:'node',format:'cjs',write:false
}).outputFiles[0].text;
new Function('module',code)(pkg);
const {createLCD,collection,credit,sample}=pkg.exports;
if(process.platform==='win32')GlobalFonts.registerFromPath('C:/Windows/Fonts/msyhbd.ttc','Microsoft YaHei');
global.document={createElement:()=>createCanvas(1,1)};
fs.mkdirSync(output,{recursive:true});
const songs=collection(),track=songs.find(t=>t.key==='souvenir');
const div=key=>gunzipSync(fs.readFileSync(path.join(root,'public/station',key+'.dat.gz')));
track.envelope=div(track.key);track.eq=div(track.key+'-eq');
const c=createCanvas(768,340),draw=createLCD(c);
const w=480,h=212;
async function run(){
 const chunks=[],total=100;
 for(let i=0;i<total;i++){
   const t=62.04+i*.04;
   draw({title:track.title,by:credit(track),track,elapsed:t,on:true,pet:track.companion,no:songs.indexOf(track)+1,count:songs.length,levels:sample(track.envelope,t,track.eq)});
   if(i===5)fs.writeFileSync(path.join(output,'radio-lcd.png'),c.toBuffer('image/png'));
   const chip=await sharp(c.data(),{raw:{width:768,height:340,channels:4}})
     .resize(w,h,{fit:'fill',kernel:'lanczos3'}).removeAlpha().raw().toBuffer();
   chunks.push(chip);
 }
 const gif=await sharp(Buffer.concat(chunks),{raw:{width:w,height:h*total,channels:3,pageHeight:h}})
   .gif({colours:96,dither:0,delay:Array(total).fill(40),loop:0,effort:6,keepDuplicateFrames:true}).toBuffer();
 const file=path.join(root,'../小咔与雨爱.gif');
 fs.writeFileSync(file,gif);console.log(file,gif.length,(await sharp(gif,{animated:true}).metadata()).pages+' frames');
}
run().catch(error=>{console.error(error);process.exitCode=1});
