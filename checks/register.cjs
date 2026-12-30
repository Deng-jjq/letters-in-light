const assert=require('node:assert/strict');
const fs=require('node:fs');
const cue=require('../motion/cues.js');
const crypto=require('node:crypto');
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const home='../memory-album/index.html',pilot='../opening-study/Opening-B.html';
const old=fs.readFileSync(home,'utf8'),preview=fs.readFileSync((process.env.WINDOW_STAGE||'preview')+'/index.html','utf8');
assert.equal(hash(home),'6705702d4ddadeef0bf416598675a6a06048a20947fb1b461273e42eb8005166');
assert.equal(hash(pilot),'7af3f05ac47bdee39213fc13fa381d6eb65066455f78dafd079cf632bf9e867a');
const block=(html,a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
for(const [a,b] of [['const images=','const $='],['function draw(force=false)','function cancelMotion()'],['function clickSound()','function capture(i)'],['<header ','<script>']]){
  const section=block(old,a,b).replaceAll('\r\n','\n');
  assert.ok(section.length>250,a);assert.equal(section,block(preview,a,b).replace("subtitle.textContent=memories[i][1];",'').replace('book.updateCamera(i);',''),a);
}
assert.ok(preview.includes(fs.readFileSync('web/daylight.js','utf8').trim().replaceAll('\r\n','\n').replaceAll(/__WINDOW_REV__/g,preview.match(/\?v=([0-9a-f]{12})/)[1])));
for(const [W,H] of [[1440,810],[1329,889],[1920,1080],[3840,2160],[1366,768],[2560,1080],[1024,768],[390,844],[384,882],[360,800],[412,915],[430,932],[768,1024],[320,568],[844,390]]){
 const small=(W<=859&&W<=H)||W/H<=.8;
 const portrait=W<=H;
 const s=small?W/600:W/1440;
 const x=W*(small?.5:.68),y=small?Math.max(90,H*.129):Math.max(H<590?70:105,H*.165);
 let previous;
 for(let n=0;n<=330;n++){
   const [a,b,w,h]=cue.fit(W,H,...(portrait?[810,1440]:[1536,864]),n,x,y,s);
   assert.ok(a<=1e-5&&b<=1e-5&&w+a>=W-.01&&h+b>=H-.01,'uncovered '+W+' @ '+n);
   const pos=[a+(portrait?.5:.68)*w,b+(portrait?.1747:.2333)*h];
   if(previous)assert.ok(Math.hypot(pos[0]-previous[0],pos[1]-previous[1])<=.012*W,'jump '+n);
   previous=pos;
 }
 const err=Math.hypot(x-previous[0],y+60*s-previous[1]);
 console.log(W,H,'2.8 residual',err.toFixed(1)+'px');
 assert.ok(err<.12,'The mark is not registered');
}
console.log('Source, camera data, shutters and registration checked.');
