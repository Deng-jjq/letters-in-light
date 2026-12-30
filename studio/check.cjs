// Local fixtures only. This file does not start a browser or access a user's
// photo library, music library, clipboard, storage, or any remote service.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {gunzipSync}=require('node:zlib');
const {createHash}=require('node:crypto');
const {buildSync}=require('esbuild');
const {createCanvas,Image}=require('@napi-rs/canvas');
const base=path.join(__dirname,'public');
const read=f=>fs.readFileSync(path.join(base,f));
const js=entry=>{
 const out=buildSync({entryPoints:[path.join(__dirname,entry)],bundle:true,platform:'node',format:'cjs',write:false,loader:{'.wav':'binary'}});
 const mod={exports:{}};
 new Function('module','require',out.outputFiles[0].text)(mod,require);
 return mod.exports;
};
const {collection,isMusic,localTrack,release,credit,reviseTrack}=js('tracks.js');
const {readCredits}=js('credits.js');
const {motion,towers,accents}=js('pixel.js');
const {opening,mask}=js('flight.js');
const {sample}=js('meter.js');
const {notch}=js('mechanics.js');
const {projection,screenQuad,createLCD}=js('display.js');
const {lean,portal}=js('postscript.js');
const {listeningLog,radioClock}=js('listening.js');
const {createDialStop,lensStop}=js('dial.js');
const {sprite,companions}=js('pets.js');
const sharp=require('sharp');
const letterFilm=require('./bind-letter.cjs');
async function binding(){
 const {first,last,sizes,total,count}=letterFilm.verify();
 let bytes=0,frames=0;
 for(const [gate,[w,h]] of Object.entries(sizes)){
   for(let n=first;n<=last;n++){
     const file='letter/'+gate+'/'+letterFilm.number(n)+'.webp';
     const data=read(file);assert.ok(data.length>3000,file);
     const meta=await sharp(data).metadata();
     assert.deepEqual([meta.width,meta.height],[w,h],file);
     bytes+=data.length;frames++;
   }
 }
 assert.equal(frames,count);assert.equal(bytes,total);
 const html=read('index.html').toString('utf8');
 assert.ok(html.includes('const letter=id>='+(first+400)+'&&id<='+(last+400)));
 assert.ok(html.includes("letter?'/s/letter/':"));
 for(const line of require('./letter.json').flat())assert.ok(html.includes(line),line);
 console.log('OK   '+frames+' letter frames, both aspect ratios, matching printed and readable copies');
}
const file=(name,bytes,type='audio/mpeg')=>new File([bytes],name,{type});
const b=s=>Buffer.from(s,'utf8');
async function sounds(){
 const music=collection();
 assert.deepEqual(music.map(t=>[t.src,t.title,t.artist,t.composer]),[
   ['/s/encounter.mp3','遇见','孙燕姿','林一峰'],
   ['/s/fair.mp3','园游会','周杰伦','周杰伦'],
   ['/s/half.mp3','小半','陈粒','陈粒'],
   ['/s/souvenir.mp3','雨爱','杨丞琳','金大洲'],
   ['/s/cheers.mp3','我们万岁','陈奕迅','翁玮盈']
 ]);
 // The fourth song is the earlier web recording. The fifth is a direct copy.
 const digest=name=>createHash('sha256').update(read(name)).digest('hex');
 assert.equal(digest('souvenir.mp3'),'a90fae5fb361819d096b200d3448433ab55941c03c431111c5bfbf678dd4ed27');
 assert.equal(digest('cheers.mp3'),'dacd4bb7a024dca33ee6aa58d26717af86d035aeb60989e61912925caae54b7c');
 assert.equal(music[3].trimDb,0);
 assert.equal(music[4].trimDb,-7.7);
 assert.equal(new Set(music.map(t=>t.companion)).size,companions.length);
 assert.ok(fs.statSync(path.join(__dirname,'..','视频原声.m4a')).size>1000000);
 const f=file('local.mp3',read('encounter.mp3'));
 assert.ok(isMusic(f));assert.ok(!isMusic(file('name.lrc',b('xx'),'text/plain')));
 const test=localTrack(f);
 assert.equal((await fetch(test.src)).headers.get('content-type'),'audio/mpeg');
 assert.ok(!('file' in test));
 assert.equal(credit(music[3]),'杨丞琳  ·  作曲 金大洲');
 await test.tags;
 assert.equal(test.title,'遇见');assert.equal(test.artist,'孙燕姿');
 assert.ok(reviseTrack(test,{title:'  自己的歌 ',artist:'歌手',composer:'名字'}));
 assert.equal(test.title,'自己的歌');assert.ok(credit(test).includes('作曲 名字'));
 reviseTrack(test,null);assert.equal(test.title,'遇见');
 assert.deepEqual(await readCredits(file('test.mp3',b('ID3'))),{});
 const box=(key,...parts)=>{const header=Buffer.alloc(8);header.writeUInt32BE(8+parts.reduce((s,p)=>s+p.length,0));header.write(key,4,'latin1');return Buffer.concat([header,...parts])};
 const tag=(id,text)=>box(id,box('data',Buffer.alloc(8),b(text)));
 const mp4=Buffer.concat([box('ftyp',b('isom')),box('mdat',Buffer.alloc(4096)),box('moov',box('udta',box('meta',Buffer.alloc(4),box('ilst',tag('©nam','云'),tag('©ART','雨'),tag('©wrt','风')))))]);
 assert.deepEqual(await readCredits(file('test.m4a',mp4,'audio/mp4')),{title:'云',artist:'雨',composer:'风'});
 release(test);assert.ok(test.removed);
 for(const [i,t] of music.entries()){
   if(i<3)assert.deepEqual(await readCredits(file(t.key+'.mp3',read(t.key+'.mp3'))),t.original);
   assert.ok(credit(t).includes(t.artist)&&credit(t).includes(t.composer));
   assert.ok(companions[t.companion],t.title+' has an invalid character');
   const data=gunzipSync(read('station/'+t.key+'.dat.gz'));
   assert.ok(Math.abs(t.duration-data.length/200)<.06);
   const levels=sample(data,2.12);
   const eq=t.eq=gunzipSync(read('station/'+t.key+'-eq.dat.gz'));
   assert.equal(eq.length,data.length/8*36);
   // A single timestamp can be a rest. Check the signal across the full
   // recording, including its quietest frame, without inventing motion.
   let moving=0,still=0,loud=0,soft=0;
   const slots=eq.length/36;
   for(let frame=0;frame<slots;frame++){
     const eqFrame=sample(data,frame/25,eq);
     assert.equal(eqFrame.length,44);assert.ok(eqFrame.every(n=>n>=0&&n<=1));
     const bins=eqFrame.subarray(8);
     if(new Set(bins).size>=8)moving++;
     if(Math.max(...bins)<.16)still++;
     if(data[frame*8]>data[loud*8])loud=frame;
     if(data[frame*8]<data[soft*8])soft=frame;
   }
   assert.ok(moving>slots*.85&&still>0,t.key+' has no dynamic range');
   const peaks=sample(data,loud/25,eq);
   assert.notDeepEqual(peaks.subarray(8),sample(data,soft/25,eq).subarray(8));
   assert.ok(levels.every(n=>n>=0&&n<=1));
   assert.notDeepEqual(levels,sample(data,8.48));
   assert.deepEqual(levels,sample(data,2.12));
   t.envelope=data;const steps=accents(data);
   assert.ok(steps.length>22,t.key+' '+steps.length);
   const live=motion(t,steps[4].t+.16,levels);
   assert.ok(live.jump>.98&&live.bite>.5&&live.y<78);
   assert.deepEqual(motion(t,steps[4].t+.16,levels),live);
   assert.equal(motion(t,steps[4].t+.16,levels,true).jump,0);
   const a=towers(peaks,91,true),z=towers(sample(data,soft/25,eq),91,true);
   assert.equal(a.length,36);assert.notDeepEqual(a,z);
   const f=path.join(__dirname,'pets',companions[t.companion].key+'.gif');
   const meta=await sharp(f,{animated:true}).metadata();
   assert.equal(meta.pages,48);assert.equal(meta.loop,0);
   const rest=sprite(t.companion,0),x=sprite(t.companion,1,.95,.86,true);
   assert.notDeepEqual(rest,x);
   assert.deepEqual(rest,sprite(t.companion,74,.2,.4,false));
 }
 for(const width of [30,46,77,128,236]){
   assert.equal(notch(-50,width).step,-1);assert.equal(notch(50,width).step,1);
   assert.equal(notch(10,width).step,0);assert.equal(notch(-2,width).step,0);
   assert.equal(notch(540,width).step,1);
 }
 const wav=fs.readFileSync(path.join(__dirname,'detents.wav'));
 assert.equal(wav.toString('ascii',0,4),'RIFF');
 const start=wav.indexOf(b('data'))+8;assert.equal(wav.length-start,40960);
 const peak=[];
 for(let i=0;i<4;i++){
   const pcm=new Int16Array(wav.buffer,wav.byteOffset+start+10240*i,5120);
   peak.push(Math.max(...pcm.map(Math.abs)));assert.ok(peak[i]>1500&&peak[i]<24000);
 }
 assert.equal(new Set(peak).size,4);
 const m=projection([[2,3],[630,4],[628,308],[1,305]],192,85);
 for(let i=0;i<=100;i++){
   const a=opening(.405*i/100);
   assert.ok(a.edge.every(([x,y])=>x>=a.left&&x<=192&&y<=85));
   assert.ok(!/NaN|Infinity/.test(mask(m,a.left,a.edge)));
 }
 assert.ok(opening(0).edge.every(([x])=>x===31));
 assert.ok(opening(.405).edge.every(([x])=>x===192));
 console.log('OK   '+music.length+' soundtracks, ID3 / M4A credits, 36 bars, onsets and jumps, 101 steps of pixel wipe, 192 GIF frames, 2 knobs and 4 detents');
}
function pin(){
 let count=0;
 for(const gate of ['take','tall']){
   const d=JSON.parse(read('station/lcd-'+gate+'.json'));
   assert.equal(d.frames.length,103);
   for(let n=0;n<d.frames.length;n++){
     assert.ok(read('station/'+gate+'/'+String(n+690).padStart(4,'0')+'.webp').length>1000);
     for(const box of [[-345,-7,2019,889],[-106,0,612,844]]){
       const quad=screenQuad(gate,466+n,box);
       assert.equal(quad.length,4);
       const mat=projection(quad);
       assert.ok(mat&&mat.every(Number.isFinite));
       [[0,0],[768,0],[768,340],[0,340]].forEach(([x,y],j)=>{
         const w=mat[3]*x+mat[7]*y+1;
         for(let k=0;k<2;k++)assert.ok(Math.abs((mat[k]*x+mat[k+4]*y+mat[k+12])/w-quad[j][k])<.0001);
       });
       count++;
     }
   }
   for(let f=213;f<=431;f++)assert.ok(read('ink/'+gate+'/'+String(f).padStart(4,'0')+'.webp').length>1000);
   assert.ok(gunzipSync(read('layers/fold-'+gate+'.dat.gz')).length>=3888*219);
   for(const prefix of ['breeze','arrive'])assert.ok(read(prefix+'-'+gate+'.mp4').length>100000);
 }
 for(const [k,t] of Object.entries(JSON.parse(read('world/map.json')))){
   if(t.n)assert.ok(gunzipSync(read('world/'+k+'.dat.gz')).length>6*t.n);
   assert.ok(read('world/'+k+'.webp').length>0);
   if(Math.max(t.rx*t.cols,t.ry*Math.ceil(t.axes.length/t.cols))>2048)assert.ok(read('world/'+k+'-s.webp').length);
 }
 for(const [key] of require('./journal.json'))assert.ok(read('prints/'+key+'.jpg').length);
 console.log('OK   '+count+' glass projections, 206 tracking frames, 438 paper frames, desk meshes and photos');
}
function storyChecks(){
 assert.equal(radioClock(59.998912),'1:00');
 assert.equal(radioClock(59.998912,true),'01:00');
 assert.equal(radioClock(59.9),'0:59');
 assert.equal(radioClock(262.407256),'4:22');
 assert.equal(radioClock(0,true),'00:00');
 const songs=collection(),log=listeningLog();
 const inOrder=listeningLog();
 inOrder.saw(songs[0]);
 assert.ok(!inOrder.hasPlayed());
 for(const [i,song] of songs.entries()){
   inOrder.playing(song);assert.ok(inOrder.hasPlayed());
   assert.equal(inOrder.ready(songs),i===songs.length-1);
   assert.equal(inOrder.next(songs,song),songs[i+1]||null);
 }
 log.saw(songs[0]);log.saw(songs[3]);log.saw(songs[0]);
 assert.ok(!log.ready(songs));assert.equal(log.next(songs,songs[3]),songs[4]);
 log.saw(songs[4]);assert.equal(log.next(songs,songs[4]),songs[1]);
 log.saw(songs[2]);assert.ok(!log.ready(songs));
 log.saw(songs[1]);assert.ok(log.ready(songs));assert.equal(log.next(songs,songs[3]),null);
 log.answered();assert.ok(!log.ready(songs));
 const bonus={local:true};songs.push(bonus);log.revise(songs);
 assert.ok(!log.ready(songs));log.saw(bonus);assert.ok(log.ready(songs));
 log.answered();songs.pop();log.revise(songs);assert.ok(!log.ready(songs));
 const stop=createDialStop(6);
 assert.deepEqual(stop.pending(0),{index:0,left:6});
 assert.deepEqual(stop.pending(5),{index:5,left:6});
 assert.equal(stop.tick(0,-360,10,false),'edge');
 assert.equal(stop.tick(5,210,390,false),'edge');
 for(let i=0;i<5;i++)stop.capture(i);
 stop.capture(0);assert.deepEqual(stop.pending(0),{index:5,left:1});
 assert.equal(stop.tick(5,241,710,false),'edge');
 assert.equal(stop.tick(4,110,1090,false),'step');
 for(let n=1;n<48;n++)assert.equal(stop.tick(5,27,1090+n*24,n<28),'hold');
 stop.capture(5);assert.ok(stop.all());
 assert.equal(stop.pending(5),null);
 assert.equal(stop.tick(5,14,2900,false),'hold');
 assert.equal(stop.tick(5,92,2940,false),'pass');
 assert.equal(stop.tick(0,-111,3430,false),'pass');
 stop.reset(3500,400);assert.equal(stop.tick(5,130,3590,false),'hold');
 stop.restart();assert.ok(!stop.all()&&!stop.seen(0)&&!stop.seen(5));
 stop.capture(5);assert.deepEqual(stop.pending(5),{index:0,left:5});
 assert.equal(stop.tick(0,-180,4000,false),'edge');
 assert.equal(lensStop(338,9,360,350,true),347);
 assert.equal(lensStop(349,2,360,350,true),360);
 assert.equal(lensStop(351,-110,360,350,true),360);
 assert.equal(lensStop(342,-120,360,350,true),222);
 assert.equal(lensStop(360,-120,360,350,false),240);
 assert.equal(lensStop(350,-120,360,350,false),230);
 assert.equal(lensStop(10,-140,360,350,true),0);
 let checks=0;
 for(const [W,H] of [[320,568],[390,844],[768,1024],[844,390],[1024,768],[1329,889],[1920,1080],[2560,1080]]){
   const tall=W<=H;
   const width=Math.max(W,H*(tall?.75:64/27));
   const quad=screenQuad(tall?'tall':'take',568,[(W-width)/2,0,width,H]);
   const [k,dx,dy]=lean(quad,W,H);
    const src=quad.map(([x,y])=>[x*k+dx,y*k+dy]);
    const ww=(Math.hypot(src[0][0]-src[1][0],src[0][1]-src[1][1])+Math.hypot(src[2][0]-src[3][0],src[2][1]-src[3][1]))/2;
    const low=src.reduce((sum,p)=>sum+p[1],0)/4+.83*ww;
    assert.ok(low<H-50,'knobs must clear transport at '+W+'x'+H);
    assert.ok(src.every(([x,y])=>x>0&&x<W&&y>40&&y<H-45));
   for(let n=0;n<=40;n++){
     const t=n/40,{x,y,transform:m}=portal(src,W,H,t);
     const dst=[[0,0],[W,0],[W,H],[0,H]];
     [[0,0],[W-2*x,0],[W-2*x,H-2*y],[0,H-2*y]].forEach(([a,b],i)=>{
        const den=m[3]*a+m[7]*b+1;
        for(let c=0;c<2;c++){
           const pt=(m[c]*a+m[4+c]*b+m[12+c])/den;
           assert.ok(Math.abs(pt-(src[i][c]*(1-t)+t*dst[i][c]))<1e-4);
        }
     });
     checks++;
   }
 }
 const html=read('index.html').toString('utf8'),end=read('ending.html').toString('utf8');
 assert.equal(html.match(/id="editSpread"/g)?.length,1);
 assert.match(html,/<button [^>]*id="editSpread"[^>]*hidden>[\s\S]{0,340}编辑本页/);
 assert.ok(html.includes("window.viewer.enlarge(leaf-firstScrap,'draw')"));
 assert.ok(!html.includes('src="/s/souvenir.mp3"'));
 for(const name of ['guardWheel(e)||book.wheel(e)','id="keepListening"','id="toPrints"','id="letterRadio"','id="backToWindow"'])assert.ok(html.includes(name),name);
 assert.ok(html.includes('syncFrame(){book.syncFrame()}'));
 for(const name of ['let running = false;','letters:preview-music','翻到背面，还有几行字。','刚才的歌一起收好',"it.el.classList.add('done')"])assert.ok(end.includes(name),name);
 assert.ok(!end.includes('手账翻到了最后一页。'));
 for(const [,source] of end.matchAll(/<script>([\s\S]*?)<\/script>/g))new (require('node:vm').Script)(source);
 console.log('OK   playlist coverage, dismissal, detents and '+checks+' LCD-to-photo projections');
}
function lab(){
 const local=new Map(),records=new Map();
 global.localStorage={setItem:(k,v)=>local.set(k,v),getItem:k=>local.get(k),removeItem:k=>local.delete(k)};
 global.indexedDB={open(){
    const db={transaction(){
      const tx={objectStore(){return {put:v=>{records.set(v.key,v);return {result:v.key}},delete:k=>{records.delete(k);return {}},getAll:()=>({result:[...records.values()]})}}};
      queueMicrotask(()=>tx.oncomplete());return tx;
    }};
    const req={result:db};queueMicrotask(()=>req.onsuccess());return req;
 }};
 global.window={DeskStory:{photos:()=>[]}};
 global.document={createElement(name){assert.equal(name,'canvas');return createCanvas(1,1)}};
 global.Image=class {
   constructor(){
     const img=new Image();
     const setter=Object.getOwnPropertyDescriptor(Image.prototype,'src').set;
     Object.defineProperty(img,'src',{set(url){
       Promise.resolve(url.startsWith('blob:')?fetch(url).then(r=>r.arrayBuffer()).then(x=>Buffer.from(x)):read(url.slice(3)))
        .then(bytes=>setter.call(img,bytes)).catch(e=>img.onerror(e));
     }});
     return img;
   }
 };
 return {local,records};
}
async function mounts(){
 const {local,records}=lab(),book=js('stock.js');
 assert.equal(book.faces.length,8);assert.equal(book.mounted.length,10);
 const shot=file('fixture.webp',read('layers/linen.webp'),'image/webp');
 const key=await book.addLocal(shot,2);assert.ok(key&&key.startsWith('private-'));
 assert.equal(records.size,1);assert.equal(local.size,1);assert.equal(book.lookup().side,2);
 assert.equal(book.stock(key).kind,'照片');
 const first=book.lookup().record;book.place(key,3,22,44,first.uid);
 assert.equal(book.lookup().side,3);assert.equal(book.findAt(3,22,44).uid,first.uid);
 const prev=first.a;book.edit('cw');assert.equal(book.lookup().record.a,prev+15);
 book.undo();assert.equal(book.lookup().record.a,prev);book.undo();assert.equal(book.lookup().side,2);
 assert.equal(await book.addLocal(file('test.txt',b('xx'),'text/plain'),1),undefined);
 const next=js('stock.js');await next.getReady();
 assert.ok(next.ready());assert.ok(next.stock(key)?.added);assert.equal(next.lookup(first.uid).side,2);
 assert.equal(next.trayList().length,24);assert.ok(next.paint(2).width>900);
 next.reset();assert.ok(!next.hasEdits());next.undo();assert.ok(next.hasEdits());
 assert.ok(await next.forget(key));assert.equal(records.size,0);assert.equal(local.size,0);
 assert.ok(!next.hasEdits());assert.equal(next.stock(key),undefined);
 const path=[115,200,340,290,400,210];
 const material=next.paint(4,true).toBuffer('image/png');
 next.trace(4,{tool:'pen',color:'#b84647',width:1.04,path});
 next.trace(5,{tool:'marker',color:'#df9d3b',width:4.65,path});
 next.preview();
 const draft=next.paint(4,true).toBuffer('image/png');
 assert.ok(!material.equals(draft));
 next.finishDrawing();assert.ok(next.hasDrawing(4)&&next.hasDrawing(5));
 assert.ok(next.paint(4,true).toBuffer('image/png').equals(draft));
 assert.ok(next.paint(4).toBuffer('image/png').equals(draft));
 next.undo();assert.ok(!next.hasDrawing(4)&&!next.hasDrawing(5));
 next.redo();assert.ok(next.hasDrawing(4)&&next.hasDrawing(5));
 next.stationery([5],2);assert.equal(next.pattern(5),2);assert.ok(next.hasDrawing(5));
 const saved=js('stock.js');assert.ok(saved.hasDrawing(4)&&saved.hasDrawing(5));assert.equal(saved.pattern(5),2);
 next.trace(4,{tool:'rubber',width:7.2,color:'#b84647',path});next.finishDrawing();
 assert.ok(next.paint(4,true).toBuffer('image/png').equals(material));
 next.wipe([4]);assert.ok(!next.hasDrawing(4)&&next.hasDrawing(5));
 next.reset();assert.equal(local.size,0);
 const c=createCanvas(2,2),lcd=createLCD(c);
 const songs=collection();
 for(const [i,t] of songs.entries()){
   t.envelope=gunzipSync(read('station/'+t.key+'.dat.gz'));
   const m={pet:t.companion,no:i+1,count:songs.length,track:t,title:t.title,by:credit(t),elapsed:0,duration:t.duration,on:false,levels:sample(t.envelope,12)};
   lcd(m);const paused=c.toBuffer('image/png');
   lcd({...m,elapsed:12,on:true});assert.ok(!paused.equals(c.toBuffer('image/png')));
 }
 assert.equal(c.revision,songs.length*2);
 lcd({asking:true});const invite=c.toBuffer('image/png');
 lcd({asking:true,flying:true});assert.ok(!invite.equals(c.toBuffer('image/png')));
 lcd({title:'一'.repeat(100),by:'风'.repeat(100),on:true,elapsed:2.3});
 const long=c.toBuffer('image/png');
 lcd({title:'一'.repeat(100),by:'风'.repeat(100),on:true,elapsed:2.3,reduced:true});
 assert.ok(!long.equals(c.toBuffer('image/png')));
 console.log('OK   local image copy, move, undo, restore and deletion with in-memory storage, pen, marker, eraser, paper, LCD');
}
async function http(){
 const url=await require('./start.cjs').start();
 assert.equal(await require('./start.cjs').start(),url);
 for(const [file,mime] of [['','text/html'],['ending/','text/html'],['s/studio.js','text/javascript'],['s/studio.css','text/css'],['s/world/radio.dat','application/octet-stream'],['film/tall/0690.webp','image/webp'],['film/take/0792.webp','image/webp'],['s/ink/tall/0256.webp','image/webp'],['s/letter/tall/0466.webp','image/webp'],['s/letter/take/0431.webp','image/webp'],['s/letter/take/0568.webp','image/webp']]){
   const r=await fetch(url+file,{method:'HEAD'});assert.equal(r.status,200,file);
   assert.ok(r.headers.get('content-type').startsWith(mime));
   const cached=await fetch(url+file,{method:'HEAD',headers:{'If-None-Match':r.headers.get('etag')}});
   assert.equal(cached.status,304);
 }
 for(const t of collection()){
    const r=await fetch(url+t.src.slice(1),{headers:{range:'bytes=100-999'}});
    assert.equal(r.status,206);assert.equal(r.headers.get('content-type'),'audio/mpeg');
    assert.deepEqual(Buffer.from(await r.arrayBuffer()),read(t.key+'.mp3').subarray(100,1000));
    for(const suffix of ['.dat','-eq.dat']){
      const file='station/'+t.key+suffix;
      const score=await fetch(url+'s/'+file);
      assert.equal(score.status,200,file);
      assert.deepEqual(Buffer.from(await score.arrayBuffer()),gunzipSync(read(file+'.gz')));
    }
 }
 assert.equal((await fetch(url+'s/encounter.mp3',{method:'POST'})).status,405);
 assert.equal((await fetch(url+'package.json')).status,404);
 console.log('OK   launch, cached assets, split MP3 delivery and private routes at '+url);
}
(async()=>{pin();storyChecks();await binding();await sounds();await mounts();await http()})().catch(e=>{console.error(e);process.exitCode=1});
